import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {day,disabled,execute,fresh,opportunities,player,replay,restaurantShift,serviceAct,serviceStart} from '../src/world'
import {dinnerHour,dinnerEnd,tickets} from '../src/orders'
import {decode} from '../src/saves'
import {pending} from '../src/crossings'
import {accessible,roomPath} from '../src/room-path'

const shift=(id:number,thu=false)=>[...(thu?['sleep','sleep','sleep','breakfast']:[]),'travel:mina:bus','until',...(thu?id===2?['eat']:['eat','hour']:[])]
test('The same three tickets always use separate plates, tables and a final call to table two',()=>{
  const first=new Set<number>()
  for(let d=0;d<365;d++){
    const list=tickets(d)
    assert.deepEqual(list,tickets(d))
    assert.deepEqual(list.map(t=>t.table),[5,4,2])
    assert.deepEqual(list.map(t=>t.dish).sort(),[0,1,2])
    first.add(list[0].dish)
  }
  assert.equal(first.size,3)
})
test('A regular dinner pays each employee exactly once on the same clock as Quick finish',()=>{
  for(const first of [2,7]){
    const steps=shift(first)
    const long=replay({first,steps:[...steps,'plates:serve']})
    const quick=replay({first,steps:[...steps,restaurantShift(first)]})
    assert.equal(long.now,quick.now)
    const {marks:{orders,...marks},...life}=player(long)
    assert.equal(orders,3)
    assert.deepEqual({...life,marks},player(quick))
    assert.equal(long.flags.dinner,undefined)
    assert.throws(()=>execute(long,'plates:serve'))
    assert.deepEqual(long,replay({first,steps:[...steps,'plates:serve']}))
  }
})
test('Service starts when a shift actually opens, even if the player queues up a shift in advance',()=>{
  for(const first of [2,7]){
    const w=replay({first,steps:['travel:mina:bus']})
    const start=(first===7?15:17)*60
    w.now=start-180
    const job=serviceAct(w,'serve')
    assert.equal(serviceStart(w,job),start)
    assert.equal(disabled(w,job),'')
    w.now=start+9
    assert.equal(serviceStart(w,serviceAct(w,'serve')),w.now)
  }
})
test('Thursday’s receipt and tile-table choices survive both sides of a save and both possible replies',()=>{
  for(const first of [2,7])for(const choice of ['pitch','regulars'])for(const reply of [0,1]){
    const to=choice==='pitch'?3:26
    const steps=[...shift(first,true),'plates:'+choice]
    const start=replay({first,steps})
    const index=start.step
    const switched={first,steps:[...steps,'turn:'+to]}
    const w=decode(JSON.stringify({version:1,...switched})).world
    assert.deepEqual(w,replay(switched))
    assert.equal(w.lead,to)
    assert.equal(w.flags.dinner,choice)
    assert.equal(w.flags['event'+dinnerHour],w.flags.mina)
    const text=w.texts.find(t=>t.index===index&&t.to===to&&t.from===first)!
    assert.ok(text&&text.time>=dinnerHour&&text.time<dinnerEnd&&text.time<=w.now)
    assert.equal(w.log.find(e=>e.index===index&&e.who===to)!.time,text.time)
    assert.equal(pending(w)?.from,first)
    const item=pending(w)!.answers[reply].give!
    execute(w,'crossing-'+index+'-'+reply)
    assert.equal(pending(w),undefined)
    execute(w,'turn:'+first)
    assert.ok(player(w).items.includes(item))
    assert.equal(player(w).marks.orders,3)
    assert.equal(player(w).marks.work,3)
    assert.equal(start.people[first].items.includes(item),false)
    assert.equal(day(w.now),3)
  }
})
test('There is no service outside the restaurant, on the wrong night, after a paid shift or with a fabricated token',()=>{
  for(const i of [1,2,3,7,13,26])assert.throws(()=>execute(fresh(i),'plates:serve'))
  for(const first of [2,7]){
    for(const token of ['plates:pitch','plates:regulars','plates:serve:1','plates:','plates:closed']){
      const steps=shift(first)
      const w=replay({first,steps})
      assert.throws(()=>execute(w,token))
      assert.deepEqual(w,replay({first,steps}))
    }
    const w=replay({first,steps:shift(first,true)})
    assert.throws(()=>execute(w,'plates:serve'))
    assert.ok(opportunities(w).find(a=>a.id===restaurantShift(first)))
  }
})
test('Indoor routes thread a narrow aisle and never take a shortcut through a table',()=>{
  const floor={halfWidth:3,length:4,clear:(x:number,z:number)=>Math.abs(x)<2.8&&Math.abs(z)<3.8&&!(Math.abs(x)<1.42&&Math.abs(z)<1.04)}
  for(const start of [{x:-2,z:-3},{x:2,z:2},{x:0,z:1.07}]){
    for(const end of [{x:-2.4,z:.5},{x:0,z:-3},{x:2.5,z:2},{x:0,z:0}]){
      let here=start
      for(const p of roomPath(floor,start,end)){
        assert.ok(accessible(floor,here,p))
        here=p
      }
      if(floor.clear(end.x,end.z))assert.deepEqual(here,end)
      else assert.ok(floor.clear(here.x,here.z))
    }
  }
})

const guests=[1,2,3,7,13,26]
const thursday=(first:number)=>['sleep','sleep','sleep','breakfast',...first===13?[]:['travel:mina:bus'],'until',...first===2||first===7?['until']:[]]
test('At the same table, six lives unlock different choices, with a different line if you bring something from Monday',()=>{
  const unique=new Set<string>()
  for(const first of guests){
    const steps=thursday(first)
    const a=replay({first,steps})
    const items=opportunities(a).filter(x=>x.id.startsWith('supper:'))
    const early=first===1||first===3?'story0-1':'story0-0'
    const b=replay({first,steps:[early,...steps]})
    assert.equal(a.now,dinnerHour)
    assert.equal(b.now,dinnerHour)
    assert.ok(items.length)
    assert.notEqual(items[0].label,opportunities(b).find(x=>x.id===items[0].id)!.label)
    for(const item of items){
      assert.ok(item.other&&item.other!==first)
      assert.equal(unique.has(item.label),false)
      unique.add(item.label)
    }
  }
  assert.equal(unique.size,8)
})
test('Friday acknowledges the dinner once. A reply from the opposite seat changes only the branch containing it.',()=>{
  let total=0
  for(const first of guests){
    const steps=thursday(first)
    const start=replay({first,steps})
    const options=opportunities(start).filter(a=>a.id.startsWith('supper:'))
    for(const a of options){
      const decision=[...steps,a.id]
      const s=replay({first,steps:decision})
      assert.throws(()=>execute(s,a.id))
      assert.throws(()=>execute(s,'turn:'+(a.other===2?3:2)))
      assert.equal(s.now,dinnerHour+a.minutes)
      for(const i of [0,1]){
        const file={version:1,first,steps:[...decision,'turn:'+a.other]}
        const branch=decode(JSON.stringify(file)).world
        const c=pending(branch)!
        assert.equal(c.place,'mina')
        assert.equal(c.from,first)
        assert.equal(c.to,a.other)
        const r=c.answers[i]
        file.steps.push('crossing-'+s.step+'-'+i,'turn:'+first)
        const result=decode(JSON.stringify(file)).world
        assert.ok(player(result).items.includes(r.give!))
        assert.equal(player(s).items.includes(r.give!),false)
        assert.ok(result.texts.some(t=>t.body===r.send&&t.from===a.other&&t.to===first))
        file.steps.push(...first===13?[]:['travel:h'+first+':bus'],'sleep','hour','hour','sleep','sleep')
        const later=decode(JSON.stringify(file)).world
        const next=later.log.filter(e=>e.title==='The morning after Mina’s')
        assert.equal(next.length,1)
        assert.equal(next[0].time,4*1440+540)
        assert.equal(next[0].who,first)
        assert.equal(later.texts.filter(t=>t.to===first&&t.body===next[0].text).length,1)
        assert.deepEqual(later,replay(file))
        assert.deepEqual(s,replay({first,steps:decision}))
        total++
      }
    }
  }
  assert.equal(total,16)
})
