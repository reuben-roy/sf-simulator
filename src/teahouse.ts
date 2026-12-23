import * as T from 'three'
import {Form,tau} from './workshop'
import {RoomKit,revolved,pi,quarter} from './room-kit'
import type {V} from './geometry'

const pearl=0xfff9e9,jade=0x376857,blue=0x214360,clay=0xba6333
export const dishes=['Shrimp dumplings','Scallion noodles','Pork buns']
export type Dish=0|1|2

export function vapor(k:RoomKit,x:number,y:number,z:number,size=1,parent:T.Object3D=k.static){
  const m=k.own(new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{clock:{value:0}},
    vertexShader:`varying vec2 tex;
    void main(){
      tex=uv;
      vec4 base=modelViewMatrix*vec4(0.,0.,0.,1.);
      base.xy+=position.xy;
      gl_Position=projectionMatrix*base;
    }`,
    fragmentShader:`varying vec2 tex;
    uniform float clock;
    void main(){
      float y=tex.y;
      float x=(tex.x-.5)*2.;
      float t=clock*.97;
      float s=0.;
      for(int i=0;i<4;i++){
        float f=float(i);
        float a=fract(t*(.33+.044*f)+f*.295);
        float wave=.25*sin(6.3*a-f+y*3.9)+.098*sin(12.*y-t*2.+3.1*f);
        vec2 offset=vec2((x-wave)/(.137+.37*a),(y-a)/(.176+.072*a));
        s+=exp(-dot(offset,offset))*(1.-a)*.214;
      }
      gl_FragColor=vec4(.89,.86,.79,s*smoothstep(0.,.12,y)*(1.-smoothstep(.7,1.,y)));
    }`
  }))
  const geo=k.own(new T.PlaneGeometry(.453*size,.517*size))
  const sprite=new T.Mesh(geo,m)
  sprite.position.set(x,y+.237*size,z)
  parent.add(sprite)
  const offset=k.entropy()*7.68
  k.animation.push(t=>m.uniforms.clock.value=t+offset)
  return sprite
}

function stripe(p:Form,x:number,y:number,z:number,r:number,d:number,color:number,n=32){
  p.line(n,u=>[x+r*Math.cos(tau*u),y,z+r*Math.sin(tau*u)],d,color,5)
}
export function riceBowl(p:Form,x:number,y:number,z:number,r=.085,paint=blue){
  const s=r/.085
  revolved(p,x,y,z,[[.002,.001],[.036,.001],[.036,.009],[.049,.012],[.063,.019],[.079,.042],[.085,.072],[.082,.074],[.08,.071],[.076,.045],[.061,.026],[.04,.017],[.001,.017]].map(([r,h])=>[r*s,h*s]),pearl,30)
  stripe(p,x,y+.067*s,z,r*.988,.0026*s,paint)
  stripe(p,x,y+.058*s,z,r*.977,.0013*s,paint)
  stripe(p,x,y+.01*s,z,r*.439,.0018*s,paint)
}
export function tea(p:Form,x:number,y:number,z:number){
  revolved(p,x,y,z,[[0,.002],[.026,.002],[.028,.006],[.029,.011],[.038,.058],[.035,.059],[.032,.045],[.029,.031],[0,.006]],pearl,18)
  stripe(p,x,y+.05,z,.037,.0018,jade,20)
  revolved(p,x,y+.043,z,[[.033,.001],[0,.002]],0xa76623,18)
}
export function pot(p:Form,x:number,y:number,z:number,yaw=0){
  revolved(p,x,y,z,[[0,0],[.052,0],[.052,.009],[.078,.023],[.084,.047],[.079,.088],[.05,.117],[.051,.121],[.044,.124],[.042,.13],[.01,.142],[.014,.152],[.011,.159],[0,.161]],pearl,30)
  for(const [r,h] of [[.076,.022],[.08,.085],[.052,.121],[.034,.134]])stripe(p,x,y+h,z,r,.002,blue)
  for(let i=0;i<13;i++){
    const u=tau*i/13
    p.oval([x+.083*Math.sin(u),y+.055,z+.083*Math.cos(u)],[.008,.016,.003],blue,[0,u,.45],false)
  }
  const pt=(a:number,h:number,d=0):V=>[x+Math.cos(yaw)*a+Math.sin(yaw)*d,y+h,z-Math.sin(yaw)*a+Math.cos(yaw)*d]
  p.line(14,u=>pt(-.062-Math.sin(u*pi)*.061,.069+Math.cos(u*pi)*.04),.009,pearl,8)
  p.path([pt(.058,.036),pt(.092,.054),pt(.11,.098),pt(.132,.132)],.021,pearl,12,.012)
  p.rod(pt(.132,.132),pt(.1325,.133),.009,0x362413,12)
}
export function condiments(k:RoomKit,x:number,y:number,z:number,yaw=0){
  const p=k.porcelain,c=k.carpentry
  const pt=(a:number,b:number):V=>[x+Math.cos(yaw)*a+Math.sin(yaw)*b,y,z-Math.sin(yaw)*a+Math.cos(yaw)*b]
  c.box([x,y+.005,z],[.246,.012,.104],0x633425,[0,yaw,0])
  const [u,,v]=pt(-.061,.002)
  revolved(p,u,y+.011,v,[[.043,.001],[.044,.048],[.036,.084],[.024,.095],[.024,.106]],0x331a14,18)
  p.rod([u,y+.116,v],[u,y+.132,v],.027,0xc0321d,18,.023)
  p.box([u,y+.136,v],[.082,.014,.023],0xca3b24,[0,yaw,0])
  const [a,,b]=pt(.058,-.007)
  revolved(p,a,y+.011,b,[[.033,.001],[.043,.023],[.044,.06],[.043,.064],[.039,.065],[.039,.031],[0,.028]],pearl,24)
  stripe(p,a,y+.062,b,.044,.0026,blue)
  p.rod([a,y+.046,b],[a,y+.065,b],.038,0xb82d13,18)
  p.rod([a,y+.052,b],[a+.042,y+.15,b+.019],.004,pearl,7)
}
export function setting(k:RoomKit,x:number,y:number,z:number,angle:number,r=.535,soup=false){
  const p=k.porcelain,wood=k.carpentry
  const pt=(u:number,v:number,h=0):V=>[x+(v+r-.184)*Math.sin(angle)+Math.cos(angle)*u,y+h,z+(v+r-.184)*Math.cos(angle)-Math.sin(angle)*u]
  const [bx,,bz]=pt(0,0)
  k.shade(pt(0,0,.0025),.312,.29,.49)
  riceBowl(p,bx,y+.002,bz,.078)
  if(soup)p.rod(pt(0,0,.047),pt(0,0,.055),.073,0x9a5b23,26)
  const [tx,,tz]=pt(-.165,-.021)
  tea(p,tx,y,tz)
  wood.box(pt(.143,-.018,.003),[.088,.006,.195],0xd7c6a6,[0,angle+.027,0])
  p.box(pt(.126,-.069,.011),[.058,.011,.021],0xe7e7cb,[0,angle,0])
  for(const i of [-1,1])wood.rod(pt(.139+i*.013,.109,.009),pt(.118+i*.006,-.128,.02),.0038,0x7b4223,7,.0023)
}
function bun(f:Form,x:number,y:number,z:number,size:number,index:number,prawn=false){
  const r=size,twist=index*1.28
  f.grid(36,10,(u,v)=>{
    const a=u*tau+twist+.44*v
    const pleat=Math.cos(u*tau*9+v*.72)
    const wide=Math.max(.002,(.139+Math.sin(Math.PI*(.223+.777*v))**.755)*(.845+.107*pleat*v))
    const height=prawn?.762:1.21
    return [x+Math.cos(a)*r*wide,y+(v*height+v**3*(.089*pleat+.035*Math.sin(5*a)))*r,z+Math.sin(a)*r*wide]
  },prawn?0xf2d9b1:0xfff3dc)
  if(prawn)f.oval([x,y+.662*r,z],[r*.42,r*.174,r*.32],0xd7845f,[0,twist,0],false)
  f.oval([x,y+r*(prawn?.783:1.191),z],[r*.22,r*.071,r*.16],prawn?0xd15e28:0xe1b784,undefined,false)
}

export function basket(p:Form,x:number,y:number,z:number,r=.149){
  revolved(p,x,y,z,[[0,.006],[r-.004,.006],[r,.01],[r,.079],[r-.006,.08],[r-.01,.077],[r-.011,.017],[0,.017]],0xd1a461,48)
  for(const h of [.015,.026,.073,.08])stripe(p,x,y+h,z,r,.0021,h===.073?0xb98549:0xe4bf77,48)
  for(let i=0;i<7;i++){
    const a=i*tau/7
    p.box([x+Math.sin(a)*r,y+.05,z+Math.cos(a)*r],[.014,.036,.002],0x92602e,[0,a,0])
  }
}
export function cookedDish(k:RoomKit,dish:Dish,at:V,hot=true){
  const meal=new T.Group(),f=new Form(),p=new Form()
  k.static.add(meal)
  meal.position.set(...at)
  if(dish===1){
    riceBowl(p,0,0,0,.139,clay)
    revolved(f,0,.09,0,[[.126,.003],[.108,.012],[.005,.018]],0xa55825,32)
    for(let i=0;i<42;i++){
      const r=.022+.086*(i%17)/16,shift=Math.sin(10*i)*.049
      f.line(38,u=>{
        const a=u*6.8+i*.177
        return [r*Math.cos(a)+shift*.36,.113+.007*Math.sin(a*4+i)+i*.00034,r*.82*Math.sin(a)+.023*Math.sin(u*6.+i*2)]
      },.0035,i%4?0xf3c983:0xe3aa62,5)
    }
    for(let i=0;i<47;i++){
      const a=i*.865,r=.024+.063*Math.sin(i*39.4)
      const u=r*Math.cos(a),v=r*Math.sin(a),h=.128+.005*Math.sin(a*2)
      if(i%5===0)f.oval([u,h,v],[.008,.005,.012],0xcc4021,[.5,a,-a],false)
      else{
        const tone=i%3?0x49883d:0x9db954
        f.rod([u,h-.003,v],[u+.004,h+.004,v+.002],.006,tone,8)
        f.rod([u+.004,h+.004,v+.002],[u+.0044,h+.0045,v+.002],.0037,0x335329,8)
      }
    }
  }else{
    basket(f,0,0,0)
    p.rod([0,.017,0],[0,.018,0],.136,0xe9dbb8,36)
    const n=dish===0?7:3
    for(let i=0;i<n;i++){
      const theta=tau*i/(dish===0?n-1:n)+.23
      const r=i===6?0:dish===0?.085:.066
      bun(f,r*Math.cos(theta),.019+(dish===0?.028:.017),r*Math.sin(theta),dish===0?.043:.057,i,dish===0)
    }
  }
  k.mesh(f,k.bare,meal)
  k.mesh(p,k.porcelainPaint,meal)
  if(hot)vapor(k,0,.112,0,.863,meal)
  k.shade([0,.004,0],.447,.447,.77,meal)
  return meal
}
