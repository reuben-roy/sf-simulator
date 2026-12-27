import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { unpackFootprints } from '../src/footprint-data.ts'
import { packFootprints } from '../tools/pack-footprints.mjs'
import { plotRegions } from '../tools/plot-regions.mjs'

test('city binary preserves every surveyed footprint and its original order', () => {
  const source = JSON.parse(readFileSync('src/buildings.json', 'utf8'))
  const restored = unpackFootprints(packFootprints(source))
  assert.equal(restored.length, source.length)
  for (let i = 0; i < source.length; i++)
    assert.deepEqual(restored[i], source[i])
  assert.throws(() => packFootprints([[1.2, 3, 4]]))
})

test('waterfront trees and the remaining city partition the complete survey in order', () => {
  const plots = readFileSync('art/plots.bin')
  const regions = plotRegions(plots).map((bytes) => gunzipSync(bytes))
  const survey = gunzipSync(plots)
  const cursor = [0, 0]
  for (let i = 0; i < survey.length; i += 5) {
    const k =
      survey.readInt16LE(i) >= 0 && survey.readInt16LE(i + 2) < -2048 ? 0 : 1
    assert.ok(
      regions[k]
        .subarray(cursor[k], cursor[k] + 5)
        .equals(survey.subarray(i, i + 5)),
    )
    cursor[k] += 5
  }
  assert.deepEqual(
    cursor,
    regions.map((region) => region.length),
  )
})
