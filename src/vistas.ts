import {yardGate} from './bay-grid'
import { start } from './panhandle'
import { palm } from './trees'
import { Batch, surface, type V } from './geometry'
import { ground, type XY } from './terrain'

export const views: Record<string, [number, number, number]> = {
  h19: start,
  yard:[...yardGate,-1.593],
  grove:[-2513.32,57.49,-2.491],
  mina:[-3853.23,-1446.17,2.554],
  banquet:[376.64,1947.1,-2.214],
  w23:[376.64,1947.1,-2.214],
  hall:[-858.72,4910.4,-1.646],
  night:[561.91,-163.74,-1.301],
  mission:[164.62,1961.72,2.132],
  jazz:[-1123.24,-1436.3,-.78],
  workshop:[2782.66,1535.04,-2.788],
  hotel:[877.27,-2440.91,2.356],
  bread:[2823.04,3463.86,-.182],
  cafe:[-1319.87,900.84,.526],
  // The club's map pin is inside a closed courtyard. Enter at Fresno and Romolo.
  w13: [1194, -3166, 0.164],
  field: [-3212, -3930, -2.255],
  hill: [-2351, 1666, 2.32],
  shore: [-7981, 1021, -1.69],
  picnic: [-607, 1200, 2.55],
  pier: [-179, -4110, -2.695],
  park: [-4236, -15.8, -.833],
  square: [214, -1048, -1.45],
  ferry: [2246, -2759, 2.25],
  chinatown: [1042, -2757, 2.985],
}
export function meadow(x: number, z: number) {
  return (
    (z < -3775 && z > -4270 && x < -2780 && x > -4750) ||
    (x < -7875 && z > -1000) ||
    Math.hypot(x - 184, z + 1040) < 88
  )
}
export function placeDetails(m: Batch, x: number, z: number) {
  if (Math.hypot(x + 607, z - 1200) < 250) {
    for (let i = 0; i < 10; i++)
      palm(m, -615 + i * 6, 1175 - i * 2, 7 + ((i * 37) % 4))
    for (const [ox, oz, tint] of [
      [-602, 1191, 0xb65e47],
      [-610, 1187, 0xe6c16f],
      [-591, 1199, 0x60818d],
    ]) {
      m.quad(
        surface(ox, oz, 0.1),
        surface(ox + 3, oz, 0.1),
        surface(ox + 3, oz + 2, 0.1),
        surface(ox, oz + 2, 0.1),
        tint,
      )
      m.box(...surface(ox, oz, 0.12), 0.58, 0.39, 0.39, 0x8a6643)
    }
  }
  if (Math.hypot(x + 2355, z - 1670) < 165) {
    const start: XY = [-2358, 1656]
    for (let i = 0; i < 10; i++) {
      const a = surface(start[0] + i * 3, start[1] + i * 3, 1.17),
        b = surface(start[0] + (i + 1) * 3, start[1] + (i + 1) * 3, 1.17)
      m.rod(a, b, 0.081, 0x4a514e)
      m.rod(a, [a[0], a[1] - 1.36, a[2]], 0.082, 0x4a514e)
    }
  }
  if (Math.hypot(x - 1042, z + 2757) < 150) {
    for (let row = 0; row < 6; row++) {
      const x0 = 1034 + row * 2.05,
        z0 = -2778 - row * 12,
        y = ground(x0, z0)
      const point = (d: number): V => [
        x0 + d,
        y + 5.8 + 0.009 * d * d,
        z0 + d * 0.16,
      ]
      for (let d = -9; d < 9; d += 2) {
        const p = point(d)
        m.rod(p, point(d + 2), 0.022, 0x26333a, 3)
        m.bush(p[0], p[1] - 0.45, p[2], 0.34, 0.44, 0.34, 0xc63f2d)
        m.box(p[0], p[1] - 0.98, p[2], 0.17, 0.16, 0.17, 0xe4aa38)
      }
    }
  }
}
