import geography from './geography.json'
import {contains} from './terrain'

type Point = [number, number]
type Vertex = { xy: Point; neighbors: { to: number; km: number }[] }
type Edge = {
  u: number
  v: number
  dx: number
  dy: number
  length2: number
  name: string
}
type Snap = { edge: Edge; xy: Point }
type Trip = { points: Point[]; km: number }

// Treasure Island and Yerba Buena share one shoreline in the city data.
const island=(geography.land as Point[][]).find(r=>contains(r,-122.37,37.823))!
const onTreasureIsland=([x,y]:Point)=>x> -122.38&&y>37.805&&contains(island,x,y)
export const crossBay=(a:Point,b:Point)=>onTreasureIsland(a)!==onTreasureIsland(b)

const east = 87.9
const north = 111
const distance = (a: Point, b: Point) =>
  Math.hypot((a[0] - b[0]) * east, (a[1] - b[1]) * north)

function graph() {
  const vertices: Vertex[] = []
  const ids = new Map<string, number>()
  const edges: Edge[] = []
  function vertex(p: number[]) {
    // A handful of street junctions have slightly different endpoints on each block.
    const key = Math.round(p[0] * 1e4) + ',' + Math.round(p[1] * 1e4)
    const known = ids.get(key)
    if (known !== undefined) return known
    const id = vertices.length
    ids.set(key, id)
    vertices.push({ xy: [p[0], p[1]], neighbors: [] })
    return id
  }
  for (const street of geography.streets) {
    let u = vertex(street.points[0])
    for (let i = 1; i < street.points.length; i++) {
      const v = vertex(street.points[i])
      if (u === v) continue
      const a = vertices[u],
        b = vertices[v]
      const dx = (b.xy[0] - a.xy[0]) * east,
        dy = (b.xy[1] - a.xy[1]) * north
      const km = Math.hypot(dx, dy)
      a.neighbors.push({ to: v, km })
      b.neighbors.push({ to: u, km })
      edges.push({ u, v, dx, dy, length2: km * km, name: street.name })
      u = v
    }
  }
  // Avoid trapping a trip on a disconnected alley or pier.
  const seen = new Set<number>()
  let mainland = new Set<number>()
  for (let i = 0; i < vertices.length; i++) {
    if (seen.has(i)) continue
    const component = new Set([i])
    for (const current of component) {
      seen.add(current)
      for (const n of vertices[current].neighbors) component.add(n.to)
    }
    if (component.size > mainland.size) mainland = component
  }
  return { vertices, edges: edges.filter((e) => mainland.has(e.u)) }
}

let network: ReturnType<typeof graph> | undefined
type Clearance = (a: Point, b: Point) => boolean
export function planner(walking?: {
  clear: Clearance
  isStreet: (name: string) => boolean
}) {
  const clear = walking?.clear
  const { vertices, edges } = (network ??= graph())
  // Check geometry lazily, only along proposed footpaths. Keep the ordinary
  // travel planner independent so fares, clocks and saved trips do not change.
  const checked = new Map<number, boolean>()
  const segment = (u: number, v: number) =>
    Math.min(u, v) * vertices.length + Math.max(u, v)
  if (walking)
    for (const edge of edges)
      if (!walking.isStreet(edge.name))
        checked.set(segment(edge.u, edge.v), false)
  function open(u: number, v: number) {
    if (!clear) return true
    const key = segment(u, v)
    const known = checked.get(key)
    if (known !== undefined) return known
    const free = clear(vertices[u].xy, vertices[v].xy)
    checked.set(key, free)
    return free
  }
  const snaps = new Map<string, Snap>()
  function nearest(p: Point) {
    const key = p.join(',')
    const cached = snaps.get(key)
    if (cached) return cached
    let best = clear ? 0.2 ** 2 : Infinity
    let snap: Snap | undefined
    const candidates: (Snap & { d2: number })[] = []
    for (const edge of edges) {
      const from = vertices[edge.u].xy
      const dx = (p[0] - from[0]) * east,
        dy = (p[1] - from[1]) * north
      const t = Math.max(
        0,
        Math.min(1, (dx * edge.dx + dy * edge.dy) / edge.length2),
      )
      const d2 = (dx - t * edge.dx) ** 2 + (dy - t * edge.dy) ** 2
      if (d2 < best) {
        const xy: Point = [
          from[0] + (t * edge.dx) / east,
          from[1] + (t * edge.dy) / north,
        ]
        if (clear) candidates.push({ edge, xy, d2 })
        else {
          best = d2
          snap = { edge, xy }
        }
      }
    }
    if (clear)
      snap = candidates
        .sort((a, b) => a.d2 - b.d2)
        .find(({ edge, xy }) => clear(p, xy) && open(edge.u, edge.v))
    if (snap && best < 1) {
      if (snaps.size >= 256) snaps.clear()
      snaps.set(key, snap)
      return snap
    }
  }

  // Travel prices reuse the whole tree. Guided walks use an A* search to
  // avoid rechecking distant neighborhoods when a blocked segment is found.
  const km = new Float64Array(vertices.length)
  const prev = new Int32Array(vertices.length)
  let origin: Snap | undefined
  function distances(from: Snap, target?: Snap) {
    const queue: { id: number; d: number; priority: number }[] = []
    km.fill(Infinity)
    prev.fill(-1)
    function relax(id: number, d: number, parent: number) {
      if (km[id] <= d) return
      km[id] = d
      prev[id] = parent
      const priority = target ? d + distance(vertices[id].xy, target.xy) : d
      let i = queue.length
      while (i > 0) {
        const up = (i - 1) >> 1
        if (queue[up].priority <= priority) break
        queue[i] = queue[up]
        i = up
      }
      queue[i] = { id, d, priority }
    }
    for (const id of [from.edge.u, from.edge.v])
      relax(id, distance(from.xy, vertices[id].xy), -1)
    while (queue.length) {
      const { id, d } = queue[0]
      const last = queue.pop()!
      if (queue.length) {
        let i = 0
        while (2 * i + 1 < queue.length) {
          let child = 2 * i + 1
          if (queue[child + 1]?.priority < queue[child].priority) child++
          if (queue[child].priority >= last.priority) break
          queue[i] = queue[child]
          i = child
        }
        queue[i] = last
      }
      if (km[id] !== d) continue
      if (target && (id === target.edge.u || id === target.edge.v)) break
      for (const next of vertices[id].neighbors) {
        if (clear && checked.get(segment(id, next.to)) === false) continue
        relax(next.to, d + next.km, id)
      }
    }
    origin = target ? undefined : from
  }
  return (a: Point, b: Point): Trip => {
    const direct = { points: [a, b], km: distance(a, b) }
    if (direct.km < 0.05 && (!clear || clear(a, b))) return direct
    const unavailable = clear ? { points: [], km: Infinity } : direct
    const from = nearest(a),
      to = nearest(b)
    if (!from || !to) return unavailable
    const chain: Point[] = []
    if (from.edge !== to.edge) {
      for (let attempt = 0; attempt < 12; attempt++) {
        if (origin !== from) distances(from, clear ? to : undefined)
        const { u, v } = to.edge
        const cost = (id: number) => km[id] + distance(vertices[id].xy, to.xy)
        const end = cost(u) < cost(v) ? u : v
        if (!Number.isFinite(km[end])) return unavailable
        let blocked = false
        for (let id = end; id !== -1; id = prev[id]) {
          chain.push(vertices[id].xy)
          if (clear && prev[id] !== -1 && !open(id, prev[id])) blocked = true
        }
        if (!blocked) break
        chain.length = 0
      }
      if (!chain.length) return unavailable
      chain.reverse()
    }
    const points = [a, from.xy, ...chain, to.xy, b].filter(
      (p, i, arr) => !i || distance(p, arr[i - 1]) > 1e-8,
    )
    points[points.length - 1] = b
    return {
      points,
      km: points.reduce(
        (sum, p, i) => (i ? sum + distance(points[i - 1], p) : sum),
        0,
      ),
    }
  }
}
let findRoute: ReturnType<typeof planner> | undefined
export function route(a: Point, b: Point): Trip {
  findRoute ??= planner()
  return findRoute(a, b)
}
