import * as T from 'three'
import heights from './terrain.json'
import {park} from './terrain'

// Keep the low-detail horizon below the playable streets. A diagonal
// joining the lower pair of corners gives the maximum of two planes.
// The difference between each plane and the bilinear height field is
// bilinear within a 32 m cell, so its maximum is at one of the corners.
// Split where losing a sample would exceed our vertical clearance.
const stride=601,span=300,margin=2.64
let cache:T.BufferGeometry|undefined
export function hills(){
  if(cache)return cache
  const samples=new Float32Array(heights.length)
  for(let i=0;i<samples.length;i++)samples[i]=heights[i]*.5
  for(let row=0;row<stride;row++){
    const z=(row-300)*32
    if(z< -6600||z> -3920)continue
    for(let col=0;col<stride;col++){
      const x=(col-300)*32
      const island=Math.abs(x+280)<381&&Math.abs(z+6280)<264
      // The cove has its own finer, curved beach grade.
      const beach=x> -587&&x< -88&&z> -4340&&z< -3971
      if(island||beach)samples[row*stride+col]=-2
    }
  }
  const patch=new Uint8Array(span*span)
  let faces=0
  for(let j=0;j<span;j++)for(let i=0;i<span;i++){
    const p=2*i+2*j*stride
    const a=samples[p],b=samples[p+2],c=samples[p+stride*2+2],d=samples[p+stride*2]
    const e=samples[p+1],f=samples[p+stride+2],g=samples[p+stride*2+1],h=samples[p+stride],k=samples[p+stride+1]
    if(Math.max(a,b,c,d,e,f,g,h,k)<0)continue
    const error=Math.max(Math.abs((a+b)*.5-e),Math.abs((b+c)*.5-f),Math.abs((c+d)*.5-g),Math.abs((d+a)*.5-h),Math.abs(Math.min(a+c,b+d)*.5-k))
    const split=error>2.25
    patch[i+span*j]=split?2:1
    faces+=split?8:2
  }
  const pos=new Float32Array(heights.length*3),colors=new Float32Array(pos.length)
  const order=new Uint32Array(heights.length),ids=new Uint32Array(faces*3)
  const green=new T.Color(0x667450),gray=new T.Color(0x77736b)
  let n=0,end=0
  function corner(p:number){
    if(order[p])return order[p]-1
    const x=(p%stride-300)*32,z=(Math.floor(p/stride)-300)*32
    pos[n*3]=x;pos[n*3+1]=samples[p]-margin;pos[n*3+2]=z
    ;(z< -4700||park(x,z)?green:gray).toArray(colors,3*n)
    order[p]=n+1
    return n++
  }
  function cell(p:number,step:number){
    const a=corner(p),b=corner(p+step),c=corner(p+step*(stride+1)),d=corner(p+step*stride)
    if(pos[a*3+1]+pos[c*3+1]<=pos[b*3+1]+pos[d*3+1]){
      ids[end++]=a;ids[end++]=d;ids[end++]=c
      ids[end++]=a;ids[end++]=c;ids[end++]=b
    }else{
      ids[end++]=a;ids[end++]=d;ids[end++]=b
      ids[end++]=b;ids[end++]=d;ids[end++]=c
    }
  }
  for(let j=0;j<span;j++)for(let i=0;i<span;i++){
    const q=i+j*span
    if(!patch[q])continue
    const a=2*i+2*j*stride,b=a+2,c=b+stride*2,d=a+stride*2
    if(patch[q]===1){cell(a,2);continue}
    // Shared edge midpoints must meet the coarse neighbour exactly.
    if(j&&patch[q-span]===1)samples[a+1]=(samples[a]+samples[b])*.5
    if(i<span-1&&patch[q+1]===1)samples[b+stride]=(samples[b]+samples[c])*.5
    if(j<span-1&&patch[q+span]===1)samples[d+1]=(samples[d]+samples[c])*.5
    if(i&&patch[q-1]===1)samples[a+stride]=(samples[a]+samples[d])*.5
    cell(a,1);cell(a+1,1);cell(a+stride,1);cell(a+stride+1,1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos.slice(0,n*3),3))
  geo.setAttribute('color',new T.BufferAttribute(colors.slice(0,n*3),3))
  geo.setIndex(new T.BufferAttribute(n<=65535?new Uint16Array(ids):ids,1))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return cache=geo
}
