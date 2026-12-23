import { test } from 'node:test'
import assert from 'node:assert/strict'
import { route } from '../src/routes'
import { Radar } from '../src/radar'
import { obstacle } from '../src/locomotion'
import {
  distance,
  entrance,
  onLand,
  project,
  unproject,
  type XY,
} from '../src/terrain'
import { close, place, places } from '../src/places'
import geography from '../src/geography.json'

test('the packaged SF basemap retains recognizable streets and closed polygons', () => {
  const labels = new Set(geography.streets.map((s) => s.name))
  for (const name of [
    'Market St',
    'Geary Blvd',
    '19th Ave',
    'The Embarcadero',
    'Van Ness Ave',
    'Mission St',
  ]) {
    assert.ok(labels.has(name), name)
  }
  for (const layer of [geography.land, geography.parks, geography.water]) {
    assert.ok(layer.length)
    for (const ring of layer) {
      assert.ok(ring.length >= 4)
      assert.deepEqual(ring[0], ring.at(-1))
      for (const [lon, lat] of ring)
        assert.ok(lon > -122.54 && lon < -122.35 && lat > 37.7 && lat < 37.85)
    }
  }
})

test('trips between the waterfront and the Pacific follow streets, with measured access at each end', () => {
  const from = place('ferry').xy
  const to = place('shore').xy
  const trip = route(from, to)
  assert.deepEqual(trip.points[0], from)
  assert.deepEqual(trip.points.at(-1), to)
  assert.ok(trip.points.length > 30)
  assert.ok(trip.km > close(from, to) && trip.km < 18)
  const traveled = trip.points
    .slice(1)
    .reduce((km, p, i) => km + close(p, trip.points[i]), 0)
  assert.ok(Math.abs(trip.km - traveled) < 1e-7)
  const other = route(to, from)
  assert.ok(Math.abs(trip.km - other.km) < 1e-7)
  assert.deepEqual(route(from, to), trip)
})

test('every game location connects to the mainland network', () => {
  const from = place('square').xy
  for (const spot of places.values()) {
    if (close(from, spot.xy) < 0.05) continue
    const { points, km } = route(from, spot.xy)
    assert.ok(points.length > 2, spot.name)
    assert.ok(km >= close(from, spot.xy) && km < 25, spot.name)
  }
})

test('arrived and off-network destinations remain finite', () => {
  const from = place('pier').xy
  assert.equal(route(from, from).km, 0)
  const far: [number, number] = [-122.6, 37.8]
  assert.deepEqual(route(from, far), {
    points: [from, far],
    km: close(from, far),
  })
})

function crosses(points: XY[], blocked: (p: XY) => boolean) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      n = Math.max(1, Math.ceil(distance(a, b) / 0.2))
    for (let j = 0; j <= n; j++) {
      if (
        blocked([
          a[0] + ((b[0] - a[0]) * j) / n,
          a[1] + ((b[1] - a[1]) * j) / n,
        ])
      )
        return true
    }
  }
  return false
}

test('a walking detour across Islais Creek leaves the original travel costs intact', () => {
  const start = entrance(place('h35').xy).at
  const finish = entrance(place('w35').xy).at
  const from = unproject(...start),
    to = unproject(...finish)
  const trip = route(from, to)
  const crossesWater = (path: XY[]) => crosses(path, (p) => !onLand(...p))
  assert.ok(crossesWater(trip.points.map(project)))
  const radar = new Radar({} as HTMLCanvasElement)
  radar.guide(start, finish)
  assert.ok(radar.path.length > 2)
  assert.ok(distance(radar.path[0], start) < 0.01)
  assert.ok(distance(radar.path.at(-1)!, finish) < 0.01)
  assert.ok(!crossesWater(radar.path))
  assert.deepEqual(route(from, to), trip)
})

test('a refreshed street guide steers around parked cars and restores the route when they leave', () => {
  const start: XY = [198.85, 3296.52]
  const finish: XY = [307.59, 2130.34]
  const car = { p: [173.83, 3252.41] as XY, angle: -2.035, seed: 0.91 }
  const district = { houses: [], parked: [car] }
  const radar = new Radar({} as HTMLCanvasElement)
  radar.guide(start, finish)
  const original = structuredClone(radar.path)
  const hitsCar = (path: XY[]) =>
    crosses(path, (p) => obstacle(p, district) === 'car')
  assert.ok(hitsCar(original))
  radar.refresh(start, district)
  assert.ok(!hitsCar(radar.path))
  assert.deepEqual(radar.path.at(-1), original.at(-1))
  car.p = original[2]
  assert.ok(hitsCar(original))
  radar.refresh(start, district)
  assert.ok(
    !hitsCar(radar.path),
    'a car straddling a junction blocks both adjacent segments',
  )
  radar.refresh(start, { houses: [], parked: [] })
  assert.deepEqual(radar.path, original)
  radar.guide(start, null)
  assert.deepEqual(radar.path, [])
  assert.equal(radar.target, null)
})
