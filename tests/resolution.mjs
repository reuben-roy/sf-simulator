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
}finally{await browser.close();server?.close()}
