import * as T from 'three'
import {Batch,type Section} from '../geometry'
import {wallStyle} from '../curtain-wall'
import {seeded} from '../terrain'
import {type Site,type V,type Bounds,type State,type PaneStrike,local,whole,center,extent,clamp,isPost} from './model'
import {damageCells} from './lattice'
import {ledges} from './shapes'
import {ruins} from './scrap'

type Surface={material:T.Material;triangles:Float32Array;boxes:Float32Array}
export type Skin={site:Site;surfaces:Surface[];prop?:T.Object3D}
type Polygon=number[][]
const stride=11

// Copy only triangles belonging to the damaged structure. Convert once to
// its rest frame so child cuts can retain the original UVs and lighting.
export function capture(site:Site,panels:Section[],prop?:T.Object3D):Skin{
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw)
  const surfaces:Surface[]=[]
  for(const {geometry,material,first,count} of panels){
    const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal')
    const tint=geometry.getAttribute('color'),uv=geometry.getAttribute('uv')
    const triangles=new Float32Array(count*stride),boxes=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      const j=first+i,k=i*stride
      const dx=p.getX(j)-site.base[0],dz=p.getZ(j)-site.base[2]
      triangles[k]=dx*c-dz*s
      triangles[k+1]=p.getY(j)-site.base[1]
      triangles[k+2]=dx*s+dz*c
      triangles[k+3]=tint?.getX(j)??1;triangles[k+4]=tint?.getY(j)??1;triangles[k+5]=tint?.getZ(j)??1
      triangles[k+6]=n.getX(j)*c-n.getZ(j)*s
      triangles[k+7]=n.getY(j)
      triangles[k+8]=n.getX(j)*s+n.getZ(j)*c
      triangles[k+9]=uv?.getX(j)??0;triangles[k+10]=uv?.getY(j)??0
      if(i%3===2)for(let a=0;a<3;a++){
        const v=triangles[k+a],w=triangles[k+a-stride],z=triangles[k+a-stride*2],j=(i-2)*2+a
        boxes[j]=Math.min(v,w,z);boxes[j+3]=Math.max(v,w,z)
      }
    }
    surfaces.push({material,triangles,boxes})
  }
  let model:T.Object3D|undefined
  if(prop){
    model=prop.clone(true)
    model.traverse(o=>{
      if(o.name==='trestle'||o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial&&site.kind==='car')o.visible=false
    })
    const dx=prop.position.x-site.base[0],dz=prop.position.z-site.base[2]
    model.position.set(dx*c-dz*s,prop.position.y-site.base[1],dx*s+dz*c)
    model.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-site.yaw))
  }
  return {site,surfaces,prop:model}
}

// Recover the original bay at a surface hit. The first triangle of each
// curtain-wall quad runs across the base, then straight up the jamb.
export function paneAt(skin:Skin,hit:V):PaneStrike|undefined{
  const [x,y,z]=local(skin.site,hit)
  for(const {triangles:t} of skin.surfaces){
    for(let i=0;i<t.length;i+=stride*3){
      if(t[i+10]>-3000||t[i+10]!==t[i+stride+10])continue
      const ax=t[i],az=t[i+2],bottom=t[i+1],height=t[i+2*stride+1]-bottom
      if(y<=bottom||y>=bottom+height)continue
      const dx=t[i+stride]-ax,dz=t[i+stride+2]-az
      const len2=dx*dx+dz*dz
      const side=((x-ax)*dx+(z-az)*dz)/len2
      if(side<=0||side>=1||((x-ax)*dz-(z-az)*dx)**2>.16*len2)continue
      const s=t[i+9]+side*(t[i+stride+9]-t[i+9])
      const r=t[i+10]+(y-bottom)/height*(t[i+2*stride+10]-t[i+10])
      const column=Math.floor(s),row=Math.floor(r),u=s-column,v=r-row
      const design=wallStyle(row),metal=design<3
      const width=metal?.481:design===4||design===5?.419:.359
      if(Math.abs(u-.5)>width||Math.abs(v-(metal?.536:.52))>(metal?design===1?.355:.411:.37))continue
      return [column,row,u,v,0]
    }
  }
}

function clip(poly:Polygon,axis:number,edge:number,sign:number):Polygon{
  const next:Polygon=[]
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i]
    const da=(a[axis]-edge)*sign,db=(b[axis]-edge)*sign
    if((da<0)!==(db<0)){
      const t=da/(da-db)
      next.push(a.map((v,k)=>v+(b[k]-v)*t))
    }
    if(db>=0)next.push(b)
  }
  return next
}
function intersects(boxes:Float32Array,offset:number,b:Bounds){
  for(let j=0;j<3;j++)if(boxes[offset+j]>b.hi[j]||boxes[offset+j+3]<b.lo[j])return false
  return true
}
function opening(poly:Polygon,gap:Bounds){
  const out:Polygon[]=[]
  for(const d of [1,0,2]){
    const under=clip(poly,d,gap.lo[d],-1)
    if(under.length>=3)out.push(under)
    poly=clip(poly,d,gap.lo[d],1)
    const over=clip(poly,d,gap.hi[d],1)
    if(over.length>=3)out.push(over)
    poly=clip(poly,d,gap.hi[d],-1)
    if(poly.length<3)break
  }
  return out
}
function edges(site:Site,b:Bounds):Bounds{
  const envelope=whole(site)
  const lo:V=[...b.lo],hi:V=[...b.hi]
  for(let j=0;j<3;j++){
    if(lo[j]<=envelope.lo[j]+.001)lo[j]=-Infinity
    if(hi[j]>=envelope.hi[j]-.001)hi[j]=Infinity
  }
  return {lo,hi}
}
function prepare(surface:Surface,b:Bounds,holes:Bounds[],shade:number){
  const {triangles:a,boxes,material}=surface
  const coords:number[]=[],colors:number[]=[],normals:number[]=[],uv:number[]=[]
  function emit(v:ArrayLike<number>,i=0){
    let tint=shade
    for(let k=0;k<3;k++){
      const x=v[i+k]
      const gap=Math.min(x-b.lo[k],b.hi[k]-x)
      if(shade>=.95||gap>.38){coords.push(x);continue}
      const spike=Math.sin(v[i+(k+1)%3]*39.37+v[i+(k+2)%3]*20.91)
      const amount=(.38-gap)*(.41+Math.abs(spike)*1.68)
      coords.push(x+(x-b.lo[k]<.4?amount:-amount))
      tint*=.61+spike*.18
    }
    colors.push(v[i+3]*tint,v[i+4]*tint,v[i+5]*tint)
    normals.push(v[i+6],v[i+7],v[i+8]);uv.push(v[i+9],v[i+10])
  }
  for(let j=0,i=0;j<boxes.length;j+=6,i+=stride*3){
    if(!intersects(boxes,j,b))continue
    let whole=true
    for(let d=0;d<3;d++)if(boxes[j+d]<b.lo[d]||boxes[j+d+3]>b.hi[d])whole=false
    if(whole&&!holes.some(h=>intersects(boxes,j,h))){
      emit(a,i);emit(a,i+stride);emit(a,i+stride*2);continue
    }
    let tri:Polygon=Array.from({length:3},(_,k)=>Array.from(a.subarray(i+k*stride,i+(k+1)*stride)))
    for(let d=0;d<3&&tri.length>=3;d++){
      if(boxes[j+d]<b.lo[d])tri=clip(tri,d,b.lo[d],1)
      if(boxes[j+d+3]>b.hi[d])tri=clip(tri,d,b.hi[d],-1)
    }
    if(tri.length<3)continue
    let polygons=[tri]
    for(const gap of holes)if(intersects(boxes,j,gap))polygons=polygons.flatMap(p=>opening(p,gap))
    for(const p of polygons)for(let t=1;t<p.length-1;t++){emit(p[0]);emit(p[t]);emit(p[t+1])}
  }
  if(!coords.length)return
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=true;mesh.receiveShadow=true
  return mesh
}

const tones={concrete:0x877e72,steel:0x494746,timber:0x735139,masonry:0x855746,sheet:0x5c6468}
// Visible support stays inside the same section used by rays and vehicles.
function exposedPost(m:Batch,site:Site,x:number,y:number,z:number,size:V){
  const [w,h,d]=size
  const tint=tones[site.material],steel=site.material==='steel'
  const r=seeded(Math.round(x*431+z*353+y*769))
  if(w<.23||h<.52||site.material==='timber'){
    m.box(x,y,z,w,h,d,tint)
    return
  }
  const band=Math.min(.32,h*.12),toe=Math.min(.64,h*.22)
  m.box(x,y,z,w,toe,d,steel?0x79736a:tint)
  m.box(x,y+h-band,z,w,band,d,0x746d61)
  if(steel){
    // A weathered web, short gussets, flanges and exposed anchor plates.
    m.box(x,y+toe,z,w*.17,h-toe,d*.94,0x453d37)
    for(const k of [-1,1]){
      m.box(x,y+toe,z+d*.43*k,w,h-toe,d*.14,r()<.5?0x68645d:0x594c44)
      m.box(x,y+toe,z+d*.27*k,w*.97,.087,d*.34,0x886151)
      for(const a of [-1,1]){
        const u=x+w*.32*a
        m.box(u,y+toe+.087,z+d*.26*k,.096,.07,.096,tint)
        m.tri([x,y+toe,z+d*.28*k],[u,y+toe,z+d*.28*k],[x,y+toe+h*.18,z+d*.28*k],0x554a45)
      }
    }
  }else{
    m.box(x,y+toe,z,w*.96,h-toe,d*.96,tint)
    for(const k of [-1,1]){
      const u=x+w*k*.43
      const at=y+toe+(h-toe)*r()*.54
      const v=z+d*(r()-.5)*.44
      m.rod([u,at,v],[x+w*k*.54,at+h*.17,v+d*.22],.024,0x4e443e,4)
      m.tri([u,at,v],[x+w*k*.5,at+.07,v-d*.24],[u,at+h*.24,v],0xac9181)
    }
  }
}
function openBay(m:Batch,site:Site,b:Bounds,holes:Bounds[]){
  const [x,,z]=center(b),[w,h,d]=extent(b)
  const base=b.lo[1],cap=b.hi[1],wood=site.material==='timber'
  const seed=seeded(Math.round(x*417+z*983+base*593))
  const frame=wood?0x473123:0x3b3834,brick=tones[site.material]
  const blocked=(u:number,y:number,v:number)=>Math.abs(u)<site.size[0]/2&&Math.abs(v)<site.size[2]/2&&
    !holes.some(g=>u>g.lo[0]&&u<g.hi[0]&&v>g.lo[2]&&v<g.hi[2]&&y>=g.lo[1]&&y<=g.hi[1])
  // Finish only the faces adjacent to surviving bays. Cars and people
  // can see and move through the same void the collision solver cut out.
  const y=(base+cap)*.5
  if(blocked(x,base-.02,z))m.box(x,base-.05,z,w,.077,d,0x514d47)
  if(blocked(x,cap+.02,z)){
    m.box(x,cap-.11,z,w,.136,d,0x393633)
    for(const i of [-1,0,1])m.box(x+i*w*.33,cap-.22,z,.118,.136,d,frame)
  }
  for(const axis of [0,1]){
    const half=(axis?d:w)*.5,span=axis?w:d
    for(const sign of [-1,1]){
      const at=(u:number,v:number,inset=0):V=>axis?[x+u,v,z+(half-inset)*sign]:[x+(half-inset)*sign,v,z+u]
      const point=at(0,y,-.025)
      if(blocked(...point)){
        const [a,,c]=at(0,y,-.05)
        m.box(a,base,c,axis?span:.1,h,axis?.1:span,wood?0x533e2f:0x45413d)
        for(let j=0;j<5;j++){
          const [u,,v]=at((j-2)*span/5,y,.036)
          m.box(u,base+.07,v,axis?.09:.075,h-.16,axis?.075:.09,j%2?frame:0x282827)
        }
        continue
      }
      if(Math.abs(point[axis?2:0])<(site.size[axis?2:0]/2))continue
      // Uneven breaks along the lip, sheared ties and folded flashing.
      for(let j=0;j<8;j++){
        const i=span*(j/8-.5),k=i+span/8
        const a=at(i,cap-.06,-.027),e=at(k,cap-.1,-.02),q=at(i+span/16,cap-.14-.45*seed(),seed()*.3)
        m.tri(a,e,q,j%2?brick:0x73685b);m.tri(e,at(k,cap-.16,.75),q,frame)
        if(seed()>.44){
          const r=at(i,cap-.15-seed()*.52,.23)
          m.rod(at(i,cap+.04,.15),r,.023,frame,4)
          m.rod(r,at(i+.06+seed()*.19,r[1]-.12-seed()*.45,.16),.02,frame,4)
        }
      }
      const lean=seed()>.5?1:-1
      const a=at(lean*span*.43,base+.06,.23)
      const e=at(lean*span*.23,base+h*(.38+seed()*.32),.53)
      m.rod(a,e,wood?.09:.12,frame,5)
      for(const u of [-.062,.062])m.rod([e[0]+u,e[1],e[2]],at(lean*span*(.16+u),e[1]+.27,.47),.023,brick,4)
      for(let j=0;j<12;j++){
        const [u,,v]=at((seed()-.5)*span,base,seed()*.88)
        const r=.045+.24*seed(),a=seed()*Math.PI
        m.box(u,base+.036,v,r,.025+.67*r,r*1.35,j%2?brick:0x6a645c,Math.cos(a),Math.sin(a))
      }
    }
  }
}
function exposed(m:Batch,s:Site,b:Bounds,loose:boolean,detail:boolean){
  const [x,,z]=center(b),[w,h,d]=extent(b)
  if(Math.min(w,h,d)<.045)return
  const rng=seeded(Math.floor(1339+x*71+z*237+b.lo[1]*97))
  const ash=tones[s.material],wood=s.material==='timber'
  const skin=Math.min(.22,h*.18)
  const y=b.lo[1],thickness=Math.min(.28,d*.11,w*.11)
  // Show fractured floor plates, recessed interiors and exposed ties on
  // cut faces. Keep exterior trim and glazing clear of the interior mesh.
  m.box(x,y+skin*.4,z,w*(loose?.59:.86),Math.max(.08,h-skin),d*(loose?.59:.86),loose?0x423f3d:0x282828)
  const floors=clamp(Math.round(h/3.85),1,detail?9:2)
  for(let j=0;j<=floors;j++){
    const at=y+(h-skin)*j/floors
    const offset=detail?rng()*.15:0
    m.box(x+offset,at,z-offset,w*(.86+.115*rng()),skin,d*(.89+.093*rng()),j%2?ash:0x78716b)
    if(detail&&loose)for(const side of [-1,1]){
      m.box(x+w*side*.383,at-.08,z,.28,.31,d*.855,0x393835)
      m.box(x,at-.09,z+d*side*.376,w*.869,.29,.25,0x414344)
      for(let i=-1;i<=1;i++){
        const edge:V=[x+w*(i*.31+.04*rng()),at,z+d*.459*side]
        m.rod(edge,[edge[0]+.42-rng()*.8,at-.27+.63*rng(),edge[2]+side*(.35+1.7*rng())],.053,0x4d4943,4)
        m.box(x+w*.35*i,at,z+d*.434*side,w*(.13+rng()*.18),.16+rng()*.34,.83+rng()*.93,0x69605a)
      }
    }
  }
  if(!detail)return
  for(const side of [-1,1]){
    for(const a of [-1,1])m.box(x+side*w*.387,y,z+a*d*.38,.34,h,.36,ash)
    for(let j=0;j<5;j++){
      const u=(j+rng())/5-.5
      const k=Math.min(1.4,h*(.22+rng()*.5))
      const p:V=[x+u*w,y+h-k,z+side*d*.47]
      m.rod(p,[p[0]+rng()*.32-.16,y+h+rng()*.66,p[2]+side*.21],wood?.07:.028,wood?ash:0x3d3732,4)
      const a=thickness*(.58+rng()*1.4)
      m.box(x+side*w*.485,y+h-skin-.08,z+u*d,a,.1+rng()*.4,a*1.5,ash)
    }
  }
}

// Child groups rotate about their own physical centre. Materials are shared
// with the intact city, geometry is private to the cut.
export function section(skin:Skin,bounds:Bounds,mat:T.Material,state?:State,detail=true,generation=0,compact:boolean|'buckled'=false){
  const {site}=skin
  const root=new T.Group(),pieces=new T.Group(),shell=new Batch()
  const holes=state?.damage.length?damageCells(site,state).filter(g=>g.loss>=1).map(g=>g.bounds):[]
  const mid=center(bounds)
  pieces.position.set(-mid[0],-mid[1],-mid[2]);root.add(pieces)
  if(bounds.hi[1]>.01){
    const frame=edges(site,bounds)
    if(compact!==true)for(const source of skin.surfaces){
      const part=prepare(source,frame,holes.map(b=>edges(site,b)),state?1:compact==='buckled'?.63:Math.max(.68,.96-generation*.104))
      if(part)pieces.add(part)
    }
    if(skin.prop&&!generation){
      const clone=skin.prop.clone(true)
      clone.userData.sharedSkin=true
      pieces.add(clone)
    }
    const house=site.kind==='building'
    if(house){
      if(!state||state.top<site.size[1]||!skin.surfaces.length){
        if(generation||compact)ruins(shell,site,bounds,detail,!!compact)
        else if(!state||!skin.surfaces.length)exposed(shell,site,bounds,true,detail)
        else {
          const cap={lo:[...bounds.lo] as V,hi:bounds.hi}
          cap.lo[1]=Math.max(0,cap.hi[1]-.38)
          exposed(shell,site,cap,false,detail)
        }
      }
      for(const gap of holes)openBay(shell,site,gap,holes)
    }else if(generation&&!isPost(site))ruins(shell,site,bounds,detail,!!compact)
    else if(!pieces.children.length)exposed(shell,site,bounds,true,detail)
  }
  if(state?.bearings)for(const {p,size} of ledges(site,state)){
    const dx=p[0]-site.base[0],dz=p[2]-site.base[2],c=Math.cos(site.yaw),s=Math.sin(site.yaw)
    const x=dx*c-dz*s,z=dx*s+dz*c
    exposedPost(shell,site,x,state.bearings.bottom,z,size)
  }
  if(shell.count)pieces.add(shell.mesh(mat))
  return root
}
export function release(root:T.Object3D){
  root.removeFromParent()
  function visit(o:T.Object3D){
    if(o.userData.sharedSkin)return
    if(o instanceof T.Mesh)o.geometry.dispose()
    for(const c of o.children)visit(c)
  }
  visit(root)
}
