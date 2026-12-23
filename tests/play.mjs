import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
const address = pathToFileURL('dist/index.html').href
const browser =
  process.env.PW_CHANNEL === 'webkit'
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
const issues = []
const seen = []
await mkdir('.test-output', { recursive: true })
async function open(ctx, width, height) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(11500)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) seen.push(req.url())
  })
  await page.setViewportSize({ width, height })
  await page.goto(address + '?choose')
  await page.evaluate(() => document.fonts.ready)
  return page
}
const shot = async (p, name) => {
  await p.waitForTimeout(200)
  await p.screenshot({ path: '.test-output/' + name + '.jpg', quality: 90 })
}
const btn = (p, name) =>
  p.getByRole('button', { name, exact: typeof name === 'string' }).first()
const pick = async (p, name) => btn(p, name).click()
const text = async (p, s) => p.locator(s).first().innerText()
const checkLayout = async (p) => {
  const bad = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        'body, .drawer, nav, .bar,.cast,.hero,.choice,.row.title',
      ),
    )
      .filter((e) => e.scrollWidth - e.clientWidth > 2)
      .map((e) => e.className),
  )
  assert.deepEqual(bad, [])
}
try {
  const ctx = await browser.newContext({ offline: true })
  const p = await open(ctx, 1440, 900)
  await shot(p, 'choose')
  await pick(p, 'Browse all 42')
  assert.equal(await p.locator('.resident').count(), 42)
  await p.getByRole('searchbox').fill('priest')
  assert.equal(await p.locator('.resident').count(), 1)
  await pick(p, 'Back')
  await pick(p, 'Play as Imani')
  await p.locator('.street>canvas[data-ready]').waitFor()
  await shot(p, 'playing')
  await pick(p, 'Today')
  await pick(p, 'Look around')
  const room = p.getByRole('dialog', { name: 'Look around' })
  await room.locator('canvas[data-ready]').waitFor()
  await room.getByRole('button', { name: /Make breakfast/ }).click()
  await room.locator('.tone-ready').waitFor()
  await room.getByRole('button',{name:'Flip the egg'}).click()
  await room.getByRole('button',{name:'Eat breakfast'}).click()
  assert.match(await text(p, '.inside-details'), /egg/)
  assert.match(await text(p, '.room-location'), /7:50 am.*\$182/)
  await pick(p, 'Room actions')
  await room.locator('.room-tray').getByRole('button',{name:/Put on Sunday/}).click()
  assert.match(await text(p, '.inside-details'), /needle/)
  await pick(p, 'Room actions')
  await room.locator('.room-tray').getByRole('button',{name:/Feed the cat/}).click()
  assert.match(await text(p, '.inside-details'), /apron/)
  await pick(p, 'Close scene')
  await pick(p, /Find Celeste outside/)
  await p.locator('.street-point').filter({ hasText: 'Celeste' }).click()
  await pick(p, /Interact · Talk to Celeste/)
  await pick(p, /Build the smallest version/)
  assert.match(await text(p, '.result'), /kettle/)
  await pick(p, 'Bag')
  await pick(p, /Mend the apron/)
  assert.match(await text(p, '.drawer'), /Chili oil recipe/)
  await pick(p, 'Phone')
  await pick(p, /^Theo\b/)
  await pick(p, /Check in/)
  await pick(p, 'Today')
  await pick(p, /Wait an hour/)
  await pick(p, 'Journal')
  await pick(p, /Play as Theo/)
  assert.match(await text(p, '.identity'), /Theo/)
  await pick(p, 'Menu')
  assert.equal(await p.locator('dialog .save').count(), 2)
  const dl = p.waitForEvent('download')
  await pick(p, 'Download Imani')
  const save = await dl
  const raw = await readFile(await save.path())
  assert.ok(JSON.parse(raw).steps.includes('msg:1:news'))
  await p.locator('dialog input').setInputFiles({
    name: 'save.json',
    mimeType: 'application/json',
    buffer: raw,
  })
  await p.locator('dialog[aria-label="Game menu"]').waitFor({ state: 'hidden' })
  assert.match(await text(p, '.identity'), /Imani/)
  await p.reload()
  await pick(p, /Continue as Imani/)
  await pick(p, 'Map')
  await p.locator('.drawer .destination').filter({hasText:'Mina’s kitchen'}).first().click()
  await shot(p, 'trip')
  await pick(p, /^Muni/)
  await pick(p, 'Today')
  assert.match(await text(p, '.caption'), /Mina/)
  await pick(p, 'Plans')
  assert.match(await text(p, '.drawer'), /dinner/i)
  await pick(p, 'Map')
  await p.getByRole('searchbox').fill('beach')
  await pick(p, /Ocean BeachOuter|Ocean Beach Outer/)
  await pick(p, /^Walk|^Muni/)
  await pick(p, 'Map')
  await pick(p, 'Zoom in')
  await pick(p, 'Fit city')
  await pick(p, 'Find my location')
  await checkLayout(p)
  console.log(
    'Desktop: offline launch, cast, story, bag, phone, branching, saves, travel, map controls, agenda',
  )
  await ctx.close()
  for (const width of [320, 390, 768, 1024]) {
    const c = await browser.newContext({
      offline: true,
      hasTouch: true,
      isMobile: width < 600,
    })
    const mobile = await open(c, width, 844)
    await checkLayout(mobile)
    await pick(mobile, 'Play as Bea')
    await pick(mobile, 'Today')
    await pick(mobile, 'Look around')
    const bench=mobile.locator('.room-view[data-kind="camp"]')
    await bench.locator('canvas[data-ready]').waitFor()
    await bench.locator('[data-spot="kit"][data-visible=true]').waitFor()
    await bench.locator('button[aria-label="Room actions"]').tap()
    await bench.getByRole('button',{name:/Save the loose gold flakes/}).last().tap()
    await bench.locator('canvas[data-look="gold"]').waitFor()
    assert.match(await text(mobile,'.inside-details'),/birthday card/)
    await mobile.locator('dialog.inside[open]').waitFor()
    await mobile.keyboard.press('Escape')
    await bench.locator('canvas[data-look=""]').waitFor()
    await mobile.keyboard.press('Escape')
    await mobile.locator('dialog.inside').waitFor({ state: 'hidden' })
    await checkLayout(mobile)
    await pick(mobile, 'Map')
    await checkLayout(mobile)
    await mobile
      .locator('.drawer .destination')
      .filter({ hasText: 'Pilar' })
      .first()
      .click()
    await checkLayout(mobile)
    if (width === 390) await shot(mobile, 'phone-map')
    await mobile
      .locator('.drawer .choice')
      .filter({ hasText: 'Walk' })
      .first()
      .click()
    await pick(mobile, 'Today')
    await pick(mobile, /Wait for One missing letter/)
    await checkLayout(mobile)
    if (width === 390) await shot(mobile, 'phone-event')
    await pick(mobile, /Paint a removable/)
    assert.match(await text(mobile, '.wallet'), /116/)
    await pick(mobile, 'Menu')
    await pick(mobile, 'Choose another life')
    await pick(mobile, 'Shuffle')
    await pick(mobile, 'Play as Father Tomás')
    await checkLayout(mobile)
    await c.close()
    console.log(
      'Touch width ' +
        width +
        ': playable market event, correct pay, resident switch',
    )
  }
  const shared = await browser.newContext({ offline: true })
  const a = await open(shared, 1280, 720)
  const b = await open(shared, 1280, 720)
  await pick(a, 'Play as Imani')
  await pick(b, 'Play as Grace')
  await pick(a, 'Today')
  await pick(a, /Wait an hour/)
  await b.reload()
  await pick(b, 'Menu')
  assert.equal(await b.locator('dialog .save').count(), 2)
  await b.locator('.resume-link').filter({ hasText: 'Imani' }).click()
  await pick(a, /Wait an hour/)
  await pick(b, 'Today')
  await pick(b, /Make breakfast/)
  await a.reload()
  await pick(a, 'Menu')
  assert.equal(await a.locator('dialog .save').count(), 3)
  await shared.close()
  console.log(
    'Simultaneous saves: independent slots and competing edits retained',
  )
  assert.deepEqual(issues, [])
  assert.deepEqual(seen, [])
} finally {
  await browser.close()
}
