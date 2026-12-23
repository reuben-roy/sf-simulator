import assert from 'node:assert/strict'
import { test } from 'node:test'
import geography from '../src/geography.json'
import type { Point } from '../src/places'
import { contains, park, project } from '../src/terrain'

const rings = geography.parks.map((points) => {
  const ring = points.map((p) => project(p as Point))
  const xs = ring.map(([x]) => x)
  const zs = ring.map(([, z]) => z)
  return {
    ring,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...zs),
    bottom: Math.max(...zs),
  }
})

test('park coverage matches the original polygons at every 16 m terrain cell', () => {
  const first = -9600 + 8
  const size = 1200
  const expected = new Uint8Array(size * size)
  const index = (v: number) => Math.max(0, Math.ceil((v - first) / 16))
  for (const { ring, left, right, top, bottom } of rings) {
    for (let j = index(top); j < size && first + j * 16 <= bottom; j++)
      for (let i = index(left); i < size && first + i * 16 <= right; i++)
        if (contains(ring, first + i * 16, first + j * 16))
          expected[j * size + i] = 1
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = first + i * 16
      const z = first + j * 16
      if (park(x, z) !== Boolean(expected[j * size + i]))
        assert.fail(`Park mismatch at ${x}, ${z}`)
    }
})

test('off-grid park queries preserve exact polygon and row boundaries', () => {
  function check(x: number, z: number) {
    const expected = rings.some(
      ({ ring, left, right, top, bottom }) =>
        x >= left &&
        x <= right &&
        z >= top &&
        z <= bottom &&
        contains(ring, x, z),
    )
    assert.equal(park(x, z), expected, `Park mismatch at ${x}, ${z}`)
  }
  for (const { ring } of rings) {
    for (const [x, z] of ring) {
      check(x, z)
      const row = Math.round(z / 32) * 32
      for (const dz of [-0.0001, 0, 0.0001]) check(x, row + dz)
    }
  }
})
