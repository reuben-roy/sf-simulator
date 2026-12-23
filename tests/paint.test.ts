import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lettering} from '../src/lettering'
import {execute, fresh, opportunities, replay, type World} from '../src/world'

const money=(w:World)=>w.people[9].cash+w.people[19].cash
function arrive(id:number){
  const w=fresh(id)
  execute(w,'travel:grove:bus')
  return w
}
test('finish, commission and handover survive reload for all three market perspectives',()=>{
  for(const id of [9,17,19]){
    for(const color of ['blue','cream','gilded']){
      const w=arrive(id)
      const order='letter:'+color
      const before=money(w),p=w.people[9].cash,b=w.people[19].cash
      assert.equal(lettering(w),'missing')
      execute(w,order)
      assert.equal(w.people[19].cash,b+90)
      assert.equal(w.people[9].cash,p-90)
      assert.equal(money(w),before)
      assert.throws(()=>execute(w,order))
      assert.equal(lettering(w),color)
      const run={first:id,steps:['travel:grove:bus',order]}
      assert.deepEqual(replay(run),w)
      const other=w.log.at(-1)!.other!
      execute(w,'turn:'+other)
      assert.equal(lettering(w),color)
      assert.equal(money(w),before)
      assert.deepEqual(replay({first:id,steps:[...run.steps,'turn:'+other]}),w)
    }
  }
})
test('leaving after a deposit leads to a temporary F and only the remaining $60 is due on return',()=>{
  const w=arrive(19)
  const before=money(w),b=w.people[19].cash
  const steps=['travel:grove:bus']
  function play(action:string){execute(w,action);steps.push(action)}
  play('letter:deposit')
  assert.equal(w.people[19].cash,b+30)
  assert.throws(()=>execute(w,'letter:deposit'))
  while(w.now<547)play('hour')
  assert.ok(!opportunities(w).some(a=>a.group==='event'))
  play('travel:park:walk')
  assert.throws(()=>execute(w,'letter:blue'))
  while(w.now<860)play('hour')
  assert.equal(lettering(w),'temporary')
  play('travel:grove:walk')
  const cash=w.people[19].cash
  play('letter:blue')
  assert.equal(lettering(w),'blue')
  assert.equal(w.people[19].cash,cash+60)
  assert.equal(money(w),before)
  assert.deepEqual(replay({first:19,steps}),w)
})
test('a passerby cannot collect a commission, nor can Bea repeatedly sell a late repair',()=>{
  const guest=arrive(3)
  assert.throws(()=>execute(guest,'letter:cream'))
  const w=arrive(19)
  while(w.now<855)execute(w,'hour')
  assert.equal(lettering(w),'temporary')
  assert.throws(()=>execute(w,'letter:gilded'))
})
