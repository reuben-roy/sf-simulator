import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import sharp from 'sharp'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

// Real inputs only, including the trip back to a resident. The same route
// runs against local builds, public deployments and the offline HTML file.
const engine=process.env.PW_CHANNEL||'chrome'
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const live=process.argv[2]==='--live'
const file=live?undefined:process.argv[2],offline=!!file
const {server,url}=live?{server:null,url:'https://sf-simulator.explosion.fun/'}:await serve()
const out=process.env.CAPTURE||'.test-output/breakaway/'+engine+(offline?'-offline':live?'-live':'')
const base=offline?pathToFileURL(file).href:url
const suffix=s=>new URL(s,base).href
const record='meanwhile.breakaway.best.v1'
await mkdir(out,{recursive:true})

async function play(touch){
  const name=touch?'touch':'desktop'
  const width=touch?390:1440,height=touch?844:900
  const page=await gamePage(browser,{viewport:{width,height},hasTouch:touch,isMobile:touch,offline,
    reducedMotion:touch?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(22000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.on('request',r=>{
    if(!/^https?:/.test(r.url()))return
    // Cloudflare adds its own analytics script to browser HTML responses on
    // the custom domain. Local builds and offline files must never fetch it.
    if(live&&r.resourceType()==='script'&&/^https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/v[0-9a-f]+$/.test(r.url()))return
    if(offline||!r.url().startsWith(url))errors.push(r.url())
  })
  await page.addInitScript(()=>{
    const set=Storage.prototype.setItem
    window.writes=[]
    Storage.prototype.setItem=function(key,value){
      if(this===window.localStorage)window.writes.push(key)
      return set.apply(this,arguments)
    }
  })
  const canvas=page.locator('canvas.bw-world')
  const state=()=>canvas.evaluate(el=>({...el.dataset}))
  const resident=()=>page.locator('.street').evaluate(el=>({...el.dataset}))
  const shelf=()=>page.evaluate(skip=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!==skip)),record)
  const snap=label=>page.screenshot({path:out+'/'+name+'-'+label+'.png'})
  const ready=()=>page.locator('canvas.bw-world[data-ready=true]').waitFor()
  const life=()=>page.locator('.street>canvas[data-ready=true]').waitFor()
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'})
  const tap=label=>button(label).tap()
  const key=k=>page.keyboard.press(k)
  const see=(key,value,timeout=10500)=>page.waitForFunction(([k,v])=>{
    const d=document.querySelector('.bw-world')?.dataset
    return d&&(typeof v==='number'?Number(d[k])>=v:d[k]===v)
  },[key,value],{timeout})
  const mode=v=>see('mode',v)
  const stunt=id=>page.waitForFunction(id=>document.querySelector('.bw-world')?.dataset.stunts?.split(',').includes(id),id,{timeout:12500})
  const panel=name=>page.locator('.bw[data-panel="'+name+'"] dialog[open]').waitFor()
  const menu=async()=>{await key('Escape');await panel('menu')}
  const travel=async(label,id)=>{
    await key('m');await panel('travel')
    await button(label).click()
    await page.locator('.bw[data-panel=""]').waitFor()
    await see('run',id)
  }
  const reset=async()=>{
    await menu()
    await button('Reset stunt run').click()
    await button('Reset and play').click()
    await see('aim','tank')
    await see('score','0')
    assert.equal((await state()).shattered,'0')
    assert.equal((await state()).stunts,'')
  }
  try{
    let saved,at
    if(touch){
      const address=offline&&file.includes('11-breakaway')?base:suffix('?scene=breakaway')
      await page.goto(address,{waitUntil:'domcontentloaded'})
    }else{
      await page.goto(suffix('?as=Denise'),{waitUntil:'domcontentloaded'})
      await life()
      assert.match(await page.locator('body').innerText(),/Denise/)
      assert.equal(await canvas.count(),0)
      assert.equal(await button('Fire').count(),0)
      await page.keyboard.down('w')
      await page.waitForTimeout(570)
      await page.keyboard.up('w')
      await page.waitForTimeout(460)
      await key('Escape')
      await page.getByRole('dialog',{name:'Game menu'}).waitFor({timeout:3300})
      at=await resident()
      const before=await shelf()
      assert.ok(Object.keys(before).some(k=>/^meanwhile\.sf\//.test(k)),'a real resident was saved')
      await button(/Breakaway · Play as Vale/).click()
    }
    await ready()
    await see('aim','tank')
    assert.equal(await page.locator('.street').count(),0)
    assert.equal((await state()).pilot,'Vale')
    saved=await shelf()
    const start=await snap('roof')
    // Catch a loaded collision shape with an invisible tower. Sample the
    // green, painted tank on either side of the reticle, above its label.
    if(!touch){
      const {data,info}=await sharp(start).extract({left:width/2-62,top:height/2-66,width:124,height:76}).removeAlpha().raw().toBuffer({resolveWithObject:true})
      let green=0
      for(let i=0;i<data.length;i+=info.channels)if(data[i+1]>data[i]+6&&data[i+1]>data[i+2]&&data[i]<139)green++
      assert.ok(green>420,'no painted tower visible ('+green+' pixels)')
    }
    await page.locator('.bw-use').waitFor()
    if(touch){
      await tap('Next target')
      await see('aim','fuel')
      await tap('Fire')
      await stunt('fuel')
      await see('fx',80)
      await snap('fire')
      await tap('Open drop map')
      await panel('travel')
      await tap(/Skyline drop/)
      await mode('fall')
      await tap('Wingsuit')
      await mode('suit')
      await tap('Chute')
      await mode('chute')
      await tap('Cut chute')
      await mode('fall')
      await tap('Chute')
      await see('chutes',2)
      await snap('flight')
      await tap('How to play');await panel('guide')
      await tap('Close and resume')
    }else{
      await page.mouse.click(width*.5,height*.5)
      await stunt('tank')
      await see('fx',250)
      assert.equal((await state()).shot,'1')
      await snap('tower')
      await key('e')
      await mode('turret')
      await key('g')
      await see('aim','fuel')
      await page.keyboard.down('r')
      try{await stunt('turret');await stunt('fuel');await see('shot',11)}finally{await page.keyboard.up('r')}
      await snap('turret')
      const lit=await state()
      assert.ok(+lit.shattered>1&&+lit.score>1700)
      await key('e');await mode('foot')
      await key('i');await panel('guide')
      const t=(await state()).clock
      await page.waitForTimeout(328)
      assert.equal((await state()).clock,t)
      await key('Escape')
      await travel(/North Beach/,'bay')
      await mode('fall')
      await travel(/Mission Bay/,'yards')
      await mode('fall')
      await travel(/South Park/,'roof')
      assert.notEqual((await state()).aim,'tank','water tower respawned in same run')
      assert.ok(+(await state()).score>=+lit.score)
      // An empty patch of sky remains after the tower falls. The hook should
      // catch a reachable roof lip without making us reset or change scenes.
      await key('q')
      await mode('hook')
      await key('Space')
      await mode('chute')
      await key('c')
      await mode('suit')
      await stunt('flight')
      await key('x');await mode('fall')
      for(let i=0;i<5;i++){
        await key('Space');await mode('chute')
        await key('Space');await mode('fall')
      }
      await key('Space');await mode('chute')
      assert.ok(+(await state()).chutes>=7)
      await travel(/Skyline drop/,'skyline')
      await key('c')
      await mode('suit')
      await see('speed',27)
      await snap('wingsuit')
      await key('m');await panel('travel')
      const b=await page.locator('.bw-map').boundingBox()
      await page.mouse.click(b.x+b.width*.47,b.y+b.height*.49)
      await mode('fall')
      await page.locator('.bw[data-panel=""]').waitFor()
      await travel(/Embarcadero/,'drive')
      await mode('car')
      assert.equal((await state()).vehicle,'pickup')
      await key('f');await mode('foot')
      await key('f');await mode('car')
      await page.keyboard.down('w')
      try{await stunt('drive')}finally{await page.keyboard.up('w')}
      await snap('driving')
      await key('f');await mode('fall')
      await key('Space');await mode('chute')
      // The earlier fuel explosion can already have leveled South Park.
      await travel(/23rd Street/,'23rd')
      await see('aim','building')
      const beforeShot=await state()
      await page.keyboard.down('r')
      try{
        await see('shot',Number(beforeShot.shot)+1)
        await see('breaks',Number(beforeShot.breaks)+1)
        await stunt('building')
      }finally{await page.keyboard.up('r')}
      await snap('collapse')
      await page.locator('.bw-goal').filter({hasText:'All stunts complete'}).waitFor()
    }
    const last=await state()
    if(!touch){
      assert.equal(last.stunts,'tank,flight,building,fuel,turret,drive')
      await reset()
      assert.ok(Number(await page.evaluate(k=>localStorage.getItem(k),record))>=+last.score)
      await key('h')
      await page.locator('.bw-hidden').waitFor()
      await key('h')
      const download=page.waitForEvent('download')
      await key('p')
      const photo=await download
      assert.match(photo.suggestedFilename(),/^Meanwhile-SF-Vale-\d+\.png$/)
      await photo.saveAs(out+'/photo.png')
      const {width:w,height:h}=await sharp(out+'/photo.png').metadata()
      assert.ok(w*h>300000)
      await page.mouse.click(width/2,height/2,{button:'right'})
      await mode('hook')
    }
    assert.deepEqual(await shelf(),saved)
    assert.deepEqual(await page.evaluate(()=>[...new Set(window.writes)]),[record])
    if(!touch){
      await menu()
      await page.getByRole('link',{name:'Return to 42 lives'}).click()
      await life()
      assert.equal(await canvas.count(),0)
      assert.match(await page.locator('body').innerText(),/Denise/)
      const after=await resident()
      assert.equal(after.vehicle,at.vehicle)
      assert.ok(Math.hypot(+after.x-at.x,+after.z-at.z)<1.5,'return to the same spot')
      assert.equal(await button('Fire').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log(name,'OK',last.stunts,last.score,'pts,',last.chutes,'deployments,',last.shattered,'targets. Resident storage untouched.')
  }catch(e){
    console.error(name,errors.slice(0,3),await canvas.evaluate(el=>({...el.dataset}),undefined,{timeout:500}).catch(()=>({})))
    await snap('failure').catch(()=>{})
    throw e
  }finally{await page.close()}
}
async function withoutStorage(){
  const page=await gamePage(browser,{offline,viewport:{width:1440,height:810}})
  try{
    await page.addInitScript(()=>{
      IDBFactory.prototype.open=()=>{throw new DOMException('Storage blocked','SecurityError')}
    })
    await page.goto(suffix('?scene=breakaway&start=yard'))
    await page.locator('.bw-world[data-ready=true], .bw-loading [role=alert]').first().waitFor()
    assert.equal(await page.locator('.bw-loading [role=alert]').count(),0)
    assert.match(await page.locator('.bw-note').innerText(),/Storage is unavailable/)
    const canvas=page.locator('.bw-world')
    const start=Number(await canvas.getAttribute('data-z'))
    await page.keyboard.down('w')
    await page.waitForFunction(z=>Math.abs(Number(document.querySelector('.bw-world').dataset.z)-z)>.5,start)
    await page.keyboard.up('w')
    await page.keyboard.press('g')
    await page.keyboard.press('r')
    await page.waitForFunction(()=>Number(document.querySelector('.bw-world').dataset.shot)>0)
    console.log('Storage unavailable · Vale can walk, aim and fire')
  }finally{await page.close()}
}
try{
  if(!live)await withoutStorage()
  if(!process.env.STORAGE_ONLY)for(const touch of [false,true])await play(touch)
}
finally{await browser.close();server?.close()}
