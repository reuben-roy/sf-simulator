import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {wallUV} from '../src/curtain-wall'
import {type Site,emptyState} from '../src/structures/model'
import {capture,paneAt} from '../src/structures/facade'
import {Ledger} from '../src/structures/ledger'
import {Batch} from '../src/geometry'
import {ground} from '../src/terrain'
import {modelBuilding} from '../src/buildings'
import {elevation,wallStyle} from '../src/curtain-wall'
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
    for(const distance of [237,459,Infinity])assert.deepEqual(panels(b,distance).rows,close.rows)
    assert.ok(close.trim>far.trim)
    const seed=(Math.imul(b[1],50334163)^Math.imul(b[2],87363187))>>>0
    assert.ok(close.rows.every(v=>wallStyle(v)===elevation(seed,b===tower,false,b[0])))
  }
})

test('nearby reflections follow real edges, lose a collapsed storey and retire with their district',()=>{
  const field=new StreetReflections(1900,-1850)
  field.grade()
  field.road({a:[1881,-1850],b:[1932,-1850],dx:1,dz:0,len:51,width:5.2,name:'2nd St',major:false,seed:26})
  field.add(tower);field.add(loft)
  const first=new T.BufferGeometry()
  field.install(first)
  const u=reflectionUniforms()
  u.select(first)
  assert.equal(u.wallMap.value,field.texture)
  const data=field.texture.image.data as Float32Array
  const mid=data.length/3
  const grade=2*mid+4*(64*128+64)
  assert.ok(Math.abs(data[grade]-ground(field.origin.x+193.5,field.origin.y+193.5))<.001)
  assert.ok(data[grade+1]<-2)
  assert.ok(data[grade+4*128*4+1]>0)
  const top=ground(tower[1],tower[2])+tower[0]
  const own:number[]=[],other:number[]=[]
  for(let i=0;i<mid;i+=4){
    if(data[mid+i+3]===0)continue
    if(Math.abs(data[mid+i]-top)>.001){other.push(i);continue}
    assert.ok(Math.abs(data[i]-tower[1])===12&&Math.abs(data[i+1]-tower[2])===18)
    own.push(i)
  }
  assert.ok(own.length&&other.length)
  const cap=2*mid+4*(Math.floor((tower[2]-field.origin.y)/3)*128+Math.floor((tower[1]-field.origin.x)/3))
  assert.ok(Math.abs(data[cap+2]-top)<.001)
  const heights=other.map(i=>data[mid+i])
  field.lower(tower,30)
  assert.ok(own.every(i=>data[mid+i]===30))
  assert.equal(data[cap+2],30)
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

test('only the hit pane breaks, with the original local coordinates retained after a save',()=>{
  const site:Site={kind:'building',id:'tower',material:'steel',base:[12,2,9],size:[15,20,14],yaw:-.43}
  const walls=new Batch(),v=wallUV(0,11800312)
  walls.quad([9,6,16],[15,6,16],[15,14,16],[9,14,16],0xeeeeee,4,2,v,405)
  const {geometry,material}=walls.mesh(new T.MeshBasicMaterial({map:new T.Texture()}))
  const skin=capture(site,[{geometry,material,first:0,count:6}])
  assert.equal(paneAt(skin,[9,7,16]),undefined)
  assert.equal(paneAt(skin,[13.5,12,16]),undefined)
  assert.equal(paneAt(skin,[13.8,12,10]),undefined)
  const strike=paneAt(skin,[12.75,12,16])!
  assert.deepEqual(strike.slice(0,2),[407,v+1])
  assert.ok(Math.abs(strike[2]-.5)<.001&&Math.abs(strike[3]-.5)<.001)
  const first=new Ledger()
  assert.equal(first.markPane(site,strike)?.[4],0)
  const saved=JSON.parse(JSON.stringify(first.records.get(site.id)))
  assert.deepEqual(saved.state,emptyState(site))
  const next=new Ledger()
  next.restore(saved)
  const repeat=paneAt(skin,[12.82,12,16])!
  assert.equal(next.markPane(site,repeat)?.[4],1)
  assert.equal(next.markPane(site,repeat),undefined)
  assert.equal(next.records.get(site.id)?.panes?.length,1)
  assert.equal(next.markPane(site,paneAt(skin,[14.25,12,16])!)?.[4],0)
  const field=new StreetReflections(12,9)
  for(const pane of next.records.get(site.id)!.panes!)field.panes.write(pane)
  assert.equal(field.panes.count,2)
  assert.equal(field.panes.broken,1)
})
