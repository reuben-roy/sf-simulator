import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { buildings } from '../src/buildings'
import { legalRoadPosition, type District } from '../src/driving'
import { address } from '../src/explore'
import { parkingFor } from '../src/lanes'
import { staticDistrict } from '../src/locomotion'
import { ahead, directions } from '../src/navigation'
import { people } from '../src/people'
import { destinations, work, place } from '../src/places'
import { distance, nearest, streets, type XY } from '../src/terrain'
import { commute, depart } from './traffic-run'
import { rideAction, travelCost, validPosition } from '../src/journey'
import { stations, cableFare, cablePosition, lineTime } from '../src/rail'
import { cableTrips, execute, fresh, here, player, replay } from '../src/world'

before(async () => {
  const textContent=gzipSync(readFileSync(new URL('../src/buildings.json',import.meta.url)),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings()}finally{Reflect.deleteProperty(globalThis,'document')}
})
const areas=new Map<string,District>()
function vicinity(point:XY){
  const x=Math.round(point[0]/120)*120,z=Math.round(point[1]/120)*120
  const key=x+','+z,cached=areas.get(key)
  if(cached)return cached
  const roads=streets().filter(r=>Math.abs(r.a[0]-x)<r.len+194&&Math.abs(r.a[1]-z)<r.len+194&&nearest(x,z,[r]).dist<194)
  const district={...staticDistrict([x,z]),roads,parked:parkingFor([x,z],roads)}
  areas.set(key,district)
  return district
}

test('every home has a clear car route and stopping point',()=>{
  const errors:string[]=[]
  let km=0,count=0,samples=0,lastWalk=0
  const all=process.env.DRIVE_ALL==='1'
  for(const person of people){
    const {car}=depart(person.id)
    const to=all?destinations(person.id).slice(1):[work(person.id)]
    for(const dest of to){
      const end=address(dest.key).at,route=directions(car.p,end,car.yaw)
      const label=person.name+' to '+dest.name
      count++
      if(!route){errors.push(label+' has no route');continue}
      assert.ok(distance(route.finish,end)<=route.lastWalk+.01)
      if(route.lastWalk>22)lastWalk++
      km+=route.length/1000
      const steps=Math.ceil(route.length/(all?1.16:.57))
      for(let i=0;i<=steps;i++){
        route.progress=route.length*i/Math.max(1,steps)
        while(route.position<route.line.length-2&&route.marks[route.position+1]<route.progress)route.position++
        const {p,yaw}=ahead(route,0)
        const reason=legalRoadPosition(p,yaw,car.mode,vicinity(p))
        samples++
        if(reason){
          errors.push(label+' at '+Math.round(route.progress)+' m / '+reason+' / '+nearest(...p).road.name)
          break
        }
      }
    }
  }
  console.log({trips:count,km:Math.round(km),samples,lastWalk})
  assert.deepEqual(errors,[])
})
test('real commuters yield, turn and stop without collisions in moving traffic',()=>{
  const all=process.env.TRAFFIC_ALL==='1'
  const scenarios: [number,number,boolean][] = all?[[.075,1.2,false],[.085,2.4,true],[.05,1.8,false]]:[[.075,1.2,false]]
  const failures:ReturnType<typeof commute>[]=[]
  let pass=0,km=0,worst=0
  for(const [dt,start,rain] of scenarios){
    for(const id of all?people.map(p=>p.id):[9,10,19,28]){
      const r=commute(id,rain,dt,start)
      km+=r.distance/1000
      if(!r.reached||r.violation||r.length-r.distance>.04)failures.push(r)
      else pass++
      worst=Math.max(worst,r.worst)
    }
  }
  console.log({drives:pass,km:Math.round(km),longestWait:worst})
  assert.deepEqual(failures,[])
})
test('short trips accumulate cost and cannot erase debt by saving or changing vehicles',()=>{
  const w=fresh(19)
  const total=travelCost(w,'car',5440)
  const cash=player(w).cash
  const moves=['road:car:917:-','road:bike:1555:-','road:car:4523:w19']
  moves.forEach(token=>execute(w,token))
  assert.equal(cash-player(w).cash,total.units)
  assert.equal(player(w).marks.cycled,1555)
  assert.equal(player(w).marks.driven,5440)
  assert.equal(here(w).key,'w19')
  const saved=replay({first:19,steps:moves})
  assert.deepEqual(saved,w)
  const dest=rideAction(w,'bike',800,'h19',158)
  assert.equal(dest.minutes,Math.round(800/219)+2)
  assert.throws(()=>execute(w,'road:car:-5:w19'))
  assert.throws(()=>execute(w,'road:car:4:h10'))
  assert.equal(validPosition({mode:'car'},w),false)
  const before=player(w).debt
  const cost=travelCost(w,'car',80000)
  const owes=cost.units-player(w).cash
  execute(w,'road:car:80000:-')
  assert.equal(player(w).cash,0)
  assert.equal(player(w).debt,before+owes)
})
test('California Street service runs in both directions, pays once and restores at the selected stop',()=>{
  const w=fresh(3)
  assert.equal(cableTrips(w).length,0)
  assert.throws(()=>execute(w,'cable:drumm'))
  const steps=['travel:powell:bus']
  execute(w,steps[0])
  const pay=player(w).cash,now=w.now
  assert.equal(cableTrips(w).length,stations.length-1)
  for(const key of ['drumm','vanNess']){
    const token='cable:'+key
    steps.push(token)
    execute(w,token)
    assert.equal(here(w),place(key))
  }
  assert.equal(player(w).cash,pay-2*cableFare)
  assert.equal(w.now-now,lineTime(stations[2],stations[5])+lineTime(stations[5],stations[0]))
  assert.deepEqual(replay({first:3,steps}),w)
  for(const s of stations){
    const at=address(s.key).at
    assert.ok(distance(at,cablePosition(s.x,1).p)<12,s.name)
    assert.ok(distance(at,cablePosition(s.x,-1).p)<12,s.name)
  }
})

test('a right turn from narrow Langton crosses the full width of Harrison', () => {
  const { car } = depart(5)
  const trip = directions(car.p, address('bread').at, car.yaw)!
  const turn = trip.turns.find(t => t.street === 'Harrison St')!
  const area = vicinity(ahead(trip, turn.metre).p)
  for (let step = 0; step < 200; step++) {
    const { p, yaw } = ahead(trip, turn.metre + step / 20)
    assert.equal(legalRoadPosition(p, yaw, 'car', area), '', 'turn at ' + step / 20 + ' m')
  }
  // Route guidance stays in the alley. Manual driving can climb this curb.
  const { p, yaw } = ahead(trip, turn.metre - 64)
  const outside: XY = [p[0] - Math.cos(yaw) * 1.45, p[1] + Math.sin(yaw) * 1.45]
  assert.equal(legalRoadPosition(outside, yaw, 'car', vicinity(outside)), 'Curb')
})
