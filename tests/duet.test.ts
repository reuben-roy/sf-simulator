import assert from 'node:assert/strict'
import {test} from 'node:test'
import {doors,lastSong,saturdayRun} from '../src/saturday'
import {callFor,Duet,duetAct,partner} from '../src/turns'
import {execute,replay,whereabouts} from '../src/world'
import {waltzStep} from '../src/dance'

test('giving Noa the job frees Doreen for one duet with Cora',()=>{
  for(const who of [10,28]){
    const run=saturdayRun(who)
    if(who===10)run.steps.push('saturday:noa')
    const before=replay(run)
    assert.equal(partner(before),0)
    assert.throws(()=>duetAct(before,'100'))
    run.steps.push('saturday:doors')
    const w=replay(run)
    const other=who===10?28:10
    assert.equal(partner(w),other)
    assert.equal(whereabouts(w,other).key,'hall')
    assert.throws(()=>execute(w,'duet:222'))
    assert.throws(()=>execute(w,'duet:1111'))
    for(const script of ['000','001','11-','-11','---']){
      const play=structuredClone(w)
      execute(play,'duet:'+script)
      assert.equal(play.now,doors+10)
      assert.equal(play.wedding?.duet?.length,3)
      assert.deepEqual(play,replay({...run,steps:[...run.steps,'duet:'+script]}))
      execute(play,'turn:'+other)
      assert.equal(play.lead,other)
      assert.equal(partner(play),0)
      assert.throws(()=>execute(play,'duet:111'))
      assert.equal(play.bonds['10/28'],(w.bonds['10/28']??0)+2)
      assert.equal(play.texts.at(-1)?.from,other)
    }
    w.flags.elbows='no'
    execute(w,'duet:---')
    assert.equal(w.wedding?.duet,'000')
  }
  const run=saturdayRun(10)
  run.steps.push('saturday:doreen','saturday:doors')
  const working=replay(run)
  assert.equal(partner(working),0)
  const late=saturdayRun(10)
  late.steps.push('saturday:noa','saturday:doors','hour','hour','hour')
  const w=replay(late)
  assert.ok(w.now>=lastSong)
  assert.equal(partner(w),0)
})

test('choices made on the beat apply only to upcoming steps and reset for the next take',()=>{
  const d=new Duet(true)
  assert.equal(d.script,'---')
  assert.equal(d.routine,'001')
  for(const [time,cue] of [[-3,0],[4,0],[5,1],[16,1],[17,2],[28,2],[29,-1],[40,-1]]){
    assert.equal(callFor(time),cue)
  }
  d.call(2,1);d.call(12,1);d.call(20,0);d.call(35,1)
  assert.equal(d.script,'110')
  d.reset()
  assert.equal(d.routine,'001')
})
test('all eight choices of steps stay on the floor, without an abrupt spin on the last turn',()=>{
  for(let j=0;j<8;j++)for(const side of [1,-1] as const){
    const script=j.toString(2).padStart(3,'0')
    let last=waltzStep(0,side,script)
    for(let i=1;i<=36*12;i++){
      const next=waltzStep(i*.04,side,script)
      const omega=Math.abs(Math.atan2(Math.sin(next.yaw-last.yaw),Math.cos(next.yaw-last.yaw)))/.04
      assert.ok(omega<2,script+' spiked at '+i)
      assert.ok(next.rise>=-.14&&next.rise<=0)
      assert.ok(Math.hypot(next.x-last.x,next.z-last.z)<.055)
      assert.ok(Math.min(...next.feet.map(f=>f.y))<.101)
      last=next
    }
    assert.ok(Math.abs(Math.sin(last.yaw))<.0001)
  }
})
