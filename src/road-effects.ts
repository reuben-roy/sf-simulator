import * as T from 'three'
import type {VehicleState} from './driving'
import type {CarState} from './handling'
import {ground} from './terrain'
import {clamp} from './suspension'

// World-space rubber left by the patches that are actually sliding. A
// ring buffer keeps geometry and draw calls constant even on a long trip.
const maxMarks=612
const maxParticles=198
const vertex=`
  attribute vec4 centre;
  attribute vec4 params;
  varying vec2 uv1a;
  varying vec4 info;
  void main(){
    uv1a=position.xy;
    info=params;
    vec4 p=modelViewMatrix*vec4(centre.xyz,1.);
    float c=cos(params.w),s=sin(params.w);
    vec2 corner=mat2(c,s,-s,c)*position.xy;
    p.xy+=corner*centre.w;
    gl_Position=projectionMatrix*p;
  }
`
const fragment=`
  varying vec2 uv1a;
  varying vec4 info;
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
        tint=vec3(4.,1.31,.25);
      }else{
        float f=smoothstep(.05,.63,cos(info.w*1.7));
        tint=mix(vec3(.032,.037,.04),vec3(1.76,1.95,2.1),f*f);
        alpha=1.-smoothstep(.64,.84,abs(p.x*.91+p.y*.35)+abs(p.y));
        alpha*=min(1.,fade*4.);
      }
    }else{
      float n=noise(p*2.8+v*15.1)+.37*noise(p*8.3+v);
      float d=length(p)+.247*(.68-n);
      alpha=1.-smoothstep(.17,.97,d);
      alpha*=fade*fade*min(1.,life*19.)*(.43+.49*n);
      tint=kind>.5?vec3(.67,.724,.777):vec3(.58,.543,.496);
      alpha*=kind>.5?.133:.244;
    }
    gl_FragColor=vec4(tint,alpha);
  }
`
const unit=()=>Math.random()*2-1
export function roadEffects(){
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
  const last=Array.from({length:4},()=>({x:0,y:0,z:0,c:0,s:0,ink:0}))
  let index=0,used=0
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  shape.setIndex([0,1,2,0,2,3])
  const centre=new T.InstancedBufferAttribute(new Float32Array(4*maxParticles),4).setUsage(T.DynamicDrawUsage)
  const params=new T.InstancedBufferAttribute(new Float32Array(4*maxParticles),4).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('centre',centre)
  shape.setAttribute('params',params)
  const flecks=new T.Mesh(shape,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false}))
  flecks.frustumCulled=false
  flecks.visible=false
  flecks.renderOrder=3
  root.add(marks,flecks)
  const particles=Array.from({length:maxParticles},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,floor:0,start:0,duration:0,kind:0,seed:0}))
  let next=0,clock=0,ride:CarState|undefined,hit=0
  function emit(kind:number,x:number,y:number,z:number,vx:number,vy:number,vz:number,r:number,duration:number,floor=y){
    const p=particles[next++%maxParticles]
    p.kind=kind;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.r=r
    p.start=clock;p.duration=duration;p.seed=Math.random();p.floor=floor
  }
  function paint(v:VehicleState,q:CarState,dt:number,wet:number){
    if(q!==ride){
      for(const prev of last)prev.ink=0
      ride=q
      hit=q.impact.id
    }
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
    const speed=Math.hypot(v.speed,q.side)
    const scuff=q.impact
    if(scuff.id!==hit){
      hit=scuff.id
      const power=scuff.strength
      if(power>.06&&scuff.kind!=='Pedestrian'){
        const [x,z]=scuff.where,[nx,nz]=scuff.normal
        const floor=ground(x,z)+.142
        const tangent=1+4.5*power
        const count=6+37*power
        for(let i=0;i<count;i++){
          const u=unit(),side=u*tangent
          const normal=(Math.random()*3.63-.82)*power
          const k=i<5?0:(scuff.scrape>5.1&&i%3===0)?3:2
          const height=floor+.46+.173*unit()
          emit(k,x+nz*u*.32,height,z-nx*u*.32,nx*normal+nz*side,.42+Math.random()*(k===0?1.07:5.12)*power,nz*normal-nx*side,
            k===0?.31+.31*power:k===3?.055:.009+.024*Math.random(),k===0?.962:k===3?.12+.23*power:1.04+Math.random()*1.25,floor)
        }
      }
    }
    for(const [i,w] of q.spring.wheels.entries()){
      const x=v.p[0]+c*w.x+s*w.z,z=v.p[1]-s*w.x+c*w.z
      const y=w.y+.012
      const prev=last[i]
      const dist=Math.hypot(x-prev.x,z-prev.z)
      const ink=clamp((w.slide-.156)*.776,0,.65)*clamp(speed*.444,0,1)*(1-.45*wet)
      if(w.load>.13&&speed>1.12){
        const side=Math.sign(w.x)
        const dust=w.traction<.7?1:0
        const spray=wet*clamp((speed-5)*.079,0,1)
        if(i>=2&&Math.random()<dt*(ink*45+dust*23+spray*26)){
          const wetRoad=spray>0&&dust===0
          const size=wetRoad?.19+spray*.35:.18+ink*.52+.14*dust
          const jet=side*(.74+spray*.67)
          emit(wetRoad?1:0,x,y+.078,z,c*jet+unit()*.42+s*v.speed*.13,.36+.73*Math.random(),-s*jet+unit()*.42+c*v.speed*.13,size,wetRoad?.36+spray*.16:.84+ink*.58)
        }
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
        index=(index+1)%maxMarks
        used=Math.min(maxMarks,used+1)
        vertices.needsUpdate=true
      }
      prev.x=x;prev.y=y;prev.z=z;prev.c=dx;prev.s=dz;prev.ink=ink
    }
  }
  function update(v:VehicleState|undefined,dt:number,wet:number){
    if(!dt)return
    clock+=dt
    if(v?.gearbox&&v.mode==='car'&&!v.guided)paint(v,v.gearbox,dt,wet)
    else ride=undefined
    let visible=false
    for(let i=0;i<used;i++){
      const alpha=clamp((24+age[i]-clock)/6,0,1)*opacity[i]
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
        if(p.y+p.vy*dt<p.floor){
          p.y=p.floor
          p.vy=Math.abs(p.vy)*.34
          p.vx*=.56;p.vz*=.56
        }
      }
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
      centre.setXYZW(count,p.x,p.y,p.z,p.r*(solid?1:.4+r*1.29))
      params.setXYZW(count,p.kind,r,p.seed,p.seed*31+(solid&&p.y>p.floor+.024?21:p.kind===0?.6:0)*t)
      count++
    }
    flecks.visible=count>0
    shape.instanceCount=count
    if(count){centre.needsUpdate=params.needsUpdate=true}
  }
  return {root,update}
}
