import * as T from 'three'
import {pool,moveWheels} from './motorpool'
import type {Series} from './lineup'
import type {V} from './geometry'
import {Form, type Finishes, type Finish, trim, steel, chrome, rubber, bulb, stop, marker, leather, tau, add, between} from './workshop'

type Original='car'|'bus'|'van'|'wagon'
export type Kind=Original|Series|'camper'
const matte:Finish=[0x101113,.026], black:Finish=[0x101319,.52], clear:Finish=[0x324651,.5]
const damp=T.MathUtils.smoothstep
export const fleet=[0x23374d,0xedeceb,0x7c8387,0x712326,0xb8b8ba,0x1e3b38,0xc8bcad,0x24252c,0x434e58,0x3c516b]
export const axles=(k:Original):[number,number,number,number]=>k==='bus'?[1.06,.46,3,-3.26]:k==='van'?[.873,.362,1.5,-1.54]:[.808,.332,1.36,-1.36]
const rings:[number,number,Finish][]=[
  [-.106,.5,matte],[-.105,.91,rubber],[-.086,.989,rubber],[.078,1,rubber],[.103,.95,rubber],[.115,.78,rubber],[.11,.689,trim],[.116,.674,steel],[.115,.592,steel],[.096,.577,matte],[.049,.586,matte],[.039,.454,0x52545a],[.047,.17,0x414147],
]
function tire(form:Form,center:V,sign:number,r:number,high:boolean,variant=0) {
  const p=(x:number,d:number,a:number):V=>add(center,[x*sign,d*r*Math.cos(a),d*r*Math.sin(a)])
  const n=high?32:14
  const roll=high?rings:rings.filter((_,i)=>[0,2,3,5,6,8,11,12].includes(i))
  for(let i=1;i<roll.length;i++){
    const [x,d]=roll[i-1], [x1,d1,c]=roll[i]
    form.grid(n,1,(u,v)=>p(v?x1:x,v?d1:d,u*tau),c)
  }
  const spokes=variant%2?7:5
  for(let i=0;i<spokes;i++){
    const a=i*tau/spokes
    form.face(p(.112,.17,a-.2),p(.112,.17,a+.21),p(.115,.64,a+.164),p(.115,.64,a-.014),steel)
    if(high){
      form.face(p(.111,.24,a+.04),p(.112,.22,a+.18),p(.118,.6,a-.08),p(.118,.6,a-.154),chrome)
      form.face(p(.112,.17,a-.2),p(.115,.64,a-.014),p(.071,.64,a-.014),p(.062,.17,a-.2),trim)
      form.rod(p(.108,.135,a),p(.126,.135,a),.009,chrome,5)
    }
  }
  form.grid(high?16:8,1,(u,v)=>p(.117,v*.206,u*tau),steel)
  form.grid(high?12:6,1,(u,v)=>p(.119,v*.115,u*tau),black)
  if(high){
    for(const d of [.83,.894])form.line(34,t=>p(.112-(d-.83)*.04,d,t*tau),.0018,trim,3)
    for(const x of [-.045,.018,.065])form.grid(32,1,(u,v)=>p(x+.009*v,.999,u*tau),matte)
  }
}

const plate=(m:Form,y:number,z:number,sign:number,seed:number,size=.358)=>{
  m.box([0,y,z],[size+.031,size*.54,.02],trim)
  m.grid(1,1,(u,v)=>[(u-.5)*size*sign,y+(v-.5)*size*.5,z+sign*.011],[0xfaffff,3],(u,v)=>[u,(7-(seed%8)+v)/8])
}

function sedan(shell:Form,glass:Form,body:Finish,estate:boolean,near:boolean,seed:number){
  const N=near?6:3
  const edge=(z:number)=>.9-.027*Math.cos(z*2.13)-.185*Math.pow(Math.max(0,(Math.abs(z)-1.879)/.368),2)
  const shoulder=(z:number)=>.886-z*.018-.116*damp(z,1.54,2.25)-.085*damp(-z,2.03,2.25)
  const belt=(z:number)=>.958-.051*z-.056*damp(z,1.08,1.5)
  const arch=(z:number)=> {
    const d=Math.abs(Math.abs(z)-1.36)
    return d<.388?.329+Math.sqrt(.388**2-d*d):d<.407?.201+(.407-d)*6.73:.201
  }
  const flank=(s:number,z:number,t:number):V=>{
    const x=edge(z)-.034*(1.-t)**3+.012*Math.sin(t*Math.PI)-.008*Math.cos(t*9.)
    return [s*x, arch(z)+(shoulder(z)-arch(z))*t,z]
  }
  const point=(s:number,z:number,y:number):V=>flank(s,z,Math.max(0,(y-arch(z))/(shoulder(z)-arch(z))))
  const rear=estate?-2.071:-1.648
  const rearTop=estate?-1.78:seed%2?-.914:-1.084
  const roofHeight=estate?1.492:seed%2?1.408:1.437
  const lip=(s:number,z:number):V=>[s*(edge(z)-.059),belt(z),z]
  const hood=(u:number,z:number):V=>{
    const a=u*2-1
    const y=shoulder(z)+.015+.038*(1-a*a)+.012*Math.exp(-((Math.abs(a)-.76)**2)*190)
    return [a*edge(z),y,z]
  }
  // Fender arcs, undercuts and the long door crease use the same section.
  for(const s of [-1,1]){
    const sweep=[-2.246,-2.14,-2.045,-1.88,-1.77,-1.748]
    for(let a=1;a<2*N;a++)sweep.push(-1.36-.388*Math.cos(Math.PI*a/(2*N)))
    sweep.push(-.972,-.95,-.73,-.39,0,.4,.76,.95,.972)
    for(let a=1;a<2*N;a++)sweep.push(1.36-.388*Math.cos(Math.PI*a/(2*N)))
    sweep.push(1.748,1.77,1.88,2.045,2.14,2.246)
    const zAt=(u:number)=>sweep[Math.round(u*(sweep.length-1))]
    shell.grid(sweep.length-1,N,(u,v)=>flank(s,zAt(u),v),body)
    shell.grid(sweep.length-1,2,(u,v)=>{
      const z=zAt(u),a=flank(s,z,1)
      const b= z<rear||z>1.12?hood(s===1?1:0,z):lip(s,z)
      return add(between(a,b,v),[.018*s*Math.sin(Math.PI*v),.019*Math.sin(Math.PI*v),0])
    },body)
    for(const z of [1.36,-1.36]){
      const p=(a:number,r:number):V=>{
        const t=z+r*Math.cos(a)
        return [s*(edge(t)+.006),.329+r*Math.sin(a),t]
      }
      shell.grid(N*3,1,(u,v)=>p(u*Math.PI,.38+.016*v),trim)
      shell.grid(N*3,1,(u,v)=>add(p(u*Math.PI,.38),[-s*v*.21,0,0]),matte)
      if(near)shell.grid(24,2,(u,v)=>add(p(u*Math.PI,.391+.036*v),[s*.007*(1-v),-.002,0]),body)
    }
    const fold=(t:number,h:number)=>add(point(s,-.953+t*1.91,h),[.007*s,0,0])
    shell.line(N,t=>fold(t,.263),.024,trim,4)
    shell.line(2*N,t=>fold(t,.311),.009,body,4)
    shell.line(3*N,t=>add(point(s,-1.89+3.61*t,.794-.044*t),[.001*s,0,0]),.006,steel,3)
    for(const z of [-.955,-.18,.957]){
      shell.line(N,t=>add(point(s,z+.026*Math.sin(t*Math.PI),.256+t*(shoulder(z)-.256)),[.002*s,0,0]),near?.004:.007,matte,3)
    }
    for(const z of [-.86,-.067]){
      const pos=add(point(s,z,.788),[.011*s,0,0])
      if(near)shell.oval(pos,[.013,.038,.103],trim,undefined,false)
      shell.rod(add(pos,[s*.016,.013,-.086]),add(pos,[s*.016,.013,.078]),.017,near?chrome:body,5)
    }
  }
  shell.box([0,.221,0],[1.51,.103,3.95],matte)
  for(const s of [-1,1]){
    const from=s<0?-2.246:1.065,to=s<0?rear+.046:2.246
    shell.grid(2*N,2*N,(u,v)=>hood(u,from+(to-from)*v),body)
    const end=(a:number,t:number):V=>{
      const y=.19+(shoulder(s*2.246)-.16)*t+.034*t*(1-a*a)
      return [a*edge(2.246),y,s*(2.235+.04*(1-a*a)+.021*Math.sin(t*Math.PI))]
    }
    shell.grid(2*N,N,(u,v)=>end(u*2-1,v),body)
    shell.grid(2*N,1,(u,v)=>between(end(2*u-1,1),hood(u,2.246*s),v),body)
    shell.line(2*N,t=>add(end(2*t-1,.083),[0,0,s*.015]),.034,trim,5)
    shell.line(2*N,t=>add(end(2*t-1,.18),[0,0,s*.003]),.008,steel,4)
    if(near)shell.line(N*2,t=>add(end(2*t-1,.564),[0,0,s*.002]),.004,trim,3)
  }
  const bottomEdge=(s:number,side:number):V=>lip(side,s>0?1.12:rear)
  const roof=(u:number,v:number):V=>{
    const a=u*2-1
    return [a*(.686-.042*(2*v-1)**2),roofHeight+.05*(1-a*a)+.046*Math.sin(Math.PI*v),rearTop+(.437-rearTop)*v]
  }
  shell.grid(2*N,2*N,roof,body)
  for(const s of [-1,1]){
    const pane=(u:number,v:number):V=>{
      const low=between(bottomEdge(s,-1),bottomEdge(s,1),u)
      const p=between(low,roof(u,s>0?1:0),v)
      p[2]+=s*.064*Math.sin(v*Math.PI)*(1-(2*u-1)**2)
      p[1]+=.016*Math.sin(Math.PI*v)
      return p
    }
    const seal=(u:number,v:number)=>{
      const base=hood(u,s>0?1.12:rear)
      const ledge=pane(u,0)
      return between(base,ledge,v)
    }
    shell.grid(N*2,2,seal,body)
    glass.grid(2*N,N,pane,s>0?clear:[0x10202b,.948])
    if(near){
      const band=(u:number,v:number):V=>add(pane(u,.907+.089*v),[0,-.003,0])
      shell.grid(N*2,1,band,matte)
      // Fired ceramic frit around the edge of the laminated glass.
      for(const edge of [0,1])shell.grid(1,N,(u,v)=>pane(edge?.949+.05*u:.051*u,v),matte)
      if(s<0)for(let j=1;j<=9;j++)
        shell.line(12,t=>add(pane(.075+t*.85,.048+j*.079),[0,-.001,0]),.00121,0x423332,3)
      shell.line(N*2,t=>add(pane(t,.004),[0,.003,.009*s]),.012,steel,5)
    }
    shell.line(2*N,t=>pane(t,.012),.025,trim,6)
    shell.line(2*N,t=>pane(t,.979),.021,trim,6)
    if(near&&s>0)for(let k=0;k<2;k++){
      shell.line(5,t=>add(pane(.11+.426*k+t*.346,.05+.045*t),[0,.008,.005*s]),.007,trim,3)
    }
    const beside=(u:number,v:number):V=>{
      const low=lip(s,rear+(1.12-rear)*u)
      const high=roof(s>0?1:0,u)
      return add(between(low,high,v),[s*.015*Math.sin(Math.PI*v),0,0])
    }
    glass.grid(3*N,3,beside,[0x14242c,.91])
    shell.line(3*N,t=>beside(t,.02),.026,trim)
    shell.line(3*N,t=>add(beside(t,.008),[s*.017,0,0]),.013,chrome)
    shell.line(3*N,t=>beside(t,.982),.041,body)
    shell.line(3*N,t=>add(beside(t,.9),[s*.009,0,0]),.013,trim)
    shell.line(N,t=>beside(1,t),.045,body,8)
    shell.line(N,t=>beside(0,t),.059,body,7)
    const pillar=(.37-rear)/(1.12-rear)-.172
    for(const [pos,w,finish] of [[.05,.122,body],[estate?.235:.183,.027,trim],[pillar,.042,black],[.96,.027,trim]] as [number,number,Finish][]){
      shell.grid(1,4,(u,v)=>add(beside(pos+(u-.5)*w,v),[s*.016,0,0]),finish)
    }
    shell.grid(3,3,(u,v)=>add(beside((estate?.09:.208-.069*v)*u,v),[s*.019,0,0]),body)
    shell.grid(3,3,(u,v)=>add(beside(.988+.012*u,v),[s*.01,0,0]),body)
    shell.line(N*2,t=>add(beside(t,.948),[s*.029,0,0]),.006,chrome)
    if(near){
      shell.line(5,t=>add(beside(pillar,t),[s*.018,0,0]),.004,matte)
      shell.line(4,t=>add(beside(.868+.035*t,.02+t*.938),[s*.013,0,0]),.008,trim)
      shell.line(N*2,t=>add(beside(t,.995),[s*.035,.009,0]),.008,steel)
      shell.box([s*.79,.635,-.161],[.114,.513,2.064],matte)
    }
    if(estate)shell.line(N,t=>add(roof(s>0?.94:.06,.12+t*.75),[0,.047,0]),.023,steel)
    const anchor=beside(.88,.137)
    shell.rod(anchor,add(anchor,[s*.17,.037,-.01]),.03,trim)
    shell.oval(add(anchor,[s*.169,.047,.011]),[.137,.075,.093],body,[0,-s*.24,0],near)
    shell.oval(add(anchor,[s*.159,.05,-.048]),[.117,.06,.025],chrome,[0,-s*.24,0],false)
    if(near)shell.rod(add(anchor,[s*.17,.032,.099]),add(anchor,[s*.271,.032,.08]),.007,bulb,4)
  }
  // Wrap the lamps around the corners instead of placing cubes on the nose.
  for(const s of [-1,1]){
    for(const side of [-1,1]){
      const light=(u:number,v:number,z=0):V=>{
        const front=s>0
        const x=(front?.396:.274)+(front?.495:.617)*u
        const turn=damp(x,.67,.94)
        return [side*x,(front?.553:.613)+(front?.117:.139)*v+turn*.038+u*(front?.059:.042),
          s*(2.306-.068*x*x-.284*turn+z)]
      }
      shell.grid(2*N,2,(u,v)=>light(u,v),s>0?[0x323942,.85]:[0x771010,.61])
      for(const v of [0,1])shell.line(2*N,t=>light(t,v,.003),.009,black,4)
      shell.line(2*N,t=>light(t,.22+.48*t**4,.009),.013,s>0?bulb:stop,4)
      if(s<0)shell.line(2*N,t=>light(t,.713,.009),.012,stop,4)
      if(near&&s>0)for(const u of [.175,.452]){
        shell.oval(light(u,.534,.008),[.049,.046,.021],chrome,undefined,false)
        shell.oval(light(u,.534,.021),[.033,.032,.016],bulb,undefined,false)
      }
      shell.line(N,t=>light(.75+.237*t,.65,.01),.012,marker,4)
      const vent=(u:number,v:number):V=>[side*(.519+.24*u),.327+.12*v+.018*u,s*(2.279-.064*u)]
      if(s>0)shell.grid(2,1,vent,matte)
      shell.line(N,t=>add(vent(t,.24),[0,0,s*.009]),.017,s>0?chrome:stop,5)
    }
  }
  const grille=(u:number,v:number):V=>[(2*u-1)*(.379+.041*v),.33+.345*v,2.294+.015*Math.sin(v*Math.PI)-.02*(u*2-1)**2]
  shell.grid(8,3,grille,matte)
  for(const v of [0,1])shell.line(8,t=>grille(t,v),.014,chrome)
  for(const u of [0,1])shell.line(4,t=>grille(u,t),.013,steel)
  if(near)for(let i=1;i<9;i++)shell.line(7,t=>add(grille(t,i*.116),[0,0,.004]),.006,i===6?chrome:[0x363b3d,.42],3)
  shell.oval([0,.582,2.315],[.052,.033,.012],steel,undefined,false)
  shell.line(10,t=>[(t-.5)*.95,.711,-2.298+.019*(t*2-1)**2],.009,chrome,4)
  // The headrests are deliberately separate from the seat shoulders. From
  // outside the car the rear parcel shelf and headliner occlude the sky.
  const upholstery:Finish=seed%5===1?[0x382820,-.05]:[0x131419,-.05]
  const liner:Finish=[0x0c0d0d,.006]
  for(const s of [-1,1]){
    plate(shell,s>0?.429:.545,s*2.315,s,seed)
    shell.box([s*.39,.779,-.292],[.482,.53,.174],upholstery,[.19,0,0])
    shell.oval([s*.39,1.15,-.358],[.145,.117,.086],upholstery,[-.12,0,0],false)
    shell.oval([s*.401,1.084,-1.14],[.153,.079,.074],upholstery,[-.03,0,0],false)
    if(near){
      for(const l of [-1,1]){
        shell.rod([s*.39+l*.061,.998,-.337],[s*.39+l*.061,1.123,-.358],.011,steel,5)
        shell.oval([s*.39+l*.17,.805,-.225],[.067,.223,.09],upholstery,[.19,0,0],false)
      }
      shell.oval([s*.39,.477,-.043],[.256,.089,.275],upholstery,undefined,false)
      shell.rod([s*.681,.252,-2.134],[s*.681,.252,-2.292],.048,chrome,12)
      shell.rod([s*.681,.252,-2.291],[s*.681,.252,-2.294],.038,matte,10,0)
      // Lamp and crease around the recessed trunk face.
      shell.line(7,t=>[s*(.217+.478*t),.74+.064*t,-2.266+.036*t],.006,trim,4)
      shell.box([s*.521,.418,-2.281],[.239,.033,.016],[0x942921,.64])
      if(estate)shell.rod([s*.526,roofHeight+.033,-1.607],[s*.526,roofHeight+.111,-1.607],.039,trim)
    }
  }
  shell.box([0,.588,-.102],[1.53,.52,2.613],liner)
  shell.box([0,.769,-1.078],[1.393,.484,.175],upholstery,[.14,0,0])
  shell.box([0,.789,.776],[1.565,.252,.566],liner)
  shell.box([0,.887,-1.4],[1.55,.228,.57],liner)
  shell.box([0,1.029,-1.445],[.441,.056,.081],trim)
  shell.grid(4,N,(u,v)=>add(roof(u,v),[0,-.039,0]),liner)
  shell.line(18,t=>[.377+.176*Math.cos(t*tau),.886+.161*Math.sin(t*tau),.432+.051*Math.sin(t*tau)],.017,trim,5)
  if(near){
    shell.rod([0,roofHeight,.36],[0,1.285,.481],.018,matte)
    shell.box([0,1.294,.491],[.232,.074,.044],matte,[0,-.15,0])
    shell.box([0,1.294,.468],[.219,.061,.018],steel,[0,-.15,0])
    shell.box([0,roofHeight+.087,rearTop+.33],[.033,.073,.123],body,[-.31,0,0])
    if(!estate)shell.line(12,t=>add(hood(t,-2.167),[0,.023,0]),.017,body)
  }

}

function coach(m:Form,g:Form,tint:Finish,transit:boolean,near:boolean,seed:number){
  const half=transit?5.49:2.42,w=transit?1.22:.967,top=transit?3.01:2.11
  const floor=transit?1.141:1.056
  const shell:Finish=transit?[0xd9d8d4,.46]:tint
  const nose=transit?half:1.973
  const side=(s:number,z:number,y:number):V=>[w*s,y,z]
  const cap=transit?.126:.153
  const at=(s:number,k:number,u:number,y:number):V=>[s*(w-cap+cap*Math.sin(u*1.571)),y,k*(half-cap+cap*Math.cos(u*1.571))]
  const body=(lower:number,higher:number,f:Finish)=>{
    for(const s of [-1,1]){
      m.grid(1,1,(u,v):V=>[s*w,v?higher:lower,(half-cap)*(2*u-1)],f)
      m.grid(1,1,(u,v):V=>[(w-cap)*(2*u-1),v?higher:lower,s*half],f)
      for(const k of [-1,1])m.grid(4,1,(u,v)=>at(s,k,u,v?higher:lower),f)
    }
  }
  body(.232,.35,trim)
  body(.35,floor,shell)
  if(transit){
    body(.776,.809,[0xeb9b39,.47])
    body(.81,1.119,[0xbe1d28,.56])
    body(top-.295,top,[0xb21826,.46])
  }
  const topEdge=transit?top-.295:top-.117
  const up=transit?nose-.091:nose-.713
  const front=(u:number,v:number):V=>[(2*u-1)*(w-.061-v*.048),floor+v*(topEdge-floor),nose+(up-nose)*v-.045*(2*u-1)**2]
  g.grid(6,2,front,clear)
  if(!transit)m.grid(9,2,(u,v)=>[(u*2-1)*.945,floor+.014-.073*v+.027*Math.sin(u*Math.PI),nose-.055+v*.496],tint)
  m.line(6,t=>front(t,0),.038,black)
  if(transit)m.rod(front(.5,0),front(.5,1),.024,black)
  for(const s of [-1,1]){
    const sidePanel=(u:number,v:number):V=>[s*(w-v*.055),floor+v*(topEdge-floor),-half+.071+(nose-.132+half+(up-nose)*v)*u]
    m.line(3,t=>front(s>0?1:0,t),.064,transit?black:tint)
    m.line(4,t=>front(t,1),.052,transit?black:tint)
    if(transit){
      m.grid(1,1,(u,v)=>sidePanel(u,v),[0x283339,.51])
      for(let j=0;j<9;j++){
        const z=-4.76+j*1.18
        const door=(j===3||j===8)&&s===-1
        if(door)m.box([s*(w+.013),1.471,z],[.037,2.333,1.122],black)
        for(let i=0;i<(door?2:1);i++){
          const mid=z+(door?(i-.5)*.539:0)
          m.box([s*(w+.044),door?1.515:1.94,mid],[.018,door?1.94:1.29,door?.46:1.095],[0x16252d,.92])
          m.box([s*(w+.053),door?1.212:2.134,mid],[.028,.041,door?.46:1.095],door?marker:trim)
        }
      }
      m.box([s*(w+.021),.932,2.37],[.045,.063,3.14],steel)
      m.rod([s*.87,.323,half+.018],[s*.87,.612,half+.018],.071,chrome,8)
      m.box([s*.864,.569,half+.061],[.19,.124,.022],bulb)
    }else{
      m.grid(3,1,(u,v)=>sidePanel(u*.68,v),tint)
      g.grid(2,2,(u,v)=>sidePanel(.68+u*.32,v),clear)
      m.line(3,t=>sidePanel(.68,t),.059,black)
      m.line(6,t=>sidePanel(t,.985),.069,tint)
      m.rod(side(s,.30,.838),side(s,.489,.838),.026,trim)
      m.rod(side(s,-1.92,.429),side(s,1.89,.429),.063,trim)
      m.rod(side(s,-1.5,1.07),side(s,.18,1.07),.031,steel)
      m.grid(1,2,(u,v)=>add(sidePanel(.054+u*.55,.12+.77*v),[s*.009,0,0]),[0x1c2b33,.67])
      for(const j of [0,1]){
        const u=.073+.262*j
        m.grid(1,1,(a,b)=>add(sidePanel(u+.239*a,.152+.694*b),[s*.016,0,0]),[0x223239,.9])
        m.line(2,t=>add(sidePanel(u+.239*t,.81),[s*.019,0,0]),.01,steel,4)
      }
      for(const zz of [-1.54,1.5]){
        const hub=(t:number):V=>[s*(w+.006),.36+.39*Math.sin(Math.PI*t),zz-.39*Math.cos(Math.PI*t)]
        m.line(12,hub,.031,trim,5)
        m.grid(12,1,(u,v)=>between([s*(w+.004),.36,zz],hub(u),v),matte)
      }
      for(const zz of [-1.941,.16,1.579]){
        m.rod(side(s,zz,.468),side(s,zz,1.062),.006,trim,3)
      }
      m.line(3,t=>add(sidePanel(.674,t),[s*.015,0,0]),.019,trim)
      m.rod([s*.547,2.16,-2.063],[s*.547,2.16,1.03],.024,trim)
      for(const t of [-1.716,.855])m.rod([s*.547,2.16,t],[s*.547,2.04,t],.025,trim)
      for(const t of [.53,1.143,1.813])m.box([s*.824,t,-half-.033],[.099,.057,.057],steel)
      m.box([s*.45,1.509,-half-.047],[.66,.504,.021],[0x182934,.78])
      m.box([s*.413,1.509,-half-.06],[.586,.49,.015],[0x192632,.84])
      m.box([s*.446,.506,-half-.024],[.2,.047,.028],[0x8d191e,.43])
      m.rod(side(s,-1.66,2.09),side(s,.824,2.09),.036,steel)
      m.box([s*.693,.823,half],[.31,.144,.049],bulb)
      m.box([s*.797,.853,half+.025],[.082,.098,.034],marker)
    }
    m.rod(front(s>0?1:0,.112),[s*(w+.153),floor+.26,nose-.19],.03,matte)
    m.oval([s*(w+.139),floor+.323,nose-.241],[.124,.134,.086],black,undefined,false)
    m.rod([s*(w-.145),.543,-half-.019],[s*(w-.145),1.06,-half-.019],.059,stop)
    for(const k of [-1,1]){
      m.box([0,.372,half*k],[2*w-.113,.12,.118],trim)
      m.box([s*.46,1.51,-half],[.763,.64,.053],[0x283238,.64])
      m.box([s*.385,floor-.165,nose-.481],[.443,.65,.278],leather)
      m.oval([s*.39,floor+.271,nose-.51],[.176,.131,.119],leather,undefined,false)
    }
  }
  m.box([0,(topEdge+floor)*.5,-half+.079],[w*2-.04,topEdge-floor,.126],shell)
  m.box([0,top-.087,(up-half)*.5],[w*2-.087,.15,half+up+.002],shell)
  m.box([0,.234,0],[w*2-.167,.17,2*half-.148],trim)
  m.box([0,.63,half+.018],[.825,.31,.04],matte)
  for(let j=0;j<4;j++)m.box([0,.51+j*.067,half+.042],[.83,.015,.014],steel)
  if(!transit){
    m.rod([0,.434,-half-.024],[0,2.015,-half-.024],.009,trim)
    m.box([.138,1.013,-half-.042],[.191,.055,.085],trim)
    m.box([0,1.93,-half-.017],[.354,.053,.047],[0x961621,.68])
    for(const t of [-1.716,.855])m.rod([-.68,2.169,t],[.68,2.169,t],.017,steel,4)
    m.box([0,.82,nose-.189],[1.74,.576,.433],matte)
    for(let i=0;i<2;i++)m.line(4,t=>add(front(.085+.419*i+t*.343,.056+t*.054),[0,0,.011]),.009,matte,4)
  }
  if(transit){
    m.box([0,2.532,nose+.004],[2.018,.328,.041],black)
    for(let i=0;i<10;i++)m.box([-.83+i*.18,2.53,nose+.03],[.13,.118,.018],marker)
    m.box([0,top+.04,-1.201],[1.92,.15,6.47],steel)
    for(let j=0;j<7;j++)m.box([0,2.02+j*.086,-half-.005],[1.873,.035,.045],trim)
  }
  plate(m,.52,-half-.042,-1,seed)
}

function lamps(model:T.Group,palette:Finishes,kind:Original){
  const service=kind==='van'||kind==='bus'
  const z=kind==='bus'?-5.59:service?-2.5:-2.311
  const lift=kind==='bus'?2.82:service?1.983:1.025
  const brake=new Form(), reverse=new Form()
  brake.box([0,lift,service?z:-1.56],[.398,.036,.046],[0xfd0806,2.984])
  for(const side of [-1,1]){
    const x=service?kind==='bus'?1.078:.822:.525
    if(service)brake.box([side*x,.894,z],[.103,.254,.028],stop)
    else {
      const spot=(t:number):V=>[side*(.282+.374*t),.663+.031*t,-2.329+.022*t]
      brake.line(8,spot,.024,[0xfe1711,2.966],6)
    }
    reverse.box([side*(x-.079),.634,z-.004],[.122,.051,.027],bulb)
    const amber=new Form()
    amber.box([side*(service?x:.687),.722,z+.021],[.092,.061,.044],[0xff9b22,2.975])
    amber.box([side*(service?x:.722),.64,-z-.063],[.099,.065,.046],[0xff8a23,2.98])
    const turn=amber.mesh(palette.paint,side>0?'left':'right',false)
    turn.visible=false
    model.add(turn)
  }
  const stopLight=brake.mesh(palette.paint,'brake',false)
  const backup=reverse.mesh(palette.paint,'reverse',false)
  stopLight.visible=backup.visible=false
  model.add(stopLight,backup)
}

export function motorWorks(palette:Finishes){
  const library=new Map<string,T.Group>()
  const library3d=pool(palette)
  function make(model:Kind,color:number,detail=false,rolling=false,plate=0){
    if(model!=='bus'&&model!=='car'&&model!=='camper'){
      const prefab=library3d.make(model,color,detail,rolling,plate)
      if(prefab)return prefab
    }
    const kind:Original=model==='camper'||model==='van'||model==='truck'?'van':model==='wagon'?'wagon':model==='bus'?'bus':'car'
    const key=[kind,color,detail,rolling].join('/')
    let group=library.get(key)
    if(!group){
      group=new T.Group()
      group.name=kind
      const body=new Form(),glass=new Form()
      const seed=fleet.indexOf(color)<0?0:fleet.indexOf(color)
      const lacquer:Finish=[color,.747]
      if(kind==='car'||kind==='wagon')sedan(body,glass,lacquer,kind==='wagon',detail,seed)
      else coach(body,glass,lacquer,kind==='bus',detail,seed)
      const [x,r,front,rear]=axles(kind)
      for(const s of [-1,1])for(const z of [front,rear]){
        const center:V=[s*x,r,z]
        if(!rolling)tire(body,center,s,r,detail,seed)
        else{
          const part=new Form()
          tire(part,[0,0,0],s,r,detail,seed)
          const wheel=part.mesh(palette.paint,z===front?'steer':'wheel',false)
          wheel.position.set(...center)
          group.add(wheel)
        }
      }
      const shell=body.mesh(palette.paint,'coachwork')
      if(!rolling) {
        const f=shell.geometry.getAttribute('finish')
        for(let i=0;i<f.count;i++)if(f.getX(i)>2&&f.getX(i)<3)f.setX(i,.37)
      }
      group.add(shell,glass.mesh(palette.glass,'windows',false))
      if(rolling)lamps(group,palette,kind)
      library.set(key,group)
    }
    return group.clone()
  }
  function destroy(){
    for(const model of library.values())model.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    library.clear()
    library3d.destroy()
  }
  return {make,destroy,release:library3d.release}
}
export function wheelPose(car:T.Group,turn:number,travel:number,brake=false,reverse=false,time=0) {
  if(moveWheels(car,turn,travel,brake,reverse,time))return
  const r=axles(car.name as Original)[1]
  for(const child of car.children) {
    if(child.name==='brake')child.visible=brake
    else if(child.name==='reverse')child.visible=reverse
    else if(child.name==='left'||child.name==='right')child.visible=time%.76<.386&&(child.name==='left'?turn:-turn)>.121
    else if(child.name==='wheel' ||child.name==='steer')child.rotation.set(travel/r,child.name==='steer'?turn:0,0,'YXZ')
  }
}
