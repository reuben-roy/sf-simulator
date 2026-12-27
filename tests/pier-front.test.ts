import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  along,
  nearAsphalt,
  nearest,
  onLand,
  streets,
  type XY,
} from '../src/terrain'
import { isPierFront, pierHalls } from '../src/pier-front'
import { pierWalk } from '../src/pier-walk'
import { Batch, type Parts } from '../src/geometry'
import {
  modelBuilding,
  collides,
  footprint,
  type Collider,
} from '../src/buildings'
import { Pathways } from '../src/pathways'
import type { Box } from '../src/clearance'
import { isFixture } from '../src/structures/catalog'

test('pier infill stays on land, keeps the sidewalk open, and uses ordinary shop and collision geometry', () => {
  const r = nearest(1652.89, -3702.21).road
  assert.deepEqual(streets().filter(isPierFront), [r])
  const houses: Collider[] = [],
    paths = new Pathways(),
    walls = new Batch(),
    solid = new Batch()
  for (const b of pierHalls()) {
    const corners = footprint(b)
    for (const [x, z] of corners) {
      assert.ok(onLand(x, z))
      assert.ok(!nearAsphalt(x, z, 4.35))
      assert.ok(!collides(houses, x, z))
    }
    modelBuilding(b, walls, solid, 30, houses, paths)
    assert.ok(collides(houses, b[1], b[2]))
  }
  assert.equal(houses.length, 8)
  assert.ok(paths.shops.length > 0)
  for (let t = 10; t < r.len - 10; t++)
    assert.ok(!collides(houses, ...along(r, t, 10)))
})

test('pier lamps and trees stay out of the lane and each lamp owns its destructible geometry', () => {
  const r = nearest(1652.89, -3702.21).road
  const posts: Box[] = [],
    trees: XY[] = [],
    parts: Parts = new Map()
  const solid = new Batch(),
    paths = new Pathways()
  pierWalk(solid, r, 1652.89, -3702.21, posts, trees, paths.signs, parts)
  assert.ok(posts.length >= 10 && trees.length >= 6)
  for (const p of [...trees, ...posts.map((p) => p.p)]) {
    assert.ok(!nearAsphalt(...p, 0.4))
    assert.ok(nearest(...p, [r]).dist < r.width + 1)
  }
  const paint = new T.MeshBasicMaterial()
  const geometry = solid.mesh(paint).geometry
  assert.equal(parts.size, posts.length)
  for (const [owner, items] of parts) {
    assert.ok(isFixture(owner) && owner.post && posts.includes(owner.post))
    assert.ok(items.length > 0 && items[0].count > 0)
  }
  geometry.dispose()
  paint.dispose()
})
