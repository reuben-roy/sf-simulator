import * as T from 'three'
import {RoomKit,quarter,pi} from './room-kit'
import {marineSky} from './light'
import {tod} from './world'
import {texture} from './geometry'
import {seeded} from './terrain'

export function lightInTheCourt(k:RoomKit){
  // Looking out through the roof does not use the front door's street camera.
  const sky=marineSky(new T.Color(0xf8cfa8),k.air)
  sky.geometry.dispose()
  const m=k.own(sky.material)
  m.side=T.DoubleSide
  m.vertexShader='varying vec3 ray; void main(){ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  const ceiling=new T.Mesh(k.own(new T.PlaneGeometry(7.122,11.354)),m)
  ceiling.position.set(-8.146,k.ceiling+.061,0)
  ceiling.rotation.x=-quarter
  ceiling.renderOrder=46
  k.scene.add(ceiling)
  const inset=k.own(texture(g=>{
    const random=seeded(921)
    g.filter='blur(9px)'
    g.fillStyle='#edbb74'
    g.beginPath()
    g.arc(191,197,155,pi,2*pi)
    g.lineTo(346,720);g.lineTo(36,720);g.closePath();g.fill()
    g.strokeStyle='#000';g.lineWidth=19
    g.beginPath()
    for(const x of [118,261]){g.moveTo(x,225);g.lineTo(x,736)}
    for(const y of [223,489,522]){g.moveTo(18,y);g.lineTo(384,y)}
    g.stroke()
    g.save();g.translate(191,202)
    for(let i=0;i<12;i++){
      g.rotate(pi/6)
      g.fillStyle=['#ea582a','#4c9ca4','#efaa46','#3f4f36'][i%4]
      g.strokeStyle='#000';g.lineWidth=8
      g.beginPath();g.ellipse(0,89,19,61,0,0,2*pi);g.fill();g.stroke()
    }
    g.restore()
    g.filter='none';g.globalCompositeOperation='destination-out'
    for(let i=0;i<420;i++){
      g.fillStyle='rgba(0,0,0,'+(.03+random()*.11)+')'
      g.fillRect(random()*380,random()*760,random()*24,random()*72)
    }
  },384,768))
  const light=k.own(new T.MeshBasicMaterial({map:inset,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
  const geo=k.own(new T.PlaneGeometry(1.541,4.932))
  const panes=Array.from({length:4},(_,j)=>{
    const p=new T.Mesh(geo,light)
    p.rotation.set(-quarter,.227,0,'YXZ')
    p.position.set(-1.39+2.924*j,.0031,-1.532)
    k.scene.add(p)
    return p
  })
  k.animation.push((t,w)=>{
    const at=tod(w.now)
    const night=k.fill.intensity<1
    m.uniforms.skyImage.value=night||at>=975?k.air.dusk:at<460?k.air.dawn:k.air.clouds
    m.uniforms.darkness.value=night?.94:0
    m.uniforms.oceanTime.value=t
    light.opacity=night||k.sun.intensity<2?0:.431
    panes[0].position.z=at>=1010?-.577:-1.463
    for(let i=1;i<panes.length;i++)panes[i].position.z=panes[0].position.z
  })
}
