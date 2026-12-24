import * as T from 'three'
import {Batch} from '../geometry'
import {seeded} from '../terrain'
import {type Outdoors} from '../outdoors'
import {type V,type Bounds,type Site,extent,center,clamp,plus,scale,minus} from './model'

type Rng=()=>number
const stone=[0x817b71,0x625d55,0xa49887,0x706963,0xaa9e90,0x655d58,0x857f74,0x776f66,0x645f5a]
const bricks=[0x895746,0xa86e54,0x925b46,0x693f32,0xb8876a,0x7d5345]
const timber=[0x99714b,0x644932,0xb59165,0x714d35]
const iron=[0x4a4945,0x454240,0x753c29,0x533426,0x514e49]
const choice=(r:Rng,p:number[])=>p[Math.floor(r()*p.length)]
const mix=(a:V,b:V,t:number)=>plus(a,scale(minus(b,a),t))

// Texture in the original piece coordinates. Marks rotate with the
// fragment and keep the same scale on wall, floor and broken perimeter.
export function aggregate(air:Outdoors){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.onBeforeCompile=s=>{
    s.uniforms.fissures={value:air.cracks}
    s.uniforms.grain={value:air.plaster}
    s.uniforms.mortar={value:air.cement}
    s.vertexShader='varying vec2 breakUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 axis=abs(normal);
      breakUV=axis.y>max(axis.x,axis.z)?position.xz:(axis.x>axis.z?position.zy:position.xy);
      #ifdef USE_INSTANCING_COLOR
        float seed=fract(instanceColor.r*773.);
        transformed+=.12*vec3(sin(seed*19.+position.y*4.),cos(position.z*5.+seed*7.),sin(seed*23.+position.x*6.));
        breakUV+=vec2(seed*23.,seed*14.);
      #endif`)
    s.fragmentShader='varying vec2 breakUV;uniform sampler2D fissures,grain,mortar;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 chalk=texture2D(grain,breakUV*.37).rgb;
      float spall=texture2D(mortar,breakUV*2.86).r;
      float crack=texture2D(fissures,breakUV*.29+vec2(.11,.31)).r;
      diffuseColor.rgb*=clamp(.37+1.9*spall+.65*chalk+crack*2.15,vec3(.19),vec3(1.79));
      diffuseColor.rgb*=mix(.48,1.13,smoothstep(.018,.114,crack));`)
  }
  return material
}

// Chipped plate with independent upper and lower break lines. The rim
// follows the collision extent, with different shear on opposite ends.
function flake(m:Batch,r:Rng,c:V,w:number,h:number,d:number,color:number,tiltX=0,tiltZ=0,angle=0){
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const a:V[]=[],b:V[]=[]
  const edge=(x:number,z:number)=>{
    const u=w*x,v=d*z
    const y=c[1]+x*tiltX+z*tiltZ
    const p=u*cs-v*sn,q=u*sn+v*cs
    const taper=.73+r()*.34
    a.push([c[0]+p,y+h*(.28+r()*.34),c[2]+q])
    b.push([c[0]+p*taper,y-h*(.29+r()*.28),c[2]+q*taper])
  }
  for(let j=0;j<4;j++){
    const s=j>=2?-1:1
    const l=-.48+r()*.24,t=.33+r()*.17
    if(j%2){edge(s*(.45+.05*r()),s*l);edge(s*(.39+.11*r()),s*t)}
    else {edge(s*l,-s*(.38+.12*r()));edge(s*t,-s*(.35+.15*r()))}
  }
  const crown:V=[c[0],c[1]+h*.52,c[2]],base:V=[c[0],c[1]-h*.485,c[2]]
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    m.tri(a[i],a[j],crown,r()<.12?choice(r,stone):color)
    m.tri(b[i],base,b[j],0x4a4541)
    m.tri(a[i],b[i],a[j],r()<.56?choice(r,stone):color)
    m.tri(a[j],b[i],b[j],r()<.23?0x554c43:color)
  }
}
function girder(m:Batch,a:V,b:V,radius:number,tint:number){
  const k:V=[0,radius*.83,0]
  m.rod(a,b,radius*.61,tint,4)
  for(const side of [-1,1])m.rod(plus(a,scale(k,side)),plus(b,scale(k,side)),radius*.72,tint,4)
}
function tornWindow(m:Batch,r:Rng,c:V,size:number){
  const u=r()*6.28,tilt=(.16+r()*.69)*size
  const h:V=[Math.cos(u)*size,.1*size,Math.sin(u)*size]
  const v:V=[-h[2]*.62,tilt,h[0]*.62]
  const a=minus(c,scale(h,.5)),b=plus(a,h),e=plus(a,v),f=plus(b,v)
  const trim=r()<.46?0x918576:0x48545a
  m.rod(a,e,.038,trim,4);m.rod(e,f,.04,trim,4);m.rod(b,mix(b,f,.73),.041,trim,4)
  m.rod(mix(a,b,.57),mix(e,f,.57),.024,0xa6a298,4)
  m.tri(e,mix(e,a,.77),mix(e,f,.56),0x769098)
  m.tri(e,mix(e,f,.77),mix(e,b,.32),0x374949)
  m.tri(f,mix(f,b,.49),mix(e,f,.68),0xb8ced1)
}
// Broken floor plates and torn wall faces use metre-scale details even on
// distant pieces. Each face shares a warped grid; there is no smooth pyramid
// underneath the shards to show through a sideways or overturned section.
function buckled(m:Batch,s:Site,b:Bounds,r:Rng,detail:boolean){
  const c=center(b),size=extent(b)
  const wood=s.material==='timber',brick=s.material==='masonry'
  const skin=wood?timber:brick?bricks:stone
  const dark=wood?0x3a3029:0x302f2e
  const rim=wood?0xcea47d:brick?0xc29075:0xb4b0a6
  const phase=r()*Math.PI*2
  const faces=[0,1,2]
  for(const axis of faces){
    const u=axis===0?2:0,v=axis===1?2:1
    const w=size[u],h=size[v],depth=size[axis]
    const cols=clamp(Math.ceil(w/(detail?2.19:3.82)),2,detail?8:5)
    const rows=clamp(Math.ceil(h/(axis===1?2.57:3.24)),2,detail?7:5)
    for(const sign of [-1,1]){
      const crimp=Math.min(depth*.19,1.55)
      const lip=Math.min(depth*.12,.34)
      const frame=(x:number,y:number,z:number):V=>{
        const p:V=[...c]
        p[u]+=x*w;p[v]+=y*h
        p[axis]+=sign*(depth*.5+z)
        return p
      }
      const raise=(p:V,k:number):V=>{
        const q:V=[...p];q[axis]+=sign*k
        return q
      }
      const vert:V[]=[]
      const tint=choice(r,skin)
      const end=axis===1
      const lean=(r()-.5)*.29
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const a=i/cols-.5,t=j/rows-.5
        const edge=i===0||i===cols||j===0||j===rows
        const wave=Math.sin(phase+a*5+t*1.8)*.18
        const inset=crimp*(.55+.69*r()+wave)
        const x=a+(r()-.5)*(edge?.23:.44)/cols
        const y=t+(r()-.5)*(edge?.27:.45)/rows+(j===0||j===rows?0:lean*a)
        vert.push(frame(x,y,-inset))
      }
      const strut=choice(r,wood?timber:iron)
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const idx=j*(cols+1)+i
        const a=vert[idx],e=vert[idx+1],f=vert[idx+cols+2],g=vert[idx+cols+1]
        // Soot in the cavities. Break a jagged plate loose at one corner
        // and leave its pale raw edge, tie rods or buckled frame attached.
        m.quad(a,e,f,g,dark)
        const k=r()
        if(k<.14)continue
        const push=crimp*(.31+r()*.57)
        const x=raise(mix(a,e,.02+r()*.084),push)
        const y=raise(mix(e,f,r()*.27),push*.59)
        const z=raise(mix(f,g,r()*.18),push+lip*r())
        const t=raise(mix(g,a,.037+r()*.19),push*(.83+r()*.79))
        const join=raise(mix(t,z,.18+r()*.56),lip*(r()-.34))
        join[v]-=h/rows*(.04+r()*.23)
        const color=k>.75?tint:choice(r,skin)
        m.tri(x,y,join,color);m.tri(y,z,join,k<.43?choice(r,skin):color)
        m.tri(x,join,t,color);m.quad(a,e,y,x,0x4f4943)
        m.quad(y,e,f,z,choice(r,skin))
        const under=raise(join,-lip)
        m.quad(t,join,under,raise(t,-lip),rim)
        m.quad(join,z,raise(z,-lip),under,rim)
        if(end||k<.37)continue
        const a1=raise(x,lip*.61),b1=raise(y,lip*.61)
        const cross=raise(mix(a1,b1,.56),-lip*.58)
        cross[v]-=.11
        m.rod(a1,cross,.079,strut,4)
        m.rod(cross,b1,.081,strut,4)
        if(k>.68){
          const top=raise(mix(z,y,.28),lip*.93)
          m.rod(b1,top,.069,wood?rim:0x736e63,4)
          if(!wood&&!brick){
            const edge=mix(a1,b1,.47)
            m.tri(b1,edge,mix(top,b1,.27),i%3?0x57747f:0xacc1c1)
            m.tri(top,mix(top,b1,.28),mix(top,t,.45),0x96a8ab)
          }
        }else if(detail){
          const bent=raise(mix(t,join,.23),lip*2.79)
          bent[v]-=.12+r()*.55
          m.rod(t,bent,.031,strut,4)
          m.rod(bent,raise(mix(bent,x,.27),lip),.027,strut,4)
        }
      }
    }
  }
}

export function stoneChip(){
  const m=new Batch(),r=seeded(184933)
  flake(m,r,[0,0,0],1.04,.99,1.07,0xcdc6b9,.09,-.03)
  const mat=new T.MeshLambertMaterial()
  const shape=m.mesh(mat).geometry
  mat.dispose()
  return shape
}

export function ruins(m:Batch,s:Site,b:Bounds,detail:boolean,compact:boolean){
  const c=center(b),[w,h,d]=extent(b)
  const r=seeded(Math.floor(c[0]*7387+c[1]*551+c[2]*2273+w*3531+h*713)+s.id.length)
  const wood=s.material==='timber',body=wood?timber:stone
  const trim=wood?timber:s.material==='masonry'?bricks:stone
  const span=Math.max(w,d)
  const thin=Math.min(h,w,d)
  const over=Math.min(.32,thin*.19)
  const char=wood?0x473221:0x494641
  // Partial decks, bent framing and a recessed core hold the silhouette
  // together even when the outer skin is gone on three of four sides.
  if(!compact&&h>2.35&&Math.min(w,d)>1.1){
    const storeys=clamp(Math.round(h/3.85),1,detail?10:4)
    m.box(c[0],b.lo[1]+.08,c[2],w*.83,h-.16,d*.82,0x302d2b)
    for(let j=0;j<=storeys;j++){
      const y=b.lo[1]+.115+(h-.23)*j/storeys
      const dy=j===0||j===storeys?.12:.37
      flake(m,r,[c[0],y,c[2]],w,.28,d,choice(r,body),r()*dy,r()*dy)
      if(detail)for(const sign of [-1,1]){
        const z=c[2]+d*.443*sign
        girder(m,[c[0]-w*.42,y-.08,z],[c[0]+w*.43,y-.08+r()*.29,z],.082,char)
        if(j<storeys){
          const x=c[0]+w*.438*sign
          const t=Math.min(5,h/storeys)
          m.rod([x,y,z],[x+r()*.27,y+t,z-r()*.16],.16,choice(r,body),5)
          if(r()>.42)m.rod([x,y,z],[x*.89+c[0]*.11,y+t,c[2]-sign*d*.39],.09,choice(r,iron),4)
        }
      }
    }
  }else{
    // Crushed bays expose a field of overlapping angled floor sections,
    // never a uniform stack scaled to a building's bounding box.
    if(compact&&Math.max(w,h,d)>4&&thin>.68)buckled(m,s,b,r,detail)
    else flake(m,r,c,w,h*.89,d,choice(r,body),h*(r()-.5)*.6,h*(r()-.5)*.58)
    const count=detail?clamp(Math.round(w*d*.195),5,24):3
    for(let j=0;j<count;j++){
      const a=r()-.5,t=r()-.5
      const x=c[0]+a*w*.84,z=c[2]+t*d*.84
      const height=(r()-.04)*h*.37
      const width=Math.min(w*.74,1.33+3.2*r()),depth=Math.min(d*.65,.75+2.08*r())
      const lift=Math.min(h*.32,.99)
      const y=c[1]+height
      flake(m,r,[x,y,z],width,.12+lift*.54,depth,choice(r,r()<.74?body:trim),lift*(r()-.5)*2,lift*(r()-.5)*1.7,(r()-.5)*1.44)
    }
  }
  if(!detail)return
  // The visible edge of a pile needs as much articulation as its top.
  // Place remnants in metres so a steel tie never scales to room width.
  if(compact||h<2.35)for(let face=0;face<4;face++){
    const along=face%2===0,count=clamp(Math.round((along?w:d)*1.54),4,21)
    const sign=face<2?1:-1
    for(let j=0;j<count;j++){
      const t=(j+r())/count-.5,n=sign*(.42+r()*.071)
      const x=c[0]+w*(along?t:n),z=c[2]+d*(along?n:t)
      const a:V=[x,b.lo[1]+h*(.075+r()*.76),z]
      const k=clamp((.35+r()*.68)*Math.min(h,1.14),.15,1.16)
      const cut=(r()-.5)*.86,dir=(along?0:Math.PI*.5)+cut
      flake(m,r,a,k*(.74+r()*1.11),k*.57,k*(.6+r()*.53),choice(r,j%4?body:trim),k*(r()-.5),k*(r()-.5),dir)
      if(j%6===0){
        const end=plus(a,along?[k,.21*k,sign*k*.67]:[sign*k*.67,-k*.27,k])
        const bent=plus(end,along?[k*.48,-k*.5,sign*k*.3]:[sign*k*.18,-k*.58,k*.65])
        m.rod(a,end,.027,choice(r,iron),5);m.rod(end,bent,.022,choice(r,iron),5)
      }
    }
  }
  const surface=b.hi[1]
  for(let i=0;i<clamp(Math.ceil(span*1.48),5,29);i++){
    const x=c[0]+w*(r()-.5)*.92,z=c[2]+d*(r()-.5)*.9
    const a:V=[x,surface-over*.72,z]
    const k=Math.min(1,.22+r()**2*.86,thin*.51)
    if(i%5===1){
      const q:V=[x+.71*k,a[1]+(.56+r())*k,z-.4*k]
      const e:V=[q[0]+k*(r()-.7)*1.9,q[1]+k*(r()-.5),q[2]+k*r()]
      for(let j=0;j<2;j++){
        const add:V=[0,0,j*.096]
        m.rod(plus(a,add),plus(q,add),.022,char,5)
        m.rod(plus(q,add),plus(e,add),.022,choice(r,iron),5)
      }
    }else if(i%7===2&&span>4){
      const end:V=[x+(r()-.5)*Math.min(4,w),a[1]+k*1.3,z+(r()-.5)*Math.min(4,d)]
      girder(m,a,end,.075,choice(r,wood?timber:iron))
    }else flake(m,r,a,k*1.52,k*.69,k,choice(r,i%3?trim:body),k*(.5-r()),k*(.5-r()),6*r())
  }
  if(!wood&&Math.min(w,d)>2.9&&r()<.76)tornWindow(m,r,[c[0]+w*(r()-.5)*.58,surface-.2,c[2]+d*(r()-.5)*.58],.93+r()*1.54)
}
