import {Form,trim,rubber,steel,marker,type Finish} from '../workshop'
import type {V} from '../geometry'

// Vale's two compact silhouettes share the grip and shoulder anchors of the
// character rig. The receiver points along +Z in local space.
const blue:Finish=[0x28464d,.37],alloy:Finish=[0x5a6b73,.72],brass:Finish=[0xc38a43,.63]
const paint:Finish=[0xe66922,.31],ink:Finish=[0x10161e,.13],ceramic:Finish=[0xe2dac4,.31]
const dark:Finish=[0x293036,.48],bright:Finish=[0xbcc7c3,.73],copper:Finish=[0xa45f39,.51]

// One opaque batch per weapon, including the bevels that pick up the sky.
function casing(f:Form,center:V,size:V,r:number,finish:Finish){
  const [x,y,z]=center,w=size[0]*.5,h=size[1]*.5,d=size[2]*.5
  const profile=[[-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]]
  const p=(i:number,s:number):V=>[x+profile[i][0],y+profile[i][1],z+s*d]
  for(let i=0;i<profile.length;i++){
    const j=(i+1)%profile.length
    f.face(p(i,-1),p(j,-1),p(j,1),p(i,1),i%2?alloy:finish)
  }
  for(const side of [-1,1]){
    f.face(p(0,side),p(1,side),p(4,side),p(5,side),finish)
    f.face(p(1,side),p(2,side),p(3,side),p(4,side),finish)
    f.face(p(5,side),p(6,side),p(7,side),p(0,side),finish)
  }
}

function optic(f:Form){
  const y=.146
  const ring=(a:number,b:number,r:number,s:number,finish:Finish)=>f.rod([0,y,a],[0,y,b],r,finish,22,s)
  f.box([0,.109,.135],[.056,.024,.096],ink)
  ring(.067,.208,.05,.046,dark)
  ring(.201,.233,.054,.055,trim)
  ring(.228,.237,.055,.041,alloy)
  ring(.058,.097,.055,.055,rubber)
  ring(.055,.059,.05,.055,alloy)
  ring(.055,.062,.05,.041,trim)
  ring(.062,.07,.041,.039,[0x99653b,.68])
  ring(.07,.071,.039,.001,[0x123a49,.56])
  f.oval([0,y,.07],[.038,.038,.007],[0x11445b,.63])
  f.oval([-.011,y+.018,.063],[.014,.002,.002],[0x7cb8c3,.61],[0,0,.43],false)
  f.oval([0,y,.061],[.003,.003,.002],marker,undefined,false)
  f.rod([0,y+.038,.148],[0,y+.058,.148],.019,trim,12)
  f.rod([0,y+.058,.148],[0,y+.061,.148],.019,alloy,12,.001)
  for(const s of [-1,1]){
    f.rod([s*.04,y,.135],[s*.062,y,.135],.019,trim,12)
    f.rod([s*.062,y,.135],[s*.063,y,.135],.017,alloy,12,.001)
    f.box([s*.064,y,.135],[.003,.004,.019],ink)
  }
}

function shoulder(){
  const f=new Form()
  casing(f,[0,-.021,-.108],[.076,.105,.263],.013,dark)
  casing(f,[0,.032,-.099],[.079,.028,.187],.009,trim)
  casing(f,[0,-.026,-.237],[.09,.149,.034],.013,rubber)
  for(let j=0;j<5;j++)f.box([0,-.073+j*.024,-.253],[.081,.012,.006],ink)
  for(const x of [-.04,.04])f.box([x,-.017,-.097],[.006,.029,.14],ink)
  f.box([0,-.103,.092],[.049,.167,.071],rubber,[-.23,0,0])
  f.box([0,-.05,.153],[.041,.041,.137],ink)
  f.box([0,.065,.146],[.05,.034,.204],trim)
  return f
}

export function machineGun(){
  const f=shoulder()
  casing(f,[0,.004,.174],[.119,.146,.36],.021,dark)
  casing(f,[0,.054,.184],[.124,.064,.337],.014,blue)
  casing(f,[0,.027,.007],[.123,.083,.049],.012,trim)
  f.box([0,.083,.162],[.075,.023,.28],trim)
  for(let i=0;i<11;i++)f.box([0,.097,.036+i*.024],[.076,.008,.012],alloy)
  optic(f)
  for(const s of [-1,1]){
    f.box([s*.063,.014,.125],[.009,.056,.172],ink)
    f.box([s*.068,.026,.127],[.004,.008,.133],alloy)
    f.box([s*.075,.02,.169],[.023,.017,.031],blue)
    for(let i=0;i<3;i++)f.box([s*.069,.001,.072+i*.018],[.005,.022,.009],i===2?ceramic:paint,[-.38,0,0])
    for(const u of [.046,.198,.345]){
      f.rod([s*.061,.019,u],[s*.072,.019,u],.008,trim,6)
      f.rod([s*.072,.019,u],[s*.074,.019,u],.008,bright,6,.0034)
    }
    for(const h of [.047,-.033])f.box([s*.061,h,.154],[.005,.004,.216],alloy)
  }
  // Offset feed box and a visible curved band of brass.
  casing(f,[-.053,-.115,.262],[.206,.19,.164],.014,blue)
  for(let i=0;i<4;i++)f.box([-.118+i*.041,-.143,.179],[.024,.064,.008],trim)
  casing(f,[-.054,-.193,.262],[.218,.037,.181],.009,trim)
  f.box([-.053,-.065,.262],[.209,.022,.166],paint)
  f.box([-.053,-.082,.262],[.21,.008,.169],rubber)
  f.box([-.056,-.038,.262],[.217,.018,.178],dark)
  for(const u of [-.121,-.078])f.box([u,-.065,.176],[.018,.049,.008],alloy)
  for(let i=0;i<9;i++){
    const a=i*.197,x=-.055-.09*Math.sin(a),y=-.034+.095*Math.cos(a)
    f.rod([x,y,.194],[x,y,.284],.009,brass,9,.008)
    f.rod([x,y,.195],[x,y,.2],.0104,brass,10)
    f.rod([x,y,.195],[x,y,.193],.0104,[0xe2b971,.57],10,.004)
    f.rod([x,y,.193],[x,y,.192],.004,dark,8,.0001)
    f.rod([x,y,.284],[x,y,.319],.008,copper,9,.001)
    f.box([x,y,.234],[.016,.021,.026],trim,[0,0,a])
    f.rod([x,y,.224],[x,y,.24],.011,alloy,9)
  }
  f.rod([0,0,.33],[0,0,.84],.034,ink,12)
  f.rod([0,0,.33],[0,0,.598],.064,blue,8)
  for(let i=0;i<7;i++){
    f.rod([0,0,.343+i*.035],[0,0,.359+i*.035],.066,i===5?paint:trim,8)
  }
  f.box([0,-.092,.45],[.048,.14,.065],rubber,[.15,0,0])
  f.rod([0,0,.721],[0,0,.837],.044,alloy,12)
  f.rod([0,0,.757],[0,0,.768],.046,paint,12)
  f.rod([0,0,.837],[0,0,.84],.044,dark,12,.026)
  f.box([0,.058,.549],[.017,.053,.026],ink)
  f.box([0,.083,.538],[.011,.011,.007],marker)
  for(const s of [-1,1])for(let i=0;i<3;i++)f.box([s*.044,0,.779+i*.021],[.004,.024,.011],ink)
  return f
}

export function scattergun(){
  const f=shoulder()
  casing(f,[0,.003,.134],[.126,.131,.28],.021,ceramic)
  casing(f,[0,.066,.151],[.133,.041,.251],.011,trim)
  for(let j=0;j<5;j++)f.box([0,.087,.145+j*.022],[.079,.009,.01],alloy)
  for(const side of [-1,1]){
    f.box([side*.064,.014,.074],[.007,.027,.086],ink)
    for(let j=0;j<3;j++)f.box([side*.069,.015,.043+j*.022],[.003,.019,.012],paint,[-.38,0,0])
    f.box([side*.024,.103,.038],[.013,.028,.016],trim)
    f.box([side*.024,.11,.029],[.007,.008,.004],marker)
  }
  f.box([0,.086,.073],[.071,.019,.131],alloy)
  f.rod([-.105,-.037,.24],[.105,-.037,.24],.115,trim,16)
  for(const s of [-1,1]){
    f.rod([s*.101,-.037,.24],[s*.112,-.037,.24],.096,paint,16)
    f.rod([s*.112,-.037,.24],[s*.113,-.037,.24],.096,paint,16,.057)
    f.rod([s*.112,-.037,.24],[s*.116,-.037,.24],.059,ink,16,.014)
    f.rod([s*.116,-.037,.24],[s*.117,-.037,.24],.015,alloy,8,.001)
    for(let j=0;j<6;j++){
      const a=Math.PI*j/3
      f.rod([s*.114,-.037+.071*Math.sin(a),.24+.071*Math.cos(a)],
        [s*.117,-.037+.071*Math.sin(a),.24+.071*Math.cos(a)],.009,steel,6)
    }
    const x=s*.044
    f.rod([x,0,.24],[x,0,.679],.044,alloy,12)
    f.rod([x,0,.531],[x,0,.681],.046,trim,12)
    f.rod([x,0,.643],[x,0,.653],.047,paint,12)
    f.rod([x,0,.681],[x,0,.684],.047,alloy,12,.031)
    for(let j=0;j<4;j++)f.box([x+s*.045,0,.554+j*.021],[.005,.022,.012],ink)
  }
  f.box([0,-.047,.444],[.174,.087,.171],paint)
  for(let i=0;i<4;i++)f.box([0,-.055,.383+i*.032],[.178,.081,.017],rubber)
  f.box([0,.052,.62],[.013,.039,.021],marker)
  return f
}
