import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {nailSurfaces} from '../src/manicure'
import {bottle,type Brushwork,capacity,keepsake,polish,simplifyMark,unit} from '../src/sisters'
import {availableStory,execute,fresh,opportunities,player,replay} from '../src/world'

const sunset:Brushwork={finger:4,tool:0,ink:1,path:[[unit(.21),unit(.37)]]}
const bridge:Brushwork={finger:4,tool:2,ink:7,path:[[unit(.34),unit(.43)]]}
const stroke:Brushwork={finger:1,tool:5,ink:2,path:[[0,0],[.3333333333333333,1],[1,0]]}
const design=[sunset,bridge,stroke]
const token='lacquer:'+bottle(design)
const gulls='lacquer:'+bottle([{...bridge,tool:7}])

test('the hand and all five trays of polish have a continuous surface above the towel',()=>{
  const buf=gunzipSync(readFileSync(new URL('../art/dee.bin',import.meta.url)))
  const raw=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength) as ArrayBuffer
  const {geometry,surfaces}=nailSurfaces(raw)
  assert.equal(surfaces.length,5)
  for(const g of [geometry,...surfaces]){
    const p=g.getAttribute('position'),n=g.getAttribute('normal')
    for(let i=0;i<p.count;i++){
      assert.ok(p.getY(i)>=(g===geometry?-.0001:.008))
      assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.0001)
    }
    for(const i of g.index!.array)assert.ok(i>=0&&i<p.count)
    if(g!==geometry){
      const uv=g.getAttribute('uv')
      assert.equal(uv.count,p.count)
      for(let i=0;i<p.count;i++)assert.ok(n.getY(i)>.25)
    }
    g.dispose()
  }
  assert.throws(()=>nailSurfaces(raw.slice(0,-1)))
})

test('a long line keeps its ends and fits in a timeline. Foreign or damaged designs are rejected',()=>{
  const path=simplifyMark(Array.from({length:300},(_,i)=>[unit(i/299),unit(.5-.5*Math.cos(i*.07))]))
  assert.equal(path.length,8)
  assert.equal(path[0][0],0);assert.equal(path[7][0],1)
  const all=design.concat({...stroke,path})
  assert.deepEqual(polish(bottle(all)),all)
  const maximum=bottle([sunset]).repeat(capacity/4)
  assert.equal(polish(maximum).length,43)
  assert.equal(replay({first:2,steps:['lacquer:'+maximum]}).flags.dee,maximum)
  for(const code of [maximum+'aaaa','___A','?!','5','z77','a8cc1234','59a_b','w0:2']){
    assert.throws(()=>polish(code))
    assert.throws(()=>replay({first:2,steps:['lacquer:'+code]}))
  }
  for(const bad of [{finger:5},{tool:-1},{ink:8},{path:[[1,2]]},{path:[]},{path:stroke.path}]){
    assert.throws(()=>bottle([{...bridge,...bad} as Brushwork]))
  }
  for(const first of [1,3,10,42])assert.throws(()=>replay({first,steps:[token]}))
})

test('Dee remembers a visit through a handoff, a reload and another day. The other timeline is untouched',()=>{
  const w=fresh(2),before=w.now
  assert.throws(()=>execute(w,gulls))
  execute(w,token)
  assert.equal(w.now,before+55)
  assert.equal(opportunities(w).some(a=>a.id==='routine'),false)
  assert.throws(()=>execute(w,token))
  assert.throws(()=>execute(w,gulls))
  const pair=['story0-0','turn:12','crossing-2-0','turn:2','travel:h2:bus','sleep']
  for(const step of pair)execute(w,step)
  assert.equal(w.flags.dee,bottle(design))
  execute(w,gulls)
  assert.equal(player(w).items.filter(i=>i===keepsake).length,1)
  assert.match(w.log.at(-1)!.text,/gull/)
  assert.deepEqual(replay({first:2,steps:[token,...pair,gulls]}),w)
  assert.equal(replay({first:2,steps:[token]}).flags.dee,bottle(design))
  const weekend=['story0-0','sleep','story1-1',...Array(5).fill('sleep')]
  assert.match(availableStory(replay({first:2,steps:[token,...weekend]}))!.text,/matching nails/)
  assert.doesNotMatch(availableStory(replay({first:2,steps:weekend}))!.text,/matching nails/)
})
