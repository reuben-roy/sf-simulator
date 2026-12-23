import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {fresh,replay,execute,opportunities,player} from '../src/world'
import {colorAt} from '../src/eggs'

test('Breakfast is a single daily meal. Digital controls and quick cooking share the same fridge.',()=>{
  assert.deepEqual([0,1.7,3.28,6.9].map(colorAt),['warming','runny','ready','set'])
  for(const token of ['egg:easy','egg:golden','egg:sunny','breakfast']){
    const w=fresh(2)
    execute(w,token)
    assert.equal(w.now,470)
    assert.equal(player(w).cash,182)
    assert.equal(player(w).marks.breakfast,0)
    assert.equal(player(w).marks.easy,token==='egg:easy'?1:undefined)
    for(const key of ['breakfast','egg:sunny','egg:easy','egg:golden'])assert.throws(()=>execute(w,key))
    assert.deepEqual(w,replay({first:2,steps:[token]}))
    execute(w,'sleep')
    execute(w,'egg:easy')
    assert.equal(player(w).marks.breakfast,1)
  }
  for(const id of [18,19,21])assert.throws(()=>execute(fresh(id),'egg:easy'))
})
test('The apron the cat naps on stays dirty until Imani packs a clean one or borrows a spare',()=>{
  for(const setup of [['apron','cat'],['cat'],['cat','laundry']]){
    const steps=[...setup,'travel:mina:bus',...Array(7).fill('hour')]
    const w=replay({first:2,steps})
    const job=opportunities(w).find(a=>a.id==='job0')!
    assert.equal(job.hint?.includes('apron'),setup.length===1)
    assert.equal(player(w).marks.apron,setup.length===1?undefined:0)
    execute(w,'job0')
    assert.equal(w.now,1320+(setup.length===1?15:0))
    assert.equal(player(w).marks.apron,0)
    assert.deepEqual(w,replay({first:2,steps:[...steps,'job0']}))
  }
  const w=fresh(2)
  assert.throws(()=>execute(w,'laundry'))
  execute(w,'cat')
  assert.throws(()=>execute(w,'apron'))
})
test('Records are part of the room and have a duration in city time',()=>{
  const w=fresh(2)
  assert.throws(()=>execute(w,'silence'))
  execute(w,'needle')
  assert.ok(player(w).marks.playing>w.now)
  assert.throws(()=>execute(w,'needle'))
  execute(w,'silence')
  assert.equal(player(w).marks.playing,0)
  execute(w,'needle')
  execute(w,'hour')
  assert.throws(()=>execute(w,'silence'))
  execute(w,'needle')
  assert.deepEqual(w,replay({first:2,steps:['needle','silence','needle','hour','needle']}))
})
