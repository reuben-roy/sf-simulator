import * as T from 'three'
import {Batch,texture,type V,type Parts} from './geometry'

type Paint=(ctx:CanvasRenderingContext2D)=>void
type Sheet=[V,V,V,V]

// One atlas for the visible neighborhood only. Letters stay legible at
// walking distance without dedicating one texture per business in the city.
export class SignWriter {
  owner?:object
  parts?:Parts
  private owners?:Map<Sheet,object>
  private designs=new Map<string,{draw:Paint,faces:Sheet[]}>()
  add(key:string,draw:Paint,...corners:Sheet){
    let sign=this.designs.get(key)
    if(!sign)this.designs.set(key,sign={draw,faces:[]})
    if(this.owner)(this.owners??=new Map()).set(corners,this.owner)
    sign.faces.push(corners)
  }
  install(group:T.Group){
    const count=this.designs.size
    if(!count)return
    const columns=Math.min(6,Math.ceil(Math.sqrt(count/4.7)))
    const rows=Math.ceil(count/columns)
    const w=count<60?768:512,h=w/6
    const panels=new Batch()
    const map=texture(ctx=>{
      let index=0
      for(const {draw,faces} of this.designs.values()){
        const i=index%columns,j=Math.floor(index/columns)
        index++
        ctx.save()
        ctx.translate(i*w,j*h)
        ctx.scale(w/768,h/128)
        ctx.beginPath()
        ctx.rect(0,0,768,128)
        ctx.clip()
        draw(ctx)
        ctx.restore()
        for(const points of faces){
          panels.quad(...points,0xffffff,.994/columns,.947/rows,1-(j+.974)/rows,(i+.003)/columns)
          const owner=this.owners?.get(points)
          if(owner&&this.parts)panels.mark(owner,this.parts,panels.count-6)
        }
      }
    },w*columns,Math.ceil(h*rows))
    map.anisotropy=4
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0x68635c})
    const mesh=panels.mesh(material,false)
    mesh.receiveShadow=true
    mesh.geometry.addEventListener('dispose',()=>{map.dispose();material.dispose()})
    group.add(mesh)
  }
}

export const ink=(color:number)=>'#'+color.toString(16).padStart(6,'0')
export function lettering(name:string,shade:number,variation:number,number?:string):Paint{
  return g=>{
    const paper=['#ffe9bc','#fffcee','#fff7e4','#ffefd7'][variation%4]
    g.fillStyle=ink(shade)
    g.fillRect(0,0,768,128)
    const patina=g.createLinearGradient(0,0,0,128)
    patina.addColorStop(0,'#0d081244')
    patina.addColorStop(.14,'#453b1c06')
    patina.addColorStop(.76,'#fff5db10')
    patina.addColorStop(1,'#0b090b35')
    g.fillStyle=patina;g.fillRect(0,0,768,128)
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillStyle=g.strokeStyle=paper
    g.lineWidth=2
    if(variation%3!==0){
      g.strokeRect(12,10,744,108)
      if(variation%3===2)g.strokeRect(17,15,734,98)
    }else{
      g.fillRect(0,9,768,4);g.fillRect(0,115,768,4)
    }
    const showNumber=number&&/^\d{1,5}[A-Z]?$/.test(number)&&name.length<=22
    const width=showNumber?596:697
    const style=variation%4
    const word=style===2||!style?name.toUpperCase():name
    const face=['bold 75px Georgia','bold italic 89px Georgia','800 75px Arial','bold 81px Georgia'][style]
    g.font=face
    if(style===2||style===0)g.letterSpacing=word.length<13?'5px':'2px'
    const mid=showNumber?339:384
    g.fillStyle='#17070288'
    g.fillText(word,mid+1,73,width)
    g.fillStyle=paper
    g.fillText(word,mid,70,width)
    if(showNumber){
      g.letterSpacing='0px'
      g.fillRect(653,37,1.5,54)
      g.font='bold 30px Georgia'
      g.fillText(number,701,68,78)
    }
  }
}
