import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rigidWorld} from '../src/structures/rigid'
import {type Q,length} from '../src/structures/model'
test('WASM contact impulse, angular response, static compounds, sleep and reset',async()=>{
  const world=await rigidWorld()
  try{
    const q:Q=[0,0,0,1]
    for(let pass=0;pass<3;pass++){
      world.compound({site:'floor',ground:true},[-6,6].map(x=>({p:[x,-1,0],q,size:[12,2,28]})))
      const piece=world.box({site:'A',piece:1},{p:[-6,11,0],q,size:[4,1,2]},
        {mass:8,v:[3,0,.1],w:[0,0,0],friction:.85,bounce:.045})
      world.impulse(piece,[-5,11,0],[0,4,0])
      assert.ok(length(world.pose(piece).w)>.1)
      let hits=0,peak=0
      for(let i=0;i<500;i++)for(const c of world.step(1/60)){
        assert.ok(c.a===piece||c.b===piece)
        assert.ok(Math.abs(c.point[1])<.32)
        hits++;peak=Math.max(peak,c.impulse)
      }
      const {p,v}=world.pose(piece)
      assert.ok(hits>0&&peak>60)
      assert.ok(p[1]>.47&&p[1]<1.1&&p[0]>-4.5)
      assert.ok(length(v)<.01&&!piece.native.IsActive())
      world.reset()
      assert.equal(world.count,0)
    }
  }finally{world.dispose()}
})
