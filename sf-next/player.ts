import { Group, MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu'
import { createChaseBike } from './bike-view'
import {
  sampleCityGroundY,
  tileCoord,
  tileKey,
  type CityGlobalData,
  type CityManifest,
  type CityTerrainData,
  type CityTileData,
  type PlayMode,
  type SFDestination,
  type TileBuildResult,
} from './city-contracts'
import { createDeepDriver } from './deep-driving'
import type { BreakawayControllerHandle, DrivingInput } from './gameplay-contracts'
import type { FleetLibrary } from './fleet-pbr'

export type View = 'fp' | 'chase' | 'aerial'
type Vehicle = { x: number; z: number; r: number }
type Point = [number, number, number]
type Position = { x: number; z: number; yaw: number }
type Building = TileBuildResult['colliders'][number]
const { clamp, damp } = MathUtils
const vistas: Record<string, [Point, Point]> = {
  embarcadero: [
    [2200, 17, -2900],
    [2350, 23, -2810],
  ],
  'alamo-square': [
    [-1196, 13, -687],
    [-1110, 10, -698],
  ],
  'crissy-field': [
    [-3630, 15, -3870],
    [-5140, 82, -5350],
  ],
  'market-fidi': [
    [1590, 5, -2099],
    [1830, 33, -2333],
  ],
  'twin-peaks': [
    [-2310, 24, 1710],
    [1160, 48, -1990],
  ],
}

function onStreet(
  pos: Position,
  tiles: CityTileData[],
  valid: (x: number, z: number) => boolean,
  street?: string,
) {
  let best = Infinity,
    match: Position | undefined
  for (const tile of tiles)
    for (const { pts, name } of tile.roads) {
      if (street && name !== street) continue
      for (let i = 2; i < pts.length; i += 2) {
        const ax = pts[i - 2],
          az = pts[i - 1],
          dx = pts[i] - ax,
          dz = pts[i + 1] - az
        const t = clamp(((pos.x - ax) * dx + (pos.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
        const x = ax + dx * t,
          z = az + dz * t,
          d = (pos.x - x) ** 2 + (pos.z - z) ** 2
        if (d >= best || !valid(x, z)) continue
        let yaw = Math.atan2(dx, dz)
        if (Math.cos(yaw - pos.yaw) < 0) yaw += Math.PI
        best = d
        match = { x, z, yaw }
      }
    }
  return match
}

function indexShoreline(rings: [number, number][][]) {
  const bands = new Map<number, number[]>()
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j],
        [bx, bz] = ring[i]
      if (az === bz) continue
      const low = Math.floor(Math.min(az, bz) / 32),
        high = Math.floor(Math.max(az, bz) / 32)
      for (let row = low; row <= high; row++) {
        const edges = bands.get(row) ?? []
        edges.push(ax, az, bx, bz)
        bands.set(row, edges)
      }
    }
  }
  return (x: number, z: number) => {
    const edges = bands.get(Math.floor(z / 32))
    if (!edges) return false
    let inside = false
    for (let i = 0; i < edges.length; i += 4) {
      const ax = edges[i],
        az = edges[i + 1],
        bx = edges[i + 2],
        bz = edges[i + 3]
      if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) inside = !inside
    }
    return inside
  }
}

function projectOut(point: Vector3, x: number, z: number, radius: number, building: Building) {
  if ((x - building.x) ** 2 + (z - building.z) ** 2 > (radius + building.r) ** 2) return false
  const { ring } = building
  let best = Infinity,
    nx = 0,
    nz = 0,
    within = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const ax = ring[j],
      az = ring[j + 1],
      bx = ring[i],
      bz = ring[i + 1]
    const dx = bx - ax,
      dz = bz - az
    if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) within = !within
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
    const u = x - ax - t * dx,
      v = z - az - t * dz
    if (u * u + v * v < best) {
      best = u * u + v * v
      nx = u
      nz = v
    }
  }
  if (!within && best >= radius * radius - 1e-8) return false
  if (best < 1e-14) return true
  const scale = (within ? -radius : radius) / Math.sqrt(best) - 1
  point.x += nx * scale
  point.z += nz * scale
  return true
}

export function createPlayer(
  camera: PerspectiveCamera,
  terrain: CityTerrainData,
  city: CityGlobalData,
  manifest: CityManifest,
  fleet: FleetLibrary,
  breakaway: BreakawayControllerHandle,
) {
  const root = new Group()
  const driver = createDeepDriver(terrain)
  let wet = false
  let guidedTarget: [number, number] | null = null
  let telemetry = driver.getTelemetry()
  const car = fleet.spawnCar('hatch', 0xb82422, true)
  const bike = createChaseBike()
  root.add(car.root, bike.root)
  const position = new Vector3(),
    flight = new Vector3(),
    direction = new Vector3(),
    probe = new Vector3()
  const state = {
    position,
    mode: 'bike' as PlayMode,
    firstPerson: true,
    speed: 0,
    yaw: 0,
    steer: 0,
    pitch: 0,
    lean: 0,
    cadence: 0,
  }
  const keys = new Set<string>()
  const ground = (x: number, z: number) => sampleCityGroundY(terrain, x, z)
  const onLand = indexShoreline(city.landRings)
  const inWater = indexShoreline(city.waterRings)
  const land = (x: number, z: number) =>
    ground(x, z) >= 0 && (!city.landRings.length || onLand(x, z)) && !inWater(x, z)
  let tiles: CityTileData[] = [],
    near: TileBuildResult[] = [],
    local: Building[] = []
  let centerX = Infinity,
    centerZ = Infinity
  const loaded = new Set<string>()
  function syncTiles(data: CityTileData[], results: TileBuildResult[]) {
    tiles = data
    near = results
    centerX = Infinity
    loaded.clear()
    for (const tile of near) loaded.add(tile.key)
  }
  function refresh() {
    if ((position.x - centerX) ** 2 + (position.z - centerZ) ** 2 < 100) return
    centerX = position.x
    centerZ = position.z
    local = []
    for (const tile of near)
      for (const b of tile.colliders) {
        if ((b.x - centerX) ** 2 + (b.z - centerZ) ** 2 < (b.r + 24) ** 2) local.push(b)
      }
  }
  let yawOffset = 0,
    pitchOffset = 0,
    lookYaw = 0,
    lookPitch = 0,
    dragging = false
  let chaseYaw = 0
  let priorMode: PlayMode = 'bike'
  const bikeOffsets = [0, 0.42, -0.42]
  function slide(x: number, z: number, traffic: Vehicle[]) {
    const r = 0.48
    const sin = Math.sin(state.yaw),
      cos = Math.cos(state.yaw)
    probe.set(x, 0, z)
    for (let pass = 0; pass < 4; pass++) {
      let contact = false
      for (const offset of bikeOffsets) {
        const ox = sin * offset,
          oz = cos * offset
        for (const other of traffic) {
          const dx = probe.x + ox - other.x,
            dz = probe.z + oz - other.z
          if (dx * dx + dz * dz >= (r + other.r) ** 2 - 1e-8) continue
          const distance = Math.hypot(dx, dz)
          const push = (r + other.r - distance) / (distance || 1)
          probe.x += distance ? dx * push : r + other.r
          probe.z += dz * push
          contact = true
        }
        for (const b of local) if (projectOut(probe, probe.x + ox, probe.z + oz, r, b)) contact = true
      }
      if (!contact) break
      if (pass === 3) return false
    }
    const key = tileKey(...tileCoord(probe.x, probe.z))
    if (!manifest.tiles[key] || !loaded.has(key) || !land(probe.x, probe.z)) return false
    position.x = probe.x
    position.z = probe.z
    return true
  }
  function slope() {
    const x = Math.sin(state.yaw) * 2,
      z = Math.cos(state.yaw) * 2
    return Math.atan((ground(position.x + x, position.z + z) - ground(position.x - x, position.z - z)) / 4)
  }
  function stop() {
    keys.clear()
    flight.setScalar(0)
    state.speed = state.lean = state.steer = state.cadence = 0
    yawOffset = pitchOffset = lookYaw = lookPitch = 0
    dragging = false
  }
  function resetCar() {
    driver.syncEnvironment(tiles, near, [], breakaway.getDestruction().getRubbleColliders())
    driver.reset(position.x, position.z, state.yaw, 'hatch')
    telemetry = driver.getTelemetry()
    position.y = driver.getState().y
    state.pitch = telemetry.pitch
    state.lean = telemetry.roll
  }
  function updateBreakaway(dt: number) {
    const action = breakaway.update(dt, keys, camera, lookYaw, lookPitch)
    position.copy(camera.position)
    state.yaw = camera.rotation.y - Math.PI
    state.pitch = camera.rotation.x
    state.speed = action.speed
  }
  function aimAt(x: number, y: number, z: number) {
    if (state.mode !== 'breakaway') return
    const dx = x - position.x,
      dz = z - position.z
    lookYaw += Math.atan2(dx, dz) - state.yaw
    lookPitch += Math.atan2(y - position.y, Math.hypot(dx, dz)) - state.pitch
    yawOffset = lookYaw
    pitchOffset = lookPitch
    updateBreakaway(0)
  }
  function setMode(next: PlayMode) {
    if (next === state.mode) return
    if (next === 'breakaway') {
      stop()
      state.firstPerson = true
      state.mode = next
      car.root.visible = bike.root.visible = false
      camera.fov = 68
      camera.near = 0.06
      camera.updateProjectionMatrix()
      updateBreakaway(0)
      return
    }
    if (next === 'fly') {
      if (state.mode !== 'breakaway') priorMode = state.mode
      position.copy(camera.position)
      if (state.mode !== 'breakaway') state.yaw += lookYaw
    } else if (state.mode === 'fly' || state.mode === 'breakaway') {
      const road = onStreet({ x: position.x, z: position.z, yaw: state.yaw }, tiles, land)
      if (!road) return
      position.set(road.x, ground(road.x, road.z), road.z)
      state.yaw = road.yaw
    }
    stop()
    state.mode = next
    state.firstPerson = next === 'bike'
    state.pitch = next === 'fly' ? camera.rotation.x : slope()
    if (next === 'fly') pitchOffset = state.pitch
    if (state.mode === 'car') resetCar()
    chaseYaw = state.yaw
    refresh()
    pose(0)
  }
  function teleport(dest: SFDestination, mode: PlayMode = state.mode, view?: View) {
    stop()
    const aerial = view === 'aerial'
    state.mode = aerial ? 'fly' : mode
    if (mode !== 'fly') priorMode = mode
    state.firstPerson = view === 'fp' || (!view && mode === 'bike')
    state.yaw = dest.yaw
    if (state.mode === 'fly') {
      const vista = vistas[dest.id]
      const [x, y, z] = (aerial && (dest.aerialPos ?? vista?.[0])) || [dest.x, aerial ? 40 : 5, dest.z]
      position.set(x, ground(x, z) + y, z)
      const target = aerial && (dest.aerialTarget ?? vista?.[1])
      if (target) {
        const [tx, ty, tz] = target
        state.yaw = Math.atan2(tx - x, tz - z)
        pitchOffset = Math.atan2(ground(tx, tz) + ty - position.y, Math.hypot(tx - x, tz - z))
      } else pitchOffset = aerial ? -0.28 : 0
      state.pitch = pitchOffset
    } else {
      const preferred = dest.name.split(/ & | · /)[0]
      const road = onStreet(dest, tiles, land, preferred) ?? onStreet(dest, tiles, land)
      if (!road) throw new Error('No accessible road at ' + dest.name)
      position.set(road.x, ground(road.x, road.z), road.z)
      state.yaw = road.yaw
      state.pitch = slope()
      if (dest.id === 'north-beach' && state.mode === 'bike' && state.firstPerson) {
        pitchOffset = lookPitch = 0.15
      }
    }
    if (state.mode === 'car') resetCar()
    chaseYaw = state.yaw
    refresh()
    pose(0)
  }
  function drag(dx: number, dy: number) {
    if (state.mode === 'breakaway') {
      yawOffset -= dx * 0.004
      pitchOffset =
        lookPitch + clamp(pitchOffset - lookPitch - dy * 0.004, -1.5 - state.pitch, 1.5 - state.pitch)
      return
    }
    if (state.mode === 'fly') state.yaw -= dx * 0.004
    else yawOffset = clamp(yawOffset - dx * 0.004, -Math.PI, Math.PI)
    const limit = state.mode === 'fly' ? 1.54 : 0.96
    pitchOffset = clamp(pitchOffset - dy * 0.004, -limit, limit)
  }
  function pose(dt: number) {
    const driving = state.mode === 'car',
      flying = state.mode === 'fly'
    const { yaw, lean, pitch, firstPerson } = state
    bike.root.visible = !driving && !flying && !firstPerson
    car.root.visible = driving
    const fov = flying ? 54 : firstPerson ? 62 : 57
    if (camera.fov !== fov || camera.near !== 0.12) {
      camera.fov = fov
      camera.near = 0.12
      camera.updateProjectionMatrix()
    }
    camera.position.copy(position)
    if (flying) {
      camera.rotation.set(pitch, Math.PI + yaw, 0, 'YXZ')
      return
    }
    const vehicle = driving ? car.root : bike.root
    vehicle.position.copy(position)
    vehicle.position.y += driving ? 0.035 : 0.075
    vehicle.rotation.set(-pitch, yaw, lean, 'YXZ')
    if (driving) car.setWheels(telemetry.wheelSpin, telemetry.wheelSteer)
    else if (!firstPerson) bike.pedal(state.cadence)
    if (firstPerson) {
      if (driving) {
        camera.position.x += Math.sin(yaw) * 0.8
        camera.position.z += Math.cos(yaw) * 0.8
        camera.position.y += car.dimensions.height * 0.92 + 0.8 * Math.sin(pitch)
      } else camera.position.y += 1.62 + 0.008 * Math.sin(state.cadence * 2)
      camera.rotation.set(
        pitch * 0.78 + lookPitch + (driving ? -0.06 : 0.03),
        Math.PI + yaw + lookYaw,
        -lean * 0.56,
        'YXZ',
      )
    } else {
      const delta = MathUtils.euclideanModulo(yaw - chaseYaw + Math.PI, Math.PI * 2) - Math.PI
      chaseYaw = damp(chaseYaw, chaseYaw + delta, 7, dt)
      const heading = chaseYaw + lookYaw
      const length = driving ? 6.7 : 4.6
      const angle = clamp(0.27 - lookPitch - pitch, -0.06, 1.26)
      const height = driving ? 1.4 - telemetry.heave * 0.5 : 1.24
      const sin = Math.sin(heading),
        cos = Math.cos(heading)
      for (let d = 0.3; d <= length; d += 0.2) {
        const x = position.x - d * sin * Math.cos(angle),
          z = position.z - d * cos * Math.cos(angle)
        probe.set(x, 0, z)
        if (local.some((b) => projectOut(probe, x, z, 0.32, b))) break
        camera.position.set(x, Math.max(ground(x, z) + 0.5, position.y + height + Math.sin(angle) * d), z)
      }
      camera.lookAt(position.x + sin * 2, position.y + height + pitch * 2, position.z + cos * 2)
      if (driving) camera.rotateZ(-lean * 0.24)
    }
  }
  function update(dt: number, traffic: Vehicle[], autoForward = false, input?: Omit<DrivingInput, 'wet'>) {
    if (state.mode === 'breakaway') {
      lookYaw = damp(lookYaw, yawOffset, 30, dt)
      lookPitch = damp(lookPitch, pitchOffset, 30, dt)
      updateBreakaway(dt)
      return
    }
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const pedal = autoForward ? 1 : down('KeyW', 'ArrowUp'),
      back = down('KeyS', 'ArrowDown')
    const turn = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    const shift = down('ShiftLeft', 'ShiftRight')
    const { yaw } = state
    if (state.mode === 'fly') {
      state.pitch = damp(state.pitch, pitchOffset, 18, dt)
      const forward = (pedal - back) * Math.cos(state.pitch)
      direction.set(
        Math.sin(yaw) * forward - Math.cos(yaw) * turn,
        (pedal - back) * Math.sin(state.pitch) + down('KeyQ', 'Space') - Number(keys.has('KeyE')),
        Math.cos(yaw) * forward + Math.sin(yaw) * turn,
      )
      flight.lerp(direction.normalize().multiplyScalar(shift ? 155 : 30), 1 - Math.exp(-7 * dt))
      position.addScaledVector(flight, dt)
      position.x = clamp(position.x, -9500, 9500)
      position.z = clamp(position.z, -9500, 9500)
      position.y = Math.max(1.3, ground(position.x, position.z) + 1.3, position.y)
      state.speed = flight.length()
      pose(dt)
      return
    }
    const brake = back || keys.has('Space')
    const guided = guidedTarget && !turn && !input
    let steer = -turn
    if (guided && guidedTarget) {
      const angle = Math.atan2(guidedTarget[0] - position.x, guidedTarget[1] - position.z) - yaw
      steer = clamp(Math.atan2(Math.sin(angle), Math.cos(angle)) * 2.2, -1, 1)
    }
    if (!dragging && pedal) {
      yawOffset = damp(yawOffset, 0, 2.4, dt)
      pitchOffset = damp(pitchOffset, 0, 2.4, dt)
    }
    lookYaw = damp(lookYaw, yawOffset, 14, dt)
    lookPitch = damp(lookPitch, pitchOffset, 14, dt)
    if (state.mode === 'car') {
      refresh()
      driver.syncEnvironment(tiles, near, traffic, breakaway.getDestruction().getRubbleColliders())
      const controls = input ?? {
        throttle: pedal,
        brake: back,
        steer,
        handbrake: !!shift || keys.has('Space'),
        guided: !!guided,
      }
      const { x, z } = position
      telemetry = driver.step(dt, { ...controls, wet }, position)
      if (!loaded.has(tileKey(...tileCoord(position.x, position.z))) || !land(position.x, position.z)) {
        position.set(x, ground(x, z), z)
        resetCar()
      }
      state.speed = telemetry.speed
      state.yaw = driver.getState().yaw
      state.pitch = telemetry.pitch
      state.lean = telemetry.roll
      state.steer = telemetry.wheelSteer
      pose(dt)
      return
    }
    const steps = Math.max(1, Math.ceil(dt * 60)),
      h = dt / steps
    for (let i = 0; i < steps; i++) {
      refresh()
      const grade = slope()
      state.pitch = damp(state.pitch, grade, 12, h)
      state.steer = damp(state.steer, -steer, 9, h)
      const speed = state.speed
      const power = shift ? 5.4 : speed < 9.2 ? 4.1 : 2.22
      const resistance = 0.23 + 0.024 * speed ** 2
      const acceleration = (brake ? -6 : pedal * power) - resistance - 9.81 * Math.sin(grade)
      state.speed = clamp(speed + acceleration * h, 0, 12.52)
      if (speed === 0 && !pedal) state.speed = 0
      const angular = ((state.steer * 2.1) / (1 + speed * 0.065)) * Math.min(1, speed / 3)
      state.yaw -= angular * h
      state.lean = damp(state.lean, angular * speed * 0.025, 7, h)
      const distance = state.speed * h,
        x = position.x,
        z = position.z
      if (!slide(x + Math.sin(state.yaw) * distance, z + Math.cos(state.yaw) * distance, traffic))
        state.speed = 0
      const moved = Math.hypot(position.x - x, position.z - z)
      if (moved < distance * 0.35) state.speed *= 0.75
      position.y = ground(position.x, position.z)
      if (pedal) state.cadence += Math.min(moved * 1.1, 10 * h)
    }
    pose(dt)
  }
  return {
    root,
    state,
    keys,
    update,
    teleport,
    syncTiles,
    setMode,
    drag,
    aimAt,
    getDrivingTelemetry: () => telemetry,
    setGuidedSteering(target: [number, number] | null) {
      guidedTarget = target
    },
    setWet(value: boolean) {
      wet = value
    },
    setDragging(value: boolean) {
      dragging = value
    },
    get priorMode() {
      return priorMode
    },
    toggleCamera() {
      if (state.mode === 'bike' || state.mode === 'car') {
        state.firstPerson = !state.firstPerson
        chaseYaw = state.yaw
        pose(0)
      }
    },
  }
}
