// Exercise the live material, including disposal mid-upload. Read back the
// GPU textures so an empty, flipped or out-of-order strip can't pass on timing.
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {chromium,webkit} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {gamePage} from './game-page.mjs'

const engine=process.env.PW_CHANNEL||'chrome'
const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import * as T from 'three'
    import {facades} from './src/outdoors'
    import {photo} from './src/pack'
    window.harness={T,facades,photo}
  `},
  bundle:true,write:false,format:'iife',
})
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({channel:engine})
const {server,url}=await serve()
async function verify(fallback,standalone){
  const page=await gamePage(browser,{offline:!!standalone})
  if(fallback)await page.addInitScript(()=>{window.Worker=class {constructor(){throw Error('Worker disabled')}}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  if(standalone){
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await page.goto(pathToFileURL(standalone).href)
  }else{
    await page.route('**/shop.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(url+'shop.html')
  }
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const result=await page.evaluate(async()=>{
    const {T,facades,photo}=window.harness
    const renderer=new T.WebGLRenderer()
    renderer.setSize(1440,900)
    const gl=renderer.getContext(),camera=new T.PerspectiveCamera(64,1.6,.06,350)
    camera.position.y=1.55
    camera.updateMatrixWorld()
    const mesh=new T.Object3D(),geometry=new T.BufferGeometry()
    mesh.userData.panes=[[[-3,0,-4],[3,3,-4]]]
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const check=(condition,message)=>{if(!condition)throw Error(message)}
    const sub=gl.texSubImage2D.bind(gl)
    let rows=0,copies=0
    gl.texSubImage2D=(...args)=>{
      const [width,height]=args.length===7?[args[6].width,args[6].height]:args.slice(4,6)
      if(width===3072){rows+=height;copies++}
      sub(...args)
    }

    async function approach(cancel){
      const aim=camera.clone()
      aim.visible=false
      const material=facades(new T.MeshLambertMaterial(),{uniforms:{}},aim)
      const uniforms={}
      material.onBeforeCompile({uniforms,vertexShader:'',fragmentShader:''})
      const maps=()=>[uniforms.insideShops.value,uniforms.paintedSigns.value]
      const deadline=performance.now()+10000
      while(!uniforms.readyShop.value&&performance.now()<deadline)await next()
      const low=maps()
      check(low.every(t=>t&&t.image.width<3072),'Missing preview')
      for(const t of low)renderer.initTexture(t)
      const previewCount=renderer.info.memory.textures
      rows=copies=0
      if(!cancel){
        // Stand far enough back that the current view alone won't trigger
        // high detail. Only the projected end of the aim can start it.
        camera.position.z=41
        camera.updateMatrixWorld()
        material.onBeforeRender(renderer,null,camera,geometry,mesh)
        await next()
        await next()
        check(rows===0,'Loaded detail while still far away')
        aim.visible=true
      }
      let last=0,maxRows=0
      while(performance.now()<deadline){
        material.onBeforeRender(renderer,null,camera,geometry,mesh)
        await next()
        const full=maps().every(t=>t.image.width===3072)
        if(full)for(const t of maps())renderer.initTexture(t)
        maxRows=Math.max(maxRows,rows-last)
        last=rows
        check(maxRows<=256,'Large shop upload in one frame: '+maxRows+' rows')
        if(full){
          check(!cancel&&rows===2560+1744,'Swapped before both maps were complete')
          return {material,maps:maps(),maxRows,copies,previewCount}
        }
        check(maps().every((t,i)=>t===low[i]),'Showed a partial texture')
        if(cancel&&rows>0){
          material.dispose()
          await next()
          await next()
          check(rows===last&&renderer.info.memory.textures===previewCount,'Still uploading after disposal')
          return
        }
      }
      throw Error('Close-up textures never arrived')
    }
    await approach(true)
    const high=await approach(false)
    gl.texSubImage2D=sub

    const fb=gl.createFramebuffer()
    const read=(texture,level)=>{
      const w=texture.image.width>>level,h=texture.image.height>>level
      const pixels=new Uint8Array(w*h*4)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(texture).__webglTexture,level)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      check(gl.getError()===gl.NO_ERROR,'Failed to read back level '+level)
      return pixels
    }
    let compared=0
    for(const [i,file] of ['displays','signs'].entries()){
      const source=await photo(file)
      const original=source.clone()
      renderer.initTexture(original)
      for(const level of [0,2,7]){
        const reference=read(original,level),pixels=read(high.maps[i],level)
        check(reference.length===pixels.length,'Dimensions changed')
        for(let j=0;j<reference.length;j++){
          if(pixels[j]!==reference[j])throw Error(file+' differs at mip '+level+', byte '+j)
        }
        compared+=pixels.length
      }
      original.dispose()
    }
    gl.deleteFramebuffer(fb)
    high.material.dispose()
    check(renderer.info.memory.textures===high.previewCount,'Leaked final textures')
    renderer.dispose()
    return {compared,copies:high.copies,maxRows:high.maxRows,raw:high.maps.every(t=>t.isDataTexture)}
  })
  assert.deepEqual(errors,[])
  assert.equal(result.raw,!fallback)
  console.log(engine,standalone?'offline':'web',fallback?'local decode':'worker decode',result)
  await page.close()
}
try{
  await verify(false)
  await verify(true)
  // file:// has an opaque origin, even when an HTTP test also blocks the
  // network. Use the same inert resource tags as the offline edition.
  const dir=await mkdtemp(join(tmpdir(),'sf-shop-'))
  try{
    const path=join(dir,'shop.html')
    let html='<!doctype html>'
    for(const file of ['displays','signs','displays-small','signs-small']){
      const data=await readFile('dist/web/'+file+'.webp','base64')
      html+='<script type="application/octet-stream" id="data-'+file+'.webp">'+data+'</script>'
    }
    await writeFile(path,html)
    await verify(false,path)
  }finally{await rm(dir,{recursive:true,force:true})}
}finally{await browser.close();server.close()}
