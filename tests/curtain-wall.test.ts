import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {ground} from '../src/terrain'
import {modelBuilding} from '../src/buildings'
import {curtainStride,elevation,wallUV} from '../src/curtain-wall'
import {StreetReflections,reflectionUniforms} from '../src/street-reflections'

const tower=[112,1911,-1816,-12,-18,12,-18,12,18,-12,18]
const loft=[23,1878,-1863,-11,-8,11,-8,11,8,-11,8]
function panels(b:number[],distance:number){
  const walls=new Batch(),solid=new Batch()
  modelBuilding(b,walls,solid,distance,[])
  const mesh=walls.mesh(new T.MeshLambertMaterial({map:new T.Texture()}))
  const uv=mesh.geometry.getAttribute('uv')
  const rows:number[]=[]
  for(let i=0;i<uv.count;i++)if(uv.getY(i)<-3000)rows.push(uv.getY(i))
  return {rows,trim:solid.count}
}

test('2nd Street offices and lofts retain the same windows when the trim changes detail',()=>{
  for(const b of [tower,loft]){
    const close=panels(b,42),far=panels(b,156)
    assert.equal(close.rows.length,4*6)
    assert.deepEqual(close.rows,far.rows)
    assert.ok(close.trim>far.trim)
    const seed=(Math.imul(b[1],50334163)^Math.imul(b[2],87363187))>>>0
    const start=wallUV(elevation(seed,b===tower,false,b[0]))
    assert.ok(close.rows.every(v=>v>=start&&v<start+curtainStride))
  }
})

test('nearby reflections follow real edges, lose a collapsed storey and retire with their district',()=>{
  const field=new StreetReflections(1900,-1850)
  field.add(tower);field.add(loft)
  const first=new T.BufferGeometry()
  field.install(first)
  const u=reflectionUniforms()
  u.select(first)
  assert.equal(u.wallMap.value,field.texture)
  const data=field.texture.image.data as Float32Array
  const mid=data.length/2
  const top=ground(tower[1],tower[2])+tower[0]
  const own:number[]=[],other:number[]=[]
  for(let i=0;i<mid;i+=4){
    if(data[mid+i+3]===0)continue
    if(Math.abs(data[mid+i]-top)>.001){other.push(i);continue}
    assert.ok(Math.abs(data[i]-tower[1])===12&&Math.abs(data[i+1]-tower[2])===18)
    own.push(i)
  }
  assert.ok(own.length&&other.length)
  const heights=other.map(i=>data[mid+i])
  field.lower(tower,30)
  assert.ok(own.every(i=>data[mid+i]===30))
  assert.deepEqual(other.map(i=>data[mid+i]),heights)
  let released=false
  field.texture.addEventListener('dispose',()=>released=true)
  const replacement=new StreetReflections(250,-70),second=new T.BufferGeometry()
  replacement.install(second)
  assert.equal(u.wallMap.value,field.texture)
  first.dispose()
  assert.ok(released)
  u.select(second);u.select(first)
  assert.equal(u.wallMap.value,replacement.texture)
  second.dispose()
})
