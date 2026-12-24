import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const live=process.argv[2]==='--live',file=live?undefined:process.argv[2]
const {url,server}=live?{url:'https://sf-simulator.explosion.fun/'}:file?{url:pathToFileURL(file).href}:await serve()
const out=process.env.CAPTURE||'.test-output/crossfire/'+engine+(live?'-live':file?'-offline':'')
await mkdir(out,{recursive:true})

async function play(touch){
  const label=touch?'touch':'desktop'
  const viewport=touch?{width:390,height:844}:{width:1440,height:900}
  const page=await gamePage(browser,{viewport,offline:!!file,isMobile:touch,hasTouch:touch})
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  if(file)page.on('request',q=>{if(/^(https?|wss?):/.test(q.url()))errors.push(q.url())})
  const canvas=page.locator('canvas.bw-world[data-ready=true]')
  const read=()=>canvas.evaluate(c=>({...c.dataset}))
  const key=k=>page.keyboard.press(k)
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'})
  const snap=n=>page.screenshot({path:out+'/'+label+'-'+n+'.png'})
  const see=(key,value)=>page.waitForFunction(([k,v])=>{
    const d=document.querySelector('.bw-world')?.dataset
    return d&&(typeof v==='number'?Number(d[k])>=v:d[k]===v)
  },[key,value])
  const travel=async (name,run)=>{
    if(touch){await button('Open drop map').tap();await button(name).tap()}
    else {await key('m');await button(name).click()}
    await page.locator('.bw[data-panel=""]').waitFor()
    await see('run',run)
  }
  const select=async (k,name,weapon)=>{
    if(touch)await button(name).tap()
    else await key(k)
    await see('weapon',weapon)
    assert.equal(await button(name).getAttribute('aria-pressed'),'true')
  }
  const hold=async until=>{
    await page.keyboard.down('r')
    try{await until()}finally{await page.keyboard.up('r')}
  }
  const active=async()=>{
    const blocked=await page.locator('.bw-weapon,.bw-fire').evaluateAll(els=>els.filter(btn=>{
      const {x,y,width,height}=btn.getBoundingClientRect()
      return width<38||height<36||x<0||y<0||x+width>innerWidth||y+height>innerHeight||
        !btn.contains(document.elementFromPoint(x+width/2,y+height/2))
    }).map(el=>el.ariaLabel))
    assert.equal(await page.locator('.bw-weapon').count(),3)
    assert.deepEqual(blocked,[])
    const overlaps=await page.locator('.bw-rack,.bw-scan,.bw-use,.bw-commands button,.bw-stick,.bw-reticle svg')
      .evaluateAll(nodes=>nodes.flatMap((node,i)=>{
        const a=node.getBoundingClientRect()
        return nodes.slice(i+1).filter(el=>{
          const b=el.getBoundingClientRect()
          return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&
                 Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
        }).map(el=>[node.getAttribute('class'),el.getAttribute('class')])
      }))
    assert.deepEqual(overlaps,[])
  }
  try{
    const launch=file&&file.endsWith('13-crossfire.html')?url:new URL('?scene=breakaway&start=second',url).href
    await page.goto(launch,{waitUntil:'domcontentloaded'})
    await canvas.waitFor()
    await see('run','second')
    await see('weapon','machine')
    await see('aim','building')
    assert.equal((await read()).rounds,'45')
    await snap('second')
    if(touch){
      for(const [width,height] of [[320,568],[568,320],[375,667],[844,390],[390,844]]){
        await page.setViewportSize({width,height})
        await page.waitForFunction(w=>innerWidth===w,width)
        await active()
        await snap(width)
      }
      await select('3','Scattergun','scatter')
      await button('Fire').tap();await see('rounds','5')
      await select('1','Rocket launcher','rocket')
      await select('2','Machine gun','machine')
      await button('Fire').tap()
      await page.waitForFunction(()=>Number(document.querySelector('.bw-world').dataset.rounds)<45)
      await select('3','Scattergun','scatter')
      assert.equal((await read()).rounds,'5')
      await travel(/Skyline drop/,'skyline')
      await select('2','Machine gun','machine')
      await button('Chute').tap();await see('mode','chute');await active()
      const shots=+(await read()).shot
      await button('Fire').tap()
      await see('shot',shots+1)
      await snap('chute')
      await travel(/Embarcadero/,'drive');await see('mode','car')
      await select('3','Scattergun','scatter')
      await active()
      await button('Fire').tap();await see('rounds','4')
      await snap('drive')
    }else{
      // Two precise hits into the same lit pane. Confirm the other floors
      // stay up, then force both forms of restoration via actual UI actions.
      await key('r');await see('glass',1);await see('rounds','44')
      assert.equal((await read()).panesBroken,'0')
      await page.waitForTimeout(443);await snap('crack')
      assert.equal(await page.locator('.bw-first span').count(),0,'tutorial still covering the view after firing')
      await key('r');await see('panesBroken',1)
      assert.equal((await read()).shattered,'0')
      await page.waitForTimeout(1021);await snap('pane')
      await key('i')
      await page.locator('dialog[open]').waitFor()
      await key('3')
      assert.equal((await read()).weapon,'machine','switching in the pause menu')
      await key('Escape')
      await travel(/North Beach/,'bay')
      await travel(/2nd Street/,'second')
      await see('panesBroken',1)
      await page.reload({waitUntil:'domcontentloaded'})
      await canvas.waitFor()
      await see('panesBroken',1)
      assert.equal((await read()).shattered,'0')
      await snap('restored')
      await key('b');await see('weapon','scatter')
      await key('b');await see('weapon','rocket')
      await select('2','Machine gun','machine')
      await page.keyboard.down('z')
      await page.waitForFunction(()=>Number(document.querySelector('.bw-world').dataset.fov)<44)
      await snap('shoulder')
      await page.keyboard.up('z')
      await hold(async()=>{
        await see('shot',11)
        await snap('burst')
        await see('reloading','true')
        assert.equal((await read()).rounds,'0')
        await snap('reload')
        await see('shot',47)
      })
      const fired=await read()
      assert.ok(!fired.stunts.includes('turret'))
      assert.ok(+fired.rounds>0&&+fired.rounds<45)
      await see('shattered',1)
      await page.waitForTimeout(560)
      const stopped=await read()
      await page.waitForTimeout(292)
      assert.equal((await read()).shot,stopped.shot,'firing continued after release')
      await select('3','Scattergun','scatter')
      await key('r');await see('rounds','5')
      await select('1','Rocket launcher','rocket')
      await key('r');await see('shot',+stopped.shot+2)
      await snap('rocket')
      await select('2','Machine gun','machine')
      await travel(/South Park/,'roof')
      await see('aim','tank')
      await hold(()=>page.waitForFunction(()=>{
        const done=document.querySelector('.bw-world').dataset.stunts.split(',')
        return done.includes('tank')&&done.includes('building')
      }))
      assert.ok(!(await read()).stunts.includes('turret'))
      await key('e');await see('mode','turret')
      await key('3');await page.waitForTimeout(160)
      assert.equal((await read()).weapon,'turret')
      await key('e');await see('mode','foot');await see('weapon','machine')
      await key('Escape')
      await button('Reset stunt run').click()
      await button('Reset and play').click()
      await see('weapon','rocket')
      await travel(/2nd Street/,'second')
      assert.equal((await read()).glass,'0')
      assert.equal((await read()).shattered,'0')

      // A street-level hit at Lucky Noodle must survive a return to the block.
      await page.setViewportSize({width:1536,height:864})
      await page.reload({waitUntil:'domcontentloaded'})
      await canvas.waitFor()
      await see('run','second')
      await select('2','Machine gun','machine')
      await see('aim','building')
      await page.waitForTimeout(480)
      await page.mouse.click(1072,696)
      await see('glass',1)
      assert.equal((await read()).panesBroken,'0')
      await page.keyboard.down('z')
      await page.waitForTimeout(931)
      await snap('display-crack')
      await key('r');await see('panesBroken',1)
      await page.waitForTimeout(683)
      await snap('display-open')
      await page.keyboard.up('z')
      await page.reload({waitUntil:'domcontentloaded'})
      await canvas.waitFor()
      await see('panesBroken',1)
      assert.equal((await read()).glass,'1')
      assert.equal((await read()).shattered,'0')
    }
    assert.deepEqual(errors,[])
    console.log(label,'OK',engine)
  }catch(e){
    console.error(label,errors.slice(0,3),await canvas.evaluate(el=>({...el.dataset}),undefined,{timeout:500}).catch(()=>null))
    await snap('failed')
    throw e
  }finally{await page.close()}
}
try{await play(false);await play(true)}finally{await browser.close();server?.close()}
