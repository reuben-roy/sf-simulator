import {ground,type XY} from './terrain'
import type {Act,World} from './world'
import type {V} from './geometry'

export const dogNames=[
  ['Fog Machine','Mayor of Snacks','Miss Muni','Little Earthquake','Golden Gait','Instant Oatmeal'],
  ['Sourdough','Sir Barksalot','Banana Slug','Dutch Crunch','Two Socks','Mr. Worldwide']
]
export const goals=['Skip','Throw','Lob']
export const limit=15
export const direction=-1.792
const c=Math.cos(direction),s=Math.sin(direction)
export const fieldPoint=(u:number,d:number):XY=>[-3217.68+s*d-c*u,-3936.127+c*d+s*u]
export const turf=(u:number,d:number)=>ground(...fieldPoint(u,d))
export const pad=(u:number,y:number,d:number):V=>{
  const [x,z]=fieldPoint(u,d)
  return [x,ground(x,z)+y,z]
}
export const waiting=fieldPoint(0,0)
export const radius=.0335
export const hz=120
export type Toss={favorite:number;nickname:number;aim:number;power:number;call:number}
export type DogResult={u:number;d:number;speed:number;phase:number}
export type Position={u:number;d:number;y:number;spin:number}
export type Shot={lead:number;first:number;end:number;gap:number;flight:Position[];bounce:number[];legs:DogResult[][]}

export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b))
export const smooth=(x:number,a:number,b:number)=>{
  const v=clamp((x-a)/(b-a),0,1)
  return v*v*(3-2*v)
}
export const mix=(x:number,y:number,u:number)=>x+(y-x)*u
const heading=(aim:number,power:number)=>aim/limit*[.288,.213,.083][power]

export function packToss(a:Toss){
  const {favorite,nickname,aim,power,call}=a
  const values=[favorite,nickname,aim+limit,power,call+1]
  const sizes=[2,dogNames[0].length,limit*2+1,3,243]
  if(values.some((v,i)=>!Number.isInteger(v)||v<0||v>=sizes[i]))throw Error('Invalid throw')
  return values.map((v,i)=>v.toString(36).padStart(i===4?2:1,'0')).join('')
}
export function readToss(code:string){
  if(!/^[01][0-5][0-9a-u][0-2][0-9a-z]{2}$/.test(code))throw Error('Invalid race')
  const toss={favorite:+code[0],nickname:+code[1],aim:parseInt(code[2],36)-limit,power:+code[3],call:parseInt(code.slice(4),36)-1}
  if(packToss(toss)!==code)throw Error('Invalid ticket')
  return toss
}
export const named=(a:Toss,id:number)=>dogNames[id][a.favorite===id?a.nickname:0]
export const cue=(a:Toss,first:number)=>a.call<0?'':Math.abs(a.call-first)<=19?'On the bounce':a.call<first?'A little early':'A little late'

// One shared, fixed-rate simulation for the preview, the throw and replays.
// Sample the grass below every bounce. Stopping the ball on first contact
// would make the little dog's faster start win every time.
export function trajectory(aim:number,power:number){
  const dt=1/hz
  let d=-.774,u=.026,y=turf(u,d)+.962,spin=0
  const beta=heading(aim,power)
  const du=Math.sin(beta),dz=Math.cos(beta)
  let v=[6.273,6.984,8.389][power],vy=[1.57,4.86,6.983][power]
  const flight:Position[]=[],bounce:number[]=[]
  let still=false
  for(let i=0;i<=hz*5;i++){
    const low=turf(u,d)+radius
    if(y<=low){
      y=low
      if(-vy>.614){
        bounce.push(i)
        vy=-.572*vy
        v*=.643
      }else{
        still=true;vy=0
      }
    }
    flight.push({d,u,y,spin})
    const step=v*dt
    d+=step*dz;u+=step*du
    v=still?Math.max(0,v-4.97*dt):v*Math.exp(-.071*dt)
    spin+=step/(still?radius:radius*3.48)
    if(!still){y+=vy*dt-4.905*dt*dt;vy-=9.81*dt}
    else y=turf(u,d)+radius
  }
  return {flight,bounce}
}
export const strideLength=(speed:number)=>.312+Math.min(1.73,.234*Math.max(0,speed))

export function contest(toss:Toss):Shot{
  const {flight,bounce}=trajectory(toss.aim,toss.power)
  const first=bounce[0]
  const time=toss.call
  const timed=cue(toss,first)==='On the bounce'
  const legs:DogResult[][]=[[],[]]
  const h=heading(toss.aim,toss.power)
  const arrival=[Infinity,Infinity],remaining=[0,0]
  for(let dog=0;dog<2;dog++){
    const side=dog?1:-1
    let speed=0,d=0,phase=0
    const curve=toss.aim*side/limit
    for(let i=0;i<flight.length;i++){
      const t=i/hz
      const help=dog===toss.favorite&&time>=0&&i>time&&timed
      const max=(dog?7.216:5.807)+curve*.184+(help?1.736:0)
      if(t>(dog?.233:.053))speed=Math.min(max,speed+(dog?12.14:16.03)/hz)
      d+=speed/hz
      phase+=speed/(hz*strideLength(speed))
      const u=side*(.327+.145*smooth(t,0,.43))+Math.sin(h)*d*.876
      const z=Math.cos(h)*d
      legs[dog].push({u,d:z,speed,phase})
      const ball=flight[i]
      const short=ball.d-.29-z-curve*.108
      if(i>first&&ball.y-turf(ball.u,ball.d)<.624&&short<=0){
        arrival[dog]=i
        break
      }
    }
  }
  const lead=Number(arrival[1]<arrival[0])
  const end=arrival[lead]
  if(!Number.isFinite(end))throw Error('Unreachable ball')
  const finish=flight[end]
  for(let i=0;i<2;i++){
    const lane=legs[i],final=lane[end],side=i?1:-1
    const x=finish.u+(lead===i?side*.041:side*.493)
    const reach=finish.d-.315
    const z=lead===i?reach:Math.min(final.d,reach-.107)
    remaining[i]=reach-z
    for(let j=0;j<=end;j++){
      const p=lane[j],q=smooth(j,end-46,end)
      p.u+=(x-final.u)*q;p.d+=(z-final.d)*q
    }
  }
  return {flight,first,bounce,legs,end,lead,gap:Math.max(...remaining)}
}

export type Challenge=ReturnType<typeof dogRace>
export function dogRace(w:World,act?:Act){
  const key='racer'+w.lead
  const card=w.flags[key]
  const saved=card?readToss(card):undefined
  const tag=w.people[w.lead].marks.firstRace
  const returning=tag!==undefined&&Math.floor(w.now/1440)>=tag+2
  const toss:Toss={favorite:saved?.favorite??0,nickname:saved?.nickname??0,aim:0,power:1,call:-1}
  return {toss,returning,act,stage:'pick' as 'pick'|'aim'|'run'|'home',
    ready:false,missed:false,elapsed:0,count:0,t:0,clock:0,shot:contest(toss),
    pins:[[.29,.29],[.71,.29]] as XY[],
    replay:false,paused:false}
}
export function release(r:Challenge,replay=false){
  if(!r.ready||r.stage==='run')return
  r.stage='run'
  r.replay=replay
  if(!replay)r.toss.call=-1
  r.shot=contest(r.toss)
  r.elapsed=-.417;r.count=0
  r.t=-.417*hz
}
export function whistle(r:Challenge){
  if(r.stage!=='run'||r.t<0||r.t>Math.min(241,r.shot.end-2)||r.toss.call!==-1||r.replay)return
  r.toss.call=Math.round(r.t)
  r.shot=contest(r.toss)
}
export function callRace(w:World,a:Act|undefined,code:string):Act{
  if(!a||!(a.id==='field-race'||a.id==='routine'&&w.lead===1))throw Error('The dogs have gone home.')
  const toss=readToss(code)
  const result=contest(toss)
  const own=named(toss,toss.favorite),winner=named(toss,result.lead)
  const key='racer'+w.lead
  const mark=w.people[w.lead].marks
  const returning=mark.firstRace!==undefined&&Math.floor(w.now/1440)>=mark.firstRace+2
  const champion=result.lead===toss.favorite
  const report=result.gap<.28?' by a nose':champion?' with room to spare':result.bounce[2]<=result.end?' on the roll':result.bounce[1]<=result.end?' on the second bounce':' on the hop'
  const voice=w.lead===1?'Your old roommate':'A woman in a Giants cap'
  return {...a,id:'chase:'+code,label:'Call the dog races',
    outcome:(returning?'“Your champion’s here!” The dog comes bounding over before you’ve even picked up the ball. ':'')+
    voice+' calls it. “'+winner+report+'!” '+(champion?'You get a wet tennis ball in the palm of your hand.':'You tell '+own+' it was a moral victory. The dog leans into your knees.'),
    effect(){
      a.effect?.()
      mark.firstRace??=Math.floor(w.now/1440)
      mark.lastRace=Math.floor(w.now/1440)
      w.flags[key]=code
    }}
}
