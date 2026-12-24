import assert from 'node:assert/strict'

// In Chromium, keep one finger on the accelerator, then overlap two
// steering touches. Lifting the older finger must not cancel the turn.
async function checkPedals(browser,url,errors){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.on('pageerror',e=>errors.push(e.message))
  try{
    const session=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    await page.goto(url+'?as=Imani',{waitUntil:'domcontentloaded'})
    await page.locator('.street[data-vehicle="car"]>canvas[data-ready]').waitFor()
    const finger=async(name,id)=>{
      const box=await page.getByRole('button',{name,exact:true}).boundingBox()
      return {x:box.x+box.width/2,y:box.y+box.height/2,id}
    }
    const gas=await finger('Accelerate',1),left=await finger('Steer left',2),right=await finger('Steer right',3)
    const state=()=>page.locator('.street').evaluate(el=>({...el.dataset}))
    await touch('touchStart',gas)
    await page.waitForFunction(()=>+document.querySelector('.street').dataset.speed>3.5)
    await touch('touchStart',gas,left)
    await page.waitForFunction(()=>+document.querySelector('.street').dataset.steer>.12)
    await touch('touchStart',gas,left,right)
    await page.waitForFunction(()=>+document.querySelector('.street').dataset.steer<-.14)
    const before=await state()
    await touch('touchEnd',left)
    await page.waitForTimeout(250)
    const turn=await state()
    assert.ok(+turn.steer<-.18&&+turn.yawRate<-.15,'releasing left cancelled held right')
    assert.ok(+turn.speed>+before.speed,'releasing left cancelled acceleration')
    await touch('touchEnd')
    await page.waitForFunction(()=>Math.abs(+document.querySelector('.street').dataset.steer)<.01)
    console.log('Touch steering kept right and gas through a left release')
  }finally{await page.close()}
}

async function checkChase(browser,url,errors){
  // A camera pan also changes the HUD heading. Check the actual path
  // relative to the pickup's forward axis.
  for(const direction of [-1,1]){
    const page=await browser.newPage({viewport:{width:1320,height:806}})
    page.on('pageerror',e=>errors.push(e.message))
    const canvas=page.locator('canvas.bw-world[data-mode="car"]')
    const pose=()=>canvas.evaluate(c=>({x:+c.dataset.x,z:+c.dataset.z,yaw:+c.dataset.yaw}))
    try{
      await page.goto(url+'?scene=breakaway&start=drive',{waitUntil:'domcontentloaded'})
      await canvas.waitFor({timeout:15000})
      const start=await pose()
      const gas=direction>0?'ArrowUp':'w'
      const key=direction>0?'ArrowRight':'ArrowLeft'
      await page.keyboard.down(gas)
      await page.waitForFunction(()=>+document.querySelector('.bw-world').dataset.speed>7,undefined,{timeout:4300})
      const at=await pose()
      await page.keyboard.down(key)
      await page.waitForFunction(([p,sign])=>{
        const {x,z}=document.querySelector('.bw-world').dataset
        return sign*((z-p.z)*Math.sin(p.yaw)-(x-p.x)*Math.cos(p.yaw))>.32
      },[at,direction],{timeout:2000})
      const out=await pose()
      await page.keyboard.up(key);await page.keyboard.up(gas)
      assert.ok((start.yaw-out.yaw)*direction>.085,key+' must steer the pickup')
      console.log(gas,key,'changed the pickup path and heading')
      if(direction===1){
        await page.keyboard.down('Space')
        await page.waitForFunction(()=>+document.querySelector('.bw-world').dataset.speed<.1)
        await page.keyboard.up('Space')
        await page.keyboard.press('v')
        const stopped=await pose()
        await page.keyboard.down('ArrowUp')
        await page.keyboard.down('ArrowRight')
        await page.waitForFunction(yaw=>Math.abs(+document.querySelector('.bw-world').dataset.yaw-yaw)>.45,stopped.yaw,{timeout:1600})
        const aiming=await pose()
        assert.ok(Math.hypot(aiming.x-stopped.x,aiming.z-stopped.z)<.1,'free aim moved the car')
      }
    }finally{await page.close()}
  }
}

async function checkCorner(browser,opening,errors,folder){
  // Make the right turn from Jules onto De Montfort at 25 mph under
  // power. The old driver crossed the far sidewalk in both conditions.
  for(const wet of [false,true]){
    const page=await browser.newPage({viewport:{width:1320,height:806}})
    page.on('pageerror',e=>errors.push(e.message))
    const state=()=>page.locator('.street').evaluate(el=>({...el.dataset}))
    const gas=wet?'ArrowUp':'w',right=wet?'ArrowRight':'d'
    const road=5145.96
    const title='Jules-'+(wet?'wet':'dry')
    try{
      await page.goto(opening,{waitUntil:'domcontentloaded'})
      await page.locator('.street[data-vehicle="car"]>canvas[data-ready]').waitFor()
      if(!opening.includes('?as=')){
        assert.equal(await page.locator('html').getAttribute('data-edition'),'14-street-drive')
        assert.equal(await page.evaluate(()=>localStorage.getItem('meanwhile.sf.last/main')),null)
        assert.ok(await page.evaluate(()=>localStorage.getItem('meanwhile.sf.last/14-street-drive')))
      }
      if(wet){
        await page.keyboard.press('t')
        await page.keyboard.press('t')
        await page.locator('.street[data-weather="2"]').waitFor()
      }
      await page.keyboard.down(gas)
      await page.waitForFunction(()=>+document.querySelector('.street').dataset.speed>=14.35)
      await page.keyboard.up(gas)
      // Coast to the intersection. Start the wet turn slightly earlier.
      await page.waitForFunction(z=>+document.querySelector('.street').dataset.z<z,road+(wet?16.25:14.55))
      const entry=await state()
      assert.ok(+entry.speed>10.5&&+entry.speed<12,title+' approach speed '+entry.speed)
      await page.keyboard.down(gas)
      await page.keyboard.down(right)
      await page.waitForFunction(()=>{
        const d=document.querySelector('.street').dataset
        return +d.impact||+d.curb||Math.atan2(Math.sin(+d.heading),-Math.cos(+d.heading))>85*Math.PI/180
      },undefined,{timeout:4200})
      await page.keyboard.up(right)
      const exit=await state()
      assert.equal(+exit.curb,0,title+' crossed the curb')
      assert.equal(+exit.impact,0,title+' hit '+exit.impactKind)
      // Clear the next parked sedan too, where a late release can
      // scrape the body even after the pickup is safely behind us.
      await page.waitForFunction(()=>+document.querySelector('.street').dataset.x>-3584,undefined,{timeout:3800})
      await page.keyboard.up(gas)
      const end=await state()
      assert.equal(+end.bump,0,title+' left the roadway')
      assert.equal(+end.impact,0,title+' hit '+end.impactKind)
      assert.ok(Math.abs(end.z-road)<4&&Math.abs(end.heading-Math.PI/2)<.12,title+' failed to straighten out')
      console.log(title,gas,right,entry.speed,'m/s entry',exit.speed,'m/s exit, no contact')
      await page.screenshot({path:folder+'/'+title+'.jpg',quality:91})
    }catch(err){
      await page.screenshot({path:folder+'/'+title+'-failed.jpg',quality:91})
      console.error(title,await state())
      throw err
    }finally{await page.close()}
  }
}

export async function checkSteering({browser,engine,street,url,errors,folder}){
  if(engine!=='webkit')await checkPedals(browser,street,errors)
  await checkChase(browser,street,errors)
  const opening=street===url?url+'drive.html':street+'?as=Imani'
  await checkCorner(browser,opening,errors,folder)
}
