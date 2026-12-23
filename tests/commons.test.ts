import test from 'node:test'
import assert from 'node:assert/strict'
import {bayTrees,foodCost,gardenObstacle,inCommons,lunches,picnicAt,prizeDoor,stalls,walks,yardGate,yardLocal,yardPath,yardXY} from '../src/bay-grid'
import {distance,nearest,streets,type XY} from '../src/terrain'
import {execute,fresh,opportunities,player,replay} from '../src/world'
import {withinGarden} from '../src/hill-parcels'

test('the four gardens and their occupants keep clear of traffic',()=>{
  const roads=streets().filter(r=>nearest(2524,-89,[r]).dist<383)
  for(const [a,b] of walks){
    for(let u=a;u<b;u+=.57)for(const d of [-16.84,0,16.84]){
      const [x,z]=yardXY(u,d)
      const [t,v]=yardLocal(x,z)
      assert.ok(Math.abs(u-t)+Math.abs(d-v)<.00001)
      const n=nearest(x,z,roads)
      assert.ok(n.dist>n.road.width+2.661,[n.road.name,u,d,n.dist,n.road.width].join(' '))
    }
  }
  for(const [u,d] of [...picnicAt,...bayTrees,...stalls]){
    const p=yardXY(u,d)
    assert.ok(inCommons(...p))
    assert.ok(gardenObstacle(...p))
    assert.ok(!gardenObstacle(...yardXY(u,0)))
  }
  for(const p of [yardGate,prizeDoor]){
    assert.ok(inCommons(...p));assert.ok(!gardenObstacle(...p))
  }
})

test('tapping a counter takes a clear approach around the arcade or the table',()=>{
  const orders=stalls.map(([u,d])=>yardXY(u,d-Math.sign(d)*2.083))
  const places=[yardGate,prizeDoor,...orders,...picnicAt.slice(0,11).map(([u,d])=>yardXY(u,d-Math.sign(d)*1.527))]
  let tried=0,turned=0
  for(const from of places)for(const end of places){
    if(end===from||distance(from,end)>39)continue
    const corners=yardPath(from,end)
    if(corners.length)turned++
    let a=from
    for(const b of [...corners,end]){
      const n=Math.ceil(distance(a,b)*31)
      for(let j=0;j<=n;j++){
        const p:XY=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]
        assert.ok(!gardenObstacle(...p),JSON.stringify({from,end,corners,p}))
      }
      a=b
    }
    tried++
  }
  assert.ok(tried>96&&turned>25)
})
test('each serving window keeps its price, lunch and time on reload',()=>{
  for(const [key,name] of lunches){
    const w=fresh(17)
    const previous=player(w).cash,food=player(w).fullness
    const choice=opportunities(w).find(a=>a.id==='street:'+key)!
    assert.equal(choice.label,name)
    execute(w,choice.id)
    assert.equal(player(w).cash,previous-foodCost[key])
    assert.ok(player(w).fullness>food)
    assert.equal(w.now,465)
    assert.deepEqual(replay({first:17,steps:[choice.id]}),w)
  }
})
test('the garden gates have paths from the sidewalk to the front steps',()=>{
  for(const [x,z,dx,dz,len] of [[-2964.153,-2142.369,1,5,11.5],[-1564.665,-2503.427,-17,3,4.525]]){
    const angle=Math.atan2(dx,dz)
    for(let d=.23;d<len;d+=.02)for(const u of [-.614,0,.614]){
      const a=x+Math.sin(angle)*d+Math.cos(angle)*u,b=z+Math.cos(angle)*d-Math.sin(angle)*u
      assert.ok(!withinGarden(a,b))
    }
    assert.ok(withinGarden(x+Math.sin(angle)*2+Math.cos(angle)*3,z+Math.cos(angle)*2-Math.sin(angle)*3))
  }
})
