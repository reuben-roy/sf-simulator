import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hills} from '../src/ridges'
import {along,ground,streets} from '../src/terrain'

// Test the triangles WebGL receives. Sampling only the vertices would miss
// a coarse hillside stretched across a valley full of homes and streets.
function topography(){
  const geo=hills(),idx=geo.getIndex()!,p=geo.getAttribute('position')
  const cells:Array<number[]>=Array.from({length:90000},()=>[])
  const grid=(x:number)=>Math.floor(x/64+150)
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
    const u=grid((p.getX(a)+p.getX(b)+p.getX(c))/3)
    const v=grid((p.getZ(a)+p.getZ(b)+p.getZ(c))/3)
    cells[u+v*300].push(i)
  }
  return (x:number,z:number)=>{
    let max=-Infinity
    for(const i of cells[grid(x)+grid(z)*300]??[]){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
      const ax=p.getX(a),az=p.getZ(a)
      const ux=p.getX(b)-ax,uz=p.getZ(b)-az
      const vx=p.getX(c)-ax,vz=p.getZ(c)-az
      const det=ux*vz-uz*vx
      const u=((x-ax)*vz-(z-az)*vx)/det
      const v=((z-az)*ux-(x-ax)*uz)/det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)max=Math.max(max,p.getY(a)*(1-u-v)+p.getY(b)*u+p.getY(c)*v)
    }
    return max
  }
}
test('distant hills stay below the road bed and both sidewalks across San Francisco',()=>{
  const base=topography()
  const cases:[number,number][]=[[2367.14,3870.24],[-3807.99,1887.9]]
  for(const [x,z]of cases){
    assert.ok(Number.isFinite(base(x,z)))
    assert.ok(base(x,z)<ground(x,z)-.25)
  }
  let samples=0,above=0,worst=-Infinity,seen=0,near=''
  for(const road of streets())for(let t=0;t<=road.len;t+=3){
    for(const offset of [0,-road.width-1.375,road.width+1.375]){
      const [x,z]=along(road,t,offset)
      const height=base(x,z),delta=height-ground(x,z)
      if(isFinite(height))seen++
      if(delta>worst){worst=delta;near=road.name+' '+x+', '+z}
      if(delta>-.25)above++
      samples++
    }
  }
  console.log(samples,'road and pavement samples,',seen,'on terrain,',above,'intrusions. Closest gap',(-worst).toFixed(3),'m near',near)
  assert.ok(seen>samples*.95)
  assert.equal(above,0)
})
