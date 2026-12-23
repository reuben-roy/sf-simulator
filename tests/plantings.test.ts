import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {gunzipSync} from 'node:zlib'
import {parkTree,sidewalkTree} from '../src/plantings'
import {along,nearAsphalt,nearest,onLand,park,seeded,streets,type Road} from '../src/terrain'

test('Powell stays open beside Union Square and beyond the wharf approach',()=>{
  for(const [i,j] of [[1024,-2016],[800,-3392],[800,-3376]]){
    assert.ok(park(i+8,j+8))
    const rng=seeded(i*6899+j*3589)
    const {road,dist}=nearest(i+rng()*16,j+rng()*16)
    assert.equal(road.name,'Powell St')
    assert.ok(dist<road.width)
    assert.equal(parkTree(i,j),undefined)
  }
})

test('the planting index covers both curbs and the ends of every road',()=>{
  for(const r of streets()){
    for(const t of [0,r.len*.5,r.len])for(const side of [-1,1]){
      const point=along(r,t,(r.width+.32)*side)
      assert.ok(nearAsphalt(...point,.38),r.name)
    }
  }
})

test('all park plots and surveyed sidewalk positions clear the full road surface',t=>{
  // Independent broad phase with a different grid size and a direct point-to-segment test.
  const blocks=new Map<number,Road[]>()
  const block=(x:number,z:number)=>Math.floor(x/50)+Math.floor(z/50)*1024
  for(const r of streets()){
    for(let j=0;j<=Math.ceil(r.len/10);j++){
      const [x,z]=along(r,Math.min(r.len,j*10))
      const key=block(x,z)
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const index=key+u+1024*v
        let list=blocks.get(index)
        if(!list)blocks.set(index,list=[])
        if(list.at(-1)!==r)list.push(r)
      }
    }
  }
  let parkCount=0,sidewalkCount=0
  function audit(x:number,z:number,margin:number){
    for(const road of blocks.get(block(x,z))??[]){
      const {dist}=nearest(x,z,[road])
      if(dist<=road.width+margin)assert.fail(`Trunk at ${x}, ${z} overlaps ${road.name} by ${road.width+margin-dist} m`)
    }
  }
  for(let x=-9600;x<9600;x+=16)for(let z=-9600;z<9600;z+=16){
    if(!park(x+8,z+8))continue
    const stem=parkTree(x,z)
    if(!stem)continue
    parkCount++
    assert.ok(onLand(stem.x,stem.z)&&park(stem.x,stem.z))
    audit(stem.x,stem.z,.85)
  }
  const raw=gunzipSync(readFileSync('art/plots.bin'))
  assert.equal(raw.length%5,0)
  for(let i=0;i<raw.length;i+=5){
    const tree=sidewalkTree(raw.readInt16LE(i)*.5,raw.readInt16LE(i+2)*.5)
    if(!tree)continue
    sidewalkCount++
    audit(...tree.p,.38)
  }
  assert.ok(parkCount>40000&&sidewalkCount>100000)
  t.diagnostic(`${parkCount} park sites and ${sidewalkCount} of ${raw.length/5} survey records eligible. No curb or intersection encroachments.`)
})
