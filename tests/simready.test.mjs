import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'

const groups = {
  pier: ['bin', 'cone', 'fence'],
  market: ['crate', 'truck'],
  yard: ['blue', 'case', 'drum', 'portal', 'power', 'truss'],
}
for (const [area, models] of Object.entries(groups)) {
  test(
    area + ' props have complete triangles, materials and floor origins',
    async () => {
      const data = JSON.parse(
        gunzipSync(await readFile('art/simready-' + area + '.bin')),
      )
      assert.deepEqual(Object.keys(data).sort(), models)
      for (const [name, { i, p, c, uv }] of Object.entries(data)) {
        assert.equal(p.length % 3, 0, name)
        assert.equal(i.length % 3, 0, name)
        assert.ok(
          i.length > 0 &&
            i.every((n) => Number.isInteger(n) && n >= 0 && n < p.length / 3),
          name,
        )
        const y = p.filter((_, j) => j % 3 === 1)
        assert.ok(Math.abs(Math.min(...y)) < 90 && Math.max(...y) > 15600, name)
        if (name === 'power') assert.equal(uv.length, (p.length * 2) / 3)
        else assert.equal(c.length, p.length / 3)
      }
    },
  )
}
