import * as T from 'three'
import {bytes,inflate,sculptures} from './pack'
import {closeLens} from './macro'
import {tabletop,object,enamel as finish} from './tabletop'
import {armrest,bracelet} from './hand-rest'
import {type Brushwork,bottle,enamel} from './sisters'
import {polishArt} from './enamel'
import {seeded,type XY} from './terrain'
import {texture} from './geometry'

const nx=25,ny=33,area=nx*ny*3
export function nailSurfaces(data:ArrayBuffer){
  const {pos,geometry}=sculptures(data)()
  const offset=8+pos.byteLength/2+geometry.index!.array.byteLength
  const bed=Float32Array.from(new Int16Array(data,offset,5*area),a=>a/128000)
  const relief=new Uint8Array(data,offset+10*area)
  if(relief.length!==pos.length/3)throw Error('Bad hand surface')
  const buffer=new Float32Array(pos.length)
  const r=seeded(97721),hue=new T.Color(0x915038),flush=new T.Color(0x922d1e)
  const tint=new T.Color(),patch=new T.Color(0x5b291f)
  const surfaces=Array.from({length:5},(_,i)=>{
    const g=new T.PlaneGeometry(1,1,nx-1,ny-1)
    const points=bed.subarray(i*area,(i+1)*area)
    g.setAttribute('position',new T.BufferAttribute(points,3))
    g.computeVertexNormals();g.computeBoundingBox()
    return g
  })
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2]
    const blend=.23*Math.exp(-(((z-.026)*96)**2))+.15*Math.max(0,1-29*Math.abs(z-.055))
    const warmth=.215*Math.min(1,Math.max(0,(z-.004)*27))
    tint.copy(hue).lerp(flush,blend+warmth).lerp(patch,.043*Math.sin(x*216+8*z)+.062)
    tint.multiplyScalar((.962+r()*.073)*(1-relief[i/3]*.0024)*(.84+Math.min(.21,y*17))).toArray(buffer,i)
  }
  geometry.setAttribute('color',new T.BufferAttribute(buffer,3))
  return {surfaces,geometry}
}

function skinDetail(g:T.BufferGeometry){
  const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    uv[2*i]=p.getX(i)*39+p.getY(i)*17
    uv[2*i+1]=p.getZ(i)*39-p.getY(i)*11
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  const surface=texture(c=>{
    const r=seeded(817045)
    c.fillStyle='#828282'
    c.fillRect(0,0,512,512)
    const nx=64,ny=38,point:XY[]=[]
    for(let i=0;i<nx*ny;i++)point.push([r()*7.34-2,r()*9-3])
    const at=(x:number,y:number):XY=>{
      const [u,v]=point[((y+ny)%ny)*nx+((x+nx)%nx)]
      return [x*512/nx+u+4*(y&1),y*512/ny+v]
    }
    for(let y=-2;y<=ny+2;y++)for(let x=-2;x<=nx+2;x++){
      const [a,b]=at(x,y)
      c.lineWidth=.42+r()*.91
      c.strokeStyle='rgba(5,5,5,'+(.05+r()*.075)+')'
      c.beginPath()
      for(const [dx,dy]of [[0,1],[1,0],[1-(y&1)*2,-1]]){
        const [u,v]=at(x+dx,y+dy)
        c.moveTo(a,b);c.quadraticCurveTo((a+u)*.5+1,(b+v)*.5-.4,u,v)
      }
      c.stroke()
      if(r()<.29){
        c.fillStyle='#28282829'
        c.beginPath();c.ellipse(a,b,.6+r()*.619,.839+r(),r()*3,0,2*Math.PI);c.fill()
      }
    }
    const pix=c.getImageData(0,0,512,512)
    for(let j=0;j<pix.data.length;j+=4){
      const g=pix.data[j]+(r()+r()-1)*13
      pix.data[j]=pix.data[j+1]=pix.data[j+2]=g
    }
    c.putImageData(pix,0,0)
  },512,512)
  surface.colorSpace=T.NoColorSpace
  return new T.MeshStandardMaterial({color:new T.Color(2.06,2.019,1.98),vertexColors:true,roughness:.67,
    map:surface,bumpMap:surface,bumpScale:.000026,emissive:0x321006,emissiveIntensity:.087})
}

function brush(scene:T.Scene){
  const root=new T.Group(),pick=new T.Group()
  scene.add(root,pick)
  const wet=new T.MeshPhysicalMaterial({color:0xdf4531,clearcoat:.51,roughness:.363})
  const wood=finish(0xc7915b,.647)
  const part=(at:T.Group,a:number,b:number,top:number,bottom:number,mat:T.Material)=>{
    object(at,new T.CylinderGeometry(top,bottom,b-a,20),mat,[0,(a+b)*.5,0])
  }
  part(root,0,.0075,.00062,.000354,wet)
  part(root,.0071,.0105,.00131,.00086,finish(0xd5ae69,.291,.78))
  part(root,.0103,.036,.00156,.00129,finish(0x27182a,.38))
  part(root,.035,.072,.0079,.0061,finish(0x311a22,.229))
  part(pick,.001,.0068,.000726,.00019,wood)
  part(pick,.0068,.071,.00074,.000726,wood)
  part(pick,0,.001,.00019,.000113,wet)
  for(let i=0;i<4;i++)part(root,.01-.00068*i,.01021-.00068*i,.00142,.00142,finish(0x907146,.291,.6))
  root.visible=pick.visible=false
  return (p:T.Vector3,t:number,usePick:boolean,dye:number)=>{
    root.visible=t<1&&!usePick;pick.visible=t<1&&usePick
    if(t>=1)return
    wet.color.set(enamel[dye])
    const active=usePick?pick:root
    active.position.copy(p)
    active.position.y+=.00015+t*.018
    active.position.x+=.007*t
    active.rotation.set(.088+Math.sin(t*4)*.133,0,-1.036-.529*t)
  }
}

export type PaintView={
  finger:number
  close:boolean
  ink:number
  tool:number
  pointer?:XY
  height:number
  last:number
  saved:Brushwork[]
  sample?:Brushwork
}
export function manicureSpace(canvas:HTMLCanvasElement){
  const kit=tabletop(canvas)
  const {scene,eye,renderer,sun,fill}=kit
  const lens=closeLens(renderer)
  scene.background=new T.Color(0x694832)
  const root=new T.Group()
  scene.add(root)
  renderer.toneMappingExposure=.937
  sun.position.set(-.477,.67,.29)
  sun.shadow.normalBias=.000121
  Object.assign(sun.shadow.camera,{left:-.23,right:.24,top:.203,bottom:-.21,near:.32,far:1.43})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius=3.8;sun.shadow.bias=-.000024
  sun.intensity=2.39
  fill.color.set(0xffedd3);fill.intensity=.867
  scene.environmentIntensity=.848
  const edge=new T.DirectionalLight(0xffd6bb,1.34)
  edge.position.set(.23,.14,-.521)
  scene.add(edge)
  const key=new T.DirectionalLight(0xbad8ff,.42)
  key.position.set(.734,.152,.316)
  scene.add(key)
  eye.near=.0014;eye.far=2
  eye.fov=36;eye.updateProjectionMatrix()
  const cloth=armrest(scene)
  bracelet(root,cloth)
  let ended=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const tool=brush(scene)
  const nails:T.Mesh<T.PlaneGeometry,T.MeshPhysicalMaterial>[]=[]
  const centres:T.Vector3[]=[],stamp:string[]=[]
  const ready=bytes('dee.bin').then(inflate).then(buf=>{
    if(ended)return
    const {surfaces,geometry}=nailSurfaces(buf)
    const skin=skinDetail(geometry)
    object(root,geometry,skin,[0,0,0])
    for(const [i,surface]of surfaces.entries()){
      const map=texture(g=>polishArt(g,i,[]),512,640)
      map.wrapS=map.wrapT=T.ClampToEdgeWrapping
      const polished=new T.MeshPhysicalMaterial({map,roughness:.322,clearcoat:.613,clearcoatRoughness:.189,envMapIntensity:.832})
      nails.push(object(root,surface,polished,[0,0,0]))
      const c=new T.Vector3().fromBufferAttribute(surface.getAttribute('position'),(ny>>1)*nx+(nx>>1))
      centres.push(c)
    }
  })
  const focus=new T.Vector3(-.006,.013,.008),target=new T.Vector3(),p=new T.Vector3()
  const ray=new T.Raycaster()
  let zoom=0,travel=0,first=true
  const point=(i:number,[u,v]:XY)=>{
    const attr=nails[i].geometry.getAttribute('position')
    const a=u*(nx-1),b=v*(ny-1)
    const x=Math.min(nx-2,Math.floor(a)),y=Math.min(ny-2,Math.floor(b))
    const corner=y*nx+x,t=a-x,k=b-y
    const sample=(n:number)=>attr.getComponent(corner,n)*(1-t)*(1-k)+attr.getComponent(corner+1,n)*t*(1-k)+
       attr.getComponent(corner+nx,n)*(1-t)*k+attr.getComponent(corner+nx+1,n)*t*k
    return p.set(sample(0),sample(1),sample(2))
  }
  const move=new T.Vector3()
  function render(state:PaintView,dt:number,now:number){
    if(!nails.length)return
    const resized=kit.resize()
    const {finger,close,saved,sample}=state
    const marks=sample?saved.concat(sample):saved
    for(const [i,nail]of nails.entries()){
      const own=marks.filter(s=>s.finger===i)
      const value=bottle(own)
      if(stamp[i]===value)continue
      stamp[i]=value
      const map=nail.material.map!
      polishArt((map.image as HTMLCanvasElement).getContext('2d')!,i,own)
      map.needsUpdate=true
    }
    const ease=reduced||first||resized?1:1-Math.exp(-dt*11.6)
    first=false
    const change=close?1:0
    zoom+=(change-zoom)*ease
    const dest=centres[finger]
    if(close)target.copy(dest)
    else target.set(-.009,.012,.004)
    const screenH=canvas.clientHeight,width=canvas.clientWidth
    const usable=Math.max(.38,1-state.height/screenH)
    const height=Math.max(.208/(usable+.072),.211/eye.aspect)
    const detail=nails[finger].geometry.boundingBox!.getSize(move).z
    const span=Math.max(detail*1.79/usable,detail*1.23/eye.aspect)
    const desired=close?span:height
    travel+=(desired-travel)*ease
    focus.lerp(target,ease)
    const distance=travel/(2*Math.tan(Math.PI*.1))
    const tilt=.635-.259*zoom
    eye.position.set(focus.x,focus.y+Math.cos(tilt)*distance,focus.z+Math.sin(tilt)*distance)
    eye.lookAt(focus);eye.updateMatrixWorld()
    eye.projectionMatrix.elements[9]=-Math.min(.34,state.height/screenH*.927-.088)
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    if(state.pointer&&close&&zoom>.94){
      const t=sample?0:Math.max(0,Math.min(1,(now-state.last-140)/323))
      tool(point(finger,state.pointer),t*t,state.tool===7,state.ink)
    }else tool(focus,1,false,state.ink)
    lens.draw(scene,eye,distance,(1-zoom)*.046+.0068)
  }
  function hit(x:number,y:number,limit=-1){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),eye)
    const hits=ray.intersectObjects(limit<0?nails:[nails[limit]],false)
    if(hits.length&&hits[0].uv){
      const index=nails.indexOf(hits[0].object as typeof nails[0])
      return {index,uv:[hits[0].uv.x,1-hits[0].uv.y] as XY}
    }
    if(limit>=0)return
    let closest=41,index=-1
    for(const [i,center]of centres.entries()){
      const [sx,sy]=kit.project(center.toArray())
      const d=Math.hypot(sx-x+r.left,sy-y+r.top)
      if(d<closest){index=i;closest=d}
    }
    if(index!==-1)return {index,uv:[.5,.5] as XY}
  }
  return {render,hit,ready,dispose:()=>{ended=true;lens.dispose();kit.dispose()}}
}
