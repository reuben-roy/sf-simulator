import * as T from 'three'
import { texture } from './geometry'

// Preserve the dark patch under a chassis even when sunlight is diffused by
// coastal fog. Each tyre has a small, denser point of contact with the road.
export function contactShadows(){
  const plane=new T.PlaneGeometry(1,1)
  plane.rotateX(-Math.PI/2)
  const make=(vehicle:boolean)=>{
    const map=texture(c=>{
      const image=c.createImageData(128,256)
      const {data}=image
      for(let y=0;y<256;y++)for(let x=0;x<128;x++){
        const u=Math.abs((x-63.5)/64),v=Math.abs((y-127.5)/128)
        const k=(y*128+x)*4
        const span=(u/.65)**4+(v/.69)**6
        const tyre=((u-.487)/.104)**2+((v-.39)/.088)**2
        const darkness=vehicle?.79*Math.exp(-span*.95)+.53*Math.exp(-tyre):.73*Math.exp(-5.9*(u*u+v*v))
        data[k]=11;data[k+1]=13;data[k+2]=19
        data[k+3]=Math.min(245,darkness*255)
      }
      c.putImageData(image,0,0)
    },128,256)
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  }
  const shoe=make(false),tyre=make(true)
  function add(root:T.Object3D,w:number,l:number){
    const shade=new T.Mesh(plane,w>2?tyre:shoe)
    shade.scale.set(w,1,l)
    shade.position.y=w>2?.017:.012
    root.add(shade)
    return shade
  }
  return {add,dispose(){
    plane.dispose()
    for(const m of [shoe,tyre]){m.map?.dispose();m.dispose()}
  }}
}
