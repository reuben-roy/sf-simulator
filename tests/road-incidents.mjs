import {gamePage} from './game-page.mjs'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const {server,url}=await serve()
const engine=process.env.PW_CHANNEL||'chromium'
const root=process.argv[2]?pathToFileURL(process.argv[2]).href:url
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const out=process.env.CAPTURE||'.test-output/road-incidents/'+engine
await mkdir(out,{recursive:true})
try{
  for(const [kind,x,z,yaw] of [['Signpost',1030.83,-1953.39,-.2012],['Pedestrian',1025.44,-1976.16,-2.678]]){
    const sign=kind==='Signpost'
    const page=await gamePage(browser,{viewport:sign?{width:811,height:991}:{width:1400,height:905},offline:root.startsWith('file:')})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(22000)
    const street=page.locator('.street[data-vehicle=car]')
    const ready=()=>street.locator(':scope>canvas[data-ready]').waitFor()
    const snap=label=>page.screenshot({path:out+'/'+kind+'-'+label+'.jpg',quality:92})
    const read=()=>street.evaluate(el=>({...el.dataset}))
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/')))))
    try{
      await page.goto(root+'?as=Yusuf')
      await ready()
      // Reuse the normal resume path. Only the approach is staged. The
      // collision must involve the actual district and local pedestrian AI.
      await page.evaluate(({x,z,yaw})=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/'))
        const next=JSON.parse(localStorage.getItem(key))
        const place='street~'+Math.round(x*100)+'~'+Math.round(z*100)
        next.revision='approach'
        next.run.steps=['road:car:0:'+place]
        next.run.street={mode:'car',lead:next.lead,x,z,yaw,metre:0,place,eyes:false,step:1,route:''}
        localStorage.setItem(key,JSON.stringify(next))
      },{x,z,yaw})
      await page.reload()
      await ready()
      await page.waitForTimeout(540)
      const start=await read()
      assert.ok(Math.abs(+start.x-x)<.08&&Math.abs(+start.z-z)<.08)
      await snap('approach')
      await page.keyboard.down('w')
      const receipt=page.getByRole('button',{name:'Review collision costs in Plans'})
      await receipt.waitFor({timeout:8500})
      await page.keyboard.up('w')
      await page.keyboard.down('Space')
      const first=await read()
      assert.equal(first.impactKind,kind)
      assert.ok(+first.speed>1,'Contact should not pin the car')
      assert.ok(sign?+first.fallen===1:+first.responding===1)
      assert.ok(+first.collisionCosts>307)
      const text=await receipt.innerText()
      assert.match(text,/\$307 paid/)
      assert.match(text,/owed/)
      await snap('contact')
      await page.waitForFunction(()=>Math.abs(+document.querySelector('.street').dataset.speed)<.21)
      await page.keyboard.up('Space')
      await snap('aftermath')
      await receipt.click()
      await page.getByRole('heading',{name:'Collision costs'}).waitFor()
      const drawer=page.locator('.drawer')
      assert.match(await drawer.innerText(),/\$307 paid/)
      assert.match(await drawer.innerText(),/outstanding/)
      await snap('plans')
      await page.keyboard.press('Escape')
      if(!sign)await page.locator('.street[data-responding="0"]').waitFor()
      const result=await save()
      const hits=result.run.steps.filter(t=>t.startsWith('impact:'))
      assert.equal(hits.length,1)
      assert.ok(hits[0].startsWith(sign?'impact:s~':'impact:p~'))
      assert.equal(result.run.street.mode,'car')
      assert.equal(result.run.street.step,result.run.steps.length)
      assert.ok(result.run.street.metre>5)
      assert.equal(result.time,450)
      await page.reload()
      await ready()
      await page.waitForTimeout(310)
      const again=await read()
      assert.equal(again.collisionCosts,first.collisionCosts)
      assert.equal(again.fallen,first.fallen)
      assert.deepEqual((await save()).run.steps,result.run.steps)
      assert.ok(Math.hypot(again.x-result.run.street.x,again.z-result.run.street.z)<.3)
      assert.equal((await page.locator('.wallet').innerText()).trim(),'$0')
      assert.deepEqual(errors,[])
      await snap('reload')
      console.log(engine,kind,'one charge, $'+first.collisionCosts+', receipt, Plans and reload OK')
    }catch(err){
      await snap('fail')
      console.error((await page.locator('body').innerText()).slice(-380),errors)
      throw err
    }finally{await page.close()}
  }
}finally{await browser.close();server.close()}
