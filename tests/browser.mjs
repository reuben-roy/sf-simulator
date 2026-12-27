import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { serve } from '../tools/serve.mjs'

const root = process.env.GAME_ROOT && pathToFileURL(process.env.GAME_ROOT + '/')
const { server, url } = await serve(0, root)
const origin = new URL(url).origin
const browser =
  process.env.PW_CHANNEL === 'webkit'
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
const issues = []
const sizes = [
  [1440, 900, 'Imani'],
  [390, 844, 'Bea'],
]
await mkdir('.test-output', { recursive: true })
try {
  const entry = await fetch(url)
  assert.ok(entry.ok)
  assert.match(await entry.text(), /<title>Meanwhile, SF/)
  const cached = await fetch(url, {
    headers: { 'If-None-Match': entry.headers.get('etag') },
  })
  assert.equal(cached.status, 304)
  assert.equal((await fetch(url + 'src/world.ts')).status, 404)
  assert.equal((await fetch(url, { method: 'POST' })).status, 405)
  for (const [width, height, name] of sizes) {
    const mobile = width < 600
    const partner = mobile ? 'Pilar' : 'Celeste'
    const choice = mobile
      ? /Ask about dry storage/
      : /Build the smallest version/
    const reward = mobile ? /Measured string/ : /Two-band demo/
    const when = mobile ? /7:45/ : /8:35/
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    })
    page.setDefaultTimeout(18000)
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('response', (r) => {
      if (
        !r.url().startsWith('data:') &&
        (new URL(r.url()).origin !== origin || r.status() >= 400)
      )
        issues.push([r.status(), r.url()])
    })
    const button = (label) =>
      page
        .getByRole('button', { name: label, exact: typeof label === 'string' })
        .first()
    const use = async (item) => {
      const box = await item.boundingBox()
      assert.ok(
        box &&
          box.y + box.height / 2 < height &&
          box.y + box.height / 2 > 0 &&
          box.x + box.width / 2 < width &&
          box.x + box.width / 2 > 0,
        'Control must be on screen before the tap: ' + item,
      )
      await (mobile ? item.tap() : item.click())
    }
    await page.goto(url + '?choose', { waitUntil: 'domcontentloaded' })
    const play = button('Play as ' + name)
    await play.waitFor()
    const picker = await page.evaluate(() => Math.round(performance.now()))
    await page.evaluate(() =>
      document.addEventListener('click', () => performance.mark('begin'), {
        once: true,
        capture: true,
      }),
    )
    await use(play)
    const canvas = page.locator('.street>canvas[data-ready]')
    await canvas.waitFor()
    const stats = await page.evaluate(async () => {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      )
      const resources = performance.getEntriesByType('resource')
      const nav = performance.getEntriesByType('navigation')[0]
      return {
        firstFrameMs: Math.round(
          performance.now() -
            performance.getEntriesByName('begin')[0].startTime,
        ),
        transferredKB: Math.round(
          (nav.transferSize +
            resources.reduce((sum, r) => sum + r.transferSize, 0)) /
            1000,
        ),
        cityRequests: resources.filter((r) => r.name.endsWith('/city.bin'))
          .length,
      }
    })
    const box = await canvas.boundingBox()
    const coverage = Math.round(
      (100 * box.width * box.height) / (width * height),
    )
    console.log({ name, pickerMs: picker, ...stats, streetPercent: coverage })
    await page.screenshot({
      path: '.test-output/browser-' + name + '.jpg',
      quality: 92,
    })
    assert.ok(
      coverage >= 85,
      'Street should fill the browser by default, got ' + coverage + '%',
    )
    assert.equal(stats.cityRequests, 1, 'Download the compressed city once')
    assert.equal(await page.evaluate(() => window.scrollY), 0)
    const marker = page.locator('.street-point[data-type="story"]')
    await marker.waitFor()
    assert.match(await marker.innerText(), new RegExp(partner))
    if (!mobile) {
      await use(button('Menu'))
      const audio = button('Street sounds')
      assert.equal(await audio.getAttribute('aria-pressed'), 'true')
      await use(audio)
      assert.equal(await audio.getAttribute('aria-pressed'), 'false')
      await use(audio)
      assert.equal(await audio.getAttribute('aria-pressed'), 'true')
      await use(button('Close'))
    }
    await use(marker)
    const interact = page.locator('.interact')
    await interact.waitFor()
    assert.match(await interact.innerText(), new RegExp(partner))
    if (mobile) await use(interact)
    else await page.keyboard.press('e')
    const conversation = page.getByRole('dialog', { name: 'With ' + partner })
    await conversation.waitFor()
    await use(conversation.getByRole('button', { name: choice }))
    const result = page.locator('.story-result')
    await result.waitFor()
    assert.match(await result.innerText(), reward)
    assert.match(await page.locator('.time').innerText(), when)
    await page.reload()
    const resume = button(new RegExp('Continue as ' + name))
    await resume.waitFor()
    await use(resume)
    await canvas.waitFor()
    assert.match(await page.locator('.time').innerText(), when)
    await use(button('Bag'))
    assert.match(await page.locator('.drawer').innerText(), reward)
    await page.close()
  }
  assert.deepEqual(issues, [])
} finally {
  server.close()
  await browser.close()
}
