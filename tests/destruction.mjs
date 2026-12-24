// npm run build && npm run test:destruction -- [--repeat=3] [--film] [case ...]
// Capture and time in separate passes. Video encoding changes the frame budget.
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
import {cpus} from 'node:os'

const args=process.argv.slice(2)
const all=['explore','partial','left','right','progressive','symmetric','cascade','multiple','bridge','overpass','street','materials','stream','restrike','legacy','posts','saved']
const chosen=args.filter(x=>!x.startsWith('--'))
const scenarios=chosen.length?chosen:all
const repeat=Number(args.find(x=>x.startsWith('--repeat='))?.slice(9)||1)
const profiling=args.includes('--profile')
const film=args.includes('--film'),phone=args.includes('--phone')
const engine=process.env.PW_CHANNEL||'chrome'
const directory=process.env.CAPTURE||'.test-output/destruction/'+engine+(phone?'-phone':'')+(film?'-film':'')
const viewport=phone?{width:390,height:844}:{width:1440,height:900}
assert(scenarios.every(x=>all.includes(x))&&Number.isSafeInteger(repeat)&&repeat>0)
await mkdir(directory,{recursive:true})
const entry=await build({entryPoints:['tests/destruction-camera.ts'],write:false,platform:'browser',target:'es2022',bundle:true,format:'iife',minify:!profiling})
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const {server,url}=await serve()
const reports=[]
const failed=[]

function profile(data){
  const sorted=data.toSorted((a,b)=>a-b)
  const total=data.reduce((n,d)=>n+d,0)
  const at=p=>sorted[Math.max(0,Math.ceil(p*sorted.length)-1)]
  if(!total)return null
  return {frames:data.length,seconds:+(total*.001).toFixed(2),fps:+(data.length*1000/total).toFixed(1),
    median:+at(.5).toFixed(2),p95:+at(.95).toFixed(2),p99:+at(.99).toFixed(2),worst:+at(1).toFixed(2),over50:data.filter(x=>x>50).length}
}

function record(){
  const feed=document.querySelector('canvas').captureStream(60)
  const mimeType=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x))
  const recorder=new MediaRecorder(feed,{mimeType,videoBitsPerSecond:17000000})
  const pieces=[]
  recorder.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)}
  window.endFilm=()=>new Promise(resolve=>{
    recorder.onstop=()=>{
      window.recording=new Blob(pieces);feed.getTracks().forEach(t=>t.stop())
      resolve({size:window.recording.size,format:recorder.mimeType.startsWith('video/mp4')?'mp4':'webm'})
    }
    recorder.stop()
  })
  recorder.start(600)
}

async function saveMovie(page,file){
  const {size,format}=await page.evaluate(()=>window.endFilm())
  const chunks=[]
  for(let offset=0;offset<size;offset+=1024*1024)chunks.push(Buffer.from(await page.evaluate(start=>new Promise(resolve=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(window.recording.slice(start,start+1024*1024))
  }),offset),'base64'))
  await writeFile(file+'.'+format,Buffer.concat(chunks))
}

async function test(name,i){
  const label=name+(repeat>1?'-'+i:'')
  const file=directory+'/'+label
  const page=await browser.newPage({viewport,hasTouch:phone,deviceScaleFactor:phone?2:1,isMobile:phone})
  const errors=[]
  const sample=[]
  let session
  const memory=async()=>{if(session)sample.push(Math.round((await session.send('Runtime.getHeapUsage')).usedSize/1048576))}
  page.on('pageerror',e=>{errors.push(String(e));console.error(label,String(e).slice(0,185))})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  try{
    await page.route('**/main.js',route=>route.fulfill({contentType:'text/javascript',body:entry.outputFiles[0].text}))
    if(args.includes('--trace'))page.on('requestfailed',r=>console.log(r.url(),r.failure())).on('response',r=>console.log(r.status(),r.url().slice(-45)))
    await page.goto(url+'?scene=breakaway&case='+name,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>!!window.trial,undefined,{timeout:30000})
    await page.mouse.click(30,20)
    await page.waitForTimeout(750)
    let opening
    if(name==='saved'){
      if(film)await page.evaluate(record)
      await page.evaluate(()=>window.trial.run())
      await page.waitForFunction(()=>{
        const {seconds,phase}=window.trial.status()
        return seconds>4&&phase==='settled'
      },undefined,{timeout:48000}).catch(async error=>{
        const stalled=await page.evaluate(()=>window.trial.stop())
        await writeFile(file+'-first.json',JSON.stringify(stalled))
        if(film)await saveMovie(page,file+'-first')
        throw error
      })
      opening=await page.evaluate(()=>{
        const {replay}=window.trial.stop()
        sessionStorage.setItem('second','yes')
        return replay
      })
      if(film)await saveMovie(page,file+'-first')
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!!window.trial,undefined,{timeout:30000})
      await page.mouse.click(30,20)
      await page.waitForTimeout(750)
    }
    const graphics=await page.evaluate(()=>{
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),pixels:[canvas.width,canvas.height]}
    })
    if(!film&&engine!=='webkit'){
      session=await page.context().newCDPSession(page)
      await memory()
    }
    if(profiling&&session){
      await session.send('Profiler.enable')
      await session.send('Profiler.setSamplingInterval',{interval:500})
      await session.send('Profiler.start')
    }
    if(film)await page.evaluate(record)
    await page.evaluate(()=>window.trial.run())
    const until=Date.now()+60000
    let step=0
    while(Date.now()<until&&!errors.length){
      await page.waitForTimeout(230)
      const {settle,seconds,phase}=await page.evaluate(()=>window.trial.status())
      if(phase==='settled'&&seconds>=Math.max(name==='stream'?9:name==='restrike'?13:6,settle+3.2))break
      if(++step%4===0)await memory()
    }
    const result=await page.evaluate(()=>window.trial.stop())
    if(profiling&&session)await writeFile(file+'.cpuprofile',JSON.stringify((await session.send('Profiler.stop')).profile))
    if(film)await saveMovie(page,file)
    await memory()
    const {times,costs,solver,records,settle,stats,...rest}=result
    let elapsed=.12
    const windowOf=(start,end)=>{elapsed=.12;return times.filter(d=>{elapsed+=d/1000;return elapsed>=start&&elapsed<=end})}
    const motion=windowOf(.5,settle||Infinity)
    const measurements={overall:profile(times),active:profile(motion),last:profile(windowOf(settle+.25,Infinity)),
      script:profile(costs),solver:profile(solver.filter(d=>d>0))}
    const report={...rest,label,stats,opening,records,settle,measurements,film,errors,viewport,platform:cpus()[0].model,graphics,engine,version:browser.version(),
      jsHeapMiB:sample.length?{before:sample[0],peak:Math.max(...sample),end:sample.at(-1)}:null}
    reports.push(report)
    await writeFile(file+'.json',JSON.stringify(report,null,2)+'\n')
    await writeFile(file+'-frames.json',JSON.stringify({times,costs,solver}))
    const {overall,active,last}=measurements
    console.log(label,'fps',overall?.fps,'/ active',active?.fps,'/ last',last?.fps,'p95/worst',overall?.p95,overall?.worst,
      'settle',settle.toFixed(1),'breaks',stats.breaks,'bodies',stats.fragments,'tilt',stats.topple,'sites',records.length,'heap',report.jsHeapMiB?.peak)
    assert.deepEqual(errors,[])
    assert(overall&&overall.frames>10,'no frames')
    assert(records.every(s=>s.finite&&s.min>=-5),'non-finite or escaped debris')
    assert.equal(stats.active,0,'simulation did not settle')
    assert.equal(stats.sim,'worker')
    if(name==='explore')assert.equal(records.length,0)
    else assert(records.length,'no structural damage')
    if(name==='legacy')assert(result.replay.resumed&&result.replay.shots===0&&result.replay.final.parts>1,'old save stayed balanced on failed posts')
    if(name==='saved'){
      assert(opening.resumed&&opening.final.parts>1,'initial section did not break')
      assert.deepEqual(result.replay.starting,opening.ending,'reloaded fragments changed')
      assert(result.replay.reloaded&&result.replay.resumed,'storage was not reloaded')
      const first=opening.trace[0]
      assert.equal(first.aim,'rubble')
      assert(Math.abs(first.range-first.visualDepth)<.69,'ray does not reach visible wall')
      assert(!opening.ending.includes(first.part),'targeted panel survived')
    }
    if(name==='restrike'||name==='saved'){
      const {trace,final,ending}=result.replay
      assert(final.parts>1&&final.sleep,'section never settled')
      for(const shot of trace)if(shot.visualDepth!==undefined)
        assert(Math.abs(shot.range-shot.visualDepth)<.06,'the sight stopped at a collision proxy instead of the visible debris')
      assert(trace.some(e=>e.kind==='rubble'&&e.part&&!ending.includes(e.part)),'repeat hits did not retire a section')
    }
    if(name==='posts'){
      const first=result.replay.trace[0]
      assert.equal(first.aim,'post')
      assert(first.posts>1&&first.posts===first.seen&&first.seen===first.visible,'support render, aim and physics disagree')
      assert(result.replay.final.posts<first.posts,'bearing did not break')
    }
    if(name==='partial')assert(records.some(s=>s.original===s.height&&s.damage),'should withstand partial damage')
    if(['right','left','cascade','multiple','stream'].includes(name)){
      assert(stats.topple>25,'expected overturning')
      assert(records.some(s=>s.original>=90&&(name==='left'?-s.dx:s.dx)>3),'wrong fall direction')
    }
    if(name==='stream')assert(result.streamed&&result.returned,'streaming did not run')
    if(name==='progressive')assert(records.some(s=>s.height>0&&s.height<s.original),'expected partial upper floor loss')
    if(name==='cascade')assert(records.filter(s=>s.height<s.original).length>1,'no secondary failures')
    if(name==='multiple')assert(records.filter(s=>s.original>=70&&s.height<s.original).length>=3)
    if(name==='materials')assert(new Set(records.map(s=>s.material)).size>=2)
    if(name==='bridge'||name==='overpass'||name==='symmetric'||name==='street')assert(stats.breaks,'structure did not detach')
  }finally{await page.close()}
}
try{
  for(let i=1;i<=repeat;i++)for(const name of scenarios){
    try{await test(name,i)}
    catch(error){console.error(name,error.message.slice(0,380));failed.push(name)}
  }
  await writeFile(directory+'/report.json',JSON.stringify({reports,failed},null,2)+'\n')
}finally{await browser.close();server.close()}
if(failed.length)throw Error('Failed '+failed.join(', '))
