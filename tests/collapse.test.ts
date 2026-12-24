import {test} from 'node:test'
import assert from 'node:assert/strict'
import {type Site,type Snapshot,type Pose,turn,volume,materials,whole,world,type Frame,length,minus} from '../src/structures/model'
import {simulation,type Simulation} from '../src/structures/world'
import {Structure} from '../src/structures/support'
import {atRest} from '../src/structures/pile'
import {fold,foldContact} from '../src/structures/fold'
import {split} from '../src/structures/split'
import {standing} from '../src/structures/shapes'

const tower:Site={id:'tower',kind:'building',base:[1200,4,-2100],size:[24,96,18],yaw:0,material:'steel'}
const neighbour:Site={...tower,id:'neighbour',base:[1242,4,-2100],size:[16,19,16],material:'timber'}
const tiles=[{x:1200,z:-2100,side:900,height:4,slopeX:0,slopeZ:0}]
function load(w:Simulation,sign:number,surroundings:Site[]=[],saved?:Snapshot){
  const g=new Structure(tower)
  g.layout.columns.forEach((c,i)=>{if(!sign||c.x*sign>0)g.weaken(0,i,1)})
  w.apply({type:'scene',scene:{solids:[tower,...surroundings],tiles,viewer:tower.base,
    restore:[saved??{site:tower,state:g.snapshot(),pieces:[]}]}})
}
function run(w:Simulation,observe?:(f:Frame,step:number)=>void){
  let breaks=0,maxBodies=0,contacts=0,cuts=0
  for(let i=0;i<2400;i++){
    const f=w.advance(1/60)
    assert.ok(f.motion.every(Number.isFinite))
    maxBodies=Math.max(maxBodies,w.stats.dynamic)
    breaks+=f.retired.length;contacts+=f.contacts.filter(c=>c.other).length;cuts+=f.cuts.length
    observe?.(f,i)
    if(!f.awake)return {breaks,maxBodies,contacts,cuts}
  }
  throw Error('active after 40 s')
}
test('dormant collision proxies allocate no load graphs and release on unload',async()=>{
  const w=await simulation()
  try{
    w.apply({type:'scene',scene:{tiles,solids:[tower,neighbour]}})
    assert.equal(w.stats.fixed,3);assert.equal(w.stats.graphs,0)
    assert.equal(w.advance(1/60).awake,0)
    w.apply({type:'scene',scene:{tiles:[],solids:[]}})
    assert.equal(w.stats.fixed,0)
  }finally{w.dispose()}
})
test('a moving tower rotates about the surviving supports in both directions and fractures on impact',async()=>{
  const w=await simulation()
  try{
    for(const sign of [-1,1]){
      load(w,sign)
      let tilted=false
      const result=run(w,(f,i)=>{
        if(i===285){
          const {pieces:[bulk]}=w.inspect('tower')!
          assert.ok(bulk.p[0]*sign>tower.base[0]*sign+8)
          assert.ok(turn([0,1,0],bulk.q)[0]*sign>.21)
          tilted=true
        }
      })
      assert.ok(tilted&&result.breaks>=1&&result.cuts===1)
      const saved=w.inspect('tower')!
      assert.ok(saved.pieces.length>1&&saved.pieces.every(d=>d.sleeping&&d.p[1]>3.92))
      assert.equal(w.stats.dynamic,0)
      assert.ok(w.stats.fixed<=3)
      assert.ok(saved.pieces.some(p=>(p.p[0]-tower.base[0])*sign>60))
      const mass=saved.pieces.reduce((s,p)=>s+p.mass,0)
      assert.ok(Math.abs(mass/(volume(whole(tower,saved.state.bearings!.top))*materials.steel.density)-1)<.00001)
      w.reset()
    }
  }finally{w.dispose()}
})
test('a symmetric failure drops vertically, progressively crushes hollow floors and settles',async()=>{
  const w=await simulation()
  try{
    load(w,0)
    const {breaks}=run(w,(_,i)=>{
      if(i===32)assert.ok(Math.abs(w.inspect('tower')!.pieces[0].p[0]-tower.base[0])<.01)
    })
    assert.ok(breaks>2)
    assert.ok(w.inspect('tower')!.pieces.every(p=>p.p[1]<29&&length(p.v)===0))
  }finally{w.dispose()}
})
test('a falling structure transfers an actual contact into the next graph',async()=>{
  const w=await simulation()
  try{
    load(w,1,[neighbour])
    const {cuts,contacts,maxBodies}=run(w)
    assert.ok(cuts>1&&contacts>0&&maxBodies<=144)
    const neighbourState=w.inspect(neighbour.id)!
    assert.ok(neighbourState.state.top<neighbour.size[1]&&neighbourState.pieces.length>0)
  }finally{w.dispose()}
})
test('restore mid-rotation, sleep, unload and restore without resurrecting an intact shell',async()=>{
  const w=await simulation()
  try{
    load(w,1)
    for(let i=0;i<181;i++)w.advance(1/60)
    const save=JSON.parse(JSON.stringify(w.inspect('tower')))
    assert.ok(save.state.bearings&&save.pieces[0].w[2]<0)
    w.reset();load(w,1,[],save)
    const initial=w.inspect('tower')!.pieces[0]
    assert.ok(length(minus(initial.p,save.pieces[0].p))<.002)
    run(w)
    const final=w.inspect('tower')!
    w.apply({type:'scene',scene:{solids:[],tiles:[]}})
    assert.equal(w.stats.fixed,0)
    load(w,1,[],final)
    assert.deepEqual(w.inspect('tower'),final)
    assert.equal(w.advance(1/60).awake,0)
    assert.deepEqual(standing(tower,final.state),[])
  }finally{w.dispose()}
})
test('physical strike coordinates and local repeat hits can actually initiate a tip',async()=>{
  const w=await simulation()
  try{
    w.apply({type:'scene',scene:{tiles,solids:[tower],viewer:tower.base}})
    for(let i=0;i<3&&w.inspect('tower')?.state.top!==0;i++){
      w.apply({type:'hit',site:tower,blow:{at:world(tower,[12,1,0]),mode:'direct',power:1,direction:[-1,0,0]}})
      for(let j=0;j<54;j++)w.advance(1/60)
    }
    const record=w.inspect(tower.id)!
    assert.equal(record.state.top,0)
    assert.ok(record.pieces[0].w[2]<0)
  }finally{w.dispose()}
})
test('split conserves occupied volume and linear momentum with inherited angular velocity',()=>{
  const bounds=whole(tower)
  const parts=split(tower,{id:1,site:tower.id,bounds,generation:0,mass:310},
    {p:[0,48,0],q:[0,0,0,1],w:[1,.2,-.4],v:[1,2,3]},[4,2,3],15,15)
  assert.ok(parts.length>1&&parts.length<=15)
  assert.ok(Math.abs(parts.reduce((a,p)=>a+volume(p.bounds),0)-volume(bounds))<.0001)
  for(const i of [0,1,2]){
    const v=parts.reduce((a,p)=>a+p.pose.v[i]*volume(p.bounds),0)/volume(bounds)
    assert.ok(Math.abs(v-(i+1))<.001)
  }
})

test('a broadside tower impact sheds hollow volume while retaining the frame mass',async()=>{
  const w=await simulation()
  try{
    for(const sign of [1,-1]){
      load(w,sign)
      let before=0,mass=0
      const result=run(w,(_f,i)=>{
        if(i===300){
          const body=w.inspect('tower')!.pieces[0]
          before=volume(body.bounds);mass=body.mass
        }
      })
      const pieces=w.inspect('tower')!.pieces
      const after=pieces.reduce((s,p)=>s+volume(p.bounds),0)
      assert.ok(after/before<.62,'tower settled as full hollow rooms')
      assert.ok(after/before>.1,'the building vanished')
      assert.ok(Math.abs(pieces.reduce((s,p)=>s+p.mass,0)-mass)<.001)
      assert.ok(pieces.some(p=>p.compacted))
      assert.ok(result.maxBodies<=144)
      assert.ok(pieces.every(p=>p.sleeping&&Number.isFinite(p.p[1])))
      w.reset()
    }
  }finally{w.dispose()}
})

test('a side impact folds against the actual contact plane even with only one body slot',()=>{
  const a=Math.SQRT1_2
  const pose:Pose={p:[0,12,0],q:[0,0,a,a],w:[0,0,1],v:[7,-3,1]}
  const full=whole(tower)
  for(const slots of [1,9,40]){
    const parts=fold(tower,full,pose,[42,0,3],[0,-1,0],35,slots)
    assert.equal(parts.length,slots)
    assert.ok(Math.abs(parts.reduce((sum,p)=>sum+p.share,0)-1)<1e-6)
    for(const part of parts){
      assert.equal(part.bounds.lo[0],full.lo[0])
      assert.ok(part.bounds.hi[0]<full.hi[0])
      assert.ok(Math.abs(part.pose.p[1]-(part.bounds.hi[0]-part.bounds.lo[0])*.5)<1e-6)
    }
    for(const i of [0,1,2]){
      const v=parts.reduce((sum,p)=>sum+p.pose.v[i]*p.share,0)
      assert.ok(Math.abs(v-pose.v[i])<1e-6)
    }
  }
  assert.deepEqual(fold(tower,full,pose,[42,0,3],[0,-1,0],1,12),[])
  assert.deepEqual(fold(tower,full,pose,[42,0,3],[1,0,0],35,12),[])
})


test('catching a neighbour part-way down crushes the contact band and preserves the rest of the moving facade',()=>{
  const a=Math.SQRT1_2
  const pose:Pose={p:[0,52,0],q:[0,0,a,a],w:[0,0,.42],v:[7,-8,1]}
  const full=whole(tower)
  for(const slots of [3,8,32]){
    const parts=foldContact(tower,full,pose,[8,40,3],[0,-1,0],21,slots,1,true)
    assert.ok(parts.length<=slots)
    const ends=parts.filter(p=>!p.compacted)
    assert.equal(ends.length,2)
    assert.ok(ends.every(p=>p.bounds.hi[1]<40||p.bounds.lo[1]>40))
    assert.ok(ends.reduce((sum,p)=>sum+p.share,0)>.45)
    assert.ok(parts.some(p=>p.compacted))
    assert.ok(Math.abs(parts.reduce((sum,p)=>sum+p.share,0)-1)<1e-6)
    for(const i of [0,1,2]){
      const v=parts.reduce((sum,p)=>sum+p.pose.v[i]*p.share,0)
      assert.ok(Math.abs(v-pose.v[i])<1e-6)
    }
  }
})


test('a wedged pile can sleep through contact jitter without locking a slowly tipping frame',()=>{
  const jitter={quiet:0},moving={quiet:0},turning={quiet:0}
  let resting=false
  for(let i=0;i<120;i++){
    const yaw=i*.00004
    const pose:Pose={p:[.004*Math.sin(i),4,0],q:[0,0,0,i%2?-1:1],v:[.16,0,0],w:[0,0,0]}
    resting=atRest(jitter,pose,5,.16,1/60)
    assert.ok(!atRest(moving,{...pose,p:[i*.001,4,0]},6,.06,1/60))
    assert.ok(!atRest(turning,{...pose,p:[0,4,0],q:[0,0,Math.sin(yaw),Math.cos(yaw)]},22,.106,1/60))
  }
  assert.ok(resting)
})

test('once a bay yields, gravity helps crush a frame lying on its side more than an equal sideways knock',()=>{
  const a=Math.SQRT1_2
  const pose:Pose={p:[0,12,0],q:[0,0,a,a],w:[0,0,0],v:[0,0,0]}
  const full=whole(tower)
  const down=fold(tower,full,pose,[0,0,0],[0,-1,0],8,10)
  const sideways=fold(tower,full,{...pose,p:[12,0,0],q:[0,0,0,1]},[0,0,0],[-1,0,0],8,10)
  const fraction=(parts:typeof down)=>parts.reduce((sum,p)=>sum+volume(p.bounds),0)/volume(full)
  assert.ok(fraction(down)<.55&&fraction(down)>.14)
  assert.ok(fraction(down)<fraction(sideways)*.8)
})

test('a hollow frame that rolls slowly onto its side fails under its own weight, an upright section holds',async()=>{
  const w=await simulation()
  try{
    const a=Math.SQRT1_2,bounds=whole(tower,4.16,19.94)
    const mass=volume(bounds)*materials.steel.density
    for(const side of [false,true]){
      const pose:Pose={p:[1200,4+(side?12:7.89)*.976,-2100],q:side?[0,0,a,a]:[0,0,0,1],v:[0,0,0],w:[0,0,0]}
      load(w,1,[],{site:tower,state:{top:0,damage:[]},pieces:[
        {id:1,site:'tower',bounds,generation:1,mass,...pose,sleeping:false}
      ]})
      run(w)
      const pile=w.inspect('tower')!.pieces
      assert.ok(Math.abs(pile.reduce((s,b)=>s+b.mass,0)-mass)<.001)
      if(side){
        assert.ok(pile.some(b=>b.compacted),'broadside section kept all of its hollow volume')
        assert.ok(pile.reduce((s,b)=>s+volume(b.bounds),0)<volume(bounds)*.7)
      }else assert.equal(pile.length,1)
      w.reset()
    }
  }finally{w.dispose()}
})

test('a wedged slab ignores alternating penetration corrections but stays live if it moves downhill',()=>{
  const slab={quiet:0},drifting={quiet:0}
  let slept=false
  for(let i=0;i<480;i++){
    const phi=.0038*Math.sin(i*.96)
    const pose:Pose={p:[0,3+.026*Math.sin(i*.56),0],q:[0,0,Math.sin(phi),Math.cos(phi)],v:[0,-.00043,0],w:[0,.00016,0]}
    slept||=atRest(slab,pose,8,.00171,1/60)
    assert.ok(!atRest(drifting,{...pose,p:[i*.00067,pose.p[1],0]},8,.041,1/60))
  }
  assert.ok(slept)
})
