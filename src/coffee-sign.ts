import {seeded} from './terrain'

const ink='#163d35',cream='#ffedc6',sun='#e5ba76',rust='#bf5433'
function cup(c:CanvasRenderingContext2D,x:number,y:number,size:number){
  c.save();c.translate(x,y);c.scale(size/512,size/512)
  const ring=(r:number,color:string)=>{
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  ring(254,ink);ring(248,sun);ring(240,cream);ring(228,ink);ring(223,cream)
  c.strokeStyle=ink;c.lineWidth=17
  c.beginPath();c.ellipse(125,35,39,47,.81,0,Math.PI*2);c.stroke()
  c.fillStyle=ink
  c.beginPath()
  c.moveTo(-134,-5);c.lineTo(126,-5)
  c.bezierCurveTo(126,81,76,125,24,125)
  c.lineTo(-28,125);c.bezierCurveTo(-82,125,-134,75,-134,-5);c.fill()
  c.beginPath();c.ellipse(0,136,161,13,0,0,Math.PI*2);c.fill()
  c.fillStyle=cream;c.beginPath();c.ellipse(-5,-1,120,14,0,0,Math.PI*2);c.fill()
  c.fillStyle=rust;c.beginPath();c.ellipse(-5,1,113,9,0,0,Math.PI*2);c.fill()
  c.beginPath()
  c.moveTo(-18,-19)
  c.bezierCurveTo(28,-93,-147,-110,-7,-188)
  c.bezierCurveTo(-67,-117,80,-62,-18,-19)
  c.moveTo(29,-19)
  c.bezierCurveTo(74,-95,-26,-100,53,-159)
  c.bezierCurveTo(14,-100,119,-81,29,-19)
  c.fill()
  c.restore()
}

export function coffeeSign(c:CanvasRenderingContext2D){
  c.textAlign='center'
  c.fillStyle=ink
  c.fillRect(0,0,2048,369)
  c.strokeStyle=sun
  for(const s of [12,22]){
    c.lineWidth=s===12?6:2
    c.strokeRect(s,s,2048-s*2,369-s*2)
  }
  c.fillStyle=cream
  c.font='bold 163px Georgia'
  c.fillText('The Coffee Window',1024,211,1579)
  c.font='bold 44px Arial';c.fillStyle=sun
  c.fillText('C  A  S  T  R  O       •       S  A  N    F  R  A  N  C  I  S  C  O',1024,307,1350)
  for(const x of [125,1923]){
    c.beginPath();c.moveTo(x,113);c.quadraticCurveTo(x+5,179,x+54,187)
    c.quadraticCurveTo(x+5,195,x,261);c.quadraticCurveTo(x-5,195,x-54,187)
    c.quadraticCurveTo(x-5,179,x,113);c.fill()
  }
  cup(c,267,699,512)
  c.fillStyle=rust
  c.fillRect(576,412,761,332)
  c.strokeStyle=cream;c.lineWidth=8;c.strokeRect(593,429,727,298)
  c.fillStyle=cream;c.font='bold 202px Georgia';c.fillText('OPEN',955,645,637)
  c.font='bold 107px Georgia';c.fillText('Coffee & books',954,871,728)
  c.font='50px Arial';c.fillText('F R I D A Y   •   R E A D I N G S   A T   S I X',953,946,698)
  c.fillStyle='#282623';c.fillRect(1411,398,619,614)
  c.fillStyle=cream;c.font='italic bold 111px Georgia';c.fillText('Today',1720,532)
  c.lineWidth=4;c.beginPath();c.moveTo(1472,563);c.lineTo(1964,555);c.stroke()
  c.font='bold 61px Georgia'
  for(const [i,row] of ['Brew & roll     4','Espresso        3','Latte                5'].entries())c.fillText(row,1720,656+i*93,502)
  c.fillStyle=sun;c.font='italic bold 58px Georgia';c.fillText('Try a pour!',1720,968,486)
  const r=seeded(3561)
  for(let i=0;i<33024;i++){
    const x=r()*2048,y=r()*1024
    if(!((x>1420&&y>404&&y<1006)||(x>588&&x<1319&&y>419&&y<739)||y<368))continue
    c.fillStyle=r()<.41?'#ffd6881c':'#140c0822'
    c.fillRect(x,y,r()**3*14+1,1+r()*3)
  }
}
