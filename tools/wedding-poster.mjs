// Render invitation artwork from the actual hall. Inspect a contact sheet and
// use the clearest face-to-face moment for the new-game invitation.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
const dir=process.argv[2]||'.test-output/wedding'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
  const button=name=>page.getByRole('button',{name}).first()
  await page.goto(pathToFileURL(resolve('dist/index.html')).href+'?choose')
  await button('Play Saturday').click()
  await button(/^Cora/).click()
  await button(/^Negotiate a second set/).click()
  await button(/^Help set up until six/).click()
  await button('Put phone away').click()
  const canvas=page.locator('.room-view > canvas[data-ready]')
  await canvas.waitFor()
  await page.keyboard.press('h')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>{
    const frame=document.querySelector('.room-view > canvas').dataset
    return Math.hypot(Number(frame.x)-1.298,Number(frame.z)-.231)<1.795
  })
  await page.keyboard.up('w')
  await page.mouse.move(976,454);await page.mouse.down()
  await page.mouse.move(992,448,{steps:3});await page.mouse.up()
  for(let i=0;i<12;i++){
    await page.waitForTimeout(1092)
    await page.screenshot({path:dir+'/take-'+i+'.png',style:'.show-room{visibility:hidden}'})
  }
}finally{await browser.close()}
