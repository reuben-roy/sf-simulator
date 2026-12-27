import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { serve } from './serve.mjs'

const out = process.env.CAPTURE || '.test-output/embarcadero'
const mobile = process.argv.includes('--mobile')
const loop = process.argv.includes('--loop')
const root = pathToFileURL(resolve(process.env.WEB_ROOT || 'dist/web') + '/')
await mkdir(out, { recursive: true })
const { server, url } = await serve(0, root)
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
  args: ['--enable-precise-memory-info'],
})
const errors = []
const page = await browser.newPage(
  mobile
    ? {
        viewport: { width: 844, height: 390 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      }
    : { viewport: { width: 1440, height: 810 } },
)
page.on('pageerror', (e) => errors.push(e.message))
page.on('requestfailed', (r) =>
  errors.push(r.url().split('/').pop() + ' ' + r.failure()?.errorText),
)
const file = loop
  ? mobile
    ? 'mobile-loop'
    : 'loop'
  : mobile
    ? 'mobile'
    : 'desktop'
const report = { file, browser: browser.version(), errors, legs: [] }
const save = () =>
  writeFile(out + '/' + file + '.json', JSON.stringify(report, null, 2) + '\n')
try {
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(2000)
    const m = (window.samples = {
      frames: [],
      swaps: [],
      memory: [],
      hoods: [],
      active: false,
    })
    const observer = new MutationObserver((changes) => {
      const canvas = document.querySelector('.street>canvas[data-ready]')
      if (!canvas) return
      const now = performance.now()
      if (!m.ready) {
        m.ready = now
        const gl = canvas.getContext('webgl2'),
          ext = gl.getExtension('WEBGL_debug_renderer_info')
        m.gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        m.size = [canvas.width, canvas.height]
        m.profile = canvas.dataset.profile
        const resources = performance
          .getEntriesByType('resource')
          .filter((e) => e.responseEnd <= now)
        m.bytes =
          performance.getEntriesByType('navigation')[0].encodedBodySize +
          resources.reduce((sum, e) => sum + e.encodedBodySize, 0)
        m.resources = resources.map((e) => [
          e.name.split('/').pop(),
          e.encodedBodySize,
          Math.round(e.responseEnd),
        ])
      }
      if (!m.active) return
      if (changes.some((e) => e.attributeName === 'data-district-build'))
        m.swaps.push([now, canvas.dataset.districtBuild])
      if (!changes.some((e) => e.attributeName === 'data-x')) return
      const street = canvas.parentNode
      m.frames.push(now)
      if (m.frames.length % 30 === 1) {
        const hood = street.querySelector(
          '[aria-label="Open street map"] small',
        )?.textContent
        if (hood && hood !== m.hoods.at(-1)) m.hoods.push(hood)
      }
      if (!m.memory.length || now - m.memory.at(-1)[0] > 5000)
        m.memory.push([
          now,
          performance.memory?.usedJSHeapSize,
          +street.dataset.distance,
          canvas.width,
          canvas.height,
        ])
    })
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-x', 'data-district-build', 'data-ready'],
    })
  })
  await page.goto(url + '?scene=sunbreak')
  await page.locator('.street>canvas[data-ready]').waitFor()
  const state = () =>
    page.locator('.street').evaluate((el) => ({ ...el.dataset }))
  report.start = await page.evaluate(() => {
    const { ready, gpu, size, bytes, resources, profile } = window.samples
    return { ready, gpu, size, bytes, resources, profile }
  })
  console.log(
    'cold',
    report.start.ready,
    report.start.bytes,
    report.start.size,
    report.start.gpu,
  )
  await save()
  const start = () =>
    page.evaluate(
      () =>
        Object.assign(window.samples, {
          active: true,
          frames: [],
          memory: [],
          swaps: [],
          hoods: [],
        }) && true,
    )
  async function finish(label) {
    const leg = await page.evaluate((label) => {
      const m = window.samples
      m.active = false
      const series = m.frames.slice(1).map((t, i) => t - m.frames[i])
      const stats = (a) => {
        const sorted = [...a].sort((a, b) => a - b)
        return {
          count: a.length,
          p95: sorted[Math.ceil(0.95 * a.length) - 1],
          worst: sorted.at(-1),
          over50: a.filter((v) => v > 50).length,
        }
      }
      const transitions = m.swaps.map(([ts, type]) => {
        const i = m.frames.findIndex((t) => t >= ts)
        return [type, Math.max(...series.slice(Math.max(0, i - 2), i + 2))]
      })
      return {
        label,
        frames: {
          ...stats(series),
          hz: (1000 * series.length) / (m.frames.at(-1) - m.frames[0]),
        },
        transitions: stats(transitions.map((s) => s[1])),
        builds: transitions,
        memory: m.memory,
        hoods: m.hoods,
        bytes:
          performance.getEntriesByType('navigation')[0].encodedBodySize +
          performance
            .getEntriesByType('resource')
            .reduce((s, e) => s + e.encodedBodySize, 0),
      }
    }, label)
    const end = await state()
    Object.assign(leg, {
      x: end.x,
      z: end.z,
      metres: end.distance,
      remaining: end.remaining,
    })
    console.log(
      label,
      leg.frames,
      leg.transitions,
      leg.hoods,
      leg.metres,
      leg.remaining,
    )
    report.legs.push(leg)
    await save()
  }
  await page.waitForTimeout(800)
  if (!loop) {
    await page.screenshot({ path: out + '/' + file + '-start.png' })
    await start()
    await page.keyboard.down('w')
    await page.waitForFunction(
      () => +document.querySelector('.street').dataset.distance > 85,
    )
    await page.keyboard.up('w')
    await finish('85 m')
  } else {
    for (const dest of Array(Number(process.env.LAPS || 1))
      .fill(['785 Broadway', '1 Lombard St'])
      .flat()) {
      await page.keyboard.press('m')
      await page.locator('.drawer').waitFor()
      const search = page.getByRole('searchbox')
      if (await page.locator('.drawer .back').isVisible())
        await page.locator('.drawer .back').click()
      await search.fill(dest)
      await page
        .locator('.address-result')
        .filter({ hasText: dest })
        .first()
        .click()
      await page.getByText('Start directions', { exact: false }).first().click()
      await page.waitForFunction(
        () => +document.querySelector('.street').dataset.remaining > 20,
      )
      await page.waitForTimeout(350)
      await page.keyboard.press('g')
      await page.waitForTimeout(450)
      if ((await state()).following !== 'true') await page.keyboard.press('g')
      await page.waitForFunction(
        () => document.querySelector('.street').dataset.following === 'true',
        null,
        { timeout: 5000 },
      )
      await start()
      for (let i = 0; i < 36; i++) {
        await page
          .waitForFunction(
            () =>
              document.querySelector('.street').dataset.following !== 'true',
            undefined,
            { timeout: 10000 },
          )
          .catch(() => {})
        const { distance, remaining, following, blocked, x, z } = await state()
        console.log(dest, distance, remaining, following, blocked, x, z)
        if (following === 'false') {
          if (+remaining < 1) break
          await page.keyboard.press('g')
        }
      }
      await finish(dest)
      if (+report.legs.at(-1).remaining >= 1)
        throw Error('Route unfinished: ' + dest)
    }
  }
  if (errors.length) throw Error(errors.join(', '))
} catch (error) {
  console.log((await page.locator('body').innerText()).slice(-550))
  await page.screenshot({ path: out + '/error.png' })
  throw error
} finally {
  await save()
  await browser.close()
  server.close()
}
