import * as T from 'three'
import {type V} from './geometry'
import {RoomKit,pi,quarter,cup} from './room-kit'
import {bookstall,crate,flowers,loaves,preserves,priceTag,produceStand,stock} from './goods'
import {seeded} from './terrain'
import {makeFigure} from './figures'
import {guests,type Seat} from './guests'

const wood=0x774729,rail=0x31261d,brass=0xbb9557,iron=0x312f2d
const colors=[0x9a7342,0x6f482c,0x977751,0xa5835a,0xa27240,0x815832]
const shops=[
  ['Sunfog','FLOWERS','#4b251f','#f59d74','✴'],
  ['Early Bird','BREAD & HONEY','#253c46','#f8b34f','E'],
  ['Breakwater','PAPER GOODS','#203530','#afc5a4','B'],
  ['North Bank','PRESERVES','#53271e','#f8c074','N'],
  ['Watch Hill','PRODUCE','#2a4938','#e7c660','W'],
  ['The Bell','COFFEE','#613020','#ead0a2','B'],
  ['Third Light','OLIVE OIL','#3b3b24','#c9d397','T'],
  ['Tideline','BOOKS','#163e50','#ffcb65','T'],
  ['Picnic','SEASONAL FRUIT','#963828','#efc598','P'],
  ['Savory','BAKEHOUSE','#593e2a','#f8e57d','S'],
  ['Fable','FINE TEA','#33354a','#dae3d0','F'],
  ['County Mill','GRAINS','#605c42','#ecd3bf','M'],
]
const swatches=[0xe4c69e,0x7b3731,0xe2d5bf,0x36525b,0xe6c27d,0x687557,0xcbaf7d,0xe3caa5,0x894f32,0xfad59e]
function pennant(k:RoomKit,s:number,z:number,index:number){
  const f=k.carpentry
  const [name,goods,bg,fg,letter]=shops[index]
  const p=(x:number,y:number):V=>[s*x,y,z]
  f.rod(p(5.362,3.498),p(3.851,3.498),.035,iron,7)
  f.oval(p(3.832,3.498),[.059,.059,.059],brass)
  f.line(10,t=>p(5.27-.7*t,3.855-.34*Math.sin(t*quarter)),.026,iron)
  for(const d of [4.128,4.935])f.rod(p(d,3.513),p(d,3.16),.016,brass,5)
  f.box(p(4.53,2.67),[1.144,1.123,.049],0x503725)
  for(const t of [1,-1]){
    k.decal([s*4.53,2.667,z+t*.027],1.107,1.083,g=>{
      g.fillStyle=bg;g.fillRect(0,0,512,512)
      g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(13,13,486,486);g.lineWidth=1;g.strokeRect(26,26,460,460)
      g.textAlign='center';g.fillStyle=fg
      g.beginPath();g.arc(256,165,102,0,pi*2);g.lineWidth=3;g.stroke()
      for(let i=0;i<24;i++){
        const a=i*pi/12
        g.fillRect(256+112*Math.sin(a),165+112*Math.cos(a),4,4)
      }
      g.font='italic bold 158px Georgia';g.fillText(letter,252,214)
      g.fillStyle='#fff2d6';g.font='bold 79px Georgia';g.fillText(name,256,371,431)
      g.fillStyle=fg;g.font='bold 33px Arial';g.fillText(goods.split('').join(' '),256,444,398)
    },[0,t<0?pi:0,0],k.static,512,512)
  }
}

function booth(k:RoomKit,s:number,j:number,i:number){
  const f=k.carpentry,b=k.hardware,r=seeded(2217+i*119)
  const z=j*7.28
  const p=(x:number,y:number,d:number):V=>[s*x,y,z+d]
  const back=i%3===1?0x9a6949:i%3===2?0x526354:0x5d4a39
  const pos=(x:number,y:number,d:number,w:number,h:number,l:number,col:number)=>f.box(p(x,y,d),[w,h,l],col)
  const front=4.342
  const depth=j>0&&s===1?.422:.821
  // Warm pools of light over the counter; lines of jars and stock behind.
  pos(7.609,2.167,0,.233,4.47,7.396,back)
  pos(6.339,4.262,0,2.63,.16,7.4,0xe6c59f)
  pos(6.298,.026,0,3.356,.089,7.4,rail)
  for(const side of [-1,1])pos(6.408,2.197,side*3.46,2.331,4.591,.14,back)
  for(let t=-2;t<=2;t++){
    pos(7.169,1.262,t*1.332,.517,2.614,.085,rail)
    for(let row=0;row<4;row++){
      const h=.459*row+.749,d=t*1.329
      pos(7.191,h,d,.494,.036,1.334,0xad7640)
      for(let a=0;a<8;a++){
        const x=(a+.5)*.154-.616+d
        const h1=r()*.156+.14
        const face=swatches[Math.floor(r()*swatches.length)]
        pos(7.132,h+h1/2,x,.171,h1,.133,face)
        if(i<6){
          pos(7.037,h+h1*.531,x,.018,h1*.492,.113,0xf1dec8)
          pos(7.026,h+h1*.527,x,.008,.023,.072,face)
        }
      }
      if(row===3)k.lightbulbs.box(p(6.941,h-.034,d),[.049,.037,1.221],0xffce88)
    }
  }
  const [name,type,bg,fg]=shops[i]
  if(Math.abs(j)<4){
    const q=j<0?2.577:-2.476
    pennant(k,s,z+q,i)
    k.decal(p(7.366,3.037,0),4.008,.902,g=>{
      g.fillStyle=bg;g.fillRect(0,0,1024,256)
      g.fillStyle='#ffe7b4';g.textAlign='center'
      g.font='italic bold 147px Georgia';g.fillText(name,512,150,899)
      g.fillStyle=fg;g.font='bold 44px Arial';g.fillText(type.split('').join(' '),512,219,776)
    },[0,-quarter*s,0],k.static,1024,256,true)
    for(let t=-2;t<=2;t++){
      const x=4.712,h=2.283,d=t*1.183
      f.rod(p(x,2.969,d),p(x,h,d),.016,iron,5)
      f.rod(p(x,h+.168,d),p(x,h,d),.061,brass,7,.153)
      k.lightbulbs.oval(p(x,h-.027,d),[.086,.068,.086],0xffdd97,undefined,false)
    }
    b.rod(p(4.712,2.965,-2.782),p(4.712,2.965,2.782),.032,iron,6)
    for(const n of [-1,1])f.rod(p(4.712,2.965,n*2.78),p(5.407,3.134,n*2.919),.023,iron,5)
  }
  // Recesses leave a clear public aisle between the end displays.
  const panels=[0x374c38,0x935938,0x344856,0x87533c,0x537267,0xa57653]
  pos(front,.484,0,depth,.922,5.265,panels[i%6])
  pos(front,.946,0,depth+.142,.082,5.476,i%2?0xcda878:0xdbd1bc)
  pos(front,.902,0,depth+.168,.049,5.49,wood)
  pos(front,.093,0,depth+.071,.122,5.362,rail)
  for(let j=-12;j<=12;j++)pos(front-depth*.5,.487,j*.211,.047,.786,.027,i%2?wood:rail)
  k.shade([front*s,.011,z],depth*2.89,7.875,.668)
  k.block(front*s,z,depth+.11,5.39)
  if(i<6&&Math.abs(j)<=3){
    const h=.992
    for(const n of [-1,1]){
      crate(f,s*front,h,z+n*2.297,depth-.02,.69,-2,r)
      for(let j=0;j<3;j++)
        preserves(f,s*(front+.121*j-.12),h+.091,z+n*2.24,r)
    }
    const x=front*s
    switch(i){
      case 0:
        for(let j=-3;j<=3;j++){
          const at=x+.187*Math.sin(j*8)
          flowers(f,at,h,z+j*.543,r,.72+r()*.22,11)
        }
        flowers(f,x+.736,0,z+1.416,r,1.518,17)
        flowers(f,x+.736,0,z+2.147,r,1.378,16)
        k.block(x+.753,z+1.804,.489,1.334)
        priceTag(k,x+.419,h+.088,z+1.123,'Bouquets','$12',quarter)
        break
      case 1:
        for(let c=-2;c<=2;c++){
          const a=z+c*.743
          crate(f,x,h,a,.737,.707,-2,r)
          if(c>=0)loaves(f,x,h+.108,a,r)
          else for(let n=0;n<12;n++)preserves(f,x+.145*(n%3-1),h+.109,a+Math.floor(n/3)*.132-.212,r)
        }
        priceTag(k,x-.399,h+.076,z+.761,'Baguette','$4.75',-quarter)
        break
      case 2:
        for(const n of [-1,1])for(const y of [0,.401]){
          const a=z+n*1.086
          f.box([x,h+y+.013,a],[.537,.029,1.729],0x9a784c)
          bookstall(f,x,h+y+.031,a,r,1.625)
          for(const b of [-.85,.85])f.box([x+.178,h+y+.208,a+b],[.058,.372,.045],wood)
        }
        break
      case 3:
      case 5:
        for(let a=-9;a<=9;a++)for(let b=-1;b<=1;b++){
          const x1=x+b*.161*s
          const y=h+.084*(b+1)
          const zz=z+.181*a
          if(a%3===0&&b===-1)continue
          f.box([x1,(h+y)/2,zz],[.16,y-h+.006,.185],wood)
          preserves(f,x1,y+.004,zz,r,b===-1?0xf5cc8b:0xf1d7b5)
        }
        break
      case 4:produceStand(k,x,z,h,s,0);break
    }
  }
}

function island(k:RoomKit,s:number){
  const f=k.carpentry,b=k.hardware
  const x=s*3.37,z=-.347,r=seeded(56119+s)
  const h=.86
  for(const q of [-.996,.996])for(const n of [-.39,.39]){
    b.rod([x+n,.086,z+q],[x+n,.895,z+q],.031,iron,7)
    f.oval([x+n,.075,z+q],[.023,.069,.067],0x1a1919,undefined,false)
    b.box([x+n,.061,z+q],[.066,.032,.052],0x665e50)
  }
  for(const y of [.27,h]){
    f.box([x,y-.03,z],[.983,.059,2.331],wood)
    for(let j=-5;j<=5;j++)f.box([x+j*.0882,y,z],[.085,.023,2.321],colors[Math.floor(r()*colors.length)])
  }
  k.block(x,z,.987,2.347)
  k.shade([x,.004,z],2.38,4.41,.602)
  for(let j=-2;j<=2;j++){
    crate(f,x,.286,z+j*.46,.77,.429,-1,r)
    for(let i=-3;i<=3;i++)preserves(f,x+.108*i,.437,z+j*.46,r)
  }
  if(s<0){
    produceStand(k,x,z,h+.012,s,1)
  }else{
    for(const j of [-1,0,1]){
      flowers(f,x,.876,z+j*.627,r,1+r()*.379,19)
    }
    priceTag(k,x-.461,.971,z,'Fresh cut','$18',-quarter)
  }
}

export function booths(k:RoomKit){
  for(const s of [-1,1]){
    for(let j=-4;j<=4;j++){
      if(j===0)continue
      const index=j<0?(-j-1)*2+Number(s>0):8+(j-1)*2+Number(s>0)
      booth(k,s,j,index%12)
    }
    island(k,s)
  }
  const stools=[-2,-1,0,1,2].map((j)=>({where:[-3.473,.002,7.237+j*.8] as V,scale:1,yaw:j*.7}))
  stock(k,stools,'bar')
  k.block(-3.472,7.237,.543,3.731)
  for(const [a,b] of [[-3.18,-3.584],[3.029,-9.956],[-4.11,11.054],[4.212,10.933]]){
    k.prop('fern',[a,.012,b],a,.944)
    k.block(a,b,.42,.42)
  }
  for(const [x,z]of [[-4.297,7.446],[4.35,-5.81],[4.289,-6.185]])cup(k,x,.997,z,0xfff4db,z)
  stock(k,[0,1,2,3,4].map(i=>({where:[-4.217,.993,6.322+i*.364],yaw:i*.531,scale:1.12})),'pastry')
  marketCrowd(k)
  k.mark('bakery',[4.125,1.216,-6.917],'Early Bird',['eat'],[2.513,1.502,-5.943],15)
  k.mark('seat',[-3.485,.864,7.237],'Take a stool',['rest','hour'],[-2.41,1.341,6.927],11)
}

function marketCrowd(k:RoomKit){
  const places:Seat[]=[
    {at:[2.845,0,-6.721],yaw:.82,range:7.45},
    {at:[-2.618,0,-9.18],yaw:-1.168,range:7.1},
    {at:[8.991,0,-1.944],yaw:-.717,range:6.53},
    {at:[-2.915,0,11.69],yaw:-2.69,range:6.7}
  ]
  for(const spot of places)spot.footprint=[.269,.266]
  for(const [x,z,yaw,id] of [[5.269,-6.864,-1.316,-3],[-5.36,-7.88,1.449,-6],[-5.27,8.15,1.834,-5],[5.34,8.92,-1.73,-1],[-5.37,-14.537,1.135,-8],[5.28,-15.271,-1.684,-7]]){
    places.push({at:[x,.079,z],yaw,occupant:id,job:'counter'})
  }
  guests(k,places)
  const lanes=[[-.43,1,-11.2,1.253,-2],[1.38,1,-11.73,1.17,-4],[-1.36,-1,-4.94,1.09,-9],[.41,-1,-15.71,1.21,-12],[1.29,1,6.84,1.08,-11],[-1.39,-1,17.22,1.32,-10]]
  for(const [x,dir,z,pace,who]of lanes){
    const body=makeFigure(who)
    const {root}=body
    root.position.set(x,0,z)
    root.rotation.y=dir<0?pi:0
    k.static.add(root)
    k.disposal.push(body.dispose)
    k.setups.push(body.ready)
    k.shade([0,.017,0],1.23,.784,.624,root)
    let phase=x+z,last=-1
    k.animation.push(t=>{
      const dt=last<0?0:Math.min(.084,Math.max(0,t-last))
      last=t
      const p=root.position,eye=k.viewpoint
      const h=(eye.z-p.z)*dir
      const near=Math.max(0,1-Math.max(0,Math.abs(h)-.674)*.382)
      const side=(x-eye.x)<0?-1:1
      const gap=Math.max(0,.936-Math.abs(eye.x-x))
      const edge=x+side*near*gap+.068*Math.sin(t*.586+who)
      const move=!(h>=0&&h<.71&&Math.abs(eye.x-p.x)<.646)
      const dx=T.MathUtils.clamp(edge-p.x,-dt*1.069,dt*1.069)
      const dz=move?pace*dt*dir:0
      p.x+=dx
      p.z+=dz
      if(p.z*dir>28.446)p.z=-28.41*dir
      phase+=Math.hypot(dx,dz)*4.024
      root.rotation.y+=((dir<0?pi:0)+Math.atan2(dx*dir,dt*.992+.0001)*.5-root.rotation.y)*(1-Math.exp(-dt*4.2))
      root.visible=Math.hypot(eye.x-p.x,eye.z-p.z)>.338
      body.step(move?phase:t,move)
    })
  }
}
