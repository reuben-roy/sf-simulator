import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {checkSteering} from './steering.mjs'

const engine=process.env.PW_CHANNEL||'chromium'
const live=process.argv[2]==='--live'
const {server,url}=live?{url:'https://sf-simulator.explosion.fun/'}:await serve()
const street=url+(!live&&process.argv[2]?process.argv[2]+'.html':'')
const folder='.test-output/road-tests/'+engine
await mkdir(folder,{recursive:true})
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const errors=[]
try{
  await checkSteering({browser,engine,street,url,errors,folder})
  for(const [name,kind] of [['Yusuf','curb'],['Imani','parked car'],['Grace','handbrake']]){
    const page=await browser.newPage({viewport:{width:1320,height:806}})
    page.setDefaultTimeout(24000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    const state=()=>page.locator('.street').evaluate(el=>({...el.dataset}))
    const capture=async label=>page.screenshot({path:folder+'/'+name+'-'+label+'.jpg',quality:91})
    const wait=async(key,over,less=false)=>page.waitForFunction(([key,v,lt])=>{
      const speed=Number(document.querySelector('.street')?.dataset[key])
      return lt?Math.abs(speed)<v:speed>=v
    },[key,over,less],{timeout:6000})
    const ready=()=>page.locator('.street[data-vehicle="car"]>canvas[data-ready]').waitFor()
    const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
    try{
      await page.goto(street+'?as='+name)
      await ready()
      await page.waitForTimeout(450)
      await page.keyboard.press('h')
      const a=await state()
      await down('w')
      // The tighter arc now reaches the curb sooner. Aim for the gap
      // after Yusuf's parked car and the rear of the SUV on Jules.
      await wait('distance',kind==='handbrake'?24:kind==='curb'?13:15)
      await down(kind==='handbrake'?'a':'d')
      if(kind==='curb'){
        await wait('curb',1)
        const at=await state()
        assert.ok(+at.speed>8&&+at.impact===0)
        await up('w');await up('d');await down('Space')
        await wait('curb',4)
        await wait('speed',.15,true)
        await up('Space')
        const top=await state()
        assert.ok(+top.bump>=1&&+top.impact===0)
        await capture('sidewalk')
        await down('s')
        await wait('curb',1,true)
        await up('s')
        const road=await state()
        assert.ok(+road.speed<-.5&&+road.distance>+top.distance+2)
        assert.ok(+road.bump>+top.bump)
        console.log('Up and off the curb',a.model,+at.speed,'m/s at first wheel',top.bump,'bumps up',road.bump,'total')
      }else if(kind==='parked car'){
        await wait('impact',1)
        await up('w');await up('d');await down('Space')
        await wait('speed',.18,true)
        await up('Space')
        await page.waitForTimeout(340)
        const crash=await state()
        assert.equal(crash.impactKind,'Parked vehicle')
        assert.ok(+crash.shove>=1&&+crash.damage>0)
        await page.keyboard.press('c')
        await capture('cockpit')
        await page.reload()
        await ready()
        const back=await state()
        assert.equal(back.damage,crash.damage)
        assert.equal(back.shove,crash.shove)
        assert.equal(back.view,'cockpit')
        assert.ok(Math.hypot(back.x-crash.x,back.z-crash.z)<.65)
        await down('s')
        await wait('distance',Number(crash.distance)+1.7)
        await up('s')
        assert.ok(+(await state()).speed<0)
        console.log('Displaced, reloaded and reversed',a.model,back.shove,back.damage)
      }else{
        await down('Shift')
        await wait('slide',.81)
        const slide=await state()
        assert.ok(Math.abs(+slide.yawRate)>.025)
        await up('Shift');await up('w');await up('a')
        await down('Space');await wait('speed',.15,true)
        await up('Space')
        assert.equal(slide.gear,'1')
        await capture('slide')
        console.log('Rear wheel slide',a.model,slide.slide,slide.yawRate,'rad/s')
      }
    }catch(err){
      await capture('failed')
      console.error(await state())
      throw err
    }finally{await page.close()}
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server?.close()
}
