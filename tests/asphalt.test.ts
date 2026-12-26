import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Group,Mesh,MeshLambertMaterial,Vector3} from 'three'
import {gradedStrip,curb} from '../src/asphalt'
import {surface} from '../src/geometry'
import {Paving} from '../src/paving'
import {backOfWalk} from '../src/pathways'
import {along,ground,streets} from '../src/terrain'

test('steep asphalt and sidewalk triangles clear the soil without stretching their textures',()=>{
  const paving=new Paving()
  const routes=new Set(['Edgehill Way','Laguna Honda Blvd','Marietta Dr','Olympia Way','Rosemary Ct'])
  const roads=streets().filter(r=>routes.has(r.name))
  assert.ok(roads.length>0)
  let count=0
  for(const r of roads)for(const step of [2.25,8])for(let t=0;t<r.len;t+=step){
    const a=t||-.08,b=Math.min(t+step,r.len)+(t+step>=r.len?.08:0)
    const corner=(t:number,x:number,y:number)=>surface(...along(r,t,x),y)
    for(const side of [-1,0,1]){
      const near=side?r.width*side:-r.width,far=side?near+side*backOfWalk:r.width
      const h=side?.18:.06
      gradedStrip(side?paving.walk:paving.street,
        corner(a,near,h),corner(b,near,h),corner(b,far,h),corner(a,far,h),
        0xcccccc,(b-a)/12,side||1,a/12,h)
      count+=2
    }
  }
  const paint=new MeshLambertMaterial()
  let triangles=0
  for(const strip of [paving.street,paving.walk]){
    const g=strip.mesh(paint).geometry
    const {position,uv}=g.attributes
    const indices=g.index!
    triangles+=indices.count/3
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),p=new Vector3()
    for(let i=0;i<indices.count;i+=3){
      const ia=indices.getX(i),ib=indices.getX(i+1),ic=indices.getX(i+2)
      a.fromBufferAttribute(position,ia)
      b.fromBufferAttribute(position,ib)
      c.fromBufferAttribute(position,ic)
      const width=strip===paving.walk?backOfWalk:10.4
      const expected=Math.hypot((uv.getX(ia)-uv.getX(ib))*12,(uv.getY(ia)-uv.getY(ib))*width)
      assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-expected)<.002)
      for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
        p.copy(a).multiplyScalar(1-(j+k)/4).addScaledVector(b,j/4).addScaledVector(c,k/4)
        assert.ok(p.y>ground(p.x,p.z)-.08,'buried triangle near '+p.x+', '+p.z)
      }
    }
  }
  assert.ok(triangles>count)
})

test('flat streets retain a single quad and the lower dirt diagonal stays below the street',()=>{
  const p=new Paving(),group=new Group()
  p.land.quad([0,1,0],[1,0,0],[1,1,1],[0,0,1],0xffffff)
  const a=surface(0,0,.06),b=surface(1,0,.06),c=surface(1,1,.06),d=surface(0,1,.06)
  gradedStrip(p.street,a,b,c,d,0xffffff,1,1,0,.06)
  curb(p.trim,a,b,.06,.18,0xffffff)
  p.add(group,new MeshLambertMaterial())
  const [soil,road,,trim]=group.children as Mesh[]
  assert.deepEqual(Array.from(soil.geometry.index!.array),[0,1,3,1,2,3])
  assert.deepEqual(Array.from(road.geometry.index!.array),[0,1,2,2,3,0])
  assert.equal(trim.geometry.index!.count,6)
})
