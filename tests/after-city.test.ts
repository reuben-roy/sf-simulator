import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Incidents} from '../src/structures/city'
import {Ledger} from '../src/structures/ledger'
import {firstDrop} from '../src/structures/access'
import {routeAround} from '../src/structures/detours'
import {bypass,dispatchTo} from '../src/structures/response-paths'
import {type Snapshot,type Site,siteID,whole} from '../src/structures/model'
import {atHome,atWork,execute,fresh,here,opportunities,player,relief,replay,type World,type Act} from '../src/world'
import {stations} from '../src/fuel'
import {listedPlace} from '../src/fast-travel'
import {stationActions} from '../src/journey'
import {counterActions} from '../src/neighborhood-counter'
import {diningStyle} from '../src/food-fronts'
import {business} from '../src/directory'
import {place,roadside} from '../src/places'
import {direction,lane} from '../src/lanes'
import {along,distance,ground,streets,type XY} from '../src/terrain'
import {directions} from '../src/navigation'
import {collides} from '../src/buildings'
import {drive,riding,offset,type District} from '../src/driving'
import {overlaps} from '../src/clearance'

test('only the stunt opening gets a drop point and extra roads in the offline edition',()=>{
  const drop=(query:string,edition='12-aftershock')=>firstDrop(new URLSearchParams(query),edition)
  assert.equal(drop(''),'yard')
  assert.equal(drop('','13-crossfire'),'second')
  assert.equal(drop('start=yard','13-crossfire'),'yard')
  assert.equal(drop('scene=breakaway&start=second',''),'second')
  assert.equal(drop('','11-breakaway'),'roof')
  assert.equal(drop('',''),undefined)
  assert.equal(drop('scene=breakaway'),'roof')
  assert.equal(drop('scene=breakaway&start=23rd',''),'23rd')
  assert.equal(drop('start=crossing'),'crossing')
  for(const query of ['scene=life','as=Denise','continue','choose','view=map','to=279+Seneca+Ave','city=aftermath','scene=sunbreak']){
    assert.equal(drop(query),undefined,query)
    assert.equal(drop(query,'11-breakaway'),undefined,query)
    assert.equal(drop(query,'13-crossfire'),undefined,query)
  }
})

function damaged(x:number,z:number,kind:Site['kind']='building'):Snapshot{
  const site:Site={id:siteID(kind,x,z),kind,base:[x,ground(x,z),z],size:[12,10,12],yaw:0,material:'masonry'}
  return {site,state:{top:0,damage:[]},pieces:[]}
}
function after(...records:Snapshot[]){
  const ledger=new Ledger()
  for(const record of records)ledger.restore(record)
  return new Incidents(ledger)
}
const check=(city:Incidents,w:World,a:Act)=>city.blocks(a,here(w),atHome(w),atWork(w))
test('a damaged address closes every matching lease and leaves unrelated homes open',()=>{
  const city=after(damaged(-3849,-1465),damaged(855,-2488))
  for(const key of ['mina','w2','w7','hotel','h15','w33'])assert.ok(city.has(place(key)),key)
  for(const key of ['h2','w1','h1','h7','cafe'])assert.ok(!city.has(place(key)),key)
  const home=fresh(15)
  assert.ok(check(city,home,opportunities(home).find(a=>a.id==='eight')!).includes('Home evacuated'))
  const bed=relief(home)[0],cash=player(home).cash
  assert.equal(check(city,home,bed),'')
  execute(home,bed.id)
  assert.equal(player(home).cash,cash)
  assert.equal(home.now%1440,450)
  assert.deepEqual(home,replay({first:15,steps:[bed.id]}))
  for(const id of [2,7,33]){
    const shift='travel:w'+id+':bus',w=fresh(id)
    execute(w,shift)
    assert.ok(atWork(w))
    assert.match(check(city,w,opportunities(w).find(a=>a.id==='job0')!),/Shift canceled/)
    const money=player(w).cash,act=relief(w)[0]
    assert.equal(check(city,w,act),'')
    execute(w,act.id)
    assert.equal(player(w).cash,money+54)
    assert.ok(relief(w)[0].reason)
    assert.deepEqual(w,replay({first:id,steps:[shift,act.id]}))
  }
})
test('the affected counter and the affected pumps close independently of the resident’s current location',()=>{
  const s=stations[0],w=fresh(6),code='67abd68fe6'
  const city=after(damaged(78,-3148),damaged(s.x,s.z,'fuel'))
  assert.ok(city.has(listedPlace(business(code)!)!))
  assert.ok(city.has(listedPlace(business(s.code)!)!))
  const menu=counterActions(w,diningStyle(code),code)
  assert.ok(menu.length)
  for(const a of menu)assert.match(check(city,w,a),/Counter closed/)
  for(const a of stationActions(w,s.code))assert.match(check(city,w,a),/Station closed/)
  for(const a of stationActions(w,stations[1].code))assert.equal(check(city,w,a),'')
  assert.ok(!city.has(listedPlace(business(stations[1].code)!)!))
})
const road=streets().find(r=>r.name==='23rd St'&&r.len>90&&r.len<180)!
const street=direction(road,1),mid=road.len*.5
function blocked(){
  const [x,z]=lane(street,mid)
  const record=damaged(...along(road,mid,road.width+12))
  record.pieces=[{id:1,site:record.site.id,sleeping:true,bounds:whole({...record.site,size:[4,3,4]}),
    p:[x,ground(x,z)+1.5,z],mass:28,q:[0,0,0,1],v:[0,0,0],w:[0,0,0],generation:2}]
  return after(record)
}
test('a settled chunk cuts the driven lane without blocking trips that end before it',()=>{
  const start=lane(street,18),end=lane(street,road.len-18)
  const direct=directions(start,end)!
  const city=blocked()
  assert.ok(city.routes.blocks(street))
  assert.ok(!city.routes.blocks(street,10,mid-8))
  assert.ok(!city.routes.blocks(street,mid+8))
  assert.ok(city.routes.ahead(street,mid-11)<11)
  routeAround(city.routes)
  try{
    const trip=directions(start,end)!
    assert.ok(trip.length>direct.length+60)
    for(let i=1;i<trip.line.length;i++){
      const [x,z]=trip.line[i-1],[u,v]=trip.line[i]
      const n=Math.ceil(Math.hypot(x-u,z-v)*3)
      for(let k=0;k<=n;k++)assert.ok(!collides(city.walls,x+(u-x)*k/n,z+(v-z)*k/n))
    }
    const v=riding('car',start,street.yaw)
    const area={roads:[road],houses:city.walls,parked:[]}
    let impact=false
    for(let k=0;k<300;k++){
      drive(v,{gas:1,turn:0,brake:false,wet:false},area,1/60)
      if(v.hit==='Building'){impact=true;break}
    }
    assert.ok(impact&&v.metres<mid-18)
  }finally{routeAround()}
  assert.equal(directions(start,end)!.length,direct.length)
})
test('the rescue crew has pavement to approach and room to deploy beside a real closure',()=>{
  const city=blocked(),call=city.focus!
  const area:District={roads:[road],houses:city.walls,parked:[]}
  const p=city.approach(call)
  assert.ok(!city.unsafe(p)&&!collides(city.walls,...p))
  assert.equal(city.byStop(roadside(p)),call)
  const observer={p,angle:0,length:.3,width:.3,reason:'Pedestrian'}
  const plan=dispatchTo(call,city,area,p,[observer])!
  assert.ok(plan)
  const end=lane(plan.road,plan.stop)
  assert.ok(!city.routes.blocks(plan.road,plan.start-2.8,plan.stop+2.8))
  assert.ok(!overlaps(end,plan.road.yaw,2.8,1.01,observer))
  const alternate=dispatchTo(call,city,area,p,[observer,{p:end,angle:plan.road.yaw,length:2.8,width:1.01,reason:'Traffic'}])!
  assert.ok(!alternate||distance(end,lane(alternate.road,alternate.stop))>2)
  const closed={...area,houses:[{x:p[0],z:p[1],r:400,points:[[-9999,-9999],[9999,-9999],[9999,9999],[-9999,9999]] as XY[]}]}
  assert.equal(dispatchTo(call,city,closed,p,[observer]),undefined)
})
test('a walker goes around a narrow pile and turns away from a blocked sidewalk',()=>{
  const p=along(road,mid,road.width+2.15)
  const at=offset(p,street.yaw,3,0)
  function wall(w:number){
    const points=[offset(at,street.yaw,-.56,w),offset(at,street.yaw,.56,w),offset(at,street.yaw,.56,-w),offset(at,street.yaw,-.56,-w)]
    return {points,x:at[0],z:at[1],r:w+1}
  }
  const turn=(width:number)=>{
    const houses=[wall(width)]
    return bypass(p,street.yaw,houses,{roads:[road],houses,parked:[]})
  }
  assert.ok(turn(.57)?.length)
  assert.deepEqual(turn(4.1),[])
  assert.equal(bypass(p,street.yaw,[],{roads:[road],houses:[],parked:[]}),undefined)
})
