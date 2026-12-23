import type {Brushwork} from './sisters'
import {enamel} from './sisters'
import {seeded} from './terrain'
import {tau} from './workshop'

type Pen=CanvasRenderingContext2D
const cream='#fff1d0',chocolate='#1e2433'
const sky=['#5c2b67','#a84667','#7f3f88','#2d4e88','#113369','#211844','#421952','#162345']
const sea=['#273764','#19436d','#173461','#193659','#0c535d','#152144','#293466','#181f33']
function horizon(g:Pen,x:number,y:number,ink:number){
  const sunX=40+x*432,sunY=y*338+86
  const color=enamel[ink],level=sunY+48
  const wash=g.createLinearGradient(0,-18,0,level)
  wash.addColorStop(0,sky[ink]);wash.addColorStop(.65,color);wash.addColorStop(1,'#f9af62')
  g.fillStyle=wash;g.fillRect(0,0,512,level+1)
  const halo=g.createRadialGradient(sunX,sunY,57,sunX,sunY,284)
  halo.addColorStop(0,'#ffc359f2');halo.addColorStop(1,'#ff7a4200')
  g.fillStyle=halo;g.fillRect(0,0,512,level)
  g.fillStyle='#ffec99'
  g.beginPath();g.arc(sunX,sunY,67,0,tau);g.fill()
  const r=seeded(Math.round(x*3723+y*294))
  for(let j=0;j<51;j++){
    const u=r()*548-90,v=r()*level
    g.fillStyle=j%2?'#ffe3ba4a':'#9d385521'
    g.beginPath();g.ellipse(u,v,82*r()+15,3.8*r()+.86,.023,0,tau);g.fill()
  }
  for(let i=0;i<3;i++){
    const mx=197*i-28
    const fall=i===1?17:83
    g.fillStyle=['#883d5f','#594469','#553956'][i]
    g.beginPath();g.moveTo(mx-156,level+4)
    g.bezierCurveTo(mx-33,level-fall,mx+13,level-17-fall,mx+217,level+5)
    g.fill()
  }
  const water=g.createLinearGradient(0,level,0,632)
  water.addColorStop(0,ink===4?'#168584':'#405892');water.addColorStop(1,sea[ink])
  g.fillStyle=water;g.fillRect(0,level,512,640-level)
  for(let j=0;j<231;j++){
    const u=512*r(),v=level+(642-level)*r()
    g.fillStyle=['#a3e9ea49','#11183638','#df697130'][j%3]
    g.fillRect(u-36,v,12+r()*73,1+r()*5)
  }
  for(let j=0;j<39;j++){
    const a=j/39,v=level+a*(636-level)*.79
    const w=(.69+r()*.497)*143*(1-a*.685)
    g.fillStyle=j%3?'#fbb572ee':'#ffeda8de'
    g.beginPath();g.ellipse(sunX+(r()-.5)*a*121,v,w*.5,(1+r()*4.55)*(1-.41*a),.024,0,tau);g.fill()
  }
}
function span(g:Pen,x:number,y:number,tone:string){
  const width=311,base=y*307+181
  const mid=x*173+168
  g.save()
  g.translate(mid,base)
  g.rotate(-.092)
  g.strokeStyle='#2a192778';g.lineWidth=5
  g.fillStyle=tone
  g.fillRect(-660,-1,1320,19)
  g.fillRect(-660,31,1320,8)
  g.lineWidth=7
  g.strokeStyle=tone
  for(let j=-2;j<2;j++){
    const a=(j+.5)*width
    g.beginPath();g.moveTo(a,-249)
    g.quadraticCurveTo(a+width*.5,168,a+width,-249)
    g.stroke()
    for(let n=1;n<12;n++){
      const t=n/12
      g.fillRect(a+width*t,-247+826*t*(1-t),3.8,248-826*t*(1-t))
    }
  }
  for(let s of [-1,1]){
    const u=s*width*.5
    for(const d of [-1,1]){
      g.fillRect(u+d*13-9,-267,18,398)
      g.fillRect(u+d*13-11,-276,22,21)
    }
    for(let i=0;i<5;i++)g.fillRect(u-22,-233+53*i,44,8)
    g.fillRect(u-35,119,70,27)
    g.fillRect(u-47,145,94,12)
    g.fillRect(u-23,23,46,9)
  }
  for(let i=-14;i<14;i++)g.fillRect(i*32,13,4,19)
  g.restore()
}
function flower(g:Pen,x:number,y:number,r:number,ink:string){
  g.save();g.translate(x,y);g.rotate((x+y)*.133)
  g.fillStyle=ink
  for(let i=0;i<7;i++){
    g.rotate(tau/7)
    g.beginPath()
    g.ellipse(r*.54,0,r*.507,r*.236,.053,0,tau);g.fill()
  }
  g.fillStyle=ink===enamel[2]?'#a02b17':'#ffb829'
  g.beginPath();g.arc(0,0,r*.263,0,tau);g.fill()
  g.restore()
}
function waves(g:Pen,x:number,y:number,color:string){
  g.fillStyle=color
  g.beginPath();g.moveTo(-60,699)
  for(let j=-2;j<=20;j++){
    const a=j*32
    g.lineTo(a,y*640+29*Math.sin(.022*a+x*8)+49*Math.cos(.006*a+1.41))
  }
  g.lineTo(621,698);g.fill()
  g.lineWidth=6;g.strokeStyle=cream;g.stroke()
  g.translate(0,18);g.lineWidth=3;g.stroke();g.translate(0,-18)
  for(let j=-1;j<=3;j++){
    const a=165*j+84*y,b=y*640+133+Math.cos(j*31.8)*33
    g.lineWidth=7;g.beginPath();g.moveTo(a,b)
    g.quadraticCurveTo(a+34,b+37,a+77,b-9)
    g.quadraticCurveTo(a+122,b+31,a+153,b-1);g.stroke()
  }
}
function wing(g:Pen,x:number,y:number,scale:number,tone:string){
  g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.173)
  g.fillStyle=tone;g.beginPath()
  g.moveTo(-61,-14);g.quadraticCurveTo(-37,-38,0,-4)
  g.quadraticCurveTo(28,-33,60,-19)
  g.quadraticCurveTo(19,-16,0,16)
  g.quadraticCurveTo(-26,-16,-61,-14);g.fill()
  g.restore()
}
function paint(g:Pen,mark:Brushwork){
  const {tool,ink,path}=mark,tone=enamel[ink],u=path[0][0],v=path[0][1]
  const x=u*512,y=v*640
  g.fillStyle=g.strokeStyle=tone
  switch(tool){
    case 0:horizon(g,u,v,ink);break
    case 1:
      g.beginPath();g.arc(x,y,81,0,tau);g.fill()
      for(let j=0;j<12;j++){
        const a=j*tau/12
        g.lineWidth=9
        g.beginPath();g.moveTo(x+96*Math.cos(a),y+96*Math.sin(a));g.lineTo(x+116*Math.cos(a),y+116*Math.sin(a));g.stroke()
      }
      break
    case 2:span(g,u,v,tone);break
    case 3:flower(g,x,y,84,tone);break
    case 4:waves(g,u,v,tone);break
    case 5:
      g.lineWidth=29;g.lineJoin=g.lineCap='round'
      g.beginPath();g.moveTo(x,y)
      if(path.length===1)g.lineTo(x+.8,y)
      else{
        for(let i=1;i<path.length;i++){
          const [u,v]=path[i],[p,q]=path[i+1]||path[i]
          g.quadraticCurveTo(512*u,640*v,(p+u)*256,(q+v)*320)
        }
      }
      g.stroke()
      break
    case 6:g.fillRect(0,0,512,640);break
    case 7:
      wing(g,x,y,.972,tone);wing(g,x-94,y-57,.636,tone);wing(g,x+52,y-76,.493,tone);break
  }
}

export function polishArt(g:Pen,i:number,marks:Brushwork[]){
  g.save()
  g.scale(g.canvas.width/512,g.canvas.height/640)
  g.fillStyle=['#b32a31','#e8ac62','#8f2035','#da605c','#efad9c'][i]
  g.fillRect(0,0,512,640)
  if(i===0){
    flower(g,317,171,139,cream);flower(g,136,353,92,'#ffae19');flower(g,335,498,77,'#ffc5a8')
  }else if(i===1){
    waves(g,.712,.64,'#156866');flower(g,161,203,91,cream)
  }else if(i===2){
    for(let t=0;t<9;t++)wing(g,(t%3)*168+71,134+Math.floor(t/3)*181+16*Math.cos(t),.72,cream)
  }else if(i===3){
    g.fillStyle=chocolate;g.beginPath();g.arc(33,624,267,0,tau);g.fill()
    flower(g,335,224,128,'#ffc958');flower(g,146,429,113,cream)
  }
  for(const s of marks)if(s.finger===i)paint(g,s)
  const fade=g.createLinearGradient(0,0,512,0)
  fade.addColorStop(0,'#51252e45');fade.addColorStop(.29,'#ffffee09')
  fade.addColorStop(.636,'#fffff003');fade.addColorStop(1,'#4f1c2b40')
  g.fillStyle=fade;g.fillRect(0,0,512,640)
  const rand=seeded(i*199+112)
  for(let k=0;k<5369;k++){
    g.fillStyle=k%3?'#f9d2b318':'#43241713'
    g.fillRect(rand()*512,rand()*640,.66+rand()*2,rand()*6+.53)
  }
  g.restore()
}
