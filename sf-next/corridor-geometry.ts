import { BufferAttribute, BufferGeometry, Group, Mesh, type Material } from 'three/webgpu'
import {
  DECAL_INDEX as D,
  SOLID_INDEX as M,
  VERTEX_ATTRS,
  sampleTerrainY,
  type CorridorData,
  type MaterialLibrary,
} from './contracts'

export type P = [number, number, number]
export type XY = [number, number]
export const white: P = [1, 1, 1]
export const iron: P = [0.22, 0.24, 0.235]
export const plus = (a: P, b: P, t = 1): P => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]
export const diff = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const unit = (a: P): P => {
  const d = Math.hypot(...a) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}
export const cross = (a: P, b: P): P => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
class Stream {
  private chunks: Float32Array[] = []
  private data = new Float32Array(65536)
  private n = 0
  push(x: number) {
    if (this.n === this.data.length) {
      this.chunks.push(this.data)
      this.data = new Float32Array(65536)
      this.n = 0
    }
    this.data[this.n++] = x
  }
  finish() {
    const flat = new Float32Array(this.chunks.length * 65536 + this.n)
    this.chunks.forEach((a, i) => flat.set(a, i * 65536))
    flat.set(this.data.subarray(0, this.n), this.chunks.length * 65536)
    this.chunks = []
    return flat
  }
}
export class Batch {
  private positions = new Stream()
  private normals = new Stream()
  private colors = new Stream()
  private uvs = new Stream()
  private layers = new Stream()
  private index: number[] = []
  private count = 0
  constructor(private normalized = false) {}
  face(
    points: P[],
    layer: number,
    tint: P = white,
    ao: number | number[] = 1,
    uv?: XY[],
    weather = 0.35,
    normals?: P[],
  ) {
    const [a, b, c, d] = points
    const n = unit(cross(diff(b, a), diff(c, a)))
    if (!n[0] && !n[1] && !n[2]) return
    const w = this.normalized || uv ? 1 : Math.hypot(...diff(b, a))
    const h = this.normalized || uv ? 1 : Math.hypot(...diff(d ?? c, a))
    const k = this.count
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        normal = normals?.[i] ?? n
      for (let j = 0; j < 3; j++) {
        this.positions.push(p[j])
        this.normals.push(normal[j])
        this.colors.push(tint[j])
      }
      this.colors.push(typeof ao === 'number' ? ao : ao[i])
      this.uvs.push(uv ? uv[i][0] : i === 1 || i === 2 ? w : 0)
      this.uvs.push(uv ? uv[i][1] : i >= 2 ? h : 0)
      this.layers.push(layer)
      this.layers.push(weather)
      this.count++
    }
    this.index.push(k, k + 1, k + 2)
    if (d) this.index.push(k, k + 2, k + 3)
  }
  mesh(group: Group, material: Material, name: string, cast = true) {
    if (!this.count) return
    const g = new BufferGeometry()
    const add = (key: string, s: Stream, size: number) =>
      g.setAttribute(key, new BufferAttribute(s.finish(), size))
    add(VERTEX_ATTRS.position, this.positions, 3)
    add(VERTEX_ATTRS.normal, this.normals, 3)
    add(VERTEX_ATTRS.uv, this.uvs, 2)
    add(VERTEX_ATTRS.color, this.colors, 4)
    add(VERTEX_ATTRS.mat, this.layers, 2)
    g.setIndex(new BufferAttribute(new Uint32Array(this.index), 1))
    this.index = []
    const mesh = new Mesh(g, material)
    mesh.name = name
    mesh.castShadow = cast
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
}
export type Frame = (u: number, y: number, out: number) => P
export function frame(x: number, y: number, z: number, ux = 1, uz = 0): Frame {
  return (u, h, d) => [x + u * ux - d * uz, y + h, z + u * uz + d * ux]
}
export function box(
  batch: Batch,
  f: Frame,
  u: number,
  y: number,
  d: number,
  w: number,
  h: number,
  depth: number,
  layer: number,
  tint: P = white,
  ao = 1,
  openBack = false,
) {
  const a = f(u, y, d),
    b = f(u + w, y, d),
    c = f(u + w, y + h, d),
    e = f(u, y + h, d)
  const A = f(u, y, d + depth),
    B = f(u + w, y, d + depth),
    C = f(u + w, y + h, d + depth),
    E = f(u, y + h, d + depth)
  const shade = [ao * 0.78, ao * 0.78, ao, ao]
  batch.face([A, B, C, E], layer, tint, shade)
  batch.face([a, A, E, e], layer, tint, shade)
  batch.face([B, b, c, C], layer, tint, shade)
  batch.face([E, C, c, e], layer, tint, ao)
  batch.face([a, b, B, A], layer, tint, ao * 0.52)
  if (!openBack) batch.face([b, a, e, c], layer, tint, shade)
}
export function tube(
  batch: Batch,
  a: P,
  b: P,
  r: number,
  r2: number,
  layer: number,
  tint: P,
  sides = 12,
  ao = 0.85,
  phase = 0,
) {
  const axis = diff(b, a),
    len = Math.hypot(...axis)
  if (!len) return
  const dir = unit(axis),
    u = unit(cross(dir, Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
    v = cross(dir, u)
  const radial = (i: number) => {
    const theta = phase + (i * Math.PI * 2) / sides
    return plus(plus([0, 0, 0], u, Math.cos(theta)), v, Math.sin(theta))
  }
  let prev = radial(0)
  const step = (Math.PI * (r + r2)) / sides
  for (let i = 1; i <= sides; i++) {
    const next = radial(i)
    const p = unit(plus(prev, dir, (r - r2) / len)),
      q = unit(plus(next, dir, (r - r2) / len))
    batch.face(
      [plus(a, prev, r), plus(a, next, r), plus(b, next, r2), plus(b, prev, r2)],
      layer,
      tint,
      [ao * 0.72, ao * 0.72, ao, ao],
      [
        [step * (i - 1), 0],
        [step * i, 0],
        [step * i, len],
        [step * (i - 1), len],
      ],
      0.4,
      [p, q, q, p],
    )
    prev = next
  }
}
export function segments(c: CorridorData) {
  const nodes = new Map<string, Set<string>>()
  for (const road of c.roads)
    for (const p of road.points) {
      const names = nodes.get(p.join()) ?? new Set<string>()
      names.add(road.name)
      nodes.set(p.join(), names)
    }
  return c.roads.flatMap((r) =>
    r.points.slice(1).map((b, i) => {
      const a = r.points[i],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / len,
        uz = (b[1] - a[1]) / len
      const at = (t: number, d: number): XY => [a[0] + t * ux - d * uz, a[1] + t * uz + d * ux]
      const junction = (p: XY) => nodes.get(p.join())!.size > 1
      const half = r.width / 2
      return {
        a,
        b,
        ux,
        uz,
        at,
        len,
        half,
        name: r.name,
        major: r.major,
        start: junction(a),
        end: junction(b),
      }
    }),
  )
}
export type Segment = ReturnType<typeof segments>[number]
export function crosswalkOffsets(s: Segment, roads: Segment[]) {
  const inset = (p: XY) =>
    Math.max(
      0,
      ...roads
        .filter((r) => r.name !== s.name && r.major && (r.a.join() === p.join() || r.b.join() === p.join()))
        .map((r) => {
          const sin = Math.abs(s.ux * r.uz - s.uz * r.ux)
          const cos = Math.abs(s.ux * r.ux + s.uz * r.uz)
          const apron = s.name === 'Columbus Ave' && r.name === 'Pacific Ave' ? 0 : s.half * cos
          return (r.half + apron) / Math.max(0.36, sin) + 1.9
        }),
    )
  return [inset(s.a), inset(s.b)]
}
export function streetDistance(s: Segment, x: number, z: number) {
  const t = Math.max(0, Math.min(s.len, (x - s.a[0]) * s.ux + (z - s.a[1]) * s.uz))
  const [a, b] = s.at(t, 0)
  return Math.hypot(x - a, z - b) - s.half
}
export function contains(ring: XY[], x: number, z: number) {
  let inside = false
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i],
      [c, d] = ring[(i + 1) % ring.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
  }
  return inside
}
function side(a: XY, b: XY, p: XY) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}
function split(poly: XY[], a: XY, b: XY) {
  const left: XY[] = [],
    right: XY[] = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i],
      q = poly[(i + 1) % poly.length],
      d = side(a, b, p),
      e = side(a, b, q)
    if (d >= -1e-7) left.push(p)
    if (d <= 1e-7) right.push(p)
    if ((d > 1e-7 && e < -1e-7) || (e > 1e-7 && d < -1e-7)) {
      const f = d / (d - e),
        point: XY = [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]
      left.push(point)
      right.push(point)
    }
  }
  return [left, right]
}
function clip(poly: XY[], region: XY[], rest?: XY[][]) {
  let inside = poly
  for (let i = 0; i < region.length && inside.length >= 3; i++) {
    const [yes, no] = split(inside, region[i], region[(i + 1) % region.length])
    if (no.length >= 3) rest?.push(no)
    inside = yes
  }
  return inside
}
function bounds(poly: XY[]) {
  const x = poly.map((p) => p[0]),
    z = poly.map((p) => p[1])
  return { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) }
}
function cells(c: CorridorData, poly: XY[], visit: (tri: XY[], height: (p: XY) => number) => void) {
  const { x0, x1, z0, z1 } = bounds(poly),
    k = c.terrain.step
  for (let z = Math.floor(z0 / k) * k; z < z1; z += k)
    for (let x = Math.floor(x0 / k) * k; x < x1; x += k) {
      const a: XY = [x, z],
        b: XY = [x + k, z],
        d: XY = [x, z + k],
        e: XY = [x + k, z + k]
      const A = sampleTerrainY(c.terrain, ...a),
        B = sampleTerrainY(c.terrain, ...b),
        C = sampleTerrainY(c.terrain, ...e),
        D = sampleTerrainY(c.terrain, ...d)
      visit([a, b, d], ([u, v]) => A + ((u - x) * (B - A) + (v - z) * (D - A)) / k)
      visit([e, d, b], ([u, v]) => C + ((x + k - u) * (D - C) + (z + k - v) * (B - C)) / k)
    }
}
export function pavementY(c: CorridorData, x: number, z: number) {
  const k = c.terrain.step,
    u = Math.floor(x / k) * k,
    v = Math.floor(z / k) * k
  const a = (x - u) / k,
    b = (z - v) / k
  const y = (i: number, j: number) => sampleTerrainY(c.terrain, u + i * k, v + j * k)
  return a + b < 1
    ? y(0, 0) * (1 - a - b) + y(1, 0) * a + y(0, 1) * b
    : y(1, 1) * (a + b - 1) + y(1, 0) * (1 - b) + y(0, 1) * (1 - a)
}
function fan(poly: XY[], fn: (points: XY[]) => void) {
  for (let i = 2; i < poly.length; i++)
    if (side(poly[0], poly[i - 1], poly[i]) > 1e-5) fn([poly[0], poly[i], poly[i - 1]])
}
export function decal(
  batch: Batch,
  c: CorridorData,
  center: XY,
  ux: number,
  uz: number,
  w: number,
  h: number,
  layer: number,
  alpha: number,
  base = 0.02,
  tint: P = white,
) {
  const [x, z] = center
  const at = (a: number, b: number): XY => [x + ux * a - uz * b, z + uz * a + ux * b]
  const poly = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)]
  cells(c, poly, (tri, y) =>
    fan(clip(poly, tri), (pts) => {
      batch.face(
        pts.map((p) => [p[0], y(p) + base + 0.012, p[1]]),
        layer,
        tint,
        alpha,
        pts.map(([a, b]) => [
          0.5 + ((a - x) * ux + (b - z) * uz) / w,
          0.5 - ((b - z) * ux - (a - x) * uz) / h,
        ]),
      )
    }),
  )
}
const pitHalf = 0.65,
  stoneEdge: P = [0.72, 0.68, 0.62]
const groundEdge = 480
export interface District extends CorridorData {
  hills?: CorridorData['terrain']
  skyline?: [x: number, z: number, height: number, width: number, depth: number, angle: number][]
}

function surroundings(batch: Batch, { terrain, hills }: District) {
  if (!hills) return
  const far = -hills.minX,
    step = hills.step
  const point = (x: number, z: number): P => {
    const edge = Math.max(Math.abs(x), Math.abs(z)) === groundEdge
    return [x, edge ? sampleTerrainY(terrain, x, z) + 0.17 : sampleTerrainY(hills, x, z), z]
  }
  for (let z = -far; z < far; z += step) {
    for (let x = -far; x < far; x += step) {
      if (Math.max(Math.abs(x + step / 2), Math.abs(z + step / 2)) < groundEdge) continue
      const corners = [point(x, z + step), point(x + step, z + step), point(x + step, z), point(x, z)]
      if (corners.every((p) => p[1] < 0)) continue
      const tint: P = z < -470 && Math.abs(x + 95) < 130 ? [0.26, 0.33, 0.19] : [0.56, 0.54, 0.51]
      // Match every vertex of the finer sidewalk boundary, including steep slopes.
      const onEdge = ([a, , b]: P) => Math.max(Math.abs(a), Math.abs(b)) === groundEdge
      if (!corners.some(onEdge)) {
        batch.face(corners, M.concrete, tint)
        continue
      }
      const center = point(x + step / 2, z + step / 2)
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % 4],
          n = onEdge(a) && onEdge(b) ? step / terrain.step : 1
        const at = (j: number) => point(a[0] + ((b[0] - a[0]) * j) / n, a[2] + ((b[2] - a[2]) * j) / n)
        for (let j = 0; j < n; j++) batch.face([center, at(j), at(j + 1)], M.concrete, tint)
      })
    }
  }
  batch.face(
    [
      [-far, 0, far],
      [far, 0, far],
      [far, 0, -far],
      [-far, 0, -far],
    ],
    M.metalDark,
    [0.12, 0.48, 0.61],
    1,
    [
      [0, 0],
      [64, 0],
      [64, 260],
      [0, 260],
    ],
    0,
  )
}

function scatterLeaves(batch: Batch, c: CorridorData, roads: Segment[], rand: () => number) {
  const gold: P = [0.95, 0.78, 0.28],
    amber: P = [0.82, 0.52, 0.22]
  const scatter = (s: Segment, t: number, d: number, sidewalk = false) => {
    const size = 1.4 + rand(),
      a = Math.atan2(s.uz, s.ux) + (rand() - 0.5) * (sidewalk ? 0.32 : 3)
    const p = s.at(t, d)
    if (sidewalk && roads.some((r) => r !== s && streetDistance(r, ...p) < 1.05)) return
    decal(
      batch,
      c,
      p,
      Math.cos(a),
      Math.sin(a),
      size,
      sidewalk ? 1.4 : size,
      D.leaves,
      0.85 + rand() * 0.13,
      sidewalk ? 0.17 : 0.024,
      rand() < 0.68 ? gold : amber,
    )
  }
  for (const { x, z } of c.trees) {
    const s = roads.reduce((a, b) => (streetDistance(a, x, z) < streetDistance(b, x, z) ? a : b))
    const t = (x - s.a[0]) * s.ux + (z - s.a[1]) * s.uz
    const side = Math.sign((z - s.a[1]) * s.ux - (x - s.a[0]) * s.uz)
    for (const sign of [-1, 1]) {
      scatter(s, t + sign * (0.65 + rand()), side * (s.half - 0.44 - rand() * 0.4))
      scatter(s, t + sign * (1.78 + rand() * 0.28), side * (s.half + 1.14), true)
    }
  }
  for (const s of roads) {
    if (s.name !== 'Columbus Ave' && s.name !== 'Jackson St') continue
    for (let t = 0; t < s.len; t += 1.45 + rand() * 1.7) {
      if (Math.hypot(...s.at(t, 0)) > 225) continue
      for (const side of [-1, 1]) {
        scatter(s, t + rand(), side * (s.half - 0.25 - rand() * 0.65))
        if (rand() < 0.56) scatter(s, t, side * (s.half + 1.26), true)
      }
      const d = (rand() - 0.5) * 2 * (s.half - 1.4)
      for (let i = 0; i < 5; i++) scatter(s, t + rand() * 2.5, d + (rand() - 0.5) * 3.8)
    }
  }
}

export function buildCorridorGround(c: CorridorData, materials: MaterialLibrary): Group {
  const g = new Group(),
    solid = new Batch(),
    paint = new Batch(true),
    roads = segments(c),
    rand = random(465)
  const cutters = roads.map((s) => {
    const poly = [
      s.at(-0.24, -s.half),
      s.at(s.len + 0.24, -s.half),
      s.at(s.len + 0.24, s.half),
      s.at(-0.24, s.half),
    ]
    return { poly, ...bounds(poly), mat: s.major ? M.asphalt : M.asphaltOld }
  })
  surroundings(solid, c)
  for (const { x, z } of c.trees) {
    const r = pitHalf,
      poly: XY[] = [
        [x - r, z - r],
        [x + r, z - r],
        [x + r, z + r],
        [x - r, z + r],
      ]
    cutters.push({ poly, ...bounds(poly), mat: M.soil })
  }
  cells(
    c,
    [
      [-groundEdge, -groundEdge],
      [groundEdge, groundEdge],
    ],
    (tri, y) => {
      const { x0, x1, z0, z1 } = bounds(tri)
      let remaining = [tri]
      const cuts = cutters.filter((s) => s.x0 < x1 && s.x1 > x0 && s.z0 < z1 && s.z1 > z0)
      const at = (p: XY, h: number): P => [p[0], y(p) + h, p[1]]
      const surface = (poly: XY[], mat: number, h: number, ao: number) =>
        fan(poly, (pts) => {
          solid.face(
            pts.map((p) => at(p, h)),
            mat,
            white,
            ao,
            pts,
          )
        })
      for (const cut of cuts) {
        const next: XY[][] = []
        for (const poly of remaining) {
          const part = clip(poly, cut.poly, next)
          if (cut.mat === M.soil) surface(part, M.soil, 0.088, 0.43)
          else surface(part, cut.mat, 0.02, 0.96)
        }
        remaining = next
      }
      for (const poly of remaining) {
        surface(poly, M.sidewalk, 0.17, 0.96)
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i],
            b = poly[(i + 1) % poly.length],
            len = Math.hypot(a[0] - b[0], a[1] - b[1])
          if (len < 0.001) continue
          const cut = cuts.find(({ poly: q }) =>
            q.some((p, j) => {
              const r = q[(j + 1) % q.length]
              return (
                Math.abs(side(p, r, a)) + Math.abs(side(p, r, b)) < 1e-5 &&
                Math.abs(a[0] + b[0] - p[0] - r[0]) <= Math.abs(r[0] - p[0]) + 1e-5 &&
                Math.abs(a[1] + b[1] - p[1] - r[1]) <= Math.abs(r[1] - p[1]) + 1e-5 &&
                (a[0] - b[0]) * (r[0] - p[0]) + (a[1] - b[1]) * (r[1] - p[1]) > 0
              )
            }),
          )
          if (!cut) continue
          const dx = (b[1] - a[1]) / len,
            dz = (a[0] - b[0]) / len
          const move = (p: XY, h: number, d: number): P => plus(at(p, h), [dx, 0, dz], d)
          if (cut.mat === M.soil) {
            solid.face(
              [move(b, 0.088, 0.083), move(a, 0.088, 0.083), move(a, 0.17, 0.083), move(b, 0.17, 0.083)],
              M.granite,
              white,
              [0.36, 0.36, 0.8, 0.8],
            )
            solid.face(
              [move(b, 0.17, 0.083), move(a, 0.17, 0.083), at(a, 0.17), at(b, 0.17)],
              M.granite,
              stoneEdge,
            )
            continue
          }
          solid.face(
            [move(b, 0, 0.045), move(a, 0, 0.045), move(a, 0.13, 0.045), move(b, 0.13, 0.045)],
            M.granite,
            white,
            [0.55, 0.55, 0.84, 0.84],
          )
          solid.face([move(b, 0.13, 0.045), move(a, 0.13, 0.045), at(a, 0.17), at(b, 0.17)], M.granite)
          solid.face(
            [move(b, 0.023, 0.28), move(a, 0.023, 0.28), move(a, 0.023, 0.045), move(b, 0.023, 0.045)],
            cut.mat,
            white,
            [0.93, 0.93, 0.55, 0.55],
            [[b[0] + dx * 0.28, b[1] + dz * 0.28], [a[0] + dx * 0.28, a[1] + dz * 0.28], a, b],
          )
        }
      }
    },
  )
  for (const s of roads) {
    const { at, len, ux, uz, half, major } = s
    const mark = (t: number, d: number, w: number, h: number, layer: number, alpha: number) =>
      decal(
        paint,
        c,
        at(t, d),
        ux,
        uz,
        w,
        h,
        layer,
        alpha,
        0.02,
        layer === D.crosswalk
          ? [0.86, 0.85, 0.82]
          : layer === D.patchTar || layer === D.crack
            ? [0.32, 0.32, 0.32]
            : white,
      )
    const [begin, end] = crosswalkOffsets(s, roads)
    if (major && begin) {
      mark(2.2, 1.46, 0.98, 0.98, D.manhole, 1)
      mark(-0.81, -1.32, 3.27, 1.89, D.crack, 0.93)
      mark(3.2, -2.4, 1.45, 0.86, D.oil, 0.68)
    }
    if (major && len > begin + end + 4) {
      for (const t of [begin || -1, end ? len - end : -1])
        if (t > 0) {
          const collision = roads.some(
            (r) => r.name !== s.name && r.major && streetDistance(r, ...at(t, 0)) < 1.45,
          )
          if (collision && s.name !== 'Columbus Ave') continue
          const bars = Math.floor((half * 2 - 1) / 0.99)
          for (let i = 0; i < bars; i++) mark(t, (i - (bars - 1) / 2) * 0.99, 2.65, 0.52, D.crosswalk, 0.83)
        }
      const a = begin ? begin + 2 : 0,
        b = end ? len - end - 2 : len
      for (const d of [-0.105, 0.105]) mark((a + b) / 2, d, b - a, 0.105, D.lineYellow, 0.79)
      if (half >= 6)
        for (const side of [-1, 1])
          for (let k = a + 2; k < b - 1.5; k += 7) mark(k, side * (half - 2.35), 2.7, 0.1, D.crosswalk, 0.78)
    }
    if (s.name === 'Columbus Ave' || s.name === 'Jackson St') {
      for (let t = 5; t < len - 2; t += 12 + rand() * 6) {
        const lane = (rand() < 0.5 ? -1 : 1) * (1.25 + rand() * 1.35)
        const diameter = 0.85 + rand() * 0.2
        mark(t, lane, diameter, diameter, D.manhole, 1)
        mark(t + 1.7, -lane, 3.2, 1.6, D.patchTar, 0.88)
        mark(t - 1.7, -lane, 3.8, 1.24, D.oil, 0.95)
        for (const sign of [-1, 1]) {
          mark(t + sign * 2.75, sign * (half - 0.415), 1.04, 0.62, D.drain, 1)
          const a = Math.atan2(uz, ux) + sign * (0.55 + rand())
          decal(
            paint,
            c,
            at(t + sign * 3, sign * (half - 2.3)),
            Math.cos(a),
            Math.sin(a),
            3.5,
            1.22,
            D.crack,
            0.96,
            0.021,
            [0.24, 0.24, 0.24],
          )
        }
      }
    }
    for (let t = begin + 3; t < len - end - 1; t += 3 + rand() * 5) {
      const sign = rand() < 0.5 ? 1 : -1,
        d = sign * rand() * (half - 1.2)
      mark(t, d, 1 + rand() * 1.8, 0.7 + rand(), rand() < 0.72 ? D.crack : D.patchTar, 0.48 + rand() * 0.43)
      if (rand() < 0.35) mark(t + 0.8, sign * (half - 1.18), 1.74, 1.13, D.oil, 0.58)
      if (rand() < 0.23) mark(t - 1, -d, 0.92, 0.92, D.manhole, 1)
      if (rand() < 0.35) mark(t, sign * (half - 0.39), 0.91, 0.52, D.drain, 1)
    }
  }
  scatterLeaves(paint, c, roads, random(493))
  solid.mesh(g, materials.solid, 'Hillside streets, granite curbs and bay', false)
  paint.mesh(g, materials.decal, 'Crosswalks, road paint and repairs', false)
  return g
}
