import * as T from 'three'
import {RoomKit,pi,quarter,cup} from './room-kit'
import {door,shell} from './room-shell'
import {laptop,duvet,tableTop,playerDeck} from './living'
import {installKitchen} from './kitchen'
import {mantelpiece} from './pot-shelf'
import {piano} from './piano'
import {skillet} from './eggs'
import {person} from './people'
import {Form,tau} from './workshop'

export function lightOnWire(k:RoomKit,x:number,y:number,z:number,r:number,d=.2){
  k.hardware.rod([x,k.ceiling,z],[x,y+r,z],.005,0x544129,6)
  k.hardware.rod([x,y+.83*r,z],[x,y+1.27*r,z],.042,0xbca36c,16)
  k.lightbulbs.oval([x,y,z],[r,r*.951,r],0xffdfac)
  const f=new Form()
  f.grid(50,15,(u,v)=>{
    const a=u*tau
    const b=v*1.817
    return [x+r*1.025*Math.cos(a)*Math.sin(b),y+r*.965*Math.cos(b),z+r*1.025*Math.sin(a)*Math.sin(b)]
  },0xb08d56)
  k.mesh(f,k.detail)
  if(d){
    const bulb=new T.PointLight(0xffc073,d,3.5)
    bulb.position.set(x,y-r-.021,z)
    k.static.add(bulb)
  }
}

export function abstract(k:RoomKit,x:number,y:number,z:number,w:number,h:number,angle:number,seed:number){
  const dx=Math.sin(angle),dz=Math.cos(angle)
  k.box([x,y,z],[w,h,.035],k.finish(0x78533b,'oak',[.8,1]),.004,angle)
  k.decal([x+.023*dx,y,z+.023*dz],w-.036,h-.036,c=>{
    const inks=['#212629','#26505c','#a85436','#823e2f','#b18859','#748579','#b85741']
    c.fillStyle='#d9cbab';c.fillRect(0,0,768,768)
    c.beginPath();c.rect(24,24,720,720);c.clip()
    c.fillStyle='#c09b70';c.fillRect(24,24,720,720)
    for(let i=0;i<9;i++){
      const cx=156+512*k.entropy(),cy=51+678*k.entropy(),sz=40+230*k.entropy()
      c.fillStyle=i===8?'#e3cf98':inks[(seed+i*3)%inks.length]
      c.globalAlpha=.7+k.entropy()*.29
      c.beginPath()
      c.arc(cx,cy,sz,0,tau*(.41+.55*k.entropy()))
      c.closePath()
      c.fill()
    }
    for(let i=0;i<5000;i++){
      c.fillStyle=k.entropy()>.62?'#130b0616':'#edebdc0f'
      c.fillRect(k.entropy()*768,k.entropy()*768,k.entropy()*23+1,k.entropy()*4+.4)
    }
  },[0,angle,0],k.static,768,768)
}

function sleepWing(k:RoomKit){
  const walnut=k.finish(0x765038,'oak',[2,1])
  const id=k.world.lead
  k.box([-2.781,1.662,2.181],[3.793,3.364,.19],walnut,.018)
  for(let i=0;i<65;i++)k.carpentry.box([-4.56+i*.0565,1.69,2.057],[.033,3.38,.082],i%2?0x634431:0x654933)
  k.block(-2.781,2.181,3.79,.262)
  for(let j=0;j<3;j++)abstract(k,-3.76+j*1.06,1.728,1.962,.879,1.284,pi,id+j)
  k.box([-2.764,.219,4.027],[2.129,.361,2.261],walnut,.04)
  k.box([-2.768,.811,5.162],[3.562,1.531,.141],k.finish(0x6a594c,'cloth',[4,2]),.043)
  duvet(k,-2.764,4.027,2.065,2.206,0xffebcc)
  for(const s of [-1,1]){
    const u=-2.764+s*1.423
    k.box([u,.353,4.713],[.631,.628,.586],walnut,.047)
    lightOnWire(k,u,1.566,4.672,.142,.83)
    k.prop(s<0?'books':'alarm',[u,.668,4.671],pi,1.167)
    k.block(u,4.713,.631,.61)
  }
  k.shade([-2.764,.003,4.02],3.863,3.71,.8)
  k.block(-2.764,4.027,2.12,2.28)
  k.mark('bed',[-1.864,.682,3.791],'Bedroom',['rest','sleep','eight'],[-.817,1.376,3.458])
  k.prop('bush',[-.683,0,2.436],0,1.332)
  k.block(-.683,2.436,.54,.571)
}
function musicLounge(k:RoomKit){
  const id=k.world.lead
  const wood=k.finish(0x7f5638,'oak',[2,.8])
  k.prop('settee',[-3.942,0,-.187],quarter,1.12,.74)
  k.block(-3.926,-.187,.929,3.042)
  k.prop('coffee',[-2.137,.017,-.134],quarter,1.121,.58)
  k.block(-2.137,-.134,1.09,1.713)
  k.mark('sofa',[-3.649,.692,.142],'Lounge',['rest','debt','lead'],[-2.917,1.069,.07])
  k.box([-2.709,.004,-.147],[3.326,.009,3.684],k.finish(0xc4a57d,'rug',[2.94,3.17]),.003)
  cup(k,-1.808,.603,-.286,0xe4cbac,-1.047)
  mantelpiece(k)
  k.prop('books',[-2.142,.599,.318],quarter,.932)
  k.prop('bush',[-2.088,.599,-.657],.136,.531)
  k.prop('cabinet',[-4.311,0,-3.452],quarter,1.034)
  k.block(-4.311,-3.452,.593,2.563)
  playerDeck(k,-4.256,.704,-3.158,quarter)
  k.prop('books',[-4.353,.706,-2.821],quarter,1.12)
  k.prop('bush',[-4.342,.704,-4.251],.884,.738)
  k.prop('case',[-4.269,.703,-3.776],quarter,.651)
  k.mark('case',[-4.173,1.017,-3.673],person(id).item,['item'],[-3.565,1.294,-3.75])
  abstract(k,-4.535,1.884,-3.392,1.939,1.086,quarter,id)
  k.prop('fern',[-4.019,0,-1.922],.741,1.659)
  k.block(-4.019,-1.935,.448,.536)
  k.box([1.614,1.65,5.087],[1.168,3.24,.184],wood,.016)
  for(let i=0;i<35;i++){
    const x=2.186+i*.06
    k.carpentry.box([x,1.699,5.079],[.032,3.397,.115],0x654938)
  }
  if([6,15].includes(id)){
    k.box([2.706,.005,3.029],[3.247,.013,3.057],k.finish(0xddc199,'rug',[2.76,2.734]),.005)
    piano(k,2.488,2.625,-2.57,id===15)
    for(let i=0;i<3;i++)lightOnWire(k,2.838+.412*i,2.537-.24*(i%2),2.579-i*.276,.104+.045*i,i===1?1.15:0)
    k.prop('fern',[4.077,0,4.362],1.54,1.686)
    k.block(4.092,4.369,.456,.349)
  }else{
    const x=2.69,z=2.983
    k.prop('desk',[x,0,z],pi,1.094)
    k.block(x,z,2.18,1.078)
    k.prop('easy',[x,0,z+.917],pi,.94)
    k.block(x,z+.917,.832,1.054)
    k.prop('chair',[x+.346,0,z-1.031],-.24)
    k.block(x+.346,z-1.031,.464,.589,-.24)
    k.prop('plant',[x+.85,.868,z-.23],-1.42,1.66)
    k.prop('books',[x-.79,.864,z-.09],pi)
    k.prop('task',[x-.787,.868,z+.21],.38,.754)
    k.prop('fern',[4.121,0,4.621],.28,2.013)
    k.block(4.09,4.556,.55,.537)
    for(const j of [0,1])abstract(k,2.653+j,1.892,4.932,.734,1.2,pi,id+3*j)
    const a=x+.138,h=.866
    k.decal([a,h,z-.113],.38,.491,c=>{
      c.fillStyle='#f3e9d3';c.fillRect(0,0,512,512);c.fillStyle='#211b16';c.font='bold 41px Georgia';c.fillText(id===3?'Daily crossword':'Monday edition',37,58)
      for(let i=0;i<13;i++)for(let j=0;j<13;j++){
        c.fillStyle='#5b5449';c.fillRect(62+i*29,81+31*j,29,31)
        if((i+2*j+24)%6>0){c.fillStyle='#f7f0d6';c.fillRect(64+i*29,83+31*j,27,29)}
      }
    },[-quarter,0,-.113])
    for(const s of [-1,1]){
      k.carpentry.rod([a+.202,h+.008,z-.186],[a+.321,h+.008,z-.08+s*.039],.005,0xbd6c29,6)
    }
    k.mark('item',[a,h+.032,z-.13],person(id).item,['item'],[x+.117,1.321,z+.007])
    k.hot.delete('case')
  }
  k.prop('bush',[1.482,0,4.554],.31,1.214)
  k.block(1.475,4.517,.552,.616)
}

export function suite(k:RoomKit){
  const id=k.world.lead
  k.halfWidth=4.617
  k.length=5.229
  k.ceiling=3.367
  k.start={x:-.386,y:1.533,z:-.323,yaw:-2.391,tilt:-.145}
  shell(k,'luxury',id===15?0xece0c6:0xe7e2d4,0xd5c7a8,2)
  door(k,.046,0x5a3e2a)
  sleepWing(k)
  musicLounge(k)
  const counter=installKitchen(k)
  const stone=k.finish(0xfff7ea,'stone',[1.346,.659],.39)
  const x=.912,z=-2.513,y=.947
  k.box([x,.474,z],[2.939,.881,.946],k.finish(0x784d38,'oak',[2.41,.84]),.021)
  k.box([x,.916,z],[3.488,.061,1.266],stone,.024)
  k.block(x,z,3.441,1.249)
  for(const s of [-1,1])k.box([x+s*1.715,.451,z],[.054,.903,1.22],stone,.006)
  for(const j of [-1,0,1]){
    k.prop('bar',[x+.833*j,0,z+.848],pi,1)
    k.block(x+.833*j,z+.848,.43,.43)
    lightOnWire(k,x+.824*j,2.313,z,.16,j===0?1.446:0)
  }
  tableTop(k,x+.569,y,z,true)
  laptop(k,x-.837,y,z+.166)
  k.prop('fern',[3.849,0,-4.16],1.19,1.927)
  k.block(3.859,-4.14,.551,.55)
  k.prop('round',[3.531,0,-.575],.17,.778)
  k.block(3.531,-.575,1.001,1.071)
  for(const s of [-1,1]){
    k.prop('chair',[3.55,0,-.547+s*.731],s>0?pi-.166:.023)
    k.block(3.55,-.547+s*.731,.45,.45)
  }
  k.prop('plant',[3.744,.78,-.811],0,1.072)
  k.mark('routine',[3.502,.871,-.41],'Table by the window',['routine'],[2.491,1.16,-.291])
  return skillet(k,counter)
}
