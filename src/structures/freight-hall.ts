import type { Building, Gable } from '../buildings'
import type { Batch, V } from '../geometry'
import type { Props } from '../simready'
import { lettering, type SignWriter } from '../local-signs'
import { ground } from '../terrain'

const navy = 0x243e4b,
  zinc = 0xa7b6b9,
  cream = 0xeee0c2,
  rust = 0xb74b32,
  yellow = 0xf4b22e

export const freightPiers = new Map([
  [2774, 7],
  [2770, 8],
  [2768, 10],
  [2783, 12],
  [2749, 13],
])

export function freightHall(
  b: Building,
  number: number,
  m: Batch,
  signs: SignWriter,
  kit: Props<'yard'>,
) {
  const [h, x, z] = b,
    w = -2 * b[3],
    d = -2 * b[4],
    y = ground(x, z),
    front = z + d / 2
  const bays = w > 20 ? 2 : 1,
    span = w / bays
  const trim = number % 2 ? rust : 0x216b6d
  const gables: Gable[] = []
  const box = (
    u: number,
    v: number,
    t: number,
    a: number,
    l: number,
    r: number,
    c: number,
  ) => m.box(x + u, y + v, front + t, a, l, r, c)
  box(0, -1.1, -d / 2 - 0.29, w, h + 1.1, d - 0.58, navy)
  for (const side of [-1, 1]) {
    for (let i = 0; i < d; i += 0.32)
      box((side * w) / 2, 0, -i - 0.18, 0.11, h, 0.079, 0x536f78)
    for (let i = 0; i <= d; i += 3)
      box((side * w) / 2, 0, -i, 0.33, h, 0.21, trim)
    box((side * w) / 2, h - 0.35, -d / 2, 0.42, 0.48, d, cream)
    box((side * w) / 2, 0.3, -d / 2, 0.24, 0.85, d, 0x838581)
  }
  for (let i = 0; i < bays; i++) {
    const u = -w / 2 + span * (i + 0.5),
      rise = span * 0.21
    kit.stamp(
      m,
      'portal',
      [x + u, y + 0.04, front - 0.025],
      [span, h - 0.05, 1.07],
    )
    const q = (a: number, v: number, t = 0): V => [x + u + a, y + v, front + t]
    const half = span / 2
    gables.push({
      ax: x + u + half,
      az: front,
      dx: -1,
      dz: 0,
      w: span,
      rise,
      depth: d,
    })
    for (const t of [0, -d])
      m.tri(q(-half, h, t), q(half, h, t), q(0, h + rise, t), trim)
    for (const s of [-1, 1]) {
      m.quad(
        q(0, h + rise, 0.21),
        q(half * s, h, 0.21),
        q(half * s, h, -d - 0.1),
        q(0, h + rise, -d - 0.1),
        0x526772,
      )
      for (let a = 0; a < d; a += 1.14)
        m.rod(q(0, h + rise, -a), q(half * s, h, -a), 0.058, zinc, 4)
      m.rod(q(0, h + rise, 0.21), q(half * s, h, 0.21), 0.18, cream, 4)
      box(u + s * (half - 0.23), -0.25, 0, 0.43, h + 0.44, 0.65, trim)
      box(u + s * (half - 0.23), 0.11, 0.35, 0.31, 1.28, 0.1, navy)
      for (let a = 0; a < 4; a++)
        box(
          u + s * (half - 0.23),
          0.2 + a * 0.32,
          0.417,
          0.31,
          0.16,
          0.04,
          yellow,
        )
    }
    for (let a = -half + 0.61; a < half - 0.4; a += 0.42) {
      const high = rise * (1 - Math.abs(a) / half)
      if (high > 0.25)
        box(u + a, h + 0.045, 0.044, 0.05, high - 0.17, 0.09, 0x793c32)
    }
    const signW = span * 0.64,
      signH = signW / 6
    const title = 'PIER  ' + (number + i) + '   /   FREIGHT'
    box(u, h * 0.689, 0.11, signW + 0.2, signH + 0.2, 0.24, cream)
    signs.add(
      title,
      lettering(title, navy, 2),
      q(-signW / 2, h * 0.689 + 0.1, 0.245),
      q(signW / 2, h * 0.689 + 0.1, 0.245),
      q(signW / 2, h * 0.689 + 0.1 + signH, 0.245),
      q(-signW / 2, h * 0.689 + 0.1 + signH, 0.245),
    )
    const doorH = h * 0.31
    for (let j = 0; j < 16; j++)
      box(
        u,
        0.18 + (j * doorH) / 16,
        -0.052,
        span * 0.405,
        doorH / 16 - 0.018,
        0.09,
        j < 2 ? navy : 0x597582,
      )
    for (const side of [-1, 1]) {
      box(u + side * span * 0.19, 0.18, -0.005, 0.11, doorH, 0.15, navy)
      box(u + side * span * 0.255, 0.1, 0.47, 0.16, 1.05, 0.16, yellow)
      for (const v of [0.5, 0.87])
        box(u + side * span * 0.255, v, 0.47, 0.17, 0.18, 0.17, navy)
    }
    const roof = h * 0.56
    kit.stamp(
      m,
      'truss',
      [x + u, y + roof - 0.7, front + 0.87],
      [span * 0.85, 0.78, 1.98],
    )
    box(u, roof + 0.07, 0.91, span * 0.86, 0.13, 2.11, trim)
    box(u, roof + 0.12, 1.965, span * 0.86, 0.13, 0.086, cream)
    for (const s of [-1, 1]) {
      m.rod(
        q(s * span * 0.37, roof + 1, 0.07),
        q(s * span * 0.37, roof + 0.17, 1.89),
        0.046,
        navy,
        6,
      )
      box(u + s * span * 0.33, 0.2, 0.18, span * 0.28, 0.63, 0.47, 0x515b60)
      box(u + s * span * 0.31, roof - 0.56, 1.91, 0.85, 0.135, 0.11, 0xffe297)
    }
    for (let n = -3; n <= 3; n++) {
      box(u + n * 0.68, h + 0.42, 0.12, 0.59, 0.73, 0.12, navy)
      box(
        u + n * 0.68,
        h + 0.49,
        0.2,
        0.49,
        0.59,
        0.06,
        n % 3 ? 0x70909d : 0x96b7ba,
      )
    }
  }
  return gables
}
