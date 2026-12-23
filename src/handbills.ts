import * as T from 'three'
import {texture,type V} from './geometry'
import {seeded} from './terrain'
import {Form,tau} from './workshop'

const prints=[
  ['#76251c','#ffd775','#ef7551','EXCELSIOR  /  SATURDAY','Last Dance','CORA & COMPANY','Madrid St.  •  Parish Hall'],
  ['#f0b85b','#152627','#ad492e','LIVE  /  ONE NIGHT','Half Step','THREE BANDS','Doors at seven   •   SoMa'],
  ['#26312e','#ebebc5','#809e77','OUTSIDE  /  ALL AGES','Swing!','NO PARTNER NEEDED','Music Concourse  •  Sun 11.30'],
  ['#e9dcc5','#392c28','#ac5034','BAYVIEW  /  EARLY BIRD','Bread','OPEN BENCH','Flour, salt, water and time'],
  ['#2c3b4d','#ffcca0','#b87574','GEARY  /  SINGLE REEL','8 mm','MOVIES FROM HOME','A screening with Howard'],
  ['#e2b09d','#502624','#a74a45','CASTRO   /   LATE SHOW','Honey','BRING A FRIEND','One microphone  •  Two shows'],
  ['#902722','#f6d294','#c57639','LA MISIÓN  /  24TH ST.','Ensayo','MÚSICA EN VIVO','Toca la puerta   •   Arriba'],
  ['#e7dfc9','#19313b','#518887','DOGPATCH  /  OPEN STUDIO','Prints','DARKROOM HOURS','Bring your negatives'],
]
function poster(c:CanvasRenderingContext2D,i:number){
  const [paper,ink,accent,small,big,middle,line]=prints[i]
  c.fillStyle=paper;c.fillRect(0,0,384,512)
  const rect=(x:number,y:number,w:number,h:number,col=ink)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const disk=(x:number,y:number,r:number,col:string)=>{
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  const type=(s:string,y:number,font:string,hue=ink)=>{
    c.textAlign='center';c.fillStyle=hue;c.font=font;c.fillText(s,192,y,333)
  }
  rect(20,56,344,3)
  type(small,42,'bold 23px Arial')
  type(big,150,(i%3===0?'bold italic 90px Georgia':i%2?'900 93px Arial':'bold 110px Georgia'))
  c.save();c.beginPath();c.rect(19,165,346,202);c.clip()
  if(i===1||i===6){
    for(let a=0;a<4;a++)for(let b=0;b<2;b++){
      const x=66+a*84,y=213+b*96
      disk(x,y,42,ink);disk(x,y,15,accent);disk(x,y,4,paper)
      for(let j=1;j<7;j++){c.strokeStyle=paper+'49';c.lineWidth=.7;c.beginPath();c.arc(x,y,15+j*4,j*.36,j*.36+3.2);c.stroke()}
    }
  }else if(i===4||i===7){
    rect(22,165,340,202,accent)
    for(const x of [33,328])for(let n=0;n<12;n++)rect(x,170+n*17,22,11,paper)
    rect(67,171,249,195,ink)
    disk(126,211,27,paper)
    for(let j=0;j<18;j++){
      const y=298+Math.sin(j*.44)*28-j*3
      rect(67+j*14,y,14,155,paper)
      for(let t=0;t<7;t++)rect(72+j*14,y+10+15*t,7,9,t%3?ink:accent)
    }
  }else{
    c.translate(192,263);c.rotate(i*.18)
    for(let a=0;a<14;a++){
      c.rotate(tau/14);c.fillStyle=a%2?accent:ink
      c.beginPath();c.ellipse(68,0,54,20,.33,0,tau);c.fill()
    }
    disk(0,0,54,paper);disk(0,0,39,accent);disk(0,0,21,ink)
    for(let k=0;k<33;k++){c.rotate(tau/33);disk(30,0,2.4,paper)}
  }
  c.restore()
  rect(19,384,346,58,ink)
  type(middle,426,'900 36px Arial',paper)
  type(line,483,'bold 25px Georgia')
  const r=seeded(133+i*151)
  for(let k=0;k<2951;k++){
    rect(r()*384,r()*514,r()**9*5+.7,.4+r()*1.7,k%2?'#15140c24':'#ffecd12d')
  }
  for(const j of [176,338]){rect(0,j,384,1,'#fff7d63b');rect(0,j-2,384,2,'#11100b20')}
  rect(135,4,122,18,'#d9c188a7')
}

let master:T.CanvasTexture|undefined
export function handbills(){
  const paper=new Form()
  function tack(id:number,[x,y,z]:V,w:number,angle=0,tilt=0){
    const j=(id%4)*384,i=Math.floor(id/4)*512
    paper.grid(5,5,(u,v)=>{
      const a=w*(u-.5),b=w*(v-.5)*4/3
      const d=a*Math.cos(tilt)-b*Math.sin(tilt)
      const lift=.004*(.5+Math.sin(u*6+id))+.021*(1-v)**5*u**3
      return [x+Math.cos(angle)*d+Math.sin(angle)*lift,y+a*Math.sin(tilt)+b*Math.cos(tilt),z-Math.sin(angle)*d+Math.cos(angle)*lift]
    },0xffffff,(u,v)=>[(j+3+378*u)/1536,1-(i+509-506*v)/1024])
  }
  function mesh(){
    master??=texture(c=>{
      for(let i=0;i<8;i++){
        c.save();c.translate(i%4*384,Math.floor(i/4)*512);poster(c,i);c.restore()
      }
    },1536,1024)
    const map=master.clone()
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.106,side:T.DoubleSide})
    return paper.mesh(mat,'Upcoming shows',false)
  }
  return {mesh,tack}
}
