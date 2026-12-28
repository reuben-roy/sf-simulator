import { Group, ShapeUtils, Vector2 } from 'three/webgpu'
import {
  sampleTerrainY,
  SOLID_INDEX as M,
  type CorridorBuilding,
  type CorridorData,
  type MaterialLibrary,
} from './contracts'
import {
  Batch,
  box,
  contains,
  frame,
  iron,
  pavementY,
  random,
  segments,
  streetDistance,
  tube,
  white,
  type District,
  type Frame,
  type P,
  type Segment,
  type XY,
} from './corridor-geometry'

const pane: P = [0.68, 0.75, 0.78],
  stone: P = [0.91, 0.87, 0.79]
function panel(
  batch: Batch,
  f: Frame,
  l: number,
  r: number,
  b: number,
  t: number,
  d: number,
  mat: number,
  color: P,
  ao: number | number[] = 1,
) {
  if (r - l < 0.001 || t - b < 0.001) return
  batch.face(
    [f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d)],
    mat,
    color,
    ao,
    mat === 0
      ? undefined
      : [
          [l, b],
          [r, b],
          [r, t],
          [l, t],
        ],
  )
}
function ledge(
  s: Batch,
  f: Frame,
  l: number,
  r: number,
  y: number,
  h: number,
  d: number,
  m: number,
  tint: P,
  ao = 1,
) {
  const [x, , z] = f(0, 0, 0)
  if (Math.hypot(x, z) < 124 || h > 0.25) {
    box(s, f, l, y, -0.005, r - l, h, d + 0.005, m, tint, ao, true)
    return
  }
  panel(s, f, l, r, y, y + h, d, m, tint, ao)
  s.face([f(l, y + h, d), f(r, y + h, d), f(r, y + h, 0), f(l, y + h, 0)], m, tint, ao)
  s.face([f(l, y, 0), f(r, y, 0), f(r, y, d), f(l, y, d)], m, tint, 0.48)
}
const cream: P = [0.98, 0.91, 0.76]
function shopInterior(
  s: Batch,
  lights: Batch,
  f: Frame,
  l: number,
  r: number,
  b: number,
  t: number,
  z: number,
  door: boolean,
) {
  const back = z - 2.6,
    w = r - l
  const tungsten: P = [0.95, 0.8, 0.56],
    oak: P = [0.62, 0.32, 0.14]
  panel(s, f, l, r, b, t, back, M.paintedWood, tungsten, 0.95)
  s.face([f(l, b, z), f(l, b, back), f(l, t, back), f(l, t, z)], M.stucco, tungsten, 0.95)
  s.face([f(r, b, back), f(r, b, z), f(r, t, z), f(r, t, back)], M.stucco, tungsten, 0.95)
  s.face([f(l, b, z), f(r, b, z), f(r, b, back), f(l, b, back)], M.paintedWood, oak, 0.87)
  s.face([f(l, t, back), f(r, t, back), f(r, t, z), f(l, t, z)], M.stoneSmooth, tungsten, 0.95)
  box(s, f, l, t - 0.16, z - 0.49, w, 0.16, 0.24, M.paintedWood, tungsten, 0.95, true)
  panel(lights, f, l + 0.055, r - 0.055, t - 0.13, t - 0.045, z - 0.245, 0, tungsten, 0.95)
  if (door) {
    panel(s, f, l + 0.14, r - 0.14, b, t - 0.23, back + 0.02, M.paintedWood, oak, 0.78)
    return
  }
  const h = Math.min(t - b, 2.8)
  for (const u of [l + w * 0.28, l + w * 0.72]) {
    const y = t - h * 0.31
    box(s, f, u - 0.01, y, z - 0.82, 0.02, t - y, 0.02, M.metalDark, iron)
    box(lights, f, u - 0.092, y - 0.07, z - 0.91, 0.184, 0.145, 0.18, 0, tungsten, 0.95, true)
  }
  for (const y of [0.31, 0.53, 0.75]) {
    panel(lights, f, l + 0.07, r - 0.07, b + h * y, b + h * y + 0.018, back + 0.32, 0, tungsten, 0.95)
    for (const u of [l, r - 0.235])
      box(s, f, u, b + h * y, back + 0.32, 0.235, 0.06, 1.4, M.paintedWood, oak, 0.88, true)
    box(s, f, l + 0.06, b + h * y, back, w - 0.12, 0.065, 0.31, M.paintedWood, oak, 0.91, true)
    for (let j = 0; j < 4; j++) {
      const u = l + w * (0.09 + 0.21 * j)
      panel(
        s,
        f,
        u,
        u + w * 0.115,
        b + h * y + 0.065,
        b + h * (y + 0.16 - (j % 2) * 0.04),
        back + 0.24,
        M.paintedWood,
        [oak, tungsten, [0.39, 0.29, 0.19] as P][j % 3],
        0.95,
      )
    }
  }
  box(s, f, l + w * 0.13, b, z - 1.28, w * 0.74, h * 0.26, 0.54, M.paintedWood, oak, 0.88, true)
  box(s, f, l + w * 0.1, b + h * 0.26, z - 1.33, w * 0.8, 0.082, 0.65, M.stoneSmooth, tungsten, 0.95, true)
}
function opening(
  s: Batch,
  glass: Batch,
  f: Frame,
  l: number,
  r: number,
  b: number,
  t: number,
  depth: number,
  trim: P,
  warmth: number,
  detail: boolean,
  store = false,
  wood = false,
) {
  const z = -depth
  const a = f(l, b, 0),
    e = f(l, t, 0),
    c = f(r, t, 0),
    d = f(r, b, 0)
  const A = f(l, b, z),
    E = f(l, t, z),
    C = f(r, t, z),
    D = f(r, b, z)
  s.face([a, A, E, e], M.stoneSmooth, trim, [0.81, 0.47, 0.35, 0.63])
  s.face([D, d, c, C], M.stoneSmooth, trim, [0.47, 0.81, 0.63, 0.35])
  s.face([E, C, c, e], M.stoneSmooth, trim, 0.38)
  s.face([a, d, D, A], M.granite, trim, [0.96, 0.96, 0.55, 0.55])
  if (!store || warmth < 0.65) panel(s, f, l, r, b, t, z - 0.045, M.paintedWood, [0.25, 0.19, 0.14], 0.55)
  glass.face([A, D, C, E], 0, pane, warmth)
  const mid = (l + r) / 2,
    v = b + (t - b) * (store ? 0.75 : 0.48)
  const material = wood ? M.paintedWood : M.metalDark,
    paint = wood ? cream : iron
  const sash = (a: number, d: number, y: number, h: number, offset: number) =>
    panel(s, f, a, d, y, h, z + offset, material, paint, 0.92)
  const bar = wood ? 0.014 : 0.023
  sash(mid - bar, mid + bar, b, t, 0.025)
  sash(l, r, v - 0.022, v + 0.022, 0.034)
  if (detail || wood) {
    for (const u of [l, r - 0.046]) sash(u, u + 0.046, b, t, 0.045)
    if (wood) {
      sash(l, r, b, b + 0.046, 0.043)
      sash(l, r, t - 0.046, t, 0.043)
    }
    if ((wood && detail && r - l > 1.6 && warmth > 0.24) || (store && r - l > 3.25))
      for (const u of [(mid + l) / 2, (mid + r) / 2]) sash(u - bar, u + bar, b, t, 0.025)
  }
  if (!store) {
    ledge(s, f, l - 0.105, r + 0.105, b - 0.126, 0.126, 0.1, M.granite, trim)
    ledge(s, f, l - 0.135, r + 0.135, t, 0.176, 0.12, M.stoneSmooth, trim)
  }
}
function bayWindow(
  s: Batch,
  detail: Batch,
  glass: Batch,
  f: Frame,
  l: number,
  r: number,
  y: number,
  top: number,
  b: CorridorBuilding,
  warm: number,
) {
  const inset = Math.min(0.7, (r - l) * 0.23),
    depth = b.style === 'flatiron' ? 0.65 : 0.98,
    points: XY[] = [
      [l, 0],
      [l + inset, depth],
      [r - inset, depth],
      [r, 0],
    ]
  for (let i = 0; i < 3; i++) {
    const [u, d] = points[i],
      [v, e] = points[i + 1],
      w = Math.hypot(v - u, e - d)
    const at: Frame = (t, h, k) =>
      f(u + ((v - u) * t - (e - d) * k) / w, h, d + ((e - d) * t + (v - u) * k) / w)
    const trim = b.style === 'flatiron' ? b.trimColor : cream
    panel(s, at, 0, w, y, y + 0.61, 0, b.matLayer, b.wallColor)
    panel(s, at, 0, w, top - 0.45, top, 0, b.matLayer, b.wallColor, [0.86, 0.86, 0.52, 0.52])
    for (const x of [0, w - 0.115]) panel(s, at, x, x + 0.115, y + 0.61, top - 0.45, 0, M.paintedWood, trim)
    opening(detail, glass, at, 0.115, w - 0.115, y + 0.61, top - 0.45, 0.16, trim, warm, false, false, true)
    panel(detail, at, 0.08, w - 0.08, y + 0.08, y + 0.43, 0.012, M.paintedWood, trim, 0.9)
    panel(detail, at, 0.13, w - 0.13, y + 0.13, y + 0.38, 0.022, M.paintedWood, b.wallColor, 0.82)
    ledge(s, at, 0, w, top - 0.16, 0.16, 0.09, M.paintedWood, trim)
  }
  const cap = (h: number) => points.map(([u, d]) => f(u, h, d))
  s.face(cap(top), M.roofTar, b.roofColor)
  s.face(cap(y).reverse(), M.paintedWood, b.trimColor, 0.43)
}
function escape(s: Batch, f: Frame, center: number, base: number, rise: number, floors: number) {
  const rail = (a: P, b: P, r = 0.028) => tube(s, a, b, r, r, M.metalDark, iron, 4)
  for (let j = 1; j < floors; j++) {
    const y = base + (j - 1) * rise + 0.36,
      l = center - 1.62,
      r = center + 1.62
    box(s, f, l, y, -0.02, r - l, 0.095, 1.18, M.metalDark, iron)
    for (const d of [0.04, 1.12]) rail(f(l, y + 0.98, d), f(r, y + 0.98, d), 0.042)
    for (let i = 0; i <= 15; i++) {
      const x = l + (i * (r - l)) / 15
      rail(f(x, y, 1.12), f(x, y + 0.98, 1.12), 0.018)
    }
    for (const u of [l, r]) {
      rail(f(u, y + 0.98, 0), f(u, y + 0.98, 1.12))
      rail(f(u, y - 0.65, 0), f(u, y, 1.04), 0.045)
    }
    if (j === floors - 1) continue
    const x = j % 2 ? l + 0.18 : r - 0.18,
      dx = j % 2 ? 2.85 : -2.85
    for (const d of [0.31, 0.9]) rail(f(x, y, d), f(x + dx, y + rise, d), 0.046)
    for (let i = 1; i < 13; i++)
      rail(
        f(x + (dx * i) / 13, y + (rise * i) / 13, 0.31),
        f(x + (dx * i) / 13, y + (rise * i) / 13, 0.9),
        0.037,
      )
  }
}
class Signs {
  readonly batch = new Batch(true)
  readonly lights = new Batch(true)
  private rows = new Map<string, number>()
  private canvas = typeof document === 'undefined' ? null : document.createElement('canvas')
  constructor() {
    if (this.canvas) {
      this.canvas.width = 2048
      this.canvas.height = 4096
    }
  }
  add(f: Frame, u: number, y: number, width: number, name: string) {
    const row = this.rows.get(name) ?? this.rows.size
    if (!this.rows.has(name)) {
      this.rows.set(name, row)
      const ctx = this.canvas?.getContext('2d')
      if (ctx) {
        const x = (row % 2) * 1024,
          v = Math.floor(row / 2) * 256
        ctx.fillStyle = ['#203830', '#302c28', '#532c30', '#243039'][row % 4]
        ctx.fillRect(x, v, 1024, 256)
        ctx.strokeStyle = '#bb9e6b'
        ctx.lineWidth = 3
        ctx.strokeRect(x + 15, v + 20, 994, 216)
        ctx.fillStyle = '#fff2d5'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = row % 3 ? 'bold 96px Georgia, serif' : '600 82px Arial, sans-serif'
        ctx.fillText(name, x + 512, v + 131, 945)
      }
    }
    const l = (row % 2) * 0.5 + 0.002,
      r = l + 0.496,
      t = 1 - Math.floor(row / 2) / 16 - 0.001,
      b = t - 1 / 16 + 0.002
    this.batch.face(
      [f(u, y, 0.195), f(u + width, y, 0.195), f(u + width, y + 0.61, 0.195), f(u, y + 0.61, 0.195)],
      0,
      white,
      1,
      [
        [l, b],
        [r, b],
        [r, t],
        [l, t],
      ],
    )
  }
  finish(g: Group, m: MaterialLibrary) {
    if (!this.canvas) return
    this.batch.mesh(g, m.signMaterial(this.canvas, 0.045), 'Painted shop lettering', false)
    const swatch = document.createElement('canvas')
    swatch.width = swatch.height = 1
    const ctx = swatch.getContext('2d')!
    ctx.fillStyle = '#ffbf73'
    ctx.fillRect(0, 0, 1, 1)
    this.lights.mesh(g, m.signMaterial(swatch, 1.7), 'Tungsten shop lights', false)
  }
}
function shop(
  s: Batch,
  detail: Batch,
  glass: Batch,
  signs: Signs,
  f: Frame,
  w: number,
  base: number,
  top: number,
  b: CorridorBuilding,
  main: boolean,
) {
  const door = Math.min(1.65, w * 0.32)
  const fabrics: P[] = [
    [0.035, 0.27, 0.13],
    [0.42, 0.043, 0.073],
    [0.046, 0.115, 0.26],
    [0.69, 0.184, 0.073],
  ]
  const fabric = (b.seed >>> 8) % 4,
    m = fabrics[fabric]
  const [x, , z] = f(w / 2, 0, 0)
  const interior = Math.min(Math.hypot(x, z) - w / 2, Math.hypot(b.x, b.z)) < 180
  const count = Math.max(1, Math.ceil((w - door) / 5.25))
  for (let i = 0; i <= count; i++) {
    const l = i === 0 ? 0.11 : door + ((i - 1) * (w - door)) / count + 0.11,
      r = (i === 0 ? door : door + (i * (w - door)) / count) - 0.11
    const sill = base + (i === 0 ? 0.055 : 0.38)
    panel(s, f, l, r, base, sill, 0, M.paintedWood, m, 0.58)
    opening(detail, glass, f, l, r, sill, top - 1.02, 0.35, cream, 0.85, true, true)
    if (interior) shopInterior(detail, signs.lights, f, l, r, sill, top - 1.02, -0.35, i === 0)
    else panel(detail, f, l, r, sill, top - 1.02, -0.9, M.paintedWood, stone, 0.52)
    panel(s, f, l - 0.11, l, base, top - 1.02, 0, M.metalDark, m, 0.86)
    panel(s, f, r, r + 0.11, base, top - 1.02, 0, M.metalDark, m, 0.86)
    if (i === 0) box(detail, f, l + 0.17, base + 0.82, -0.28, 0.032, 0.48, 0.075, M.metalDark, stone)
    if (i > 0 && w > 5 && top - base > 3.2) {
      const y = top - 0.94,
        end = Math.max(base + 2.08, y - 0.59),
        depth = 1.48
      const stripes = fabric % 2 === 0 && interior ? 2 * Math.floor((r - l) / 0.57) + 1 : 1
      for (let j = 0; j < stripes; j++) {
        const u = l + ((r - l) * j) / stripes,
          v = l + ((r - l) * (j + 1)) / stripes,
          tint = j % 2 ? cream : m
        const roof = [f(u, end, depth), f(v, end, depth), f(v, y, 0.04), f(u, y, 0.04)]
        s.face(roof, M.fabricAwning, tint, [1, 1, 0.53, 0.53])
        s.face([...roof].reverse(), M.fabricAwning, tint, 0.39)
        panel(s, f, u, v, end - 0.24, end, depth, M.fabricAwning, tint)
      }
      s.face([f(l, y, 0.04), f(l, end, 0.04), f(l, end, depth)], M.fabricAwning, m, 0.66)
      s.face([f(r, y, 0.04), f(r, end, depth), f(r, end, 0.04)], M.fabricAwning, m, 0.66)
    }
  }
  panel(s, f, 0, w, top - 1.02, top, 0, M.paintedWood, m, 0.74)
  ledge(s, f, 0.03, w - 0.03, top - 0.87, 0.7, 0.18, M.paintedWood, m)
  if ((main || w > 10) && b.storeName) {
    const width = Math.min(w - 0.32, 0.37 * b.storeName.length + 1.1)
    signs.add(f, (w - width) / 2, top - 0.83, width, b.storeName)
  }
}
function cupola(s: Batch, b: CorridorBuilding, y: number) {
  const at = (h: number): P => [b.x - 3.4, y + h, b.z - 5.4]
  const tiers = [
    [0, 2.5],
    [0.25, 2.75],
    [0.55, 2.52],
    [2, 2.52],
    [2.15, 2.72],
    [2.4, 2.59],
    [3.15, 2.22],
    [3.65, 1.6],
    [4, 0.82],
    [4.38, 0.26],
    [5.8, 0.06],
  ]
  for (let i = 1; i < tiers.length; i++) {
    const [a, r] = tiers[i - 1],
      [h, t] = tiers[i]
    tube(s, at(a), at(h), r, t, M.metalDark, i === 3 ? iron : b.wallColor, 24)
  }
  for (let i = 0; i < 16; i++) {
    const p = (h: number, r: number): P => [
      at(h)[0] + Math.sin((i * Math.PI) / 8) * r,
      y + h,
      at(h)[2] + Math.cos((i * Math.PI) / 8) * r,
    ]
    tube(s, p(0.48, 2.52), p(2.12, 2.52), 0.12, 0.12, M.metalDark, b.trimColor, 6)
  }
}
function pyramid(s: Batch, glass: Batch, b: CorridorBuilding) {
  const at = frame(b.x, b.groundY, b.z, Math.cos(0.16), -Math.sin(0.16))
  const quartz: P = [0.99, 0.977, 0.94]
  const width = (y: number) => 26.6 - y * 0.101
  for (let j = 0; j < 4; j++) {
    const angle = (Math.PI * j) / 2,
      ux = Math.cos(angle),
      uz = Math.sin(angle)
    const f: Frame = (u, h, d) => at(u * ux - d * uz, h, u * uz + d * ux)
    for (let i = -3; i <= 3; i++) {
      for (const dx of [-3.4, 3.4])
        tube(s, f(i * 7, -1, 24), f(i * 7 + dx, 11, 25.45), 0.75, 0.51, M.concrete, quartz, 6)
    }
    panel(glass, f, -20, 20, -2, 11, 20, 0, pane, 0.31)
    for (let i = 0; i < 48; i++) {
      const y = 11 + i * 3.96,
        h = y + 3.96,
        a = width(y),
        e = width(h)
      const tier = (k: number, r: number, z: number) => [f(-r, k, z), f(r, k, z)]
      const band = (batch: Batch, lower: P[], upper: P[], layer: number, t: P, ao: number) =>
        batch.face([lower[0], lower[1], upper[1], upper[0]], layer, t, ao)
      const base = tier(y, a, a),
        sill = tier(y + 1.32, a - 0.13, a - 0.13),
        lip = tier(y + 1.32, a - 0.42, a - 0.44),
        head = tier(h, e, e),
        back = tier(h, e - 0.28, e - 0.31)
      band(s, base, sill, M.concrete, quartz, 0.97)
      band(s, sill, lip, M.concrete, quartz, 0.84)
      band(glass, lip, back, 0, pane, 0.27)
      band(s, back, head, M.concrete, stone, 0.39)
      const count = Math.round((2 * a) / 1.67)
      for (let n = 0; n <= count; n++) {
        const t = (2 * n) / count - 1,
          u = t * (a - 0.24),
          v = t * (e - 0.12)
        s.face(
          [
            f(u - 0.19, y + 1.32, a - 0.13),
            f(u + 0.19, y + 1.32, a - 0.13),
            f(v + 0.19, h, e),
            f(v - 0.19, h, e),
          ],
          M.concrete,
          quartz,
        )
        for (const side of [-1, 1]) {
          const p = [
            f(u + side * 0.19, y + 1.32, a - 0.13),
            f(u + side * 0.19, y + 1.32, a - 0.47),
            f(v + side * 0.19, h, e - 0.35),
            f(v + side * 0.19, h, e),
          ]
          s.face(side < 0 ? p.reverse() : p, M.concrete, quartz, 0.55)
        }
      }
    }
    const y = 11 + 48 * 3.96,
      a = width(y)
    s.face([f(-a, y, a), f(a, y, a), f(0.19, 259.5, 0.19), f(-0.19, 259.5, 0.19)], M.stoneSmooth, white)
    for (let i = 0; i < 13; i++) {
      const u = (i - 6) / 6
      tube(s, f(u * a, y, a), f(0.19 * u, 259.5, 0.19), 0.068, 0.021, M.metalDark, white, 4)
    }
    if (j % 2 === 0) {
      box(s, f, -4.5, 91, 5, 9, 120, 10, M.concrete, quartz)
      for (let h = 103; h < 210; h += 3.96)
        panel(s, f, -3.8, 3.8, h, h + 0.27, 15.012, M.metalDark, stone, 0.52)
      box(s, f, -4.75, 210, 5, 9.5, 1.5, 10.3, M.stoneSmooth, white)
    }
  }
  tube(s, at(0, 258, 0), at(0, 260, 0), 0.4, 0.1, M.metalDark, white)
}
function facade(
  c: CorridorData,
  b: CorridorBuilding,
  roads: Segment[],
  s: Batch,
  detail: Batch,
  glass: Batch,
  signs: Signs,
) {
  const { ring, trimColor: trim, style } = b
  const tower = style === 'tower',
    curtain = tower && b.seed % 3 === 0,
    sandstone = tower && b.seed % 3 === 1
  const mat = curtain ? M.metalDark : sandstone ? M.stoneSmooth : b.matLayer
  const color: P = curtain ? [0.29, 0.49, 0.64] : sandstone ? [0.96, 0.71, 0.47] : b.wallColor
  const roofs: P[] = [
    [0.91, 0.49, 0.32],
    [0.74, 0.64, 0.53],
    [0.89, 0.93, 0.97],
    [0.54, 0.53, 0.51],
  ]
  const roofType = (b.seed >>> 10) % roofs.length
  const rand = random(b.seed),
    dist = Math.hypot(b.x, b.z),
    near = dist < 210 || ring.some((p) => Math.hypot(...p) < 180)
  const flat = style === 'flatiron',
    house = style === 'victorian' || style === 'edwardian' || flat
  const grade = Math.max(...ring.map(([x, z]) => pavementY(c, x, z)))
  const top = Math.max(grade + 2.1, b.groundY + b.height),
    deck = top - 0.9
  const neighbors = c.buildings.filter((o) => b !== o && Math.abs(o.x - b.x) < 85 && Math.abs(o.z - b.z) < 85)
  const faces = ring.map(([x, z], i) => {
    const [a, e] = ring[(i + ring.length - 1) % ring.length],
      w = Math.hypot(a - x, e - z)
    const f = frame(x, 0, z, (a - x) / w, (e - z) / w),
      [mx, , mz] = f(w / 2, 0, 0)
    let curb = Infinity
    for (const r of roads) {
      const alignment = Math.abs((a - x) * r.ux + (e - z) * r.uz) / w
      if (alignment < 0.75) continue
      const d = streetDistance(r, mx, mz),
        [px, , pz] = f(w / 2, 0, 1)
      if (d < curb && streetDistance(r, px, pz) < d) curb = d
    }
    const g0 = pavementY(c, x, z) + 0.17,
      g1 = pavementY(c, a, e) + 0.17
    const [px, , pz] = f(w / 2, 0, 1.35)
    const shared = neighbors.find((o) => contains(o.ring, px, pz))
    const blocked = shared ? shared.groundY + shared.height - 0.8 : -Infinity
    return { f, w, g0, g1, curb, blocked, score: curb < 9 ? w / (3 + Math.max(0, curb)) : 0 }
  })
  const best = faces.reduce((a, v) => (a.score > v.score ? a : v))
  for (const face of faces) {
    const { f, w, g0, g1, curb } = face
    if (w < 0.1) continue
    const street = curb < 9,
      main = face === best,
      hero = near && street && (dist < 116 || flat)
    const base = Math.max(g0, g1) + 0.035
    const groundTop = Math.min(
      deck,
      Math.max(
        base + (near && street && b.height > 7 ? 3.65 : 0.72),
        b.groundY + (b.height >= 8 ? 4.35 : 3.6),
      ),
    )
    const stories = Math.max(0, Math.round((deck - groundTop) / (style === 'tower' ? 4.1 : 3.48)))
    const rise = (deck - groundTop) / (stories || 1)
    const contact = (a: number, e: number, h: number) =>
      s.face([f(0, g0 + a, 0), f(w, g1 + a, 0), f(w, g1 + e, 0), f(0, g0 + e, 0)], M.granite, trim, [
        0.42,
        0.42,
        h,
        h,
      ])
    contact(-0.35, 0.02, 0.43)
    if (
      near &&
      w > 3 &&
      street &&
      groundTop - base > 2.52 &&
      (b.hasStorefront || style === 'tower' || style === 'stone')
    ) {
      s.face([f(0, g0 + 0.02, 0), f(w, g1 + 0.02, 0), f(w, base, 0), f(0, base, 0)], M.granite, stone, 0.49)
      shop(s, detail, glass, signs, f, w, base, groundTop, b, main)
    } else {
      const door = near && main && w > 3.8 && groundTop - base > 2.7
      const l = door ? w / 2 - 0.82 : w,
        r = w - l
      const plinth = (u: number, v: number) => {
        const y = (t: number) => g0 + ((g1 - g0) * t) / w
        s.face(
          [f(u, y(u) + 0.02, 0), f(v, y(v) + 0.02, 0), f(v, y(v) + 0.6, 0), f(u, y(u) + 0.6, 0)],
          mat,
          color,
          [0.42, 0.42, 0.98, 0.98],
        )
        s.face(
          [f(u, y(u) + 0.6, 0), f(v, y(v) + 0.6, 0), f(v, groundTop, 0), f(u, groundTop, 0)],
          mat,
          color,
          [1, 1, 0.66, 0.66],
        )
      }
      plinth(0, l)
      if (door) {
        plinth(r, w)
        opening(detail, glass, f, l, r, base + 0.44, groundTop - 0.23, 0.63, trim, 0.55, true, true)
        panel(s, f, l, r, groundTop - 0.23, groundTop, 0, mat, color)
        for (let i = 0; i < 3; i++)
          box(
            s,
            f,
            l - 0.16,
            Math.min(g0, g1) - 0.22,
            -0.65,
            1.96,
            base - Math.min(g0, g1) + 0.36 + 0.15 * i,
            1.61 - i * 0.31,
            M.granite,
            trim,
          )
      }
    }
    if (!stories || w < 1.95 || face.blocked >= deck - 1.45) panel(s, f, 0, w, groundTop, deck, 0, mat, color)
    else if (!near || tower || (!street && dist > 92)) {
      panel(detail, f, 0, w, groundTop, deck, -0.15, M.concrete, [0.15, 0.19, 0.22], 0.6)
      panel(
        glass,
        f,
        0.16,
        w - 0.16,
        groundTop,
        deck,
        -0.075,
        0,
        curtain ? [0.36, 0.68, 0.93] : pane,
        0.18 + rand() * 0.33,
      )
      for (let j = 0; j < stories; j++) {
        const y = groundTop + j * rise
        panel(
          s,
          f,
          0,
          w,
          y,
          y + rise * (curtain ? 0.12 : sandstone ? 0.42 : tower ? 0.29 : 0.52),
          0,
          mat,
          color,
        )
        if (sandstone && j % 7 === 0) ledge(s, f, 0, w, y, 0.62, 0.65, M.granite, color)
      }
      for (const u of [0, w - 0.26]) panel(s, f, u, u + 0.26, groundTop, deck, 0.025, mat, color)
      if (street || b.height > 22)
        for (let u = 2; u < w - 0.5; u += curtain ? 1.88 : tower ? 3.1 : 3.8)
          panel(detail, f, u, u + (curtain ? 0.105 : tower ? 0.57 : 0.33), groundTop, deck, 0.021, mat, color)
    } else {
      const n = Math.max(1, Math.floor(w / (street ? (house ? 5.35 : dist < 116 ? 3.55 : 4.55) : 8.3))),
        pitch = w / n
      const bay = house && street && pitch >= 3.75
      for (let j = 0; j < stories; j++) {
        const y = groundTop + j * rise,
          h = y + rise
        if (h < face.blocked) {
          panel(s, f, 0, w, y, h, 0, mat, color)
          continue
        }
        for (let i = 0; i < n; i++) {
          const mid = (i + 0.5) * pitch,
            half = Math.min(pitch * 0.39, bay ? 2.03 : style === 'brick' ? 0.87 : 1.15)
          const l = mid - half,
            r = mid + half,
            v = y + rise * 0.19,
            t = h - rise * 0.17
          const warm = 0.15 + rand() ** 1.6 * 0.4
          panel(s, f, i * pitch, l, y, h, 0, mat, color, [0.91, 0.91, 0.8, 0.8])
          panel(s, f, r, (i + 1) * pitch, y, h, 0, mat, color, [0.91, 0.91, 0.8, 0.8])
          if (bay) bayWindow(s, detail, glass, f, l, r, y, h, b, warm)
          else {
            panel(s, f, l, r, y, v, 0, mat, color, [0.86, 0.86, 0.65, 0.65])
            panel(s, f, l, r, t, h, 0, mat, color, [0.95, 0.95, 0.54, 0.54])
            opening(
              detail,
              glass,
              f,
              l,
              r,
              v,
              t,
              0.21 + 0.06 * rand(),
              trim,
              warm,
              hero,
              false,
              house || style === 'brick',
            )
          }
          if (street && (flat || style === 'stone') && i > 0 && j === 0)
            ledge(s, f, i * pitch - 0.14, i * pitch + 0.14, y, deck - y, 0.16, M.stoneSmooth, trim)
        }
        if (flat) ledge(s, f, 0, w, y, 0.19, 0.26, M.metalDark, trim)
      }
      if (hero && main && w > 7 && style === 'brick' && b.seed % 3 !== 0)
        escape(s, f, w * 0.5, groundTop, rise, stories)
    }
    panel(s, f, 0, w, deck, top, 0, mat, color, [0.56, 0.56, 0.93, 0.93])
    panelBack(s, f, w, deck, top, mat, color)
    if (near && face.blocked < deck) {
      ledge(s, f, 0, w, deck - 0.04, 0.23, 0.37, M.stoneSmooth, trim)
      if (hero) {
        ledge(s, f, 0, w, deck + 0.19, 0.12, 0.49, M.stoneSmooth, trim)
        for (let u = 0.18; u < w - 0.22; u += 0.48)
          ledge(s, f, u, u + 0.18, deck - 0.26, 0.22, 0.245, M.stoneSmooth, trim, 0.77)
        if (flat) ledge(s, f, 0, w, top - 0.35, 0.21, 0.49, M.metalDark, color)
      }
    }
    s.face([f(0, top, 0.09), f(w, top, 0.09), f(w, top, -0.23), f(0, top, -0.23)], M.granite, trim)
  }
  const indices = ShapeUtils.triangulateShape(
    ring.map(([x, z]) => new Vector2(x, z)),
    [],
  )
  for (const tri of indices) {
    const pts = tri.reverse().map((i) => ring[i])
    s.face(
      pts.map(([x, z]) => [x, deck, z]),
      [M.stucco, M.concrete, M.stoneSmooth, M.roofTar][roofType],
      roofs[roofType],
      0.84,
      pts,
    )
  }
  if (sandstone) {
    const center = frame(b.x, deck, b.z, 0.987227, -0.159318)
    const span = Math.min(19, ...ring.map(([x, z]) => Math.hypot(x - b.x, z - b.z) * 0.87))
    if (span > 5) {
      box(s, center, -span / 2, 0, -span / 2, span, 4.6, span, M.granite, color)
      box(s, center, -span * 0.34, 4.6, -span * 0.34, span * 0.68, 3.8, span * 0.68, M.stoneSmooth, color)
    }
  }
  if (flat) cupola(s, b, deck)
  for (let i = 0; i < (near ? 5 : 2); i++) {
    const x = b.x + (i ? rand() * 17 - 8 : 0),
      z = b.z + (i ? rand() * 17 - 8 : 0)
    const w = i === 0 ? 3.6 : 1.2 + rand() * 1.25,
      h = i === 0 ? 2.53 : i % 2 ? 0.95 : 0.4
    if (![-1, 1].every((dx) => [-1, 1].every((dz) => contains(ring, x + dx * w * 0.6, z + dz * w * 0.51))))
      continue
    const f = frame(x, deck, z, 0.987227, -0.159318)
    box(detail, f, -w / 2, 0, -w * 0.41, w, h, w * 0.82, M.concrete, stone, 0.83)
    box(
      detail,
      f,
      -w / 2 - 0.06,
      h,
      -w * 0.41 - 0.06,
      w + 0.12,
      0.095,
      w * 0.82 + 0.12,
      M.metalDark,
      i === 0 ? b.roofColor : iron,
    )
    if (i % 2 && near) {
      tube(detail, f(0, h + 0.09, 0), f(0, h + 0.21, 0), 0.44, 0.44, M.metalDark, stone, 14)
      for (let j = -3; j <= 3; j++)
        panel(
          detail,
          f,
          -w * 0.37,
          w * 0.37,
          h * 0.52 + j * 0.085,
          h * 0.55 + j * 0.085,
          w * 0.41 + 0.007,
          M.metalDark,
          iron,
        )
    }
    if (!i && near) tube(detail, f(0.7, h, 0), f(0.7, h + 1.08, 0), 0.17, 0.19, M.metalDark, trim)
  }
}
function panelBack(s: Batch, f: Frame, w: number, y: number, top: number, m: number, t: P) {
  s.face([f(w, y, -0.18), f(0, y, -0.18), f(0, top, -0.18), f(w, top, -0.18)], m, t, [0.44, 0.44, 0.86, 0.86])
}
function skylineBlocks(s: Batch, { hills, skyline }: District) {
  if (!hills || !skyline) return
  const palette: P[] = [
    [0.74, 0.66, 0.58],
    [0.58, 0.49, 0.44],
    [0.84, 0.8, 0.72],
    [0.61, 0.61, 0.62],
    [0.41, 0.5, 0.57],
  ]
  const rand = random(503)
  for (const [x, z, h, w, d, angle] of skyline) {
    const y = sampleTerrainY(hills, x, z)
    const f = frame(x, y, z, Math.cos(angle), Math.sin(angle))
    const tint = palette[Math.floor(rand() * palette.length)]
    const material = h > 55 && rand() < 0.33 ? M.metalDark : M.concrete
    const points: XY[] = [
      [-w / 2, d / 2],
      [w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2],
    ]
    const top = points.map(([u, v]) => f(u, h, v))
    const foot = points.map(([u, v]) => f(u, -6, v))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      s.face([foot[i], foot[j], top[j], top[i]], material, tint, [0.38, 0.38, 0.86, 0.86])
      if (h > 38) {
        const count = Math.floor((i % 2 === 0 ? w : d) / 5.8)
        const pier = (u: number, k: number) =>
          f(
            (points[i][0] * (1 - u) + points[j][0] * u) * 1.008,
            k,
            (points[i][1] * (1 - u) + points[j][1] * u) * 1.008,
          )
        for (let n = 1; n < count; n++) {
          const a = (n - 0.075) / count,
            b = (n + 0.075) / count
          s.face([pier(a, 0), pier(b, 0), pier(b, h), pier(a, h)], M.concrete, tint)
        }
        for (let k = 4; k < h - 1; k += 4) {
          const at = (idx: number, h: number) => f(points[idx][0] * 1.003, h, points[idx][1] * 1.003)
          s.face([at(i, k), at(j, k), at(j, k + 2.2), at(i, k + 2.2)], M.metalDark, [0.39, 0.56, 0.66])
        }
      }
    }
    s.face(top, rand() < 0.37 ? M.roofTar : M.concrete, tint)
    if (h > 42 && rand() < 0.65)
      box(s, f, -w * 0.25, h, -d * 0.28, w * 0.5, 3 + rand() * 5, d * 0.56, M.concrete, stone)
  }
  coitTower(s, hills)
}
function coitTower(s: Batch, hills: CorridorData['terrain']) {
  const x = -95,
    z = -648,
    y = sampleTerrainY(hills, x, z)
  const at = (h: number): P => [x, y + h, z]
  const tiers = [
    [-2, 7],
    [7, 6],
    [51, 4.7],
    [53, 6.2],
    [54, 6.2],
    [59, 5.9],
    [61, 6.4],
    [63, 6.3],
    [64, 0.01],
  ]
  for (let i = 1; i < tiers.length; i++) {
    const [a, r] = tiers[i - 1],
      [b, t] = tiers[i]
    tube(s, at(a), at(b), r, t, i === 5 ? M.metalDark : M.stoneSmooth, cream, 16)
  }
  for (let i = 0; i < 12; i++) {
    const offset = (h: number): P => [
      x + 6.1 * Math.cos((i * Math.PI) / 6),
      y + h,
      z + 6.1 * Math.sin((i * Math.PI) / 6),
    ]
    tube(s, offset(54), offset(59), 0.45, 0.43, M.stoneSmooth, cream, 5)
  }
}
export function buildCorridorArchitecture(c: CorridorData, m: MaterialLibrary): Group {
  const group = new Group(),
    near = new Batch(),
    detail = new Batch(),
    far = new Batch(),
    glass = new Batch(true),
    signs = new Signs(),
    roads = segments(c)
  for (const b of c.buildings) {
    if (b.style === 'pyramid') pyramid(near, glass, b)
    else facade(c, b, roads, Math.hypot(b.x, b.z) < 260 ? near : far, detail, glass, signs)
  }
  skylineBlocks(far, c)
  near.mesh(group, m.solid, 'Jackson Square and North Beach masonry')
  far.mesh(group, m.solid, 'District skyline', false)
  detail.mesh(group, m.solid, 'Sashes, reveals, fittings and shop interiors', false)
  glass.mesh(group, m.glass, 'Recessed panes and shop windows', false)
  signs.finish(group, m)
  return group
}
