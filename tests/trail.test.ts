import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshLambertMaterial } from 'three'
import { Batch } from '../src/geometry'
import { onTrail, panhandle, start } from '../src/panhandle'
import type { Furniture } from '../src/streetscape'
import { ground, type XY } from '../src/terrain'

test('Panhandle walkers keep a continuous trail and usable benches across district changes', () => {
  const [ox, oz, yaw] = start
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  function at(s: number): XY {
    return [ox + s * dx, oz + s * dz]
  }
  const material = new MeshLambertMaterial()
  for (const center of [-210, -80, 0, 55, 110, 290, 405, 495, 710, 814]) {
    const batch = new Batch()
    const furniture: Furniture[] = []
    panhandle(batch, ...at(center), furniture)
    const mesh = batch.mesh(material)
    const positions = mesh.geometry.getAttribute('position')
    const rows = new Set<number>()
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i)
      const cross = (z - oz) * dx - (x - ox) * dz
      if (
        Math.abs(cross) < 0.25 &&
        Math.abs(positions.getY(i) - ground(x, z)) < 0.08
      )
        rows.add(Math.round((x - ox) * dx + (z - oz) * dz))
    }
    mesh.geometry.dispose()
    for (let s = Math.ceil((center - 44) / 2) * 2; s <= center + 44; s += 2) {
      if (Math.abs(s - 426) < 12) continue
      assert.ok(
        onTrail(...at(s)) && rows.has(s),
        'missing path at ' + s + ' m from the start in district ' + center,
      )
    }
    assert.ok(
      furniture.some(
        (f) =>
          f.type === 'seat' &&
          Math.hypot(f.p[0] - at(center)[0], f.p[1] - at(center)[1]) < 65,
      ),
      'no nearby rest stop at ' + center,
    )
  }
  assert.equal(onTrail(...at(890)), false)
  assert.equal(onTrail(...at(-315)), false)
  material.dispose()
})
