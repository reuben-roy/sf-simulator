import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {completeHand,exchange,lesson,solve} from '../src/mahjong'

test('A standard closed hand needs four groups and a pair. Honors and ranks never wrap.',()=>{
  const base=[9,10,11,12,13,14,24,24,24,28,28]
  for(const tail of [[0,1,2],[31,31,31],[24,25,26]])assert.ok(completeHand(base.concat(tail)))
  for(const tail of [[8,9,10],[31,32,33],[24,24,24],[1,1,2],[-1,0,1],[0,1,2,3]])assert.equal(completeHand(base.concat(tail)),null)
  assert.ok(completeHand([0,0,0,0,1,1,1,1,2,2,2,2,26,26]))
})
test('Every lesson for all 42 residents over a month conserves the wall and can be solved with one exchange',()=>{
  for(let id=1;id<=42;id++)for(let d=0;d<31;d++){
    const l=lesson(id,d)
    assert.equal(completeHand(l.hand),null)
    assert.equal(l.draw.length,3)
    assert.equal(l.wall.length,119)
    const total=Array(34).fill(0)
    for(const n of [...l.hand,...l.draw,...l.wall])total[n]++
    assert.deepEqual(total,Array(34).fill(4))
    const {i,j}=solve(l)
    assert.ok(exchange(l,i,j))
    assert.equal(exchange(l,-1,j),null)
    assert.equal(exchange(l,i,3),null)
  }
})

import {day,execute,player,replay} from '../src/world'
import {decode} from '../src/saves'

test('Table eight saves only a complete hand, once a day, across text and 3D play',()=>{
  for(const first of [1,2,3,7,13,26]){
    const steps=first===13?[]:['travel:mina:bus']
    const w=replay({first,steps})
    const tiles=lesson(first,day(w.now))
    const {i,j}=solve(tiles)
    for(const token of ['tiles:14:0','tiles:0:-1','tiles:00:0','tiles:'+i+':'+j+':2']){
      assert.throws(()=>execute(w,token))
    }
    for(let n=0;n<14;n++)if(!exchange(tiles,n,j))assert.throws(()=>execute(w,'tiles:'+n+':'+j))
    assert.deepEqual(w,replay({first,steps}))
    const token='tiles:'+i+':'+j
    const start=w.now
    execute(w,token)
    assert.equal(w.now,start+35)
    assert.equal(player(w).marks.mahjong,0)
    assert.ok(player(w).items.includes('Table eight · scorecard'))
    assert.throws(()=>execute(w,token))
    assert.throws(()=>execute(w,'localmina'))
    assert.deepEqual(w,decode(JSON.stringify({version:1,first,steps:[...steps,token]})).world)
  }
})
