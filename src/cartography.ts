import elevations from './terrain.json'
import {blocks,nearbyBuildings} from './buildings'
import {project} from './terrain'

// The map and street scene use different reference points for the same
// survey. Position the hillshade by the centre of a 32 metre survey cell.
const [ox,oz]=project([-122.44,37.7605])
let relief:HTMLCanvasElement|undefined

function shade(){
  const canvas=document.createElement('canvas')
  const size=601
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const image=ctx.createImageData(size,size)
  for(let i=size;i<elevations.length-size;i++){
    const dx=(elevations[i+1]-elevations[i-1])/128
    const dz=(elevations[i+size]-elevations[i-size])/128
    const slope=dx*.83+dz*.64
    const amount=(slope+.013)*.93
    const sunlight=amount>0
    const highlight=Math.max(0,Math.min(1,elevations[i]/511))
    image.data[4*i]=sunlight?255:38
    image.data[4*i+1]=sunlight?232:69
    image.data[4*i+2]=sunlight?161:65
    image.data[4*i+3]=Math.min(123,Math.abs(amount)*242+highlight*21)
  }
  ctx.putImageData(image,0,0)
  return canvas
}
export function shadeLand(c:CanvasRenderingContext2D,land:Path2D){
  c.save()
  c.clip(land)
  c.drawImage(relief??=shade(),(-9616-ox)/1000,(-9616-oz)/1000,19.232,19.232)
  c.restore()
}

let cached:{x:number;z:number;r:number;roofs:Path2D[]}|undefined
export function rooftops(c:CanvasRenderingContext2D,scale:number,centerX:number,centerY:number,w:number,h:number){
  if(scale<207||!blocks.size)return
  const x=ox+centerX*1000,z=oz+centerY*1000
  const r=Math.hypot(w,h)*500/scale
  if(!cached||Math.hypot(x-cached.x,z-cached.z)+r>cached.r||cached.r>r*2.5+861){
    const roofs=[new Path2D(),new Path2D(),new Path2D()]
    const reach=r+Math.min(720,r*.61)
    for(const b of nearbyBuildings(x,z,reach)){
      const path=roofs[b[0]<18?0:b[0]<56?1:2]
      const dx=b[1]-ox,dz=b[2]-oz
      path.moveTo((dx+b[3])/1000,(dz+b[4])/1000)
      for(let i=5;i<b.length-1;i+=2)path.lineTo((dx+b[i])/1000,(dz+b[i+1])/1000)
      path.closePath()
    }
    cached={x,z,r:reach,roofs}
  }
  c.save()
  c.globalAlpha=Math.min(1,(scale-207)/196)
  for(const [i,roof] of cached.roofs.entries()){
    if(i){
      c.save()
      c.translate(.0025*i,.003*i)
      c.fillStyle='#51443637'
      c.fill(roof)
      c.restore()
    }
    c.fillStyle=['#c7bfac','#b7ad9c','#ada18e'][i]
    c.fill(roof)
  }
  c.restore()
}
