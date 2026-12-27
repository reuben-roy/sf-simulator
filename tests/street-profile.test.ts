import { test } from 'node:test'
import assert from 'node:assert/strict'
import { streetProfile } from '../src/street-profile'
import { unpackFootprints } from '../src/footprint-data'
import { outputRatio } from '../src/upscale'

test('phone budgets follow the short screen edge and preserve the resolution override', () => {
  const phone = streetProfile(false, true, 390, 3)
  assert.equal(phone.phone, true)
  assert.equal(phone.shadowSize, 1024)
  assert.ok(phone.maxRatio < streetProfile(false, false, 390, 3).maxRatio)
  assert.equal(outputRatio(844, 390, phone.maxRatio, 'native', 3), 3)
  assert.equal(streetProfile(false, true, 820, 2).phone, false)
  assert.equal(streetProfile(true, false, 900, 2).maxRatio, 0.82)
})

test('corrupt survey data cannot masquerade as missing streets', () => {
  for (const bytes of [
    [83, 70, 1, 2, 6, 0, 0, 128],
    [83, 70, 1, 0, 1],
    [83, 70, 2, 0],
  ])
    assert.throws(() => unpackFootprints(Uint8Array.from(bytes)))
  const old = [[3, -20, 22, -2, 4, 1, 1, 2, 4]]
  assert.deepEqual(
    unpackFootprints(new TextEncoder().encode(JSON.stringify(old))),
    old,
  )
})
