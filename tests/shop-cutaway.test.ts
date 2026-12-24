import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {footprint,modelBuilding} from '../src/buildings'
import {Batch} from '../src/geometry'
import {ground} from '../src/terrain'
import {siteFor} from '../src/structures/catalog'
import {capture,release,section} from '../src/structures/facade'
import {buildLayout} from '../src/structures/lattice'
import {whole,world,type State} from '../src/structures/model'

// The paired diner and noodle shop on 2nd Street meet at the east corner
// of a diagonal parcel. The lit office is directly above both.
const corner=[23,1878,-1863,18,0,-1,19,-18,0,0,-18]
const [height,x,z]=corner,bottom=ground(x,z)
const site=siteFor({kind:'building',key:corner,x,z,yaw:0,bottom,top:bottom+height,points:footprint(corner),radius:21})
const {columns,floors}=buildLayout(site)
const east=columns.map(({x,z},id)=>({x:world(site,[x,0,z])[0],id})).sort((a,b)=>b.x-a.x)[0].id
const upper=columns.length+east
const material=new T.MeshLambertMaterial({vertexColors:true})
const windows=new T.MeshLambertMaterial({map:new T.Texture(),vertexColors:true})

function room(ids:number[],top=height,detail=true){
  const walls=new Batch(),trim=new Batch()
  modelBuilding(corner,walls,trim,18,[])
  const parts=[walls.mesh(windows),trim.mesh(material)].map(({geometry,material})=>
    ({geometry,material,first:0,count:geometry.getAttribute('position').count}))
  const skin=capture(site,parts)
  for(const p of parts)p.geometry.dispose()
  const state:State={top,damage:ids.map(id=>[id,1])}
  const root=section(skin,whole(site,0,top),material,state,detail)
  const draws:T.BufferGeometry[]=[]
  root.traverse(o=>{
    if(o instanceof T.Mesh&&o.geometry.hasAttribute('fixtureLight'))draws.push(o.geometry)
  })
  assert.equal(draws.length,1,'furnishings should stay in the existing rubble draw')
  const p=draws[0].getAttribute('position'),light=draws[0].getAttribute('fixtureLight')
  assert.equal(light.count,p.count)
  const warm=new Set<string>(),cool=new Set<string>()
  for(let i=0;i<p.count;i++){
    const point=[p.getX(i),p.getY(i),p.getZ(i)]
    assert.ok(point.every(Number.isFinite))
    const key=point.map(v=>v.toFixed(3)).join()
    if(light.getX(i)>.99)warm.add(key)
    if(light.getZ(i)>.99)cool.add(key)
  }
  const torn=new Set(root.torn.filter(p=>p[1]>0).map(p=>p.slice(0,2).join()))
  const sample={warm,cool,torn,triangles:p.count/3}
  release(root)
  return sample
}

test('the real corner keeps its lit fixtures only on the surviving ceiling',()=>{
  const shop=room([east]),office=room([upper]),joined=room([east,upper])
  assert.ok(shop.warm.size>25&&shop.cool.size===0)
  assert.ok(office.cool.size>0&&office.warm.size===0)
  assert.equal(joined.warm.size,0)
  assert.deepEqual(joined.cool,office.cool)
  const roofLost=room([east],floors[1])
  assert.equal(roofLost.warm.size+roofLost.cool.size,0)
  assert.ok(shop.triangles<5200,'single shop breach exceeded its geometry budget')
})

test('rebuilding the district keeps its cut edges, even in a simpler view',()=>{
  const first=room([east,upper])
  assert.deepEqual(room([east,upper]),first)
  const simple=room([east,upper],height,false)
  assert.equal(simple.warm.size+simple.cool.size,0)
  assert.ok(first.torn.size>0)
  assert.deepEqual(first.torn,simple.torn)
  assert.ok(simple.triangles<first.triangles)
})
