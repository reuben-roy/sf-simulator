import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.mjs'
import { gamePage } from './game-page.mjs'

const file = process.argv[2]
const host = file ? null : await serve()
const base = host?.url ?? pathToFileURL(file).href
const out = process.env.CAPTURE || '.test-output/simready'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
  args: ['--enable-precise-memory-info'],
})
const rows = []
const areas = {
  docks: ['scene=breakaway&start=docks', '.bw-world', 0, 0],
  pier: ['scene=sunbreak', '.street > canvas', 131, 15],
  market: ['scene=market', '.room-view > canvas', 0, 0],
  yard: ['scene=breakaway&start=yard', '.bw-world', 0, 0],
}
try {
  for (const [area, [query, selector, dx, dy]] of Object.entries(areas)) {
    for (const version of ['before', 'after']) {
      const classic = version === 'before'
      const page = await gamePage(browser, {
        offline: !!file,
        viewport: { width: 1440, height: 810 },
      })
      const errors = [],
        packs = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error' || m.text().includes('Using original scenery'))
          errors.push(m.text().slice(0, 200))
      })
      page.on('request', (r) => {
        const url = new URL(r.url())
        if (file && url.protocol.startsWith('http')) errors.push(r.url())
        if (url.pathname.startsWith('/simready-'))
          packs.push(url.pathname.slice(1))
      })
      const snap = (name) =>
        page.screenshot({
          path: out + '/' + area + '-' + name + '.jpg',
          quality: 95,
        })
      const drag = async (x, y) => {
        await page.mouse.move(695, 446)
        await page.mouse.down()
        await page.mouse.move(695 + x, 446 + y, { steps: 12 })
        await page.mouse.up()
      }
      const url = base + '?' + query + (classic ? '&props=classic' : '')
      if (file) {
        if (!classic && area === 'docks') {
          await page.addInitScript(() => {
            IDBFactory.prototype.open = () => {
              throw new DOMException('Storage blocked', 'SecurityError')
            }
          })
        }
        await page.goto(base)
        const names = {
          docks: 'Pier 7 freight hall',
          yard: 'Breakwater Yard',
          pier: 'Embarcadero',
          market: 'Pilar’s market',
        }
        const choose = (name) =>
          page.getByRole('button', { name, exact: true }).click()
        if (area !== 'docks') await choose(names[area])
        if (classic) await choose('Original')
        const play = page.getByRole('link', {
          name: selector === '.bw-world' ? /Play as Vale/ : /Play this scene/,
        })
        await play.click()
        await page.waitForURL(url)
      } else await page.goto(url)
      const view = page.locator(selector + '[data-ready=true]').first()
      await view.waitFor({ timeout: 45000 })
      const readyMs = Math.round(await page.evaluate(() => performance.now()))
      await page.keyboard.press('h')
      await page.waitForTimeout(800)
      if (dx || dy) await drag(dx, dy)
      await page.waitForTimeout(700)
      await snap(version)
      const stats = await page.evaluate(async () => {
        const times = []
        do {
          times.push(await new Promise(requestAnimationFrame))
        } while (times.at(-1) - times[0] < 2200)
        return {
          callbacksPerSecond: +(
            (1000 * (times.length - 1)) /
            (times.at(-1) - times[0])
          ).toFixed(1),
          heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
        }
      })
      rows.push({ area, version, readyMs, ...stats })
      console.log(rows.at(-1))
      if (!file) {
        const pack = area === 'docks' ? 'yard' : area
        const expected = classic ? [] : ['simready-' + pack + '.bin']
        if (!classic && pack === 'yard') expected.push('simready-power.webp')
        assert.deepEqual(packs, expected)
      }
      if (area === 'docks' && !classic) {
        assert.equal(await view.getAttribute('data-aim'), 'building')
        await page.keyboard.press('r')
        await page.waitForFunction(
          () =>
            Number(document.querySelector('.bw-world').dataset.shattered) > 0,
        )
        await page.waitForTimeout(350)
        await snap('impact')
        await page.waitForTimeout(2100)
        await snap('ruins')
        assert.ok(Number(await view.getAttribute('data-score')) > 0)
      }
      if (area === 'yard' && !classic) {
        await drag(0, -110)
        await drag(-147, 0)
        await page
          .locator('.bw-world[data-aim="generator"]')
          .waitFor({ timeout: 6000 })
        await page.keyboard.press('r')
        await page.waitForFunction(
          () =>
            Number(document.querySelector('.bw-world').dataset.shattered) >= 2,
        )
        await snap('impact')
        assert.ok(Number(await view.getAttribute('data-score')) > 190)
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
  }
  await writeFile(
    out + '/measurements.json',
    JSON.stringify(rows, null, 2) + '\n',
  )
} finally {
  await browser.close()
  host?.server.close()
}
