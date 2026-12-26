import * as T from 'three'
import type { Outdoors } from './outdoors'
import { ground, nearest, park, seeded, type Road } from './terrain'
import {civicGround} from './civic'
import {portGround} from './embarcadero'
import {inPlaza} from './concourse'
import { start } from './panhandle'

const materials=new WeakMap<T.Material,T.MeshLambertMaterial>()
export function prepareGrass(paint:T.Material,air:Outdoors){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.clock=air.uniforms.oceanTime
    s.vertexShader='uniform float clock; attribute vec4 tuft; attribute vec2 spin;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        float h=clamp(position.y*5.,0.,1.);
        float d=length(tuft.xz-cameraPosition.xz);
        float gust=sin(tuft.x*.6+tuft.z*.36+clock*1.47)*.036+sin(tuft.z*2.72+clock*2.83)*.014;
        vec2 shift=mat2(spin.x,spin.y,-spin.y,spin.x)*position.xz;
        vec3 transformed=tuft.xyz+vec3(shift.x+gust*h,position.y*tuft.w,shift.y);
        transformed.y-=smoothstep(24.,44.,d)*.37;
        vColor.rgb*=.68+tuft.w*.33;
      `)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(.04,1.,.03));
    `)
  }
  materials.set(paint,mat)
}

// Only the seed of a cell determines its plants. Moving a streaming boundary
// must not make a new lawn appear around a stationary player.
export function grass(x:number,z:number,roads:Road[],paint:T.Material){
  const mat=materials.get(paint)
  if(!mat)return
  const tiles=new Map<number,{clumps:number[];spin:number[]}>()
  const [ox,oz,yaw]=start,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const nearby=roads.filter(r=>nearest(x,z,[r]).dist<98)
  const xa=4*Math.floor(x/4),za=4*Math.floor(z/4)
  for(let a=xa-72;a<=xa+72;a+=4)for(let b=za-72;b<=za+72;b+=4){
    if((a-x)**2+(b-z)**2>70**2||inPlaza(a,b)||!park(a+2,b+2))continue
    const key=Math.floor(a/20)+Math.floor(b/20)*1024
    let tile=tiles.get(key)
    if(!tile)tiles.set(key,tile={clumps:[],spin:[]})
    const {clumps,spin}=tile
    const local=nearby.filter(r=>nearest(a+2,b+2,[r]).dist<r.width+9)
    const rng=seeded(86211*a+8717*b+811301)
    const s=(a-ox)*dx+(b-oz)*dz
    const path=s>=-295&&s<868
    const edge=path&&Math.abs((a-ox)*dz-(b-oz)*dx)<10
    for(let n=0;n<(edge?116:19);n++){
      const px=a+rng()*4,pz=b+rng()*4
      if(civicGround(px,pz)!==undefined||portGround(px,pz)!==undefined||(px<-7932&&pz>-1100)||(pz<-3800&&px<-2630&&ground(px,pz)<2.01))continue
      const offset=Math.abs((px-ox)*dz-(pz-oz)*dx)
      if(path&&offset<2.145+rng()*.066)continue
      if(local.length){
        const street=nearest(px,pz,local)
        if(street.dist<street.road.width+4.46)continue
      }
      const short=px< -3213&&px> -3243&&pz< -3932&&pz> -3944
      const size=(short?.342:1)*(.44+rng()*.6)*(.95+.16*Math.sin(px*1.5+pz*.67))*(edge&&offset<3?.82:1)
      const spinAngle=rng()*Math.PI*2
      clumps.push(px,ground(px,pz)-.099,pz,size)
      spin.push(Math.cos(spinAngle),Math.sin(spinAngle))
    }
  }
  if(!tiles.size)return
  const pos:number[]=[],colors:number[]=[],normals:number[]=[],indices:number[]=[]
  const rng=seeded(33387),c=new T.Color()
  const root=new T.Color(0x364529)
  for(let j=0;j<16;j++){
    const a=j*2.39996,u=Math.cos(a),v=Math.sin(a)
    const r=.026+rng()*.124,bend=.022+rng()*.11,h=.104+rng()*.116
    const width=.006+rng()*.011
    c.setHex([0xa2aa67,0x9cac5b,0x8c994f,0xbca575,0x8fa968,0x838d59][j%6])
    const index=pos.length/3
    for(const [t,k] of [[0,-1],[0,1],[.64,-.48],[.64,.48],[1,0]]){
      const d=r+bend*t*t,w=width*k
      pos.push(u*d-w*v,h*t,v*d+w*u)
      colors.push(root.r*(1-t)+c.r*t,root.g*(1-t)+c.g*t,root.b*(1-t)+c.b*t)
      normals.push(0,1,0)
    }
    for(const k of [0,1,2,1,3,2,2,3,4])indices.push(index+k)
  }
  const position=new T.Float32BufferAttribute(pos,3)
  const normal=new T.Float32BufferAttribute(normals,3)
  const color=new T.Float32BufferAttribute(colors,3)
  const index=new T.Uint16BufferAttribute(indices,1)
  const patches:T.Mesh<T.InstancedBufferGeometry>[]=[]
  for(const {clumps,spin} of tiles.values()){
    if(!clumps.length)continue
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',position)
    g.setAttribute('normal',normal)
    g.setAttribute('color',color)
    g.setIndex(index)
    const tuft=new T.InstancedBufferAttribute(new Float32Array(clumps),4)
    g.setAttribute('tuft',tuft)
    g.setAttribute('spin',new T.InstancedBufferAttribute(new Float32Array(spin),2))
    g.instanceCount=tuft.count
    // The shader rotates the blades, adds wind and sinks distant tufts by 37 cm.
    const bounds=new T.Box3().setFromBufferAttribute(tuft)
    g.boundingSphere=bounds.expandByScalar(.4).getBoundingSphere(new T.Sphere())
    const patch=new T.Mesh(g,mat)
    patch.receiveShadow=true
    patches.push(patch)
  }
  return patches
}
