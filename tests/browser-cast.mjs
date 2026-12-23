import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.mjs'

const root = process.env.GAME_ROOT && pathToFileURL(process.env.GAME_ROOT + '/')
const { server, url } = await serve(0, root)
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
})
const errors = []
const snapshots = '.test-output/openings'
await mkdir(snapshots, { recursive: true })
async function openLife(page) {
  await page.goto(url+'?choose')
  await page.getByRole('button', { name: 'Browse all 42' }).click()
  return page.locator('.resident')
}
try {
  const page = await browser.newPage()
  const names = await (
    await openLife(page)
  ).evaluateAll((cards) => cards.map((c) => c.getAttribute('aria-label')))
  assert.equal(new Set(names).size, 42)
  await page.close()
  for (const [index, label] of names.entries()) {
    const touch = index % 2 === 1
    const p = await browser.newPage({
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      hasTouch: touch,
      isMobile: touch,
    })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errors.push([label, e.message.slice(0, 100)]))
    const use = (item) => (touch ? item.tap() : item.click())
    const labelPath =
      snapshots + '/' + String(index + 1).padStart(2, '0') + '.jpg'
    try {
      await openLife(p)
      await use(p.getByRole('button', { name: label, exact: true }))
      await p.locator('.street>canvas[data-ready]').waitFor()
      const marker = p.locator('.street-point[data-type=story]')
      const talk = p.locator('.interact').filter({ hasText: /Talk to/ })
      await marker.or(talk).first().waitFor()
      await p.screenshot({ path: labelPath, quality: 85 })
      const target = (await marker.isVisible())
        ? (await marker.innerText()).split(' · ')[0]
        : ''
      if (target) await use(marker)
      await talk.waitFor()
      if (target)
        assert.ok(
          (await talk.innerText()).includes(target),
          'Wrong person after choosing ' + target,
        )
      await use(talk)
      const dialog = p.getByRole('dialog', { name: /^With / })
      await dialog.waitFor()
      const choices = dialog.locator('.choice:enabled')
      assert.ok((await choices.count()) > 0, 'No available choices')
      const choice = choices.first()
      const box = await choice.boundingBox()
      assert.ok(
        box && box.y >= 0 && box.y + box.height <= p.viewportSize().height,
        'First choice off screen',
      )
      await use(choice)
      await p.locator('.story-result').waitFor()
      assert.ok((await p.locator('.story-result').innerText()).length > 24)
      console.log(index + 1, label, 'OK')
    } catch (e) {
      errors.push([label, e.message.slice(0, 300)])
      await p.screenshot({ path: labelPath + '.failed.jpg' })
      console.error('FAILED', errors.at(-1))
    } finally {
      await p.close()
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'All 42 openings completed in Chromium, alternating desktop and touch.',
  )
} finally {
  server.close()
  await browser.close()
}
