import * as T from 'three'
import {RoomKit,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import {seeded} from './terrain'
import {day,player} from './world'
import type {V} from './geometry'

function shrub(k:RoomKit){
  const f=new Form(),flowers=new Form(),rng=seeded(7211)
  const leaf=(x:number,y:number,z:number,angle:number,len:number,lift:number)=>{
    const dx=Math.cos(angle),dz=Math.sin(angle)
    f.grid(5,2,(u,v)=>{
      const w=Math.sin(pi*u)*len*.242*(2*v-1)
      return [x+u*dx*len+dz*w,y+lift*u+len*.194*Math.sin(pi*u)-.23*Math.abs(w),z+u*dz*len-dx*w]
    },[0x395421,0x567032,0x43632e,0x284423,0x55743c][Math.floor(rng()*5)])
  }
  const bloom=(x:number,y:number,z:number,l:number)=>{
    const dx=(rng()-.45)*.014,dz=(rng()-.69)*.01
    flowers.rod([x,y,z],[x+dx,y-l,z+dz],.00069,0xad4438)
    x+=dx;y-=l;z+=dz
    flowers.oval([x,y+.002,z],[.003,.005,.003],0x4c822e,undefined,false)
    flowers.rod([x,y,z],[x+.002,y-.021,z+.002],.0018,0xaf2141,6,.004)
    for(let j=0;j<5;j++){
      const a=tau*j/5,dx=Math.cos(a),dz=Math.sin(a)
      flowers.grid(5,2,(u,v)=>{
        const radius=.003+.013*u*u,w=.0048*Math.sin(.3+2.79*u)*(v-.5)*2
        return [x+.002+dx*radius+dz*w,y-.017-.016*u+.008*u**4,z+.002+dz*radius-dx*w]
      },j%2?0xdb3051:0xe43c54)
      flowers.oval([x+.002+dx*.0045,y-.027,z+.002+dz*.0045],[.005,.007,.005],j%2?0x923364:0x7f295e,undefined,false)
      const q:V=[x+dx*.005+.004,y-.043-.006*rng(),z+dz*.004+.003]
      flowers.rod([x+.003,y-.029,z],q,.00042,0xb52333,4)
      flowers.oval(q,[.00078,.0012,.00087],0xffd597,undefined,false)
    }
  }
  for(let i=0;i<28;i++){
    const end:V=i===0?[-1.459,1.081,-.423]:[-1.803+(rng()-.5)*.682,.62+rng()*.676,-.716+(rng()-.5)*.562]
    const curve=(t:number):V=>[-1.928+(end[0]+1.928)*t,end[1]*Math.sin(t*1.86)-.053+.094*t,-.847+(end[2]+.847)*t]
    f.path(Array.from({length:12},(_,i)=>curve(i/11)),.006,0x655134,6,.0011)
    for(let j=0;j<11;j++){
      const [x,y,z]=curve(.19+j*.078)
      const a=4.25*i+j*2.391
      for(const s of [0,pi])leaf(x,y,z,a+s,.076*rng()+.031,(rng()-.62)*.067)
      if(j>6&&rng()>.32)bloom(x,y,z,.031+.021*rng())
    }
    const endpoint=curve(1)
    bloom(...endpoint,.037)
  }
  k.mesh(f)
  k.mesh(flowers,k.porcelainPaint)
  k.shade([-1.8,.01,-.823],1.6,1.4,.8)
  k.block(-1.8,-.759,.878,.6)
}

function hummingbird(k:RoomKit){
  const bird=new T.Group()
  k.static.add(bird)
  const f=new Form(),sheen=new Form(),rng=seeded(9116)
  // The narrow end of the thorax points down toward the tail. The bill
  // stays almost horizontal even as the bird pitches to brake.
  const root=new T.Group(),head=new T.Group()
  bird.add(root,head)
  root.position.set(-.013,.014,0)
  head.position.set(-.017,.013,0)
  const profile=(u:number,v:number,offset=0):V=>{
    const r=.0157*Math.sin(pi*(.07+.885*Math.pow(v,.697)))+offset
    const x=v*.04-.001
    const y=-v*.047-.001
    const a=.83*Math.cos(u)
    return [x+.76*a*r,y+.72*a*r,Math.sin(u)*r*.777]
  }
  const coat=[0x364829,0x58784c,0x7f8b6a,0xaba891,0xd3ccbf,0xcabdab,0xb9b195,0x908d75,0x737958,0x46603d,0x455d2b,0x2d4027]
  for(let j=0;j<12;j++)f.grid(6,24,(u,v)=>profile((j+u)*tau/12,v),coat[j])
  for(let i=0;i<661;i++){
    const u=tau*rng(),v=.07+rng()*.838
    const p=profile(u,v,.0007)
    const radius=.00134
    const tone=coat[Math.floor(u*12/tau)]
    f.oval(p,[.00238,radius*.26,radius*.86],i%3===2?tone+0x0a0b06:tone,[0,0,-.861],false)
  }
  for(let i=0;i<135;i++){
    const v=.112+rng()*.592,u=(-.75+1.61*rng())
    sheen.oval(profile(u,v,.00092),[.0036,.00115,.0022],[0x489364,0x477432,0x7d9e41,0x365928][i%4],[0,0,-.839],false)
  }
  for(let i=-4;i<=4;i++){
    f.oval([.042,-.053,.0017*i],[.019-.00054*Math.abs(i),.001,.0023],i%2?0x1d3027:0x252f25,[0,-.064*i,-.94],false)
  }
  for(const s of [-1,1]){
    f.rod([.012,-.026,.003*s],[.019,-.031,.003*s],.00057,0x1e1819)
    for(let i=0;i<3;i++)f.rod([.018,-.031,.003*s],[.022,-.029,.003*s+.0008*(i-1)],.00031,0x26251f)
  }
  k.mesh(f,k.bare,root)
  k.mesh(sheen,k.detail,root)
  const face=new Form(),chin=new Form()
  face.oval([.001,0,0],[.0132,.0129,.0117],0x233a28)
  chin.oval([0,.0059,0],[.0113,.0078,.00982],0x842847)
  chin.oval([-.005,-.006,0],[.0078,.0092,.0097],0x812342,[0,0,.483])
  for(let i=0;i<172;i++){
    const a=(rng()-.5)*2.68,h=.002+rng()*.011
    const r=1-.38*((h-.0057)/.008)**2
    chin.oval([-.005-.0075*r*Math.cos(a)+(h-.007)*.26,-h,.01*r*Math.sin(a)],[.00074,.00164,.0011],[0xb12c51,0xa52e4f,0xc3355f,0x8c223e][i%4],[0,a,.395],false)
  }
  face.rod([-.006,.002,0],[-.04,.003,0],.00191,0x151319,12,.00024)
  face.rod([-.006,.0032,0],[-.036,.0035,0],.00046,0x5f5441,8,.000075)
  for(const s of [-1,1]){
    face.oval([.0026,.002,.011*s],[.0046,.0017,.0017],0xd6e0d1)
    face.oval([-.0043,.0022,.01168*s],[.00228,.00245,.00129],0x100f0a)
    face.oval([-.005,.0032,.01308*s],[.00047,.00056,.0003],0xfffaee,undefined,false)
  }
  k.mesh(face,k.porcelainPaint,head)
  k.mesh(chin,k.detail,head)
  const wing=new Form()
  for(let i=0;i<13;i++){
    const n=i/12,r=(.055-.0022*i)*.5
    wing.oval([r*Math.cos(n*1.09),.001,r*Math.sin(n*1.09)],[r,.0006,.0032],i%2?0x4f5143:0x393d3c,[0,-n*1.09,0],false)
  }
  wing.oval([.011,.002,.005],[.016,.0022,.009],0x324c32)
  const m=k.own(new T.MeshStandardMaterial({transparent:true,roughness:.38,opacity:.58,side:T.DoubleSide,vertexColors:true,depthWrite:false}))
  const echo=k.own(m.clone())
  echo.opacity=.14
  const wings=[-1,1].flatMap(s=>[0,1,2].map(frame=>{
    const part=k.mesh(wing,frame?echo:m,root,false)
    part.position.set(.014,-.006,.006*s)
    part.scale.z=s
    return {part,s,frame}
  }))
  return {bird,move(t:number,hover:number){
    const flap=2*pi*(41.5*t+.614*Math.sin(6.2*t))
    head.rotation.z=-.24*hover+Math.min(.14,.039*Math.sin(t*4.13))+.07
    root.rotation.z=.258*hover+.05*Math.cos(t*5.02)
    for(const {part,s,frame} of wings){
      const stroke=flap-.877*frame
      part.rotation.set(.213*s*Math.cos(stroke),s*(-.26-.48*Math.sin(stroke)),.633+.58*Math.cos(stroke),'YXZ')
    }
  }}
}
export function fuchsia(k:RoomKit){
  shrub(k)
  const {bird,move}=hummingbird(k)
  let visited=-1,last=-1
  k.mark('bird',[-1.366,1.003,-.413],'Look for hummingbirds',['routine'],[-1.446,1.021,-.153])
  k.animation.push((t,w)=>{
    const flag=player(w).marks.routine??-1
    if(flag!==last){visited=t;last=flag}
    const p=flag===day(w.now)?t-visited+1.1:t+4.4
    const phase=p%9.83
    const r=Math.min(1,Math.max(0,Math.abs(phase-2.64)-1.641))
    const kx=1-(1-r)**3
    const hover=1-kx
    const angle=p*6.7
    const eat=hover*Math.max(0,Math.sin(angle))
    bird.visible=phase<6.23
    bird.position.set(-1.377+.323*kx-.027*eat+.007*Math.sin(8.1*p),.988+.147*kx+.009*eat+.007*Math.sin(7.14*p),-.408+.061*Math.sin(p)*kx-.006*eat)
    bird.rotation.y=-.08+.112*Math.sin(1.34*p)+kx*1.81+Math.max(0,Math.sin(3.73*t))*.19
    move(t,hover*.68)
  })
}
