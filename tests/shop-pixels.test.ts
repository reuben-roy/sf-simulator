import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {needCloseups,type Pane} from '../src/shop-pixels'
import {shopSlot,shopNames,businesses,colorsByShop} from '../src/shop-names'

const windowPane:Pane=[[-3,0,-4],[3,3,-4]]
function view(shops:Pane[],x=0,z=0,angle=0,width=1440,height=900){
  const camera=new PerspectiveCamera(64,width/height,.06,350)
  camera.position.set(x,1.55,z)
  camera.rotation.y=angle
  camera.updateMatrixWorld()
  return needCloseups(shops,camera,width,height)
}
test('only stream detailed signs when a window occupies enough of the viewport',()=>{
  assert.equal(view([]),false)
  assert.equal(view([windowPane]),true)
  assert.equal(view([windowPane],0,0,Math.PI),false)
  assert.equal(view([windowPane],0,-7,Math.PI),false)
  assert.equal(view([windowPane],7,0),false)
  assert.equal(view([windowPane],-12,0),false)
  assert.equal(view([windowPane],0,24),false)
  assert.equal(view([windowPane],0,0,0,320,480),true)
  assert.equal(view([windowPane],0,12,0,320,480),false)
})
test('passing an oblique pane catches the part clipped by the near plane',()=>{
  const near:Pane=[[-.3,0,2],[-.3,3,-5]]
  assert.equal(view([near]),true)
  assert.equal(view([near],0,0,-.81),false)
  assert.equal(view([near],-.4,0,1.19),false)
})
test('shops on a block vary, and the window, stock and address stay together on return',()=>{
  const sign=new Set<string>()
  for(const row of shopNames)for(const name of row)sign.add(name)
  assert.equal(sign.size,48)
  for(const china of [true,false])for(let site=-50;site<=200;site++){
    const slots=Array.from({length:12},(_,i)=>shopSlot(site,3,i,china))
    assert.equal(new Set(slots.map(s=>s%12)).size,12)
    for(const [i,s] of slots.entries()){
      assert.equal(shopSlot(site,3,i,china),s)
      assert.ok(shopNames[s%12][Math.floor(s/12)])
      assert.ok(businesses[s%12])
      assert.ok(colorsByShop[s%12][Math.floor(s/12)])
    }
  }
})
