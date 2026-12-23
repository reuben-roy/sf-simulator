import * as T from 'three'
import {buildRoom} from '../src/rooms'
import {fresh} from '../src/world'

// Offline colour and depth capture. The image plane hugs the inside of the
// window. Camera offsets reveal the sides of chairs, pendant lamps and walls.
async function reveal(id:string){
  const controller=new AbortController()
  const w=fresh(1)
  w.now=706
  w.people[w.lead].at=id
  const canvas=document.createElement('canvas')
  canvas.style.cssText='width:1400px;height:600px'
  document.body.append(canvas)
  const room=await buildRoom(canvas,w,1,controller.signal,1,true,()=>{})
  if(!room||(!room.k.front&&id!=='mina'))throw Error('Missing interior '+id)
  const {renderer,camera,k}=room
  const {scene}=k
  const d=3.718,eye=1.553,near=d+.319,far=d+k.halfWidth*2+1.42
  const width=k.length*2,height=Math.min(k.ceiling,2.932)
  const offset=[0,-.516,.516,-1.359,1.359].map(f=>width*f)
  const nx=Math.round(138*Math.min(1.44,width/8.5))*2,ny=Math.round(nx*height/width)
  const W=nx*4,H=ny*4
  const color=new T.WebGLRenderTarget(W,H,{depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)})
  const distance=new T.WebGLRenderTarget(nx,ny,{depthBuffer:false})
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const mat=new T.ShaderMaterial({
    uniforms:{depth:{value:color.depthTexture},near:{value:near},far:{value:far}},
    vertexShader:`varying vec2 sampleUV;
    void main(){
      sampleUV=uv;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
    fragmentShader:`varying vec2 sampleUV;
    uniform sampler2D depth;
    uniform float near,far;
    void main(){
      float z=texture2D(depth,sampleUV).r;
      float q=near*far/(far-z*(far-near));
      float code=z>=.99999?0.:floor(200.*q+.5);
      gl_FragColor=vec4(mod(code,256.),floor(code/256.),0.,255.)/255.;
    }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  mesh.frustumCulled=false
  const depths=new Uint16Array(nx*ny*offset.length)
  const samples=new Uint8Array(nx*ny*4)
  const shots=[]
  camera.rotation.set(0,Math.PI/2,0,'YXZ')
  camera.near=near
  camera.far=far
  renderer.setPixelRatio(1)
  renderer.setSize(W,H,false)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.267
  renderer.setClearColor(0x281e15,1)
  k.viewpoint.set(k.halfWidth,eye,0)
  for(const move of k.animation)move(1,w)
  for(const [i,x] of offset.entries()){
    camera.position.set(k.halfWidth+d,eye,-x)
    camera.projectionMatrix.makePerspective(-width/2-x,width/2-x,height-eye,-eye,near,far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
    shots.push(canvas.toDataURL('image/png').split(',')[1])
    renderer.setRenderTarget(color)
    renderer.render(scene,camera)
    renderer.setRenderTarget(distance)
    renderer.render(mesh,flat)
    renderer.readRenderTargetPixels(distance,0,0,nx,ny,samples)
    for(let j=0;j<nx*ny;j++)depths[j+nx*ny*i]=samples[j*4]+samples[j*4+1]*256
  }
  renderer.setRenderTarget(null)
  color.dispose();distance.dispose();mat.dispose();mesh.geometry.dispose()
  controller.abort();canvas.remove()
  const b=new Uint8Array(depths.buffer)
  let raw=''
  for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192))
  return {spec:[nx,ny,width,height,d,eye,near,offset.length,...offset],raw:btoa(raw),shots,W,H}
}
Object.assign(window,{reveal})
