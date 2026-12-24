import * as T from 'three'
import type {Body} from './lineup'
import {bodies} from './lineup'

// Reproject a point in this frame's view space into the preceding view.
// Camera cuts, an interrupted frame and switching seats all start clean.
export class Shutter {
  private last=new T.Matrix4()
  private eye=new T.Vector3()
  private angle=new T.Quaternion()
  private aspect=0
  private ready=false
  readonly uniforms={
    previousClip:{value:new T.Matrix4()},exposureTime:{value:0},
    centreOfCar:{value:new T.Vector3()},carHalfSize:{value:new T.Vector3()}
  }
  reset(){
    this.ready=false
    this.uniforms.exposureTime.value=0
  }
  expose(camera:T.PerspectiveCamera,vehicle:T.Group,body:Body,dt:number,speed:number){
    const u=this.uniforms
    const {width,length,height}=bodies[body]
    const cut=!this.ready||dt<=0||dt>.085||this.aspect!==camera.aspect||
      camera.position.distanceToSquared(this.eye)>(speed*dt*1.4+.88)**2||
      Math.abs(camera.quaternion.dot(this.angle))<.9975
    const strength=T.MathUtils.smoothstep(speed,5.1,18)
    u.exposureTime.value=cut?0:Math.min(1.2,1/(52*dt))*strength
    if(!cut&&strength>0){
      u.previousClip.value.multiplyMatrices(this.last,camera.matrixWorld)
      u.centreOfCar.value.set(0,height*.5,0).applyMatrix4(vehicle.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      u.carHalfSize.value.set(width*.5+.145,height*.5+.041,length*.5+.069)
    }
    this.last.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.eye.copy(camera.position)
    this.angle.copy(camera.quaternion)
    this.aspect=camera.aspect
    this.ready=dt>0&&dt<=.085
  }
}

export const shutterGLSL=`
  uniform mat4 previousClip;
  uniform vec3 centreOfCar,carHalfSize;
  uniform float exposureTime;
  vec3 exposeStreet(vec3 current,vec3 eye,float grain){
    if(exposureTime<=0.||eye.z< -155.)return current;
    // Movement of the chase subject cancels camera translation.
    vec3 body=abs(toCab*(eye-centreOfCar));
    if(all(lessThan(body,carHalfSize)))return current;
    vec4 previous=previousClip*vec4(eye,1.);
    if(previous.w<.05)return current;
    vec2 velocity=(.5+.5*previous.xy/previous.w-at)*exposureTime;
    float travel=length(velocity*resolution);
    if(travel<.82)return current;
    velocity*=min(1.,resolution.y*.026/travel);
    vec3 light=current;
    float weight=1.;
    // Reject nearer surfaces crossing the sample path (the fender, a post).
    for(int i=0;i<8;i++){
      float t=(float(i)+grain)*.125-.5;
      vec2 uv=at+velocity*t;
      float dz=eyePosition(uv).z-eye.z;
      float w=(1.-1.14*abs(t))*(1.-smoothstep(.09,.28,dz/-eye.z));
      light+=texture2D(sceneMap,uv).rgb*w;
      weight+=w;
    }
    return mix(current,light/weight,smoothstep(.82,3.15,travel));
  }
`
