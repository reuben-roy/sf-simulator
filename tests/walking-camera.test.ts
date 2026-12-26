import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WalkingCamera } from '../src/walking-camera.ts'

function arc(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b))
}

test('held strafe, diagonal and reverse stay straight as the view catches up', () => {
  for (const [forward, right] of [[0, 1], [1, -1], [-1, 0]]) {
    const camera = new WalkingCamera()
    camera.following = true
    let yaw = 1.3
    const facing = yaw + Math.atan2(-right, forward)
    for (let frame = 1; frame <= 120; frame++) {
      const bearing = camera.movementYaw(yaw, forward, right, false)
      assert.equal(bearing, 1.3)
      yaw = camera.follow(yaw, 0.2, facing, frame / 60, 1 / 60).yaw
      if (frame === 1) assert.ok(Math.abs(yaw - 1.3) < 0.25)
    }
    assert.ok(Math.abs(arc(yaw, facing)) < 0.001)
    assert.equal(camera.movementYaw(yaw, 1, 0, false), yaw)
  }
})

test('stick jitter does not reorient a held gesture, release starts a fresh one', () => {
  const camera = new WalkingCamera()
  assert.equal(camera.movementYaw(1, 0, 1, true), 1)
  assert.equal(camera.movementYaw(0.3, 0.01, 0.98, true), 1)
  camera.movementYaw(0.2, 0, 0.03, true)
  assert.equal(camera.movementYaw(0.1, 1, 0, true), 0.1)
})

test('manual turns steer forward movement and extend the idle delay before yaw and tilt return', () => {
  const camera = new WalkingCamera()
  camera.reset(0.15)
  camera.movementYaw(0, 1, 0, false)
  camera.turn(0.6, 1)
  assert.equal(camera.movementYaw(0.6, 1, 0, false), 0.6)
  camera.movementYaw(0.6, 0, 0, false)
  camera.turn(0.3, 2)
  let view = { yaw: 0.9, tilt: 0.8 }
  assert.deepEqual(camera.follow(view.yaw, view.tilt, 0.6, 3.4, 0.05), view)
  for (let i = 1; i <= 30; i++) {
    view = camera.follow(view.yaw, view.tilt, 0.6, 3.45 + i / 20, 0.05)
  }
  assert.ok(Math.abs(view.yaw - 0.6) < 0.001)
  assert.ok(Math.abs(view.tilt - 0.15) < 0.001)
})

test('follow crosses the angle seam by the short arc and resets for scripted views', () => {
  const camera = new WalkingCamera()
  camera.turn(0, 0)
  const view = camera.follow(3.1, 0.2, -3.1, 2, 0.05)
  assert.ok(view.yaw > 3.1 && view.yaw < Math.PI)
  camera.reset()
  assert.deepEqual(camera.follow(1, 0.5, 2, 10, 0.05), { yaw: 1, tilt: 0.5 })
})
