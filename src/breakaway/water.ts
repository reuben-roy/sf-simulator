import * as T from 'three'
import {seeded} from '../terrain'

// A torn sheet of water follows each jet. Time along the arc is the age
// of that section of the stream, so the tails continue falling after the
// pressure drops. Fragment noise stretches with the flow.
export function cascade(source:T.Vector3,floor:number){
  const r=seeded((source.x*783)^source.z)
  const pts:number[]=[],vel:number[]=[],uv:number[]=[],idx:number[]=[]
  for(let i=0;i<11;i++){
    const a=(i+r()*.42)*Math.PI*2/11,speed=5+r()*7.5,up=4+8*r()
    const base=pts.length/3
    for(let k=0;k<=24;k++)for(let j=0;j<5;j++){
      const s=j/4,t=k/24,dev=a+(s-.5)*.89
      pts.push(1.45*Math.sin(dev),-.51+.28*Math.cos(s*7.2),1.45*Math.cos(dev))
      vel.push(speed*Math.sin(dev),up-1.9*Math.cos(s*7.2+i),speed*Math.cos(dev))
      uv.push(s,t)
      if(k&&j){
        const n=base+k*5+j
        idx.push(n-6,n-5,n,n-6,n,n-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('velocity',new T.Float32BufferAttribute(vel,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  const uniforms={elapsed:{value:0},base:{value:floor-source.y}}
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 velocity;
      uniform float elapsed,base;
      varying vec2 coord;
      varying float level;
      void main(){
        float t=clamp(elapsed-uv.y*1.43,0.,3.2);
        float pressure=1.-.68*pow(uv.y,1.4);
        vec3 p=position+velocity*t*pressure;
        p.y-=9.76*t*t+2.*uv.y*uv.y;
        p.y+=sin(t*6.+uv.x*13.+velocity.y)*.26;
        level=p.y-base;
        p.y=max(p.y,base+.06);
        coord=vec2(uv.x*3.,uv.y*7.+velocity.y*.043);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float level;
      uniform float elapsed;
      float n(vec2 p){return fract(sin(dot(p,vec2(23.487,17.843)))*865.1);}
      float grain(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+1.),f.x),f.y);
      }
      void main(){
        if(level<.0)discard;
        float v=grain(coord*vec2(8.,3.4))*.63+grain(coord*vec2(19.,5.)+elapsed)*.37;
        float edge=smoothstep(.0,.39,min(coord.x,3.-coord.x));
        float a=smoothstep(.27,.68,v+.16*edge)*edge*(1.-smoothstep(2.27,3.25,elapsed));
        vec3 colour=mix(vec3(.085,.265,.325),vec3(1.51,1.62,1.82),v*v);
        gl_FragColor=vec4(colour,a*.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const root=new T.Mesh(g,m)
  root.frustumCulled=false;root.renderOrder=6;root.position.copy(source)
  return {root,duration:3.26,advance(age:number){uniforms.elapsed.value=age},dispose(){root.removeFromParent();g.dispose();m.dispose()}}
}
