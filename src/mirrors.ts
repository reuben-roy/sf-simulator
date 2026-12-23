import * as T from 'three'
import type {V} from './geometry'
import {type Finish,Form,rubber,trim,tau} from './workshop'
import {type Body,bodies} from './lineup'
import {interiorStyle} from './instruments'

const black:Finish=[0x07090b,.07]
const satin:Finish=[0x3a4046,.29]
const shape=(x:number,n:number)=>Math.sign(x)*Math.abs(x)**n
const steps=64

// Glass, seal, bezel and cap are lofts of one profile in the same frame.
// Positive depth goes into the case, away from the seated driver.
export function mirrorMount(dash:Form,paint:Finish,side:number,utility:boolean) {
  const wing=side!==0
  const width=wing?(utility?.287:.254):.23
  const height=wing?(utility?.176:.137):.063
  const center:V=wing?[side*(utility?.995:.964),1.027,utility?.715:.668]:[.013,1.379,.499]
  const yaw=side>0?.33:side<0?-.494:-.251
  const tilt=wing?.108:-.084
  const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
  function at(x:number,y:number,z:number):V {
    const d=z*ct+y*st
    return [center[0]+x*cy+d*sy,center[1]+y*ct-z*st,center[2]-x*sy+d*cy]
  }
  function contour(t:number):[number,number]{
    const a=t*tau
    const x=shape(Math.cos(a),wing?.62:.32), y=shape(Math.sin(a),wing?.68:.42)
    if(!wing)return [x,y]
    const edge=x*side
    return [x+side*.072*y,y*(.917+.079*edge)+.059*edge]
  }
  function rim(t:number,extra:number,z:number,scale=1){
    const [a,b]=contour(t)
    return at(a*(width*.5+extra)*scale,b*(height*.5+extra)*scale,z)
  }
  const points:number[]=[...center],uv=[.5,.5],index:number[]=[]
  for(let i=0;i<steps;i++){
    const [a,b]=contour(i/steps)
    points.push(...rim(i/steps,0,0))
    uv.push(.5+a*.462,.5+b*.462)
    index.push(0,(i+1)%steps+1,i+1)
  }
  let inset=-.001,depth=.001
  function bevel(r:number,d:number,f:Finish){
    dash.grid(steps,1,(u,v)=>v?rim(u,r,d):rim(u,inset,depth),f)
    inset=r;depth=d
  }
  bevel(.002,-.002,black)
  bevel(.004,-.004,satin)
  bevel(.009,-.004,rubber)
  bevel(.011,-.002,trim)
  bevel(.012,wing?.019:.008,black)
  if(wing){
    bevel(.014,.022,satin)
    bevel(.015,.026,paint)
    dash.grid(steps,10,(t,k)=>rim(t,inset,depth+.116*Math.sin(k*Math.PI/2),Math.cos(k*Math.PI/2)),paint)
    const post:V=[side*.795,.914,.755]
    dash.oval([side*.794,.929,.77],[.05,.058,.092],trim)
    dash.rod(post,at(-side*.083,-.035,.051),.046,trim,12,.032)
    dash.rod([post[0],post[1]-.012,post[2]-.004],at(-side*.072,-.061,.058),.032,black,12,.023)
  }else{
    dash.grid(steps,4,(t,k)=>rim(t,inset,depth+.032*k,1-k*k),trim)
    dash.rod([0,1.49,.435],at(0,0,.03),.012,black,12)
    dash.oval(at(0,-.037,.004),[.019,.009,.012],rubber)
  }
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(points,3))
  surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  surface.setIndex(index)
  return {surface,center,width,height}
}

export function mirrorSet(root:T.Group,dash:Form,paint:Finish,body:Body){
  const width=bodies[body].width
  const mirrors=[0,1,-1].map(side=>{
    const {surface,width:w,height:h}=mirrorMount(dash,paint,side,interiorStyle(body)==='utility')
    const px=side?320:560
    const target=new T.WebGLRenderTarget(px,Math.round(px*h/w))
    const fov=2*Math.atan(Math.tan((side?24:29)*Math.PI/180)*h/w)*180/Math.PI
    const camera=new T.PerspectiveCamera(fov,w/h,.08,12000)
    const glass=new T.Mesh(surface,new T.MeshBasicMaterial({map:target.texture,color:side?0xc5cfda:0xd6dbe1}))
    glass.name=side?(side>0?'Left mirror':'Right mirror'):'Rearview mirror'
    root.add(glass)
    return {side,target,camera,glass,updated:-Infinity}
  })
  const clip=new T.Frustum(),matrix=new T.Matrix4(),position=new T.Vector3()
  function reflect(renderer:T.WebGLRenderer,scene:T.Scene,sky:T.Object3D,time:number,view:T.Camera,car:T.Object3D){
    root.updateWorldMatrix(true,true)
    view.updateWorldMatrix(true,false)
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
    // Skip mirrors outside the driver's field of view. Stagger recurring
    // passes so a glance to one side does not triple city rendering.
    let due,late=0
    const views=[]
    for(const m of mirrors){
      if(!clip.intersectsObject(m.glass)){m.updated=-Infinity;continue}
      const gap=(time-m.updated)*(m.side?12:16)
      if(!Number.isFinite(gap))views.push(m)
      else if(gap>=1&&gap>late){due=m;late=gap}
    }
    if(due)views.push(due)
    if(!views.length)return
    const old=renderer.getRenderTarget(),need=renderer.shadowMap.needsUpdate,visible=car.visible
    position.copy(sky.position)
    root.visible=false
    renderer.shadowMap.needsUpdate=false
    try{
      for(const m of views){
        const {side,camera}=m
        car.visible=!!side
        if(side)camera.position.set(side*(width*.5+.133)-root.position.x,1.058,.522)
        else camera.position.set(.09,1.252,-1.84)
        camera.position.applyMatrix4(root.matrixWorld)
        root.getWorldQuaternion(camera.quaternion)
        camera.rotateY(-side*.312)
        camera.rotateX(side?-.097:-.051)
        sky.position.copy(camera.position)
        renderer.setRenderTarget(m.target)
        renderer.render(scene,camera)
        m.updated=time
      }
    }finally{
      renderer.setRenderTarget(old)
      root.visible=true
      car.visible=visible
      renderer.shadowMap.needsUpdate=need
      sky.position.copy(position)
    }
  }
  function dispose(){
    for(const {target,glass} of mirrors){target.dispose();glass.material.dispose()}
  }
  return {reflect,dispose}
}
