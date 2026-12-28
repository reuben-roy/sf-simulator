import initJolt from 'jolt-physics'
import { seeded } from '../src/seeded'
import { equilibrium } from '../src/structures/support'
import { bearing } from '../src/structures/lattice'
import {
  type Q,
  type V,
  type XZ,
  plus,
  minus,
  scale,
  dot,
  cross,
  length,
  norm,
  turn,
  yawQ,
  clamp,
} from '../src/structures/model'
import { SOLID_INDEX as M, type TileBuilding } from './city-contracts'
import type {
  DestructionDebrisBody as Piece,
  DestructionImpactRequest as Strike,
  DestructionSiteSnapshot,
  DestructionStrikeResult as Result,
  ExposedFloorDeck,
} from './gameplay-contracts'

export type Parcel = {
  building: TileBuilding
  tileKey: string
  triangles: number[][]
}
export type Patch = {
  x: number
  z: number
  step: number
  heights: Float32Array
}
type Bay = {
  x: number
  z: number
  ux: number
  uz: number
  width: number
  edge: number
}
type Post = { x: number; z: number; edge: number; share: number }
type Deck = ExposedFloorDeck & { triangles: number[] }
type BuriedSlab = { center: V; size: V; axis: V; normal: V }
export type Site = DestructionSiteSnapshot & {
  rise: number
  bays: Bay[]
  posts: Post[]
  missing: number[]
  exposedDecks: Deck[]
  wear: [number, number][]
  failure: number
  mound?: { triangles: Float32Array; peak: V; baseY: number[]; slabs: BuriedSlab[] }
  neighborCollapsed: boolean
}
export type Command =
  | {
      type: 'strike'
      id: number
      req: Strike
      nearby: Parcel[]
      patches: Patch[]
    }
  | { type: 'step'; dt: number }
  | { type: 'prime'; parcel: Parcel }
  | {
      type: 'restore'
      sites: Site[]
      rubble: Piece[]
      nearby: Parcel[]
      patches: Patch[]
    }
export type Event =
  | { type: 'ready' }
  | {
      type: 'frame'
      replacements: Replacement[]
      sites: Site[]
      lean: [number, number][]
      spawned: Piece[]
      retired: number[]
      poses: Float32Array<ArrayBuffer>
      dust: V[]
      cascades: number
      reply?: { id: number; result: Result }
      tick: boolean
    }
type Frame = Extract<Event, { type: 'frame' }>
type Body = initJolt.Body
type Moving = { piece: Piece; body: Body; age: number }
const zero: V = [0, 0, 0],
  identity: Q = [0, 0, 0, 1]
const maxPieces = 280
const read = (v: initJolt.Vec3 | initJolt.RVec3): V => [v.GetX(), v.GetY(), v.GetZ()]
const floorCount = (b: TileBuilding) => Math.max(1, Math.round(b.h / 3.4))
const ringOf = (b: TileBuilding) => b.ring.map((v, i) => v + (i % 2 ? b.z : b.x))
function inside(r: number[], x: number, z: number) {
  let hit = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < r[i] + ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]))
      hit = !hit
  return hit
}

function frame({ building: b, tileKey }: Parcel): Site {
  const bays: Bay[] = [],
    posts: Post[] = [],
    ring = ringOf(b)
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity,
    area = 0
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const x = ring[i],
      z = ring[i + 1]
    area += ring[j] * z - ring[j + 1] * x
    x0 = Math.min(x0, x)
    z0 = Math.min(z0, z)
    x1 = Math.max(x1, x)
    z1 = Math.max(z1, z)
  }
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length,
      a = area > 0 ? j : i,
      c = area > 0 ? i : j
    const x = ring[a],
      z = ring[a + 1],
      dx = ring[c] - x,
      dz = ring[c + 1] - z,
      w = Math.hypot(dx, dz)
    if (w < 0.02) continue
    const n = Math.max(1, Math.round(w / 3.05))
    for (let k = 0; k < n; k++) {
      bays.push({
        x: x + (dx * k) / n,
        z: z + (dz * k) / n,
        ux: dx / w,
        uz: dz / w,
        width: w / n,
        edge: i,
      })
      posts.push({
        x: x + (dx * k) / n,
        z: z + (dz * k) / n,
        edge: i,
        share: 0.58,
      })
    }
  }
  const pitch = Math.max(4.6, (x1 - x0) / 15, (z1 - z0) / 15)
  const nx = Math.max(1, Math.round((x1 - x0) / pitch)),
    nz = Math.max(1, Math.round((z1 - z0) / pitch))
  for (let i = 1; i < nx; i++)
    for (let j = 1; j < nz; j++) {
      const x = x0 + (i * (x1 - x0)) / nx,
        z = z0 + (j * (z1 - z0)) / nz
      if (inside(ring, x, z) && !posts.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 3))
        posts.push({ x, z, edge: -1, share: 1 })
    }
  // Assign occupied floor area to the nearest post. The small edge load
  // accounts for wall weight even on a very narrow return of the facade.
  const sample = Math.max(0.9, (x1 - x0) / 56, (z1 - z0) / 56)
  for (const p of posts) p.share = p.edge < 0 ? 0.4 : 1.55
  for (let x = x0 + sample / 2; x < x1; x += sample)
    for (let z = z0 + sample / 2; z < z1; z += sample) {
      if (!inside(ring, x, z)) continue
      let best = Infinity,
        nearest: Post | undefined
      for (const p of posts) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2
        if (d < best) {
          best = d
          nearest = p
        }
      }
      if (nearest) nearest.share += sample * sample
    }
  const levels = floorCount(b)
  return {
    siteId: b.id,
    tileKey,
    building: b,
    topHeight: b.h,
    originalHeight: b.h,
    intactRatio: 1,
    tiltAngle: 0,
    tiltAxis: [1, 0],
    breachedFloors: [],
    severedColumns: [],
    totalColumns: posts.length * levels,
    collapsed: false,
    glassShattered: [],
    craters: [],
    exposedDecks: [],
    settledRubbleCount: 0,
    activeRubbleCount: 0,
    structuralStress: 0,
    collapsing: false,
    posts,
    bays,
    rise: b.h / levels,
    missing: [],
    wear: [],
    failure: -1,
    neighborCollapsed: false,
  }
}

// Subtract each circular cut as a sequence of convex half planes. This also
// handles overlapping cuts and cuts that cross a concave footprint edge.
function subtract(poly: XZ[], [cx, cz, r]: V): XZ[][] {
  const parts: XZ[][] = []
  if (
    poly.every((p) => p[0] > cx + r) ||
    poly.every((p) => p[0] < cx - r) ||
    poly.every((p) => p[1] > cz + r) ||
    poly.every((p) => p[1] < cz - r)
  )
    return [poly]
  const steps = 32
  for (let i = 0; i < steps; i++) {
    const a = (i * 2 * Math.PI) / steps,
      dx = Math.cos(a),
      dz = Math.sin(a)
    if (poly.every((p) => (p[0] - cx) * dx + (p[1] - cz) * dz >= r - 1e-7)) return [poly]
  }
  for (let i = 0; i < steps && poly.length >= 3; i++) {
    const a = (i * 2 * Math.PI) / steps,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const keep: XZ[] = [],
      cut: XZ[] = []
    let p = poly.at(-1)!,
      u = (p[0] - cx) * dx + (p[1] - cz) * dz - r
    for (const q of poly) {
      const v = (q[0] - cx) * dx + (q[1] - cz) * dz - r
      if (v > 0 !== u > 0) {
        const t = u / (u - v),
          cross: XZ = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        keep.push(cross)
        cut.push(cross)
      }
      ;(v > 0 ? keep : cut).push(q)
      p = q
      u = v
    }
    if (keep.length >= 3) parts.push(keep)
    poly = cut
  }
  return parts
}
function decks(s: Site, parcel: Parcel) {
  const b = s.building,
    ring = ringOf(b),
    top = Math.round(s.topHeight / s.rise)
  const floors = new Set([top])
  for (const k of s.breachedFloors)
    if (k < top) {
      floors.add(k)
      floors.add(k + 1)
    }
  s.exposedDecks = []
  if (!top) return
  for (const k of floors) {
    const y = b.g + k * s.rise,
      holes: V[] = [],
      triangles: number[] = []
    if (k)
      for (const c of s.craters) {
        const r2 = (c.radius * 0.76) ** 2 - (c.world[1] - y) ** 2
        if (r2 > 0.04) holes.push([c.world[0], c.world[2], Math.sqrt(r2)])
      }
    for (const tri of parcel.triangles) {
      let parts = [tri.map((i): XZ => [ring[i * 2], ring[i * 2 + 1]])]
      for (const hole of holes) parts = parts.flatMap((p) => subtract(p, hole))
      for (const p of parts) for (let j = 2; j < p.length; j++) triangles.push(...p[0], ...p[j], ...p[j - 1])
    }
    s.exposedDecks.push({ y, ring, holes, triangles })
  }
}

function solve(s: Site, point: V) {
  const { posts, building: b } = s,
    n = posts.length,
    top = Math.round(s.topHeight / s.rise)
  const wear = new Map(s.wear)
  const incoming = new Float64Array(n)
  let failure = -1,
    stress = 0
  for (let k = top - 1; k >= 0; k--) {
    const capacity = new Float64Array(n),
      loads = new Float64Array(n),
      active = new Set<number>()
    const edge = new Map<number, [number, number]>(),
      supports: XZ[] = []
    let total = 0,
      x = 0,
      z = 0
    for (let i = 0; i < n; i++) {
      const p = posts[i],
        loss = wear.get(k * n + i) ?? 0
      const f = (loads[i] = incoming[i] + p.share)
      total += f
      x += f * p.x
      z += f * p.z
      if (p.edge >= 0) {
        const counts = edge.get(p.edge) ?? [0, 0]
        counts[0]++
        if (loss >= 1) counts[1]++
        edge.set(p.edge, counts)
      }
      if (loss >= 1) continue
      active.add(i)
      supports.push([p.x, p.z])
      capacity[i] = p.share * (floorCount(b) - k) * 2.65 * (1 - loss) ** 1.25
    }
    if (!active.size) {
      failure = k
      stress = 2
      continue
    }
    const centre: XZ = [x / total, z / total],
      pivot = bearing(supports, centre)
    const moment = Math.hypot(centre[0] - pivot[0], centre[1] - pivot[1])
    const reactions = equilibrium(posts, capacity, loads, active, pivot, total)
    let ratio = 0,
      yielded = false
    for (const i of active) {
      const load = reactions[i] / capacity[i]
      ratio = Math.max(ratio, load)
      if (load > 1.001 && wear.has(k * n + i)) {
        wear.set(k * n + i, 1)
        yielded = true
      }
    }
    if (yielded) {
      k++
      continue
    }
    const side = [...edge.values()].some(([all, lost]) => lost >= 2 && lost / all > 0.42)
    stress = Math.max(stress, ratio, moment / 0.35, side ? 1.1 : 0)
    if (moment > 0.35 || ratio > 1 || side) failure = k
    incoming.set(reactions)
  }
  s.wear = [...wear]
  s.severedColumns = s.wear.filter(([, v]) => v >= 1).map(([id]) => id)
  s.structuralStress = stress
  if (s.intactRatio < 0.2) failure = 0
  if (failure < 0) return false
  const dx = point[0] - b.x,
    dz = point[2] - b.z,
    l = Math.hypot(dx, dz)
  s.tiltAxis = l > 0.01 ? [dz / l, -dx / l] : [1, 0]
  s.failure = failure
  s.collapsing = true
  return true
}

const steel: V = [0.32, 0.27, 0.23],
  rust: V = [0.53, 0.31, 0.19],
  stone: V = [0.64, 0.61, 0.54],
  ash: V = [0.34, 0.31, 0.27],
  wood: V = [0.68, 0.4, 0.21],
  pane: V = [0.7, 0.83, 0.9]
const up: V = [0, 1, 0],
  right: V = [1, 0, 0]
const tau = 2 * Math.PI

export type Surface = {
  kind: 'solid' | 'glass' | 'deck' | 'lamps'
  moving: boolean
  vertices: Float32Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
}
export type Replacement = { siteId: number; surfaces: Surface[]; lamps: V[] }

const sides = [
  [0, 2, 3, 1],
  [4, 5, 7, 6],
  [1, 3, 7, 5],
  [0, 4, 6, 2],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
]
class Batch {
  vertices: Float32Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
  corners: V[] = Array.from({ length: 8 }, () => [0, 0, 0])
  size = 0
  count = 0
  constructor(
    private site?: Site,
    capacity = 256,
  ) {
    this.vertices = new Float32Array(14 * capacity)
    this.indices = new Uint32Array(Math.ceil(capacity * 1.5))
  }
  face(a: V, b: V, c: V, d: V | null, mat: number, tint: V, ao = 0.94, crevices?: number[]) {
    const base = this.size / 14
    if (this.size + 56 > this.vertices.length) {
      const next = new Float32Array(this.vertices.length * 2)
      next.set(this.vertices)
      this.vertices = next
    }
    if (this.count + 6 > this.indices.length) {
      const next = new Uint32Array(this.indices.length * 2)
      next.set(this.indices)
      this.indices = next
    }
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      e = d ?? c
    const ex = e[0] - a[0],
      ey = e[1] - a[1],
      ez = e[2] - a[2]
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez,
      nz = dx * ey - dy * ex
    const inv = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    const w = mat < 0 ? 1 : Math.sqrt(dx * dx + dy * dy + dz * dz),
      h = mat < 0 ? 1 : Math.sqrt(ex * ex + ey * ey + ez * ez)
    const planar = !d && (crevices || (!dy && !ey))
    const v = this.vertices
    for (let i = 0; i < (d ? 4 : 3); i++) {
      const p = i === 0 ? a : i === 1 ? b : i === 2 ? c : d!
      let shade = crevices?.[i] ?? 1
      if (this.site && mat >= 0)
        for (let k = 0; k < this.site.craters.length; k++) {
          const scar = this.site.craters[k]
          const x = p[0] - scar.world[0],
            y = p[1] - scar.world[1],
            z = p[2] - scar.world[2]
          const r2 = x * x + y * y + z * z,
            inner = scar.radius * 1.06,
            band = 1.8 + scar.radius * 0.58
          if (r2 > (inner + band) ** 2) continue
          const f = Math.max(0, (Math.sqrt(r2) - inner) / band)
          shade = Math.min(shade, 0.045 + 0.955 * f * f * (3 - 2 * f))
        }
      let j = this.size
      v[j++] = p[0]
      v[j++] = p[1]
      v[j++] = p[2]
      v[j++] = nx * inv
      v[j++] = ny * inv
      v[j++] = nz * inv
      v[j++] = planar ? p[0] : i === 1 || i === 2 ? w : 0
      v[j++] = planar ? p[2] : i >= 2 ? h : 0
      v[j++] = tint[0] * shade
      v[j++] = tint[1] * shade
      v[j++] = tint[2] * shade
      v[j++] = ao * (0.35 + 0.65 * shade)
      v[j++] = Math.max(mat, 0)
      v[j++] = 0.35
      this.size = j
    }
    this.indices[this.count++] = base
    this.indices[this.count++] = base + 1
    this.indices[this.count++] = base + 2
    if (d) {
      this.indices[this.count++] = base
      this.indices[this.count++] = base + 2
      this.indices[this.count++] = base + 3
    }
  }
  box(p: V, size: V, mat: number, tint: V, x: V = right, y: V = up) {
    const u = scale(x, size[0] * 0.5),
      v = scale(y, size[1] * 0.5),
      w = scale(cross(x, y), size[2] * 0.5)
    const points = this.corners
    for (let i = 0; i < 8; i++) {
      const corner = points[i]
      for (let k = 0; k < 3; k++)
        corner[k] = p[k] + (i & 1 ? u[k] : -u[k]) + (i & 2 ? v[k] : -v[k]) + (i & 4 ? w[k] : -w[k])
    }
    for (let i = 0; i < 6; i++) {
      const f = sides[i]
      this.face(points[f[0]], points[f[1]], points[f[2]], points[f[3]], mat, tint)
    }
  }
  rod(a: V, b: V, width: number, mat: number, tint: V) {
    const axis = norm(minus(b, a)),
      y = norm(cross(axis, Math.abs(axis[1]) > 0.9 ? right : up))
    this.box(scale(plus(a, b), 0.5), [length(minus(b, a)), width, width], mat, tint, axis, y)
  }
}

function fracture(batch: Batch, a: V, b: V, inward: V, normal: V, random: () => number) {
  const side = minus(b, a),
    n = Math.max(2, Math.ceil(length(side) * 2.45))
  for (let j = 0; j < n; j++) {
    const start = plus(a, scale(side, j / n)),
      end = plus(start, scale(side, 1 / n))
    const depth = 0.07 + random() * 0.41 + 0.42 * Math.abs(0.5 - j / n)
    const tip = plus(
      plus(start, scale(side, (0.25 + random() * 0.5) / n)),
      plus(scale(inward, depth), scale(normal, random() * 0.13)),
    )
    const width = length(side) / n
    const center = plus(
      plus(start, scale(side, 0.5 / n)),
      plus(scale(inward, depth * 0.28), scale(normal, -0.05)),
    )
    batch.box(
      center,
      [width * 0.97, depth * 0.66, 0.18 + random() * 0.26],
      random() < 0.46 ? M.brickOld : M.concrete,
      random() > 0.5 ? stone : ash,
      norm(side),
      inward,
    )
    const back = plus(tip, scale(normal, -0.21))
    batch.face(tip, end, start, null, M.concrete, random() < 0.5 ? stone : ash)
    batch.face(tip, end, back, null, M.granite, ash)
    batch.face(start, tip, back, null, M.concrete, stone)
    if (random() > 0.64) {
      const kink = plus(back, scale(inward, 0.17 + random() * 0.21))
      batch.rod(plus(start, scale(normal, -0.1)), kink, 0.035, M.metalDark, rust)
      batch.rod(
        kink,
        plus(kink, plus(scale(normal, random() * 0.35), scale(side, (random() - 0.5) * 0.29))),
        0.029,
        M.metalDark,
        steel,
      )
    }
  }
}

function makeMound(s: Site, parcel: Parcel, ground: (x: number, z: number) => number) {
  const b = s.building,
    ring = ringOf(b)
  const height = clamp(1.65 + b.h * 0.098, 1.8, 4.8)
  const vertices: V[] = []
  let span = 0
  for (let i = 0; i < ring.length; i += 2) {
    vertices.push([ring[i], 0, ring[i + 1]])
    span = Math.max(span, Math.hypot(b.ring[i], b.ring[i + 1]))
  }
  const splitAt = Math.max(1.85, span / 12) ** 2
  const midpoint = new Map<number, number>(),
    faces: number[] = []
  function distance(a: V, c: V) {
    return (a[0] - c[0]) ** 2 + (a[2] - c[2]) ** 2
  }
  function split(i: number, j: number, k: number) {
    const a = vertices[i],
      c = vertices[j],
      d = vertices[k]
    const ac = distance(a, c),
      cd = distance(c, d),
      da = distance(d, a)
    if (Math.max(ac, cd, da) <= splitAt) {
      faces.push(i, j, k)
      return
    }
    if (cd > ac && cd >= da) [i, j, k] = [j, k, i]
    else if (da > ac) [i, j, k] = [k, i, j]
    const key = Math.min(i, j) * 0x1000000 + Math.max(i, j)
    let m = midpoint.get(key)
    if (m === undefined) {
      m = vertices.length
      midpoint.set(key, m)
      vertices.push(scale(plus(vertices[i], vertices[j]), 0.5))
    }
    split(i, m, k)
    split(m, j, k)
  }
  for (const [a, c, d] of parcel.triangles) split(a, d, c)
  const depths = vertices.map(([x, , z]) => {
    let d = Infinity
    for (const bay of s.bays) {
      const u = x - bay.x,
        v = z - bay.z
      const t = clamp(u * bay.ux + v * bay.uz, 0, bay.width)
      d = Math.min(d, (u - bay.ux * t) ** 2 + (v - bay.uz * t) ** 2)
    }
    return Math.sqrt(d)
  })
  const rand = seeded(b.seed ^ 0x356b)
  let core = 0
  for (let i = 1; i < vertices.length; i++) if (depths[i] > depths[core]) core = i
  const slope = Math.max(0.1, Math.min(depths[core], height * 2.15))
  for (const [i, p] of vertices.entries()) {
    const f = Math.min(1, depths[i] / slope)
    const ridge = 0.83 + 0.1 * Math.sin(p[0] * 0.72 + p[2] * 0.38) + 0.14 * rand()
    const rise = i === core ? height : 0.09 + (height - 0.09) * Math.sin(f * 1.57) * Math.min(1, ridge)
    p[1] = ground(p[0], p[2]) + rise
  }
  const slabs: BuriedSlab[] = []
  const interior = vertices.filter((_, i) => depths[i] > 2.65)
  const tops: V[] = []
  for (let j = 0; j < Math.min(28, s.bays.length * 0.7) && interior.length; j++) {
    const center = interior.splice(Math.floor(rand() * interior.length), 1)[0]
    const angle = rand() * tau,
      pitch = 0.17 + rand() * 0.48
    const side: V = [-Math.sin(angle), 0, Math.cos(angle)]
    const axis: V = [Math.cos(angle) * Math.cos(pitch), Math.sin(pitch), Math.sin(angle) * Math.cos(pitch)]
    const normal = cross(side, axis)
    const size: V = [2.2 + rand() * 2.4, 0.28 + rand() * 0.14, 1.45 + rand() * 1.1]
    slabs.push({ center, axis, normal, size })
    const top = plus(center, scale(normal, size[1] * 0.5))
    const u = scale(axis, size[0] * 0.5),
      v = scale(side, size[2] * 0.5)
    const a = minus(minus(top, u), v),
      c = plus(minus(top, u), v),
      d = plus(plus(top, u), v),
      e = minus(plus(top, u), v)
    tops.push(a, c, d, a, d, e)
  }
  const triangles = new Float32Array((faces.length + tops.length) * 3)
  for (let i = 0; i < faces.length; i++) triangles.set(vertices[faces[i]], i * 3)
  for (let i = 0; i < tops.length; i++) triangles.set(tops[i], (faces.length + i) * 3)
  s.mound = { triangles, slabs, peak: vertices[core], baseY: s.bays.map((bay) => ground(bay.x, bay.z)) }
  s.topHeight = s.intactRatio = s.tiltAngle = 0
  s.collapsing = false
  s.collapsed = true
  s.exposedDecks = []
}

function dressRuin(s: Site, solid: Batch, glass: Batch, rand: () => number) {
  const b = s.building,
    { triangles: t, slabs } = s.mound!
  const p = (i: number): V => [t[i], t[i + 1], t[i + 2]]
  const rubble: V[] = []
  for (let i = 0; i < t.length - slabs.length * 18; i += 9) {
    const a = p(i),
      c = p(i + 3),
      d = p(i + 6)
    const center = scale(plus(a, plus(c, d)), 1 / 3)
    const crevice = (v: V) => clamp(0.76 + (v[1] - center[1]) * 0.66, 0.24, 1)
    const layer = rand()
    solid.face(
      a,
      c,
      d,
      null,
      layer < 0.68 ? b.mat : layer < 0.91 ? M.concrete : M.stucco,
      layer < 0.68 ? b.wall : stone,
      0.84,
      [crevice(a), crevice(c), crevice(d)],
    )
    if (center[1] > b.g + 0.65) rubble.push(center)
  }
  for (const { center, size, axis, normal } of slabs) {
    solid.box(center, size, M.concrete, stone, axis, normal)
    solid.box(plus(center, scale(normal, -0.24)), [2.3, 0.27, 1.54], M.stucco, ash, axis, normal)
  }
  function beam(start: V, end: V, side: V) {
    const axis = norm(minus(end, start)),
      y = cross(side, axis)
    const mid = scale(plus(start, end), 0.5),
      w = length(minus(end, start)) + 0.08
    solid.box(mid, [w, 0.34, 0.069], M.metalDark, rust, axis, y)
    for (const f of [-0.18, 0.18])
      solid.box(plus(mid, scale(y, f)), [w, 0.066, 0.31], M.metalDark, steel, axis, y)
  }
  for (let j = 0; j < Math.min(148, s.bays.length * 4) && rubble.length; j++) {
    const center = rubble[Math.floor(rand() * rubble.length)]
    const angle = rand() * tau,
      axis: V = [Math.cos(angle), 0, Math.sin(angle)],
      side: V = [-axis[2], 0, axis[0]]
    const pitch = 0.17 + rand() * 0.48
    const x = plus(scale(axis, Math.cos(pitch)), scale(up, Math.sin(pitch))),
      y = cross(side, x)
    if (j % 15 === 0) {
      const knee = plus(center, plus(scale(axis, 1.15), scale(up, 1.65 + rand())))
      const end = plus(knee, plus(scale(axis, 1.3 + rand()), scale(up, rand() * 1.5 - 0.62)))
      beam(plus(center, [0, -0.73, 0]), knee, side)
      beam(knee, end, side)
      for (const offset of [-0.5, 0, 0.5]) {
        const o = scale(side, offset + 0.82)
        solid.rod(plus(center, o), plus(knee, o), 0.046, M.metalDark, rust)
        solid.rod(plus(knee, o), plus(plus(knee, o), scale(x, 0.55 + rand())), 0.04, M.metalDark, steel)
      }
      for (const step of [0.3, 0.55, 0.8]) {
        const m = plus(center, scale(minus(knee, center), step))
        solid.rod(plus(m, scale(side, 0.24)), plus(m, scale(side, 1.38)), 0.038, M.metalDark, steel)
      }
    } else {
      const cornice = j % 4 === 0
      solid.box(
        center,
        [cornice ? 1.95 : 0.36 + rand(), 0.34 + rand() * 0.56, 0.43 + rand() * 0.68],
        cornice ? M.granite : b.mat,
        cornice ? b.trim : b.wall,
        x,
        y,
      )
    }
  }
  for (const [bay, { x, z, ux, uz, width }] of s.bays.entries()) {
    const axis: V = [ux, 0, uz],
      outward: V = [-uz, 0, ux]
    const at = (u: number, h: number, d: number): V => [x + ux * u - uz * d, h, z + uz * u + ux * d]
    const y = s.mound!.baseY[bay]
    if (rand() < 0.66)
      for (let i = 0; i < 3; i++) {
        const h = 0.5 + rand() * 1.1
        solid.box(
          at(width * (0.22 + i * 0.24), y + h / 2 - 0.28, -0.24),
          [width * 0.26, h + 0.54, 0.55 + rand() * 0.46],
          b.mat,
          b.wall,
          axis,
        )
      }
    for (let i = 0; i < 6; i++) {
      const u = rand() * width,
        r = 0.13 + rand() * 0.46,
        d = rand() * 1.5
      solid.box(
        at(u, y + r * 0.17, d),
        [r * 1.48, r * 0.83, r],
        i % 2 ? b.mat : M.concrete,
        i % 2 ? b.wall : ash,
        norm(plus(axis, scale(outward, rand() - 0.5))),
      )
      const a = at(u, y + 0.06, d + 0.43),
        c = at(u + 0.25, y + 0.085, d + 0.57),
        e = at(u + rand() * 0.35, y + 0.15 + rand() * 0.23, d + 0.55)
      glass.face(a, c, e, null, -1, pane, 0.97)
      glass.face(c, a, e, null, -1, pane, 0.97)
    }
  }
}

function buildSurfaces(s: Site): Replacement {
  const { building: b, rise, bays } = s,
    rand = seeded(b.seed)
  const lamps: V[] = []
  const failure = s.collapsing ? s.failure : Infinity
  const batches = (capacity = 256) => ({
    solid: new Batch(s, capacity),
    glass: new Batch(),
    deck: new Batch(s),
    lamps: new Batch(),
  })
  const estimated = Math.min(
    65536,
    bays.length * 400 + s.breachedFloors.length * (s.posts.length * 115 + 2500),
  )
  const fixed = batches(Math.max(256, estimated)),
    moving = batches()
  const missing = new Set(s.missing),
    shattered = new Set(s.glassShattered),
    lost = new Set(s.severedColumns)
  if (s.mound) dressRuin(s, fixed.solid, fixed.glass, rand)
  const levels = Math.round(s.topHeight / rise)
  for (let k = 0; k < levels; k++) {
    const { solid, glass, lamps: lights } = k >= failure ? moving : fixed
    const low = b.g + k * rise,
      high = low + rise
    const breached = s.breachedFloors.includes(k)
    for (const [i, { x, z, ux, uz, width: w }] of bays.entries()) {
      const id = k * bays.length + i,
        axis: V = [ux, 0, uz],
        normal: V = [-uz, 0, ux]
      const exposed =
        breached &&
        s.craters.some(({ world: p, radius }) => (p[0] - x) ** 2 + (p[2] - z) ** 2 < (radius + 9) ** 2)
      const at = (u: number, y: number, d = 0): V => [x + ux * u - uz * d, y, z + uz * u + ux * d]
      const panel = (l: number, r: number, a: number, c: number, d: number, mat: number, tint: V) => {
        if (r <= l || c <= a) return
        solid.face(at(l, a, d), at(r, a, d), at(r, c, d), at(l, c, d), mat, tint)
        if (exposed)
          solid.face(
            at(r, a, d - 0.14),
            at(l, a, d - 0.14),
            at(l, c, d - 0.14),
            at(r, c, d - 0.14),
            M.stucco,
            stone,
            0.61,
          )
      }
      if (!k) panel(0, w, low - 1.25, low, 0, b.mat, b.wall)
      if (missing.has(id)) {
        const left = (i + bays.length - 1) % bays.length,
          right = (i + 1) % bays.length
        if (!missing.has(k * bays.length + left)) fracture(solid, at(0, low), at(0, high), axis, normal, rand)
        if (!missing.has(k * bays.length + right))
          fracture(solid, at(w, high), at(w, low), scale(axis, -1), normal, rand)
        if (!missing.has(id + bays.length))
          fracture(solid, at(0, high), at(w, high), [0, -1, 0], normal, rand)
        if (!missing.has(id - bays.length)) fracture(solid, at(w, low), at(0, low), up, normal, rand)
        continue
      }
      if (w < 1.04) {
        panel(0, w, low, high, 0, b.mat, b.wall)
        continue
      }
      if (!exposed && k > 0 && k < levels - 1 && !shattered.has(id)) {
        panel(0, w, low, high, 0, b.mat, b.wall)
        const l = w * (b.style === 'tower' ? 0.065 : 0.19),
          r = w - l
        const a = low + rise * 0.17,
          c = high - rise * 0.14
        glass.face(at(l, a, 0.05), at(r, a, 0.05), at(r, c, 0.05), at(l, c, 0.05), -1, pane, 0.39)
        continue
      }
      const shop = !k && b.shop,
        tower = b.style === 'tower'
      const l = w * (shop || tower ? 0.065 : 0.19),
        r = w - l,
        a = low + rise * (shop ? 0.085 : tower ? 0.12 : 0.245),
        c = high - rise * (tower ? 0.08 : 0.16)
      panel(0, l, low, high, 0, b.mat, b.wall)
      panel(r, w, low, high, 0, b.mat, b.wall)
      panel(l, r, low, a, 0, b.mat, b.wall)
      panel(l, r, c, high, 0, b.mat, b.wall)
      if (exposed || !k) {
        solid.box(at(w / 2, a - 0.07, 0.014), [r - l + 0.25, 0.14, 0.35], M.granite, b.trim, axis)
        solid.box(at(w / 2, c + 0.055, 0.012), [r - l + 0.23, 0.135, 0.22], M.granite, b.trim, axis)
        for (const u of [l, r]) panel(u - 0.049, u + 0.049, a, c, 0.039, M.metalDark, steel)
        if (!tower && !shop)
          panel(l, r, a + (c - a) * 0.58, a + (c - a) * 0.58 + 0.063, 0.048, M.paintedWood, b.trim)
        if (shop && b.awning) {
          solid.face(
            at(0, c - 0.37, 0.86),
            at(w, c - 0.37, 0.86),
            at(w, c + 0.08, 0.07),
            at(0, c + 0.08, 0.07),
            M.fabricAwning,
            b.awning,
          )
          panel(0, w, c - 0.56, c - 0.37, 0.86, M.fabricAwning, b.awning)
        }
      }
      panel(l - 0.08, r + 0.08, a - 0.11, a + 0.045, 0.055, M.granite, b.trim)
      panel(l - 0.06, r + 0.06, c - 0.04, c + 0.09, 0.037, M.granite, b.trim)
      if (k === levels - 1) {
        solid.box(at(w / 2, high - 0.13, 0.05), [w, 0.26, 0.49], M.granite, b.trim, axis)
        panel(0, w, high - 0.41, high - 0.28, 0.097, M.metalDark, steel)
      }
      if (shattered.has(id)) {
        for (let j = 0; j < 5; j++) {
          const u = l + ((r - l) * j) / 5,
            v = l + ((r - l) * (j + 1)) / 5
          glass.face(
            at(u, a, 0.012),
            at(v, a, 0.012),
            at(u + (v - u) * rand(), a + rand() * 0.48, 0.09),
            null,
            -1,
            pane,
            0.9,
          )
          glass.face(
            at(v, c),
            at(u, c),
            at(u + (v - u) * rand(), c - rand() * 0.59, 0.06),
            null,
            -1,
            pane,
            0.92,
          )
        }
      } else {
        glass.face(at(l, a), at(r, a), at(r, c), at(l, c), -1, pane, shop ? 0.87 : 0.4)
        panel(w * 0.5 - 0.028, w * 0.5 + 0.028, a, c, 0.035, M.metalDark, steel)
      }
    }
    if (!breached) continue
    const floor = s.exposedDecks.find((d) => Math.abs(d.y - low) < 0.02)
    const ceiling = s.exposedDecks.find((d) => Math.abs(d.y - high) < 0.02)
    let fixtures = 0
    for (const [i, p] of s.posts.entries()) {
      if (lost.has(k * s.posts.length + i)) continue
      if (p.edge >= 0 && !missing.has(k * bays.length + i)) continue
      const center: V = [p.x, low + rise * 0.5, p.z]
      solid.box(center, [0.29, rise, 0.29], M.concrete, stone)
      solid.box([p.x, high - 0.34, p.z], [0.65, 0.23, 0.65], M.metalDark, steel)
      if (p.edge >= 0 || floor?.holes.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r + 1.65)) continue
      const scar = s.craters.at(-1)!
      if ((scar.world[0] - p.x) ** 2 + (scar.world[2] - p.z) ** 2 > 14 ** 2) continue
      const facing = norm([scar.world[0] - p.x, 0, scar.world[2] - p.z])
      const lateral: V = [facing[2], 0, -facing[0]]
      const at = (x: number, y: number, z: number): V =>
        plus([p.x, low + y, p.z], plus(scale(lateral, x), scale(facing, z)))
      if ((i + k) % 3 === 0) {
        const height = 1.2 + rand() * 0.99
        solid.box(at(0, height / 2, -0.43), [2.78, height, 0.11], M.stucco, [0.44, 0.39, 0.33], lateral)
        solid.face(at(1.39, 0, -0.37), at(1.7, 1.23, -0.37), at(1.39, height, -0.37), null, M.stucco, stone)
      }
      solid.box(at(0.08, 0.84, 0.56), [2.18, 0.13, 0.83], M.paintedWood, wood, lateral)
      for (const x of [-0.86, 1])
        solid.box(at(x, 0.41, 0.56), [0.12, 0.82, 0.68], M.metalDark, steel, lateral)
      if (!k && b.shop) {
        solid.box(at(0.08, 0.42, 0.91), [2.12, 0.84, 0.11], M.paintedWood, wood, lateral)
        for (let j = 0; j < 3; j++)
          solid.box(at(0, 1.19 + 0.41 * j, -0.19), [2.4, 0.058, 0.46], M.paintedWood, wood, lateral)
      } else {
        solid.box(at(0.48, 1.23, 0.42), [0.73, 0.45, 0.085], M.metalDark, steel, lateral)
        solid.rod(at(0.48, 0.9, 0.42), at(0.48, 1.15, 0.42), 0.056, M.metalDark, steel)
      }
      if (ceiling?.holes.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r + 1.2)) continue
      if (rand() > 0.57)
        solid.rod(
          at(-1.84, rise - 0.23, 1),
          at(1.55, rise - 0.32 - rand() * 0.66, 1.32),
          0.14,
          M.paintedWood,
          wood,
        )
      if (fixtures++ % 2) continue
      const light = at(-0.28, rise - 0.32, 0.54)
      lights.box(light, [1.22, 0.055, 0.31], 0, [1, 1, 1])
      lamps.push(plus(light, [0, -0.22, 0]))
    }
    if (!fixtures && floor && ceiling) {
      for (const p of s.posts) {
        if (p.edge < 0) continue
        const x = 0.77 * p.x + 0.23 * b.x,
          z = 0.77 * p.z + 0.23 * b.z
        if (
          !inside(floor.ring, x, z) ||
          ceiling.holes.some(([u, v, r]) => Math.hypot(x - u, z - v) < r + 0.5)
        )
          continue
        lights.box([x, high - 0.31, z], [0.82, 0.054, 0.24], 0, [1, 1, 1])
        lamps.push([x, high - 0.51, z])
        break
      }
    }
  }
  for (const deck of s.exposedDecks) {
    const k = Math.round((deck.y - b.g) / rise),
      batch = k > failure ? moving : fixed
    const { triangles: t, y } = deck,
      roof = k === levels
    for (let j = 0; j < t.length; j += 6) {
      const p = (i: number, h = 0): V => [t[j + i], y + h, t[j + i + 1]]
      batch.deck.face(p(0), p(2), p(4), null, roof ? M.roofTar : M.concrete, roof ? b.roof : stone)
      batch.deck.face(p(4, -0.2), p(2, -0.2), p(0, -0.2), null, M.stucco, stone, 0.61)
    }
    for (const [x, z, r] of deck.holes)
      for (let i = 0; i < 32; i++) {
        const angle = ((i + 0.5) * tau) / 32,
          ux = Math.cos(angle),
          uz = Math.sin(angle)
        const a = x + r * ux,
          c = z + r * uz
        if (!inside(deck.ring, a, c) || deck.holes.some(([u, v, h]) => Math.hypot(u - a, v - c) < h - 0.01))
          continue
        const w = r * Math.tan(Math.PI / 32)
        const start: V = [a - w * uz, y, c + w * ux],
          end: V = [a + w * uz, y, c - w * ux]
        batch.solid.face(end, start, plus(start, [0, -0.2, 0]), plus(end, [0, -0.2, 0]), M.concrete, ash)
        batch.solid.box(
          [a + ux * 0.03, y - 0.13, c + uz * 0.03],
          [w * 2, 0.19 + rand() * 0.19, 0.11 + rand() * 0.24],
          M.concrete,
          rand() > 0.5 ? ash : stone,
          [-uz, 0, ux],
        )
        if (i % 3 === 0) {
          const mid: V = [a, y - 0.09, c],
            tip: V = [a - ux * 0.31, y - 0.12, c - uz * 0.31]
          batch.solid.rod(mid, tip, 0.038, M.metalDark, rust)
          batch.solid.rod(tip, plus(tip, [-ux * 0.18, -rand() * 0.47, -uz * 0.18]), 0.026, M.metalDark, steel)
        }
      }
  }
  const surfaces: Surface[] = []
  for (const group of [fixed, moving]) {
    for (const kind of ['solid', 'glass', 'deck', 'lamps'] as const) {
      const batch = group[kind]
      if (!batch.count) continue
      surfaces.push({
        kind,
        moving: group === moving,
        vertices: batch.vertices.subarray(0, batch.size),
        indices: batch.indices.subarray(0, batch.count),
      })
    }
  }
  return { siteId: s.siteId, surfaces, lamps }
}

function primeGeometry(parcel: Parcel) {
  // Exercise the same fracture and interior paths during entry without registering damage or bodies.
  const s = frame(parcel)
  const bay = s.bays[0]
  if (!bay) return
  const point: V = [bay.x, s.building.g + s.rise, bay.z]
  s.craters.push({
    local: minus(point, [s.building.x, s.building.g, s.building.z]),
    world: point,
    normal: up,
    radius: 5,
    floorIndex: 1,
  })
  for (let k = 0; k < Math.min(4, floorCount(s.building)); k++) {
    s.breachedFloors.push(k)
    s.missing.push(k * s.bays.length, k * s.bays.length + 1)
    s.glassShattered.push(k * s.bays.length + 2)
  }
  decks(s, parcel)
  buildSurfaces(s)
}

async function start() {
  const J = await initJolt()
  const settings = new J.JoltSettings()
  settings.mMaxWorkerThreads = 0
  settings.mMaxBodies = 8192
  settings.mMaxBodyPairs = 8192
  settings.mMaxContactConstraints = 8192
  const pairs = new J.ObjectLayerPairFilterTable(2)
  pairs.EnableCollision(0, 1)
  pairs.EnableCollision(1, 1)
  const broad = new J.BroadPhaseLayerInterfaceTable(2, 2)
  for (const i of [0, 1]) {
    const layer = new J.BroadPhaseLayer(i)
    broad.MapObjectToBroadPhaseLayer(i, layer)
    J.destroy(layer)
  }
  settings.mObjectLayerPairFilter = pairs
  settings.mBroadPhaseLayerInterface = broad
  settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(broad, 2, pairs, 2)
  const engine = new J.JoltInterface(settings)
  J.destroy(settings)
  const system = engine.GetPhysicsSystem(),
    api = system.GetBodyInterface()
  const pos = new J.RVec3(),
    rot = new J.Quat(0, 0, 0, 1),
    vec = new J.Vec3()
  const parcels = new Map<number, Parcel>(),
    sites = new Map<number, Site>(),
    moving = new Map<number, Moving>()
  const solids = new Map<number, Body>(),
    ground = new Map<string, Body>(),
    terrain = new Map<string, Patch>(),
    targets = new Map<number, number>()
  const dynamics = new Map<number, Moving>(),
    leaning = new Map<number, number>()
  let next = 1,
    elapsed = 0
  const rng = seeded(7729)
  const changed = new Set<Site>()
  function blank(): Frame {
    return {
      type: 'frame',
      replacements: [],
      sites: [],
      spawned: [],
      retired: [],
      poses: new Float32Array(),
      lean: [],
      dust: [],
      cascades: 0,
      tick: false,
    }
  }
  let out = blank()
  function add(shape: initJolt.Shape, p: V, q: Q, mass = 0) {
    pos.Set(...p)
    rot.Set(...q)
    const cfg = new J.BodyCreationSettings(
      shape,
      pos,
      rot,
      mass ? J.EMotionType_Dynamic : J.EMotionType_Static,
      mass ? 1 : 0,
    )
    cfg.mFriction = 0.78
    cfg.mRestitution = 0.08
    if (mass) {
      cfg.mMotionQuality = J.EMotionQuality_LinearCast
      cfg.mLinearDamping = 0.09
      cfg.mAngularDamping = 0.32
      cfg.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia
      cfg.mMassPropertiesOverride.mMass = mass
      cfg.mMaxAngularVelocity = 14
      cfg.mMaxLinearVelocity = 75
    }
    const body = api.CreateBody(cfg)
    J.destroy(cfg)
    if (!J.getPointer(body)) throw Error('Jolt destruction world full')
    api.AddBody(body.GetID(), mass ? J.EActivation_Activate : J.EActivation_DontActivate)
    return body
  }
  function remove(body: Body) {
    targets.delete(J.getPointer(body))
    dynamics.delete(J.getPointer(body))
    const id = body.GetID()
    api.RemoveBody(id)
    api.DestroyBody(id)
  }
  function mesh(points: V[], origin: V) {
    if (!points.length) return
    const list = new J.TriangleList()
    list.resize(points.length / 3)
    for (let i = 0; i < points.length; i++) {
      const v = list.at(Math.floor(i / 3)).get_mV(i % 3),
        p = points[i]
      v.x = p[0] - origin[0]
      v.y = p[1] - origin[1]
      v.z = p[2] - origin[2]
    }
    const shape = new J.MeshShapeSettings(list)
    J.destroy(list)
    const result = shape.Create()
    const body = result.IsValid() ? add(result.Get(), origin, identity) : undefined
    result.Clear()
    J.destroy(shape)
    return body
  }
  function collider(parcel: Parcel) {
    const b = parcel.building,
      s = sites.get(b.id),
      old = solids.get(b.id)
    if (old) {
      remove(old)
      solids.delete(b.id)
    }
    const h = s?.topHeight ?? b.h
    if (s?.mound) {
      const t = s.mound.triangles,
        faces: V[] = []
      for (let i = 0; i < t.length; i += 3) faces.push([t[i], t[i + 1], t[i + 2]])
      const body = mesh(faces, [b.x, b.g, b.z])
      if (body) solids.set(b.id, body)
      return
    }
    if (!h) return
    const points: V[] = [],
      ring = ringOf(b),
      top = b.g + h
    if (s) {
      const holes = new Set(s.missing),
        shattered = new Set(s.glassShattered)
      for (const deck of s.exposedDecks)
        for (let i = 0; i < deck.triangles.length; i += 2)
          points.push([deck.triangles[i], deck.y, deck.triangles[i + 1]])
      for (const [i, bay] of s.bays.entries()) {
        const { x, z, ux, uz, width } = bay
        let low = b.g
        for (let k = 0; k < Math.round(h / s.rise); k++) {
          const y = b.g + k * s.rise
          const id = k * s.bays.length + i
          if (!holes.has(id) && !shattered.has(id)) continue
          if (y > low) wall(x, z, x + ux * width, z + uz * width, low, y)
          low = y + s.rise
          if (!holes.has(id)) {
            const shop = !k && b.shop,
              tower = b.style === 'tower'
            const l = width * (shop || tower ? 0.065 : 0.19),
              r = width - l
            const a = y + s.rise * (shop ? 0.085 : tower ? 0.12 : 0.245),
              c = low - s.rise * (tower ? 0.08 : 0.16)
            wall(x, z, x + ux * width, z + uz * width, y, a)
            wall(x, z, x + ux * width, z + uz * width, c, low)
            wall(x, z, x + ux * l, z + uz * l, a, c)
            wall(x + ux * r, z + uz * r, x + ux * width, z + uz * width, a, c)
          }
        }
        if (top - low > 0.01) wall(x, z, x + ux * width, z + uz * width, low, top)
      }
    } else {
      for (const [a, c, d] of parcel.triangles)
        for (const i of [a, d, c]) points.push([ring[2 * i], top, ring[2 * i + 1]])
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
        wall(ring[i], ring[i + 1], ring[j], ring[j + 1], b.g, top)
    }
    function wall(x: number, z: number, u: number, v: number, low: number, high: number) {
      const a: V = [x, low, z],
        c: V = [u, low, v],
        d: V = [u, high, v],
        e: V = [x, high, z]
      points.push(a, c, d, a, d, e)
    }
    const body = mesh(points, [b.x, b.g, b.z])
    if (body) {
      solids.set(b.id, body)
      targets.set(J.getPointer(body), b.id)
    }
  }
  function collapse(s: Site, parcel: Parcel) {
    makeMound(s, parcel, (x, z) => {
      const patch = terrain.get(Math.floor(x / 192) * 192 + ',' + Math.floor(z / 192) * 192)
      if (!patch) return s.building.g
      const { step, heights } = patch,
        n = Math.sqrt(heights.length)
      const u = (x - patch.x) / step,
        v = (z - patch.z) / step
      const i = Math.floor(u),
        j = Math.floor(v),
        k = i + j * n
      const a = u - i,
        b = v - j
      return (
        (1 - b) * ((1 - a) * heights[k] + a * heights[k + 1]) +
        b * ((1 - a) * heights[k + n] + a * heights[k + n + 1])
      )
    })
  }
  function environment(patches: Patch[], nearby: Parcel[]) {
    for (const { x, z, step, heights } of patches) {
      const key = x + ',' + z
      if (ground.has(key)) continue
      terrain.set(key, { x, z, step, heights })
      const n = Math.sqrt(heights.length),
        points: V[] = []
      const p = (i: number, j: number): V => [x + i * step, heights[i + j * n], z + j * step]
      for (let i = 1; i < n; i++)
        for (let j = 1; j < n; j++) {
          const a = p(i - 1, j - 1),
            b = p(i - 1, j),
            c = p(i, j),
            d = p(i, j - 1)
          points.push(a, b, c, a, c, d)
        }
      const body = mesh(points, [x, 0, z])
      if (body) ground.set(key, body)
    }
    for (const parcel of nearby) {
      const id = parcel.building.id
      parcels.set(id, parcel)
      if (!solids.has(id) && !sites.has(id)) collider(parcel)
    }
  }
  function retire(m: Moving) {
    remove(m.body)
    moving.delete(m.piece.id)
    out.retired.push(m.piece.id)
  }
  function spawn(piece: Piece, v: V, w: V) {
    if (moving.size >= maxPieces) {
      let victim: Moving | undefined,
        best = Infinity
      for (const m of moving.values()) {
        const value = m.piece.mass / (1 + m.age * 0.3)
        if (value < best) {
          best = value
          victim = m
        }
      }
      if (!victim || best > piece.mass * 2) return
      retire(victim)
    }
    const [x, y, z] = piece.size
    vec.Set(x / 2, y / 2, z / 2)
    const body = add(
      new J.BoxShape(vec, Math.min(0.029, x * 0.34, y * 0.34, z * 0.34)),
      piece.p,
      piece.q,
      piece.mass,
    )
    if (piece.settled) api.DeactivateBody(body.GetID())
    else {
      vec.Set(...v)
      body.SetLinearVelocityClamped(vec)
      vec.Set(...w)
      body.SetAngularVelocityClamped(vec)
    }
    const m = { body, piece, age: 0 }
    dynamics.set(J.getPointer(body), m)
    moving.set(piece.id, m)
    out.spawned.push(piece)
  }
  function emit(
    site: Site,
    kind: Piece['kind'],
    p: V,
    size: V,
    v: V,
    q: Q = identity,
    spin = 4,
    weight?: number,
  ) {
    const b = site.building,
      glass = kind === 'glass',
      steel = kind === 'beam' || kind === 'rebar'
    const mat = glass ? 15 : steel ? 10 : kind === 'cornice' ? 3 : kind === 'chunk' ? 8 : b.mat
    const mass = weight ?? size[0] * size[1] * size[2] * (glass ? 1450 : steel ? 1550 : 2050)
    const tint: V = glass
      ? [1, 1, 1]
      : steel
        ? [0.48, 0.33, 0.25]
        : kind === 'cornice'
          ? b.trim
          : kind === 'chunk'
            ? [0.78, 0.72, 0.64]
            : b.wall
    const w: V = [(rng() - 0.5) * spin, (rng() - 0.5) * spin, (rng() - 0.5) * spin]
    spawn(
      {
        id: next++,
        siteId: b.id,
        kind,
        p,
        q,
        size,
        mat,
        tint,
        settled: false,
        speed: length(v),
        mass,
        scorch: rng() * 0.64,
      },
      v,
      w,
    )
  }
  function split(m: Moving, point: V, kick: V) {
    const { piece: p } = m,
      s = sites.get(p.siteId)!
    const [axis, other] = [0, 1, 2].sort((a, b) => p.size[b] - p.size[a])
    const size: V = [...p.size]
    size[axis] *= 0.47
    size[other] *= 0.47
    retire(m)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const offset: V = [0, 0, 0]
        offset[axis] = a * size[axis] * 0.54
        offset[other] = b * size[other] * 0.54
        const world = turn(offset, p.q)
        emit(
          s,
          'chunk',
          plus(p.p, world),
          size,
          plus(kick, plus(scale(norm(world), 2 + rng() * 2), [0, 1 + rng() * 2, 0])),
          p.q,
          6,
          p.mass / 4,
        )
      }
    out.dust.push(point)
  }
  function damage(parcel: Parcel, req: Strike, secondary = false) {
    const b = parcel.building,
      s = sites.get(b.id) ?? frame(parcel)
    if (!s.topHeight || s.collapsing) return { glass: 0, breached: false, failed: false }
    sites.set(b.id, s)
    const { hitPoint: at, weapon, hitNormal: normal } = req,
      [x, y, z] = at
    const machine = weapon === 'machine',
      rocket = weapon === 'rocket'
    const radius = clamp(req.radius || (rocket ? 6.5 : machine ? 1.6 : 3.5), 0.35, 8)
    const top = Math.round(s.topHeight / s.rise),
      floor = clamp(Math.floor((y - b.g) / s.rise), 0, top - 1)
    const wear = new Map(s.wear),
      lost = new Set(s.missing),
      broken = new Set(s.glassShattered)
    const floors = new Set(s.breachedFloors),
      windows: { id: number; d: number; p: V }[] = []
    const before = lost.size,
      oldGlass = broken.size
    let direct = -1,
      closest = Infinity
    const crater = {
      local: minus(at, [b.x, b.g, b.z]),
      world: at,
      normal,
      radius,
      floorIndex: floor,
    }
    if (!s.craters.some((c) => length(minus(c.world, at)) + radius <= c.radius + 0.25)) s.craters.push(crater)
    floors.add(floor)
    const spread = rocket ? radius + 3.2 : radius + 1
    for (let k = 0; k < top; k++) {
      const base = b.g + k * s.rise,
        dy = Math.max(0, base - y, y - base - s.rise)
      if (dy > spread) continue
      if (Math.abs(base - y) < radius * 0.76 && k > 0) {
        floors.add(k)
        floors.add(k - 1)
      }
      for (const [i, p] of s.posts.entries()) {
        const d = Math.hypot(p.x - x, p.z - z, dy)
        if (d > radius) continue
        const id = k * s.posts.length + i
        const amount = rocket
          ? 1
          : machine
            ? clamp(req.force / 62, 0.28, 0.56)
            : clamp(req.force / 55, 0.65, 1)
        wear.set(id, Math.min(1, (wear.get(id) ?? 0) + amount))
      }
      for (const [i, a] of s.bays.entries()) {
        const id = k * s.bays.length + i
        const mid: V = [a.x + a.ux * a.width * 0.5, base + s.rise * 0.51, a.z + a.uz * a.width * 0.5]
        const d = length(minus(mid, at))
        const u = clamp((x - a.x) * a.ux + (z - a.z) * a.uz, 0, a.width)
        const edge = Math.hypot(a.x + a.ux * u - x, a.z + a.uz * u - z, dy)
        if (machine) {
          if (k === floor && edge < radius * 0.42 && edge < closest) {
            closest = edge
            direct = id
          }
        } else if (edge < radius * 0.72 || d < radius) {
          lost.add(id)
          floors.add(k)
        }
        if (req.shattersGlass && !broken.has(id) && (d < spread || lost.has(id)))
          windows.push({ id, d, p: mid })
      }
    }
    if (machine && direct >= 0) {
      const a = s.bays[direct % s.bays.length]
      const u = ((x - a.x) * a.ux + (z - a.z) * a.uz) / a.width,
        h = (y - b.g) / s.rise - floor
      const throughPane = u > 0.19 && u < 0.81 && h > 0.245 && h < 0.84
      if (!throughPane || broken.has(direct)) lost.add(direct)
    }
    const panes = windows
      .filter((w) => !machine || direct === w.id)
      .sort((a, b) => a.d - b.d)
      .slice(0, rocket ? 24 : machine ? 1 : 9)
    for (const pane of panes) {
      broken.add(pane.id)
      floors.add(Math.floor(pane.id / s.bays.length))
      const speed = 2 + rng() * 6
      emit(
        s,
        'glass',
        plus(pane.p, scale(normal, 0.23)),
        [0.14 + rng() * 0.26, 0.2 + rng() * 0.24, 0.045],
        plus(scale(normal, speed), [(rng() - 0.5) * 6, rng() * 5, (rng() - 0.5) * 6]),
        identity,
        18,
      )
    }
    s.wear = [...wear]
    s.missing = [...lost]
    s.glassShattered = [...broken]
    s.breachedFloors = [...floors]
    s.intactRatio = (top - lost.size / s.bays.length) / floorCount(b)
    const failed = solve(s, at)
    if (failed) {
      leaning.set(b.id, 0)
      s.neighborCollapsed = secondary
    }
    decks(s, parcel)
    collider(parcel)
    changed.add(s)
    const count = secondary ? 4 : rocket ? 22 : machine ? 3 : 10
    for (let j = 0; j < count; j++) {
      const chip = machine ? 0.08 + rng() * 0.13 : 0.17 + rng() * 0.42
      const kind = rocket && j === 0 ? 'slab' : rocket && j === 1 ? 'beam' : j % 3 ? 'brick' : 'chunk'
      const size: V =
        kind === 'slab'
          ? [2.35, 1.45, 0.26]
          : kind === 'beam'
            ? [2.6, 0.22, 0.18]
            : [chip, chip * (0.55 + rng() * 0.56), chip * 0.75]
      const dir = norm(plus(scale(normal, 0.84), [rng() * 2 - 1, rng() * 1.55 - 0.4, rng() * 2 - 1]))
      const v = plus(scale(dir, clamp(req.impulse * 0.36, 5, 26) * (0.32 + 0.68 * rng())), [0, 2, 0])
      emit(
        s,
        kind,
        plus(at, plus(scale(dir, radius * (0.14 + rng() * 0.42)), [0, 0.52, 0])),
        size,
        v,
        yawQ(Math.atan2(normal[0], normal[2])),
        10,
      )
    }
    out.dust.push(at)
    return {
      glass: broken.size - oldGlass,
      breached:
        lost.size > before || broken.size > oldGlass || s.exposedDecks.some((d) => d.holes.length > 0),
      failed,
    }
  }
  function detach(s: Site) {
    const b = s.building,
      low = s.failure,
      top = Math.round(s.topHeight / s.rise),
      parcel = parcels.get(s.siteId)!
    const [ax, az] = s.tiltAxis,
      dir: V = [-az, 0, ax],
      missing = new Set(s.missing)
    const count = Math.min(70, Math.max(12, (top - low) * s.bays.length))
    const candidates: { p: V; size: V; q: Q; kind: Piece['kind'] }[] = []
    for (let k = low; k < top; k++) {
      const y = b.g + s.rise * (k + 0.5)
      for (const [i, a] of s.bays.entries()) {
        if (missing.has(k * s.bays.length + i)) continue
        const mid: V = [a.x + (a.ux * a.width) / 2, y, a.z + (a.uz * a.width) / 2]
        const q = yawQ(-Math.atan2(a.uz, a.ux))
        candidates.push({
          p: mid,
          size: [a.width * 0.94, s.rise * 0.88, 0.24],
          q,
          kind: 'slab',
        })
        if (k === top - 1)
          candidates.push({
            p: [mid[0], y + s.rise * 0.46, mid[2]],
            size: [a.width, 0.29, 0.46],
            q,
            kind: 'cornice',
          })
      }
      for (const p of s.posts) {
        if (p.edge >= 0) continue
        const kind = rng() < 0.33 ? 'beam' : 'slab'
        candidates.push({
          p: [p.x, y + s.rise * 0.43, p.z],
          size: kind === 'beam' ? [3.8, 0.36, 0.28] : [3.6, 0.26, 3.55],
          q: identity,
          kind,
        })
      }
    }
    const tilt = s.tiltAngle
    collapse(s, parcel)
    s.structuralStress = 0
    collider(parcel)
    changed.add(s)
    for (let i = 0; i < Math.min(count, candidates.length); i++) {
      const pick = i + Math.floor(rng() * (candidates.length - i))
      const c = candidates[pick]
      candidates[pick] = candidates[i]
      const h = c.p[1] - b.g - low * s.rise
      const offset = scale(dir, h * Math.sin(tilt))
      const v = plus(scale(dir, Math.min(15, 2 + h * 0.34)), [
        rng() * 4 - 2,
        -0.65 - rng() * 2,
        rng() * 4 - 2,
      ])
      emit(s, c.kind, plus(c.p, offset), c.size, v, c.q, 3.4)
    }
    out.dust.push(s.mound!.peak)
    for (const m of moving.values()) if (m.piece.siteId === b.id) api.ActivateBody(m.body.GetID())
  }
  function strike(req: Strike): Result {
    const at = req.hitPoint
    let restruck = 0,
      siteId = req.buildingId
    for (const m of [...moving.values()]) {
      const p = m.piece,
        delta = minus(p.p, at),
        d = length(delta)
      if (p.id !== req.debrisId && d > req.radius + Math.max(...p.size) * 0.42) continue
      if (!moving.has(p.id)) continue
      if (p.id === req.debrisId) siteId = p.siteId
      const power = clamp(req.impulse * 0.42, 5, 30) * Math.max(0.25, 1 - d / (req.radius + 1))
      const kick = scale(norm(plus(delta, [0, 1.45, 0])), power)
      if (p.settled || p.id === req.debrisId) restruck++
      if (p.kind === 'slab' && p.mass > 300 && (p.settled || p.id === req.debrisId)) {
        split(m, p.p, kick)
        continue
      }
      api.ActivateBody(m.body.GetID())
      vec.Set(...scale(kick, p.mass))
      pos.Set(...at)
      api.AddImpulse(m.body.GetID(), vec, pos)
    }
    const parcel = req.buildingId !== undefined ? parcels.get(req.buildingId) : undefined
    const ruin = parcel && sites.get(parcel.building.id)
    if (ruin?.mound && !restruck) {
      const before = out.spawned.length
      for (let i = 0; i < (req.weapon === 'rocket' ? 8 : 2); i++) {
        const d = 0.22 + rng() * 0.38
        const v: V = [rng() * 9 - 4.5, 4 + rng() * 6, rng() * 9 - 4.5]
        emit(ruin, i % 2 ? 'brick' : 'chunk', plus(at, scale(v, 0.095)), [d, d * 0.75, d * 0.85], v)
      }
      if (out.spawned.length > before) restruck = 1
    }
    const { glass, breached, failed } = parcel
      ? damage(parcel, req)
      : { glass: 0, breached: false, failed: false }
    let neighborCollapsed = false
    if (req.weapon === 'rocket') {
      for (const other of parcels.values()) {
        const b = other.building
        if (b.id === req.buildingId || Math.hypot(b.x - at[0], b.z - at[2]) > 35) continue
        const y = clamp(at[1], b.g, b.g + (sites.get(b.id)?.topHeight ?? b.h))
        const ring = ringOf(b)
        let nearest: V | undefined,
          best = req.radius * 0.58
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          const x = ring[i],
            z = ring[i + 1],
            u = ring[j] - x,
            v = ring[j + 1] - z
          const t = clamp(((at[0] - x) * u + (at[2] - z) * v) / (u * u + v * v || 1), 0, 1)
          const point: V = [x + t * u, y, z + t * v],
            d = length(minus(at, point))
          if (d < best) {
            nearest = point
            best = d
          }
        }
        if (nearest) {
          const result = damage(
            other,
            {
              ...req,
              hitPoint: nearest,
              hitNormal: norm(minus(at, nearest)),
              radius: req.radius * 0.68 - best * 0.48,
            },
            true,
          )
          if (result.failed) {
            neighborCollapsed = true
            out.cascades++
          }
        }
      }
    }
    return {
      hit: !!parcel || !!restruck || neighborCollapsed,
      siteId,
      breached,
      collapsed: failed,
      neighborCollapsed,
      glassBroken: glass,
      rubbleRestruck: restruck,
      scoreDelta:
        glass * 3 + restruck * 4 + (breached ? 40 : 0) + (failed ? 250 : 0) + (neighborCollapsed ? 350 : 0),
      callout: neighborCollapsed
        ? 'Chain reaction'
        : failed
          ? 'Structural failure'
          : restruck
            ? 'Rubble launched'
            : breached
              ? 'Facade breached'
              : glass
                ? 'Glass shattered'
                : undefined,
    }
  }

  // Contact callbacks run under the Jolt lock. Queue topology changes until
  // the solver has released the bodies and their contact manifolds.
  const impacts = new Map<number, { m: Moving; point: V; speed: number; neighbor?: number }>()
  const listener = new J.ContactListenerJS()
  listener.OnContactValidate = () => J.ValidateResult_AcceptAllContactsForThisBodyPair
  listener.OnContactRemoved = () => {}
  listener.OnContactAdded = listener.OnContactPersisted = (a, b, ptr) => {
    const first = dynamics.get(a),
      second = dynamics.get(b)
    if (!first && !second) return
    function check(m: Moving | undefined, other: Moving | undefined, key: number, sign: number) {
      if (
        !m ||
        m.age < 0.14 ||
        m.piece.mass < 300 ||
        m.piece.kind === 'chunk' ||
        (other && other.piece.mass < 120)
      )
        return
      const manifold = J.wrapPointer(ptr, J.ContactManifold)
      const speed = sign * dot(read(m.body.GetLinearVelocity()), read(manifold.mWorldSpaceNormal))
      if (speed <= 6 || speed <= (impacts.get(m.piece.id)?.speed ?? 0)) return
      impacts.set(m.piece.id, {
        m,
        point: read(manifold.GetWorldSpaceContactPointOn1(0)),
        speed,
        neighbor: targets.get(key),
      })
    }
    check(first, second, b, 1)
    check(second, first, a, -1)
  }
  system.SetContactListener(listener)
  function pose(m: Moving) {
    const { body, piece } = m,
      q = body.GetRotation()
    piece.p = read(body.GetPosition())
    piece.q = [q.GetX(), q.GetY(), q.GetZ(), q.GetW()]
    piece.speed = length(read(body.GetLinearVelocity()))
    piece.settled = !body.IsActive()
  }
  const lastBlow = new Map<number, number>()
  let time = 0
  function tick() {
    const dt = 1 / 60
    time += dt
    for (const [id, age] of leaning) {
      const s = sites.get(id)!
      leaning.set(id, age + dt)
      s.tiltAngle = 0.086 * ((age + dt) / 0.32) ** 2
      if (age + dt >= 0.32) {
        leaning.delete(id)
        detach(s)
      }
    }
    for (const m of moving.values()) m.age += dt
    engine.Step(dt, 1)
    for (const { m, point, speed, neighbor } of impacts.values()) {
      if (!moving.has(m.piece.id)) continue
      pose(m)
      if (
        neighbor !== undefined &&
        neighbor !== m.piece.siteId &&
        time - (lastBlow.get(neighbor) ?? -1) > 0.22
      ) {
        const target = parcels.get(neighbor)!
        const b = target.building
        const normal = norm([point[0] - b.x, point[1] >= b.g + b.h - 0.2 ? 10 : 0, point[2] - b.z])
        const force = Math.min(95, (m.piece.mass * speed) / 320)
        const result = damage(
          target,
          {
            origin: m.piece.p,
            dir: scale(normal, -1),
            hitPoint: point,
            hitNormal: normal,
            buildingId: neighbor,
            weapon: force > 55 ? 'rocket' : 'scatter',
            radius: clamp(force * 0.075, 1.8, 6.5),
            force,
            impulse: speed,
            shattersGlass: true,
          },
          true,
        )
        lastBlow.set(neighbor, time)
        if (result.failed) out.cascades++
      }
      if (m.piece.kind === 'slab' && moving.has(m.piece.id))
        split(m, point, scale(read(m.body.GetLinearVelocity()), 0.35))
    }
    impacts.clear()
  }
  function publish() {
    const poses: number[] = []
    for (const m of moving.values()) {
      const p = m.piece
      if (p.settled && !m.body.IsActive()) continue
      pose(m)
      if (p.p[1] < sites.get(p.siteId)!.building.g - 125 || (m.age > 13 && p.kind === 'glass')) {
        retire(m)
        continue
      }
      poses.push(p.id, +p.settled, ...p.p, ...p.q, p.speed)
    }
    out.poses = new Float32Array(poses)
    out.sites = [...changed]
    changed.clear()
    for (const [id] of leaning) out.lean.push([id, sites.get(id)!.tiltAngle])
    const transfer: ArrayBuffer[] = [out.poses.buffer]
    for (const s of out.sites) {
      const replacement = buildSurfaces(s)
      out.replacements.push(replacement)
      for (const part of replacement.surfaces) transfer.push(part.vertices.buffer, part.indices.buffer)
    }
    self.postMessage(out, { transfer })
    out = blank()
  }
  self.onmessage = ({ data }: MessageEvent<Command>) => {
    if (data.type === 'prime') return primeGeometry(data.parcel)
    if (data.type === 'step') {
      elapsed += Math.min(0.1, data.dt)
      while (elapsed >= 1 / 60) {
        tick()
        elapsed -= 1 / 60
      }
      out.tick = true
    } else {
      environment(data.patches, data.nearby)
      if (data.type === 'strike') out.reply = { id: data.id, result: strike(data.req) }
      else {
        for (const s of data.sites) {
          sites.set(s.siteId, s)
          const parcel = parcels.get(s.siteId)!
          if (s.collapsed || (!s.collapsing && s.intactRatio < 0.2)) collapse(s, parcel)
          collider(parcel)
          changed.add(s)
          if (s.collapsing) leaning.set(s.siteId, 0)
        }
        for (const p of data.rubble) {
          spawn(p, zero, zero)
          next = Math.max(next, p.id + 1)
        }
      }
    }
    publish()
  }
  self.postMessage({ type: 'ready' })
}
void start()
