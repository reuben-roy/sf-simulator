import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {frames,firstLook,exposure} from '../src/film'
import {availableStory,fresh,execute,player,replay,filmAct} from '../src/world'
import {decode} from '../src/saves'

test('Each of 88 selectable exposures has a complete WebP in the shipped reel',()=>{
  const data=readFileSync(new URL('../art/geary-film.bin',import.meta.url))
  assert.equal(data.readUInt32LE(0),frames)
  let start=4*(frames+1)
  for(let frame=0;frame<frames;frame++){
    const size=data.readUInt32LE(4*(frame+1))
    assert.equal(data.toString('ascii',start,start+4),'RIFF')
    assert.equal(data.readUInt32LE(start+4)+8,size)
    assert.equal(data.toString('ascii',start+8,start+12),'WEBP')
    start+=size
  }
  assert.equal(start,data.length)
})
test('Every frame can be selected and seen from both sides of the phone after export',()=>{
  for(let n=0;n<frames;n++){
    const a=filmAct(fresh(20),n)
    const steps=[a.id,'turn:26']
    const w=decode(JSON.stringify({version:1,first:20,steps})).world
    assert.equal(w.lead,26)
    assert.equal(w.now,480)
    assert.equal(w.texts.find(m=>m.from===20&&m.to===26)!.print,n)
    assert.equal(w.texts.find(m=>m.from===20&&m.to===26)!.body,exposure(n).body)
    assert.equal(w.crossings[0].frame,n)
    assert.ok(w.crossings[0].text.includes(exposure(n).memory))
    assert.equal(w.people[20].progress,1)
    assert.ok(w.people[20].items.includes(n<8?'Doorstep still':'Motorcycle still'))
    assert.deepEqual(w,replay({first:20,steps}))
  }
})
test('June can give Howard a caption or withhold screening permission in independent timelines',()=>{
  for(const choice of [0,1]){
    const steps=['print:43','turn:26','crossing-1-'+choice,'turn:20']
    const w=replay({first:20,steps})
    assert.equal(w.lead,20)
    assert.equal(w.texts.find(m=>m.index===3)!.from,26)
    assert.equal(w.texts.find(m=>m.index===3)!.to,20)
    assert.equal(w.texts.find(m=>m.index===3)!.body.includes('between us'),choice===1)
    assert.ok(player(w).items.includes(choice?'Private reel':'June’s caption'))
    w.now+=1440
    execute(w,'story1-0')
    w.now+=7*1440
    assert.equal(availableStory(w)?.options[0].label,choice?'Run the dance hall footage':'Read the caption as promised')
    execute(w,'story2-0')
    assert.ok(player(w).items.includes(choice?'Dance hall program':'Signed screening program'))
  }
})
test('Missing, forged and duplicate prints cannot change a timeline',()=>{
  for(const token of ['print:','print:9:5','print:-1','print:88','print:004','print:4.5','print:NaN','print:1e0','print:undefined']){
    const w=fresh(20)
    assert.throws(()=>execute(w,token))
    assert.deepEqual(w,fresh(20))
  }
  assert.throws(()=>execute(fresh(26),'print:3'))
  const w=replay({first:20,steps:['story0-0']})
  assert.equal(w.texts.find(m=>m.from===20&&m.to===26)!.print,firstLook)
  assert.throws(()=>execute(w,'print:2'))
  const invite=replay({first:20,steps:['story0-1']})
  assert.equal(invite.texts.filter(m=>m.print!==undefined).length,0)
  assert.throws(()=>execute(invite,'print:2'))
})
