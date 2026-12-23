import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseMotorpool} from '../src/motorpool'
import {models,bodies,residentBody,streetColor,streetModel,activeBody,driverOffset} from '../src/lineup'
import {seeded} from '../src/terrain'
import {people} from '../src/people'
import {interiorStyle} from '../src/instruments'

const payload=gunzipSync(readFileSync('art/motorpool.bin'))
const file=Uint8Array.from(payload).buffer
test('each licensed body has its own complete close and distance meshes and four wheel centres',()=>{
  const stock=parseMotorpool(file)
  assert.equal(stock.size,13)
  const fingerprints=new Set()
  for(const [name,s] of stock){
    const count=s.position.length/3
    fingerprints.add([count,s.near.length,s.far.length].join('/'))
    assert.ok(count>300&&count<65536,name)
    assert.equal(s.uv.length,count*2)
    assert.equal(s.normals.length,count*4)
    assert.equal(s.data.length,count*4)
    assert.ok(s.near.length>s.far.length)
    for(const indices of [s.near,s.far]){
      assert.equal(indices.length%3,0)
      assert.ok(indices.every(k=>k<count),name)
    }
    assert.ok(s.windows>0&&s.windows<s.near.length)
    assert.equal(s.hubs.length,16)
    const spec=bodies[name]
    for(let i=0;i<4;i++){
      const [x,y,z,r]=s.hubs.slice(i*4,i*4+4)
      assert.ok(Math.abs(x)<spec.width/2+.061&&y>0&&r>.21&&r<.63,name)
      assert.ok(Math.abs((i<2?spec.front:spec.rear)-z)<.026,name)
    }
  }
  assert.equal(fingerprints.size,stock.size)
  assert.throws(()=>parseMotorpool(file.slice(0,-20)),/Truncated/)
})
test('traffic and residents both vary by model, with stable color and camera geometry',()=>{
  const rand=seeded(9267)
  const seen=new Set()
  for(let i=0;i<1500;i++){
    const seed=rand(),body=streetModel(seed,true)
    seen.add(body)
    assert.equal(streetColor(body,seed),streetColor(streetModel(seed,true),seed))
    assert.equal(activeBody(18,{p:[0,0],seed,series:body,angle:0}),body)
  }
  assert.deepEqual(seen,new Set(models))
  const all=people.map(o=>residentBody(o.id))
  assert.ok(new Set(all).size>=10)
  assert.equal(new Set(all.map(interiorStyle)).size,4)
  for(const body of all){
    const [x,y,z]=driverOffset(body)
    const car=bodies[body]
    assert.ok(Math.abs(x)<car.width/2&&y+1.23<car.height+.08&&Math.abs(z)<car.length/2,body)
  }
})
