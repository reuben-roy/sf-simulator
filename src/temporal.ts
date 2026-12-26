/*!
Copyright (c) 2022-2023 Advanced Micro Devices, Inc. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
// WebGL 2 adaptation of parts of AMD FidelityFX FSR 2.2:
// https://github.com/GPUOpen-Effects/FidelityFX-FSR2/tree/master/src/ffx-fsr2-api/shaders
// sample, common, upsample and accumulate. No SDK compute backend is involved.
// Camera/vehicle motion is reconstructed from depth. A previous-depth test
// replaces the scatter pass, with local color rejection for other movers.
import * as T from 'three'
import { jitterSequence } from './upscale'

const vertexShader = `
varying vec2 at;
void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const accumulate = `
varying vec2 at;
uniform sampler2D sourceImage, sceneDepth, lastImage;
uniform vec2 jitter, inputSize, outputSize;
uniform mat4 inverseClip, previousView, previousVehicle, vehicleSpace;
uniform bool valid, driving;
uniform float weather;

vec3 toYCoCg(vec3 v) {
  return vec3(dot(v,vec3(.25,.5,.25)),.5*(v.r-v.b),.5*v.g-.25*(v.r+v.b));
}
vec3 toRGB(vec3 v) {
  return vec3(v.x+v.y-v.z,v.x+v.z,v.x-v.y-v.z);
}
float lanczos2(float x2) {
  x2 = min(x2,4.);
  float a=.4*x2-1., b=.25*x2-1.;
  return (1.5625*a*a-.5625)*b*b;
}
void main() {
  vec2 pos=at*inputSize+jitter;
  vec2 center=floor(pos)+.5;
  float depth=texture2D(sceneDepth,center/inputSize).x;
  vec4 eye=inverseClip*vec4(at*2.-1.,depth*2.-1.,1.);
  eye.xyz/=max(eye.w,.00001);
  eye.w=1.;
  vec4 prev=previousView*eye;
  if(driving){
    vec3 local=(vehicleSpace*eye).xyz-vec3(0.,.93,0.);
    if(all(lessThan(abs(local),vec3(1.15,1.2,2.75))))prev=previousVehicle*eye;
  }
  vec2 back=prev.xy/max(.001,prev.w)*.5+.5;
  float speed=length((back-at)*outputSize);
  bool reuse=valid && prev.w>0. && all(lessThan(abs(back-.5),vec2(.5)));
  vec4 old=texture2D(lastImage,back);
  // History alpha stores camera-space distance, not device Z. Reject newly
  // exposed surfaces and avoid averaging depths across object boundaries.
  float past=texelFetch(lastImage,ivec2(clamp(back*outputSize,vec2(0.),outputSize-1.)),0).a;
  float error=abs(past-prev.w)/max(.25,prev.w);
  // Subpixel silhouettes alternate between two depths even at rest.
  // Preserve their history when the camera is still. Neighborhood clipping
  // below continues to reject moving objects and changing illumination.
  float reject=reuse?smoothstep(.012,.07,error)*mix(.22,1.,smoothstep(.15,2.,speed)):1.;
  vec3 history=toYCoCg(old.rgb);
  vec3 nearest=toYCoCg(texture2D(sourceImage,center/inputSize).rgb);
  float reactive=max(weather,smoothstep(.18,.55,abs(nearest.x-history.x))*smoothstep(.1,2.,speed));
  float bias=max(reject,reactive);
  float kernel=mix(min(1.65,outputSize.x/inputSize.x),1.,bias);
  float curve=mix(-2.,-3.,min(1.,speed/50.));
  vec3 lo=nearest, hi=nearest, mean=vec3(0.), squares=vec3(0.), sum=vec3(0.);
  float total=0., mass=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 samplePoint=center+vec2(float(x),float(y));
    vec2 delta=samplePoint-pos;
    float d2=dot(delta,delta);
    vec3 color=toYCoCg(texture2D(sourceImage,samplePoint/inputSize).rgb);
    float w=lanczos2(d2*kernel*kernel);
    sum+=w*color;
    total+=w;
    float box=exp(curve*d2);
    mean+=box*color;
    squares+=box*color*color;
    mass+=box;
    lo=min(lo,color); hi=max(hi,color);
  }
  mean/=mass;
  vec3 sigma=sqrt(max(vec3(0.),squares/mass-mean*mean));
  float motion=min(1.,speed/20.);
  vec3 extent=sigma*mix(2.4,1.,max(bias,motion))+.003;
  vec3 clipped=clamp(history,max(lo,mean-extent),min(hi,mean+extent));
  vec3 current=total>.02?clamp(sum/total,lo,hi):mean;
  float weight=max(.01,total/12.);
  // A flash, a passing car or a newly exposed surface can invalidate all
  // previous samples even when its motion is unrelated to camera motion.
  reactive=max(reactive,smoothstep(.04,.2,abs(history.x-clipped.x)));
  float keep=(1.-reject)*(1.-reactive);
  keep=min(keep,mix(keep,weight*10.,min(1.,speed*10.)));
  keep=min(keep,mix(keep,weight,motion));
  if(any(notEqual(history,clipped)))keep=min(keep,.1);
  vec3 rgb=toRGB(mix(clipped,current,weight/(weight+keep)));
  gl_FragColor=vec4(clamp(rgb,0.,1.),clamp(-eye.z,0.,60000.));
}
`

// Contrast-limited sharpening of the resolved image only. Never feed the
// sharpened signal or film grain back into the next frame's history.
const present = `
varying vec2 at;
uniform sampler2D resolved;
uniform vec2 outputSize;
void main() {
  vec2 px=1./outputSize;
  vec3 c=texture2D(resolved,at).rgb;
  vec3 n=texture2D(resolved,at+vec2(0.,px.y)).rgb;
  vec3 s=texture2D(resolved,at-vec2(0.,px.y)).rgb;
  vec3 e=texture2D(resolved,at+vec2(px.x,0.)).rgb;
  vec3 w=texture2D(resolved,at-vec2(px.x,0.)).rgb;
  vec3 lo=min(min(n,s),min(e,w)), hi=max(max(n,s),max(e,w));
  vec3 limits=min(lo/max(vec3(.001),4.*hi),(1.-hi)/max(vec3(.001),4.-4.*lo));
  float strength=.65*min(.1875,min(limits.r,min(limits.g,limits.b)));
  vec3 rgb=(c-strength*(n+s+e+w))/(1.-4.*strength);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(rgb+(grain-.5)*.013,1.);
}
`

function historyBuffer() {
  return new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type: T.HalfFloatType })
}
export class Temporal {
  readonly input = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  private previous = historyBuffer()
  private next = historyBuffer()
  private previousClip = new T.Matrix4()
  private previousModel = new T.Matrix4()
  private original = new T.Matrix4()
  private position = new T.Vector3()
  private rotation = new T.Quaternion()
  private lens = 0
  private camera?: T.PerspectiveCamera
  private vehicle?: T.Group
  private stamp = 0
  private phase = 0
  private sequence: ReturnType<typeof jitterSequence>
  private uniforms = {
    sourceImage: { value: this.input.texture },
    sceneDepth: { value: null as T.DepthTexture | null },
    lastImage: { value: this.previous.texture },
    resolved: { value: this.next.texture },
    inverseClip: { value: new T.Matrix4() },
    previousView: { value: new T.Matrix4() },
    previousVehicle: { value: new T.Matrix4() },
    vehicleSpace: { value: new T.Matrix4() },
    inputSize: { value: new T.Vector2() },
    outputSize: { value: new T.Vector2() },
    jitter: { value: new T.Vector2() },
    valid: { value: false },
    driving: { value: false },
    weather: { value: 0 },
  }
  private resolve = this.shader(accumulate)
  private display = this.shader(present)
  private shader(fragmentShader: string) {
    return new T.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    })
  }

  constructor(readonly scale: number) {
    this.sequence = jitterSequence(scale)
  }

  begin(
    camera: T.PerspectiveCamera,
    vehicle: T.Group | undefined,
    size: T.Vector2,
    weather: number,
  ) {
    const now = performance.now(),
      u = this.uniforms
    const cut =
      this.camera !== camera ||
      this.vehicle !== vehicle ||
      now - this.stamp > 250 ||
      !size.equals(u.outputSize.value) ||
      Math.abs(camera.fov - this.lens) > 4 ||
      camera.position.distanceToSquared(this.position) > 25 ||
      Math.abs(camera.quaternion.dot(this.rotation)) < 0.98
    if (cut) this.phase = 0
    u.valid.value = !cut
    u.weather.value = weather
    u.outputSize.value.copy(size)
    this.next.setSize(size.x, size.y)
    this.previous.setSize(size.x, size.y)
    size.divideScalar(this.scale).round().max(minimum)
    u.inputSize.value.copy(size)
    this.input.setSize(size.x, size.y)
    u.inverseClip.value.copy(camera.projectionMatrixInverse)
    u.previousView.value.multiplyMatrices(this.previousClip, camera.matrixWorld)
    u.driving.value = !!vehicle
    if (vehicle) {
      vehicle.updateWorldMatrix(true, false)
      u.vehicleSpace.value.copy(vehicle.matrixWorld).invert().multiply(camera.matrixWorld)
      u.previousVehicle.value
        .copy(this.previousClip)
        .multiply(this.previousModel)
        .multiply(u.vehicleSpace.value)
      this.previousModel.copy(vehicle.matrixWorld)
    }
    this.previousClip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.position.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.lens = camera.fov
    this.camera = camera
    this.vehicle = vehicle
    this.stamp = now
    this.original.copy(camera.projectionMatrix)
    const [x, y] = this.sequence[this.phase]
    this.phase = (this.phase + 1) % this.sequence.length
    u.jitter.value.set(x, y)
    camera.projectionMatrix.elements[8] -= (2 * x) / size.x
    camera.projectionMatrix.elements[9] -= (2 * y) / size.y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  restore(camera: T.PerspectiveCamera) {
    camera.projectionMatrix.copy(this.original)
    camera.projectionMatrixInverse.copy(this.uniforms.inverseClip.value)
  }
  finish(r: T.WebGLRenderer, stage: T.Scene, eye: T.Camera, screen: T.Mesh, depth: T.DepthTexture) {
    const u = this.uniforms
    u.sceneDepth.value = depth
    u.lastImage.value = this.previous.texture
    u.resolved.value = this.next.texture
    screen.material = this.resolve
    r.setRenderTarget(this.next)
    r.render(stage, eye)
    screen.material = this.display
    r.setRenderTarget(null)
    r.render(stage, eye)
    const swap = this.next
    this.next = this.previous
    this.previous = swap
  }
  dispose() {
    this.previous.dispose()
    this.next.dispose()
    this.input.dispose()
    this.resolve.dispose()
    this.display.dispose()
  }
}
const minimum = new T.Vector2(1, 1)
