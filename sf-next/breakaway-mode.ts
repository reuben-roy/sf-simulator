import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardNodeMaterial,
  OctahedronGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three/webgpu'
import { positionLocal } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Loadout, arsenal, weaponsList } from '../src/breakaway/loadout'
import {
  sampleCityGroundY,
  tileKey,
  type CityMaterialLibrary,
  type CityTerrainData,
  type CityTileData,
  type TileBuilding,
} from './city-contracts'
import type {
  BreakawayControllerHandle,
  BreakawayState,
  DestructionClientHandle,
  DestructionRaycastHit,
  DestructionStrikeResult,
  WeaponId,
} from './gameplay-contracts'

const { clamp, damp } = MathUtils
const eye = 1.62
const up = new Vector3(0, 1, 0)
const impact = {
  rocket: { radius: 6.5, force: 95, impulse: 65 },
  machine: { radius: 1.8, force: 24, impulse: 18 },
  scatter: { radius: 3.6, force: 52, impulse: 42 },
}
type Point = [number, number, number]
type Finish = MeshStandardNodeMaterial
type Shot = Awaited<ReturnType<BreakawayControllerHandle['firePrimary']>>
function miss(fired: boolean): Shot {
  return {
    fired,
    hit: false,
    breached: false,
    collapsed: false,
    scoreDelta: 0,
    rubbleRestruck: 0,
    glassBroken: 0,
  }
}

function batch(parent: Group) {
  const parts = new Map<Finish, BufferGeometry[]>()
  function add(mat: Finish, geometry: BufferGeometry) {
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat)!.push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  function box(mat: Finish, center: Point, size: Point, tilt = 0) {
    add(mat, new RoundedBoxGeometry(...size, 1, 0.004).rotateX(tilt).translate(...center))
  }
  function barrel(mat: Finish, z: number, length: number, radius: number, front = radius, x = 0, y = 0) {
    add(mat, new CylinderGeometry(front, radius, length, 32).rotateX(-Math.PI / 2).translate(x, y, z))
  }
  function finish() {
    for (const [mat, shapes] of parts) parent.add(new Mesh(mergeGeometries(shapes), mat))
    parts.clear()
  }
  return { add, box, barrel, finish }
}

function equipment(root: Group, weaponRig: Group) {
  function paint(color: number, metalness = 0.1, roughness = 0.55) {
    return new MeshStandardNodeMaterial({ color, metalness, roughness })
  }
  function glow(color: number, intensity: number) {
    const mat = paint(color)
    mat.emissive.setHex(color)
    mat.emissiveIntensity = intensity
    return mat
  }
  const steel = paint(0x72808a, 0.86, 0.29)
  steel.roughnessNode = positionLocal.z.mul(3700).sin().mul(0.065).add(0.3)
  const iron = paint(0x39444c, 0.76, 0.34)
  const grip = paint(0x171c21, 0.02, 0.84)
  const olive = paint(0x626b42, 0.32, 0.46)
  const brass = paint(0xecad50, 0.8, 0.26)
  const caution = paint(0xffba16, 0.36, 0.42)
  const hot = paint(0x504c4a, 0.76, 0.35)
  hot.emissive.setHex(0xff3705)
  hot.emissiveIntensity = 0
  const amber = glow(0xff6a0a, 6)
  const ice = glow(0x47efff, 4)
  const models = {
    rocket: new Group(),
    machine: new Group(),
    scatter: new Group(),
  }
  const pump = new Group()
  const tip = new Group()
  for (const id of weaponsList) {
    const model = models[id]
    model.name = arsenal[id].name
    weaponRig.add(model)
    model.visible = id === 'rocket'
    const { add, box, barrel, finish } = batch(model)
    const height = id === 'rocket' ? 0.092 : 0.056
    box(grip, [0, -0.105, -0.39], [0.052, 0.16, 0.075], -0.24)
    box(iron, [0, height, -0.49], [0.047, 0.018, 0.29])
    for (let i = 0; i < 12; i++) box(steel, [0, height + 0.012, -0.365 - i * 0.022], [0.051, 0.009, 0.012])
    const sight = height + 0.055
    add(iron, new TorusGeometry(0.031, 0.006, 8, 32).translate(0, sight, -0.46))
    box(iron, [0, sight - 0.021, -0.46], [0.003, 0.017, 0.004])
    barrel(ice, -0.46, 0.005, 0.002, undefined, 0, sight)
    for (const side of [-1, 1]) {
      box(iron, [side * 0.026, height + 0.029, -0.46], [0.009, 0.031, 0.053])
      barrel(steel, -0.429, 0.009, 0.005, undefined, side * 0.026, height + 0.023)
    }
    if (id === 'rocket') {
      barrel(olive, -0.524, 0.77, 0.088)
      barrel(iron, -0.19, 0.13, 0.126, 0.089)
      barrel(steel, -0.156, 0.027, 0.122, 0.114)
      for (const z of [-0.285, -0.707, -0.879]) {
        barrel(grip, z, 0.054, 0.094)
        barrel(caution, z, 0.025, 0.095)
        barrel(steel, z - 0.031, 0.009, 0.092)
      }
      barrel(iron, -0.925, 0.075, 0.089, 0.1)
      box(grip, [-0.083, 0, -0.484], [0.027, 0.09, 0.2])
      for (let i = 0; i < 5; i++)
        add(
          caution,
          new BoxGeometry(0.004, 0.067, 0.016).rotateX(0.43).translate(-0.098, 0, -0.42 - i * 0.032),
        )
      model.add(tip)
      const warhead = batch(tip)
      warhead.barrel(olive, -1.057, 0.2, 0.084, 0.078)
      warhead.barrel(brass, -1.167, 0.03, 0.08)
      warhead.barrel(olive, -1.255, 0.15, 0.079, 0.006)
      warhead.finish()
    } else if (id === 'machine') {
      box(iron, [0, 0, -0.375], [0.102, 0.104, 0.39])
      box(olive, [0, -0.004, -0.498], [0.109, 0.093, 0.192])
      box(grip, [-0.043, -0.097, -0.503], [0.15, 0.128, 0.163])
      box(olive, [-0.043, -0.098, -0.503], [0.154, 0.098, 0.17])
      for (let i = 0; i < 5; i++) barrel(brass, -0.52, 0.085, 0.009, 0.006, -0.061 - i * 0.015, -0.034)
      for (let i = 0; i < 4; i++) box(steel, [0, 0.052, -0.222 - i * 0.024], [0.088, 0.005, 0.008])
      box(grip, [-0.052, 0.005, -0.306], [0.008, 0.039, 0.11])
      box(steel, [-0.058, 0.006, -0.321], [0.017, 0.012, 0.054])
      barrel(hot, -0.765, 0.41, 0.025)
      for (let i = 0; i < 8; i++) {
        barrel(iron, -0.619 - i * 0.039, 0.014, 0.043)
        const angle = (i * Math.PI) / 4
        add(
          steel,
          new CylinderGeometry(0.043, 0.043, 0.29, 5, 1, true, angle, 0.41)
            .rotateX(-Math.PI / 2)
            .translate(0, 0, -0.755),
        )
      }
      barrel(iron, -0.973, 0.093, 0.035)
      for (let i = 0; i < 3; i++) barrel(steel, -0.95 - i * 0.031, 0.012, 0.038)
      box(caution, [0, 0.04, -0.655], [0.008, 0.008, 0.066])
    } else {
      box(iron, [0, 0, -0.373], [0.127, 0.106, 0.339])
      box(olive, [0, 0.002, -0.427], [0.132, 0.088, 0.17])
      model.add(pump)
      const slide = batch(pump)
      slide.box(grip, [0, -0.041, -0.682], [0.135, 0.072, 0.2])
      for (let i = 0; i < 9; i++) slide.box(olive, [0, -0.043, -0.601 - i * 0.02], [0.14, 0.072, 0.011])
      slide.finish()
      for (const x of [-0.034, 0.034]) {
        barrel(steel, -0.706, 0.394, 0.031, undefined, x)
        barrel(iron, -0.925, 0.112, 0.034, 0.039, x)
        barrel(caution, -0.893, 0.012, 0.036, undefined, x)
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4
          box(steel, [x + 0.035 * Math.cos(a), 0.035 * Math.sin(a), -0.988], [0.012, 0.012, 0.032])
        }
      }
      box(grip, [-0.072, 0, -0.409], [0.03, 0.057, 0.211])
      for (let i = 0; i < 6; i++) {
        const z = -0.33 - i * 0.032
        add(brass, new CylinderGeometry(0.012, 0.012, 0.083, 16).translate(-0.083, 0.004, z))
        add(steel, new CylinderGeometry(0.014, 0.014, 0.006, 16).translate(-0.083, 0.046, z))
      }
    }
    finish()
  }

  const flash = new Group()
  const light = new PointLight(0xffb55d, 0, 5)
  flash.add(light)
  const flare = batch(flash)
  for (let i = 0; i < 4; i++)
    flare.add(amber, new OctahedronGeometry().scale(0.117, 0.013, 0.11).rotateZ((i * Math.PI) / 4))
  flare.finish()
  flash.visible = false
  weaponRig.add(flash)

  const missile = new Group()
  const rocket = batch(missile)
  rocket.barrel(olive, 0.08, 0.52, 0.076)
  rocket.barrel(brass, -0.29, 0.22, 0.076, 0.009)
  rocket.barrel(amber, 0.625, 0.59, 0.006, 0.074)
  for (let i = 0; i < 4; i++)
    rocket.add(iron, new BoxGeometry(0.014, 0.086, 0.16).translate(0, 0.098, 0.23).rotateZ((i * Math.PI) / 2))
  rocket.finish()

  const cable = new Group()
  const braid = batch(cable)
  for (let i = 0; i < 3; i++) {
    const path = Array.from({ length: 129 }, (_, j) => {
      const a = (i * 2 * Math.PI) / 3 + (j * Math.PI) / 4
      return new Vector3(0.008 * Math.cos(a), j / 128, 0.008 * Math.sin(a))
    })
    braid.add([steel, iron, caution][i], new TubeGeometry(new CatmullRomCurve3(path), 128, 0.007, 5))
  }
  braid.finish()
  const hook = new Group()
  hook.add(
    new Mesh(new OctahedronGeometry(0.13), ice),
    new Mesh(new TorusGeometry(0.21, 0.024, 8, 24), amber),
  )
  const canopy = new Group()
  const fabric = batch(canopy)
  const orange = paint(0xff5022, 0.01, 0.76)
  const cream = paint(0xffedc9, 0.01, 0.85)
  orange.emissive.setHex(0xff5022)
  cream.emissive.setHex(0xffedc9)
  orange.emissiveIntensity = 0.36
  cream.emissiveIntensity = 0.18
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.65,
      y = 2.02 - 0.18 * (i / 6) ** 2,
      a = i * 0.018
    const cell = new SphereGeometry(1, 20, 12)
    const pos = cell.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const u = pos.getX(j),
        v = pos.getZ(j)
      const width = Math.sqrt(Math.max(0, 1 - v * v))
      pos.setX(j, width > 0 ? Math.sign(u) * Math.pow(Math.abs(u) / width, 0.45) * Math.pow(width, 0.18) : 0)
      pos.setY(j, pos.getY(j) * (0.94 - 0.22 * v) - 0.13 * v ** 2)
    }
    cell.computeVertexNormals()
    fabric.add(
      Math.abs(i) % 4 === 2 ? cream : orange,
      cell.scale(0.35, 0.315, 1.08).rotateZ(-a).translate(x, y, -2.62),
    )
    if (i !== 0 && i % 2 === 0)
      for (const z of [-3.28, -2.87]) {
        const line = new CatmullRomCurve3([
          new Vector3(Math.sign(i) * 0.49, -0.19, -0.08),
          new Vector3(x, y, z),
        ])
        fabric.add(cream, new TubeGeometry(line, 1, 0.004, 5))
      }
  }
  fabric.finish()
  root.add(cable, hook, canopy)
  cable.visible = hook.visible = canopy.visible = false
  return {
    models,
    pump,
    tip,
    hot,
    flash,
    light,
    missile,
    amber,
    cable,
    hook,
    canopy,
  }
}

function stretch(mesh: Group | Mesh, start: Vector3, end: Vector3) {
  const axis = end.clone().sub(start)
  mesh.position.copy(start)
  mesh.scale.y = axis.length()
  mesh.quaternion.setFromUnitVectors(up, axis.normalize())
}

function inside(b: TileBuilding, wx: number, wz: number) {
  const x = wx - b.x,
    z = wz - b.z,
    p = b.ring
  let within = false
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[i + 1] > z !== p[j + 1] > z && x < p[i] + ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]))
      within = !within
  }
  return within
}

function ballistics(
  root: Group,
  gear: ReturnType<typeof equipment>,
  destruction: DestructionClientHandle,
  award: (result: Shot) => number,
) {
  const streak = new CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0)
  const puff = new SphereGeometry(1, 7, 5)
  const smoke = new MeshStandardNodeMaterial({
    color: 0xd5d2c9,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  const samples = [new Mesh(puff, smoke), new Mesh(streak, gear.amber)]
  let priming = 2
  for (const mesh of samples) {
    mesh.frustumCulled = false
    mesh.scale.setScalar(0.00001)
    root.add(mesh)
  }
  const particles: { mesh: Mesh; life: number; velocity?: Vector3 }[] = []
  type Flight = {
    model: Group
    origin: Vector3
    dir: Vector3
    distance: number
    trail: number
    finish: (s: Shot) => void
  }
  const flights = new Set<Flight>()
  const cancellations = new Set<() => void>()

  function tracer(from: Vector3, to: Vector3, size = 0.012, velocity?: Vector3) {
    const mesh = new Mesh(streak, gear.amber)
    stretch(mesh, from, to)
    mesh.scale.x = mesh.scale.z = size
    root.add(mesh)
    particles.push({ mesh, life: 0.09, velocity })
  }

  async function strike(weapon: WeaponId, origin: Vector3, dir: Vector3, hit: DestructionRaycastHit) {
    for (let i = 0; i < 6; i++) {
      const velocity = new Vector3().randomDirection().addScaledVector(hit.normal, 1.3).multiplyScalar(4)
      tracer(hit.point, hit.point.clone().addScaledVector(velocity, 0.043), 0.019, velocity)
    }
    if (hit.kind === 'ground') return null
    return destruction.strike({
      weapon,
      origin: origin.toArray(),
      dir: dir.toArray(),
      hitNormal: hit.normal.toArray(),
      hitPoint: hit.point.toArray(),
      buildingId: hit.buildingId,
      debrisId: hit.debrisId,
      shattersGlass: true,
      ...impact[weapon],
    })
  }

  async function resolveHits(hits: Promise<DestructionStrikeResult | null>[]) {
    const result = miss(true)
    for (const hit of await Promise.all(hits)) {
      if (!hit?.hit) continue
      result.hit = true
      result.siteId ??= hit.siteId
      result.breached ||= hit.breached
      result.collapsed ||= hit.collapsed
      result.scoreDelta += hit.scoreDelta
      result.glassBroken += hit.glassBroken
      result.rubbleRestruck += hit.rubbleRestruck
      if (hit.callout && (!result.callout || hit.collapsed)) result.callout = hit.callout
    }
    return result
  }

  function fire(weapon: WeaponId, camera: PerspectiveCamera): Promise<Shot> {
    const dir = camera.getWorldDirection(new Vector3())
    const origin = camera.getWorldPosition(new Vector3())
    const muzzle = gear.flash.getWorldPosition(new Vector3())
    return new Promise<Shot>((resolve, reject) => {
      let flight: Flight | undefined
      function release() {
        if (!cancellations.delete(cancel)) return false
        clearTimeout(timer)
        if (flight) {
          flight.model.removeFromParent()
          flights.delete(flight)
        }
        return true
      }
      function finish(result: Shot) {
        if (!release()) return
        if (result.hit) result.scoreDelta = award(result)
        resolve(result)
      }
      const cancel = () => finish(miss(true))
      const timer = setTimeout(cancel, 1800)
      cancellations.add(cancel)
      if (weapon === 'rocket') {
        const model = gear.missile.clone()
        model.position.copy(muzzle)
        model.quaternion.setFromUnitVectors(new Vector3(0, 0, -1), dir)
        root.add(model)
        flight = { model, origin, dir, distance: 0, trail: 0, finish }
        flights.add(flight)
        return
      }
      const hits = []
      const count = weapon === 'scatter' ? 7 : 1
      for (let i = 0; i < count; i++) {
        const a = ((i - 1) * Math.PI) / 3
        const ray =
          i === 0
            ? dir
            : new Vector3(0.065 * Math.cos(a), 0.065 * Math.sin(a), -1)
                .normalize()
                .applyQuaternion(camera.quaternion)
        const hit = destruction.raycastDestructible(origin, ray, 230)
        tracer(muzzle, hit?.point ?? origin.clone().addScaledVector(ray, 230))
        if (hit) hits.push(strike(weapon, origin, ray, hit))
      }
      void resolveHits(hits).then(finish, (error) => {
        if (release()) reject(error)
      })
    })
  }

  function step(dt: number) {
    if (dt > 0 && priming && !--priming) for (const mesh of samples) mesh.visible = false
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i],
        { mesh, velocity } = particle
      particle.life -= dt
      if (particle.life <= 0) {
        mesh.removeFromParent()
        particles.splice(i, 1)
      } else if (mesh.material === smoke) {
        mesh.position.y += dt * 0.82
        mesh.scale.setScalar(0.32 * Math.sin((Math.PI * particle.life) / 0.62) + 0.04)
      } else {
        if (velocity) mesh.position.addScaledVector(velocity, dt)
        mesh.scale.x = mesh.scale.z = particle.life * (velocity ? 0.24 : 0.15)
      }
    }
    for (const f of flights) {
      const start = f.origin.clone().addScaledVector(f.dir, f.distance)
      const distance = Math.min(78 * dt, 78 * 1.8 - f.distance)
      if (distance <= 0) continue
      const hit = destruction.raycastDestructible(start, f.dir, distance)
      f.distance += hit?.dist ?? distance
      f.model.position.copy(f.origin).addScaledVector(f.dir, f.distance)
      while (f.trail + 1.35 <= f.distance) {
        f.trail += 1.35
        const cloud = new Mesh(puff, smoke)
        cloud.position.copy(f.origin).addScaledVector(f.dir, f.trail - 0.65)
        cloud.scale.setScalar(0.11)
        root.add(cloud)
        particles.push({ mesh: cloud, life: 0.62 })
      }
      if (hit) {
        flights.delete(f)
        f.model.removeFromParent()
        void resolveHits([strike('rocket', f.origin, f.dir, hit)]).then(f.finish, () => f.finish(miss(true)))
      } else if (f.distance >= 78 * 1.8 - 1e-6) f.finish(miss(true))
    }
  }
  function clear() {
    for (const cancel of cancellations) cancel()
    for (const particle of particles) particle.mesh.removeFromParent()
    particles.length = 0
  }
  function dispose() {
    clear()
    streak.dispose()
    puff.dispose()
    smoke.dispose()
  }
  return { fire, step, clear, dispose }
}

export function createBreakawayController(
  terrain: CityTerrainData,
  _materials: CityMaterialLibrary,
  destruction: DestructionClientHandle,
): BreakawayControllerHandle {
  const root = new Group(),
    weaponRig = new Group()
  root.name = 'Breakaway'
  weaponRig.name = 'Vale'
  weaponRig.scale.setScalar(0.88)
  root.visible = weaponRig.visible = false
  const gear = equipment(root, weaponRig)
  const loadout = new Loadout()
  const position = new Vector3(),
    velocity = new Vector3()
  const buildings = new Map<number, TileBuilding>()
  const cells = new Map<number, TileBuilding[]>()
  let indexed: CityTileData[] = []
  const cell = (x: number, z: number) => Math.floor(x / 32) + Math.floor(z / 32) * 2048
  const ground = (x: number, z: number) => sampleCityGroundY(terrain, x, z)
  let active = false,
    disposed = false,
    generation = 0
  let yaw = 0,
    pitch = 0,
    bank = 0,
    baseYaw = 0,
    basePitch = 0
  let grounded = false,
    altitude = 0,
    spaceDown = false,
    grappleDown = false,
    cycleDown = false
  let targetId: number | undefined,
    targetHint = ''
  let dropAim: Vector3 | undefined
  let lastYaw = 0,
    lastPitch = 0
  let grapple: DestructionRaycastHit | null = null
  let pullRemaining = 0
  let time = 0,
    stride = 0,
    swap = 0,
    recoil = 0,
    heat = 0,
    flash = 0,
    reloadRocket = 0
  let score = 0,
    combo = 1,
    comboTimer = 0,
    lastCallout = ''

  const shots = ballistics(root, gear, destruction, (result) => {
    combo = comboTimer > 0 ? Math.min(8, combo + 1) : 1
    comboTimer = 4.5
    lastCallout =
      result.callout ?? (result.collapsed ? 'Tower down' : result.breached ? 'Breach' : 'Direct hit')
    const delta = result.scoreDelta * combo
    score += delta
    return delta
  })

  const syncTiles: BreakawayControllerHandle['syncTiles'] = (tiles, near) => {
    destruction.syncTiles(tiles)
    const keys = new Set(near.map((t) => t.key))
    const local = tiles.filter((t) => !keys.size || keys.has(tileKey(t.tx, t.tz)))
    if (local.length === indexed.length && local.every((t, i) => indexed[i] === t)) return
    indexed = local
    buildings.clear()
    cells.clear()
    for (const tile of local) {
      for (const b of tile.buildings) {
        buildings.set(b.id, b)
        let x0 = Infinity,
          x1 = -Infinity,
          z0 = Infinity,
          z1 = -Infinity
        for (let i = 0; i < b.ring.length; i += 2) {
          x0 = Math.min(x0, b.x + b.ring[i])
          x1 = Math.max(x1, b.x + b.ring[i])
          z0 = Math.min(z0, b.z + b.ring[i + 1])
          z1 = Math.max(z1, b.z + b.ring[i + 1])
        }
        for (let x = Math.floor(x0 / 32); x <= Math.floor(x1 / 32); x++)
          for (let z = Math.floor(z0 / 32); z <= Math.floor(z1 / 32); z++) {
            const key = cell(x * 32, z * 32)
            if (!cells.has(key)) cells.set(key, [])
            cells.get(key)!.push(b)
          }
      }
    }
  }
  function roof(x: number, z: number) {
    const hidden = destruction.getHiddenBuildingIds()
    let top = -Infinity
    const local = cells.get(cell(x, z))
    if (local)
      for (const b of local) if (!hidden.has(b.id) && b.g + b.h > top && inside(b, x, z)) top = b.g + b.h
    return top
  }
  function support(x: number, z: number, ceiling: number) {
    let y = ground(x, z)
    const top = roof(x, z)
    if (top <= ceiling) y = Math.max(y, top)
    for (const floor of destruction.getWalkableSurfaces(x, z))
      if (floor.normalY > 0.48 && floor.y <= ceiling) y = Math.max(y, floor.y)
    return y
  }
  function releaseGrapple() {
    grapple = null
    gear.hook.visible = gear.cable.visible = false
  }
  function place(x: number, y: number, z: number, heading: number, tilt: number) {
    releaseGrapple()
    dropAim = undefined
    gear.canopy.visible = false
    bank = 0
    yaw = heading
    pitch = tilt
    baseYaw = yaw - lastYaw
    basePitch = pitch - lastPitch
    velocity.set(0, 0, 0)
    const floor = support(x, z, Math.max(y + 0.35, roof(x, z)))
    position.set(x, Math.max(y, floor), z)
    altitude = position.y - floor
    grounded = altitude <= 0.02
  }

  function chooseTarget(minimum: number) {
    const hidden = destruction.getHiddenBuildingIds()
    const nearby = [...buildings.values()].filter((b) => !hidden.has(b.id) && b.h >= minimum)
    const distance = (b: TileBuilding) => (position.x - b.x) ** 2 + (position.z - b.z) ** 2
    nearby.sort((a, b) => distance(a) - distance(b) || a.id - b.id)
    const index = nearby.findIndex((b) => b.id === targetId)
    const candidates = nearby.slice(0, 32)
    if (index >= 0 && index < candidates.length) candidates.push(...candidates.splice(0, index + 1))
    for (const b of candidates) {
      const toward = Math.atan2(position.x - b.x, position.z - b.z)
      const options: { p: Vector3; landing: number }[] = []
      for (let i = 0; i < 16; i++) {
        const angle = toward + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 8
        const radius = clamp(Math.sqrt(distance(b)), 38, 70)
        const x = b.x + Math.sin(angle) * radius,
          z = b.z + Math.cos(angle) * radius
        const street = ground(x, z),
          top = roof(x, z)
        if (top > street + 38 || inside(b, x, z)) continue
        const onRoof = top >= street + 26
        const p = new Vector3(x, onRoof ? top : street + 34, z)
        options.push({ p, landing: support(x, z, p.y) })
      }
      options.sort((a, b) => a.p.y - a.landing - (b.p.y - b.landing))
      for (const { p, landing } of options) {
        const origin = p.clone()
        origin.y += eye
        const aim = new Vector3(b.x, b.g + Math.min(b.h * 0.62, 30), b.z).sub(origin)
        const hit = destruction.raycastDestructible(origin, aim.normalize(), 135)
        if (!hit || hit.buildingId !== b.id || hit.dist < 8) continue
        if (p.y > landing) {
          const end = new Vector3(p.x, landing + eye, p.z)
          const line = hit.point.clone().sub(end)
          if (destruction.raycastDestructible(end, line.normalize(), 135)?.buildingId !== b.id) continue
        }
        place(p.x, p.y, p.z, Math.atan2(aim.x, aim.z), Math.asin(aim.y))
        if (!grounded) dropAim = hit.point.clone()
        targetId = b.id
        targetHint = (b.store || Math.round(b.h) + ' m ' + b.style) + ' · ' + Math.round(hit.dist) + ' m'
        return { x: p.x, y: p.y, z: p.z, yaw, label: targetHint }
      }
    }
    return null
  }

  async function enter(x: number, y: number, z: number, heading: number, elevateToVantage = true) {
    if (disposed) return
    const request = ++generation
    await destruction.ensureLoaded()
    if (disposed || request !== generation) return
    shots.clear()
    loadout.reset()
    active = root.visible = weaponRig.visible = true
    time = stride = swap = recoil = heat = flash = reloadRocket = comboTimer = score = 0
    combo = 1
    spaceDown = grappleDown = cycleDown = false
    targetId = undefined
    lastYaw = lastPitch = 0
    targetHint = lastCallout = ''
    place(x, y, z, heading, 0)
    if (elevateToVantage && !chooseTarget(18) && !chooseTarget(16))
      place(x, Math.max(position.y, ground(x, z) + 32), z, heading, -0.25)
    animateRig(0, 1)
  }
  function exit() {
    generation++
    active = root.visible = weaponRig.visible = gear.canopy.visible = false
    releaseGrapple()
    shots.clear()
    return { x: position.x, y: position.y, z: position.z, yaw }
  }

  function selectWeapon(slot: 1 | 2 | 3) {
    const id = weaponsList[slot - 1]
    if (!id || id === loadout.selected) return
    loadout.selected = id
    swap = 0.26
    recoil = flash = 0
  }
  async function firePrimary(camera: PerspectiveCamera) {
    if (!active || !loadout.pull()) return miss(false)
    const id = loadout.selected
    recoil = id === 'machine' ? 0.37 : 1
    if (id === 'rocket') reloadRocket = arsenal.rocket.interval
    if (id === 'machine') heat = Math.min(1, heat + 0.12)
    flash = 0.068
    animateRig(0, camera.aspect)
    return shots.fire(id, camera)
  }
  function fireGrapple(camera: PerspectiveCamera) {
    if (!active) return false
    grappleDown = true
    const hit = destruction.raycastDestructible(
      camera.getWorldPosition(new Vector3()),
      camera.getWorldDirection(new Vector3()),
      135,
    )
    if (!hit || hit.kind === 'ground' || hit.dist < 1.2) return false
    grapple = hit
    pullRemaining = hit.dist / 26 + 1
    grounded = gear.canopy.visible = false
    gear.hook.visible = gear.cable.visible = true
    gear.hook.position.copy(hit.point)
    gear.hook.quaternion.copy(camera.quaternion)
    return true
  }
  function toggleParachute() {
    if (!active || grounded) return false
    spaceDown = true
    releaseGrapple()
    gear.canopy.visible = !gear.canopy.visible
    if (gear.canopy.visible) velocity.y = Math.max(-4, velocity.y * 0.25)
    return gear.canopy.visible
  }
  function cycleStuntTarget() {
    if (!active) return null
    cycleDown = true
    return chooseTarget(16)
  }

  function move(dt: number, forward: number, right: number, sprint: boolean) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const chute = gear.canopy.visible
    if (grapple && (pullRemaining -= dt) <= 0) releaseGrapple()
    if (grapple) {
      const { point, buildingId } = grapple
      const b = buildingId === undefined ? undefined : buildings.get(buildingId)
      const top = b && !destruction.getHiddenBuildingIds().has(b.id) ? b.g + b.h : point.y
      const vault = top - point.y < 9 && top >= point.y - 0.1
      const goal = point.clone()
      goal.y = vault ? top + 0.6 : point.y - eye * 0.65
      velocity.subVectors(goal, position)
      if (velocity.length() < 0.85) {
        releaseGrapple()
        velocity.set(sin * 4, vault ? 4 : 1, cos * 4)
      } else velocity.setLength(26)
    } else {
      const speed = (sprint ? 10.8 : 6.45) / Math.max(1, Math.hypot(forward, right))
      const along = chute ? 15 + forward * 3 : forward * speed
      const across = right * (chute ? 6 : speed)
      const rate = grounded ? 18 : chute ? 3.3 : 3
      velocity.x = damp(velocity.x, sin * along - cos * across, rate, dt)
      velocity.z = damp(velocity.z, cos * along + sin * across, rate, dt)
      velocity.y = chute ? damp(velocity.y, -3.6, 6, dt) : Math.max(-48, velocity.y - dt * 24)
    }
    const oldY = position.y
    const nextX = position.x + velocity.x * dt,
      nextZ = position.z + velocity.z * dt
    const ceiling = oldY + (grounded ? 0.38 : 0.025)
    if (roof(nextX, position.z) <= ceiling) position.x = nextX
    else velocity.x = 0
    if (roof(position.x, nextZ) <= ceiling) position.z = nextZ
    else velocity.z = 0
    position.y += velocity.y * dt
    const floor = support(position.x, position.z, ceiling)
    altitude = Math.max(0, position.y - floor)
    if (velocity.y <= 0 && altitude <= (grounded ? 0.4 : 0.015)) {
      position.y = floor
      velocity.y = altitude = 0
      grounded = !grapple
      gear.canopy.visible = false
    } else grounded = false
    if (grounded) stride += Math.hypot(velocity.x, velocity.z) * dt * 1.87
  }

  function animateRig(dt: number, aspect: number) {
    swap = Math.max(0, swap - dt)
    recoil *= Math.exp(-dt * 13)
    flash = Math.max(0, flash - dt)
    heat = Math.max(0, heat - dt * 0.54)
    reloadRocket = Math.max(0, reloadRocket - dt)
    const id = loadout.selected
    const bob = grounded ? Math.min(1, velocity.length() / 6) : 0
    const dip = Math.sin((swap / 0.26) * Math.PI) + 0.74 * Math.sin(loadout.reloadFraction * Math.PI)
    const side = Math.min(1, aspect * 1.02)
    weaponRig.position.set(
      (0.239 + 0.009 * Math.sin(stride) * bob) * side,
      -0.204 + 0.004 * Math.sin(time * 2.3) + 0.008 * Math.cos(stride * 2) * bob - 0.14 * dip,
      -0.089 + recoil * 0.068,
    )
    weaponRig.rotation.set(0.049 + recoil * 0.079 - 0.19 * dip, 0.13 * side, -0.26 * dip - 0.22 * bank, 'YXZ')
    if (swap <= 0.13 || flash > 0) for (const key of weaponsList) gear.models[key].visible = key === id
    gear.tip.visible = reloadRocket < 0.26
    gear.hot.emissiveIntensity = heat ** 2 * 3.4
    gear.pump.position.z = id === 'scatter' ? Math.sin(Math.PI * Math.sqrt(recoil)) * 0.074 : 0
    gear.flash.position.set(0, 0, id === 'rocket' ? -1.25 : -1.04)
    gear.flash.visible = flash > 0
    gear.flash.scale.setScalar(0.45 + flash * 10)
    gear.flash.rotation.z = time * 21
    gear.light.intensity = flash * 640
  }

  function getState(): BreakawayState {
    const stats = destruction.getStats()
    const weapon = loadout.selected,
      spec = arsenal[weapon]
    return {
      active,
      weapon,
      slot: spec.slot as 1 | 2 | 3,
      weaponName: spec.name,
      ammo: loadout.rounds,
      maxAmmo: spec.capacity,
      reloading: loadout.reload > 0,
      reloadFraction: loadout.reloadFraction,
      grappling: !!grapple,
      grapplePoint: grapple?.point.toArray() ?? null,
      parachuteOpen: gear.canopy.visible,
      grounded,
      altitude,
      speed: velocity.length(),
      score,
      combo,
      comboTimer,
      lastCallout,
      targetHint,
      damagedSites: stats.damagedSites,
      collapsedSites: stats.collapsedSites,
      activeRubble: stats.activeBodies,
      settledRubble: stats.settledBodies,
      glassBroken: stats.glassShardsBroken,
      physicsLoaded: stats.physicsLoaded,
    }
  }

  const update: BreakawayControllerHandle['update'] = (dt, keys, camera, lookYaw, lookPitch) => {
    if (!active) return getState()
    if (weaponRig.parent !== camera) camera.add(weaponRig)
    dt = Math.max(0, dt)
    time += dt
    const previousYaw = yaw
    if (keys.has('KeyG') && !cycleDown) cycleStuntTarget()
    cycleDown = keys.has('KeyG')
    if (keys.has('Digit1')) selectWeapon(1)
    else if (keys.has('Digit2')) selectWeapon(2)
    else if (keys.has('Digit3')) selectWeapon(3)
    yaw = baseYaw + lookYaw
    pitch = clamp(basePitch + lookPitch, -1.52, 1.52)
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const forward = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
    const right = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    if (
      forward ||
      right ||
      lookYaw !== lastYaw ||
      lookPitch !== lastPitch ||
      grapple ||
      gear.canopy.visible ||
      keys.has('Space')
    )
      dropAim = undefined
    lastYaw = lookYaw
    lastPitch = lookPitch
    if (keys.has('Space') && !spaceDown) {
      if (grounded) {
        grounded = false
        velocity.y = 8.6
      } else toggleParachute()
    }
    spaceDown = keys.has('Space')
    const turn = MathUtils.euclideanModulo(yaw - previousYaw + Math.PI, 2 * Math.PI) - Math.PI
    const roll = gear.canopy.visible
      ? clamp((turn / Math.max(0.01, dt)) * 0.12 - right * 0.19, -0.34, 0.34)
      : 0
    bank = damp(bank, roll, 6, dt)
    for (let remaining = Math.min(0.25, dt); remaining > 0; remaining -= 1 / 90)
      move(Math.min(remaining, 1 / 90), forward, right, keys.has('ShiftLeft') || keys.has('ShiftRight'))
    if (dropAim) {
      pitch = Math.atan2(
        dropAim.y - position.y - eye,
        Math.hypot(dropAim.x - position.x, dropAim.z - position.z),
      )
      basePitch = pitch - lookPitch
      if (grounded) dropAim = undefined
    }
    const ticks = Math.ceil(dt / arsenal.machine.interval)
    for (let i = 0; i < ticks; i++) loadout.step(dt / ticks)
    comboTimer = Math.max(0, comboTimer - dt)
    if (comboTimer === 0) combo = 1
    shots.step(dt)
    camera.position.copy(position)
    camera.position.y += eye
    camera.rotation.set(pitch, Math.PI + yaw, bank, 'YXZ')
    if (keys.has('KeyQ') && !grappleDown) fireGrapple(camera)
    grappleDown = keys.has('KeyQ')
    if (gear.canopy.visible) {
      const f = Math.tan(MathUtils.degToRad(camera.getEffectiveFOV()) / 2) / Math.tan(MathUtils.degToRad(34))
      if (gear.canopy.parent !== camera) camera.add(gear.canopy)
      gear.canopy.scale.set((f * camera.aspect) / 1.6, f, 1)
    }
    if (grapple) {
      stretch(gear.cable, camera.localToWorld(new Vector3(-0.24, -0.16, -0.38)), grapple.point)
      gear.hook.scale.setScalar(1 + 0.17 * Math.sin(time * 14))
    }
    animateRig(dt, camera.aspect)
    return getState()
  }

  function dispose() {
    if (disposed) return
    disposed = true
    exit()
    shots.dispose()
    const geometries = new Set<BufferGeometry>(),
      finishes = new Set<Finish>()
    for (const group of [root, weaponRig, gear.canopy, gear.missile]) {
      group.removeFromParent()
      group.traverse((object) => {
        if (object instanceof Mesh) {
          geometries.add(object.geometry)
          finishes.add(object.material)
        }
      })
      group.clear()
    }
    for (const geometry of geometries) geometry.dispose()
    for (const mat of finishes) mat.dispose()
    gear.light.dispose()
    cells.clear()
    buildings.clear()
    indexed = []
  }
  return {
    root,
    weaponRig,
    enter,
    exit,
    selectWeapon,
    firePrimary,
    fireGrapple,
    releaseGrapple,
    toggleParachute,
    cycleStuntTarget,
    syncTiles,
    update,
    getState,
    getDestruction: () => destruction,
    dispose,
  }
}
