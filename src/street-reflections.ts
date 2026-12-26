import * as T from 'three'
import {PaneDamage} from './glazing-damage'
import type {Building} from './buildings'
import {ground,type Road} from './terrain'

// Each cell names the closest real facade, not a voxel of the building.
// The shader uses the original endpoints to intersect a reflection ray. A
// modest lookup table therefore gives smooth silhouettes even at arm's length.
const side=128, cell=3, depth=side*side
const district=new WeakMap<T.BufferGeometry,StreetReflections>()
export class StreetReflections {
  readonly panes=new PaneDamage()
  origin:T.Vector2
  private distance=new Float32Array(depth).fill(66)
  private data=new Float32Array(12*depth)
  private owners=new Map<object,number>()
  readonly texture=new T.DataTexture(this.data,side,3*side,T.RGBAFormat,T.FloatType)
  constructor(x:number,z:number){
    this.origin=new T.Vector2((Math.round(x/cell)-side/2)*cell,(Math.round(z/cell)-side/2)*cell)
  }
  // The bottom third holds the street grade, road edge distance and roof
  // silhouette. Reuse the wall sampler on machines with few texture units.
  grade(){
    for(let row=0;row<side;row++)for(let col=0;col<side;col++){
      const i=8*depth+4*(row*side+col)
      this.data[i]=ground(this.origin.x+(col+.5)*cell,this.origin.y+(row+.5)*cell)
      this.data[i+1]=12
    }
  }
  road(r:Road){
    const x=r.a[0]-this.origin.x,z=r.a[1]-this.origin.y
    const endX=x+r.dx*r.len,endZ=z+r.dz*r.len,pad=r.width+6
    const xmin=Math.max(0,Math.floor((Math.min(x,endX)-pad)/cell))
    const xmax=Math.min(side-1,Math.floor((Math.max(x,endX)+pad)/cell))
    const zmin=Math.max(0,Math.floor((Math.min(z,endZ)-pad)/cell))
    const zmax=Math.min(side-1,Math.floor((Math.max(z,endZ)+pad)/cell))
    for(let j=zmin;j<=zmax;j++)for(let i=xmin;i<=xmax;i++){
      const px=(i+.5)*cell-x,pz=(j+.5)*cell-z
      const t=Math.min(r.len,Math.max(0,px*r.dx+pz*r.dz))
      const edge=Math.sqrt((px-t*r.dx)**2+(pz-t*r.dz)**2)-r.width
      const k=8*depth+4*(j*side+i)+1
      if(edge<this.data[k])this.data[k]=edge
    }
  }
  private roof(b:Building,top:number,id:number){
    const x=b[1]-this.origin.x,z=b[2]-this.origin.y
    let low=side,high=0
    for(let j=4;j<b.length;j+=2){
      const row=Math.floor((b[j]+z)/cell)
      low=Math.min(low,row)
      high=Math.max(high,row)
    }
    const ends:number[]=[]
    for(let row=Math.max(0,low);row<=Math.min(high,side-1);row++){
      const at=(row+.5)*cell-z
      ends.length=0
      for(let i=3,j=b.length-2;i<b.length-1;j=i,i+=2){
        const from=b[j+1],to=b[i+1]
        if((from>at)===(to>at))continue
        const v=b[j]+(at-from)*(b[i]-b[j])/(to-from)
        ends.push(Math.ceil((v+x)/cell-.5))
      }
      ends.sort((a,b)=>a-b)
      for(let i=1;i<ends.length;i+=2)for(let j=Math.max(0,ends[i-1]);j<Math.min(side,ends[i]);j++){
        const k=8*depth+4*(row*side+j)+2
        if(top<this.data[k])continue
        this.data[k]=top;this.data[k+1]=id
      }
    }
  }
  add(b:Building){
    const [h,x,z]=b
    if(h<3||Math.abs(x-this.origin.x-side*cell*.5)>239||Math.abs(z-this.origin.y-side*cell*.5)>239)return
    const y=ground(x,z),id=this.owners.size+1
    this.owners.set(b,id)
    this.roof(b,y+h,id)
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
  install(geometry:T.BufferGeometry,outer?:T.BufferGeometry){
    // The old district remains visible throughout streaming. Only activate
    // the new texture once its corresponding facade batch reaches the GPU.
    this.distance=new Float32Array()
    this.texture.needsUpdate=true
    district.set(geometry,this)
    if(outer)district.set(outer,this)
    geometry.addEventListener('dispose',()=>{
      district.delete(geometry)
      if(outer)district.delete(outer)
      this.texture.dispose()
      this.panes.texture.dispose()
    })
  }
  lower(b:object,roof:number){
    const id=this.owners.get(b)
    if(!id)return
    let changed=false
    for(let i=0;i<4*depth;i+=4){
      const wall=i+depth*4,cap=i+depth*8+2
      if(this.data[wall+3]===id&&this.data[wall]>roof){
        this.data[wall]=roof;changed=true
      }
      if(this.data[cap+1]===id&&this.data[cap]>roof){
        this.data[cap]=roof;changed=true
      }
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
vec4 gradePoint(ivec2 cellIndex) {
  return texelFetch(wallMap,cellIndex+ivec2(0,${side*2}),0);
}
vec3 streetBelow(vec3 farLight,vec3 surface,vec3 r,float blur) {
  if(r.y>-.045||blur>=1.)return farLight;
  vec2 origin=(surface.xz-wallOrigin)/${cell.toFixed(1)};
  if(any(lessThan(origin,vec2(1.)))||any(greaterThan(origin,vec2(${side-2}.))))return farLight;
  float h=gradePoint(ivec2(origin)).x;
  float t=(surface.y-h)/(-r.y);
  if(t<.1||t>115.)return farLight;
  vec2 dest=origin+r.xz*t/${cell.toFixed(1)}-.5;
  if(any(lessThan(dest,vec2(0.)))||any(greaterThan(dest,vec2(${side-2}.))))return farLight;
  ivec2 g=ivec2(dest);
  vec2 f=fract(dest);
  vec2 a=mix(gradePoint(g).xy,gradePoint(g+ivec2(1,0)).xy,f.x);
  vec2 b=mix(gradePoint(g+ivec2(0,1)).xy,gradePoint(g+ivec2(1,1)).xy,f.x);
  vec2 street=mix(a,b,f.y);
  float edge=street.y;
  vec3 asphalt=mix(vec3(.084,.091,.1),vec3(.058,.078,.106),dampness);
  float curb=smoothstep(-.18,.17,edge);
  float stripe=.5*(1.-smoothstep(.07,.19,abs(edge+1.73)));
  vec3 paving=mix(vec3(.255,.253,.234),vec3(.112,.125,.086),smoothstep(3.3,5.5,edge));
  vec3 c=mix(asphalt+stripe*.18,paving,curb);
  c*=.93+.103*bayHash(floor(dest));
  c*=mix(.62,.061,darkness);
  return mix(c,farLight,max(max(blur,smoothstep(64.,113.,t)),smoothstep(-.22,-.045,r.y)));
}
vec3 acrossStreet(vec3 sky,vec3 surface,vec3 reflection,float blur) {
  // Walk horizontally. The exact line intersection includes the real
  // street width and works on diagonal blocks and pitched streets.
  float horizontal=length(reflection.xz);
  if(blur>=1.)return sky;
  if(horizontal<.143)return streetBelow(sky,surface,reflection,blur);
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
        if(height>.5&&along>=0.&&along<=1.&&y>=height&&d.y<-.032){
          float roofHit=(info.x-surface.y)/d.y;
          vec2 roofCell=(origin+roofHit*d.xz)/${cell.toFixed(1)};
          if(roofHit<92.&&all(greaterThanEqual(roofCell,vec2(0.)))&&all(lessThan(roofCell,vec2(${side}.)))){
            vec4 deck=gradePoint(ivec2(roofCell));
            if(deck.w==info.w&&deck.z>deck.x+.5){
              float stripe=dot(line.zw,roofCell)*inversesqrt(dot(line.zw,line.zw));
              vec3 membrane=vec3(.199,.203,.2)*(.71+.47*bayHash(vec2(floor(stripe*1.8),info.z)));
              membrane*=mix(1.,.068,darkness);
              return mix(membrane,sky,max(blur,smoothstep(54.,92.,roofHit)));
            }
          }
        }
        if(height>.5&&along>=0.&&along<=1.&&y>-.6&&y<height){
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
  return streetBelow(sky,surface,reflection,blur);
}
`
