// Test-only browser entry. The runner substitutes this for main.js. It
// uses the production scene, hit handler, WASM, district stream, saves and
// draw loop. The only scripted inputs are camera position and impacts.
import * as T from 'three'
import {restrike,corner,oldSave} from './restrike'
import {stage} from '../src/breakaway/stage'
import {Pilot} from '../src/breakaway/pilot'
import {weapons} from '../src/breakaway/weapons'
import {stuntAudio} from '../src/breakaway/sound'
import {siteFor} from '../src/structures/catalog'
import {world,type V} from '../src/structures/model'
import {ground} from '../src/terrain'
import {buildLayout} from '../src/structures/lattice'

const vec=(p:V)=>new T.Vector3(...p)
async function start(){
  const canvas=document.createElement('canvas')
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%'
  document.body.append(canvas)
  const params=new URLSearchParams(location.search)
  const name=params.get('case')!
  if(name==='legacy'||name==='posts'||name==='saved')await oldSave(name!=='legacy')
  const game=await stage(canvas)
  const {lot,camera,renderer}=game
  renderer.info.autoReset=false
  const pilot=new Pilot(lot)
  const audio=stuntAudio()
  const shots=await weapons(game,pilot,audio,msg=>{throw Error(msg)})
  const rig=shots.demolish
  const {stats,records}=rig
  const street=name==='street'||name==='explore'
  const span=name==='bridge'||name==='overpass'
  const streetX=2246.97,streetZ=-1159.28
  const again=['restrike','legacy','posts','saved'].includes(name)
  const cx=again?corner[0]:street?streetX:span?3950:3790
  const cz=again?corner[1]:street?streetZ:span?2930:2700
  const find=(x:number,z:number)=>[...lot.targets.values()].find(t=>t.x===x&&t.z===z)!
  function locate(x:number,z:number,initial=false){
    if(!game.stream(x,z,initial))return false
    pilot.reset(new T.Vector3(x,lot.height(x,z,Infinity)+1,z),-2.65,.15)
    return true
  }
  locate(cx,cz,true)
  const tower=find(cx,cz)
  const post=[...lot.targets.values()].filter(t=>t.kind==='mast').sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz))[0]
  const target=street?post:tower
  const site=target&&siteFor(target)
  const replay=again?restrike(game,pilot,shots,name,site):undefined
  const startTime=performance.now()
  const times:number[]=[],costs:number[]=[],solver:number[]=[]
  let last=0,epoch=0,flight=0,maxBodies=0,maxCalls=0,settle=0,ticks=0
  const tail=new Map<number,{time:number;pose:number[]}[]>()
  let streamed=false,returned=false,wasActive=false
  let phase='warm'
  const actions:{time:number;act:()=>void}[]=[]
  const impact=(at:number,x:number,z:number,u:number,y:number,v:number,amount=1)=>{
    actions.push({time:at,act(){
      const hit=find(x,z)
      if(!hit)throw Error('Requested test piece missing at '+[x,z])
      shots.hit(lot.resolve(hit),vec(world(siteFor(lot.resolve(hit)),[u,y,v])),amount)
    }})
  }
  function tip(x:number,z:number,sign:number,time:number,y=1.4){
    impact(time,x,z,12*sign,y,0)
    impact(time+.47,x,z,12*sign,y,0)
  }
  switch(name){
    case 'legacy':case 'saved':case 'posts':case 'restrike':actions.push(...replay!.plan);break
    case 'explore':break
    case 'partial':impact(.7,cx,cz,12,1.1,9);break
    case 'left':tip(cx,cz,-1,.56);break
    case 'right':case 'cascade':case 'stream':tip(cx,cz,1,.56);break
    case 'symmetric':
      for(const c of buildLayout(site).columns)impact(.72,cx,cz,c.x,1.1,c.z)
      break
    case 'progressive':tip(cx,cz,1,.7,47.5);break
    case 'multiple':tip(cx,cz,1,.7);tip(3712,2680,-1,.7);tip(3888,2646,1,.7);break
    case 'bridge':case 'overpass':{
      const z=name==='bridge'?2930:2892
      for(const u of [-4.3,4.3])impact(u<0?.7:1.28,3950,z,u,2,-15)
      break
    }
    case 'street':impact(.62,post.x,post.z,0,.85,0);break
    case 'materials':
      for(const x of [3832,3858])impact(.82,x,2700,8,1.1,0)
      impact(.82,cx,cz,12,1.1,9)
      break
    default:throw Error('Unrecognized scenario '+name)
  }
  actions.sort((a,b)=>a.time-b.time)
  const clearAt=replay&&actions.length?actions.at(-1)!.time+.76:0
  let running=false,finished=false,requested=false
  function frame(now:number){
    if(finished)return
    const ms=last?now-last:16.67
    const dt=Math.min(.074,ms/1000);last=now
    const t=running?(now-epoch)/1e3:0
    const begin=performance.now()
    while(actions.length&&running&&t>=actions[0].time)actions.shift()!.act()
    if(name==='stream'&&t>3.1&&!streamed){
      if(!requested){lot.request(streetX,streetZ);requested=true}
      streamed=locate(streetX,streetZ)
      if(streamed)requested=false
    }else if(name==='stream'&&t>6.16&&streamed&&!returned){
      if(!requested){lot.request(cx,cz);requested=true}
      returned=locate(cx,cz)
    }
    const remote=streamed&&!returned
    const p=pilot.p
    game.pose(pilot,dt,t,shots.recoil)
    const wide=name==='multiple'
    const far=wide?253:154
    let eye:V=[cx-65+t*.85,46+t*.45,cz+far]
    let aim:V=[cx+(name==='left'?-28:23),39,cz]
    if(name==='partial'){eye=[cx+31-t*.6,9.2,cz+24];aim=[cx+8,12,cz+6]}
    if(name==='symmetric'){eye=[cx+50-t*1.3,50,cz+120];aim=[cx,41,cz]}
    if(name==='progressive'){eye=[cx+61,47,cz+126];aim=[cx+12,49,cz]}
    if(name==='materials'){eye=[3830,12,2756-t*.65];aim=[3821,14,2700]}
    if(wide){aim=[3794,37,2695];eye[1]=96}
    if(span){eye=[4009-t,19,2962-t*2];aim=[3950,10,name==='bridge'?2930:2892]}
    if(street&&name==='street'){eye=[post.x+8,post.bottom+5,post.z+9];aim=[post.x,post.bottom+3.6,post.z]}
    if(remote||name==='explore'){
      eye=[streetX+8*Math.sin(t*.39),p.y+5,streetZ+4*Math.cos(t*.52)]
      aim=[streetX-4,p.y+7,streetZ-41]
    }
    if(!replay){
      camera.position.fromArray(eye)
      camera.lookAt(...aim)
      game.avatar.root.visible=false
    }
    shots.step(dt,dt)
    renderer.info.reset()
    game.draw(dt)
    if(running){
      phase=actions.length||t<clearAt?'loading':rig.busy?'active':'settled'
      if(rig.busy)wasActive=true
      if(phase==='active')settle=0
      if(wasActive&&phase==='settled'&&!settle)settle=t
      maxBodies=Math.max(maxBodies,stats.active)
      maxCalls=Math.max(maxCalls,renderer.info.render.calls)
      if(t>.12&&ms>0){times.push(ms);costs.push(performance.now()-begin);solver.push(stats.stepMs)}
      if(t>3&&!actions.length&&stats.active)flight=t
      if(t>24&&ticks%20===0)for(const s of records.values())for(const p of s.pieces){
        if(p.sleeping){tail.delete(p.id);continue}
        const path=tail.get(p.id)??[]
        path.push({time:t,pose:[...p.p,...p.q,...p.v,...p.w]})
        if(path.length>12)path.shift()
        tail.set(p.id,path)
      }
      ticks++
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  const inspect=()=>[...records.values()].map(s=>({
    id:s.site.id,kind:s.site.kind,material:s.site.material,original:s.site.size[1],height:s.state.top,damage:s.state.damage.length,
    pieces:s.pieces.length,awake:s.pieces.filter(p=>!p.sleeping).length,
    finite:s.pieces.every(p=>[...p.p,...p.q,...p.v,...p.w].every(Number.isFinite)),
    min:s.pieces.length?Math.min(...s.pieces.map(p=>p.p[1]-ground(p.p[0],p.p[2]))):0,
    dx:s.pieces.length?s.pieces.reduce((v,p)=>v+p.p[0]-s.site.base[0],0)/s.pieces.length:0,
  }))
  Object.assign(window,{trial:{
    run(){audio.wake();running=true;epoch=performance.now()},
    status:()=>({ticks,seconds:(performance.now()-epoch)/1000,stats,phase,settle}),
    inspect:()=>replay?.result(),
    stop(){
      rig.flush();finished=true
      return {name,times,costs,solver,stats,settle,flight,maxBodies,maxCalls,records:inspect(),
        moving:[...records.values()].flatMap(s=>s.pieces.filter(p=>!p.sleeping).map(p=>({...p,history:tail.get(p.id)}))),
        streamed,returned,replay:replay?.result(),readyMs:epoch-startTime}
    },
  }})
}
start().catch(e=>{setTimeout(()=>{throw e})})
