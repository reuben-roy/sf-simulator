import * as T from 'three'
import {RoomKit} from './room-kit'
import {Form} from './workshop'
import {sleeve} from './wardrobe'
import {bytes,inflate,sculptures} from './pack'
import {seeded} from './terrain'

export function sculptedHands(k:RoomKit,path:string,parents:T.Group[]){
  const ready=loadHands(k.world.lead,path,parents,k.bare,()=>k.aborted,g=>k.own(g))
  k.setups.push(ready)
  return ready
}

export function loadHands(lead:number,path:string,parents:T.Group[],skin:T.Material,aborted:()=>boolean,own?:(g:T.BufferGeometry)=>void){
  const {tone}=sleeve(lead)
  return bytes(path).then(inflate).then(buf=>{
    if(aborted())return
    const next=sculptures(buf)
    const r=seeded(9418)
    for(const parent of parents){
      const {pos,geometry:g}=next()
      own?.(g)
      const warm=new T.Color(tone).multiply(new T.Color(1.13,.871,.84))
      const base=new T.Color(tone)
      const colors=new Float32Array(pos.length)
      for(let i=0;i<pos.length;i+=3){
        const glow=Math.min(1,Math.max(0,(.083-Math.abs(pos[i]))*10))
        base.clone().lerp(warm,glow).multiplyScalar(.817+.112*r()).toArray(colors,i)
      }
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      const mesh=new T.Mesh(g,skin)
      mesh.castShadow=mesh.receiveShadow=true
      parent.add(mesh)
    }
  })
}

export function bassHands(k:RoomKit,guitar:T.Group){
  const fret=new T.Group(),pluck=new T.Group()
  guitar.add(fret,pluck)
  sculptedHands(k,'bass-hands.bin',[fret,pluck])
  const {tone,cloth}=sleeve(k.world.lead)
  const nail=new T.Color(tone).lerp(new T.Color(0xffd4bf),.283).getHex()
  const a=new Form(),b=new Form()
  for(let j=0;j<4;j++){
    a.oval([[-.003,.007,-.01,-.023][j],[.031,.009,-.011,-.031][j],.0768-j*.00062],[.007,.0064,.0017],nail,[0,.291,.096])
    b.oval([[-.01,-.016,-.006,.002][j],[.023,.003,-.017,-.037][j],.0655],[.003,.006,.0071],nail,[0,-.326,.011])
  }
  b.oval([.024,.052,.066],[.0094,.006,.004],nail,[.24,-.42,0])
  a.oval([.038,.065,.006],[.008,.007,.002],nail,[0,.24,-.11])
  a.path([[-.134,.021,.044],[-.195,.05,.095],[-.316,.038,.258],[-.457,.102,.764]],.048,cloth,26,.102)
  b.path([[.137,-.086,.147],[.194,-.137,.205],[.196,-.224,.466],[.107,-.412,.741]],.051,cloth,26,.11)
  for(let j=0;j<4;j++){
    const c=j===2?0xd7cdb5:cloth
    const d=.009*j
    a.rod([-.108-d,.012+d*.26,.027+d*.724],[-.117-d,.01434+d*.26,.03351+d*.724],.037+d*.42,c,26,.041+d*.36)
    b.rod([.104+d,-.049-d,.127+d*.65],[.113+d,-.058-d,.13285+d*.65],.039+d*.439,c,26,.04+d*.452)
  }
  k.mesh(a,k.bare,fret);k.mesh(b,k.bare,pluck)
  let last=-10,x=0,y=.75
  function play(t:number,key:number,position:number){
    last=t
    x=.016*(key-1.5)
    y=Math.min(.893,position)-.032
  }
  function update(t:number,dt:number,active:boolean){
    fret.visible=pluck.visible=active
    if(!active){fret.position.y=.724;return}
    const scale=1-Math.exp(-dt*25)
    const age=t-last
    const tap=Math.exp(-age*18)*Math.sin(48*age)
    const dy=y-fret.position.y
    const dx=x-pluck.position.x
    fret.position.y+=dy*scale
    fret.position.z=.003*Math.sin(t*1.3)+Math.abs(dy)*.039
    fret.rotation.y=-.073*tap
    pluck.position.set(pluck.position.x+dx*scale+.023*tap,.204+.0027*Math.sin(t*2.6),.008-.007*tap)
    pluck.rotation.y=.119*tap
    pluck.rotation.z=.016*Math.sin(t*1.7)-.054*tap
  }
  return {play,update}
}
