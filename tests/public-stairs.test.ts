import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { publicStairs, stairways, stairHeight } from '../src/public-stairs'
import { Batch } from '../src/geometry'
import { distance, ground, streets } from '../src/terrain'
import { footprint, collides, type Building } from '../src/buildings'
import { obstacle } from '../src/locomotion'
import { readmit } from '../src/bumpers'
import type { Box } from '../src/clearance'

const data: Building[] = JSON.parse(
  readFileSync(new URL('../src/buildings.json', import.meta.url), 'utf8'),
)
for (const f of publicStairs)
  test(f.name + ' has walkable steps between two closed road ends', () => {
    const { point, a, b, length, dx, dz } = f
    const roads = streets().filter((r) => r.name === f.name)
    for (const p of [a, b])
      assert.equal(
        roads.filter((r) => Math.min(distance(r.a, p), distance(r.b, p)) < 0.01).length,
        1,
      )
    const houses = data
      .filter((row) => distance(a, [row[1], row[2]]) < length + 100)
      .map((row) => ({ x: row[1], z: row[2], r: 200, points: footprint(row) }))
    const posts: Box[] = [],
      m = new Batch()
    stairways(m, posts, ...a)
    const district = { posts, houses, roads, parked: [] }
    const mesh = m.mesh(new MeshBasicMaterial({ side: DoubleSide }))
    const lane = f.half > 2 ? 1.39 : 0
    for (const t of [0, length]) {
      for (let u = -4.5; u <= 4.5; u += 0.2)
        assert.equal(readmit(point(t, u), Math.atan2(dx, dz), 'fit', district), false)
      assert.equal(
        readmit(point(t === 0 ? -5 : length + 5, 0), Math.atan2(dx, dz), 'fit', district),
        true,
      )
      assert.equal(obstacle(point(t, 0.66), district), 'landmark')
    }
    for (const u of new Set([-lane, lane])) {
      let previous = ground(...point(0, u)) + 0.085
      for (const [i, s] of f.steps.entries()) {
        const p = point((s.start + s.end) / 2, u)
        const y = stairHeight(...p)!
        assert.equal(obstacle(p, district), undefined)
        assert.ok(y >= previous - 0.001 && y - previous < 0.25, String(y - previous))
        previous = y
        for (const offset of [-f.half - 1, 0, f.half + 1])
          assert.ok(!collides(houses, ...point(s.start, offset)))
        if (i % 11 === 0) {
          const ray = new Raycaster(new Vector3(p[0], y + 2, p[1]), new Vector3(0, -1, 0))
          const hit = ray.intersectObject(mesh, false)[0]
          assert.ok(Math.abs(hit.point.y + 0.015 - y) < 0.002)
        }
      }
      assert.ok(Math.abs(previous - ground(...point(length, u)) - 0.085) < 0.06)
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
