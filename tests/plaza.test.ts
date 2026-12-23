import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {replay, execute, player,friends,opportunities,disabled} from '../src/world'
import {dedication, marigolds, songbook,lastDance,sheetMusic,sheetBass} from '../src/last-dance'
import {readTake} from '../src/tape'
import {marigoldBunch} from '../src/blooms'
import {Form} from '../src/workshop'

const visit='travel:mission:bus'
test('Grace can leave the six stems once, and Cora sees the gift on her phone and on the piano even after a reload',()=>{
  const steps=[visit,'marigolds','vase:mission','turn:28',visit]
  const w=replay({first:3,steps:[visit]})
  const before=player(w).cash,time=w.now
  execute(w,'marigolds')
  assert.equal(player(w).cash,before-4)
  assert.equal(w.now,time+5)
  assert.ok(player(w).items.includes(marigolds))
  assert.throws(()=>execute(w,'marigolds'))
  assert.throws(()=>execute(w,'vase:hall'))
  execute(w,'vase:mission')
  assert.ok(!player(w).items.includes(marigolds))
  assert.throws(()=>execute(w,'vase:mission'))
  assert.deepEqual(dedication(w,'mission'),{giver:3,time:time+5,fresh:true})
  for(const id of steps.slice(3))execute(w,id)
  assert.equal(w.lead,28)
  assert.ok(friends(w).some(p=>p.id===3))
  assert.deepEqual(w,replay({first:3,steps}))
  assert.deepEqual(dedication(w,'mission'),{giver:3,time:time+5,fresh:true})
  assert.equal(dedication(w,'hall'),undefined)
  const receipt=w.texts.find(msg=>msg.from===3&&msg.to===28&&msg.index===3)
  assert.match(receipt!.body,/piano/)
  execute(w,'marigolds')
  assert.throws(()=>execute(w,'vase:mission'))
  execute(w,'travel:hall:bus')
  execute(w,'vase:hall')
  assert.equal(dedication(w,'hall')?.giver,28)
  assert.equal(w.texts.at(-1)?.to,25)
  const later={...w,now:time+5+5*1440}
  assert.equal(dedication(later,'mission')?.fresh,false)
  assert.equal(dedication(later,'hall')?.fresh,true)
  assert.equal(dedication(replay({first:3,steps:[visit]}),'mission'),undefined)
})

test('the plaza displays the real cost and the music is available without spare cash',()=>{
  const w=replay({first:3,steps:[visit]})
  const l=player(w)
  l.cash=2
  assert.ok(disabled(w,opportunities(w).find(a=>a.id==='fruitcup')!))
  assert.throws(()=>execute(w,'fruitcup'))
  assert.throws(()=>execute(w,'marigolds'))
  execute(w,'score')
  assert.equal(l.cash,2)
  assert.ok(l.items.includes(songbook))
  assert.deepEqual(readTake(sheetMusic),lastDance.keys)
  assert.deepEqual(readTake(sheetBass),lastDance.bass)
  assert.throws(()=>execute(w,'score'))
  assert.throws(()=>replay({first:3,steps:['score']}))
})

test('every point in the small flower arrangement remains finite at the scalloped tips',()=>{
  const f=new Form()
  marigoldBunch(f,.319,1.381,-1.39)
  const mat=new T.MeshBasicMaterial()
  const obj=f.mesh(mat)
  for(const entry of Object.values(obj.geometry.attributes))assert.ok(entry.array.every(Number.isFinite))
  obj.geometry.computeBoundingSphere()
  assert.ok(obj.geometry.boundingSphere!.radius<.367)
  obj.geometry.dispose()
  mat.dispose()
})

import {SessionBeat,measure,bars,ending,bandAtDoor,rehearsalClock,parts} from '../src/waltz'

test('the band and the sound coming down the stairs keep time through a doorway and after tab sleep',()=>{
  const b=new SessionBeat()
  for(let f=1;f<2410;f++){
    const t=f/53
    const street=bandAtDoor(176.4,1960,.3,t)
    assert.ok(street)
    assert.ok(street.gain>0&&street.gain<.36)
    assert.ok(b.frame(t,false))
    assert.equal(street.sec,b.sec)
    assert.equal(b.sec,rehearsalClock(t))
  }
  assert.equal(b.frame(50,true),false)
  assert.equal(bandAtDoor(176,1979,1,50),undefined)
  assert.ok(parts.every((n,i)=>!i||n.time>=parts[i-1].time))
  b.active=true
  b.start()
  b.frame(900,false)
  assert.ok(b.sec<0)
  assert.equal(b.tap(),'listen')
  let next=0
  for(let f=1;f<1350;f++){
    b.frame(900+f/60,false)
    if(next<bars&&b.sec>=next*measure){
      assert.equal(b.tap(),'steady')
      assert.equal(b.tap(),'again')
      next++
    }
  }
  assert.equal(b.score,12)
  assert.ok(b.ended)
  assert.ok(b.sec>=ending)
  b.start()
  assert.equal(b.score,0)
  b.sec=-.41;assert.equal(b.tap(),'early')
  b.sec=.362;assert.equal(b.tap(),'late')
  assert.equal(b.score,0)
})
test('an encore gives a musician one signed copy, preserved on replay without credit for a second performance',()=>{
  const w=replay({first:3,steps:[visit]})
  const time=w.now,cash=player(w).cash
  execute(w,'waltz:12')
  assert.equal(w.now,time+35)
  assert.equal(player(w).cash,cash)
  assert.equal(player(w).marks.encore,time)
  assert.equal(player(w).practice,1)
  assert.equal(player(w).visits.mission,1)
  assert.equal(player(w).items.filter(s=>s===songbook).length,1)
  assert.deepEqual(w,replay({first:3,steps:[visit,'waltz:12']}))
  assert.throws(()=>execute(w,'waltz:0'))
  const missed=replay({first:3,steps:[visit,'score','waltz:5']})
  assert.equal(player(missed).marks.encore,undefined)
  assert.equal(player(missed).items.filter(s=>s===songbook).length,1)
  for(const id of ['-1','1.5','13','12:extra','2e0','','NaN','012'])
    assert.throws(()=>replay({first:3,steps:[visit,'waltz:'+id]}))
  assert.throws(()=>replay({first:3,steps:['waltz:12']}))
})
