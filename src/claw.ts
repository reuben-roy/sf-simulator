import type {World,Act} from './world'

export type SoftToy={type:'rabbit'|'cat'|'bear';name:string;tag:string;x:number;z:number;coat:number;lining:number;tilt:number}
export const toys:SoftToy[]=[
  {name:'Walter',tag:'green bear',type:'bear',x:-.347,z:-.211,coat:0x46977d,lining:0xf1eac4,tilt:.142},
  {name:'Ivy',tag:'black cat',type:'cat',x:-.104,z:-.218,coat:0x453f49,lining:0xffe5bf,tilt:-.192},
  {name:'Sugar',tag:'pink rabbit',type:'rabbit',x:.122,z:-.231,coat:0xee8e9e,lining:0xffefcb,tilt:.072},
  {name:'Clancy',tag:'rust bear',type:'bear',x:.342,z:-.213,coat:0xb5512b,lining:0xf4bc87,tilt:-.143},
  {name:'Mouse',tag:'blue cat',type:'cat',x:-.357,z:.016,coat:0x6b94b5,lining:0xfce4cd,tilt:.041},
  {name:'Hugo',tag:'brown bear',type:'bear',x:-.121,z:-.011,coat:0x9c644d,lining:0xf9d6a9,tilt:.134},
  {name:'Clover',tag:'green rabbit',type:'rabbit',x:.125,z:-.004,coat:0x83ad80,lining:0xffe8c3,tilt:.107},
  {name:'Clementine',tag:'ginger cat',type:'cat',x:.356,z:.012,coat:0xdc6939,lining:0xffe5bb,tilt:-.184},
  {name:'Edith',tag:'grey rabbit',type:'rabbit',x:-.119,z:.228,coat:0x91857c,lining:0xf4c4b3,tilt:.239},
  {name:'Beans',tag:'rabbit with a backwards ear',type:'rabbit',x:.104,z:.204,coat:0xe28b3d,lining:0xfeedd1,tilt:-.185},
  {name:'Fred',tag:'cream bear',type:'bear',x:.339,z:.233,coat:0xe9dbc2,lining:0xc8815e,tilt:-.223},
]
export const chute={x:-.352,z:.226}
export const half=.438,deep=.278
export const limit=(a:number,b:number)=>Math.max(-b,Math.min(b,a))
export const fit=(t:number)=>Math.max(0,Math.min(1,t))
const ease=(t:number)=>fit(t)**2*(3-2*fit(t))
const blend=(a:number,b:number,t:number)=>a+(b-a)*ease(t)
export const serial=(x:number,z:number)=>[x+half,z+deep].map(n=>Math.round(n*1000).toString(36).padStart(2,'0')).join('')
export const prizeName=(i:number)=>toys[i].name+' · '+toys[i].tag
export type Attempt=ReturnType<typeof checkDrop>

// The carriage runs true on its rails. The left linkage closes a fraction
// early and drags the head left. Its throw is the same on every try.
export const pull=(z:number)=>.062+.012*z
export function checkDrop(code:string){
  if(!/^[0-9a-z]{4}$/.test(code))throw Error('Incomplete claw position.')
  const x=parseInt(code.slice(0,2),36)*.001-half,z=parseInt(code.slice(2),36)*.001-deep
  if(Math.abs(x)>half+.00001||Math.abs(z)>deep+.00001)throw Error('Outside the cabinet.')
  const grip=x-pull(z)
  let nearest=0,gap=Infinity
  for(const [j,p] of toys.entries()){
    const d=Math.hypot(grip-p.x,z-p.z)
    if(d<gap){nearest=j;gap=d}
  }
  const p=toys[nearest]
  const dx=p.x-grip,dz=p.z-z
  const correction=Math.abs(dx)>Math.abs(dz)?dx>0?'right':'left':dz>0?'closer':'farther back'
  return {x,z,grip,nearest,gap,correction,index:gap<.049?nearest:-1}
}
export const aimFor=(i:number)=>serial(toys[i].x+pull(toys[i].z),toys[i].z)

export function rig(){
  return {
    x:-.038,z:.111,targetX:-.038,targetZ:.111,vx:0,vz:0,sway:0,wobble:0,time:0,
    dx:0,dz:0,drop:-1,last:null as Attempt|null,code:'',assist:false,angle:0,tries:0,winner:-1,
  }
}
export type Rig=ReturnType<typeof rig>
export function aim(k:Rig,x:number,z:number){
  if(k.drop>=0||k.winner>=0)return
  k.targetX=limit(x,half)
  k.targetZ=limit(z,deep)
}
// The seven-character action header leaves 173 characters in a save step.
// Misses have no individual costs. Keep the latest complete drops and the win.
const historyLimit = 43 * 4
export function release(k:Rig){
  if(k.drop>=0||k.winner>=0)return false
  const code=serial(k.targetX,k.targetZ)
  k.last=checkDrop(code)
  k.code=(k.code+code).slice(-historyLimit)
  k.tries++
  k.drop=0
  k.dx=k.dz=0
  return true
}
export function tickRig(k:Rig,seconds:number){
  if(seconds<=0||!Number.isFinite(seconds))return
  const steps=Math.ceil(seconds*120),dt=seconds/steps
  for(let i=0;i<steps;i++){
    k.time+=dt
    if(k.winner>=0)continue
    if(k.drop<0){
      const scale=.346/Math.max(1,Math.hypot(k.dx,k.dz))
      aim(k,k.targetX+dt*k.dx*scale,k.targetZ+dt*k.dz*scale)
    }
    const old=k.x
    const speed=1-Math.exp(-dt*19.33)
    k.x+=(k.targetX-k.x)*speed;k.z+=(k.targetZ-k.z)*speed
    const accel=((k.x-old)/dt-k.vx)/dt
    k.wobble+=(-41*k.sway-3.37*k.wobble-.32*accel)*dt
    k.sway=limit(k.sway+k.wobble*dt,.279)
    k.vx=(k.x-old)/dt
    if(k.drop<0||!k.last)continue
    k.drop+=dt
    if(k.last.index<0&&k.drop>=2.667){
      k.drop=-1;k.x=k.targetX=k.last.x;k.z=k.targetZ=k.last.z
    }else if(k.drop>=4.895){
      k.winner=k.last.index
      k.drop=-1
    }
  }
}
export function poseAt(k:Rig){
  const t=k.winner>=0?5.1:k.drop,hit=!!k.last&&k.last.index>=0
  const squeeze=ease((t-1.198)/.336)
  const lift=ease((t-1.641)/.941)
  const unload=ease((t-3.607)/.25)
  const held=squeeze*(1-unload)
  const down=ease((t-.249)/.964)*(1-lift)
  const drift=squeeze*(1-(hit?0:lift))
  const carrying=hit?t:-1
  const move=ease((carrying-2.591)/.973)
  const x=k.x+(chute.x-k.x)*move,z=k.z+(chute.z-k.z)*move
  const v=fit((carrying-2.591)/.973)
  const r=fit((t-3.776)/.624)
  const swing=(1-ease(t/.739))*k.sway+.113*Math.sin(2*Math.PI*v)*Math.sin(Math.PI*v)
  const height=.729-.391*down
  const gripX=x-pull(k.z)*drift*(1-move)+swing*.143
  const target=k.last?toys[k.last.nearest]:toys[0]
  const prizeX=blend(target.x,gripX,squeeze)
  const prizeZ=blend(target.z,z,squeeze)
  // A free fall once the fingers open, followed by a small fabric bounce.
  const after=Math.max(0,t-4.4)
  const bounce=.067*Math.abs(Math.sin(after*15.3))*Math.exp(-7*after)
  const prizeY=hit?.391*lift-.981*r*r+bounce:0
  return {t,x,z,swing,gripX,height,held,prizeX,prizeY,prizeZ,move,r,down}
}

export type Mascot={serial:number;first:number;other:number;owner:number;start?:number;choice?:number}
export function nameplate(k:Mascot){return prizeName(k.serial)+' · custody tag'}
export function exchangeToy(w:World,owner:number){
  const k=w.mascot!
  const tag=nameplate(k)
  const from=w.people[k.owner]
  from.items=from.items.filter(x=>x!==tag)
  const to=w.people[owner]
  if(!to.items.includes(tag))to.items.push(tag)
  k.owner=owner
}
export function exchangeDays(choice:number){return choice===0?[1,3,5,7]:[1,2,4,7]}
export function nextVisit(k:Mascot,now:number){
  if(k.choice===undefined||k.start===undefined)return
  const days=exchangeDays(k.choice)
  const next=days.map((d,i)=>({at:(k.start!+d)*1440+540,to:i%2?k.first:k.other})).find(event=>event.at>now)
  return next
}
export function settlePrize(w:World,before:number){
  const k=w.mascot
  if(!k||k.start===undefined||k.choice===undefined)return
  const toy=toys[k.serial].name
  const lines=[
    'Filed today. Please make '+toy+' available for calls between naps.',
    'The handoff went smoothly. '+toy+' has requested a window seat.',
    'For the record, the marmalade stain predates my custody.',
    'My client has eaten the corner of the schedule. Shall we call it even?',
  ]
  const days=exchangeDays(k.choice)
  for(const [i,d] of days.entries()){
    const time=(k.start+d)*1440+540
    if(time<=before||time>w.now)continue
    const from=i%2?k.first:k.other,to=i%2?k.other:k.first
    exchangeToy(w,from)
    w.texts.push({from,to,time,body:lines[i],index:w.step})
  }
}
export function arcadeAct(w:World,a:Act|undefined,positions:string,share:boolean):Act{
  if(!a||a.id==='routine'&&w.lead!==17||!positions||positions.length>historyLimit||positions.length%4)throw Error('No arcade session.')
  const routine=a.id==='routine'
  const partner=w.lead===17?14:17
  const pair=w.lead===14||w.lead===17
  let i=-1
  for(let n=0;n<positions.length;n+=4){
    if(i>=0)throw Error('The prize already fell.')
    i=checkDrop(positions.slice(n,n+4)).index
  }
  if(share&&(i<0||!pair||w.mascot))throw Error('Cannot share that prize.')
  const label=i>=0?prizeName(i):''
  const code='claw:'+(routine?'r':'y')+Number(share)+positions
  const name=partner===14?'Cal':'Rina'
  return {
    ...a,id:code,label:i<0?'Leave the claw machine':share?'Send '+name+' the paperwork':'Take '+toys[i].name,
    other:share?partner:undefined,
    outcome:i<0?'The last quarter rattles down the chute. Two teenagers take your place. You stay to watch.':
      share?'You fill out the back of the arcade ticket. “Custody agreement for '+toys[i].name+'. Both signatures required.” '+name+' asks for a copy.':
      label+'. You have to walk home holding the prize under one arm. It keeps looking back at people.',
    effect(){
      a.effect?.()
      if(i<0)return
      const life=w.people[w.lead]
      if(!share){if(!life.items.includes(label))life.items.push(label);return}
      const toy=toys[i].name
      w.mascot={serial:i,first:w.lead,owner:w.lead,other:partner}
      exchangeToy(w,w.lead)
      w.texts.push({from:w.lead,to:partner,time:w.now,index:w.step,body:'In the matter of '+toy+', I hereby request joint custody. You did pay for half the quarters.'})
      w.crossings.push({from:w.lead,to:partner,time:w.now,index:w.step,object:'mascot',title:'In the matter of '+toy,
        text:'You still have two quarters in your pocket. Last time you saw this person twice a week, you lived down the hall. Now you appear to be negotiating visitation with a stuffed animal.',
        answers:[
          {label:'Alternate every two nights',minutes:5,bond:2,text:'Two nights each. You write the dates on the back of a receipt and sign with a tiny paw.',
            send:'I will collect '+toy+' tomorrow at nine. Pack the good pajamas.'},
          {label:'Ask for an emergency sleepover',minutes:5,bond:2,text:'You get tomorrow night, then a longer visit later in the week. Sunday calls are permissible if '+toy+' is awake.',
            send:'Objection. One night tomorrow, then three nights starting two days later. Deal?'},
        ]
      })
    }
  }
}
