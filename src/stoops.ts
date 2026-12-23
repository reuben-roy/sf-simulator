import {apronHeight,type Pathways,plateNumber,plateSlot} from './pathways'
import {ground} from './terrain'
import type {V,Batch} from './geometry'
import {doorLacquer,garageLacquer} from './door-paint'

type Point=(u:number,y:number,depth?:number)=>V
type Panel=(a:number,b:number,y:number,t:number,band:number,col:number,tint:number,n?:number,l?:number,r?:number)=>void
type Rail=(a:number,b:number,y:number,h:number,d:number,c:number,off?:number)=>void
export type StreetWall={
  at:Point
  paths:Pathways|undefined
  resident?:number
  houseNumber?:number
  rail:Rail
  panel:Panel
  solid:Batch
  walls:Batch
  close:boolean
  seed:number
  fine:boolean
  victorian:boolean
  shade:number
  edge:number
  cream:number
  gap:number
  lintel:number
  bottom:number
}
const brass=0xca985e,bronze=0x765337,iron=0x273130,slate=0x565e60,shadow=0x363733
const pale=0xf6f3ee
const plaster=[0xc3c2b7,0xb7b4a7,0xaaa79d,0xcecabe]
function foot(at:Point,u:number,gap:number,d=0){
  const [x,,z]=at(u,0,d)
  return ground(x,z)+apronHeight(gap-d)
}

// Build a landing from street grade. Preserve headroom on uphill parcels
// and keep the curb side of the sidewalk clear.
export function stairPlan(grade:number,lintel:number,gap:number,style:number){
  const tread=.286
  const space=Math.max(0,Math.min(gap-2.47,2.38))
  const allowed=Math.max(0,Math.min(Math.floor((lintel-grade-2.296)/.162),Math.floor((space-.392)/tread)))
  const count=Math.min(allowed,[4,7,2,5,6,1,7,3][style&7])
  const threshold=Math.min(lintel-2.076,grade+.066+count*.162)
  const door=Math.min(2.168,Math.max(1.846,lintel-threshold-.232))
  const run=count?count*tread+.392:Math.min(.297,space)
  return {tread,count,threshold,door,run}
}
function section(s:StreetWall,a:number,b:number,low:number,high:number,row:number,panel:number,paint:number,depth=0){
  if(b-a<.009||high-low<.009)return
  const {at,walls}=s
  walls.quad(at(b,low,depth),at(a,low,depth),at(a,high,depth),at(b,high,depth),paint,
    .1234,.1234,row/8+.0008,(panel&7)/8+.0008)
}
function wall(s:StreetWall,a:number,b:number,low:number,high:number){
  if(b-a<.01||high-low<.01)return
  const tile=s.victorian?s.seed%3:4
  const cols=Math.ceil((b-a)/3.05)
  for(let n=0;n<cols;n++){
    const begin=a+n*(b-a)/cols,end=begin+(b-a)/cols
    const {at}=s
    const trim=tile<3?Math.min(.1233,.1233*(high-low)/2.96):.1233
    s.walls.quad(at(end,low),at(begin,low),at(begin,high),at(end,high),s.shade,
      .1234,trim,4/8+.0008,tile/8+.0008)
  }
}
function masonry(s:StreetWall,a:number,b:number,y:number){
  section(s,a,b,s.bottom,y,4,s.seed%3?4:7,plaster[(s.seed>>3)&3])
}
function transom(s:StreetWall,a:number,b:number,y:number,t:number,d:number,letters=false){
  if(b-a<.023||t-y<.059)return
  const {at,walls,seed}=s
  const start=letters?3:63,limit=letters?58:126
  walls.quad(at(b,y,d),at(a,y,d),at(a,t,d),at(b,t,d),0xffffff,.122,(limit-start)/2048,(6*256+start)/2048,(seed&7)*.125+.0015)
}
function number(s:StreetWall,u:number,y:number,d:number,width:number){
  const {seed,rail,walls,at}=s
  const a=u-width*.5,b=u+width*.5,t=y+width*.523
  rail(a-.008,b+.008,y-.008,t-y+.016,.032,bronze,d-.032)
  const digits=String(s.houseNumber??plateNumber(plateSlot(seed)))
  const step=Math.min(.082,(width-.019)/digits.length)
  s.solid.quad(at(b,y,d+.004),at(a,y,d+.004),at(a,t,d+.004),at(b,t,d+.004),0x252c2c)
  for(let i=0;i<digits.length;i++){
    const n=Number(digits[i]),hi=u+step*(digits.length*.5-i),lo=hi-step
    walls.quad(at(hi,y+.008,d+.007),at(lo,y+.008,d+.007),at(lo,t-.008,d+.007),at(hi,t-.008,d+.007),0xffffff,
      42/2048,60/2048,(6*256+194-64*((n>>>2)&1))/2048,((n>>>3)*256+(n&3)*64+11)/2048)
  }
}
function steps(s:StreetWall,l:number,r:number,t:number,count:number,tread:number,run:number){
  const {rail,solid,at,seed,gap,cream,edge,fine}=s
  const base=foot(at,(l+r)*.5,gap,run)
  const level=(n:number)=>t+(base-t)*n/(count+.34)
  const concrete=plaster[(seed>>3)&3]
  const painted=count>=3&&seed%5===0
  const top=painted?edge:concrete
  if(!run)return
  for(let k=0;k<Math.max(1,count);k++){
    const height=level(k)
    const z=k===0?0:k*tread+.392
    const depth=(k===0&&count?tread+.392:count?tread:run)
    const footOfStone=Math.min(base-.383,height-.34,foot(at,l,gap,z)-.276,foot(at,r,gap,z)-.276)
    rail(l,r,footOfStone,height-footOfStone-.019,depth+.001,painted?cream:0x9d978d,z)
    rail(l-.019,r+.019,height-.046,.049,depth+.03,top,z)
    if(fine&&count>0)rail(l,r,height-.069,.019,.017,0x605f58,z+depth)
  }
  if(fine&&run>.51){
    const m=(l+r)*.5
    rail(m-.37,m+.37,t+.002,.009,.365,seed%3?0x77634e:0x52473f,.05)
    for(let j=0;j<5;j++)rail(m-.326,m+.326,t+.011,.002,.013,0x372822,.086+j*.07)
  }
  if(count&&s.paths){
    const [x,,z]=at((l+r)*.5,t)
    const [a,,b]=at((l+r)*.5+1,t)
    s.paths.stairs.push({x,z,dx:a-x,dz:b-z,half:(r-l)*.5,run,deck:t,grade:base,count,tread})
  }
  if(count<2)return
  const old=(seed&1)&&s.victorian
  const wood=old?cream:iron
  for(const u of [l+.053,r-.053]){
    const m=level(count-1)
    for(const d of [.388,run-.076]){
      const high=d<.39?t:m
      rail(u-.047,u+.047,high-.005,.872,.094,wood,d-.047)
      rail(u-.066,u+.066,high+.74,.054,.132,old?edge:slate,d-.066)
      if(fine&&old){
        solid.rod(at(u,high+.843,d),at(u,high+.947,d),.076,cream,6,.032)
        rail(u-.059,u+.059,high+.134,.035,.118,edge,d-.059)
      }
    }
    const low=at(u,m+.837,run-.076),high=at(u,t+.837,.388)
    solid.rod(low,high,.042,old?edge:iron,5)
    solid.rod(at(u,t+.837,-.005),high,.039,old?edge:iron,4)
    if(!fine)continue
    for(let j=1;j<=2*count;j++){
      const frac=j/(2*count+1)
      const d=.388+frac*(run-.464)
      const y=t+.833+frac*(m-t)
      const w=old?.015:.009
      solid.quad(at(u-w,y-.93,d),at(u-w,y,d),at(u+w,y,d),at(u+w,y-.93,d),wood)
      solid.quad(at(u,y-.93,d-.013),at(u,y,d-.013),at(u,y,d+.013),at(u,y-.93,d+.013),wood)
      if(old&&j%2===0)rail(u-.022,u+.022,y-.35,.178,.044,cream,d-.022)
    }
  }
}

export function entranceDoor(s:StreetWall,a:number,b:number,shared=false){
  const {at,seed,lintel,gap,close,fine,cream,edge,rail,solid,victorian}=s
  const m=(a+b)*.5,w=b-a
  const pair=w>(shared?2.18:2.46)&&(shared||seed%4===0)
  const doorW=pair?1.69:Math.min(w-.4,1.011)
  const frame=Math.min(w-.238,doorW+(w>doorW+.946?.607:.173))
  const l=m-frame*.5,r=l+frame
  const leaf=m-doorW*.5
  const style=(seed>>>12)&7
  const paint=doorLacquer[style]
  const lip=foot(at,m,gap,.209)
  const {tread,count,threshold:y,door:h,run}=stairPlan(lip,lintel,gap,(seed>>>3))
  const t=y+h
  if(close&&s.paths){
    const [x,,z]=at(m,y),[px,,pz]=at(m,y,.584)
    s.paths.entrances.push({resident:s.resident,p:[px,pz],sill:[x,z],number:s.houseNumber??plateNumber(plateSlot(seed)),yaw:Math.atan2(px-x,pz-z),height:y,stairs:count})
  }
  const trans=Math.min(.426,lintel-t-.213)
  const cap=t+(trans>.144?trans:.037)
  const frameColor=seed%3?cream:edge
  const z=shared?-.414:style%3===0?-.27:-.14
  masonry(s,a,b,y)
  wall(s,a,l,y,lintel)
  wall(s,r,b,y,lintel)
  wall(s,l,r,cap,lintel)
  for(const u of [l,r]){
    const dir=u===l?-1:1
    solid.quad(at(u,y,z),at(u,y,.018),at(u,cap,.018),at(u,cap,z),frameColor)
    const col=u+dir*.047
    rail(col-.061,col+.061,y,cap-y,.093,frameColor)
    if(close){
      rail(col-.072,col+.072,y,.215,.136,frameColor)
      rail(col-.084,col+.084,cap-.156,.088,.141,edge)
      rail(col-.096,col+.096,cap-.068,.07,.162,cream)
      if(fine)for(const q of [-.026,.026])
        rail(col+q-.008,col+q+.008,y+.246,cap-y-.431,.018,0xb9b6ae,.084)
    }
  }
  solid.quad(at(l,y,z),at(r,y,z),at(r,y,.023),at(l,y,.023),0x939182)
  solid.quad(at(l,cap,z),at(r,cap,z),at(r,cap,.074),at(l,cap,.074),shadow)
  const sidelight=leaf-l
  for(const u of [l,m+doorW*.5]){
    const v=u+sidelight
    rail(u,v,y,t-y,.05,paint,z-.034)
    if(sidelight>.154){
      transom(s,u+.041,v-.041,y+.529,t-.085,z+.023)
      for(let j=0;j<5;j++)rail(u+.021,v-.021,y+.485+j*.286,.031,.02,paint,z+.029)
    }
  }
  for(let j=0;j<(pair?2:1);j++){
    const width=doorW/(pair?2:1)
    const x=leaf+j*width
    section(s,x,x+width,y,t,2,style,pale,z)
    const u=pair&&j===0?x+width-.104:x+.106
    if(close){
      rail(u-.025,u+.025,y+.886,.211,.022,bronze,z+.002)
      rail(u-.019,u+.019,y+.993,.062,.035,brass,z+.023)
      rail(u-.077,u+.029,y+1.018,.021,.023,brass,z+.054)
      if(fine&&[1,5].includes(style)){
        solid.rod(at(x+width*.5,y+1.4,z+.015),at(x+width*.5,y+1.4,z+.042),.035,brass,8)
      }
    }
  }
  if(pair)rail(m-.017,m+.017,y,h,.035,shadow,z)
  rail(l,r,t,.056,.056,paint,z)
  if(trans>.144){
    transom(s,l,r,t+.056,cap,z)
    if(close)for(const off of [-1,1])rail(m+off*frame*.278-.012,m+off*frame*.278+.012,t,cap-t,.048,paint,z)
  }
  rail(l-.128,r+.128,cap-.024,.093,.163,frameColor)
  if(close){
    rail(l-.169,r+.169,cap+.065,.054,.214,edge)
    if(victorian)rail(l-.126,r+.126,cap+.114,.043,.19,cream)
    number(s,m,trans>.236?t+.073:cap-.059,trans>.236?z+.07:.172,.306)
    if(r+.224<b){
      const mu=(r+.114+b)*.5
      rail(mu-.048,mu+.048,y+1.081,.196,.04,bronze)
      rail(mu-.032,mu+.032,y+1.179,.063,.027,0xebe0b3,.041)
      rail(mu-.019,mu+.019,y+1.11,.032,.021,iron,.04)
      if(shared&&b-r>.593){
        const q=(b+r+.103)*.5
        const w=Math.min(.71,b-r-.166)
        rail(q-w/2-.02,q+w/2+.02,y+.684,.324,.084,iron)
        transom(s,q-w/2,q+w/2,y+.707,y+.988,.09,true)
      }
    }
    if(fine&&l-a>.31){
      const mu=(a+l-.093)*.5
      const dy=y+1.762
      rail(mu-.038,mu+.038,dy,.207,.192,iron)
      solid.rod(at(mu,dy-.069,.162),at(mu,dy+.148,.162),.086,0xffdd9e,6,.105)
      solid.rod(at(mu,dy+.148,.162),at(mu,dy+.237,.162),.153,iron,6,.035)
      solid.rod(at(mu,dy-.109,.162),at(mu,dy-.034,.162),.028,iron,6,.11)
      for(const k of [-1,1])solid.rod(at(mu+k*.069,dy-.067,.225),at(mu+k*.081,dy+.149,.232),.009,iron,4)
    }
  }
  if(close&&gap>1.29)steps(s,Math.max(a+.014,l-.076),Math.min(b-.014,r+.076),y,count,tread,run)
}

export function garageDoor(s:StreetWall,a:number,b:number){
  const {seed,rail,at,lintel,gap,close,solid}=s
  const n=Math.max(1,Math.round((b-a)/4.785))
  const span=(b-a)/n
  for(let j=0;j<n;j++){
    const m=a+(j+.5)*span
    const style=(seed>>>8)&7
    const width=Math.min(span-.36,span>5.46?4.667:3.287+(seed%3)*.176)
    const l=m-width*.5,r=l+width
    const y=foot(at,m,gap)
    const cap=Math.min(lintel-.148,y+2.161+style%3*.063)
    const trim=s.cream
    const z=-.111
    masonry(s,a+span*j,a+span*(j+1),y)
    wall(s,a+j*span,l,y,lintel)
    wall(s,r,a+(j+1)*span,y,lintel)
    wall(s,l,r,cap,lintel)
    section(s,l,r,y,cap,5,style,pale,z)
    for(const u of [l,r]){
      solid.quad(at(u,y,z),at(u,y,.001),at(u,cap,.001),at(u,cap,z),slate)
      rail(u-.067,u+.067,y,cap-y,.108,trim,-.028)
    }
    solid.quad(at(l,cap,z),at(r,cap,z),at(r,cap,.012),at(l,cap,.012),shadow)
    solid.quad(at(l,y,z),at(r,y,z),at(r,y,.091),at(l,y,.091),slate)
    rail(l-.066,r+.066,cap-.043,.11,.108,trim)
    if(!close)continue
    rail(l-.119,r+.119,cap+.062,.057,.168,s.edge)
    const coat=garageLacquer[style]
    if(style===1||style===4){
      rail(m-.036,m+.036,y,cap-y,.065,coat,z)
      for(const u of [m-.118,m+.118]){
        rail(u-.017,u+.017,y+.861,.223,.057,iron,z+.041)
        for(const h of [.824,1.074])rail(u-.053,u+.053,y+h,.044,.049,iron,z)
      }
    }else{
      rail(m-.108,m+.108,y+.811,.101,.028,iron,z+.003)
      rail(m-.075,m+.075,y+.89,.023,.044,slate,z+.029)
    }
    if(style!==4&&style!==3&&style!==7){
      const rows=style===0?4:5
      for(let k=1;k<rows;k++)
        rail(l,r,y+(cap-y)*k/rows-.019,.019,.021,coat,z)
    }
    // A garage door stays level across a sloping lot.
    const depth=Math.max(.16,Math.min(1.27,gap-2.52))
    const ramp=(u:number):V=>at(u,foot(at,u,gap,depth)+.009,depth)
    solid.quad(at(l,y+.004,.002),at(r,y+.004,.002),ramp(r),ramp(l),0xada99e)
  }
}
