import {polishBottle} from './hand-rest'
import {bottleNames,polish as painted} from './sisters'
import {piano} from './piano'
import {housecat} from './housecat'
import * as T from 'three'
import {RoomKit,cup,quarter,revolved,pi} from './room-kit'
import {Form,tau} from './workshop'
import {type V} from './geometry'
import {person} from './people'
import {day,player} from './world'

export function tableTop(k:RoomKit,x:number,y:number,z:number,rich=false){
  k.prop('board',[x+.226,y,z-.101],.12,.86)
  k.prop('pastry',[x+.22,y+.0324,z-.097],.33,.87)
  cup(k,x-.151,y,z+.184,rich?0xb99561:0x315668,-.72)
  k.prop('lemon',[x+.388,y,z+.108],0,.86)
  k.prop('plant',[x+.48,y,z-.257],1.32,1.18)
}
export function laptop(k:RoomKit,x:number,y:number,z:number){
  const stack=new T.Group()
  stack.position.set(x,y,z)
  stack.rotation.y=-.28
  k.static.add(stack)
  const d=k.world.lead
  const alu=k.finish(0x7b8081,undefined,[1,1],.34)
  k.box([0,.008,0],[.354,.014,.243],alu,.006,0,stack)
  k.box([0,.018,-.031],[.321,.003,.139],0x454749,.001,0,stack)
  k.box([0,.016,.077],[.136,.002,.069],0x66696b,.001,0,stack)
  const keys=new Form()
  for(let j=0;j<6;j++){
    const n=j===0?12:15
    for(let i=0;i<n;i++){
      const wid=.31/n
      const a=(i-(n-1)/2)*wid
      if(j===5&&i>4&&i<10)continue
      keys.box([a,.02,-.085+j*.022],[wid*.88,.004,.017],0x191c1f)
    }
  }
  keys.box([0,.02,.025],[.099,.004,.017],0x1c1e21)
  k.mesh(keys,k.bare,stack)
  const lid=new T.Group()
  stack.add(lid);lid.position.set(0,.016,-.119)
  lid.rotation.x=-.29
  k.box([0,.11,0],[.355,.222,.01],0x242629,.007,0,lid)
  k.decal([0,.111,.0055],.338,.203,c=>{
    c.fillStyle='#161e28'
    c.fillRect(0,0,768,480)
    c.fillStyle='#d5e6ed'
    c.font='bold 25px Arial'
    c.fillText(d===2?'BOX OFFICE   /   Sunday release':person(d).name+'     /     Notes',36,53)
    c.fillStyle='#73878c';c.fillRect(36,77,696,1)
    c.font='bold 47px Georgia'
    c.fillStyle='#fbda8d'
    c.fillText(d===2?'Our first customer':person(d).skills[0],35,184)
    c.font='24px Arial';c.fillStyle='#d2dedc'
    c.fillText(d===2?'01   /   Half Step at 7 pm':person(d).desire,37,241,645)
    c.fillStyle='#437065'
    for(let j=0;j<16;j++)c.fillRect(39+41*j,408,32,-15-k.entropy()*92)
  },[0,0,0],lid,768,480,true)
  k.shade([x,y+.001,z],.59,.48,.79,undefined,-.28)
  k.mark('desk',[x,y+.207,z-.072],d===2?'Pitch deck':'Work notes',['practice','lead','job0'],[x-.032,y+.47,z+.524])
}

function polish(k:RoomKit,x:number,y:number,z:number) {
  const row=new T.Group()
  row.position.set(x,y,z)
  k.static.add(row)
  const fill=(ink:number,a:number,b:number,angle:number)=>{
    const q=polishBottle(row,ink,a,b,angle)
    q.traverse(o=>{
      if(o instanceof T.Mesh){
        k.own(o.geometry)
        k.own(o.material)
        if(o.material.map)k.own(o.material.map)
      }
    })
    return q
  }
  for(const [tone,a,b,yaw]of [[0,.07,-.094,-.32],[6,.047,-.055,-.129],[3,.078,-.019,-.775]]){
    fill(tone,a,b,yaw-quarter)
    k.shade([x+a,y+.001,z+b],.092,.084,.79)
  }
  k.shade([x,y+.001,z+.038],.112,.102,.86)
  const jars=new Map<number,T.Group>()
  const before=k.arrange
  k.arrange=w=>{
    before?.(w)
    const code=w.flags.dee
    const ink=code?painted(code).at(-1)!.ink:1
    if(!jars.has(ink))jars.set(ink,fill(ink,0,.038,-quarter+.203))
    for(const [key,jar]of jars)jar.visible=key===ink
  }
  k.arrange(k.world)
  k.exhibit('polish',[x,y+.049,z+.001],'Polish on the windowsill',[x-.233,y+.119,z+.093],{
    label:'Birthday colors',
    text:w=>{
      if(!w.flags.dee)return 'Four bottles on the only part of the sill that gets any sun. The coral one is half empty. Dee said to save it for her birthday.'
      const shade=bottleNames[painted(w.flags.dee).at(-1)!.ink]
      return 'Dee left the '+shade+' bottle right here. There’s a little ring of it on the paintwork. “Just put the bottle back over the spot,” she said.'
    },
    select:(_,a)=>a.id==='routine'
  })
  k.hot.get('polish')!.ids.push('routine')
}

function dining(k:RoomKit){
  const rich=k.kind==='suite'
  const id=k.world.lead
  const x=1.788,z=-.61,y=.783
  k.prop('table',[x,0,z],0,[.817,y/.791,.764],.59)
  k.block(x,z,1.665,.87)
  const runner=k.finish(0xe2ded5,'rug',[1.27,1.8],.91)
  k.box([x+.357,y+.003,z],[.432,.005,.896],runner,.001)
  const down=k.box([x+.357,y-.083,z+.449],[.433,.176,.008],runner,.002)
  down.rotation.x=-.024
  for(const [dx,dz,rot] of [[.297,-.749,0],[-.383,-.804,.056],[.472,.718,pi],[-.5,.802,pi-.32]]){
    const chair=rich?'chair':dz>0&&dx<0?'stool':'chair'
    k.prop(chair,[x+dx,0,z+dz],rot,1,.61)
    k.block(x+dx,z+dz,.41,.495,rot)
  }
  laptop(k,x-.457,y+.003,z+.012)
  tableTop(k,x+.064,y+.007,z,rich)
  k.prop('lamp',[x,k.ceiling-.957,z],0,1,0)
  const light=new T.PointLight(0xffc879,1.14,2.03)
  light.position.set(x,k.ceiling-1,z)
  k.static.add(light)
  if(id===2){
    polish(k,k.halfWidth-.221,.809,1.193)
  }
}

export function duvet(k:RoomKit,x:number,z:number,w:number,d:number,tint=0xf2e8d9){
  const sheeting=k.finish(0xedefe6,undefined,[1,1],.88)
  const covered=k.finish(tint,'twill',[2.3,2.4],1)
  const surface=new Form()
  const seam=new Form()
  const width=w*.5,depth=d*.5
  const warp=(u:number,v:number):V=>{
    const sx=(u-.5)*(w+.46),t=(v-.5)*(d-.02)-.325
    const drop=Math.max(0,Math.abs(sx)-width)
    const edge=Math.max(0,-t-depth)
    const wrinkle=Math.pow(Math.max(0,Math.sin(15*sx+4*Math.sin(2*t)+3*t)),3)
    const fold=.028*Math.sin(6*sx-2*t)+.032*wrinkle+.016*Math.cos(18*t+5*Math.sin(sx*3))
    const delta=Math.sin(24*t+Math.cos(5*t))*.029
    return [x+Math.sign(sx)*Math.min(Math.abs(sx),width+.035+delta),.587+fold-Math.max(drop,edge),z+Math.max(t,-depth-.044)+.018*Math.sin(3*sx)+.016*v*Math.sin(6*sx)]
  }
  surface.grid(78,72,warp,0xffffff,(u,v)=>[u,1-v])
  for(let j=0;j<2;j++)seam.line(64,u=>warp(u,1-.017*j),.004,0x8a8884)
  k.mesh(surface,covered)
  k.mesh(seam)
  k.box([x,.41,z],[w,.225,d],sheeting,.087)
  for(const s of [-1,1])k.box([x+s*w*.227,.604,z+depth-.309],[w*.44,.23,.49],sheeting,.103,s*.049).rotation.x=-.23
}

function sleeping(k:RoomKit){
  const x=1.628,z=2.548,w=1.55,d=1.89
  const f=k.carpentry
  const timber=k.finish(0xbda686,'oak',[1.37,.46])
  k.box([x,.25,z],[w+.071,.183,d+.005],timber,.03)
  k.box([x,.557,z+d/2],[w+.102,1.002,.096],timber,.032)
  for(const a of [-1,1])for(const b of [-1,1])f.box([x+a*w*.463,.112,z+b*d*.442],[.094,.216,.094],0x69523d)
  duvet(k,x,z,w,d)
  k.block(x,z,w+.192,d+.033)
  k.shade([x,.002,z],w*1.67,2.97,.85)
  k.mark('bed',[x-.41,.83,z],'Bed',['sleep','eight','rest'],[.14,1.204,z-.158])
  const s=.423
  k.box([s,.312,3.226],[.556,.579,.482],timber,.018)
  k.prop('alarm',[s,.61,3.128],pi,1)
  k.prop('books',[s+.128,.603,3.29],pi-.13,.73)
  k.block(s,3.21,.567,.52)
  k.prop('cushion',[2.029,.599,2.727],pi, .89,.31)
  if(k.kind==='kitchen'){
    const drape=k.finish(0xede2ce,undefined,[1,1],.85)
    const f=new Form()
    f.grid(70,24,(u,v)=>[.827+1.98*u,.185+2.252*v,1.672+Math.sin(102*u+.72*v)*.042],0xffffff)
    // Folded divider leaves a path beside the bed.
    const curtain=k.mesh(f,drape)
    curtain.scale.x=.28
    curtain.position.x=2.053
    k.hardware.rod([.632,2.458,1.66],[3.176,2.458,1.66],.016,0x7f6b4e)
    k.block(2.56,1.67,.529,.08)
  }
}

export function playerDeck(k:RoomKit,x:number,y:number,z:number,angle:number) {
  const turntable=new T.Group()
  turntable.position.set(x,y,z)
  turntable.rotation.y=angle
  k.static.add(turntable)
  const wood=k.finish(0x977658,'oak',[.52,.4])
  k.box([0,.041,0],[.485,.079,.381],wood,.012,0,turntable)
  k.box([0,.086,0],[.473,.014,.366],0x23282a,.007,0,turntable)
  const turn=new Form(),m=new Form()
  revolved(m,-.041,.089,0,[[.168,0],[.168,.014],[.153,.026],[0,.026]],0x9fa9ac,72)
  revolved(turn,0,0,0,[[.15,0],[.152,.005],[.15,.006],[0,.006]],0x171d20,80)
  for(let i=0;i<20;i++){
    const r=.062+i*.00437
    revolved(turn,0,0,0,[[r,.006],[r+.001,.0065],[r+.002,.006]],0x35343b,72)
  }
  m.rod([-.041,.11,0],[-.041,.137,0],.004,0xb0b5b2,14)
  m.rod([.178,.088,-.123],[.178,.162,-.123],.024,0xa8a297,24)
  const arm=new Form()
  arm.path([[0,.0,-.044],[0,0,0],[-.021,0,.135],[-.029,-.013,.213]],.005,0xd4d9de,9)
  arm.box([-.035,-.018,.222],[.022,.019,.048],0x292527,[0,-.18,0])
  arm.box([-.039,-.03,.24],[.016,.012,.015],0xc28d49)
  const pickup=k.mesh(arm,k.detail,turntable)
  pickup.position.set(.178,.165,-.123)
  k.mesh(m,k.detail,turntable)
  const lp=k.mesh(turn,k.porcelainPaint,turntable)
  lp.position.set(-.041,.116,0)
  k.decal([0,.008,0],.099,.099,c=>{
    c.fillStyle='#e5a34d'
    c.beginPath();c.arc(256,256,248,0,tau);c.fill()
    c.fillStyle='#352e2a';c.textAlign='center';c.font='bold italic 88px Georgia';c.fillText('Sunday',256,191)
    c.font='bold 31px sans-serif';c.fillText('SIDE A',256,349)
    c.font='24px sans-serif';c.fillText('STEREO    /    33 ⅓',256,396)
  },[-quarter,0,0],lp)
  for(const d of [-1,1]){
    k.box([.186,.11,.131+.022*d],[.042,.026,.029],d===1?0xa74132:0xc1bcb5,.003,0,turntable)
  }
  k.animation.push((t,w)=>{
    const playing=player(w).marks.playing>w.now
    if(playing)lp.rotation.y=-t*3.491
    pickup.rotation.y+=(playing?-.502-pickup.rotation.y:-pickup.rotation.y)*.13
  })
  k.mark('music',[x,y+.16,z],'Turntable',['needle','silence'],[x+.402*Math.sin(angle),y+.44,z+.402*Math.cos(angle)])
}

function parlor(k:RoomKit){
  const left=-k.halfWidth
  const id=k.world.lead
  const f=k.carpentry
  const x=left+.438
  if(id===24||id===28){
    piano(k,left+.616,1.513,quarter,false)
    k.start={x:-.052,y:1.436,z:2.143,tilt:-.16,yaw:1.154}
  }else{
  k.prop('couch',[x,0,1.487],quarter,1.03,.74)
  k.block(x,1.487,.812,1.846)
  k.prop('cushion',[x+.069,.354,1.999],quarter,.74,.12)
  k.mark('seat',[x+.163,.693,1.456],'Sofa',['rest','routine','sleep'],[-1.299,1.032,1.367])
  }
  const y=.592,z=-.481
  k.prop('cabinet',[left+.298,0,z],quarter,[.759,.87,1],.65)
  k.block(left+.299,z,.52,1.851)
  k.prop('books',[left+.257,y,z+.438],quarter,.971)
  k.prop('plant',[left+.208,y,z-.671],quarter,1.54)
  playerDeck(k,left+.275,y,z-.076,quarter)
  for(const corner of [-.407,.689]){
    const a=z+corner
    k.box([x-.178,y+.124,a],[.202,.248,.145],0x3f3127,.008)
    f.box([x-.072,y+.123,a],[.012,.233,.131],0x222226)
    for(const r of [.082,.179])k.porcelain.oval([x-.06,y+r,a],[.014,r===.082?.051:.031,r===.082?.051:.031],0x111017)
  }
  k.box([left+.037,1.546,-.608],[.045,.837,1.273],0x523c2c,.004)
  k.decal([left+.063,1.546,-.608],1.22,.795,c=>{
    c.fillStyle='#e3d7bf';c.fillRect(0,0,768,512)
    const ink=['#a14d32','#0e3b45','#956d4c'][id%3]
    c.fillStyle=ink
    c.fillRect(20,20,728,472)
    c.fillStyle='#f4deae'
    c.beginPath();c.arc(562,239,146,0,tau);c.fill()
    c.fillStyle='#172530';c.fillRect(20,334,728,158)
    for(let j=0;j<15;j++){
      const height=k.entropy()*132+12
      c.fillRect(33+j*47,346-height,38,height)
    }
    c.fillStyle='#eae4cf';c.font='italic 100px Georgia'
    c.fillText('Fillmore',54,121)
    c.font='bold 24px Arial';c.fillText('S U N D A Y   /   C O N C E R T   S E R I E S',55,459)
  },[0,quarter,0],k.static,768,512)
  k.prop('fern',[left+.43,0,2.92],0,1.14,.73)
  k.block(left+.43,2.92,.481,.476)
  k.box([-1.731,.286,3.265],[.66,.529,.518],0x654d38,.011)
  k.block(-1.731,3.265,.679,.513)
  k.prop('case',[-1.697,.55,3.28],pi-.069,.81)
  k.mark('case',[-1.699,.89,3.18],person(id).item,['item','debt','odd'],[-1.607,1.33,2.357])
  const rug=k.finish(0xa99473,'shabby',[1.2,1.26],.98)
  k.box([-.914,.003,1.321],[1.945,.013,2.73],rug,.004)
}
export function installLiving(k:RoomKit){
  dining(k)
  sleeping(k)
  parlor(k)
  const coat=k.world.lead===2
  if(coat)housecat(k)
}
