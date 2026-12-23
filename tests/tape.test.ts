import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {day,execute,fresh,player,replay,tapeAct} from '../src/world'
import {readTake,encodeTake} from '../src/tape'
import {decode} from '../src/saves'

test('Piano notes preserve chords, rests and all 88 pitches',()=>{
  for(let key=-39;key<=48;key++){
    const notes=[{key,at:0},{key:1,at:0},{key,at:300},{key:4,at:12000}]
    assert.deepEqual(readTake(encodeTake({instrument:'keys',notes})),{instrument:'keys',notes})
  }
})
test('Recording, changing lives and replying carries both parts into the new save',()=>{
  const riff='d00010a20e30k'
  const answer='p00030450b70f'
  const steps=['record:'+riff+':1','turn:15','record:'+answer+':1','turn:18']
  const w=replay({first:18,steps})
  assert.equal(w.now,480)
  assert.deepEqual(w.texts.filter(m=>m.clip).map(t=>[t.from,t.to,t.clip]),[[18,15,riff],[15,18,answer]])
  assert.equal(w.people[18].practice,1)
  assert.equal(w.people[15].practice,1)
  assert.equal(player(w).marks.lastDemo,day(w.now))
  assert.deepEqual(w,decode(JSON.stringify({version:1,first:18,steps})).world)
  assert.throws(()=>execute(w,steps[0]))
  execute(w,tapeAct(w,riff).id)
  assert.equal(w.people[18].practice,1)
  assert.equal(w.texts.filter(m=>m.clip).length,2)
})
test('Replays reject invalid pitches, tempo, clip length, recipients and instruments',()=>{
  for(const bad of ['p','d001','e000','d00x','d002','d400','d0001y6','p000c24000','p'+'100'.repeat(33),'gzz00','d0000','p000/0'])assert.throws(()=>readTake(bad))
  for(const token of ['record:p000:1','record:d000:9','record:d000:1:18','record:d000:01'])assert.throws(()=>execute(fresh(18),token))
  assert.throws(()=>execute(fresh(2),'record:d000:1'))
  assert.throws(()=>execute(fresh(24),'record:p000:1'))
  const w=fresh(24)
  execute(w,'record:p000:0')
  assert.equal(w.flags.take24,'p000')
})
test('Tomás can pick out a bass line and Cora can answer on the upright',()=>{
  const bass=encodeTake({instrument:'bass',notes:[{key:0,at:0},{key:1,at:410},{key:7,at:780}]})
  assert.equal(readTake(bass).instrument,'bass')
  assert.throws(()=>readTake('b800'))
  assert.throws(()=>execute(fresh(28),'record:'+bass+':0'))
  const w=replay({first:25,steps:['record:'+bass+':1','turn:28','record:p00070c:1','turn:25']})
  assert.deepEqual(w.texts.filter(m=>m.clip).map(t=>[t.from,t.to,t.clip]),[[25,28,bass],[28,25,'p00070c']])
})
