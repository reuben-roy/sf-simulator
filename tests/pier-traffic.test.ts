import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drive, offset, riding } from '../src/driving'
import { parkingFor } from '../src/lanes'
import { parkedModel } from '../src/lineup'
import { sunbreakRun } from '../src/morning'
import { neighborhoodLife } from '../src/neighbors'
import { nearest, type XY } from '../src/terrain'
import { chassis, traffic } from '../src/traffic'
import { figure, motors, vicinity } from './traffic-run'

const { x, z, yaw, lead } = sunbreakRun().street!
const at: XY = [x, z]
const area = vicinity(at)

function opening(dark = false) {
  const player = riding('car', [...at], yaw)
  player.body = 'hatch'
  const crowd = neighborhoodLife(lead, () => {}, figure)
  const cars = traffic(motors, lead, () => {}, figure)
  crowd.tick(0, 0, at, area, [chassis(player)], dark)
  cars.tick(0, 0, at, area.roads, area.parked, [
    chassis(player),
    ...crowd.people,
  ])
  return { player, crowd, cars }
}

test('the pier uses the existing crowd budget on both sidewalks and leaves the opening lane clear', () => {
  const { player, crowd, cars } = opening()
  const fore = ([a, b]: XY) => (a - x) * Math.sin(yaw) + (b - z) * Math.cos(yaw)
  const side = ([a, b]: XY) => (b - z) * Math.sin(yaw) - (a - x) * Math.cos(yaw)
  const walkers = crowd.people.filter(
    ({ p }) => fore(p) > 0 && fore(p) < 90 && Math.abs(side(p)) < 14,
  )
  assert.ok(walkers.filter((w) => side(w.p) < 0).length >= 10)
  assert.ok(walkers.filter((w) => side(w.p) > 0).length >= 5)
  assert.ok(crowd.people.length <= 29)
  assert.ok(opening(true).crowd.people.length <= 9)
  assert.ok(
    cars.list.some(
      (v) => v.mesh.name === 'taxi' && fore(v.p) > 0 && side(v.p) < 0,
    ),
  )
  const next = parkingFor(offset(at, yaw, 55, 0), area.roads)
  const near = area.parked.filter(
    ({ p }) => side(p) > 0 && side(p) < 6 && fore(p) > 0 && fore(p) < 32,
  )
  for (const model of ['pickup', 'taxi', 'van']) {
    const slot = near.find((s) => parkedModel(s) === model)
    assert.ok(slot)
    assert.equal(next.find((s) => s.seed === slot.seed)?.series, model)
  }
  for (let i = 1; i < 300 && player.metres < 95; i++) {
    const dt = 1 / 30,
      box = chassis(player)
    crowd.tick(dt, i * dt, player.p, area, [box, ...cars.list], false)
    for (const w of crowd.people) {
      const snap = nearest(...w.p, area.roads)
      assert.ok(snap.dist >= snap.road.width + 0.38)
    }
    cars.tick(dt, i * dt, player.p, area.roads, area.parked, [
      box,
      ...crowd.people,
    ])
    drive(
      player,
      { gas: 1, turn: 0, brake: false, wet: true },
      { ...area, dynamic: [...crowd.people, ...cars.list] },
      dt,
    )
    assert.equal(player.hit, '')
  }
  assert.ok(player.metres >= 95)
})

test('a pedestrian braces for an approaching car and resumes walking once it clears', () => {
  for (const speed of [-12, 0, 12]) {
    const { player, crowd } = opening()
    const walker = crowd.people[0]
    player.p = offset(walker.p, yaw, -6, 0)
    player.speed = speed
    let braced = false
    walker.actor.brace = () => {
      braced = true
    }
    for (let i = 1; i <= 5; i++)
      crowd.tick(1 / 60, i / 60, player.p, area, [chassis(player)], false)
    assert.equal(braced, speed === 12)
    player.p = at
    player.speed = 0
    for (let i = 6; i <= 58; i++)
      crowd.tick(1 / 60, i / 60, at, area, [chassis(player)], false)
    assert.ok(walker.walking)
    assert.equal(walker.yielded, undefined)
  }
})
