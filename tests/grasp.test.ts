import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {gunzipSync} from 'node:zlib'
import {gripSculptures,grasp} from '../src/fingers'

const data=gunzipSync(readFileSync(new URL('../art/grasp.bin',import.meta.url)))
const src=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength) as ArrayBuffer

test('both hands keep contact with each grip and have a sound surface at the cuff',()=>{
  const models=gripSculptures(src)
  for(const [bike,straight] of [[false,false],[true,false],[false,true]]){
    const def=models[Number(bike)]
    const radius=bike?.021:.019
    const right=grasp(def,2,-1,bike,straight)
    const left=grasp(def,2,1,bike,straight)
    const r=right.getAttribute('position'),l=left.getAttribute('position')
    const nr=right.getAttribute('normal'),nl=left.getAttribute('normal')
    let close=0
    for(let i=0;i<r.count;i++){
      const x=l.getX(i),y=l.getY(i),z=l.getZ(i)
      assert.equal(x,-r.getX(i))
      assert.equal(y,r.getY(i))
      assert.equal(z,r.getZ(i))
      for(const n of [nr,nl]){
        assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.0001)
      }
      assert.ok(Math.abs(nr.getX(i)+nl.getX(i))<.0002)
      const d=bike?Math.hypot(y+.043*def.p[i*3],z*.9715+x*.237):
        Math.hypot(straight?x:Math.hypot(.176+x,y)-.176,z)
      // The rubber sleeve compresses slightly under load.
      assert.ok(d>radius-.0036)
      if(Math.abs(d-radius)<.0029)close++
    }
    assert.ok(close>319)
    right.dispose()
    left.dispose()
  }
  assert.throws(()=>gripSculptures(src.slice(0,-1)))
})
