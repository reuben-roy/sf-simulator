import {homeApproach} from './residences'
import {platform,stopAt} from './rail'
import {project,unproject,entrance} from './terrain'
import {blocks,clearEntrance} from './buildings'
import {views} from './vistas'
import {fronts} from './fronts'
import {same,place} from './places'

const cache = new Map<string, ReturnType<typeof entrance>>()
export function address(key: string) {
  if (!cache.has(key)) {
    const spot=place(key)
    const front=key.startsWith('w')?fronts.find(f=>same(place(f.id).xy,spot.xy)):null
    const e = entrance(homeApproach[key]?unproject(...homeApproach[key]):spot.xy),v=views[front?.id??key]
    if (v) e.at = [v[0], v[1]]
    const stop=stopAt(key)
    if(stop)e.at=platform(stop)
    if (blocks.size)
      e.at = clearEntrance(e.at, e.road.dz * e.side, -e.road.dx * e.side)
    if(key.startsWith('street~'))e.at=project(place(key).xy)
    if(cache.size>512)cache.clear()
    cache.set(key,e)
  }
  return cache.get(key)!
}
