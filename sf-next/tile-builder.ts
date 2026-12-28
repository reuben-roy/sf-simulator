import { Earcut } from 'three/src/extras/Earcut.js'
import {
  DECAL_INDEX as D,
  SOLID_INDEX as M,
  TILE_SIZE,
  SF_DESTINATIONS,
  sampleCityGroundY,
  tileKey,
  type BuiltSurfaceBuffer,
  type CityTerrainData,
  type CityTileData,
  type TileBuildResult,
  type TileBuilding,
  type TileLOD,
  type TileTree,
} from './city-contracts'

type P = [number, number, number]
type Frame = (u: number, y: number, d: number) => P
const white: P = [1, 1, 1],
  iron: P = [0.22, 0.24, 0.235],
  cream: P = [0.98, 0.91, 0.76],
  gold: P = [0.98, 0.74, 0.23],
  jade: P = [0.16, 0.55, 0.42],
  lacquer: P = [0.79, 0.07, 0.04],
  bark: P = [0.56, 0.47, 0.37],
  pane: P = [0.68, 0.75, 0.78]
const tau = Math.PI * 2
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
function frame(x: number, y: number, z: number, ux = 1, uz = 0): Frame {
  return (u, h, d) => [x + ux * u - uz * d, y + h, z + uz * u + ux * d]
}
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

class Batch {
  private count = 0
  private size = 0
  private data!: Required<Omit<BuiltSurfaceBuffer, 'signAtlasKey'>>
  triangles = 0
  constructor(
    readonly kind: BuiltSurfaceBuffer['kind'],
    private initial = 1024,
  ) {}
  private resize(n: number) {
    const old = this.data
    function floats(k: number, src?: Float32Array) {
      const a = new Float32Array(n * k)
      if (src) a.set(src.subarray(0, a.length))
      return a
    }
    const index = new Uint32Array(n === this.count ? this.triangles * 3 : n * 2)
    if (old) index.set(old.index.subarray(0, this.triangles * 3))
    this.data = {
      kind: this.kind,
      position: floats(3, old?.position),
      normal: floats(3, old?.normal),
      uv: floats(2, old?.uv),
      color: floats(4, old?.color),
      aMat: floats(2, old?.aMat),
      index,
    }
    this.size = n
  }
  finish(result: TileBuildResult) {
    if (!this.count) return
    if (this.size !== this.count || this.data.index.length !== this.triangles * 3) this.resize(this.count)
    result.surfaces.push(this.data)
    result.triangles += this.triangles
  }
  face(a: P, b: P, c: P, d: P | null, mat: number, tint: P = white, ao = 0.96, top = ao, ground = false) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      ex = c[0] - a[0],
      ey = c[1] - a[1],
      ez = c[2] - a[2]
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez,
      nz = dx * ey - dy * ex
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz)
    if (len < 1e-6) return
    const k = this.count,
      n = d ? 4 : 3
    if (k + n > this.size) this.resize(this.size * 2 || this.initial)
    const { position, normal, color, uv, aMat, index } = this.data
    const unit = this.kind === 'decal' || this.kind === 'leaf' || this.kind === 'glass'
    const w = unit || ground ? 1 : Math.sqrt(dx * dx + dy * dy + dz * dz)
    const h =
      unit || ground ? 1 : d ? Math.sqrt((d[0] - a[0]) ** 2 + (d[1] - a[1]) ** 2 + (d[2] - a[2]) ** 2) : 1
    for (let i = 0; i < n; i++) {
      const p = i === 0 ? a : i === 1 ? b : i === 2 ? c : d!
      const j = k + i
      position[3 * j] = p[0]
      position[3 * j + 1] = p[1]
      position[3 * j + 2] = p[2]
      normal[3 * j] = nx / len
      normal[3 * j + 1] = ny / len
      normal[3 * j + 2] = nz / len
      color[4 * j] = tint[0]
      color[4 * j + 1] = tint[1]
      color[4 * j + 2] = tint[2]
      const shade = i < 2 ? ao : top
      color[4 * j + 3] =
        ground && mat === M.stucco
          ? shade *
            (0.935 +
              0.045 * Math.sin(p[0] * 0.14 + p[2] * 0.08) +
              0.035 * Math.cos(p[2] * 0.31 - p[0] * 0.11))
          : shade
      uv[2 * j] = ground ? p[0] : i === 1 || i === 2 ? w : 0
      uv[2 * j + 1] = ground ? p[2] : i >= 2 ? h : 0
      aMat[2 * j] = mat
      aMat[2 * j + 1] = 0.35
    }
    let i = this.triangles * 3
    index[i++] = k
    index[i++] = k + 1
    index[i++] = k + 2
    if (d) {
      index[i++] = k
      index[i++] = k + 2
      index[i] = k + 3
    }
    this.triangles += n - 2
    this.count += n
  }
  panel(
    f: Frame,
    l: number,
    r: number,
    b: number,
    t: number,
    d: number,
    m: number,
    tint: P,
    ao = 0.83,
    top = 0.96,
  ) {
    if (r > l && t > b) this.face(f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d), m, tint, ao, top)
  }
  box(f: Frame, l: number, r: number, b: number, t: number, back: number, d: number, m: number, tint: P) {
    const a = f(l, b, back),
      e = f(r, b, back),
      c = f(r, t, back),
      h = f(l, t, back)
    const A = f(l, b, d),
      E = f(r, b, d),
      C = f(r, t, d),
      H = f(l, t, d)
    this.face(A, E, C, H, m, tint, 0.74, 0.96)
    this.face(a, A, H, h, m, tint, 0.72, 0.95)
    this.face(E, e, c, C, m, tint, 0.72, 0.95)
    this.face(H, C, c, h, m, tint)
    this.face(a, e, E, A, m, tint, 0.5)
    this.face(e, a, h, c, m, tint, 0.72, 0.95)
  }
  tube(a: P, b: P, r: number, s: number, m: number, tint: P, n = 5) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz),
      h = Math.sqrt(dx * dx + dz * dz)
    if (!len) return
    const ux = h ? dz / h : 1,
      uz = h ? -dx / h : 0,
      vx = (dy * uz) / len,
      vy = (dz * ux - dx * uz) / len,
      vz = (-dy * ux) / len
    let p: P = [a[0] + r * ux, a[1], a[2] + r * uz],
      q: P = [b[0] + s * ux, b[1], b[2] + s * uz]
    for (let i = 1; i <= n; i++) {
      const u = Math.cos((i * tau) / n),
        v = Math.sin((i * tau) / n),
        x = u * ux + v * vx,
        y = v * vy,
        z = u * uz + v * vz
      const e: P = [a[0] + r * x, a[1] + r * y, a[2] + r * z],
        t: P = [b[0] + s * x, b[1] + s * y, b[2] + s * z]
      this.face(p, e, t, s ? q : null, m, tint, 0.7, 0.94)
      p = e
      q = t
    }
  }
}

class Tile {
  readonly near: boolean
  readonly result: TileBuildResult
  readonly wall: Batch
  readonly detail: Batch
  readonly glass = new Batch('glass', 8192)
  readonly paint = new Batch('decal', 8192)
  readonly leaf = new Batch('leaf', 4096)
  readonly x: number
  readonly z: number
  readonly budget: number
  readonly plantings: TileTree[] = []
  constructor(
    readonly data: CityTileData,
    readonly terrain: CityTerrainData,
    lod: TileLOD,
  ) {
    const { tx, tz } = data
    this.x = tx * TILE_SIZE
    this.z = tz * TILE_SIZE
    this.near = lod === 'near'
    this.result = {
      tx,
      tz,
      lod,
      key: tileKey(tx, tz),
      surfaces: [],
      signs: [],
      parkingSlots: [],
      sidewalkSpans: [],
      colliders: [],
      buildMs: 0,
      triangles: 0,
    }
    this.detail = new Batch('solidNoShadow', this.near ? 65536 : 24576)
    this.wall = this.near ? new Batch('solid', 65536) : this.detail
    this.budget = this.near ? 139000 : 14950
  }
  get used() {
    return (
      (this.near ? this.wall.triangles : 0) +
      this.detail.triangles +
      this.glass.triangles +
      this.paint.triangles +
      this.leaf.triangles
    )
  }
  y(x: number, z: number) {
    return sampleCityGroundY(this.terrain, x, z)
  }
  owns(x: number, z: number) {
    return x >= this.x && x < this.x + TILE_SIZE && z >= this.z && z < this.z + TILE_SIZE
  }
  ground(a: P, b: P, c: P, d: P | null, m: number, tint: P = white, ao = 0.96) {
    if (
      a[0] >= this.x &&
      a[0] <= this.x + TILE_SIZE &&
      a[2] >= this.z &&
      a[2] <= this.z + TILE_SIZE &&
      b[0] >= this.x &&
      b[0] <= this.x + TILE_SIZE &&
      b[2] >= this.z &&
      b[2] <= this.z + TILE_SIZE &&
      c[0] >= this.x &&
      c[0] <= this.x + TILE_SIZE &&
      c[2] >= this.z &&
      c[2] <= this.z + TILE_SIZE &&
      (!d || (d[0] >= this.x && d[0] <= this.x + TILE_SIZE && d[2] >= this.z && d[2] <= this.z + TILE_SIZE))
    ) {
      this.detail.face(a, b, c, d, m, tint, ao, ao, true)
      return
    }
    let polygon = d ? [a, b, c, d] : [a, b, c]
    for (const axis of [0, 2])
      for (const side of [-1, 1]) {
        const limit = (axis === 0 ? this.x : this.z) + (side === 1 ? TILE_SIZE : 0)
        const next: P[] = []
        let p = polygon[polygon.length - 1]
        for (const q of polygon) {
          const u = (p[axis] - limit) * side,
            v = (q[axis] - limit) * side
          if (u * v < 0) {
            const f = u / (u - v)
            next.push([p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1]), p[2] + f * (q[2] - p[2])])
          }
          if (v <= 0) next.push(q)
          p = q
        }
        if (next.length < 3) return
        polygon = next
      }
    // A clipped sliver at a tile seam can collapse when packed into Float32.
    polygon = polygon.map(([x, y, z]) => [Math.fround(x), Math.fround(y), Math.fround(z)])
    for (let i = 2; i < polygon.length; i++)
      this.detail.face(polygon[0], polygon[i - 1], polygon[i], null, m, tint, ao, ao, true)
  }
}

function inside(ring: number[], x: number, z: number) {
  let hit = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i + 1],
      b = ring[j + 1]
    if (a > z !== b > z && x < ring[i] + ((ring[j] - ring[i]) * (z - a)) / (b - a)) hit = !hit
  }
  return hit
}

function openSite(t: Tile, x: number, z: number, clearance: number) {
  return (
    t.owns(x, z) &&
    !t.data.trees.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < clearance ** 2) &&
    !t.plantings.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < clearance ** 2) &&
    !t.data.buildings.some((b) => inside(b.ring, x - b.x, z - b.z))
  )
}

const alamo = SF_DESTINATIONS.find((p) => p.id === 'alamo-square')!
function parkDetails(t: Tile, ring: number[], roads: Road[]) {
  // Keep paths continuous across tile seams by sampling them in world coordinates.
  const trail = (x: number, z: number) => x + 10 * Math.sin(z / 31 + x) + 4 * Math.cos(z / 16)
  for (let x = Math.floor((t.x - 15) / 116) * 116; x < t.x + TILE_SIZE + 16; x += 116) {
    let prev: [P, P] | undefined
    for (let z = t.z; z <= t.z + TILE_SIZE; z += 4) {
      const mid = trail(x, z)
      if (
        !inside(ring, mid - 1.4, z) ||
        !inside(ring, mid + 1.4, z) ||
        roads.some((r) => roadDistance(mid, z, r) < r.half + 3)
      ) {
        prev = undefined
        continue
      }
      const point = (a: number): P => [a, t.y(a, z) + 0.072, z]
      const edge: [P, P] = [point(mid - 1.35), point(mid + 1.35)]
      if (prev) t.ground(prev[0], edge[0], edge[1], prev[1], M.sidewalk, [0.88, 0.77, 0.58])
      prev = edge
    }
  }
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const rand = random(Math.imul(t.x + 64 * i, 73856093) ^ Math.imul(t.z + 64 * j, 19349663))
      const cx = t.x + i * 64 + 14 + rand() * 36,
        cz = t.z + j * 64 + 14 + rand() * 36
      if (!inside(ring, cx, cz)) continue
      const count = 2 + Math.floor(rand() * 4)
      for (let k = 0; k < count; k++) {
        const x = cx + rand() * 26 - 13,
          z = cz + rand() * 26 - 13
        if (x > alamo.x - 165 && x < alamo.x && Math.abs(z - alamo.z) < 36) continue
        if (
          Math.abs(trail(Math.round(x / 116) * 116, z) - x) < 4 ||
          !inside(ring, x, z) ||
          roads.some((r) => roadDistance(x, z, r) < r.half + 5) ||
          !openSite(t, x, z, 6)
        )
          continue
        t.plantings.push({
          x,
          z,
          g: t.y(x, z),
          h: 9 + rand() * 6,
          r: 3.4 + rand() * 1.9,
          sp: rand() < 0.7 ? 'ficus' : 'plane',
          seed: (rand() * 2 ** 32) >>> 0,
        })
      }
    }
}

function parks(t: Tile, roads: Road[]) {
  for (const { ring } of t.data.parks) {
    const faces = Earcut.triangulate(ring)
    const point = (i: number): P => [ring[i * 2], 0, ring[i * 2 + 1]]
    function patch(a: P, b: P, c: P) {
      if (
        Math.max(a[0], b[0], c[0]) < t.x ||
        Math.min(a[0], b[0], c[0]) > t.x + TILE_SIZE ||
        Math.max(a[2], b[2], c[2]) < t.z ||
        Math.min(a[2], b[2], c[2]) > t.z + TILE_SIZE
      )
        return
      const ab = (b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2,
        bc = (c[0] - b[0]) ** 2 + (c[2] - b[2]) ** 2,
        ca = (a[0] - c[0]) ** 2 + (a[2] - c[2]) ** 2
      const max = Math.max(ab, bc, ca)
      if (max > (t.near ? 12 : 80) ** 2 && t.used < (t.near ? 6500 : 500)) {
        if (max === bc) [a, b, c] = [b, c, a]
        else if (max === ca) [a, b, c] = [c, a, b]
        const p: P = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]
        patch(a, p, c)
        patch(p, b, c)
        return
      }
      for (const p of [a, b, c]) p[1] = t.y(p[0], p[2]) + 0.01
      t.ground(a, b, c, null, M.stucco, [0.43, 0.57, 0.28])
    }
    for (let i = 0; i < faces.length; i += 3) patch(point(faces[i]), point(faces[i + 2]), point(faces[i + 1]))
    if (t.near) parkDetails(t, ring, roads)
    if (t.near)
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const x = ring[j],
          z = ring[j + 1],
          dx = ring[i] - x,
          dz = ring[i + 1] - z,
          len = Math.hypot(dx, dz)
        if (
          len < 2 ||
          Math.max(x, x + dx) < t.x - 2 ||
          Math.min(x, x + dx) > t.x + TILE_SIZE + 2 ||
          Math.max(z, z + dz) < t.z - 2 ||
          Math.min(z, z + dz) > t.z + TILE_SIZE + 2
        )
          continue
        const at = (u: number, d: number): P => {
          const a = x + (u * dx - d * dz) / len,
            c = z + (u * dz + d * dx) / len
          return [a, t.y(a, c) + 0.028, c]
        }
        const steps = Math.ceil(len / 12)
        for (let n = 0; n < steps; n++) {
          const u = (len * n) / steps,
            v = (len * (n + 1)) / steps
          t.ground(at(u, 0.84), at(v, 0.84), at(v, -0.84), at(u, -0.84), M.sidewalk, [0.83, 0.73, 0.56])
        }
      }
  }
}

type Road = {
  x: number
  z: number
  ux: number
  uz: number
  len: number
  half: number
  major: boolean
  name: string
}
function segments(data: CityTileData) {
  const roads: Road[] = []
  for (const { name, major, width, pts } of data.roads)
    for (let i = 2; i < pts.length; i += 2) {
      const x = pts[i - 2],
        z = pts[i - 1],
        dx = pts[i] - x,
        dz = pts[i + 1] - z,
        len = Math.sqrt(dx * dx + dz * dz)
      if (len > 0.01)
        roads.push({
          x,
          z,
          ux: dx / len,
          uz: dz / len,
          len,
          name,
          major,
          half: width * 0.5,
        })
    }
  return roads
}

function fixture(t: Tile, f: Frame, kind: number, green = false) {
  const s = t.wall
  const post = (y: number, h: number, r: number, end: number, color: P = iron) =>
    s.tube(f(0, y, 0), f(0, h, 0), r, end, M.metalDark, color)
  switch (kind) {
    case 0:
      post(-0.08, 0.65, 0.19, 0.135)
      post(0.65, 4.55, 0.11, 0.067)
      post(4.55, 4.75, 0.075, 0.2)
      s.tube(f(0, 4.75, 0), f(0, 5.19, 0), 0.2, 0.31, M.stoneSmooth, [1, 0.95, 0.76])
      post(5.19, 5.42, 0.34, 0)
      break
    case 1:
      post(-0.08, 5.5, 0.12, 0.075)
      s.tube(f(0, 5.48, 0), f(0, 5.48, 4), 0.09, 0.065, M.metalDark, iron, 4)
      s.box(f, -0.19, 0.19, 4.38, 5.48, 3.52, 3.96, M.metalDark, iron)
      for (let j = 0; j < 3; j++) {
        const y = 5.29 - j * 0.35
        const active = j === (green ? 2 : 0)
        t.detail.tube(
          f(0.193, y, 3.74),
          f(0.222, y, 3.74),
          0.144,
          0,
          M.paintedWood,
          active ? (green ? [0.02, 1, 0.29] : [1, 0.025, 0.01]) : [0.055, 0.05, 0.04],
          8,
        )
      }
      break
    case 2:
      post(-0.06, 0.75, 0.145, 0.135, lacquer)
      post(0.75, 0.84, 0.18, 0.15)
      post(0.84, 0.96, 0.15, 0, lacquer)
      s.tube(f(-0.26, 0.59, 0), f(0.26, 0.59, 0), 0.085, 0.085, M.metalDark, lacquer)
      break
    case 3:
      post(-0.04, 0.86, 0.3, 0.35, [0.11, 0.35, 0.23])
      post(0.86, 0.96, 0.38, 0.2)
      post(0.96, 0.79, 0.2, 0.18)
      break
    case 4:
      post(-0.04, 0.72, 0.135, 0.103)
      post(0.72, 0.8, 0.13, 0.115)
      post(0.8, 0.87, 0.115, 0.077)
      post(0.87, 0.9, 0.077, 0)
      break
  }
}

// Split at actual crossings too. Some streets run straight through a junction without a shared node.
function blocks(s: Road, roads: Road[]) {
  const gaps: { a: number; b: number; signal: boolean }[] = []
  for (const r of roads) {
    if (r === s) continue
    const sin = s.ux * r.uz - s.uz * r.ux
    if (Math.abs(sin) < 0.18) continue
    const x = r.x - s.x,
      z = r.z - s.z
    const u = (x * r.uz - z * r.ux) / sin,
      v = (x * s.uz - z * s.ux) / sin
    if (u < -0.5 || u > s.len + 0.5 || v < -0.5 || v > r.len + 0.5) continue
    if (r.name === s.name && (u < 0.5 || u > s.len - 0.5) && (v < 0.5 || v > r.len - 0.5)) continue
    const apron = (r.half + (s.half + 2) * Math.abs(s.ux * r.ux + s.uz * r.uz)) / Math.abs(sin)
    gaps.push({ a: u - apron, b: u + apron, signal: s.major || r.major })
  }
  gaps.sort((a, b) => a.a - b.a)
  const runs = []
  let start = 0,
    signal = false
  for (const gap of gaps) {
    if (gap.a > start) runs.push({ start, end: gap.a, signal })
    if (gap.b > start) {
      start = gap.b
      signal = gap.signal
    }
  }
  if (start < s.len) runs.push({ start, end: s.len, signal })
  return runs
}

function roadDistance(x: number, z: number, road: Road) {
  const dx = x - road.x,
    dz = z - road.z
  const u = clamp(dx * road.ux + dz * road.uz, 0, road.len)
  return Math.hypot(dx - u * road.ux, dz - u * road.uz)
}

// Intersect the whole sidewalk centerline with every other carriageway, including
// parallel stretches of the same divided street. Leave space for both sidewalk edges.
function sidewalks(s: Road, roads: Road[], side: number) {
  const offset = side * (s.half + 1.55)
  let runs = [{ lo: 0, hi: s.len }]
  for (const r of roads) {
    if (r === s) continue
    const dx = s.x - s.uz * offset - r.x,
      dz = s.z + s.ux * offset - r.z
    const dot = s.ux * r.ux + s.uz * r.uz,
      cross = s.uz * r.ux - s.ux * r.uz
    const along = dx * r.ux + dz * r.uz,
      across = dz * r.ux - dx * r.uz
    const pad = r.half + 1.86
    if (Math.min(across, across + s.len * cross) >= pad || Math.max(across, across + s.len * cross) <= -pad)
      continue
    let lo = 0,
      hi = s.len
    function clip(origin: number, rate: number, min: number, max: number) {
      if (Math.abs(rate) < 1e-9) {
        if (origin < min || origin > max) hi = -1
        return
      }
      const a = (min - origin) / rate,
        b = (max - origin) / rate
      lo = Math.max(lo, Math.min(a, b))
      hi = Math.min(hi, Math.max(a, b))
    }
    clip(across, cross, -pad, pad)
    clip(along, dot, 0, r.len)
    // Include the round ends too, without severing a continuous curb at each bend.
    for (const u of [0, r.len]) {
      const x = u * r.ux - dx,
        z = u * r.uz - dz
      const center = x * s.ux + z * s.uz
      const limit = (r.half + 0.45) ** 2 - (z * s.ux - x * s.uz) ** 2
      if (limit <= 0) continue
      const radius = Math.sqrt(limit)
      if (hi <= lo) {
        lo = center - radius
        hi = center + radius
      } else {
        lo = Math.min(lo, center - radius)
        hi = Math.max(hi, center + radius)
      }
    }
    if (hi <= lo) continue
    const next = []
    for (const run of runs) {
      if (run.lo < lo) next.push({ lo: run.lo, hi: Math.min(lo, run.hi) })
      if (run.hi > hi) next.push({ lo: Math.max(hi, run.lo), hi: run.hi })
    }
    runs = next
    if (!runs.length) break
  }
  return runs
}

function streets(t: Tile, roads: Road[]) {
  const rand = random(117 + 31 * t.data.tx + t.data.tz)
  const result = t.result
  let props = 0
  for (const s of roads) {
    const { ux, uz, x, z, len, half, major } = s
    const at = (u: number, d: number, h: number): P => {
      const a = x + ux * u - uz * d,
        b = z + uz * u + ux * d
      return [a, t.y(a, b) + h, b]
    }
    const strip = (
      a: number,
      b: number,
      l: number,
      r: number,
      low: number,
      high: number,
      m: number,
      tint = white,
    ) => t.ground(at(a, r, high), at(b, r, high), at(b, l, low), at(a, l, low), m, tint)
    const steps = Math.ceil(len / (t.near ? 7 : 36))
    for (let i = 0; i < steps; i++) {
      const a = i ? (i * len) / steps : -0.14,
        b = i + 1 === steps ? len + 0.14 : ((i + 1) * len) / steps
      const mat = major ? M.asphalt : M.asphaltOld
      if (t.near) {
        strip(a, b, -half, 0, 0.02, 0.02, mat)
        strip(a, b, 0, half, 0.02, 0.02, mat)
      } else strip(a, b, -half, half, 0.02, 0.02, mat)
    }
    if (!t.near) continue
    // Use the same two triangles as the underlying ribbon on steep cross-slopes.
    const onRoad = (u: number, d: number): P => {
      const i = clamp(Math.floor((u * steps) / len), 0, steps - 1)
      const a = i ? (i * len) / steps : -0.14,
        b = i + 1 === steps ? len + 0.14 : ((i + 1) * len) / steps
      const l = d < 0 ? -half : 0,
        r = l + half
      const v = (u - a) / (b - a),
        q = (r - d) / half
      const p = at(u, d, 0)
      const left = at(a, r, 0)[1],
        right = at(b, l, 0)[1]
      p[1] =
        0.035 +
        (v > q
          ? left * (1 - v) + at(b, r, 0)[1] * (v - q) + right * q
          : left * (1 - q) + at(a, l, 0)[1] * (q - v) + right * v)
      return p
    }
    const mark = (
      u: number,
      d: number,
      w: number,
      h: number,
      m: number,
      opacity: number,
      tint: P = white,
    ) => {
      const p = at(u, d, 0)
      if (!t.owns(p[0], p[2])) return
      const a = u - w / 2,
        b = u + w / 2,
        l = d - h / 2,
        r = d + h / 2
      t.paint.face(onRoad(a, r), onRoad(b, r), onRoad(b, l), onRoad(a, l), m, tint, opacity)
    }
    const decorated =
      major || /^(Columbus|Jackson|(?:The )?Embarcadero|Steiner|Valencia|Market|Grant)\b/.test(s.name)
    const runs = blocks(s, roads)
    for (const { start, end, signal } of runs) {
      if (end - start < 7) continue
      const a = start + (start > 0 ? 3.5 : 0),
        b = end - (end < len ? 3.5 : 0)
      if (major || signal)
        for (const u of [start > 0 ? start + 1.75 : -1, end < len ? end - 1.75 : -1]) {
          if (u < 0) continue
          for (let d = 0.65 - half; d < half - 0.2; d += 1.03)
            mark(u, d, 2.64, 0.51, D.crosswalk, 0.84, [0.86, 0.85, 0.82])
        }
      if (major)
        for (let u = a; u < b - 0.001; u += 7) {
          const w = Math.min(7, b - u)
          for (const d of [-0.11, 0.11]) mark(u + w / 2, d, w, 0.105, D.lineYellow, 0.81)
        }
      const soot: P = [0.32, 0.32, 0.32]
      for (let u = a + 3; u < b - 1; u += decorated ? 7 + rand() * 6 : 16 + rand() * 14) {
        const d = (rand() - 0.5) * half * 1.55
        mark(u, d, 3.25, 1.3, D.crack, 0.94, soot)
        mark(u + 1.5, -d, 2.3, 1.25, D.patchTar, 0.84, soot)
        mark(u + 1.8, d, 1.69, 0.86, D.oil, 0.66)
      }
      for (let u = a + 2; u < b - 1; u += decorated ? 16 + rand() * 7 : 27)
        mark(u, rand() < 0.5 ? 1.55 : -1.55, 0.94, 0.94, D.manhole, 0.98)
      for (const side of [-1, 1]) {
        for (let u = a + 1.5; u < b; u += decorated ? 1.7 + rand() * 1.6 : 3 + rand() * 4) {
          mark(u, side * (half - 0.84), 2.9, 1.66, D.leaves, 0.97, gold)
          if (decorated) mark(u, side * (0.12 + rand() * 0.62) * half, 3.1, 2.3, D.leaves, 0.88, gold)
        }
      }
    }
    for (const side of [-1, 1]) {
      const offset = side * (half + 1.55)
      const [ox, , oz] = at(0, offset, 0)
      // Neighboring tiles clip the same source road at different endpoints.
      // Anchor parking to a common world projection so both sides agree at the seam.
      const origin = x * ux + z * uz
      const pitch = 12.75
      const safe = sidewalks(s, roads, side)
      for (const { start, end, signal } of runs)
        for (const run of safe) {
          const a = Math.max(start, run.lo),
            b = Math.min(end, run.hi)
          if (b <= a) continue
          const n = Math.ceil((b - a) / 8)
          for (let j = 0; j < n; j++) {
            const left = a + ((b - a) * j) / n,
              right = a + ((b - a) * (j + 1)) / n
            const curb = (u: number, h: number, w: number) => at(u, side * (half + w), h)
            const edge = (h: number, w: number, k: number, v: number, m: number, tint: P = white) => {
              const l = side === 1 ? left : right,
                r = side === 1 ? right : left
              t.ground(curb(l, k, v), curb(r, k, v), curb(r, h, w), curb(l, h, w), m, tint)
            }
            edge(-0.02, 0, 0.126, 0.01, M.granite, [0.68, 0.65, 0.6])
            edge(0.126, 0.01, 0.16, 0.075, M.granite)
            edge(0.16, 0.075, 0.16, 3.4, M.sidewalk)
          }
          if (b - a < 5) continue
          for (let u = a + 1.4; u < b - 1; u += decorated ? 14 + rand() * 9 : 32)
            mark(u, side * (half - 0.42), 1.12, 0.66, D.drain, 0.98)
          let lo = a,
            hi = b
          for (const [d, v] of [
            [t.x - ox, ux],
            [t.z - oz, uz],
          ]) {
            if (!v) {
              if (d > 0 || d <= -TILE_SIZE) hi = lo
            } else {
              lo = Math.max(lo, Math.min(d / v, (d + TILE_SIZE) / v))
              hi = Math.min(hi, Math.max(d / v, (d + TILE_SIZE) / v))
            }
          }
          if (hi - lo >= 4) {
            const s0 = at(lo, offset, 0.16),
              s1 = at(hi, offset, 0.16)
            result.sidewalkSpans.push({
              ax: s0[0],
              az: s0[2],
              bx: s1[0],
              bz: s1[2],
              y: at((lo + hi) / 2, offset, 0.16)[1],
              seed: (rand() * 2 ** 32) >>> 0,
            })
          }
          if (half >= 3.5)
            for (let slot = Math.floor((origin + a + 14) / pitch); slot * pitch <= origin + b - 14; slot++) {
              const jitter = random(Math.imul(slot, 73856093) ^ (side * 19349663))()
              const u = slot * pitch - origin + (side === 1 ? 3 : 9) + 3.15 * jitter
              if (u < a + 14 || u > b - 14) continue
              const [px, y, pz] = at(u, side * (half - 1.35), 0.02)
              if (!t.owns(px, pz)) continue
              if (Math.min(px - t.x, pz - t.z, t.x + TILE_SIZE - px, t.z + TILE_SIZE - pz) < 0.15) continue
              if (
                roads.some(
                  (r) =>
                    r !== s &&
                    (roadDistance(px, pz, r) < r.half + 1.35 ||
                      Math.hypot(px - r.x, pz - r.z) < 14 ||
                      Math.hypot(px - r.x - r.ux * r.len, pz - r.z - r.uz * r.len) < 14),
                )
              )
                continue
              result.parkingSlots.push({
                x: px,
                y,
                z: pz,
                yaw: Math.atan2(ux * side, uz * side),
                wide: half > 5,
                seed: (rand() * 2 ** 32) >>> 0,
              })
            }
          if (decorated)
            for (let u = a + 7; u < b - 4; u += 15) {
              const [x, g, z] = at(u, side * (half + 0.74), 0)
              if (!openSite(t, x, z, 9)) continue
              const palm = /Market|Embarcadero/.test(s.name)
              t.plantings.push({
                x,
                g,
                z,
                h: palm ? 10.5 : 8 + rand() * 2,
                r: palm ? 2.25 : 2.85,
                sp: palm ? 'palm' : rand() < 0.5 ? 'plane' : 'maple',
                seed: (rand() * 2 ** 32) >>> 0,
              })
            }
          for (let u = a + 1.5; u < b - 2; u += 34) {
            const [px, y, pz] = at(u, side * (half + 0.58), 0.16)
            if (!t.owns(px, pz) || props >= 4200) continue
            const kind =
              signal && side === -1 && u === a + 1.5 ? 1 : rand() < 0.49 ? 0 : 2 + Math.floor(rand() * 3)
            const before = t.used
            fixture(t, frame(px, y, pz, -side * ux, -side * uz), kind, Math.abs(uz) > 0.71)
            props += t.used - before
          }
        }
    }
  }
}

// Distant buildings keep the long axis of each individual parcel, including the diagonal SoMa grid.
function distant(t: Tile) {
  let spare = t.budget - t.used - t.data.buildings.length * 10
  for (const b of t.data.buildings) {
    const p = b.ring
    let longest = 0,
      ux = 1,
      uz = 0
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const dx = p[i] - p[j],
        dz = p[i + 1] - p[j + 1],
        len = dx * dx + dz * dz
      if (len > longest) {
        longest = len
        ux = dx
        uz = dz
      }
    }
    if (!longest) continue
    const length = Math.sqrt(longest)
    ux /= length
    uz /= length
    let l = Infinity,
      r = -Infinity,
      d = -Infinity,
      k = Infinity
    for (let i = 0; i < p.length; i += 2) {
      const u = ux * p[i] + uz * p[i + 1],
        v = ux * p[i + 1] - uz * p[i]
      l = Math.min(l, u)
      r = Math.max(r, u)
      k = Math.min(k, v)
      d = Math.max(d, v)
    }
    const f = frame(b.x, b.g, b.z, ux, uz),
      s = t.detail,
      h = b.h
    const a = f(l, h, d),
      e = f(r, h, d),
      c = f(r, h, k),
      q = f(l, h, k)
    const A = f(l, -5, d),
      E = f(r, -5, d),
      C = f(r, -5, k),
      Q = f(l, -5, k)
    s.face(a, e, c, q, M.roofTar, b.roof, 0.94, 0.94, true)
    s.face(A, E, e, a, b.mat, b.wall, 0.52, 1)
    s.face(E, C, c, e, b.mat, b.wall, 0.52, 1)
    s.face(C, Q, q, c, b.mat, b.wall, 0.52, 1)
    s.face(Q, A, a, q, b.mat, b.wall, 0.52, 1)
    if (spare > 4 + t.data.trees.length * 2) {
      s.panel(f, l, r, h - 0.14, h + 0.34, d + 0.05, M.granite, b.trim)
      s.panel(f, l + 0.45, r - 0.45, h * 0.48, h * 0.76, d + 0.03, M.metalDark, [0.34, 0.43, 0.49])
      spare -= 4
    }
    if (h > 22 && spare > 12 + t.data.trees.length * 2) {
      for (let y = 4; y < h - 3 && spare > 12 + t.data.trees.length * 2; y += 4) {
        s.panel(f, l + 0.45, r - 0.45, y, y + 2, d + 0.08, M.metalDark, iron)
        s.face(
          f(r, y, k - 0.08),
          f(l, y, k - 0.08),
          f(l, y + 2, k - 0.08),
          f(r, y + 2, k - 0.08),
          M.metalDark,
          iron,
        )
        spare -= 4
      }
    }
  }
  const trees = t.data.trees
  for (let i = 0; i < trees.length; i++) {
    const { x, z, g, h, r, seed } = trees[i]
    const a = seed * 0.007,
      f = frame(x, g, z, Math.cos(a), Math.sin(a))
    if (spare < 2) break
    t.leaf.panel(f, -r, r, h * 0.44, h, 0, 0, [0.78, 0.76, 0.43], 0.48, 0.98)
    spare -= 2
    if (spare > (trees.length - i) * 2) {
      t.leaf.face(
        f(0, h * 0.45, -r),
        f(0, h * 0.45, r),
        f(0, h, r),
        f(0, h, -r),
        0,
        [0.72, 0.8, 0.47],
        0.48,
        0.96,
      )
      spare -= 2
    }
  }
}

function recess(t: Tile, f: Frame, l: number, r: number, y: number, h: number, wood: boolean) {
  const s = t.detail,
    z = -0.22,
    tint: P = wood ? [1, 0.965, 0.87] : iron,
    m = wood ? M.paintedWood : M.metalDark
  s.face(f(l, y, 0), f(l, y, z), f(l, h, z), f(l, h, 0), M.stoneSmooth, cream, 0.78, 0.48)
  s.face(f(r, y, z), f(r, y, 0), f(r, h, 0), f(r, h, z), M.stoneSmooth, cream, 0.78, 0.48)
  s.face(f(l, h, z), f(r, h, z), f(r, h, 0), f(l, h, 0), M.granite, cream, 0.35)
  s.face(f(l, y, 0), f(r, y, 0), f(r, y, z), f(l, y, z), M.granite, cream, 0.96, 0.55)
  s.box(f, l - 0.09, r + 0.09, y - 0.13, y, 0, 0.1, M.granite, cream)
  s.box(f, l - 0.12, r + 0.12, h, h + 0.17, 0, 0.11, M.granite, cream)
  s.panel(f, l, r, y, h, z - 0.035, M.paintedWood, [0.23, 0.18, 0.145], 0.55, 0.45)
  t.glass.panel(f, l, r, y, h, z, 0, pane, 0.36, 0.36)
  const u = (l + r) / 2,
    v = y + 0.48 * (h - y)
  for (const a of [l, r - 0.06]) s.panel(f, a, a + 0.06, y, h, z + 0.05, m, tint)
  for (const b of [y, h - 0.06]) s.panel(f, l, r, b, b + 0.06, z + 0.045, m, tint)
  s.panel(f, u - 0.023, u + 0.023, y, h, z + 0.025, m, tint, 0.96)
  s.panel(f, l, r, v - 0.034, v + 0.034, z + 0.04, m, tint, 0.96)
}

function bay(t: Tile, f: Frame, u: number, w: number, y: number, h: number, b: TileBuilding) {
  const inset = Math.min(0.76, w * 0.235),
    trim = b.style === 'flatiron' ? jade : cream
  const pts = [
    [u, 0],
    [u + inset, 0.98],
    [u + w - inset, 0.98],
    [u + w, 0],
  ]
  for (let i = 0; i < 3; i++) {
    const [l, d] = pts[i],
      [r, e] = pts[i + 1],
      len = Math.hypot(r - l, e - d)
    const at: Frame = (x, h, k) =>
      f(l + ((r - l) * x - (e - d) * k) / len, h, d + ((e - d) * x + (r - l) * k) / len)
    const low = y + 0.61,
      high = h - 0.48
    t.wall.panel(at, 0, len, y, low, 0, b.mat, b.wall)
    t.wall.panel(at, 0, len, high, h, 0, b.mat, b.wall)
    t.detail.panel(at, 0, len, h - 0.22, h, 0.07, M.paintedWood, trim)
    for (const side of [0, len - 0.145])
      t.wall.panel(at, side, side + 0.145, low, high, 0, M.paintedWood, trim)
    recess(t, at, 0.145, len - 0.145, low, high, true)
  }
  const cap = (h: number) => pts.map(([a, b]) => f(a, h, b))
  const [a, e, c, d] = cap(h),
    [A, E, C, D] = cap(y)
  t.wall.face(a, e, c, d, M.roofTar, b.roof)
  t.wall.face(D, C, E, A, M.paintedWood, trim, 0.48)
}

function store(t: Tile, f: Frame, w: number, y: number, b: TileBuilding, full: boolean) {
  const s = t.detail,
    fabric = b.awning ?? jade,
    m = fabric.map((c) => clamp((c - 0.3) * 1.55 + 0.31, 0.055, 0.94)) as P,
    l = 0.22,
    r = w - 0.22,
    h = y + 2.79,
    z = -2.6
  const warm: P = [1.9, 1.33, 0.79],
    oak: P = [0.53, 0.29, 0.12]
  t.wall.panel(f, 0, l, y, h, 0, M.paintedWood, m)
  t.wall.panel(f, r, w, y, h, 0, M.paintedWood, m)
  t.wall.panel(f, 0, w, h, y + 3.7, 0, M.paintedWood, m)
  s.panel(f, l, r, y, h, z, M.stucco, warm)
  s.face(f(l, y, 0), f(l, y, z), f(l, h, z), f(l, h, 0), M.stucco, cream)
  s.face(f(r, y, z), f(r, y, 0), f(r, h, 0), f(r, h, z), M.stucco, cream)
  s.face(f(l, y, 0), f(r, y, 0), f(r, y, z), f(l, y, z), M.paintedWood, oak)
  s.face(f(l, h, z), f(r, h, z), f(r, h, 0), f(l, h, 0), M.stoneSmooth, warm)
  s.panel(f, l + 0.14, r - 0.14, h - 0.15, h - 0.035, -0.59, M.stoneSmooth, [4, 2.8, 1.5])
  s.panel(f, l + 1.5, r - 0.24, y + 0.06, y + 0.92, -1.33, M.paintedWood, oak)
  s.panel(f, l + 1.4, r - 0.15, y + 0.92, y + 1.01, -1.29, M.granite, cream)
  s.face(
    f(l + 1.4, y + 1.01, -1.29),
    f(r - 0.15, y + 1.01, -1.29),
    f(r - 0.15, y + 1.01, -1.9),
    f(l + 1.4, y + 1.01, -1.9),
    M.granite,
    cream,
  )
  t.glass.panel(f, l, r, y + 0.025, h, -0.24, 0, pane, 0.85, 0.85)
  s.panel(f, l + 1.36, r, y, y + 0.34, 0, M.paintedWood, m)
  for (let u = l + 1.36; u < r; u += 2.5)
    s.panel(f, u, Math.min(r, u + 0.096), y, h, -0.19, M.metalDark, iron)
  s.panel(f, l, r, h - 0.57, h - 0.49, -0.16, M.metalDark, iron)
  const count = Math.min(full ? 79 : 13, Math.floor(w / 0.67) * 2 + 1)
  for (let i = 0; i < count; i++) {
    const a = l + ((r - l) * i) / count,
      e = l + ((r - l) * (i + 1)) / count,
      tint = i % 2 ? cream : m
    const A = f(a, y + 2.26, 1.62),
      E = f(e, y + 2.26, 1.62),
      C = f(e, h + 0.06, 0),
      H = f(a, h + 0.06, 0)
    t.wall.face(A, E, C, H, M.fabricAwning, tint, 0.99, 0.59)
    t.wall.face(H, C, E, A, M.fabricAwning, tint, 0.46)
    t.wall.panel(f, a, e, y + 2.01, y + 2.26, 1.62, M.fabricAwning, tint)
  }
  for (const u of [l, r]) {
    const tip = f(u, y + 2.26, 1.62),
      base = f(u, y + 2.26, 0)
    t.wall.face(f(u, h + 0.06, 0), u === l ? base : tip, u === l ? tip : base, null, M.fabricAwning, m)
  }
  if (b.store) {
    const width = Math.min(w - 0.4, b.store.length * 0.39 + 0.98)
    const [ax, y0, az] = f((w - width) / 2, h + 0.115, 0.086),
      [bx, y1, bz] = f((w + width) / 2, h + 0.795, 0.086)
    t.result.signs.push({
      ax,
      az,
      bx,
      bz,
      y0,
      y1,
      text: b.store,
      bg: m,
      fg: cream,
    })
  }
  for (let i = 0; i < 3; i++) {
    const v = y + 1.19 + i * 0.44
    s.panel(f, l + 0.15, r - 0.15, v, v + 0.063, -2.24, M.paintedWood, oak)
    if (!full) continue
    for (let j = 1; j <= 6; j++) {
      const u = l + (w * j) / 8
      s.panel(
        f,
        u,
        u + 0.21,
        v + 0.063,
        v + 0.25 + (j % 2) * 0.12,
        -2.36,
        M.paintedWood,
        j % 2 ? jade : cream,
      )
    }
  }
  const lamps = full ? clamp(Math.round(w / 3.6), 2, 10) : 2
  for (let i = 0; i < lamps; i++) {
    const u = ((i + 0.5) * w) / lamps
    s.panel(f, u, u + 0.022, h - 0.59, h, -0.85, M.metalDark, iron)
    s.tube(f(u, h - 0.75, -0.85), f(u, h - 0.55, -0.85), 0.18, 0.055, M.stoneSmooth, [5.6, 3.7, 1.8])
  }
  if (full && w > 5 && b.seed % 3 === 0) {
    const x = w * 0.64
    s.tube(f(x, y, 1.1), f(x, y + 0.76, 1.1), 0.063, 0.043, M.metalDark, iron)
    s.tube(f(x, y + 0.76, 1.1), f(x, y + 0.81, 1.1), 0.43, 0.43, M.paintedWood, cream, 8)
    s.tube(f(x, y + 0.81, 1.1), f(x, y + 0.815, 1.1), 0.43, 0, M.paintedWood, cream, 8)
    for (const a of [x - 0.72, x + 0.72]) {
      s.box(f, a - 0.2, a + 0.2, y + 0.42, y + 0.47, 0.89, 1.31, M.paintedWood, oak)
      for (const v of [0.94, 1.26]) s.tube(f(a, y, v), f(a, y + 0.42, v), 0.022, 0.022, M.metalDark, iron, 3)
    }
  }
}

function balcony(t: Tile, f: Frame, u: number, y: number, chinese: boolean) {
  const s = t.detail,
    m = chinese ? lacquer : iron,
    l = u - 1.65,
    r = u + 1.65
  s.box(f, l, r, y - 0.12, y, 0, 1, M.metalDark, m)
  s.panel(f, l, r, y + 0.84, y + 0.905, 1, M.metalDark, chinese ? gold : m)
  for (let x = l; x <= r; x += 0.215) s.panel(f, x, x + 0.035, y, y + 0.86, 1, M.metalDark, m)
  for (const x of [l, r]) s.tube(f(x, y + 0.87, 0), f(x, y + 0.87, 1), 0.034, 0.034, M.metalDark, m, 3)
  if (chinese) {
    s.tube(f(l, y + 2.5, 0), f(l, y + 2.5, 1.25), 0.045, 0.045, M.paintedWood, lacquer)
    s.tube(f(l, y + 1.91, 1.14), f(l, y + 2.24, 1.14), 0.19, 0.26, M.fabricAwning, lacquer, 8)
    s.tube(f(l, y + 2.24, 1.14), f(l, y + 2.5, 1.14), 0.26, 0.056, M.metalDark, gold, 8)
  } else {
    for (const x of [l + 0.16, l + 0.76])
      s.tube(f(x, y - 2.9, 1.11), f(x, y + 0.55, 1.11), 0.032, 0.032, M.metalDark, iron, 3)
    for (let h = y - 2.8; h < y + 0.53; h += 0.31)
      s.panel(f, l + 0.16, l + 0.76, h, h + 0.041, 1.12, M.metalDark, iron)
  }
}

function facade(
  t: Tile,
  b: TileBuilding,
  f: Frame,
  w: number,
  base: number,
  y: number,
  roof: number,
  allowance: number,
  secondary = false,
) {
  const start = t.used
  const flat = b.style === 'flatiron',
    tower = b.style === 'tower',
    wood = !tower && b.style !== 'stone'
  const chinese = t.data.hood === 'chinatown' && !flat
  const trim = flat || chinese ? jade : b.trim
  const shop = !secondary && b.shop && allowance >= 140 && w > 3.3 && roof - y >= 3.7
  const sill = shop ? y + 3.7 : y
  if (shop) {
    t.wall.panel(f, 0, w, base, y, 0, M.granite, b.trim, 0.45, 0.75)
    store(t, f, w, y, b, allowance > 420)
  } else {
    t.wall.panel(f, 0, w, base, y, 0, b.mat, b.wall, 0.48, 0.73)
  }
  const avail = () => allowance - (t.used - start)
  const height = roof - sill
  const floors = clamp(Math.round(height / (tower ? 4 : 3.4)), 1, 48)
  const rise = height / floors
  const count = clamp(Math.floor(w / 2.85), 1, 14),
    step = w / count
  const project =
    !secondary && (flat || b.style === 'victorian' || (b.style === 'edwardian' && b.seed % 2 === 0))
  const bayWidth = Math.min(4.3, w * 0.58)
  for (let i = 0; i < floors; i++) {
    const low = sill + i * rise,
      top = low + rise
    const l = low + rise * 0.21,
      h = top - rise * 0.18
    // Keep windows on the remaining storeys before spending the budget on reveals.
    const spare = avail() - (floors - i - 1) * (2 + count * 2) - 16
    const projecting = project && rise > 2.4 && w > 4 && (i > 0 || shop) && spare >= 184 + 2 * count
    if (projecting) {
      t.wall.panel(f, 0, w, low, top, 0, b.mat, b.wall)
      const edge = (w - bayWidth) / 2
      bay(t, f, edge, bayWidth, low, top, b)
      if (edge > 1.55) {
        const n = Math.max(1, Math.round(edge / 3))
        for (const x of [0, w - edge])
          for (let j = 0; j < n; j++)
            t.glass.panel(
              f,
              x + ((j + 0.19) * edge) / n,
              x + ((j + 0.81) * edge) / n,
              l,
              h,
              0.045,
              0,
              pane,
              0.32,
              0.32,
            )
      }
    } else if (rise > 2.4 && w >= 3 && spare >= count * 50 + 6 && i < 6) {
      t.wall.panel(f, 0, w, low, l, 0, b.mat, b.wall)
      t.wall.panel(f, 0, w, h, top, 0, b.mat, b.wall, 0.81, 0.93)
      let prev = 0
      for (let j = 0; j < count; j++) {
        const left = (j + 0.21) * step,
          right = (j + 0.79) * step
        t.wall.panel(f, prev, left, l, h, 0, b.mat, b.wall)
        recess(t, f, left, right, l, h, wood)
        prev = right
      }
      t.wall.panel(f, prev, w, l, h, 0, b.mat, b.wall)
    } else {
      t.wall.panel(f, 0, w, low, top, 0, b.mat, b.wall, 0.78, 0.98)
      if (rise > 1.7 && w >= 2 && avail() >= 2) {
        const n = clamp(
          Math.floor(avail() / (floors - i) / 2) - 1,
          Math.min(count, Math.ceil(w / 6), Math.floor(avail() / 2)),
          count,
        )
        for (let j = 0; j < n; j++)
          t.glass.panel(f, ((j + 0.18) * w) / n, ((j + 0.82) * w) / n, l, h, 0.055, 0, pane, 0.29, 0.29)
        if (spare >= 2 * n + 4) {
          t.detail.panel(f, 0, w, l - 0.145, l, 0.12, M.granite, trim)
          t.detail.panel(f, 0, w, h, h + 0.11, 0.11, M.granite, trim)
        }
      }
    }
    if (avail() < 3 && i + 1 < floors) {
      t.wall.panel(f, 0, w, top, roof, 0, b.mat, b.wall)
      break
    }
  }
  if (!secondary && !shop && w > 3 && roof - y > 2.6 && allowance >= 14) {
    t.detail.panel(f, 0.34, 1.63, y, y + 2.46, 0.13, M.paintedWood, iron)
    t.glass.panel(f, 0.47, 1.5, y + 1.04, y + 2.26, 0.15, 0, pane, 0.37, 0.37)
  }
  if (allowance >= 22) {
    t.wall.box(f, -0.055, w + 0.055, roof - 0.21, roof + 0.37, -0.18, 0.32, M.granite, trim)
    if (chinese) {
      t.detail.panel(f, 0, w, roof - 0.48, roof - 0.21, 0.11, M.paintedWood, lacquer)
      t.detail.panel(f, 0, w, roof - 0.28, roof - 0.22, 0.13, M.metalDark, gold)
    }
  }
  if (secondary) return
  if (allowance > 200 && !tower) {
    for (let u = 0.2; u < w - 0.16; u += Math.max(0.52, w / 26))
      t.detail.panel(f, u, u + 0.16, roof - 0.42, roof - 0.2, 0.165, M.granite, trim)
  }
  if (
    (chinese || b.style === 'brick' || b.style === 'edwardian') &&
    !project &&
    w > 5 &&
    roof - y >= 6.6 &&
    allowance >= 276
  ) {
    balcony(t, f, w * 0.5, y + 3.7, chinese)
    if (roof - y > 10 && allowance > 570) balcony(t, f, w * 0.5, y + 7.1, chinese)
  }
  if (flat) {
    const x = w * 0.5,
      d = -2.25
    const tiers = [
      [0, 2.26],
      [0.36, 2.56],
      [0.57, 2.24],
      [2.36, 2.24],
      [2.6, 2.61],
      [3.36, 2.25],
      [4, 1.45],
      [4.52, 0.22],
      [6, 0],
    ]
    for (let i = 1; i < tiers.length; i++) {
      const [a, r] = tiers[i - 1],
        [c, s] = tiers[i]
      t.wall.tube(f(x, roof + a, d), f(x, roof + c, d), r, s, M.metalDark, i === 3 ? iron : jade, 16)
    }
    for (let i = 0; i < 12; i++) {
      const u = x + Math.cos((i * tau) / 12) * 2.26,
        v = d + Math.sin((i * tau) / 12) * 2.26
      t.wall.tube(f(u, roof + 0.41, v), f(u, roof + 2.42, v), 0.105, 0.105, M.metalDark, jade, 4)
    }
  } else if (allowance > 142 && w > 7) {
    const u = w * 0.5
    t.wall.box(f, u - 1.44, u + 1.44, roof, roof + 1.17, -4.4, -2.16, M.concrete, b.trim)
    t.detail.panel(f, u - 1.23, u + 1.23, roof + 0.21, roof + 0.99, -2.12, M.metalDark, iron)
    for (let j = 1; j <= 4; j++)
      t.detail.panel(
        f,
        u - 1.23,
        u + 1.23,
        roof + 0.18 + j * 0.16,
        roof + 0.23 + j * 0.16,
        -2.09,
        M.granite,
        b.trim,
      )
  }
}

function architecture(t: Tile, roads: Road[], reserve: number) {
  const { buildings } = t.data
  const plans = []
  let shells = 0
  for (const b of buildings) {
    const p = b.ring,
      ring: number[] = []
    let radius = 0,
      front = 0,
      best = -Infinity
    for (let i = 0; i < p.length; i += 2) {
      ring.push(b.x + p[i], b.z + p[i + 1])
      radius = Math.max(radius, p[i] ** 2 + p[i + 1] ** 2)
    }
    radius = Math.sqrt(radius)
    t.result.colliders.push({ x: b.x, z: b.z, r: radius, h: b.h, ring })
    const exposure = new Set<number>()
    const nearby = roads.filter((s) => {
      const a = b.x - s.x,
        c = b.z - s.z,
        u = clamp(a * s.ux + c * s.uz, 0, s.len)
      return (a - u * s.ux) ** 2 + (c - u * s.uz) ** 2 < (radius + s.half + 14) ** 2
    })
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const dx = ring[j] - ring[i],
        dz = ring[j + 1] - ring[i + 1],
        w = Math.sqrt(dx * dx + dz * dz)
      if (w < 0.01) continue
      let score = Math.min(w, 24) * 0.005
      for (const road of nearby) {
        const a = ring[i] + dx * 0.5 - road.x,
          c = ring[i + 1] + dz * 0.5 - road.z
        const u = clamp(a * road.ux + c * road.uz, 0, road.len),
          x = u * road.ux - a,
          z = u * road.uz - c
        if (z * dx - x * dz <= 0) continue
        const align = Math.abs(dx * road.ux + dz * road.uz) / w
        const dist = Math.sqrt(x * x + z * z) - road.half
        score = Math.max(
          score,
          (Math.min(w, 12) * align ** 3 * (road.major ? 1.4 : 1)) / (2 + Math.abs(dist - 3)),
        )
      }
      if (score > 0.29 && w > 2.5) exposure.add(i)
      if (score > best) {
        front = i
        best = score
      }
    }
    let distance = Infinity
    for (const p of SF_DESTINATIONS) distance = Math.min(distance, (b.x - p.x) ** 2 + (b.z - p.z) ** 2)
    const weight = (b.shop ? 3 : b.style === 'victorian' ? 2 : 1) + Math.min(2, best) + Math.min(3, b.h / 23)
    const close = distance < (78 + Math.min(25, radius)) ** 2 || b.style === 'flatiron'
    const priority =
      b.style === 'flatiron' ? 1e6 : close ? 200 + weight - distance / 250 : weight + (b.seed % 997) * 0.004
    plans.push({ b, front, ring, priority, exposure, close, distance })
    shells += ring.length * 1.5 - 2
  }
  plans.sort((a, b) => b.priority - a.priority)
  let remaining = t.budget - t.used - reserve - shells
  for (let k = 0; k < plans.length; k++) {
    const { b, front, ring, exposure, close, distance } = plans[k]
    const roof = b.g + b.h,
      top = (i: number): P => [ring[i], roof, ring[i + 1]]
    const tris = Earcut.triangulate(ring)
    for (let i = 0; i < tris.length; i += 3)
      t.wall.face(
        top(tris[i] * 2),
        top(tris[i + 2] * 2),
        top(tris[i + 1] * 2),
        null,
        M.roofTar,
        b.roof,
        0.9,
        0.95,
        true,
      )
    const left = plans.length - k
    const free = remaining - left * 6
    const rich = close && free > 0
    const spend = Math.min(
      Math.max(0, free),
      rich
        ? distance < 60 ** 2 || b.style === 'flatiron'
          ? 3800
          : 2400
        : k % 5 === 0
          ? 700
          : b.shop
            ? 180
            : 96,
    )
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const a = top(i),
        c = top(j)
      const g0 = t.y(a[0], a[2]),
        g1 = t.y(c[0], c[2])
      const base = Math.min(g0, g1, b.g) - 1.2
      const dx = c[0] - a[0],
        dz = c[2] - a[2],
        w = Math.hypot(dx, dz)
      if (w < 0.01) continue
      const f = frame(a[0], 0, a[2], dx / w, dz / w)
      const secondary = i !== front
      const street = exposure.has(i)
      const y = Math.min(roof - 0.2, Math.max(g0, g1) + 0.16)
      const available = remaining - left * 6
      const allowance = secondary
        ? rich && street && w > 3 && roof - y > 2.5
          ? Math.min(available - spend, distance < 60 ** 2 ? 2250 : 980)
          : 0
        : Math.min(available, spend)
      const before = t.used
      if (allowance >= 22) {
        facade(t, b, f, w, base, y, roof, allowance, secondary)
      } else {
        t.wall.face([a[0], base, a[2]], [c[0], base, c[2]], c, a, b.mat, b.wall, 0.58, 0.98)
        if (w > 2.2 && (!secondary || ((street || b.h > 24) && available > 16))) {
          const floors = clamp(Math.round(b.h / 3.7), 1, 10)
          for (let floor = 0; floor < floors; floor++) {
            if (remaining - (t.used - before - 2) < (floor === 0 && !secondary ? 2 : left * 2 + 2)) break
            const low = b.g + ((floor + 0.23) * b.h) / floors
            const panes = clamp(
              Math.floor((available - (t.used - before)) / (2 * (floors - floor))),
              1,
              Math.ceil(w / 4.2),
            )
            for (let j = 0; j < panes; j++)
              t.glass.panel(
                f,
                ((j + 0.16) * w) / panes,
                ((j + 0.84) * w) / panes,
                low,
                low + Math.min(2.35, (0.55 * b.h) / floors),
                0.075,
                0,
                pane,
                0.32,
                0.32,
              )
          }
        }
        if (w > 3 && available > 40 && (street || rich)) {
          t.detail.panel(f, 0, w, roof - 0.23, roof + 0.1, 0.12, M.granite, b.trim)
          for (const u of [0, w - 0.32])
            t.detail.box(f, u, u + 0.32, base, roof - 0.23, 0, 0.1, b.mat, b.wall)
        }
      }
      remaining -= t.used - before - 2
    }
  }
}

function tree(t: Tile, tree: TileTree, allowance: number) {
  const { x, z, h, sp, g, seed } = tree
  const park = t.data.parks.some((p) => inside(p.ring, x, z))
  const r = tree.r * (sp === 'palm' ? 1.42 : park ? 1 : 1.16)
  const s = t.wall,
    rand = random(seed),
    palm = sp === 'palm'
  const base: P = [x, g - 0.18, z]
  const f = frame(x, g, z)
  const radius = Math.min(0.245, h * 0.022)
  const rich = allowance >= 52
  if (!park && allowance >= 20) {
    const pit = (u: number, v: number, y: number): P => [x + u, t.y(x + u, z + v) + y, z + v]
    const a = pit(-0.61, 0.61, 0.168),
      b = pit(0.61, 0.61, 0.168),
      c = pit(0.61, -0.61, 0.168),
      d = pit(-0.61, -0.61, 0.168)
    const center = pit(0, 0, 0.094)
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ])
      t.detail.face(p, q, center, null, M.soil, bark, 0.76, 0.42, true)
    t.paint.face(
      pit(-1.5, 1.05, 0.18),
      pit(1.5, 1.05, 0.18),
      pit(1.5, -1.05, 0.18),
      pit(-1.5, -1.05, 0.18),
      D.leaves,
      gold,
      0.91,
    )
  }
  const top = f((rand() - 0.5) * 0.36, h * (palm ? 0.79 : 0.43), (rand() - 0.5) * 0.27)
  if (palm) {
    const full = allowance >= 230
    const segments = full ? 5 : 3
    let prev = base
    for (let i = 1; i <= segments; i++) {
      const u = i / segments
      const next: P = [
        x + (top[0] - x) * u + Math.sin(u * Math.PI) * h * 0.032,
        g + 0.79 * h * u,
        z + (top[2] - z) * u,
      ]
      s.tube(
        prev,
        next,
        0.34 - 0.04 * u,
        i === segments ? 0.35 : 0.28,
        M.bark,
        [0.74, 0.59, 0.42],
        full ? 6 : 5,
      )
      prev = next
    }
    const count = full ? 18 : 14
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + seed,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const layer = i % 3
      const length = r * (1.13 - 0.15 * layer + rand() * 0.18)
      const frond = (u: number, d: number): P => [
        top[0] + dx * u * length - dz * d,
        top[1] + r * u * (1.48 + 0.48 * layer - 2.05 * u) - Math.abs(d) * 0.32,
        top[2] + dz * u * length + dx * d,
      ]
      const n = full ? 3 : 2
      const color: P = layer === 0 ? [0.79, 0.72, 0.29] : layer === 1 ? [0.61, 0.76, 0.31] : [0.8, 0.91, 0.39]
      for (let j = 0; j < n; j++) {
        const u = j / n,
          v = (j + 1) / n,
          p = 0.13 + Math.sin(u * Math.PI) * 0.56,
          q = 0.13 + Math.sin(v * Math.PI) * 0.56
        t.leaf.face(frond(u, -p), frond(u, p), frond(v, q), frond(v, -q), 0, color, 0.67, 0.98)
        if (full && j === 1)
          for (const side of [-1, 1]) {
            const tip = frond(v + 0.14, side * 0.83)
            tip[1] -= 0.36
            t.leaf.face(frond(u, side * 0.04), frond(v, side * 0.08), tip, null, 0, color, 0.89, 0.6)
          }
      }
    }
    return
  }
  s.tube(base, top, radius * 1.34, radius * 0.72, M.bark, bark, rich ? 5 : 3)
  const branches = rich ? 4 : allowance >= 30 ? 3 : 2
  const sprays = rich ? 5 : allowance >= 30 ? 2 : 1
  const tint: P = sp === 'maple' ? [1, 0.52, 0.13] : sp === 'ficus' ? [0.57, 0.78, 0.39] : [0.84, 0.78, 0.32]
  for (let i = 0; i < branches; i++) {
    const a = (i * tau) / branches + rand() * 0.67
    const tip = f(Math.cos(a) * r * 0.54, h * (0.63 + 0.2 * rand()), Math.sin(a) * r * 0.54)
    if (allowance >= 30) s.tube(top, tip, radius * 0.66, 0.024, M.bark, bark, 3)
    else
      s.face([top[0] - 0.09, top[1], top[2]], [top[0] + 0.09, top[1], top[2] + 0.05], tip, null, M.bark, bark)
    for (let j = 0; j < sprays; j++) {
      const u = a + j * 2.4,
        dx = Math.cos(u),
        dz = Math.sin(u),
        w = r * (rich ? 0.62 : 0.78)
      const at = frame(
        tip[0] + dx * r * 0.24,
        tip[1] + (rand() - 0.5) * h * 0.21,
        tip[2] + dz * r * 0.24,
        dx,
        dz,
      )
      const v = w * (rand() - 0.5)
      t.leaf.face(
        at(-w, -w, -v),
        at(w, -w, -v),
        at(w, w, v),
        at(-w, w, v),
        0,
        rand() < 0.14 ? gold : tint,
        0.46,
        0.97,
      )
    }
  }
}

export function buildTileGeometry(
  tile: CityTileData,
  terrain: CityTerrainData,
  lod: TileLOD,
): TileBuildResult {
  const start = performance.now(),
    t = new Tile(tile, terrain, lod)
  const roads = segments(tile)
  parks(t, roads)
  streets(t, roads)
  if (t.near) {
    const focus = SF_DESTINATIONS.find((p) => t.owns(p.x, p.z))
    const trees = tile.trees.filter((tree) => !roads.some((r) => roadDistance(tree.x, tree.z, r) < r.half))
    trees.push(...t.plantings)
    if (focus)
      trees.sort(
        (a, b) => (a.x - focus.x) ** 2 + (a.z - focus.z) ** 2 - (b.x - focus.x) ** 2 - (b.z - focus.z) ** 2,
      )
    let palms = 0
    for (const tree of trees) if (tree.sp === 'palm') palms++
    // A palm always keeps its layered crown. Spend the remaining canopy budget nearest the destination.
    let minimum = trees.length * 12 + palms * (92 - 12)
    const reserve = Math.min(minimum + (trees.length - palms) * 68 + palms * 118, minimum + 23000)
    architecture(t, roads, reserve)
    for (const plant of trees) {
      const palm = plant.sp === 'palm'
      minimum -= palm ? 92 : 12
      const spare = t.budget - t.used - minimum
      tree(
        t,
        plant,
        palm ? (spare >= 230 ? 230 : 92) : spare >= 80 ? 80 : spare >= 42 ? 42 : spare >= 18 ? 20 : 12,
      )
    }
  } else distant(t)
  if (t.near) t.wall.finish(t.result)
  t.detail.finish(t.result)
  t.paint.finish(t.result)
  t.glass.finish(t.result)
  t.leaf.finish(t.result)
  t.result.buildMs = performance.now() - start
  return t.result
}
