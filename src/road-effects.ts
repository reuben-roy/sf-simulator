import * as T from 'three'
import type {VehicleState} from './driving'
import type {CarState} from './handling'
import type {Box} from './clearance'
import {ground} from './terrain'
import {wheelSpray} from './wheel-spray'
import {poolAt} from './road-water'
import type {Outdoors} from './outdoors'
import {clamp} from './suspension'

// World-space rubber left by the patches that are actually sliding. A
// ring buffer keeps geometry and draw calls constant even on a long trip.
const maxMarks=612
const maxParticles=344
const vertex=`
  attribute vec4 centre;
  attribute vec4 params;
  attribute vec3 trajectory;
  uniform vec3 travel;
  varying vec2 uv1a;
  varying vec4 info;
  void main(){
    uv1a=position.xy;
    info=params;
    vec4 p=modelViewMatrix*vec4(centre.xyz,1.);
    float c=cos(params.w),s=sin(params.w);
    vec2 corner=mat2(c,s,-s,c)*position.xy;
    if(params.x>2.5){
      vec3 speed=mat3(viewMatrix)*(trajectory-travel);
      vec2 flow=speed.xy+speed.z*p.xy/max(.17,-p.z);
      vec2 axis=normalize(flow+vec2(.0001));
      p.xy+=axis*position.x*(.017+min(.23,length(flow)*.0065))
            +vec2(-axis.y,axis.x)*position.y*.032;
    }else if(params.x>1.5){
      // As a shard tumbles its facing area and the reflected sky change.
      vec3 side=normalize(vec3(c,s,cos(params.w*.82)));
      vec3 along=normalize(vec3(-s,c,0.));
      along=mix(along,cross(side,along),.5+.5*cos(params.w*.99));
      p.xyz+=centre.w*(position.x*side+position.y*along);
    }else p.xy+=corner*centre.w;
    gl_Position=projectionMatrix*p;
  }
`
const fragment=`
  varying vec2 uv1a;
  varying vec4 info;
  uniform vec3 sunWarmth;
  uniform float darkness,raining;
  float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));h+=dot(h,h.yzx+31.32);return fract((h.x+h.y)*h.z);}
  float noise(vec2 p){
    vec2 f=fract(p);f=f*f*(3.-2.*f);
    vec2 i=floor(p);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 p=uv1a;
    float kind=info.x,life=info.y,fade=1.-life;
    float v=info.z;
    vec3 tint;
    float alpha;
    if(kind>1.5){
      if(kind>2.5){
        float d=length(p*vec2(1.,4.5));
        alpha=fade*(1.-smoothstep(.4,1.,d));
        tint=mix(vec3(2.,.16,.02),vec3(5.36,2.42,.5),fade);
      }else{
        float f=smoothstep(.05,.63,cos(info.w*1.7));
        vec3 shard=v>.88?vec3(.48,.023,.014):vec3(.021,.028,.039);
        tint=mix(shard,vec3(1.37,1.56,1.74),f*f*step(.41,v))*(1.-.79*darkness);
        alpha=1.-smoothstep(.64,.84,abs(p.x*.91+p.y*.35)+abs(p.y));
        alpha*=min(1.,fade*4.);
      }
    }else{
      float n=noise(p*2.8+v*15.1)+.37*noise(p*8.3+v);
      float d=length(p)+.247*(.68-n);
      alpha=1.-smoothstep(.17,.97,d);
      alpha*=fade*fade*min(1.,life*19.)*(.43+.49*n);
      float spray=step(.5,kind);
      tint=mix(vec3(.61,.526,.392),mix(vec3(.77,.834,.887),sunWarmth, .56*(1.-raining)),spray);
      tint*=1.-.73*darkness;
      alpha*=kind>.5?.249:.264;
    }
    gl_FragColor=vec4(tint,alpha);
  }
`
const unit=()=>Math.random()*2-1
export function roadEffects(air:Outdoors,small=false){
  const spray=wheelSpray(air.uniforms,small)
  const root=new T.Group()
  root.name='Tire contact'
  const tracks=new T.BufferGeometry()
  const vertices=new T.BufferAttribute(new Float32Array(maxMarks*4*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(maxMarks*4*4),4).setUsage(T.DynamicDrawUsage)
  const indices=Array.from({length:maxMarks},(_,i)=>[0,1,2,0,2,3].map(n=>i*4+n)).flat()
  tracks.setIndex(indices)
  tracks.setAttribute('position',vertices)
  tracks.setAttribute('color',rgba)
  const marks=new T.Mesh(tracks,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1.25,polygonOffsetUnits:-1}))
  marks.frustumCulled=false
  marks.renderOrder=1
  marks.visible=false
  const age=new Float32Array(maxMarks)
  const opacity=new Float32Array(maxMarks)
  const life=new Float32Array(maxMarks)
  const last=Array.from({length:4},()=>({x:0,y:0,z:0,c:0,s:0,ink:0,water:0}))
  let index=0,used=0
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  shape.setIndex([0,1,2,0,2,3])
  const centre=new T.InstancedBufferAttribute(new Float32Array(4*maxParticles),4).setUsage(T.DynamicDrawUsage)
  const params=new T.InstancedBufferAttribute(new Float32Array(4*maxParticles),4).setUsage(T.DynamicDrawUsage)
  const path=new T.InstancedBufferAttribute(new Float32Array(3*maxParticles),3).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('trajectory',path)
  shape.setAttribute('centre',centre)
  shape.setAttribute('params',params)
  const flecks=new T.Mesh(shape,new T.ShaderMaterial({uniforms:{...air.uniforms,travel:{value:spray.travel}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false}))
  flecks.frustumCulled=false
  flecks.visible=false
  flecks.renderOrder=3
  root.add(marks,flecks,spray.mesh)
  const particles=Array.from({length:maxParticles},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,floor:0,start:0,duration:0,kind:0,seed:0}))
  let next=0,clock=0,ride:CarState|undefined,hit=0
  function emit(kind:number,x:number,y:number,z:number,vx:number,vy:number,vz:number,r:number,duration:number,floor=y){
    const p=particles[next++%maxParticles]
    p.kind=kind;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.r=r
    p.start=clock;p.duration=duration;p.seed=Math.random();p.floor=floor
  }
  function paint(v:VehicleState,q:CarState,dt:number,wet:number){
    if(q!==ride){
      for(const prev of last)prev.ink=prev.water=0
      spray.reset()
      ride=q
      hit=q.impact.id
    }
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
    const speed=Math.hypot(v.speed,q.side)
    spray.move(dt,v.speed*s+q.side*c,v.speed*c-q.side*s)
    const scuff=q.impact
    if(scuff.id!==hit){
      hit=scuff.id
      const power=scuff.strength
      if(power>.06&&scuff.kind!=='Pedestrian'){
        const [x,z]=scuff.where,[nx,nz]=scuff.normal
        const floor=ground(x,z)+.142
        const tangent=1.25+6.38*power
        const count=6+78*power
        const metal=['Signpost','Traffic','Parked vehicle'].includes(scuff.kind)
        const scrape=metal&&(scuff.scrape>4.7||scuff.speed>9.1)
        for(let i=0;i<count;i++){
          const u=unit(),side=u*tangent
          const normal=(Math.random()*5.45-1.25)*power
          const k=i<5+power*6?0:(scrape&&i%3===0)?3:2
          const height=floor+.46+.173*unit()
          const drift=k===3?.09:.33
          const size=k===0?.31+.42*power:.012+power*.067*Math.random()**2
          const lift=k===0?1.07:k===3?3.58:7.12
          emit(k,x+nz*u*.32,height,z-nx*u*.32,nx*normal+nz*side+s*v.speed*drift,.42+Math.random()*lift*power,nz*normal-nx*side+c*v.speed*drift,
            size,k===0?.962:k===3?.128+.28*power:1.29+Math.random()*1.48,floor)
        }
      }
    }
    for(const [i,w] of q.spring.wheels.entries()){
      const x=v.p[0]+c*w.x+s*w.z,z=v.p[1]-s*w.x+c*w.z
      const y=w.y+.012
      const prev=last[i]
      const dist=Math.hypot(x-prev.x,z-prev.z)
      spray.wheel(i,w,x,y,z,v.yaw,speed,wet)
      if(w.load<=.13||speed<=1.12){prev.ink=prev.water=0;continue}
      const dust=w.traction<.7?1:0
      const pool=dust||!wet?0:poolAt(x,z)*wet
      prev.water=Math.max(pool,prev.water-dt*.89)
      const rubber=clamp((w.slide-.156)*.776,0,.65)*clamp(speed*.444,0,1)*(1-.45*wet)
      const ink=Math.max(rubber,dust*.31,prev.water*.255)
      const jet=pool*clamp((speed-2)*.079,0,1)
      const plume=dt*(rubber*49+dust*clamp(speed*3,4,49)+jet*63)
      const count=Math.min(6,Math.floor(plume*(i<2?.37:1)+Math.random()))
      for(let j=0;j<count;j++){
        const water=jet>.032
        const size=water?.19+jet*.64:.23+rubber*.52+.32*dust
        const out=Math.sign(w.x)*(.92+jet*2.23+dust*.45)
        const along=v.speed*(water?.32:.19)
        const lag=(j/count)*v.speed*dt
        emit(water?1:0,x-s*lag,y+.072,z-c*lag,c*out+unit()*.61+s*along,.59+(.91+jet*.63)*Math.random(),-s*out+unit()*.61+c*along,size,water?.34+jet*.14:.82+rubber*.58)
      }
      if(ink<.012){prev.ink=0;continue}
      if(dist<.115&&prev.ink)continue
      const across=v.yaw+w.angle,dx=.099*Math.cos(across),dz=-.099*Math.sin(across)
      if(prev.ink&&dist<4.5){
        const j=index*4
        vertices.setXYZ(j,prev.x+prev.c,prev.y,prev.z+prev.s)
        vertices.setXYZ(j+1,prev.x-prev.c,prev.y,prev.z-prev.s)
        vertices.setXYZ(j+2,x-dx,y,z-dz)
        vertices.setXYZ(j+3,x+dx,y,z+dz)
        opacity[index]=(ink+prev.ink)*.5*(.91+.09*Math.random())
        age[index]=clock
        life[index]=rubber>.055||dust?24:1.32
        index=(index+1)%maxMarks
        used=Math.min(maxMarks,used+1)
        vertices.needsUpdate=true
      }
      prev.x=x;prev.y=y;prev.z=z;prev.c=dx;prev.s=dz;prev.ink=ink
    }
  }
  // Only nearby traffic needs a fine mist. Keep it in the same draw as
  // dust and fragments, and leave the near-field spray for the driver.
  function wake(car:Box,dt:number,wet:number){
    const speed=car.speed??0
    if(speed<3.5||car.motion)return
    const c=Math.cos(car.angle),s=Math.sin(car.angle)
    for(const side of [-1,1]){
      const x=car.p[0]-car.length*.61*s+side*car.width*.82*c
      const z=car.p[1]-car.length*.61*c-side*car.width*.82*s
      if(Math.random()>dt*speed*3*wet*poolAt(x,z))continue
      emit(1,x,ground(x,z)+.179,z,c*side+s*speed*.18,.37+Math.random(),-s*side+c*speed*.18,.26+Math.min(.25,speed*.023),.463)
    }
  }
  function update(v:VehicleState|undefined,dt:number,wet:number,traffic:Box[],x:number,z:number){
    if(!dt)return
    clock+=dt
    if(v?.gearbox&&v.mode==='car'&&!v.guided)paint(v,v.gearbox,dt,wet)
    else{ride=undefined;spray.move(dt,0,0)}
    spray.draw()
    if(!small&&wet>.15)for(const car of traffic)if((car.p[0]-x)**2+(car.p[1]-z)**2<32*32)wake(car,dt,wet)
    let visible=false
    for(let i=0;i<used;i++){
      const alpha=clamp((life[i]+age[i]-clock)/Math.min(6,life[i]),0,1)*opacity[i]
      if(alpha>.001)visible=true
      for(let j=i*4;j<i*4+4;j++)rgba.setXYZW(j,.012,.015,.018,alpha)
    }
    if(visible){
      rgba.needsUpdate=true
      tracks.setDrawRange(0,used*6)
    }else used=index=0
    marks.visible=visible
    let count=0
    for(const p of particles)if(p.duration){
      const t=clock-p.start,r=t/p.duration
      if(r>=1){p.duration=0;continue}
      const solid=p.kind>1
      if(solid){
        p.vy-=dt*9.81
        p.floor=ground(p.x,p.z)+.107
        if(p.y+p.vy*dt<p.floor){
          p.y=p.floor
          p.vy=Math.abs(p.vy)*.34
          p.vx*=.56;p.vz*=.56
        }
      }
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
      centre.setXYZW(count,p.x,p.y,p.z,p.r*(solid?1:.4+r*1.29))
      path.setXYZ(count,p.vx,p.vy,p.vz)
      params.setXYZW(count,p.kind,r,p.seed,p.seed*31+(solid&&p.y>p.floor+.024?21:p.kind===0?.6:0)*t)
      count++
    }
    flecks.visible=count>0
    shape.instanceCount=count
    if(count){centre.needsUpdate=params.needsUpdate=path.needsUpdate=true}
  }
  return {root,update}
}
