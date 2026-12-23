import {type StreetWall,entranceDoor} from './stoops'
import {apronHeight} from './pathways'
import {ground,seeded} from './terrain'
import {smallCrown,tree} from './trees'
import {flowers,citrus} from './front-garden'
import type {V} from './geometry'

const rust=0x8f4935,clay=0xac6045,iron=0x253133,bronze=0x987348
const limestone=0xd9cbb6,offWhite=0xf6ebd6,shade=0x736757,slate=0x363d46
const keyBlock=0xe5dcc9,plinth=0xaba093
const atGround=(s:StreetWall,u:number,d:number)=>{
  const [x,,z]=s.at(u,0,d)
  return ground(x,z)+apronHeight(s.gap-d)
}

function stoneArch(s:StreetWall,u:number,y:number,r:number,h:number,color:number,d:number,depth=.167){
  const {solid:m,at}=s
  const segment=(theta:number,dr:number,z:number)=>at(u+Math.cos(theta)*(r+dr),y+Math.sin(theta)*(r+dr),z)
  for(let i=0;i<17;i++){
    const a=i*Math.PI/17,b=(i+1)*Math.PI/17
    const height=i===8?h+.088:h,outer=d+(i===8?.048:0)
    const tint=i===8?offWhite:i%3===1?keyBlock:color
    m.quad(segment(a+.003,0,outer),segment(a+.003,height,outer),segment(b-.003,height,outer),segment(b-.003,0,outer),tint)
    m.quad(segment(a,0,outer-depth),segment(b,0,outer-depth),segment(b,0,outer),segment(a,0,outer),color)
    m.quad(segment(a,height,outer),segment(b,height,outer),segment(b,height,outer-depth),segment(a,height,outer-depth),tint)
  }
}

function balcony(s:StreetWall,u:number,w:number,level:number,d:number,stone:boolean){
  const {at,rail,solid:m}=s,a=u-w*.5,b=a+w
  const color=stone?offWhite:iron
  rail(a-.099,b+.099,level-.171,.143,d+.126,limestone)
  rail(a-.062,b+.062,level-.073,.093,d+.082,offWhite)
  const n=Math.floor(w/(stone?.244:.154))
  if(!s.close)return
  const cap=level+.827
  rail(a-.059,b+.059,cap,.066,.106,color,d-.038)
  rail(a,b,level+.117,.032,.06,color,d-.031)
  for(let k=0;k<=n;k++){
    const t=a+w*k/n
    if(stone){
      m.rod(at(t,level+.167,d),at(t,level+.359,d),.081,color,6,.047)
      m.rod(at(t,level+.355,d),at(t,level+.625,d),.044,color,6,.066)
      m.rod(at(t,level+.625,d),at(t,cap,d),.07,color,6,.048)
    }else{
      rail(t-.014,t+.014,level+.123,.708,.029,color,d-.015)
      if(s.fine&&k%2){
        const h=level+.461
        for(const dir of [-1,1]){
          const mid=at(t+dir*.071,h,d)
          for(const b of [-.17,.17])m.rod(at(t,h+b,d),mid,.012,iron,4)
        }
        m.rod(at(t,level+.41,d),at(t,level+.51,d),.039,bronze,6,.022)
      }
    }
  }
  for(const t of [a,b]){
    const r=stone?.103:.052
    rail(t-r,t+r,level,.876,2*r+.033,color,d-r)
    rail(t-r,t+r,cap,.062,d+.044,color)
    rail(t-.096,t+.096,level-.269,.113,d,limestone)
    for(let j=1;j<=4;j++)rail(t-.077,t+.077,level-.267-j*.092,.094,d*(1-j*.193),offWhite)
  }
}

// Glazing uses the middle of the same divided-light pattern as other
// homes. The reveal, round fanlight, sill and window guards sit in 3D.
function casement(s:StreetWall,u:number,y:number,w:number,h:number,arched:boolean,tint:number,index:number){
  const {at,rail,solid:m,walls}=s
  const a=u-w*.5,b=a+w,r=w*.5
  const top=y+h-(arched?r:0)
  const col=1+(index%2)+3*(index%3)
  const pane=(col===3||col===6?col-1:col)&7
  const sill=y-.113
  walls.quad(at(b,y,.043),at(a,y,.043),at(a,top,.043),at(b,top,.043),
    0xfffeef,195/2048,157/2048,(256+65)/2048,(pane*256+30)/2048)
  rail(a-.175,b+.175,sill,.126,.286,tint)
  rail(a-.115,b+.115,sill-.05,.059,.174,limestone)
  rail(a,b,top-.026,.056,.114,tint)
  for(const ux of [a-.064,b+.064]){
    rail(ux-.064,ux+.064,y,top-y,.183,tint)
    rail(ux-.091,ux+.091,top-.06,.116,.219,keyBlock)
    rail(ux-.078,ux+.078,y,.134,.21,keyBlock)
  }
  if(!arched){
    rail(a-.178,b+.178,top,.126,.205,tint)
    rail(a-.209,b+.209,top+.114,.043,.275,offWhite)
    return
  }
  stoneArch(s,u,top,r,.137,tint,.198)
  for(let j=0;j<14;j++){
    const p=(k:number,d:number)=>at(u+r*Math.cos(k*Math.PI/14),top+r*Math.sin(k*Math.PI/14),d)
    m.tri(at(u,top,.049),p(j,.049),p(j+1,.049),index%4?0x364647:0x937756)
    if(j%2===1)m.rod(at(u,top,.081),p(j,.081),.021,tint,4)
  }
  stoneArch(s,u,top,r*.34,.037,tint,.112,.061)
}

function portico(s:StreetWall,u:number,width:number,y:number,top:number){
  const {rail,at,solid:m}=s
  const pediment=top-.302
  const depth=1.814
  rail(u-width*.5,u+width*.5,pediment,.184,depth,s.shade)
  rail(u-width*.5-.098,u+width*.5+.098,pediment+.17,.092,depth+.116,limestone)
  rail(u-width*.5-.136,u+width*.5+.136,pediment+.252,.072,depth+.155,offWhite)
  const span=width*.5-.245
  for(const x of [u-span,u+span]){
    const bottom=atGround(s,x,depth)-.318
    const base=y+.438
    const d=depth-.233
    rail(x-.22,x+.22,bottom,base-bottom,.438,limestone,d-.219)
    rail(x-.261,x+.261,base-.108,.105,.524,offWhite,d-.262)
    m.rod(at(x,base,d),at(x,pediment-.185,d),.182,offWhite,12,.145)
    for(const [b,t,r,a] of [[base,.092,.202,.186],[base+.081,.111,.185,.176],
      [pediment-.278,.053,.182,.169],[pediment-.195,.061,.149,.205],[pediment-.135,.059,.2,.218]]){
      m.rod(at(x,b,d),at(x,b+t,d),r,keyBlock,12,a)
    }
    rail(x-.243,x+.243,pediment-.088,.091,.484,offWhite,d-.242)
  }
  const bulb=at(u,pediment-.42,1.133)
  m.rod(at(u,pediment,1.133),bulb,.015,iron,5)
  m.rod(bulb,at(u,pediment-.517,1.133),.042,iron,8,.158)
  m.rod(at(u,pediment-.513,1.133),at(u,pediment-.768,1.133),.12,0xffdea6,8,.096)
  m.rod(at(u,pediment-.763,1.133),at(u,pediment-.835,1.133),.121,iron,8,.029)
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    const pt=(y:number,r:number)=>at(u+Math.cos(a)*r,pediment-y,1.133+Math.sin(a)*r)
    m.rod(pt(.51,.125),pt(.769,.1),.011,iron,4)
  }
}

function garden(s:StreetWall,u:number,big:boolean){
  const {solid:m,at,rail}=s
  const gate=big?8.865:3.242
  const r=seeded(big?581760:152516)
  const rock=big?0xb8aba1:0xd5c095
  for(const dir of [-1,1]){
    const start=u+dir*(big?1.96:1.762)
    const end=big?u+(dir>0?14.552:-7.883):dir>0?Math.sqrt(298):0
    const lo=Math.min(start,end),hi=Math.max(start,end)
    const n=Math.max(1,Math.round((hi-lo)/1.93))
    const span=(hi-lo)/n
    const p=(u:number,d:number,h:number):V=>at(u,atGround(s,u,d)+h,d)
    for(let j=0;j<n;j++){
      const a=lo+j*span,b=a+span,x=(a+b)/2
      const base=atGround(s,x,gate),h=base+(big?1.241:.662)
      rail(a,b,base-.728,h-base+.704,.302,rock,gate-.159)
      rail(a-.017,b+.015,h-.051,.104,.371,offWhite,gate-.191)
      rail(a-.017,b+.015,h-.127,.055,.32,limestone,gate-.164)
      if(s.fine)for(let k=0;k<3;k++)
        rail(a,b,h-.147-k*.209,.013,.013,shade,gate+.143)
      const post=(v:number,main:boolean)=>{
        const w=main?.493:.321
        const level=h+(main?.57:.142)
        rail(v-w*.5,v+w*.5,base-.759,level-base+.76,w,rock,gate-w*.5)
        rail(v-w*.57,v+w*.57,level-.086,.115,w*1.14,offWhite,gate-w*.57)
        if(main){
          m.rod(at(v,level,gate),at(v,level+.142,gate),.183,iron,6,.109)
          m.rod(at(v,level+.142,gate),at(v,level+.441,gate),.109,0xffdfad,6,.158)
          m.rod(at(v,level+.441,gate),at(v,level+.591,gate),.223,iron,6,.029)
          for(let n=0;n<6;n++){
            const a=n*Math.PI/3
            const pt=(t:number,l:number)=>at(v+Math.cos(a)*l,level+t,gate+Math.sin(a)*l)
            m.rod(pt(.134,.117),pt(.459,.164),.012,iron,4)
          }
        }
      }
      if(j%2===0)post(a,a===start)
      if(j===n-1)post(hi,hi===start)
      for(let t=.293;t<span;t+=.524){
        const stalk=p(a+t,gate-.947,.056)
        const rise=1.32+r()*.742
        smallCrown(m,stalk,r,1.65,rise,0xc6db92)
        if(s.fine)flowers(m,p(a+t,gate-.607,rise*.796),.717,j%2?0xc25c56:0xeecaba,r,14)
      }
      for(let t=0;t<gate-.1;t+=1.06){
        const d=Math.min(t+1.06,gate)
        m.quad(p(a,t,.029),p(b,t,.029),p(b,d,.029),p(a,d,.029),0x80925a)
      }
    }
    const startOfWall=u+dir*(big?2.41:2.11)
    const steps=Math.round(gate/1.64)
    for(let j=0;j<steps;j++){
      const a=j*gate/steps,b=(j+1)*gate/steps
      const h=atGround(s,startOfWall,(a+b)*.5)+.281
      rail(startOfWall-.103,startOfWall+.103,h-.773,.76,b-a,rock,a)
      rail(startOfWall-.134,startOfWall+.134,h-.021,.081,b-a+.016,offWhite,a)
      for(let k=a;k<b;k+=.397){
        const v=startOfWall+dir*.259
        smallCrown(m,at(v,h+.011,k),r,.879,.531+r()*.337,0xe6ee9f)
        if(s.fine)flowers(m,at(v,h+.288,k),.689,dir===1?0xe0b698:0xf2e6c6,r,15)
      }
    }
    if(big){
      const [x,,z]=at(u+dir*5.092,0,4.278)
      tree(m,x,z,r,true,undefined,dir>0?6.341:5.729,dir===1?3:5)
      citrus(m,p(u+dir*3.68,6.67,.029),r,1.157,false)
    }else{
      citrus(m,p(start+dir*1.113,1.795,.016),r,1.256,false)
      for(const d of [3.69,4.48]){
        const v=start+dir*d
        const base=p(v,1.921,.019)
        const high=4.761+r()*1.311
        m.rod(base,at(v,base[1]+high*.817,1.921),.106,0x725443,7,.03)
        for(let k=0;k<8;k++)smallCrown(m,p(v,1.92,k*.432+.233),r,1.459-.081*k,high*.517,0x8caa7b)
      }
    }
  }
  const q=(v:number,d:number):V=>at(u+v,atGround(s,u+v,d)+.042,d)
  const end=gate+.462
  for(let j=0;j<Math.ceil(end*1.831);j++){
    const a=j/1.831,b=Math.min(end,a+.537)
    for(let k=0;k<6;k++){
      const lo=(k-3)*.391,hi=lo+.382
      const c=big?[0xe5d7be,0xd4ccb9,0xbeb5a1]:[0xb37252,0xbb795a,0xbe7e63]
      m.quad(q(lo,a),q(hi,a),q(hi,b),q(lo,b),c[(j*5+k)%3])
    }
  }
}

function terrace(s:StreetWall,side:number,high:number){
  const {at,solid:m,rail}=s
  const width=Math.sqrt(298)
  const y=high+.201
  const end=side===3
  rail(0,width,high-.098,.224,.43,offWhite)
  rail(0,width,high+.115,.088,.556,iron)
  if(!end)return
  // Ridgeline parallel to Pierce, pantiles running down to a wide eave.
  const left=at(-.49,y,.595),right=at(width+.49,y,.595)
  const a=at(4.292,y+2.606,-7.18),b=at(width-4.292,y+2.606,-7.18)
  const c=at(width+.49,y,-14.45),d=at(-.49,y,-14.45)
  m.quad(left,right,b,a,rust)
  m.quad(a,b,c,d,rust)
  m.tri(left,a,d,clay);m.tri(b,right,c,clay)
  for(const [p,q] of [[a,b],[left,a],[right,b],[d,a],[c,b]])m.rod(p,q,.118,clay,7)
  for(let i=0;i<99;i++){
    const x=-.483+.1834*i
    const t=Math.min(1,Math.max(0,Math.min(x+.49,width+.49-x)/4.782))
    m.rod(at(x,y,.595),at(x,y+t*2.606,.595-t*7.77),.052,i%4===1?0x944e3b:clay,5)
  }
  rail(1.866,3.071,y-.192,2.716,1.081,limestone,-6.812)
  rail(1.687,3.25,y+2.392,.139,1.342,keyBlock,-6.944)
  for(let j=0;j<3;j++)m.rod(at(2.05+j*.392,y+2.491,-6.234),at(2.05+j*.392,y+2.94,-6.234),.157,rust,8,.164)
}

export function hillFace(s:StreetWall,id:3|6,side:number,w:number,natural:number,top:number,near:number){
  const big=id===3
  const entry=big?side===4:side===3
  const wing=big&&side===6
  if(near>165||(!entry&&!wing))return false
  const {at,rail,solid:m,lintel,shade}=s
  const u=big?3.215:9.571
  const width=big?3.613:4.225
  const l=u-width*.5,r=u+width*.5
  const levels=big?4:3
  const span=(top-natural)/levels
  const fraction=(a:number,b:number,n:number,y:number,t:number,first:boolean,index:number)=>{
    if(b-a<.009)return
    const base=first?s.bottom:y
    s.panel(a,b,base,t,4,first?7:4,first?limestone:shade,Math.max(1,Math.floor((b-a)/4)))
    if(!n)return
    const step=(b-a)/n
    for(let j=0;j<n;j++){
      const mid=a+(j+.5)*step
      const wide=Math.min(1.997,step*.519)
      const low=first?Math.max(y+.613,atGround(s,mid,.012)+.327):y+(big?.668:.424)
      casement(s,mid,low,wide,t-.501-low,first&&t-low>2.17,offWhite,index+j)
      if(!first&&!big&&index<10&&index!==3)balcony(s,mid,wide+.168,low-.098,.501,false)
    }
  }
  if(entry){
    fraction(0,l,big?0:2,natural,lintel,true,6)
    fraction(r,w,big?0:2,natural,lintel,true,2)
    const wall={...s,seed:big?0x35789:0x54031,resident:id,edge:iron,cream:offWhite,victorian:false}
    entranceDoor(wall,l,r,true)
    portico(wall,u,width-.211,natural,lintel)
    if(near<95)garden(wall,u,big)
  }else fraction(0,w,4,natural,lintel,true,3)
  for(let f=1;f<levels;f++){
    const y=natural+span*f,t=y+span
    const index=f>1?13:1
    if(!big){
      fraction(0,l,2,y,t,false,index)
      fraction(l,r,1,y,t,false,index+2)
      fraction(r,w,2,y,t,false,index+3)
    }else fraction(0,w,entry?1:4,y,t,false,index)
    rail(0,w,y-.153,.115,.143,limestone)
    rail(0,w,y-.066,.078,.186,offWhite)
    if(f===1&&entry)balcony(s,u,width-.162,y+.019,1.875,big)
  }
  const hc=big?limestone:keyBlock
  for(const v of [.292,w-.292]){
    for(let k=0;k<Math.floor((top-natural)/.486);k++){
      const a=v===.292?0:w-(k%2?.605:.408)
      rail(a,a+(k%2?.605:.408),natural+k*.486,.469,.106,hc)
    }
  }
  rail(0,w,top-.321,.226,.328,limestone)
  if(big){
    rail(0,w,top-.167,.229,.443,offWhite)
    rail(0,w,top+.062,.386,.137,slate)
    rail(0,w,top+.421,.111,.264,iron)
  }else terrace(s,side,top)
  return true
}
