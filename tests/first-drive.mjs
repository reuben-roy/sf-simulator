import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {serve} from '../tools/serve.mjs'

const out=process.env.CAPTURE||'.test-output/first-drive'
await mkdir(out,{recursive:true})
const {server,url}=await serve()
const browser=process.env.PW_CHANNEL==='webkit'?await webkit.launch():await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
const errors=[]
async function trip(mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1460,height:940},isMobile:mobile,hasTouch:mobile})
  const snap=name=>page.screenshot({path:out+'/'+(mobile?'phone-':'')+name+'.jpg',quality:93})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(req.url().startsWith('http')&&!req.url().startsWith(url))errors.push(req.url())})
  page.setDefaultTimeout(21000)
  const key=k=>page.keyboard.press(k)
  const state=()=>page.locator('.street').evaluate(el=>({...el.dataset}))
  const button=name=>page.getByRole('button',{name,exact:true}).first()
  const click=el=>mobile?el.tap():el.click()
  const getSave=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/v1/')))))
  const wait=ms=>page.waitForTimeout(ms)
  async function checkPin(){
    const avatar=page.locator('.sfpin[aria-current=location]')
    await avatar.waitFor()
    const pos=await state()
    const xy=await avatar.evaluate(el=>[(+el.dataset.longitude+122.42)*87900,(37.77-el.dataset.latitude)*111000])
    const street=await page.locator('.here-now').evaluate(el=>[+el.dataset.x,+el.dataset.z])
    assert.ok(Math.hypot(xy[0]-pos.x,xy[1]-pos.z)<.25,[xy[0],xy[1],pos.x,pos.z].join(','))
    assert.ok(Math.hypot(xy[0]-street[0],xy[1]-street[1])<.02)
    const [marker,map]=await Promise.all([avatar.boundingBox(),page.locator('.sfmap').boundingBox()])
    assert.ok(Math.hypot(marker.x+marker.width/2-map.x-map.width/2,marker.y+marker.height/2-map.y-map.height/2)<1.5)
  }
  try{
    await page.goto(url+(mobile?'?to=315+Seneca+Ave':''))
    const ready=page.locator('.street>canvas[data-ready]')
    await ready.waitFor({state:'attached'})
    const street=page.locator('.street')
    const search=page.getByRole('searchbox')
    assert.match(await page.locator('.identity').innerText(),/Yusuf/i)
    if(!mobile){
      await page.locator('.street[data-vehicle=car]').waitFor()
      await page.keyboard.down('w')
      await page.waitForFunction(()=>+document.querySelector('.street').dataset.distance>13)
      await page.keyboard.up('w')
      await key('m')
      await checkPin()
      await snap('map')
      await click(button('Gas stations'))
      const gas=page.locator('.sfpin[data-kind=gas]').first()
      const name=await gas.getAttribute('aria-label')
      await click(gas)
      assert.equal(await page.locator('.drawer h2').innerText(),name)
      await click(button('All destinations'))
      const canvas=page.locator('.sfmap canvas')
      const box=await canvas.boundingBox()
      await page.mouse.move(box.x+109,box.y+149)
      await page.mouse.down()
      await page.mouse.move(box.x+199,box.y+199,{steps:8})
      await page.mouse.up()
      await click(button('Find my location'))
      await checkPin()
      const xy=await canvas.evaluate(el=>{
        const b=el.getBoundingClientRect()
        for(let f=0.27;f<.74;f+=.03){
          const x=b.left+f*b.width,y=b.top+.68*b.height
          if(document.elementFromPoint(x,y)===el)return [x,y]
        }
      })
      await page.mouse.click(...xy)
      await page.locator('.map-copy').filter({hasText:'Dropped pin'}).waitFor()
      await page.locator('.fast-trip').waitFor()
      await click(button('All destinations'))
      await search.fill('Seneca')
      await page.locator('.address-result').filter({hasText:'Seneca Ave'}).first().waitFor()
      await search.fill('315 seneca avenue, san francisco')
      await page.locator('.sfpin[data-kind=address]').first().waitFor()
      await snap('seneca-search')
      await search.press('Enter')
    }
    const go=button('Quick travel to 315 Seneca Ave')
    await go.waitFor()
    await snap('seneca-route')
    await click(go)
    await page.locator('.interact').filter({hasText:'315 Seneca'}).waitFor()
    assert.equal((await state()).vehicle,'car')
    await snap('seneca-park')
    await click(page.locator('.interact'))
    await page.waitForFunction(()=>{const s=document.querySelector('.street').dataset
      return s.vehicle==='foot'&&s.address==='315'&&Math.hypot(+s.x+2183,+s.z-5423)<3.9})
    await wait(480)
    await snap('seneca-door')
    const p=await state()
    const arrived=await getSave()
    assert.equal(arrived.run.steps.length,2)
    assert.match(arrived.run.steps[1],/^road:car:\d+:street~.*~a~315%20Seneca/)
    await click(button('Open street map'))
    await checkPin()
    await click(button('Restaurants'))
    const cafe=page.locator('.address-result').filter({hasText:'Turo Cafe'})
    await cafe.waitFor()
    await snap('local-places')
    await click(cafe)
    await button('Quick travel to Turo Cafe And Grill').waitFor()
    await click(button('Back to street'))
    await page.reload()
    await ready.waitFor()
    await page.locator('.street[data-vehicle=foot]').waitFor()
    const restored=await state()
    assert.ok(Math.hypot(p.x-restored.x,p.z-restored.z)<.36)
    assert.equal((await getSave()).time,arrived.time)
    if(!mobile){
      // Follow the sidewalk. Backing straight up would walk into our parked car.
      await page.keyboard.down('a')
      await page.waitForFunction(([x,z])=>{const s=document.querySelector('.street').dataset;return Math.hypot(x-s.x,z-s.z)>2.5},[p.x,p.z])
      await page.keyboard.up('a')
      await key('m')
      await checkPin()
    }
    console.log(mobile?'Phone':'Desktop','315 Seneca, parking, real location, nearby listings and resume passed')
  } catch(e){
    await snap('failed')
    console.log((await page.locator('body').innerText()).slice(-670))
    throw e
  }finally{await page.close()}
}
try{
  await trip(false)
  await trip(true)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
