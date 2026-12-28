import type { CityRouterHandle, RouteGuidance, RoutePlan, RouteTurn } from './gameplay-contracts'

type Point = [number, number]
type Snap = { u: number; v: number; street: string; point: Point }
type Graph = Awaited<ReturnType<typeof readGraph>>

async function readGraph(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error(`Road graph: HTTP ${response.status}`)
  const data = await response.arrayBuffer()
  const [magic, count, arcs] = new Uint32Array(data, 0, 3)
  if (magic !== 0x31524653 || !count || !arcs) throw Error('Invalid SFR1 road graph')
  const xy = new Float32Array(data, 12, 2 * count)
  const offsets = new Uint32Array(data, 12 + xy.byteLength, count + 1)
  const start = offsets.byteOffset + offsets.byteLength
  const length = new Float32Array(data, start, arcs)
  const neighbor = new Uint16Array(data, start + 4 * arcs, arcs)
  const street = new Uint16Array(data, start + 6 * arcs, arcs)
  const names: string[] = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, start + 8 * arcs)),
  )
  if (offsets[count] !== arcs || !names.length) throw Error('Incomplete road graph')
  return { count, xy, offsets, length, neighbor, street, names }
}

// Share the download when the directory and router start together.
const downloads = new Map<string, Promise<Graph>>()
export function loadRoadGraph(base: string) {
  const url = base.replace(/\/?$/, '/') + 'road-graph.bin'
  const existing = downloads.get(url)
  if (existing) return existing
  const download = readGraph(url).finally(() => downloads.delete(url))
  downloads.set(url, download)
  return download
}

function projection(x: number, z: number, ax: number, az: number, dx: number, dz: number) {
  const d2 = dx * dx + dz * dz
  return d2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / d2)) : 0
}

const cell = (n: number) => Math.floor(n / 96)
function roadIndex({ count, xy, offsets, neighbor, names, street }: Graph) {
  const cells = new Map<number, { u: number; arc: number }[]>()
  for (let u = 0; u < count; u++) {
    for (let arc = offsets[u]; arc < offsets[u + 1]; arc++) {
      const v = neighbor[arc]
      if (u >= v) continue
      const ax = cell(xy[2 * u]),
        az = cell(xy[2 * u + 1])
      const bx = cell(xy[2 * v]),
        bz = cell(xy[2 * v + 1])
      const edge = { u, arc }
      for (let i = Math.min(ax, bx); i <= Math.max(ax, bx); i++) {
        for (let j = Math.min(az, bz); j <= Math.max(az, bz); j++) {
          const key = i + 1024 * j
          const list = cells.get(key)
          if (list) list.push(edge)
          else cells.set(key, [edge])
        }
      }
    }
  }
  return (x: number, z: number) => {
    let best = Infinity
    let snap: Snap | undefined
    const center = cell(x) + 1024 * cell(z)
    for (let r = 0; r <= 64; r++) {
      for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
          const list = cells.get(center + i + 1024 * j)
          if (!list) continue
          for (const { u, arc } of list) {
            const v = neighbor[arc]
            const ax = xy[u * 2],
              az = xy[u * 2 + 1]
            const dx = xy[v * 2] - ax,
              dz = xy[v * 2 + 1] - az
            const t = projection(x, z, ax, az, dx, dz)
            const px = ax + t * dx,
              pz = az + t * dz
            const d2 = (px - x) ** 2 + (pz - z) ** 2
            if (d2 < best) {
              best = d2
              snap = { u, v, point: [px, pz], street: names[street[arc] & 0x7fff] }
            }
          }
        }
      }
      if (best <= (r * 96) ** 2) break
    }
    return snap
  }
}

function pathfinder(graph: Graph) {
  const { count, xy, offsets, length, neighbor, names, street } = graph
  const snap = roadIndex(graph)
  const cost = new Float64Array(count)
  const parent = new Int32Array(count)
  const via = new Uint16Array(count)
  const queue: { id: number; distance: number; priority: number }[] = []

  return (
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    label: string,
  ): RoutePlan | null => {
    if (![fromX, fromZ, toX, toZ].every(Number.isFinite)) return null
    const start = snap(fromX, fromZ),
      end = snap(toX, toZ)
    if (!start || !end) return null
    const points = [start.point]
    const streets: string[] = []
    function append(point: Point, name: string) {
      const prev = points[points.length - 1]
      if (Math.hypot(point[0] - prev[0], point[1] - prev[1]) < 0.001) return
      points.push(point)
      streets.push(name)
    }
    if (start.u !== end.u || start.v !== end.v) {
      cost.fill(Infinity)
      queue.length = 0
      const [tx, tz] = end.point
      function relax(id: number, distance: number, prev: number, road: number) {
        if (distance >= cost[id]) return
        cost[id] = distance
        parent[id] = prev
        via[id] = road
        const dx = xy[id * 2] - tx,
          dz = xy[id * 2 + 1] - tz
        const priority = distance + Math.sqrt(dx * dx + dz * dz)
        let i = queue.length
        while (i > 0) {
          const up = (i - 1) >> 1
          if (queue[up].priority <= priority) break
          queue[i] = queue[up]
          i = up
        }
        queue[i] = { id, distance, priority }
      }
      for (const id of [start.u, start.v]) {
        relax(id, Math.hypot(xy[2 * id] - start.point[0], xy[2 * id + 1] - start.point[1]), -1, 0)
      }
      let goal = -1
      while (queue.length) {
        const { id, distance } = queue[0]
        const last = queue.pop()!
        if (queue.length) {
          let i = 0
          while (2 * i + 1 < queue.length) {
            let child = 2 * i + 1
            if (child + 1 < queue.length && queue[child + 1].priority < queue[child].priority)
              child++
            if (queue[child].priority >= last.priority) break
            queue[i] = queue[child]
            i = child
          }
          queue[i] = last
        }
        if (distance !== cost[id]) continue
        // At either endpoint the heuristic is exactly the remaining partial edge.
        if (id === end.u || id === end.v) {
          goal = id
          break
        }
        for (let a = offsets[id]; a < offsets[id + 1]; a++) {
          relax(neighbor[a], distance + length[a], id, street[a] & 0x7fff)
        }
      }
      if (goal < 0) return null
      const chain: number[] = []
      for (let id = goal; id >= 0; id = parent[id]) chain.push(id)
      for (const id of chain.reverse()) {
        append([xy[2 * id], xy[2 * id + 1]], parent[id] < 0 ? start.street : names[via[id]])
      }
    }
    append(end.point, end.street)
    const turns: RouteTurn[] = []
    let meters = 0
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i],
        [px, pz] = points[i - 1]
      const dx = x - px,
        dz = z - pz
      meters += Math.hypot(dx, dz)
      if (i >= streets.length) continue
      const nx = points[i + 1][0] - x,
        nz = points[i + 1][1] - z
      const angle = Math.atan2(dz * nx - dx * nz, dx * nx + dz * nz)
      if (streets[i] === streets[i - 1] && Math.abs(angle) < 1.2) continue
      const action = Math.abs(angle) < 0.45 ? 'Continue' : angle > 0 ? 'Turn left' : 'Turn right'
      turns.push({
        meters,
        street: streets[i],
        angle,
        instruction: action + ' onto ' + streets[i],
        x,
        z,
      })
    }
    const [x, z] = end.point
    turns.push({
      meters,
      street: streets.at(-1) ?? end.street,
      angle: 0,
      instruction: 'Arrive at ' + label,
      x,
      z,
    })
    return {
      from: [fromX, fromZ],
      to: [toX, toZ],
      destinationLabel: label,
      points,
      turns,
      totalMeters: meters,
      bikeSeconds: meters / 6.5,
      carSeconds: meters / 13.5,
      activeStreet: streets[0] ?? start.street,
    }
  }
}

function getGuidance(route: RoutePlan, x: number, z: number, yaw: number): RouteGuidance {
  const { points, turns, totalMeters } = route
  const end = points[points.length - 1]
  let along = 0,
    progress = 0,
    segment = 1,
    fraction = 0
  let best = Infinity,
    alignment = -Infinity
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw)
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]
    const dx = points[i][0] - ax,
      dz = points[i][1] - az
    const t = projection(x, z, ax, az, dx, dz)
    const d2 = (ax + t * dx - x) ** 2 + (az + t * dz - z) ** 2
    const length = Math.hypot(dx, dz)
    const heading = (fx * dx + fz * dz) / length
    if (d2 < best || (d2 === best && heading > alignment)) {
      progress = along + length * t
      segment = i
      fraction = t
      best = d2
      alignment = heading
    }
    along += length
  }
  const distance = Math.hypot(end[0] - x, end[1] - z)
  const arrived = distance < 22 || Math.hypot(route.to[0] - x, route.to[1] - z) < 22
  let activeStreet = route.activeStreet
  let nextTurn: RouteTurn | null = null
  for (const turn of turns) {
    if (turn.meters > progress + 0.01 || turn === turns.at(-1)) {
      if (!arrived) nextTurn = turn
      break
    }
    activeStreet = turn.street
  }
  let steerTarget = end
  let ahead = 18
  for (let i = segment; i < points.length; i++) {
    const [ax, az] = points[i - 1]
    const dx = points[i][0] - ax,
      dz = points[i][1] - az
    const length = Math.hypot(dx, dz)
    const left = length * (1 - fraction)
    if (left >= ahead) {
      const t = fraction + ahead / length
      steerTarget = [ax + dx * t, az + dz * t]
      break
    }
    ahead -= left
    fraction = 0
  }
  return {
    remainingMeters: Math.max(0, totalMeters - progress),
    nextTurn,
    distToNextTurn: nextTurn ? Math.max(0, nextTurn.meters - progress) : 0,
    offRouteMeters: points.length === 1 ? distance : Math.sqrt(best),
    arrived,
    steerTarget,
    activeStreet,
  }
}

export async function createCityRouter(worldBaseUrl: string): Promise<CityRouterHandle> {
  const graph = await loadRoadGraph(worldBaseUrl)
  let solve: ReturnType<typeof pathfinder> | undefined = pathfinder(graph)
  return {
    get ready() {
      return !!solve
    },
    nodeCount: graph.count,
    edgeCount: graph.neighbor.length / 2,
    computeRoute: (...args) => solve?.(...args) ?? null,
    getGuidance,
    dispose() {
      solve = undefined
    },
  }
}
