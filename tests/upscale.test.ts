import { test } from 'node:test'
import assert from 'node:assert/strict'
import { jitterSequence, outputRatio, parseMode, scales } from '../src/upscale'
import { Temporal } from '../src/temporal'
import { PerspectiveCamera, Vector2 } from 'three'

test('auto keeps the adaptive ratio while manual modes share a bounded output', () => {
  assert.equal(parseMode('constructor'), 'auto')
  assert.equal(parseMode('quality'), 'quality')
  assert.equal(outputRatio(1920, 1080, 0.72, 'auto', 2), 0.72)
  for (const mode of ['native', 'quality', 'balanced', 'performance'] as const) {
    assert.equal(outputRatio(1920, 1080, 0.72, mode, 1), 1)
    assert.equal(outputRatio(3840, 2160, 0.72, mode, 2), 1)
  }
})

test('temporal samples cover distinct, bounded subpixel positions', () => {
  for (const scale of [scales.quality, scales.balanced, scales.performance]) {
    const pattern = jitterSequence(scale)
    assert.equal(new Set(pattern.map((p) => p.join(','))).size, Math.floor(8 * scale * scale))
    assert.ok(pattern.every(([x, y]) => Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && (x || y)))
  }
})

test('jitter never moves the gameplay camera or leaks into the next frame', () => {
  const camera = new PerspectiveCamera(61, 16 / 9, 0.064, 12000)
  const projection = camera.projectionMatrix.clone()
  const inverse = camera.projectionMatrixInverse.clone()
  const resolve = new Temporal(1.5)
  const size = new Vector2()
  const begin = (w = 1920) => resolve.begin(camera, undefined, size.set(w, 1080), 0)
  begin()
  assert.deepEqual(size.toArray(), [1280, 720])
  const first = camera.projectionMatrix.clone()
  assert.ok(!first.equals(projection))
  resolve.restore(camera)
  assert.ok(camera.projectionMatrix.equals(projection))
  assert.ok(camera.projectionMatrixInverse.equals(inverse))
  begin()
  assert.ok(!camera.projectionMatrix.equals(first))
  resolve.restore(camera)
  camera.position.x += 300
  camera.updateMatrixWorld()
  begin()
  assert.ok(camera.projectionMatrix.equals(first))
  resolve.restore(camera)
  begin(1600)
  assert.equal(camera.projectionMatrix.elements[8], projection.elements[8])
  resolve.restore(camera)
  resolve.dispose()
})
