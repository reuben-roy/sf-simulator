import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {packCard,unpackCard,addMark,maxMarks,undoStroke,type Mark} from '../src/postcard'
import {cardAct,execute,replay,friends,player,mails} from '../src/world'

const steps=['travel:ferry:bus']
const layered='0612'
test('every four-color wash is replayable, including 54 additional marks',()=>{
  const pen=Array.from({length:maxMarks},(_,i)=>({x:i*.014,y:.51*(i%2),ink:(i>>1)%7,join:!!(i%2)}))
  for(const plain of [false,true]){
    const code=packCard({layers:plain?[]:[0,6,1,2],pen,plain})
    const art=unpackCard(code)
    assert.equal(art.pen.length,maxMarks)
    assert.equal(packCard(art),code)
    for(const [i,p]of art.pen.entries()){
      assert.ok(Math.abs(p.x-pen[i].x)<.004&&Math.abs(p.y-pen[i].y)<.004)
      assert.equal(p.join,pen[i].join)
      assert.equal(p.ink,pen[i].ink)
    }
    const w=replay({first:3,steps}),contact=friends(w)[2].id
    const token=cardAct(w,code,contact,3).id
    assert.ok(token.length<=180)
    execute(w,token)
    assert.deepEqual(replay({first:3,steps:steps.concat(token)}),w)
  }
  for(let n=0;n<7**4;n++){
    const code=n.toString(7).padStart(4,'0')
    assert.equal(packCard(unpackCard(code)),code)
  }
})

test('a line keeps its corners, lifting the brush breaks the path and undo clears only one stroke',()=>{
  const p:Mark[]=[]
  for(let i=0;i<=24;i++)addMark(p,{x:i*.03,y:.1,ink:4,join:true})
  for(let i=1;i<=14;i++)addMark(p,{x:.72,y:.1+i*.05,ink:4,join:true})
  assert.equal(p.length,3)
  assert.equal(p[0].join,false)
  assert.equal(p[1].y,.1)
  addMark(p,{x:0,y:.87,ink:4,join:false})
  addMark(p,{x:1,y:.93,ink:4,join:true})
  const art=unpackCard(packCard({layers:[],pen:p,plain:true}))
  undoStroke(art.pen)
  assert.equal(art.pen.length,3)
  undoStroke(art.pen)
  assert.deepEqual(art.pen,[])
})

test('the note and picture reach only the chosen friend, survive switching and stay in this timeline',()=>{
  const w=replay({first:3,steps})
  const before=w.now,price=player(w).cash
  const act=cardAct(w,layered,2,3)
  execute(w,act.id)
  assert.equal(w.now,before+35)
  assert.equal(player(w).cash,price)
  assert.equal(player(w).marks.postcard,0)
  assert.ok(player(w).items.includes('Ferry Building watercolor'))
  assert.equal(mails(w,1).filter(t=>t.card).length,0)
  assert.equal(mails(w,3).find(t=>t.card)?.card,layered)
  for(const token of [act.id,'localferry','card:1122:0:0'])assert.throws(()=>execute(w,token))
  execute(w,'turn:2')
  assert.equal(w.lead,2)
  const text=mails(w).find(t=>t.card)!
  assert.equal(text.from,3)
  assert.equal(text.card,layered)
  assert.match(text.body,/Thank you/)
  assert.equal(w.flags.card2,undefined)
  assert.deepEqual(w,replay({first:3,steps:steps.concat(act.id,'turn:2')}))
  assert.equal(replay({first:3,steps}).flags.card3,undefined)
})

test('private sketches stay in the bag. Invalid paper, duplicate days, wrong city blocks and false recipients are rejected',()=>{
  const w=replay({first:3,steps})
  const a=cardAct(w,layered)
  for(const data of ['----','----/AA','0237','2222xx','0101_01','0011E00','1111'+'AAA'.repeat(maxMarks+1),'','----AAA::','1002\n'])
    assert.throws(()=>cardAct(w,data))
  for(const s of [a.id+':','card:1052:0:1','card:1052:1:5','card:1052:42:1','card:1052:1:1.2','card:1052:3:1','card:1052:0'])
    assert.throws(()=>execute(w,s))
  assert.throws(()=>replay({first:3,steps:[a.id]}))
  execute(w,a.id)
  assert.equal(w.flags.card3,layered)
  assert.ok(!w.texts.find(t=>t.card))
  assert.throws(()=>execute(w,'turn:1'))
})
