import {halls} from './port-halls'
import type { Batch, V } from './geometry'
import { along, streets, type Road } from './terrain'

// The two carriageways are separate roads. Only the eastern one has the pier walk.
export function isPierFront(r: Road) {
  return (
    r.name === 'The Embarcadero' &&
    Math.hypot(r.a[0] - 1837.11, r.a[1] + 3446.55) < 2 &&
    Math.hypot(r.b[0] - 1605.93, r.b[1] + 3770.67) < 2
  )
}

// Original infill on the broad decks. Keep the gaps between piers open to the bay.
// Each row gives the two stations along the road, setback, depth and roof height.
const parcels = [
  [22, 40, 14, 19, 9],
  [42, 63, 13, 17, 6.5],
  [145, 167, 14, 21, 9.2],
  [169, 185, 13.2, 18, 12.1],
  [188, 210, 13, 23, 8.3],
  [227, 243, 13.5, 15, 10],
  [245, 260, 13, 18, 13.6],
  [262, 285, 13.5, 19, 9.7],
]

export function pierHalls() {
  const road = streets().find(isPierFront)
  if (!road) return []
  return parcels.map(([a, b, front, depth, height],i) => {
    const [x, z] = along(road, (a + b) / 2, front + depth / 2)
    const corners = [
      [a, front],
      [b, front],
      [b, front + depth],
      [a, front + depth],
    ]
    const parcel = [
      height,
      x,
      z,
      ...corners.flatMap(([t, d]) => {
        const [u, v] = along(road, t, d)
        return [u - x, v - z]
      }),
    ]
    halls.set(parcel,i)
    return parcel
  })
}

export function pierCanopies(
  m: Batch,
  at: (s: number, y: number, depth: number) => V,
  width: number,
  y: number,
  seed: number,
) {
  const count = Math.max(1, Math.round(width / 6.134))
  const shades = [0x125660, 0xc05537, 0xb9853d, 0x334963]
  for (let j = 0; j < count; j++) {
    const a = (j * width) / count + 0.24,
      b = ((j + 1) * width) / count - 0.24
    const shade = shades[(seed + j) % shades.length]
    const stripes = 13
    for (let i = 0; i < stripes; i++) {
      const u = a + ((b - a) * i) / stripes,
        v = a + ((b - a) * (i + 1)) / stripes
      const c = j % 2 === 0 && i % 2 ? 0xf9eaca : shade
      m.quad(
        at(u, y + 0.18, 0.12),
        at(v, y + 0.18, 0.12),
        at(v, y - 0.23, 1.51),
        at(u, y - 0.23, 1.51),
        c,
      )
      m.quad(
        at(u, y - 0.23, 1.51),
        at(v, y - 0.23, 1.51),
        at(v, y - 0.42, 1.51),
        at(u, y - 0.42, 1.51),
        c,
      )
    }
    for (const u of [a, b])
      m.tri(
        at(u, y + 0.18, 0.12),
        at(u, y - 0.23, 1.51),
        at(u, y - 0.23, 0.12),
        shade,
      )
  }
}
