import assert from 'node:assert/strict'
import {before,test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {buildings, type Collider} from '../src/buildings'
import {fronts} from '../src/fronts'
import {meetingLane} from '../src/encounters'
import {address} from '../src/explore'
import {staticDistrict,obstacle} from '../src/locomotion'
import {parkingFor} from '../src/lanes'
import {distance,nearest,streets,type XY} from '../src/terrain'
import {acrossWall,sidewalkGroup} from '../src/pavement-talk'

before(async()=>{
  const textContent=gzipSync(readFileSync(new URL('../src/buildings.json',import.meta.url)),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
})

test('a thin corner cuts off speech in both directions',()=>{
  const houses:Collider[]=[{x:0,z:0,r:1.5,points:[[-1,-1],[1,-1],[1,1],[-1,1]]}]
  assert.ok(acrossWall([0,2],[2,-.014],houses))
  assert.ok(acrossWall([2,-.014],[0,2],houses))
  assert.equal(acrossWall([0,2],[2,.014],houses),false)
  assert.equal(acrossWall([-2,1.1],[2,1.1],houses),false)
  assert.equal(acrossWall([.4,0],[.8,0],[]),false)
})
test('every named storefront can place three callers in sight, off the road, apart and clear of the door',()=>{
  const missing:string[]=[]
  for(const f of fronts){
    const {at}=address(f.id)
    const district=staticDistrict(at)
    const roads=streets().filter(r=>nearest(...at,[r]).dist<150)
    district.parked=parkingFor(at,roads)
    const lane=meetingLane(at)
    const next=sidewalkGroup(at,district,f)
    const points:XY[]=[]
    for(let i=0;i<3;i++){
      const p=next(i,f.center)
      if(!p){missing.push(f.id+' '+(i+1));continue}
      assert.ok(!acrossWall(p,at,district.houses))
      assert.ok(!obstacle(p,district))
      assert.ok(!lane(p))
      assert.ok(distance(p,f.door)>1.87)
      assert.ok(points.every(v=>distance(v,p)>1.26))
      points.push(p)
    }
  }
  assert.deepEqual(missing,[])
})
