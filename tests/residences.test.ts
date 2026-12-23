import {test,before} from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {buildings,modelBuilding,nearbyBuildings,type Collider} from '../src/buildings'
import {address} from '../src/explore'
import {fronts} from '../src/fronts'
import {Batch} from '../src/geometry'
import {obstacle} from '../src/locomotion'
import {Pathways,apronHeight,onStep,plateNumber} from '../src/pathways'
import {stairPlan} from '../src/stoops'
import {findDoorway,acrossWall,homeWalk} from '../src/pavement-talk'
import {people} from '../src/people'
import {distance,nearest,streets,type XY} from '../src/terrain'
import {base,fresh} from '../src/world'
import {creekBlocks} from '../src/mission-bay'

before(async()=>{
  const textContent=gzipSync(readFileSync(new URL('../src/buildings.json',import.meta.url)),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
})

test('every home in a building has a clear front door on its side of the street',()=>{
  const plates=Array.from({length:64},(_,i)=>plateNumber(i))
  assert.equal(new Set(plates).size,64)
  let total=0
  let nico:XY|undefined
  for(const {id,name} of [...people,{id:43,name:'Room in the Richmond'}]){
    if([18,19].includes(id))continue
    const key=id===43?'room':base(fresh(id)).key
    const {at,road,side}=address(key)
    const paths=new Pathways()
    const walls=new Batch(),solid=new Batch(),houses:Collider[]=[]
    for(const b of nearbyBuildings(...at,104))modelBuilding(b,walls,solid,Math.hypot(at[0]-b[1],at[1]-b[2]),houses,paths)
    const home=findDoorway(at,paths.entrances,houses,id)
    const door=id===13?fronts.find(f=>f.id==='mina')!.door:home?.p
    assert.ok(door,name)
    if(id!==13){
      assert.ok(home&&plates.includes(home.number),name)
      assert.equal(!!home.stairs,paths.stairs.some(s=>distance([s.x,s.z],home.sill)<.01),name)
      if(home.resident)assert.equal(home.resident,id===35?34:id)
    }
    assert.ok(distance(door,at)<22,name)
    assert.equal(Math.sign((door[1]-road.a[1])*road.dx-(door[0]-road.a[0])*road.dz),side,name)
    assert.ok(!obstacle(door,{houses,parked:[]}),name)
    assert.ok(!acrossWall(at,door,houses),name)
    if(id===34)nico=door
    if(id===35)assert.deepEqual(door,nico)
    total++
  }
  assert.equal(total,41)
})

test('treads fit under the lintel and the eyes climb with the landing',()=>{
  for(const gap of [1,2,3.8,4.18,4.33,5.9,8.58,16])
    for(let i=0;i<8;i++)for(let cm=236;cm<412;cm+=6){
      const {run,count,door,tread,threshold}=stairPlan(37.71,37.71+cm/100,gap,i)
      assert.ok(run<=Math.max(0,gap-2.47)+1e-6)
      assert.ok(threshold+door<37.71+cm/100)
      if(!count)continue
      const stair={x:0,z:0,dx:1,dz:0,half:.64,run,deck:threshold,grade:37.71,count,tread}
      let before=37.71
      for(let step=0;step<=80;step++){
        const z=-(1-step/80)*(run+.08)
        const height=onStep([stair],0,z,37.71)
        assert.ok(height>=before)
        assert.equal(onStep([stair],.821,z,37.71),37.71)
        before=height
      }
      assert.equal(before,threshold+.021)
    }
  for(let i=0;i<90;i++){
    const rise=apronHeight(i/10)-apronHeight((i+1)/10)
    assert.ok(rise>=0&&rise<.014)
  }
})

test('a tap on a home reaches the foot of the stairs around a visitor and a tree',()=>{
  const door={p:[0,.58] as XY,sill:[0,0] as XY,number:124,yaw:0,height:1.9,stairs:5}
  const from:XY=[0,15],meet:XY=[0,6],tree:XY=[.39,9]
  const ways=homeWalk(from,door,{houses:[],parked:[],trunks:[tree]},[meet],undefined,meet)
  assert.ok(ways.length>1)
  assert.ok(Math.abs(ways.at(-1)![0])<.01)
  assert.ok(ways.at(-1)![1]>2.1)
  let current=from
  for(const p of ways){
    for(let j=0;j<187;j++){
      const at:XY=[current[0]+(p[0]-current[0])*j/187,current[1]+(p[1]-current[1])*j/187]
      assert.ok(distance(at,meet)>1.1)
      assert.ok(distance(at,tree)>.318)
    }
    current=p
  }
  assert.equal(findDoorway([0,-2],[door],[]),undefined)
})

test('the new Mission Bay apartments stay out of the travel lanes',()=>{
  const roads=streets().filter(r=>nearest(2550,-190,[r]).dist<245)
  for(const lot of creekBlocks){
    const houses:Collider[]=[]
    modelBuilding(lot,new Batch(),new Batch(),0,houses)
    const {points}=houses[0]
    for(const [i,a] of points.entries()){
      const b=points[(i+1)%points.length]
      for(let step=0;step<=8;step++){
        const x=a[0]+(b[0]-a[0])*step/8,z=a[1]+(b[1]-a[1])*step/8
        const r=nearest(x,z,roads)
        assert.ok(r.dist>r.road.width+.932,[r.road.name,x,z,r.dist,r.road.width].join(' '))
      }
    }
  }
})

test('the front steps, shops and planter beds receive a colour on every triangle',()=>{
  class Inspector extends Batch{
    override put(p:[number,number,number],c:number,u=0,v=0){
      if(!Number.isInteger(c)||c<0||c>0xffffff)assert.fail('Unpainted face at '+p)
      if(!Number.isFinite(p[0]+p[1]+p[2]+u+v))assert.fail('Invalid face at '+p)
    }
  }
  const probe=new Inspector()
  for(const {id} of people){
    const {at}=address(base(fresh(id)).key)
    for(const lot of nearbyBuildings(...at,60))modelBuilding(lot,probe,probe,8,[],new Pathways())
  }
})
