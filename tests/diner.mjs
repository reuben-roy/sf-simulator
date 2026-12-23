import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {serve} from '../tools/serve.mjs'

const engine=process.env.PW_CHANNEL||'chromium'
const {server,url}=await serve()
const out=process.env.CAPTURE||'.test-output/diner/'+engine
await mkdir(out,{recursive:true})
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const errors=[]
try{
  for(const [width,height,label] of [[1440,1050,'desktop'],[390,844,'touch']]){
    const mobile=width<700,offline=process.argv[2]&&!mobile
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:!!offline})
    const snap=stage=>page.screenshot({path:out+'/diner-'+label+'-'+stage+'.jpg',quality:94})
    page.setDefaultTimeout(15000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
    page.on('requestfailed',r=>errors.push(r.url().slice(0,140)))
    const key=k=>page.keyboard.press(k)
    const button=name=>page.getByRole('button',{name,exact:typeof name==='string'}).first()
    const wait=ms=>page.waitForTimeout(ms)
    const room=page.locator('.room-view')
    const life=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/')))))
    try{
      await page.goto(offline?pathToFileURL(process.argv[2]).href:url+'?scene=harkness')
      const street=page.locator('.street[data-vehicle=foot] > canvas[data-ready]')
      await street.waitFor()
      const offer=button('Interact · Walk to The Daily Plate')
      await offer.waitFor()
      await wait(367)
      const arrival=await life()
      assert.equal(arrival.lead,31)
      assert.equal(arrival.time,545)
      assert.ok((await offer.innerText()).includes('#1343'))
      await snap('start')
      if(mobile)await offer.tap()
      else await key('e')
      await page.waitForFunction(()=>Number(document.querySelector('.street').dataset.x)<1603.9)
      await snap('shop')
      await room.locator('canvas[data-ready]').waitFor()
      assert.equal(await room.getAttribute('data-kind'),'shop')
      assert.match(await room.locator('.room-location').innerText(),/The Daily Plate/)
      await wait(473)
      await snap('room')
      if(mobile)await button('Sit at the counter').tap()
      else{
        const camera=()=>room.locator('canvas').first().evaluate(c=>({yaw:+c.dataset.yaw,tilt:+c.dataset.tilt}))
        const before=await camera()
        await page.mouse.move(390,540)
        await page.mouse.down()
        await page.mouse.move(462,575,{steps:5})
        await page.mouse.up()
        await wait(192)
        const grab=await camera()
        assert.ok(grab.yaw>before.yaw+.28&&grab.tilt>before.tilt+.12,'grabbing inside pans left and looks up')
        await page.mouse.wheel(-86,2)
        await wait(155)
        assert.ok((await camera()).yaw>grab.yaw+.28,'two fingers turn the same way indoors')
        await key('r')
        await wait(181)
        await key('i')
        await page.getByRole('dialog',{name:'Instructions'}).waitFor()
        await key('Escape')
        await key('e')
      }
      const menu=room.locator('[data-stage=menu]')
      await menu.waitFor()
      await wait(473)
      await snap('menu')
      assert.equal((await life()).time,545)
      const order=button(/Order · \$9/)
      if(mobile)await order.tap()
      else await key('e')
      await room.locator('[data-stage=meal]').waitFor()
      await wait(752)
      const paid=await life()
      assert.deepEqual(paid.run.steps,[...arrival.run.steps,'counter:45:0'])
      assert.equal(paid.time,565)
      assert.match(await room.locator('.at-counter header').innerText(),/1,683/)
      await snap('meal')
      for(let i=0;i<2;i++){
        await button(/Take a bite/).waitFor()
        if(mobile)await button(/Take a bite/).tap()
        else await key('e')
        if(!i){
          await wait(158)
          await snap('bite')
        }
        await wait(787)
      }
      await room.locator('[data-stage=receipt]').waitFor()
      await snap('receipt')
      await button(/Stand up/).click()
      await wait(184)
      if(!mobile){
        await page.keyboard.down('ArrowLeft')
        await page.waitForFunction(()=>+document.querySelector('.room-view>canvas').dataset.yaw>2.94)
        await page.keyboard.up('ArrowLeft')
        await wait(306)
        await snap('window')
      }
      await button('Close scene').click()
      await room.waitFor({state:'hidden'})
      await wait(360)
      await snap('outside')
      assert.equal((await life()).run.steps.length,3)
      assert.deepEqual(paid.run.street.parked,arrival.run.street.parked)
      await page.reload()
      await street.waitFor()
      const saved=await life()
      assert.deepEqual(saved.run.steps,paid.run.steps)
      assert.deepEqual(saved.run.street.parked,arrival.run.street.parked)
      assert.match(await page.locator('.wallet').innerText(),/1,683/)
      if(!mobile){
        await key('b')
        await page.locator('.street[data-vehicle=bike]').waitFor()
        await wait(802)
        await snap('bike')
        await page.keyboard.down('w')
        await page.waitForFunction(()=>Number(document.querySelector('.street').dataset.distance)>5)
        await page.keyboard.up('w')
        await snap('cycling')
      }
      assert.deepEqual(errors,[])
      console.log(label,offline?'offline':'web','Harkness → diner → $9, 20m → outside → reload OK')
    }catch(e){
      await snap('failed')
      console.error((await page.locator('body').innerText()).slice(0,589),errors)
      throw e
    }finally{await page.close()}
  }
}finally{
  await browser.close()
  server.close()
}
