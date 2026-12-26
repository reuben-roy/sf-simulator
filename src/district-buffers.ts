import * as T from 'three'
import type {Building} from './buildings'
import {pierceHouse} from './hill-parcels'

// Interactive footprints end at 170 m. Keep the bespoke hill houses and
// Harkness storefront with their owner identities and shop data on the street.
export function outerBuilding(b:Building,distance:number) {
  return distance>=170 && b!==pierceHouse && !(b[1]===-2969&&b[2]===-2154) &&
    !(b[1]===1602&&b[2]===5843)
}

export type DistrictRequest={id:number;x:number;z:number;outer:Building[];sky:Building[]}
export type StreetRequest={id:number;x:number;z:number;vertices:Float32Array<ArrayBuffer>}
export type StreetBuffers={id:number;street:Surface;cells:import('./street-cells').Cell[]}
type Surface={
  position:Float32Array;color:Uint8Array;normal:Int16Array;uv?:Float32Array
  sphere:[number,number,number,number]
}
export type DistrictBuffers={id:number;solid:Surface;walls:Surface;far:Surface;windows:Surface}

export function surfaceBuffers(g:T.BufferGeometry,transfer:Transferable[]):Surface{
  g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere!
  const {position,color,normal,uv}=g.attributes
  for(const attr of [position,color,normal,uv])if(attr)transfer.push(attr.array.buffer as ArrayBuffer)
  return {
    position:position.array as Float32Array,color:color.array as Uint8Array,
    normal:normal.array as Int16Array,uv:uv?.array as Float32Array|undefined,
    sphere:[center.x,center.y,center.z,radius],
  }
}

export function districtMesh(data:Surface,material:T.Material,shadows:boolean){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(data.position,3))
  geometry.setAttribute('color',new T.BufferAttribute(data.color,3,true))
  geometry.setAttribute('normal',new T.BufferAttribute(data.normal,3,true))
  if(data.uv)geometry.setAttribute('uv',new T.BufferAttribute(data.uv,2))
  const [x,y,z,r]=data.sphere
  geometry.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=shadows
  mesh.receiveShadow=true
  return mesh
}
