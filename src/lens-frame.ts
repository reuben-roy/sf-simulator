import * as T from 'three'
import {availableSubjects,type Subject} from './album'
import {printSize,smallPrint} from './negatives'
import type {WalkIn} from './room-move'
import type {World} from './world'
import type {V} from './geometry'

export type Finder={zoom:number;focus:number;review:boolean;release?:()=>void}
export type Composition={subject:Subject;points:()=>V[]}
export type Negative={pixels:HTMLCanvasElement;subject?:Subject;title:string}
type Gate={width:number;height:number;x:number;y:number}
export function filmGate(width:number,height:number):Gate{
  const portrait=height>width*1.13
  const ratio=portrait?2/3:3/2
  const h=Math.min((width-14)/ratio,height-16)
  return {width:h*ratio,height:h,x:(width-h*ratio)/2,y:(height-h)/2}
}

// Both heads must be in the saved portion of the view for a dance portrait.
// Score in film coordinates, so turning a phone doesn't alter the subject.
export function framed(w:World,room:WalkIn){
  const {camera,k}=room
  const c=room.renderer.domElement
  const width=c.clientWidth,height=c.clientHeight
  const gate=filmGate(width,height)
  const allowed=availableSubjects(w)
  const p=new T.Vector3()
  let subject:Subject|undefined=allowed[0],nearest=Infinity,focus=0
  if(k.kind==='parish'&&camera.position.x< -4.75&&allowed.includes('vines'))subject='vines'
  if(k.kind==='banquet'&&allowed.includes('water')&&k.leak?.open)subject='water'
  if(!subject)return {subject,focus}
  for(const shot of k.subjects){
    if(!allowed.includes(shot.subject))continue
    let weight=0,d=0
    const points=shot.points()
    for(const point of points){
      p.set(...point)
      const distance=p.distanceTo(camera.position)
      p.project(camera)
      const x=p.x*width/gate.width,y=p.y*height/gate.height
      if(p.z>1||p.z<0||Math.abs(x)>.956||Math.abs(y)>.977||k.obscured(point,camera.position)){weight=Infinity;break}
      weight+=Math.hypot(x,y-.164)+distance*.033
      d+=distance
    }
    weight/=points.length
    if(weight<nearest){
      nearest=weight
      subject=shot.subject
      focus=d/points.length
    }
  }
  return {subject,focus}
}

// Read both WebGL canvases on the same animation frame, before presentation.
// No HUD or overlay enters the image. No extra readback during ordinary play.
export function expose(w:World,room:WalkIn,title:string):Negative{
  const el=room.renderer.domElement,gate=filmGate(el.clientWidth,el.clientHeight)
  const image=document.createElement('canvas')
  const wide=gate.width>=gate.height
  const unit=Math.max(1,Math.round(Math.min(900,Math.max(gate.width*el.width/el.clientWidth,gate.height*el.height/el.clientHeight)/3)))
  image.width=unit*(wide?3:2);image.height=unit*(wide?2:3)
  const ctx=image.getContext('2d',{alpha:false})!
  const draw=(source:HTMLCanvasElement)=>{
    const dx=source.width/el.clientWidth,dz=source.height/el.clientHeight
    ctx.drawImage(source,gate.x*dx,gate.y*dz,gate.width*dx,gate.height*dz,0,0,image.width,image.height)
  }
  ctx.fillStyle='#ccd1c7';ctx.fillRect(0,0,image.width,image.height)
  const exterior=document.querySelector<HTMLCanvasElement>('.game.indoors .street>canvas')
  if(exterior?.width&&room.k.openView)draw(exterior)
  draw(el)
  return {pixels:image,subject:framed(w,room).subject,title}
}

export function develop(frame:Negative,stock:number){
  const source=frame.pixels
  if(stock===0)return source
  const out=document.createElement('canvas')
  out.width=source.width;out.height=source.height
  const ctx=out.getContext('2d')!
  ctx.drawImage(source,0,0)
  const pixels=ctx.getImageData(0,0,out.width,out.height)
  const rgb=pixels.data
  for(let i=0;i<rgb.length;i+=4){
    const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
    const y=.281*r+.596*g+.123*b
    if(stock===1)rgb[i]=rgb[i+1]=rgb[i+2]=1.139*(y-121)+124
    else{
      rgb[i]=r*1.03+y*.048+6
      rgb[i+1]=g*1.02+y*.018-1
      rgb[i+2]=b*.793+y*.042+7
    }
  }
  ctx.putImageData(pixels,0,0)
  return out
}
export function photograph(source:HTMLCanvasElement){
  const print=document.createElement('canvas')
  const wide=source.width>source.height
  print.width=wide?printSize:printSize*2/3
  print.height=wide?printSize*2/3:printSize
  const copy=print.getContext('2d')!
  copy.imageSmoothingQuality='high'
  copy.drawImage(source,0,0,print.width,print.height)
  for(const quality of [.88,.79,.64,.52,.39]){
    const image=print.toDataURL('image/jpeg',quality)
    if(smallPrint(image))return image
  }
  throw Error('Could not make a small enough print.')
}
