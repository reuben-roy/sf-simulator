import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {aim,borrow,adjust,follow,greet,pan,targets,type Scope} from '../src/optics'
import {execute,replay,player} from '../src/world'

const eye={x:-179,y:5,z:-4110}
const marks=[[-217,.19,-4186],[-179,.8,-4240],[-139,15,-4288],[-212,46,-6200],[-365,8,-4300]].map(([x,y,z])=>({x,y,z}))
function watch(s:Scope,seconds:number,hz=60,aspect=16/10){
  let f=0
  for(let i=0;i<Math.round(seconds*hz);i++) f=aim(s,eye,marks,aspect,1/hz)
  return f
}

test('All five subjects focus in either orientation, including the turn through north',()=>{
  for(const hz of [24,30,60,120]){
    for(const aspect of [390/844,844/390,1,16/9]){
      const s=borrow()
      for(let i=0;i<targets.length;i++){
        follow(s,i)
        const f=watch(s,2,hz,aspect)
        assert.equal(s.center,i)
        assert.equal(s.ready,1)
        assert.equal(s.seen,(2<<i)-1)
        assert.ok(f>.1&&f<45)
        assert.ok(Math.abs(s.yaw+Math.PI)<1)
      }
    }
  }
})

test('Manual zoom keeps the subject centered. A drag leaves tracking and releases the previous focus',()=>{
  const s=borrow()
  assert.ok(!greet(s))
  follow(s,0)
  watch(s,1.8)
  adjust(s,100)
  watch(s,2)
  assert.equal(s.lock,0)
  assert.ok(s.zoom>45.9&&s.zoom<=46)
  pan(s,1.45,-1)
  watch(s,.12)
  assert.equal(s.lock,-1)
  assert.equal(s.center,-1)
  assert.equal(s.ready,0)
  assert.ok(!greet(s))
  adjust(s,.00001)
  watch(s,2)
  assert.ok(s.zoom>=2&&s.zoom<2.01)
  for(const i of [-1,5,-123,Infinity,NaN,1.2])follow(s,i)
  assert.equal(s.lock,-1)
  pan(s,-2000,2000)
  assert.ok(s.yaw>=-3.78&&s.pitch<=.433)
})

test('Waving needs the swimmer in focus. The photo roll freezes the exchange. A familiar face gets the first wave',()=>{
  const s=borrow()
  follow(s,1)
  watch(s,2)
  assert.equal(s.seen,2)
  assert.ok(!greet(s))
  follow(s,0)
  watch(s,2)
  assert.ok(!s.welcome)
  assert.ok(greet(s))
  assert.ok(!greet(s))
  s.pause=true
  const snap={...s}
  watch(s,12)
  assert.deepEqual(s,snap)
  s.pause=false
  watch(s,5)
  assert.equal(s.greeting,0)
  assert.ok(s.waved)
  const familiar=borrow(true)
  follow(familiar,0)
  watch(familiar,1.6)
  assert.ok(familiar.welcome>0)
  assert.ok(!familiar.waved)
  assert.ok(greet(familiar))
  watch(familiar,6)
  assert.equal(familiar.welcome,0)
  assert.equal(familiar.recognize,false)
})

test('The free outing takes 35 minutes once. Only the relevant sightings persist in a replay',()=>{
  for(const first of [2,3,18,25,32])for(const choice of ['watch','wave'])for(const seal of [0,1]){
    const steps=['travel:pier:bus']
    const w=replay({first,steps})
    const before=w.now,cash=player(w).cash
    const token='cove:'+choice+':'+seal
    execute(w,token)
    assert.equal(w.now,before+35)
    assert.equal(player(w).cash,cash)
    assert.equal(player(w).marks.wave,choice==='wave'?0:undefined)
    assert.equal(player(w).marks.seal,seal?0:undefined)
    assert.equal(w.people[4].marks.wave,undefined)
    assert.deepEqual(w,replay({first,steps:[...steps,token]}))
    for(const a of [token,'localpier','cove:watch:0'])assert.throws(()=>execute(w,a))
  }
})

test('A return visit recognizes a previous wave, and fabricated events are rejected',()=>{
  const steps=['travel:pier:bus','cove:wave:1','travel:h2:bus','sleep','travel:pier:bus']
  const w=replay({first:2,steps})
  execute(w,'cove:wave:0')
  assert.match(w.log.at(-1)!.text,/spots you again/)
  assert.equal(player(w).marks.seal,0)
  assert.equal(player(w).marks.wave,1)
  assert.throws(()=>replay({first:2,steps:['cove:wave:1']}))
  for(const a of ['cove:watch:7','cove:wave','cove:look:0','cove:1:0','cove:wave:1:1'])
    assert.throws(()=>replay({first:2,steps:['travel:pier:bus',a]}))
})

import {ground,onLand} from '../src/terrain'
test('The beach meets the walking boundary and the cove floor stays below the water on every transect',()=>{
  for(let x=-515;x<=-155;x+=2){
    let inland=-4020,water=-4252
    for(let n=0;n<15;n++){
      const z=(inland+water)/2
      if(onLand(x,z))inland=z
      else water=z
    }
    assert.ok(Math.abs(ground(x,inland)-.163)<.022,`tide at ${x}, ${inland}`)
    for(let d=4;d<=48;d+=2){
      assert.ok(ground(x,water-d)<-.074,`seabed at ${x}, ${water-d}`)
    }
  }
})
