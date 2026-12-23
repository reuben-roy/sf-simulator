import {lookDrag} from './look'
import * as T from 'three'
import {type buildRoom} from './rooms'
import {type RoomView,clamp,type Spot} from './room-kit'
import {roomPath,accessible,type FloorPoint} from './room-path'
import {packingView} from './hotline'
import {asInstrument} from './tape'
import {colorAt,type Timing} from './eggs'
import {player,type World} from './world'
import type {createStreetSound} from './sound'
import type {Conditions} from './weather'

export type WalkIn=NonNullable<Awaited<ReturnType<typeof buildRoom>>>
export type Meal=Timing|'turn'|'serve'
type IndoorFrame={
  world:World
  audio:ReturnType<typeof createStreetSound>|null
  weather:Conditions
  busy:boolean
  covered?:boolean
  use:(key:string)=>void
  meal:(state:Meal|null)=>void
  serve:(id:string)=>void
  center:(key:string)=>void
}
const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const dist=(x:number,z:number)=>Math.sqrt(x*x+z*z)

export function walkIn(canvas:HTMLCanvasElement,house:WalkIn,read:()=>IndoorFrame,signal:AbortSignal) {
  const {k,camera,pan}=house
  const pose={...k.start},stick=[0,0],keys=new Set<string>()
  const view=canvas.parentElement!
  const position=new T.Vector3(),target=new T.Vector3(),line=new T.Raycaster()
  let time=0,last=0,frame=0,phase=0,focus='',picked='',focal=0,zoom=1,ready=false,moment=-1
  let aim:RoomView|undefined,undo:RoomView|undefined
  let examining:Spot|undefined
  let goal:FloorPoint|undefined
  let route:FloorPoint[]=[]
  let guided:{face:Spot;stop:()=>void;arrived:()=>void}|undefined
  function interrupt(){
    goal=undefined;route.length=0
    const prior=guided
    guided=undefined
    prior?.stop()
  }
  function lead(to:FloorPoint,face:Spot,arrived:()=>void,stop:()=>void){
    leaveTable()
    interrupt()
    stick[0]=stick[1]=0;keys.clear()
    route=roomPath(k,pose,to)
    goal=route.shift()
    guided={face,arrived,stop}
  }
  let pinned=false,beginCooking=false
  let prev:Meal|null=null
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function leaveTable(){
    if(pan?.state||beginCooking){
      pan?.clear()
      beginCooking=false
      prev=null
      read().meal(null)
    }
    if(undo)Object.assign(pose,undo)
    undo=undefined
    aim=undefined
    examining=undefined
    k.listening=0
    pinned=false
    focus=''
    zoom=1
    focal=0
  }
  function examine(item:Spot,meal=false){
    leaveTable()
    keys.clear()
    interrupt()
    stick[0]=stick[1]=0
    if(!item.eye)return
    undo={...pose}
    const [x,y,z]=item.eye
    const [tx,ty,tz]=item.at
    const distant=dist(x-pose.x,z-pose.z)>6.75||k.obscured(item.at,camera.position)
    if(!meal&&distant)Object.assign(pose,{x,y,z,yaw:Math.atan2(x-tx,z-tz),tilt:Math.atan2(ty-y,dist(tx-x,tz-z))})
    const h=dist(tx-x,tz-z)
    aim={x,y,z,yaw:Math.atan2(x-tx,z-tz),tilt:Math.atan2(ty-y,h)}
    if(item.ids[0]==='@inspect'&&k.clear(x,z))undo={...aim,y:k.start.y}
    if(asInstrument(item.ids[0]))aim.tilt-=canvas.clientWidth<canvas.clientHeight?.135:.188
    if(meal){aim.x=tx+.024;aim.z=tz+.431;aim.y=ty+.416;aim.tilt=-.876;aim.yaw=.04}
    if(item.ids[0]==='@actor'){
      k.listening=Number(item.key.slice(6))
      aim.yaw-=canvas.clientWidth>=720?.167:0
      aim.tilt+=canvas.clientWidth>=720?.082:-.081
    }
    examining=item
    focus=item.key
    beginCooking=meal
    pinned=true
    moment=time
  }
  function serve(){
    if(!pan?.state)return
    if(pan.state.flipped===-1)pan.flip(time)
    else if(time-pan.state.flipped>.91){
      const side=pan.state.side
      leaveTable()
      read().serve('egg:'+side)
    }
  }
  function cancel(){
    if(guided){interrupt();return true}
    if(pinned){
      leaveTable()
      return true
    }
    return false
  }
  let pointer=-1,u=0,v=0,total=0
  const pointerControl={signal}
  canvas.addEventListener('pointerdown',e=>{
    if(read().busy||k.task?.lock||beginCooking)return
    canvas.setPointerCapture(pointer=e.pointerId)
    total=0;u=e.clientX;v=e.clientY
  },pointerControl)
  canvas.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId||!canvas.hasPointerCapture(pointer)||read().busy||k.task?.lock)return
    const {left:dx,up:dy}=lookDrag(e.clientX-u,e.clientY-v,e.pointerType)
    u=e.clientX;v=e.clientY
    total+=Math.abs(dx)+Math.abs(dy)
    if(total>4&&!pan?.state){
      leaveTable()
      pose.yaw+=dx*.005
      pose.tilt=clamp(pose.tilt+dy*.0048,-1.284,1.16)
      interrupt()
    }
  },pointerControl)
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||read().busy||k.task?.lock||beginCooking||pan?.state)return
    if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
    e.preventDefault()
    leaveTable()
    pose.yaw+=lookDrag(-e.deltaX,0,'mouse').left*.004
    interrupt()
  },{passive:false,signal})
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointer||read().busy||k.task?.lock)return
    pointer=-1
    if(total>5)return
    if(pan?.state)return serve()
    if(cancel())return
    const rect=canvas.getBoundingClientRect()
    line.setFromCamera(new T.Vector2((e.clientX-rect.left)*2/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
    let found='',best=.17
    for(const m of k.task?.spots??k.hot.values()){
      const distance=line.ray.distanceToPoint(target.set(...m.at))
      if(distance<best&&view.querySelector<HTMLElement>('[data-spot="'+m.key+'"]')?.dataset.visible==='true'){found=m.key;best=distance}
    }
    if(found){(k.task??read()).use(found);return}
    const dir=line.ray.direction
    if(dir.y>=-.12)return
    const a=line.ray.at(-pose.y/dir.y,target)
    route=roomPath(k,pose,a);goal=route.shift()
  },pointerControl)
  window.addEventListener('blur',()=>{keys.clear();stick[0]=stick[1]=0;interrupt()},pointerControl)
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||k.task?.lock)return
    if(read().busy&&(!k.finder||k.finder.review||!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)))return
    const key=e.code
    if((key==='Escape'||key==='Backspace')&&cancel()){
      e.preventDefault();e.stopImmediatePropagation()
      return
    }
    if(!['KeyW','KeyA','KeyS','KeyD','KeyE','KeyR','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(key))return
    if(key==='Space'&&!pan?.state)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(pan?.state){if(key==='KeyE'||key==='Space')serve();return}
    if(key==='KeyE'){
      if(pinned)cancel()
      else if(picked)(k.task??read()).use(picked)
      return
    }
    if(key==='KeyR'){interrupt();leaveTable();Object.assign(pose,k.start);return}
    if(!k.finder)leaveTable()
    interrupt()
    keys.add(key)
  },{signal,capture:true})
  document.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  const markers=new Map<string,HTMLElement>()
  function project(){
    const width=canvas.clientWidth,height=canvas.clientHeight
    let nearest='',score=1e7
    for(const m of k.task?.spots??k.hot.values()){
      let el=markers.get(m.key)
      if(!el?.isConnected){
        el=view.querySelector<HTMLElement>('[data-spot="'+m.key+'"]')||undefined
        if(!el)continue
        markers.set(m.key,el)
      }
      position.set(...m.at)
      const len=position.distanceTo(camera.position)
      position.project(camera)
      const x=(position.x+1)*width*.5,y=(1-position.y)*height*.5
      const visible=!pinned&&!k.obscured(m.at,camera.position)&&(!m.range||len<m.range)&&position.z<1&&position.z>0&&x>15&&y>68&&x<width-15&&y<height-68
      if(el.dataset.visible!==String(visible))el.dataset.visible=String(visible)
      if(!visible)continue
      const value=dist(position.x*width/height,position.y+.036)+.029*len
      el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
      const side=x>width*.64?'left':x<width*.36?'right':'middle'
      if(el.dataset.side!==side)el.dataset.side=side
      if(value<score){score=value;nearest=m.key}
    }
    if(nearest!==picked){picked=nearest;read().center(nearest)}
  }
  function update(now:number){
    if(signal.aborted)return
    if(document.hidden){last=0;frame=requestAnimationFrame(update);return}
    const dt=last?Math.min(.082,(now-last)/1e3):0
    if(last&&dt<.014){frame=requestAnimationFrame(update);return}
    last=now
    time+=dt
    const live=read()
    if(live.covered){keys.clear();interrupt();stick[0]=stick[1]=0;frame=requestAnimationFrame(update);return}
    let moving=false
    const finder=k.finder
    const stopped=live.busy&&(!finder||finder.review)||k.task?.lock
    if(stopped){keys.clear();interrupt();stick[0]=stick[1]=0}
    const speaker=k.task?.speaker&&k.hot.get('actor-'+k.task.speaker)
    if(k.performance?.active){
      const reducedMotion=reduced||!k.band?.running
      const sec=k.band?.sec??0
      const progress=clamp((sec+1.4)/18.68,0,1)
      const track=1.007+(reducedMotion?0:.422*Math.sin(progress*Math.PI*1.95)*Math.sin(Math.PI*progress))
      const narrow=canvas.clientWidth<canvas.clientHeight*.89
      const distance=(narrow?3.011:3.61)-(reducedMotion?0:.35*Math.sin(progress*Math.PI))
      pose.x=1.298+Math.sin(track)*distance
      pose.z=.231+Math.cos(track)*distance
      pose.y=1.346+(reducedMotion?0:.245*(1-Math.cos(Math.PI*2*progress)))
      pose.yaw=track
      pose.tilt=Math.atan2(.897-pose.y,distance)-(narrow?.153:.082)
      zoom=narrow?.897:.812
      focal=distance
    }else if(speaker){
      const [x,y,z]=speaker.at
      const phone=canvas.clientWidth<720
      const f=reduced?1:1-Math.exp(-dt*6.56)
      const want=Math.atan2(pose.x-x,pose.z-z)-(phone?.044:.209)
      pose.yaw+=angle(want-pose.yaw)*f
      pose.tilt+=(Math.atan2(y+(phone?-.143:.051)-pose.y,dist(x-pose.x,z-pose.z))-pose.tilt)*f
      zoom+=((phone?.832:.715)-zoom)*f
      focal=Math.hypot(x-pose.x,y+.046-pose.y,z-pose.z)
    }else if(pinned&&aim){
      const f=reduced?1:1-Math.exp(-dt*10.7)
      const target=examining!
      const musical=asInstrument(target.ids[0])
      const ratio=canvas.clientWidth/Math.max(canvas.clientHeight,1)
      const film=target.ids[0]==='@film'
      const band=target.ids[0]==='@set'
      if(band){
        aim.yaw=ratio<.87?-.399:-.46
        aim.tilt=ratio<.87?-.221:-.152
      }
      const filmFill=Math.min(.58,ratio*.634,Math.max(.34,1-200/canvas.clientHeight))
      if(target.ids[0]==='@inspect')aim.tilt=Math.atan2(target.at[1]-aim.y,dist(target.at[0]-aim.x,target.at[2]-aim.z))-(ratio<.72?.185:0)
      if(film)aim.tilt=-.004-(canvas.clientHeight<510&&ratio>1.45?.006:.03/filmFill)
      const prep=target.ids[0]==='@trays'&&k.trays?packingView(canvas.clientWidth,canvas.clientHeight,k.trays.camera===0):undefined
      if(prep)Object.assign(aim,prep)
      const bench=target.ids[0]==='@bread'?k.bench?.layout(canvas.clientWidth,canvas.clientHeight):undefined
      const books=target.ids[0]==='@books'?k.books?.layout(canvas.clientWidth,canvas.clientHeight):undefined
      const coffee=target.ids[0]==='@latte'?k.counter?.layout(canvas.clientWidth,canvas.clientHeight):undefined
      const table=prep??bench??books??coffee??(target.ids[0]==='@peaches'?k.scale?.layout(canvas.clientWidth,canvas.clientHeight):target.ids[0]==='@watercolor'?k.easel?.layout(canvas.clientWidth,canvas.clientHeight):target.ids[0]==='@tiles'?k.tiles?.layout(canvas.clientWidth,canvas.clientHeight):undefined)
      if(bench){
        const cut=aim.x!==bench.x
        Object.assign(aim,bench)
        if(cut){Object.assign(pose,bench);zoom=bench.zoom}
      }
      if(table)aim.tilt=table.tilt
      const menu=target.ids[0]==='@menu'&&k.serving
      if(menu){
        const [x,y,z]=menu.point
        if(menu.active){
          aim.x=x+.044;aim.y=y+.381;aim.z=z+.391
          aim.tilt=-.714;aim.yaw=.111
        }else{
          aim.x=x-.1;aim.y=y+.654;aim.z=z+.802
          aim.yaw=ratio<.86?0:k.shop?.stall?-.243:-.362
          aim.tilt=ratio<.86?-.015:-.178
        }
      }
      const desired=menu?menu.active?(ratio<.87?1.043:.782):1:band?(ratio<.87?1.106:.821):k.listening?ratio<.87?.796:.731:table?table.zoom:film?2*Math.atan(.114/.482/filmFill)*180/Math.PI/(ratio<.87?79:61):musical?(canvas.clientWidth<canvas.clientHeight?musical==='bass'?1.145:1.036:.822):canvas.clientWidth<canvas.clientHeight?(beginCooking?.903:.956):beginCooking?.772:.748
      zoom+=(desired-zoom)*f
      pose.x+=(aim.x-pose.x)*f
      pose.y+=(aim.y-pose.y)*f
      pose.z+=(aim.z-pose.z)*f
      pose.tilt+=(aim.tilt-pose.tilt)*f
      pose.yaw+=angle(aim.yaw-pose.yaw)*f
      focal=menu?menu.active?.539:0:band||prep?0:bench&&k.bench?.baking?.557:Math.hypot(pose.x-target.at[0],pose.y-target.at[1],pose.z-target.at[2])
      if(beginCooking&&!pan?.state&&(reduced||time-moment>.36)){
        pan?.start(time)
        moment=time
      }else if(!beginCooking&&!live.busy&&time-moment>3.25)leaveTable()
      if(pan?.state){
        const step=time-pan.state.at
        const meal=pan.state.flipped<0?colorAt(step):time-pan.state.flipped>.91?'serve':'turn'
        if(prev!==meal){prev=meal;live.meal(meal)}
        view.style.setProperty('--heat',String(clamp(step/8.1,0,1)))
      }
    }else if(!stopped){
      const scale=finder?.zoom??1
      zoom+=(1/scale-zoom)*(reduced?1:1-Math.exp(-dt*14))
      focal=finder?.focus??0
      const down=(key:string)=>Number(keys.has(key))
      pose.yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*1.94/scale
      pose.tilt=clamp(pose.tilt+(down('ArrowUp')-down('ArrowDown'))*dt*1.34/scale,-1.28,1.2)
      const forward=down('KeyW')-down('KeyS')-stick[1],right=down('KeyD')-down('KeyA')+stick[0]
      let dx=right*Math.cos(pose.yaw)-forward*Math.sin(pose.yaw),dz=-Math.cos(pose.yaw)*forward-right*Math.sin(pose.yaw)
      if(forward||right)interrupt()
      if(goal){
        dx=goal.x-pose.x;dz=goal.z-pose.z
        if(dist(dx,dz)<.013){goal=route.shift();dx=dz=0}
      }
      if(guided){
        const [x,y,z]=guided.face.at
        const far=goal&&dist(dx,dz)>.47
        const want=far?Math.atan2(-dx,-dz):Math.atan2(pose.x-x,pose.z-z)
        const tilt=far?-.163:Math.atan2(y-pose.y,dist(x-pose.x,z-pose.z))
        const f=reduced?1:1-Math.exp(-dt*8.72)
        pose.yaw+=angle(want-pose.yaw)*f
        pose.tilt+=(tilt-pose.tilt)*f
        if(!goal&&Math.abs(angle(want-pose.yaw))<.028&&Math.abs(tilt-pose.tilt)<.035){
          const {arrived}=guided
          guided=undefined;arrived()
        }
      }
      const norm=dist(dx,dz)
      if(norm>(goal?.012:.073)&&dt>0){
        const rate=goal?Math.min(1,dt*(guided?2.473:1.89)/norm):dt*(finder?.917:1.853)/Math.max(1,norm)
        const ox=pose.x,oz=pose.z
        const nx=ox+dx*rate,nz=oz+dz*rate
        if(accessible(k,pose,{x:nx,z:nz})){
          pose.x=nx;pose.z=nz
        }else{
          if(k.clear(nx,oz))pose.x=nx
          if(k.clear(pose.x,nz))pose.z=nz
        }
        const travel=dist(pose.x-ox,pose.z-oz)
        moving=travel>.0001
        phase+=travel*3.81
        if(!moving)interrupt()
        else k.task?.walk?.()
      }
      const bob=reduced?0:moving?.017*Math.sin(phase*2):.003*Math.sin(time*1.7)
      pose.y+=(k.start.y+bob-pose.y)*Math.min(1,dt*12)
    }
    const lp=k.hot.get('music')?.at
    const distance=lp?dist(pose.x-lp[0],pose.z-lp[2]):0
    const volume=player(live.world).marks.playing>live.world.now&&lp ? .71/(1+distance*.192):0
    const panValue=lp?((lp[0]-pose.x)*Math.cos(pose.yaw)-(lp[2]-pose.z)*Math.sin(pose.yaw))/Math.max(distance,1):0
    const bus=k.band?.frame(now*.001,!!k.performing)
    const bandX=k.kind==='parish'?-2.188:2.077,bandZ=k.kind==='parish'?-2.666:-1.629
    const near=dist(bandX-pose.x,bandZ-pose.z)
    const band=k.band&&bus?{sec:k.band.sec,gain:k.band.active?.697:.514/(1+near*.079),pan:.54*((bandX-pose.x)*Math.cos(pose.yaw)+(pose.z-bandZ)*Math.sin(pose.yaw))/Math.max(near,1)}:undefined
    const spill=k.leak?.open?{volume:1/(1+.204*dist(k.leak.x-pose.x,k.leak.z-pose.z)),pan:clamp(((k.leak.x-pose.x)*Math.cos(pose.yaw)-(k.leak.z-pose.z)*Math.sin(pose.yaw))*.21,-.8,.8)}:undefined
    live.audio?.update({band,spill,mode:k.kind==='camp'?'foot':'room',speed:0,cabin:k.kind!=='camp',wet:live.weather===2||live.weather===4,night:house.night(),phase,moving,reel:k.reel?.running,record:volume,pan:.765*panValue})
    k.service?.sway(phase,moving,canvas.clientWidth/canvas.clientHeight,pose.tilt)
    house.draw(time,pose,live.world,live.weather,zoom,focal)
    if(finder?.release){
      const snap=finder.release
      finder.release=undefined
      snap()
    }
    if(k.tiles?.active)k.tiles.position(camera,view.querySelectorAll<HTMLElement>('[data-mahjong]'),canvas.clientWidth,canvas.clientHeight)
    project()
    if(!ready){ready=true;canvas.dataset.ready='true'}
    canvas.dataset.x=pose.x.toFixed(2)
    canvas.dataset.z=pose.z.toFixed(2)
    canvas.dataset.yaw=pose.yaw.toFixed(4)
    canvas.dataset.tilt=pose.tilt.toFixed(4)
    canvas.dataset.look=focus
    frame=requestAnimationFrame(update)
  }
  frame=requestAnimationFrame(update)
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true})
  function play(x:number,y:number,strike:(n:number)=>void){
    const r=canvas.getBoundingClientRect()
    line.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-2*(y-r.top)/r.height),camera)
    if(!k.performing)return
    const n=k.pad[k.performing]?.(line)
    if(n!==undefined)strike(n)
  }
  return {stick,examine,cancel,serve,play,lead,pose,focused:()=>picked,reset:()=>{interrupt();leaveTable();Object.assign(pose,k.start)}}
}
