import {lastDance} from './last-dance'
import {pianoNames,pianoKeys} from './tape'

export function leadSheet(c:CanvasRenderingContext2D,signed?:string){
  const W=776,H=456,ink='#332a20'
  c.save()
  c.scale(c.canvas.width/W,c.canvas.height/H)
  c.fillStyle='#f3e7cb';c.fillRect(0,0,W,H)
  c.strokeStyle='#bc9568';c.lineWidth=2;c.strokeRect(11,11,W-22,H-22)
  c.fillStyle=ink;c.textAlign='center';c.font='italic bold 66px Georgia'
  c.fillText('Last Dance',W/2,92)
  c.font='bold 19px Georgia';c.fillStyle='#863d2b'
  c.fillText('24TH STREET     /     REHEARSAL COPY     /     E MINOR',W*.5,131)
  c.fillStyle=ink
  const line=(x:number,y:number,w:number,h:number)=>c.fillRect(x,y,w,h)
  const lineY=184
  c.font='bold 28px Georgia';c.fillText('3',51,209);c.fillText('4',51,234)
  for(let j=0;j<=4;j++){
    line(32,lineY+13*j,708,1.5)
    line(74+j*166,lineY,1.6,53)
  }
  line(728,lineY,5,53)
  for(const n of lastDance.keys.notes){
    const x=88+n.at/1440*166
    const y=249-[0,0,1,2,2,3,3,4,5,5,6,6,7][n.key]*6.5
    c.fillStyle=ink
    c.beginPath();c.ellipse(x,y,9,5.8,-.451,0,Math.PI*2);c.fill()
    line(x+7,y-36,2,34)
    if(n.key===0)line(x-12,y,25,1.5)
    c.font='bold 20px Georgia';c.fillText(pianoNames[n.key],x,278)
    c.fillStyle='#862e27';c.font='bold 18px monospace'
    c.fillText(pianoKeys[n.key],x,305)
  }
  c.font='italic 29px Georgia';c.fillStyle=ink
  c.fillText('Waltz in three  •  125 bpm',388,353)
  if(signed){
    c.fillStyle='#334d71';c.rotate(-.031);c.font='italic bold 37px Georgia'
    c.fillText('For '+signed+'     /     Thanks for the encore!',363,424,658)
  }else{
    c.fillStyle='#82361d';c.font='bold 21px Georgia'
    c.fillText('Piano keys in red.  Come in after three.',386,409)
  }
  c.restore()
}
