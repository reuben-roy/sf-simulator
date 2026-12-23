import { obstacle, type staticDistrict } from './locomotion'
import { type entrance, type XY } from './terrain'
import { views } from './vistas'

export const cartStops = new Set([
  'field',
  'pier',
  'ferry',
  'park',
  'square',
  'shore',
  'cafe',
  'picnic',
])

export function cartPosition(
  key: string,
  { at: [x, z], road, side }: ReturnType<typeof entrance>,
  direction: number,
  district: ReturnType<typeof staticDistrict>,
): XY | undefined {
  if (!cartStops.has(key)) return
  const view = views[key]
  const yaw = view?.[2] ?? Math.atan2(road.dx * direction, road.dz * direction)
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const offsets = view
    ? key==='pier'?[3.63,-3.63,4.08,-4.08]:key==='park'?[-4.26,4.26,-3.14,3.14]:key==='field'?[6.15,5.92,6.32,6.45]:[5.35,-5.35,6,-6]
    : Array.from({ length: 7 }, (_, i) => side * direction * (0.44 + i * 0.32))
  for (const forward of key==='pier'?[7,6,5]:key==='field'?[8.25,8,7]:[10, 8, 6]) {
    for (const offset of offsets) {
      const a = x + dx * forward + dz * offset
      const b = z + dz * forward - dx * offset
      if (clear(a, b)) return [a, b]
    }
  }

  function clear(a: number, b: number) {
    for (let i = 1; i <= 64; i++)
      if (obstacle([x + ((a - x) * i) / 64, z + ((b - z) * i) / 64], district))
        return false
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      if (obstacle([a + Math.cos(angle), b + Math.sin(angle)], district))
        return false
    }
    return true
  }
}
