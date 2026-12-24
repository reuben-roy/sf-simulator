import * as T from 'three'
import {seeded} from './terrain'

// A low spot in the road has to be in the same place for the wheel solver
// and the fragment shader. Reuse one periodic height field at two scales.
// Keep only one byte per texel, with no readbacks from the renderer.
const size=256,metres=34,mask=size-1
function depressions(){
  const random=seeded(7463),field=new Float32Array(size*size)
  for(const [cells,amplitude] of [[7,.29],[14,.39],[29,.24],[52,.131],[99,.086],[191,.051]]){
    const hill=Float32Array.from({length:cells*cells},()=>random()*2-1)
    for(let j=0;j<size;j++){
      const v=j*cells/size,y=Math.floor(v),dy=v-y
      const a=y*cells,b=((y+1)%cells)*cells
      const fy=dy*dy*(3-2*dy)
      for(let i=0;i<size;i++){
        const u=i*cells/size,x=Math.floor(u),dx=u-x,next=(x+1)%cells
        const fx=dx*dx*(3-2*dx)
        const lo=hill[a+x]*(1-fx)+hill[a+next]*fx,hi=hill[b+x]*(1-fx)+hill[b+next]*fx
        field[j*size+i]+=amplitude*((1-fy)*lo+fy*hi)
      }
    }
  }
  return Uint8Array.from(field,n=>Math.round(255*Math.max(0,Math.min(1,.5+n*.79))))
}
const heights=depressions()
export function waterMap(){
  const texture=new T.DataTexture(heights,size,size,T.RedFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.needsUpdate=true
  return texture
}

function sample(x:number,z:number){
  const u=x*(size/metres)-.5,v=z*(size/metres)-.5
  const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j
  const a=(j & mask)*size,b=((j+1) & mask)*size
  const m=i & mask,n=(i+1) & mask
  return ((heights[a+m]*(1-fx)+heights[a+n]*fx)*(1-fy)+(heights[b+m]*(1-fx)+heights[b+n]*fx)*fy)/255
}
const dryEdge=.491,deepWater=.628
export function poolAt(x:number,z:number){
  const basin=.71*sample(x,z)+.29*sample(x*2.78+z*2.14,z*2.78-x*2.14)
  return T.MathUtils.smoothstep(basin,dryEdge,deepWater)
}

export const poolsGLSL=`
  uniform sampler2D lowSpots;
  float poolAt(vec2 p){
    vec2 a=p/${metres}.;
    float basin=.71*texture2D(lowSpots,a).r+.29*texture2D(lowSpots,mat2(2.78,-2.14,2.14,2.78)*a).r;
    return smoothstep(${dryEdge},${deepWater},basin);
  }
`
