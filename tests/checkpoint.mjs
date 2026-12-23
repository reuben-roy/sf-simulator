import assert from 'node:assert/strict'
import {gamePage} from './game-page.mjs'
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdir,readFile} from 'node:fs/promises'
import {serve} from '../tools/serve.mjs'

const id=process.argv[2]||'02-fleet'
const anonymous=process.argv[3]||'hatch'
const out='.test-output/checkpoints/'+id
await mkdir(out,{recursive:true})
const {server,url}=await serve()
const browser=process.env.PW_CHANNEL==='webkit'?await webkit.launch():await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
const issues=[]
try{
  for(const [name,opening,model,width,height] of [
    ['offline',pathToFileURL('checkpoints/'+id+'.html').href,anonymous,1440,900],
    ['pickup',url+id+'.html?as=Sunny','pickup',1280,720],
    ['touch',url+id+'.html?as=Grace','electric',390,844]
  ]){
    const mobile=name==='touch'
    const page=await gamePage(browser,{viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:name==='offline'})
    page.on('pageerror',e=>issues.push(e.message))
    page.on('requestfailed',r=>issues.push([r.url().slice(0,94),r.failure()?.errorText]))
    page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,290))})
    page.setDefaultTimeout(20000)
    const ui=page.locator('.street')
    const button=name=>page.getByRole('button',{name,exact:true}).first()
    const key=k=>page.keyboard.press(k)
    const snap=async side=>page.screenshot({path:out+'/'+name+'-'+side+'.jpg',quality:93})
    const ready=()=>page.locator('.street[data-vehicle=car][data-model='+model+']>canvas[data-ready]').waitFor()
    try{
      const begin=Date.now()
      await page.goto(opening)
      await ready()
      const ms=Date.now()-begin
      await page.waitForTimeout(428)
      await snap('start')
      if(mobile){
        await button('Accelerate').waitFor()
        const get=await button('Accelerate').boundingBox()
        assert.ok(get)
        await page.mouse.move(get.x+get.width/2,get.y+get.height/2)
        await page.mouse.down()
      }else await page.keyboard.down('w')
      await page.waitForFunction(()=>parseFloat(document.querySelector('.street').dataset.distance)>4)
      if(mobile)await page.mouse.up()
      else await page.keyboard.up('w')
      await key('h')
      await page.locator('.street[data-film=yes]').waitFor()
      await page.getByRole('navigation',{name:'Game'}).waitFor({state:'hidden'})
      await snap('clean')
      if(!mobile){
        const [photo]=await Promise.all([page.waitForEvent('download'),key('p')])
        assert.match(photo.suggestedFilename(),/\.png$/i)
        const file=await readFile(await photo.path())
        assert.equal(file.readUInt32BE(0),0x89504e47)
        assert.ok(file.length>100000)
        await key('Escape')
      }else await page.touchscreen.tap(width*.56,height*.49)
      await page.getByRole('navigation',{name:'Game'}).waitFor()
      assert.ok(!await page.locator('dialog[open]').count())
      await page.keyboard.down('Space')
      await page.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('.street').dataset.speed))<.2)
      await page.keyboard.up('Space')
      await page.waitForTimeout(412)
      const pose=await ui.evaluate(d=>({...d.dataset}))
      await page.reload()
      await ready()
      const after=await ui.evaluate(d=>({...d.dataset}))
      assert.ok(Math.hypot(pose.x-after.x,pose.z-after.z)<1)
      await button('Menu').click()
      await button('Choose another life').click()
      await button('Browse all 42').waitFor()
      console.log('OK',name,model,ms,'ms to seat, restored',after.x,after.z)
    }catch(e){
      await snap('failed');throw e
    }finally{await page.close()}
  }
  assert.deepEqual(issues,[])
}finally{
  await browser.close()
  server.close()
}
