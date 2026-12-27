import type { Building, Collider } from './buildings'
import type { StreetWall } from './stoops'
import type { Batch, V } from './geometry'
import { lettering } from './local-signs'

export const halls = new WeakMap<Building, number>()
const limestone = 0xead8ae,
  bronze = 0x94613d,
  copper = 0x407974,
  navy = 0x163e4a
const colors = [0x922f22, 0x255461, 0xb66137, 0x385d52]
const names = [
  'HARBOR LIGHTS',
  'BAY CITY',
  'NORTH WHARF',
  'PACIFIC COLD STORAGE',
  'THE LANDING',
  'BAY EXCHANGE',
  'OCEANIC',
  'PIER MARKET',
  'PORT OF SAN FRANCISCO',
]

export function dial(
  m: Batch,
  point: (u: number, v: number, d: number) => V,
  r: number,
) {
  const p = (angle: number, radius: number, d: number) =>
    point(Math.sin(angle) * r * radius, Math.cos(angle) * r * radius, d * r)
  m.rod(point(0, 0, 0), point(0, 0, r * 0.15), r, navy, 36)
  m.rod(point(0, 0, r * 0.15), point(0, 0, r * 0.19), r * 0.9, 0xffe3ac, 36)
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18,
      b = ((i + 1) * Math.PI) / 18
    m.tri(point(0, 0, r * 0.19), p(a, 0.91, 0.19), p(b, 0.91, 0.19), 0xffe3ac)
    m.quad(p(a, 0.9, 0.19), p(a, 1, 0.15), p(b, 1, 0.15), p(b, 0.9, 0.19), navy)
  }
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6
    m.rod(p(t, 0.68, 0.23), p(t, 0.84, 0.23), 0.036 * r, navy, 5)
  }
  for (const [angle, length] of [
    [-1.1, 0.49],
    [1.05, 0.73],
  ])
    m.rod(p(0, 0, 0.26), p(angle, length, 0.26), r * 0.049, navy, 6)
  m.rod(point(0, 0, r * 0.26), point(0, 0, r * 0.31), r * 0.089, bronze, 8)
}

export function portHall(
  face: StreetWall,
  id: number,
  w: number,
  top: number,
  depth: number,
  collider?: Collider,
) {
  const { solid: m, at, rail, lintel, paths } = face
  const mid = w / 2,
    accent = colors[id % 4],
    hero = id === 8
  const rise = w * (hero ? 0.345 : id % 2 ? 0.196 : 0.258)
  const eave = top + 0.06,
    peak = eave + rise
  const start = at(0, top),
    end = at(w, top)
  if (collider)
    (collider.gables ??= []).push({
      ax: start[0],
      az: start[2],
      dx: (end[0] - start[0]) / w,
      dz: (end[2] - start[2]) / w,
      w,
      rise,
      depth,
    })
  const rod = (
    a: number,
    y: number,
    b: number,
    v: number,
    d: number,
    r: number,
    color: number,
  ) => m.rod(at(a, y, d), at(b, v, d), r, color, 6)
  for (const d of [0, -depth])
    m.tri(at(0, eave, d), at(mid, peak, d), at(w, eave, d), limestone)
  for (const a of [0, w]) {
    m.quad(
      at(a, eave, 0.41),
      at(mid, peak, 0.41),
      at(mid, peak, -depth),
      at(a, eave, -depth),
      copper,
    )
    for (let d = 0.24; d >= -depth; d -= 1.28)
      rod(a, eave, mid, peak, d, 0.046, 0x284d4d)
    rod(a, eave, mid, peak, 0.42, 0.192, navy)
    rod(a, eave - 0.2, mid, peak - 0.2, 0.43, 0.086, bronze)
    const u = a === 0 ? 0.32 : w - 0.32
    rail(
      u - 0.32,
      u + 0.32,
      lintel - 0.11,
      eave - lintel + 0.44,
      0.51,
      limestone,
    )
    rail(u - 0.45, u + 0.45, eave + 0.33, 0.2, 0.67, accent)
    rail(u - 0.14, u + 0.14, lintel, eave - lintel + 0.31, 0.59, accent)
  }
  rail(0, w, lintel - 0.16, 0.34, 0.57, navy)
  rail(0, w, lintel + 0.18, 0.12, 0.45, bronze)
  rail(0, w, eave - 0.1, 0.19, 0.43, limestone)
  if (eave > lintel + 0.6) {
    const n = Math.ceil(w / 3.4)
    const step = (w - 1.19) / n
    for (let i = 0; i < n; i++) {
      const a = 0.595 + i * step
      rail(a, a + step, lintel + 0.21, eave - lintel - 0.28, 0.25, limestone)
      const nRows = Math.max(1, Math.round((eave - lintel) / 2.64))
      const level = (eave - lintel - 0.5) / nRows
      for (let j = 0; j < nRows; j++) {
        const y = lintel + 0.38 + j * level
        rail(a + 0.19, a + step - 0.19, y, level - 0.25, 0.127, navy, 0.22)
        for (let k = 0; k < 3; k++) {
          const u = a + 0.28 + (k * (step - 0.51)) / 3
          rail(
            u,
            u + (step - 0.51) / 3 - 0.06,
            y + 0.09,
            level - 0.45,
            0.06,
            (k + i * 3 + j) % 7 ? 0x46616a : 0xb88951,
            0.304,
          )
        }
        rail(
          a + 0.16,
          a + step - 0.16,
          y + level * 0.59,
          0.071,
          0.117,
          navy,
          0.29,
        )
        rail(a + 0.09, a + step - 0.09, y - 0.073, 0.113, 0.527, accent)
      }
      rail(
        a - 0.11,
        a + 0.11,
        lintel + 0.24,
        eave - lintel - 0.23,
        0.43,
        accent,
      )
    }
  }
  const center = eave + rise * 0.071,
    rx = w * 0.307,
    ry = rise * 0.665
  const arch = (i: number, k: number, d: number) =>
    at(
      mid + Math.cos((i * Math.PI) / 30) * rx * k,
      center + Math.sin((i * Math.PI) / 30) * ry * k,
      d,
    )
  for (let i = 0; i < 30; i++) {
    m.tri(
      at(mid, center, 0.08),
      arch(i, 1, 0.08),
      arch(i + 1, 1, 0.08),
      [0x48717a, 0x537782, 0x395c6a][Math.floor(i / 3) % 3],
    )
    for (const k of [0.63, 1])
      m.rod(
        arch(i, k, 0.16),
        arch(i + 1, k, 0.16),
        k === 1 ? 0.128 : 0.056,
        navy,
        5,
      )
    if (i % 3 === 0)
      m.rod(at(mid, center, 0.16), arch(i, 1, 0.16), 0.077, navy, 6)
  }
  rail(mid - rx, mid + rx, center - 0.1, 0.19, 0.29, navy)
  const sw = hero ? w * 0.721 : w * 0.56,
    sh = Math.min(rise * 0.27, sw / 6)
  const sy = eave + 0.11
  rail(
    mid - sw / 2 - 0.12,
    mid + sw / 2 + 0.12,
    sy - 0.109,
    sh + 0.21,
    0.49,
    bronze,
  )
  paths?.signs.add(
    'wharf-' + id,
    lettering(names[id], hero ? navy : accent, 2),
    at(mid + sw / 2, sy, 0.51),
    at(mid - sw / 2, sy, 0.51),
    at(mid - sw / 2, sy + sh, 0.51),
    at(mid + sw / 2, sy + sh, 0.51),
  )
  if (hero || id === 7)
    dial(
      m,
      (u, v, d) => at(mid + u, eave + rise * 0.525 + v, 0.27 + d),
      rise * 0.204,
    )
  if (hero || id % 2 === 1) {
    const count = 31
    for (let j = 0; j < count; j++) {
      const a = (w * j) / count,
        b = (w * (j + 1)) / count,
        color = j % 2 ? limestone : accent
      m.quad(
        at(a, lintel + 0.07, 0.53),
        at(b, lintel + 0.07, 0.53),
        at(b, lintel - 0.34, 1.92),
        at(a, lintel - 0.34, 1.92),
        color,
      )
      m.quad(
        at(a, lintel - 0.34, 1.92),
        at(b, lintel - 0.34, 1.92),
        at(b, lintel - 0.61, 1.92),
        at(a, lintel - 0.61, 1.92),
        color,
      )
    }
    for (let j = 0; j < 5; j++)
      m.rod(
        at((w * j) / 4, lintel + 0.45, 0.32),
        at((w * j) / 4, lintel - 0.32, 1.89),
        0.038,
        navy,
        5,
      )
  }
}
