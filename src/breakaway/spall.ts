import * as T from 'three'
import {seeded} from '../terrain'

// A persistent ring of ballistic glass and cladding splinters. The CPU
// uploads only new emissions. Travel, spin, glints, bounce and retirement
// are evaluated by the vertex shader without creating rigid bodies.
export function spall(scene:T.Scene,sun:T.Vector3){
  const max=4096,random=seeded(782911)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,-.77,.18,1,-.62,0,.26,1,-.05, 1,-.62,0,1.18,.41,.07,.26,1,-.05,
  ],3))
  const attribute=(name:string)=>{
    const data=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
    data.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,data)
    return data
  }
  const launch=attribute('launch'),motion=attribute('motion'),finish=attribute('finish')
  const clock={value:0}
  const shader=new T.ShaderMaterial({
    uniforms:{time:clock,sun:{value:sun}},side:T.DoubleSide,
    vertexShader:`
    uniform float time;
    uniform vec3 sun;
    attribute vec4 launch, motion, finish;
    varying vec3 albedo;
    void main(){
      float age=time-launch.w,life=finish.w;
      if(age>=life||age<0.0){gl_Position=vec4(2.,2.,2.,1.);return;}
      float size=motion.w*min(1.,(life-age)*3.6);
      vec3 v=motion.xyz;
      float t=(v.y+sqrt(v.y*v.y+30.*max(0.,launch.y-finish.x)))/15.;
      float after=max(age-t,0.),flight=min(age,t);
      vec3 center=launch.xyz+v*flight;
      center.y-=7.5*flight*flight;
      if(after>0.){
        center.xz+=v.xz*.39*min(after,.7);
        center.y=finish.x+size*.3+max(0.,(15.*t-v.y)*.22*after-7.5*after*after);
      }
      float a=finish.y*40.+(flight+.4*after)*(4.+finish.y*8.);
      float tilt=finish.z*14.+(flight+.2*after)*(6.+finish.z*15.);
      vec3 u=vec3(cos(a),0.,sin(a));
      vec3 q=vec3(-sin(a)*sin(tilt),cos(tilt),cos(a)*sin(tilt));
      vec3 n=cross(u,q);
      vec3 pt=center+(u*position.x*(.25+finish.y)+q*position.y+n*position.z)*size;
      float sparkle=pow(abs(dot(n,normalize(sun+normalize(cameraPosition-pt)))),26.);
      float shade=.45+.74*abs(dot(n,sun));
      vec3 paint=finish.y<.52?vec3(.10,.145,.16):vec3(.29,.25,.2);
      albedo=paint*shade+vec3(3.1,2.82,2.4)*sparkle;
      gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
    }`,
    fragmentShader:`
    varying vec3 albedo;
    void main(){
      gl_FragColor=vec4(albedo,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const mesh=new T.Mesh(geometry,shader)
  mesh.name='Window fragments';mesh.frustumCulled=false
  // Let the opening frame prepare the glass shader without drawing shards.
  geometry.instanceCount=0
  let preparing=true
  mesh.onAfterRender=()=>{preparing=false}
  scene.add(mesh)
  let cursor=0,until=0
  function emit(p:T.Vector3,floor:number,scale:number,count:number){
    const first=cursor
    for(let j=0;j<count;j++){
      const a=random()*Math.PI*2,r=scale*(3+random()*14)
      const v=scale*(random()*16-3)
      const life=2.1+random()*2.9
      const u=random(),k=random()
      launch.setXYZW(cursor,p.x+Math.cos(a)*u*scale*3,p.y+u*scale*3,p.z+Math.sin(a)*u*scale*3,clock.value+k*.28)
      motion.setXYZW(cursor,Math.cos(a)*r,v,Math.sin(a)*r,scale*(.043+random()**3*.33))
      finish.setXYZW(cursor,floor+.09,u,k,life)
      cursor=(cursor+1)%max
    }
    for(const attr of [launch,motion,finish]){
      attr.addUpdateRange(first*4,Math.min(max-first,count)*4)
      if(first+count>max)attr.addUpdateRange(0,(first+count-max)*4)
      attr.needsUpdate=true
    }
    until=clock.value+5.34
    geometry.instanceCount=max
  }
  return {emit,tick(dt:number){clock.value+=dt;mesh.visible=preparing||clock.value<until},
    clear(){until=0;clock.value+=6;mesh.visible=false},
    dispose(){mesh.removeFromParent();geometry.dispose();shader.dispose()}}
}
