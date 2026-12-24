import type {Batch,V} from '../geometry'
import {seeded} from '../seeded'
import {colorsByShop} from '../shop-names'
import type {FixtureLight} from './exposure'

type Face=(u:number,y:number,inset?:number)=>V
const walnut=0x754632,brass=0xb9864d,ink=0x232320,cream=0xebd2a6
const covers=[0x83342a,0xc69741,0x45635c,0x353d50,0xd3c493,0x853826,0x62707b]

// Furnish only the rim of a surviving wall. A new opening takes its
// fixtures with it, and a continuous breach stays clear for the grapple.
export function shopFittings(m:Batch,at:Face,span:number,base:number,cap:number,
  slot:number,floor:boolean,ceiling:boolean,lamps:FixtureLight[],first:number){
  const kind=slot%12,paint=colorsByShop[kind][Math.floor(slot/12)]
  const noodle=kind===5||kind===10
  const food=noodle||kind===7||kind===9
  const r=seeded((slot+1)*98437+Math.round(span*51))
  const [x,,z]=at(0,base),[xx,,zz]=at(1,base)
  const dx=xx-x,dz=zz-z
  const slab=(u:number,y:number,w:number,h:number,depth:number,tint:number,start=.104)=>{
    const p=at(u,base+y,start+depth/2)
    m.box(p[0],p[1],p[2],w,h,depth,tint,dx,dz)
  }
  const patch=(a:number,b:number,y:number,h:number,d:number,color:number)=>{
    m.quad(at(a,base+y,d),at(b,base+y,d),at(b,base+y+h,d),at(a,base+y+h,d),color)
  }
  const pin=(x:number,y:number,d:number)=>at(x,base+y,d)
  const edge=Math.min(3.15,span*.5-.29),full=edge*2,height=cap-base
  const width=full*(.43+r()*.2),u=(edge-width*.5)*(r()<.5?-1:1)
  const start=u-width*.5,end=u+width*.5
  if(floor){
    // Chipped wainscoting. The counter is missing a section at one end.
    slab(0,.015,full,.815,.029,0x34281f)
    const count=Math.ceil(full/.26)
    for(let j=0;j<count;j++){
      const a=j*full/count-edge
      patch(a,a+full/count-.014,.076,.72-.41*r()**5,.135,r()<.81?paint:walnut)
    }
    slab(u,.083,width,.797,.137,food?0x8e392c:walnut)
    slab(u,.137,width+.02,.031,.018,brass,.242)
    slab(u,.81,width+.03,.035,.026,ink,.241)
    slab(u,.88,width+.06,.063,.207,food?0xd8bc97:0x96623e,.084)
    if(noodle&&width>.95){
      // Steamers and stacked porcelain along the part of the bar still attached.
      for(let j=0;j<3;j++){
        const atX=u+(j-1)*.256
        const n=j===0?3:j===1?2:1
        for(let k=0;k<n;k++){
          const t=.943+.085*k
          m.rod(pin(atX,t,.192),pin(atX,t+.077,.192),.105,j?0xc69151:0x95602e,10)
          m.rod(pin(atX,t+.077,.192),pin(atX,t+.085,.192),.107,cream,10)
        }
        const h=.943+n*.085
        m.rod(pin(atX,h,.192),pin(atX,h+.019,.192),.105,0xb38958,10,.001)
      }
    }else for(let j=0;j<4;j++){
      const a=start+r()*(width-.099),w=.032+.061*r()
      slab(a,.943,w,.025+.09*r(),w,r()<.5?cream:ink,.176)
    }
  }
  const y=Math.min(1.97,height-.597)
  if(noodle){
    // A surviving run of glazed tiles and a ceramic bowl on a slatted panel.
    const side=width*.475
    const rows=Math.max(3,Math.ceil(width/.235))
    for(let i=0;i<rows;i++){
      const a=start+i*width/rows
      const h=.46-.31*r()**3
      patch(a,a+width/rows-.012,.95,h,.147,r()<.7?0x447269:0x567b72)
    }
    slab(u,y-.432,width,.927,.056,0x542925)
    for(let i=0;i<rows;i++){
      const a=u+((i+.5)/rows-.5)*width
      slab(a,y-.419,width/rows-.021,.891,.018,r()<.71?paint:0x7f3b28,.16)
    }
    const size=Math.min(.315,side*.85)
    const rim=(a:number,b:number)=>pin(u+size*a,y+size*b,.189)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8
      m.tri(rim(-Math.cos(a),-.85*Math.sin(a)),rim(-Math.cos(b),-.85*Math.sin(b)),rim(0,0),cream)
    }
    m.rod(rim(-1.12,.09),rim(1.12,.09),.017,brass,4)
    m.rod(rim(-.48,-.89),rim(.48,-.89),.019,cream,4)
    for(const j of [-1,0,1]){
      const a=j*.467
      m.rod(rim(a,.23),rim(a-.14,.56),.014,cream,4)
      m.rod(rim(a-.14,.56),rim(a+.05,.98),.014,cream,4,.006)
    }
  }else if(food){
    // A framed menu, two columns of prices, and open serving shelves.
    const w=Math.min(width,1.98),bottom=y-.464
    slab(u,bottom,w,.94,.053,brass,.121)
    patch(u-w*.5+.038,u+w*.5-.038,bottom+.036,.869,.176,0x1d3532)
    patch(u-w*.22,u+w*.22,y+.289,.069,.179,cream)
    for(let j=0;j<2;j++){
      const a=u+(j-.928)*w*.5
      for(let i=0;i<5;i++){
        const v=bottom+.123+i*.118
        patch(a,a+w*(.14+.15*r()),v,.024,.18,i?0xc2c0a6:0xe3ab65)
        patch(a+w*.332,a+w*.393,v,.021,.18,cream)
      }
    }
  }
  const a=u<0?end+.12:-edge,b=u<0?edge:start-.12
  if(b-a>.42){
    const shelves=noodle?1:food?2:3
    for(let row=0;row<shelves;row++){
      const level=y-.57+row*.397
      if(level+.32>height-.19)break
      const left=a+(row===1?.122:0),right=b-(row===0?.16:0)
      slab((left+right)/2,level,right-left,.041,.168,walnut)
      for(let j=0;j<18;j++){
        const l=left+.146*j
        if(l>right-.124)break
        if(r()<.3)continue
        const w=.055+.058*r(),h=.099+r()*.149
        const cover=covers[Math.floor(r()*covers.length)]
        slab(l+w*.5,level+.041,w,h,.077,cover,.156)
        patch(l,l+w,level+.076,food?.042:.019,.235,cream)
        if(food)slab(l+w*.5,level+.041+h,.039,.046,.039,0x595339,.173)
      }
    }
  }
  if(ceiling&&height>2.83&&food){
    // One pendant still hangs from the edge of the surviving slab.
    const v=Math.min(height-.34,Math.max(2.5,Math.min(height-.92,2.89)))
    const pos=noodle?u+(u>0?-1:1)*width*.36:u
    const drop=pin(pos,v,.36)
    m.rod(at(pos,cap-.06,.36),drop,.016,ink,4)
    if(noodle){
      const bands=[.096,.139,.173,.19,.191,.179,.141,.095]
      const lamp=(i:number)=>pin(pos,v-.061*i,.36)
      m.rod(lamp(0),lamp(-.36),.104,ink,10)
      m.rod(lamp(7),lamp(7.43),.099,ink,10)
      const bulb=m.count
      for(let i=1;i<bands.length;i++){
        m.rod(lamp(i-1),lamp(i-.085),bands[i-1],0xea612d,12,bands[i])
        m.rod(lamp(i-.085),lamp(i),bands[i],0xa93419,12)
      }
      m.rod(lamp(7.43),lamp(7.61),.092,cream,10,.005)
      lamps.push({at:lamp(4),first,bulb,end:m.count})
    }else{
      m.rod(drop,pin(pos,v-.161,.36),.054,paint,10,.215)
      const bulb=m.count
      const light=pin(pos,v-.202,.36)
      m.rod(pin(pos,v-.166,.36),light,.18,0xffda89,10,.118)
      lamps.push({at:light,first,bulb,end:m.count})
    }
  }
}
