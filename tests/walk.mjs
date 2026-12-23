import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const file = pathToFileURL(process.env.GAME_PATH || 'dist/index.html').href
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
})
const issues = []
const btn = (p, name) =>
  p.getByRole('button', { name, exact: typeof name === 'string' }).first()
const click = (p, name) => btn(p, name).click()
await mkdir('.test-output', { recursive: true })
async function fresh(options) {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    offline: true,
    ...options,
  })
  p.setDefaultTimeout(18000)
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) issues.push('Remote ' + r.url())
  })
  p.on('pageerror', (e) => issues.push(e.message.slice(0, 120)))
  p.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 160))
  })
  await p.goto(file + '?choose')
  return p
}
async function scene(p, name) {
  await p.waitForTimeout(420)
  const canvas = p.locator('.street>canvas[data-ready]')
  const data = await canvas.screenshot()
  const stats = await sharp(data).stats()
  assert.ok(
    stats.channels[0].stdev > 13,
    '3D view should have visible geometry',
  )
  await p.screenshot({ path: '.test-output/' + name + '.jpg', quality: 91 })
}
try {
  const p = await fresh()
  await click(p, 'Play as Imani')
  await p.locator('.street>canvas[data-ready]').waitFor()
  await scene(p, 'street')
  const ensureStreet = async (p) => {
    const box = await p.locator('.street>canvas').boundingBox()
    const { width, height } = p.viewportSize()
    assert.equal(box.width * box.height, width * height)
    assert.equal(await p.locator('.drawer').isVisible(), false)
    assert.equal(await p.locator('.conversation').count(), 0)
    assert.equal(
      await p.locator('.street-point').filter({ hasText: 'Coffee' }).count(),
      0,
    )
  }
  await ensureStreet(p)
  await p.locator('.street-point').filter({ hasText: 'Celeste' }).click()
  await p.locator('.interact').filter({ hasText: 'Talk to Celeste' }).waitFor()
  await p.keyboard.press('e')
  await scene(p, 'celeste')
  await click(p, /Build the smallest version/)
  assert.match(await p.locator('.result').innerText(), /Two-band demo/)
  assert.match(await p.locator('.time').innerText(), /8:35/)
  await click(p, 'Dismiss')
  await p.keyboard.press('r')
  await p.locator('.interact').filter({ hasText: 'Shared' }).waitFor()
  await p.keyboard.down('w')
  await p
    .locator('.interact')
    .filter({ hasText: 'Shared' })
    .waitFor({ state: 'hidden' })
  await p.keyboard.up('w')
  await click(p, 'Camera controls')
  await click(p, 'Turn left')
  await click(p, 'Return to location')
  await click(p, 'Open street map')
  await p
    .locator('.drawer .destination')
    .filter({ hasText: 'Twin Peaks' })
    .first()
    .click()
  await click(p, 'Guide me on foot in 3D')
  await p.locator('.walkto span').filter({ hasText: /km/ }).waitFor()
  await scene(p, 'guide')
  await click(p, 'Open street map')
  await p
    .locator('.drawer .destination')
    .filter({ hasText: 'Twin Peaks' })
    .first()
    .click()
  await click(p, /^Muni/)
  await click(p, 'Dismiss')
  await p.locator('.interact').filter({ hasText: 'Twin Peaks' }).waitFor()
  await scene(p, 'vista')
  assert.equal(await p.locator('.walkto').isVisible(), false)
  await click(p, 'Map')
  await p
    .locator('.drawer .destination')
    .filter({ hasText: 'Crissy Field' })
    .first()
    .click()
  await click(p, /^Muni/)
  await click(p, 'Dismiss')
  await p.locator('.street-name').filter({ hasText: 'Crissy Field' }).waitFor()
  await btn(p, 'Interact · Call the dog races').waitFor()
  await scene(p, 'bridge')
  await click(p, 'Map')
  await p
    .locator('.drawer .destination')
    .filter({ hasText: 'Golden Gate Park' })
    .first()
    .click()
  await click(p, /^Muni/)
  await click(p, 'Dismiss')
  await p.locator('.street-point').filter({ hasText: 'Coffee' }).click()
  await p.locator('.interact').filter({ hasText: 'Coffee' }).waitFor()
  const cash = Number(
    (await p.locator('.wallet').innerText()).replace(/[^0-9]/g, ''),
  )
  await p.keyboard.press('e')
  assert.match(await p.locator('.result').innerText(), /warm/)
  assert.equal(
    Number((await p.locator('.wallet').innerText()).replace(/[^0-9]/g, '')),
    cash - 4,
  )
  await p.close()
  console.log(
    '3D desktop passed. Met Celeste, built the demo, checked time, navigation, two landmarks, keyboard input and the $4 cart purchase.',
  )
  const mobile = await fresh({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await click(mobile, 'Play as Bea')
  await mobile.locator('.street>canvas[data-ready]').waitFor()
  await scene(mobile, 'handheld')
  await ensureStreet(mobile)
  const pad = mobile.locator('.joy')
  const rect = await pad.boundingBox()
  const cx = rect.x + rect.width / 2,
    cy = rect.y + rect.height / 2
  await mobile.mouse.move(cx, cy)
  await mobile.mouse.down()
  await mobile.mouse.move(cx, cy - 27)
  await mobile
    .locator('.interact')
    .filter({ hasText: 'Talk to Pilar' })
    .waitFor()
  await mobile.mouse.up()
  await click(mobile, 'Camera controls')
  await click(mobile, 'Return to location')
  await mobile
    .locator('.street-point')
    .filter({ hasText: 'Talk to Pilar' })
    .waitFor()
  await click(mobile, 'Camera controls')
  await mobile.locator('.street-point').tap()
  await mobile.locator('.interact').filter({ hasText: 'Talk to Pilar' }).tap()
  await scene(mobile, 'pilar')
  await click(mobile, /Ask about dry storage/)
  assert.match(await mobile.locator('.result').innerText(), /Measured string/)
  await click(mobile, /See Pilar’s side/)
  await mobile.locator('.conversation').waitFor()
  assert.match(
    await mobile.locator('.conversation').innerText(),
    /shelf by the onions/,
  )
  assert.match(await mobile.locator('.time').textContent(), /7:45/)
  await mobile.reload()
  await click(mobile, /Continue as Pilar/)
  await mobile.locator('.conversation').waitFor()
  await scene(mobile, 'shelf')
  await click(mobile, /Clear the shelf for Bea/)
  await click(mobile, /See Bea’s side/)
  await click(mobile, 'Bag')
  assert.match(
    await mobile.locator('.drawer').innerText(),
    /A dry shelf at Pilar/,
  )
  await mobile.reload()
  await click(mobile, /Continue as Bea/)
  await click(mobile, 'Bag')
  assert.match(
    await mobile.locator('.drawer').innerText(),
    /A dry shelf at Pilar/,
  )
  await mobile.close()
  console.log(
    '3D touch layout passed. Used the stick, returned, met Pilar and verified the storage request and answer across two reloads.',
  )
  const flat = await fresh()
  await flat.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args)
    }
  })
  await flat.reload()
  await click(flat, 'Play as Grace')
  await flat.locator('.sfmap').waitFor()
  assert.match(await flat.locator('.notice').innerText(), /Map mode is active/)
  await click(flat, 'Dismiss')
  await click(flat, /Wait an hour/)
  assert.match(await flat.locator('.result').innerText(), /hour/i)
  await flat.close()
  assert.deepEqual(issues, [])
  console.log(
    'Verified map fallback without WebGL and zero remote HTTP requests.',
  )
} finally {
  await browser.close()
}
