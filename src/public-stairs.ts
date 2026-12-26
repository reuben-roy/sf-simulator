import type { Batch, V } from './geometry'
import { smallCrown } from './trees'
import type { Box } from './clearance'
import { distance, ground, seeded, type XY } from './terrain'

type Split = 'both' | 'upper' | 'none'

// Survey endpoints, ordered uphill. The two split flights share a landing.
// https://sisterbetty.org/stairways/greenstreet.htm
// https://www.sfstairways.com/stairways/
export const publicStairs = [
  stair('Green St', [1487.268, -3357.75], [1431.891, -3348.87], 'both'),
  stair('Moraga St', [-4438.071, 1512.93], [-4454.772, 1514.04], 'both'),
  stair('Chestnut St', [-192.501, -3618.6], [-153.825, -3624.15], 'upper'),
  stair('Kansas St', [1510.122, 1413.03], [1503.09, 1322.01], 'none'),
  stair('Harrison St', [755.061, 2798.31], [758.577, 2842.71], 'none'),
]

function stair(name: string, a: XY, b: XY, split: Split) {
  const length = distance(a, b),
    dx = (b[0] - a[0]) / length,
    dz = (b[1] - a[1]) / length
  const half = split === 'none' ? 1.53 : 2.52
  const point = (t: number, u: number): XY => [a[0] + dx * t - dz * u, a[1] + dz * t + dx * u]
  const elevation = (t: number, u = 0) => ground(...point(t, u))
  const bollards = [-5.1, -3.66, -2.15, -0.66, 0.66, 2.15, 3.66, 5.1]
  const steps = []
  for (let start = 0; start < length;) {
    let end = Math.min(length, start + 0.22)
    while (end < length && end - start < 1.6 && elevation(end) - elevation(start) < 0.143)
      end = Math.min(length, end + 0.02)
    if (length - end < 0.032) end = length
    const left = elevation(end, -half),
      right = elevation(end, half)
    const level = Math.max(left, right, elevation(end))
    const blend = Math.min(1, start / 11, (length - end) / 11)
    const y = ((left + right) / 2) * (1 - blend) + level * blend + 0.095
    const slope = ((right - left) / (2 * half)) * (1 - blend)
    const gap = Math.abs(end / length - 0.5)
    const median =
      split === 'none' || (split === 'upper' && end < length / 2)
        ? 0
        : Math.max(0, Math.min(0.72, (gap - 0.064) * 3))
    steps.push({ start, end, y, slope, median })
    start = end
  }
  return { name, a, b, length, dx, dz, half, steps, point, bollards }
}

function locate(x: number, z: number) {
  for (const flight of publicStairs) {
    const { a, dx, dz, length, half, steps } = flight
    const px = x - a[0],
      pz = z - a[1]
    if (Math.abs(px) > length + 6 || Math.abs(pz) > length + 6) continue
    const t = px * dx + pz * dz,
      u = pz * dx - px * dz
    if (t < -0.4 || t > length + 0.4 || Math.abs(u) > 5.3) continue
    const step =
      Math.abs(u) <= half + 0.2 && t >= 0 && t <= length ? steps.find((s) => t <= s.end) : undefined
    return { flight, t, u, step }
  }
}

export function stairHeight(x: number, z: number) {
  const at = locate(x, z)
  if (at?.step && Math.abs(at.u) <= at.flight.half) return at.step.y + at.step.slope * at.u + 0.015
}

export function stairBarrier(x: number, z: number) {
  const at = locate(x, z)
  if (!at) return false
  const { flight, t, u, step } = at
  if (Math.abs(t - 0.1) < 0.32 || Math.abs(t - flight.length + 0.1) < 0.32)
    if (flight.bollards.some((p) => Math.abs(u - p) < 0.3)) return true
  return (
    !!step &&
    (Math.abs(u) >= flight.half - 0.21 || (step.median > 0 && Math.abs(u) < step.median + 0.17))
  )
}

const iron = 0x294548
export function stairways(m: Batch, posts: Box[], x: number, z: number) {
  for (const f of publicStairs) {
    const { a, dx, dz, half, length, point, steps } = f
    if (distance(a, [x, z]) > length + 300) continue
    const angle = Math.atan2(dx, dz),
      random = seeded(a[0] * 100)
    const vertex = (t: number, u: number, y: number): V => {
      const [x, z] = point(t, u)
      return [x, y, z]
    }
    for (const side of [-1, 1]) {
      posts.push({
        p: point(length / 2, side * half),
        angle,
        width: 0.08,
        length: length / 2,
        reason: 'Handrail',
      })
      const t = side < 0 ? 0.1 : length - 0.1
      for (const u of f.bollards) {
        const p = point(t, u),
          y = stairHeight(...p) ?? ground(...p) + 0.085
        posts.push({ p, angle, width: 0.105, length: 0.105, reason: 'Bollard' })
        m.box(p[0], y - 0.4, p[1], 0.22, 1.27, 0.22, iron, dx, dz, false)
        m.box(p[0], y + 0.63, p[1], 0.228, 0.1, 0.228, 0xf8c657, dx, dz, false)
        m.box(p[0], y + 0.87, p[1], 0.236, 0.045, 0.236, 0x597472, dx, dz, false)
      }
    }
    function garden(t: number, u: number, base: number, size: number) {
      const [x, z] = point(t, u)
      const tint = random() < 0.5 ? 0x557645 : 0x79944d
      m.bush(x, base + size * 0.21, z, size * 0.82, size * 0.57, size * 0.82, tint)
      smallCrown(m, [x, base, z], seeded(x * 83131 + z * 33773), size, size * 1.18, 0xb2c78a, false)
      if (random() < 0.6)
        m.bush(x, base + size + 0.045, z, 0.12, 0.09, 0.12, random() < 0.5 ? 0xec9160 : 0xeab0bf)
    }
    for (const end of [0, length])
      for (const side of [-1, 1]) {
        for (let n = 0; n < 4; n++) {
          const t = end === 0 ? 1.04 + n * 0.85 : length - 1.04 - n * 0.85
          const u = (half + 1.72 + random() * 0.45) * side
          garden(t, u, ground(...point(t, u)), 0.86)
        }
      }
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i],
        { start, end, median } = s
      const at = (t: number, u: number, h = 0) => vertex(t, u, s.y + s.slope * u + h)
      const tint =
        f.name === 'Harrison St' && start > length / 2
          ? 0x9a7050
          : i % 5 === 0
            ? 0xc5bfb0
            : 0xd4cdbf
      const lip = Math.min(end, start + 0.044)
      m.quad(at(lip, -half), at(end, -half), at(end, half), at(lip, half), tint)
      m.quad(at(start, -half), at(lip, -half), at(lip, half), at(start, half), 0xf1e4ca)
      m.quad(
        at(start, -half, -0.48),
        at(start, -half),
        at(start, half),
        at(start, half, -0.48),
        0xa39a8c,
      )
      for (const side of [-1, 1]) {
        const u = side * half
        m.quad(at(start, u, -2), at(start, u), at(end, u), at(end, u, -2), 0x948b80)
        if (i % 4 === 0 || i === steps.length - 1) {
          const t = (start + end) / 2,
            top = at(t, u, 1)
          m.rod(at(t, u, -0.1), top, 0.043, iron)
          const prev = steps[i % 4 === 0 ? i - 4 : i - (i % 4)]
          if (prev)
            m.rod(
              vertex((prev.start + prev.end) / 2, u, prev.y + prev.slope * u + 1),
              top,
              0.049,
              iron,
            )
        }
        if (i % 3 === 0) {
          const offset = side * (half + 0.72)
          garden(start, offset, ground(...point(start, offset)), 0.56 + random() * 0.26)
        }
      }
      if (median > 0) {
        m.box(
          ...at((start + end) / 2, 0, -0.36),
          end - start,
          0.59,
          median * 2,
          0x9a806a,
          dx,
          dz,
          false,
        )
        if (median > 0.32 && i % 2 === 0) garden((start + end) / 2, 0, s.y + 0.23, median * 0.87)
      }
    }
  }
}
