// Capture the actual in-game approaches for the quick travel menu.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { serve } from './serve.mjs'
import sharp from 'sharp'

const sites=['ferry','hall','field','shore','mission','yard','mina','square','grove','cafe','powell','pier']
const {server,url}=await serve()
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
const root='.test-output/stills'
const pictures=[]
await mkdir(root,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1376,height:774}})
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url+'?as=Grace')
  const canvas=page.locator('.street>canvas[data-ready]')
  await canvas.waitFor()
  for(const [i,site] of sites.entries()){
    await page.evaluate(key=>{
      const shelf=Object.keys(localStorage).find(k=>k.startsWith('meanwhile.sf/v1/'))
      const data=JSON.parse(localStorage.getItem(shelf))
      data.run.steps=['travel:'+key+':bus']
      delete data.run.street
      data.revision=String(performance.now())
      localStorage.setItem(shelf,JSON.stringify(data))
    },site)
    await page.reload()
    await canvas.waitFor()
    await page.waitForTimeout(419)
    await page.keyboard.press('h')
    await page.waitForTimeout(230)
    const frame=await page.screenshot({path:root+'/'+site+'.png'})
    pictures.push({left:i%4*544,top:Math.floor(i/4)*306,input:await sharp(frame).resize(544,306).png().toBuffer()})
    console.log(site,await page.locator('.street').evaluate(e=>[e.dataset.x,e.dataset.z,e.dataset.heading]))
  }
  if(errors.length)throw Error(errors.join(', '))
  await sharp({create:{width:544*4,height:306*3,channels:3,background:'#34342d'}})
    .composite(pictures).png().toFile('assets/approaches.png')
}finally{
  await browser.close()
  server.close()
}
