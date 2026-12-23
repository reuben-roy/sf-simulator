import {before,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {Ray,Vector3} from 'three'
import {buildings,collides,nearbyBuildings,modelBuilding} from '../src/buildings'
import {Pathways} from '../src/pathways'
import {Batch} from '../src/geometry'
import {streetShop,privateDoor,walkToShop,nearbyMeal,pickWindow,shopName,venueEntries} from '../src/shop-access'
import {staticDistrict,obstacle} from '../src/locomotion'
import {acrossWall} from '../src/pavement-talk'
import {distance,type XY} from '../src/terrain'
import {offset} from '../src/driving'
import {counterActions,dish,hasMenu} from '../src/neighborhood-counter'
import {harknessRun} from '../src/morning'
import {execute,player,replay,fresh,disabled,here} from '../src/world'
import {validPosition} from '../src/journey'

before(async()=>{
  const data=readFileSync(new URL('../src/buildings.json',import.meta.url))
  const textContent=gzipSync(data,{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
})
test('the Harkness corner leads from private number 1343 to a reachable diner with a clickable shop window',()=>{
  const run=harknessRun()
  const {x,z,yaw,parked}=run.street!
  const start:XY=[x,z]
  const w=replay(run)
  assert.equal(w.lead,31)
  assert.ok(validPosition(run.street,w))
  assert.deepEqual([w.now,player(w).cash,player(w).energy,player(w).fullness],[545,1692,71,62])
  assert.equal(parked?.mode,'bike')
  const area={...staticDistrict(start),roads:[]}
  const paths=new Pathways()
  for(const b of nearbyBuildings(x,z,51))modelBuilding(b,new Batch(),new Batch(),7,[],paths)
  const home=privateDoor(start,yaw,paths.entrances,area.houses)
  assert.equal(home?.number,1343)
  const viable=paths.shops.filter(d=>!collides(area.houses,...d.p)&&!collides(area.houses,...d.sill))
  const cafe=nearbyMeal(start,viable)!
  assert.equal(shopName(cafe.slot),'The Daily Plate')
  assert.equal(cafe.slot,45)
  assert.ok(distance(start,cafe.p)<10)
  const a=walkToShop(start,cafe,area,[],undefined,undefined,{p:parked!.p,angle:parked!.yaw,width:.332,length:.933,reason:'Bicycle'})
  assert.ok(a)
  let last=start
  for(const p of [...a.path,a.p]){
    assert.ok(!acrossWall(last,p,area.houses))
    assert.ok(!obstacle(p,area))
    last=p
  }
  const aim=Math.atan2(cafe.center[0]-x,cafe.center[1]-z)
  const ray=new Ray(new Vector3(x,cafe.height+1.41,z),new Vector3(Math.sin(aim),0,Math.cos(aim)))
  assert.equal(pickWindow(ray,viable,start,area.houses),cafe)
  assert.equal(streetShop(a.p,aim,viable,area.houses),cafe)
  assert.equal(pickWindow(ray,viable,offset(cafe.sill,cafe.yaw,-2,0),area.houses),undefined)
  execute(w,'counter:45:0')
  assert.equal(w.now,565);assert.equal(player(w).cash,1683)
  assert.ok(player(w).fullness>90)
  assert.equal(here(w).key,run.street!.place)
  assert.deepEqual(replay({...run,steps:[...run.steps,'counter:45:0']}),w)
})
test('named venues offer a usable entrance facing each sidewalk',()=>{
  assert.ok(venueEntries.some(e=>e.venue.id==='mina'))
  for(const d of venueEntries){
    const district={...staticDistrict(d.p),roads:[]}
    const from=offset(d.sill,d.yaw,2.65,0)
    assert.ok(!obstacle(from,district),d.venue.id+' start')
    assert.equal(streetShop(from,d.yaw+Math.PI,venueEntries,district.houses),d,d.venue.id)
    const approach=walkToShop(from,d,district,[])
    assert.ok(approach&&!obstacle(approach.p,district),d.venue.id)
  }
})

test('all 48 storefronts publish replayable choices for their own counter',()=>{
  const names=new Set<string>()
  for(let slot=0;slot<48;slot++){
    names.add(shopName(slot))
    const options=counterActions(fresh(31),slot)
    assert.ok(options.length>=2)
    assert.equal(hasMenu(slot),options.some((_,i)=>dish(slot,i)))
    for(const option of options){
      const w=fresh(31),cash=player(w).cash,start=w.now
      assert.equal(disabled(w,option),'')
      execute(w,option.id)
      assert.equal(player(w).cash,cash+(option.cost??0))
      assert.equal(w.now-start,option.minutes)
      assert.equal(player(w).visits['counter:'+slot],1)
      assert.ok(w.log.at(-1)?.text.includes(shopName(slot)))
      assert.deepEqual(replay({first:31,steps:[option.id]}),w)
    }
  }
  assert.equal(names.size,48)
})
test('invalid orders, repeat souvenirs and insufficient cash do not consume time or alter the bag',()=>{
  const w=fresh(19)
  player(w).cash=2
  for(const id of ['counter:48:0','counter:-1:0','counter:45:8','counter:45:0','counter:0.1:1','counter:9:1:2']){
    const old=structuredClone(w)
    assert.throws(()=>execute(w,id))
    assert.deepEqual(w,old)
  }
  player(w).cash=12
  execute(w,'counter:0:1')
  const paid=structuredClone(w)
  assert.throws(()=>execute(w,'counter:0:1'))
  assert.deepEqual(paid,w)
})
