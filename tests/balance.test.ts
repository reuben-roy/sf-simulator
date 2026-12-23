import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {drive,riding,type District} from '../src/driving'
import {bank,bikeMount} from '../src/balance'
import {underfoot,surfaceAt} from '../src/suspension'
import {mirrorMount} from '../src/mirrors'
import {Form} from '../src/workshop'
import {clipFacade} from '../src/window-clip'

const lane:District={
  houses:[],parked:[],
  roads:[{a:[2040,2800],b:[2040,3600],dx:0,dz:1,width:5.2,len:800,major:true,name:'Pier',seed:1}]
}

test('the bicycle tilts into either turn and balances over the tires when stopped',()=>{
  for(const fps of [24,60,120]){
    for(const sign of [-1,1]){
      const bike=riding('bike',[2040,3200],0)
      bike.speed=6
      const input={gas:1,brake:false,wet:false,turn:sign}
      for(let i=0;i<fps*.5;i++)drive(bike,input,lane,1/fps)
      assert.ok(bike.yaw*sign>.08)
      assert.ok(bike.steer*sign>0)
      assert.ok(bike.roll*sign<-.12)
      assert.ok(Math.abs(bike.roll)<=.325)
      for(let i=0;i<fps*1.41;i++)drive(bike,{...input,gas:0,brake:true},lane,1/fps)
      assert.ok(Math.abs(bike.roll)<.0002)
      assert.equal(Math.abs(bike.speed),0)
    }
  }
  assert.equal(bank(0,0,1/60),0)
})
test('front and rear bicycle contacts follow a curb from either side without tilting sideways',()=>{
  for(const sign of [-1,1]){
    const v=riding('bike',[2045.2,3200],sign*Math.PI/2)
    const mount=bikeMount(v,lane)
    const near=underfoot(lane,v.p)
    const front=surfaceAt(v.p[0]+sign*.54,v.p[1],near,.342)
    const rear=surfaceAt(v.p[0]-sign*.568,v.p[1],near,.342)
    assert.equal(mount.roll,0)
    assert.ok((front.step-rear.step)*sign>.095)
    assert.ok(Math.abs(mount.height-.54*Math.tan(mount.pitch)-front.h)<.004)
    assert.ok(Math.abs(mount.height+.568*Math.tan(mount.pitch)-rear.h)<.004)
  }
  const v=riding('bike',[2045.19,3200],0)
  assert.equal(bikeMount(v,lane).roll,0)
})

test('mirror rims enclose all three pieces of glass in both cabin sizes',()=>{
  for(const utility of [false,true])for(const side of [0,1,-1]){
    const f=new Form()
    const {surface,center,width,height}=mirrorMount(f,0x931619,side,utility)
    const mesh=f.mesh(new T.MeshBasicMaterial())
    const glass=surface.getAttribute('position'),rim=mesh.geometry.getAttribute('position')
    const uv=surface.getAttribute('uv')
    for(let j=0;j<glass.count-1;j++){
      const p=new T.Vector3().fromBufferAttribute(glass,j+1)
      const lip=new T.Vector3().fromBufferAttribute(rim,j)
      assert.ok(p.distanceTo(lip)<.0021)
      assert.ok(Math.abs(p.x-center[0])<width*.614&&Math.abs(p.y-center[1])<height*.578)
      assert.ok(uv.getX(j+1)>0&&uv.getX(j+1)<1&&uv.getY(j+1)>0&&uv.getY(j+1)<1)
    }
    mesh.geometry.dispose();mesh.material.dispose();surface.dispose()
  }
})
test('angled shop windows clip the storefront without cutting diagonally across the street',()=>{
  for(const a of [-1.02,-.475,0,.61,1.21]){
    const c=new T.PerspectiveCamera(76,1.7,.086,1500)
    c.position.set(1.6,1.55,-2)
    c.rotation.set(.042,Math.PI+a,0,'YXZ')
    c.updateMatrixWorld()
    clipFacade(c,[0,0],0)
    for(const x of [-.5,0,1.6,3]){
      const inside=new T.Vector3(x,1.5,.24),outside=new T.Vector3(x,1.5,1.1)
      if(inside.clone().applyMatrix4(c.matrixWorldInverse).z>-.05)continue
      assert.ok(inside.project(c).z< -1)
      assert.ok(outside.project(c).z>=-1)
    }
  }
})
