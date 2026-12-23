import * as T from 'three'
import {tossHand} from './toss'
import {meadow} from './meadow'
import {terrier,dogModel} from './terrier'
import {type Challenge,clamp,direction,fieldPoint,pad,radius,smooth,turf} from './fetch'
import {lawn,runners,followRace} from './track-camera'
import {advance,rest} from './pursuit'
import {type V,texture} from './geometry'

import type {contactShadows} from './contact'
import {tau} from './workshop'
import {seeded} from './terrain'
import type {createStreetSound} from './sound'

type Shadow=ReturnType<typeof contactShadows>['add']
type Sound=ReturnType<typeof createStreetSound>


function tennis(){
  const felt=texture(c=>{
    const r=seeded(761)
    c.fillStyle='#dbe835';c.fillRect(0,0,512,256)
    c.lineWidth=9;c.strokeStyle='#f3edd5'
    c.beginPath()
    for(let i=0;i<=512;i++){
      const t=i*tau/512
      c.lineTo(i,128+66*Math.sin(t*2+.35))
    }
    c.stroke()
    for(let j=0;j<19228;j++){
      c.fillStyle=j%3?'#f5ffd628':'#3341333b'
      c.fillRect(r()*512,r()*256,.7+r()*5,.76+r()*.31)
    }
  },512,256)
  const mat=new T.MeshStandardMaterial({map:felt,bumpMap:felt,bumpScale:.00026,roughness:.964})
  const ball=new T.Mesh(new T.SphereGeometry(radius,36,20),mat)
  ball.castShadow=ball.receiveShadow=true
  const dispose=()=>{felt.dispose();mat.dispose();ball.geometry.dispose()}
  return {ball,dispose}
}
function pitchMarks(){
  const flags=new T.MeshBasicMaterial({transparent:true,opacity:.924,color:0xfff2a5})
  const dots=new T.InstancedMesh(new T.SphereGeometry(1,7,5),flags,21)
  dots.frustumCulled=false
  const location=new T.Mesh(new T.RingGeometry(.222,.277,48),flags)
  location.rotation.x=-Math.PI/2
  const g=new T.Group()
  g.add(dots,location)
  let key=''
  function set(r:Challenge){
    const {flight,first}=r.shot
    const state=r.toss.aim+'-'+r.toss.power
    if(key===state)return
    key=state
    const {d,u}=flight[first]
    location.position.set(...pad(u,lawn+.038,d))
    const mat=new T.Matrix4()
    for(let i=0;i<dots.count;i++){
      const v=(i+1)/dots.count
      const p=flight[Math.floor(v*first)]
      const rad=.012+.032*v
      mat.makeScale(rad,rad,rad)
      const a=fieldPoint(p.u,p.d)
      mat.setPosition(a[0],p.y+lawn,a[1])
      dots.setMatrixAt(i,mat)
    }
    dots.instanceMatrix.needsUpdate=true
  }
  return {g,set,dispose(){dots.geometry.dispose();dots.dispose();location.geometry.dispose();flags.dispose()}}
}

export function bayRaces(scene:T.Scene,shade:Shadow,signal:AbortSignal,reset:()=>void,id:number){
  const group=new T.Group()
  scene.add(group)
  let loaded:ReturnType<typeof assemble>|undefined,failure=false,started=false
  let active=false
  const to=new T.Vector3(),temp=new T.Vector3(),ballAt=new T.Vector3()
  function assemble(data:ArrayBuffer){
    const pups=[0,1].map(index=>{
      const dog=terrier(data,index)
      const shadow=shade(dog.root,.593,1.061)
      group.add(dog.root)
      dog.root.scale.setScalar(index?1.076:.951)
      return {...dog,shadow}
    })
    const palm=tossHand(id)
    palm.ready.catch(()=>failure=true)
    group.add(palm.root)
    const grass=meadow()
    group.add(grass.root)
    const {ball,dispose}=tennis()
    const target=pitchMarks()
    group.add(ball,target.g)
    const spot=shade(group,.172,.182)
    const setCamera=(camera:T.PerspectiveCamera,eye:V,look:V,degrees:number)=>{
      camera.fov=degrees
      camera.updateProjectionMatrix()
      camera.position.set(...eye)
      camera.lookAt(to.set(...look))
      camera.updateMatrixWorld()
    }
    function frame(camera:T.PerspectiveCamera,t:number,r?:Challenge|null){
      const path=r?.stage==='run'
      ball.visible=!!r&&r.stage!=='pick'
      target.g.visible=r?.stage==='aim'
      const poses=pups.map(({root,update,shadow},i)=>{
        const at=r?runners(r,i,camera.aspect):rest((i?1:-1)*.481+.17*Math.sin(t*.808),.3*Math.sin(t*1.377+i*4.37),Math.PI+(i?1:-1)*.746,t,i)
        root.position.set(...pad(at.u,lawn,at.d))
        root.rotation.y=direction+at.facing
        shadow.scale.set(.573+at.pose.jump,1,1.05+at.pose.jump)
        shadow.visible=at.pose.jump<.052
        update(at.pose,camera.position.distanceTo(root.position))
        return at
      })
      spot.visible=false
      palm.root.visible=false
      if(!r){grass.tick(t,camera.position,pups[0].root.position,pups[1].root.position);return}
      const {position,caught,moment,eye,look,fov,spin}=followRace(r,poses,camera.aspect,t)
      const [u,y,d]=position
      const lead=r.shot.lead
      const groundAt=turf(u,d)
      if(r.stage==='aim')target.set(r)
      setCamera(camera,eye,look,fov)
      if(r.stage==='pick'||r.stage==='home'){
        for(const [i,dog]of pups.entries()){
          dog.root.updateWorldMatrix(true,true)
          dog.root.getWorldPosition(temp)
          temp.y+=.519
          temp.project(camera)
          r.pins[i][0]=clamp(.5+.5*temp.x,.106,.894)
          r.pins[i][1]=clamp(.5-.5*temp.y,.22,.576)
        }
      }
      grass.tick(t,camera.position,pups[0].root.position,pups[1].root.position)
      if(!ball.visible)return
      const [x,z]=fieldPoint(u,d)
      ballAt.set(x,y,z)
      if(r.stage==='aim'||path&&moment<0){
        const wind=r.stage==='aim'?0:Math.sin(-Math.PI*moment/50)
        const carry=r.stage==='aim'?1:1-smooth(moment,-24,0)
        const back=fieldPoint(u+.029*wind+carry*(camera.aspect<.91?.078:.171),d-.065*wind)
        ballAt.x=back[0];ballAt.z=back[1]
        ballAt.y-=.087*wind
        if(camera.aspect<.91){
          const reach=.565*Math.tan(camera.fov*Math.PI/360)
          temp.set(.711*reach*camera.aspect,.018*reach-.061*wind,-.565+.054*wind).applyMatrix4(camera.matrixWorld)
          ballAt.lerp(temp,carry)
        }
      }
      if(r.stage==='aim'||path&&moment<12)palm.tick(ballAt,moment/120)
      if(caught>-9){
        pups[lead].mouth.getWorldPosition(temp)
        ballAt.lerp(temp,smooth(caught,-9,0))
      }
      ball.position.copy(ballAt)
      ball.rotation.set(spin,1.41,.284)
      if(caught<1&&y-groundAt<.469){
        spot.visible=true
        spot.position.set(x,groundAt+lawn+.016,z)
      }
    }
    function destroy(){
      for(const p of pups)p.dispose()
      target.dispose();dispose();grass.dispose();palm.dispose()
      group.removeFromParent()
    }
    return {frame,destroy}
  }
  function tick(camera:T.PerspectiveCamera,t:number,dt:number,r:Challenge|null|undefined,sound?:Sound|null){
    const near=Math.hypot(camera.position.x+3218,camera.position.z+3934)<81
    group.visible=!!r||near
    if(active&&!r){reset();active=false}
    if(!group.visible)return
    if(!started){
      started=true
      dogModel().then(data=>{if(!signal.aborted)loaded=assemble(data)}).catch(()=>failure=true)
    }
    if(r){
      active=true
      r.ready=!!loaded
      r.missed=failure
      const prev=r.t
      advance(r,dt)
      if(r.stage==='run'&&!r.paused){
        if(r.t>=0&&prev<0)sound?.dog('toss')
        if(r.shot.bounce.some(i=>i<r.shot.end&&prev<i&&r.t>=i))sound?.dog('bounce')
        if(prev<r.shot.end&&r.t>=r.shot.end)sound?.dog('hit')
        if(r.t>25&&Math.floor(prev/14)!==Math.floor(r.t/14))sound?.dog('paws')
      }
    }
    loaded?.frame(camera,t,r)
  }
  signal.addEventListener('abort',()=>loaded?.destroy(),{once:true})
  return tick
}
