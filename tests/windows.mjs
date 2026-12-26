// A real street, its original sash and the foreground planter, on and offline.
import {gamePage} from './game-page.mjs'
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {serve} from '../tools/serve.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const out=process.env.CAPTURE||'.test-output/windows/'+engine
const {server,url}=await serve()
const file=process.argv[2]||'dist/index.html'
const opening=file.endsWith('09-windows.html')?'':'?scene=windows'
const errors=[]
await mkdir(out,{recursive:true})
async function difference(first,second,left,top,width,height){
  const pixels=buf=>sharp(buf).extract({left,top,width,height}).removeAlpha().raw().toBuffer()
  const a=await pixels(first),b=await pixels(second)
  return a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
}
// The trim stops halfway along this wall. Hold the low-cost rooms back
// while the detailed rooms load, then check both sides of that boundary.
async function checkApartments() {
  const page = await gamePage(browser, { viewport: { width: 1250, height: 900 } })
  page.setDefaultTimeout(22000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  const world = page.locator('.street>canvas[data-ready]')
  let unlock, requests = 0
  const held = new Promise(resolve => { unlock = resolve })
  await page.route('**/home-depth.webp', async route => {
    requests++
    await held
    await route.continue()
  })
  const shot = name => page.screenshot({ path: out + '/apartments-' + name + '.png' })
  try {
    await page.goto(url + '?scene=apartments&upscale=quality', { waitUntil: 'domcontentloaded' })
    await world.waitFor()
    await page.keyboard.press('h')
    await page.waitForFunction(() => +document.querySelector('.street>canvas').dataset.windows >= 8)
    await page.waitForTimeout(800)
    assert.equal(requests, 1, 'Expected a single shared residential interior texture')
    const count = await world.getAttribute('data-windows')
    const flat = await shot('pending')
    const loaded = page.waitForResponse('**/home-depth.webp')
    unlock()
    assert.ok((await loaded).ok())
    await page.waitForTimeout(1000)
    const furnished = await shot('furnished')
    const panes = await Promise.all([100, 258, 425].map(left =>
      difference(flat, furnished, left, 180, 80, 110)))
    const masonry = await difference(flat, furnished, 30, 317, 465, 22)
    const detailed = await difference(flat, furnished, 587, 183, 90, 108)
    console.log('Embarcadero RGB deltas', { panes, masonry, detailed })
    assert.ok(panes.every(v => v > 6), 'The side wall still shows painted windows')
    const smallest = Math.min(...panes)
    assert.ok(masonry < smallest * .15 && detailed < smallest * .3,
      'The shared rooms spilled onto masonry or a full 3D room')
    assert.equal(await world.getAttribute('data-windows'), count)
    await page.keyboard.down('a')
    await page.waitForFunction(() => +document.querySelector('.street').dataset.z > -3361.5)
    await page.keyboard.up('a')
    await page.waitForTimeout(550)
    await shot('oblique')
    assert.equal(requests, 1)
  } finally {
    unlock()
    await page.close()
  }
}
try{
  await checkApartments()
  for(const test of ['stream','offline','touch']){
    const touch=test==='touch',offline=test==='offline'
    const start=offline?pathToFileURL(file).href+opening:url+'?scene=windows'
    const p=await gamePage(browser,{offline,hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1200,height:800}})
    p.setDefaultTimeout(22000)
    const ui=p.locator('.street')
    const world=p.locator('.street>canvas[data-ready]')
    const pose=()=>ui.evaluate(el=>({...el.dataset}))
    const shot=name=>p.screenshot({path:out+'/'+test+'-'+name+'.png'})
    const ready=()=>p.waitForFunction(()=>Number(document.querySelector('.street>canvas[data-ready]')?.dataset.windows)>0)
    const rooms=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    p.on('request',r=>{
      if(r.url().startsWith('http') && (offline||!r.url().startsWith(url)))errors.push(r.url())
      if(/inside-\d\d\./.test(r.url()))rooms.push(new URL(r.url()).pathname)
    })
    let open
    const wait=new Promise(resolve=>{open=resolve})
    if(test==='stream')await p.route('**/inside-*',async r=>{await wait;await r.continue()})
    try{
      await p.goto(start,{waitUntil:'domcontentloaded'})
      await world.waitFor()
      const first=await pose()
      assert.equal(first.vehicle,'foot')
      assert.equal(first.view,'eyes')
      assert.ok(Math.hypot(+first.x+2472.35,+first.z+1565.68)<.04)
      if(!touch)await p.keyboard.press('h')
      let blank
      if(test==='stream'){
        await p.waitForTimeout(580)
        assert.equal(await world.getAttribute('data-windows'),'0')
        blank=await shot('unloaded')
      }
      open()
      await ready()
      await p.waitForTimeout(487)
      const before=await shot('near')
      if(offline)assert.equal(rooms.length,0)
      else{
        assert.ok(rooms.includes('/inside-00.bin'))
        assert.ok(rooms.includes('/inside-00.webp'))
        assert.equal(rooms.length,new Set(rooms).size)
        assert.ok(rooms.length<20)
      }
      if(blank){
        // The reading chair is behind the left window, the planter in front.
        const inside=await difference(blank,before,220,215,334,181)
        const outside=await difference(blank,before,450,718,217,60)
        console.log('Mean RGB change, pane',inside.toFixed(2),'planter',outside.toFixed(2))
        assert.ok(inside>8&&outside<inside*.38)
      }
      const times=await p.evaluate(async()=>{
        const samples=[]
        for(let i=0;i<37;i++)samples.push(await new Promise(requestAnimationFrame))
        return samples.slice(1).map((v,i)=>v-samples[i]).sort((x,y)=>x-y)
      })
      console.log(test,'room files requested',rooms.length,'frame ms median',times[18].toFixed(1),'p90',times[32].toFixed(1))
      if(touch){
        await p.touchscreen.tap(335,383)
        await world.waitFor()
      }else{
        await p.keyboard.down('d')
        await p.waitForFunction(()=>+document.querySelector('.street').dataset.z < -1567.31)
        await p.keyboard.up('d')
        await p.waitForTimeout(280)
        const after=await shot('moved')
        assert.ok(await difference(before,after,70,200,860,392)>15)
        await p.keyboard.press('c')
        await p.locator('.street[data-view=chase]').waitFor()
        await p.waitForTimeout(580)
        const moved=await pose()
        await p.reload()
        await ready()
        const back=await pose()
        assert.ok(Math.hypot(+moved.x-back.x,+moved.z-back.z)<.63)
        await shot('returned')
      }
    }catch(e){
      open();await shot('failed');throw e
    }finally{await p.close()}
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
