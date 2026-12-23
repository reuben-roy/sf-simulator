import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {crop,exchangePeach,nearestBag,packPan,checkPan,ounces} from '../src/peaches'
import {replay,execute,player,fruitAct,opportunities,here,localSpot,mails,bond} from '../src/world'
import {pending} from '../src/crossings'

test('each of 365 orders can be filled from every starting combination, without restarting the scale',()=>{
  const bags=Array.from({length:64},(_,n)=>Array.from({length:6},(_,i)=>i).filter(i=>n&(1<<i))).filter(s=>s.length<=3)
  for(let d=0;d<365;d++){
    const {weights,goal}=crop(d)
    assert.deepEqual([...weights].sort((a,b)=>a-b),[5,6,7,8,9,10])
    let ways=0
    for(const start of bags){
      let pan=start
      if(checkPan(d,packPan(start)))ways++
      for(let t=0;t<7;t++){
        const tip=nearestBag(weights,goal,pan)
        if(tip===undefined)break
        pan=exchangePeach(pan,tip)
        assert.ok(pan.length<=3&&new Set(pan).size===pan.length)
      }
      assert.equal(ounces(weights,pan),goal)
      assert.ok(checkPan(d,packPan(pan)))
    }
    assert.ok(ways>=2)
  }
})
const grove='travel:grove:bus'
test('take two home or offer them to Early Bird once, using the existing local visit',()=>{
  const w=replay({first:19,steps:[grove]})
  const before=w.now,cash=player(w).cash
  const actions=['fruit:345:0','fruit:125:0','fruit:246:0']
  for(const a of actions)assert.doesNotThrow(()=>replay({first:19,steps:[grove,a]}))
  for(const bag of ['333','777','459','3456','54','544','354','123','321','03','125\n','①②⑤'])
    assert.throws(()=>fruitAct(w,bag,false))
  for(const token of ['fruit:345','fruit:345:','fruit:345:2','fruit:345:0:a','fruit:345: -1','fruit:345:00'])
    assert.throws(()=>execute(w,token))
  assert.throws(()=>replay({first:19,steps:[actions[0]]}))
  execute(w,actions[0])
  assert.equal(player(w).cash,cash)
  assert.equal(w.now,before+35)
  assert.ok(player(w).items.includes('Two ripe peaches'))
  assert.equal(mails(w).some(t=>t.body.includes('thumbprint')),false)
  assert.equal(w.crossings.length,0)
  assert.throws(()=>execute(w,'turn:8'))
  assert.throws(()=>execute(w,'localgrove'))
  assert.throws(()=>execute(w,'fruit:125:1'))
  assert.equal(player(w).visits.grove,1)
  assert.deepEqual(w,replay({first:19,steps:[grove,actions[0]]}))
})

test('Wes receives Bea’s offer at Early Bird. Each branch remembers who gets the fruit and which reply they saw',()=>{
  const before=[grove,'fruit:345:1','turn:8']
  for(const [n,label,souvenir,reply]of [[0,'Put the tarts in the window','Bakery window photo','a tart'],[1,'Make jam for the early shift','A jar from Early Bird','your jar']] as const){
    const w=replay({first:19,steps:before})
    assert.equal(localSpot(here(w))?.key,'bread')
    assert.equal(w.lead,8)
    assert.equal(pending(w)?.object,'peaches')
    assert.equal(mails(w).filter(t=>t.body.includes('thumbprint')).length,1)
    const a=opportunities(w).find(a=>a.label===label)!
    assert.equal(a.id,'crossing-2-'+n)
    const affinity=bond(w,19)
    execute(w,a.id)
    assert.ok(bond(w,19)>affinity)
    assert.throws(()=>execute(w,a.id))
    execute(w,'turn:19')
    assert.equal(w.lead,19)
    assert.ok(player(w).items.includes(souvenir))
    assert.ok(!player(w).items.includes('Two ripe peaches'))
    assert.ok(mails(w).some(t=>t.body.includes(reply)))
    assert.equal(w.crossings.filter(c=>!c.resolved).length,0)
    assert.deepEqual(w,replay({first:19,steps:[...before,a.id,'turn:19']}))
    assert.equal(replay({first:19,steps:before}).people[19].items.includes(souvenir),false)
  }
})

test('a baker can offer a bag to Tess instead, with no second pending order',()=>{
  const w=replay({first:8,steps:[grove,'fruit:345:1','turn:35']})
  assert.equal(pending(w)?.from,8)
  assert.equal(w.lead,35)
  execute(w,grove)
  assert.throws(()=>execute(w,'fruit:345:1'))
  execute(w,'fruit:345:0')
  assert.equal(w.crossings.length,1)
})
