import * as T from 'three'
import {port} from './zebra'
import {Form,tau} from './workshop'
import type {V} from './geometry'

const hullWhite=0xe5e1cf,black=0x20272c,red=0xc3412d,navy=0x163453,glacier=0x23789a,glass=0x192c39,walk=0x96938b

function wharf(){
  const f=new Form()
  const post=(x:number,z:number,height:number,paint=black)=>{
    const p=(h:number):V=>[x,h,z]
    f.rod(p(-1.77),p(height),.344,paint,12,.337)
    f.rod(p(-.27),p(.604),.349,0x48493b,12)
    f.rod(p(height-.68),p(height),.356,0xdfdfd5,12)
    f.rod(p(height),p(height+.23),.355,0xcfcac2,12,.055)
    for(const h of [.705,1.238,height-1.15])f.rod(p(h),p(h+.104),.378,black,12)
  }
  for(const [lat,len] of [[-59,36],[-22.7,23],[14.2,26],[30.7,27]]){
    const end=36+len
    f.box([36+len*.5,1.011,lat],[len,1.164,3.588],walk)
    f.box([36+len*.5,1.565,lat],[len+.2,.13,3.752],0xe0d7c7)
    for(const sign of [-1,1]){
      const z=lat+1.625*sign
      f.rod([36,2.786,z],[end,2.786,z],.058,black)
      f.rod([36,2.078,z],[end,2.078,z],.041,black)
      for(let k=0;k<len;k+=.52){
        const a=k+36
        f.rod([a,1.572,z],[a,2.791,z],.028,black,5)
      }
      for(let k=0;k<4;k++){
        const x=end-len*k/4
        post(x,z+.422*sign,k===0?7.733:4.64)
      }
    }
    const z=lat-1.27
    f.box([46,4.6,lat],[19,.299,4.981],0x405355)
    f.box([46,4.31,lat],[19,.328,4.277],0xbab0a1)
    for(const s of [-1,1])for(let j=0;j<5;j++){
      const a=38+j*3.682
      f.rod([a,1.423,lat+s*1.37],[a,4.32,lat+s*1.37],.107,0x565755,7)
      f.rod([a,3.37,lat+s*1.37],[a-.946,4.374,lat+s*1.37],.058,0x565755,6)
    }
    f.box([57.527,5.832,z],[.15,1.657,1.668],navy)
  }
  for(const z of [-9.563,9.23]){
    for(const x of [38.64,52.44]){
      post(x,z,x<40?4.068:3.323,0x705343)
      f.rod([x,1.84,z],[x,2.683,z],.417,black,14)
      for(let j=0;j<6;j++)f.rod([x,1.91+j*.108,z],[x,1.95+j*.108,z],.418,0x8f866e,12)
    }
  }
  for(const [x,z]of [[82,-3],[111,-66],[91,-39]]){
    const a=(h:number):V=>[x,h,z]
    f.rod(a(-.16),a(.56),.84,red,12,.712)
    f.rod(a(.52),a(2.21),.529,red,12,.121)
    f.rod(a(1.25),a(1.73),.381,hullWhite,12,.241)
    f.rod(a(2.11),a(2.66),.113,black)
  }
  return f
}

function catamaran(){
  const f=new Form()
  for(const side of [-1,1]){
    const s=side
    const gunwale=(t:number)=>Math.max(0,t-.739)/.261
    const shape=(t:number,h:number,q:number):V=>{
      const bow=gunwale(t)
      const l=1.028-Math.pow(bow,1.97)*.91
      return [s*3.576+q*1.393*l*(.84+h*.16),-.674+h*(3.35+.755*bow*bow),-16.76+t*34.48+(h-1)*bow*1.654]
    }
    for(const q of [-1,1]){
      for(const [h,top,color]of [[0,.349,0x3c4747],[.349,.619,navy],[.619,.677,glacier],[.677,.735,hullWhite],[.735,.986,navy],[.986,1,black]])
        f.grid(29,1,(u,v)=>shape(u,h+(top-h)*v,q),color)
    }
    for(const t of [0,1])f.grid(1,1,(u,v)=>shape(t,v,u*2-1),black)
    f.grid(22,1,(u,v)=>shape(u,1,v*2-1),navy)
    const p=(t:number,y:number,w:number):V=>[s*w,y,t]
    for(let i=0;i<14;i++){
      const t=-15.718+i*2.083
      f.rod(p(t,2.633,4.855),p(t,3.722,4.855),.036,hullWhite,5)
    }
    for(const h of [3.166,3.724])f.rod(p(-15.774,h,4.849),p(11.51,h,4.849),.041,hullWhite)
    for(let i=0;i<3;i++){
      const [base,start,end,w]=[[2.791,-12.93,10.876,4.347],[5.953,-9.327,9.331,3.862],[8.9,.772,7.93,2.739]][i]
      const top=base+(i===2?2.247:2.664)
      const edge=(t:number,y:number,a=0):V=>p(t,y,w+a)
      f.face(edge(start,base),edge(start,top),edge(end,top),edge(end,base),hullWhite)
      const glassBase=base+(i===2?.731:.927)
      const n=[15,12,5][i]
      for(let j=0;j<n;j++){
        const l=(end-start-.972)/n
        const a=start+.518+j*l,b=a+l-.083
        f.face(edge(a,glassBase,.021),edge(a+.112,top-.237,.021),edge(b+.085,top-.237,.021),edge(b,glassBase,.021),j%3?glass:0x283f4e)
        f.face(edge(a,glassBase+.063,.028),edge(a+.114,glassBase+.372,.028),edge(b,glassBase+.944,.028),edge(b-.19,glassBase+.433,.028),0x355267)
      }
      if(s===1)for(const a of [start,end]){
        f.box([0,(base+top)/2,a],[w*2,top-base,.071],hullWhite)
        f.box([0,glassBase+(top-glassBase)*.45,a+Math.sign(a)*.071],[w*1.876,top-.248-glassBase,.079],glass)
        for(let j=-3;j<=3;j++)f.box([j*w*.244,(top+glassBase)*.5,a+Math.sign(a)*.12],[.084,top-glassBase,.109],hullWhite)
      }
      const len=i===0?26.6:end-start+1.277,z=i===0?-1.755:(start+end)/2
      if(s===1){
        f.box([0,top+.157,z],[2*w+.86,.32,len],hullWhite)
        f.box([0,top+.353,z],[2*w+.88,.061,len],navy)
      }
      if(i<2)f.box([s*(w+.02),base+.455,(start+end)/2],[.08,.163,end-start],i?glacier:navy)
    }
    for(let i=0;i<12;i++){
      const a=-14.03+i*1.913
      f.rod(p(a,8.81,4.176),p(a,9.931,4.176),.035,hullWhite)
    }
    for(const y of [9.38,9.934])f.rod(p(-14.03,y,4.176),p(7.083,y,4.176),.042,hullWhite)
    f.box(p(-7.17,9.657,2.29),[1.127,1.654,2.244],navy)
    f.box(p(-7.293,10.529,2.29),[1.196,.342,2.433],black)
    f.box(p(-7.168,9.798,2.29),[1.184,.277,2.257],glacier)
    for(const z of [-12.993,-3.938,8.115])f.line(15,t=>[s*4.953,3.524+.436*Math.cos(t*tau),z+.436*Math.sin(t*tau)],.099,red,6)
    for(const z of [-4.36,-1.634]){
      f.rod(p(z,8.792,1.079),p(z,9.737,1.079),.116,black)
      f.oval(p(z,9.703,1.079),[.368,.381,.368],hullWhite)
    }
  }
  f.box([0,2.269,-2.921],[9.792,.92,27.862],navy)
  f.box([0,2.664,-2.923],[10.037,.217,27.945],hullWhite)
  f.rod([0,11.346,4.432],[0,15.77,4.431],.122,hullWhite,8,.064)
  for(let j=0;j<3;j++)
    f.box([0,12.221+j*.834,4.431],[2.82-j*.64,.137,.261],hullWhite)
  for(let k=-1;k<=1;k+=2)f.rod([k*1.163,10.919,6.661],[k*1.163,13.812,6.861],.029,black)
  return f
}

// Keep the boat in a turning basin off the northern berth. The longer
// piers south of it project well beyond the edge of the main building.
export function passingBoat(t:number){
  const a=.0418*t-1.145
  return {x:176+95*Math.sin(a),z:-68+64*Math.cos(a),yaw:Math.atan2(95*Math.cos(a),-64*Math.sin(a))}
}

export function ferrySlips(parent:T.Group,paint:T.Material){
  const waterfront=new T.Group()
  waterfront.name='Ferry slips'
  waterfront.position.set(port.cx,0,port.cz)
  waterfront.rotation.y=port.yaw+Math.PI*.5
  const ferry=catamaran().mesh(paint,'East Bay catamaran',false)
  waterfront.add(wharf().mesh(paint,'Floating docks',false),ferry)
  parent.add(waterfront)
  return (t:number,x:number,z:number)=>{
    waterfront.visible=(x-port.cx)**2+(z-port.cz)**2<741**2
    if(!waterfront.visible)return
    const position=passingBoat(t)
    ferry.position.set(position.x,.105+.046*Math.sin(t*1.27),position.z)
    ferry.rotation.set(.006*Math.sin(t*1.57),position.yaw,.017*Math.sin(t*.87),'YXZ')
  }
}
