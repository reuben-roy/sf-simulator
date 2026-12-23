import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {RoomKit,pi,quarter} from './room-kit'
import {seeded} from './terrain'
import {doors} from './saturday'
import type {V} from './geometry'

const glimmer={
 name:'Water on tile',
 uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},time:{value:0},pressure:{value:1}},
 vertexShader:`
 uniform mat4 textureMatrix;
 varying vec4 reflected;
 varying vec2 floorPt;
 varying float grazing;
 void main(){
   vec4 p=vec4(position,1.);
   floorPt=position.xy;
   reflected=textureMatrix*p;
   vec3 delta=cameraPosition-(modelMatrix*p).xyz;
   grazing=abs(normalize(delta).y);
   gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,
 fragmentShader:`
 varying vec4 reflected;
 varying vec2 floorPt;
 varying float grazing;
 uniform sampler2D tDiffuse;
 uniform float time,pressure;
 float random2(vec2 p){
   vec3 t=fract(p.xyx*vec3(.141,.237,.169));
   t+=dot(t,t.yzx+17.12);
   return fract(t.x*(t.y+t.z));
 }
 float valueNoise(vec2 p){
   vec2 q=floor(p); vec2 w=fract(p);w=w*w*(3.-2.*w);
   return mix(mix(random2(q),random2(q+vec2(1.,0.)),w.x),
     mix(random2(q+vec2(0.,1.)),random2(q+vec2(1.,1.)),w.x),w.y);
 }
 vec2 waves(vec2 p,float wave,float variance){
   float d=length(p);
   return p/max(d,.01)*cos(49.*d-time*wave)*exp(-variance*d);
 }
 void main(){
   vec2 p=floorPt;
   float v=valueNoise(p*1.2);
   float grit=valueNoise(p*8.2);
   float shore=length((p+vec2(.24,.31))*vec2(.83,1.16))+.75*v+.17*grit+.037*valueNoise(p*29.);
   float puddle=1.-smoothstep(3.20,3.25,shore);
   if(puddle<.03)discard;
   vec2 splashes=waves(p,13.8,1.2)+.61*waves(p+vec2(.27,.09),10.7,1.57)+.5*waves(p-vec2(.18,.61),15.2,2.34);
   float tt=time*.14;
   vec2 n=vec2(valueNoise(p*19.+tt),valueNoise(p*17.-tt))-.5;
   vec2 flow=splashes*pressure+n*(.14+.68*pressure*exp(-.61*length(p)));
   vec2 uv=reflected.xy/reflected.w;
   vec3 c=texture2D(tDiffuse,uv+flow*vec2(.008,.031)).rgb;
   float glitter=pressure*pow(clamp(length(flow)*.96,0.,1.),6.);
   float alpha=.292+.526*pow(1.-grazing,2.)+.13*v;
   gl_FragColor=vec4(mix(c*vec3(.84,.952,1.),vec3(.92,.96,1.),.56*glitter),puddle*alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
}

// Only refresh the reflected view on movement or for slower changes in the room.
function puddle(k:RoomKit,x:number,z:number){
  const surface=new Reflector(k.own(new T.PlaneGeometry(8.89,6.8)),{textureWidth:588,textureHeight:391,multisample:0,clipBias:.0013,shader:glimmer})
  surface.rotation.x=-quarter
  surface.position.set(x,.009,z)
  const paint=surface.material as T.ShaderMaterial
  paint.transparent=true
  paint.depthWrite=false
  surface.renderOrder=1
  surface.visible=false
  let last=-1
  const pose=new T.Matrix4()
  const draw=surface.onBeforeRender
  surface.onBeforeRender=function(...args){
    const camera=args[2], t=paint.uniforms.time.value as number
    if(pose.equals(camera.matrixWorld)&&t-last<.18)return
    if(t-last<.02)return
    pose.copy(camera.matrixWorld)
    draw.apply(this,args)
    last=t
  }
  k.scene.add(surface)
  k.disposal.push(()=>surface.dispose())
  k.renderDetail=()=>{surface.visible=true}
  return paint.uniforms
}
function spill(k:RoomKit,x:number,z:number){
  const uniforms=puddle(k,x,z)
  const h=k.ceiling-.418,r=seeded(351),n=876
  const geometry=k.own(new T.BufferGeometry())
  const coords=new Float32Array(n*6),shades=new Float32Array(n*6)
  const pos=new T.BufferAttribute(coords,3)
  pos.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',new T.BufferAttribute(shades,3))
  const mat=k.own(new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.59}))
  const drops=new T.LineSegments(geometry,mat)
  drops.position.set(x,0,z);drops.frustumCulled=false;drops.renderOrder=2
  k.scene.add(drops)
  const cloud=Array.from({length:n},(_,i)=>{
    const a=r()*2*pi,speed=.054+.492*r()**1.86,tail=.003+r()*.017
    const shine=.117+r()**1.6*1.22
    for(let j=0;j<2;j++){
      const s=shine*(j?1:.35)
      shades.set([s*.82,s*.934,s],6*i+3*j)
    }
    return {u:Math.cos(a)*speed,v:Math.sin(a)*speed,tail,phase:r(),off:r()*.105-.052,lift:.083+.254*r()**3}
  })
  const spray=k.own(new T.MeshPhysicalMaterial({color:0xcaeafa,transparent:true,roughness:.156,opacity:.26,metalness:.49,depthWrite:false,side:T.DoubleSide}))
  const stream=new T.Mesh(k.own(new T.CylinderGeometry(.059,.032,h-.108,12,12,true)),spray)
  stream.position.set(x,h*.5+.046,z)
  k.scene.add(stream)
  const tFall=Math.sqrt(2*h/9.81)
  const leak=k.leak={x,z,open:true}
  k.animation.push((t,w)=>{
    if(w.now>=doors||w.wedding?.trays!==undefined)k.leak!.open=false
    uniforms.time.value=t;uniforms.pressure.value=leak.open?1:.021
    drops.visible=stream.visible=leak.open
    if(!leak.open)return
    stream.scale.x=1+.188*Math.sin(17*t);stream.scale.z=.97+.187*Math.sin(23*t)
    for(let i=0;i<n;i++){
      const a=cloud[i], j=i*6
      if(i<558){
        const u=(t/tFall+a.phase)%1, v=Math.min(u+a.tail,1)
        const sx=a.off+.012*Math.sin(t*19),sz=a.off*.3
        coords[j]=sx+u*a.u;coords[j+1]=.027+h*(1-u*u);coords[j+2]=sz+u*a.v
        coords[j+3]=sx+v*a.u;coords[j+4]=.027+h*(1-v*v);coords[j+5]=sz+v*a.v
      }else{
        const u=(t*(1.551+.663/a.lift)+a.phase)%1,v=Math.min(1,u+.081)
        const q=.326+u*1.388,l=.326+v*1.388
        coords[j]=a.u*q;coords[j+1]=.021+4*a.lift*u*(1-u);coords[j+2]=a.v*q
        coords[j+3]=a.u*l;coords[j+4]=.021+4*a.lift*v*(1-v);coords[j+5]=a.v*l
      }
    }
    pos.needsUpdate=true
  })
}

export function burstPipe(k:RoomKit,x:number,z:number,burst:boolean){
  const f=k.carpentry,m=k.hardware,h=k.ceiling
  const tint=0x856048,dark=0x523830,y=h-.28
  m.rod([-k.halfWidth,y,z],[k.halfWidth,y,z],.051,tint,17)
  for(let i=-4;i<=4;i++){
    const a=x+i*1.628
    m.rod([a,y-.021,z],[a,h,z],.016,0x3b3933,9)
    m.rod([a-.038,y,z],[a+.038,y,z],.068,0x6e644e,13)
  }
  m.rod([x,y,z],[x,y-.104,z],.049,tint,16)
  m.rod([x,y-.094,z],[x,y-.143,z],.072,0x64564c,13,.059)
  if(!burst){
    m.rod([x,y-.143,z],[x,y-.164,z],.051,dark,15)
    return
  }
  const r=seeded(271)
  for(let i=0;i<15;i++){
    const angle=r()*pi*2,s=.17+r()*.55
    const p:V=[x+Math.cos(angle)*s,.022,z+Math.sin(angle)*s]
    f.box(p,[r()*.12+.044,.018,r()*.08+.023],i%2?0xada88e:0x6b5450,[.1,angle,.087])
  }
  spill(k,x,z)
}
