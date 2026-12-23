import test from 'node:test'
import assert from 'node:assert/strict'
import {companion,drying,freshClay,glazes,packClay,pullClay,refine,throwPot,ticket,unpackClay,vesselName,widthAt} from '../src/pottery'
import {execute,fresh,opportunities,player,potteryPass,replay} from '../src/world'
import {pending} from '../src/crossings'

test('dragging clay never folds a wall or breaks its firing ticket',()=>{
  let v=freshClay()
  for(let i=0;i<1800;i++){
    const level=i%9
    v=pullClay(v,level,136*Math.cos(i*.023),72*Math.sin(i*.123))
    v.glaze=i%glazes.length
    v.bands=i*319%4096
    if(i%13===0)v=refine(v)
    assert.deepEqual(unpackClay(packClay(v)),v)
    for(let row=0;row<8;row++){
      const a=v.wall[row],b=v.wall[row+1]
      for(let j=0;j<10;j++){
        const r=widthAt(v,(row+j*.1)/8)
        assert.ok(r>=Math.min(a,b)-.001&&r<=Math.max(a,b)+.001)
      }
    }
  }
  for(const v of ['0000000000000000000000000','Zn','Z'.repeat(25),'',packClay(freshClay())+'f'])
    assert.throws(()=>unpackClay(v))
})
const code=packClay({...pullClay(freshClay(),8,32,25),bands:52,glaze:1})

test('Vivian can leave a bowl, hear June’s version and collect their work after reload',()=>{
  const a=fresh(6)
  const fire=throwPot(a,potteryPass(a),code,true)
  const first=[fire.id]
  execute(a,fire.id)
  const p=drying(a)!
  assert.equal(p.ready,1440+540)
  assert.equal(player(a).marks.routine,0)
  assert.ok(player(a).items.includes(ticket(p)))
  assert.ok(!opportunities(a).find(a=>a.id.startsWith('collect-pot-')))
  assert.throws(()=>execute(a,fire.id))
  assert.throws(()=>execute(a,'collect-pot-1'))
  assert.deepEqual(replay({first:6,steps:first}),a)
  const together=[...first,'turn:26']
  const june=replay({first:6,steps:together})
  assert.equal(pending(june)?.object,'stoneware')
  for(const i of [0,1]){
    const steps=[...together,'crossing-1-'+i,'turn:6','travel:h6:bus','sleep','hour','hour']
    const b=replay({first:6,steps})
    assert.equal(companion(b,drying(b)!),i)
    assert.equal(b.texts.filter(m=>m.from===26&&m.to===6).length,1)
    const pickup=opportunities(b).find(x=>x.id.startsWith('collect-pot-'))!
    assert.match(pickup.outcome,i===0?/gravy boat/:/olives/)
    execute(b,pickup.id)
    assert.ok(!drying(b))
    assert.ok(!player(b).items.includes(ticket(p)))
    assert.ok(player(b).items.includes(vesselName(p)))
    assert.throws(()=>execute(b,pickup.id))
    assert.deepEqual(replay({first:6,steps:steps.concat(pickup.id)}),b)
  }
  assert.equal(companion(a,p),undefined)
})
test('visiting artists pay once, leave work in Dogpatch and can only collect their own pieces',()=>{
  const steps=['travel:workshop:bus']
  const w=replay({first:8,steps})
  const a=potteryPass(w)
  assert.equal(a?.id,'studio-class')
  assert.throws(()=>throwPot(w,a,code,true))
  const cost=player(w).cash
  const token=throwPot(w,a,code,false).id
  for(const bad of [token+'0',token.slice(0,-1),token.toUpperCase(),'pot:0'+code.slice(0,-4)+'zzzz'])
    assert.throws(()=>execute(w,bad))
  execute(w,token)
  assert.equal(player(w).cash,cost-6)
  assert.equal(drying(w)?.code,code)
  assert.throws(()=>execute(w,token))
  const next=steps.concat(token,'travel:h8:bus','sleep','hour','hour')
  const home=replay({first:8,steps:next})
  assert.throws(()=>execute(home,'collect-pot-2'))
  execute(home,'travel:workshop:bus')
  execute(home,'collect-pot-2')
  assert.equal(drying(home),undefined)
  assert.ok(player(home).items.includes(vesselName(w.pottery![0])))
  assert.ok(potteryPass(home))
})
