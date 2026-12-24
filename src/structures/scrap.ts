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
    s.vertexShader=`varying vec2 breakUV;
    varying vec3 glow;
    #ifndef USE_INSTANCING
      attribute vec3 fixtureLight;
    #endif
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        glow=vec3(0.);
      #else
        glow=fixtureLight;
      #endif
      vec3 axis=abs(normal);
      breakUV=axis.y>max(axis.x,axis.z)?position.xz:(axis.x>axis.z?position.zy:position.xy);
      #ifdef USE_INSTANCING_COLOR
        float seed=fract(instanceColor.r*773.);
        transformed+=.12*vec3(sin(seed*19.+position.y*4.),cos(position.z*5.+seed*7.),sin(seed*23.+position.x*6.));
        breakUV+=vec2(seed*23.,seed*14.);
      #endif`)
    s.fragmentShader=`varying vec2 breakUV;
    varying vec3 glow;
    uniform sampler2D fissures,grain,mortar;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 chalk=texture2D(grain,breakUV*.37).rgb;
      float spall=texture2D(mortar,breakUV*2.86).r;
      float crack=texture2D(fissures,breakUV*.29+vec2(.11,.31)).r;
      diffuseColor.rgb*=clamp(.37+1.9*spall+.65*chalk+crack*2.15,vec3(.19),vec3(1.79));
      diffuseColor.rgb*=mix(.48,1.13,smoothstep(.018,.114,crack));`).replace('#include <opaque_fragment>',`
      outgoingLight+=glow*(.22+diffuseColor.rgb*1.56);
      #include <opaque_fragment>`)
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
// Collapse exposes layered floor edges, folded window walls and framing.
// Use the original shell axes so these rotate with a piece on its way down.
function buckled(m:Batch,s:Site,b:Bounds,r:Rng,detail:boolean){
  const c=center(b),size=extent(b)
  const wood=s.material==='timber',brick=s.material==='masonry'
  const skin=wood?timber:brick?bricks:stone
  const rim=wood?0xd3aa7b:brick?0xce916b:0xbeb5a5
  const dark=wood?0x3a3029:0x393636
  const glass=[0x819ca1,0x485f6a,0xa8b5ba,0x53616a]
  const [w,h,d]=size
  // The middle is a dark, uneven mass. Several offset ridges run right
  // through it. They continue across adjacent faces instead of tiling them.
  flake(m,r,c,w*.94,h*.93,d*.93,dark,h*(r()-.5)*.25,h*(r()-.5)*.3)
  const n=clamp(Math.round(h/2.7),2,detail?6:3)
  const slant=(r()-.5)*Math.min(4,h)
  for(let i=0;i<n;i++){
    const y=c[1]+h*((i+.4+r()*.2)/n-.5)
    const x=c[0]+w*(r()-.5)*.095,z=c[2]+d*(r()-.5)*.1
    const rise=Math.min(h/n,1.7)
    flake(m,r,[x,y,z],w*(.89+r()*.16),rise*.68,d*(.91+r()*.15),choice(r,skin),
      slant*.5+rise*(r()-.5),rise*(r()-.5)*1.6,(r()-.5)*.21)
  }
  for(let axis=0;axis<3;axis++){
    let u=(axis+1)%3,v=(axis+2)%3
    if(size[u]<size[v]){const t=v;v=u;u=t}
    const a=size[u],b=size[v],depth=size[axis]
    const density=a*b
    for(const sign of [-1,1]){
      const relief=Math.min(depth*.24,1.36)
      const frame=(x:number,y:number,z:number):V=>{
        const p:V=[...c]
        p[u]+=x;p[v]+=y;p[axis]+=sign*(depth*.5+z)
        return p
      }
      const slope=(r()-.5)*.87,cut=r()>.49?1:-1
      const count=clamp(Math.round(density/(detail?5.2:10)),detail?5:3,detail?19:9)
      // Ragged cross sections with spalled light edges and a darker underside.
      // Draw overlapping material in strips at different angles and depths.
      for(let i=0;i<count;i++){
        const large=i<3
        const x=(r()-.5)*a*(large?.29:.8)
        const y=(large?(i-1)*.256+(r()-.5)*.18:r()*.83-.415)*b
        const length=large?a*(.61+r()*.39):Math.min(a*.56,.87+r()*3.26)
        const height=Math.min(b*(large?.32:.225),.38+r()*(large?1.78:1.13))
        const grade=slope+(r()-.5)*(large?.52:2.21)
        const shift=(r()-.5)*relief*1.3
        const thickness=Math.min(relief*.72,.11+.54*r())
        const inset=relief*(large?.22+r()*.3:r()*.38)
        const point=(j:number,k:number,t:number)=>{
          const fx=clamp(x+j*length,-a*.499,a*.499)
          const fy=clamp(y+j*grade*Math.min(b*.52,length)+k*height,-b*.49,b*.49)
          const edge=Math.abs(fx/a)*Math.abs(fy/b)
          return frame(fx,fy,t+shift*j-inset-relief*edge*1.14)
        }
        const tint=choice(r,skin),light=r()<.58?rim:choice(r,skin)
        const row=[
          point(-.46,-.24-r()*.25,0),point(-.31+r()*.51,-.42-r()*.15,.14),
          point(.34+r()*.16,-.25-r()*.22,-.12),point(.42+r()*.07,.15+r()*.34,0),
          point(r()*.59-.25,.28+r()*.22,.05),point(-.29-r()*.2,.19+r()*.24,-.11)
        ]
        const crown=point(0,0,thickness*.6)
        for(let j=0;j<6;j++){
          const p=row[j],q=row[(j+1)%6],back:V=[...p],base:V=[...q]
          back[axis]-=sign*thickness;base[axis]-=sign*thickness
          m.tri(p,q,crown,j===1&&i%4===0?light:tint)
          m.quad(p,back,base,q,j===0||j===4?light:j===1?dark:choice(r,skin))
        }
      }
      if(density<1.5)continue
      const strut=choice(r,wood?timber:iron)
      const bars=detail?clamp(Math.ceil(a/2.9),2,6):1
      for(let j=0;j<bars;j++){
        const k=(r()-.5)*.77,angle=(r()-.5)*.97
        const from=-.47*a+r()*a*.31,to=a*(.13+r()*.355)
        const lo=b*clamp(k-angle*.31,-.48,.48),hi=b*clamp(k+angle*.46,-.48,.48)
        const start=frame(from,lo,-relief*.57),bend=frame((from+to)*.5,k*b,.11)
        const end=frame(to,hi,.14-relief*r()*.47)
        const radius=Math.min(.14,b*.093,wood?.084:r()*.11+.044)
        m.rod(start,bend,radius,strut,4);m.rod(bend,end,radius,strut,4)
        if(j===0&&!wood&&!brick){
          // A bent mullion with a few smoke-blue teeth of safety glass.
          const lower=frame(to*.79,hi-Math.min(b*.31,1.37)*cut,-relief*.13)
          const other=frame((from+to)*.5,k*b-Math.min(b*.29,1.26)*cut,.14)
          m.rod(end,lower,.056,0x797c79,4)
          m.rod(bend,other,.051,0xbbb3a6,4)
          m.rod(other,mix(other,lower,.71),.05,0x535d60,4)
          m.tri(end,mix(end,lower,.89),mix(bend,end,.54),choice(r,glass))
          m.tri(other,mix(other,bend,.91),mix(other,lower,.34),choice(r,glass))
          m.tri(bend,mix(bend,other,.55),mix(bend,end,.34),choice(r,glass))
        }else if(detail){
          const anchor=mix(bend,end,r()*.78)
          const mid=frame(to*.67,hi*.92,.22+r()*.43)
          const tip=frame(to*.56,hi-.27*cut,.16+r()*.25)
          m.rod(anchor,mid,.022,strut,4);m.rod(mid,tip,.019,strut,4)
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
