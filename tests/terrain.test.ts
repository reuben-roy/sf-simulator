import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { Box3, Mesh, ShapeUtils, Vector2 } from 'three'
import {
  buildings,
  footprint,
  nearbyBuildings,
  type Building,
} from '../src/buildings'
import { address } from '../src/explore'
import { landmarks, landmarkSites } from '../src/landmarks'
import { places } from '../src/places'
import {
  contains,
  distance,
  ground,
  onLand,
  park,
  project,
  unproject,
} from '../src/terrain'

const data = readFileSync(new URL('../src/buildings.json', import.meta.url))

before(async () => {
  const textContent = gzipSync(data, { level: 1 }).toString('base64')
  const document = {
    getElementById: (id: string) =>
      id === 'footprints' ? { textContent } : null,
  }
  Object.assign(globalThis, { document })
  try {
    await buildings()
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
  }
})

test('world meters run east and south and round-trip every destination', () => {
  assert.deepEqual(project([-122.42, 37.77]), [0, 0])
  assert.ok(distance(project([-122.41, 37.78]), [879, -1110]) < 1e-6)
  for (const { xy, key } of places.values()) {
    const [lon, lat] = unproject(...project(xy))
    assert.ok(
      Math.abs(xy[0] - lon) < 1e-10 && Math.abs(xy[1] - lat) < 1e-10,
      key,
    )
  }
})

test('all arrivals have standing room on land near their map pins', () => {
  assert.ok(places.size >= 108)
  assert.ok(nearbyBuildings(...address('w13').at, 170).length > 0)
  for (const [key, place] of places) {
    const { at } = address(key)
    const label = `${key} (${place.name})`
    assert.ok(onLand(...at), label)
    assert.ok(distance(at, project(place.xy)) < 200, label)
    const y = ground(...at)
    assert.ok(y >= 0 && y < 300, label)
    const rings = nearbyBuildings(...at, 170).map(footprint)
    const [x, z] = at
    for (const [dx, dz] of [
      [0, 0],
      [-0.68, 0],
      [0.68, 0],
      [0, -0.68],
      [0, 0.68],
    ]) {
      assert.ok(!rings.some((ring) => contains(ring, x + dx, z + dz)), label)
    }
  }
})

test('the terrain distinguishes the hills, waterfront, parks and open water', () => {
  const twinPeaks = ground(...address('hill').at)
  const davidson = ground(...project([-122.4547, 37.7385]))
  assert.ok(twinPeaks > 235 && twinPeaks < 285)
  assert.ok(davidson > 265 && davidson < 290)
  assert.ok(ground(...address('ferry').at) < 10)
  assert.ok(park(...project([-122.48, 37.769])))
  assert.equal(onLand(...project([-122.495, 37.719])), false, 'Lake Merced')
  assert.equal(onLand(...project([-122.39, 37.8])), false, 'San Francisco Bay')
  assert.equal(onLand(...project([-122.518, 37.764])), false, 'Pacific Ocean')
})

test('every building footprint produces a complete roof of positive-area triangles', () => {
  const rows: Building[] = JSON.parse(data.toString('utf8'))
  assert.ok(rows.length >= 170_000)
  for (const [index, row] of rows.entries()) {
    const label = `building ${index}`
    assert.ok(
      row.length >= 9 && row.length % 2 === 1 && row.every(Number.isInteger),
      label,
    )
    const [height, x, z] = row
    assert.ok(
      height > 0 && height < 400 && Math.abs(x) < 9600 && Math.abs(z) < 9600,
      label,
    )
    const ring = footprint(row).map(([x, z]) => new Vector2(x, z))
    assert.equal(ring[0].equals(ring.at(-1)!), false, label)
    const area = ShapeUtils.area(ring)
    assert.ok(area >= 6, label)
    let roof = 0
    for (const [a, b, c] of ShapeUtils.triangulateShape(ring, [])) {
      const triangle = ShapeUtils.area([ring[a], ring[b], ring[c]])
      assert.ok(triangle > 0, label)
      roof += triangle
    }
    assert.equal(roof, area, label)
  }
})

test('the skyline has six terrain-anchored landmarks and two bridges over water', () => {
  const city = landmarks(ground)
  const expected = [
    ['Transamerica Pyramid', 260],
    ['Salesforce Tower', 326],
    ['Sutro Tower', 298],
    ['Coit Tower', 64],
    ['Ferry Building', 76],
    ['San Francisco City Hall', 94],
    ['Golden Gate Bridge', 228],
    ['Bay Bridge · Western Crossing', 144],
  ] as const
  for (const [name, height] of expected) {
    const mesh = city.getObjectByName(name)
    assert.ok(mesh instanceof Mesh, name)
    const { x, y, z } = mesh.position
    const bounds = new Box3().setFromObject(mesh)
    const bridge = name.includes('Bridge')
    assert.equal(onLand(x, z), !bridge, name)
    assert.equal(y, bridge ? 0 : ground(x, z), name)
    assert.ok(Math.abs(bounds.max.y - y - height) < 2, name)
    if (bridge) {
      assert.ok(bounds.max.z - bounds.min.z > 2000, name)
    } else {
      assert.ok(
        landmarkSites.some(
          (site) => Math.hypot(x - site.x, z - site.z) < site.r,
        ),
        name,
      )
    }
    const position = mesh.geometry.getAttribute('position')
    assert.ok(position.count > 0, name)
    assert.equal(
      mesh.geometry.getAttribute('color').count,
      position.count,
      name,
    )
  }
})
