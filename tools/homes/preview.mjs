// Check the baked assets in isolation, using the browser's shipping decoder.
import {chromium} from 'playwright'
import {readFile,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'

const bundle=await build({stdin:{contents:`
  import * as T from 'three'
  import {roomMesh} from './src/home-mesh'
  import {textureFromBytes,inflate} from './src/pack'
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(920,650)
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(54,920/650,.04,22)
  const bin=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0)).buffer
  window.show=async ([mesh,atlas,side])=>{
    const scene=new T.Scene()
    const map=await textureFromBytes(bin(atlas))
    map.anisotropy=4
    const room=new T.Mesh(roomMesh(await inflate(bin(mesh))),new T.MeshBasicMaterial({map}))
    scene.add(room)
    camera.position.set(side,1.56,1.25)
    camera.lookAt(0,1.56,-1.6)
    renderer.render(scene,camera)
    room.geometry.dispose()
    room.material.dispose()
    map.dispose()
  }
`,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true})
await mkdir('.test-output/homes',{recursive:true})
const browser=await chromium.launch({channel:'chromium'})
try {
  const p=await browser.newPage({viewport:{width:920,height:650}})
  await p.setContent('<style>body{margin:0}</style>')
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  for(const i of process.argv.length>2?process.argv.slice(2):Array.from({length:10},(_,i)=>i)) {
    const name='inside-'+String(i).padStart(2,'0')
    const data=await Promise.all(['bin','webp'].map(ext=>readFile('art/'+name+'.'+ext,'base64')))
    await p.evaluate(files=>window.show(files),[...data,Number(process.env.OFFSET || 0)])
    await p.screenshot({path:'.test-output/homes/'+name+'-preview.png'})
  }
} finally {
  await browser.close()
}
