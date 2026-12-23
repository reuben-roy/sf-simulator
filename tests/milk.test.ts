import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crema,sampler,example,pourFrom,savePour,milkSlip} from '../src/milk'
import {addMark,undoStroke,type Mark} from '../src/postcard'
import {execute,replay,fresh,player} from '../src/world'

const trip='travel:cafe:bus'
test('a paid pour gives the same image as the stamp on the next load',()=>{
  const signatures=new Set<number>()
  for(const i of sampler.keys()){
    const line=example(i)
    const c=crema(103),clean=crema(103)
    for(let j=0;j<line.length;j+=6)c.render(line.slice(0,j))
    const sealed=c.render(line)
    signatures.add(sealed.reduce((n,v)=>n+v,0))
    const token='latte:'+savePour(line)
    assert.ok(token.length<=180)
    const w=replay({first:42,steps:[trip,token]})
    const before=replay({first:42,steps:[trip]})
    assert.equal(w.now,before.now+10)
    assert.equal(player(w).cash,player(before).cash-5)
    assert.ok(player(w).items.includes(milkSlip))
    assert.deepEqual(clean.render(pourFrom(w.flags.latte42)),sealed)
    assert.throws(()=>execute(w,token))
    assert.throws(()=>execute(before,token+':duplicate'))
  }
  assert.equal(signatures.size,4)
})

test('a freehand pull moves foam, then undo restores each pour exactly',()=>{
  const line:Mark[]=[],c=crema(116),fresh=crema(116)
  const append=(xs:number[],ink:number)=>{
    for(const [i,x] of xs.entries()){
      addMark(line,{x:Math.round(x*127)/127,y:54/127,ink,join:!!i})
      c.render(line)
    }
    return c.render(line).slice()
  }
  const dot=append([.33,.386,.45,.523,.562],0)
  const thin=append([.22,.565,.616],1)
  const pull=append([.271,.622],2)
  assert.notDeepEqual(thin,pull)
  assert.deepEqual(pull,fresh.render(pourFrom(savePour(line))))
  undoStroke(line)
  assert.deepEqual(c.render(line),thin)
  undoStroke(line)
  assert.deepEqual(c.render(line),dot)
  undoStroke(line)
  assert.deepEqual(c.render(line),fresh.render([]))
})

test('no one can buy a phantom coffee, draw outside the cup, or spend more than they have',()=>{
  const w=fresh(1)
  const word='latte:'+savePour(example(1))
  assert.throws(()=>execute(w,word))
  execute(w,trip)
  assert.throws(()=>execute(w,'latte:'))
  assert.throws(()=>savePour([{ink:2,x:.44,y:.59,join:false}]))
  assert.throws(()=>savePour([{ink:0,x:.042,y:.923,join:false}]))
  player(w).cash=4
  const unchanged=structuredClone(w)
  assert.throws(()=>execute(w,word))
  assert.deepEqual(w,unchanged)
})
