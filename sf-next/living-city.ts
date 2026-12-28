import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  MeshBasicNodeMaterial,
  Object3D,
  Vector3,
  type Matrix4,
} from 'three/webgpu'
import { bodies, streetColor, streetModel, type Series } from '../src/lineup'
import {
  sampleCityGroundY,
  tileKey,
  TILE_SIZE,
  type CityMaterialLibrary,
  type CityTerrainData,
  type CityTileData,
  type TileBuildResult,
} from './city-contracts'
import { createCrowdSystem } from './crowds-pbr'
import { createFleetLibrary, type FleetCar, type FleetLibrary } from './fleet-pbr'

export type { FleetLibrary } from './fleet-pbr'
export type LivingCity = Awaited<ReturnType<typeof createLivingCity>>
type Slot = TileBuildResult['parkingSlots'][number]
const parkingLimit = 108
const trafficLimit = 28
const spawnRadius = 410
const recycleRadius = spawnRadius + 40
const wheelDetail = 32
const shadowRadius = 110
const refreshStep = 12
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const fraction = (n: number) => n - Math.floor(n)
const squared = (x: number, z: number) => x * x + z * z

function groundCar(
  root: Object3D,
  model: Series,
  terrain: CityTerrainData,
  x: number,
  z: number,
  yaw: number,
) {
  const { front, rear, track } = bodies[model]
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const height = (side: number, along: number) =>
    sampleCityGroundY(terrain, x + along * dx + side * dz, z + along * dz - side * dx)
  const fl = height(track, front),
    fr = height(-track, front)
  const rl = height(track, rear),
    rr = height(-track, rear)
  const slope = (fl + fr - rl - rr) / (2 * (front - rear))
  const bank = (fl + rl - fr - rr) / (4 * track)
  root.position.set(x, (fl + fr) / 2 - front * slope + 0.025, z)
  root.rotation.set(-Math.atan(slope), yaw, Math.atan(bank / Math.hypot(1, slope)), 'YXZ')
}

type Collider = { x: number; z: number; r: number }

function addBumpers(
  result: Collider[],
  x: number,
  z: number,
  yaw: number,
  dimensions: FleetCar['dimensions'],
) {
  const r = dimensions.width * 0.56
  const offset = dimensions.length / 2 - r
  const dx = Math.sin(yaw) * offset,
    dz = Math.cos(yaw) * offset
  result.push({ x: x + dx, z: z + dz, r }, { x: x - dx, z: z - dz, r })
}

function createParking(root: Group, fleet: FleetLibrary, terrain: CityTerrainData) {
  const batches = new Map<Series, ReturnType<FleetLibrary['parkedBatch']>>()
  const transform = new Object3D()
  const color = new Color()
  const colliders: Collider[] = [],
    bumpers: Collider[] = []
  const parked: { slot: Slot; model: Series }[] = []
  const shadows: { slot: Slot; matrix: Matrix4 }[] = []
  function select(results: TileBuildResult[], roads: ReturnType<typeof buildRoads>) {
    parked.length = 0
    const slots = results.flatMap((tile) => tile.parkingSlots).sort((a, b) => a.seed - b.seed)
    const occupied = new Map<number, Slot[]>()
    for (const slot of slots) {
      const model = streetModel(fraction(slot.seed * 0.61803399), slot.wide)
      if (!roads.canPark(slot, model)) continue
      const cell = Math.floor(slot.x / 8) * 4096 + Math.floor(slot.z / 8)
      if (occupied.get(cell)?.some((p) => squared(p.x - slot.x, p.z - slot.z) < 8 ** 2)) continue
      parked.push({ slot, model })
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const key = cell + i * 4096 + j
          const bucket = occupied.get(key)
          if (bucket) bucket.push(slot)
          else occupied.set(key, [slot])
        }
    }
  }
  function sync(x: number, z: number) {
    const nearby = parked
      .map(({ slot, model }) => ({
        slot,
        model,
        distance: squared(slot.x - x, slot.z - z),
      }))
      .sort((a, b) => a.distance - b.distance)
    shadows.length = colliders.length = bumpers.length = 0
    for (const { body } of batches.values()) body.count = 0
    for (const { slot, model, distance } of nearby.slice(0, parkingLimit)) {
      let batch = batches.get(model)
      if (!batch) {
        batch = fleet.parkedBatch(model, parkingLimit)
        batch.body.count = 0
        batches.set(model, batch)
        root.add(batch.body, batch.glass)
      }
      groundCar(transform, model, terrain, slot.x, slot.z, slot.yaw)
      transform.updateMatrix()
      if (distance <= (shadowRadius + refreshStep) ** 2) {
        const { width, height, length } = bodies[model]
        shadows.push({
          slot,
          matrix: transform.matrix.clone().scale(new Vector3(width, height, length)),
        })
      }
      const index = batch.body.count++
      batch.body.setMatrixAt(index, transform.matrix)
      color.setHex(streetColor(model, fraction(slot.seed * 0.38196601)))
      batch.colors.setXYZ(index, color.r, color.g, color.b)
      colliders.push({ x: slot.x, z: slot.z, r: bodies[model].width * 0.56 })
      if (distance < 32 ** 2) addBumpers(bumpers, slot.x, slot.z, slot.yaw, bodies[model])
    }
    for (const { body, glass, colors } of batches.values()) {
      glass.count = body.count
      glass.visible = body.visible = body.count > 0
      if (body.visible) {
        colors.needsUpdate = body.instanceMatrix.needsUpdate = true
        body.computeBoundingSphere()
        glass.boundingSphere = body.boundingSphere
      }
    }
  }
  return {
    select,
    sync,
    shadows,
    colliders,
    bumpers,
    dispose() {
      for (const { body, glass } of batches.values()) {
        body.dispose()
        glass.dispose()
      }
      batches.clear()
      parked.length = shadows.length = colliders.length = bumpers.length = 0
    },
  }
}

type Edge = {
  key: string
  end: string
  name: string
  x: number
  z: number
  dx: number
  dz: number
  length: number
  lane: number
  half: number
  next?: Edge
  reverse?: Edge
}
const nodeKey = (x: number, z: number) => Math.round(x * 10) + ',' + Math.round(z * 10)

function buildRoads(tiles: CityTileData[]) {
  const edges = new Map<string, Edge>()
  const streets = new Map<number, Edge[]>()
  const cell = (x: number, z: number) => Math.floor(x / 32) * 1024 + Math.floor(z / 32)
  const intersections = new Map<string, Edge[]>()
  function connect(x: number, z: number, bx: number, bz: number, name: string, width: number) {
    const start = nodeKey(x, z),
      end = nodeKey(bx, bz)
    const key = start + '/' + end
    const length = Math.hypot(bx - x, bz - z)
    if (length < 0.1 || edges.has(key)) return
    const half = width / 2
    const lane = Math.min(width * 0.25, Math.max(2.1, half - 3.2))
    const edge: Edge = {
      key,
      end,
      name,
      x,
      z,
      length,
      half,
      lane,
      dx: (bx - x) / length,
      dz: (bz - z) / length,
    }
    edges.set(key, edge)
    if (start < end) {
      for (let i = Math.floor((Math.min(x, bx) - 24) / 32); i <= (Math.max(x, bx) + 24) / 32; i++)
        for (let j = Math.floor((Math.min(z, bz) - 24) / 32); j <= (Math.max(z, bz) + 24) / 32; j++) {
          const k = i * 1024 + j
          const list = streets.get(k)
          if (list) list.push(edge)
          else streets.set(k, [edge])
        }
    }
    if (width < 6.6) return
    const group = intersections.get(start)
    if (group) group.push(edge)
    else intersections.set(start, [edge])
  }
  for (const { tx, tz, roads } of tiles) {
    for (const { pts, name, width } of roads) {
      for (let i = 2; i < pts.length; i += 2) {
        const x = pts[i - 2],
          z = pts[i - 1],
          dx = pts[i] - x,
          dz = pts[i + 1] - z
        // Neighbouring tiles include overlapping strips of the same streets.
        let lo = 0,
          hi = 1
        for (const [a, d, min] of [
          [x, dx, tx * TILE_SIZE],
          [z, dz, tz * TILE_SIZE],
        ]) {
          if (!d) {
            if (a < min || a > min + TILE_SIZE) hi = -1
          } else {
            const u = (min - a) / d,
              v = (min + TILE_SIZE - a) / d
            lo = Math.max(lo, Math.min(u, v))
            hi = Math.min(hi, Math.max(u, v))
          }
        }
        if (hi <= lo) continue
        const ax = x + lo * dx,
          az = z + lo * dz,
          bx = x + hi * dx,
          bz = z + hi * dz
        connect(ax, az, bx, bz, name, width)
        connect(bx, bz, ax, az, name, width)
      }
    }
  }
  function canPark(slot: Slot, model: Series) {
    const dx = Math.sin(slot.yaw),
      dz = Math.cos(slot.yaw)
    const clearance = bodies[model].width / 2 + 1.15
    let curb = false
    for (const road of streets.get(cell(slot.x, slot.z)) ?? []) {
      const x = slot.x - road.x,
        z = slot.z - road.z
      const along = x * road.dx + z * road.dz
      const endGap = Math.max(0, -along, along - road.length)
      const lateral = Math.abs(z * road.dx - x * road.dz)
      const angle = Math.abs(dx * road.dz - dz * road.dx)
      if (angle > 0.18 && squared(endGap, lateral) < 12 ** 2) return false
      if (endGap > bodies[model].length / 2 + 1.2) continue
      if (lateral < road.lane + clearance + (angle * bodies[model].length) / 2) return false
      if (angle < 0.01 && !endGap && lateral < road.half && lateral > road.half - 1.5) curb = true
    }
    return curb
  }
  // Divided boulevards have two parallel paths, each with its own centre stripe and sidewalk.
  function innerLane(edge: Edge) {
    const x = edge.x + (edge.dx * edge.length) / 2,
      z = edge.z + (edge.dz * edge.length) / 2
    return streets.get(cell(x, z))?.some((other) => {
      if (other.name !== edge.name || Math.abs(edge.dx * other.dz - edge.dz * other.dx) > 0.18) return false
      const along = (x - other.x) * other.dx + (z - other.z) * other.dz
      if (along < -2 || along > other.length + 2) return false
      const side = (other.z + along * other.dz - z) * edge.dx - (other.x + along * other.dx - x) * edge.dz
      return side > 2 && side < edge.half + other.half + 3.4
    })
  }
  for (const edge of edges.values()) {
    if (edge.half < 3.3 || innerLane(edge)) edges.delete(edge.key)
  }
  for (const edge of edges.values()) {
    let best = -Infinity
    for (const next of intersections.get(edge.end) ?? []) {
      if (!edges.has(next.key)) continue
      const dot = edge.dx * next.dx + edge.dz * next.dz
      if (dot < -0.2) {
        if (
          Math.abs(next.x + next.dx * next.length - edge.x) < 0.1 &&
          Math.abs(next.z + next.dz * next.length - edge.z) < 0.1
        )
          edge.reverse = next
        continue
      }
      const score = dot + (edge.name === next.name ? 0.4 : 0)
      if (score > best) {
        best = score
        edge.next = next
      }
    }
  }
  return { edges, canPark }
}

type Driver = {
  car: FleetCar
  model: Series
  cruise: number
  speed: number
  spin: number
  edge?: Edge
  previous?: Edge
  distance: number
  yaw: number
}

function place(driver: Driver, terrain: CityTerrainData, viewerX: number, viewerZ: number) {
  const { edge, previous, distance, car, model } = driver
  if (!edge) return
  let x = edge.x + edge.dx * distance - edge.lane * edge.dz
  let z = edge.z + edge.dz * distance + edge.lane * edge.dx
  let yaw = Math.atan2(edge.dx, edge.dz)
  const before = distance < edge.length / 2
  const other = before ? previous : edge.next
  if (distance > edge.length) {
    const turn = (distance - edge.length) / edge.lane
    const along = edge.length + edge.lane * Math.sin(turn)
    const side = edge.lane * Math.cos(turn)
    x = edge.x + edge.dx * along - side * edge.dz
    z = edge.z + edge.dz * along + side * edge.dx
    yaw += turn
  } else if (other) {
    const reach = Math.min(5, edge.length / 2, other.length / 2)
    const gap = before ? distance : edge.length - distance
    if (gap < reach) {
      const along = before ? other.length + gap : -gap
      const t = (reach - gap) / (2 * reach)
      const blend = t * t * (3 - 2 * t)
      x += (other.x + along * other.dx - other.lane * other.dz - x) * blend
      z += (other.z + along * other.dz + other.lane * other.dx - z) * blend
      const angle = Math.atan2(other.dx, other.dz) - yaw
      yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend
    }
  }
  const turn = yaw - driver.yaw
  driver.yaw = yaw
  groundCar(car.root, model, terrain, x, z, yaw)
  car.setDetail(squared(x - viewerX, z - viewerZ) < wheelDetail ** 2)
  car.setWheels(driver.spin, clamp(Math.sin(turn) * 6, -0.45, 0.45))
}

function createTraffic(root: Group, fleet: FleetLibrary, terrain: CityTerrainData) {
  const drivers: Driver[] = Array.from({ length: trafficLimit }, (_, i) => {
    const seed = fraction((i + 1) * 0.754877666)
    const model = streetModel(seed, true)
    const car = fleet.spawnCar(model, streetColor(model, seed), true)
    car.root.visible = false
    root.add(car.root)
    return {
      car,
      model,
      cruise: 8 + 6 * fraction(seed * 17),
      distance: 0,
      speed: 0,
      spin: 0,
      yaw: 0,
    }
  })
  let edges = new Map<string, Edge>()
  let cooldown = 0,
    sequence = 0
  function remove(driver: Driver) {
    driver.edge = driver.previous = undefined
    driver.car.root.visible = false
  }
  function fill(x: number, z: number, initial: boolean) {
    const vacant = drivers.filter((d) => !d.edge)
    if (!vacant.length) return
    const candidates = []
    for (const edge of edges.values()) {
      if (edge.length < 12) continue
      const samples = Math.ceil(edge.length / 40)
      for (let i = 0; i < samples; i++) {
        const seed = fraction(++sequence * 0.61803399)
        const distance = 5 + ((i + 0.2 + seed * 0.6) * (edge.length - 10)) / samples
        const px = edge.x + edge.dx * distance - edge.lane * edge.dz
        const pz = edge.z + edge.dz * distance + edge.lane * edge.dx
        const range = Math.hypot(px - x, pz - z)
        if (range < (initial ? 18 : 78) || range > spawnRadius) continue
        candidates.push({
          edge,
          distance,
          px,
          pz,
          score: range + 112 * fraction(seed * 331),
        })
      }
    }
    candidates.sort((a, b) => a.score - b.score)
    for (const { edge, distance, px, pz } of candidates) {
      if (!vacant.length) break
      if (
        drivers.some(
          (d) => d.edge && squared(d.car.root.position.x - px, d.car.root.position.z - pz) < 15 ** 2,
        )
      )
        continue
      const driver = vacant.pop()!
      driver.edge = edge
      driver.distance = distance
      driver.speed = driver.cruise
      driver.yaw = Math.atan2(edge.dx, edge.dz)
      driver.car.root.visible = true
      place(driver, terrain, x, z)
    }
    cooldown = 0.6
  }
  function sync(network: Map<string, Edge>, x: number, z: number) {
    edges = network
    for (const d of drivers) {
      if (!d.edge) continue
      const edge = edges.get(d.edge.key)
      const p = d.car.root.position
      if (!edge || squared(p.x - x, p.z - z) > recycleRadius ** 2) remove(d)
      else {
        d.edge = edge
        d.previous = d.previous && edges.get(d.previous.key)
      }
    }
    fill(x, z, !drivers.some((d) => d.edge))
  }
  let lastX = 0,
    lastZ = 0
  function update(dt: number, x: number, z: number) {
    const tracking = dt > 0 && squared(x - lastX, z - lastZ) < (30 * dt) ** 2
    const vx = tracking ? (x - lastX) / dt : 0,
      vz = tracking ? (z - lastZ) / dt : 0
    lastX = x
    lastZ = z
    for (const d of drivers) {
      if (!d.edge) continue
      const p = d.car.root.position
      if (squared(p.x - x, p.z - z) > recycleRadius ** 2) {
        remove(d)
        continue
      }
      const dx = Math.sin(d.yaw),
        dz = Math.cos(d.yaw)
      let target = d.edge.next
        ? d.cruise
        : Math.min(d.cruise, 2.4 + 0.55 * Math.max(0, d.edge.length - d.distance))
      function yieldTo(px: number, pz: number, clearance: number) {
        const ahead = (px - p.x) * dx + (pz - p.z) * dz
        if (ahead <= 0 || ahead > 28 || Math.abs((px - p.x) * dz - (pz - p.z) * dx) > 2.25) return
        target = Math.min(target, Math.max(0, (ahead - clearance) * 0.75))
      }
      yieldTo(x, z, 6)
      const sideways = vx * dz - vz * dx
      if (Math.abs(sideways) > 0.5) {
        const crossing = ((p.x - x) * dz - (p.z - z) * dx) / sideways
        if (crossing > 0 && crossing < 2.5) {
          const px = x + vx * crossing,
            pz = z + vz * crossing
          const ahead = (px - p.x) * dx + (pz - p.z) * dz
          if (ahead > 0 && Math.abs(ahead - crossing * d.speed) < 7) {
            target = Math.min(target, Math.max(0, (ahead - 5.5) / (crossing + 0.8)))
          }
        }
      }
      for (const other of drivers) {
        if (other === d || !other.edge) continue
        const q = other.car.root.position
        yieldTo(q.x, q.z, 1.5 + (d.car.dimensions.length + other.car.dimensions.length) / 2)
      }
      d.speed += clamp(target - d.speed, -5.5 * dt, 2.1 * dt)
      const travel = d.speed * dt
      d.distance += travel
      d.spin += travel
      while (d.edge && d.distance >= d.edge.length) {
        if (!d.edge.next) {
          if (!d.edge.reverse || squared(p.x - x, p.z - z) > 85 ** 2) {
            remove(d)
            break
          }
          const end = d.edge.length + Math.PI * d.edge.lane
          if (d.distance < end) break
          d.distance -= end
          d.previous = undefined
          d.edge = d.edge.reverse
          continue
        }
        d.distance -= d.edge.length
        d.previous = d.edge
        d.edge = d.edge.next
      }
      place(d, terrain, x, z)
    }
    cooldown -= dt
    if (cooldown <= 0 && drivers.some((d) => !d.edge)) fill(x, z, false)
  }
  return { sync, update, drivers }
}

export async function createLivingCity(
  assetsBaseUrl: string,
  terrain: CityTerrainData,
  materials: CityMaterialLibrary,
) {
  const [vehicles, people] = await Promise.allSettled([
    createFleetLibrary(assetsBaseUrl, materials),
    createCrowdSystem(assetsBaseUrl, materials),
  ])
  if (vehicles.status === 'rejected') {
    if (people.status === 'fulfilled') people.value.dispose()
    throw vehicles.reason
  }
  if (people.status === 'rejected') {
    vehicles.value.dispose()
    throw people.reason
  }
  const fleet = vehicles.value,
    crowd = people.value
  const root = new Group()
  root.name = 'Living SF'
  root.add(crowd.root)
  const parking = createParking(root, fleet, terrain)
  const traffic = createTraffic(root, fleet, terrain)
  // One shared, tapered silhouette for all four cascades outside the detailed traffic range.
  const silhouette = new BoxGeometry(1, 1, 1, 1, 2, 1).translate(0, 0.5, 0)
  const vertices = silhouette.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) > 0.5) {
      vertices.setX(i, vertices.getX(i) * 0.82)
      vertices.setZ(i, vertices.getZ(i) * 0.55 - 0.06)
    }
  }
  const shadow = new MeshBasicNodeMaterial({
    colorWrite: false,
    depthWrite: false,
  })
  const casters = new InstancedMesh(silhouette, shadow, parkingLimit + trafficLimit)
  casters.name = 'Fleet shadows'
  casters.castShadow = true
  casters.frustumCulled = false
  root.add(casters)
  const proxy = new Object3D()
  function updateShadows(x: number, z: number) {
    casters.count = 0
    for (const { slot, matrix } of parking.shadows) {
      if (squared(slot.x - x, slot.z - z) <= shadowRadius ** 2) casters.setMatrixAt(casters.count++, matrix)
    }
    for (const { car, edge } of traffic.drivers) {
      if (!edge) continue
      const p = car.root.position
      const range = squared(p.x - x, p.z - z)
      if (range < wheelDetail ** 2 || range > shadowRadius ** 2) continue
      proxy.position.copy(p)
      proxy.quaternion.copy(car.root.quaternion)
      const { length, width, height } = car.dimensions
      proxy.scale.set(width, height, length)
      proxy.updateMatrix()
      casters.setMatrixAt(casters.count++, proxy.matrix)
    }
    casters.instanceMatrix.needsUpdate = true
    for (const walker of crowd.root.children)
      walker.castShadow = squared(walker.position.x - x, walker.position.z - z) < 32 ** 2
  }
  let active: TileBuildResult[] = []
  let lastX = Infinity,
    lastZ = Infinity
  function refresh(x: number, z: number) {
    lastX = x
    lastZ = z
    parking.sync(x, z)
    crowd.syncTiles(active, terrain, x, z)
  }
  function syncTiles(tiles: CityTileData[], nearResults: TileBuildResult[], x: number, z: number) {
    const next = nearResults.filter((t) => t.lod === 'near')
    if (next.length !== active.length || next.some((t) => !active.includes(t))) {
      active = next
      const keys = new Set(active.map((r) => r.key))
      const roads = buildRoads(tiles.filter((t) => keys.has(tileKey(t.tx, t.tz))))
      parking.select(active, roads)
      traffic.sync(roads.edges, x, z)
      refresh(x, z)
    } else if (squared(x - lastX, z - lastZ) > refreshStep ** 2) refresh(x, z)
  }
  function update(dt: number, x: number, z: number) {
    if (squared(x - lastX, z - lastZ) > refreshStep ** 2) refresh(x, z)
    traffic.update(dt, x, z)
    crowd.update(dt, terrain)
    updateShadows(x, z)
  }
  function getTrafficColliders() {
    const result = parking.colliders.concat(parking.bumpers)
    for (const { car, edge, yaw } of traffic.drivers) {
      if (!edge) continue
      const { x, z } = car.root.position
      result.push({ x, z, r: car.dimensions.width * 0.56 })
      if (squared(x - lastX, z - lastZ) < 32 ** 2) addBumpers(result, x, z, yaw, car.dimensions)
    }
    return result
  }
  function getStats() {
    return {
      parkedCars: parking.colliders.length,
      movingCars: traffic.drivers.filter((d) => d.edge).length,
      pedestrians: crowd.count,
    }
  }
  function dispose() {
    active = []
    parking.dispose()
    traffic.sync(new Map(), 0, 0)
    casters.dispose()
    silhouette.dispose()
    shadow.dispose()
    crowd.dispose()
    fleet.dispose()
    root.clear()
    root.removeFromParent()
  }
  return {
    root,
    fleet,
    syncTiles,
    update,
    getTrafficColliders,
    getStats,
    dispose,
  }
}
