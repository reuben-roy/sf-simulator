import {Batch,type V} from '../geometry'
import {contains,seeded,type XY} from '../terrain'
import {local,world,whole,type Bounds,type Site} from '../structures/model'
import {prism,type Target} from './space'

const gunmetal=0x495360,coal=0x2a353b,concrete=0xa5a7a3

// The launch deck follows a diagonal roof edge. Access paint, expansion
// joints and a perimeter drain give the player scale before the first jump.
function deck(b:Batch,y:number){
  const r=Math.SQRT1_2
  const at=(u:number,v:number,h:number):V=>[2242+(u+v)*r,y+h,-1156+(v-u)*r]
  const box=(u:number,v:number,w:number,d:number,h:number,l:number,c:number)=>b.box(...at(u,v,h),w,l,d,c,r,-r)
  const random=seeded(62)
  for(let j=0;j<6;j++)for(let i=0;i<13;i++)
    box(i*1.92+1.05,j*1.92+1,1.907,1.907,0,.019,[0x747679,0x75787b,0x797b7c,0x777978][Math.floor(random()*4)])
  box(18.34,.129,36.54,.28,0,.136,gunmetal)
  box(18.34,.32,36.48,.115,0,.069,0xbdc1bc)
  box(18.34,.635,36.43,.089,.025,.007,0xdba54c)
  for(let k=0;k<60;k++){
    const u=k*.576+.42
    if(k%10<4)box(u,.47,.377,.094,.026,.006,0xf1c371)
    box(u,.31,.036,.134,.046,.029,0x35393c)
  }
  for(let k=0;k<131;k++){
    const u=.6+random()*15,v=.2+random()*7
    const tone=random()>.5?0x666766:0x8a8983
    box(u,v,.027+random()**4*.36,.007+random()*.021,.021,.003,tone)
  }
  // Arc of anti-slip paint around the emplacement, with a bolted center.
  const cu=8.16,cv=2.25
  for(let i=0;i<64;i++){
    const a=i*.098175
    const q=(rad:number,w:number)=>at(cu+rad*Math.sin(a+w),cv+rad*Math.cos(a+w),.034)
    b.quad(q(1.13,0),q(1.21,0),q(1.21,.092),q(1.13,.092),i%8<4?0xf6b240:0x2d3233)
    b.quad(q(.01,0),q(.872,0),q(.872,.099),q(.01,.099),gunmetal)
    if(i%4===0)b.rod(q(.794,0),at(cu+.794*Math.sin(a),cv+.794*Math.cos(a),.061),.036,coal,6)
  }
  for(const start of [.7,13.6,24.8]){
    const end=start===.7?3.48:start+8.75
    for(let i=start;i<end+.2;i+=1.38){
      b.rod(at(i,.15,.1),at(i,.15,.924),.032,gunmetal,7)
      b.rod(at(i,.15,.12),at(i,.15,.238),.07,coal,8)
    }
    for(const h of [.49,.928])b.rod(at(start,.15,h),at(end,.15,h),.036,0x9b9b8b,7)
  }
  for(let j=0;j<3;j++){
    box(16.9+j*1.97,3.75,1.82,2.86,.02,.21,coal)
    box(16.9+j*1.97,3.75,1.65,2.64,.23,.87,concrete)
    box(16.9+j*1.97,3.75,1.76,2.72,1.1,.084,gunmetal)
    for(let i=0;i<9;i++)box(16.9+j*1.97,2.421,1.51,.032,.32+i*.084,.031,gunmetal)
  }
  for(let j=0;j<3;j++){
    b.rod(at(2.66+j*.166,.99,.06),at(2.66+j*.166,9.63,.06),.049,0xb3b1ac)
    b.rod(at(2.66+j*.166,.99,.06),at(2.66+j*.166,1,.61),.05,gunmetal)
    b.rod(at(2.66+j*.166,1,.61),at(2.75+j*.166,.81,.57),.077,coal)
  }
}

export function roofline(b:Batch,t:Target,d:number){
  const {x,z,top:y,points}=t
  if(x===2264&&z===-1160){deck(b,y);return}
  const random=seeded((x*26591+z*8443)|0)
  if(d>144||points.length>30||t.top-t.bottom<11)return
  if(random()>.34)for(let i=0;i<points.length;i++){
    const a=points[i],c=points[(i+1)%points.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)
    if(l<1.22)continue
    b.box((a[0]+c[0])*.5,y,(a[1]+c[1])*.5,l,.217,.217,0x999693,dx/l,dz/l)
    b.box((a[0]+c[0])*.5,y+.211,(a[1]+c[1])*.5,l,.058,.254,0x686865,dx/l,dz/l)
  }
  if(random()<.25&&contains(points,x+3.36,z-2)){
    for(const u of [x+2.6,x+3.22]){
      b.rod([u,y,z-2],[u,y+1.05,z-2],.192,concrete,8)
      b.rod([u,y+1.05,z-2],[u,y+1.15,z-2],.238,gunmetal,10)
    }
    b.rod([x+2.67,y,z-2.88],[x+2.67,y+3.45,z-2.88],.039,gunmetal)
    for(let j=0;j<4;j++)b.rod([x+2.38,y+2.6+j*.238,z-2.97],[x+2.95,y+2.6+j*.238,z-2.79],.018,concrete)
  }
}

// Keep mechanical rooms inside the measured footprint and off stunt roofs.
// Only the near fan housings get separate blades, conduit and rain screens.
export function rooftopPlant(b:Batch,t:Target,distance:number,place:(points:[number,number][],height:number,x:number,z:number)=>void){
  const {x,z,top:y,points}=t
  if(distance>312||t.radius<7||points.length>24||t.gables)return
  const rand=seeded((x*918733)^(z*203911))
  if(rand()<.28)return
  let dx=1,dz=0,best=0
  for(let i=0;i<points.length;i++){
    const a=points[i],v=points[(i+1)%points.length],u=v[0]-a[0],w=v[1]-a[1],l=u*u+w*w
    if(l>best){best=l;dx=u/Math.sqrt(l);dz=w/Math.sqrt(l)}
  }
  const large=t.radius>17&&t.top-t.bottom>16
  const w=large?Math.min(12,t.radius*.51):3.1,d=large?Math.min(7,t.radius*.26):1.9
  const h=large?2.15:1.03
  const mx=x+(rand()-.5)*w,mz=z+(rand()-.5)*d
  const spot=(u:number,v:number):[number,number]=>[mx+u*dx-v*dz,mz+v*dx+u*dz]
  const footprint=[spot(-w*.5,-d*.5),spot(w*.5,-d*.5),spot(w*.5,d*.5),spot(-w*.5,d*.5)]
  if(!footprint.every(p=>contains(points,...p))||!contains(points,mx,mz))return
  place(footprint,h+.089,mx,mz)
  const box=(u:number,v:number,a:number,breadth:number,depth:number,l:number,paint:number)=>{
    const [px,pz]=spot(u,v)
    b.box(px,y+a,pz,breadth,l,depth,paint,dx,dz,false)
  }
  // Soft occlusion under the curb stays visible outside the shadow map.
  box(0,0,.023,w+.38,d+.38,.019,0x575656)
  box(0,0,.046,w,d,h-.046,rand()<.51?0x939594:0xb9b7ac)
  box(0,0,h-.14,w+.13,d+.14,.155,0x52575b)
  box(0,0,h,w-.12,d-.12,.058,0xaeb1ac)
  const small=distance<103
  if(large||small){
    const count=large?3:2,r=large?Math.min(.99,w*.13):.52
    for(let n=0;n<count;n++){
      const u=w*((n+.5)/count-.5)
      if(!small){box(u,0,h+.061,r*1.75,r*1.75,.027,0x3e4344);continue}
      const [cx,cz]=spot(u,0)
      b.rod([cx,y+h+.052,cz],[cx,y+h+.083,cz],r,0x333a3e,14)
      box(u,0,h+.084,r*1.82,.054,.018,0x7c7a77)
      box(u,0,h+.084,.054,r*1.82,.018,0x7c7a77)
      box(u,0,h+.096,.21,.21,.072,0x999c97)
      for(const sign of [-1,1]){
        box(u,d*.5*sign,.24,w/count-.36,.06,h-.57,coal)
        for(let j=.31;j<h-.33;j+=.116)box(u,d*.5*sign,j,w/count-.38,.091,.041,0x7d8585)
      }
    }
  }
  if(large&&distance<156){
    const side=rand()>.5?1:-1
    for(let j=0;j<3;j++){
      const u=(j-1)*.29
      box(u,side*(d*.5+1.06),.09,.24,2.16,.28,0x656b6c)
      box(u,side*(d*.5+.1),.07,.24,.29,.89,0x7c8080)
    }
  }
}

// Cutting a ground-floor bay must not remove the roof's landing surfaces.
// Subtract openings through the top storey in the same frame as the skin.
export function retainedRoof(units:Target[],site:Site,standing:Bounds[]){
  const span=whole(site)
  const caps:Target[]=[]
  for(const b of standing){
    if(b.hi[1]<span.hi[1]-.001)continue
    for(const unit of units){
      let poly=unit.points.map(([x,z])=>local(site,[x,unit.bottom,z]))
      for(const axis of [0,2])for(const sign of [-1,1]){
        const edge=sign===1?'lo':'hi'
        const plane=b[edge][axis]
        if(!poly.length||Math.abs(plane-span[edge][axis])<.001)continue
        const next:V[]=[]
        let from=poly.at(-1)!
        for(const to of poly){
          const a=(from[axis]-plane)*sign,c=(to[axis]-plane)*sign
          if((a>0&&c<0)||(a<0&&c>0)){
            const t=a/(a-c)
            next.push([from[0]+t*(to[0]-from[0]),0,from[2]+t*(to[2]-from[2])])
          }
          if(c>=0)next.push(to)
          from=to
        }
        poly=next
      }
      if(poly.length<3)continue
      const points=poly.map((p):XY=>{const [x,,z]=world(site,p);return [x,z]})
      caps.push(prism('building',{},unit.x,unit.z,unit.bottom,unit.top,points))
    }
  }
  return caps
}
