import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../..')
const dist = resolve(root, 'dist/sf-next')
const output = resolve(root, '.test-output/sf-next')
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

async function sampleFrames(page, count) {
  const result = await page.waitForFunction(
    async (count) => {
      const samples = []
      let previous = await new Promise(requestAnimationFrame)
      for (let i = 0; i < count; i++) {
        const time = await new Promise(requestAnimationFrame)
        samples.push(time - previous)
        previous = time
      }
      return samples
    },
    count,
    { timeout: 30000 },
  )
  return result.jsonValue()
}

async function checkImage(image, name) {
  const rgb = sharp(image).removeAlpha()
  const { channels } = await rgb.stats()
  const variance = channels.map((channel) => channel.stdev ** 2)
  assert(Math.max(...variance) > 25, `${name} appears blank (RGB variance ${variance})`)
  const pixels = await rgb.resize(144, 90).raw().toBuffer()
  let colorful = 0
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    if (Math.max(r, g, b) - Math.min(r, g, b) > 5) colorful++
  }
  assert(colorful > (0.01 * pixels.length) / 3, `${name} appears monochrome`)
  return variance
}

function checkStats(stats) {
  assert.equal(stats.ready, true)
  assert.equal(stats.isWebGPU, true, `Unexpected backend ${stats.backend}`)
  assert.deepEqual(stats.errors, [])
  assert(stats.triangles > 50000, `Expected over 50000 triangles, got ${stats.triangles}`)
  assert(stats.drawCalls > 0 && stats.drawCalls < 250, `Unexpected draw calls ${stats.drawCalls}`)
}

const report = {
  viewport: { width: 1440, height: 900 },
  screenshots: [],
  errors: [],
}
let browser
let page
await mkdir(output, { recursive: true })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  browser = await chromium.launch({ channel: 'chrome' })
  page = await browser.newPage({ viewport: report.viewport, deviceScaleFactor: 1 })
  page.on('console', (message) => {
    if (message.type() === 'error') report.errors.push(message.text())
  })
  page.on('pageerror', (error) => report.errors.push(error.stack ?? error.message))
  page.on('crash', () => report.errors.push('Chrome page crashed'))
  const url = `http://127.0.0.1:${server.address().port}/?cam=1&sun=afternoon&hud=0`
  await page.goto(url)
  await page.waitForFunction(
    () => {
      const app = window.__sfNext
      if (app?.ready === true) return true
      const errors = app?.getStats().errors
      if (errors?.length) throw new Error(errors.join('\n'))
      return false
    },
    null,
    { timeout: 30000 },
  )
  const views = [
    [1, 'afternoon'],
    [2, 'afternoon'],
    [3, 'afternoon'],
    [4, 'afternoon'],
    [1, 'golden'],
  ]
  for (const [index, [camera, sun]] of views.entries()) {
    if (index > 0) {
      await page.evaluate(
        ({ camera, sun }) => {
          window.__sfNext.setCamera(camera)
          if (sun === 'golden') window.__sfNext.setSun(sun)
        },
        { camera, sun },
      )
    }
    await sampleFrames(page, 15)
    if (index === 0) {
      report.frameTimesMs = await sampleFrames(page, 60)
      const durations = report.frameTimesMs.toSorted((a, b) => a - b)
      report.medianFps = 1000 / ((durations[29] + durations[30]) / 2)
      console.log(`Median FPS over 60 frames: ${report.medianFps.toFixed(2)}`)
    }
    const stats = await page.evaluate(() => window.__sfNext.getStats())
    console.log({ camera, sun, ...stats })
    report.stats ??= stats
    const name = `cam-${camera}${sun === 'golden' ? '-golden' : ''}.png`
    const image = await page.screenshot({ path: resolve(output, name) })
    const capture = { name, camera, sun, stats }
    report.screenshots.push(capture)
    try {
      capture.variance = await checkImage(image, name)
      checkStats(stats)
    } catch (error) {
      report.errors.push(`${name}: ${error.message}`)
    }
  }
  report.lastStats = await page.evaluate(() => window.__sfNext.getStats())
  assert.deepEqual(report.lastStats.errors, [])
} catch (error) {
  report.errors.push(error.stack ?? String(error))
  if (page && !page.isClosed()) {
    report.lastStats = await page.evaluate(() => window.__sfNext?.getStats()).catch(() => null)
  }
} finally {
  await browser?.close()
  server.close()
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
}
if (report.errors.length) {
  console.error(report.errors.join('\n'), report.lastStats ?? '')
  process.exitCode = 1
} else {
  console.log(`Verified 5 views. Screenshots and telemetry in ${output}`)
}
