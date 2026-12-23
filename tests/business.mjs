import {gamePage} from './game-page.mjs'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {serve} from '../tools/serve.mjs'

const {server,url}=await serve()
const engine=process.env.PW_CHANNEL||'chromium'
const root=process.argv[2]?pathToFileURL(process.argv[2]).href:url
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const out=process.env.CAPTURE||'.test-output/business/'+engine
await mkdir(out,{recursive:true})
try{
  for(const [kind,place] of [['food','La Taqueria'],['stall','Machu Picchu Cafe'],['gas','City Fuel']]){
    const touch=kind==='stall'
    const page=await gamePage(browser,{offline:root.startsWith('file:'),viewport:touch?{width:390,height:844}:{width:1440,height:918},hasTouch:touch,isMobile:touch})
    const errors=[]
    page.setDefaultTimeout(20000)
    const shot=async name=>{await page.waitForTimeout(220);await page.screenshot({path:out+'/'+kind+'-'+name+'.jpg',quality:94})}
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/')))))
    const wallet=async()=>Number((await page.locator('.wallet').first().textContent()).replace(/[^0-9-]/g,''))
    const key=k=>page.keyboard.press(k)
    const use=async el=>touch?el.tap():el.click()
    const ui=page.locator('.street')
    const interact=re=>page.getByRole('button',{name:re}).first()
    const foot=page.locator('.street[data-vehicle=foot]>canvas[data-ready]')
    page.on('pageerror',err=>errors.push(err.message))
    page.on('requestfailed',r=>errors.push(r.url().slice(0,130)))
    page.on('request',req=>{if(req.url().startsWith('http')&&!req.url().startsWith(url))errors.push(req.url())})
    try{
      await page.goto(root+'?to='+encodeURIComponent(place))
      await use(interact(new RegExp('^Quick travel to '+place)))
      await use(interact(/^Interact · Park at/))
      await foot.waitFor()
      const service=interact(kind==='gas'?/^Interact · Pay at pump/:new RegExp('^Interact · (Enter|Order at) '+place))
      await service.waitFor()
      await shot('arrival')
      const before=await saved(),cash=await wallet()
      assert.ok(before.run.street.parked)
      if(kind==='gas'){
        await key('c')
        await page.locator('.street[data-view=eyes]').waitFor()
        await key('e')
        const pump=page.getByRole('dialog',{name:place})
        await pump.waitFor()
        await shot('pump')
        await pump.locator('.pump-choices button').first().click()
        await page.locator('.street[data-fuel-sale="5.00"]').waitFor()
        await shot('paid')
      }else{
        await use(service)
        const room=page.locator('.room-view')
        await room.locator('canvas[data-ready]').waitFor()
        if(!touch)await key('e')
        await room.locator('[data-stage=menu]').waitFor()
        assert.equal(await room.locator('.at-counter').getAttribute('aria-label'),place+' menu')
        if(!touch)await key('2')
        await page.waitForTimeout(500)
        await shot('menu')
        await use(room.locator('.order-food'))
        await room.locator('[data-stage=meal]').waitFor()
        await page.waitForTimeout(510)
        await shot('paid')
        await use(room.locator('.order-food'))
        await use(room.getByRole('button',{name:'Leave the table'}))
        if(!touch)await interact(/^Close scene$/).click()
        await room.waitFor({state:'hidden'})
      }
      await foot.waitFor()
      const paid=await saved()
      const price=kind==='gas'?5:touch?9:11
      assert.equal(await wallet(),cash-price)
      assert.equal(paid.time-before.time,kind==='gas'?4:20)
      assert.deepEqual(paid.run.steps.slice(0,-1),before.run.steps)
      assert.match(paid.run.steps.at(-1),kind==='gas'?/^station:.*:5$/:/^counter:\d+:\d+:\w+$/)
      assert.deepEqual(paid.run.street.parked,before.run.street.parked)
      await page.goto(root)
      await foot.waitFor()
      assert.deepEqual((await saved()).run.steps,paid.run.steps)
      assert.equal(await wallet(),cash-price)
      if(kind==='gas')assert.equal(await ui.getAttribute('data-fuel-sale'),'5.00')
      await key('f')
      await page.locator('.street[data-vehicle=car]').waitFor()
      assert.deepEqual(errors,[])
      console.log(engine,place,'park, enter, spend $'+price+', save, reload, return to car OK')
    }catch(e){
      await shot('fail')
      console.error((await page.locator('body').innerText()).slice(-380),errors)
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close();server.close()}
