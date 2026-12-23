import * as T from 'three'
import {Form,tau} from './workshop'
import {texture,type V} from './geometry'
import {seeded} from './terrain'
import {colored} from './tabletop'
import {toys} from './claw'

const thread=0x472d24,cream=0xffedcf
const castShadow=()=>texture(c=>{
  const a=c.createRadialGradient(64,64,0,64,64,64)
  a.addColorStop(0,'#110a0cd9');a.addColorStop(.54,'#14060965');a.addColorStop(1,'#15120800')
  c.fillStyle=a;c.fillRect(0,0,128,128)
},128,128)
export function nap(){
  const pile=texture(c=>{
    const r=seeded(85553),data=c.createImageData(256,256)
    for(let i=0;i<data.data.length;i+=4){
      const k=255-66*r()**2
      data.data.set([k,k,k,255],i)
    }
    c.putImageData(data,0,0)
    for(let i=0;i<12534;i++){
      const x=r()*256,y=r()*256
      c.strokeStyle=r()<.5?'#fff9eb58':'#44231a21'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+2.37*r()-1.08,y+2.571*r());c.stroke()
    }
  },256,256)
  const plush=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.964,side:T.DoubleSide,
    sheen:1,sheenColor:0xbca396,sheenRoughness:.879,map:pile,bumpMap:pile,bumpScale:.00087})
  const buttons=colored(.216,.135)
  const fur=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.828,depthWrite:false})
  const shadow=new T.MeshBasicMaterial({map:castShadow(),transparent:true,depthWrite:false})
  return {plush,buttons,fur,shadow}
}
export function mascot(index:number,mat:ReturnType<typeof nap>){
  const {type,coat,lining,tilt,name}=toys[index]
  const r=seeded(45329+index*92203)
  const cat=type==='cat',bear=type==='bear',bunny=type==='rabbit'
  const root=new T.Group()
  root.name=name
  const f=new Form(),glass=new Form()
  const strands:number[]=[],tints:number[]=[]
  // A few clipped fibres break the outline of the short fabric pile.
  const p=new T.Vector3(),normal=new T.Vector3(),dye=new T.Color()
  function pad(center:V,rad:V,tone:number,rotation:V=[0,0,0],fibers=0){
    f.oval(center,rad,tone,rotation)
    if(!fibers)return
    const angles=new T.Euler(...rotation,'YXZ')
    for(let i=0;i<fibers;i++){
      const y=r()*2-1,w=Math.sqrt(1-y*y),a=tau*r()
      normal.set(Math.cos(a)*w,y,Math.sin(a)*w)
      p.set(normal.x*rad[0],normal.y*rad[1],normal.z*rad[2]).applyEuler(angles)
      normal.applyEuler(angles)
      const h=.0008+r()*.0024
      dye.setHex(tone).multiplyScalar(.424+r()*.71)
      const x=center[0]+p.x,l=center[1]+p.y,z=center[2]+p.z
      strands.push(x,l,z,x+normal.x*h+.0009,l+normal.y*h-.0009,z+normal.z*h)
      tints.push(dye.r,dye.g,dye.b,dye.r*1.29,dye.g*1.27,dye.b*1.22)
    }
  }
  function stitch(n:number,at:(t:number)=>V,c:number){
    for(let i=0;i<n;i++){
      const t=(i+.28)/n
      f.rod(at(t),at((i+.876)/n),.00088,c,4)
    }
  }
  pad([0,.077,-.006],[.064,.072,.061],coat,[.112,0,0],1251)
  pad([0,.073,.028],[.045,.052,.031],lining,[0,0,0],226)
  pad([0,.057,-.067],[.033,.034,.031],bunny?cream:coat,[0,0,0],456)
  for(const s of [-1,1]){
    pad([s*.058,.076,.02],[.021,.048,.024],coat,[-.481,0,s*.268],366)
    pad([s*.069,.045,.036],[.019,.023,.019],lining)
    pad([s*.037,.031,.046],[.034,.032,.041],coat,[.264,.132*s,-s*.07],355)
    pad([s*.038,.024,.076],[.019,.019,.0115],lining,[.34,.143*s,0])
    for(let i=0;i<3;i++)pad([s*.04+(i-1)*.0071,.039,.081],[.00262,.0038,.00261],0xbb7d64)
    stitch(9,t=>[s*(.038+.019*Math.cos(t*tau)),.025+Math.sin(t*tau)*.018,.081-.004*Math.sin(t*tau)],thread)
  }
  const hy=.152,hw=cat?.084:.073,hd=cat?.059:.065
  pad([0,hy,.006],[hw,.066,hd],coat,[0,0,0],2147)
  for(const s of [-1,1]){
    const flop=index===9&&s===1
    if(bunny){
      const x=flop?.067:s*.034
      const y=flop?.207:.229+r()*.015
      const z=flop?.014:-.009
      const spin=flop?-2.354:-s*(.123+r()*.319)
      const turn:V=[flop?-.34:-.194,flop?-.248:s*.041,spin]
      pad([x,y,z],[.023,.069,.016],coat,turn,804)
      pad([x,y,z+.011],[.014,.055,.008],flop?0xc47656:lining,turn,186)
      if(flop){
        const angle=new T.Euler(...turn,'YXZ')
        function cross(u:number,v:number):V{
          const depth=.008*Math.sqrt(1-(u/.014)**2-(v/.055)**2)
          p.set(u,v,depth+.0003).applyEuler(angle)
          return [x+p.x,y+p.y,z+.011+p.z]
        }
        for(let j=-5;j<=5;j++)for(const i of [-1,1]){
          f.rod(cross(-.003,j*.008-i*.0027),cross(.003,j*.008+i*.0027),.00077,thread,4)
        }
      }
    }else if(cat){
      const bell:V=[s*.082,.236,.006]
      const left:V=[s*.023,.183,.035],right:V=[s*.078,.156,.032]
      f.face(left,right,bell,bell,coat)
      f.face([s*.039,.187,.036],[s*.075,.175,.03],[s*.075,.224,.016],[s*.075,.224,.016],lining)
      pad([s*.06,.195,.002],[.021,.044,.024],coat,[0,0,-.473*s],636)
    }else{
      const angle:V=[-.18,s*.39,-s*.654]
      pad([s*.05,.199,-.001],[.032,.032,.018],coat,angle,639)
      pad([s*.052,.203,.012],[.019,.02,.012],lining,angle)
    }
    const x=(cat?.035:.027)*s,by=hy+.008+(flop?.008:0)
    const z=.006+hd*Math.sqrt(1-(x/hw)**2-((by-hy)/.066)**2)
    if(flop){
      glass.oval([x,by,z],[.0125,.0125,.005],0x335955,[0,.392,0])
      for(const dir of [1,-1])f.rod([x-.006,by-dir*.005,z+.007],[x+.006,by+dir*.005,z+.004],.00141,cream,4)
    }else{
      glass.oval([x,by,z],[.0079,.00871,.00764],0x160f10)
      glass.oval([x-.0015,by+.003,z+.0069],[.00177,.00177,.00178],0xfff7d9)
    }
    if(cat)for(const j of [-1,0,1])f.rod([.024*s,hy-.009+j*.005,.068],[s*(.081+j*.006),hy-.011+j*.015,.063],.00062,thread)
    pad([s*.013,.136,.063],[.0198,.0169,.0141],lining)
    f.line(9,t=>[s*t*.014,.134-.004*Math.sin(Math.PI*t),.074+.0013*t],.0011,thread,4)
  }
  stitch(14,t=>[.00043*Math.cos(t*6),hy+.0661*Math.cos((t-.5)*2.145),.006+hd*Math.sin((t-.5)*2.145)],0x795045)
  glass.oval([0,.146,.077],[.0097,.00669,.0047],bear?0x2e2022:0x874635)
  f.rod([0,.143,.078],[0,.133,.076],.00135,thread)
  const bow=[0x9a2523,0x37887d,0x21344e,0xe9a636][index%4]
  pad([0,.105,.055],[.064,.011,.016],bow)
  for(const s of [1,-1])pad([s*.013,.098,.065],[.015,.009,.01],bow,[0,0,s*.216])
  pad([0,.098,.07],[.0082,.0091,.009],bow)
  glass.rod([0,.073,.059],[0,.073,.062],.0067,0xa87034,12)
  root.add(f.mesh(mat.plush,'stitched fabric'),glass.mesh(mat.buttons,'buttons'))
  const hair=new T.BufferGeometry()
  hair.setAttribute('position',new T.Float32BufferAttribute(strands,3))
  hair.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  root.add(new T.LineSegments(hair,mat.fur))
  root.rotation.y=tilt
  return root
}
