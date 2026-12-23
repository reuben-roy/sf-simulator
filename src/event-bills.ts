import {tau} from './workshop'
import {seeded} from './terrain'
import type {World} from './world'
import {isSaturday} from './saturday'

export function program(w:World){
  if(!isSaturday(w))return 'ordinary'
  return w.wedding?.ceremony??'leak'
}
type Bill=ReturnType<typeof program>
type Ink=CanvasRenderingContext2D
const wine='#611e2a',rose='#de7561',pine='#16433c',paper='#f5e6c7',leaf='#728754',gilt='#dfb663',blue='#17334a'
function letters(c:Ink,x:number,y:number,caption:string,style:string,sz:number,color:string,width:number){
  c.font=style+' '+sz+'px Georgia'
  c.fillStyle=color
  c.textAlign='center'
  c.fillText(caption,x,y,width)
}
function sun(c:Ink,x:number,y:number,r:number,ink:string){
  c.save()
  c.translate(x,y)
  c.fillStyle=ink
  for(let i=0;i<16;i++){
    c.rotate(tau/16);c.beginPath()
    c.moveTo(i%2?r:r*.694,0);c.lineTo(0,-r*.132);c.lineTo(0,r*.13);c.fill()
  }
  c.restore()
}
function notice(c:Ink,parish:boolean,act:Bill){
  c.save()
  c.translate(0,352)
  c.fillStyle=parish?blue:wine;c.fillRect(0,0,512,672)
  c.strokeStyle=gilt;c.lineWidth=5;c.strokeRect(21,20,470,632)
  c.lineWidth=1.5;c.strokeRect(32,31,448,611)
  letters(c,256,99,parish?'CORA & COMPANY':'V E I N T I C U A T R O','bold',35,gilt,394)
  sun(c,256,301,177,parish?rose:gilt)
  c.save()
  c.translate(256,301);c.rotate(-.36)
  c.fillStyle=parish?blue:wine
  c.beginPath();c.arc(0,0,82,0,tau);c.fill()
  if(parish){
    c.fillStyle=paper;c.strokeStyle=paper;c.lineWidth=11
    for(const n of [-1,1]){
      c.save();c.rotate(n*.347)
      c.beginPath();c.ellipse(n*39,-74,20,24,0,0,tau);c.fill()
      c.beginPath();c.moveTo(n*33,-54);c.quadraticCurveTo(n*10,0,n*104,77)
      c.bezierCurveTo(n*49,82,n*60,-13,n*10,-12);c.fill()
      c.beginPath();c.moveTo(n*58,-43);c.quadraticCurveTo(n*75,-22,n*134,-35);c.stroke()
      c.restore()
    }
  }else{
    c.rotate(.36);letters(c,0,33,'24','italic',109,paper,127)
  }
  c.restore()
  letters(c,256,536,parish?'Last Waltz':'Banquetes','italic',78,paper,420)
  letters(c,256,599,parish?'SATURDAY     •     6 PM':'BODAS     •     FIESTAS','bold',29,gilt,411)
  c.restore()
  c.save();c.translate(512,352)
  const active=act!=='ordinary'&&(act!=='leak'&&act!=='restaurant'||!parish)
  c.fillStyle=paper;c.fillRect(0,0,512,672)
  c.strokeStyle=wine;c.lineWidth=2;c.strokeRect(27,28,458,616)
  c.lineWidth=4
  for(const i of [-1,1]){
    c.save()
    c.translate(256,117);c.scale(i,1)
    c.strokeStyle=leaf;c.beginPath();c.moveTo(0,14);c.quadraticCurveTo(64,-29,147,15);c.stroke()
    for(let j=0;j<8;j++){
      c.save()
      c.translate(18+j*17,14-Math.sin(j*.414)*19);c.rotate(j%2?-.66:.85)
      c.fillStyle=leaf
      c.beginPath();c.ellipse(0,-13,8,21,0,0,tau);c.fill();c.restore()
    }
    c.restore()
  }
  sun(c,256,102,53,rose)
  const detail=act==='restaurant'?'Mina’s Kitchen':act==='yard'?'Parish garden':act==='leak'?'Pipe repair':'Madrid Street'
  const note=parish?'COME ON IN':act==='leak'?'NO ENTRY':'CHANGE OF VENUE'
  letters(c,256,210,active?note:parish?'M A D R I D   S T R E E T':'RECEPCIONES','bold',29,leaf,425)
  letters(c,256,317,active?'Elena':parish?'Sunday':'Salón','italic',94,wine,398)
  letters(c,256,380,active?'&':'•','italic',56,wine,394)
  letters(c,256,471,active?'Rosario':parish?'Social':'de Baile','italic',96,wine,401)
  letters(c,256,582,active?detail:parish?'Tea at four':'Tour the hall','bold',45,pine,401)
  c.restore()
}
function glass(c:Ink){
  c.save();c.translate(1024,352)
  c.beginPath();c.rect(0,0,512,672);c.clip()
  c.fillStyle='#924122';c.fillRect(0,0,512,672)
  const r=seeded(62382)
  c.strokeStyle='#332a23'
  c.lineWidth=3.6
  for(let i=0;i<15;i++)for(let j=0;j<11;j++){
    const x=j*53+(i%2)*26.5,y=i*53
    c.fillStyle=['#deb86f','#a7ab93','#bbb497','#acc0b2','#f9d78e'][Math.floor(r()*5)]
    c.beginPath();c.moveTo(x-26.5,y);c.lineTo(x,y+51);c.lineTo(x+26.5,y);c.lineTo(x,y-51);c.closePath();c.fill();c.stroke()
  }
  c.translate(256,260)
  c.lineWidth=7
  c.beginPath();c.arc(0,0,248,0,tau)
  c.fillStyle='#815738';c.fill();c.stroke()
  for(let i=0;i<16;i++){
    c.rotate(tau/16)
    c.fillStyle=['#c26a37','#41606c','#812e2c','#34665a'][i%4]
    c.beginPath();c.moveTo(-16,28);c.quadraticCurveTo(-71,207,0,238)
    c.quadraticCurveTo(71,207,16,28);c.fill();c.stroke()
    c.fillStyle='#fac963';c.beginPath();c.ellipse(0,164,15,41,0,0,tau);c.fill();c.stroke()
  }
  c.fillStyle=wine;c.beginPath();c.arc(0,0,81,0,tau);c.fill();c.stroke()
  sun(c,0,0,76,gilt)
  c.restore()
}
export function bills(c:Ink,parish:boolean,act:Bill){
  c.fillStyle=parish?'#e1c397':wine;c.fillRect(0,0,2048,1024)
  const gold=parish?'#844b2f':gilt
  c.strokeStyle=gold
  for(const dy of [18,37]){c.lineWidth=dy===18?6:2;c.strokeRect(dy,dy,2048-2*dy,352-2*dy)}
  for(const x of [136,1912])sun(c,x,176,75,gold)
  const title=parish?'PARISH HALL':'24th Street Hall'
  letters(c,1027,247,title,parish?'bold':'italic',parish?196:238,parish?'#fff3d0':'#351213',1610)
  letters(c,1024,242,title,parish?'bold':'italic',parish?196:238,parish?'#47231e':'#ffecbd',1610)
  glass(c);notice(c,parish,act)
  c.fillStyle=wine;c.fillRect(1536,352,512,672)
  letters(c,1792,738,'24','italic',358,paper,471)
  letters(c,1792,907,'S T R E E T','bold',67,gilt,411)
  for(const y of [424,975]){c.fillStyle=gilt;c.fillRect(1585,y,414,6)}
  const r=seeded(42874)
  for(let i=0;i<14240;i++){
    c.fillStyle=i%2?'#5029171b':'#ffffff14';c.fillRect(r()*2048,r()*1024,2+r()**4*13,.4+r()*2)
  }
}
