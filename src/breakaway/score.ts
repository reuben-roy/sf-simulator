import type {Kind} from './space'

export const labels:Record<Kind,string>={
  tank:'Water tower',fuel:'Fuel stop',building:'Building',turret:'Heavy turret',car:'Vehicle',
  freight:'Cargo container',generator:'Generator',pylon:'Bridge tower',bridge:'Bridge span',viaduct:'Overpass',mast:'Utility pole',sign:'Street sign',
  light:'Street light',hydrant:'Hydrant',rubble:'Debris',
}
export const brief=[
  ['tank','Burst the water tower','Aim at the tank and fire a rocket'],
  ['flight','Thread the skyline','Grapple, open the chute and glide without landing'],
  ['building','Bring down a building','Watch the supports and shift your aim'],
  ['fuel','Ignite a fuel stop','Look for a canopy over the pumps'],
  ['turret','Fire a mounted gun','Walk up to the swivel mount and press E'],
  ['drive','Take the wheel','Approach a car, press F and drive 50 m'],
] as const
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
