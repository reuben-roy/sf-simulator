// From a fresh resident save, topple a tower with real controls and
// leave while it is moving. Check the reloaded city across roles.
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const arg=process.argv.slice(2).find(f=>f!=='--mobile')
const live=arg==='--live',site=arg==='--site',offline=!!arg&&!live&&!site
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const {server,url}=live?{url:'https://sf-simulator.explosion.fun/'}:offline?{url:pathToFileURL(arg).href}:
  await serve(0,site?new URL('../dist/cloudflare/',import.meta.url):undefined)
const out=process.env.CAPTURE||'.test-output/aftermath/'+engine+(live?'-live':offline?'-file':'')
await mkdir(out,{recursive:true})

const phone=process.argv.includes('--mobile')
const page=await gamePage(browser,{viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone,offline})
const errors=[]
page.on('pageerror',e=>{if(errors.length<2)console.error(e.stack);if(errors.length<6)errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
page.setDefaultTimeout(22000)
const go=async query=>page.goto(new URL('?'+query,url).href,{waitUntil:'domcontentloaded'})
const key=k=>page.keyboard.press(k)
const shoot=async()=>{
  await page.keyboard.down('r')
  await page.waitForTimeout(1450)
  await page.keyboard.up('r')
}
const snap=n=>page.screenshot({path:out+'/'+n+'.png'})
const stunt=page.locator('canvas.bw-world[data-ready=true]')
const street=page.locator('.street > canvas[data-ready=true]')
const city=page.locator('.response-link')
const saved=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('meanwhile.sf/'))))
async function checkTouchGuide(){
  for(const [width,height] of [[320,568],[568,320],[375,667],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>innerWidth===w,width)
    assert.match(await page.locator('.bw-note').innerText(),/Next target.*Fire/)
    const issues=await page.locator('.bw button,.bw-stick,.bw-note,.bw-reticle,.bw-reticle div,.bw-weapon').evaluateAll(elements=>{
      const boxes=elements.map(el=>({
        name:el.getAttribute('aria-label')||el.innerText||el.className,
        rect:el.getBoundingClientRect(),
      })).filter(b=>b.rect.width&&b.rect.height)
      const issues=[]
      for(const [i,{name,rect:a}] of boxes.entries()){
        if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)issues.push(name+' off screen')
        for(const {name:other,rect:b} of boxes.slice(i+1)){
          if(a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom)issues.push(name+' covers '+other)
        }
      }
      return issues
    })
    assert.deepEqual(issues,[],width+' × '+height+' '+issues.join(', '))
  }
}
async function checkRecords(){
  return page.evaluate(()=>new Promise((resolve,reject)=>{
    const edition=document.documentElement.dataset.edition||'main'
    const request=indexedDB.open('meanwhile.structures.1/'+edition)
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result,query=db.transaction('districts').objectStore('districts').getAll()
      query.onerror=()=>reject(query.error)
      query.onsuccess=()=>{
        const all=query.result.filter(r=>r.site.id!=='@nearby')
        const pieces=all.flatMap(r=>r.pieces)
        const focus=query.result.find(r=>r.site.id==='@nearby')?.focus
        const slabs=all.find(r=>r.site.id===focus)?.pieces??[]
        const volume=p=>p.bounds.hi.reduce((v,x,i)=>v*(x-p.bounds.lo[i]),1)
        resolve({sites:all.length,awake:pieces.filter(p=>!p.sleeping).length,pieces:pieces.length,
          ruin:all.filter(r=>!r.state.top).length,focus,
          volume:Math.round(slabs.reduce((s,p)=>s+volume(p),0)),mass:Math.round(slabs.reduce((s,p)=>s+p.mass,0)),
          highest:Math.round(Math.max(...slabs.map(p=>p.p[1]))),slabs,
          moving:pieces.filter(p=>!p.sleeping),
          positions:pieces.map(p=>[p.id,...p.p,...p.q]).sort((a,b)=>a[0]-b[0])})
        db.close()
      }
    }
  }))
}
const counts=({positions,slabs,moving,...rest})=>rest
try{
  await go('scene=life&as=Denise')
  await street.waitFor()
  assert(Object.keys(await saved()).length)
  if(offline&&arg.includes('12-aftershock'))await page.goto(url,{waitUntil:'domcontentloaded'})
  else await go('scene=breakaway&start=yard')
  await stunt.waitFor()
  assert.equal(await stunt.getAttribute('data-run'),'yard')
  // pagehide saves the resident camera as we leave. Freeze that final snapshot.
  const regular=await saved()
  await page.waitForTimeout(340)
  assert.match(await page.locator('.bw-goal').innerText(),/Bring down a building/)
  const yaw=Number(await stunt.getAttribute('data-yaw'))
  const wide=page.getByRole('button',{name:/Wide view/})
  if(phone){
    await checkTouchGuide()
    await page.getByRole('button',{name:/Next target/}).tap()
  }else await key('g')
  await page.waitForTimeout(460)
  if(phone){
    await page.locator('.bw-fire').tap()
    await page.waitForTimeout(990)
    await page.locator('.bw-fire').tap()
  }else await shoot()
  await page.waitForFunction(()=>Number(document.querySelector('.bw-world')?.dataset.topple)>12)
  if(phone)await wide.tap()
  else await key('v')
  await page.getByText('Yard overview',{exact:true}).waitFor({timeout:2500})
  await page.waitForTimeout(470)
  assert.equal(await wide.getAttribute('aria-pressed'),'true')
  assert(Math.abs(Number(await stunt.getAttribute('data-yaw'))-yaw)>.015,'wide view did not track the moving tower')
  assert(Number(await stunt.getAttribute('data-fov'))>(phone?70:60))
  await snap('in-flight')
  await key('Escape')
  const visit=page.getByRole('link',{name:/Visit Aftermath/})
  await visit.waitFor()
  const mid=await checkRecords()
  console.log('Departing',counts(mid))
  assert(mid.awake>0)
  await snap('visit')
  const start=Date.now()
  await visit.click()
  await street.waitFor()
  await city.waitFor()
  await page.waitForTimeout(550)
  const end=await checkRecords()
  console.log('Arrived',counts(end),'after',Date.now()-start,'ms','visible',await street.getAttribute('data-rubble'))
  await writeFile(out+'/tower.json',JSON.stringify({mid,end}))
  await snap('resident')
  const hint=page.locator('.street-help')
  if(phone){
    assert.match(await hint.innerText(),/Stick to walk.*Drag to look/)
    assert.equal(await hint.locator('kbd').count(),0)
  }else{
    assert.equal(await hint.locator('kbd').filter({hasText:/^[MI]$/}).count(),2)
  }
  console.log('Dispatch',await page.locator('[data-rescue]').getAttribute('data-rescue'))
  await page.waitForFunction(()=>document.querySelector('[data-rescue]')?.dataset.rescue==='on scene')
  await page.waitForTimeout(3100)
  await snap('rescue')
  if(phone)assert.ok(await page.evaluate(()=>{
    const a=document.querySelector('.response-link').getBoundingClientRect()
    const b=document.querySelector('.street-name').getBoundingClientRect()
    return b.left>=a.right||a.bottom<=b.top
  }),'Aftermath link overlaps the street name')
  console.log('On scene, pedestrian detours',await page.locator('[data-detours]').getAttribute('data-detours'))
  if(end.awake)console.log('Still in motion',end.moving.slice(0,3))
  assert(end.ruin>=2&&end.awake===0&&end.pieces>1)
  assert.equal(mid.focus,end.focus)
  assert.equal(mid.mass,end.mass,'lost tower mass across mid-fall save')
  assert(end.volume<mid.volume*.8,'empty rooms survived the entire impact')
  assert(end.highest<mid.highest,'tower suspended in mid-air')
  assert(Number(await street.getAttribute('data-rubble'))>0,'missing bodies')
  assert.deepEqual(await saved(),regular)
  await key('m')
  await page.getByRole('heading',{name:'Aftermath'}).waitFor()
  await page.locator('.sfmap [data-kind=incident]').first().waitFor()
  await snap('map')
  await page.locator('.sfmap [data-kind=incident]').first().click()
  await page.locator('.map-copy').filter({hasText:'Aftermath'}).waitFor()
  await snap('approach')
  await key('Escape')
  await page.reload()
  await street.waitFor()
  await city.waitFor()
  await page.waitForTimeout(420)
  await snap('reload')
  assert(Number(await street.getAttribute('data-rubble'))>0,'missing bodies after reload')
  assert.deepEqual(await checkRecords(),end)
  await go('city=aftermath&scene=life&visit=latest&as=Imani')
  await street.waitFor()
  await city.waitFor()
  await page.waitForTimeout(360)
  await snap('imani')
  assert(Number(await street.getAttribute('data-rubble'))>0,'missing bodies after switching resident')
  assert.deepEqual(await checkRecords(),end)
  await go('scene=breakaway&start=yard')
  await stunt.waitFor()
  assert.equal(Number(await stunt.getAttribute('data-fragments')),end.pieces)
  await snap('return')
  const tracking=page.getByRole('button',{name:/Wide view/,pressed:true})
  const free=page.getByRole('button',{name:/Wide view/,pressed:false})
  for(const action of ['aim','move','fire']){
    if(phone)await wide.tap()
    else await key('v')
    await tracking.waitFor()
    if(action==='aim'){
      const {width,height}=page.viewportSize()
      await page.mouse.move(width*.53,height*.5)
      await page.mouse.down()
      await page.mouse.move(width*.6,height*.47,{steps:4})
      await page.mouse.up()
    }else if(action==='move'){
      await page.keyboard.down('a')
      await free.waitFor({timeout:1200})
      await page.keyboard.up('a')
    }else if(phone)await page.locator('.bw-fire').tap()
    else await key('r')
    await free.waitFor({timeout:1200})
    await page.locator('.bw-reticle').waitFor()
  }
  await key('Escape')
  await page.getByRole('button',{name:'Reset stunt run'}).click()
  await page.getByRole('button',{name:'Reset and play'}).click()
  await page.waitForFunction(()=>document.querySelector('.bw-world')?.dataset.run==='roof')
  assert.equal((await checkRecords()).pieces,0)
  await go('scene=life')
  await street.waitFor()
  assert.equal(await city.count(),0)
  assert.equal(await street.getAttribute('data-rubble'),null)
  assert.equal(await page.locator('[data-rescue]').count(),0)
  assert.deepEqual(await saved(),regular)
  assert.deepEqual(errors,[])
  console.log('Resident timeline, district return, reload, city reset and original save isolation OK.')
}catch(error){
  console.error('Aftermath error',errors.slice(-3),await page.locator('body').innerText().then(s=>s.slice(0,310)).catch(()=>'-'))
  await snap('failure').catch(()=>{})
  throw error
}finally{await browser.close();server?.close()}
