import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../..')
const dist = resolve(root, 'dist/sf-next')
const output = resolve(root, '.test-output/sf-city')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.hdr': 'image/vnd.radiance',
  '.bin': 'application/octet-stream',
  '.css': 'text/css',
  '.map': 'application/json',
}

const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = await realpath(resolve(dist, pathname === '/' ? 'index.html' : '.' + pathname))
    if (!file.startsWith(dist + sep)) return res.writeHead(403).end()
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? mime['.bin'] }).end(body)
  } catch {
    res.writeHead(404).end()
  }
})

async function sampleFrames(page, count = 60) {
  return page.evaluate(async (count) => {
    const next = () => new Promise(requestAnimationFrame)
    const times = []
    let previous = await next()
    while (times.length < count) {
      const now = await next()
      if (now > previous) times.push(now - previous)
      previous = now
    }
    return times
  }, count)
}

async function checkImage(image, name) {
  const { data, info } = await sharp(image)
    .removeAlpha()
    .extract({ left: 180, top: 130, width: 1080, height: 500 })
    .resize(216, 100)
    .raw()
    .toBuffer({ resolveWithObject: true })
  let colorful = 0,
    total = 0,
    squared = 0
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    if (Math.max(r, g, b) - Math.min(r, g, b) > 6) colorful++
    const y = r * 0.2126 + g * 0.7152 + b * 0.0722
    total += y
    squared += y * y
  }
  const count = info.width * info.height,
    variance = squared / count - (total / count) ** 2
  assert(variance > 36, name + ' appears blank')
  assert(colorful > count * 0.02, name + ' appears monochrome')
  return { variance, colorFraction: colorful / count }
}
function checkStats(stats) {
  assert.equal(stats.ready, true)
  assert.equal(stats.isWebGPU, true, 'Unexpected backend ' + stats.backend)
  assert.deepEqual(stats.errors, [])
  assert(stats.drawCalls > 0 && stats.triangles > 50000, 'Missing scene geometry')
  assert(stats.nearTiles > 0 && stats.workerCount > 0, 'No streamed streets')
  assert.equal(stats.giReady, true)
}

const views = [
  ['north-beach', 'bike', 'fp', 'afternoon'],
  ['embarcadero', 'fly', 'aerial', 'morning'],
  ['alamo-square', 'fly', 'aerial', 'afternoon'],
  ['crissy-field', 'fly', 'aerial', 'afternoon'],
  ['twin-peaks', 'fly', 'aerial', 'afternoon'],
  ['market-fidi', 'fly', 'aerial', 'golden'],
]
const report = { viewport: { width: 1440, height: 900 }, screenshots: [], errors: [] }
let browser, page
await mkdir(output, { recursive: true })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  browser = await chromium.launch({ channel: 'chrome' })
  page = await browser.newPage({ viewport: report.viewport, deviceScaleFactor: 1 })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GPUValidationError|uncaptured WebGPU error|device lost/i.test(msg.text()))
      report.errors.push(msg.text())
  })
  page.on('pageerror', (error) => report.errors.push(error.stack ?? error.message))
  page.on('crash', () => report.errors.push('Chrome page crashed'))
  page.on('response', (response) => {
    if (response.status() >= 400) report.errors.push(response.status() + ' ' + response.url())
  })
  await page.goto(
    'http://127.0.0.1:' + server.address().port + '/?place=north-beach&mode=bike&view=fp&sun=afternoon&hud=1',
  )
  const settled = async () =>
    page.waitForFunction(
      () => {
        const error = document.querySelector('#loading')?.dataset.error
        if (error) throw new Error(error)
        const app = window.__sfCity
        return app?.ready && app === window.__sfNext && !app.getStats().pending && app.getStats().fps > 0
      },
      null,
      { timeout: 90000 },
    )
  const stats = () => page.evaluate(() => window.__sfCity.getStats())
  for (const [index, [place, mode, view, sun]] of views.entries()) {
    try {
      if (index)
        await page.evaluate(
          async ({ place, mode, view, sun }) => {
            window.__sfCity.setHud(false)
            await window.__sfCity.teleport(place, { mode, view, sun })
          },
          { place, mode, view, sun },
        )
      await settled()
      await sampleFrames(page, 8)
      const current = await stats()
      const name = place + '.png'
      const image = await page.screenshot({ path: resolve(output, name) })
      const capture = { name, place, mode, view, sun, stats: current }
      report.screenshots.push(capture)
      capture.image = await checkImage(image, name)
      checkStats(current)
      assert.equal(current.mode, mode)
      assert.equal(current.view, view)
      assert.equal(current.sun, sun)
      assert.equal(current.place, place)
      console.log(place, current.road, current.drawCalls + ' calls', current.triangles + ' triangles')
      if (!index) {
        assert.equal(current.hud, true)
        assert.match(current.road, /Columbus/i)
        assert.equal(await page.locator('#destinations button').count(), 8)
        assert(await page.locator('#map').isVisible())
        for (const key of ['parkedCars', 'movingCars', 'pedestrians'])
          assert(current[key] > 0, 'Missing ' + key)
        report.frameTimesMs = await sampleFrames(page)
        const durations = report.frameTimesMs.toSorted((a, b) => a - b)
        report.medianFps = 2000 / (durations[29] + durations[30])
        report.ride = await page.evaluate(() => window.__sfCity.driveForward(4))
        report.afterRide = await stats()
        console.log('Median fps over 60 frames', report.medianFps, 'Ride', report.ride)
        checkStats(report.afterRide)
        assert(report.ride.movedMeters > 20, 'Bike did not move 20 m down Columbus Avenue')
        assert(report.ride.minFps > 0 && report.ride.medianFps > 0)
        assert(report.afterRide.nearTiles >= current.nearTiles, 'Lost active streets during the ride')
        for (const [key, mode, view] of [
          ['b', 'bike', 'fp'],
          ['c', 'bike', 'chase'],
          ['f', 'car', 'chase'],
          ['c', 'car', 'fp'],
          ['v', 'fly', 'aerial'],
          ['v', 'car', 'chase'],
        ]) {
          await page.keyboard.press(key)
          await sampleFrames(page, 2)
          const transition = await stats()
          checkStats(transition)
          assert.equal(transition.mode, mode)
          assert.equal(transition.view, view)
        }
      }
    } catch (error) {
      report.errors.push(place + ' ' + (error.stack ?? error.message))
      if (!index && !(await page.evaluate(() => window.__sfCity?.ready).catch(() => false))) break
    }
  }
  report.lastStats = await stats()
  checkStats(report.lastStats)
  assert.equal(report.screenshots.length, views.length)
} catch (error) {
  report.errors.push(error.stack ?? String(error))
  if (page && !page.isClosed())
    report.lastStats = await page.evaluate(() => window.__sfCity?.getStats()).catch(() => null)
} finally {
  await browser?.close()
  server.close()
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
}
if (report.errors.length) {
  console.error(report.errors.join('\n'))
  process.exitCode = 1
} else console.log('Verified 6 districts. Screenshots and telemetry in ' + output)
