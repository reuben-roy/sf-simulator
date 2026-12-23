import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {launch,fly} from '../src/flight'
import {execute,replay,player} from '../src/world'

test('A kite needs input to launch. The wind and line length freeze while paused',()=>{
  const k=launch()
  fly(k,12)
  assert.ok(!k.launched&&!k.success&&k.altitude<3)
  k.spool=1
  fly(k,1)
  assert.ok(k.launched&&k.altitude>4&&k.line>12)
  k.hold=true
  const before={...k}
  fly(k,5)
  assert.deepEqual(k,before)
})

test('Flying the same arc and holding it steady works from 24 to 120 Hz',()=>{
  const results=[24,30,40,60,80,90,120].map(fps=>{
    const k=launch()
    k.spool=1
    for(let i=0;i<5*fps;i++){
      k.steer=i<fps/2?1:0
      fly(k,1/fps)
      if(k.elapsed<2)assert.equal(k.success,false)
    }
    assert.equal(k.steady,2)
    assert.equal(k.success,true)
    return k.altitude
  })
  assert.ok(Math.max(...results)-Math.min(...results)<.012)
})

test('Drag steers both ways, the string stops at both ends and a landing preserves the high point',()=>{
  const k=launch()
  k.aim=-.85
  k.spool=1
  fly(k,3)
  assert.ok(k.heading<-.47)
  k.aim=.89
  fly(k,6)
  assert.ok(k.heading>.4)
  assert.equal(k.line,38)
  k.aim=null
  fly(k,4)
  assert.ok(k.success)
  const record=k.best
  k.spool=-1
  fly(k,16)
  assert.equal(k.line,6)
  assert.equal(k.steady,0)
  assert.ok(k.success&&k.best>=record&&k.altitude<8)
})

test('Handing the kite back costs the same 35 minutes. Only a high flight earns a signature',()=>{
  for(const first of [2,3,18,25,32]){
    const steps=['travel:shore:bus']
    const high=replay({first,steps})
    const low=replay({first,steps})
    const before=high.now
    execute(high,'kite:high')
    execute(low,'kite:short')
    assert.equal(high.now,before+35)
    assert.equal(low.now,high.now)
    assert.equal(player(high).marks.kite,0)
    assert.equal(player(low).marks.kite,undefined)
    assert.equal(high.people[4].marks.kite,undefined)
    assert.deepEqual(high,replay({first,steps:[...steps,'kite:high']}))
    for(const token of ['kite:high','kite:short','localshore']){
      assert.throws(()=>execute(high,token))
      assert.throws(()=>execute(low,token))
    }
  }
})

test('The next day brings another turn. Signatures persist once and only in that timeline',()=>{
  const steps=['travel:shore:bus','kite:high','travel:h2:bus','sleep','travel:shore:bus']
  const world=replay({first:2,steps})
  assert.equal(player(world).marks.kite,0)
  execute(world,'kite:high')
  assert.equal(player(world).marks.kite,1)
  assert.equal(player(world).items.filter(item=>item==='Initials on a kite reel').length,1)
  assert.match(world.log.at(-1)!.text,/worn away/)
  assert.throws(()=>replay({first:2,steps:['kite:high']}))
  assert.throws(()=>replay({first:2,steps:['travel:shore:bus','kite:something']}))
})
