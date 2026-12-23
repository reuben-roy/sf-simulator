import assert from 'node:assert/strict'
import {before,test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {buildings,nearbyBuildings,modelBuilding} from '../src/buildings'
import {Batch} from '../src/geometry'
import {Pathways} from '../src/pathways'
import {type XY,project,distance,nearest,unproject} from '../src/terrain'
import {addressCount,unpackAddresses,searchDirectory,localSites} from '../src/directory'
import {destinations,place,roadside} from '../src/places'
import {address} from '../src/address'
import {validPosition} from '../src/journey'
import {staticDistrict,obstacle} from '../src/locomotion'
import {execute,here,replay,player,arrivals} from '../src/world'
import {morningRun} from '../src/morning'
import {mapPoint,listedPlace,travelOptions,fastTrip,positionOnMap} from '../src/fast-travel'

const start=morningRun()
const sf:XY=[-2189,5432.667]
before(async()=>{
  const textContent=gzipSync(readFileSync(new URL('../src/buildings.json',import.meta.url)),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
  const raw=gunzipSync(readFileSync(new URL('../art/addresses.bin',import.meta.url)))
  unpackAddresses(Uint8Array.from(raw).buffer)
})
test('a street name, a full address and an arbitrary point lead to public sidewalks',()=>{
  assert.ok(addressCount()>222000)
  const avenue=searchDirectory('Seneca',sf)[0]
  assert.equal(avenue.kind,'street')
  assert.equal(avenue.label,'Seneca Ave')
  assert.ok(distance(avenue.point,sf)<48)
  const known=searchDirectory('315 seneca',sf)[0]
  for(const text of ['315 Seneca Ave','315 Seneca Avenue, San Francisco, CA 94112','315 SENECA AVE., SF']){
    assert.deepEqual(searchDirectory(text,[400,-2112])[0],known)
  }
  assert.equal(known.zip,'94112')
  assert.equal(known.label,'315 Seneca Ave')
  assert.ok(distance(known.point,sf)<.4)
  const to=listedPlace(known)!
  assert.deepEqual(to.listing,known)
  const end=project(to.xy)
  assert.ok(distance(end,sf)<20)
  assert.equal(nearest(...end).road.name,known.street)
  const houses=new Pathways()
  for(const b of nearbyBuildings(...end,28))modelBuilding(b,new Batch(),new Batch(),5,[],houses)
  assert.ok(houses.entrances.some(d=>d.number===315&&distance(d.p,end)<9))
  for(const dest of [to,listedPlace(avenue)!,mapPoint(unproject(...sf))!]){
    assert.ok(dest)
    assert.ok(distance(address(dest.key).at,project(dest.xy))<.002)
    assert.ok(!obstacle(project(dest.xy),staticDistrict(end)))
  }
  assert.equal(mapPoint([-122.53,37.735]),undefined)
  assert.throws(()=>place(roadside(end)+'~b~made-up'))
})

test('nearby businesses are ranked by distance and can be restored from a pin',()=>{
  for(const [term,category,minimum] of [['Restaurants','food',3000],['Gas stations','gas',70]] as const){
    assert.ok(localSites([0,0],16000,category).length>=minimum)
    const entries=searchDirectory(term,sf)
    assert.ok(entries.length>=10)
    for(const [i,entry] of entries.entries()){
      assert.equal(entry.kind,category)
      if(i>0)assert.ok(distance(entry.point,sf)>=distance(entries[i-1].point,sf))
      const pin=listedPlace(entry)
      assert.ok(pin,entry.label)
      assert.equal(place(pin.key).name,entry.label)
      assert.equal(pin.listing?.address,entry.address)
    }
  }
  assert.equal(searchDirectory('turo cafe',sf)[0].address,'2275 San Jose Ave')
  assert.equal(searchDirectory('city fuel',sf)[0].address,'2099 San Jose Ave')
})
test('a pause position follows the player between stops, including within a street corner',()=>{
  const w=replay(start)
  const s=start.street!
  const pos={...s,x:s.x+7.419,z:s.z+2.117}
  assert.equal(positionOnMap(w,pos).key,'current')
  assert.ok(distance(project(positionOnMap(w,pos).xy),[pos.x,pos.z])<.001)
  assert.equal(positionOnMap(w,{...pos,step:45}).key,'powell')
  const site=listedPlace(searchDirectory('315 Seneca Ave',sf)[0])!
  const near=project(site.xy)
  const walk={...s,mode:'foot' as const,x:near[0]+77,z:near[1]-36}
  const options=travelOptions(w,site,walk)
  assert.ok(options[0].minutes<10)
  assert.ok(arrivals(w,site)[0].minutes>100)
  for(const option of options){
    assert.equal(option.id.split(':')[3],roadside([walk.x,walk.z]))
    assert.ok(option.id.length<=180)
    const after=replay({...start,steps:[...start.steps,option.id]})
    assert.equal(after.now,w.now+option.minutes)
    assert.equal(player(after).cash,player(w).cash+(option.cost||0))
    assert.equal(here(after).key,site.key)
  }
  assert.throws(()=>execute(w,options[0].id.split(':').slice(0,3).join(':')+':ferry'))
  assert.ok(travelOptions(w,here(w),walk).length)
})

test('the opening drive can reach the full directory of story destinations, then replay each trip exactly once',()=>{
  const places=[...destinations(29),...['315 Seneca Ave','Seneca Ave','City Fuel','Turo Cafe'].map(q=>listedPlace(searchDirectory(q,sf)[0])!)]
  let count=0
  for(const target of places){
    const w=replay(start)
    if(target.key==='powell')continue
    const old={...start.street!,metre:1146}
    const t=fastTrip(w,target,old)
    assert.ok(t?.arrival,target.name)
    assert.equal(t.mode,'car')
    assert.ok(t.line!.length>1)
    const before=player(w).cash
    execute(w,t.action.id)
    assert.equal(here(w).key,target.key)
    assert.equal(player(w).cash,before+(t.action.cost||0))
    assert.ok(validPosition(t.arrival,w))
    assert.equal(t.arrival.metre,0)
    assert.ok(distance([t.arrival.x,t.arrival.z],address(target.key).at)<27)
    assert.equal(replay({...start,steps:[...start.steps,t.action.id]}).now,w.now)
    assert.equal(fastTrip(w,target,t.arrival),undefined,target.name)
    count++
  }
  assert.ok(count>=34)
  console.log('Replayed',count,'trips including an address, street, restaurant and fuel stop')
})
