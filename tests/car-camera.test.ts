import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { chaseFrame, trafficLift } from '../src/car-camera'
import { riding, type District } from '../src/driving'
import { bodies } from '../src/lineup'

test('the forward landscape chase frames the rear bumper above the HUD as speed opens the lens', () => {
  const v = riding('car', [0, 0], 0)
  const { width, length } = bodies.hatch
  let previous = 0
  for (const rush of [0, 0.25, 0.5, 0.75, 1]) {
    v.speed = rush * 20
    const { fov, back, height, aim } = chaseFrame(
      v,
      'hatch',
      16 / 9,
      0,
      0,
      rush,
      false,
    )
    const camera = new PerspectiveCamera(fov, 16 / 9, 0.1, 1000)
    camera.position.set(0, height, -back)
    camera.lookAt(0, aim, 3.7)
    camera.updateMatrixWorld()
    const corner = new Vector3(width * 0.5, 0.11, -length * 0.5).project(camera)
    const bottom = (1 - corner.y) * 0.5
    assert.ok(Math.abs(corner.x) > 0.18 && Math.abs(corner.x) < 0.24)
    assert.ok(bottom > 0.72 && bottom < 0.82)
    assert.ok(height < 2.15 && height > 1.8)
    assert.ok(fov > previous)
    previous = fov
  }
})

test('close framing leaves the high view for parking, portrait, guided and reduced motion', () => {
  const v = riding('car', [0, 0], 0)
  const wide = chaseFrame(v, 'hatch', 0.5, 0, 0, 0, false)
  assert.equal(wide.fov, 63)
  assert.deepEqual(chaseFrame(v, 'hatch', 1.8, 0, 0, 0, true), wide)
  assert.deepEqual(chaseFrame(v, 'hatch', 1.8, Math.PI / 2, 0, 0, false), wide)
  assert.equal(chaseFrame(v, 'truck', 1.8, 0, 0, 0, false).low, 0)
  assert.equal(chaseFrame(v, 'hatch', 1.8, 0, 3, 0, false).back, wide.back + 3)
  v.speed = -4
  assert.deepEqual(chaseFrame(v, 'hatch', 1.8, 0, 0, 0, false), wide)
  v.guided = true
  v.speed = 10
  assert.deepEqual(chaseFrame(v, 'hatch', 1.8, 0, 0, 0, false), wide)
})

test('traffic behind the driver lifts the view, including parked vehicles crossing the sight line', () => {
  const area: District = {
    roads: [],
    houses: [],
    parked: [{ p: [0, -6], angle: 0, series: 'hatch', seed: 1 }],
  }
  const lift = () => trafficLift([0, 0], 0, 7, area)
  assert.equal(lift(), 1)
  area.parked[0].p = [2, -6]
  assert.equal(lift(), 0)
  area.parked[0].angle = Math.PI / 2
  assert.ok(lift() > 0.75)
  area.parked = []
  area.dynamic = [
    { reason: 'Traffic', p: [0, -5], angle: 0, width: 1, length: 2.3 },
  ]
  assert.equal(lift(), 1)
  assert.equal(trafficLift([0, 0], Math.PI / 2, 7, area), 0)
  area.dynamic[0].p = [0, 5]
  assert.equal(lift(), 0)
  area.dynamic[0].p = [0, -11]
  assert.equal(lift(), 0)
  area.dynamic[0] = {
    reason: 'Pedestrian',
    p: [0, -5],
    angle: 0,
    width: 0.3,
    length: 0.25,
  }
  assert.equal(lift(), 0)
})
