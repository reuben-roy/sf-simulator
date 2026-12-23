import assert from 'node:assert/strict'
import {test} from 'node:test'
import {type Cut,atWindow,patterns,takeHome,windowCard,decodeBake,encodeBake,recipeFor} from '../src/bakebook'
import {loafSurface} from '../src/crust'
import {bakeState,hasFruit} from '../src/peaches'
import {execute,replay,player} from '../src/world'

const trip='travel:bread:bus',cross=encodeBake({heat:1,cut:patterns.Cross,oblong:false})
const show='bake:'+cross+':1'
const keep='bake:'+encodeBake({heat:2,oblong:true,cut:[[-.522,.171,.773,-.154]]})+':0'

test('every pattern changes the surface of the bread and keeps its score after a fold and a reload',()=>{
  const surface=loafSurface(84)
  const pos=surface.geo.getAttribute('position')
  const color=surface.geo.getAttribute('color')
  const samples=new Set<string>()
  for(const oblong of [true,false])for(const heat of [0,1,2])for(const cut of Object.values(patterns)){
    const recipe={oblong,heat,cut}
    const code=encodeBake(recipe)
    const decoded=decodeBake(code)
    assert.equal(encodeBake(decoded),code)
    assert.equal(decoded.oblong,oblong)
    assert.equal(decoded.heat,heat)
    decoded.cut.flat().forEach((n,i)=>assert.ok(Math.abs(n-cut.flat()[i])<=1/63))
    surface.prepare(decoded)
    surface.shape(0)
    const raw=pos.getY(0)
    surface.shape(0,.35,-.2,.5)
    assert.ok(pos.getY(0)<raw)
    surface.shape(1)
    assert.ok(pos.getY(0)>raw)
    for(const attr of [pos,color,surface.geo.getAttribute('normal')])assert.ok(attr.array.every(Number.isFinite))
    samples.add(pos.array.filter((_,i)=>i%37===0).join()+'|'+color.array.slice(0,3).join())
  }
  assert.equal(samples.size,24)
  surface.geo.dispose()
})

test('up to sixteen freehand cuts survive a save and cannot escape the dough',()=>{
  const cut:Cut[]=Array.from({length:16},(_,i)=>[-.516,.75-i*.1,.39,.631-i*.078])
  const recipe={heat:0,oblong:true,cut}
  const code=encodeBake(recipe)
  assert.equal(code.length,66)
  assert.equal(decodeBake(code).cut.length,16)
  assert.equal(encodeBake(decodeBake(code)),code)
  const token='bake:'+code+':0'
  const w=replay({first:3,steps:[trip,token]})
  assert.equal(recipeFor(w,takeHome)?.code,code)
  for(const pair of [[-1,-1,-1,1],[0,0,0,0],[NaN,0,1,1],[0,0,2,0],[0,0,0,.001]] as Cut[])
    assert.throws(()=>encodeBake({...recipe,cut:[pair]}))
  for(const bad of [[],[...cut,cut[0]]])assert.throws(()=>encodeBake({...recipe,cut:bad}))
  for(const s of ['','r0','o4abcd','o0aaaa',code+'jdj',code+'aaaa',code+'\n','r0pppp','r0💙💙'])
    assert.throws(()=>decodeBake(s))
  for(const t of [token+':',token+'1',token.slice(0,-2),token.slice(0,-1)+'2','bake:','bake:o2zzzz:1'])
    assert.throws(()=>replay({first:3,steps:[trip,t]}))
})

test('only one Early Bird visit per day, committed at the bench, with independent take-home and window cards',()=>{
  assert.throws(()=>replay({first:3,steps:[show]}))
  const w=replay({first:3,steps:[trip]})
  const start=w.now,cash=player(w).cash
  execute(w,show)
  assert.equal(w.now,start+35)
  assert.equal(player(w).cash,cash)
  assert.equal(player(w).visits.bread,1)
  assert.ok(player(w).items.includes(windowCard))
  assert.equal(recipeFor(w,takeHome),undefined)
  assert.equal(recipeFor(w,windowCard)?.code,cross)
  assert.throws(()=>execute(w,keep))
  assert.throws(()=>execute(w,'localbread'))
  const steps=[trip,show,...Array(24).fill('hour'),keep]
  const tomorrow=replay({first:3,steps})
  assert.equal(atWindow(tomorrow),undefined)
  assert.deepEqual(recipeFor(tomorrow,windowCard),recipeFor(w,windowCard))
  assert.equal(recipeFor(tomorrow,takeHome)?.code,keep.split(':')[1])
  assert.ok([takeHome,windowCard].every(s=>player(tomorrow).items.includes(s)))
  assert.deepEqual(tomorrow,replay({first:3,steps:JSON.parse(JSON.stringify(steps))}))
})

test('Wes sees Grace’s work for 24 hours and can make his own bread without erasing hers',()=>{
  const steps=[trip,show,'talk:8','turn:8']
  const w=replay({first:3,steps})
  assert.equal(w.lead,8)
  assert.equal(recipeFor(w,windowCard),undefined)
  assert.deepEqual(atWindow(w),{code:cross,id:3,when:535})
  execute(w,keep)
  assert.deepEqual(atWindow(w),{code:cross,id:3,when:535})
  assert.ok(player(w).items.includes(takeHome))
  assert.deepEqual(w,replay({first:3,steps:[...steps,keep]}))
  assert.equal(atWindow({...w,now:535+1439})?.id,3)
  assert.equal(atWindow({...w,now:535+1440}),undefined)
  const replacement=replay({first:3,steps:[...steps,show]})
  assert.equal(atWindow(replacement)?.id,8)
  assert.equal(recipeFor(replacement,windowCard,3)?.when,535)
  assert.equal(recipeFor(replacement,windowCard,8)?.when,600)
  assert.equal(atWindow(replay({first:3,steps:[trip,keep]})),undefined)
})

test('a delivery waits for its recipient and the shelf life starts when the baker answers',()=>{
  const before=['travel:grove:bus','fruit:345:1','turn:8']
  const pending=replay({first:19,steps:before})
  assert.equal(bakeState(pending),'waiting')
  assert.equal(hasFruit(pending,6),true)
  for(const [i,food,hours]of [[0,'tarts',16],[1,'jam',72]] as const){
    const w=replay({first:19,steps:[...before,'hour','crossing-2-'+i]})
    assert.equal(bakeState(w),food)
    const then=w.crossings.at(-1)!.answeredAt!
    assert.ok(then>=pending.now+60)
    assert.equal(bakeState({...w,now:then+hours*60-1}),food)
    assert.equal(bakeState({...w,now:then+hours*60}),'sold')
    assert.equal(hasFruit(w,0),true)
    assert.equal(hasFruit(w,1),false)
  }
})
