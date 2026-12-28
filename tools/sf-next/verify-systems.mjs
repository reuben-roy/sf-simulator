import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../..')
const dist = resolve(root, 'dist/sf-next')
const output = resolve(root, '.test-output/sf-systems')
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

const report = {
  viewport: { width: 1440, height: 900 },
  screenshots: [],
  stages: {},
  errors: [],
  physicsRequests: 0,
}
let browser, page
await mkdir(output, { recursive: true })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  browser = await chromium.launch({ channel: 'chrome' })
  page = await browser.newPage({ viewport: report.viewport, deviceScaleFactor: 1 })
  await page.addInitScript(() => {
    const observer = (window.__THREE_DEVTOOLS__ = new EventTarget())
    observer.addEventListener('observe', ({ detail }) => {
      if (!detail.isScene) return
      detail.addEventListener('childadded', ({ child }) => {
        if (child.isPerspectiveCamera) window.__captureCamera = child
      })
    })
  })
  page.on('request', (request) => {
    if (request.url().endsWith('/destruction-worker.js')) report.physicsRequests++
  })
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
  const call = (method, ...args) =>
    page.evaluate(([method, ...args]) => window.__sfCity[method](...args), [method, ...args])
  async function stage(name, screenshot = false) {
    const s = await stats()
    checkStats(s)
    assert.deepEqual(report.errors, [])
    report.stages[name] = s
    console.log(name, s.fps + ' fps', s.drawCalls + ' calls', s.mode, s.sun)
    if (screenshot) {
      const path = resolve(output, name + '.png')
      const image = await page.screenshot({ path })
      report.screenshots.push({ name, path, ...(await checkImage(image, name)) })
    }
    return s
  }
  async function aimAcrossLot(pitch) {
    await page.evaluate(
      ({ x, z, pitch }) => {
        const app = window.__sfCity
        const eye = app.getStats()
        const distance = Math.hypot(x - eye.x, z - eye.z)
        app.aimAt(x, eye.y + Math.tan(pitch) * distance, z)
      },
      { x: target.x, z: target.z, pitch },
    )
  }
  async function captureCollapse() {
    const pitch = -Math.PI / 12
    await aimAcrossLot(pitch)
    // Only raise the render camera. Keep the player in place for the rubble raycast.
    const y = target.ground + 5
    await page.evaluate((y) => {
      const camera = window.__captureCamera
      const scene = camera.parent
      const { onBeforeRender, onAfterRender } = scene
      let eyeY
      scene.onBeforeRender = function (...args) {
        onBeforeRender.apply(this, args)
        if (args[2] !== camera) return
        eyeY = camera.position.y
        camera.position.y = y
        camera.updateMatrixWorld()
      }
      scene.onAfterRender = function (...args) {
        if (args[2] === camera) {
          camera.position.y = eyeY
          camera.updateMatrixWorld()
        }
        onAfterRender.apply(this, args)
      }
      window.__restoreCapture = () => Object.assign(scene, { onBeforeRender, onAfterRender })
    }, y)
    try {
      await page.waitForTimeout(180)
      const result = await stage('breakaway-collapse', true)
      result.capture = { pitch, y }
      return result
    } finally {
      await page.evaluate(() => {
        window.__restoreCapture()
        delete window.__restoreCapture
      })
    }
  }
  await settled()
  const startup = await stage('startup')
  assert.equal(startup.mode, 'bike')
  assert.equal(startup.physicsLoaded, false)
  assert.equal(startup.addressCount, 0)
  assert.equal(report.physicsRequests, 0)
  const drive = (seconds, throttle = 0, steer = 0, handbrake = false) =>
    call('simulateDrive', { seconds, throttle, steer, handbrake })
  for (const [name, sun] of [
    ['dry', 'afternoon'],
    ['wet', 'rain'],
  ]) {
    await call('teleport', 'north-beach', { mode: 'car', sun })
    await settled()
    const straight = await drive(1.82, 1)
    const turn = await drive(0.28, 0.6, -0.52)
    const recovery = await drive(0.68)
    report[name] = { straight, turn, recovery }
    console.log(name, straight.mph, turn.yawRate, recovery.yawRate)
    assert(straight.mph > 12 && Math.abs(turn.yawRate) > 0.08)
    assert(Math.abs(recovery.yawRate) < 0.15)
    assert(recovery.speed > 3 && !recovery.impactCount)
    const current = await stage(name + '-recovery')
    assert.equal(current.weather.rainActive, sun === 'rain')
  }
  assert(report.wet.recovery.wetGrip < report.dry.recovery.wetGrip)
  report.slide = await drive(0.55, 1, 1, true)
  console.log('slide', report.slide.slip, report.slide.peakSlip)
  assert(report.slide.peakSlip > 0.3)
  await stage('rain-driving', true)
  await call('teleport', 'market-fidi', { mode: 'car', sun: 'night' })
  await settled()
  await drive(1.65, 1)
  const night = await stage('night-headlights', true)
  assert(night.weather.nightActive && night.weather.headlightOn)
  await call('teleport', 'north-beach', { mode: 'car', sun: 'afternoon' })
  await settled()
  await page.keyboard.press('/')
  await page.locator('#search').fill('600 Montgomery')
  await call('loadAddresses')
  await page
    .locator('#destinations')
    .getByText(/600 Montgomery St/i)
    .first()
    .waitFor()
  await page.keyboard.press('Escape')
  assert(await page.locator('#drawer').isHidden())
  const matches = await call('searchDirectory', '600 Montgomery')
  assert(matches.some((m) => m.kind === 'address' && /600 Montgomery St/i.test(m.label)))
  assert(
    (await call('searchDirectory', 'Tartine')).some((m) => m.kind === 'food' && /Tartine/i.test(m.label)),
  )
  const ferry = (await call('searchDirectory', 'Ferry Building')).find((m) => m.kind === 'destination')
  assert(ferry)
  const route = await call('routeTo', ferry.x, ferry.z, 'Ferry Building')
  assert(route.totalMeters > 500 && route.turns.length > 0)
  report.route = { meters: route.totalMeters, turns: route.turns }
  await page.keyboard.press('g')
  await page.locator('#guide[aria-pressed=true]').waitFor()
  await call('driveForward', 0.5)
  const navigation = await stage('directory-route', true)
  assert(navigation.guidance && navigation.guided)
  assert.equal(navigation.addressCount, 224300)
  assert.equal(navigation.siteCount, 3563)
  assert.equal(navigation.physicsLoaded, false)
  assert.equal(report.physicsRequests, 0)
  await page.locator('#clear').click()
  assert.equal((await stats()).guidance, null)
  await call('enterBreakaway')
  await page.waitForFunction(() => window.__sfCity.getStats().breakaway.grounded)
  assert.equal((await stage('breakaway')).physicsLoaded, true)
  await page.locator('#loadout').waitFor()
  await page.mouse.move(640, 450)
  await page.mouse.down()
  await page.mouse.move(700, 435, { steps: 6 })
  await page.mouse.up()
  await page.waitForFunction(
    (yaw) => Math.abs(window.__sfCity.getStats().yaw - yaw) > 0.1,
    report.stages.breakaway.yaw,
  )
  assert.equal(report.physicsRequests, 1)
  for (const slot of [1, 2, 3, 1]) {
    await page.keyboard.press(String(slot))
    assert.equal((await stats()).breakaway.slot, slot)
  }
  const target = await call('aimAtNearestBuilding')
  report.target = target
  console.log('target', target)
  assert(target)
  await page.waitForTimeout(400)
  report.shots = []
  async function shoot() {
    const shot = await call('firePrimary')
    report.shots.push(shot)
    console.log('shot', shot)
    return shot
  }
  const { first, frameTimesMs } = await page.evaluate(async () => {
    const first = await window.__sfCity.firePrimary()
    // Include the interval containing the worker reply and the first visible debris frame.
    let previous = document.timeline.currentTime
    const frameTimesMs = []
    while (frameTimesMs.length < 30) {
      const now = await new Promise(requestAnimationFrame)
      if (now > previous) frameTimesMs.push(now - previous)
      previous = now
    }
    return { first, frameTimesMs }
  })
  report.shots.push(first)
  report.breachFrameTimesMs = frameTimesMs
  report.breachFps = (1000 * frameTimesMs.length) / frameTimesMs.reduce((a, b) => a + b, 0)
  console.log('First breach over 30 frames', report.breachFps, 'fps', first)
  assert(first.hit && first.breached && first.glassBroken > 0)
  await page.waitForFunction(() => {
    const s = window.__sfCity.getStats()
    return s.totalDebrisDrawCalls > 0 && s.breakaway.comboTimer < 3.92
  })
  const site = await call('getSiteSnapshot', first.siteId)
  assert(site.breachedFloors.length > 1 && site.exposedDecks.length > 0)
  const breach = await stage('breakaway-breach', true)
  assert(breach.activeBodies > 0 && site.severedColumns.length > 0)
  await call('selectWeapon', 2)
  await call('aimAt', target.point[0] + 6, target.point[1], target.point[2])
  assert((await shoot()).fired)
  assert.equal((await stats()).breakaway.ammo, 44)
  await call('selectWeapon', 1)
  const [x, , z] = target.point
  const normal = site.craters[0].normal
  for (const offset of [0, 6, -6, 11, -11, 16, -16]) {
    await page.waitForTimeout(950)
    const current = await call('getSiteSnapshot', first.siteId)
    if (current.collapsed || current.collapsing) break
    await call('aimAt', x + normal[2] * offset, target.ground + 3, z - normal[0] * offset)
    const shot = await shoot()
    if (shot.collapsed && shot.siteId === first.siteId) break
  }
  await page.waitForFunction(() => window.__sfCity.getStats().collapsedSites >= 1)
  await page.waitForFunction(
    () => {
      const s = window.__sfCity.getStats()
      return s.settledBodies > 10 && s.activeBodies < s.settledBodies
    },
    null,
    { timeout: 45000 },
  )
  const rubble = await call('getRubbleColliders')
  console.log('rubble', rubble.length)
  rubble.sort((a, b) => b.r - a.r)
  const collapse = await captureCollapse()
  assert(collapse.glassShardsBroken > 0 && collapse.collapsedSites >= 1)
  let pile
  for (const p of rubble.slice(0, 60)) {
    const hit = await call('aimAt', p.x, p.topY - 0.22, p.z)
    if (hit?.kind === 'rubble') {
      pile = p
      break
    }
  }
  assert(pile, 'No visible rubble')
  assert.equal((await stats()).target?.kind, 'rubble')
  const restrike = await shoot()
  assert(restrike.rubbleRestruck > 0)
  assert((await stage('restrike')).rubbleRestrikes > collapse.rubbleRestrikes)
  // An intervening roof may still be standing after the cascade. Vault it, then hook the tower.
  report.grapples = []
  for (let ascent = 0; ascent < 4; ascent++) {
    const hit = await call('aimAt', 1346, 69, -2842)
    assert.equal(hit?.kind, 'building')
    assert(await call('fireGrapple'))
    const attached = await stats()
    assert(attached.breakaway.grappling && !attached.breakaway.grounded)
    report.grapples.push(hit)
    await page.waitForFunction(() => {
      const s = window.__sfCity.getStats()
      return s.y > 42 || !s.breakaway.grappling
    })
    if ((await stats()).y > 42) break
  }
  assert((await stats()).y > 42)
  assert(await call('toggleParachute'))
  await aimAcrossLot(-0.18)
  await page.waitForTimeout(220)
  assert((await stage('breakaway-parachute', true)).breakaway.parachuteOpen)
  await call('resetAftermath')
  await settled()
  const reset = await stage('reset')
  assert.equal(reset.damagedSites, 0)
  assert.equal(reset.collapsedSites, 0)
  await page.keyboard.press('x')
  await page.waitForFunction(() => window.__sfCity.getStats().mode === 'car')
  await page.keyboard.press('p')
  await page.locator('#search').fill('')
  await page.getByRole('button', { name: 'Gas', exact: true }).click()
  await page.locator('#destinations').getByText('Route', { exact: true }).first().click()
  assert((await stats()).guidance)
  await page.keyboard.press('/')
  await page.getByRole('button', { name: 'Food', exact: true }).click()
  await page.locator('#search').fill('Tartine')
  await page.locator('#destinations').getByText('Go', { exact: true }).first().click()
  await settled()
  const arrival = await stage('directory-go')
  assert.equal(arrival.place, 'custom')
  const tartine = (await call('searchDirectory', 'Tartine')).find((m) => m.kind === 'food')
  assert(Math.hypot(tartine.x - arrival.x, tartine.z - arrival.z) < 90)
  await call('setHud', false)
  assert(await page.locator('#hud').isHidden())
  await stage('return')
  assert.deepEqual(report.errors, [])
  assert.equal(report.screenshots.length, 6)
  assert(report.breachFps >= 45, 'First breach below 45 FPS over 30 frames: ' + report.breachFps)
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
} else console.log('Verified driving, navigation and Breakaway. Screenshots and telemetry in ' + output)
