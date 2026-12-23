import {seeded} from './terrain'
import {type Copy,storiesOnLoan} from './chapbooks'
import {tau} from './workshop'

type Ink=CanvasRenderingContext2D
const paper='#f8e8bf'
function circular(c:Ink,x:number,y:number,r:number,hue:string){
  c.fillStyle=hue;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
export function illustration(c:Ink,scene:number,ink:string,dark:string){
  c.save()
  const rect=(x:number,y:number,w:number,h:number,hue:string)=>{c.fillStyle=hue;c.fillRect(x,y,w,h)}
  const disk=(x:number,y:number,r:number,hue:string)=>circular(c,x,y,r,hue)
  const wave=(x:number,y:number,amplitude:number,hue:string)=>{
    c.strokeStyle=hue;c.lineWidth=8;c.beginPath()
    for(let i=0;i<8;i++){
      c.moveTo(x+49*i,y)
      c.bezierCurveTo(x+16+49*i,y-amplitude,x+33+49*i,y+amplitude,x+49+49*i,y)
    }
    c.stroke()
  }
  c.beginPath();c.arc(252,449,178,0,tau);c.clip()
  disk(252,449,178,ink)
  if(scene===0){
    disk(251,421,92,paper)
    for(let i=0;i<8;i++){
      const h=[52,106,148,198,131,104,53,41][i]
      const x=57+51*i,y=601-h
      rect(x,y,48,h+42,dark)
      rect(x+9,y-7,17,8,dark)
      for(let n=0;n<3;n++)for(let j=0;j<3;j++)if(n*37<h-34){
        rect(x+7+j*12,y+16+n*34,8,19,i===4&&n===0?paper:'#0003')
      }
    }
    for(let i=0;i<3;i++)wave(48,345+i*20,15,paper)
  }else if(scene===1){
    c.translate(229,482);c.rotate(-.089)
    rect(-102,-35,208,53,dark);rect(-90,34,18,113,dark);rect(88,36,17,107,dark)
    rect(68,-175,28,187,dark)
    rect(29,-146,88,41,dark)
    rect(-122,6,242,19,paper);rect(-106,29,226,11,dark)
    rect(-56,-91,121,45,paper);rect(-47,-98,114,5,dark)
    for(const a of [-24,-9,0,15,33])rect(a,-90,3,44,dark)
  }else if(scene===2){
    disk(333,378,53,paper)
    for(let j=0;j<9;j++)wave(61,431+j*18,28,j%2?dark:paper)
    c.fillStyle=dark
    c.beginPath();c.moveTo(128,513);c.lineTo(141,411);c.lineTo(201,420);c.quadraticCurveTo(222,471,298,479)
    c.quadraticCurveTo(352,483,334,524);c.lineTo(126,522);c.fill()
    rect(121,514,228,13,paper)
  }else if(scene===3){
    for(const [r,color]of [[139,paper],[119,dark],[86,paper],[72,dark]] as const)disk(252,449,r,color)
    for(let i=0;i<3;i++){
      c.strokeStyle=ink;c.lineWidth=9;c.beginPath();c.arc(252,449,49-i*16,.42,4.62);c.stroke()
    }
    disk(364,337,22,dark);disk(186,339,15,ink)
  }else if(scene===4){
    rect(121,424,263,99,paper);rect(104,533,291,14,dark)
    for(let i=0;i<12;i++)disk(132+i*22,425,14,dark)
    rect(244,367,16,47,paper);disk(252,352,12,dark)
    c.fillStyle=dark;c.textAlign='center';c.font='italic bold 80px Georgia';c.fillText('B',250,508)
  }else{
    c.strokeStyle=dark;c.lineWidth=11;c.beginPath();c.moveTo(229,462);c.lineTo(263,623);c.stroke()
    for(const i of [0,1]){
      c.save();c.translate(249,528+i*33);c.rotate(i?-.51:.59)
      c.fillStyle=dark;c.beginPath();c.ellipse(i?33:-46,0,56,17,0,0,tau);c.fill();c.restore()
    }
    for(let i=0;i<7;i++){
      const a=i*tau/7
      disk(220+57*Math.sin(a),406+57*Math.cos(a),36,paper)
    }
    disk(220,409,43,dark)
  }
  c.restore()
}

export function cover(c:Ink,copy:Copy){
  const b=storiesOnLoan[copy.story],r=seeded(copy.story*157+49)
  c.save();c.scale(c.canvas.width/504,c.canvas.height/756)
  c.fillStyle=b.hue;c.fillRect(0,0,504,756)
  c.fillStyle=paper;c.textAlign='center'
  c.font='bold 20px Georgia'
  c.fillText('S E V E N   H I L L S    •    '+String(copy.story+1).padStart(2,'0'),252,54)
  c.font='bold 94px Georgia';c.fillText(b.jacket[0],252,149,453)
  c.font='italic 109px Georgia';c.fillText(b.jacket[1],252,236,443)
  c.fillStyle=b.ink;c.font='bold 36px Georgia'
  c.fillText(b.writer.toUpperCase(),251,699,372)
  illustration(c,b.scene,b.ink,b.hue)
  for(let i=0;i<24866;i++){
    c.fillStyle=i%2?'#ffecb319':'#260e051b'
    c.fillRect(r()*504,r()*756,r()*3,r()*2)
  }
  for(let i=0;i<541;i++){
    c.fillStyle='#f8efd163'
    c.fillRect(i%2?r()*3:500+r()*4,r()*754,1+r()*5,1+r()*7)
  }
  const spine=c.createLinearGradient(0,0,44,0)
  for(const [a,h]of [[0,'#170c0663'],[.18,'#ffffef30'],[.39,'#00000014'],[.46,'#00000027'],[.56,'#ffffee13'],[1,'#ffffee00']] as const)spine.addColorStop(a,h)
  c.fillStyle=spine;c.fillRect(0,0,55,756)
  c.restore()
}
