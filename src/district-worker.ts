import {MeshBasicMaterial,Texture} from 'three'
import {modelBuilding} from './buildings'
import {partition} from './street-cells'
import type {StreetRequest,StreetBuffers} from './district-buffers'
import {Batch} from './geometry'
import {surfaceBuffers,type DistrictRequest,type DistrictBuffers} from './district-buffers'

// Batch emits UVs only for mapped materials. The actual atlas stays on the GPU.
const paint=new MeshBasicMaterial(),glass=new MeshBasicMaterial({map:new Texture()})
export function buildOuterDistrict({x,z,id,outer,sky}:DistrictRequest){
  const solid=new Batch(),walls=new Batch(),far=new Batch(),windows=new Batch()
  for(const b of outer)modelBuilding(b,walls,solid,Math.hypot(b[1]-x,b[2]-z),[])
  for(const b of sky)modelBuilding(b,windows,far,Infinity,[])
  const transfer:Transferable[]=[]
  const data:DistrictBuffers={
    id,solid:surfaceBuffers(solid.mesh(paint).geometry,transfer),
    walls:surfaceBuffers(walls.mesh(glass).geometry,transfer),
    far:surfaceBuffers(far.mesh(paint).geometry,transfer),
    windows:surfaceBuffers(windows.mesh(glass).geometry,transfer),
  }
  return {data,transfer}
}

export function buildStreet({id,x,z,vertices}:StreetRequest){
  const geometry=Batch.fromVertices(vertices).mesh(paint).geometry
  const cells=partition(geometry,x,z)
  const transfer:Transferable[]=cells.map(cell=>cell.indices.buffer as ArrayBuffer)
  const data:StreetBuffers={id,street:surfaceBuffers(geometry,transfer),cells}
  return {data,transfer}
}

if(typeof self!=='undefined'&&typeof document==='undefined'){
  self.onmessage=({data}:MessageEvent<DistrictRequest|StreetRequest>)=>{
    const result='vertices' in data?buildStreet(data):buildOuterDistrict(data)
    self.postMessage(result.data,{transfer:result.transfer})
  }
  self.postMessage('ready')
}
