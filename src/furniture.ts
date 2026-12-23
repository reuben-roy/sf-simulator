import * as T from 'three'
import {bytes, inflate, photo, textureFromBytes} from './pack'
import type {V} from './geometry'
import type catalog from '../assets/furnishings.json'

export type Item=keyof typeof catalog.ledger
export type FinishMap=keyof typeof catalog.surfaces
type Header={size:V;bytes:number[];groups:{n:number;l:number;map:number;alpha:string;metal:number;tint:number[]|null;rough:number|null}[]}
const models=new Map<Item,Promise<{root:T.Group;size:V}>>()
const maps=new Map<FinishMap,Promise<[T.Texture,T.Texture]>>()

// Each normal map stores tangent X, Y and perceptual roughness. Reconstruct Z
// in the standard material so the third channel can replace another download.
export function relief(material:T.MeshStandardMaterial,normal:T.Texture){
  material.normalMap=normal
  material.roughnessMap=normal
  material.customProgramCacheKey=()=> 'xy-surface'
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', T.ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g','max(.13, texelRoughness.b)'))
      .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z=sqrt(max(.001,1.-dot(mapN.xy,mapN.xy)));mapN.xy *= normalScale;'))
  }
  return material
}

async function readProp(key:Item){
  const buffer=await bytes('room-'+key+'.bin')
  const size=new DataView(buffer).getUint32(0,true)
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))) as Header
  let pos=4+size
  const blocks=meta.bytes.map(l=>{const section=buffer.slice(pos,pos+l);pos+=l;return section})
  const [mesh,maps]=await Promise.all([
    inflate(blocks[0]),
    Promise.all(blocks.slice(1).map(async (data,i)=>{
      if(!data.byteLength)return null
      const tx=await textureFromBytes(data,!(i%2))
      tx.wrapS=tx.wrapT=T.RepeatWrapping
      tx.anisotropy=4
      return tx
    }))
  ])
  const root=new T.Group()
  root.name=key
  const dim=meta.size
  let cursor=0
  for(const part of meta.groups){
    const {n,l,map,alpha,metal,tint,rough}=part
    const geometry=new T.BufferGeometry()
    const packed=new Uint16Array(mesh,cursor,3*n)
    cursor+=6*n
    const coords=new Int16Array(mesh,cursor,2*n)
    cursor+=4*n
    const points=new Float32Array(n*3)
    for(let i=0;i<points.length;i++)points[i]=(packed[i]/65535-(i%3===1?0:.5))*dim[i%3]
    geometry.setAttribute('position',new T.BufferAttribute(points,3))
    geometry.setAttribute('uv',new T.BufferAttribute(Float32Array.from(coords,x=>x/4096),2))
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(mesh,cursor,l),1))
    cursor+=2*l
    geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(mesh,cursor,3*n),3,true))
    cursor+=3*n+n%2
    const glass=alpha==='BLEND'&&key!=='settee'
    const mask=alpha==='MASK'||alpha==='BLEND'&&!glass
    const m=new T.MeshStandardMaterial({
      map:map?maps[map-1]:null,
      color:tint?new T.Color().fromArray(tint):0xffffff,
      roughness:glass?.17:rough??(maps[map]?1:.69),metalness:metal,
      side:T.DoubleSide,
      transparent:glass,opacity:glass?.42:1,depthWrite:!glass,alphaTest:mask?.38:0,
    })
    if(map&&maps[map]&&!glass)relief(m,maps[map]!)
    m.normalScale.setScalar(.72)
    m.shadowSide=T.DoubleSide
    const obj=new T.Mesh(geometry,m)
    obj.castShadow=!glass
    obj.receiveShadow=true
    root.add(obj)
  }
  return {root,size:dim}
}
export function model(id:Item){
  let m=models.get(id)
  if(!m){
    m=readProp(id)
    models.set(id,m)
    m.catch(()=>models.delete(id))
  }
  return m
}
export function coating(key:FinishMap){
  let m=maps.get(key)
  if(!m){
    m=Promise.all([photo('flat-'+key),photo('flat-'+key+'-surface',false)])
    maps.set(key,m)
    m.catch(()=>maps.delete(key))
  }
  return m
}
