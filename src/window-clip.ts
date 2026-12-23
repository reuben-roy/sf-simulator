import * as T from 'three'
import type {XY} from './terrain'

// A perspective camera's usual near plane turns with the viewer. An
// oblique plane stays on the shopfront even from the edge of the glass.
const plane=new T.Plane(),origin=new T.Vector3(),normal=new T.Vector3()
const corner=new T.Vector4()
export function clipFacade(view:T.PerspectiveCamera,center:XY,yaw:number,out=.374){
  normal.set(Math.sin(yaw),0,Math.cos(yaw))
  origin.set(center[0],0,center[1]).addScaledVector(normal,out)
  plane.setFromNormalAndCoplanarPoint(normal,origin).applyMatrix4(view.matrixWorldInverse)
  if(plane.constant>=-.009)return
  const {x,y,z}=plane.normal
  corner.set(Math.sign(x),Math.sign(y),1,1).applyMatrix4(view.projectionMatrixInverse)
  const dot=x*corner.x+y*corner.y+z*corner.z+plane.constant*corner.w
  if(dot<.00001)return
  const factor=2/dot
  const m=view.projectionMatrix.elements
  m[2]=x*factor;m[6]=y*factor;m[10]=z*factor+1;m[14]=plane.constant*factor
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
}
