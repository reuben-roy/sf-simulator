import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {gamePage} from './game-page.mjs'

const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'})
try{
  const page=await gamePage(browser,{viewport:{width:1280,height:900},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const file=process.argv[2]
  await page.goto(file?pathToFileURL(file).href:pathToFileURL('dist/index.html').href+'?scene=green')
  const street=page.locator('.street')
  const ready=page.locator('.street>canvas[data-ready]')
  await ready.waitFor()
  const position=()=>street.evaluate(el=>[+el.dataset.x,+el.dataset.z])
  const capture=async name=>{
    if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'/'+name+'.png'})
  }
  const [start]=await position()
  assert.ok(Math.abs(start-1424.76)<0.1)
  await capture('top')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  for(const x of [1459,1490]){
    await page.waitForFunction(target=>+document.querySelector('.street').dataset.x>target,x,{timeout:16000})
    await capture(x===1459?'landing':'bottom')
  }
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  assert.equal(await street.getAttribute('data-vehicle'),'foot')
  assert.equal(await ready.getAttribute('data-district-build'),'worker')
  console.log('Green St descent',await position())
  await page.waitForTimeout(1300)
  await page.reload()
  await ready.waitFor()
  assert.ok((await position())[0]>1487,'Resume beyond the lower posts')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
