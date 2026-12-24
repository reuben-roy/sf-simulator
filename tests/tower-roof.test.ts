import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3} from 'three'
import {footprint,type Building} from '../src/buildings'
import {Batch} from '../src/geometry'
import {contains,type XY} from '../src/terrain'
import {plantDeck,towerRoof} from '../src/tower-roof'
import {retainedRoof} from '../src/breakaway/roofs'
import {Space,prism,type Target} from '../src/breakaway/space'
import {world,whole,type Site} from '../src/structures/model'
import {subtract} from '../src/structures/shapes'

test('the roof plant fits its surveyed parcel at every detail level and supports feet and the grapple',()=>{
  const b:Building=[112,1911,-1816,-16,-22,16,-22,16,22,-16,22]
  const roof=footprint(b)
  const plan=plantDeck(b,roof)!
  assert.ok(plan)
  const deck=new Space()
  deck.floor=()=>112
  const close=new Batch(),far=new Batch()
  const units:Target[]=[]
  const put=(shape:XY[],height:number,x:number,z:number)=>{
    assert.ok(shape.every(p=>contains(roof,...p)))
    units.push(deck.add(prism('building',{},x,z,112,112+height,shape)))
  }
  assert.ok(towerRoof(close,b,roof,112,36,put))
  assert.ok(towerRoof(far,b,roof,112,Infinity))
  assert.ok(close.count>far.count&&far.count<=72)
  assert.ok(units.length)
  for(const {x,z,top} of units){
    const height=deck.height(x,z,150)
    assert.ok(height>=top)
    const hit=deck.cast(new Vector3(x,150,z),new Vector3(0,-1,0),50)
    assert.equal(hit.point.y,height)
  }
  const notch:Building=[80,0,0,-18,-18,18,-18,18,18,1,18,1,-14,-1,-14,-1,18,-18,18]
  const concave=footprint(notch)
  assert.ok(plantDeck(notch,concave))
  towerRoof(new Batch(),notch,concave,80,20,(pts)=>{
    for(const [i,p] of pts.entries()){
      const q=pts[(i+1)%pts.length]
      for(let t=0;t<=1;t+=.05)assert.ok(contains(concave,p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
    }
  })
})

test('a first-floor breach leaves the roof usable, while a top-floor hole cuts the same patch from the landing surface',()=>{
  const s:Site={id:'loft',kind:'building',base:[72,3,-59],size:[26,76,36],yaw:.71,material:'steel'}
  function to(x:number,z:number):XY{
    const [u,,v]=world(s,[x,76,z])
    return [u,v]
  }
  const units=[prism('building',{},72,-59,79,83,[to(-6,-4),to(6,-4),to(6,4),to(-6,4)])]
  const base=subtract(whole(s),{lo:[-12,0,-7],hi:[3,5,17]})
  const cut=subtract(whole(s),{lo:[-12,69,-7],hi:[0,76,17]})
  const floor=(parts:ReturnType<typeof subtract>)=>{
    const space=new Space()
    space.floor=()=>0
    for(const unit of retainedRoof(units,s,parts))space.add(unit)
    return (x:number,z:number)=>space.height(...to(x,z),100)
  }
  assert.equal(floor(base)(-3,2),83)
  assert.equal(floor(cut)(-3,2),0)
  assert.equal(floor(cut)(3,2),83)
  assert.equal(floor([whole(s,0,69)])(3,2),0)
})
