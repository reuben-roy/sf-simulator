import * as T from 'three'
import {RoomKit} from './room-kit'
import {texture,type V} from './geometry'
import {Form,tau} from './workshop'
import {seeded} from './terrain'

// Original packing-house labels printed in one pass for the whole shop.
// A continuous strip on the bottle or can follows the curve of the glass.
const wrappers=[
  ['Big Basin','PLUM JAM','#6d252d','#bc6c70'],
  ['Gold Dust','HONEY','#9c481f','#ffbb3f'],
  ['Pacheco','APRICOTS','#9a3415','#e68a28'],
  ['Mission','OLIVE OIL','#4b561c','#b4b34d'],
  ['Nine Oaks','VINEGAR','#561e23','#db8451'],
  ['Pacifica','GINGER BEER','#075253','#e7d370'],
  ['EARLY BIRD','OATS','#1b433b','#efb82b'],
  ['SIERRA','CORNMEAL','#ad4836','#efb433'],
  ['PACHECO','ALMONDS','#6a4430','#cd814d'],
  ['El Valle','TOMATOES','#a73322','#e25328'],
  ['Profundo','SARDINES','#1a4561','#77bdbb'],
  ['Santa Rosa','PEARS','#245845','#ced64d'],
]
const prices=['$ 4.99','$ 3.50','$ 6.25','$ 2.50']
function draw(g:CanvasRenderingContext2D){
  const cream='#f8eacd',r=seeded(4328)
  for(const [i,[name,food,ink,color]]of wrappers.entries()){
    g.save()
    g.translate((i%4)*256,Math.floor(i/4)*256)
    const dark=i%3!==1
    const text=dark?cream:ink
    g.fillStyle=dark?ink:cream;g.fillRect(0,0,256,256)
    g.strokeStyle=text;g.lineWidth=3;g.strokeRect(12,11,232,234)
    g.lineWidth=1;g.strokeRect(17,16,222,224)
    g.textAlign='center'
    g.fillStyle=text;g.font='bold 10px Georgia'
    g.fillText(i<9?'C A L I F O R N I A':'P A C K E D   I N   C A',128,37,207)
    g.font=i>=6&&i<9?'bold 37px Georgia':'italic bold 42px Georgia'
    g.fillText(name,128,82,206)
    g.fillStyle=dark?cream:ink
    g.beginPath();g.ellipse(128,139,70,45,0,0,tau);g.fill()
    g.fillStyle=color
    if(i===10){
      g.beginPath()
      g.ellipse(127,140,41,12,-.21,0,tau)
      g.moveTo(160,134);g.lineTo(185,118);g.lineTo(180,146)
      g.fill()
      g.fillStyle=ink;g.beginPath();g.arc(100,141,3.3,0,tau);g.fill()
    }else{
      for(let j=0;j<4;j++){
        const x=92+j*24,y=144-13*Math.sin(j*2)
        g.fillStyle=j%2?color:ink
        g.beginPath();g.ellipse(x,y,i===8?11:20,22,.38*j,0,tau);g.fill()
        g.fillStyle='#688738';g.beginPath();g.ellipse(x+6,y-19,12,4,-.4,0,tau);g.fill()
        g.fillStyle='#fff2ce90';g.beginPath();g.ellipse(x-5,y-8,6,2.72,-.83,0,tau);g.fill()
      }
    }
    g.fillStyle=text;g.font='bold 25px Georgia';g.fillText(food,128,213,203)
    g.font='11px Georgia';g.fillText('PILAR’S MARKET   •   HAIGHT ST.',128,232,205)
    const tint=g.createLinearGradient(0,0,256,0)
    for(const [p,c]of [[0,'#220f0d48'],[.143,'#19090200'],[.36,'#fff6c83f'],[.84,'#18140a05'],[1,'#34190d34']] as const)tint.addColorStop(p,c)
    g.fillStyle=tint;g.fillRect(0,0,256,256)
    for(let j=0;j<1415;j++){
      g.fillStyle=j%2?'#fff8d826':'#3d1c163b'
      g.fillRect(r()*256,r()*256,.8+r()*1.5,.6+r()*1.7)
    }
    g.restore()
  }
  for(const [i,p]of prices.entries()){
    g.save();g.translate(i*256,768)
    g.fillStyle='#fbebc7';g.fillRect(0,0,256,256)
    g.fillStyle='#192a24';g.font='italic bold 122px Georgia';g.textAlign='center'
    g.fillText(p,128,174,222)
    g.restore()
  }
}

export function packages(k:RoomKit,group:T.Group){
  const key='Pantry labels'
  if(!k.maps.has(key)){
    const map=k.own(texture(draw,1024,1024))
    k.maps.set(key,k.own(new T.MeshStandardMaterial({map,roughness:.61,side:T.DoubleSide})))
  }
  const f=new Form()
  return {
    wrap(id:number,x:number,y:number,z:number,w:number,h:number,r=0,twist=0){
      f.grid(r?10:1,1,(u,v):V=>{
        const a=(u-.5)*w/Math.max(.0001,r)+twist
        return [x+(r?r*Math.sin(a):w*(u-.5)),y+h*v,z+(r?r*Math.cos(a):0)]
      },0xffffff,(u,v)=>[((id%4)+.023+u*.954)*.25,(3-Math.floor(id/4)+.023+v*.954)*.25])
    },
    finish(){k.mesh(f,k.maps.get(key),group,false)}
  }
}
