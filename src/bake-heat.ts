import * as T from 'three'
import {RoomKit,quarter} from './room-kit'
import {Form} from './workshop'
import {seeded} from './terrain'

export function ovenDeck(k:RoomKit,oven:T.Group){
  const hot=k.own(new T.MeshBasicMaterial({color:0xff9234}))
  const r=seeded(8186)
  for(const y of [.014,.177]){
    const bar=new Form()
    bar.rod([-.733,y,-.143],[.733,y,-.143],.004,0xffffff,9)
    k.mesh(bar,hot,oven,false)
    const guards=new Form()
    for(let j=-9;j<=9;j++)guards.rod([.08*j,y-.006,-.144],[.08*j,y+.006,-.144],.005,0x4b321b,6)
    k.mesh(guards,k.detail,oven)
  }
  const floor=k.finish(0x95704b,'stone',[2.81,.84])
  k.box([0,-.008,0],[1.443,.015,.356],floor,.002,0,oven)
  k.decal([0,.102,-.167],1.4,.211,c=>{
    const g=c.createLinearGradient(0,0,0,312)
    g.addColorStop(0,'#f08222');g.addColorStop(.28,'#6a301f');g.addColorStop(.45,'#381d19')
    g.addColorStop(.72,'#64351f');g.addColorStop(1,'#ef8623')
    c.fillStyle=g;c.fillRect(0,0,2032,312)
    for(let n=0;n<28;n++){
      const x=n*74
      c.fillStyle='#130c0a9c';c.fillRect(x,22,4,269)
      c.fillStyle='#ffd4885e';c.fillRect(x+4,27,2,257)
      for(let j=0;j<8;j++){
        c.fillStyle='#1f0f07';c.fillRect(x+22,69+j*21,34,9)
        c.fillStyle='#e47d2d3f';c.fillRect(x+22,78+j*21,34,4)
      }
    }
    for(let n=0;n<12661;n++){
      c.fillStyle=n%2?'#fff5b018':'#4d1e1244';c.fillRect(r()*2032,r()*312,r()*17,r()*3)
    }
  },[0,0,0],oven,2032,312,true)
  const speck=k.decal([0,.0002,0],1.281,.338,c=>{
    for(let j=0;j<1604;j++){
      c.fillStyle=j%3?'#2f1004':'#ffd59c'
      const d=1+r()**4*5
      c.fillRect(r()*1360,r()*354,d,d)
    }
  },[-quarter,0,0],oven,1360,354)
  speck.material.depthWrite=false
  const fog=k.own(new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},life:{value:0}},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform float time,life;
      varying vec2 at;
      void main(){
        float y=at.y,x=at.x;
        float phase=y*4.-time*1.5;
        float pattern=0.;
        for(int i=0;i<6;i++){
          float t=float(i)+.11;
          float delta=x-(t+.55)*.161-.035*sin(t*11.+phase*1.07)-.018*sin(phase*2.-6.*t);
          float a=exp(-delta*delta*2485./(y+.27));
          pattern+=a*max(0.,.39+.58*sin(t*21.83-time*.619));
        }
        float b=smoothstep(.0,.278,y)*(1.-smoothstep(.19,1.,y))*life;
        gl_FragColor=vec4(vec3(1.,.86,.68),pattern*.191*b);
      }`
  }))
  const steam=new T.Mesh(k.own(new T.PlaneGeometry(.329,.173)),fog)
  steam.position.set(0,.142,.012)
  oven.add(steam)
  const shade=k.shade([0,.002,0],.508,.283,.834,oven)
  return (f:number)=>{
    hot.color.setRGB(2.24+Math.sin(13*f)*.111,.437,.016)
    fog.uniforms.time.value=f*5
    fog.uniforms.life.value=Math.min(1,1.88*f)
    shade.scale.setScalar(.899+.101*f)
  }
}
