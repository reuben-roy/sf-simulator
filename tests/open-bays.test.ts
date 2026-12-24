import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {seeded} from '../src/seeded'
import {wallUV} from '../src/curtain-wall'
import {PaneDamage} from '../src/glazing-damage'
import {type Site,type State,type V,whole,center} from '../src/structures/model'
import {buildLayout} from '../src/structures/lattice'
import {cuboid,standing} from '../src/structures/shapes'
import {Space,prism,rectangle} from '../src/breakaway/space'
import {Pilot} from '../src/breakaway/pilot'
import {capture,section,release} from '../src/structures/facade'

const site:Site={id:'cut',kind:'building',material:'concrete',base:[0,0,0],size:[18,18,18],yaw:0}
const {columns,floors}=buildLayout(site)
const front=columns.findIndex(c=>Math.abs(c.x)<1&&c.z>5)
const damage=(top:number,...cuts:number[]):State=>({
  top:floors[top],damage:cuts.map(i=>[i*columns.length+front,1])
})
const paint=new T.MeshLambertMaterial({side:T.DoubleSide})
function cut(state:State,building=site){
  const walls=new Batch()
  walls.box(0,0,0,...building.size,0xcccccc)
  const {geometry}=walls.mesh(paint)
  const skin=capture(building,[{geometry,first:0,count:geometry.getAttribute('position').count,material:paint}])
  geometry.dispose()
  const mesh=section(skin,whole(building,0,state.top),paint,state)
  mesh.position.y=state.top/2
  mesh.updateMatrixWorld()
  return mesh
}
function trace(mesh:T.Group,from:V,dir:V){
  const hits=new T.Raycaster(new T.Vector3(...from),new T.Vector3(...dir)).intersectObject(mesh,true)
  assert.ok(hits.length,'ray missed the building')
  return hits[0].point
}

for(const [label,state] of [
  ['top floor',damage(4,3)],
  ['two storeys open to the sky',damage(4,3,2)],
  ['roof lowered by another collapse',damage(3,2)],
  ['middle floor below intact roof',damage(4,2)],
] as const)test(`landing, grapple and visible roof agree for a damaged building (${label})`,()=>{
  const mesh=cut(state),space=new Space()
  space.floor=()=>0
  for(const part of standing(site,state)){
    const {p:[x,y,z],size:[w,h,d]}=cuboid(site,part)
    space.add(prism('building',{},x,z,y-h/2,y+h/2,rectangle(x,z,w,d)))
  }
  for(const x of [-6,-1.3,.2,1.3,6]){
    const z=6.3
    const top=space.height(x,z,20)
    const hit=space.cast(new T.Vector3(x,20,z),new T.Vector3(0,-1,0),21)
    assert.equal(hit.point.y,top)
    const pilot=new Pilot(space)
    pilot.reset(new T.Vector3(x,20,z),0,-1.3,true)
    assert.equal(pilot.grapple(hit),'hook')
    assert.ok(Math.abs(pilot.tether!.point.y-top)<.05)
    const {y}=trace(mesh,[x,20,z],[0,-1,0])
    assert.ok(Math.abs(top-y)<.12,`surface ${y} vs landing height ${top} at x=${x}`)
  }
  release(mesh)
})

test('the underside stays when the bay above is solid, and goes when the floors join',()=>{
  for(const [state,ceiling] of [[damage(4,1),9],[damage(4,1,2),13.5]] as const){
    const mesh=cut(state)
    const {y}=trace(mesh,[1,6,6],[0,1,0])
    assert.ok(Math.abs(y-ceiling)<.25,`expected a ceiling at ${ceiling}, got ${y}`)
    assert.ok(Math.abs(trace(mesh,[1,6,11],[0,0,-1]).z-3)<.25)
    release(mesh)
  }
})

test('stacked openings leave no unsupported ceiling trim, grit or wire between floors',()=>{
  const cutout=cut(damage(4,3,2))
  const visible:T.Vector3[]=[]
  cutout.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const positions=o.geometry.getAttribute('position')
    for(let i=0;i<positions.count;i++){
      const p=new T.Vector3().fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld)
      if(Math.abs(p.x)<1.6&&p.z>4.5&&p.y>10)visible.push(p)
    }
  })
  assert.equal(visible.length,0)
  release(cutout)
})

test('only the actual panes intersected by a breach lose their glazing',()=>{
  const batch=new Batch(),row=wallUV(0)
  batch.quad([9,0,9],[-9,0,9],[-9,18,9],[9,18,9],0xcccccc,4,4,row,100)
  const {geometry}=batch.mesh(new T.MeshLambertMaterial({map:new T.Texture()}))
  const glass=capture(site,[{geometry,first:0,count:6,material:paint}])
  const untouched=section(glass,whole(site),paint,damage(4))
  assert.deepEqual(untouched.torn,[])
  const part=section(glass,whole(site),paint,damage(4,2))
  const marks=new PaneDamage()
  for(const mark of part.torn)marks.write(mark)
  assert.equal(marks.count,2)
  assert.equal(marks.broken,2)
  assert.deepEqual([...new Set(part.torn.map(([x,y])=>x+','+y))].sort(),['101,'+(row+2),'102,'+(row+2)])
  // Restoring a pre-existing hairline crack must never mend missing glass.
  marks.write([101,row+2,.31,.48,0])
  for(const mark of part.torn)marks.write(mark)
  assert.equal(marks.broken,2)
  release(untouched)
  release(part)
})

test('varied footprints keep their visible decks at the height of the remaining supports',()=>{
  const r=seeded(12527)
  const materials=['timber','steel','masonry','concrete'] as const
  for(let i=0;i<80;i++){
    const w=4+Math.round(r()*38),h=13+Math.round(r()*110),d=6+Math.round(r()*39)
    const building:Site={...site,size:[w,h,d],material:materials[i%4]}
    const {columns,floors}=buildLayout(building)
    const deck=floors.length-(i%3===1?2:1)
    const state:State={top:floors[deck],damage:[]}
    for(let j=0;j<columns.length;j++){
      const depth=r()<.21?1+Math.floor(r()*Math.min(3,deck-1)):0
      for(let k=0;k<depth;k++)state.damage.push([(deck-1-k)*columns.length+j,1])
    }
    if(!state.damage.length)state.damage.push([deck*columns.length-1,1])
    const mesh=cut(state,building),solids=standing(building,state)
    for(const col of columns){
      const [x,,z]=center(col.cell)
      const top=Math.max(...solids.filter(b=>b.lo[0]<x&&x<b.hi[0]&&b.lo[2]<z&&z<b.hi[2]).map(b=>b.hi[1]))
      const {y}=trace(mesh,[x,h+4,z],[0,-1,0])
      assert.ok(Math.abs(y-top)<.15,`building ${i} at ${x}, ${z} has visible height ${y}, expected ${top}`)
    }
    release(mesh)
  }
})
