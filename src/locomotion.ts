import { stairBarrier } from './public-stairs'
import {
  collides,
  footprint,
  nearbyBuildings,
  type Collider,
} from './buildings'
import {stallBounds} from './food-fronts'
import {nearbyFixtures} from './fuel'
import {parkedModel,bodies} from './lineup'
import {inCourt} from './kiln-court'
import {gardenObstacle} from './bay-grid'
import {withinGarden} from './hill-parcels'
import {plazaObstacle} from './plaza'
import {civicObstacle} from './civic'
import {portObstacle} from './embarcadero'
import {byRails} from './cove'
import {duneBarrier} from './shore'
import {inFountain} from './concourse'
import { insideLandmark } from './landmarks'
import type { Parked } from './streetscape'
import {type Box,overlaps} from './clearance'
import { distance, onLand, type XY } from './terrain'

type Obstacles = { houses: Collider[]; parked: Parked[]; dynamic?:Box[] }

export function staticDistrict([x, z]: XY, includeStalls=true): Obstacles {
  const houses = nearbyBuildings(x, z, 170).map((b) => {
    const points = footprint(b)
    const r =
      Math.max(...points.map(([a, c]) => Math.hypot(a - b[1], c - b[2]))) + 0.8
    return { x: b[1], z: b[2], points, r }
  })
  houses.push(...nearbyFixtures(x,z,170))
  if(includeStalls)houses.push(...stallBounds(x,z,170))
  return { houses, parked: [] }
}

export function obstacle(at: XY, district: Obstacles, coffee?: XY) {
  const [x, z] = at
  if (stairBarrier(x,z)) return 'landmark'
  if (inCourt(x,z)||gardenObstacle(x,z)||withinGarden(x,z)||insideLandmark(x, z)||inFountain(x,z)||duneBarrier(x,z)||byRails(x,z)||portObstacle(x,z)||civicObstacle(x,z)||plazaObstacle(x,z)) return 'landmark'
  if (collides(district.houses, x, z)) return 'building'
  if (!onLand(x, z)) return 'water'
  if (coffee && distance(coffee, at) < 0.94) return 'coffee'
  if(district.dynamic)for(const b of district.dynamic)if(overlaps(at,0,.2,.2,b))return 'car'
  for (const car of district.parked) {
    const dx = x - car.p[0],
      dz = z - car.p[1],
      c = Math.cos(car.angle),
      s = Math.sin(car.angle)
    if(dx*dx+dz*dz>21)continue
    const carBody=bodies[parkedModel(car)]
    if (Math.abs(dx * c - dz * s) < carBody.width*.5+.17 && Math.abs(dx * s + dz * c) < carBody.length*.5+.07)
      return 'car'
  }
}

export function walkStep(
  from: XY,
  [dx, dz]: XY,
  district: Obstacles,
  coffee?: XY,
): XY {
  const [x, z] = from
  const step: XY = [x + dx, z + dz]
  if (!obstacle(step, district, coffee)) return step
  if (Math.abs(dx) > 0.001 && !obstacle([x + dx, z], district, coffee))
    return [x + dx, z]
  if (Math.abs(dz) > 0.001 && !obstacle([x, z + dz], district, coffee))
    return [x, z + dz]
  return from
}
