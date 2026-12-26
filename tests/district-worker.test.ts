import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {modelBuilding} from '../src/buildings'
import {districtMesh,outerBuilding,type DistrictRequest} from '../src/district-buffers'
import {districtClient} from '../src/district-client'
import {buildOuterDistrict} from '../src/district-worker'
import {Batch} from '../src/geometry'
import {pierceHouse} from '../src/hill-parcels'

const request:DistrictRequest={
  id:1,x:0,z:0,
  outer:[[9,170,0,-8,-8,8,-8,8,8,-8,8],[51,260,40,-5,-5,7,-6,9,8,-4,9]],
  sky:[[71,610,24,-8,-8,8,-8,8,8,-8,8]],
}

test('the district worker transfers the same packed triangles and bounds as local buildings',()=>{
  assert.ok(outerBuilding(request.outer[0],170))
  assert.equal(outerBuilding(request.outer[0],169.99),false)
  assert.equal(outerBuilding(pierceHouse,350),false)
  assert.equal(outerBuilding([12,1602,5843],193),false)
  const {data,transfer}=buildOuterDistrict(structuredClone(request))
  const out=structuredClone(data,{transfer})
  assert.equal(data.walls.position.byteLength,0)
  const paint=new T.MeshLambertMaterial(),windows=new T.MeshLambertMaterial({map:new T.Texture()})
  const solid=new Batch(),walls=new Batch(),far=new Batch(),sky=new Batch()
  for(const b of request.outer)modelBuilding(b,walls,solid,Math.hypot(b[1],b[2]),[])
  for(const b of request.sky)modelBuilding(b,sky,far,Infinity,[])
  for(const [source,material,buffers,shadow] of [
    [solid,paint,out.solid,true],[walls,windows,out.walls,true],
    [far,paint,out.far,false],[sky,windows,out.windows,false],
  ] as const){
    const expected=source.mesh(material,shadow)
    const mesh=districtMesh(buffers,material,shadow)
    assert.equal(mesh.material,expected.material)
    assert.equal(mesh.castShadow,expected.castShadow)
    assert.equal(mesh.receiveShadow,expected.receiveShadow)
    expected.geometry.computeBoundingSphere()
    assert.deepEqual(mesh.geometry.boundingSphere,expected.geometry.boundingSphere)
    assert.deepEqual(Object.keys(mesh.geometry.attributes),Object.keys(expected.geometry.attributes))
    for(const [name,attr] of Object.entries(mesh.geometry.attributes)){
      const local=expected.geometry.getAttribute(name)
      assert.deepEqual(attr.array,local.array)
      assert.equal(attr.itemSize,local.itemSize)
      assert.equal(attr.normalized,local.normalized)
    }
  }
})

test('one request at a time, stale replies ignored, failure releases staged fallback',async()=>{
  let terminated=false
  const instance={postMessage(){},terminate(){terminated=true}} as unknown as Worker
  const client=districtClient(async()=>instance)
  await Promise.resolve()
  assert.equal(client.start(request),undefined)
  instance.onmessage!(new MessageEvent('message',{data:'ready'}))
  const first=client.start(request)!
  assert.equal(client.start(request),undefined)
  const {data}=buildOuterDistrict({...request,id:first.id})
  instance.onmessage!(new MessageEvent('message',{data}))
  assert.equal(first.buffers,data)
  const next=client.start(request)!
  instance.onmessage!(new MessageEvent('message',{data}))
  assert.equal(next.pending,true)
  instance.onmessageerror!(new MessageEvent('messageerror'))
  assert.equal(next.pending,false)
  assert.equal(next.buffers,undefined)
  assert.ok(terminated)
  assert.equal(client.start(request),undefined)
})

test('transfer leaves the original street available for a local fallback',async()=>{
  const {buildStreet}=await import('../src/district-worker')
  const batch=new Batch()
  for(let i=0;i<3200;i++)batch.box(i%100-50,0,Math.floor(i/100)-16,1,2,1,0x243689)
  const vertices=batch.copyVertices()
  const {data,transfer}=buildStreet(structuredClone({id:1,x:0,z:0,vertices},{transfer:[vertices.buffer]}))
  const out=structuredClone(data,{transfer})
  const material=new T.MeshLambertMaterial()
  const fallback=batch.mesh(material)
  assert.equal(vertices.byteLength,0)
  assert.ok(out.cells.length>1)
  assert.equal(out.cells.reduce((n,c)=>n+c.indices.length,0),fallback.geometry.attributes.position.count)
  assert.deepEqual(out.street.position,fallback.geometry.attributes.position.array)
})
