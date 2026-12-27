import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const live=process.argv[2]==='--live'
const file=live?undefined:process.argv[2],offline=!!file
const {server,url}=live?{server:null,url:'https://sf-simulator.explosion.fun/'}:await serve()
const out=process.env.CAPTURE||'.test-output/sunbreak/'+engine+(offline?'-offline':live?'-live':'')
const base=offline?pathToFileURL(file).href:url
const scene=base+(file&&/(10-sunbreak|17-embarcadero)\.html$/.test(file)?'':'?scene=sunbreak')
await mkdir(out,{recursive:true})
try{
  for(const reduce of [false,true]){
    const name=reduce?'narrow':'wide'
    const page=await gamePage(browser,{offline,viewport:reduce?{width:456,height:852}:{width:1440,height:810},
      reducedMotion:reduce?'reduce':'no-preference',hasTouch:reduce,isMobile:reduce})
    page.setDefaultTimeout(30000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    if(offline)page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
    const street=page.locator('.street')
    const get=()=>street.evaluate(el=>({...el.dataset}))
    const snap=k=>page.screenshot({path:out+'/'+name+'-'+k+'.png'})
    const ready=()=>page.locator('.street[data-vehicle=car] > canvas[data-ready=true]').waitFor()
    const waitFor=key=>page.locator('.street'+key).waitFor()
    try{
      if(live&&!reduce){
        // A fresh visitor and a shared drive link each open their own tab.
        // Leave the first scene running until WebKit decodes its model textures.
        const opening=await gamePage(browser,{viewport:{width:1200,height:800}})
        try{
          opening.on('pageerror',e=>errors.push(e.message))
          opening.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
          await opening.goto(base)
          await opening.locator('.street[data-model=hybrid] > canvas[data-ready=true]').waitFor()
          assert.match(await opening.locator('body').innerText(),/Yusuf/)
          await opening.waitForLoadState('networkidle')
          await opening.screenshot({path:out+'/default.png'})
          assert.deepEqual(errors,[])
        }finally{await opening.close()}
      }
      await page.goto(scene)
      await ready()
      await waitFor('[data-weather="5"]')
      const a=await get()
      assert.equal(a.model,'hatch')
      assert.equal(a.view,'chase')
      assert.ok(Math.abs(+a.x-1652.89)<.3&&Math.abs(+a.z+3702.21)<.3)
      const first=await page.evaluate(()=>performance.now())
      await page.waitForTimeout(630)
      await snap('opening')
      if(reduce){
        for(const [width,height] of [[844,390],[667,375],[568,320]]){
          await page.setViewportSize({width,height})
          await page.waitForTimeout(200)
          await snap('landscape-'+width)
          const blocked=await street.evaluate(el=>{
            const controls=el.querySelectorAll('.rides button,.pedals button,.interact')
            return Array.from(controls).filter(button=>{
              const {x,y,width:w,height:h}=button.getBoundingClientRect()
              return !button.contains(document.elementFromPoint(x+w/2,y+h/2)) ||
                (x<innerWidth*.55&&x+w>innerWidth*.45&&y<innerHeight*.62&&y+h>innerHeight*.38)
            }).map(b=>b.getAttribute('aria-label'))
          })
          assert.deepEqual(blocked,[],width+'px landscape controls must leave the road visible and be reachable')
        }
        await page.setViewportSize({width:456,height:852})
      }
      // Count distinct, moving frames on the presented street. Skip menus,
      // startup and post-stop frames and keep captures out of this interval.
      await street.evaluate(el=>{
        window.framesDriven=[]
        const observer=new MutationObserver(()=>{
          const d=Number(el.dataset.distance)
          if(d>4&&d<62&&window.framesDriven.at(-1)?.d!==d)window.framesDriven.push({d,t:performance.now()})
        })
        observer.observe(el,{attributeFilter:['data-distance']})
      })
      await page.keyboard.down('w')
      await page.waitForFunction(()=>Number(document.querySelector('.street').dataset.distance)>63)
      const b=await get()
      assert.ok(+b.speed>17&&+b.impact===0)
      await snap('wet')
      await page.keyboard.up('w')
      await page.keyboard.down('Space')
      await page.waitForFunction(()=>Math.abs(+document.querySelector('.street').dataset.speed)<.1)
      await page.keyboard.up('Space')
      const c=await get()
      assert.ok(+c.distance>+b.distance+5&&+c.impact===0)
      const timing=await page.evaluate(()=>{
        const a=window.framesDriven,deltas=a.slice(1).map((v,i)=>v.t-a[i].t).sort((x,y)=>x-y)
        return {updates:a.length,rate:Math.round(1000*(a.length-1)/(a.at(-1).t-a[0].t)),p95:Math.round(deltas[Math.floor(deltas.length*.95)])}
      })
      assert.ok(timing.updates>12)
      await page.keyboard.press('c')
      await waitFor('[data-view="cockpit"]')
      await snap('seat')
      await page.keyboard.press('t')
      await waitFor('[data-weather="0"]')
      await page.keyboard.press('c')
      await waitFor('[data-view="chase"]')
      for(let k=1;k<=5;k++){
        await page.keyboard.press('t')
        await waitFor('[data-weather="'+k+'"]')
      }
      await page.reload()
      await ready()
      const saved=await get()
      assert.ok(Math.hypot(+saved.x-c.x,+saved.z-c.z)<1)
      assert.deepEqual(errors,[])
      console.log(name,'ready in',Math.round(first),'ms, speed',+b.speed,'m/s, stopped at',+c.distance,'m, moving frames',timing,'seat, weather cycle and reload OK')
    }catch(e){
      console.error(name,errors.slice(0,3))
      await snap('failure').catch(()=>{})
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close();server?.close()}
