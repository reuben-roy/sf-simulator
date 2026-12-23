import * as T from 'three'
import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,X,Rotate3d,ZoomIn,ZoomOut} from 'lucide-preact'
import {mascot,nap} from './stuffed'
import {toys} from './claw'
import {tabletop,object} from './tabletop'
import './curio.css'

type Options={title:string;origin:string;detail:string;setup:(kit:ReturnType<typeof tabletop>)=>T.Object3D}
export function Curio({title,origin,detail,setup}:Options){
  const modal=useRef<HTMLDialogElement>(null)
  const [open,show]=useState(false)
  const [failed,fail]=useState(false)
  const surface=useRef<HTMLCanvasElement>(null)
  const [zoom,setZoom]=useState(false)
  const state=useRef({yaw:0,angle:0,distance:1,close:false,id:-1,x:0}).current
  function move(d:number){state.angle+=d}
  function change(){setZoom(state.close=!state.close)}
  useLayoutEffect(()=>{
    if(!open)return
    modal.current!.showModal()
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      if(!['Escape','ArrowLeft','ArrowRight','KeyZ'].includes(e.code))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.code==='Escape')show(false)
      else if(e.code==='KeyZ'){if(!e.repeat)change()}
      else move(e.code==='ArrowLeft'?-.47:.47)
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[open])
  useEffect(()=>{
    if(!open)return
    const canvas=surface.current!
    let kit:ReturnType<typeof tabletop>|undefined
    let frame=0,ended=false
    const stop=()=>{ended=true;fail(true)}
    try{
      kit=tabletop(canvas)
      const {scene,eye,renderer,sun}=kit
      const paper=new T.Color(0xeed3a9)
      scene.background=paper
      scene.fog=new T.Fog(paper,.774,1.617)
      sun.position.set(-1.41,2.076,1.032)
      renderer.toneMappingExposure=.973
      const mat=new T.MeshStandardMaterial({color:0xf2d9af,roughness:.895})
      const floor=object(scene,new T.PlaneGeometry(12,12),mat,[0,-.002,0],false)
      floor.rotation.x=-Math.PI*.5
      const root=setup(kit)
      scene.add(root)
      const box=new T.Box3().setFromObject(root)
      const height=box.max.y-box.min.y
      let last=0
      const display=(now:number)=>{
        if(!kit||ended)return
        const dt=Math.min(.064,(now-last)*.001)
        const alpha=1-Math.exp(-dt*17)
        last=now
        const close=state.close?.657:1
        const dirty=kit.resize()||Math.abs(state.yaw-state.angle)>.0004||Math.abs(close-state.distance)>.0004||!canvas.dataset.ready
        if(dirty){
          state.yaw+=(state.angle-state.yaw)*alpha
          state.distance+=(close-state.distance)*alpha
          root.rotation.y=state.yaw
          const width=Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z))*2
          const back=Math.max(height*2.17,width*2.133/eye.aspect,width*.863)*state.distance
          eye.position.set(0,height*.53+back*.222,back)
          eye.lookAt(0,height*.472,0)
          eye.fov=33
          eye.updateProjectionMatrix()
          renderer.render(scene,eye)
          canvas.dataset.ready='yes'
        }
        frame=requestAnimationFrame(display)
      }
      canvas.addEventListener('webglcontextlost',stop)
      frame=requestAnimationFrame(display)
    }catch{stop()}
    return ()=>{
      ended=true
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',stop)
      kit?.dispose()
    }
  },[open])
  return <div class="curio-link">
    <button class="quiet" onClick={()=>{show(true);fail(false)}}><Rotate3d size={17}/>Look at {title}</button>
    {open&&<dialog ref={modal} class="curio" aria-label={title} onCancel={()=>show(false)}>
      <div class="curio-vitrine">
        <canvas ref={surface} aria-label={title+' · Drag to rotate'} onPointerDown={e=>{
          if(!e.isPrimary)return
          e.currentTarget.setPointerCapture(e.pointerId);state.x=e.clientX;state.id=e.pointerId
        }} onLostPointerCapture={()=>state.id=-1}
          onPointerMove={e=>{
            if(e.pointerId!==state.id)return
            move((e.clientX-state.x)*.016);state.x=e.clientX
          }}/>
        {!failed?<div>
          <button aria-label="Turn left" onClick={()=>move(-.723)}><ArrowLeft size={19}/></button>
          <button aria-label={zoom?'Zoom out':'Zoom in'} onClick={change}>{zoom?<ZoomOut size={19}/>:<ZoomIn size={19}/>}</button>
          <button aria-label="Turn right" onClick={()=>move(.723)}><ArrowRight size={19}/></button>
        </div>:<span>This browser couldn’t show the 3D view.</span>}
        <button aria-label="Put away" onClick={()=>show(false)}><X size={18}/></button>
      </div>
      <div class="curio-stub">
        <span>{origin}</span>
        <h3>{title}</h3>
        <p>{detail}</p>
      </div>
    </dialog>}
  </div>
}

const labels=[
  'This bear belongs to the Parks Department. Please return by 1986.',
  'Ivy is made of one hundred percent black sweaters. Wash separately.',
  'There’s a second care label underneath the first. It says “call your mother.”',
  'Clancy won the claw machine six times and gave the bear back every time.',
  'Someone has crossed out Cat and written Mouse in permanent marker.',
  'Hugo spent thirteen years on the top shelf. He would like to see the floor.',
  'Keep Clover away from direct sunlight and other sources of optimism.',
  'The tag recommends a bowl of milk, a cardboard box and very little fuss.',
  'Edith’s tag says one of the eyes doubles as a spare button. It doesn’t say which.',
  'The left ear went on backwards. Someone stitched it down with a row of little brown Xs.',
  'Fred is the only bear in the machine with a return address. It’s the arcade.',
]
export function PocketPrize({index,note}:{index:number;note?:string}){
  return <Curio title={toys[index].name} origin="Penny Palace · Fourth Street" detail={labels[index]+(note?' '+note:'')}
    setup={kit=>{
      const mat=nap()
      const shade=object(kit.scene,new T.PlaneGeometry(.301,.248),mat.shadow,[0,.0003,0],false)
      shade.rotation.x=-Math.PI*.5
      return mascot(index,mat)
    }}/>
}
