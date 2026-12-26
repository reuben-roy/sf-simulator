// The drawing buffer is discarded after compositing. Read it in the
// very frame that resized it, before a second render can hide a flash.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const live=process.argv[2]==='--live',file=live?undefined:process.argv[2]
const {url,server}=live?{url:'https://sf-simulator.explosion.fun/'}:file?{url:pathToFileURL(file).href}:await serve()
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
try{
  const page=await gamePage(browser,{viewport:{width:960,height:540},offline:!!file})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const frame=window.requestAnimationFrame.bind(window)
    const changes=window.resizes=[]
    let last=-1,stamp=0,slow=true
    window.requestAnimationFrame=callback=>frame(now=>{
      const canvas=document.querySelector('canvas.bw-world[data-ready=true]')
      if(!canvas)return callback(now)
      // Drive the real adaptive renderer below and above its thresholds.
      if(now!==last){stamp=last<0?now:stamp+(slow?60:16);last=now}
      const width=canvas.width
      callback(stamp)
      if(width===canvas.width)return
      const gl=canvas.getContext('webgl2')
      const pixel=new Uint8Array(4)
      let light=0
      for(const u of [.25,.5,.75])for(const v of [.25,.5,.75]){
        gl.readPixels(Math.floor(canvas.width*u),Math.floor(canvas.height*v),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        light=Math.max(light,pixel[0],pixel[1],pixel[2])
      }
      changes.push({from:width,to:canvas.width,light})
      slow=false
    })
  })
  await page.goto(new URL('?scene=breakaway&start=second',url).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.resizes.length>=2,null,{timeout:45000})
  const changes=await page.evaluate(()=>window.resizes.slice(0,2))
  console.log(engine,changes)
  assert.deepEqual(errors,[])
  assert.ok(changes[0].from>changes[0].to&&changes[1].to>changes[1].from)
  assert.ok(changes.every(c=>c.light>15),'A resolution change blanked the rendered scene')
  await page.close()

  const play = await gamePage(browser, { viewport: { width: 960, height: 540 }, offline: !!file })
  play.on('pageerror', (e) => errors.push(e.message))
  play.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  const setting = play.getByLabel('3D resolution')
  const meter = play.locator('.sf-meter')
  const street = play.locator('.street>canvas[data-ready=true]')
  const stunt = play.locator('canvas.bw-world[data-ready=true]')
  const check = async (canvas, mode, input) => {
    await canvas.waitFor()
    await play.waitForFunction(
      ({ mode, input }) => {
        const scene = document.querySelector('.street>canvas, canvas.bw-world')
        return scene?.dataset.upscale === mode && scene?.dataset.internal === input
      },
      { mode, input },
      { timeout: 10000 },
    )
  }
  const close = play
    .getByRole('dialog', { name: 'Game menu' })
    .getByRole('button', { name: 'Close', exact: true })
  await play.goto(new URL('?scene=sunbreak', url).href)
  await street.waitFor()
  await play.getByRole('button', { name: 'Menu', exact: true }).click()
  if ((await street.getAttribute('data-temporal')) === 'available') {
    await setting.selectOption('quality')
    await play.getByLabel('Show FPS and resolution').check()
    await close.click()
    await check(street, 'quality', '640×360')
    await meter.filter({ hasText: '640×360 → 960×540' }).waitFor()
    await play.keyboard.press('c')
    await play.setViewportSize({ width: 901, height: 601 })
    await check(street, 'quality', '601×401')
    await play.goto(new URL('?scene=breakaway&start=second', url).href)
    await check(stunt, 'quality', '601×401')
    for (const [mode, size] of [
      ['performance', '451×301'],
      ['balanced', '530×354'],
      ['native', '901×601'],
    ]) {
      await play.keyboard.press('Escape')
      await setting.selectOption(mode)
      await play.getByRole('button', { name: 'Resume', exact: true }).click()
      await check(stunt, mode, size)
    }
    console.log('Temporal controls, resizing, persistence, FPS and return to native passed')
  }
  await play.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      return name === 'EXT_color_buffer_float' ? null : get.call(this, name)
    }
  })
  await play.goto(new URL('?scene=breakaway&upscale=quality', url).href)
  await stunt.waitFor()
  assert.equal(await stunt.getAttribute('data-upscale'), 'auto')
  await play.keyboard.press('Escape')
  assert.equal(await setting.inputValue(), 'auto')
  assert.ok(await setting.locator('[value=quality]').evaluate((option) => option.disabled))
  console.log('Unavailable temporal mode falls back to Auto')
  assert.deepEqual(errors, [])
}finally{await browser.close();server?.close()}
