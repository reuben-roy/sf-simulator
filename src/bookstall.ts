import * as T from 'three'
import {Form} from './workshop'
import {RoomKit,pi} from './room-kit'
import {seeded} from './terrain'
import {cover} from './jackets'
import {stock} from './chapbooks'
import type {V} from './geometry'

const walnut=0x623822,oil=0x9d5b31,brass=0xc1995b,white=0xede2c6
const colors=[0x952d28,0xd1c194,0x624955,0x254236,0xc59356,0x38506a,0xe6d0b8,0x5b3731,0x16434b]

export function backlist(f:Form,x:number,y:number,z:number,w:number,seed:number){
  const r=seeded(seed)
  const end=x+w
  let color=0
  while(x<end-.038){
    const thick=Math.min(.022+r()**1.4*.053,end-x-.002)
    const h=.211+r()*.094,depth=.14+r()*.04,d=z+r()*.026
    const a=x+thick*.5
    if(r()>.468)color=Math.floor(r()*colors.length)
    f.box([a,h*.5+y,d],[thick,h,depth],colors[color])
    if(r()>.09){
      f.box([a,y+h*.782,d+depth*.5],[thick*.83,.005,.002],brass)
      f.box([a,y+h*.766,d+depth*.5],[thick*.83,.002,.002],brass)
    }
    f.box([a-.002,y+.128,d+depth*.5],[.006,.067+r()*.056,.003],r()>.31?white:walnut)
    f.box([a,y+.03,d+depth*.5],[thick*.75,.026,.003],r()>.51?white:walnut)
    x+=thick+.0018
  }
}

export function bookstall(k:RoomKit,x:number,z:number){
  const f=k.carpentry,m=k.hardware
  const oak=k.finish(0x895e3e,'oak',[1.66,2.661])
  k.block(x,z,2.69,.557)
  k.box([x,1.067,z-.136],[2.606,2.027,.088],oak,.008)
  for(const a of [-1.266,-.532,.532,1.266]){
    k.box([x+a,1.052,z+.013],[.054,2.064,.394],oak,.004)
    f.box([x+a,1.104,z+.212],[.039,1.962,.037],oil)
  }
  for(const y of [.093,.437,.794,1.113,1.657,2.016]){
    k.box([x,y,z+.012],[2.645,.049,.397],oak,.004)
    f.box([x,y,z+.213],[2.664,.054,.031],walnut)
    for(const side of [-1,1]){
      const a=x+side*.898
      const n=Math.floor(y*7824+side*1143)
      if((y===.794||y===1.113)&&side>0){
        k.prop('books',[a-.195,y+.026,z+.026],-pi*.483,.934)
        k.prop(y===.794?'plant':'kettle',[a+.113,y+.028,z+.054],-.531,.798)
      }else if(y<2)backlist(f,a-.323,y+.025,z+.048,.659,n)
    }
    if(y<2&&y!==1.113)backlist(f,x-.488,y+.025,z+.017,.976,Math.floor(y*83754))
  }
  f.box([x,.063,z],[2.64,.123,.387],walnut)
  f.box([x,2.082,z+.01],[2.777,.076,.529],oil)
  f.box([x,2.126,z+.01],[2.807,.016,.544],walnut)
  m.rod([x-.533,1.633,z+.148],[x+.533,1.633,z+.148],.009,brass,9)
  f.box([x,1.568,z+.109],[1.001,.103,.041],0x1a3836)
  k.decal([x,1.569,z+.132],.979,.102,c=>{
    c.fillStyle='#153932';c.fillRect(0,0,1024,112)
    c.strokeStyle='#e9bc84';c.lineWidth=2.9;c.strokeRect(4,4,1016,104)
    c.fillStyle='#ffd692';c.font='bold 48px Georgia';c.textAlign='center'
    c.fillText('TAKE A BOOK    •    LEAVE A BOOK',512,74,976)
  },[0,0,0],k.static,1024,112)
  const slots=stock(k.world).map((vol,i)=>{
    const xx=x+(i-1)*.31
    const r=new T.Group()
    k.static.add(r)
    r.position.set(xx,1.152,z+.124)
    r.rotation.x=-.178
    const book=new Form()
    book.box([0,.164,0],[.213,.321,.029],white)
    for(const d of [-.017,.017])book.box([0,.164,d],[.223,.33,.004],0x624335)
    book.box([-.109,.164,0],[.009,.331,.038],walnut)
    k.mesh(book,k.bare,r)
    const face=k.decal([0,.164,.02],.222,.329,g=>cover(g,vol),[0,0,0],r,504,756)
    const map=face.material.map!
    const post=(a:number,b:number,d:number):V=>[xx+a,1.156+b,z+.11+d]
    for(const n of [-1,1]){
      m.path([post(.072*n,.005,.078),post(.072*n,-.012,.078),post(.072*n,-.012,-.056),post(.072*n,.165,-.058)],.0065,brass,6)
    }
    return {r,map,serial:vol.serial}
  })
  const origin:V=[x,1.335,z+.131]
  k.mark('exchange',origin,'Browse the paperbacks',['@books'],[x,1.425,z+1.19],6.14)
  k.exhibit('bookclub',[x+1.02,1.395,z+.232],'Friday readings',[x+.806,1.412,z+1.034],{
    label:'A last line for Friday',
    text:w=>w.library?.bag[w.lead]?'Bring your book on Friday. Read until you get to the twist. The room has thirty seconds to guess the last line.':'No cover, no microphone. Bring a story short enough to read before your coffee gets cold.'
  })
  let hover=-1,ui:HTMLElement|undefined,cam:T.Camera|undefined
  const temp=new T.Vector3()
  k.animation.push((_,w)=>{
    for(const [i,s] of slots.entries()){
      const current=stock(w)[i]
      if(current.serial!==s.serial){
        cover((s.map.image as HTMLCanvasElement).getContext('2d')!,current)
        s.map.needsUpdate=true;s.serial=current.serial
      }
      const t=i===hover?1:0
      s.r.position.z+=(z+.124+.096*t-s.r.position.z)*.16
      s.r.position.y+=(1.152+.036*t-s.r.position.y)*.16
      s.r.rotation.x+=(-.178+.096*t-s.r.rotation.x)*.16
      if(!cam||!ui)continue
      const el=ui.children[i] as HTMLElement
      if(!el)continue
      const a=temp.set(-.117,0,.023)
      s.r.localToWorld(a).project(cam)
      const left=a.x*.5+.5,bot=.5-a.y*.5
      const b=temp.set(.117,.33,.023)
      s.r.localToWorld(b).project(cam)
      const top=.5-b.y*.5
      el.style.left=(left*100)+'%'
      el.style.top=(top*100)+'%'
      el.style.width=((.5+b.x*.5-left)*100)+'%'
      el.style.height=((bot-top)*100)+'%'
    }
  })
  return {
    mount(el:HTMLElement,camera:T.Camera){ui=el;cam=camera},
    pull(i:number){hover=i},
    stop(){ui=undefined;cam=undefined;hover=-1},
    layout(width:number,height:number){
      const ratio=width/height
      const size=Math.max(1.148/ratio,height<=466?1.045:.882)
      return {zoom:Math.atan(size*.5/1.063)*360/pi/(ratio<.87?79:61),tilt:-.105}
    }
  }
}

export type Paperbacks=ReturnType<typeof bookstall>
