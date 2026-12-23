import * as T from 'three'
import {texture,type V} from './geometry'
import {Form,between,tau} from './workshop'
import {seeded} from './terrain'
import type {RoomKit} from './room-kit'

// Toast browns only where the bread contacts the pan. Large gaps in the
// crumb and narrow darker bars break up a grain field at three scales.
function toast(k:RoomKit){
  const r=seeded(11117)
  const width=384,height=230
  const map=k.own(texture(c=>{
    const block=c.createImageData(width,height)
    const noise=Array.from({length:127*128},()=>r()-.5)
    const grain=(x:number,y:number)=>{
      const left=Math.floor(x),bottom=Math.floor(y)
      const s=left+127*bottom,u=x-left,v=y-bottom
      return (noise[s]*(1-u)+noise[s+1]*u)*(1-v)+(noise[s+127]*(1-u)+noise[s+128]*u)*v
    }
    const pale=[249,206,128],gold=[200,115,43],burnt=[77,31,11]
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const variation=.23*grain(x/31,y/31)+.32*grain(x/9,y/9)+.37*grain(x/3.6,y/3.6)
      const grill=Math.cos(x*.119+y*.056+variation*.324)
      const t=Math.max(0,Math.min(1,.35+variation+.18*(r()-.5)+.47*Math.max(0,(grill-.865)*7.2)))
      for(let j=0;j<3;j++){
        const v=t<.52?pale[j]+(gold[j]-pale[j])*t/.52:gold[j]+(burnt[j]-gold[j])*(t-.52)/.48
        block.data[(y*width+x)*4+j]=v
      }
      block.data[(y*width+x)*4+3]=255
    }
    c.putImageData(block,0,0)
    for(let j=0;j<1968;j++){
      const a=r()*width,b=r()*height,s=.35+Math.pow(r(),5)*3.9
      c.beginPath()
      c.ellipse(a,b,s,s*(.51+r()*.42),r()*tau,0,tau)
      c.fillStyle=j%4===3?'rgba(255,222,136,.36)':'rgba(75,32,8,.38)'
      c.fill()
    }
  },width,height))
  return k.own(new T.MeshStandardMaterial({map,roughness:.87,side:T.DoubleSide}))
}

export function griddle(k:RoomKit){
  const finish=toast(k)
  return function sandwich(f:Form,piece:T.Group,beef:boolean,r:()=>number){
    const seed=r()*tau
    const edges:V[]=[[-.073,0,-.026],[.073,0,-.026],[.001,0,.063]]
    function profile(u:number):V{
      const a=u*3,i=Math.floor(a),v=a-i
      const A=edges[(i+2)%3],B=edges[i%3],C=edges[(i+1)%3]
      const radius=i%3===2?.164:.094
      const x=between(B,A,radius),y=between(B,C,radius)
      if(v<.198){
        const t=v/.198
        return between(between(x,B,t),between(B,y,t),t)
      }
      const t=(v-.198)/.802
      const p=between(y,between(C,B,(i+1)%3===2?.164:.094),t)
      const bulge=Math.sin(t*Math.PI)
      if(i%3===0)p[2]-=.00074*bulge
      else {
        p[0]+=(i%3===1?1:-1)*.008*bulge
        p[2]+=.008*bulge
      }
      return p
    }
    const top=beef?.044:.023
    const bread=new Form()
    function slice(y:number,h:number,scale:number,surface:boolean){
      const point=(u:number,v:number,m=1):V=>{
        const [a,,b]=profile(u)
        const wave=seed+u*tau
        const rough=.006*Math.sin(19*wave)+.008*Math.cos(47*wave)+.003*Math.cos(57*wave)
        const rim=scale*m*(1+rough+.022*Math.sin(v*Math.PI))
        const wobble=Math.sin(wave*6)*.0012+Math.sin(wave*23+1.53)*.0006
        return [a*rim,y+v*h+wobble*m+.0031*m*m*surfaceOffset(u),b*rim]
      }
      const surfaceOffset=(u:number)=>.42*Math.sin(u*tau*4+seed)+.29*Math.cos(u*tau*3)
      for(const [v,w,m,n,col] of [
        [0,.21,.917,1,0x6c3416],[.21,.69,1,1,0x9a4c1b],[.69,.918,1,.981,0xbc6d2e],[.918,1,.981,.928,0x874217],
      ]){
        for(let j=0;j<3;j++)f.grid(30,1,(u,t)=>point((j+u)/3,v+(w-v)*t,m+(n-m)*t),j?col:0xe7b76e)
      }
      f.grid(90,1,(u,v)=>point(u,0,.917*v),0xb66e37)
      const cap=(u:number,v:number):V=>{
        const p=point(u,1,.928*v)
        p[1]+=.0032*(1-v*v)+.00052*Math.cos(p[0]*318+p[2]*211)
        return p
      }
      if(surface)bread.grid(90,15,cap,0xffffff,(u,v)=>{
        const p=cap(u,v)
        return [.5+p[0]/.165,.661-p[2]/.101]
      })
      else f.grid(90,3,cap,0xeab57c)
    }
    slice(.001,.014,.993,false)
    if(beef){
      for(let j=0;j<22;j++){
        const z=-.019+r()*.049,x=(r()-.5)*(.106-z)
        f.oval([x,.021+j*.00078,z],[.023,.0054,.024],j%3===0?0x8b422d:0xb45a48,[.15,r()*3,.053])
      }
      for(let i=0;i<2;i++)f.rod([(i-.5)*.057,.036,-.007],[(i-.5)*.057,.042,-.007],.032,0xc2371f,22)
      for(let j=0;j<18;j++)f.oval([(r()-.5)*.128,.042,-.024+r()*.029],[.022,.002,.021],j%3?0x596c20:0x99ac43,[.33,r()*2,-.338+r()*.46])
    }else{
      const melt=(u:number,v:number):V=>{
        const [a,,b]=profile(u)
        const wave=u*tau
        const run=Math.max(0,Math.cos(7*wave+seed))**8*(.61+.33*Math.sin(wave*5.))
        const rim=1.019+.028*Math.sin(v*Math.PI)+.017*Math.sin(wave*16)+run*.077
        return [a*rim,.012+.014*v-.011*run*(1-v)+Math.cos(wave*9)*.0019,b*rim]
      }
      f.grid(149,4,melt,0xfda016)
      for(let i=0;i<7;i++){
        const t=((i+(1-seed/tau))/7)%1
        const p=melt(t,.18)
        f.oval(p,[.004,.0029,.0039],0xfb971b)
      }
    }
    slice(top,.016,1,true)
    k.mesh(bread,finish,piece)
  }
}

export function pickle(f:Form,r:()=>number){
  const spear=(u:number,v:number):V=>{
    const z=.138*(v-.5),t=(u-.5)*Math.PI
    const edge=Math.sin(v*Math.PI)**.35
    const width=.0198*edge*(1+.059*Math.cos(41*v))
    return [.088-.013*Math.sin(Math.PI*v)+width*Math.sin(t),.0235+.007*(1-edge)-width*.646*Math.cos(t),z+.0029]
  }
  f.grid(14,52,spear,0x566516)
  for(const [m,col] of [[1,0x79902a],[.85,0xb2b948],[.54,0xe1d977]]){
    f.grid(5,36,(u,v)=>{
      const p=between(spear(0,v),spear(1,v),.5+(u-.5)*m)
      p[1]+=(1-m)*.0026
      return p
    },col)
  }
  for(let j=0;j<21;j++){
    const v=r()*.78+.11
    const p=between(spear(0,v),spear(1,v),j%2?.648:.352)
    p[1]+=.0015
    f.oval(p,[.0014,.001,.003],0xffe7a4,[0,r()-.5,.061],false)
  }
}

export function tableKnife(f:Form){
  const at=(x:number,y:number,z:number):V=>[x-.186-z*.082,y+.009,z+.003]
  f.grid(8,28,(u,v)=>{
    const t=(u-.5)*2
    return at(.0096*t*(.6+.19*Math.cos(v*5.33)+v*.331),.0035*Math.sin(u*Math.PI),-.003+v*.096)
  },0x603019)
  for(const z of [.017,.065])f.oval(at(0,.0034,z),[.0021,.0005,.0021],0xbeb9aa)
  f.grid(6,12,(u,v)=>{
    const w=.017*Math.min(1,Math.sqrt(v*5.5))
    return at(-.0079+w*u,.002*Math.cos(u*2.5),-.103+.103*v)
  },0x959698)
}
