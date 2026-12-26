import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {grass,prepareGrass} from '../src/grass'
import type {Outdoors} from '../src/outdoors'
import {start} from '../src/panhandle'
import {streetCells} from '../src/street-cells'
import {ground,streets} from '../src/terrain'

function view(x:number,z:number,angle:number){
  const camera=new T.PerspectiveCamera(65,16/9,.05,8000)
  camera.position.set(x,ground(x,z)+1.7,z)
  camera.rotation.y=angle
  camera.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
}

test('street cells retain every whole triangle and its shadow even across boundaries',()=>{
  const batch=new Batch()
  for(let i=0;i<4096;i++)batch.box((i%64-32)*7,0,Math.floor(i/64-32)*7,5,8,9,0xcccccc)
  const source=batch.mesh(new T.MeshLambertMaterial())
  const cells=streetCells(source,0,0)
  assert.ok(cells.length>1&&cells.length<=36)
  const seen:number[]=[]
  const point=new T.Vector3()
  for(const cell of cells){
    assert.ok(cell.castShadow&&cell.receiveShadow)
    assert.equal(cell.material,source.material)
    const {attributes,index,boundingSphere}=cell.geometry
    for(const [name,attribute] of Object.entries(attributes))assert.equal(attribute,source.geometry.attributes[name])
    assert.ok(index&&boundingSphere)
    for(let i=0;i<index.count;i+=3){
      const first=index.getX(i)
      seen.push(first)
      for(let k=0;k<3;k++){
        assert.equal(index.getX(i+k),first+k)
        point.fromBufferAttribute(attributes.position,first+k)
        assert.ok(boundingSphere.distanceToPoint(point)<1e-6)
      }
    }
  }
  assert.deepEqual(seen.sort((a,b)=>a-b),Array.from({length:4096*12},(_,i)=>3*i))
  const frustum=view(0,0,0)
  assert.ok(cells.filter(c=>frustum.intersectsObject(c)).length<cells.length)
})

test('small meshes stay intact and indexed terrain shares its original vertices',()=>{
  const small=new T.Mesh(new T.BoxGeometry())
  assert.deepEqual(streetCells(small,0,0),[small])
  const terrain=new T.Mesh(new T.PlaneGeometry(12000,12000,160,160).rotateX(-Math.PI/2))
  const cells=streetCells(terrain,0,0)
  assert.ok(cells.length>1)
  const triangles=(mesh:T.Mesh)=>{
    const index=mesh.geometry.index!
    return Array.from({length:index.count/3},(_,i)=>[index.getX(i*3),index.getX(i*3+1),index.getX(i*3+2)].join(','))
  }
  assert.deepEqual(cells.flatMap(triangles).sort(),triangles(terrain).sort())
})

test('Panhandle grass culls offscreen blades and bounds their wind and height changes',()=>{
  const [x,z]=start
  const paint=new T.MeshLambertMaterial()
  prepareGrass(paint,{} as Outdoors)
  const patches=grass(x,z,streets(),paint)!
  const point=new T.Vector3()
  let total=0,visible=0
  for(const patch of patches){
    const {instanceCount,attributes,boundingSphere}=patch.geometry
    assert.equal(instanceCount,attributes.tuft.count)
    assert.equal(instanceCount,attributes.spin.count)
    assert.ok(patch.receiveShadow&&boundingSphere)
    for(let i=0;i<instanceCount;i++){
      point.fromBufferAttribute(attributes.tuft,i)
      assert.ok(boundingSphere.distanceToPoint(point)<=-.37)
    }
    total+=instanceCount
  }
  for(let i=0;i<8;i++){
    const frustum=view(x,z,i*Math.PI/4)
    for(const patch of patches)if(frustum.intersectsObject(patch))visible+=patch.geometry.instanceCount
  }
  assert.ok(total>20000)
  assert.ok(visible/8<total*.6)
})
