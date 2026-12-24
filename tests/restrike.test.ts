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
