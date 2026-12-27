import type { Paving } from './paving'
import type { Box } from './clearance'
import { type Batch, type Parts, type V, surface } from './geometry'
import type { SignWriter } from './local-signs'
import { fixture } from './structures/catalog'
import {
  along,
  distance,
  ground,
  nearAsphalt,
  type Road,
  type XY,
} from './terrain'
import { palm } from './trees'

function banner(g: CanvasRenderingContext2D) {
  g.scale(6, 0.5)
  g.fillStyle = '#0c4255'
  g.fillRect(0, 0, 128, 256)
  g.fillStyle = '#ffb656'
  g.beginPath()
  g.arc(57, 133, 44, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#e25a38'
  g.fillRect(0, 144, 128, 39)
  g.fillStyle = '#093749'
  g.fillRect(0, 153, 128, 5)
  for (const x of [32, 78]) {
    g.fillRect(x, 98, 5, 86)
    g.fillRect(x + 11, 98, 5, 86)
    for (let y = 105; y < 160; y += 17) g.fillRect(x, y, 14, 5)
  }
  g.strokeStyle = '#093749'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(0, 137)
  g.quadraticCurveTo(25, 128, 37, 100)
  g.quadraticCurveTo(63, 170, 84, 100)
  g.quadraticCurveTo(105, 146, 128, 147)
  g.stroke()
  g.fillStyle = '#fbedd0'
  g.textAlign = 'center'
  g.font = 'bold 52px Georgia'
  g.fillText('SF', 64, 64)
  g.font = 'bold 15px Arial'
  g.fillText('BAY  LIGHT', 64, 218)
  g.fillRect(19, 230, 90, 2)
}

function lantern(
  m: Batch,
  r: Road,
  t: number,
  side: number,
  posts: Box[],
  signs: SignWriter,
  parts?: Parts,
) {
  const d = side * (r.width + 0.76)
  const p = along(r, t, d)
  const post = {
    p,
    angle: Math.atan2(r.dx, r.dz),
    width: 0.14,
    length: 0.14,
    reason: 'Street light',
  }
  posts.push(post)
  const start = m.count
  const at = (across: number, h: number): V =>
    surface(...along(r, t, d + across), h)
  const pole = 0x293f42,
    bronze = 0x976b40
  m.rod(at(0, 0.16), at(0, 0.95), 0.17, pole, 6, 0.115)
  m.rod(at(0, 0.94), at(0, 6.28), 0.093, pole, 6, 0.063)
  for (const y of [0.34, 0.92, 5.94])
    m.rod(at(0, y), at(0, y + 0.09), 0.12, bronze, 6)
  m.rod(at(0, 6.2), at(-side * 1.05, 6.32), 0.066, pole, 4)
  m.rod(
    at(-side * 0.98, 5.78),
    at(-side * 0.98, 6.16),
    0.149,
    0xffe6ab,
    6,
    0.23,
  )
  m.rod(at(-side * 0.98, 6.16), at(-side * 0.98, 6.37), 0.34, pole, 6, 0.06)
  m.lights.push(at(-side * 0.98, 5.78))
  for (const h of [3.18, 5.47])
    m.rod(at(0, h), at(-side * 1.32, h), 0.038, bronze, 4)
  const a = side > 0 ? -0.15 : 1.21,
    b = side > 0 ? -1.21 : 0.15
  const owner = parts && fixture(post)
  if (owner && parts) {
    m.mark(owner, parts, start)
    signs.owner = owner
  }
  signs.add(
    'pier-light',
    banner,
    at(a, 3.18),
    at(b, 3.18),
    at(b, 5.47),
    at(a, 5.47),
  )
  signs.owner = undefined
}

export function pierWalk(
  m: Batch,
  r: Road,
  x: number,
  z: number,
  posts: Box[],
  trunks: XY[],
  signs: SignWriter,
  parts?: Parts,
) {
  const here: XY = [x, z]
  const clear = (p: XY) =>
    distance(here, p) < 169 &&
    !nearAsphalt(...p, 0.45) &&
    !trunks.some((q) => distance(p, q) < 2.75) &&
    !posts.some((q) => distance(p, q.p) < 1.7)
  for (const side of [-1, 1]) {
    for (let t = 23; t < r.len - 12; t += 24) {
      const p = along(r, t, side * (r.width + 0.76))
      if (clear(p)) lantern(m, r, t, side, posts, signs, parts)
      if (side < 0) continue
      const xy = along(r, t + 10, r.width + 0.825)
      if (!clear(xy)) continue
      trunks.push(xy)
      palm(m, ...xy, 8.7 + 1.64 * Math.sin(t * 0.43))
      const y = ground(...xy)
      m.box(
        xy[0],
        y + 0.17,
        xy[1],
        1.37,
        0.037,
        1.27,
        0x534c3c,
        r.dx,
        r.dz,
        false,
      )
      for (const s of [-1, 1]) {
        const [u, v] = along(r, t + 10 + 0.61 * s, r.width + 0.825)
        m.box(u, y + 0.209, v, 0.066, 0.017, 1.27, 0xa89678, r.dx, r.dz, false)
      }
    }
  }
}

export function pierRails(
  m: Paving['trim'],
  r: Road,
  start: number,
  end: number,
) {
  const p = (t: number, d: number, y: number) => surface(...along(r, t, d), y)
  for (const side of [-1, 1])
    for (const gauge of [-0.71, 0.71]) {
      const d = side * 1.82 + gauge
      const line = (a: number, b: number, h: number, c: number) =>
        m.quad(
          p(start, d + a, h),
          p(end, d + a, h),
          p(end, d + b, h),
          p(start, d + b, h),
          c,
        )
      line(-0.106, 0.106, 0.075, 0x423f38)
      line(-0.037, 0.038, 0.081, 0xa19888)
      line(0.038, 0.063, 0.084, 0x201f20)
    }
}
