import {test,before} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import * as T from 'three'
import {buildings,collides} from '../src/buildings'
import {ground} from '../src/terrain'
import {Backlot,stops,pad,mainMast} from '../src/breakaway/backlot'
import {Space,heading,rectangle,prism,crossing} from '../src/breakaway/space'
import {Pilot,neutral} from '../src/breakaway/pilot'
import {people} from '../src/people'
import {capture,section,release} from '../src/structures/facade'
import {siteFor} from '../src/structures/catalog'
import {whole,siteID,emptyState,type Site,type Snapshot} from '../src/structures/model'
import {Score} from '../src/breakaway/score'
import {nextTarget,sight,yardView} from '../src/breakaway/aim'
import {highrise} from '../src/structures/yard'
import {corners} from '../src/structures/rubble'

const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)

before(async()=>{
  const textContent=gzipSync(readFileSync(new URL('../src/buildings.json',import.meta.url)),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
})

test('projectiles hit the visible torn face and pass through its gaps, even between two short steps',()=>{
  const space=new Space()
  const rubble=space.add(prism('rubble',{},0,16,0,12,rectangle(0,16,12,12)))
  rubble.box={p:[0,6,16],q:[0,0,0,1],size:[12,12,12]}
  const pieces=new T.Group()
  pieces.position.set(0,6,16)
  const shell=new T.Mesh(new T.BoxGeometry(5,10,9),new T.MeshBasicMaterial())
  pieces.add(shell)
  rubble.mesh=pieces
  const behind=space.add(prism('building',{},0,28,0,12,rectangle(0,28,14,3)))
  assert.equal(space.cast(vec(0,5,0),heading(0),16,undefined,false).distance,11.5)
  assert.equal(space.cast(vec(0,5,9.4),heading(0),1,undefined,false).target,undefined)
  assert.equal(space.cast(vec(0,5,10.4),heading(0),1.2,undefined,false).target,rubble)
  assert.equal(space.cast(vec(4,5,0),heading(0),30,undefined,false).target,behind)
  pieces.rotation.y=Math.PI/2
  assert.equal(space.cast(vec(4,5,0),heading(0),30,undefined,false).target,rubble)
  shell.geometry.dispose();shell.material.dispose()
})

test('the foot, grapple, parachute and wingsuit controls form one uninterrupted traversal',()=>{
  for(const fps of [15,30,60,120]){
    const space=new Space()
    space.floor=()=>0
    const roof=space.add(prism('building',{},0,40,-5,19,rectangle(0,40,26,16)))
    const v=new Pilot(space)
    v.reset(vec(0,0,0),0,.32)
    v.tick(1/fps,{...neutral,forward:1})
    assert.ok(v.p.z>0)
    const shot=space.cast(vec(0,1,0),heading(0,.32),130)
    assert.equal(shot.target,roof)
    assert.equal(v.grapple(shot),'hook')
    for(let i=0;i<Math.floor(fps*.48);i++)v.tick(1/fps,neutral)
    assert.ok(v.p.y>5)
    v.canopy();assert.equal(v.mode,'chute');assert.equal(v.tether,undefined)
    v.wings();assert.equal(v.mode,'suit')
    for(let i=0;i<20;i++){v.canopy();v.canopy()}
    v.canopy()
    assert.equal(v.mode,'chute');assert.equal(v.chutes,22)
    v.wings();v.yaw=1.57;v.pitch=-.5
    for(let i=0;i<fps*.68;i++)v.tick(1/fps,neutral)
    assert.ok(v.glide>9)
    v.canopy()
    for(let i=0;i<fps*12;i++)v.tick(1/fps,neutral)
    assert.equal(v.mode,'foot');assert.equal(v.p.y,0)
  }
})

test('line of sight clips on facades, roofs, overhangs and narrow corners',()=>{
  const space=new Space()
  space.floor=()=>0
  const house=space.add(prism('building',{},0,13,0,18,rectangle(0,13,6,6)))
  const gas=space.add(prism('fuel',{},0,5,4,5,rectangle(0,5,7,3)))
  assert.equal(space.cast(vec(0,1,0),heading(0),60).target,house)
  assert.equal(space.cast(vec(0,4.2,0),heading(0),60).target,gas)
  assert.equal(crossing(gas,vec(0,8,5),vec(0,-1,0),16),3)
  assert.equal(space.height(0,5,1),0)
  assert.equal(space.height(0,5,6),5)
  assert.equal(space.cast(vec(0,8,0),heading(0),9).target,undefined)
  const v=new Pilot(space)
  v.reset(vec(0,1,0),0,0,true)
  v.wings()
  for(let i=0;i<8;i++)v.tick(.06,neutral)
  assert.ok(v.p.z<10)
  assert.ok(Number.isFinite(v.p.y))
})

test('Vale has a real launch roof, a grapple landing, a turret, cars and breakable lots, outside all 42 lives',()=>{
  assert.equal(people.length,42)
  const paint=new T.MeshLambertMaterial()
  const lot=new Backlot(new T.Scene(),{paint,windows:paint})
  lot.stream(...pad,true)
  const v=new Pilot(lot),s=stops[0]
  const y=lot.height(...pad,Infinity)
  assert.ok(y>ground(...pad)+12)
  v.reset(vec(pad[0],y,pad[1]),s.yaw,s.pitch)
  const hit=lot.cast(v.p.clone().add(vec(0,1.42,0)),heading(s.yaw,s.pitch),280)
  assert.equal(hit.target?.kind,'tank')
  assert.deepEqual([hit.target.x,hit.target.z],mainMast)
  assert.equal(v.grapple(hit),'hook')
  for(let i=0;i<200;i++)v.tick(1/60,neutral)
  assert.equal(v.mode,'foot')
  assert.equal(v.p.y,hit.target.top)
  const props=Array.from(lot.targets.values())
  assert.ok(props.some(t=>t.kind==='turret'&&Math.hypot(t.x-pad[0],t.z-pad[1])<3.6))
  assert.ok(lot.block.parked.length>2)
  const tank=hit.target,house=lot.targets.get(tank.parent!)!
  const ridge=lot.height(2243.92,-1206.72,Infinity)
  assert.ok(Math.abs(ridge-19.361)<.01,'match the gable behind the tank')
  assert.ok(Math.abs(lot.cast(vec(2243.92,89,-1206.72),vec(0,-1,0),100).point.y-ridge)<.001)
  const seen=new Set([tank.key])
  const eye=vec(s.x,y+1.54,s.z)
  const pick=nextTarget(lot,eye,s.yaw,s.pitch,seen)
  assert.equal(pick?.t.kind,'fuel')
  for(const shoulder of [.56,.811]){
    const aim=sight(eye,pick.goal,s.yaw,shoulder)
    const p=eye.clone().add(vec(-Math.cos(aim.yaw)*shoulder,0,Math.sin(aim.yaw)*shoulder))
    assert.equal(lot.cast(p,heading(aim.yaw,aim.pitch),280).target?.kind,'fuel')
  }
  const gas=props.find(t=>t.kind==='fuel'&&lot.resolve(t)===t)!
  assert.ok(house&&gas)
  const cuts=lot.parts.get(house.key)!
  assert.ok(cuts.length>0)
  const a=cuts[0].geometry.getAttribute('position')
  assert.ok(a.getY(cuts[0].first)>0)
  assert.ok(collides(lot.block.houses,house.x,house.z))
  const site=siteFor(house)
  const skin=capture(site,cuts)
  const panels=section(skin,whole(site,1.6,site.size[1]),paint)
  assert.ok(panels.children[0].children.length>=2)
  lot.clear(tank);lot.clear(house);lot.clear(gas)
  panels.rotation.z=.54
  panels.updateMatrixWorld()
  for(const item of panels.children[0].children){
    const p=(item as T.Mesh).geometry.getAttribute('position')
    assert.ok(p.array.every(Number.isFinite))
    assert.ok(p.array.some(v=>v!==0))
  }
  release(panels)
  assert.ok(!collides(lot.block.houses,house.x,house.z))
  assert.equal(a.getY(cuts[0].first),0)
  assert.ok(![...lot.targets.values()].some(t=>lot.resolve(t)===gas))
  lot.stream(stops[2].x,stops[2].z,true);lot.stream(...pad,true)
  for(const k of [house,tank,gas])assert.ok(!lot.targets.has(k.key))
  assert.ok(!collides(lot.block.houses,house.x,house.z))
  lot.reset();lot.stream(...pad,true)
  assert.ok(lot.targets.has(house.key)&&lot.targets.has(gas.key))
  assert.equal(lot.broken.size,0)
  lot.dispose();paint.dispose()
})

test('Pier 7 starts with the loading bay in range and Vale can land where the grapple hits the sloping roof',()=>{
  const paint=new T.MeshLambertMaterial()
  const lot=new Backlot(new T.Scene(),{paint,windows:paint,yardKit:{place(){},stamp(){},dispose(){}}})
  try{
    const {x,z,yaw,pitch}=stops.find(s=>s.label==='Pier 7 freight hall')!
    lot.stream(x,z,true)
    const hit=lot.cast(vec(x,lot.height(x,z,Infinity)+1.42,z),heading(yaw,pitch),30)
    const hall=hit.target
    assert.ok(hall&&hall.kind==='building')
    assert.deepEqual([hall.x,hall.z],[3816,2774])
    for(const offset of [0,-3.5,3.5]){
      const px=hall.x+offset
      const floor=lot.height(px,hall.z,Infinity)
      const grapple=lot.cast(vec(px,hall.top+10,hall.z),vec(0,-1,0),20)
      assert.equal(grapple.target,hall)
      assert.ok(Math.abs(hall.top+10-grapple.distance-floor)<.001)
      assert.ok(Math.abs(floor-hall.top-(offset===0?2.94:1.47))<.001)
    }
  }finally{lot.dispose();paint.dispose()}
})

test('the objective matches the drop and follows the actual airborne sequence',()=>{
  const run=new Score()
  assert.equal(run.objective('foot','roof').stunt,'tank')
  assert.equal(run.objective('foot','yard').stunt,'building')
  assert.equal(run.objective('foot','docks').stunt,'building')
  assert.equal(run.objective('foot','23rd').stunt,'building')
  assert.equal(run.objective('turret','roof').stunt,'turret')
  assert.equal(run.objective('car','drive').stunt,'drive')
  run.update(.2,0,9.3)
  assert.equal(run.objective('car','drive').goal,'Drive 41 m')
  run.destroy('building',false)
  assert.equal(run.objective('foot','yard').stunt,'flight')
  assert.equal(run.objective('foot','23rd').stunt,'drive')
  assert.equal(run.objective('chute','skyline').goal,'Grapple to a roof')
  run.move('hook')
  assert.equal(run.objective('hook','yard').goal,'Open the chute')
  run.move('chute')
  assert.equal(run.objective('chute','yard').goal,'Switch to wingsuit')
  run.move('foot')
  assert.equal(run.objective('foot','yard').goal,'Grapple to a roof')
  run.move('hook');run.move('chute');run.move('suit')
  run.move('turret');run.destroy('tank',false);run.destroy('fuel',false);run.update(.2,0,50)
  assert.deepEqual(run.objective('car','drive'),{stunt:'',goal:'All stunts complete'})
})

test('the stunt score distinguishes an airborne sequence from three unrelated actions',()=>{
  const run=new Score()
  run.move('hook');run.move('foot');run.move('chute');run.move('suit')
  assert.equal(run.ticked.size,0)
  run.move('hook');run.move('chute');run.move('suit')
  assert.ok(run.ticked.has('flight'))
  run.destroy('tank',false);run.destroy('car',true)
  assert.equal(run.streak,2)
  run.update(6.1,26,42);run.destroy('turret',true)
  assert.equal(run.streak,1)
  assert.equal(run.peak,2)
  assert.equal(run.ticked.has('turret'),false)
  run.move('turret');run.destroy('fuel',false);run.destroy('building',false)
  assert.equal(run.next?.[0],'drive')
  run.update(.1,26,10);assert.equal(run.next,undefined)
})

test('the yard camera fits either falling edge, ignores small chips and handles the yaw seam',()=>{
  const [x,z]=highrise,y=ground(x,z)
  const eye=vec(x+60,y+17.5,z+120)
  const site:Site={kind:'building',id:siteID('building',x,z),material:'concrete',base:[x,y,z],yaw:0,size:[24,96,18]}
  const records=new Map<string,Snapshot>()
  function slab(tilt:number){
    const q=new T.Quaternion().setFromAxisAngle(vec(0,0,1),tilt)
    const p=vec(0,48,0).applyQuaternion(q).add(vec(x,y,z))
    const box={p:p.toArray(),q:q.toArray(),size:[24,96,18] as [number,number,number]}
    const part=prism('rubble',{},p.x,p.z,0,96,[])
    part.site=site
    part.box=box
    part.corners=corners(box)
    return part
  }
  assert.equal(yardView(eye,1,[],records),undefined)
  const chip=slab(1.4)
  chip.box!.size=[1,1,1]
  const other=slab(-1)
  other.site={...other.site!,id:'other'}
  assert.equal(yardView(eye,1,[chip,other],records),undefined)
  records.set(site.id,{site,state:emptyState(site),pieces:[]})
  assert(yardView(eye,1,[chip,other],records)!.pitch>.15,'a standing tower remains in view')
  records.clear()
  for(const aspect of [390/844,320/568,1,16/9])for(const tilt of [-1.5,-1.15,-.77,0,.77,1.15,1.5]){
    const target=slab(tilt)
    const aim=yardView(eye,aspect,[target,chip,other],records)!
    assert.deepEqual(aim,yardView(eye,aspect,[target],records))
    const camera=new T.PerspectiveCamera(aim.fov,aspect,.1,400)
    camera.position.copy(eye)
    camera.lookAt(eye.clone().add(heading(aim.yaw,aim.pitch)))
    camera.updateMatrixWorld()
    for(const corner of target.corners!){
      const p=vec(...corner).project(camera)
      assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.92&&p.z>0&&p.z<1,JSON.stringify({tilt,aspect,p}))
    }
  }
})
