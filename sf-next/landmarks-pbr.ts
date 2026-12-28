import { DataTexture, Group, SRGBColorSpace } from 'three/webgpu'
import { attribute } from 'three/tsl'
import {
  VERTEX_ATTRS,
  sampleCityGroundY,
  SOLID_INDEX as M,
  type CityMaterialLibrary,
  type CityTerrainData,
} from './city-contracts'
import { Batch, box, frame, tube, type Frame, type P } from './corridor-geometry'

const tau = 2 * Math.PI
const sides = [-1, 1]
const quartz: P = [0.99, 0.977, 0.94]
const stone: P = [0.91, 0.87, 0.79]
const granite: P = [0.78, 0.8, 0.78]
const copper: P = [0.3, 0.51, 0.47]
const gold: P = [1, 0.64, 0.18]
const pane: P = [0.57, 0.74, 0.83]
const iron: P = [0.19, 0.25, 0.29]
const orange: P = [0.74, 0.24, 0.14]

type Batches = { solid: Batch; glass: Batch; light: Batch }
function side(at: Frame, i: number): Frame {
  const c = Math.cos((i * tau) / 4),
    s = Math.sin((i * tau) / 4)
  return (x, y, z) => at(c * x + s * z, y, c * z - s * x)
}

function block(
  s: Batch,
  f: Frame,
  x: number,
  low: number,
  z: number,
  w: number,
  high: number,
  d: number,
  color: P,
  mat = M.concrete,
  ao = 1,
) {
  box(s, f, x - w / 2, low, z - d / 2, w, high - low, d, mat, color, ao)
}

function skin(
  s: Batch,
  a: P[],
  b: P[],
  mat: number,
  color: P,
  ao: number | number[] = [0.78, 0.78, 0.99, 0.99],
) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    s.face([a[i], a[j], b[j], b[i]], mat, color, ao)
  }
}

function cap(s: Batch, ring: P[], mat: number, color: P) {
  for (let i = 2; i < ring.length; i++) {
    const points = [ring[0], ring[i - 1], ring[i]]
    s.face(
      points,
      mat,
      color,
      1,
      points.map(([x, , z]) => [x, z]),
    )
  }
}

function drum(
  s: Batch,
  f: Frame,
  low: number,
  high: number,
  r: number,
  top: number,
  color: P,
  n = 24,
  mat = M.stoneSmooth,
) {
  const ring = (y: number, r: number) =>
    Array.from({ length: n }, (_, i) => f(r * Math.sin((tau * i) / n), y, r * Math.cos((tau * i) / n)))
  const a = ring(low, r),
    b = ring(high, top)
  skin(s, a, b, mat, color)
  cap(s, b, mat, color)
  cap(s, a.reverse(), mat, color)
}

function pyramid({ solid: s, glass }: Batches, at: Frame) {
  const radius = (y: number) => 26.6 - y * 0.101
  block(s, at, 0, -6, 0, 58, 0.35, 58, stone, M.granite)
  block(s, at, 0, 0, 0, 39.6, 11, 39.6, iron)
  block(s, at, 0, 10.55, 0, 50.9, 11, 50.9, quartz)
  for (let j = 0; j < 4; j++) {
    const f = side(at, j)
    for (let i = -3; i <= 3; i++)
      for (const dx of [-3.4, 3.4])
        tube(s, f(i * 7, 0, 24), f(i * 7 + dx, 11, 25.45), 0.75, 0.51, M.concrete, quartz, 6)
    glass.face([f(-20, 0, 20), f(20, 0, 20), f(20, 11, 20), f(-20, 11, 20)], 0, pane, 0.31)
    for (let i = 0; i < 48; i++) {
      const y = 11 + i * 3.96,
        h = y + 3.96,
        a = radius(y),
        b = radius(y + 1.32),
        e = radius(h)
      const band = (batch: Batch, low: number, r: number, high: number, t: number, ao: number) =>
        batch.face(
          [f(-r, low, r), f(r, low, r), f(t, high, t), f(-t, high, t)],
          batch === glass ? 0 : M.concrete,
          batch === glass ? pane : quartz,
          ao,
        )
      band(s, y, a, y + 1.32, b, 0.97)
      band(s, y + 1.32, b, y + 1.32, b - 0.33, 0.85)
      band(glass, y + 1.32, b - 0.33, h, e - 0.33, 0.26)
      band(s, h, e - 0.33, h, e, 0.42)
      const count = Math.round((2 * a) / 1.67)
      for (let k = 0; k <= count; k++) {
        const t = (2 * k) / count - 1,
          u = t * (b - 0.19),
          v = t * (e - 0.19)
        s.face(
          [f(u - 0.19, y + 1.32, b), f(u + 0.19, y + 1.32, b), f(v + 0.19, h, e), f(v - 0.19, h, e)],
          M.concrete,
          quartz,
        )
        for (const sign of sides) {
          const edge = [
            f(u + sign * 0.19, y + 1.32, b),
            f(u + sign * 0.19, y + 1.32, b - 0.34),
            f(v + sign * 0.19, h, e - 0.34),
            f(v + sign * 0.19, h, e),
          ]
          s.face(sign < 0 ? edge.reverse() : edge, M.concrete, quartz, 0.58)
        }
      }
    }
    const y = 11 + 48 * 3.96,
      r = radius(y)
    s.face(
      [f(-24.8, 11, 24.8), f(24.8, 11, 24.8), f(r - 0.65, y, r - 0.65), f(0.65 - r, y, r - 0.65)],
      M.concrete,
      iron,
    )
    s.face([f(-r, y, r), f(r, y, r), f(0.19, 259.5, 0.19), f(-0.19, 259.5, 0.19)], M.stoneSmooth, quartz)
    for (let k = -6; k <= 6; k++)
      tube(s, f((k * r) / 6, y, r), f((k * 0.19) / 6, 259.5, 0.19), 0.068, 0.021, M.metalDark, quartz, 4)
    if (j % 2 === 1) {
      block(s, f, 0, 91, 10, 9, 210, 10, quartz)
      for (let h = 103; h < 210; h += 3.96) block(s, f, 0, h, 15, 7.6, h + 0.27, 0.13, granite, M.metalDark)
      block(s, f, 0, 210, 10, 9.5, 211.5, 10.3, quartz, M.stoneSmooth)
    }
  }
  drum(s, at, 258, 260, 0.42, 0.1, quartz, 8, M.metalDark)
}

function salesforce({ solid: s, glass, light }: Batches, f: Frame) {
  const radius = (y: number) => 36 - 12 * (y / 326) ** 2
  const rounded = (v: number) => Math.sign(v) * Math.abs(v) ** 0.64
  const point = (i: number, y: number, d = 0) => {
    const a = (tau * i) / 32,
      r = radius(y) + d
    return f(rounded(Math.sin(a)) * r, y, rounded(Math.cos(a)) * r)
  }
  const ring = (y: number, d = 0) => Array.from({ length: 32 }, (_, i) => point(i, y, d))
  block(s, f, 0, -8, 0, 76, 1, 76, granite, M.granite)
  skin(s, ring(1, -2), ring(12, -2), M.concrete, iron)
  for (let i = 0; i < 32; i++) tube(s, point(i, 1), point(i, 12), 0.63, 0.63, M.stoneSmooth, stone, 6)
  for (let i = 0; i < 10; i++)
    skin(s, ring(12 + 31.4 * i, -0.4), ring(12 + 31.4 * (i + 1), -0.4), M.concrete, iron)
  for (let i = 0; i < 69; i++) {
    const crown = i >= 61,
      y = 12 + (314 * i) / 69,
      h = 12 + (314 * (i + 1)) / 69,
      top = h - (crown ? 1.7 : 0.79)
    skin(glass, ring(y), ring(top), 0, pane, crown ? 0.56 : 0.16 + 0.002 * i)
    if (crown) skin(light, ring(top), ring(h), 0, quartz)
    else skin(s, ring(top), ring(h), M.concrete, [0.67, 0.78, 0.82])
  }
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 10; j++) {
      const y = 12 + 31.4 * j,
        h = y + 31.4
      tube(s, point(i, y, 0.22), point(i, h, 0.22), 0.34, 0.34, M.stoneSmooth, quartz, 5)
    }
  }
  cap(s, ring(326), M.concrete, granite)
}

function sutro({ solid: s }: Batches, f: Frame, ground: (x: number, z: number) => number) {
  const levels = [
    [0, 34],
    [46, 27],
    [93, 21],
    [141, 16],
    [188, 20],
    [233, 27],
  ]
  const leg = (i: number, j: number, dy = 0) => {
    const [y, r] = levels[i],
      a = (tau * j) / 3
    return f(Math.sin(a) * r, y + dy, Math.cos(a) * r)
  }
  const red: P = [0.92, 0.22, 0.13]
  block(s, f, 0, -14, 0, 27, 7, 19, granite)
  for (let i = 0; i < levels.length; i++)
    for (let j = 0; j < 3; j++) {
      const p = leg(i, j),
        q = leg(i, j + 1),
        color = i % 2 ? quartz : red
      if (!i) {
        const a = (tau * j) / 3,
          x = 34 * Math.sin(a),
          z = 34 * Math.cos(a)
        block(s, f, x, Math.min(ground(p[0], p[2]) - p[1] - 2, -2), z, 10, 5, 10, granite)
      } else {
        tube(s, p, q, 1.84, 1.84, M.concrete, color, 6)
        tube(s, leg(i, j, -4), leg(i, j + 1, -4), 0.83, 0.83, M.concrete, color, 5)
      }
      if (i + 1 < levels.length) {
        const t = leg(i + 1, j),
          mid: P = [(p[0] + t[0]) / 2, (p[1] + t[1]) / 2, (p[2] + t[2]) / 2]
        tube(s, p, mid, 2.2, 2.2, M.concrete, color, 8)
        tube(s, mid, t, 2.2, 2.2, M.concrete, i % 2 ? red : quartz, 8)
        tube(s, p, leg(i + 1, j + 1), 0.71, 0.71, M.granite, granite, 5)
        tube(s, q, t, 0.71, 0.71, M.granite, granite, 5)
      } else {
        for (let k = 0; k < 7; k++) {
          const r = 2.2 - k * 0.22
          tube(s, leg(i, j, k * 9), leg(i, j, (k + 1) * 9), r, r - 0.22, M.concrete, k % 2 ? quartz : red, 8)
        }
        tube(s, leg(i, j, 63), leg(i, j, 65), 0.72, 0.65, M.concrete, red, 6)
      }
    }
  drum(s, f, 229, 233, 26, 26, red, 3)
  drum(s, f, 232, 240, 8, 8, stone, 6)
}

function coit({ solid: s, glass }: Batches, f: Frame) {
  drum(s, f, -14, 1, 24, 23, granite, 32, M.granite)
  drum(s, f, 1, 8, 16, 16, stone)
  drum(s, f, 8, 9, 17, 17, quartz)
  drum(s, f, 9, 51, 10, 8.7, stone, 32)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    tube(
      s,
      f(10 * Math.sin(a), 9, 10 * Math.cos(a)),
      f(8.7 * Math.sin(a), 51, 8.7 * Math.cos(a)),
      0.56,
      0.5,
      M.stoneSmooth,
      quartz,
      6,
    )
  }
  drum(s, f, 51, 54, 9, 11.3, quartz)
  drum(s, f, 54, 62, 9, 9, iron)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      x = Math.sin(a) * 10,
      z = Math.cos(a) * 10
    tube(s, f(x, 54, z), f(x, 62, z), 1.06, 1.06, M.stoneSmooth, stone, 8)
  }
  tube(glass, f(0, 54, 0), f(0, 62, 0), 9.5, 9.5, 0, pane, 24, 0.21)
  drum(s, f, 62, 64, 11.6, 11.6, quartz)
  drum(s, f, 64, 64.2, 8.8, 8.8, iron, 24, M.roofTar)
}

function cityHall({ solid: s, glass }: Batches, f: Frame) {
  block(s, f, 0, -10, 0, 88, 3, 130, granite, M.granite)
  block(s, f, 0, 3, 0, 78, 23, 124, stone, M.stoneSmooth)
  block(s, f, 0, 23, 0, 80, 25, 126, quartz)
  block(s, f, 0, 25, 0, 74, 28, 120, copper)
  for (const z of [-48, 0, 48]) {
    block(s, f, 0, 3, z, 83, 25, 23, stone)
    block(s, f, 0, 25, z, 85, 27, 25, quartz)
    for (const sign of sides) {
      block(glass, f, sign * 41.6, 6, z, 0.34, 22, 21, pane, 0, 0.22)
      for (let i = -10; i <= 10; i += 4) {
        const x = sign * 42.5
        tube(s, f(x, 6, z + i), f(x, 22, z + i), 0.95, 0.79, M.stoneSmooth, quartz, 8)
        block(s, f, x, 21.8, z + i, 2.1, 23, 2.1, stone)
      }
    }
  }
  for (const sign of sides) {
    for (let i = -33; i <= 33; i += 4)
      if (Math.abs(i) > 13)
        for (const y of [6, 15]) block(glass, f, sign * 39.1, y, i, 0.31, y + 6, 2.5, pane, 0, 0.31)
    for (let i = 0; i < 4; i++) block(s, f, sign * (42 + i), 0, 0, 2, 5.5 - i, 24, stone, M.granite)
  }
  drum(s, f, 26, 31, 25, 24, stone)
  drum(s, f, 31, 34, 25, 25, quartz)
  drum(s, f, 34, 47, 19, 19, iron)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      x = 20 * Math.sin(a),
      z = 20 * Math.cos(a)
    tube(s, f(x, 34, z), f(x, 47, z), 1.49, 1.31, M.stoneSmooth, stone, 8)
  }
  drum(s, f, 47, 50, 22, 22, quartz)
  drum(s, f, 50, 54, 20, 19, stone)
  const profile = [
    [54, 19],
    [62, 18],
    [70, 15],
    [76, 10],
    [79, 5],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [y, r] = profile[i - 1],
      [h, t] = profile[i]
    drum(s, f, y, h, r, t, copper, 36, M.concrete)
    for (let k = 0; k < 12; k++) {
      const a = (tau * k) / 12
      tube(
        s,
        f(r * Math.sin(a), y, r * Math.cos(a)),
        f(t * Math.sin(a), h, t * Math.cos(a)),
        0.55,
        0.55,
        M.stoneSmooth,
        gold,
        6,
      )
    }
  }
  drum(s, f, 79, 81, 6, 6, gold)
  drum(s, f, 81, 86, 4, 4, quartz, 8)
  drum(s, f, 86, 90, 5, 0.9, copper)
  drum(s, f, 90, 94, 0.9, 0.4, gold, 8)
}

function ferry({ solid: s, glass, light }: Batches, at: Frame) {
  const sandstone: P = [0.86, 0.82, 0.74]
  const recess: P = [0.095, 0.074, 0.058]
  const amber: P = [1, 0.52, 0.19]
  block(s, at, 0, -9, 0, 44, 3, 200, granite, M.granite)
  block(s, at, 0, 3, 0, 32, 12, 194, sandstone, M.stoneSmooth)
  for (const sign of sides) block(s, at, 0, 3, sign * 95, 36, 12, 4, sandstone, M.stoneSmooth)
  block(s, at, 0, 3, 0, 36, 12, 18, sandstone, M.stoneSmooth)
  block(s, at, 0, 12, 0, 36, 16, 194, sandstone, M.stoneSmooth)
  block(s, at, 0, 16, 0, 38, 17, 196, quartz)
  const roof = (w: number, y: number, d: number) => [at(-w, y, d), at(w, y, d), at(w, y, -d), at(-w, y, -d)]
  skin(s, roof(18.5, 17, 98), roof(3.5, 24, 93), M.concrete, copper)
  block(s, at, 0, 24, 0, 8, 25, 187, iron)
  const arch = (f: Frame, u: number, d: number, y: number) => {
    const back = d - 2.02
    const arc = (i: number, r: number, depth = d) =>
      f(u + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12), depth)
    const top = (j: number) => f(u + 2.1 * Math.cos((j * Math.PI) / 12), y + 2.6, d)
    const panel = (batch: Batch, l: number, r: number, low: number, high: number, depth: number, tint: P) =>
      batch.face(
        [f(u + l, low, depth), f(u + r, low, depth), f(u + r, high, depth), f(u + l, high, depth)],
        0,
        tint,
        0.16,
      )
    block(s, f, u, 3, back - 0.1, 4.2, y + 2.1, 0.1, recess, M.concrete, 0.38)
    panel(glass, -2.1, 2.1, 3, y - 1.42, back, pane)
    for (const sign of sides) {
      const x = u + sign * 2.55
      block(s, f, x, 3, d - 1.1, 0.9, y + 2.6, 2.2, sandstone, M.stoneSmooth, 0.78)
      block(s, f, x, 3, d, 0.9, 3.62, 0.55, granite, M.granite)
      block(s, f, x, y - 0.34, d, 0.9, y, 0.62, quartz, M.stoneSmooth)
      block(s, f, u + sign * 2.08, 3, d - 1.12, 0.08, y, 1.92, recess, M.concrete, 0.36)
      panel(light, sign * 1.05 - 0.91, sign * 1.05 + 0.91, y - 1.25, y - 0.34, back, amber)
    }
    for (let i = 0; i < 12; i++) {
      const a = arc(i, 2.1),
        b = arc(i + 1, 2.1)
      s.face([a, b, arc(i + 1, 2.1, back), arc(i, 2.1, back)], M.concrete, recess, 0.38)
      s.face([a, top(i), top(i + 1), b], M.stoneSmooth, sandstone)
      s.face(
        [
          arc(i, 2.1, d + 0.13),
          arc(i, 2.55, d + 0.13),
          arc(i + 1, 2.55, d + 0.13),
          arc(i + 1, 2.1, d + 0.13),
        ],
        M.stoneSmooth,
        quartz,
      )
    }
    block(s, f, u, 3, back + 0.08, 0.14, y, 0.14, iron)
    block(s, f, u, y - 1.46, back + 0.08, 4.2, y - 1.28, 0.14, iron)
    block(s, f, u, y + 1.96, d + 0.16, 0.48, y + 2.6, 0.26, quartz, M.stoneSmooth)
  }
  for (const j of [1, 3]) {
    const f = side(at, j)
    for (let i = -90; i <= 90; i += 6)
      if (Math.abs(i) > 9) {
        arch(f, i, 18.12, 9.4)
        glass.face(
          [f(i - 2.1, 12.6, 18.1), f(i + 2.1, 12.6, 18.1), f(i + 2.1, 15, 18.1), f(i - 2.1, 15, 18.1)],
          0,
          pane,
          0.32,
        )
      }
    block(s, f, 0, 12, 18, 192, 12.4, 1, stone)
  }
  const tower: Frame = (x, y, z) => at(x - 14, y, z)
  block(s, tower, 0, -6, 0, 23, 3, 26, granite, M.granite)
  block(s, tower, 1, 3, 0, 19, 14.2, 21, sandstone, M.stoneSmooth)
  for (const z of [-9.75, 9.75]) block(s, tower, -9.5, 3, z, 2, 14.2, 1.5, sandstone, M.stoneSmooth)
  block(s, tower, 0, 14.2, 0, 21, 53, 21, sandstone, M.stoneSmooth)
  for (const u of [-6, 0, 6]) arch(side(tower, 3), u, 10.66, 11.6)
  block(s, tower, -11, 9, 0, 6, 9.6, 23, copper)
  for (const z of [-10, 10]) block(s, tower, -13.5, 2, z, 0.65, 9, 0.65, iron)
  for (const y of [21, 37, 51]) {
    block(s, tower, 0, y - 0.34, 0, 21.8, y, 21.8, copper)
    block(s, tower, 0, y, 0, 22.6, y + 1.05, 22.6, sandstone, M.stoneSmooth)
    block(s, tower, 0, y + 1.05, 0, 23.5, y + 1.56, 23.5, quartz, M.stoneSmooth)
  }
  block(s, tower, 0, 53, 0, 15, 63, 15, iron)
  for (let i = 0; i < 4; i++) {
    const f = side(tower, i)
    for (const j of [-1, 0, 1]) {
      block(s, f, j * 4, 24, 10.5, 2.7, 36, 0.38, iron)
    }
    for (const x of [-7.5, -2.5, 2.5, 7.5]) {
      block(s, f, x, 53, 8, 1.38, 63, 1.72, sandstone, M.stoneSmooth)
      for (const y of [53, 62.3]) block(s, f, x, y, 8, 1.96, y + 0.7, 2.1, quartz, M.stoneSmooth)
    }
    const dial = (a: number, r: number, d: number) => f(Math.sin(a) * r, 44 + Math.cos(a) * r, d)
    for (let k = 0; k < 60; k++) {
      const a = (tau * k) / 60,
        b = (tau * (k + 1)) / 60
      light.face([f(0, 44, 10.77), dial(b, 5.1, 10.77), dial(a, 5.1, 10.77)], 0, quartz)
      const rim = [dial(a, 5.1, 10.77), dial(b, 5.1, 10.77), dial(b, 5.76, 10.77), dial(a, 5.76, 10.77)]
      s.face(
        rim,
        M.concrete,
        iron,
        0.9,
        rim.map(([x, y, z]) => [i % 2 ? z : x, y]),
      )
      const hour = k % 5 === 0
      tube(
        s,
        dial(a, hour ? 3.98 : 4.64, 10.91),
        dial(a, 4.97, 10.91),
        hour ? 0.19 : 0.07,
        hour ? 0.19 : 0.07,
        M.metalDark,
        iron,
        5,
      )
    }
    tube(s, f(0, 44, 11.12), dial(-tau / 6, 3.1, 11.12), 0.32, 0.22, M.metalDark, iron, 6)
    tube(s, f(0, 44, 11.12), dial(tau / 6, 4, 11.12), 0.25, 0.14, M.metalDark, iron, 6)
  }
  block(s, tower, 0, 63, 0, 18.6, 64.2, 18.6, sandstone, M.stoneSmooth)
  block(s, tower, 0, 64.2, 0, 19.6, 64.7, 19.6, quartz)
  block(s, tower, 0, 64.7, 0, 19.8, 65, 19.8, copper)
  const square = (y: number, r: number) => [
    tower(-r, y, r),
    tower(r, y, r),
    tower(r, y, -r),
    tower(-r, y, -r),
  ]
  skin(s, square(65, 8.5), square(69, 2.5), M.concrete, copper)
  drum(s, tower, 69, 73, 3.6, 1.2, stone, 8)
  drum(s, tower, 73, 76, 0.74, 0.35, gold, 8)
}

function bridge({ solid: s }: Batches, f: Frame, gate: boolean, ground: (x: number, z: number) => number) {
  const half = gate ? 640 : 352,
    backstay = gate ? 343 : 354,
    edge = gate ? 16 : 15,
    tower = gate ? 227 : 143
  const road = gate ? 75 : 68,
    depth = gate ? 9 : 11,
    offset = edge + 2.6
  const paint: P = gate ? orange : [0.71, 0.78, 0.84],
    girder: P = gate ? [0.54, 0.13, 0.065] : [0.39, 0.48, 0.56]
  const grade = (z: number) => {
    const [x, , w] = f(0, 0, z)
    return ground(x, w)
  }
  const deck = (z: number) =>
    road - (gate ? 5 : 3) * ((gate ? z : Math.abs(z) - 706) / (half + backstay)) ** 2
  const beam = (a: P, b: P, width: number, color: P) =>
    tube(s, a, b, width * 0.707, width * 0.707, M.concrete, color, 4, 0.94, Math.PI / 4)
  function lane(a: number, b: number, y: number, h: number, truss: boolean) {
    function strip(x: number, w: number, low: number, high: number, color: P, mat = M.concrete) {
      const section = (z: number, t: number) => [
        f(x - w / 2, t + low, z),
        f(x + w / 2, t + low, z),
        f(x + w / 2, t + high, z),
        f(x - w / 2, t + high, z),
      ]
      skin(s, section(a, y), section(b, h), mat, color, 0.91)
    }
    strip(0, edge * 2, -1.6, 0, granite, M.asphalt)
    strip(0, 0.32, 0.025, 0.08, gate ? gold : quartz)
    if (truss) strip(0, edge * 2 - 1, -depth, 1.6 - depth, girder)
    for (const sign of sides) {
      const x = (edge - 0.4) * sign
      strip(x, 0.87, -0.16, 1.15, paint)
      if (truss) {
        const low = f(x, (y + h) / 2 - depth + 0.8, (a + b) / 2)
        beam(f(x, y - 1, a), low, 1.1, paint)
        beam(low, f(x, h - 1, b), 1.1, paint)
      }
    }
  }
  for (const center of gate ? [0] : [-706, 706]) {
    for (const sign of sides) {
      const z = center + half * sign,
        y = deck(z)
      block(s, f, 0, -13, z, 64, 7, 35, granite, M.granite)
      block(s, f, 0, 7, z, 57, 11, 29, stone)
      for (const dir of sides) {
        const x = dir * offset
        const steps = gate ? [10, 42, 97, 154, 206, 227] : [10, 77, 143]
        for (let k = 1; k < steps.length; k++) {
          const w = 10 - (4 * k) / (steps.length - 1),
            d = 15 - (7 * k) / (steps.length - 1)
          block(s, f, x, steps[k - 1], z, w, steps[k], d, paint)
          if (gate)
            for (const r of sides) {
              block(s, f, x, steps[k - 1], z + (r * d) / 2, w * 0.57, steps[k], 1.35, paint)
              block(s, f, x, steps[k - 1], z + r * (d / 2 + 0.65), w * 0.19, steps[k], 0.43, girder)
            }
        }
        block(s, f, x, tower - 2, z, 7, tower, 10, paint)
        block(s, f, x, tower, z, 1.6, tower + 1.2, 1.6, orange)
      }
      block(s, f, 0, y - depth - 7, z, offset * 2 + 4, y - depth, 11, paint)
      if (gate) {
        for (const h of [21, 42, 97, 126, 154, 181, 206, 221]) {
          block(s, f, 0, h, z, offset * 2, h + 5, 7.2, paint)
          block(s, f, 0, h - 0.35, z, offset * 2, h + 0.85, 8.3, girder)
          block(s, f, 0, h + 4.35, z, offset * 2, h + 5.4, 8.1, paint)
          for (const dir of sides) {
            block(s, f, dir * (offset - 5.5), h - 2, z, 5.6, h, 7.1, paint)
            block(s, f, dir * (offset - 4.5), h - 4, z, 3.4, h - 2, 6.9, paint)
          }
        }
      } else {
        for (const [low, high] of [
          [10, 49],
          [77, 106],
          [106, 139],
        ]) {
          for (const r of sides) beam(f(-offset * r, low, z), f(offset * r, high, z), 3, paint)
          block(s, f, 0, high - 1, z, offset * 2, high + 2, 6, paint)
        }
      }
    }
    function cable(t: number) {
      if (Math.abs(t) <= half) return road + 7 + (tower - road - 9) * (t / half) ** 2
      const u = (Math.abs(t) - half) / backstay
      return (tower - 2) * (1 - u) + (deck(center + t) + 3) * u - (gate ? 60 : 36) * u * (1 - u)
    }
    for (const [start, end, n] of [
      [-half - backstay, -half, 16],
      [-half, half, gate ? 64 : 36],
      [half, half + backstay, 16],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = start + ((end - start) * i) / n,
          b = start + ((end - start) * (i + 1)) / n
        const y = deck(center + a),
          h = deck(center + b)
        lane(center + a, center + b, y, h, true)
        for (const sign of sides) {
          const x = edge * sign,
            p = f(x, cable(a), center + a),
            q = f(x, cable(b), center + b)
          const radius = gate ? 1.32 : 1.04
          tube(s, p, q, radius, radius, M.concrete, paint, 8)
          if (i > 0) {
            const hanger = gate ? 0.64 : 0.39
            tube(
              s,
              f(x, y - 1, center + a),
              p,
              hanger,
              hanger,
              M.concrete,
              paint,
              gate ? 6 : 5,
              gate ? 1 : 0.85,
            )
          }
        }
      }
    }
  }
  if (!gate) block(s, f, 0, -10, 0, 51, deck(0) + 7, 42, granite)
  for (const sign of sides) {
    const start = sign * (gate ? 983 : 1412),
      end = gate ? (sign < 0 ? -1340 : 1200) : sign < 0 ? -1850 : 1570
    const lip = deck(start),
      finish = grade(end) + 0.4,
      n = Math.ceil(Math.abs(end - start) / 65)
    block(s, f, 0, -10, start, 49, lip - 1, 40, granite, M.granite)
    for (const r of sides) block(s, f, edge * r, lip - 1, start, 6, lip + 4, 16, stone)
    for (let i = 0; i < n; i++) {
      const a = start + ((end - start) * i) / n,
        b = start + ((end - start) * (i + 1)) / n
      const y = lip + ((finish - lip) * i) / n,
        h = lip + ((finish - lip) * (i + 1)) / n
      if (a < b) lane(a, b, y, h, false)
      else lane(b, a, h, y, false)
      const base = grade(a) - 3
      if (i > 0 && base < y - 2) {
        block(s, f, 0, base, a, 14, y - 1.6, 8, granite)
        block(s, f, 0, y - 6, a, 29, y - 1.6, 9, stone)
      }
    }
  }
}

export function buildCityLandmarks(terrain: CityTerrainData, materials: CityMaterialLibrary): Group {
  const group = new Group()
  group.name = 'San Francisco landmarks'
  const batches = { solid: new Batch(), glass: new Batch(true), light: new Batch(true) }
  const ground = (x: number, z: number) => sampleCityGroundY(terrain, x, z)
  function site(lon: number, lat: number, yaw: number, seaLevel = false) {
    const x = (lon + 122.42) * 87900,
      z = (37.77 - lat) * 111000
    return frame(x, seaLevel ? 0 : ground(x, z), z, Math.cos(yaw), -Math.sin(yaw))
  }
  pyramid(batches, site(-122.402765, 37.795171, 0.16))
  salesforce(batches, site(-122.396894, 37.789784, 0.785))
  sutro(batches, site(-122.452844, 37.755252, 0), ground)
  coit(batches, site(-122.405848, 37.802432, 0))
  ferry(batches, site(-122.393413, 37.795541, 0.638))
  cityHall(batches, site(-122.419215, 37.77927, 0.16))
  bridge(batches, site(-122.47845, 37.8196, -3.04, true), true, ground)
  bridge(batches, site(-122.377805, 37.7982, 2.438, true), false, ground)
  batches.solid.mesh(group, materials.solid, 'Landmark structures and bridge spans')
  batches.glass.mesh(group, materials.glass, 'Landmark glazing', false)
  const glow = new DataTexture(new Uint8Array([255, 247, 224, 255]), 1, 1)
  glow.colorSpace = SRGBColorSpace
  glow.needsUpdate = true
  const lights = materials.signMaterial(glow, 0.64)
  const tint = attribute(VERTEX_ATTRS.color, 'vec4').rgb
  lights.vertexColors = true
  lights.emissiveNode = tint.mul(0.64)
  lights.addEventListener('dispose', () => glow.dispose())
  batches.light.mesh(group, lights, 'Ferry clocks, arcade lights and Salesforce crown', false)
  return group
}
