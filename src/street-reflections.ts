import * as T from 'three'
import {PaneDamage} from './glazing-damage'
import type {Building} from './buildings'
import {ground} from './terrain'

// Each cell names the closest real facade, not a voxel of the building.
// The shader uses the original endpoints to intersect a reflection ray. A
// modest lookup table therefore gives smooth silhouettes even at arm's length.
const side=128, cell=3, depth=side*side
const district=new WeakMap<T.BufferGeometry,StreetReflections>()
export class StreetReflections {
  readonly panes=new PaneDamage()
  origin:T.Vector2
  private distance=new Float32Array(depth).fill(66)
  private data=new Float32Array(8*depth)
  private owners=new Map<object,number>()
  readonly texture=new T.DataTexture(this.data,side,2*side,T.RGBAFormat,T.FloatType)
  constructor(x:number,z:number){
    this.origin=new T.Vector2((Math.round(x/cell)-side/2)*cell,(Math.round(z/cell)-side/2)*cell)
  }
  add(b:Building){
    const [h,x,z]=b
    if(h<3||Math.abs(x-this.origin.x-side*cell*.5)>239||Math.abs(z-this.origin.y-side*cell*.5)>239)return
    const y=ground(x,z),id=this.owners.size+1
    this.owners.set(b,id)
    const seed=((x*211)^(z*71))&255
    for(let i=3,j=b.length-2;i<b.length-1;j=i,i+=2){
      const ax=b[j]+x,az=b[j+1]+z
      const dx=b[i]-b[j],dz=b[i+1]-b[j+1],w2=dx*dx+dz*dz
      if(w2<2.25)continue
      const u=ax-this.origin.x,v=az-this.origin.y
      const x0=Math.max(0,Math.floor((u+Math.min(0,dx)-8)/cell))
      const x1=Math.min(side-1,Math.floor((u+Math.max(0,dx)+8)/cell))
      const z0=Math.max(0,Math.floor((v+Math.min(0,dz)-8)/cell))
      const z1=Math.min(side-1,Math.floor((v+Math.max(0,dz)+8)/cell))
      for(let a=z0;a<=z1;a++)for(let s=x0;s<=x1;s++){
        const px=(s+.5)*cell-u,pz=(a+.5)*cell-v
        const dot=(px*dx+pz*dz)/w2
        const t=Math.min(1,Math.max(0,dot))
        const d=(px-t*dx)**2+(pz-t*dz)**2
        const k=s+a*side
        if(d>=this.distance[k])continue
        this.distance[k]=d
        const p=k*4,q=p+depth*4
        this.data[p]=ax;this.data[p+1]=az
        this.data[p+2]=dx;this.data[p+3]=dz
        this.data[q]=y+h;this.data[q+1]=y
        this.data[q+2]=seed;this.data[q+3]=id
      }
    }
  }
  install(geometry:T.BufferGeometry){
    // The old district remains visible throughout streaming. Only activate
    // the new texture once its corresponding facade batch reaches the GPU.
    this.distance=new Float32Array()
    this.texture.needsUpdate=true
    district.set(geometry,this)
    geometry.addEventListener('dispose',()=>{
      district.delete(geometry)
      this.texture.dispose()
      this.panes.texture.dispose()
    })
  }
  lower(b:object,roof:number){
    const id=this.owners.get(b)
    if(!id)return
    let changed=false
    for(let i=depth*4;i<this.data.length;i+=4){
      if(this.data[i+3]!==id||this.data[i]<=roof)continue
      this.data[i]=roof
      changed=true
    }
    if(changed)this.texture.needsUpdate=true
  }
}

export function reflectionUniforms(){
  const wallMap={value:null as T.DataTexture|null}
  const wallOrigin={value:new T.Vector2(1e6,1e6)}
  const crackedGlass={value:null as T.DataTexture|null},paneCount={value:0}
  return {wallMap,wallOrigin,crackedGlass,paneCount,select(geometry:T.BufferGeometry){
    const field=district.get(geometry)
    if(!field)return
    paneCount.value=field.panes.count
    if(field.texture===wallMap.value)return
    crackedGlass.value=field.panes.texture
    wallMap.value=field.texture
    wallOrigin.value=field.origin
  }}
}

export const streetShader=`
uniform highp sampler2D wallMap;
uniform vec2 wallOrigin;
vec3 acrossStreet(vec3 sky,vec3 surface,vec3 reflection,float blur) {
  // Walk horizontally. The exact line intersection includes the real
  // street width and works on diagonal blocks and pitched streets.
  float horizontal=length(reflection.xz);
  if(horizontal<.143||blur>=1.)return sky;
  vec3 d=reflection/horizontal;
  vec2 origin=surface.xz-wallOrigin;
  float t=2.85;
  for(int j=0;j<18;j++){
    vec2 cursor=origin+t*d.xz;
    ivec2 where=ivec2(floor(cursor/${cell.toFixed(1)}));
    if(any(lessThan(where,ivec2(0)))||any(greaterThanEqual(where,ivec2(${side}))))break;
    vec4 line=texelFetch(wallMap,where,0);
    vec2 outward=vec2(line.w,-line.z);
    float approach=dot(outward,d.xz);
    if(abs(approach)>.025){
      float hit=dot(line.xy-surface.xz,outward)/approach;
      if(hit>1.4&&abs(hit-t)<11.){
        float along=dot(surface.xz+hit*d.xz-line.xy,line.zw)/dot(line.zw,line.zw);
        vec4 info=texelFetch(wallMap,where+ivec2(0,${side}),0);
        float y=surface.y+d.y*hit-info.y;
        float height=info.x-info.y;
        if(along>=0.&&along<=1.&&y>-.6&&y<height){
          float lit=clamp(dot(normalize(outward)*-sign(approach),sunVector.xz),0.,1.);
          float key=info.z;
          float glass=step(29.,height);
          vec2 uv=vec2(along*round(length(line.zw)/mix(2.9,1.69,glass)),y*round(height/3.4)/max(1.,height));
          vec2 box=abs(fract(uv)-.5);
          float softness=.016+.038*blur+.0004*hit;
          vec2 mask=1.-smoothstep(vec2(.352,.344)+glass*.096-softness,vec2(.352,.344)+glass*.096+softness,box);
          float win=mask.x*mask.y;
          float room=bayHash(floor(uv)+key);
          vec3 stone=mix(vec3(.58,.455,.331),vec3(.615,.631,.598),fract(key*.154));
          vec3 pane=mix(vec3(.086,.115,.128),vec3(.184,.256,.314),glass)*(.72+.47*room);
          vec3 wall=mix(stone,pane,win);
          wall*=.83+.17*smoothstep(.0,.37,box.y);
          vec3 col=wall*(vec3(.308,.359,.436)+sunWarmth*lit*.89*(1.-cloudCover*.8));
          col*=mix(.58,1.,smoothstep(.0,15.,y))*(1.-darkness*.934);
          col+=vec3(.78,.51,.243)*darkness*step(.68,room)*win;
          return mix(col,sky,max(blur,smoothstep(54.,103.,hit)));
        }
      }
    }
    t+=j<7?3.55:6.2;
  }
  return sky;
}
`
