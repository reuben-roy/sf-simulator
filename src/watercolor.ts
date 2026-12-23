import {seeded} from './terrain'
import {pigments,type Painting,type Mark,unpackCard} from './postcard'

export const width=1260,height=816
type XY=[number,number]
type Ctx=CanvasRenderingContext2D
type Random=()=>number
const tau=Math.PI*2
const ink='#243d51'
const hand='Georgia, serif'
const make=()=>{
  const sheet=document.createElement('canvas')
  sheet.width=width;sheet.height=height
  return sheet
}

function line(c:Ctx,r:Random,points:XY[],color=ink,weight=2,shake=1.2){
  c.save();c.strokeStyle=color;c.lineWidth=weight
  c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  for(const [j,[x,y]]of points.entries()){
    if(!j){c.moveTo(x,y);continue}
    const [a,b]=points[j-1]
    const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/12))
    for(let k=1;k<=n;k++)c.lineTo(a+(x-a)*k/n+shake*(r()-.5),b+(y-b)*k/n+shake*(r()-.5))
  }
  c.stroke();c.restore()
}
function field(c:Ctx,points:XY[],color:string,opacity=1){
  c.save()
  c.globalAlpha*=opacity
  c.beginPath();c.moveTo(...points[0])
  for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  c.closePath();c.fillStyle=color;c.fill()
  c.restore()
}
function bloom(c:Ctx,r:Random,x:number,y:number,w:number,h:number,tone:string,amount:number,slope=0){
  c.save()
  c.translate(x,y);c.rotate(slope);c.scale(w,h)
  c.fillStyle=tone;c.globalAlpha*=amount
  let n=1
  for(let k=0;k<8;k++){
    c.beginPath()
    const seed=r()*tau
    for(let i=0;i<51;i++){
      const t=i*tau/51
      const radius=n*(1+.112*Math.sin(t*6+seed)+.084*Math.cos(t*11-seed)+.146*(r()-.5))
      c.lineTo(radius*Math.cos(t),radius*Math.sin(t))
    }
    c.closePath();c.fill()
    n*=.939
  }
  c.restore()
}
function skyline(){
  const hills:XY[]=[[22,405],[112,393],[149,364],[191,369],[231,339],[273,358],[336,348],[402,318],[491,311],[531,336],[597,352],[653,346],[735,369],[785,369],[839,384],[917,390],[964,399],[1040,398],[1141,402],[1237,390]]
  return hills
}
function bridge(c:Ctx,r:Random,col:string,light:boolean){
  const pier=(x:number,top:number,w:number)=>{
    for(const side of [-1,1]){
      const edge=(y:number)=>x+side*w*(.84+.16*(y-top)/(416-top))
      line(c,r,[[edge(430),430],[edge(top),top],[x,top]],col,light?3:6)
      line(c,r,[[edge(425)+6,425],[edge(top)+6,top+1]],col,1.9)
      for(let i=0;i<7;i++){
        const y=top+(411-top)*i/7,l=y+(411-top)/7
        line(c,r,[[edge(y),y],[x*2-edge(l),l]],col,light?1.6:2.5)
        line(c,r,[[edge(y),y],[2*x-edge(y),y]],col,1.66)
      }
    }
    if(!light)field(c,[[x-w-9,402],[x+w+11,405],[x+w+14,432],[x-w-12,432]],ink,.81)
  }
  for(const [x,t,w] of [[605,253,7],[768,212,13],[1064,148,21]])pier(x,t,w)
  const bottom=(x:number)=>385-(x-505)*.086
  for(const [x,y,u,v,drop]of [[433,353,605,261,19],[605,253,768,213,62],[768,212,1064,149,106],[1064,149,1293,179,87]]){
    for(const s of [-1,1]){
      const cable:XY[]=[]
      for(let i=0;i<=44;i++){
        const t=i/44,a=x+(u-x)*t
        const b=y+(v-y)*t+4*drop*(1-t)*t
        cable.push([a+s*7,b])
        if(i%2===0&&s===-1)line(c,r,[[a,b],[a,bottom(a)]],col,.8+r()*.82)
      }
      line(c,r,cable,col,s===-1?2.83:1.2)
    }
  }
  for(let i=0;i<4;i++)line(c,r,[[408,392+i*2.61],[1271,317+i*5]],col,i===2?4:2)
  for(let x=460;x<1260;x+=17)line(c,r,[[x,bottom(x)+3],[x+12,bottom(x)+19],[x+18,bottom(x)+3]],col,.884)
}
function ferry(c:Ctx,r:Random,tone:string,light:boolean){
  const pencil=light?'#998d77':ink
  const hull:XY[]=[[208,506],[578,502],[672,477],[650,522],[598,552],[271,554],[223,538],[208,506]]
  const shell:XY[]=[[251,507],[253,437],[287,437],[286,385],[438,386],[442,353],[535,351],[562,383],[582,383],[616,436],[618,477],[636,489],[581,508],[251,507]]
  if(!light){
    bloom(c,r,420,555,236,21,ink,.071)
    field(c,hull,tone,.99);field(c,shell,'#fff9df')
    field(c,[[212,514],[584,507],[664,489],[659,499],[589,524],[218,526]],'#f8e6bf',.976)
    field(c,[[236,541],[588,536],[650,513],[629,545],[591,550],[270,555]],ink,.76)
    for(let j=0;j<25;j++)bloom(c,r,266+r()*307,511+r()*37,r()*42,3,tone,.068)
    field(c,[[582,401],[605,438],[615,486],[588,504],[561,499]],'#876a3b',.27)
    for(const [x,y,l] of [[262,445,315],[291,398,273],[449,357,95]]){
      for(let a=0;a<l-18;a+=23){
        field(c,[[x+a,y],[x+a+19,y-1],[x+a+21,y+19],[x+a,y+22]],ink,.67+.311*r())
        field(c,[[x+a,y+11],[x+a+20,y+7],[x+a+17,y+15],[x+a+4,y+18]],'#82bebe',.48)
      }
      line(c,r,[[x-12,y-10],[x+l+16,y-11]],tone,6,2.7)
    }
    for(let j=0;j<3;j++){
      c.beginPath();c.arc(289+j*121.5,492,9.7,0,tau);c.strokeStyle='#bb492c';c.lineWidth=4.77;c.stroke()
    }
  }else{
    line(c,r,[[252,441],[612,437]],pencil)
    line(c,r,[[293,394],[582,394]],pencil)
  }
  line(c,r,shell,pencil,light?1.4:2.624)
  line(c,r,hull,pencil,light?1.48:3.59)
  line(c,r,[[201,505],[575,499],[669,474]],pencil,light?1.3:3.19)
  line(c,r,[[488,352],[485,294],[489,302],[484,350]],pencil,2.42)
  for(let i=0;i<4;i++)line(c,r,[[472-i*3,308+11*i],[498+i*3,308+11*i]],pencil,1.5)
  for(let j=0;j<12;j++)line(c,r,[[300+j*10,383],[301+j*10,367]],pencil,1.124)
  line(c,r,[[290,366],[416,366]],pencil,2.23)
  if(!light){
    for(let i=0;i<5;i++){
      const a=r()*228
      line(c,r,[[184-a,573+i*9],[481+a,566+i*9]],i%2?'#fff9d8':tone,2+3*r(),7)
    }
    for(let i=0;i<29;i++){
      const x=287+r()*311,y=560+r()*64
      line(c,r,[[x-44,y],[x+12+r()*47,y+2]],i%3===1?tone:'#fffbed',1+3*r(),4.8)
    }
  }
}
function paper(){
  const canvas=make(),c=canvas.getContext('2d')!
  c.fillStyle='#fdf8ec';c.fillRect(0,0,width,height)
  const r=seeded(38729)
  const data=c.getImageData(0,0,width,height)
  for(let i=0;i<data.data.length;i+=4){
    const t=4-(r()+r()+r())*5
    for(let k=0;k<3;k++)data.data[i+k]+=t
  }
  c.putImageData(data,0,0)
  for(let j=0;j<2817;j++){
    const x=r()*width,y=r()*height
    line(c,r,[[x,y],[x+r()*5,y+r()*1.4]],'rgba(86,51,17,.071)',.79)
  }
  return canvas
}
let stock:HTMLCanvasElement|undefined
function layer(c:Ctx,index:number,color:string,seed:number){
  const r=seeded(seed*361+index*513+871)
  const hills=skyline()
  c.save()
  c.beginPath();c.rect(37,38,1186,696);c.clip()
  if(index===0){
    const dawn=color===pigments[2][1]||color===pigments[3][1]
    const g=c.createLinearGradient(0,37,0,428)
    g.addColorStop(0,color+'cd');g.addColorStop(.57,color+'69')
    g.addColorStop(1,dawn?'#ffbb7955':'#f5a05e4a')
    c.fillStyle=g;c.fillRect(37,34,1190,394)
    for(let i=0;i<56;i++)bloom(c,r,r()*width,30+r()*279,25+r()*164,12+r()*44,color,.021,r()*.233-.126)
    for(let i=0;i<9;i++){
      const x=r()*width,y=r()*204+67
      for(let j=0;j<7;j++)bloom(c,r,x+164*r()-82,y-27*r(),24+r()*99,8+r()*41,'#fff9e9',.097)
      bloom(c,r,x+3,y+8,120,13,color,.034)
    }
    for(let i=0;i<21;i++){
      const x=r()*width,y=r()*218
      line(c,r,[[x-59,y],[x+94+r()*51,y-18]],color+'55',r()*2+1,6)
    }
    c.fillStyle=dawn?'#ffe197':'#fffcdf'
    c.beginPath();c.arc(342,198,53,0,tau);c.fill()
    for(const [x,y,w]of [[198,263,31],[231,234,17],[662,144,21],[611,126,14],[544,68,13]]){
      c.strokeStyle=ink;c.lineWidth=w*.1;c.beginPath()
      c.moveTo(x-w,y-6);c.quadraticCurveTo(x-4,y-7,x,y+3);c.quadraticCurveTo(x+4,y-4,x+w,y-8);c.stroke()
    }
  }else if(index===1){
    const island:XY[]=[]
    for(let j=0;j<hills.length-1;j++){
      const [x,y]=hills[j],[a,b]=hills[j+1]
      for(let i=0;i<14;i++)island.push([x+(a-x)*i/14,y+(b-y)*i/14-6*r()])
    }
    field(c,[[28,431],...island,[1248,402],[1248,431]],color,.67)
    line(c,r,island,ink,1.36,2.8)
    for(let j=0;j<126;j++){
      const [x,y]=island[Math.floor(r()*island.length)]
      bloom(c,r,x,y+12,8+r()*39,9+r()*18,r()>.32?color:ink,.073)
      if(j%5===0)line(c,r,[[x,y+7],[x+12,y+13],[x+14,y+23]],'#fef7dd',2.84)
    }
    bridge(c,r,ink,false)
    line(c,r,[[34,425],[1243,426]],ink,3,3)
  }else if(index===2){
    const g=c.createLinearGradient(0,423,0,738)
    g.addColorStop(0,color+'4c');g.addColorStop(1,color+'b0')
    c.fillStyle=g;c.fillRect(30,426,1207,328)
    for(let i=0;i<230;i++){
      const x=r()*width,y=422+r()*309
      bloom(c,r,x,y,28+121*r(),2+r()*16,i%6===0?ink:color,.052,r()*.052-.029)
    }
    for(let i=0;i<310;i++){
      const x=36+r()*1195,y=437+r()*300
      const l=7+74*r()
      line(c,r,[[x,y],[x+.53*l,y+2*r()],[x+l,y-3*r()]],r()>.22?'#fffbe2':ink,1+r()*3.225,3)
    }
    for(let i=0;i<96;i++){
      const x=341+99*(r()-.5),y=429+r()*291
      line(c,r,[[x-10,y],[x+48*r(),y+1]],'#fff7cb',r()*4.4+.7,3)
    }
    for(const [x,y,h]of [[947,607,157],[1066,664,271],[1107,638,218],[856,559,96],[112,645,305]]){
      const w=h*.14
      for(let j=0;j<11;j++){
        const u=x+j*h*.03,v=y+8+j*5
        line(c,r,[[u-w,v],[u+w*.55,v-2]],j%2?ink:color,3+4*r(),3)
      }
      const stick:XY[]=[[x-w*.48,y],[x-w*.54,y-h],[x+w*.5,y-h-1],[x+w*.46,y]]
      field(c,stick,ink,.94);line(c,r,stick,'#192f3d',4,4)
      field(c,[[x-w*.54,y-h],[x-w*.46,y-h*.79],[x+w*.526,y-h*.797],[x+w*.5,y-h-2]],'#fef2d6')
      line(c,r,[[x-w*.09,y],[x-w*.079,y-h*.742]],'#947957',w*.46)
    }
    line(c,r,[[846,487],[928,517],[955,519],[1011,501],[1079,448],[1132,464],[1226,489]],ink,6,3)
    for(let j=0;j<41;j++){
      const x=22+r()*1210,y=700+r()*64
      c.fillStyle=color+'82';c.beginPath();c.ellipse(x,y,1+r()*4,1+r()*4,0,0,tau);c.fill()
    }
  }else ferry(c,r,color,false)
  c.restore()
}
function sketch(c:Ctx){
  const r=seeded(4774)
  c.save();c.beginPath();c.rect(37,38,1186,696);c.clip()
  c.globalAlpha=.53
  bridge(c,r,'#907f6e',true)
  line(c,r,skyline(),'#877d6a',1.47)
  line(c,r,[[31,428],[1240,427]],'#928374',1.49)
  ferry(c,r,'',true)
  c.restore()
}

export function lettering(c:Ctx,name:string,number:number){
  c.save()
  c.fillStyle='#385263';c.font='italic 35px '+hand
  c.textAlign='right'
  c.fillText(name,1219,784,287)
  c.textAlign='left';c.font='bold 23px '+hand
  c.fillText('S A N   F R A N C I S C O',42,782)
  c.font='italic 23px '+hand
  c.fillText('Ferry Building   /   Day '+number,386,782)
  c.restore()
}

export function inkMarks(c:Ctx,pen:Mark[]){
  const r=seeded(38647)
  for(const [j,p]of pen.entries()){
    const tone=pigments[p.ink][1]
    const x=p.x*width,y=p.y*height
    if(p.join&&j){
      const a=pen[j-1]
      line(c,r,[[a.x*width,a.y*height],[x,y]],tone,6.75,2.1)
      line(c,r,[[a.x*width+1,a.y*height-.83],[x+.78,y-.93]],tone+'80',9,3.1)
    }else bloom(c,r,x,y,5.83,5.05,tone,.377)
  }
}

export function easelArt(canvas:HTMLCanvasElement,seed:number){
  const base=make(),wash=make(),done=base.getContext('2d')!,working=wash.getContext('2d')!
  const c=canvas.getContext('2d')!
  let stamp='',painted=''
  return (art:Painting,stage=-1,hue=-1,progress=0)=>{
    const key=(art.plain?'plain':art.layers.join('-'))+'.'
    if(key!==stamp){
      done.drawImage(stock??=paper(),0,0)
      if(!art.plain){
        sketch(done)
        for(const [i,p]of art.layers.entries())layer(done,i,pigments[p][1],seed)
      }
      stamp=key
    }
    c.drawImage(base,0,0)
    if(!art.plain&&stage>=0&&stage<4&&hue>=0&&progress>0){
      const next=stage+'-'+hue
      if(next!==painted){
        working.clearRect(0,0,width,height)
        layer(working,stage,pigments[hue][1],seed)
        painted=next
      }
      c.save();c.beginPath()
      for(let i=0;i<=36;i++){
        const y=i*height/36
        c.lineTo(width*progress+11*Math.sin(i*14.66)+15*Math.cos(i*2.327),y)
      }
      c.lineTo(0,height);c.lineTo(0,0);c.closePath();c.clip()
      c.drawImage(wash,0,0);c.restore()
    }
    inkMarks(c,art.pen)
  }
}

export function postcard(canvas:HTMLCanvasElement,code:string,id:number,name:string,number:number){
  canvas.width=width;canvas.height=height
  // Attached canvases inherit typography from the phone or the bag. Do
  // the lettering on the same detached stock as the painter's own copy.
  const sheet=canvas.isConnected?make():canvas
  const paint=easelArt(sheet,id)
  paint(unpackCard(code))
  lettering(sheet.getContext('2d')!,name,number)
  if(sheet!==canvas)canvas.getContext('2d')!.drawImage(sheet,0,0)
}
