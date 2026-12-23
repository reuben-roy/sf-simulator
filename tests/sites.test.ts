import {before, test} from 'node:test'
import assert from 'node:assert/strict'
import {survey,district} from '../tools/site-survey'
import {modelBuilding,nearbyBuildings} from '../src/buildings'
import {Batch} from '../src/geometry'
import {Pathways,type ShopDoor} from '../src/pathways'
import {type XY,distance,project,nearAsphalt} from '../src/terrain'
import {business,destinationQuery,localSites,searchDirectory} from '../src/directory'
import {shopTitle,walkToShop} from '../src/shop-access'
import {atCounter,diningStyle,foodAccess,kiosks} from '../src/food-fronts'
import {counterActions,dish} from '../src/neighborhood-counter'
import faces from '../src/food-doors.json'
import {fastTrip,listedPlace} from '../src/fast-travel'
import {staticDistrict,obstacle} from '../src/locomotion'
import {acrossWall} from '../src/pavement-talk'
import {execute,player,replay} from '../src/world'
import {morningRun} from '../src/morning'
import {stations,closeFuel} from '../src/fuel'
import {stationActions,rideAction,travelCost} from '../src/journey'
import {parkingFor} from '../src/lanes'
import {readmit} from '../src/bumpers'
import {activeBody} from '../src/lineup'
import {riding,exitVehicle} from '../src/driving'

const run=morningRun()
before(async()=>{await survey()})

test('typing the address opens the public entrance while preserving the street number as an option',()=>{
  const from:XY=[-2189,5433]
  for(const [address,name] of [['2275 San Jose Ave','Turo Cafe And Grill'],['2099 San Jose Ave','City Fuel']]){
    const matches=searchDirectory(address,from)
    assert.equal(matches[0].label,name)
    assert.ok(matches.find(e=>e.kind==='address'&&e.label===address))
    const dest=destinationQuery(address+', San Francisco, CA',from)!
    assert.equal(dest.code,matches[0].code)
    assert.equal(destinationQuery(name,from)?.code,dest.code)
  }
  assert.equal(destinationQuery('315 Seneca Ave',from)?.kind,'address')
  assert.equal(destinationQuery('La Taqueria',from)?.address,'2889 Mission St')
  assert.equal(destinationQuery('Restaurants',from),undefined)
})

test('every restaurant has a reachable front or a walk-up counter with its own sign and bill',()=>{
  const missing:string[]=[]
  const visited=new Set<string>()
  function check(codes:string[],door?:ShopDoor){
    if(!door){missing.push('no door '+codes.join());return}
    const area={...staticDistrict(door.p),roads:[]}
    const w=replay(run)
    for(const code of codes){
      assert.ok(!visited.has(code))
      visited.add(code)
      const site=business(code)!
      const pos=foodAccess(code)!
      const entered=atCounter(door,code)
      const report=site.label+' '+site.address+' '+pos
      assert.equal(shopTitle(entered),site.label)
      const p=project(listedPlace(site)!.xy)
      assert.ok(distance(pos,p)<.01)
      const from=obstacle(p,area)
      const front=obstacle(door.p,area)
      const wall=acrossWall(p,door.sill,area.houses)
      const path=walkToShop(p,entered,area,[])
      const miss=Math.abs((p[0]-door.p[0])*Math.cos(door.yaw)-(p[1]-door.p[1])*Math.sin(door.yaw))
      if(from||front||wall||!path||distance(door.p,p)>4.25||miss>.01)
        missing.push([report,from,front,wall,!!path,distance(door.p,p),miss].join(' / '))
      const act=counterActions(w,entered.slot,code)[0]
      assert.ok(act&&dish(entered.slot,0,code),report)
      const after=replay({...run,steps:[...run.steps,act.id]})
      assert.equal(player(after).cash,player(w).cash+(act.cost||0))
      assert.equal(player(after).visits['counter:'+code],1)
      assert.ok(after.log.at(-1)?.text.startsWith(site.label+' · '),report)
    }
  }
  for(const [x,z,,,,,,codes] of faces as [number,number,number,number,number,number,number,string[]][]){
    const b=nearbyBuildings(x,z,.5).find(b=>b[1]===x&&b[2]===z)
    const paths=new Pathways()
    if(b)modelBuilding(b,new Batch(),new Batch(),9,[],paths)
    check(codes,paths.shops.find(o=>o.tenants?.includes(codes[0])))
  }
  for(const k of kiosks)check(k.codes,k.door)
  assert.equal(missing.length,0,missing.slice(0,20).join('\n'))
  assert.deepEqual(visited,new Set(localSites([0,0],16000,'food').map(a=>a.code)))
  assert.throws(()=>execute(replay(run),'counter:9:0:'+stations[0].code))
})
test('restaurant signs and dishes agree when visiting different kitchens',()=>{
  const p:XY=[-2120,5469]
  for(const [q,meal] of [['Little Joes Pizza','margherita'],['La Taqueria','taco'],['Tartine Bakery','bun'],['Jim Georgie\'s Donut','donut'],['Super Duper Burgers','cheeseburger']] as const){
    const a=searchDirectory(q,p)[0]
    assert.ok(a?.code,q)
    const acts=counterActions(replay(run),diningStyle(a.code),a.code)
    assert.equal(dish(diningStyle(a.code),0,a.code),meal)
    assert.ok(acts[0].outcome.startsWith(a.label))
  }
})
test('gas pumps, signs and driveways respect both sides of divided streets',()=>{
  for(const a of stations){
    for(const obj of a.fixtures){
      for(const p of [[obj.x,obj.z] as XY,...obj.points])
        assert.ok(!nearAsphalt(...p,.38),a.site.address+' fixture overlaps a road')
    }
    for(let u=-a.half;u<=a.half;u+=.26)for(let v=0;v<a.drive-.15;v+=.29){
      assert.ok(!nearAsphalt(...a.at(u,v),0),a.site.address+' pavement overlaps a lane')
    }
  }
})

test('all fuel stops have collision-free arrivals, a safe exit and a working pump',()=>{
  const w=replay(run),body=activeBody(w.lead)
  const missing:string[]=[]
  for(const a of stations){
    const spot=listedPlace(a.site)!
    const t=fastTrip(w,spot,run.street)
    const bay=a.at(a.islands.at(-1)!-1.03,2.91)
    const roads=district(bay,145), parked=parkingFor(bay,roads)
    const area={...staticDistrict(bay),roads,parked}
    const yaw=a.yaw+Math.PI/2
    const walk=project(spot.xy)
    const car=riding('car',bay,yaw)
    const out=exitVehicle(car,area)
    const arrival=t?.arrival
    const atPump=arrival?.mode==='car'&&distance([arrival.x,arrival.z],bay)<.02
    const clear=readmit(bay,yaw,body,area)
    const after=readmit(a.at(a.islands.at(-1)!+.6,2.91),yaw,body,area)
    const accessible=out&&!obstacle(out,area)&&closeFuel(out,5.64)===a
    const stroll=!obstacle(walk,area)&&closeFuel(walk,5.64)===a
    if(!atPump||!clear||!after||!accessible||!stroll)missing.push([a.site.label,a.site.address,!!atPump,!!clear,!!after,!!accessible,stroll].join(' / '))
    const sale=stationActions(w,a.code).find(o=>o.cost===-10)
    assert.ok(sale)
    assert.ok(sale.outcome.startsWith(a.site.label))
  }
  assert.equal(missing.length,0,missing.join('\n'))
  assert.deepEqual(new Set(stations.map(a=>a.code)),new Set(localSites([0,0],16000,'gas').map(a=>a.code)))
})
test('prepaying gas covers future miles once, even across saves',()=>{
  const code=searchDirectory('City Fuel',[0,0])[0].code
  const w=replay(run)
  const cash=player(w).cash
  const paid='station:'+code+':5'
  execute(w,paid)
  assert.equal(player(w).marks.fuel,5)
  const first=rideAction(w,'car',6550)
  assert.equal(first.cost||0,0)
  execute(w,first.id)
  assert.equal(player(w).marks.fuel,3)
  const rest=travelCost(w,'car',16200)
  assert.equal(rest.units,2)
  assert.equal(rest.paid,3)
  const second=rideAction(w,'car',16200)
  const loaded=replay({...run,steps:[...run.steps,paid,first.id,second.id]})
  assert.equal(player(loaded).cash,cash-7)
  assert.equal(player(loaded).marks.fuel,0)
  assert.throws(()=>execute(w,'station:unknown:5'))
})
