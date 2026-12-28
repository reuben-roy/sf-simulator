import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { CityMaterialLibrary, PlayMode } from './city-contracts'

type Point = [number, number, number]
const material = (color: number, metalness = 0, roughness = 0.55) =>
  new MeshStandardNodeMaterial({ color, metalness, roughness })

function parts(parent: Group) {
  const batches = new Map<Material, BufferGeometry[]>()
  function add(mat: Material, geometry: BufferGeometry) {
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat)!.push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  function tube(mat: Material, radius: number, ...path: Point[]) {
    const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)))
    add(mat, new TubeGeometry(curve, path.length === 2 ? 1 : path.length * 5, radius, 12))
  }
  function body(mat: Material, center: Point, scale: Point) {
    add(mat, new SphereGeometry(1, 24, 16).scale(...scale).translate(...center))
  }
  function finish(shadows = false) {
    for (const [mat, shapes] of batches) {
      const mesh = new Mesh(mergeGeometries(shapes), mat)
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      parent.add(mesh)
    }
  }
  return { add, tube, body, finish }
}

function spring() {
  let value = 0,
    velocity = 0
  return (target: number, dt: number, rate: number) => {
    if (!dt) {
      velocity = 0
      return (value = target)
    }
    const diff = value - target
    const impulse = (velocity + rate * diff) * dt
    const damp = Math.exp(-rate * dt)
    velocity = (velocity - rate * impulse) * damp
    return (value = target + (diff + impulse) * damp)
  }
}

function rider(bar: Group) {
  const glove = material(0x282e35, 0, 0.87)
  const pad = material(0x424951, 0, 0.68)
  const piping = material(0x879c9c, 0.08)
  const skin = material(0xb97c59, 0, 0.69)
  const { add, tube, body, finish } = parts(bar)
  const thumb = new Group()
  thumb.position.set(-0.277, 0.024, 0.085)
  bar.add(thumb)
  const trigger = parts(thumb)
  trigger.tube(glove, 0.017, [0, 0, 0], [0.024, -0.004, -0.004], [0.043, -0.012, -0.012])
  trigger.body(glove, [0.043, -0.012, -0.012], [0.017, 0.017, 0.017])
  trigger.finish()
  const joint = new Group()
  joint.position.set(0.043, -0.012, -0.012)
  thumb.add(joint)
  const tip = parts(joint)
  tip.tube(glove, 0.014, [0, 0, 0], [0.036, -0.008, -0.023])
  tip.body(glove, [0.036, -0.008, -0.023], [0.015, 0.014, 0.014])
  tip.finish()
  for (const side of [-1, 1]) {
    function at(x: number, y: number, z: number): Point {
      return [side * x, y, z]
    }
    function band(mat: Material, start: Point, end: Point, r0: number, r1: number) {
      const direction = new Vector3(...end).sub(new Vector3(...start))
      const center = new Vector3(...start).addScaledVector(direction, 0.5)
      const shape = new CylinderGeometry(r1, r0, direction.length(), 24)
      shape.rotateX(Math.PI / 2)
      shape.lookAt(direction)
      add(mat, shape.translate(center.x, center.y, center.z))
    }
    const wrist = at(0.323, 0.024, 0.128)
    band(skin, wrist, at(0.427, -0.068, 0.368), 0.033, 0.056)
    band(glove, at(0.309, 0.029, 0.09), at(0.329, 0.02, 0.143), 0.037, 0.036)
    band(pad, at(0.317, 0.027, 0.112), at(0.326, 0.022, 0.136), 0.039, 0.038)
    band(piping, at(0.324, 0.023, 0.131), at(0.3255, 0.0222, 0.135), 0.039, 0.039)
    add(
      glove,
      new SphereGeometry(1, 24, 16)
        .scale(0.05, 0.036, 0.067)
        .rotateY(side * 0.22)
        .translate(side * 0.307, 0.031, 0.077),
    )
    for (let finger = 0; finger < 4; finger++) {
      const x = 0.27 + finger * 0.023
      const z = 0.043 + 0.005 * finger
      const top = 0.054 - 0.002 * (finger - 1) ** 2
      tube(
        glove,
        0.012,
        at(x + 0.009, top, z + 0.037),
        at(x, top, z),
        at(x, 0.037, z - 0.027),
        at(x, 0.005, z - 0.028),
        at(x, -0.012, z),
      )
      body(pad, at(x, top + 0.007, z + 0.004), [0.01, 0.008, 0.016])
    }
    if (side > 0) {
      tube(glove, 0.016, at(0.283, 0.025, 0.092), at(0.259, 0.006, 0.066), at(0.26, -0.013, 0.034))
      body(glove, at(0.26, -0.013, 0.034), [0.016, 0.016, 0.016])
    }
  }
  finish()
  return (tap: number) => {
    thumb.rotation.z = -0.17 + 0.64 * tap
    joint.rotation.y = 0.86 * (1 - tap)
  }
}

export function createBikeRig(materials: CityMaterialLibrary) {
  const cockpit = new Group()
  const bar = new Group()
  cockpit.add(bar)
  const pressBell = rider(bar)
  const { tube, body, add, finish } = parts(bar)
  const graphite = material(0x30353a, 0.56, 0.41)
  const alloy = material(0xa5afb4, 0.79, 0.33)
  const rubber = materials.carRubber
  const brass = material(0xefad48, 0.8, 0.24)
  const paint = material(0x246065, 0.38)
  const trim = material(0x171b20, 0.25)
  tube(
    alloy,
    0.015,
    [-0.37, 0.017, 0.065],
    [-0.22, 0.017, 0.032],
    [-0.11, 0, 0],
    [0, 0, 0],
    [0.11, 0, 0],
    [0.22, 0.017, 0.032],
    [0.37, 0.017, 0.065],
  )
  tube(graphite, 0.034, [0, 0, 0], [0, -0.071, 0.077], [0, -0.092, 0.098])
  tube(paint, 0.032, [0, -0.067, 0.095], [0, -0.32, 0.024])
  tube(alloy, 0.034, [0, -0.089, 0.089], [0, -0.105, 0.085])
  for (const side of [-1, 1]) {
    function sleeve(mat: Material, offset: number, length: number, radius: number) {
      const section = new CylinderGeometry(radius, radius, length, 24)
      add(
        mat,
        section
          .rotateZ(-Math.PI / 2)
          .rotateY(-side * 0.216)
          .translate(side * offset, 0.017, 0.032 + 0.22 * (offset - 0.22)),
      )
    }
    sleeve(rubber, 0.311, 0.134, 0.022)
    for (let i = 0; i < 25; i++) sleeve(trim, 0.255 + i * 0.0046, 0.0016, 0.0227)
    sleeve(graphite, 0.242, 0.012, 0.024)
    sleeve(alloy, 0.23, 0.006, 0.022)
    sleeve(graphite, 0.21, 0.029, 0.0225)
    sleeve(trim, 0.378, 0.008, 0.024)
    tube(graphite, 0.013, [0.21 * side, 0.017, 0.03], [0.205 * side, 0.026, -0.025])
    tube(
      alloy,
      0.006,
      [0.21 * side, 0.03, -0.02],
      [0.27 * side, 0.025, -0.044],
      [0.339 * side, 0.011, -0.021],
      [0.35 * side, 0.015, -0.026],
    )
    body(graphite, [0.35 * side, 0.015, -0.026], [0.008, 0.008, 0.008])
    body(alloy, [0.208 * side, 0.038, -0.018], [0.007, 0.004, 0.007])
    tube(
      trim,
      0.0035,
      [0.206 * side, 0.029, -0.015],
      [0.161 * side, 0.033, -0.117],
      [0.085 * side, 0.01, -0.146],
      [-0.033 * side, -0.083, -0.066],
      [0, -0.24, 0.01],
    )
    tube(graphite, 0.017, [0, -0.132, 0.071], [side * 0.053, -0.14, 0.07], [side * 0.059, -0.23, 0.043])
  }
  tube(trim, 0.012, [-0.165, 0.004, 0.01], [-0.165, 0.042, 0.01])
  body(brass, [-0.165, 0.044, 0.01], [0.028, 0.018, 0.028])
  add(brass, new CylinderGeometry(0.028, 0.03, 0.006, 36).translate(-0.165, 0.04, 0.01))
  body(alloy, [-0.165, 0.061, 0.01], [0.004, 0.002, 0.004])
  const hammer = new Group()
  hammer.position.set(-0.166, 0.034, 0.034)
  const striker = parts(hammer)
  striker.tube(graphite, 0.004, [0, 0, 0], [-0.025, 0.008, 0.015])
  striker.body(trim, [-0.026, 0.008, 0.016], [0.011, 0.007, 0.009])
  striker.finish()
  bar.add(hammer)
  add(
    graphite,
    new RoundedBoxGeometry(0.119, 0.091, 0.033, 3, 0.011).rotateX(-0.57).translate(0, 0.031, 0.023),
  )
  add(trim, new RoundedBoxGeometry(0.108, 0.079, 0.015, 3, 0.007).rotateX(-0.57).translate(0, 0.039, 0.035))
  finish()
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 256
  const context = canvas.getContext('2d')!
  const display = new CanvasTexture(canvas)
  display.colorSpace = SRGBColorSpace
  const lcd = new Mesh(
    new PlaneGeometry(0.097, 0.065),
    new MeshBasicNodeMaterial({ map: display, toneMapped: false }),
  )
  lcd.rotation.x = -0.57
  lcd.position.set(0, 0.0445, 0.043)
  bar.add(lcd)
  let previous = -1
  function speedometer(mph: number) {
    if (mph === previous) return
    previous = mph
    const c = context
    c.fillStyle = '#14252d'
    c.fillRect(0, 0, 384, 256)
    c.fillStyle = '#f3fffc'
    c.font = 'bold 170px monospace'
    c.textAlign = 'center'
    c.fillText(String(mph), 128, 182)
    c.font = 'bold 44px sans-serif'
    c.fillText('mph', 301, 174)
    c.strokeStyle = c.fillStyle
    c.lineWidth = 6
    c.strokeRect(254, 48, 82, 38)
    c.fillRect(337, 57, 9, 20)
    c.fillStyle = '#77f5c6'
    for (let i = 0; i < 4; i++) c.fillRect(262 + i * 18, 56, 13, 22)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i < mph / 2 ? '#77f5c6' : '#41555c'
      c.fillRect(28 + i * 21, 214, 16, 10)
    }
    display.needsUpdate = true
  }
  const lean = spring(),
    steering = spring(),
    pitch = spring()
  let strike = 0
  return {
    cockpit,
    ring() {
      strike = 1
    },
    update(dt: number, state: BikePose, aspect: number) {
      cockpit.visible = state.mode === 'bike' && state.firstPerson
      strike = Math.max(0, strike - dt * 3.8)
      if (!cockpit.visible) return
      speedometer(Math.round(state.speed * 2.23694))
      const scale = Math.min(0.79, aspect / 1.88)
      cockpit.scale.setScalar(scale)
      cockpit.position.set(
        0,
        -0.225 + 0.003 * Math.sin(state.cadence * 2) * Math.min(1, state.speed / 4),
        -0.53,
      )
      cockpit.rotation.z = lean(-0.31 * state.lean, dt, 12)
      bar.rotation.y = steering(-state.steer * 0.19, dt, 17)
      bar.rotation.x = pitch(-state.pitch * 0.38, dt, 10)
      const tap = Math.sin(strike * Math.PI)
      pressBell(tap)
      hammer.rotation.y = 0.79 * Math.max(0, (tap - 0.65) / 0.35)
    },
  }
}

interface BikePose {
  mode: PlayMode
  firstPerson: boolean
  speed: number
  cadence: number
  steer: number
  lean: number
  pitch: number
}

export function createChaseBike() {
  const root = new Group()
  const rubber = material(0x181d21)
  const frame = material(0x2a8585, 0.42)
  const jacket = material(0xd88634)
  const denim = material(0x283c51)
  const { add, tube, body, finish } = parts(root)
  for (const z of [-0.54, 0.54]) {
    add(rubber, new TorusGeometry(0.329, 0.025, 8, 48).rotateY(Math.PI / 2).translate(0, 0.354, z))
    for (let i = 0; i < 8; i++) {
      const y = Math.cos((i * Math.PI) / 8) * 0.32,
        dz = Math.sin((i * Math.PI) / 8) * 0.32
      tube(denim, 0.002, [0, 0.354 - y, z - dz], [0, 0.354 + y, z + dz])
    }
  }
  tube(frame, 0.022, [0, 0.354, 0.54], [0, 1.02, 0.36])
  tube(frame, 0.022, [0, 0.88, 0.4], [0, 0.34, 0], [0, 0.94, -0.21])
  tube(frame, 0.017, [0, 0.34, 0], [0, 0.354, -0.54])
  tube(frame, 0.017, [0, 0.354, -0.54], [0, 0.85, -0.18], [0, 0.88, 0.4])
  tube(rubber, 0.02, [-0.3, 1.03, 0.36], [0.3, 1.03, 0.36])
  body(rubber, [0, 0.941, -0.21], [0.1, 0.045, 0.16])
  body(denim, [0, 1, -0.18], [0.165, 0.135, 0.16])
  add(jacket, new SphereGeometry(1, 18, 14).scale(0.2, 0.36, 0.146).rotateX(0.52).translate(0, 1.29, -0.044))
  body(rubber, [0, 1.66, 0.15], [0.116, 0.14, 0.116])
  body(frame, [0, 1.74, 0.16], [0.139, 0.106, 0.172])
  body(rubber, [0, 1.748, 0.16], [0.046, 0.112, 0.173])
  const legs = [-1, 1].map((side) => {
    tube(
      jacket,
      0.06,
      [side * 0.138, 1.49, 0.055],
      [side * 0.257, 1.241, 0.135],
      [side * 0.249, 1.072, 0.342],
    )
    body(rubber, [side * 0.249, 1.035, 0.36], [0.059, 0.054, 0.069])
    const thigh = new Mesh(new CylinderGeometry(0.068, 0.086, 0.42, 10).translate(0, -0.21, 0), denim)
    const shin = new Mesh(new CylinderGeometry(0.055, 0.074, 0.42, 10).translate(0, -0.21, 0), denim)
    const shoe = new Mesh(new RoundedBoxGeometry(0.11, 0.09, 0.24, 2, 0.04), rubber)
    thigh.position.set(side * 0.102, 1.02, -0.18)
    root.add(thigh, shin, shoe)
    return (phase: number) => {
      shoe.position.set(side * 0.102, 0.39 + side * 0.162 * Math.sin(phase), side * 0.162 * Math.cos(phase))
      const dy = 1.02 - shoe.position.y,
        dz = shoe.position.z + 0.18
      const mid = -Math.atan2(dz, dy),
        bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 0.84))
      thigh.rotation.x = mid - bend
      shin.position.set(side * 0.102, 1.02 - 0.42 * Math.cos(mid - bend), -0.18 - 0.42 * Math.sin(mid - bend))
      shin.rotation.x = mid + bend
    }
  })
  finish(true)
  return {
    root,
    pedal(phase: number) {
      for (const leg of legs) leg(phase)
    },
  }
}
