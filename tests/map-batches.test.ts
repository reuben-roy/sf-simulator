import assert from 'node:assert/strict'
import {test} from 'node:test'
import {drawMapBatches} from '../src/map-batches'

test('replacing the map view cancels its pending paint and resumes shared detail', t=>{
  let now=0
  t.mock.method(performance,'now',()=>now)
  const frames=new Map<number,FrameRequestCallback>()
  let id=0
  Object.assign(globalThis,{
    requestAnimationFrame:(run:FrameRequestCallback)=>{frames.set(++id,run);return id},
    cancelAnimationFrame:(key:number)=>frames.delete(key),
  })
  t.after(()=>{
    Reflect.deleteProperty(globalThis,'requestAnimationFrame')
    Reflect.deleteProperty(globalThis,'cancelAnimationFrame')
  })
  function frame(){
    const [key,run]=frames.entries().next().value!
    frames.delete(key)
    run(now)
  }
  const paints:string[]=[]
  function* roads(){
    now+=5
    yield false
    now+=5
    yield true
  }
  const shared=roads()
  function* view(){
    yield* shared
    now+=5
    yield false
  }
  const close=drawMapBatches(view(),done=>paints.push('first '+done))
  assert.deepEqual(paints,['first false'])
  close()
  assert.equal(frames.size,0)
  drawMapBatches(view(),done=>paints.push('second '+done))
  frame()
  frame()
  assert.deepEqual(paints,['first false','second false','second true'])
  assert.equal(frames.size,0)
  drawMapBatches(shared,done=>paints.push('warm '+done))
  assert.equal(paints.at(-1),'warm true')
  assert.equal(frames.size,0)
})
