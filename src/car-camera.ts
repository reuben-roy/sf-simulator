import { MathUtils } from 'three'
import type { District, VehicleState } from './driving'
import { bodies, parkedModel, type Body } from './lineup'

const { smoothstep } = MathUtils

// The chase lens is vertical. Keep the wider view for narrow screens, tall
// vehicles, backing up, looking sideways and deliberate zoom adjustments.
export function chaseFrame(
  v: VehicleState,
  body: Body,
  aspect: number,
  pan: number,
  zoom: number,
  rush: number,
  reduced: boolean,
) {
  if (v.mode === 'bike')
    return {
      back: 4.1 + Math.abs(v.speed) * 0.035 + zoom,
      height: 2.41,
      aim: 1.03,
      fov: 63,
      low: 0,
    }
  const size = bodies[body]
  const high = Math.max(0, size.height - 1.56)
  const low =
    reduced || v.guided
      ? 0
      : smoothstep(aspect, 0.88, 1.48) *
        smoothstep(v.speed, -2, 0) *
        (1 - smoothstep(Math.abs(pan), 0.25, 1.3)) *
        (1 - smoothstep(high, 0.1, 0.72)) *
        (1 - smoothstep(Math.abs(zoom), 0, 1.65))
  return {
    back:
      6.35 +
      (size.length - 4.5) * 0.52 +
      high * 0.72 -
      rush * 0.49 +
      zoom +
      low * (0.85 - 0.13 * rush),
    height: 2.79 + high * 1.23 - 0.76 * rush - low * (0.73 - 0.61 * rush),
    aim: 0.89 + high * 0.34 + 0.17 * rush,
    fov: 63 + 6.7 * rush - low * (12 - 0.8 * rush),
    low,
  }
}

// Project nearby chassis onto the boom. Ease up as the sight line nears
// the side or either bumper, including when a parked car has been shunted.
export function trafficLift(
  [x, z]: VehicleState['p'],
  angle: number,
  reach: number,
  area: District,
) {
  const s = Math.sin(angle),
    c = Math.cos(angle)
  let lift = 0
  function check(
    dx: number,
    dz: number,
    yaw: number,
    halfWidth: number,
    halfLength: number,
  ) {
    const back = -dx * s - dz * c
    if (back <= 0) return
    const cross = Math.abs(Math.sin(yaw - angle)),
      along = Math.abs(Math.cos(yaw - angle))
    const side =
      Math.abs(dx * c - dz * s) - halfWidth * along - halfLength * cross
    const gap = back - halfLength * along - halfWidth * cross - reach
    lift = Math.max(lift, 1 - smoothstep(Math.max(side, gap), -0.27, 0.94))
  }
  for (const car of area.parked) {
    const dx = car.p[0] - x,
      dz = car.p[1] - z
    if (dx * dx + dz * dz > (reach + 5) ** 2) continue
    const body = bodies[parkedModel(car)]
    check(dx, dz, car.angle, body.width * 0.5, body.length * 0.5)
  }
  if (area.dynamic)
    for (const car of area.dynamic) {
      if (car.length < 1 || car.width < 0.6) continue
      const dx = car.p[0] - x,
        dz = car.p[1] - z
      if (dx * dx + dz * dz > (reach + car.length + 2) ** 2) continue
      check(dx, dz, car.angle, car.width, car.length)
    }
  return lift
}
