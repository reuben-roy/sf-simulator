import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {gamePage} from './game-page.mjs'
import {serve} from '../tools/serve.mjs'

const {server,url}=await serve()
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'})
async function stream(offline,blocked){
  const page=await gamePage(browser,{viewport:{width:1080,height:720},offline})
  try {
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const plots=[]
    page.on('request',request=>{
      const name=new URL(request.url()).pathname.split('/').pop()
      if(/^plots(-bay|-rest)?\.bin$/.test(name))plots.push(name)
    })
    if(blocked)await page.route('**/plots-rest.bin',route=>route.abort())
    if(blocked)await page.route('**/district.bin',route=>route.abort())
    const file=pathToFileURL('dist/index.html').href
    await page.goto((offline?file:url)+'?scene=sunbreak')
    const scene=page.locator('.street>canvas[data-ready]')
    await scene.waitFor()
    await page.waitForTimeout(1500)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>+document.querySelector('.street').dataset.distance>50,undefined,{timeout:16000})
    await page.keyboard.up('w')
    const expected=blocked?'staged':'worker'
    await page.waitForFunction(value=>document.querySelector('.street>canvas').dataset.districtBuild===value,expected,{timeout:5000})
    const state=await page.locator('.street').evaluate(el=>({...el.dataset}))
    console.log(offline?'offline':'site',expected, state.distance,'m')
    assert.deepEqual(plots,offline?[]:blocked?
      ['plots-bay.bin','plots-rest.bin','plots.bin']:['plots-bay.bin','plots-rest.bin'])
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
try{
  await stream(false,false)
  await stream(true,false)
  await stream(false,true)
}finally{await browser.close();server.close()}
