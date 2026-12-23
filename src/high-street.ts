import type {Batch,V} from './geometry'
import type {Pathways} from './pathways'
import {ground,seeded} from './terrain'
import {type Frontage,diningName,diningStyle} from './food-fronts'
import {business} from './directory'
import {lettering} from './local-signs'
import {colorsByShop,shopSlot} from './shop-names'

type FrontPoint=(s:number,y:number,d?:number)=>V
type Rail=(a:number,b:number,y:number,h:number,d:number,c:number,off?:number)=>void
const brass=0xb88a50,iron=0x353738,black=0x272820,cream=0xf3e2bd

// Rows two through eight in the facade shader are reserved for
// display glass, fascias, blade signs and the four vertical characters.
export function retailers(
  at:FrontPoint,rail:Rail,walls:Batch,solid:Batch,
  seed:number,edge:number,china:boolean,w:number,bottom:number,lintel:number,floor:number,gap:number,close:boolean,lastKind?:number,paths?:Pathways,firstKind?:number,tenants?:Frontage,
){
  const count=Math.max(1,Math.round(w/(china?5.4:6.134)))
  const height=Math.min(.787,floor*.228)
  const sign=lintel-height
  for(let j=0;j<count;j++){
    let slot=shopSlot(seed,edge,j,china)
    if(firstKind!==undefined&&j===0)slot=firstKind
    if(lastKind!==undefined&&j===count-1)slot=lastKind
    const assigned=tenants?.get(j)
    const codes=assigned?.codes
    if(codes)slot=diningStyle(codes[0])
    const kind=slot%12,shade=colorsByShop[kind][Math.floor(slot/12)]
    const trim=kind===2||kind===8?0xbcb6aa:kind===5||kind===10?0x733329:kind%2===0?0x504234:shade
    const paint=shade===0xf2dfbc||shade===0xf5dec4?iron:cream
    const a=j*w/count,b=(j+1)*w/count,width=b-a
    const r=seeded(seed^Math.imul(edge*13+j+1,97547237))
    const randomDoor=r()>.5
    const narrow=assigned?.left??randomDoor,side=narrow?1:-1
    const door=Math.min(1.326,width*.339)
    const u=narrow?a+door*.5:b-door*.5
    const [x,,z]=at(u,0,.228)
    const level=Math.min(sign-1.89,ground(x,z)+.164)
    if(paths){
      const [px,,pz]=at(u,0,1.042)
      const [cx,,cz]=at((a+b)*.5,0,.067)
      const [ax,,az]=at(a,0,.067),[bx,,bz]=at(b,0,.067)
      paths.shops.push({slot,tenants:codes,listing:codes?.length===1?codes[0]:undefined,p:[px,pz],sill:[x,z],yaw:Math.atan2(px-x,pz-z),height:level,center:[cx,cz],width,opening:door,start:[ax,az],end:[bx,bz]})
    }
    const [x2,,z2]=at(narrow?b:a,0,.03)
    const sill=Math.min(sign-1.347,Math.max(level+.277,ground(x2,z2)+.26))
    const left=narrow?a+door:a,right=narrow?b:b-door
    function sheet(aa:V,bb:V,cc:V,dd:V,row:number,tone:number){
      walls.quad(aa,bb,cc,dd,tone,.998,.998,row+.001,slot+.001)
    }
    solid.quad(at(a,bottom),at(b,bottom),at(b,level),at(a,level),0x81786b)
    sheet(at(b,level,.031),at(a,level,.031),at(a,sign,.031),at(b,sign,.031),2,0xffffff)
    walls.panes.push([at(b,level,.031),at(a,sign,.031)])
    const fascia=.137
    if(codes&&paths){
      const text=diningName(codes)
      const number=business(codes[0])?.address?.split(' ')[0]
      const draw=lettering(text,shade,parseInt(codes[0].slice(0,3),16),number)
      paths.signs.add('shop-'+codes[0],draw,at(b,sign,fascia),at(a,sign,fascia),at(a,lintel-.132,fascia),at(b,lintel-.132,fascia))
      rail(a,b,sign,lintel-sign-.13,.118,shade)
    }else sheet(at(b,sign,fascia),at(a,sign,fascia),at(a,lintel-.132,fascia),at(b,lintel-.132,fascia),3,0xffffff)
    rail(a,a+.126,level-.12,sign-level+.156,.192,trim)
    rail(left,right,level-.045,sill-level+.045,.12,shade)
    rail(left,right,sill-.043,.068,.211,trim)
    rail(a,b,sign-.051,.094,.171,trim)
    for(const q of [u-door*.5+.056,u+door*.5-.056]){
      rail(q-.054,q+.054,level,sign-level,.162,trim)
    }
    const top=Math.min(sign-.012,level+2.174)
    rail(u-door*.5,u+door*.5,top-.091,.106,.156,trim)
    rail(u-door*.5,u+door*.5,level,.435,.138,trim)
    const pane=Math.max(1,Math.round((width-door)/(kind===2?1.768:1.342)))
    for(let n=1;n<pane;n++){
      const q=left+(right-left)*n/pane
      rail(q-.024,q+.024,sill,sign-sill,.095,trim)
    }
    if(sign>level+2.118)rail(left,right,sign-.371,.047,.113,trim)
    if(close){
      const h=level+.891
      const handle=u+side*(door*.5-.177)
      for(const y of [h,h+.361])rail(handle-.019,handle+.019,y,.022,.169,brass,.034)
      rail(handle-.014,handle+.014,h,.384,.024,brass,.193)
      rail(u-door*.5,u+door*.5,level,.118,.16,0x9a8c73)
      rail(u-door*.5+.114,u+door*.5-.114,level+.374,.023,.157,brass)
      rail(u-door*.5-.019,u+door*.5+.019,level-.135,.143,.336,0xb3a99a)
      rail(u-door*.5,u+door*.5,level+.76,.047,.109,trim)
      if(sill-level>.281)for(let n=1;n<2*pane;n++){
        const q=left+(right-left)*n/(2*pane)
        rail(q-.023,q+.023,level,sill-level,.034,trim,.098)
      }
      if(sign-level>=2.157){
        rail(left,right,sign-.391,.018,.138,brass)
        for(let n=1;n<4*pane;n++){
          const q=left+(right-left)*n/(4*pane)
          rail(q-.009,q+.009,sign-.331,.296,.084,trim)
        }
      }
      if(j===0||r()>.65){
        for(const a of [u-.184,u+.184])solid.rod(at(u,top-.173,.101),at(a,top-.344,.119),.004,brass,4)
        const y=top-.497
        rail(u-.211,u+.211,y-.015,.168,.081,paint,.055)
        sheet(at(u+.194,y,.138),at(u-.194,y,.138),at(u-.194,y+.141,.138),at(u+.194,y+.141,.138),4,0xffffff)
      }
      if(r()>.47)for(let n=0;n<3;n++){
        const t=a+width*(n+.5)/3,y=lintel+.025
        solid.rod(at(t,y,.068),at(t,y+.097,.504),.016,iron,6)
        solid.rod(at(t,y+.111,.497),at(t,y-.009,.497),.064,trim,8,.125)
        solid.rod(at(t,y+.008,.497),at(t,y-.024,.497),.112,0xffdb91,8)
      }
    }
    if(china&&j%2===0&&gap>1.51&&floor>2.789){
      const v=a+.288,y=sign+.329
      const size=2.354
      for(const h of [y+.191,y+size-.226])rail(v-.038,v+.038,h,.072,.701,iron)
      rail(v-.089,v+.089,y,size,.793,kind%2?0x9f221b:0x2b4e49,.357)
      for(const d of [.353,1.15])rail(v-.097,v+.097,y,size,.024,brass,d)
      for(const dir of [-1,1]){
        const ox=v+dir*.092,l=dir>0?.384:1.133,r=1.517-l
        for(let n=0;n<4;n++){
          const t=y+(3-n)*size/4
          sheet(at(ox,t,l),at(ox,t,r),at(ox,t+size/4,r),at(ox,t+size/4,l),5+n,0xffffff)
        }
      }
    }else if(close&&j===0&&gap>1.34&&floor>2.679){
      const q=a+.192,y=sign+.038
      rail(q-.023,q+.023,y+.544,.058,1.297,black)
      for(const t of [.319,1.085])rail(q-.021,q+.021,y+.397,.159,.034,brass,t)
      rail(q-.046,q+.046,y,.419,1.067,trim,.173)
      for(const dir of [-1,1]){
        const ox=q+dir*.048,l=dir>0?.185:1.229,r=1.414-l
        sheet(at(ox,y+.016,l),at(ox,y+.016,r),at(ox,y+.403,r),at(ox,y+.403,l),4,0xffffff)
      }
    }
    if((r()>.606||kind===4||kind===7)&&gap>1.39&&sign-level>2.31){
      const depth=Math.min(gap-.477,1.176),n=2*Math.floor((right-left)/.682)+1
      const slope=Math.min(.279,sign-level-2.198)
      const stripe=r()>.32
      for(let index=0;index<n;index++){
        const p=left+index*(right-left)/n,q=left+(index+1)*(right-left)/n
        const tone=index%2&&stripe?cream:shade,y=sign-.031
        solid.quad(at(p,y,.139),at(q,y,.139),at(q,y-slope,depth),at(p,y-slope,depth),tone)
        solid.quad(at(p,y-slope,depth),at(q,y-slope,depth),at(q,y-slope-.133,depth),at(p,y-slope-.133,depth),tone)
      }
      for(const t of [left+.063,right-.063])solid.rod(at(t,sign-.593,.142),at(t,sign-slope-.034,depth),.014,iron,5)
    }
  }
}
