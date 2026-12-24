import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Color} from 'three'
import {modelBuilding,type Building} from '../src/buildings'
import {Batch,type V} from '../src/geometry'
import {shopColumn,shopRow} from '../src/shop-panes'
import {creekBlocks} from '../src/mission-bay'
import {pierceHouse} from '../src/hill-parcels'

const source:Building[]=JSON.parse(readFileSync('src/buildings.json','utf8'))
source.push(...creekBlocks,pierceHouse)
const addresses=new Map<number,V[]>(),slots=new Set<number>()
const tint=new Color()
let vertices=0,shops=0,retail=0
// Keep the real parcel, sign, trim and glass layout. Skip geometry
// unrelated to the test so we can visit the whole city in one pass.
class Survey extends Batch {
  override quad(){}
  override tri(){}
  override box(){}
  override bush(){}
  override rod(){}
  override put(p:V,c:number,u=0,v=0){
    if(v<shopRow||vertices++%6)return
    const blue=Math.round(tint.setHex(c).b*255)/255
    const col=shopColumn(u,blue),row=Math.floor(v)
    const key=col+row*524288
    slots.add(Math.floor(blue*48))
    // Coordinates can wrap outside the streamed district. Reject a
    // collision well beyond the reach of two visible storefronts.
    const prior=addresses.get(key)
    if(!prior)addresses.set(key,[p])
    else{
      for(const q of prior)assert.ok(Math.hypot(p[0]-q[0],p[2]-q[2])>1500,
        `Two local panes share ${col},${row} at ${p} and ${q}`)
      prior.push(p)
    }
  }
}
const batch=new Survey()
for(const building of source){
  const prior=vertices
  modelBuilding(building,batch,batch,32,[])
  if(vertices>prior)retail++
  shops+=batch.panes.length
  batch.panes.length=batch.homes.length=batch.lights.length=0
}
assert.equal(slots.size,48)
assert.equal(vertices%6,0)
assert.ok(shops>=80000&&vertices>=6*shops)
console.log({parcels:source.length,retail,shops,panes:vertices/6,slots:slots.size})
