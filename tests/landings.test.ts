import assert from 'node:assert/strict'
import {test} from 'node:test'
import {port,cityCenter,crossingPriority,inCrossing} from '../src/zebra'
import {passingBoat} from '../src/slips'
import {onLand} from '../src/terrain'
import {handsAt} from '../src/ferry'
import {distance,nearest,streets} from '../src/terrain'
import {pickup} from '../src/driving'
import {parkingFor} from '../src/lanes'
import {portObstacle} from '../src/embarcadero'

test('the hands on all four faces advance with city time, including midnight',()=>{
  const h=handsAt(8*60+2)
  assert.ok(Math.abs(h.minute-Math.PI/15)<1e-8)
  assert.ok(h.hour>4*Math.PI/3&&h.hour<4.21)
  assert.deepEqual(h,handsAt(3*1440+20*60+2))
  assert.deepEqual(handsAt(1440),{hour:0,minute:0})
  assert.ok(handsAt(719).minute>6.17)
  assert.equal(handsAt(15).minute,Math.PI/2)
})

for(const [name,block,u,v] of [
  ['Market Street side',port,5.52,100.038],
  ['port side',port,2.03,51.631],
  ['Civic Center',cityCenter,-1.378,71.281]
] as const){
  test(name+' prioritizes a person approaching either curb and stays clear of parked cars',()=>{
    const p=block.at(u,v)
    const {road,dist}=nearest(...p)
    assert.ok(dist<.56)
    const roads=streets().filter(r=>nearest(...p,[r]).dist<108)
    const parked=parkingFor(p,roads)
    assert.ok(parked.every(car=>!inCrossing(car.p)))
    for(const s of [-1,1]){
      const cross=block.at(u,v+s*(road.width+2.4))
      const [stripe]=crossingPriority(...cross)
      assert.ok(stripe&&distance(p,stripe.p)<.01)
      assert.ok(inCrossing(block.at(u+4.81*s,v)))
      assert.equal(crossingPriority(...block.at(u+s*6,v)).length,0)
      assert.equal(crossingPriority(...block.at(u,v+s*(road.width+5.1))).length,0)
      const car=pickup(cross,block.yaw+s*Math.PI/2,'car',{houses:[],roads,parked})
      assert.ok(car&&!inCrossing(car.p))
    }
  })
}

test('the palm court has a clear footpath through both crosswalks and up to the arched doors',()=>{
  for(let v=25;v<118;v+=.5)for(const offset of [-.9,0,.9]){
    assert.ok(!portObstacle(...port.at(.071*v-1.57+offset,v)))
  }
  assert.ok(portObstacle(...port.at(-13.6,82.55)))
  assert.ok(portObstacle(...port.at(0,23.9)))
  assert.ok(portObstacle(...port.at(10.77,32.45)))
  assert.ok(!portObstacle(...port.at(11.91,32.45)))
})

test('the two hulls stay offshore for a complete turn and travel bow first',()=>{
  for(let j=0;j<151;j+=.2){
    const {x,z,yaw}=passingBoat(j)
    const next=passingBoat(j+.08)
    const s=Math.sin(yaw),c=Math.cos(yaw)
    assert.ok((next.x-x)*s+(next.z-z)*c>.21)
    for(const lateral of [-5,5])for(const along of [-17,0,17]){
      const u=z-lateral*s+along*c
      const v=x+lateral*c+along*s
      assert.equal(onLand(...port.at(u,-v)),false,'Hull hit land at '+j)
    }
  }
})
