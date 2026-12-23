import * as T from 'three'
import {photo} from './pack'
import {relief} from './furniture'
import type {RoomKit} from './room-kit'
import type {Bake,Cut} from './bakebook'

export const radius=(oblong:boolean)=>oblong?[.183,.105]:[.142,.135]
const sat=(v:number)=>Math.min(1,Math.max(0,v))
const tau=2*Math.PI
const raw=new T.Color(0xffefd1)
const baked=[0xffb962,0xd58a3a,0x964624].map(c=>new T.Color(c))
const flour=new T.Color(0xfff7df),brown=new T.Color(0x622b11),crumb=new T.Color(0xffd283)

// Each cut has a wider middle, a rolled lip on just one side, and two
// tapered tips. Use the very same score for the bench and both shop windows.
function cutAt(cuts:Cut[],x:number,z:number){
  let score=2
  for(const [a,b,c,d]of cuts){
    const u=c-a,v=d-b
    const n=u*u+v*v
    if(n<.001)continue
    const w=((x-a)*u+(z-b)*v)/n
    if(w<=0||w>=1)continue
    const s=((x-a)*v-(z-b)*u)/Math.sqrt(n)
    const width=Math.min(.106,.042+.046*n)*(.109+Math.sqrt(4*w*(1-w)))
    const dist=s/width
    if(Math.abs(dist)<Math.abs(score))score=dist
  }
  return score
}
export function breadPaint(k:RoomKit,oven?:T.IUniform<number>){
  const key=oven?'Dough':'Baker’s flour'
  if(!k.maps.has(key)){
    const mat=k.own(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}))
    k.maps.set(key,mat)
    k.setups.push(Promise.all([photo('crust'),photo('crust-surface',false)]).then(([map,norm])=>{
      if(k.aborted)return
      mat.map=map
      relief(mat,norm)
      mat.normalScale.setScalar(.725)
      if(oven){
        const reliefPass=mat.onBeforeCompile
        mat.customProgramCacheKey=()=> 'dough'
        mat.onBeforeCompile=(shader,renderer)=>{
          reliefPass.call(mat,shader,renderer)
          shader.uniforms.browning=oven
          shader.fragmentShader='uniform float browning;\n'+shader.fragmentShader
            .replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', 'diffuseColor *= mix(vec4(.905,.861,.776,1.),sampledDiffuseColor,.081+.919*browning);'))
            .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (.12+.88*browning);')
        }
      }
      mat.needsUpdate=true
    }))
  }
  return k.maps.get(key)!
}

export function loafSurface(n:number,seed=8){
  const geo=new T.SphereGeometry(1,n,Math.round(n*.5),0,tau,0,2.154)
  const p=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  const count=p.count
  const grid=new Float32Array(p.array)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const wet=new Float32Array(count*3),dry=new Float32Array(count*3)
  const pale=new Float32Array(count*3),dark=new Float32Array(count*3)
  geo.setAttribute('color',color)
  const shade=new T.Color()
  let width=0,depth=0
  function prepare({heat,cut,oblong}:Bake){
    const dims=radius(oblong)
    width=dims[0];depth=dims[1]
    for(let i=0;i<count;i++){
      const j=i*3,x=grid[j],h=grid[j+1],z=grid[j+2]
      const b=Math.hypot(x,z)
      const uneven=.5*Math.sin(11*x+3*z+seed)+.412*Math.sin(z*8-x*7+seed*.345)+.268*Math.cos(13*x+21*z)
      const pores=.611*Math.sin(123*x-67*z)*Math.sin(53*z+seed+14*x)+.389*Math.sin(87*z+11*x)
      const ripple=Math.sin(b*112.3+.919*uneven+.226*pores+seed)
      const pat=1+.035*uneven+.009*pores
      const d=h<0?2:cutAt(cut,x+.009*pores,z+.008*uneven)
      const gap=Math.abs(d)
      const center=sat(1.1-gap)
      const lip=sat(1-Math.abs(d+.914)*3.7)
      const lift=h>=0?.043+.076*Math.pow(h,.937):.043*Math.max(0,1+h*1.814)
      const base=Math.max(.001,lift+.0021*uneven+.0008*pores)
      const y=base*(oblong?.922:1)
      const theta=Math.atan2(b,h)
      const density=b>1e-6?.417*theta/b:0
      uv.setXY(i,.5+x*density,.5+z*density)
      dry[j]=x*width*pat
      dry[j+1]=Math.max(0,y+.008*lip-.009*center+.0037*pores*center)
      dry[j+2]=z*depth*(pat-.006*pores)
      wet[j]=dry[j]*.912
      wet[j+1]=y*.756-.004*sat((.25-gap)*4)
      wet[j+2]=dry[j+2]*.937
      const curved=Math.max(0,h)
      const dust=sat(.012+.16*ripple+.299*uneven+.18*curved+.123*pores)
      const cold=sat((.315-gap)*4)
      shade.copy(raw).lerp(brown,cold*.471).multiplyScalar(.678+.026*pores)
      shade.toArray(pale,j)
      shade.copy(baked[heat])
      shade.lerp(brown,sat(.32+.31*uneven+.19*pores)*.771)
      shade.lerp(flour,dust*sat(1.4*(gap-.55))*.716)
      if(gap<.87)shade.lerp(crumb,.57+.29*pores)
      shade.lerp(brown,.84*lip+.22*center)
      shade.multiplyScalar((.971+.248*pores+.323*curved)*sat(1.196+Math.min(0,h)))
      shade.toArray(dark,j)
    }
    uv.needsUpdate=true
  }
  function shape(bake:number,pullX=0,pullZ=0,press=0){
    const tan=sat(bake*1.41-.327)
    const rise=sat(bake*1.67)
    const force=Math.hypot(pullX,pullZ)
    for(let i=0;i<count;i++){
      const j=i*3
      const x=grid[j],z=grid[j+2]
      const area=force===0?0:Math.pow(sat(.52+.52*(x*pullX+z*pullZ)/force),3)
      p.setXYZ(i,(wet[j]+rise*(dry[j]-wet[j]))*(1+.115*press)+width*pullX*area,
        Math.max(0,(wet[j+1]+rise*(dry[j+1]-wet[j+1]))*(1-press*.53)+area*force*.037),
        (wet[j+2]+rise*(dry[j+2]-wet[j+2]))*(1+.116*press)+depth*pullZ*area)
      color.setXYZ(i,pale[j]+tan*(dark[j]-pale[j]),pale[j+1]+tan*(dark[j+1]-pale[j+1]),pale[j+2]+tan*(dark[j+2]-pale[j+2]))
    }
    geo.computeVertexNormals()
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,.052,0),.42)
    p.needsUpdate=color.needsUpdate=true
  }
  return {geo,prepare,shape}
}

export function loafRack(k:RoomKit,bake:Bake,seed=5){
  const surface=loafSurface(38,seed)
  k.own(surface.geo)
  surface.prepare(bake);surface.shape(1)
  const positions:T.Matrix4[]=[]
  const frame=new T.Object3D()
  return {
    add(x:number,y:number,z:number,angle=0,size=1,tilt=0){
      frame.position.set(x,y,z)
      frame.rotation.set(tilt,angle,0,'YXZ')
      frame.scale.setScalar(size)
      frame.updateMatrix()
      positions.push(frame.matrix.clone())
    },
    finish(parent:T.Object3D=k.static){
      if(!positions.length)return
      const bread=k.own(new T.InstancedMesh(surface.geo,breadPaint(k),positions.length))
      positions.forEach((m,i)=>bread.setMatrixAt(i,m))
      bread.castShadow=bread.receiveShadow=true
      parent.add(bread)
    }
  }
}
