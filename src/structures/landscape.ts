import * as T from 'three'
import {landmarks,type Span} from '../landmarks'
import {type Parts} from '../geometry'
import {ground} from '../terrain'
import {type Site,type XZ,type V,siteID} from './model'

type Entry={name:string;geometry:T.BufferGeometry;cuts:{key:object;first:number;count:number}[]}
let library:Entry[]|undefined
function structures(){
  const segments=new Map<T.BufferGeometry,Span[]>()
  const models=landmarks(ground,segments)
  const result:Entry[]=[]
  for(const mesh of models.children){
    if(!(mesh instanceof T.Mesh))continue
    const {x,y,z}=mesh.position,yaw=mesh.rotation.y
    const geometry=mesh.geometry as T.BufferGeometry
    const {name}=mesh
    const cuts:Entry['cuts']=[]
    const spans=segments.get(geometry)
    if(!spans){
      geometry.computeBoundingBox()
      const bounds=geometry.boundingBox!
      const w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z
      const site:Site={id:siteID('building',x,z),kind:'building',base:[x,y,z],
        size:[w,bounds.max.y,d],yaw,material:bounds.max.y>85?'steel':'masonry'}
      cuts.push({key:{site},first:0,count:geometry.getAttribute('position').count})
    }else{
      const at=(u:number):XZ=>[x+Math.sin(yaw)*u,z+Math.cos(yaw)*u]
      for(const span of spans){
        const {kind,start,end,w,h,links,first,count}=span
        const [u,v]=at((start+end)/2)
        const d=Math.abs(end-start)
        const anchors=links?.map(t=>Number.isFinite(t)?siteID('pylon',...at(t)):'')
        if(kind==='cable'){
          const lines=[siteID('bridge',u,v),...(anchors??[]).filter(Boolean)]
          cuts.push({key:{lines},first,count});continue
        }
        let site:Site
        if(kind==='bridge'){
          const top=(span.y+span.next)/2
          site={id:siteID(kind,u,v),kind,base:[u,top-h,v],size:[w,h,d],yaw,material:'steel',
            grade:(span.next-span.y)/(end-start),
            piers:[[-w*.45,-d*.44],[w*.45,-d*.44],[-w*.45,d*.44],[w*.45,d*.44]],
            links:[anchors![0],anchors![0],anchors![1],anchors![1]]}
        }else if(kind==='viaduct'){
          const top=(span.y+span.next)/2
          const bottom=Math.min(ground(u,v),top-2.4)
          const clearance=Math.max(.15,top-bottom-h)
          site={id:siteID(kind,u,v),kind,base:[u,bottom,v],size:[w,top-bottom,d],yaw,material:'concrete',clearance,
            grade:(span.next-span.y)/(end-start),
            piers:[[-5,-d*.45],[5,-d*.45],[-5,d*.45],[5,d*.45]]}
        }else{
          const base:V=[u,0,v]
          site={id:siteID('pylon',u,v),kind:'pylon',base,size:[w,h,d],yaw,
            material:kind==='pylon'?'steel':'concrete',
            ...(kind==='pylon'?{portal:w-18}:{})}
        }
        cuts.push({key:{site},first,count})
      }
    }
    geometry.rotateY(yaw);geometry.translate(x,y,z)
    geometry.computeBoundingSphere()
    result.push({name,geometry,cuts})
  }
  const first=models.children[0] as T.Mesh
  if(first.material instanceof T.Material)first.material.dispose()
  return result
}

// The shared template stays immutable. Per-stream meshes only need a
// private position buffer for hiding cut ranges. Landmark normals, colours
// and the correspondence between suspension bearings and towers are reused.
export function skylineStructures(area:T.Group,parts:Parts,paint:T.Material){
  for(const {geometry:source,cuts,name} of library??=structures()){
    const geometry=new T.BufferGeometry()
    for(const [attr,data] of Object.entries(source.attributes))geometry.setAttribute(attr,attr==='position'?data.clone():data)
    geometry.boundingSphere=source.boundingSphere
    const mesh=new T.Mesh(geometry,paint)
    mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true
    for(const {key,first,count} of cuts)parts.set(key,[{geometry,material:paint,first,count}])
    area.add(mesh)
  }
}
