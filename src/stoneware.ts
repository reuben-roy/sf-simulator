import * as T from 'three'
import {type Vessel,type Piece,widthAt,glazes,unpackClay,limit,companion} from './pottery'
import type {World} from './world'
import {seeded} from './terrain'

const tau=Math.PI*2
const smooth=(t:number)=>t*t*(3-2*t)
const cloud=(t:number)=>.5+.5*Math.sin(t)
const clay=new T.Color(0xad7351),slip=new T.Color(0xce9976)
const ochre=new T.Color(0xaf7953),brown=new T.Color(0x76442e)
type Ring={r:number;y:number;row:number;part:'base'|'outer'|'rim'|'inner'|'centre'}

// A single cross section runs up from the recessed foot, around the lip
// and back down to the inside floor. The wheel never leaves an open edge.
function crossSection(p:Vessel,n:number):Ring[]{
  const f=p.wall[0]
  const rings:Ring[]=[]
  const push=(r:number,y:number,row:number,part:Ring['part'])=>rings.push({r,y,row,part})
  for(const [r,h] of [[0,3.6],[f-13,3.6],[f-10,2.8],[f-9,.25],[f-6.2,0],[f-3.2,.61],[f-2.6,3.84]])
    push(r,h,0,'base')
  const y=(t:number)=>6+(p.height-9)*t
  const r=(t:number)=>widthAt(p,t)+.249*Math.cos(64*t)+.162*Math.cos(167*t)
  for(let i=0;i<=n;i++){
    const t=i/n
    push(r(t),y(t),t,'outer')
  }
  for(let j=1;j<=10;j++){
    push(r(1)+2.98*(Math.cos(j*Math.PI/10)-1),y(1)+2.98*Math.sin(j*Math.PI/10),1,'rim')
  }
  for(let i=n-1;i>=0;i--){
    const t=i/n
    const u=.083+.917*t
    push(r(u)-5.96-4.3*Math.pow(1-u,8),y(u)+1.93*Math.pow(1-u,14),u,'inner')
  }
  const floor=rings.at(-1)!
  for(let j=1;j<=16;j++){
    const t=j/16
    push(floor.r*(1-t),floor.y-2.23*(1-Math.exp(-t*11))+.142*Math.sin(t*35)*Math.sin(Math.PI*t),t,'centre')
  }
  return rings
}

export function grit(){
  const n=512,buf=new Uint8Array(n*n*4),r=seeded(4139682)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const v=224+6*Math.cos(j*.927+.44*Math.sin(i*.033))+9*cloud(j*.117+i*.012)+r()*14
    const k=(j*n+i)*4
    buf[k]=Math.min(255,v+4)
    buf[k+1]=v
    buf[k+2]=v-3
    buf[k+3]=255
  }
  for(let m=0;m<3533;m++){
    const u=r()*n,v=r()*n,radius=.28+Math.pow(r(),4)*1.37
    const level=r()**2*.75
    for(let y=Math.floor(v-radius);y<=v+radius;y++){
      for(let x=Math.floor(u-radius);x<=u+radius;x++){
        if(x<0||y<0||x>=n||y>=n)continue
        const dist=Math.hypot(x-u,y-v)
        if(dist>radius)continue
        const k=(x+y*n)*4,d=1-level*Math.sqrt(1-dist/radius)
        buf[k]=Math.min(255,buf[k]*(d+.048))
        buf[k+1]*=d
        buf[k+2]*=d
      }
    }
  }
  const map=new T.DataTexture(buf,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

export function turnMaterial(map:T.Texture,fired:boolean){
  return new T.MeshPhysicalMaterial({
    map,vertexColors:true,roughness:fired?.341:.42,bumpMap:map,bumpScale:fired?.000051:.000155,
    clearcoat:fired?.88:.491,clearcoatRoughness:fired?.181:.294,side:T.DoubleSide,envMapIntensity:1.183
  })
}
const bodyColor=new T.Color(),ink=new T.Color(),depth=new T.Color(),light=new T.Color(),glaze=new T.Color()
export function throwMesh(geometry:T.BufferGeometry,p:Vessel,fired:boolean,boat=false,sides=120,steps=78){
  const profile=crossSection(p,steps),count=profile.length
  const total=(sides+1)*count
  if(!geometry.getAttribute('position')||geometry.getAttribute('position').count!==total){
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(total*3),3))
    geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(total*3),3))
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(total*2),2))
    const indices:number[]=[]
    for(let j=0;j<count-1;j++)for(let i=0;i<sides;i++){
      const a=(sides+1)*j+i,b=a+sides+1
      if(j>0)indices.push(a,a+1,b)
      if(j<count-2)indices.push(a+1,b+1,b)
    }
    geometry.setIndex(indices)
  }
  const pos=geometry.getAttribute('position'),colors=geometry.getAttribute('color'),uv=geometry.getAttribute('uv')
  const enamel=glazes[p.glaze]
  glaze.set(enamel.base);light.set(enamel.light);depth.set(enamel.deep);ink.set(enamel.band)
  const phase=p.height*.13
  for(let i=0;i<=sides;i++){
    const angle=tau*i/sides,ux=Math.cos(angle),uz=-Math.sin(angle)
    const spout=boat?Math.pow(.5+.5*ux,16):0
    const warp=p.dip*(.825*ux+.219*Math.cos(2*angle+.324))
    const stripes=.027*Math.sin(angle*3)+.049*Math.sin(angle)
    const noise=.116*Math.sin(angle*2+phase)+.154*Math.cos(angle*5+.42)
    const footLine=.05+.009*Math.sin(angle*5)+.007*Math.cos(angle*14)
    for(let j=0;j<count;j++){
      const {r,y,row:t,part}=profile[j]
      const u=part==='centre'?0:t
      const outside=part==='outer'
      const lip=u*u*u
      const mug=part==='centre'?1-t:1
      const wobble=(.51*Math.sin(3*angle+.42*u)+.23*Math.cos(2*angle+u*3.54))*u
      const radius=r+wobble+(39*spout+p.dip*(.077*Math.cos(angle*3)+.169*ux))*lip
      const level=y+(warp+9*spout)*lip
      const n=(sides+1)*j+i
      pos.setXYZ(n,radius*ux*(boat?.00128:.001),level*.001,radius*uz*.001)
      uv.setXY(n,i/sides,1-j/(count-1))
      if(!fired){
        const water=.145+.214*cloud(44*u+stripes)+.088*cloud(118*u)+.16*cloud(13*u+.127*ux)
        bodyColor.copy(clay).lerp(slip,water)
      }else if(part==='base'||outside&&u<footLine){
        bodyColor.copy(ochre).lerp(brown,.097+cloud(y*.654)*.182)
      }else{
        const mix=.23*cloud(u*26+noise)+.134*cloud(u*67+stripes+noise)+.26*cloud(u*8+.526+noise)
        bodyColor.copy(glaze).lerp(light,mix*.63).lerp(depth,part==='centre'?.45:Math.pow(1-u,3)*.3)
        if(outside&&p.bands){
          const row=(t-.117)*12.9+stripes+noise*.127
          const index=Math.round(row)
          if(index>=0&&index<12&&(p.bands&(1<<index))){
            const coverage=smooth(limit((.364+noise*.1-Math.abs(row-index))*6,0,1))
            bodyColor.lerp(ink,coverage*(.974-.07*cloud(99*angle)))
          }
        }
        if(part==='rim')bodyColor.lerp(brown,.28+.33*cloud(4*angle)*cloud(2*angle))
        else if(part!=='centre'&&t>.986)bodyColor.lerp(ochre,.24)
      }
      const occlusion=part==='base'?.62:part==='centre'?.683+.158*(1-mug):part==='inner'?.583+.417*t:.835+.165*limit(y/27,0,1)
      colors.setXYZ(n,bodyColor.r*occlusion,bodyColor.g*occlusion,bodyColor.b*occlusion)
    }
  }
  pos.needsUpdate=colors.needsUpdate=uv.needsUpdate=true
  geometry.computeVertexNormals()
  const normals=geometry.getAttribute('normal'),v=new T.Vector3(),b=new T.Vector3()
  for(let j=0;j<count;j++){
    const a=j*(sides+1)
    if(j===0||j===count-1){
      for(let i=0;i<=sides;i++)normals.setXYZ(a+i,0,j===0?-1:1,0)
    }else{
      v.fromBufferAttribute(normals,a).add(b.fromBufferAttribute(normals,a+sides)).normalize()
      normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(a+sides,v.x,v.y,v.z)
    }
  }
  normals.needsUpdate=true
  geometry.computeBoundingSphere()
  return geometry
}
export function potterySet(w:World,p:Piece,lod=false,single=false){
  const design=unpackClay(p.code)
  const pair=companion(w,p)
  const fired=w.now>=p.ready
  const mat=turnMaterial(grit(),fired)
  const root=new T.Group()
  const radius=Math.max(...design.wall)*.001
  const center=pair===undefined||single?0:(radius*.9+.031)*(pair===1?.67:1)
  function add(v:Vessel,boat:boolean,scale:number,x:number){
    const shape=throwMesh(new T.BufferGeometry(),v,fired,boat,lod?48:110,lod?32:72)
    const mesh=new T.Mesh(shape,mat)
    mesh.scale.setScalar(scale)
    mesh.position.x=x
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
    if(boat){
      const a=widthAt(v,.744)*-.00128,b=widthAt(v,.24)*-.00128,h=v.height*.001
      const points=[
        [a+.008,h*.744,0],[a-.023,h*.803,0],[a-.053,h*.745,0],
        [a-.061,h*.55,0],[a-.054,h*.35,0],[b-.021,h*.237,0],[b+.007,h*.266,0]
      ].map(([x,y,z])=>new T.Vector3(x,y,z))
      const handle=new T.TubeGeometry(new T.CatmullRomCurve3(points),35,.0069,10)
      const colors=new Float32Array(handle.attributes.position.count*3)
      const hue=new T.Color(fired?glazes[v.glaze].base:0xb07a51)
      for(let j=0;j<colors.length;j+=3)hue.toArray(colors,j)
      handle.setAttribute('color',new T.BufferAttribute(colors,3))
      const loop=new T.Mesh(handle,mat);loop.castShadow=loop.receiveShadow=true
      mesh.add(loop)
    }
  }
  add(design,false,1,-center)
  if(center>0){
    const boat=pair===0
    add(design,boat,boat?.747:.573,center+(boat?.023:0))
  }
  return root
}
export function dropSet(root:T.Group){
  const set=new Set<T.Material>()
  root.traverse(o=>{
    if(o instanceof T.Mesh){o.geometry.dispose();set.add(o.material)}
  })
  for(const m of set){
    if(m instanceof T.MeshPhysicalMaterial)m.map?.dispose()
    m.dispose()
  }
  root.removeFromParent()
}
