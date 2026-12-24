import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {shopPanes,shopRow} from '../src/shop-panes'
import {capture,paneAt,release,section} from '../src/structures/facade'
import {Ledger} from '../src/structures/ledger'
import {type Site,whole,emptyState} from '../src/structures/model'

const site:Site={kind:'building',id:'shop',material:'concrete',base:[3,0,-4],size:[12,6,8],yaw:0}
const glass=new T.MeshLambertMaterial({map:new T.Texture(),vertexColors:true})
const shell=new T.MeshLambertMaterial()
function display(slot=45){
  const walls=new Batch()
  shopPanes(walls,(x,y,d)=>[x,y,d],()=>{},{
    slot,a:0,b:6,level:0,sign:3,left:0,right:4.8,sill:.3,
    center:5.4,door:1.2,top:2.15,count:4,trim:0,shade:0,
  })
  const {geometry}=walls.mesh(glass)
  const count=geometry.getAttribute('position').count
  const skin=capture(site,[{geometry,material:glass,first:0,count}])
  geometry.dispose()
  return skin
}

test('shop slots survive packed vertex colours and keep one room across the windows and door',()=>{
  const keys=new Set<number>()
  for(let i=0;i<48;i++){
    const skin=display(i)
    const hit=paneAt(skin,[.6,1.5,0])!
    keys.add(hit[0])
    const t=skin.surfaces[0].triangles
    assert.equal(t.length,10*6*11)
    for(let j=0;j<t.length;j+=11){
      assert.equal(Math.floor(t[j+5]*48),i)
      assert.ok(t[j+10]>=shopRow)
      const across=(t[j+9]-Math.floor(t[j+9])-.008)/.984
      assert.ok(Math.abs(across-(.5-t[j]/6))<.0003)
    }
  }
  assert.equal(keys.size,48)
})

test('shop impacts distinguish adjacent panes, transoms and the door through a save and reload',()=>{
  const skin=display()
  const at=(x:number,y:number)=>paneAt(skin,[x,y,0])
  const ledger=new Ledger()
  const first=at(.651,1.5)!
  assert.ok(Math.abs(first[2]-.5)<.001)
  assert.equal(ledger.markPane(site,first)?.[4],0)
  const next=new Ledger()
  next.restore(JSON.parse(JSON.stringify(ledger.records.get(site.id))))
  assert.equal(next.markPane(site,at(.36,1.22)!)?.[4],1)
  assert.equal(next.markPane(site,at(.5,.8)!),undefined)
  for(const [x,y] of [[1.8,1.2],[.6,2.8],[5.4,1.2],[5.4,2.6]])
    assert.equal(next.markPane(site,at(x,y)!)?.[4],0)
  assert.equal(next.records.get(site.id)?.panes?.length,5)
  for(const [x,y] of [[.6,.2],[.09,1.5],[4.86,1.3],[5.91,1.6],[.6,2.958],[.6,3.29],[1.2,1.3],[.6,2.65],[5.4,.29],[5.4,2.112]])
    assert.equal(at(x,y),undefined)
  assert.equal(paneAt(skin,[.6,1.5,-1]),undefined)
})

test('a clipped display only breaks glass crossed by the cut and keeps pane coordinates on debris',()=>{
  const skin=display(),bounds=whole(site),state=emptyState(site)
  const intact=section(skin,bounds,shell,state)
  assert.equal(intact.torn.length,0)
  release(intact)
  bounds.hi[1]=state.top=1.4
  const cut=section(skin,bounds,shell,state)
  const expected=[.6,1.8,3,4.2,5.4].map(x=>paneAt(skin,[x,1,0])!.slice(0,2).join())
  assert.deepEqual(new Set(cut.torn.map(m=>m.slice(0,2).join())),new Set(expected))
  release(cut)
  const fragment=section(skin,bounds,shell,undefined,true,1)
  const face=fragment.children[0].children.find(m=>m instanceof T.Mesh&&m.material===glass) as T.Mesh
  const color=face.geometry.getAttribute('color')
  for(let i=0;i<color.count;i++)assert.equal(Math.floor(color.getZ(i)*48),45)
  release(fragment)
})
