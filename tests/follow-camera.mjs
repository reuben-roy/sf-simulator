import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.mjs'
import { gamePage } from './game-page.mjs'

const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
const { server, url } = await serve()
let browser
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
  const page = await gamePage(browser, { viewport: { width: 1100, height: 750 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url + '?scene=apartments', { waitUntil: 'domcontentloaded' })
  await page.locator('.street[data-view="chase"][data-vehicle="foot"]>canvas[data-ready]').waitFor()
  const street = page.locator('.street')
  const sample = ms => street.evaluate(async (el, duration) => {
    const frames = []
    let elapsed = 0, last
    do {
      const now = await new Promise(resolve => requestAnimationFrame(resolve))
      // Street simulation caps each step at 90 ms on slow renderers.
      if (last !== undefined) elapsed += Math.min(now - last, 90)
      last = now
      const { cameraYaw, facing, x, z } = el.dataset
      frames.push({ yaw: +cameraYaw, facing: +facing, x: +x, z: +z, elapsed })
    } while (elapsed < duration)
    return frames
  }, ms)
  const orbit = async () => {
    await page.mouse.move(480, 370)
    await page.mouse.down()
    await page.mouse.move(640, 370, { steps: 4 })
    await page.mouse.up()
  }

  const [start] = await sample(0)
  const left = start.yaw + Math.PI / 2
  await page.keyboard.down('a')
  const walk = await sample(2000)
  await page.keyboard.up('a')
  const end = walk.at(-1)
  assert.ok(Math.hypot(end.x - start.x, end.z - start.z) > 3, 'Imani barely moved')
  for (const frame of walk) {
    const drift = (frame.x - start.x) * Math.cos(left) - (frame.z - start.z) * Math.sin(left)
    assert.ok(Math.abs(drift) < .35, 'Holding A bent the path by ' + drift + ' m')
  }
  assert.ok(gap(end.facing, left) < .12, 'Imani turned away from her original path')
  assert.ok(walk.every(f => gap(f.yaw, start.yaw) < .015), 'Sideways input rotated the movement axes')
  const settle = await sample(2700)
  assert.ok(settle.some(f => gap(f.yaw, start.yaw) > .2 && gap(f.yaw, left) > .25), 'Camera skipped the turn')
  assert.ok(gap(settle.at(-1).yaw, left) < .04, 'Camera did not settle after release')
  for (let i=1;i<settle.length;i++) {
    const dt=(settle[i].elapsed-settle[i-1].elapsed)/1000
    assert.ok(gap(settle[i].yaw,settle[i-1].yaw)<1.65*dt+.015, 'Camera snapped')
  }

  for (const [key, pressed, offset] of [
    ['a',true,Math.PI/2], ['w',true,Math.PI/4], ['a',false,0], ['w',false,0],
    ['s',true,Math.PI], ['s',false,Math.PI], ['w',true,0], ['w',false,0],
  ]) {
    await page.keyboard[pressed?'down':'up'](key)
    const frames=await sample(pressed?610:420)
    assert.ok(frames.every(f => gap(f.yaw,left)<.025), key+' moved the camera')
    assert.ok(gap(frames.at(-1).facing,left+offset)<.05, key+' no longer followed the screen axes')
  }

  await orbit()
  const idle = await sample(4000)
  const manual = idle.find(f => f.elapsed >= 60).yaw
  assert.ok(gap(manual, left) > .7, 'Drag did not orbit')
  assert.ok(idle.filter(f => f.elapsed >= 60 && f.elapsed < 1000).every(f => gap(f.yaw, manual) < .08),
    'Camera fought the manual orbit')
  assert.ok(idle.every(f => gap(f.facing, left) < .12), 'Orbit turned Imani')
  assert.ok(gap(idle.at(-1).yaw, left) < .12, 'Camera did not return while idle')

  await page.keyboard.press('c')
  await page.locator('.street[data-view="eyes"]').waitFor()
  await orbit()
  const eyes = (await sample(100)).at(-1)
  assert.ok(gap(eyes.yaw, left) > .7, 'First-person drag did not turn the view')
  await page.keyboard.down('d')
  const strafe = await sample(2400)
  await page.keyboard.up('d')
  assert.ok(strafe.every(f => gap(f.yaw, eyes.yaw) < .04), 'First-person view auto-rotated')
  await page.close()

  const touch = await gamePage(browser, {
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
  })
  touch.on('pageerror', error => errors.push(error.message))
  await touch.goto(url + '?scene=apartments', { waitUntil: 'domcontentloaded' })
  await touch.locator('.street[data-view="chase"]>canvas[data-ready]').waitFor()
  const joy = touch.getByRole('button', { name: 'Drag to move' })
  await joy.waitFor()
  const rect = await joy.boundingBox()
  const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
  const client = await touch.context().newCDPSession(touch)
  const finger = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await finger('touchStart', point)
  await finger('touchMove', { ...point, x: point.x - 32 })
  await touch.waitForFunction(z => +document.querySelector('.street').dataset.z > z + 3.3, start.z,
    { timeout: 10000 })
  await finger('touchEnd')
  const pose = await touch.locator('.street').evaluate(el => ({ ...el.dataset }))
  assert.ok(gap(+pose.cameraYaw, start.yaw) < .02, 'The joystick rotated its own axes')
  await touch.waitForFunction(angle => Math.cos(+document.querySelector('.street').dataset.cameraYaw-angle)>.998, left, { timeout: 5500 })
  assert.ok(gap(+pose.facing, left) < .12, 'Held joystick input bent the path')
  assert.deepEqual(errors, [])
  console.log('On-foot camera followed the turn, respected orbit, preserved first-person aim and followed touch input')
} finally {
  await browser?.close()
  server.close()
}
