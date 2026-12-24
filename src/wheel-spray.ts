import * as T from 'three'
import type {Wheel} from './suspension'
import {clamp,mix} from './suspension'
import {poolAt} from './road-water'
import {seeded} from './terrain'

// Streak each bead along its actual path relative to the moving camera.
// Both ends of the streak are in view space, so a side view reveals the
// fan leaving the tread. The whole spray fits in a single draw.
const vertex=`
  attribute vec4 pointSize;
  attribute vec4 motion;
  attribute vec3 state;
  uniform vec3 travel;
  uniform float darkness,raining;
  uniform vec3 sunWarmth,sunVector;
  varying vec2 at;
  varying vec4 colour;
  void main(){
    float age=state.x;
    float seed=state.y;
    float dirt=state.z;
    vec4 p=modelViewMatrix*vec4(pointSize.xyz,1.);
    vec3 v=mat3(viewMatrix)*(motion.xyz-travel);
    vec2 dr=v.xy+p.xy*v.z/max(.16,-p.z);
    float velocity=length(dr);
    vec2 forward=normalize(dr+vec2(.0001));
    vec2 across=vec2(forward.y,-forward.x);
    float radius=max(pointSize.w,-p.z*.00062);
    float lengthwise=radius+min(.066,velocity*mix(.0014,.0029,seed))*(1.-.82*dirt);
    vec3 eye=normalize(cameraPosition-pointSize.xyz);
    float flare=pow(max(0.,dot(-eye,sunVector)),3.);
    float sparkle=pow(max(0.,cos(seed*631.+age*11.)),8.);
    float glow=motion.w;
    vec3 cool=mix(vec3(.55,.69,.81),vec3(.22,.29,.38),raining);
    vec3 sunlit=mix(cool,sunWarmth*1.62,.34+.55*flare);
    vec3 water=sunlit*(.51+.62*seed+1.79*sparkle);
    vec3 sand=vec3(.74,.578,.364)*(.42+seed*.97);
    vec3 tint=mix(water,sand,dirt)*(1.-.81*darkness);
    float opacity=glow*(1.-smoothstep(.33,1.,age))*(.59+.41*seed);
    colour=vec4(tint,opacity*smoothstep(1.07,2.63,-p.z));
    at=position.xy;
    p.xy+=position.x*across*radius+position.y*forward*lengthwise;
    gl_Position=projectionMatrix*p;
  }`
const fragment=`
  varying vec2 at;
  varying vec4 colour;
  void main(){
    float edge=1.-smoothstep(.03,1.,dot(at,at));
    gl_FragColor=vec4(colour.rgb,colour.a*edge);
  }
`

export function wheelSpray(uniforms:Record<string,T.IUniform>,small=false){
  const max=small?710:3750
  const random=seeded(95173)
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  shape.setIndex([0,1,2,0,2,3])
  const allocate=(n:number)=>new T.InstancedBufferAttribute(new Float32Array(n*max),n).setUsage(T.DynamicDrawUsage)
  const point=allocate(4),motion=allocate(4),state=allocate(3)
  shape.setAttribute('pointSize',point)
  shape.setAttribute('motion',motion)
  shape.setAttribute('state',state)
  const travel=new T.Vector3()
  const mesh=new T.Mesh(shape,new T.ShaderMaterial({
    uniforms:{...uniforms,travel:{value:travel}},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false
  }))
  mesh.name='Water and grit'
  mesh.frustumCulled=false
  mesh.renderOrder=4
  mesh.visible=false
  const beads=Array.from({length:max},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,age:0,life:0,seed:0,dirt:0,alpha:0}))
  let cursor=0,elapsed=0,alive=0
  const axles=Array.from({length:4},()=>({x:0,y:0,z:0,volume:0,grounded:false}))
  function reset(){
    for(const a of axles){a.grounded=false;a.volume=0}
    if(alive)for(const p of beads)p.life=0
    alive=cursor=0
    mesh.visible=false
    travel.set(0,0,0)
  }
  function wheel(i:number,w:Wheel,x:number,y:number,z:number,yaw:number,speed:number,wet:number){
    const a=axles[i]
    const dist=Math.hypot(x-a.x,z-a.z)
    const dirt=Number(w.traction<.7)
    const grounded=w.load>.13
    const strength=clamp((speed-1.9)/14,0,1.35)
    if(grounded&&a.grounded&&strength>0&&dist>0&&dist<4.5&&(wet||dirt)){
      // Integrate over distance. A narrow puddle between two rendered
      // frames still throws water, even if neither frame lands in it.
      const steps=Math.ceil(dist/.082)
      const s=Math.sin(yaw+w.angle),c=Math.cos(yaw+w.angle)
      const side=Math.sign(w.x)
      for(let j=0;j<steps;j++){
        const fraction=(j+.5)/steps
        const u=mix(a.x,x,fraction),v=mix(a.z,z,fraction)
        const volume=dirt?.48:wet*(.009+.991*poolAt(u,v))
        a.volume+=volume*dist/steps*strength*(i<2?93:223)*(small?.21:1)
        while(a.volume>=1){
          a.volume--
          const p=beads[cursor++%max]
          if(!p.life)alive++
          const seed=random(),high=random(),fling=random()
          const lateral=side*((fling-.18)*(1.72+strength*2.68)+.58)*strength
          const back=(.37+random()*.23)*Math.min(1,strength)
          const vx=travel.x*back+lateral*c,vz=travel.z*back-lateral*s
          const up=(.42+high*(dirt?2.6:4.55))*strength*(1.-fling*.29)
          const r=elapsed*(1-fraction)
          p.x=u+c*(seed-.5)*.158+vx*r
          p.y=mix(a.y,y,fraction)+.06+up*r
          p.z=v-s*(seed-.5)*.158+vz*r
          p.vx=vx;p.vz=vz;p.vy=up+(y-a.y)/elapsed*back
          p.life=Math.min(.69,.122+up*.154)
          p.age=r
          p.seed=seed
          p.dirt=dirt
          p.r=dirt?.007+random()*.015:.0024+random()*.0063
          p.alpha=(dirt?.83:.47)*(.52+.48*strength)
        }
      }
    }
    a.x=x;a.y=y;a.z=z;a.grounded=grounded
  }
  function move(dt:number,vx:number,vz:number){
    elapsed=dt
    travel.set(vx,0,vz)
    if(!alive)return
    for(const p of beads)if(p.life){
      p.age+=dt
      if(p.age>=p.life){p.life=0;alive--;continue}
      p.vy-=9.81*dt
      const drag=Math.exp(-(p.dirt?.92:2.57)*dt)
      p.vx*=drag;p.vz*=drag
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
    }
  }
  function draw(){
    if(!alive&&!mesh.visible)return 0
    let count=0
    for(const p of beads)if(p.life){
      point.setXYZW(count,p.x,p.y,p.z,p.r)
      motion.setXYZW(count,p.vx,p.vy,p.vz,p.alpha)
      state.setXYZ(count,p.age/p.life,p.seed,p.dirt)
      count++
    }
    shape.instanceCount=count
    mesh.visible=count>0
    if(count){
      for(const a of [point,motion,state]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,count*a.itemSize)
        a.needsUpdate=true
      }
    }
    return count
  }
  return {mesh,reset,wheel,move,draw,travel}
}
