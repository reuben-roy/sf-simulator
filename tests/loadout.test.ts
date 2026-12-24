import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Loadout,nextWeapon,arsenal} from '../src/breakaway/loadout'

test('switching away from the launcher cannot bypass its cooldown or spend a different magazine',()=>{
  const kit=new Loadout()
  assert.equal(kit.selected,'rocket')
  assert.ok(kit.pull())
  kit.selected=nextWeapon(kit.selected)
  assert.equal(kit.selected,'machine')
  assert.ok(kit.pull())
  assert.equal(kit.rounds,44)
  kit.selected=nextWeapon(kit.selected)
  assert.equal(kit.selected,'scatter')
  assert.ok(kit.pull())
  assert.equal(kit.rounds,5)
  kit.selected=nextWeapon(kit.selected)
  assert.equal(kit.selected,'rocket')
  assert.ok(!kit.pull())
  kit.step(.72)
  assert.ok(!kit.pull())
  kit.selected='scatter'
  assert.ok(kit.pull())
  kit.step(.11);kit.selected='rocket'
  assert.ok(kit.pull())
  kit.selected='machine'
  assert.equal(kit.rounds,44)
  kit.reset()
  assert.equal(kit.selected,'rocket')
  kit.selected='scatter'
  assert.equal(kit.rounds,6)
})

test('automatic cadence and reload take the same game time at phone and desktop frame rates',()=>{
  for(const fps of [15,24,30,60,90,120,144]){
    const kit=new Loadout()
    kit.selected='machine'
    let shots=0
    for(let i=0;i<fps*3;i++){
      if(kit.pull())shots++
      kit.step(1/fps)
    }
    assert.equal(shots,36,String(fps))
    for(let i=0;i<fps;i++){
      if(kit.pull())shots++
      kit.step(1/fps)
    }
    assert.equal(shots,45)
    assert.equal(kit.rounds,0)
    assert.ok(kit.reload>0)
    assert.ok(!kit.pull())
    kit.selected='scatter'
    kit.step(arsenal.machine.reload)
    kit.selected='machine'
    assert.equal(kit.gauge,1)
    assert.equal(kit.rounds,45)
    assert.ok(kit.pull())
  }
})

test('a six-shell scattergun reload cannot fire on an empty chamber or cache a burst',()=>{
  const kit=new Loadout()
  kit.selected='scatter'
  for(let j=0;j<6;j++){
    assert.ok(kit.pull())
    assert.ok(!kit.pull())
    kit.step(.635)
  }
  assert.ok(kit.reload>0&&!kit.pull())
  for(let i=0;i<1600;i++)kit.step(1/60)
  assert.ok(kit.pull())
  assert.ok(!kit.pull())
  assert.equal(kit.rounds,5)
})
