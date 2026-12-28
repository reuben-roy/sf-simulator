import { Group } from 'three/webgpu'
import {
  CAMERA_PRESETS,
  SOLID_INDEX as M,
  type CorridorData,
  type CorridorTree,
  type MaterialLibrary,
} from './contracts'
import {
  Batch,
  box,
  contains,
  cross,
  crosswalkOffsets,
  diff,
  frame,
  iron,
  pavementY,
  plus,
  random,
  segments,
  streetDistance,
  tube,
  unit,
  white,
  type Frame,
  type P,
  type XY,
} from './corridor-geometry'

const brass: P = [0.85, 0.66, 0.32],
  green: P = [0.12, 0.26, 0.19],
  silver: P = [0.87, 0.86, 0.8],
  red: P = [0.8, 0.082, 0.038]
const tau = Math.PI * 2
function tree(s: Batch, leaves: Batch, t: CorridorTree, c: CorridorData) {
  const { x, z, height: h, crownRadius: r, species } = t,
    rand = random(t.seed)
  const y = pavementY(c, x, z),
    base: P = [x, y + 0.09, z]
  const range = Math.hypot(x, z)
  const close = CAMERA_PRESETS.some(({ pos: [u, h, v] }) => h < 16 && Math.hypot(x - u, z - v) < 66)
  const medium = range < 200,
    palm = species === 'palm'
  const bark: P = [0.46 + rand() * 0.19, 0.39 + rand() * 0.18, 0.31 + rand() * 0.14]
  const olive: P = [0.77, 0.71, 0.32],
    ochre: P = [1, 0.48, 0.09],
    russet: P = [0.99, 0.24, 0.065]
  const tint = species === 'ficus' || palm ? olive : species === 'maple' ? russet : t.seed % 3 ? ochre : olive
  const radius = Math.min(0.235, h * 0.019)
  const clear = palm ? 0.78 * h : 2.68 + rand() * 0.77
  const trunk = plus(base, [(rand() - 0.5) * 0.25, clear, (rand() - 0.5) * 0.3])
  const bend = plus(base, [0.035, h * 0.115, -0.038])
  const sides = close ? 13 : medium ? 9 : 5
  tube(s, base, bend, radius * 1.65, radius, M.bark, bark, sides, 0.74)
  tube(s, bend, trunk, radius, radius * 0.77, M.bark, bark, sides, 0.88)
  if (close)
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + rand() * 0.4
      tube(
        s,
        plus(base, [0.49 * Math.cos(a), 0.01, 0.49 * Math.sin(a)]),
        plus(base, [0, 0.45, 0]),
        radius * 0.22,
        radius * 0.79,
        M.bark,
        bark,
        5,
        0.71,
      )
    }
  const count = palm ? 8 : 4 + (t.seed % 3)
  const crown = Math.max(1.8, h - clear - 0.6)
  const radial = (a: number, d: number, y: number): P => [Math.cos(a) * d, y, Math.sin(a) * d]
  for (let i = 0; i < count; i++) {
    const angle = (i * tau) / count + rand() * 0.59
    const height = crown * (palm ? 0.78 : 0.29 + rand() * 0.24)
    const joint = plus(trunk, radial(angle, r * (0.21 + rand() * 0.24), height))
    if (close) {
      const elbow = plus(plus(trunk, diff(joint, trunk), 0.51), radial(angle + 0.9, 0.19, 0.04))
      tube(s, trunk, elbow, radius * 0.58, radius * 0.41, M.bark, bark, 6, 0.78, angle)
      tube(s, elbow, joint, radius * 0.41, radius * 0.29, M.bark, bark, 5, 0.78, angle)
    } else tube(s, trunk, joint, radius * 0.64, radius * 0.29, M.bark, bark, 3, 0.78, angle)
    const twigs = palm ? 1 : close ? 4 : medium ? 3 : 2
    for (let j = 0; j < twigs; j++) {
      const a = angle + (j - (twigs - 1) / 2) * 0.82
      const upright = j === 1 && !palm
      const reach = r * (upright ? 0.09 : 0.4 + rand() * 0.21)
      const rise = palm ? -0.75 : (crown - height) * (upright ? 0.91 : 0.2 + rand() * 0.61)
      const tip = plus(joint, radial(a, reach, rise))
      tube(s, joint, tip, radius * 0.31, 0.026, M.bark, bark, close ? 4 : 3, 0.72, a)
      const sprays = close ? 7 : medium ? 4 : 2
      for (let k = 0; k < sprays; k++) {
        const dir = a + k * 2.4 + rand() * 0.63
        const center = plus(tip, radial(dir, (0.07 + rand() * 0.23) * r, (rand() - 0.41) * 1.28))
        if (close) tube(s, tip, center, 0.03, 0.009, M.bark, bark, 3, 0.8)
        const hue = rand() < 0.27 ? (tint === ochre ? russet : ochre) : tint
        const shade = 0.28 + rand() * 0.17
        const lit = Math.min(0.98, 0.48 + (0.45 * (center[1] - trunk[1])) / crown + rand() * 0.13)
        for (let l = 0; l < (close ? 4 : 2); l++) {
          const v = dir + l * 1.63,
            tilt = rand() * 2.75 - 1.32 + (l >= 2 ? 1.16 : 0)
          const size = 0.55 + rand() ** 1.5 * 0.4
          const roll = rand() * 1.55 - 0.775
          const across = plus(
            radial(v, (size / 2) * Math.cos(roll), 0),
            radial(v + Math.PI / 2, -Math.cos(tilt), Math.sin(tilt)),
            (size / 2) * Math.sin(roll),
          )
          const up = radial(v + Math.PI / 2, size * Math.sin(tilt), size * Math.cos(tilt))
          const top = plus(center, up)
          leaves.face(
            [plus(center, across, -1), plus(center, across), plus(top, across), plus(top, across, -1)],
            0,
            hue,
            [shade, shade, lit, lit],
          )
        }
      }
    }
  }
}
function lamp(s: Batch, f: Frame) {
  const p = (y: number) => f(0, y, 0)
  const tiers = [
    [0, 0.245],
    [0.16, 0.23],
    [0.23, 0.185],
    [0.85, 0.153],
    [0.98, 0.11],
    [1.04, 0.14],
    [1.16, 0.092],
    [4.54, 0.062],
    [4.68, 0.14],
    [4.76, 0.23],
    [4.85, 0.19],
    [5.24, 0.31],
    [5.33, 0.335],
    [5.51, 0.075],
    [5.65, 0.025],
  ]
  for (let i = 1; i < tiers.length; i++) {
    const [a, r] = tiers[i - 1],
      [b, t] = tiers[i]
    tube(s, p(a), p(b), r, t, i === 11 ? M.stoneSmooth : M.metalDark, i === 11 ? [1, 0.94, 0.75] : iron, 10)
  }
  for (const d of [-1, 1])
    for (const x of [-1, 1])
      tube(s, f(x * 0.133, 4.85, d * 0.133), f(x * 0.22, 5.24, d * 0.22), 0.018, 0.022, M.metalDark, iron, 4)
}
function signal(s: Batch, f: Frame, avenue: boolean) {
  const pole: P = [0.22, 0.24, 0.25]
  tube(s, f(0, 0, 0), f(0, 5.63, 0), 0.116, 0.079, M.metalDark, pole)
  tube(s, f(0, 5.53, 0), f(0, 5.53, 4.6), 0.09, 0.059, M.metalDark, pole)
  tube(s, f(0, 4.6, 0), f(0, 5.53, 1.47), 0.041, 0.041, M.metalDark, pole, 5)
  for (const [d, y] of [
    [4.36, 4.33],
    [0.1, 2.54],
  ]) {
    box(s, f, -0.17, y, d - 0.205, 0.34, 1.16, 0.41, M.metalDark, pole)
    for (let i = 0; i < 3; i++) {
      const h = y + 0.945 - i * 0.37
      const active = i === (avenue ? 2 : 0)
      const color: P = active ? (avenue ? [0.016, 1, 0.31] : [1, 0.015, 0.007]) : [0.06, 0.06, 0.07]
      for (const side of [-1, 1]) {
        const at = (u: number) => f(side * u, h, d)
        tube(s, at(0.17), at(0.196), 0.164, 0.146, M.metalDark, pole, 10)
        tube(s, at(0.196), at(0.208), 0.143, 0.001, active ? M.paintedWood : M.metalDark, color, 12)
        const hood = (j: number, u: number) => {
          const a = (j / 8 - 0.5) * Math.PI
          return f(
            side * (0.18 + u * (0.05 + 0.115 * Math.cos(a))),
            h + 0.167 * Math.cos(a),
            d + 0.167 * Math.sin(a),
          )
        }
        for (let j = 0; j < 8; j++) {
          const pts = [hood(j, 0), hood(j + 1, 0), hood(j + 1, 1), hood(j, 1)]
          s.face(pts, M.metalDark, pole)
          s.face(pts.reverse(), M.metalDark, pole, 0.55)
        }
      }
    }
  }
}
function streetFixture(s: Batch, f: Frame, kind: number) {
  const post = (h: number, k: number, r: number, t: number, color: P) =>
    tube(s, f(0, h, 0), f(0, k, 0), r, t, M.metalDark, color, 11)
  if (kind === 0) {
    post(0, 0.12, 0.2, 0.2, silver)
    post(0.12, 0.74, 0.14, 0.14, red)
    post(0.73, 0.8, 0.18, 0.17, silver)
    post(0.8, 0.94, 0.16, 0.045, red)
    tube(s, f(-0.26, 0.59, 0), f(0.26, 0.59, 0), 0.087, 0.087, M.metalDark, silver, 10)
    for (const sign of [-1, 1])
      tube(s, f(sign * 0.255, 0.59, 0), f(sign * 0.3, 0.59, 0), 0.103, 0.03, M.metalDark, red, 10)
  } else if (kind === 1) {
    post(0, 0.87, 0.31, 0.35, green)
    post(0.86, 0.95, 0.37, 0.37, green)
    post(0.95, 0.96, 0.37, 0.21, green)
    post(0.96, 0.69, 0.21, 0.19, iron)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      tube(
        s,
        f(0.31 * Math.cos(a), 0.07, 0.31 * Math.sin(a)),
        f(0.35 * Math.cos(a), 0.86, 0.35 * Math.sin(a)),
        0.013,
        0.013,
        M.metalDark,
        iron,
        4,
      )
    }
  } else {
    post(0, 0.1, 0.135, 0.119, iron)
    post(0.1, 0.71, 0.11, 0.105, iron)
    post(0.71, 0.755, 0.125, 0.125, iron)
    post(0.755, 0.79, 0.11, 0.11, iron)
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 10,
        b = ((i + 1) * Math.PI) / 10
      post(0.79 + 0.11 * Math.sin(a), 0.79 + 0.11 * Math.sin(b), 0.11 * Math.cos(a), 0.11 * Math.cos(b), iron)
    }
  }
}
function cafe(s: Batch, f: Frame) {
  tube(s, f(0, 0, 0), f(0, 0.78, 0), 0.061, 0.04, M.metalDark, iron)
  tube(s, f(0, 0.77, 0), f(0, 0.82, 0), 0.405, 0.405, M.paintedWood, stoneTable, 16)
  tube(s, f(0, 0.82, 0), f(0, 0.822, 0), 0.405, 0.001, M.paintedWood, stoneTable, 16)
  for (const side of [-1, 1]) {
    const x = side * 0.69
    box(s, f, x - 0.2, 0.43, -0.21, 0.4, 0.045, 0.42, M.paintedWood, brass)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        tube(
          s,
          f(x + a * 0.2, 0, b * 0.2),
          f(x + a * 0.17, a === side ? 0.91 : 0.45, b * 0.17),
          0.021,
          0.021,
          M.metalDark,
          iron,
          5,
        )
    for (const y of [0.68, 0.8]) box(s, f, x + side * 0.18, y, -0.18, 0.039, 0.08, 0.36, M.paintedWood, brass)
  }
}
const stoneTable: P = [0.84, 0.77, 0.63]
function loft(rows: P[][], side: number, color: P, material: (i: number, j: number) => Batch) {
  const normals = rows.map((row, i) =>
    row.map((_, j) => {
      const along = diff(rows[Math.min(i + 1, rows.length - 1)][j], rows[Math.max(i - 1, 0)][j])
      const across = diff(row[Math.min(j + 1, row.length - 1)], row[Math.max(j - 1, 0)])
      return unit(side > 0 ? cross(along, across) : cross(across, along))
    }),
  )
  const corners = (grid: P[][], i: number, j: number) => {
    const a = grid[i - 1],
      b = grid[i]
    const pts = [a[j - 1], b[j - 1], b[j], a[j]]
    return side > 0 ? pts : pts.reverse()
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < rows[i].length; j++)
      material(i, j).face(corners(rows, i, j), 0, color, 1, undefined, 0, corners(normals, i, j))
}
function vehicle(paint: Batch, glass: Batch, rubber: Batch, metal: Batch, ground: Frame, seed: number) {
  const paints: P[] = [
    [0.57, 0.59, 0.61],
    [0.035, 0.073, 0.138],
    [0.078, 0.085, 0.089],
    [0.91, 0.9, 0.82],
    [0.26, 0.043, 0.057],
    [0.145, 0.19, 0.115],
    [0.32, 0.345, 0.36],
  ]
  // Length, roof height, rear glass foot, rear roof edge, windscreen header and cowl.
  const [length, roof, tail, rear, header, cowl] = [
    [1.06, 1.43, -1.69, -0.94, 0.22, 1.18],
    [0.9, 1.51, -2.05, -1.65, 0.25, 1.13],
    [1.04, 1.74, -2.08, -1.67, 0.4, 1.27],
    [1.12, 2.03, -2.14, -1.98, 0.52, 1.42],
  ][seed % 8 === 7 ? 3 : seed % 3]
  const van = seed % 8 === 7
  const color = paints[van ? (seed % 3 === 0 ? 0 : 3) : seed % paints.length]
  const f: Frame = (u, h, d) => ground(u * length, h, d)
  const stations = [
    [-2.24, 0.73, 0.75],
    [-2.12, 0.848, 0.87],
    [-1.805, 0.903, 0.915],
    [-1.69, 0.92, 0.935],
    [-1.53, 0.93, 0.95],
    [-1.38, 0.93, 0.957],
    [-1.21, 0.93, 0.973],
    [-1.06, 0.925, 0.982],
    [-0.95, 0.923, 0.987],
    [-0.45, 0.92, 0.984],
    [0.26, 0.92, 0.976],
    [0.95, 0.92, 0.938],
    [1.06, 0.922, 0.927],
    [1.21, 0.931, 0.911],
    [1.38, 0.932, 0.892],
    [1.53, 0.93, 0.878],
    [1.69, 0.921, 0.864],
    [1.805, 0.906, 0.846],
    [2.095, 0.835, 0.802],
    [2.23, 0.732, 0.69],
  ]
  for (const side of [-1, 1]) {
    const body = stations.map(([u, w, h]) => {
      const q = Math.abs(Math.abs(u) - 1.38),
        bottom = q < 0.417 ? 0.328 + Math.sqrt(0.417 ** 2 - q * q) : 0.178
      return [
        f(u, bottom, side * (w - 0.045)),
        f(u, Math.max(bottom + 0.03, h - 0.12), side * w),
        f(u, h - 0.038, side * (w - 0.042)),
        f(u, h, side * (w - 0.17)),
        f(u, h + 0.028, 0),
      ]
    })
    loft(body, side, color, () => paint)
    for (const wheel of [-1.38, 1.38]) {
      const axle = (d: number) => ground(wheel * length, 0.337, side * d)
      const ring = (batch: Batch, r: number, d: number, t: number, e: number, tint: P) =>
        tube(batch, axle(d), axle(e), r, t, M.metalDark, tint, 16)
      ring(rubber, 0.29, 0.64, 0.333, 0.69, iron)
      ring(rubber, 0.333, 0.69, 0.333, 0.866, iron)
      ring(rubber, 0.333, 0.866, 0.289, 0.91, iron)
      ring(rubber, 0.289, 0.91, 0.191, 0.919, iron)
      ring(paint, 0.191, 0.904, 0.153, 0.912, silver)
      ring(rubber, 0.154, 0.89, 0.001, 0.9, iron)
      ring(paint, 0.072, 0.904, 0.001, 0.917, silver)
      for (let j = 0; j < 6; j++) {
        const theta = (j * tau) / 6,
          pt = (r: number, t: number) =>
            ground(wheel * length + r * Math.cos(theta + t), 0.337 + r * Math.sin(theta + t), side * 0.909)
        const pts = [pt(0.038, -0.33), pt(0.175, -0.155), pt(0.175, 0.155), pt(0.038, 0.33)]
        paint.face(side === 1 ? pts : pts.reverse(), 0, silver)
      }
      const arch = (i: number, r: number, d: number) =>
        f(wheel + r * Math.cos((i * Math.PI) / 12), 0.33 + r * Math.sin((i * Math.PI) / 12), side * d)
      for (let i = 0; i < 12; i++) {
        const pts = [
          arch(i, 0.419, 0.88),
          arch(i + 1, 0.419, 0.88),
          arch(i + 1, 0.395, 0.66),
          arch(i, 0.395, 0.66),
        ]
        rubber.face(side === 1 ? pts : pts.reverse(), 0)
      }
    }
    const surface = (batch: Batch, pts: P[]) => batch.face(side === 1 ? pts : pts.reverse(), 0, color)
    // The shoulder, drip rail and roof share the same stations, including the A and C pillars.
    const cabin = [0, 0.085, 0.26, 0.48, 0.525, 0.76, 0.94, 1].map((t) => {
      const bow = 4 * t * (1 - t)
      const bottom = tail + (cowl - tail) * t,
        top = rear + (header - rear) * t
      const sill = 0.935 + bow * 0.063 - 0.043 * t,
        y = roof - 0.11 + bow * 0.1
      const w = 0.75 + bow * 0.065,
        cap = (van ? 0.735 : 0.644) + bow * 0.03
      return [
        f(bottom, sill - 0.15, side * (w + 0.022)),
        f(bottom, sill, side * w),
        f(bottom, sill + 0.029, side * (w - 0.026)),
        f(top, y - 0.056, side * (cap - 0.018)),
        f(top, y, side * cap),
        f(top, y + 0.049, side * (cap - 0.108)),
        f(top, y + 0.083, 0),
      ]
    })
    loft(cabin, side, color, (i, row) => {
      const window = i !== 1 && i !== 4 && i !== 7 && (!van || i > 4)
      return row === 3 && window ? glass : paint
    })
    for (const front of [false, true]) {
      const edge = front ? cabin.at(-1)! : cabin[0]
      const sign = front ? 1 : -1,
        u = front ? cowl : tail,
        v = front ? header : rear
      const across = (q: number) => {
        if (Math.abs(q) === 1) {
          if (q === 1) return edge
          const axis = diff(ground(0, 0, 1), ground(0, 0, 0)),
            center = ground(0, 0, 0)
          return edge.map((p) =>
            plus(p, axis, -2 * ((p[0] - center[0]) * axis[0] + (p[2] - center[2]) * axis[2])),
          )
        }
        const bow = 1 - q * q
        const lower = u + sign * 0.085 * bow,
          upper = v + sign * 0.07 * bow
        const w = side * q
        return [
          f(lower, 0.75, w * 0.77),
          f(lower, front ? 0.922 : 0.967, w * 0.75),
          f(lower, front ? 0.949 : 0.994, w * 0.724),
          f(upper, roof - 0.166 + bow * 0.085, w * (van ? 0.717 : 0.626)),
          f(upper, roof - 0.11 + bow * 0.085, w * (van ? 0.735 : 0.644)),
          q === 0 ? edge[6] : edge[5],
        ]
      }
      const windshield = [1, 0.84, 0.42, 0, -0.42, -0.84, -1].map(across)
      if (side === 1) {
        loft(
          windshield.map((row) => row.slice(0, 5)),
          sign,
          color,
          (_, row) => (row === 3 && !(van && !front) ? glass : paint),
        )
      }
      for (let i = 1; i < 4; i++) {
        const a = windshield[i - 1],
          b = windshield[i]
        const cap = [a[4], b[4], b[5]]
        if (i === 3) cap.push(a[5])
        surface(paint, front ? cap : cap.reverse())
      }
    }
    const mirror = cowl - 0.32
    box(rubber, f, mirror, 0.98, side * 0.871 - 0.095, 0.089, 0.064, 0.19, 0)
    tube(
      paint,
      f(mirror, 1.045, side * 0.884),
      f(mirror - 0.058, 1.067, side * 1.055),
      0.084,
      0.068,
      0,
      color,
      8,
    )
    tube(
      glass,
      f(mirror - 0.058, 1.067, side * 1.055),
      f(mirror - 0.062, 1.067, side * 1.065),
      0.068,
      0.001,
      0,
      white,
      8,
    )
    for (const u of [-0.93, 0.025])
      box(metal, f, u, 0.844, side * 0.916 - 0.018, 0.18, 0.039, 0.036, M.metalDark, silver)
  }
  box(rubber, f, -1.98, 0.115, -0.725, 3.96, 0.18, 1.45, 0, iron)
  for (const end of [-1, 1]) {
    const front = end > 0
    const profile = [-1, -0.78, -0.48, 0, 0.48, 0.78, 1].map((q) => {
      const u = 2.23 + 0.074 * (1 - q * q),
        d = q * 0.732
      return [
        f(end * (u - 0.055), 0.17, d),
        f(end * u, 0.235, d),
        f(end * (u + 0.016), 0.32, d),
        f(end * (u - 0.014), 0.47 + Math.abs(q) * 0.065, d),
        f(end * (u - 0.027), 0.576 + Math.abs(q) * 0.079, d),
        f(end * 2.23, (front ? 0.69 : 0.75) + 0.028 * (1 - Math.abs(q)), d),
      ]
    })
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        b = profile[i]
      for (let k = 1; k < a.length; k++) {
        const pts = [a[k - 1], b[k - 1], b[k], a[k]]
        const lamp = k === 4 && (i <= 2 || i >= 5),
          grille = (i === 3 || i === 4) && (k === 3 || (k === 4 && front))
        const batch = lamp ? metal : grille || k === 1 ? rubber : paint
        batch.face(
          front ? pts.reverse() : pts,
          lamp ? M.stoneSmooth : 0,
          lamp ? (front ? white : red) : color,
        )
      }
    }
    if (front)
      for (const y of [0.348, 0.415, 0.482])
        box(metal, f, 2.304, y, -0.325, 0.012, 0.012, 0.65, M.metalDark, silver)
    box(metal, f, front ? 2.322 : -2.336, 0.348, -0.168, 0.014, 0.133, 0.336, M.stoneSmooth, silver)
  }
}
export function buildStreetDressing(c: CorridorData, m: MaterialLibrary): Group {
  const g = new Group(),
    s = new Batch(),
    leaves = new Batch(true),
    paint = new Batch(),
    rubber = new Batch(),
    glass = new Batch(true),
    detail = new Batch(),
    distantLeaves = new Batch(true)
  const roads = segments(c),
    rand = random(707)
  const occupied: XY[] = c.trees.map((t) => [t.x, t.z])
  const reserve = (x: number, z: number, r: number) => {
    if (
      occupied.some(([a, b]) => Math.hypot(a - x, b - z) < r) ||
      CAMERA_PRESETS.some(({ pos: [a, h, b] }) => h < 12 && Math.hypot(a - x, b - z) < 11) ||
      roads.some((s) => streetDistance(s, x, z) < 0.48) ||
      c.buildings.some((b) => contains(b.ring, x, z))
    )
      return false
    occupied.push([x, z])
    return true
  }
  for (const t of c.trees) {
    const near = Math.hypot(t.x, t.z) < 200
    tree(near ? s : detail, near ? leaves : distantLeaves, t, c)
  }
  const candidates: { x: number; z: number; ux: number; uz: number; name: string; rank: number }[] = []
  for (const road of roads) {
    const { name, major, len, at, ux, uz, half } = road
    if (!major) continue
    for (const side of [-1, 1]) {
      const [begin, end] = crosswalkOffsets(road, roads)
      if (/^(Columbus Ave|Jackson St|Pacific Ave|Montgomery St)$/.test(name)) {
        for (let t = begin + 4.4; t < len - end - 4.1; t += 6.6) {
          const [x, z] = at(t, side * (half - 1.26))
          if (
            roads.some((s) => s.name !== name && streetDistance(s, x, z) < 6.45) ||
            CAMERA_PRESETS.some(({ pos: [a, h, b] }) => h < 4 && Math.hypot(a - x, b - z) < 12)
          )
            continue
          candidates.push({ x, z, ux: ux * side, uz: uz * side, name, rank: Math.hypot(x, z) + rand() * 135 })
        }
      }
      for (const offset of [begin ? begin + 1.65 : -1, end ? len - end - 1.65 : -1]) {
        if (offset < 0 || offset > len) continue
        const [x, z] = at(offset, side * (half + 0.62))
        const [a, , b] = CAMERA_PRESETS[2].pos
        if (Math.hypot(x, z) < 180 && Math.hypot(x - a, z - b) > 20 && reserve(x, z, 1.54))
          streetFixture(detail, frame(x, pavementY(c, x, z) + 0.16, z), 2)
      }
      for (let t = 6; t < len - 2; t += 10 + rand() * 5) {
        const [x, z] = at(t, side * (half + 0.9))
        if (Math.hypot(x, z) > 250 || !reserve(x, z, 1.61)) continue
        const f = frame(x, pavementY(c, x, z) + 0.162, z, ux * side, uz * side)
        if (rand() < 0.38) {
          const obscuresView = CAMERA_PRESETS.some(({ pos: [a, h, b], target: [u, , v] }) => {
            const distance = Math.hypot(x - a, z - b)
            const facing = (x - a) * (u - a) + (z - b) * (v - b)
            return h < 3 && distance < 16 && facing > 0.99 * distance * Math.hypot(u - a, v - b)
          })
          if (!obscuresView) lamp(s, f)
        } else streetFixture(detail, f, Math.floor(rand() * 2))
      }
      if (road.start) {
        const crossing = roads.find((s) => s.name !== name && s.major && streetDistance(s, ...road.a) < 0)
        if (crossing) {
          const [x, z] = at(
            (crossing.half + 1.2) / Math.max(0.5, Math.abs(ux * crossing.uz - uz * crossing.ux)),
            side * (half + 0.97),
          )
          if (Math.hypot(x, z) < 236 && reserve(x, z, 1.47))
            signal(
              s,
              frame(x, pavementY(c, x, z) + 0.165, z, -ux * side, -uz * side),
              name === 'Columbus Ave',
            )
        }
      }
    }
  }
  const cars: XY[] = [],
    byStreet: Record<string, number> = {}
  for (const { x, z, ux, uz, name } of candidates.sort((a, b) => a.rank - b.rank)) {
    if (cars.length >= 52) break
    if ((byStreet[name] ?? 0) >= 16 || cars.some(([a, b]) => Math.hypot(a - x, b - z) < 5.18)) continue
    const y = pavementY(c, x, z) + 0.023
    const slope = (pavementY(c, x + ux, z + uz) - pavementY(c, x - ux, z - uz)) / 2
    const bank = (pavementY(c, x - uz, z + ux) - pavementY(c, x + uz, z - ux)) / 2
    const flat = frame(x, y, z, ux, uz)
    vehicle(paint, glass, rubber, s, (u, h, d) => flat(u, h + u * slope + d * bank, d), cars.length)
    cars.push([x, z])
    byStreet[name] = (byStreet[name] ?? 0) + 1
  }
  let tables = 0
  for (const b of c.buildings) {
    if (!b.hasStorefront || Math.hypot(b.x, b.z) > 140 || tables >= 12) continue
    for (let i = 0; i < b.ring.length; i++) {
      const [x, z] = b.ring[i],
        [a, e] = b.ring[(i + b.ring.length - 1) % b.ring.length],
        w = Math.hypot(a - x, e - z)
      if (w < 7) continue
      const ux = (a - x) / w,
        uz = (e - z) / w,
        [u, , v] = frame(x, 0, z, ux, uz)(w * 0.64, 0, 1.03)
      if (!roads.some((r) => r.major && streetDistance(r, u, v) < 3.7) || !reserve(u, v, 1.67)) continue
      cafe(detail, frame(u, pavementY(c, u, v) + 0.17, v, ux, uz))
      tables++
      break
    }
  }
  g.userData = { cars: cars.length, byStreet, tables, trees: c.trees.length }
  s.mesh(g, m.solid, 'Street trees, lamps, signals and car trim')
  leaves.mesh(g, m.leaf, 'Leaf sprays')
  detail.mesh(g, m.solid, 'Sidewalk furnishings and distant branches', false)
  distantLeaves.mesh(g, m.leaf, 'Distant leaf sprays', false)
  paint.mesh(g, m.carPaint, 'Parked cars')
  glass.mesh(g, m.carGlass, 'Automotive glass')
  rubber.mesh(g, m.carRubber, 'Tires and wheel arches')
  return g
}
