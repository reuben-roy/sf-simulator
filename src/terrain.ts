import {yardStreets} from './structures/access'
import {coveHeight} from './shoregrade'
import heights from './terrain.json'
import geography from './geography.json'
import { type Point } from './places'

export type XY = [number, number]
export const project = ([lon, lat]: Point): XY => [
  (lon + 122.42) * 87900,
  (37.77 - lat) * 111000,
]
export const unproject = (x: number, z: number): Point => [
  x / 87900 - 122.42,
  37.77 - z / 111000,
]
export const distance = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1])
export function ground(x: number, z: number) {
  const fx = Math.min(599.999, Math.max(0, x / 32 + 300)),
    fz = Math.min(599.999, Math.max(0, z / 32 + 300))
  const a = Math.floor(fx),
    b = Math.floor(fz),
    u = fx - a,
    v = fz - b,
    i = a + b * 601
  const height=(
    0.5 *
    ((heights[i] * (1 - u) + heights[i + 1] * u) * (1 - v) +
      (heights[i + 601] * (1 - u) + heights[i + 602] * u) * v)
  )
  if(x> -538.83&&x< -134.49&&z> -4301&&z< -4015)return coveHeight(x,z,height)
  return height
}
export function seeded(seed: number) {
  let state = seed | 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
function crosses([ax, az]: XY, [bx, bz]: XY, x: number, z: number) {
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax
}
export function contains(ring: XY[], x: number, z: number) {
  let inside = false
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    if (crosses(ring[a], ring[b], x, z)) inside = !inside
  }
  return inside
}
// A horizontal ray only intersects edges that reach its row. Keep the exact
// intersection test even at the shoreline and on the edges of a row.
function indexRing(ring: XY[]) {
  if (ring.length < 64) return (x: number, z: number) => contains(ring, x, z)
  const row = (z: number) => Math.floor(z / 32)
  const rows = new Map<number, number[]>()
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const start = row(ring[a][1]),
      end = row(ring[b][1])
    for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
      const edges = rows.get(i)
      if (edges) edges.push(a)
      else rows.set(i, [a])
    }
  }
  return (x: number, z: number) => {
    let inside = false
    const edges = rows.get(row(z))
    if (edges)
      for (const a of edges)
        if (crosses(ring[a], ring[a ? a - 1 : ring.length - 1], x, z))
          inside = !inside
    return inside
  }
}
function polygons(rings: number[][][]) {
  return rings.map((r) => {
    const poly = r.map((p) => project(p as Point)),
      xs = poly.map((p) => p[0]),
      zs = poly.map((p) => p[1])
    const minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minZ = Math.min(...zs),
      maxZ = Math.max(...zs)
    const inside = indexRing(poly)
    return (x: number, z: number) =>
      x >= minX && x <= maxX && z >= minZ && z <= maxZ && inside(x, z)
  })
}
const land = polygons(geography.land),
  parks = polygons(geography.parks),
  water = polygons(geography.water)
export const onLand = (x: number, z: number) =>
  land.some((poly) => poly(x, z)) && !water.some((poly) => poly(x, z))
const parkRow = (z: number) => Math.floor(z / 32)
const parkRows = new Map<number, typeof parks>()
for (const [i, ring] of geography.parks.entries()) {
  const rows = ring.map((p) => parkRow(project(p as Point)[1]))
  const last = Math.max(...rows)
  for (let row = Math.min(...rows); row <= last; row++) {
    const candidates = parkRows.get(row)
    if (candidates) candidates.push(parks[i])
    else parkRows.set(row, [parks[i]])
  }
}
export function park(x: number, z: number) {
  return parkRows.get(parkRow(z))?.some((poly) => poly(x, z)) ?? false
}
export type Road = {
  a: XY
  b: XY
  dx: number
  dz: number
  len: number
  width: number
  name: string
  major: boolean
  service?: boolean
  seed: number
}
const roads: Road[] = []
const joints = new Map<number, number>()
const jointKey = (p: XY) => Math.round(p[0]) + 20000 * Math.round(p[1])
export const junction = (p: XY) => (joints.get(jointKey(p)) ?? 0) > 2
export const isStreet = (name: string) =>
  !/Ramp|Freeway|Highway 101|I-80|Hwy 101|US Hwy|Interstate|San Francisco Oakland Bay Br/i.test(
    name,
  )
export function streets() {
  if (roads.length) return roads
  for (const street of geography.streets) {
    if (!isStreet(street.name)) continue
    const pts = street.points.map((p) => project(p as Point))
    const width = ['Langton St','Rodgers St'].includes(street.name) ? 2.72 : street.major
      ? 7.35
      : / (St|Ave|Blvd|Dr|Rd|Way|Hwy|Ct|Pl|Pkwy|Ter|Ln)$/.test(street.name)
        ? 5.2
        : 3.7
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        len = distance(a, b)
      if (len < 0.05) continue
      for (const p of [a, b])
        joints.set(jointKey(p), (joints.get(jointKey(p)) || 0) + 1)
      roads.push({
        a,
        b,
        dx: (b[0] - a[0]) / len,
        dz: (b[1] - a[1]) / len,
        len,
        width,
        name: street.name,
        major: street.major,
        seed: roads.length * 29123,
      })
    }
  }
  for(const link of yardStreets(roads)){
    roads.push(link)
    for(const p of [link.a,link.b])joints.set(jointKey(p),(joints.get(jointKey(p))??0)+1)
  }
  return roads
}
// Include the full paved width and eight metres of sidewalk in each cell.
// Queries at corners must see crossing and parallel roads, even on a bend.
const roadCells = new Map<number, Road[]>()
const emptyCell: Road[] = []
const tile = (n: number) => Math.floor(n / 32)
export function streetsAt(x: number, z: number) {
  if (!roadCells.size) for (const r of streets()) {
    const radius = r.width + 8
    const xmin = tile(Math.min(r.a[0], r.b[0]) - radius)
    const xmax = tile(Math.max(r.a[0], r.b[0]) + radius)
    const zmin = tile(Math.min(r.a[1], r.b[1]) - radius)
    const zmax = tile(Math.max(r.a[1], r.b[1]) + radius)
    for (let ix = xmin; ix <= xmax; ix++) for (let iz = zmin; iz <= zmax; iz++) {
      const key = ix + iz * 2048
      let near = roadCells.get(key)
      if (!near) roadCells.set(key, near = [])
      near.push(r)
    }
  }
  return roadCells.get(tile(x) + tile(z) * 2048) ?? emptyCell
}
// An intersection includes both road surfaces. In particular, a point can be
// closest to the centreline of an alley while well inside the crossing street.
export function coveredByRoad(x: number, z: number, roads: Road[], inset: number) {
  return roads.some(r => {
    const dx = x - r.a[0], dz = z - r.a[1], half = r.width - inset
    if (Math.abs(dx) > r.len + half || Math.abs(dz) > r.len + half) return false
    const along = Math.max(0, Math.min(dx * r.dx + dz * r.dz, r.len))
    return (dx - along * r.dx) ** 2 + (dz - along * r.dz) ** 2 <= half * half
  })
}
export const nearAsphalt = (x: number, z: number, clearance: number) =>
  coveredByRoad(x, z, streetsAt(x, z), -clearance)
export function along(r: Road, p: number, off = 0): XY {
  return [r.a[0] + r.dx * p - r.dz * off, r.a[1] + r.dz * p + r.dx * off]
}
export function nearest(x: number, z: number, rs = streets()) {
  let dist = Infinity,
    t = 0,
    road: Road = rs[0]
  for (const r of rs) {
    const tx = x - r.a[0],
      tz = z - r.a[1],
      p = Math.max(0, Math.min(tx * r.dx + tz * r.dz, r.len))
    const v = (tx - p * r.dx) ** 2 + (tz - p * r.dz) ** 2
    if (v < dist) {
      road = r
      t = p
      dist = v
    }
  }
  return { road, t, dist: Math.sqrt(dist) }
}
export function entrance(p: Point) {
  const [x, z] = project(p)
  const { road, t, dist } = nearest(x, z)
  const side =
    (x - road.a[0]) * -road.dz + (z - road.a[1]) * road.dx > 0 ? 1 : -1
  const pad = Math.min(12, road.len * 0.45)
  const pos = Math.max(pad, Math.min(road.len - pad, t))
  const point = along(road, pos, side * (road.width + 1.3))
  const at =
    dist > 95 && onLand(x, z)
      ? ([x, z] as XY)
      : onLand(...point)
        ? point
        : along(road, pos)
  return { at, road, pos, side }
}
