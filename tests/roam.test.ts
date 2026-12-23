import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { Mesh, MeshLambertMaterial } from 'three'
import { buildings } from '../src/buildings'
import { meeting, meetingPoint } from '../src/encounters'
import { address } from '../src/explore'
import geography from '../src/geography.json'
import { cartPosition, cartStops } from '../src/kiosk'
import { obstacle, staticDistrict, walkStep } from '../src/locomotion'
import { people } from '../src/people'
import {
  destinations,
  home,
  place,
  places,
  publicPlaces,
  same,
  work,
} from '../src/places'
import { Radar } from '../src/radar'
import { neighborhood } from '../src/streetscape'
import {
  along,
  streets as nearbyRoads,
  contains,
  distance,
  ground,
  nearest,
  onLand,
  project,
  type XY,
} from '../src/terrain'
import { views } from '../src/vistas'
import { fresh } from '../src/world'

before(async () => {
  const data = readFileSync(new URL('../src/buildings.json', import.meta.url))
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

type Start = {
  district: ReturnType<typeof staticDistrict>
  encounter?: XY
  coffee?: XY
}

function follow(path: XY[], finish: XY, start?: Start, stop = 8) {
  let at = path[0],
    center = at,
    district = start?.district ?? staticDistrict(at)
  const { coffee, encounter } = start ?? {}
  let meters = 0
  const stride = 0.48
  for (const waypoint of path.slice(1)) {
    let remaining = Math.ceil(distance(at, waypoint) / stride) * 2 + 4
    while (distance(at, waypoint) > 0.01) {
      if (distance(at, finish) < stop) return meters
      const scale = Math.min(1, stride / distance(at, waypoint))
      const delta: XY = [
        (waypoint[0] - at[0]) * scale,
        (waypoint[1] - at[1]) * scale,
      ]
      const next = walkStep(at, delta, district, coffee)
      if (encounter && distance(next, encounter) < 1.1)
        throw Error(`walked into a conversation near (${at.map(Math.round)})`)
      if (!distance(next, at) || --remaining < 0) {
        const reason = obstacle(
          [at[0] + delta[0], at[1] + delta[1]],
          district,
          coffee,
        )
        throw Error(
          `${reason ?? 'no progress'} on ${nearest(...at).road.name} near (${at.map(Math.round)}) after ${Math.round(meters)} m`,
        )
      }
      meters += distance(next, at)
      at = next
      if (distance(center, at) > 67) {
        center = at
        district = staticDistrict(at)
      }
    }
  }
  assert.ok(distance(at, finish) < stop, 'guide ended out of interaction range')
  return meters
}

function opening(key: string, id?: number): Start {
  const entry = address(key)
  const { at, road, pos, side } = entry
  const material = new MeshLambertMaterial()
  const { area, houses, parked } = neighborhood(...at, {
    paint: material,
    windows: material,
  })
  area.traverse((o) => {
    if (o instanceof Mesh) o.geometry.dispose()
  })
  material.dispose()
  const district = { houses, parked }
  const direction =
    ground(...along(road, pos + 38)) > ground(...along(road, pos - 38)) ? -1 : 1
  const coffee = cartPosition(key, entry, direction, district)
  if (cartStops.has(key)) {
    assert.ok(coffee, `${key} missing coffee cart`)
    assert.equal(
      obstacle(coffee, district),
      undefined,
      `${key} cart obstructed`,
    )
    assert.ok(
      follow([at, coffee], coffee, { district, coffee }, 1.5) > 0,
      `${key} cannot approach cart`,
    )
  }
  if (!id) return { district, coffee }
  const angle =
    views[key]?.[2] ?? Math.atan2(road.dx * direction, road.dz * direction)
  assert.ok(meeting(fresh(id)), `${key} missing first conversation`)
  const encounter = meetingPoint(at, angle, side * direction, district)
  // Test the entire approach against the moving lanes, even when the fixture
  // starts with the street empty. A parked-car-only test missed Downey St.
  const streets=nearbyRoads().filter(r=>nearest(...at,[r]).dist<22)
  for(let i=0;i<=72;i++){
    const x=at[0]+(encounter[0]-at[0])*i/72,z=at[1]+(encounter[1]-at[1])*i/72
    for(const road of streets){
      const {dist}=nearest(x,z,[road])
      assert.ok(dist>=(road.major?3.655:3.02),key+' entered traffic approaching '+road.name)
    }
  }
  assert.ok(
    follow([at, encounter], encounter, { district, coffee }, 2.48) > 0,
    `${key} overlaps first conversation`,
  )
  return { district, encounter, coffee }
}

test('a robot reaches first conversations and coffee carts and follows guides from every stop and on each commute', (t) => {
  assert.ok(places.size >= 108)
  assert.ok(people.length >= 42)
  assert.ok(cartStops.size >= 8 && cartStops.has('park'))
  for (const key of cartStops) assert.ok(places.has(key), key)
  const trips = new Map<string, Set<string>>()
  function add(from: string, to: string) {
    if (!trips.has(from)) trips.set(from, new Set())
    trips.get(from)!.add(to)
  }
  for (const { key, xy } of places.values()) {
    const from = address(key).at
    const candidates = publicPlaces.filter((p) => !same(xy, p.xy))
    const length = (k: string) => distance(from, address(k).at)
    candidates.sort((a, b) => length(a.key) - length(b.key))
    add(key, candidates[0].key)
  }
  for (const { id } of people) {
    const a = home(id),
      b = work(id)
    if (!same(a.xy, b.xy)) add(a.key, b.key)
    if (process.env.ROAM_ALL === '1')
      for (const end of destinations(id))
        if (!same(a.xy, end.xy)) add(a.key, end.key)
  }
  add('h19', 'grove')
  add('h2', 'hill')
  const radar = new Radar({} as HTMLCanvasElement)
  const residents = new Map(people.map(({ id }) => [home(id).key, id]))
  const failures: string[] = []
  let meters = 0,
    completed = 0
  for (const [from, ends] of trips) {
    const first = opening(from, residents.get(from))
    for (const to of ends) {
      const start = address(from).at,
        finish = address(to).at
      try {
        radar.guide(
          start,
          finish,
          first.district,
          first.coffee,
          first.encounter,
        )
        assert.ok(radar.path.length >= 2, 'missing route')
        assert.ok(distance(radar.path[0], start) < 0.1, 'wrong starting point')
        meters += follow(radar.path, finish, first)
        completed++
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        failures.push(`${from} → ${to} (${place(to).name}) — ${detail}`)
      }
    }
  }
  t.diagnostic(
    `${completed} routes completed from ${trips.size} origins, ${Math.round(meters)} meters walked`,
  )
  assert.deepEqual(failures, [])
})

test('a straight line through Islais Creek gets stuck and a clear step succeeds', () => {
  const start: XY = [2879, 2465]
  const finish: XY = [2879, 2540]
  assert.ok(onLand(...start))
  assert.throws(() => follow([start, finish], finish), /water/)
  const cleared = walkStep(start, [0, 0.2], staticDistrict(start))
  assert.deepEqual(cleared, [2879, 2465.2])
})

test('a cart stops forward motion and a diagonal step slides along a parked car', () => {
  const origin: XY = [0, 0]
  const empty = { houses: [], parked: [] }
  assert.deepEqual(walkStep(origin, [0.2, 0], empty), [0.2, 0])
  assert.deepEqual(walkStep(origin, [0.2, 0], empty, [1, 0]), origin)
  const parked = [{ p: [1.2, 0] as XY, angle: 0, seed: 0.5 }]
  assert.deepEqual(
    walkStep(origin, [0.2, 0.2], { houses: [], parked }),
    [0, 0.2],
  )
  assert.deepEqual(walkStep(origin, [0.2, 0], { houses: [], parked }), origin)
})

test('indexed shoreline agrees with the full polygon scan on edges and either side of row boundaries', () => {
  const rings = (data: number[][][]) =>
    data.map((r) => r.map((p) => project(p as XY)))
  const land = rings(geography.land),
    water = rings(geography.water)
  const check = (x: number, z: number) => {
    const expected =
      land.some((r) => contains(r, x, z)) &&
      !water.some((r) => contains(r, x, z))
    assert.equal(onLand(x, z), expected, `at ${x}, ${z}`)
  }
  for (const ring of [...land, ...water]) {
    for (let i = 1; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[i - 1]
      check(x, z)
      if (i % 11 === 0) {
        const row = Math.round(z / 32) * 32
        for (const offset of [-1e-6, 0, 1e-6]) {
          check((x + u) / 2 + offset, (z + v) / 2 - offset)
          check(x, row + offset)
        }
      }
    }
  }
})

test('a walker can get back from either side of a dune fence and reach the beach through the gap',t=>{
  const start=address('avenue').at
  const radar=new Radar({} as HTMLCanvasElement)
  const bay:XY=[-3287,-3973]
  assert.equal(obstacle(bay,staticDistrict(bay)),'water')
  for (const [a,b] of [[start,bay],[bay,start]]) {
    radar.guide(a,b)
    assert.equal(radar.path.length,0)
  }
  const places:XY[]=[[-8007,989],[-3243,-3943],address('shore').at,[-7989,1021],[-3287,-3968],address('pier').at]
  for(const point of places){
    for(const [a,b]of [[start,point],[point,start]]){
      radar.guide(a,b)
      assert.ok(radar.path.length>=2,'missing path near '+point)
      follow(radar.path,b,undefined,.1)
    }
  }
  if(process.env.ROAM_ALL!=='1')return
  let checked=0
  for(const [key,radius]of [['shore',86],['pier',49],['field',49]] as const){
    const center=address(key).at
    const district=staticDistrict(center)
    for(let x=center[0]-radius;x<=center[0]+radius;x+=6)
      for(let z=center[1]-radius;z<=center[1]+radius;z+=6){
        if(obstacle([x,z],district))continue
        radar.guide([x,z],start)
        assert.ok(radar.path.length>=2,`no route for ${key} from ${x}, ${z}`)
        const i=radar.path.findIndex(p=>distance([x,z],p)>=210)
        const end=i===-1?radar.path.length-1:i
        follow(radar.path.slice(0,end+1),radar.path[end],undefined,.1)
        checked++
      }
  }
  t.diagnostic(`${checked} waterfront starts walked back to the street network`)
})
