import {test} from 'node:test'
import assert from 'node:assert/strict'
import saved from './fixtures/23rd.json'
import {simulation,type Simulation} from '../src/structures/world'
import {Ledger} from '../src/structures/ledger'
import {type V,type Snapshot,type Debris,type Blow,extent,volume,world,turn,plus} from '../src/structures/model'
import {buildLayout} from '../src/structures/lattice'
import {rayBox,oriented} from '../src/structures/rubble'

// This is the actual save after the ground-floor shot in the browser replay.
// The original section was still supported on 13 posts after four more hits.
const original=()=>structuredClone(saved) as unknown as Snapshot
function load(w:Simulation,record:Snapshot){
  const {site}=record
  const [x,height,z]=site.base
  w.apply({type:'scene',scene:{solids:[site],viewer:site.base,restore:[record],tiles:[{x,z,height,side:600,slopeX:0,slopeZ:0}]}})
}
function settle(w:Simulation,id=saved.site.id){
  for(let i=0;i<2400;i++){
    const f=w.advance(1/60)
    assert.ok(f.motion.every(Number.isFinite))
    if(!f.awake)return w.inspect(id)!
  }
  throw Error('Rubble still active after forty seconds')
}
function strike(w:Simulation,p:Debris,power=1,u=0){
  const at=plus(p.p,turn([u,0,-extent(p.bounds)[2]*.488],p.q))
  const blow:Blow={at,direction:turn([0,0,1],p.q),power,mode:'direct'}
  w.apply({type:'kick',id:p.id,blow})
  return at
}
function supported(){
  const record=original()
  const {site,state}=record
  state.bearings!.points=buildLayout(site).columns.map(c=>[c.x,c.z])
  return record
}
test('a direct rocket fractures the actual sleeping multi-storey 23rd Street remnant, with a local breach',async()=>{
  const w=await simulation()
  try{
    const from=original(),piece=from.pieces[0]
    load(w,from)
    const at=strike(w,piece)
    const output=w.advance(1/60)
    assert.ok(output.retired.includes(piece.id))
    const result=w.inspect(from.site.id)!
    assert.ok(result.pieces.length>=3)
    assert.ok(result.pieces.some(p=>p.mass>piece.mass*.48),'unstruck rear bays should stay together initially')
    assert.ok(Math.abs(piece.mass-result.pieces.reduce((n,p)=>n+p.mass,0))<.001)
    const fromFront=turn([0,0,1],piece.q)
    const plug=result.pieces.filter(p=>Number.isFinite(rayBox(oriented(p),at,fromFront,3)))
    assert.ok(plug.every(p=>p.mass<piece.mass*.2),'the impacted bay should separate')
    const next=settle(w)
    assert.ok(next.pieces.every(p=>p.sleeping))
    assert.ok(next.pieces.every(p=>p.id!==piece.id))
  }finally{w.dispose()}
})
test('a new hit after a save, unload and reload keeps breaking down large sections past generation three',async()=>{
  const w=await simulation()
  try{
    let record=supported()
    record.pieces[0].generation=3
    for(let i=0;i<4;i++){
      w.reset()
      load(w,structuredClone(record))
      const p=record.pieces.toSorted((a,b)=>b.mass-a.mass)[0]
      const before=volume(p.bounds)
      assert.ok(Math.max(...extent(p.bounds))>4)
      strike(w,p)
      const frame=w.advance(1/60)
      assert.ok(frame.retired.includes(p.id),'hit '+i+' must fracture '+p.id)
      record=settle(w)
      assert.ok(record.pieces.every(d=>d.id!==p.id&&volume(d.bounds)<before&&d.sleeping))
    }
  }finally{w.dispose()}
})
test('separated weak hits do not combine, repeated local hits do across a ledger round trip',async()=>{
  const w=await simulation()
  try{
    let record=supported()
    const shelf=new Ledger(),{site}=record
    const sites=new Map([[site.id,site]])
    const fire=(x:number)=>{
      w.reset();load(w,structuredClone(record))
      const p=record.pieces[0]
      strike(w,p,.36,x)
      for(let i=0;i<900;i++){
        const f=w.advance(1/60)
        shelf.accept(f,sites)
        if(!f.awake)break
      }
      record=structuredClone(shelf.records.get(site.id)!)
    }
    shelf.restore(structuredClone(record))
    for(const x of [-7,7,-7,7]){
      fire(x)
      assert.equal(record.pieces.length,1)
    }
    fire(-7)
    assert.ok(record.pieces.length>1)
  }finally{w.dispose()}
})
test('an intact post layout survives, individual exposed bearings are destructible and the floor falls when they fail',async()=>{
  const w=await simulation()
  try{
    const record=supported(),{site}=record
    load(w,record)
    const stable=settle(w),posts=stable.state.bearings!.points
    assert.equal(stable.pieces.length,1)
    const [x,z]=posts[0]
    const attack=([u,v]:number[])=>w.apply({type:'hit',site,blow:{at:world(site,[u,1.6,v]),direction:[0,0,1],power:1,mode:'direct'}})
    attack([x,z]);w.advance(1/60)
    const left=w.inspect(site.id)!.state.bearings?.points??[]
    assert.ok(left.length>0&&left.length<posts.length&&!left.some(([u,v])=>x===u&&v===z))
    for(const post of left)attack(post)
    const result=settle(w)
    assert.equal(result.state.bearings?.points.length??0,0)
    assert.ok(result.pieces.every(p=>p.sleeping))
    assert.ok(result.pieces.length>1||result.pieces[0].p[1]<stable.pieces[0].p[1]-2.5)
  }finally{w.dispose()}
})

// Each fragment belongs to its source parcel even when it comes to rest
// across the property line. The receiving parcel can fail independently.
function neighbour(record:Snapshot,id='next'):Snapshot{
  const {site}=record
  return {site:{...site,id,base:world(site,[32,0,0])},state:{top:0,damage:[]},pieces:[]}
}
function crossLot(w:Simulation,records:Snapshot[]){
  const [x,height,z]=records[0].site.base
  w.apply({type:'scene',scene:{solids:records.map(r=>r.site),viewer:[x,height,z],restore:records,
    tiles:[{x,z,height,side:600,slopeX:0,slopeZ:0}]}})
}
for(const own of [true,false])test('a falling section breaks posts on '+(own?'its own parcel':'a neighbouring parcel')+' after the shell is gone',async()=>{
  const w=await simulation()
  try{
    const record=supported(),{site}=record,from=neighbour(record)
    const [x,z]=record.state.bearings!.points[0]
    const piece=record.pieces[0]
    record.pieces=[]
    const source=own?record:from
    source.pieces=[{...piece,site:source.site.id,p:world(site,[x,10,z]),sleeping:false,
      mass:68,bounds:{lo:[-2,0,-2],hi:[2,3.8,2]}}]
    crossLot(w,[record,from])
    const left=settle(w).state.bearings?.points??[]
    assert.ok(left.length>0&&left.length<25&&!left.some(([u,v])=>x===u&&v===z))
  }finally{w.dispose()}
})
for(const own of [true,false])test('a falling section reactivates only the struck part of a pile on '+(own?'its parcel':'another parcel'),async()=>{
  const w=await simulation()
  try{
    const record=original(),{site}=record,from=neighbour(record)
    const piece=record.pieces[0]
    record.state={top:0,damage:[]}
    piece.p=world(site,[0,1.46,0])
    piece.bounds={lo:[-3,0,-3],hi:[3,3,3]}
    piece.mass=52
    const far={...piece,id:2,p:world(site,[10,1.46,0])}
    record.pieces.push(far)
    const source=own?record:from
    source.pieces.push({...piece,id:3,site:source.site.id,p:world(site,[0,12,0]),sleeping:false})
    crossLot(w,[record,from])
    const reactivated=new Set<number>()
    for(let i=0;i<600;i++){
      const frame=w.advance(1/60)
      for(const p of frame.spawned)reactivated.add(p.id)
      if(!frame.awake)break
    }
    assert.ok(reactivated.has(1),'impact should disturb the struck section')
    assert.ok(!reactivated.has(2),'the isolated section should stay asleep')
  }finally{w.dispose()}
})
test('a sleeping section resting on another building follows it down when that roof fails',async()=>{
  const w=await simulation()
  try{
    const record=original(),{site}=record,from=neighbour(record)
    const piece=record.pieces[0]
    record.state={top:site.size[1],damage:[]}
    record.pieces=[]
    from.pieces=[{...piece,site:from.site.id,p:world(site,[0,13.46,0]),
      mass:38,bounds:{lo:[-2.5,0,-2.5],hi:[2.5,3,2.5]}}]
    crossLot(w,[record,from])
    for(const column of buildLayout(site).columns)
      w.apply({type:'hit',site,blow:{at:world(site,[column.x,1,column.z]),direction:[0,0,1],power:1,mode:'direct'}})
    const result=settle(w)
    assert.equal(result.state.top,0)
    const rest=w.inspect(from.site.id)!
    assert.ok(rest.pieces.every(p=>p.sleeping&&p.p[1]<site.base[1]+12))
  }finally{w.dispose()}
})


test('a large high-generation remnant remains breakable even with a full parcel budget',async()=>{
  const w=await simulation()
  try{
    const record=supported(),piece=record.pieces[0],{site}=record
    piece.generation=6
    for(let i=0;i<75;i++)record.pieces.push({...piece,id:2+i,
      p:world(site,[32+i%10,.49,Math.floor(i/10)]),mass:.21,bounds:{lo:[0,0,0],hi:[.8,1,.8]}})
    load(w,record)
    strike(w,piece)
    const frame=w.advance(1/60)
    assert.ok(frame.retired.includes(piece.id))
    const active=w.inspect(site.id)!.pieces.filter(p=>p.id>76)
    assert.equal(active.length,2)
    assert.ok(active.every(p=>volume(p.bounds)<volume(piece.bounds)))
    assert.ok(Math.abs(active[0].mass+active[1].mass-piece.mass)<.001)
  }finally{w.dispose()}
})
test('unloading between support loss and the next worker tick cannot re-freeze suspended rubble',async()=>{
  const w=await simulation()
  try{
    const record=supported(),shelf=new Ledger(),{site}=record
    const sites=new Map([[site.id,site]])
    shelf.restore(structuredClone(record))
    load(w,structuredClone(record))
    for(const [x,z] of record.state.bearings!.points)
      w.apply({type:'hit',site,blow:{at:world(site,[x,1.5,z]),direction:[0,0,1],power:1,mode:'direct'}})
    shelf.accept(w.advance(0),sites)
    const saved=structuredClone(shelf.records.get(site.id)!)
    assert.equal(saved.state.bearings,undefined)
    assert.equal(saved.pieces[0].sleeping,false)
    w.reset()
    load(w,saved)
    const rest=settle(w)
    assert.ok(rest.pieces.length>1)
    assert.ok(rest.pieces.every(p=>p.sleeping))
  }finally{w.dispose()}
})
