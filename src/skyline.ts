import * as T from 'three'
import { blocks, type Building } from './buildings'
import { ground } from './terrain'
import {type Outdoors} from './outdoors'

// A surveyed house covers only a handful of pixels from Twin Peaks. Send
// its longest wall, width, roof height and center to the GPU, in tiles so
// that turning away from a neighborhood culls it in one test. Keep the
// detailed, collidable model for houses close to the player's street.
function measure(b:Building,out:number[]){
  let xx=1,zz=0,best=0
  for(let i=3;i<b.length-1;i+=2){
    const j=i+2>=b.length?3:i+2
    const dx=b[j]-b[i],dz=b[j+1]-b[i+1]
    if(dx*dx+dz*dz>best){best=dx*dx+dz*dz;xx=dx;zz=dz}
  }
  if(!best)return
  xx/=Math.sqrt(best)
  zz/=Math.sqrt(best)
  let left=1000,right=-1000,near=1000,far=-1000
  for(let i=3;i<b.length-1;i+=2){
    const a=b[i]*xx+b[i+1]*zz,c=b[i+1]*xx-b[i]*zz
    left=Math.min(left,a);right=Math.max(right,a)
    near=Math.min(near,c);far=Math.max(far,c)
  }
  const u=(left+right)*.5,v=(near+far)*.5
  const x=b[1]+u*xx-v*zz,z=b[2]+u*zz+v*xx
  const w=right-left,d=far-near
  if(w<1.15||d<1.15)return
  out.push(x,ground(x,z),z,Math.max(3.5,b[0]),xx,zz,w*.977,d*.972)
}

const parcels=new Map<number,Float32Array>()
function survey(){
  if(parcels.size)return
  const lists=new Map<number,number[]>()
  for(const block of blocks.values()){
    for(const b of block){
      if(b[0]>47)continue
      const key=Math.floor(b[1]/1088)+Math.floor(b[2]/1088)*128
      if(!lists.has(key))lists.set(key,[])
      measure(b,lists.get(key)!)
    }
  }
  for(const [k,list] of lists)parcels.set(k,new Float32Array(list))
}

export function distantCity(air:Outdoors){
  survey()
  const view=new T.Group()
  const material=new T.MeshLambertMaterial()
  material.onBeforeCompile=s=>{
    s.uniforms.night=air.uniforms.darkness
    s.uniforms.wet=air.uniforms.raining
    s.uniforms.sunset=air.uniforms.sunWarmth
    const vary='varying vec3 roofLine; varying vec4 section; varying float distanceAway;\n'
    s.vertexShader=vary+'attribute vec4 parcel,wall;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>',`
      vec3 objectNormal=vec3(wall.x*normal.x-wall.y*normal.z,normal.y,wall.y*normal.x+wall.x*normal.z);
    `)
    .replace('#include <begin_vertex>',`
      float d=length(parcel.xz-cameraPosition.xz);
      vec2 local=position.xz*wall.zw;
      vec3 transformed=parcel.xyz+vec3(local.x*wall.x-local.y*wall.y,position.y*(parcel.w+7.)+(parcel.w-7.)*.5,local.x*wall.y+local.y*wall.x);
      float seed=fract(sin(dot(floor(parcel.xz),vec2(.0947,.161)))*154.64);
      distanceAway=d;
      roofLine=vec3(.5+position.x,.5+position.z,normal.y);
      section=vec4(uv.x*max(1.,floor(dot(abs(normal.zx),wall.zw)/2.84)),uv.y*ceil((parcel.w+7.)/3.26),seed,parcel.w);
      if(d<463.||d>7800.)transformed=vec3(0.,-300.,0.);
    `)
    s.fragmentShader=vary+'uniform float night,wet; uniform vec3 sunset;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`
      float seed=section.z;
      float salt=fract(seed*14.441);
      vec3 stucco=mix(vec3(.35,.422,.46),vec3(.87,.828,.742),seed);
      if(salt<.24)stucco=mix(stucco,vec3(.595,.374,.31),.52);
      float sunlit=0.;
      if(roofLine.z>.5){
        float border=smoothstep(.344,.491,max(abs(roofLine.x-.5),abs(roofLine.y-.5)));
        vec3 gravel=mix(vec3(.092,.104,.098),vec3(.433,.415,.383),salt);
        if(seed<.11)gravel=vec3(.33,.139,.082);
        float pit=step(.21,roofLine.y)*step(roofLine.y,.63)*step(.13,roofLine.x)*step(roofLine.x,.5);
        diffuseColor.rgb=mix(gravel,stucco*.892,border)*(1.-pit*.34);
      }else{
        vec2 pane=abs(fract(section.xy)-.5);
        vec2 ext=section.w<18.?vec2(.295,.321):vec2(.401,.361);
        vec2 band=clamp(fwidth(section.xy)*.35,vec2(.01),vec2(.32));
        vec2 opening=1.-smoothstep(ext-band,ext+band,pane);
        float glass=opening.x*opening.y;
        float shade=fract(sin(dot(floor(section.xy)+seed,vec2(.751,1.842)))*483.2);
        vec3 sky=vec3(.024,.047,.067)*(.69+shade);
        diffuseColor.rgb=mix(stucco,sky,glass);
        diffuseColor.rgb*=mix(.41,.968,smoothstep(.21,.937,section.y*3.25/(7.+section.w)));
        sunlit=glass*step(.664,shade);
      }
      diffuseColor.rgb*=mix(.869,.728,wet);
    `)
    .replace('#include <opaque_fragment>',`
      outgoingLight+=night*sunlit*vec3(1.38,.61,.183);
      outgoingLight=mix(outgoingLight,vec3(.387,.49,.594)*(1.-night*.837),smoothstep(480.,6700.,distanceAway)*.24);
      #include <opaque_fragment>
    `)
  }
  const box=new T.BoxGeometry()
  for(const [k,contents] of parcels){
    const z=Math.round(k/128),x=k-z*128
    const geometry=new T.InstancedBufferGeometry()
    for(const a of ['position','normal','uv'])geometry.setAttribute(a,box.getAttribute(a))
    geometry.setIndex(box.index)
    const attributes=new T.InstancedInterleavedBuffer(contents,8)
    geometry.setAttribute('parcel',new T.InterleavedBufferAttribute(attributes,4,0))
    geometry.setAttribute('wall',new T.InterleavedBufferAttribute(attributes,4,4))
    geometry.instanceCount=contents.length/8
    geometry.boundingSphere=new T.Sphere(new T.Vector3((x+.5)*1088,114,(z+.5)*1088),891)
    view.add(new T.Mesh(geometry,material))
  }
  return view
}
