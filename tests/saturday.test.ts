import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activityPhone,burst,doors,weddingParty,saturdayRun,roomForRay,targets,nextDay} from '../src/saturday'
import {replay,execute,here,opportunities,player,whereabouts,calendar,disabled,type World} from '../src/world'

const token=(s:string)=>/^\d+$/.test(s)?'turn:'+s:s.includes(':')||['hour','sleep'].includes(s)?s:'saturday:'+s
function play(first:number,story=''){
  const run=saturdayRun(first)
  const w=replay(run)
  if(story)for(const word of story.split(' ')){
    const t=token(word)
    execute(w,t);run.steps.push(t)
  }
  assert.deepEqual(replay(run),w)
  return w
}
const offers=(w:World)=>opportunities(w).filter(a=>a.group==='wedding'&&!disabled(w,a)).map(a=>a.id.slice(9))
const last=(w:World)=>activityPhone(w).at(-1)!
test('seven ways in, one clock, the same event as a full week and no spoiler before the call',()=>{
  const first=['ask','lift','key','share','deposit','noa','noa']
  weddingParty.forEach((id,i)=>{
    const w=play(id)
    assert.equal(w.now,burst)
    assert.equal(here(w).key,targets[id])
    assert.ok(offers(w).includes(first[i]),String(id))
    assert.ok(activityPhone(w).some(m=>m.to===id))
    assert.ok(!activityPhone(w).some(m=>m.from===id))
    const monday=replay({first:id,steps:[]})
    assert.ok(!calendar(monday).some(e=>/burst|wedding/i.test(e.title+e.detail)))
    assert.ok(!monday.wedding)
    assert.throws(()=>execute(monday,'saturday:prep'))
    assert.throws(()=>execute(w,'saturday:prep'))
  })
  assert.throws(()=>saturdayRun(1))
})
test('send once, read on both phones, leave it unanswered, return to the sender with the original branch intact',()=>{
  const source=play(23,'ask')
  assert.equal(source.wedding!.read,burst+3)
  assert.equal(last(source).to,18)
  assert.throws(()=>execute(source,'saturday:ask'))
  const ray=play(23,'ask 18')
  assert.equal(here(ray).key,'mission')
  assert.deepEqual(last(source),last(ray))
  assert.ok(offers(ray).includes('quiet'))
  const unanswered=play(23,'ask 18 quiet 23 hour')
  assert.equal(unanswered.wedding!.read,burst+3)
  assert.equal(unanswered.wedding!.reply,undefined)
  assert.equal(last(unanswered).from,23)
  assert.equal(unanswered.wedding!.pause,burst+4)
  assert.equal(source.wedding!.pause,undefined)
  const helped=play(23,'ask 18 lift 23')
  assert.equal(helped.wedding?.reply,'lift')
  assert.equal(last(helped).from,18)
  assert.equal(whereabouts(helped,18).key,'banquet')
  assert.equal(whereabouts(unanswered,18).key,'mission')
  assert.equal(here(helped).key,targets[23])
  assert.throws(()=>execute(helped,'saturday:lift'))
  assert.deepEqual(source,play(23,'ask'))
})
test('the rest of the week changes how quickly Ray replies and where he can leave his things',()=>{
  const w=play(23,'ask')
  execute(w,'hour')
  assert.equal(w.wedding?.reply,'gig')
  for(const [thing,option] of [['Shop claim ticket','shop'],['Restored demo','studio'],['a room','room']]){
    const w=play(23,'ask')
    if(thing==='a room')w.people[18].hasRoom=true
    else w.people[18].items.push(thing)
    assert.equal(roomForRay(w),option)
    execute(w,'hour')
    assert.equal(w.wedding?.reply,'lift')
    assert.equal(last(w).time,burst+17)
  }
})
test('Ray can send the crew or stay for his paid show. Helping in person costs him the opening set',()=>{
  for(const choice of ['hands','gig','quiet','lift']){
    const w=play(18,choice+' doors')
    const before=player(w).cash
    assert.equal(w.now,doors)
    assert.equal(w.wedding?.plates,['hands','lift'].includes(choice)?80:56)
    if(choice==='lift'){
      assert.throws(()=>execute(w,'saturday:show'))
      assert.throws(()=>execute(w,'job0'))
      assert.ok(player(w).items.includes('A plate from Luz'))
    }else{
      execute(w,'saturday:show')
      assert.equal(player(w).cash,before+85)
      assert.throws(()=>execute(w,'saturday:show'))
      assert.throws(()=>execute(w,'job1'))
    }
    if(choice==='quiet')assert.equal(w.wedding?.reply,'silence')
  }
})
test('Tomás can give Cora the floor. The recital, dinner and musicians all keep the same agreement',()=>{
  const base=play(23,'ask 18 quiet 23 askhall 25 key 28')
  for(const [choice,venue] of [['share','share'],['band','band'],['recital','yard']]){
    const w=play(23,'ask 18 quiet 23 askhall 25 key 28 '+choice+' doors 23')
    assert.equal(w.wedding?.ceremony,venue)
    assert.equal(w.people[28].cash,base.people[28].cash+(choice==='band'?60:0))
    assert.equal(w.people[23].cash,base.people[23].cash+192)
    assert.equal(w.wedding?.house,w.flags.hall)
    assert.equal(here(w).key,'hall')
    assert.ok(w.log.some(m=>m.who===23&&m.time===doors&&m.cash===192))
    execute(w,'saturday:meal')
    assert.throws(()=>execute(w,'saturday:meal'))
    assert.throws(()=>execute(w,'saturday:ask'))
  }
  const together=play(23,'familyhelp doors')
  assert.equal(together.wedding?.paid,240)
  assert.equal(together.wedding?.credit,'Luz & family')
})
test('Anika can offer, withdraw or waive a real deposit. The couple and Luz have the final say',()=>{
  const before=play(22)
  const cash=player(before).cash
  before.people[22].cash=259
  assert.throws(()=>execute(before,'saturday:deposit'))
  assert.equal(player(play(22,'deposit')).cash,cash)
  assert.equal(play(22,'deposit 23 decline').people[22].cash,cash)
  const w=play(22,'deposit 23 takeoffer 22')
  assert.equal(player(w).cash,cash-260)
  assert.equal(here(w).key,'mina')
  assert.equal(w.wedding?.ceremony,'restaurant')
  assert.throws(()=>execute(w,'saturday:ack'))
  execute(w,'saturday:doors')
  const gift=structuredClone(w)
  execute(gift,'saturday:gift')
  assert.equal(player(gift).cash,cash-260)
  assert.throws(()=>execute(gift,'saturday:ack'))
  execute(w,'saturday:ack')
  assert.equal(player(w).cash,cash)
  assert.throws(()=>execute(w,'saturday:gift'))
  const forgotten=play(22,'deposit 23 askhall 25 yard')
  assert.equal(forgotten.wedding?.deposit,'declined')
  assert.equal(forgotten.people[22].cash,cash)
})
test('the credit, fee and next lead follow the photographer. A second week never repeats the emergency',()=>{
  for(const [first,choice,photo] of [[10,'noa',41],[41,'doreen',10]] as const){
    const before=play(first)
    const w=play(first,choice+' doors 23')
    assert.equal(w.people[photo].cash,before.people[photo].cash+115)
    assert.ok(w.people[photo].items.includes('Wedding photo credit'))
    assert.equal(w.people[first].cash,before.people[first].cash)
    while(w.now<nextDay)execute(w,'hour')
    assert.equal(activityPhone(w).find(m=>m.time===nextDay&&m.body.includes('estimate for a lunch'))?.from,photo)
    execute(w,'saturday:family')
    assert.equal(w.wedding?.order,'two')
    assert.throws(()=>execute(w,'saturday:lunch'))
    const original=structuredClone(w.wedding)
    execute(w,'travel:h23:bus')
    for(let i=0;i<9;i++)execute(w,'sleep')
    assert.deepEqual(w.wedding,original)
    assert.equal(w.log.filter(l=>l.title==='First catering receipt').length,1)
    assert.equal(activityPhone(w).filter(m=>m.body.includes('estimate for a lunch')).length,1)
    assert.equal(offers(w).length,0)
  }
})


test('the kitchen sends only the pans sealed, with one of each dish per table. The money follows the food',()=>{
  const w=play(23)
  const cash=w.people[23].cash
  for(const bad of ['00','03','04x','8','9','','0101','012345678','44','12','11234567','01234567:v']){
    assert.throws(()=>execute(w,'trays:'+bad),bad)
    assert.equal(w.wedding!.trays,undefined)
  }
  const full=play(23,'trays:01234567')
  assert.equal(full.now,burst+14)
  assert.equal(full.wedding?.trays,8)
  assert.equal(last(full).time,full.now)
  assert.throws(()=>execute(full,'trays:1023'))
  execute(full,'saturday:doors')
  assert.equal(full.wedding!.plates,80)
  assert.equal(full.people[23].cash,cash+240)
  const half=play(23,'trays:1023 doors')
  assert.equal(half.wedding!.plates,40)
  assert.equal(half.people[23].cash,cash+160)
  assert.throws(()=>execute(half,'trays:1023'))
  const help=play(18,'hands 23 trays:1023 doors')
  assert.equal(help.wedding!.plates,60)
  const helped=play(41,'trays:6732')
  assert.equal(last(helped).to,23)
  assert.ok(helped.people[41].items.includes('Kitchen towel from Luz'))
  assert.equal(helped.wedding!.packing,'6732')
  const elsewhere=play(18)
  assert.throws(()=>execute(elsewhere,'trays:01'))
  w.now=doors-7
  assert.throws(()=>execute(w,'trays:01'))
  execute(w,'trays:0')
  assert.equal(w.wedding!.plates,10)
})
