import * as T from 'three'
import {texture} from '../geometry'
import {Form,tau} from '../workshop'

// The panel follows the curvature of the delivery van above its rub rail.
function livery(){
  const paint=texture(c=>{
    c.fillStyle='#fff6d9'
    c.font='900 157px system-ui'
    c.fillText('RESCUE',38,181,725)
    c.fillStyle='#ffc663'
    c.font='800 47px system-ui'
    c.fillText('S A N   F R A N C I S C O',46,243,670)
    c.fillRect(752,63,5,176)
    c.font='900 131px system-ui'
    c.fillText('07',795,194,191)
    c.fillStyle='#fff6d9'
    c.fillRect(0,272,1024,9)
    for(let x=-32;x<1100;x+=74){
      c.fillStyle='#ffd444'
      c.beginPath();c.moveTo(x,320);c.lineTo(x+36,320)
      c.lineTo(x+69,287);c.lineTo(x+33,287);c.fill()
    }
  },1024,320)
  paint.wrapT=paint.wrapS=T.ClampToEdgeWrapping
  const panel=new Form()
  for(const side of [-1,1])panel.grid(5,8,(u,v)=>{
    const y=1.015+.746*v,z=-1.079-side*(u-.5)*2.44
    const width=.99-.119*v-.028*v*v-.008*v*v*v+.005*z
    return [side*width,y,z]
  },0xffffff)
  return panel.mesh(new T.MeshLambertMaterial({map:paint,alphaTest:.4,side:T.DoubleSide}),'Engine lettering',false)
}
export function rescueKit(van:T.Group){
  const shell=new Form()
  const carbon=0x202129
  for(const z of [-2.05,.5]){
    shell.box([0,2.085,z],[1.47,.064,.266],carbon)
    shell.box([0,2.179,z],[1.44,.033,.246],0x33373e)
    for(const side of [-1,1])shell.box([side*.49,2.035,z],[.086,.098,.19],carbon)
  }
  shell.box([0,2.089,-.591],[.878,.087,1.14],0xd3d7cf)
  for(let j=0;j<7;j++)shell.box([0,2.138,-.956+.127*j],[.672,.016,.061],0x535454)
  const trim=shell.mesh(new T.MeshLambertMaterial({vertexColors:true}),'Rack')
  const panel=livery()
  van.add(trim,panel)

  const spot=texture(c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#fff');g.addColorStop(.16,'#ffffffad')
    g.addColorStop(.43,'#ffffff38');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  },64,64)
  const plane=new T.PlaneGeometry(4.2,5.2)
  plane.rotateX(-Math.PI*.5)
  const lamps=[-1,1].map(sign=>{
    const lens=new Form(),tint=sign>0?0xff280b:0xff9623
    const flare=new T.SpriteMaterial({map:spot,color:tint,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
    for(const z of [-2.05,.5]){
      const x=sign*(z>0?1:-1)
      for(let i=0;i<3;i++)lens.box([x*(.132+.235*i),2.139,z],[.216,.095,.239],0xffffff)
      const halo=new T.Sprite(flare)
      halo.scale.set(1.82,1.05,1)
      halo.position.set(x*.64,2.176,z)
      van.add(halo)
    }
    const glow=new T.MeshBasicMaterial({color:tint,vertexColors:true,toneMapped:false})
    const bar=lens.mesh(glow,'Warning lights',false)
    const pool=new T.MeshBasicMaterial({color:tint,map:spot,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
    const spill=new T.Mesh(plane,pool)
    spill.position.set(sign*1.36,.024,sign*.84)
    van.add(bar,spill)
    return {flash(f:number){
      glow.color.setHex(tint).multiplyScalar(.35+f*2.98)
      flare.opacity=f*.88;pool.opacity=f*.32
    },dispose(){
      bar.geometry.dispose();glow.dispose();flare.dispose();pool.dispose()
    }}
  })
  const base=new Form()
  base.box([0,.027,0],[.41,.054,.41],carbon)
  for(const [lo,hi,color] of [[.052,.29,0xff4a0c],[.29,.386,0xf6f5e8],[.386,.449,0xff4a0c],[.449,.552,0xf6f5e8],[.552,.66,0xff4a0c]]){
    base.grid(14,1,(t,v)=>{
      const h=lo+(hi-lo)*v,r=.17-.211*h
      return [Math.sin(t*tau)*r,h,Math.cos(t*tau)*r]
    },color)
  }
  const cone=base.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Safety cone')
  return {cones:[cone,cone.clone(),cone.clone()],
    flash(time:number,reduced:boolean){
      const phase=Math.sin(time*7.15)
      lamps[0].flash(reduced?.47:Math.min(1,Math.max(0,.28+phase)))
      lamps[1].flash(reduced?.47:Math.min(1,Math.max(0,.28-phase)))
    },
    dispose(){
      for(const lamp of lamps)lamp.dispose()
      spot.dispose();plane.dispose()
      for(const o of [cone,trim,panel]){
        o.geometry.dispose()
        const material=o.material as T.MeshLambertMaterial
        material.map?.dispose();material.dispose()
      }
    }}
}
