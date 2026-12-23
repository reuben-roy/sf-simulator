import {seeded} from './terrain'

export const doorLacquer=[0x245357,0x883830,0x3c5644,0x33425b,0x844624,0x292d2c,0xe4ded2,0xc08b46]
export const garageLacquer=[0xc3cbc2,0xe4e0ce,0x775243,0x50616a,0x935737,0xd7d1c4,0x6c7979,0xddd5bd]

export function residentialPaint(c:CanvasRenderingContext2D,row:number,i:number){
  const r=seeded(i*831941+row*312883)
  const color='#'+(row===2?doorLacquer:garageLacquer)[i].toString(16)
  const gold='#d2aa6b'
  function fill(hue:string|CanvasGradient,x:number,y:number,w:number,h:number){
    c.fillStyle=hue
    c.fillRect(x,y,w,h)
  }
  function grad(x:number,y:number,w:number,h:number,colors:string[],vert=true){
    const ramp=c.createLinearGradient(x,y,x+(vert?0:w),y+(vert?h:0))
    colors.forEach((v,k)=>ramp.addColorStop(k/(colors.length-1),v))
    fill(ramp,x,y,w,h)
  }
  function line(tint:string,weight:number,...coords:number[]){
    c.strokeStyle=tint
    c.lineWidth=weight
    c.beginPath()
    c.moveTo(coords[0],coords[1])
    for(let n=2;n<coords.length;n+=2)c.lineTo(coords[n],coords[n+1])
    c.stroke()
  }
  function inset(x:number,y:number,w:number,h:number,d:number){
    line('#1219238f',d,x,y+h,x,y,x+w,y)
    line('#fff5d77d',d,x+w,y,x+w,y+h,x,y+h)
    line('#15191c8c',1,x+d,y+h-d,x+d,y+d,x+w-d,y+d)
    grad(x+d,y+d,w-d*2,h-d*2,['#15151c44','#17182014','#ffffff08'])
    if(h>6*d&&w>5*d){
      const a=x+d*1.71,b=y+d*1.53,l=x+w-d*1.71,t=y+h-d*1.53
      line('#fff9e669',d,a,t,a,b,l,b)
      line('#15151d68',d,l,b,l,t,a,t)
    }
  }
  if(row===4){
    // Clapboard, stucco, a tongue-and-groove plinth and brick. The
    // district material tints them to the paint on the house.
    fill('#f9f8f2',0,0,256,256)
    if(i<3){
      const step=i===1?16:12.8
      for(let y=0;y<256;y+=step)
        grad(0,y,256,step,['#a8a49a','#f4f3ef','#f9f7f0','#fffdf4'])
    }else if(i===3){
      for(let x=0;x<256;x+=8){
        fill('#3d3d422e',x,0,1.35,256)
        fill('#fffdfa',x+2,0,1.23,256)
      }
    }else if(i===7){
      fill('#b8b3aa',0,0,256,256)
      for(let k=0;k<32;k++)for(let j=-1;j<11;j++)
        fill(['#e7e3da','#fbf6ef','#d9d8d3'][Math.floor(r()*3)],j*25.6+(k%2)*12.8,k*8,24.75,7.1)
    }
    return
  }
  if(row===6){
    // Digits share a single strip so any house number fits on a plaque.
    for(let a=0;a<4;a++)for(let b=0;b<2;b++){
      const x=64*a,y=64*b
      fill('#252c2c',x,y,64,64)
      const digit=a+b*4+i*8
      if(digit>9)continue
      c.textAlign='center';c.fillStyle='#ffeac3'
      c.font='bold 51px Georgia'
      c.fillText(String(digit),x+32,y+49,44)
    }
    grad(0,128,256,68,['#283b3e','#808d8a','#4f5954'])
    for(let u=-256;u<544;u+=10)for(const dir of [-1,1])
      line('#f8c38555',.98,u,129,u+dir*55,194)
    fill('#423c34',0,196,256,60)
    for(let n=0;n<6;n++){
      const x=42*n+2
      grad(x,198,41,55,['#5e5445','#a9997c','#897956','#5d503b'])
      fill('#392a1e',x+3,204,35,5)
      fill('#f5eed5',x+8,215,24,7)
      fill('#312d29',x+18,233,4,5)
    }
    return
  }
  fill(color,0,0,256,256)
  if(row===2){
    const panes=[6,0,4,1,3,0,8,1][i], long=i===3||i===7
    const top=i===4?75:long?166:109
    const width=i===4?1:2
    if(!panes){
      for(const x of [27,137])for(const [y,h] of [[15,24],[51,75],[142,92]])
        inset(x,y,91,h,5)
    }else{
      c.save()
      c.beginPath()
      if(i===2||i===3){
        c.moveTo(31,top);c.lineTo(31,43)
        c.bezierCurveTo(45,7,215,7,225,43);c.lineTo(225,top)
      }else c.rect(31,17,194,top-17)
      c.closePath()
      c.strokeStyle='#121820af';c.lineWidth=12;c.stroke()
      c.strokeStyle='#fff8e3a1';c.lineWidth=3;c.stroke()
      c.clip()
      grad(31,17,194,top-16,['#15292e','#566b71','#394c52','#172930'])
      for(let j=0;j<21;j++){
        const x=r()*189+33
        fill('#b8bcb317',x,12,r()*9,top)
        if(i===3||i===7)fill('#ededdb18',x,59+r()*13,r()*6+4,115)
      }
      if(i===4){
        for(let k=-4;k<10;k++)for(const d of [-1,1])
          line('#e5bc66df',1.6,29*k,17,29*k+d*48,77)
      }else if(long){
        c.strokeStyle=gold;c.lineWidth=2
        c.strokeRect(47,25,162,133)
        for(let j=0;j<3;j++){
          const y=69+j*23
          line('#dcb076ed',1.8,128,y-19,157,y,128,y+19,99,y,128,y-19)
        }
      }else{
        const cols=panes===6?3:2
        for(let k=1;k<cols;k++){
          fill(color,27+k*194/cols,17,8,top)
          fill('#e8e5c855',27+k*194/cols,17,1.5,top)
        }
        for(let k=1;k<panes/cols;k++){
          const y=17+(top-17)*k/(panes/cols)
          fill(color,20,y-2,225,4.4)
          fill('#e7e5cb48',20,y-2,225,1)
        }
      }
      c.restore()
      const start=top+(long?13:29)
      for(let k=0;k<width;k++)inset(25+k*110,start,width===2?95:205,237-start,4)
      if(!long){
        fill('#271e18',83,top+12,90,8)
        grad(82,top+10,92,7,['#ffdfa1','#957143','#402c1f'])
        fill('#f5dfab',82,top+10,92,.8)
      }
    }
    if(i===5||i===7)grad(9,239,238,15,['#3c281c','#b0935c','#675437'])
    grad(0,0,256,31,['#1b181c9b','#291e2200'])
    return
  }
  const wooden=[2,4].includes(i)
  if(wooden){
    for(let j=0;j<750;j++)
      fill(j%4===0?'#2b1c1719':'#eed2a822',r()*256,r()*256,.2+r()*1.45,r()*108)
  }
  if(i===4||i===1){
    for(let j=0;j<2;j++){
      const x=j*128
      for(let k=0;k<3;k++){
        const u=x+10+37*k
        inset(u,59,34,179,2.35)
        fill('#29383a',u,9,34,41)
        fill('#e7d5af44',u+1,9,32,3)
        fill(color,u,27,35,3)
      }
      line('#211d1dcc',3,x+1,0,x+1,256)
      for(const y of [59,203]){
        const a=j===0?0:255,side=j===0?1:-1
        fill('#272525',a,y,side*24,6)
        fill('#282726',a+side*27,y+1,side*4,4)
      }
    }
  }else if(i===3||i===7){
    for(let y=0;y<256;y+=8)grad(0,y,256,8,['#181f2a70','#ffffff27','#00000000'])
    if(i===3)for(let k=0;k<4;k++){
      fill('#1d3037',183,k*49+13,59,31)
      fill('#53626a',185,k*49+14,55,4)
    }
  }else{
    const rows=i===0?4:5,cols=i===2?3:4,h=256/rows,w=250/cols
    for(let k=0;k<rows;k++){
      const y=k*h
      fill('#1f202660',0,y,256,1.6)
      for(let j=0;j<cols;j++){
        const x=3+w*j
        if(k===0&&i!==5){
          grad(x+3,y+8,w-6,h-16,['#19282c','#344f5a','#1f3038'])
          fill(color,x+w*.5,y+6,2,h-10)
          fill('#ebecd933',x+2,y+h-6,w-4,1.5)
        }else inset(x+3,y+9,w-7,h-17,2.3)
      }
    }
  }
  grad(0,0,256,22,['#10171e8a','#00000000'])
  grad(0,0,11,256,['#1117224f','#00000000'],false)
  grad(243,0,13,256,['#141b2000','#131b2462'],false)
  fill('#2a2a28',0,252,256,4)
}
