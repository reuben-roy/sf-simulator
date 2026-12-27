import type {Kind} from './space'
import type {Motion} from './pilot'

export const labels:Record<Kind,string>={
  tank:'Water tower',fuel:'Fuel stop',building:'Building',turret:'Heavy turret',car:'Vehicle',
  freight:'Cargo container',generator:'Generator',pylon:'Bridge tower',bridge:'Bridge span',viaduct:'Overpass',mast:'Utility pole',sign:'Street sign',
  light:'Street light',hydrant:'Hydrant',rubble:'Debris',
}
export const brief=[
  ['tank','Burst the water tower','At South Park, aim at the tank and fire a rocket'],
  ['flight','Thread the skyline','Grapple, open the chute and glide without landing'],
  ['building','Bring down a building','Aim low on one side of the tower at Breakwater Yard'],
  ['fuel','Ignite a fuel stop','Look under the canopy at South Park'],
  ['turret','Fire a mounted gun','At South Park, walk up to the swivel mount and use the turret'],
  ['drive','Take the wheel','Start at the Embarcadero or get into a parked car and drive 50 m'],
] as const
type Stunt=typeof brief[number][0]
const localGoals:Record<string,Stunt[]>={
  second:['building','flight','drive'],
  yard:['building','flight'],
  docks:['building','flight'],
  '23rd':['building','drive','flight'],
  drive:['drive','flight'],
  bay:['flight','building'],
  crossing:['flight'],
  yards:['flight'],
  skyline:['flight'],
}
const worth:Record<Kind,number>={tank:700,fuel:1100,building:550,car:240,generator:190,freight:155,turret:285,pylon:990,bridge:790,viaduct:590,mast:95,light:70,sign:40,hydrant:75,rubble:0}
export const recordKey='meanwhile.breakaway.best.v1'
export class Score{
  points=0
  best=0
  streak=0
  peak=0
  remaining=0
  air=0
  distance=0
  ticked=new Set<string>()
  last=''
  ttl=0
  private flight=0
  private bonusAt=100
  constructor(){
    try{this.best=Math.max(0,Number(localStorage.getItem(recordKey))||0)}catch{}
  }
  record(label:string,amount:number){
    this.points+=amount
    if(this.points>this.best){
      this.best=this.points
      try{localStorage.setItem(recordKey,String(this.points))}catch{}
    }
    this.last=label+'  +'+amount.toLocaleString('en-US')
    this.ttl=2.22
  }
  award(id:string){
    if(this.ticked.has(id))return
    this.ticked.add(id)
    if(this.ticked.size===brief.length)this.record('All six stunts',2500)
  }
  destroy(kind:Kind,airborne:boolean){
    this.streak=this.remaining>0?Math.min(8,this.streak+1):1
    this.peak=Math.max(this.peak,this.streak)
    this.remaining=6
    this.record((airborne?'Aerial · ':'')+labels[kind],(worth[kind]+(airborne?150:0))*this.streak)
    if(kind==='fuel'||kind==='building'||kind==='tank')this.award(kind)
  }
  move(action:'hook'|'chute'|'suit'|'foot'|'turret'){
    if(action==='turret'){this.award('turret');return}
    if(action==='foot'){this.flight=0;return}
    if(action==='hook'){this.flight=1;return}
    if(action==='chute'&&this.flight===1)this.flight=2
    if(action==='suit'&&this.flight===2){
      this.record('Flight chain',600)
      this.flight=0
      this.award('flight')
    }
  }
  get next(){return brief.find(([key])=>!this.ticked.has(key))}
  objective(mode:Motion|'car'|'turret',place:string){
    const options:Stunt[]|undefined=mode==='foot'?localGoals[place]:
      mode==='car'?['drive']:mode==='turret'?['turret','fuel']:['flight']
    const pick=options?.find(id=>!this.ticked.has(id))
    const task=pick?brief.find(([id])=>id===pick):this.next
    if(!task)return {stunt:'',goal:'All stunts complete'}
    const [stunt,label]=task
    let goal:string=label
    if(stunt==='flight')goal=this.flight===2?'Switch to wingsuit':this.flight===1?'Open the chute':'Grapple to a roof'
    if(stunt==='drive'&&mode==='car')goal='Drive '+Math.ceil(50-this.distance)+' m'
    if(place!=='roof'){
      if(stunt==='tank')goal='South Park · Water tower'
      if(stunt==='turret')goal='South Park · Turret'
      if(stunt==='fuel')goal='South Park · Fuel stop'
    }
    return {stunt,goal}
  }
  update(dt:number,glide:number,drive:number){
    this.remaining=Math.max(0,this.remaining-dt)
    this.ttl=Math.max(0,this.ttl-dt)
    if(!this.remaining)this.streak=0
    this.air=glide
    if(glide>=this.bonusAt){this.record('Glide · '+this.bonusAt+' m',125);this.bonusAt+=100}
    this.distance+=Math.abs(drive)
    if(this.distance>=50)this.award('drive')
  }
}
