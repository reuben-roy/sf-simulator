import * as T from 'three'
import {stage} from './stage'
import {firstDrop} from '../structures/access'
import {nextTarget,sight,yardView} from './aim'
import {stops} from './backlot'
import {Pilot,type Motion} from './pilot'
import {nextWeapon,arsenal,type Weapon} from './loadout'
import {weapons} from './weapons'
import {type Target,type Hit,angle,clamp,heading,smooth} from './space'
import {stuntAudio} from './sound'
import {labels,brief} from './score'
import {type VehicleState,drive,exitVehicle,riding,offset} from '../driving'
import {setOnRoad} from '../handling'
import {ground,nearest,onLand} from '../terrain'
import {type Parked} from '../lanes'
import {modelsByName,parkedModel} from '../lineup'
import {lookDrag} from '../look'
import {conditions} from '../weather'
import {compass} from './charts'
import {roadEffects} from '../road-effects'

export type Panel='guide'|'travel'|'menu'|''
export type Command=Weapon|'cycle'|'hook'|'space'|'suit'|'interact'|'drive'|'fire'|'mute'|'weather'|'hide'|'lock'|'photo'|'recover'|'look'|'scan'
export type Control=Command|'up'|'down'|'left'|'right'|'sprint'|'brake'|'zoom'
export type View={
  mode:Motion|'turret'|'car';overview:boolean;wide:boolean;aim:string;distance:number;action:string;actionKey:string
  fired:boolean;points:number;best:number;multi:number;remaining:number;accomplished:string[];goal:string;stunt:string
  message:string;feedback:string;speed:number;height:number;ammo:number;cooling:boolean
  weapon:Weapon;rounds:number;reloading:boolean
  hit:boolean;hidden:boolean;audible:boolean;locked:boolean;weather:string;area:string;stop:number;ride:string
  heading:number;air:number;trip:number;x:number;z:number
}
const keyMap:Record<string,Control>={
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ShiftLeft:'sprint',ShiftRight:'sprint',
  KeyQ:'hook',Space:'space',KeyC:'suit',KeyF:'drive',KeyE:'interact',KeyR:'fire',
  KeyK:'mute',KeyH:'hide',KeyT:'weather',KeyL:'lock',KeyP:'photo',KeyX:'recover',
  Digit1:'rocket',Digit2:'machine',Digit3:'scatter',Numpad1:'rocket',Numpad2:'machine',Numpad3:'scatter',KeyB:'cycle',
  ControlLeft:'zoom',KeyZ:'zoom',KeyV:'look',KeyG:'scan',
}
export const locations=['roof','skyline','bay','drive','yards','yard','crossing','23rd','second','docks']
export type Controls=Awaited<ReturnType<typeof play>>
export async function play(canvas:HTMLCanvasElement,radar:HTMLCanvasElement,signal:AbortSignal,update:(view:View)=>void,panel:(p:Panel)=>void){
  const opening=firstDrop(new URLSearchParams(location.search))??'roof'
  const loading=stage(canvas,opening==='yard'||opening==='docks')
  const audio=stuntAudio()
  const game=await loading.catch(err=>{audio.dispose();throw err})
  if(signal.aborted){audio.dispose();game.dispose();return}
  const {lot,camera}=game,p=new Pilot(lot)
  const traces=roadEffects(game.air)
  game.scene.add(traces.root)
  let message='',messageTime=0,hudAt=-1
  const note=(text:string,life=2.6)=>{message=text;messageTime=life;hudAt=-1}
  const shots=await weapons(game,p,audio,note).catch(err=>{audio.dispose();game.dispose();throw err})
  if(signal.aborted){shots.dispose();audio.dispose();game.dispose();return}
  let gun:Target|undefined,car:VehicleState|undefined,slot:Parked|undefined
  let viewOffset=0,lookDelay=0,rideName='',time=0,stop=0,frozen:Panel='',hidden=false
  let area='',roadAt=-1,frame=0,previous=0,hold=false,freeLook=false
  let focus:Hit,nearCar:Target|undefined,nearGun:Target|undefined
  const active=new Set<string>(),held=new Set<Control>()
  let ax=0,ay=0
  const seen=new Set<object>()
  const drag={x:0,y:0,id:-1,dist:0,start:0,auto:false}
  const touch=matchMedia('(pointer:coarse)')
  const hint=(keys:string,tap:string)=>touch.matches?tap:keys
  const atYard=()=>locations[stop]==='yard'&&Math.hypot(p.p.x-stops[stop].x,p.p.z-stops[stop].z)<24
  let wide=0
  const locked=()=>document.pointerLockElement===canvas
  const down=(c:Control)=>held.has(c)
  function release(){
    active.clear();held.clear();hold=false;drag.id=-1;ax=ay=0
  }
  let transfer:{x:number;z:number;land:()=>void}|undefined
  function across(x:number,z:number,land:()=>void){
    wide=0
    if(!lot.block){game.stream(x,z,true);land();return}
    lot.request(x,z)
    transfer={x,z,land}
    canvas.dataset.transfer='true'
    canvas.setAttribute('aria-busy','true')
  }
  function pause(name:Panel){
    if(transfer)return
    frozen=name;release();audio.pause(!!name)
    if(name)shots.demolish.flush()
    if(name&&locked())document.exitPointerLock()
    previous=0;panel(name);hudAt=-1
    if(!name)canvas.focus({preventScroll:true})
  }
  function nearby(){
    nearCar=nearGun=undefined
    if(car||gun||p.airborne)return
    let distCar=4.31,distGun=3.65
    for(const t of lot.targets.values()){
      if(t.kind!=='turret'&&t.kind!=='car')continue
      if(Math.abs(t.bottom-p.p.y)>1.42)continue
      const d=Math.hypot(p.p.x-t.x,p.p.z-t.z)
      if(d>(t.kind==='turret'?distGun:distCar))continue
      const origin=p.p.clone().add(new T.Vector3(0,1,0)),line=new T.Vector3(t.x,t.bottom+.95,t.z).sub(origin)
      const first=lot.cast(origin,line.clone().normalize(),line.length()+.2,undefined,false)
      if(first.target&&first.target!==t)continue
      if(t.kind==='turret'){distGun=d;nearGun=t}
      else {distCar=d;nearCar=t}
    }
  }
  function mount(t:Target){
    if(!t.car)return
    slot=t.car
    lot.take(t);game.vehicle(t)
    car=riding('car',[...slot.p],slot.angle)
    car.body=parkedModel(slot);car.rental=slot
    setOnRoad(car,lot.block)
    rideName=modelsByName[car.body]
    p.reset(new T.Vector3(slot.p[0],ground(...slot.p)+.13,slot.p[1]),car.yaw,-.091)
    audio.play('ratchet',.58,.66)
    viewOffset=lookDelay=0;freeLook=false
    note(rideName+hint(' · Space to brake · F to get out',' · Hold Brake to slow down'))
  }
  function dismount(bail=false){
    if(!car||!slot)return
    const onto=exitVehicle(car,lot.block)??offset(car.p,car.yaw,.1,-2)
    const speed=car.speed,yaw=car.yaw
    const from=car.p
    game.vehicle()
    const next=lot.park({...slot,p:[...car.p],angle:car.yaw,motion:undefined})
    game.add(next)
    car=undefined;slot=undefined;rideName=''
    if(bail){
      p.reset(new T.Vector3(from[0],next.top+.21,from[1]),yaw,.04,true)
      p.v.copy(heading(yaw)).multiplyScalar(speed*.79);p.v.y=16
      note(hint('Ejected · Space for chute · C for wingsuit','Ejected · Tap Chute or Wingsuit'))
    }else{
      p.reset(new T.Vector3(onto[0],lot.floor(...onto),onto[1]),yaw,-.07)
      lot.slide(p.p,p.v,.29,1.79)
      audio.play('ratchet',.46,.89)
    }
  }
  function unseat(){
    if(!gun)return
    p.mode='foot';p.v.set(0,0,0)
    p.p.addScaledVector(heading(p.yaw),-.43)
    lot.slide(p.p,p.v,.32,1.72)
    gun=undefined;hold=false
  }
  function use(wantsCar:boolean){
    if(car){dismount(Math.abs(car.speed)>4);return}
    if(gun){unseat();note('Left turret',1.26);return}
    nearby()
    if(!wantsCar&&nearGun){
      gun=nearGun
      p.v.set(0,0,0);p.p.set(gun.x,gun.bottom,gun.z).addScaledVector(heading(p.yaw),-.796)
      p.facing=p.yaw;p.pace=0;p.moving=0
      audio.play('ratchet',.66,.63)
      note(hint('Heavy turret · Hold Fire · E to leave','Heavy turret · Hold Fire to shoot'))
    }else if(nearCar)mount(nearCar)
    else note(wantsCar?'Walk up to a parked car':'Move closer to a turret or car')
  }
  function travel(index:number,reset=false){
    if(transfer)return
    if(car)dismount()
    if(gun)unseat()
    if(reset){lot.reset();shots.reset();p.glide=p.hooks=p.flights=p.chutes=0}
    stop=clamp(index,0,stops.length-1)
    const s=stops[stop]
    release();seen.clear()
    across(s.x,s.z,()=>arrive(reset))
  }
  function arrive(reset:boolean){
    const s=stops[stop]
    const h=lot.height(s.x,s.z,Infinity)
    p.reset(new T.Vector3(s.x,h+s.air,s.z),s.yaw,s.pitch,!!s.air)
    if(s.air)p.v.y=-4
    if(stop===3){
      let near:Target|undefined,d=Infinity
      for(const t of lot.targets.values())if(t.car){
        const dist=Math.hypot(t.x-s.x,t.z-s.z)
        if(dist<d){near=t;d=dist}
      }
      if(near&&d<39)mount(near)
      else note('This stretch is cleared. Reset the run for fresh vehicles.')
    }
    shots.score.move('foot')
    focus=game.pose(p,0,time,0,gun,car)
    nearby();roadAt=hudAt=-1;previous=0
    if(stop!==3){message='';messageTime=0}
    if(reset)note('Fresh run · South Park',1.7)
    if(locations[stop]==='second')note(hint('1 Rockets · 2 Machine gun · 3 Scattergun · Hold R to fire','Tap a weapon, then hold Fire'),5.2)
    if(locations[stop]==='docks')note(hint('Aim at the loading bay · R to fire','Tap a loading bay to fire'),5)
    if(stop===7)note(hint('R to fire · Aim at exposed supports or broken sections','Tap a support or a broken section to fire'),4.3)
    if(locations[stop]==='yard')note(hint('G to aim low · Hold R to fire · V for a wide view','Tap Next target, then hold Fire'),6.5)
    if(frozen)pause('')
  }
  function drop(x:number,z:number){
    if(transfer||!onLand(x,z))return false
    if(car)dismount()
    if(gun)unseat()
    release();seen.clear()
    across(x,z,()=>airdrop(x,z))
    return true
  }
  function airdrop(x:number,z:number){
    const y=lot.height(x,z,Infinity)+138
    p.reset(new T.Vector3(x,y,z),Math.atan2(1900-x,-2200-z),-.61,true)
    p.v.y=-2
    shots.score.move('foot');focus=game.pose(p,0,time,0)
    roadAt=hudAt=-1;pause('');note(hint('Airdrop · Space for chute · C for wingsuit','Airdrop · Tap Chute or Wingsuit'))
    return true
  }
  function fallBack(){
    if(car)dismount(true)
    else {
      if(gun)unseat()
      const h=lot.height(p.p.x,p.p.z,Infinity)
      if(!onLand(p.p.x,p.p.z))travel(stop)
      else {
        p.reset(p.p.clone().setY(h+98),p.yaw,-.39,true)
        p.v.y=-4;note(hint('Airdrop · Space for chute · C for wingsuit','Airdrop · Tap Chute or Wingsuit'))
      }
    }
  }
  function look(dx:number,dy:number,relative:boolean,kind='mouse'){
    wide=0
    const swipe=lookDrag(dx,dy,kind)
    const scale=(down('zoom')?.57:1)*(kind==='touch'?.0051:.0039)
    const shift=relative?-dx:swipe.left
    p.yaw+=shift*scale
    p.pitch=clamp(p.pitch+(relative?-dy:swipe.up)*scale,gun?-1.091:-1.42,gun?1.14:1.33)
    if(car){viewOffset=angle(p.yaw-car.yaw);lookDelay=1.46}
  }
  function point(x:number,y:number){
    const bounds=canvas.getBoundingClientRect()
    const u=(x-bounds.left)/bounds.width*2-1,v=1-(y-bounds.top)/bounds.height*2
    if(Math.abs(u)+Math.abs(v)<.045)return focus
    const dir=new T.Vector3(u,v,.5).unproject(camera).sub(camera.position).normalize()
    return lot.cast(camera.position,dir,280,gun?.key)
  }
  function eyes(){
    const origin=gun?new T.Vector3(gun.x,gun.bottom,gun.z):p.p.clone()
    origin.y+=game.elevation+(car?.56:0)
    return origin
  }
  function snapTo(point:T.Vector3){
    const aim=sight(eyes(),point,p.yaw,game.shoulder,!!gun,p.mode==='chute')
    p.yaw=aim.yaw;p.pitch=aim.pitch
    if(car){viewOffset=angle(p.yaw-car.yaw);lookDelay=1.41}
  }
  function act(c:Command,h=focus){
    if(transfer)return
    if(frozen)return
    hudAt=-1
    if(c!=='mute')audio.wake()
    if(c==='fire'||c==='scan'||c==='hook'||c==='space'||c==='suit'||c==='drive'||c==='interact')wide=0
    if(c==='cycle'||c==='rocket'||c==='machine'||c==='scatter'){
      if(gun){note(hint('E to leave the turret','Leave the turret to switch weapons'),1.55);return}
      const equipped=c==='cycle'?nextWeapon(shots.loadout.selected):c
      shots.select(equipped)
      note(arsenal[equipped].name,1.04)
      return
    }
    if(c==='fire'){
      if(h!==focus)snapTo(h.point)
      shots.fire(h,gun,!!car)
      return
    }
    if(c==='scan'){
      if(focus.target&&locations[stop]!=='yard')seen.add(lot.resolve(focus.target).key)
      const found=nextTarget(lot,eyes(),p.yaw,p.pitch,seen,gun)
      if(found){
        snapTo(found.goal)
        focus=game.pose(p,0,time,0,gun,car)
      }else note('No clear target · Move closer or change your view',1.67)
      return
    }
    if(c==='look'){
      if(car){freeLook=!freeLook;note(freeLook?'Free aim':'Chase camera')}
      else if(p.mode==='foot'&&atYard()){
        if(wide){wide=0;note('Free aim',1)}
        else{
          p.yaw=stops[stop].yaw;p.pitch=stops[stop].pitch
          wide=camera.aspect<1?73:62
          note('Yard overview',1.3)
        }
      }else {p.pitch=-.12;note('View leveled',1.3)}
    }
    if(c==='drive'||c==='interact'){use(c==='drive');return}
    if(c==='mute'){note(audio.mute()?'Sound on':'Sound off',1.43);return}
    if(c==='hook'){
      if(gun)unseat()
      if(car)dismount(true)
      if(h!==focus)snapTo(h.point)
      const result=p.grapple(h)
      if(result==='miss')note('Aim at a closer wall or roof · 160 m reach',1.66)
      if(result==='hook'){audio.play('hook');shots.score.move('hook')}
      return
    }
    if(c==='space'&&!car){
      if(gun)unseat()
      p.canopy()
      if(p.mode==='chute'){audio.play('canopy',.91,.84);shots.score.move('chute')}
      return
    }
    if(c==='suit'){
      if(car)dismount(true)
      if(gun)unseat()
      p.wings()
      if(p.mode==='suit'){audio.play('rush',.39,1.49);shots.score.move('suit')}
      return
    }
    if(c==='recover'){fallBack();return}
    if(c==='weather'){
      game.lightScene(((game.weather+1)%conditions.length) as typeof game.weather)
      note(conditions[game.weather]);return
    }
    if(c==='lock'){
      if(locked())document.exitPointerLock()
      else if(canvas.requestPointerLock){
        try{void canvas.requestPointerLock()?.catch(()=>note('Drag to aim in this browser'))}catch{note('Drag to aim in this browser')}
      }else note('Drag to aim in this browser')
    }
    if(c==='hide')hidden=!hidden
    if(c==='photo'){
      game.draw(.001,car)
      canvas.toBlob(blob=>{
        if(!blob){note('Couldn’t save this frame');return}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob);a.download='Meanwhile-SF-Vale-'+Date.now()+'.png'
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
        note('Photo saved')
      },'image/png')
    }
  }
  const options={signal}
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||e.defaultPrevented)return
    if(e.code==='Escape'||e.code==='KeyI'||e.code==='KeyM'){
      e.preventDefault()
      const menu=e.code==='KeyI'?'guide':e.code==='KeyM'?'travel':'menu'
      if(!e.repeat)pause(frozen===menu||e.code==='Escape'&&frozen?'':menu)
      return
    }
    if(frozen||e.code==='Space'&&e.target instanceof HTMLButtonElement)return
    const key=keyMap[e.code]
    if(!key&&!e.code.startsWith('Arrow'))return
    e.preventDefault()
    if(e.repeat)return
    active.add(e.code)
    if(key)held.add(key)
    if((key&&key!=='mute')||(car&&!freeLook&&e.code.startsWith('Arrow')))audio.wake()
    if(key&&!['up','down','left','right','sprint','brake','zoom'].includes(key))act(key as Command)
  },options)
  document.addEventListener('keyup',e=>{
    active.delete(e.code)
    const key=keyMap[e.code]
    if(key)held.delete(key)
  },options)
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),options)
  canvas.addEventListener('pointerdown',e=>{
    if(frozen)return
    canvas.focus({preventScroll:true})
    audio.wake();e.preventDefault()
    if(e.button===2){act('hook',locked()?focus:point(e.clientX,e.clientY));return}
    if(e.button!==0||drag.id>=0)return
    if(locked()){hold=true;act('fire');return}
    canvas.setPointerCapture(e.pointerId)
    Object.assign(drag,{x:e.clientX,y:e.clientY,id:e.pointerId,dist:0,start:performance.now(),auto:false})
  },options)
  document.addEventListener('pointermove',e=>{
    if(frozen)return
    if(locked()){look(e.movementX,e.movementY,true);return}
    if(e.pointerId!==drag.id)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY
    drag.dist+=Math.abs(x)+Math.abs(y)
    if(drag.dist>3)look(x,y,false,e.pointerType)
  },options)
  function up(e:PointerEvent){
    if(e.button===0||e.type==='pointercancel')hold=false
    if(drag.id!==e.pointerId)return
    if(!frozen&&drag.dist<6&&!drag.auto&&e.type==='pointerup')act('fire',point(e.clientX,e.clientY))
    drag.id=-1
  }
  document.addEventListener('pointerup',up,options)
  document.addEventListener('pointercancel',up,options)
  document.addEventListener('pointerlockchange',()=>{release();hudAt=-1},options)
  window.addEventListener('blur',release,options)
  document.addEventListener('visibilitychange',()=>{if(document.hidden){release();audio.pause(true)}else audio.pause(!!frozen);previous=0},options)
  canvas.addEventListener('wheel',e=>{
    if(frozen||e.ctrlKey)return
    e.preventDefault();look(-e.deltaX,-e.deltaY,false)
  },{passive:false,signal})


  function status(){
    if(time>=roadAt){
      const road=nearest(p.p.x,p.p.z,lot.block.roads)
      area=locations[stop]==='docks'&&Math.hypot(p.p.x-3816,p.p.z-2774)<45?'Pier 7 · Breakwater Yard':locations[stop]==='yard'&&Math.hypot(p.p.x-3820,p.p.z-2750)<308?'Breakwater Yard':road.road?.name??'San Francisco'
      roadAt=time+.24
    }
    const score=shots.score
    const target=focus.target&&lot.resolve(focus.target)
    const which=gun?'turret':car?'car':p.mode
    const show=target&&lot.targets.has(target.key)&&target
    const floor=lot.height(p.p.x,p.p.z,p.p.y+.12)
    const aim=show&&focus.target?.bearing?'Exposed support':
      show&&show.kind==='rubble'&&show.box&&Math.max(...show.box.size)>3.1?
        show.site?.kind==='building'?show.box.size[1]>4?'Building section':'Floor slab':'Wreckage':show?labels[show.kind]:''
    const state:View={
      mode:which,overview:which==='foot'&&atYard(),wide:!!wide,aim,distance:Math.round(focus.distance),
      action:gun?'Leave turret':car?Math.abs(car.speed)>4?'Eject':'Get out':nearGun?'Use turret':nearCar?'Drive '+modelsByName[parkedModel(nearCar.car!)]:'',
      actionKey:gun?'E':car?'F':nearGun?'E':'F',
      fired:shots.shots>0,points:score.points,best:score.best,multi:score.streak,remaining:score.remaining,accomplished:[...score.ticked],
      ...score.objective(which,locations[stop]),
      message:messageTime>0?message:'',feedback:score.ttl>0?score.last:'',
      height:Math.max(0,Math.round(p.p.y-floor)),speed:Math.round(p.pace*2.237),
      weapon:shots.loadout.selected,rounds:shots.loadout.rounds,reloading:!gun&&shots.loadout.reload>0,
      ammo:gun?shots.heat:shots.loadout.gauge,cooling:!!gun&&shots.hot,hit:shots.struck>0,
      hidden,audible:audio.enabled,locked:locked(),weather:conditions[game.weather],area,stop,ride:rideName,
      heading:p.yaw,air:score.air,trip:score.distance,x:p.p.x,z:p.p.z,
    }
    if(!hidden)compass(radar,p,lot)
    update(state)
    Object.assign(canvas.dataset,{
      ready:'true',pilot:'Vale',mode:which,x:p.p.x.toFixed(2),y:p.p.y.toFixed(2),z:p.p.z.toFixed(2),
      yaw:p.yaw.toFixed(4),pitch:p.pitch.toFixed(4),fov:camera.fov.toFixed(1),speed:p.pace.toFixed(2),shot:shots.shots,
      glass:lot.block.reflections.panes.count,panesBroken:lot.block.reflections.panes.broken,weapon:gun?'turret':state.weapon,rounds:gun?'':state.rounds,reloading:state.reloading,
      ...shots.demolish.stats,aim:show?show.kind:'',shattered:shots.demolish.stats.breaks,score:score.points,chain:score.streak,
      stunts:brief.filter(([id])=>score.ticked.has(id)).map(([id])=>id).join(','),
      fx:shots.particles,grapples:p.hooks,chutes:p.chutes,flights:p.flights,
      vehicle:car?.body??'',run:locations[stop],clock:time.toFixed(3),
    })
    hudAt=time+.069
  }
  function tick(now:number){
    if(signal.aborted)return
    frame=requestAnimationFrame(tick)
    const real=previous?clamp((now-previous)*.001,.00001,.073):1/60
    previous=now
    if(document.hidden)return
    if(transfer){
      if(!game.stream(transfer.x,transfer.z))return
      const {land}=transfer
      transfer=undefined
      delete canvas.dataset.transfer
      canvas.removeAttribute('aria-busy')
      release()
      land()
    }
    if(frozen)return
    const dt=real*shots.rate
    time+=dt
    messageTime-=real
    const pan=Number(active.has('ArrowRight'))-Number(active.has('ArrowLeft'))
    const tilt=Number(active.has('ArrowDown'))-Number(active.has('ArrowUp'))
    const steering=car&&!freeLook
    const forward=clamp(Number(down('up'))-Number(down('down'))+ay-(steering?tilt:0),-1,1)
    const right=clamp(Number(down('right'))-Number(down('left'))+ax+(steering?pan:0),-1,1)
    if(!steering&&(pan||tilt))look(pan*real*383,tilt*real*246,true)
    let driven=0
    if(gun&&!lot.targets.has(gun.key))unseat()
    if(car){
      const before=car.metres
      drive(car,{gas:forward,turn:-right,brake:down('space')||down('brake'),handbrake:down('sprint'),
        wet:game.air.uniforms.dampness.value>.37},lot.block,dt)
      driven=car.metres-before
      lot.refreshCars()
      p.p.set(car.p[0],car.gearbox?.spring.level??lot.floor(...car.p),car.p[1])
      lookDelay-=real
      if(!freeLook&&lookDelay<0&&Math.abs(car.speed)>1.25){
        viewOffset*=Math.exp(-dt*3.9)
        p.pitch+=(-.101-p.pitch)*(1-Math.exp(-dt*3.4))
      }
      p.yaw=car.yaw+viewOffset
      p.pace=Math.abs(car.speed)
      if(car.gearbox)car.gearbox.contacts.length=0
    }else if(gun){
      p.facing=p.yaw
      p.p.set(gun.x,gun.bottom,gun.z).addScaledVector(heading(p.yaw),-.85)
    }else{
      const was=p.airborne,oldMode=p.mode
      p.tick(dt,{forward,right,sprint:down('sprint')})
      if(!p.airborne&&was){audio.play('ratchet',.29,.54);shots.score.move('foot')}
      if(oldMode==='hook'&&p.mode==='fall')audio.play('canopy',.46,1.44)
    }
    if(!Number.isFinite(p.p.x+p.p.y+p.p.z)||Math.abs(p.p.x)>8870||Math.abs(p.p.z)>8490||
      p.p.y<1&&!onLand(p.p.x,p.p.z)&&!car){
      travel(stop);note('Back over the city')
    }
    game.stream(p.p.x,p.p.z)
    if(gun)gun=lot.targets.get(gun.key)
    traces.update(car,dt,game.air.uniforms.dampness.value,[],p.p.x,p.p.z)
    if(wide){
      if(forward||right||car||gun||p.mode!=='foot'||down('zoom')||!atYard())wide=0
      else if(!game.reduce.matches){
        const frame=yardView(eyes(),camera.aspect,shots.demolish.fragments(),shots.demolish.records)
        if(frame){
          p.yaw+=smooth(0,angle(frame.yaw-p.yaw),9,real)
          p.pitch=smooth(p.pitch,frame.pitch,8,real)
          wide=frame.fov
        }
      }
    }
    focus=game.pose(p,dt,time,shots.recoil,gun,car,shots.shake,down('zoom'),wide)
    if(drag.id>=0&&!drag.auto&&drag.dist<6&&now-drag.start>174){
      drag.auto=true
      act('fire',point(drag.x,drag.y))
    }
    if(hold||down('fire')||drag.id>=0&&drag.auto)shots.fire(focus,gun,!!car)
    shots.step(dt,real,gun)
    shots.score.update(dt,p.glide,driven)
    audio.speed(p.pace,car,game.air.uniforms.dampness.value)
    game.draw(real,car)
    if(time>=hudAt){nearby();status()}
  }
  const start=locations.indexOf(opening)
  if(locations[start]==='second')shots.select('machine')
  const startupNotice=message
  travel(Math.max(0,start))
  if(startupNotice)note(startupNotice,5)
  tick(performance.now())
  signal.addEventListener('abort',()=>{
    if(locked())document.exitPointerLock()
    cancelAnimationFrame(frame);shots.dispose();audio.dispose();game.dispose()
  },{once:true})
  return {
    act:(command:Command)=>{
      act(command)
      if(!frozen)canvas.focus({preventScroll:true})
    },pause,travel,drop,
    savedDistrict:()=>shots.demolish.persistent&&shots.demolish.records.size>0,
    hold(key:Control,on:boolean){
      if(!on){held.delete(key);return}
      audio.wake()
      held.add(key)
      if(key==='fire')act(key)
    },
    stick(x:number,y:number){ax=x;ay=y;audio.wake()},
  }
}
