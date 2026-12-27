import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { serve } from './serve.mjs'

const out = process.env.CAPTURE || '.test-output/embarcadero'
await mkdir(out, { recursive: true })
const { server, url } = await serve(
  0,
  pathToFileURL(resolve(process.env.WEB_ROOT || 'dist/web') + '/'),
)
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || 'chrome',
})
const shots = {}
try {
  for (const crash of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 810 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url + '?scene=sunbreak')
    await page.locator('.street>canvas[data-ready]').waitFor()
    await page.keyboard.press('h')
    await page.waitForTimeout(950)
    const distance = (d) =>
      page.waitForFunction(
        (d) => +document.querySelector('.street').dataset.distance >= d,
        d,
        { timeout: 12000 },
      )
    const shot = async (name) => {
      const state = await page
        .locator('.street')
        .evaluate((el) => ({ ...el.dataset }))
      shots[name] = state
      console.log(
        name,
        state.distance,
        state.speed,
        state.look,
        state.impactKind,
      )
      await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    }
    await page.keyboard.down('w')
    if (crash) {
      await distance(15)
      await page.keyboard.down('d')
      await page.waitForFunction(
        () => +document.querySelector('.street').dataset.impact > 0,
        undefined,
        { timeout: 6500 },
      )
      await shot('impact')
      await page.keyboard.up('d')
    } else {
      await distance(7)
      await shot('chase')
      await distance(27)
      await page.mouse.move(650, 405)
      await page.mouse.down()
      await page.mouse.move(734, 405, { steps: 5 })
      await page.mouse.up()
      await distance(35)
      await shot('quarter')
      await page.mouse.down()
      await page.mouse.move(650, 405, { steps: 5 })
      await page.mouse.up()
      await distance(74)
      await shot('pass')
    }
    await page.keyboard.up('w')
    await page.close()
    if (errors.length) throw Error(errors.join(', '))
  }
  await writeFile(out + '/shots.json', JSON.stringify(shots, null, 2) + '\n')
} finally {
  await browser.close()
  server.close()
}
