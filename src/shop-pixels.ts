import {Matrix4,Vector4,type Camera} from 'three'
import type {V} from './geometry'

// Opposite corners of the vertical pane, left-to-right when seen from the street.
export type Pane=[V,V]
const matrix=new Matrix4()
const corners=[new Vector4(),new Vector4(),new Vector4(),new Vector4()]
const clip=new Vector4()
export function needCloseups(shops:Pane[],camera:Camera,w:number,h:number){
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  for(const [[x,y,z],[u,v,k]] of shops){
    const p=camera.position
    if((p.z-z)*(u-x)<=(p.x-x)*(k-z))continue
    if((p.x-(x+u)*.5)**2+(p.z-(z+k)*.5)**2>36*36)continue
    let left=1,right=-1,top=-1,bottom=1
    // A walk past a window can put two corners behind the eye. Include
    // the intersections with the near plane before dividing by w.
    for(let i=0;i<4;i++)
      corners[i].set(i&1?u:x,i&2?y:v,i&1?k:z,1).applyMatrix4(matrix)
    for(let i=0;i<4;i++){
      const a=corners[i], near=a.w+a.z
      if(near<0||a.z>a.w)continue
      for(let edge=0;edge<3;edge++){
        let q=a
        if(edge){
          const b=corners[i^edge], far=b.w+b.z
          if(far>=0)continue
          q=clip.lerpVectors(a,b,near/(near-far))
        }
        const sx=q.x/q.w,sy=q.y/q.w
        left=Math.min(left,sx);right=Math.max(right,sx)
        top=Math.max(top,sy);bottom=Math.min(bottom,sy)
      }
    }
    const pixels=(Math.min(1,right)-Math.max(-1,left))*.5*w
    const rows=(Math.min(1,top)-Math.max(-1,bottom))*.5*h
    if(pixels>94&&rows>62&&(pixels>281||rows>202))return true
  }
  return false
}
