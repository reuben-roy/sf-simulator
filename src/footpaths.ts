import { footprint, nearbyBuildings } from './buildings'
import { obstacle } from './locomotion'
import { planner } from './routes'
import {beachAccess} from './shore'
import { isStreet, distance, project, unproject, type XY } from './terrain'
import type { Point } from './places'

function clear(from: Point, to: Point) {
  const a = project(from),
    b = project(to)
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const length = distance(a, b)
  const houses = []
  for (const row of nearbyBuildings(
    a[0] + dx / 2,
    a[1] + dz / 2,
    170 + length / 2,
  )) {
    const x = row[1],
      z = row[2]
    const t = length
      ? Math.max(
          0,
          Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (length * length)),
        )
      : 0
    const d2 = (x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2
    for (let i = 3; i < row.length; i += 2) {
      if (row[i] ** 2 + row[i + 1] ** 2 < d2) continue
      houses.push({ x, z, points: footprint(row), r: Infinity })
      break
    }
  }
  const district = { houses, parked: [] }
  const steps = Math.max(1, Math.ceil(length / 0.32))
  for (let i = 0; i <= steps; i++) {
    if (obstacle([a[0] + (dx * i) / steps, a[1] + (dz * i) / steps], district))
      return false
  }
  return true
}

function approach(point:XY){
  const access=beachAccess(point)
  const start=unproject(...point)
  if(!access)return [start]
  const goal=unproject(...access.entry)
  if(clear(start,goal))return [start,goal]
  const nodes=[start,...access.tips.map(p=>unproject(...p)),goal]
  const remaining=nodes.map(p=>distance(project(p),access.entry))
  const costs=nodes.map(()=>Infinity),before=nodes.map(()=>-1)
  const visited=new Set<number>()
  costs[0]=0
  for(;;){
    let i=-1,score=Infinity
    for(const [j,cost]of costs.entries()){
      const estimate=cost+remaining[j]
      if(!visited.has(j)&&estimate<score){i=j;score=estimate}
    }
    if(i<0)return [start]
    if(clear(nodes[i],goal)){
      const path=[goal]
      while(i>=0){path.push(nodes[i]);i=before[i]}
      return path.reverse()
    }
    visited.add(i)
    const at=project(nodes[i])
    for(let j=1;j<nodes.length-1;j++){
      if(visited.has(j))continue
      const cost=costs[i]+distance(at,project(nodes[j]))
      if(cost>=costs[j]||!clear(nodes[i],nodes[j]))continue
      costs[j]=cost;before[j]=i
    }
  }
}

let plan: ReturnType<typeof planner> | undefined
export function footpath(start: XY, finish: XY, origin?: XY): XY[] {
  plan ??= planner({ clear, isStreet })
  const from = unproject(...start),
    to = unproject(...finish)
  const path = plan(from, to).points
  if(path.length)return path.map(project)
  const a=approach(start),b=approach(finish)
  if(a.length>1||b.length>1){
    const route=plan(a.at(-1)!,b.at(-1)!).points
    if(route.length)return [...a.slice(0,-1),...route,...b.slice(0,-1).reverse()].map(project)
  }
  if(!origin||distance(start,origin)>100)return []
  const entry = unproject(...origin)
  if (!clear(from, entry)) return []
  const viaEntry = plan(entry, to).points
  return viaEntry.length ? [start, ...viaEntry.map(project)] : []
}

export type District = Parameters<typeof obstacle>[1]

export function localDetours(
  path: XY[],
  center: XY,
  district: District,
  coffee?: XY,
  encounter?: XY | null,
) {
  const props = { houses: [], parked: district.parked }
  const blocked = (p: XY, scene = district) =>
    (encounter && distance(p, encounter) < 1.1) || obstacle(p, scene, coffee)
  function passable(a: XY, b: XY) {
    const count = Math.max(1, Math.ceil(distance(a, b) / 0.25))
    for (let i = 0; i <= count; i++) {
      if (
        blocked([
          a[0] + ((b[0] - a[0]) * i) / count,
          a[1] + ((b[1] - a[1]) * i) / count,
        ])
      )
        return false
    }
    return true
  }
  const meters = [0]
  const spans: { first: number; last: number }[] = []
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      length = distance(a, b)
    meters.push(meters[i - 1] + length)
    if (length < 0.01) continue
    const dx = (b[0] - a[0]) / length,
      dz = (b[1] - a[1]) / length
    const along = (center[0] - a[0]) * dx + (center[1] - a[1]) * dz
    const side = (center[0] - a[0]) * dz - (center[1] - a[1]) * dx
    if (Math.abs(side) > 85) continue
    const lo = Math.max(0, along - 85),
      hi = Math.min(length, along + 85)
    for (let t = lo; t <= hi; t += 0.25) {
      if (!blocked([a[0] + dx * t, a[1] + dz * t], props)) continue
      const hit = meters[i - 1] + t
      const prev = spans.at(-1)
      if (prev && hit < prev.last + 10) prev.last = hit
      else spans.push({ first: hit, last: hit })
    }
  }
  if (!spans.length) return path
  const point = (at: number): XY => {
    const i = meters.findIndex((m) => m >= at)
    if (i <= 0) return path[0]
    const a = path[i - 1],
      b = path[i]
    const t = (at - meters[i - 1]) / (meters[i] - meters[i - 1])
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
  let next = 0
  const result: XY[] = []
  for (const { first, last } of spans) {
    const start = Math.max(0, first - 5),
      end = Math.min(meters.at(-1)!, last + 5)
    const a = point(start),
      b = point(end),
      run = distance(a, b)
    if (run < 0.01) continue
    const dx = (b[0] - a[0]) / run,
      dz = (b[1] - a[1]) / run
    const inset = Math.min(4, run / 3)
    for (const side of [2, -2, 3.5, -3.5, 5, -5]) {
      const enter: XY = [
        a[0] + dx * inset - dz * side,
        a[1] + dz * inset + dx * side,
      ]
      const exit: XY = [
        b[0] - dx * inset - dz * side,
        b[1] - dz * inset + dx * side,
      ]
      if (passable(a, enter) && passable(enter, exit) && passable(exit, b)) {
        while (next < meters.length && meters[next] < start)
          result.push(path[next++])
        result.push(a, enter, exit, b)
        while (next < meters.length && meters[next] <= end) next++
        break
      }
    }
  }
  return result.concat(path.slice(next))
}
