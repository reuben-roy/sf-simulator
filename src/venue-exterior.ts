import * as T from 'three'
import {bills,program} from './event-bills'
import {texture,type V} from './geometry'
import {Form,tau,trim,bulb,type Finish,type Finishes} from './workshop'
import type {World} from './world'
import type {Front} from './fronts'
import {seeded} from './terrain'
import {bouquet,bucket} from './blooms'

const pi=Math.PI
const brass:Finish=[0xc0914e,.743],bronze:Finish=[0x6f4930,.54],oak:Finish=[0x603423,-2]
const stone:Finish=[0xe9cfaa,-.11],tile:Finish=[0xab5339,-.18],shale:Finish=[0x59463e,-.21]
const wine:Finish=[0x652030,.27],jasper:Finish=[0x311f21,.334],pearl:Finish=[0xe1c69f,.24]
const milk:Finish=[0xffdea0,2.925]
type Stamp=(x:number,y:number,z:number,w:number,h:number,region:'title'|0|1|3,turn?:number)=>void

function poster(f:Form,stamp:Stamp,x:number,y:number,z:number,size:number,which:0|1){
  f.box([x,y,z],[size+.126,size*1.31+.126,.092],oak)
  f.box([x,y,z+.052],[size+.058,size*1.31+.058,.026],brass)
  stamp(x,y,z+.07,size,size*1.31,which)
  for(const s of [-1,1]){
    f.rod([x+s*size*.444,y+size*.641,z],[x+s*size*.444,y+size*.729,z+.184],.012,brass)
  }
  f.box([x,y+size*.707,z+.181],[size+.06,.043,.065],bronze,[.511,0,0])
  f.box([x,y+size*.697,z+.172],[size,.012,.067],milk,[.511,0,0])
}
function arch(f:Form,x:number,y:number,z:number,r:number,span:number,depth:number,face:Finish){
  const at=(t:number,radius:number,d:number):V=>[x+radius*Math.cos(t*pi),y+radius*Math.sin(t*pi),z+d]
  f.grid(42,1,(t,u)=>at(t,r+span*u,depth),face)
  for(const m of [0,1])f.grid(42,1,(t,u)=>at(t,r+m*span,u*depth),face)
}
function doors(f:Form,glass:Form,parish:boolean){
  const r=parish?.911:1.043
  const wood=parish?oak:jasper
  f.box([0,1.139,.17],[r*2+.028,2.298,.32],0x21171c)
  for(const s of [-1,1]){
    const x=s*(r/2+.008)
    f.box([x,1.123,.328],[r-.02,2.21,.04],wood)
    if(!parish){
      f.box([x,1.254,.361],[r-.14,1.716,.027],0x1b191c)
      for(let i=0;i<14;i++){
        const u=x+(i-6.5)*.063
        f.box([u,1.273,.388],[.057,1.663,.021],i%3?[0xdd9559,2.21]:[0x82492b,2.17])
      }
      for(const h of [.428,1.192,2.092])f.box([x,h,.413],[r-.09,.024,.047],brass)
      for(const m of [-.098,.098])f.box([x+m,1.24,.421],[.019,1.654,.047],brass)
      glass.box([x,1.254,.456],[r-.15,1.684,.003],[0x493825,.614])
    }else{
      for(const m of [-1,1])for(const y of [.378,1.126,1.855]){
        f.box([x+m*.191,y,.368],[.343,.584,.069],[0x96533b,-2])
        f.box([x+m*.191,y,.411],[.292,.514,.041],[0x6e3926,-2])
        f.box([x+m*.191,y,.437],[.234,.446,.022],[0x8c523e,-2])
        f.oval([x+m*.191,y,.459],[.037,.037,.016],bronze,undefined,false)
      }
      for(const y of [.735,1.506]){
        f.box([s*.61,y,.404],[.589,.072,.062],trim)
        for(let i=0;i<4;i++)f.oval([s*(.376+i*.135),y,.438],[.013,.013,.018],bronze,undefined,false)
      }
    }
    for(const m of [-1,1])f.box([x+m*(r*.5-.038),1.136,.414],[.066,2.267,.144],wood)
    for(const y of [.164,2.166])f.box([x,y,.45],[r-.016,.022,.031],brass)
    const u=s*.157
    f.box([u,1.102,.473],[.099,.732,.046],bronze)
    for(const y of [.863,1.339])f.rod([u,y,.471],[u,y,.586],.025,brass,8)
    f.rod([u,.828,.586],[u,1.372,.586],.027,brass,12)
  }
  f.box([0,2.26,.392],[r*2,.087,.189],wood)
  f.box([0,.013,.513],[r*2+.327,.061,.724],pearl)
}
function lantern(f:Form,x:number,y:number,z:number){
  const at=(v:number,d=z+.221):V=>[x,y+v,d]
  f.box(at(.018,z),[.127,.416,.069],bronze)
  f.path([at(.094,z),at(.163,z+.101),at(.191),at(.176,z+.261),at(.15)],.015,trim)
  for(const s of [-1,1])f.rod(at(.171*s),at(.126*s),.022,trim,8,.138)
  f.rod(at(-.126),at(.126),.107,milk,8,.134)
  for(let i=0;i<8;i++){
    const a=i*pi*.25
    f.rod([x+.109*Math.sin(a),y-.13,z+.221+.109*Math.cos(a)],[x+.136*Math.sin(a),y+.13,z+.221+.136*Math.cos(a)],.0075,trim)
  }
}
function parishHouse(f:Form,g:Form,decals:Form,w:number,stamp:Stamp){
  const r=seeded(28781)
  const plaster:Finish=[0xe7be91,-.136]
  f.box([0,2.253,.072],[w,6.152,.291],plaster)
  f.box([0,-.215,.141],[w+.019,1.172,.337],shale)
  f.box([0,.386,.144],[w+.028,.118,.443],stone)
  f.box([0,.533,.155],[w,.186,.262],tile)
  for(let i=0;i<40;i++){
    const x=w*((i+.5)/40-.5)
    f.box([x,.532,.284],[w/40-.005,.159,.022],i%2?0x365a5d:0x577472)
    f.box([x,.531,.301],[.091,.091,.016],i%4?0xffd990:0xf1be80,[0,0,.7854])
    f.box([x,.531,.313],[.043,.041,.019],tile)
  }
  const crown=(u:number)=>5.258+.184*Math.cos(u*1.55)+1.264*Math.exp(-1.12*u*u)
  const edge=(v:number,z:number):V=>[v,crown(v),z]
  for(const d of [.191,-.329])f.grid(48,1,(u,v)=>{
    const x=(u-.5)*w
    return [x,4.91+(crown(x)-4.91)*v,d]
  },plaster)
  f.grid(48,1,(u,v)=>edge((u-.5)*w,.276-.712*v),tile)
  for(const [y,z,size] of [[-.173,.232,.063],[-.069,.238,.046],[.004,.286,.094]]){
    f.line(51,t=>{const p=edge((t-.5)*w,z);p[1]+=y;return p},size,y===.004?tile:stone,9)
  }
  for(let i=0;i<52;i++){
    const u=w*((i+.5)/52-.5)
    f.rod(edge(u,-.321),edge(u,.344),.068,[0xa54230,0xb35736,0xc06843][i%3],8,.074)
  }
  const bell:Finish=[0x746348,.61]
  f.box([0,6.946,.092],[.078,.906,.084],bronze)
  f.box([0,7.097,.091],[.575,.077,.084],bronze)
  f.box([0,5.354,.227],[1.092,.91,.079],0x442a18)
  f.grid(24,1,(u,v)=>[.541*Math.cos(u*pi)*v,5.8+Math.sin(u*pi)*.552*v,.273],0x442a18)
  arch(f,0,5.782,.218,.542,.139,.155,stone)
  for(const s of [-1,1])f.box([s*.612,5.325,.283],[.143,.954,.215],stone)
  f.box([0,4.876,.246],[1.711,.109,.378],stone)
  f.box([0,5.881,.32],[1.073,.117,.138],oak)
  const bellAt=(t:number):V=>[0,t,.389]
  f.rod(bellAt(5.181),bellAt(5.872),.029,bronze)
  f.oval(bellAt(5.166),[.089,.078,.089],bronze)
  f.rod(bellAt(5.261),bellAt(5.404),.298,bell,24,.186)
  f.rod(bellAt(5.406),bellAt(5.721),.186,bell,24,.148)
  f.oval(bellAt(5.717),[.149,.079,.149],bell)
  f.rod(bellAt(5.231),bellAt(5.272),.319,brass,26,.304)
  for(const s of [-1,1]){
    const x=s*2.356
    f.box([x,2.175,.218],[1.423,1.386,.15],oak)
    f.grid(24,1,(u,v)=>[x+.712*Math.cos(u*pi)*v,2.864+.712*Math.sin(u*pi)*v,.296],oak)
    const coord=(u:number,v:number):V=>[x+(u-.5)*1.298,1.563+v*(1.311+.647*Math.sqrt(Math.max(0,1-(u*2-1)**2))),.32]
    decals.grid(33,1,coord,0xffffff,(u,v)=>[(1026+508*u)/2048,.652-(3.526-coord(u,v)[1])*.255])
    g.grid(23,1,(u,v)=>{const p=coord(u,v);p[2]+=.015;return p},[0x437068,.031])
    arch(f,x,2.867,.249,.674,.071,.092,oak)
    arch(f,x,2.867,.218,.749,.192,.228,stone)
    f.line(43,t=>[x+.943*Math.cos(t*pi),2.866+.943*Math.sin(t*pi),.429],.042,tile)
    for(const m of [-1,1]){
      f.box([x+.829*m,2.186,.266],[.19,1.428,.351],stone)
      f.box([x+.816*m,2.862,.319],[.264,.102,.383],tile)
      f.box([x+.651*m,2.194,.304],[.073,1.352,.163],oak)
      f.box([x+.231*m,2.218,.345],[.03,1.291,.063],oak)
    }
    f.box([x,2.857,.332],[1.31,.053,.082],oak)
    for(let i=1;i<8;i++){
      const a=i*pi/8
      f.rod([x,2.862,.383],[x+.644*Math.cos(a),2.86+.645*Math.sin(a),.383],.012,bronze)
    }
    f.box([x,1.472,.298],[1.933,.119,.519],stone)
    f.box([x,1.38,.244],[1.743,.083,.412],tile)
    f.box([s*1.109,1.127,.317],[.316,2.328,.564],stone)
    for(const y of [.084,2.123,2.253])f.box([s*1.11,y,.337],[.446,.123,.678],stone)
    f.box([s*1.099,1.184,.611],[.144,1.818,.057],plaster)
    lantern(f,s*1.098,1.929,.641)
    bucket(f,r,[s*1.633,.317,.675],s<0?0xffb135:0xdb6028,[0xa55137,-.124],1.38)
    f.box([s*1.63,-.179,.446],[.607,1.04,.982],shale)
    f.box([s*1.63,.291,.475],[.666,.089,1.002],stone)
    poster(f,stamp,s*2.672,.933,.373,.533,s===1?1:0)
  }
  f.box([0,1.08,.129],[2.01,2.349,.335],0x271611)
  f.grid(26,1,(u,v)=>[.938*Math.cos(u*pi)*v,2.261+.94*Math.sin(u*pi)*v,.344],0x67412b)
  arch(f,0,2.266,.273,.933,.328,.323,stone)
  arch(f,0,2.264,.373,.909,.038,.204,oak)
  f.line(49,t=>[1.285*Math.cos(t*pi),2.266+1.285*Math.sin(t*pi),.541],.046,tile,8)
  for(let i=0;i<17;i++){
    const a=i*pi/16
    f.rod([.076*Math.cos(a),2.26+.076*Math.sin(a),.371],[.922*Math.cos(a),2.26+.922*Math.sin(a),.369],.021,brass,6,.023)
  }
  arch(f,0,2.266,.349,.346,.045,.055,brass)
  f.box([0,3.38,.568],[.221,.48,.174],stone,[0,0,0])
  f.box([0,4.137,.269],[3.245,.695,.324],tile)
  f.box([0,4.137,.426],[3.101,.596,.115],stone)
  stamp(0,4.137,.49,2.989,.537,'title')
  f.box([0,4.536,.222],[3.584,.081,.676],stone)
  for(let i=-11;i<12;i++){
    f.rod([i*.151,4.692,.136],[i*.151,4.563,.673],.078,i%3?tile:0xc5704e,9,.081)
  }
  doors(f,g,true)
}


function streetHall(f:Form,g:Form,w:number,stamp:Stamp){
  const r=seeded(9632)
  f.box([0,1.403,.04],[w,4.483,.103],jasper)
  f.box([0,3.568,.071],[w,.707,.331],wine)
  f.box([0,-.018,.127],[w,.576,.493],shale)
  for(const [y,h,d] of [[.246,.07,.495],[3.39,.139,.449],[3.65,.048,.385],[3.76,.021,.383],[3.94,.106,.523]]){
    f.box([0,y,d*.5],[w,h,d],brass)
  }
  for(const s of [-1,1]){
    for(const x of [1.28,w*.5-.241]){
      f.box([s*x,1.863,.365],[.491,3.702,.557],wine)
      for(const n of [-1,0,1])f.box([s*x+n*.154,1.715,.633],[.029,2.749,.059],brass)
      for(const y of [.294,3.366])f.box([s*x,y,.413],[.61,.369,.659],jasper)
      for(const y of [.137,.467,.535,3.193,3.527])f.box([s*x,y,.409],[.621,.037,.688],brass)
      f.box([s*x,1.932,.663],[.27,.938,.158],brass)
      for(let j=-2;j<3;j++){
        f.rod([s*x+j*.049,1.541,.739],[s*x+j*.049,2.317,.739],.024,milk,7)
      }
      for(const y of [1.603,2.233])f.box([s*x,y,.764],[.313,.027,.043],bronze)
    }
    const mid=s*3.285
    f.box([mid,1.74,.134],[3.546,2.732,.091],0x412224)
    f.box([mid,.562,.421],[3.51,.674,.481],wine)
    f.box([mid,.909,.407],[3.556,.088,.614],pearl)
    f.box([mid,.269,.584],[3.516,.032,.197],brass)
    for(let i=0;i<9;i++){
      const x=mid+(i-4)*.362
      f.box([x,.548,.662],[.329,.389,.031],jasper)
      f.box([x,.548,.687],[.254,.316,.036],wine)
      f.box([x,.548,.724],[.064,.064,.031],brass,[0,0,pi*.25])
    }
    // Two layers of gathered velvet open onto the wedding display.
    for(const m of [-1,1])for(let i=0;i<2;i++){
      f.grid(27,19,(u,v)=>{
        const fold=Math.sin(u*pi*11)
        const tie=Math.pow(Math.abs(v-.29),.673)
        const span=1.58-u*(.104+.711*tie+v*v*.359+.211*i)
        return [mid+m*span,.914+v*1.847+.04*fold,.308+fold*(.017+.039*tie)-.087*i]
      },i?[0xd7a67b,-.099]:[0x932c34,-.199])
      f.box([mid+1.482*m,1.476,.332],[.369,.075,.101],brass)
    }
    f.box([mid,2.73,.37],[3.467,.334,.356],wine)
    for(const x of [-.844,.844]){
      const u=mid+x
      const cake=s>0&&x<0
      if(cake){
        f.rod([u,.934,.418],[u,1.19,.418],.205,brass,19,.064)
        f.rod([u,1.172,.418],[u,1.237,.418],.282,pearl,32)
        for(let j=0;j<3;j++){
          const h=1.233+j*.193,d=.254-.049*j
          f.rod([u,h,.418],[u,h+.191,.418],d,pearl,24)
          f.rod([u,h+.018,.418],[u,h+.038,.418],d+.003,brass,24)
          f.oval([u,h+.187,.418],[d,.036,d],0xffedce)
          for(let a=0;a<21;a++){
            const t=a*tau/21
            f.oval([u+Math.sin(t)*d,h+.164,.418+Math.cos(t)*d],[.03,.03,.031],0xffecd4,undefined,false)
          }
        }
        bouquet(f,r,[u,1.706,.419],.583,0xc53746,6)
      }else if(s*x<0){
        f.rod([u,.934,.423],[u,1.414,.423],.21,brass,17,.15)
        bouquet(f,r,[u,1.306,.418],1.402,0xf59a7b,13)
        bouquet(f,r,[u,1.297,.375],1.017,0xffe3b4,9)
      }else poster(f,stamp,u,1.719,.329,.879,s<0?0:1)
    }
    g.box([mid,1.819,.71],[3.468,1.865,.003],[0x8f7671,.233])
    f.box([mid,1.74,.692],[.081,1.72,.103],brass)
    for(let j=0;j<9;j++){
      const x=mid+(j-4)*.388
      f.box([x,2.853,.509],[.357,.459,.048],[j%2?0xe9a455:0xb96739,2.469])
      for(const n of [-1,1]){
        f.rod([x-n*.199,2.858,.557],[x,3.096,.557],.013,bronze)
        f.rod([x-n*.199,2.858,.557],[x,2.607,.557],.013,bronze)
      }
    }
    f.box([mid,2.586,.654],[3.576,.086,.22],brass)
    for(const n of [-1,1])f.rod([mid+n*1.236,3.938,.287],[mid+n*1.236,3.132,1.059],.025,brass)
  }
  f.box([0,2.915,.758],[3.872,.69,1.268],jasper)
  f.box([0,2.923,1.389],[3.781,.646,.123],brass)
  stamp(0,2.923,1.46,3.672,.592,'title')
  f.box([0,2.563,.806],[4.017,.089,1.437],wine)
  for(const y of [2.526,3.291])f.box([0,y,.767],[3.986,.04,1.479],brass)
  for(const y of [2.473,3.364]){
    f.box([0,y,.743],[3.916,.062,1.412],wine)
    for(let i=-13;i<14;i++)f.oval([i*.141,y,1.452],[.032,.033,.041],milk,undefined,false)
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    f.oval([(i-3)*.587,2.424,.666+.32*j],[.047,.054,.048],bulb,undefined,false)
  }
  for(const s of [-1,1]){
    f.rod([s*1.793,3.875,.339],[s*1.793,3.351,1.316],.024,brass)
    f.box([s*3.625,3.241,.38],[2.881,.118,.931],jasper)
  }
  const x=3.605
  for(const y of [3.95,5.582])f.rod([x,y,.009],[x,y,1.422],.056,trim,9)
  f.box([x,4.706,1.683],[.327,2.159,1.448],jasper)
  for(const n of [-1,1]){
    f.box([x+n*.164,4.706,1.683],[.037,2.038,1.397],brass)
    stamp(x+n*.193,4.706,1.683,1.295,1.853,3,n*pi*.5)
  }
  for(const y of [3.652,5.782])f.box([x,y,1.683],[.418,.104,1.575],brass)
  for(let j=-6;j<=6;j++)f.oval([x,4.707+j*.157,2.413],[.069,.059,.067],milk,undefined,false)
  doors(f,g,false)
}

export function eventFront(spot:Front,palette:Finishes,root:T.Group){
  const parish=spot.id==='hall'
  const f=new Form(),g=new Form(),paper=new Form()
  let posted:ReturnType<typeof program>='ordinary'
  const art=texture(c=>bills(c,parish,posted),2048,1024)
  const print=new T.MeshLambertMaterial({side:T.DoubleSide,map:art,emissiveMap:art,emissive:0xffffff,emissiveIntensity:parish?.184:.362})
  const stamp:Stamp=(x,y,z,width,height,region,turn=0)=>{
    const title=region==='title'
    paper.grid(1,1,(u,v)=>[x+width*(u-.5)*Math.cos(turn),y+height*(v-.5),z-width*(u-.5)*Math.sin(turn)],0xffffff,
      (u,v)=>[(title?4+2040*u:region*512+4+504*u)/2048,(title?676+344*v:4+664*v)/1024])
  }
  const width=spot.width-.019
  if(parish)parishHouse(f,g,paper,width,stamp)
  else streetHall(f,g,width,stamp)
  root.name=spot.id
  root.add(f.mesh(palette.paint,spot.id+' entrance'),paper.mesh(print,'posters',false),g.mesh(palette.glass,'leadlight',false))
  return {root,update(w:World){
    const show=program(w)
    if(show===posted)return
    posted=show
    bills(art.image.getContext('2d')!,parish,show)
    art.needsUpdate=true
  }}
}
