import { Batch, surface, type V } from './geometry'
import type { Furniture } from './streetscape'
import { seeded, type XY } from './terrain'
import { tree } from './trees'

export const start: [number, number, number] = [-2690, -214, 1.731]
const [ox, oz, yaw] = start
const dx = Math.sin(yaw),
  dz = Math.cos(yaw)
const soil = -0.036
const path = (along: number, side: number): XY => [
  ox + dx * along - dz * side,
  oz + dz * along + dx * side,
]
const pt = (s: number, n: number, h = 0): V => surface(...path(s, n), soil + h)
const tau = Math.PI * 2
// Distances from Bea's bench to the sidewalks at Fell and Baker.
const west = -290,
  east = 864,
  masonic = 426
const station = (x: number, z: number) => (x - ox) * dx + (z - oz) * dz

export function onTrail(x: number, z: number) {
  const s = station(x, z)
  return Math.abs((x - ox) * dz - (z - oz) * dx) < 3.2 && s >= west && s <= east
}

function walkway(m: Batch, center: number, details: boolean) {
  const tones = [0xcab897, 0xcfbc9d, 0xd2be9c, 0xd4c1a3, 0xcfbd9e]
  const row = (s: number) => {
    const rng = seeded(49037 + s * 3391)
    const edge = 1.94 + rng() * 0.09
    const n = [
      -edge - 0.24,
      -edge,
      -1.56,
      -0.7,
      0.13,
      1.29,
      edge - 0.18,
      edge,
      edge + 0.18,
    ]
    return n.map((o, i) => ({
      p: pt(s, o, i === 0 || i === 8 ? -0.015 : 0),
      c:
        i === 0 || i === 8
          ? 0x9a9d70
          : i === 1 || i === 7
            ? 0xaf9b76
            : tones[Math.floor(rng() * tones.length)],
    }))
  }
  const first = Math.max(west, 2 * Math.floor(center / 2) - 272)
  const last = Math.min(east, center + 272)
  let from = row(first)
  for (let s = first + 2; s <= last; s += 2) {
    const next = row(s)
    for (let i = 0; i < from.length - 1; i++) {
      const a = from[i],
        b = next[i],
        c = next[i + 1],
        d = from[i + 1]
      m.put(a.p, a.c)
      m.put(b.p, b.c)
      m.put(c.p, c.c)
      m.put(c.p, c.c)
      m.put(d.p, d.c)
      m.put(a.p, a.c)
    }
    from = next
  }
  if (!details) return
  // Wind gathers dry eucalyptus leaves along the edges of the decomposed granite.
  const rng = seeded(49037)
  const litter = [0x877154, 0xbd955e, 0x9b845b, 0x8a8c52, 0xe3cf9c, 0xc4ae86]
  for (let i = 0; i < 610; i++) {
    const s = rng() * 48 - 14,
      side =
        (i % 2 ? 1 : -1) * (i % 5 === 0 ? rng() * 1.7 : 1.55 + rng() * 0.56)
    const a = rng() * tau,
      r = 0.052 + rng() * 0.105,
      l = Math.cos(a) * r,
      w = Math.sin(a) * r
    const c = litter[Math.floor(rng() * litter.length)]
    const t = pt(s, side, 0.009),
      end = pt(s + l, side + w, 0.008)
    m.tri(
      t,
      pt(s + l * 0.38 - w * 0.16, side + w * 0.38 + l * 0.16, 0.014),
      end,
      c,
    )
    if (i % 3 === 0)
      m.tri(
        t,
        end,
        pt(s + l * 0.43 + w * 0.14, side + w * 0.43 - l * 0.14, 0.007),
        0xb49361,
      )
  }
}

function tussock(m: Batch, s: number, n: number, rng: () => number) {
  const base = pt(s, n, -0.07)
  const hues = [0x778349, 0x7b935a, 0xa6af64, 0x80905a, 0x879549]
  const size = 0.12 + rng() * 0.28
  for (let k = 0; k < 18; k++) {
    const a = k * 2.4,
      r = size * (0.3 + 0.61 * rng()),
      h = size * (0.45 + 0.6 * rng())
    const u = Math.cos(a),
      v = Math.sin(a)
    const edge = pt(
      s + u * r * 0.45 - v * 0.018,
      n + v * r * 0.45 + u * 0.018,
      h * 0.69,
    )
    const tip = pt(s + u * r, n + v * r, h * 1.15)
    const c = hues[Math.floor(rng() * hues.length)]
    m.put(base, 0x465637)
    m.put(edge, c)
    m.put(tip, 0xc2c978)
    m.tri(
      base,
      tip,
      pt(s + u * r * 0.44 + v * 0.018, n + v * r * 0.44 - u * 0.018, h * 0.68),
      c,
    )
  }
}

// Tall, open-crowned trees along both sides of the path.
const blueGums = [
  1976, 1977, 1979, 1980, 2001, 2002, 2004, 2005, 2008, 2030, 2031, 2033,
]
function gum(m: Batch, s: number, n: number, seed: number) {
  const rng = seeded(seed * 513)
  const [x, z] = path(s, n)
  tree(m, x, z, () => seed / 4294967296, true)

  for(let j=0;j<6;j++){
    const a=rng()*tau
    tussock(m,s+.65*Math.cos(a),n+.65*Math.sin(a),rng)
  }
}

function bench(m: Batch, s: number, side: number, furniture?: Furniture[]) {
  const n = 2.91 * side
  furniture?.push({ p: path(s, n), type: 'seat', name: 'Rest on the bench' })
  const rail = (
    a: number,
    b: number,
    h: number,
    len: number,
    depth: number,
    thickness: number,
    tint: number,
  ) => {
    m.box(...pt(s + a, n + b * side, h), len, thickness, depth, tint, dx, dz)
  }
  for (const i of [-0.77, 0.77]) {
    for (const o of [-0.21, 0.21])
      rail(i, o, -0.09, 0.069, 0.068, o < 0 ? 0.57 : 1.13, 0x394c45)
    rail(i, 0, 0.375, 0.1, 0.64, 0.059, 0x34473e)
    rail(i, 0, 0.667, 0.078, 0.61, 0.051, 0x405549)
    rail(i, -0.22, 0.38, 0.057, 0.062, 0.3, 0x465a4d)
  }
  for (let i = 0; i < 4; i++)
    rail(
      0,
      0.245 - i * 0.157,
      0.425,
      2.12,
      0.135,
      0.058,
      i % 2 ? 0xaa7652 : 0x966346,
    )
  for (let i = 0; i < 3; i++)
    rail(
      0,
      0.245,
      0.61 + i * 0.15,
      2.12,
      0.065,
      0.128,
      i === 1 ? 0x9e6743 : 0xaf7751,
    )
  rail(0, 0.206, 0.947, 0.28, 0.022, 0.078, 0xccad71)
}

function lantern(m: Batch, s: number, side: number) {
  const n = 2.76 * side
  m.lights.push(pt(s,n,3.58))
  for (const [a, b, r1, r2] of [
    [-0.12, 0.14, 0.23, 0.22],
    [0.14, 0.82, 0.149, 0.094],
    [0.82, 3.16, 0.079, 0.057],
    [3.15, 3.27, 0.095, 0.17],
    [3.26, 3.36, 0.21, 0.26],
    [3.74, 3.88, 0.32, 0.1],
    [3.88, 4.02, 0.075, 0.021],
  ]) {
    m.rod(pt(s, n, a), pt(s, n, b), r1, 0x355146, 8, r2)
  }
  m.rod(pt(s, n, 3.36), pt(s, n, 3.74), 0.208, 0xf0dcaf, 8, 0.273)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      d = Math.cos(a),
      w = Math.sin(a)
    m.rod(
      pt(s + d * 0.21, n + w * 0.21, 3.32),
      pt(s + d * 0.28, n + w * 0.28, 3.76),
      0.018,
      0x31453e,
      4,
    )
  }
}

export const kitPosition=pt(1.4,-2.91)
export const kitAngle=Math.atan2(-dz,dx)
export function paintingKit(m: Batch) {
  bench(m,1.4,-1)
  // The brush tin, paint box and folded coat echo Bea's illustrated close-up.
  const seat = pt(1.4, -2.91, 0.483)
  function item(along: number, across: number, h: number): V {
    return [
      seat[0] + dx * along - dz * across,
      seat[1] + h,
      seat[2] + dz * along + dx * across,
    ]
  }
  for (const [i, c] of [0x314944, 0x425950, 0x516959].entries()) {
    m.box(
      ...item(-0.48 + i * 0.014, 0.022, i * 0.018),
      0.64 - i * 0.027,
      0.057,
      0.43 - i * 0.013,
      c,
      dx,
      dz,
    )
  }
  m.box(...item(-0.4, 0.015, 0.155), 0.072, 0.01, 0.41, 0xad7e54, dx, dz)
  m.box(...item(0.406, 0, 0.007), 0.54, 0.16, 0.338, 0x925632, dx, dz)
  m.box(...item(0.406, 0, 0.158), 0.56, 0.03, 0.356, 0xc38a55, dx, dz)
  m.box(...item(0.406, 0.172, 0.109), 0.076, 0.067, 0.019, 0xe2b675, dx, dz)
  m.rod(
    item(-0.03, 0.041, 0.003),
    item(-0.03, 0.041, 0.19),
    0.094,
    0x445e70,
    12,
    0.097,
  )
  m.rod(
    item(-0.03, 0.041, 0.187),
    item(-0.03, 0.041, 0.197),
    0.101,
    0xc5cdd1,
    12,
  )
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4
    const end = 0.31 + (j % 3) * 0.043
    const brush = (h: number): V =>
      item(-0.03 + Math.cos(a) * h * 0.37, 0.04 + Math.sin(a) * h * 0.35, h)
    m.rod(brush(0.071), brush(end), 0.011, 0xc29663, 5)
    m.rod(brush(end), brush(end + 0.039), 0.019, 0xd5d7cf, 5)
    m.rod(
      brush(end + 0.039),
      brush(end + 0.097),
      0.019,
      [0xc85938, 0x4e3931, 0xffc451][j % 3],
      5,
      0.008,
    )
  }
}

export function panhandle(
  batch: Batch,
  x: number,
  z: number,
  furniture: Furniture[],
): void {
  const center = station(x, z)
  const lateral = (z - oz) * dx - (x - ox) * dz
  if (Math.abs(lateral) > 230 || center < west - 272 || center > east + 272)
    return
  const dist = Math.hypot(x - ox, z - oz)
  walkway(batch, center, dist < 110)
  // Keep the same trees and resting spots when a district boundary passes the camera.
  for (let i = -20; i <= 61; i++) {
    const s = i * 14
    if (
      s < -245 ||
      s > east - 16 ||
      Math.abs(s - center) > 207 ||
      Math.abs(s - masonic) < 24 ||
      (s >= -23 && s <= 33)
    )
      continue
    const rng = seeded(i * 87149 + 71)
    const near = Math.hypot(s - center, lateral) < 92
    const side = i % 2 ? 1 : -1
    const treePosition = s + rng() * 4 - 2
    const n = side * (4.5 + rng() * 2.8)
    const seed = blueGums[Math.floor(rng() * blueGums.length)]
    if (near) gum(batch, treePosition, n, seed)
    else tree(batch, ...path(treePosition, n), () => seed / 4294967296, false)
    tree(batch, ...path(s + 4, -side * (6 + rng() * 6)), rng, near)
    if (i % 2) lantern(batch, s - 3, Math.abs(i % 4) === 1 ? 1 : -1)
    if (i % 4 === 0) bench(batch, s + 3, i % 8 === 0 ? -1 : 1, furniture)
    if (near) {
      for (let k = 0; k < 12; k++) {
        const a = s + rng() * 12 - 6
        if (Math.abs(a - s + 3) > 1 && Math.abs(a - s - 3) > 1.4)
          tussock(batch, a, (k % 2 ? 1 : -1) * (2.35 + rng() * 1.6), rng)
      }
    }
  }
  if (dist > 325) return
  const rng = seeded(974818)
  const placements: XY[] = [
    [-18, -1],
    [-14, 1],
    [-7, -1],
    [-4, 1],
    [-0.55, -1],
    [3.5, 1],
    [8.2, -1],
    [12.8, 1],
    [16.9, -1],
    [23.2, 1],
    [26, -1],
    [30, 1],
  ]
  placements.forEach(([s, side], i) => {
    const n = (4.22 + rng() * 1.79) * side
    if (dist < 128) gum(batch, s, n, blueGums[i])
    else tree(batch, ...path(s, n), () => blueGums[i] / 4294967296, false)
  })
  for (const side of [-1, 1]) {
    for (let s = -25; s < 31; s += 6 + rng() * 4) {
      const n = side * (12 + rng() * 8)
      tree(batch, ...path(s, n), rng, dist < 75)
    }
    if (dist > 100) continue
    for (let s = -8; s < 28; s += 0.68 + rng() * 1.3) {
      const n = side * (2.43 + rng() * 1.78)
      if (Math.abs(s - (side === 1 ? 6.5 : 1.4)) > 1.8)
        tussock(batch, s, n, rng)
    }
  }
  if(dist>=96)bench(batch,1.4,-1)
  bench(batch, 6.5, 1, furniture)
  bench(batch, 24, -1, furniture)
  lantern(batch, 4.8, -1)
  lantern(batch, 16.3, 1)
  lantern(batch, -12.4, 1)
}
