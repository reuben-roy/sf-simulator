import * as T from 'three'
import {gulls,nearWater} from './gulls'
import {strand} from './footprints'
import {views} from './vistas'
import type {World} from './world'
import {ground} from './terrain'
import type {contactShadows} from './contact'
import {makeFigure} from './figures'
import {fly,type Flight} from './flight'
import {deltaKite,winder} from './kite'

type Shadow=ReturnType<typeof contactShadows>['add']

function localKites(park:boolean,shade:Shadow){
  const root=new T.Group()
  const patterns=[
    [0x35617c,0xeac979,0x243546],
    [0xc06a28,0xffdd74,0x7b2420],
    [0x097f84,0xe6d28b,0x21444e],
    [0xcb472e,0xf5c26a,0x762717],
  ]
  const positions=park?
    [[-3221,-3952,.334,26],[-3241,-3941,.15,49],[-3186,-3961,.16,39]]:
    [[-7998,1007,.262,35],[-8008,1039,.194,41],[-8034,1008,.451,61],[-7994,1027,.369,27]]
  const heading=views[park?'field':'shore'][2]
  const players=positions.map(([x,z,angle,line],i)=>{
    const [red,cream,trim]=patterns[i]
    const rig=deltaKite(red,cream,trim)
    const person=makeFigure([-5,-4,-8,-7][i])
    const base=ground(x,z)-.071
    const eye=heading+[.12,-.127,-.21,.152][i]
    person.root.position.set(x,base,z)
    person.root.rotation.y=eye
    shade(person.root,.98,.665)
    const from=new T.Vector3()
    root.add(rig.root,person.root)
    function tick(t:number){
      const gust=.258*Math.sin(t*.831+1.47*i)+.106*Math.sin(t*1.781+i)
      const sway=eye+Math.sin(t*.421+i*3.73)*.242+gust*.14
      const pitch=angle+.072*Math.sin(t*.572+2.1*i)+.06*gust
      const roll=.276*Math.sin(t*.86+2.4*i)-.14*Math.cos(t*.35+i)
      from.set(.061+gust*.21,1.256+.15*pitch,.45)
      person.fly(t,pitch,gust,from)
      from.z+=.036
      from.applyQuaternion(person.root.quaternion).add(person.root.position)
      rig.place(from,pitch,sway,line,roll,t+i*2.79,.66+gust*.505)
    }
    return {tick,dispose:person.dispose}
  })
  return {root,tick:(t:number)=>players.forEach(p=>p.tick(t)),dispose:()=>players.forEach(p=>p.dispose())}
}

export function breeze(scene:T.Scene,shade:Shadow,lead:number,signal:AbortSignal,reset:()=>void){
  const group=new T.Group()
  scene.add(group)
  let east:ReturnType<typeof localKites>|undefined
  let west:ReturnType<typeof localKites>|undefined
  let hero:ReturnType<typeof pilot>|undefined
  let birds:ReturnType<typeof gulls>|undefined
  let flying=false
  let prints:ReturnType<typeof strand>|undefined
  function pilot(){
    const rig=deltaKite(0xce321c,0x203446,0xffc85c,true)
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    const reel=winder(lead,mat,()=>signal.aborted)
    const art=new T.Group()
    art.add(rig.root,reel.wrist)
    group.add(art)
    let aim=0,heading=0,last=Infinity
    function update(k:Flight,dt:number,camera:T.PerspectiveCamera){
      fly(k,dt)
      const portrait=camera.aspect<.84
      const bearing=views.shore[2]
      const range=k.line
      const angle=k.angle
      if(k.elapsed<last){aim=angle-(portrait?.227:.187);heading=k.heading*(portrait?.897:.692)}
      last=k.elapsed
      const f=1-Math.exp(-dt*6.5)
      aim+=(angle-(portrait?.227:.187)-aim)*f
      heading+=(k.heading*(portrait?.897:.692)-heading)*f
      camera.fov=portrait?68:54
      camera.updateProjectionMatrix()
      camera.rotation.set(aim,Math.PI+bearing-heading,.013*k.bank,'YXZ')
      const start=reel.move(camera,k)
      rig.place(start,k.angle,bearing-k.heading,range,k.bank,k.elapsed,k.load)
    }
    return {art,update,sign:reel.sign}
  }
  function tick(t:number,dt:number,camera:T.PerspectiveCamera,w:World,px:number,pz:number,moving:boolean,k?:Flight|null){
    const {x,z}=camera.position
    const beach=Math.abs(x+8000)<246&&Math.abs(z-1021)<196
    const park=Math.abs(x+3212)<233&&Math.abs(z+3930)<183
    if(!birds&&nearWater(x,z)){birds=gulls();group.add(birds.root)}
    birds?.tick(t,x,z)
    if(beach&&!prints){prints=strand();group.add(prints.mesh)}
    prints?.walk(px,pz,moving)
    if(beach&&!west){west=localKites(false,shade);group.add(west.root)}
    if(park&&!east){east=localKites(true,shade);group.add(east.root)}
    if(west){west.root.visible=beach;if(beach)west.tick(t)}
    if(east){east.root.visible=park;if(park)east.tick(t)}
    if(k&&!hero)hero=pilot()
    if(hero){
      hero.art.visible=!!k
      if(k){
        if(!flying)hero.sign(w)
        hero.update(k,dt,camera)
        flying=true
      }
      else if(flying){flying=false;reset()}
    }
  }
  signal.addEventListener('abort',()=>{west?.dispose();east?.dispose()},{once:true})
  return {tick}
}
