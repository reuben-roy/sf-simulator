import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sharp from 'sharp'
import {homePanes,roomCount,type HomePane} from '../src/home-panes'
import {roomMesh} from '../src/home-mesh'
import {apartmentRun,windowRun} from '../src/morning'
import {replay} from '../src/world'

const at=(x:number,y:number,d=0):[number,number,number]=>[12+.8*x-.6*d,y,5-.6*x-.8*d]

test('a single room continues across both wings and both center panes of a bay',()=>{
  const windows:HomePane[]=[]
  homePanes(windows,at,-111,0,1,0,4,3,6,7,6,4,.812)
  assert.equal(windows.length,1)
  const [bay]=windows
  assert.deepEqual(bay.center,at(2,3))
  assert.ok(Math.abs(bay.rightX+.8)<1e-7&&Math.abs(bay.rightZ-.6)<1e-7)
  assert.equal(bay.openings.length,16)
  for(let i=0;i<4;i++){
    const [x,width,pixels,transom]=bay.openings.slice(i*4)
    assert.equal(pixels,208)
    assert.equal(transom,1)
    assert.ok(width>.75&&width<.89)
    assert.ok(Math.abs(x)+width*.5<2)
    assert.ok(Math.abs(x+bay.openings[12-i*4])<1e-7)
  }
  assert.ok(bay.bottom>.55&&bay.bottom+bay.glassHeight<3)
})

test('reloading from either end of the block preserves the rooms, including atlas wrap',()=>{
  const generate=(seeds:number[])=>{
    const all=new Map<number,HomePane[]>()
    for(const seed of seeds){
      const out:HomePane[]=[]
      homePanes(out,at,seed,2,0,0,12.5,12,15,1,7,5)
      assert.equal(out.length,3)
      assert.equal(out[0].openings[2],195)
      assert.equal(out[0].openings[6],145)
      assert.equal(out[2].openings.length,4)
      all.set(seed,out)
    }
    return all
  }
  const seeds=Array.from({length:80},(_,i)=>i*77407)
  const block=generate(seeds)
  assert.deepEqual(block,generate(seeds.reverse()))
  const rooms=[...block.values()].flat()
  assert.equal(new Set(rooms.map(r=>r.slot)).size,roomCount)
  for(const r of rooms){
    assert.ok(r.slot>=0&&r.slot<roomCount)
    assert.ok(r.bottom>0&&r.bottom+r.glassHeight<r.height)
    for(let i=0;i<r.openings.length;i+=4){
      assert.ok(Math.abs(r.openings[i])+r.openings[i+1]*.5<r.width*.5)
    }
  }
})

test('all ten homes ship with a complete mesh, a separate lightmap and bounded size',async()=>{
  assert.equal(roomCount,10)
  for(let i=0;i<roomCount;i++){
    const file='../art/inside-'+String(i).padStart(2,'0')
    const mesh=readFileSync(new URL(file+'.bin',import.meta.url))
    const texture=readFileSync(new URL(file+'.webp',import.meta.url))
    assert.ok(mesh.byteLength+texture.byteLength<640*1024)
    const info=await sharp(texture).metadata()
    assert.equal(info.format,'webp')
    assert.equal(info.width,info.height)
    assert.ok(info.width>=1024&&info.width<=1536)
    const data=gunzipSync(mesh)
    const geometry=roomMesh(Uint8Array.from(data).buffer)
    const pos=geometry.getAttribute('position')
    assert.equal(pos.count,geometry.getAttribute('uv').count)
    assert.ok(pos.count>2000)
    assert.ok(geometry.index!.count<3*18000)
    assert.ok(Array.from(geometry.index!.array).every(v=>v<pos.count))
    geometry.computeBoundingBox()
    const bounds=geometry.boundingBox!
    assert.ok(bounds.min.x< -2.49&&bounds.max.x>2.49)
    assert.ok(bounds.min.z< -4.59&&bounds.max.z>1.19)
    assert.ok(bounds.min.y<.01&&bounds.max.y>3.11)
    geometry.dispose()
  }
  assert.throws(()=>roomMesh(new ArrayBuffer(8)),/Invalid room mesh/)
})

test('the residential texture contains one distinct, lit view per room', async () => {
  const atlas = readFileSync(new URL('../art/home-depth.webp', import.meta.url))
  const {width,height,format} = await sharp(atlas).metadata()
  assert.equal(format,'webp')
  assert.equal(width,1024)
  assert.equal(height,320*Math.ceil(roomCount/2))
  const views = new Set<string>()
  for(let i=0;i<roomCount;i++){
    const pixels=await sharp(atlas)
      .extract({left:i%2*512,top:Math.floor(i/2)*320,width:512,height:320})
      .resize(12,8).greyscale().raw().toBuffer()
    assert.ok(Math.max(...pixels)-Math.min(...pixels)>32,'Missing detail in room '+i)
    views.add(pixels.toString('base64'))
  }
  assert.equal(views.size,roomCount)
})

test('the apartment checkpoint opens on foot at the Embarcadero wall with a parked car',()=>{
  const run=apartmentRun(),world=replay(run),pose=run.street!
  assert.equal(world.lead,2)
  assert.equal(world.step,pose.step)
  assert.equal(world.people[world.lead].at,pose.place)
  assert.equal(pose.mode,'foot')
  assert.equal(pose.parked?.mode,'car')
  assert.equal(pose.place,'street~'+Math.round(pose.x*100)+'~'+Math.round(pose.z*100))
})

test('the window walk uses a regular timeline and a parked bike',()=>{
  const run=windowRun(),world=replay(run)
  assert.equal(world.lead,41)
  assert.equal(world.step,run.street!.step)
  assert.equal(world.people[world.lead].at,run.street!.place)
  assert.equal(run.street!.parked?.mode,'bike')
})

test('distance and visibility gate asset loads, even when the camera is close',async()=>{
  const T=await import('three')
  const {homeViews}=await import('../src/home-view')
  const windows:HomePane[]=[]
  homePanes(windows,(u,y)=>[-u,y,0],364,1,0,-2,2,0,3.1,1,2,2)
  const camera=new T.PerspectiveCamera(59,1.4,.09,1400)
  const requests:string[]=[]
  const original=globalThis.fetch
  const layer=new T.Scene()
  const views=homeViews(layer,{uniforms:{}} as Parameters<typeof homeViews>[1],false)
  Object.assign(globalThis,{document:{getElementById:()=>null}})
  globalThis.fetch=async input=>{requests.push(String(input));return new Response('',{status:404})}
  try{
    camera.position.set(0,1.56,-3)
    camera.lookAt(0,1.56,0)
    camera.updateMatrixWorld()
    views.update(windows,camera,0,1.56,-3)
    camera.position.z=2
    camera.lookAt(0,1.56,0)
    camera.updateMatrixWorld()
    views.update(windows,camera,0,1.56,17)
    assert.equal(requests.length,0)
    views.update(windows,camera,0,1.56,3)
    views.update(windows,camera,0,1.56,3)
    assert.equal(requests.length,2)
    assert.match(requests[0],/inside-0\d\.bin$/)
    assert.match(requests[1],/inside-0\d\.webp$/)
    await new Promise<void>(resolve=>setImmediate(resolve))
    assert.equal(views.update(windows,camera,0,1.56,3),0)
    assert.equal(requests.length,2)
  }finally{
    Reflect.deleteProperty(globalThis,'document')
    globalThis.fetch=original
    views.dispose()
  }
  assert.equal(layer.children.length,0)
})
