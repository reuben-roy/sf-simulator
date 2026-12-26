import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

// Time events inside the page. A key press can block long before Playwright
// gets control back, and a canvas can exist before the first usable frame.
const engine=process.env.PW_CHANNEL||'chrome'
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const live=process.argv[2]==='--live'
const file=live?undefined:process.argv[2]
const {server,url}=live?{url:'https://sf-simulator.explosion.fun/'}:file?{url:pathToFileURL(file).href+'?scene=life'}:await serve()
const out=process.env.CAPTURE||'.test-output/map-performance/'+engine+(file?'-offline':live?'-live':'')
await mkdir(out,{recursive:true})

async function run(phone){
  const name=phone?'phone':'desktop'
  const page=await gamePage(browser,{
    viewport:phone?{width:390,height:844}:{width:1512,height:982},
    deviceScaleFactor:phone?3:2,hasTouch:phone,isMobile:phone,offline:!!file,
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(16000)
  const dev=phone&&engine!=='webkit'?await page.context().newCDPSession(page):null
  const canvas=page.locator('.sfmap canvas')
  const street=page.locator('.street>canvas[data-ready=true]')
  const button=name=>page.getByRole('button',{name,exact:true}).first()
  const click=el=>phone?el.tap():el.click()
  const snap=label=>page.screenshot({path:out+'/'+name+'-'+label+'.png'})
  const measure=()=>page.evaluate(()=>window.bench)
  const key=k=>page.keyboard.press(k)
  await page.addInitScript(()=>{
    const bench=window.bench={opens:[],gaps:[],tasks:[],frames:0}
    let last=0,pressed=0
    const start=()=>{if(!document.querySelector('.sfmap'))pressed=performance.now()}
    window.addEventListener('keydown',e=>{if(e.code==='KeyM')start()},true)
    window.addEventListener('click',e=>{if(e.target.closest?.('[aria-keyshortcuts~=M]'))start()},true)
    function frame(){
      const now=performance.now()
      if(document.querySelector('.sfmap canvas')){
        if(pressed){
          bench.opens.push(Math.round(now-pressed))
          pressed=0
        }else if(last)bench.gaps.push(Math.round(now-last))
        bench.frames++
        last=now
      }else last=0
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
      new PerformanceObserver(list=>{
        if(document.querySelector('.sfmap'))for(const e of list.getEntries())bench.tasks.push(Math.round(e.duration))
      }).observe({type:'longtask'})
    }
  })
  async function open(i){
    if(phone)await click(button('Map'))
    else if(i%2)await click(button('Plan a trip'))
    else await key('m')
    await canvas.waitFor()
    await page.waitForFunction(n=>window.bench.opens.length>=n,i+1)
    const marker=page.locator('.sfpin[aria-current=location]')
    const xy=await marker.evaluate(el=>{
      const m=el.getBoundingClientRect(),c=el.parentElement.querySelector('canvas').getBoundingClientRect()
      return [m.x+m.width/2-c.x-c.width/2,m.y+m.height/2-c.y-c.height/2]
    })
    assert.ok(Math.hypot(...xy)<2,'Map must open centred on the player')
  }
  async function close(){
    if(phone)await click(button('Back to street'))
    else await key('m')
    await street.waitFor()
    await canvas.waitFor({state:'detached'})
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await street.waitFor({timeout:55000})
    await page.waitForTimeout(1100)
    if(dev)await dev.send('Emulation.setCPUThrottlingRate',{rate:4})
    await open(0)
    await page.locator('.fast-links button').nth(3).waitFor()
    await page.locator('.sfmap canvas:not([aria-busy=true])').waitFor()
    await snap('open')
    const scale=()=>page.locator('.sfscale').evaluate(el=>el.getBoundingClientRect().width/parseFloat(el.textContent))
    const initial=await scale()
    const box=await canvas.boundingBox()
    if(dev){
      // A real two-finger pinch, then spread, across the roof detail cutoff.
      // Start one finger on the avatar. That first touch must not turn
      // into a pin tap or an unintended exit when the second finger lifts.
      const x=box.x+box.width/2-68,y=box.y+box.height/2
      const touch=(type,d)=>dev.send('Input.dispatchTouchEvent',{type,
        touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]})
      await touch('touchStart',68)
      for(let d=66;d>=20;d-=3)await touch('touchMove',d)
      await page.waitForTimeout(120)
      assert.ok(await scale()<initial*.55,'pinching must zoom out')
      for(let d=21;d<=83;d+=3)await touch('touchMove',d)
      await touch('touchEnd')
      await page.waitForTimeout(120)
      assert.ok(await scale()>initial*1.02,'spreading must zoom in')
    }else if(!phone){
      await page.mouse.move(box.x+64,box.y+61)
      await page.mouse.down()
      await page.mouse.move(box.x+195,box.y+159,{steps:15})
      await page.mouse.up()
      // A trackpad gesture that starts on the player pin must zoom too.
      await page.locator('.sfpin[aria-current=location]').hover()
      for(let i=0;i<10;i++)await page.mouse.wheel(0,76)
      await page.waitForTimeout(120)
      const zoomed=await scale()
      assert.ok(zoomed<initial*.53,'wheel must zoom out '+initial+' → '+zoomed)
      for(let i=0;i<10;i++)await page.mouse.wheel(0,-76)
    }else{
      await click(button('Zoom out'))
      await click(button('Zoom in'))
    }
    await click(button('Fit city'))
    assert.ok(await scale()<initial*.5)
    await click(button('Find my location'))
    assert.ok(await scale()>initial)
    await close()
    // Close while parking previews are still arriving. Reopen both from
    // the minimap and toolbar, checking the saved location every time.
    for(let i=1;i<=4;i++){await open(i);await close()}
    await open(5)
    const input=page.getByRole('searchbox')
    await input.fill('279 Seneca Ave')
    const result=page.locator('.address-result').filter({hasText:/279 Seneca Ave/i}).first()
    await click(result)
    await button('Quick travel to 279 Seneca Ave').waitFor()
    await button('Start directions').waitFor()
    await page.locator('.sfmap canvas:not([aria-busy=true])').waitFor()
    await snap('seneca')
    const metrics=await measure()
    const longestGap=Math.max(0,...metrics.gaps)
    const longestTask=Math.max(0,...metrics.tasks)
    console.log(name,dev?'4x CPU slowdown':'native speed','open → frame (ms)',metrics.opens,
      'max gap',longestGap,'max task',longestTask||'none recorded','frames',metrics.frames)
    assert.equal(metrics.opens.length,6)
    // Wide guardrails for CI variability. The old citywide paths blocked
    // for seconds when first opened and when zooming through 207–295 px/km.
    assert.ok(Math.max(...metrics.opens)<(dev?1100:850),'Opening stalled')
    assert.ok(longestGap<900&&longestTask<1100,'The map stopped responding')
    await click(button('Start directions'))
    await street.waitFor()
    await page.locator('.street .walkto:visible').waitFor()
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
try{await run(false);await run(true)}finally{await browser.close();server?.close()}
