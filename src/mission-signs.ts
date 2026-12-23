import * as T from 'three'
import {Form,tau} from './workshop'
import {texture,type V} from './geometry'

const cards=['24th St Mission','BART','24TH ST','MISIÓN','24th St','MISSION','FLORES','FRUTA FRESCA','LIBROS','49   VAN NESS','14   MISSION','LA PLAZA','DOWNTOWN','SFO • MILLBRAE','FRUTAS','67   BERNAL'] as const
type Card=typeof cards[number]

export function streetPrint(){
  const face=new Form()
  const art=texture(c=>{
    for(const [i,text]of cards.entries()){
      c.save()
      c.translate((i%2)*768,Math.floor(i/2)*192)
      c.fillStyle=['#18202a','#f3f1df','#e6e4dc','#055c57','#e9eae6','#f6f2db','#edc861','#2d6041','#75391f','#81281f','#81281f','#153633','#1d1d20','#1d1d20','#e09433','#81281f'][i]
      c.fillRect(0,0,768,192)
      c.fillStyle=[2,4,5].includes(i)?'#171e21':i===6||i===14?'#452321':'#fff1d6'
      c.textAlign='center';c.textBaseline='middle'
      if(i===1){
        c.translate(384,0);c.scale(3.43,1);c.translate(-384,0)
        c.fillStyle='#172433'
        c.font='900 46px Arial';c.fillText('B A R T',384,34,649)
        c.font='bold 147px Arial';c.textAlign='right'
        c.fillText('b',409,126)
        c.fillStyle='#247dae';c.textAlign='left'
        c.fillText('a',375,122)
      }else if(i===3||i===11){
        c.fillStyle='#f1c049'
        for(let j=0;j<10;j++){
          c.save();c.translate(644,114);c.rotate(j*tau/10)
          c.beginPath();c.ellipse(95,0,77,28,.26,0,tau);c.fill();c.restore()
        }
        c.fillStyle='#f8ead0';c.font='bold 126px Georgia'
        c.fillText(text,276,104,521)
      }else{
        c.font=(i===6||i===8||i===7?'bold 157px Georgia':'bold 152px Arial')
        c.fillText(text,384,106,710)
      }
      c.restore()
    }
  },1536,1536)
  function post(id:Card,[x,y,z]:V,width:number,height:number,angle=0,roll=0){
    const n=cards.indexOf(id),cx=n%2*768,cy=Math.floor(n/2)*192
    face.grid(1,1,(u,v)=>{
      const a=(u-.5)*width,b=(v-.5)*height
      const d=Math.cos(roll)*a-Math.sin(roll)*b
      return [x+Math.cos(angle)*d,y+Math.sin(roll)*a+Math.cos(roll)*b,z-Math.sin(angle)*d]
    },0xffffff,(u,v)=>[(cx+6+756*u)/1536,1-(cy+186-180*v)/1536])
  }
  function signs(){
    const mat=new T.MeshLambertMaterial({map:art,emissiveMap:art,emissive:0xfff7ea,emissiveIntensity:.165,side:T.DoubleSide})
    return face.mesh(mat,'Market signs',false)
  }
  return {post,signs}
}
export type Print=ReturnType<typeof streetPrint>
