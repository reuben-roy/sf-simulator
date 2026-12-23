import test from 'node:test'
import assert from 'node:assert/strict'
import {aim,aimFor,checkDrop,release,rig,poseAt,tickRig,toys,chute,serial,nameplate,prizeName} from '../src/claw'
import {execute,replay,fresh,player,opportunities,arcadePass} from '../src/world'
import {pending} from '../src/crossings'

test('the left finger misses on centre and a nudge can catch every prize at different frame rates',()=>{
  for(const [i,prize] of toys.entries()){
    const miss=serial(prize.x,prize.z)
    assert.equal(checkDrop(miss).index,-1)
    assert.equal(checkDrop(miss).correction,'right')
    const hit=checkDrop(aimFor(i))
    assert.equal(hit.index,i)
    for(const fps of [24,60,120]){
      const k=rig()
      aim(k,prize.x,prize.z)
      assert.ok(release(k))
      assert.equal(release(k),false)
      for(let j=0;j<3*fps;j++)tickRig(k,1/fps)
      assert.equal(k.drop,-1)
      assert.equal(k.winner,-1)
      aim(k,hit.x,hit.z)
      assert.ok(release(k))
      let highest=0,lowest=1
      for(let j=0;j<5*fps;j++){
        tickRig(k,1/fps)
        const {gripX,prizeY,prizeX,prizeZ,t}=poseAt(k)
        if(t>1.53&&t<1.641)assert.ok(Math.abs(gripX-prize.x)<.001)
        if(prizeY<-.19)assert.ok(Math.hypot(prizeX-chute.x,prizeZ-chute.z)<.005)
        highest=Math.max(prizeY,highest);lowest=Math.min(prizeY,lowest)
      }
      assert.ok(highest>.376&&lowest<-.58)
      assert.equal(k.winner,i)
      assert.equal(k.code,miss+aimFor(i))
      assert.equal(release(k),false)
    }
  }
})

const win='claw:r1'+serial(0,-.015)+aimFor(9)
test('Rina, Cal and one rabbit can share two different weeks without copying a toy',()=>{
  const w=replay({first:17,steps:[win]})
  const item=nameplate(w.mascot!)
  assert.ok(w.people[17].items.includes(item))
  assert.equal(w.lead,17)
  assert.ok(!arcadePass(w,true))
  const follow=[win,'turn:14']
  const cal=replay({first:17,steps:follow})
  assert.equal(w.texts.at(-1)?.to,14)
  assert.equal(pending(cal)?.object,'mascot')
  for(const choice of [0,1]){
    const steps=[...follow,'crossing-1-'+choice]
    const branch=replay({first:17,steps})
    assert.equal(branch.mascot?.choice,choice)
    assert.equal(branch.texts.at(-1)?.to,17)
    for(let i=0;i<7;i++){
      for(const name of ['sleep','hour','hour']){
        execute(branch,name)
        steps.push(name)
      }
      const owner=(choice?[14,17,17,14,14,14,17]:[14,14,17,17,14,14,17])[i]
      assert.equal(branch.mascot?.owner,owner)
      assert.ok(branch.people[owner].items.includes(item))
      assert.ok(!branch.people[31-owner].items.includes(item))
    }
    assert.deepEqual(replay({first:17,steps}),branch)
    assert.equal(w.mascot?.choice,undefined)
  }
})

test('a round costs one dollar in the yard. The try list, daily limit and partner are checked on replay',()=>{
  const w=fresh(8)
  execute(w,'travel:yard:bus')
  const cash=player(w).cash
  assert.equal(arcadePass(w)?.id,'localyard')
  const code=aimFor(2)
  for(const invalid of [win,'claw:y1'+code,'claw:y0'+code+code,'claw:y0zzzz','claw:y0_','claw:y0'+code.slice(1)])
    assert.throws(()=>execute(w,invalid))
  assert.equal(player(w).cash,cash)
  execute(w,'claw:y0'+code)
  assert.equal(cash-1,player(w).cash)
  assert.ok(player(w).items.includes(prizeName(2)))
  assert.equal(arcadePass(w),undefined)
  assert.throws(()=>execute(w,'claw:y0'+code))
  const r=fresh(17)
  execute(r,'claw:r0'+serial(.009,.089))
  assert.equal(r.mascot,undefined)
  assert.equal(player(r).items.length,1)
  assert.ok(!opportunities(r).some(a=>a.id==='routine'))
})

test('a long arcade session still fits in a replayable save',()=>{
  const k=rig()
  const p=toys[0]
  for(let i=0;i<77;i++){
    aim(k,p.x,p.z)
    release(k)
    tickRig(k,3)
  }
  const spot=checkDrop(aimFor(6))
  aim(k,spot.x,spot.z)
  release(k)
  tickRig(k,5)
  assert.equal(k.tries,78)
  const win='claw:r0'+k.code
  const w=replay({first:17,steps:[win]})
  assert.ok(player(w).items.includes(prizeName(6)))
})
