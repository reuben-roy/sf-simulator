import { bodies, type Body } from '../src/lineup'
import {
  sampleCityGroundY,
  type CityTerrainData,
  type CityTileData,
  type TileBuildResult,
} from './city-contracts'
import type { DeepDriverHandle, DrivingInput, DrivingTelemetry, RubbleCollider } from './gameplay-contracts'

const tick = 1 / 180
const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const toward = (a: number, b: number, rate: number) => a + clamp(b - a, -rate, rate)
type Circle = { x: number; z: number; r: number }
type Building = TileBuildResult['colliders'][number]
type Segment = { x: number; z: number; ux: number; uz: number; len: number; half: number }
type Wheel = { x: number; z: number; y: number; load: number; traction: number; slip: number; rise: number }

function segments(tile: CityTileData) {
  const result: Segment[] = []
  for (const { width, pts } of tile.roads)
    for (let i = 2; i < pts.length; i += 2) {
      const x = pts[i - 2],
        z = pts[i - 1],
        dx = pts[i] - x,
        dz = pts[i + 1] - z
      const len = Math.hypot(dx, dz)
      if (len > 0.01) result.push({ x, z, ux: dx / len, uz: dz / len, len, half: width * 0.5 })
    }
  return result
}

function contains(ring: number[], x: number, z: number) {
  let inside = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i + 1],
      b = ring[j + 1]
    if (a > z !== b > z && x < ring[i] + ((ring[j] - ring[i]) * (z - a)) / (b - a)) inside = !inside
  }
  return inside
}

function environment(terrain: CityTerrainData) {
  const cache = new WeakMap<CityTileData, Segment[]>()
  let tiles: CityTileData[] = [],
    near: TileBuildResult[] = []
  let cx = Infinity,
    cz = Infinity
  const roads: Segment[] = [],
    buildings: Building[] = []
  const lowRubble: RubbleCollider[] = []
  const local = {
    buildings,
    traffic: [] as (Circle & { vx: number; vz: number })[],
    rubble: [] as RubbleCollider[],
  }
  let sinceSync = 0
  const sync: DeepDriverHandle['syncEnvironment'] = (data, results, traffic, rubble = []) => {
    if (
      data.length !== tiles.length ||
      results.length !== near.length ||
      data.some((tile, i) => tile !== tiles[i]) ||
      results.some((tile, i) => tile.colliders !== near[i].colliders)
    ) {
      tiles = data.slice()
      near = results.slice()
      cx = Infinity
    }
    for (let i = 0; i < traffic.length; i++) {
      const { x, z, r } = traffic[i]
      const last = local.traffic[i]
      if (!last) {
        local.traffic.push({ x, z, r, vx: 0, vz: 0 })
        continue
      }
      const dx = x - last.x,
        dz = z - last.z
      // The traffic contract supplies positions only. Discard discontinuities on a streaming refresh.
      const tracked =
        sinceSync > 0 && sinceSync <= 0.25 && last.r === r && dx * dx + dz * dz <= (22 * sinceSync) ** 2
      last.vx = tracked ? dx / sinceSync : 0
      last.vz = tracked ? dz / sinceSync : 0
      last.x = x
      last.z = z
      last.r = r
    }
    local.traffic.length = traffic.length
    sinceSync = 0
    lowRubble.length = local.rubble.length = 0
    for (const pile of rubble) {
      const rise = pile.topY - sampleCityGroundY(terrain, pile.x, pile.z)
      if (rise > 0.24) local.rubble.push(pile)
      else if (rise > 0.02) lowRubble.push(pile)
    }
  }
  function refresh(x: number, z: number) {
    if ((x - cx) ** 2 + (z - cz) ** 2 < 64) return
    cx = x
    cz = z
    roads.length = buildings.length = 0
    for (const tile of tiles) {
      let list = cache.get(tile)
      if (!list) {
        list = segments(tile)
        cache.set(tile, list)
      }
      for (const road of list) {
        const dx = x - road.x,
          dz = z - road.z,
          t = clamp(dx * road.ux + dz * road.uz, 0, road.len)
        if ((dx - t * road.ux) ** 2 + (dz - t * road.uz) ** 2 < (road.half + 16) ** 2) roads.push(road)
      }
    }
    for (const tile of near)
      for (const b of tile.colliders) if ((b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + 14) ** 2) buildings.push(b)
  }
  function sample(w: Wheel, x: number, z: number, radius: number) {
    const ground = sampleCityGroundY(terrain, x, z)
    let gap = Infinity
    for (const r of roads) {
      const dx = x - r.x,
        dz = z - r.z,
        t = dx * r.ux + dz * r.uz
      const side = Math.abs(dx * r.uz - dz * r.ux) - r.half
      if (t >= -0.14 && t <= r.len + 0.14) gap = Math.min(gap, side)
    }
    const edge = clamp(-gap, 0, radius)
    const lip = gap <= 3.4 ? Math.max(0, 0.14 + Math.sqrt(radius * radius - edge * edge) - radius) : 0
    let height = ground + 0.02 + lip
    w.traction = lip > 0.06 ? 0.81 : gap > 3.4 && tiles.length ? 0.65 : 1
    for (const pile of lowRubble) {
      if (pile.topY <= height || (x - pile.x) ** 2 + (z - pile.z) ** 2 > pile.r ** 2) continue
      if (pile.ring.length >= 6 && !contains(pile.ring, x, z)) continue
      height = pile.topY
      w.traction = 0.61
    }
    w.rise = (height - w.y) / tick
    w.y = height
    return lip > 0.06
  }
  return {
    sync,
    refresh,
    sample,
    local,
    advance(dt: number) {
      sinceSync += dt
    },
  }
}
type Environment = ReturnType<typeof environment>

function chassis(body: Body, x: number, z: number, yaw: number) {
  const spec = bodies[body]
  const wheels: Wheel[] = [spec.front, spec.rear].flatMap((z) =>
    [spec.track, -spec.track].map((x) => ({
      x,
      z,
      y: 0,
      rise: 0,
      traction: 1,
      load: 1,
      slip: 0,
    })),
  )
  return {
    body,
    x,
    z,
    yaw,
    speed: 0,
    side: 0,
    omega: 0,
    pressure: 0,
    steer: 0,
    gas: 0,
    braking: 0,
    hand: 0,
    gear: 1,
    rpm: 850,
    shift: 0,
    cut: 0,
    ax: 0,
    ay: 0,
    skid: 0,
    spin: 0,
    cool: 0,
    straightYaw: undefined as number | undefined,
    dents: [0, 0, 0, 0] as DrivingTelemetry['dents'],
    impactCount: 0,
    lastImpactReason: '',
    lastImpactForce: 0,
    wheels,
    level: 0,
    rise: 0,
    pitch: 0,
    roll: 0,
    pitchRate: 0,
    rollRate: 0,
    roadPitch: 0,
    roadRoll: 0,
    roadHeight: 0,
    curb: false,
    airborne: false,
    wetGrip: 1,
  }
}
type Car = ReturnType<typeof chassis>

function suspension(q: Car, env: Environment, initial = false) {
  const dt = tick
  const spec = bodies[q.body],
    span = spec.front - spec.rear,
    t = spec.track
  const s = Math.sin(q.yaw),
    c = Math.cos(q.yaw)
  if (initial) env.refresh(q.x, q.z)
  q.curb = false
  for (const w of q.wheels) {
    if (env.sample(w, q.x + c * w.x + s * w.z, q.z - s * w.x + c * w.z, spec.radius)) q.curb = true
  }
  const [fl, fr, rl, rr] = q.wheels
  const f = (fl.y + fr.y) * 0.5,
    r = (rl.y + rr.y) * 0.5
  q.roadPitch = (f - r) / span
  q.roadRoll = ((fl.y - fr.y + rl.y - rr.y) * 0.25) / t
  q.roadHeight = f - q.roadPitch * spec.front
  if (initial) {
    q.level = q.roadHeight
    q.pitch = q.roadPitch
    q.roll = q.roadRoll
    return
  }
  const high = clamp((spec.height - 1.41) / 0.69, 0, 1)
  const k = 176 - 42 * high
  const damping = 17.5 - 2.2 * high
  const frontShare = -spec.rear / span
  q.level += q.rise * dt
  let vertical = -9.81,
    fore = 0,
    side = 0,
    support = 0
  for (const wheel of q.wheels) {
    const { x, z } = wheel
    const weight = 0.5 * (z > 0 ? frontShare : 1 - frontShare)
    const drop = wheel.y - (q.level + z * q.pitch + x * q.roll)
    // Bound damper speed relative to the chassis. Both can climb faster than the damper.
    const relative = wheel.rise - (q.rise + z * q.pitchRate + x * q.rollRate)
    const rate = clamp(relative, -1.75, 1.48)
    const force = clamp(9.81 + drop * k + rate * damping + Math.max(0, drop - 0.098) * 711, 0, 84)
    wheel.load = force / 9.81
    if (force > 0.65) support++
    vertical += force * weight
    fore += force * weight * z
    side += force * weight * x
  }
  q.airborne = support === 0
  const leverage = 0.425 + high * 0.17
  q.rise += vertical * dt
  q.pitchRate += (((fore + leverage * q.ax) * 4.12) / (span * span) - 1.6 * q.pitchRate) * dt
  q.rollRate += ((side + leverage * q.ay) / (t * t) - 2.55 * q.rollRate) * dt
  q.pitch = tilt(q.pitch, q.pitchRate * dt, q.roadPitch, 0.58)
  q.roll = tilt(q.roll, q.rollRate * dt, q.roadRoll, 0.54)

  for (const w of q.wheels) q.level = Math.max(q.level, w.y - w.z * q.pitch - w.x * q.roll - 0.146)
}
function tilt(value: number, change: number, grade: number, limit: number) {
  return clamp(value + change, Math.min(-limit, grade, value), Math.max(limit, grade, value))
}

const mass: Record<Body, number> = {
  sedan: 1190,
  hatch: 1205,
  fit: 1110,
  hybrid: 1440,
  cuv: 1650,
  wagon: 1580,
  electric: 1990,
  minivan: 2020,
  van: 2380,
  camper: 2630,
  truck: 4320,
  pickup: 2220,
  taxi: 1750,
  suv: 2480,
}
type Setup = {
  power: number
  limit: number
  layout: number
  tires: number
}
// Power is peak acceleration in m/s². Layout is the front axle's share of drive torque.
const setup: Record<Body, Setup> = {
  sedan: { power: 4.16, limit: 33, layout: 0, tires: 0.924 },
  fit: { power: 4.79, limit: 32, layout: 1, tires: 0.944 },
  hatch: { power: 5.43, limit: 36, layout: 1, tires: 0.995 },
  cuv: { power: 5.1, limit: 36, layout: 0.63, tires: 0.96 },
  hybrid: { power: 5.54, limit: 36, layout: 1, tires: 0.986 },
  wagon: { power: 4.32, limit: 34, layout: 0, tires: 0.91 },
  electric: { power: 8.42, limit: 41, layout: 0.43, tires: 1.087 },
  suv: { power: 5.21, limit: 35, layout: 0.4, tires: 0.927 },
  pickup: { power: 5.56, limit: 35, layout: 0.22, tires: 0.931 },
  taxi: { power: 5.17, limit: 35, layout: 0, tires: 0.961 },
  minivan: { power: 4.49, limit: 32, layout: 1, tires: 0.935 },
  van: { power: 4.03, limit: 31, layout: 0, tires: 0.896 },
  camper: { power: 3.74, limit: 29, layout: 0, tires: 0.872 },
  truck: { power: 3.12, limit: 26, layout: 0, tires: 0.846 },
}

function control(q: Car, input: DrivingInput, dt: number) {
  const speed = Math.abs(q.speed)
  const spec = bodies[q.body]
  const wheelbase = spec.front - spec.rear
  const turn = clamp(input.steer, -1, 1)
  const keyDown = Math.abs(turn) > 0.045
  const recenter = !keyDown || turn * q.pressure < 0
  const rolling = clamp((q.speed - 6) / 10, 0, 1) * (1 - q.hand)
  const rate = recenter ? 14 + 8 * rolling : 4.36 + rolling * (3.1 - 4 * Math.abs(q.pressure))
  q.pressure = toward(q.pressure, turn, dt * rate)
  const gain = clamp((speed - 3.5) / 11, 0, 1)
  const manual = q.pressure * mix(0.78 + 0.22 * Math.abs(q.pressure), 1, gain * 0.5)
  const highSpeed = clamp((speed - 14) / 15, 0, 1)
  const street = clamp((q.speed - 3.5) / 4, 0, 1) * (1 - q.hand)
  const steering = mix(8.7, 16.5, street * (1 - 0.74 * highSpeed))
  const command =
    0.618 / (1 + (speed * speed) / (wheelbase * steering)) +
    0.059 * (1 - (input.wet ? 0.48 : 0.39) * highSpeed)
  const drift = Math.atan2(q.side, Math.max(speed, 3.5))
  const aligning = recenter ? 0.055 * street : 0
  const rescue =
    q.speed > 3 ? clamp(drift * 0.42 - q.omega * (0.027 + aligning), -0.24, 0.24) * (1 - 0.66 * q.hand) : 0
  let desired = clamp(command * manual + rescue, -0.654, 0.654)
  // Saturation depends on the front axle's direction of travel, including yaw.
  if (street > 0 && !recenter && desired * manual > 0) {
    const direction = Math.sign(desired)
    const frontSide = direction * (q.side + spec.front * q.omega)
    const limit = Math.atan2(Math.max(0, frontSide), speed) + 0.091
    desired = direction * mix(Math.abs(desired), Math.min(Math.abs(desired), limit), street)
  }
  // Trim up to 2.6° to hold heading on a crowned street.
  if (
    !turn &&
    !q.pressure &&
    !input.guided &&
    q.speed >= 0 &&
    !input.handbrake &&
    q.hand < 0.01 &&
    !q.curb &&
    !q.airborne &&
    q.cool <= 0 &&
    Math.abs(q.omega) < 0.1 &&
    Math.abs(q.side) < 0.28
  ) {
    q.straightYaw ??= q.yaw
    desired += clamp(Math.sin(q.straightYaw - q.yaw) - q.omega * 0.18, -0.045, 0.045)
  } else q.straightYaw = undefined
  q.steer = toward(q.steer, desired, dt * (recenter ? 6.1 : 2.56))
  let requested = clamp(input.throttle, -1, 1)
  const stopping = requested * q.speed < -0.16

  const brake = stopping ? 1 : clamp(input.brake, 0, 1)
  // Preserve lateral grip under sustained lock without cutting power during a steering tap.
  if (requested > 0 && q.speed > 6 && !input.handbrake) {
    const hold = clamp((Math.abs(q.pressure) - 0.45) / 0.55, 0, 1)
    const ease = hold * hold * (3 - 2 * hold) * (1 - q.hand) * clamp((q.speed - 6) / 5, 0, 1)
    requested *= 1 - ease
  }
  q.gas = toward(q.gas, brake || q.cut > 0 ? 0 : requested, dt * (brake || !requested ? 14 : 5.7))
  q.braking = toward(q.braking, brake, dt * (brake ? 15 : 11))
  q.hand = toward(q.hand, Number(input.handbrake), dt * 11)
  q.shift = Math.max(0, q.shift - dt)
  q.cut = Math.max(0, q.cut - dt)
  const electric = q.body === 'electric'
  const limit = setup[q.body].limit
  const up = limit * (0.252 + 0.199 * (q.gear - 1))
  if (q.speed < -0.14) q.gear = -1
  else if (q.gear < 1) q.gear = 1
  else if (electric) q.gear = 1
  else if (!q.shift) {
    if (speed > up && q.gear < 5) {
      q.gear++
      q.shift = 0.172
    } else if (speed < up - limit * 0.275 && q.gear > 1) {
      q.gear--
      q.shift = 0.13
    }
  }
  const ratio = electric
    ? 157
    : q.gear === -1
      ? 531
      : Math.min(608, 5490 / (limit * (0.25 + 0.205 * (q.gear - 1))))
  const rpm = (electric ? 310 : 768) + ratio * speed + Math.abs(q.gas) * (q.hand * 1785 + 335)
  q.rpm += (Math.min(rpm, 7240) - q.rpm) * (1 - Math.exp(-14 * dt))
}

function integrate(q: Car, input: DrivingInput, env: Environment) {
  const dt = tick
  const spec = bodies[q.body],
    style = setup[q.body]
  const span = spec.front - spec.rear
  const inertia = (spec.length * spec.length + spec.width * spec.width) * 0.121
  const m = mass[q.body]
  const speed = Math.abs(q.speed)
  const frontMass = -spec.rear / span
  q.cool -= dt
  control(q, input, dt)
  q.wetGrip = input.wet ? 0.748 / 1.036 : 1
  const hand = q.hand
  const brake = q.braking
  const grip = style.tires * 1.036 * q.wetGrip
  const streetBite = clamp((speed - 3) / 5, 0, 1) * (1 - hand)
  const fast = q.gas > 0
  const max = fast ? style.limit : 7.4
  const tractive =
    (fast ? style.power : 3.44) *
    q.gas *
    clamp(1.25 - (0.84 * speed) / max, 0.19, 1) *
    clamp((max - speed) * 0.39, 0, 1) *
    (q.shift > 0.062 ? 0.31 : 1) *
    (1 - 0.72 * hand) *
    (1 - brake)
  const roll = 0.18 + 0.215 * speed * 0.001 + ((0.00533 * 360) / m) * q.speed ** 2
  const engineDrag = (q.body === 'electric' ? 1.45 : 0.6) * (1 - Math.abs(q.gas))
  let forward = 0,
    side = 0,
    moment = 0,
    spin = 0,
    slipping = 0
  const tangent = Math.tan(q.steer)
  for (const w of q.wheels) {
    const front = w.z > 0
    const steer = front ? Math.atan(tangent / (1 - (tangent * w.x) / span)) : 0
    const sn = Math.sin(steer),
      cs = Math.cos(steer)
    const u = q.speed - q.omega * w.x,
      l = q.side + q.omega * w.z
    const along = cs * u + sn * l,
      normal = cs * l - sn * u
    const load = clamp(w.load, 0, 1.86)
    const pressure = (front ? frontMass : 1 - frontMass) * 0.5
    const traction = 9.81 * pressure * grip * load * w.traction
    const power = tractive * (front ? style.layout : 1 - style.layout) * 0.5
    const brakeForce = brake * (front ? 3.76 : 2.38) + (front ? 0 : hand * 4.61)
    const rolling = roll + engineDrag + (1 - w.traction) * (speed * 0.38 + 0.37)
    const resistance = Math.min((pressure * Math.abs(along)) / dt, rolling * pressure + brakeForce)
    const torque = power - Math.sign(along) * resistance
    // At low speed cap slip stiffness to keep static friction stable.
    // The tire builds lateral force over a fraction of a wheel turn.
    const drift = normal / Math.max(2.78, Math.abs(along))
    w.slip += (drift - w.slip) * (1 - Math.exp(-dt * (28 + Math.abs(along) * 4.78)))
    const wear = Math.abs(w.slip)
    const peak = front ? 1 : 1.055 - 0.847 * hand
    const bite = streetBite * clamp((w.traction - 0.7) / 0.3, 0, 1)
    const stiffness = front ? 12.1 + 9.5 * bite : 14.1 + 21 * bite
    const corner =
      -traction * Math.tanh(stiffness * w.slip) * peak * (1 - 0.22 * clamp((wear - 0.169) * 2.1, 0, 1))
    // Combined slip ellipse. More lateral grip must not shorten a
    // straight-line braking distance or unlock a stationary rear tire.
    const circle = Math.sqrt(corner * corner + torque * torque)
    const factor = circle > 0.0001 ? Math.min(1, traction / circle) : 0
    const long = torque * factor
    const across = corner * factor * (1 + (input.wet ? 0.43 : 0.28) * bite)
    const a = long * cs - across * sn,
      b = long * sn + across * cs
    forward += a
    side += b
    moment += w.z * b - w.x * a

    const slide = Math.max(
      Math.abs(normal) - (input.wet ? 0.069 : 0.087) * Math.abs(along),
      front ? 0 : hand * speed,
      Math.abs(torque - long) * 0.77,
    )
    slipping = Math.max(slipping, clamp(slide / 4.54, 0, 1) * Math.min(1, load))
    spin += along * dt * (front ? 1 : 1 - hand) * 0.25
  }
  const blend = 1 - Math.exp(-dt * 13)
  q.ax += (forward - q.ax) * blend
  q.ay += (side - q.ay) * blend
  q.skid += (slipping - q.skid) * (1 - Math.exp(-dt * 13))
  // Gravity acts along the hill. The brake holds the car at rest.
  const slope = (-9.81 * q.roadPitch) / Math.sqrt(1 + q.roadPitch * q.roadPitch)
  const hold = clamp(1 - speed * 2.2, 0, 1) * (brake > 0.01 || hand > 0.12 || Math.abs(q.gas) < 0.08 ? 1 : 0)
  forward += slope * (1 - hold)
  side -= q.roadRoll * 9.81 * (1 - hold)
  const s = Math.sin(q.yaw),
    c = Math.cos(q.yaw)
  let f = q.speed + forward * dt,
    l = q.side + side * dt
  if (brake > 0.06 && f * q.speed <= 0 && Math.abs(q.gas) < 0.5) f = 0
  const rearSlip = Math.abs(q.side + q.omega * spec.rear)
  const recovery = q.airborne
    ? 0
    : clamp((rearSlip - 0.065 * speed) / 1.5, 0, 1) * (1 - hand) * (1 - Math.abs(q.pressure))
  l *= Math.exp(-dt * recovery * 0.85)
  const drag = 1 + Math.min(speed, 24) * 0.006
  q.omega = clamp(
    (q.omega + (moment * dt) / inertia) * Math.exp(-dt * (drag * 0.317 + brake * 0.69 + recovery * 3.6)),
    -5.28,
    5.28,
  )
  if (speed < 0.19 && (brake > 0.16 || Math.abs(q.gas) < 0.01) && !q.cut) {
    const rate = brake > 0.1 ? 11 : 2.21
    f = toward(f, 0, rate * dt)
    l = toward(l, 0, rate * dt)
    q.omega = toward(q.omega, 0, dt * 4.75)
  }
  const dx = (q.speed + f) * 0.5,
    dl = (q.side + l) * 0.5

  const change = q.omega * dt
  q.yaw = Math.atan2(Math.sin(q.yaw + change), Math.cos(q.yaw + change))
  q.speed = f * Math.cos(change) + l * Math.sin(change)
  q.side = l * Math.cos(change) - f * Math.sin(change)
  q.x += (s * dx + c * dl) * dt
  q.z += (c * dx - s * dl) * dt
  q.spin += spin
  env.refresh(q.x, q.z)
  collide(q, env.local, inertia)
  suspension(q, env)
}

type Hit = {
  depth: number
  nx: number
  nz: number
  x: number
  z: number
  reason: 'Building' | 'Rubble' | 'Traffic'
  vx: number
  vz: number
}

// Each outline edge is a finite segment in the car's local frame. Testing edges
// separately preserves the driveable recesses in concave building footprints.
function edgeContact(
  hit: Hit,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  w: number,
  l: number,
  reason: Hit['reason'],
) {
  const dx = bx - ax,
    dz = bz - az
  const px = w + Math.abs(dx) * 0.5 - Math.abs((ax + bx) * 0.5)
  const pz = l + Math.abs(dz) * 0.5 - Math.abs((az + bz) * 0.5)
  if (px <= hit.depth || pz <= hit.depth) return
  const len = Math.hypot(dx, dz)
  if (len < 1e-6) return
  let nx = dz / len,
    nz = -dx / len
  const offset = nx * ax + nz * az
  let depth = w * Math.abs(nx) + l * Math.abs(nz) - Math.abs(offset)
  if (depth <= hit.depth) return
  if (offset > 0) {
    nx = -nx
    nz = -nz
  }
  if (px < depth) {
    depth = px
    nx = ax + bx > 0 ? -1 : 1
    nz = 0
  }
  if (pz < depth) {
    depth = pz
    nz = az + bz > 0 ? -1 : 1
    nx = 0
  }
  const lo = Math.max(0, dx ? (-Math.sign(dx) * w - ax) / dx : 0, dz ? (-Math.sign(dz) * l - az) / dz : 0)
  const hi = Math.min(1, dx ? (Math.sign(dx) * w - ax) / dx : 1, dz ? (Math.sign(dz) * l - az) / dz : 1)
  const t = (lo + hi) * 0.5
  hit.depth = depth
  hit.nx = nx
  hit.nz = nz
  hit.x = ax + t * dx
  hit.z = az + t * dz
  hit.reason = reason
  hit.vx = hit.vz = 0
}

function circleContact(
  hit: Hit,
  x: number,
  z: number,
  r: number,
  w: number,
  l: number,
  reason: Hit['reason'],
  vx = 0,
  vz = 0,
) {
  const rx = clamp(x, -w, w),
    rz = clamp(z, -l, l)
  const d = Math.hypot(rx - x, rz - z)
  if (d > 0) {
    if (r - d <= hit.depth) return
    hit.depth = r - d
    hit.nx = (rx - x) / d
    hit.nz = (rz - z) / d
  } else {
    const px = w - Math.abs(x),
      pz = l - Math.abs(z)
    if (r + Math.min(px, pz) <= hit.depth) return
    hit.depth = r + Math.min(px, pz)
    hit.nx = px < pz ? (x > 0 ? -1 : 1) : 0
    hit.nz = px < pz ? 0 : z > 0 ? -1 : 1
  }
  hit.x = rx
  hit.z = rz
  hit.reason = reason
  hit.vx = vx
  hit.vz = vz
}

function collide(q: Car, local: Environment['local'], inertia: number) {
  const spec = bodies[q.body],
    w = spec.width * 0.5 - 0.022,
    l = spec.length * 0.5 - 0.055
  const c = Math.cos(q.yaw),
    s = Math.sin(q.yaw),
    reach = Math.sqrt(w * w + l * l)
  const hit: Hit = { depth: 0, nx: 0, nz: 0, x: 0, z: 0, reason: 'Building', vx: 0, vz: 0 }
  function footprint(b: Building | RubbleCollider, reason: Hit['reason']) {
    const dx = b.x - q.x,
      dz = b.z - q.z
    if (dx * dx + dz * dz > (reach + b.r) ** 2) return
    const ring = b.ring
    if (ring.length < 4) {
      circleContact(hit, c * dx - s * dz, s * dx + c * dz, b.r, w, l, reason)
      return
    }
    let ax = ring[ring.length - 2] - q.x,
      az = ring[ring.length - 1] - q.z
    for (let i = 0; i < ring.length; i += 2) {
      const bx = ring[i] - q.x,
        bz = ring[i + 1] - q.z
      edgeContact(hit, c * ax - s * az, s * ax + c * az, c * bx - s * bz, s * bx + c * bz, w, l, reason)
      ax = bx
      az = bz
    }
  }
  for (let i = 0; i < 3; i++) {
    hit.depth = 0
    for (const b of local.buildings) footprint(b, 'Building')
    for (const b of local.rubble) footprint(b, 'Rubble')
    for (const b of local.traffic) {
      const dx = b.x - q.x,
        dz = b.z - q.z
      if (dx * dx + dz * dz > (reach + b.r) ** 2) continue
      circleContact(
        hit,
        c * dx - s * dz,
        s * dx + c * dz,
        b.r,
        w,
        l,
        'Traffic',
        c * b.vx - s * b.vz,
        s * b.vx + c * b.vz,
      )
    }
    if (!hit.depth) break
    const { nx, nz, x, z, vx, vz } = hit
    const correction = Math.min(0.154, hit.depth + 0.00064)
    q.x += (c * nx + s * nz) * correction
    q.z += (c * nz - s * nx) * correction
    const relX = q.side + q.omega * z - vx,
      relZ = q.speed - q.omega * x - vz
    const closing = clamp(-relX * nx - relZ * nz, 0, 49)
    if (!closing) continue
    // Impulses per unit mass, including the moment arm about the chassis center.
    const arm = z * nx - x * nz,
      tangent = z * nz + x * nx
    const bounce = clamp((closing - 0.84) * 0.043, 0, 0.197)
    const impulse = (closing * (1 + bounce)) / (1 + (arm * arm) / inertia)
    const rub = relX * nz - relZ * nx + (impulse * tangent * arm) / inertia
    const friction = clamp(-rub / (1 + (tangent * tangent) / inertia), -0.26 * impulse, 0.26 * impulse)
    const jx = nx * impulse + nz * friction,
      jz = nz * impulse - nx * friction
    q.speed += jz
    q.side += jx
    q.omega = clamp(q.omega + (arm * impulse + tangent * friction) / inertia, -5.28, 5.28)
    if (closing <= 1.12 || q.cool > 0) continue
    q.cool = 0.147
    q.impactCount++
    q.lastImpactReason = hit.reason
    const strength = clamp(impulse / 12, 0, 1)
    q.lastImpactForce = strength
    const panel = z > 0 ? 0 : 2,
      left = clamp((x / spec.width) * 1.32 + 0.5, 0, 1)
    q.dents[panel] = Math.min(1, q.dents[panel] + strength * left * 1.4)
    q.dents[panel + 1] = Math.min(1, q.dents[panel + 1] + strength * (1 - left) * 1.4)
    q.pitchRate += clamp(jz * 0.071, -1.1, 1.1)
    q.rollRate += clamp(jx * 0.11, -1.34, 1.34)
    if (strength > 0.25) q.cut = 0.11 + 0.16 * strength
  }
}

export function createDeepDriver(terrain: CityTerrainData): DeepDriverHandle {
  const env = environment(terrain)
  let q = chassis('hatch', 0, 0, 0),
    elapsed = 0
  suspension(q, env, true)
  function getState() {
    return {
      x: q.x,
      y: q.level,
      z: q.z,
      yaw: q.yaw,
      speed: q.speed,
      pitch: Math.atan(q.pitch),
      roll: Math.atan(q.roll),
      wheelSteer: q.steer,
      wheelSpin: q.spin,
      braking: q.braking > 0.05 || q.hand > 0.1,
      sliding: q.skid > 0.35,
    }
  }
  function getTelemetry(): DrivingTelemetry {
    return {
      ...getState(),
      mph: Math.hypot(q.speed, q.side) * 2.23694,
      lateralSpeed: q.side,
      yawRate: q.omega,
      gear: q.gear,
      rpm: q.rpm,
      steerAngle: q.steer,
      slip: q.skid,
      handbrake: q.hand,
      wetGrip: q.wetGrip,
      heave: q.level - q.roadHeight,
      dents: [...q.dents],
      impactCount: q.impactCount,
      lastImpactReason: q.lastImpactReason,
      lastImpactForce: q.lastImpactForce,
      airborne: q.airborne,
      onCurb: q.curb,
    }
  }
  return {
    reset(x, z, yaw, body) {
      q = chassis(body && Object.hasOwn(bodies, body) ? (body as Body) : 'hatch', x, z, yaw)
      elapsed = 0
      suspension(q, env, true)
    },
    syncEnvironment: env.sync,
    step(dt, input, outPos) {
      env.advance(dt)
      elapsed += clamp(dt, 0, 0.25)
      while (elapsed + 1e-10 >= tick) {
        elapsed -= tick
        integrate(q, input, env)
      }
      outPos.set(q.x, q.level, q.z)
      return getTelemetry()
    },
    getTelemetry,
    getState,
  }
}
