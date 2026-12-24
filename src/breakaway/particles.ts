import * as T from 'three'
import {seeded} from '../terrain'
import {clamp} from './space'
import {stoneChip} from '../structures/scrap'

type Cloud={p:T.Vector3;v:T.Vector3;radius:number;age:number;life:number;seed:number;style:number;alpha:number;depth:number}
type Shard={p:T.Vector3;v:T.Vector3;size:T.Vector3;spin:T.Quaternion;q:T.Quaternion;floor:number;age:number;life:number;color:T.Color;style:number}

function noise(){
  const n=256,texels=new Uint8Array(n*n*4),rand=seeded(834345)
  const values=Float32Array.from({length:n*n},rand)
  const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
  const s=(f:number)=>f*f*(3-2*f)
  const grid=(x:number,y:number,f:number)=>{
    const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j)
    const at=(a:number,b:number)=>values[((i+a)%f)+((j+b)%f)*n]
    return lerp(lerp(at(0,0),at(1,0),u),lerp(at(0,1),at(1,1),u),v)
  }
  for(let i=0;i<n*n;i++){
    let sum=0,weight=0,k=1
    for(let f=5;f<=160;f*=2){
      sum+=k*grid((i%n)*f/n,Math.floor(i/n)*f/n,f)
      weight+=k;k*=.59
    }
    texels[4*i]=Math.round(255*sum/weight)
    texels[4*i+1]=Math.round(255*values[i])
    texels[4*i+2]=Math.round(255*grid((i%n)*11/n,Math.floor(i/n)*11/n,11))
    texels[4*i+3]=255
  }
  const t=new T.DataTexture(texels,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return t
}

// All overlapping clouds share a draw. Their spherical falloff and lighting
// stay in world space and the two noise fields travel at different speeds.
const capacity=490,fragments=1720
export function particles(scene:T.Scene,sun:T.Vector3){
  const quad=new T.InstancedBufferGeometry()
  const attr=()=>new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
  const center=attr(),style=attr()
  quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  quad.setIndex([0,1,2,0,2,3])
  quad.setAttribute('center',center);quad.setAttribute('spec',style);quad.instanceCount=0
  const grain=noise()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{field:{value:grain},sun:{value:sun}},
    vertexShader:`
      attribute vec4 center,spec;
      varying vec4 info;
      varying vec2 local;
      varying vec3 light;
      varying float visibility;
      uniform vec3 sun;
      void main(){
        vec4 eye=viewMatrix*vec4(center.xyz,1.);
        local=position.xy;info=spec;light=mat3(viewMatrix)*sun;
        visibility=smoothstep(.26,1.57,-eye.z/max(.08,center.w));
        if(spec.z>.5&&spec.z<4.5)visibility*=smoothstep(1.18,5.6,-eye.z);
        if(spec.z>5.5)visibility*=smoothstep(3.,15.,-eye.z);
        eye.xy+=position.xy*center.w;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform sampler2D field;
      varying vec4 info;
      varying vec2 local;
      varying vec3 light;
      varying float visibility;
      void main(){
        float d=dot(local,local);
        if(d>1.||visibility<.005)discard;
        float age=info.x, seed=info.y, mode=info.z;
        vec2 offset=vec2(seed,seed*35.7);
        float angle=seed*49.+age*(fract(seed*6.)-.5)*1.8;
        vec2 uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*local;
        vec3 f=texture2D(field,offset+uv*.31+vec2(.05,-.29)*age).rgb;
        vec3 g=texture2D(field,offset+uv*.83+f.r*.21+vec2(-.09,-.49)*age).rgb;
        float detail=f.r*.56+g.r*.31+g.b*.13;
        float body=1.-d+1.44*(detail-.54)-.21;
        float a=smoothstep(.0,.49,body)*(1.-smoothstep(.74,1.,d));
        vec3 normal=normalize(vec3(local,sqrt(max(0.,1.-d)))+(g.rgb-.5)*.6);
        float shade=clamp(.47+.42*dot(light,normal)+1.3*(detail-.48)+.091*local.y,0.,1.);
        vec3 rgb;
        if(mode<.5){
          // Radiant core, orange combustion, then rolling soot.
          float heat=clamp(1.37-2.24*age-.56*d+(detail-.51)*2.45-.16*local.y,0.,1.);
          vec3 cold=mix(vec3(.018,.016,.014),vec3(.22,.181,.137),shade);
          vec3 flame=mix(vec3(1.86,.079,.002),vec3(4.4,.82,.023),smoothstep(.13,.69,heat));
          flame+=vec3(3.6,2.25,.68)*smoothstep(.67,.96,heat);
          rgb=mix(cold,flame,smoothstep(.04,.37,heat));
          a=max(a,pow(1.-d,2.)*(1.-age)*.86);
        }else if(mode<1.5){
          rgb=mix(vec3(.064,.052,.041),vec3(.53,.428,.338),shade);
          rgb+=vec3(.44,.16,.05)*pow(1.-age,5.);
        }else if(mode<2.5){
          rgb=mix(vec3(.16,.325,.42),vec3(1.42,1.61,1.68),shade);
          a*=.47+smoothstep(.39,.63,detail)*.56;
        }else if(mode<3.5){
          rgb=mix(vec3(.021,.024,.031),vec3(.236,.219,.208),shade);
          rgb+=vec3(.26,.065,.003)*pow(1.-age,3.);
        }else if(mode<4.5){
          rgb=mix(vec3(.11,.097,.082),vec3(.71,.639,.517),shade);
        }else if(mode>5.5){
          float rim=pow(clamp(dot(normal,light)*.6+.46,0.,1.),3.);
          float turbulent=smoothstep(.34,.6,g.r+.11*local.y);
          rgb=mix(vec3(.033,.031,.028),vec3(.39,.328,.263),shade*.76+turbulent*.16);
          rgb+=vec3(.53,.38,.25)*rim*(.09+.42*sqrt(d));
          a*=.72+.28*turbulent;
        }else{
          a=pow(1.-sqrt(d),2.6);
          rgb=vec3(6.4,2.13,.413)*(.91+.19*g.r);
        }
        gl_FragColor=vec4(rgb,min(.99,info.w*a*visibility));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const cloud=new T.Mesh(quad,mat)
  cloud.frustumCulled=false;cloud.renderOrder=8
  const solid=new T.InstancedMesh(stoneChip(),new T.MeshLambertMaterial({side:T.DoubleSide}),fragments)
  const hot=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),fragments)
  for(const m of [solid,hot]){
    m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0,new T.Color());m.instanceColor!.setUsage(T.DynamicDrawUsage)
  }
  scene.add(cloud,solid,hot)
  const clouds:Cloud[]=[],pieces:Shard[]=[]
  const rand=seeded(1876129)
  const lights=Array.from({length:2},()=>{
    const light=new T.PointLight(0xff8738,0,46,1.67)
    scene.add(light)
    return {light,age:5,life:.1,power:0}
  })
  function flash(p:T.Vector3,power:number,life=.26,blue=false){
    const a=lights[0].light.intensity<=lights[1].light.intensity?lights[0]:lights[1]
    if(a.light.intensity>power*1.5)return
    a.age=0;a.life=life;a.power=power
    a.light.color.setHex(blue?0xcbeafa:0xff8738)
    a.light.position.copy(p);a.light.position.y+=.83;a.light.intensity=power
  }
  function puff(p:T.Vector3,v:T.Vector3,r:number,life:number,style:number,alpha=1,delay=0){
    if(clouds.length>=capacity){
      let old=0
      for(let j=1;j<clouds.length;j++)if(clouds[j].age/clouds[j].life>clouds[old].age/clouds[old].life)old=j
      clouds.splice(old,1)
    }
    clouds.push({p:p.clone(),v,radius:r,age:-delay,life,seed:rand(),style,alpha,depth:0})
  }
  const axis=new T.Vector3(0,1,0)
  function shard(p:T.Vector3,v:T.Vector3,width:number,h:number,d:number,color:number,floor:number,life:number,style=0){
    if(pieces.length>=fragments)pieces.shift()
    const c=new T.Color(color)
    if(style===1)c.multiplyScalar(5.6)
    if(style===2)c.multiplyScalar(1.3)
    const spin=new T.Quaternion().setFromAxisAngle(new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize(),3+rand()*4)
    pieces.push({p:p.clone(),v,size:new T.Vector3(width,h,d),spin,q:new T.Quaternion().setFromEuler(new T.Euler(rand()*6,rand()*6,rand()*6)),floor,age:0,life,color:c,style})
  }
  const matrix=new T.Matrix4(),dir=new T.Vector3(),rotation=new T.Quaternion(),size=new T.Vector3()
  const forward=new T.Vector3()
  function tick(dt:number,camera:T.PerspectiveCamera){
    for(const a of lights){
      a.age+=dt
      a.light.intensity=a.power*Math.max(0,1-a.age/a.life)**2
    }
    camera.getWorldDirection(forward)
    for(let i=clouds.length-1;i>=0;i--){
      const u=clouds[i]
      u.age+=dt
      if(u.age>=u.life){clouds.splice(i,1);continue}
      if(u.age<0)continue
      u.p.addScaledVector(u.v,dt)
      u.v.multiplyScalar(Math.exp(-dt*(u.style===3?.39:u.style===6?.86:1.31)))
      if(u.style===6){u.v.x+=dt*1.42;u.v.y+=dt*.71}
      if(u.style===0||u.style===3){u.v.y+=dt*2.82;u.v.x+=dt*1.04}
      if(u.style===2)u.v.y-=dt*4.9
      u.depth=forward.dot(u.p)
    }
    clouds.sort((a,b)=>b.depth-a.depth)
    let count=0
    for(const u of clouds){
      if(u.age<0)continue
      const k=u.age/u.life
      const r=u.radius*(u.style===5?.79+.21*k:.15+.85*Math.pow(k,u.style===3?.71:.41))
      const alpha=u.alpha*Math.min(1,u.age*66+.125)*Math.min(1,(1-k)*(u.style===5?1.5:2.2))
      center.setXYZW(count,u.p.x,u.p.y,u.p.z,r)
      style.setXYZW(count,k,u.seed,u.style,alpha)
      count++
    }
    center.needsUpdate=style.needsUpdate=true;quad.instanceCount=count
    solid.count=hot.count=0
    for(let i=pieces.length-1;i>=0;i--){
      const u=pieces[i]
      u.age+=dt
      if(u.age>=u.life){pieces[i]=pieces[pieces.length-1];pieces.pop();continue}
      u.v.y-=dt*(u.style===1?13:19.81)
      u.v.multiplyScalar(Math.exp(-dt*(u.style?.7:.21)))
      u.p.addScaledVector(u.v,dt)
      if(u.p.y<u.floor){
        u.p.y=u.floor+.02
        if(u.style)u.life=Math.min(u.life,u.age+.033)
        u.v.y=Math.abs(u.v.y)*.27
        u.v.x*=.61;u.v.z*=.61
      }
      size.copy(u.size).multiplyScalar(clamp((u.life-u.age)*3.6,0,1))
      if(u.style){
        u.q.setFromUnitVectors(axis,dir.copy(u.v).normalize())
        size.y*=Math.min(1.8,.001+u.v.length()*.062)
      }else if(u.p.y>u.floor+.042)u.q.multiply(rotation.identity().slerp(u.spin,dt*4.6))
      matrix.compose(u.p,u.q,size)
      const m=u.style?hot:solid
      m.setMatrixAt(m.count,matrix);m.setColorAt(m.count,u.color);m.count++
    }
    for(const m of [solid,hot])m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
  return {
    flash,puff,shard,tick,
    reset(){pieces.length=clouds.length=0;for(const a of lights)a.power=a.light.intensity=0},
    get count(){return pieces.length+clouds.length},
    dispose(){
      grain.dispose()
      for(const a of lights)a.light.removeFromParent()
      for(const o of [solid,hot,cloud]){
        o.removeFromParent()
        if(o instanceof T.InstancedMesh)o.dispose()
        o.geometry.dispose();o.material.dispose()
      }
    },
  }
}
export type Particles=ReturnType<typeof particles>
