import {type Batch,type V} from './geometry'
import {ground,seeded} from './terrain'
import {east,south,yardXY,lunches,arcadeBoard} from './bay-grid'
import {banner,colours} from './yard-lettering'
import type {Furniture} from './streetscape'

const steel=0x949e9b,teal=0x294448,ink=0x252d30,ivory=0xfff1cb,shade=0x191e24
const cedar=[0xa75836,0xb57045,0x955c40,0xca8958,0x9e6241]
const mustard=0xda881e,crimson=0xaf3122,plaster=0xebdbb2

function counter(m:Batch,board:Batch,u:number,d:number){
  const s=d>0?-1:1
  const [x,z]=yardXY(u,d)
  const base=ground(x,z)+.032
  function pt(a:number,y:number,b:number):V{
    const [x,z]=yardXY(u+a*s,d+b*s)
    return [x,base+y,z]
  }
  function box(a:number,y:number,b:number,w:number,h:number,depth:number,c:number){
    m.box(...pt(a,y,b),w,h,depth,c,east,-south)
  }
  function sign(a:number,y:number,b:number,w:number,h:number,index:number){
    box(a,y-.038,b-.045,w+.076,h+.076,.083,ink)
    banner(board,pt(a-w/2,y,b),pt(a+w/2,y,b),pt(a+w/2,y+h,b),pt(a-w/2,y+h,b),index)
  }
  return {pt,box,sign}
}

export function trailer(m:Batch,letters:Batch,list:Furniture[],u:number,d:number,kind:number,fine:boolean){
  const {pt,box,sign}=counter(m,letters,u,d)
  const hue=colours[kind]
  list.push({p:yardXY(u,d-(d>0?1:-1)*2.083),type:lunches[kind][0],name:lunches[kind][1]})
  // The steel shell has a cut-through counter. Keep the interior bright
  // enough to read the jars and enamel bowls under the raised shutter.
  box(0,.247,0,6.617,.16,2.067,ink)
  box(0,.387,0,6.572,.765,2.42,hue)
  box(0,1.137,0,6.586,.061,2.428,steel)
  box(0,1.183,-1.171,6.534,1.366,.089,ivory)
  box(0,2.424,0,6.57,.438,2.436,hue)
  box(0,2.849,0,6.611,.089,2.467,steel)
  box(-1.36,2.931,-.491,.926,.266,.753,steel)
  box(-1.36,3.179,-.491,.962,.051,.784,ivory)
  for(const s of [-1,1]){
    box(s*3.244,1.139,.009,.095,1.313,2.417,hue)
    box(s*2.803,1.141,1.161,.96,1.286,.102,hue)
    box(s*2.317,1.154,1.184,.092,1.306,.138,steel)
    for(const t of [-1,1]){
      box(3.267*s,.401,t*1.188,.085,2.463,.087,steel)
      for(const pos of [1.388,2.112]){
        const a=t*pos
        m.rod(pt(a,.441,s*.85),pt(a,.441,s*1.219),.413,shade,16)
        m.rod(pt(a,.441,s*1.219),pt(a,.441,s*1.229),.414,shade,16,.229)
        m.rod(pt(a,.441,s*1.228),pt(a,.441,s*1.254),.231,steel,12,.125)
        m.rod(pt(a,.441,s*1.253),pt(a,.441,s*1.266),.129,ink,10,.071)
        m.rod(pt(a,.441,s*1.263),pt(a,.441,s*1.295),.073,steel,10,.002)
      }
      box(s*1.75,.848,t*1.209,1.736,.081,.153,steel)
    }
    box(0,1.001,s*1.206,6.551,.076,.028,ivory)
    box(0,.921,s*1.206,6.551,.026,.026,ivory)
    box(s*2.926,.112,-.651,.126,.227,.121,ink)
    box(s*2.926,-.061,-.651,.246,.171,.224,0x938b77)
    m.rod(pt(s*2.086,1.04,1.19),pt(s*2.086,1.165,1.751),.03,steel)
    m.rod(pt(s*2.167,1.337,1.177),pt(s*2.167,2.345,2.165),.019,ink,6)
    m.rod(pt(s*2.167,1.644,1.493),pt(s*2.167,2.345,2.165),.033,steel,6)
  }
  box(0,1.145,1.511,4.821,.079,.618,steel)
  box(.138,2.935,-.11,3.785,.287,.064,ink)
  sign(0,2.947,.129,4.021,.967,1+kind)
  sign(-2.77,1.43,1.274,.957,.699,4+kind)
  for(let n=0;n<17;n++){
    const a=(n/17-.5)*4.89,b=a+4.89/17
    const cloth=n%2?ivory:hue
    m.quad(pt(a,2.519,1.193),pt(b,2.519,1.193),pt(b,2.371,2.376),pt(a,2.371,2.376),cloth)
    m.quad(pt(a,2.371,2.376),pt(b,2.371,2.376),pt(b,2.248,2.376),pt(a,2.248,2.376),cloth)
    m.tri(pt(a,2.248,2.376),pt(b,2.248,2.376),pt((a+b)/2,2.207,2.376),cloth)
  }
  if(!fine)return
  for(const h of [1.421,1.789,2.137]){
    box(0,h,-.914,6.288,.043,.43,steel)
    for(let j=0;j<23;j++){
      const color=[ivory,teal,ink,0x9d6c32,0x604125][(j*7+kind)%5]
      const a=j*.27-2.971
      if((j+Math.floor(h*4))%5===2)continue
      if(h<1.7){
        for(let k=0;k<4;k++)m.rod(pt(a,h+.039+.031*k,-.926),pt(a,h+.1+.031*k,-.926),.056,ivory,8,.099)
      }else{
        m.rod(pt(a,h+.04,-.933),pt(a,h+.22,-.933),.081,color,9)
        m.rod(pt(a,h+.204,-.933),pt(a,h+.249,-.933),.086,ink,9)
        m.rod(pt(a,h+.085,-.933),pt(a,h+.179,-.933),.083,plaster,9)
      }
    }
  }
  for(let n=0;n<3;n++){
    const a=-2.67+2.674*n
    box(a,2.384,.72,1.667,.056,.126,0xffdc94)
    const t=pt(a,2.394,1.839)
    if(n===1)m.lights.push(t)
  }
  for(const s of [1,-1]){
    for(let n=0;n<3;n++){
      const a=(1.704+.133*n)*s
      m.rod(pt(a,1.221,1.519),pt(a,1.41,1.519),.056,[mustard,crimson,teal][n],9)
      m.rod(pt(a,1.41,1.519),pt(a,1.471,1.519),.06,ivory,7,.013)
    }
    box(s*1.39,1.225,1.321,.267,.163,.162,steel)
    box(s*1.39,1.38,1.321,.191,.062,.076,0xfffbef)
  }
  box(.527,1.218,1.483,.157,.158,.13,ink)
  box(.527,1.323,1.469,.367,.298,.067,ink)
  box(.527,1.343,1.507,.335,.247,.015,0x466b63)
  for(const b of [-1.04,-.46,.121,.671]){
    m.rod(pt(-1.726,2.444,b),pt(-1.726,2.031,b),.011,ink)
    m.rod(pt(-1.726,2.094,b),pt(-1.726,1.909,b),.137,kind===2?crimson:mustard,10,.061)
  }
}

export function picnic(m:Batch,labels:Batch,list:Furniture[],u:number,d:number,close:boolean){
  const {pt,box}=counter(m,labels,u,d)
  const r=seeded(u*178622)
  list.push({p:yardXY(u,d-Math.sign(d)*1.207),type:'seat',name:'Rest at the picnic table'})
  for(const i of [-1,0,1])box(0,.784,i*.274,2.214,.071,.262,cedar[(i+3)%5])
  for(const s of [-1,1]){
    for(const q of [-1,1]){
      m.rod(pt(.759*s,.016,q*.683),pt(.759*s,.787,q*.171),.068,ink,4)
      box(.759*s,.008,q*.662,.154,.031,.178,ink)
      box(.759*s,.368,q*.643,.1,.062,.452,teal)
      if(s===-1)for(let j=0;j<2;j++)box(0,.418,q*(.665+.161*j),2.147,.075,.154,cedar[j+1])
    }
    box(.759*s,.704,0,.119,.085,.834,ink)
    if(close&&r()>.338){
      m.rod(pt(.47*s,.847,-.063),pt(.47*s,.996,-.063),.045,ivory,9,.057)
      m.rod(pt(.47*s,.994,-.063),pt(.47*s,1.017,-.063),.06,ink,9,.056)
      box(.659*s,.858,.129,.223,.009,.115,0xfff8e9)
    }
  }
  if(Math.round(u)%3===2&&!close)return
  const accent=[0xab3023,0xb74d2e,0xe09736,0x456a50,0x2b6470][Math.floor(r()*5)]
  const radius=1.925
  const n=12
  const p=(j:number,t:number,h=0)=>pt(Math.cos(j*Math.PI*2/n)*radius*t,2.94-.593*t+h,Math.sin(j*Math.PI*2/n)*radius*t)
  m.rod(pt(0,.52,0),pt(0,3.011,0),.028,steel,8)
  for(let j=0;j<n;j++){
    const c=j%3===1?ivory:accent
    m.tri(p(j,0),p(j,1),p(j+1,1),c)
    m.quad(p(j,1),p(j+1,1),p(j+1,1,-.158),p(j,1,-.158),c)
    if(close){
      m.rod(p(j,0,-.018),p(j,1,-.018),.016,ivory,4)
      m.rod(p(j,0,-.789),p(j,.656),.012,steel,4)
    }
  }
}

export function arcadeCabana(m:Batch,letters:Batch,level:boolean){
  const {pt,box,sign}=counter(m,letters,...arcadeBoard)
  const gold=0xd99a43,wine=0x922922
  box(0,-.111,-2.874,6.468,.249,6.292,0x9c8770)
  box(0,.118,-5.981,6.467,3.159,.106,teal)
  box(0,3.175,-2.639,6.94,.219,7.136,teal)
  box(0,3.382,-2.639,7.057,.086,7.25,ivory)
  sign(0,3.018,.971,4.708,1.138,0)
  for(const s of [-1,1]){
    box(3.179*s,.038,-2.87,.106,3.144,6.051,teal)
    for(let i=0;i<19;i++)box(3.24*s,.128,-5.84+i*.322,.058,2.971,.27,cedar[i%5])
    box(3.188*s,.062,.236,.208,3.257,.194,wine)
    for(const h of [.074,1.544,2.921])box(s*3.181,h,-2.813,.253,.095,6.31,ivory)
    box(s*3.175,1.567,1.111,.107,2.092,.087,gold)
    m.rod(pt(3.169*s,1.593,.173),pt(3.169*s,2.668,1.101),.029,gold)
    for(let i=0;i<5;i++){
      const a=(.83+i*.455)*s
      box(a,2.844,-.083,.019,.344,.018,ink)
      m.rod(pt(a,2.827,-.083),pt(a,2.714,-.083),.054,gold,7,.128)
      m.rod(pt(a,2.727,-.083),pt(a,2.588,-.083),.102,0xffd38b,6,.056)
    }
  }
  box(0,2.991,-.852,6.182,.101,.061,0xffe699)
  box(0,2.998,-3.82,6.182,.112,.063,0xffe699)
  m.lights.push(pt(0,2.744,.207))
  for(let j=0;j<5;j++){
    const x=(j-2)*1.108,z=j===2?-.41:-1.272
    const color=[0x927045,teal,0xc6342c,0x274e6e,0x743546][j]
    box(x,.128,z,.952,.79,.901,color)
    box(x,.173,z+.46,.667,.356,.026,shade)
    box(x,.921,z-.387,.949,1.162,.096,ink)
    box(x,1.97,z,.986,.274,.993,color)
    sign(x,2.006,z+.503,.91,.209,[11,8,0,9,10][j])
    box(x,.931,z-.334,.911,1.037,.026,0x37595c)
    box(x,.916,z,.94,.026,.868,0x283b40)
    box(x,1.941,z+.436,.914,.027,.036,0xdca856)
    box(x,.566,z+.466,.936,.026,.021,gold)
    box(x,.208,z+.477,.642,.306,.025,0x333534)
    box(x,.304,z+.49,.614,.167,.02,0x141721)
    box(x+.289,.056,z+.476,.147,.089,.028,shade)
    box(x+.289,.093,z+.492,.083,.021,.029,steel)
    if(level){
      for(let i=-6;i<=6;i++){
        m.bush(...pt(x+i*.0695,1.947,z+.46),.022,.018,.023,0xffedab)
        for(const s of [-1,1])box(x+.463*s,1.526+i*.097,z+.455,.012,.029,.02,gold)
      }
      const sun=pt(x+.025,1.667,z-.311)
      const rim=(n:number)=>pt(x+.025+.186*Math.sin(n*Math.PI/10),1.667+.186*Math.cos(n*Math.PI/10),z-.311)
      for(let a=0;a<20;a++)m.tri(sun,rim(a+1),rim(a),0xffc879)
      box(x,1.441,z-.262,.929,.042,.016,wine)
      for(let side of [-1,1]){
        for(const u of [.003,.063])box(x+(u+.244)*side,1.305,z-.282,.027,.492,.024,wine)
        for(let a=0;a<5;a++)box(x+.273*side,1.388+.083*a,z-.258,.076,.013,.018,crimson)
      }
      const wire=(k:number)=>pt(x+.0264*k,1.603+.161*(k*.1)**2,z-.246)
      for(let a=-10;a<10;a++)m.rod(wire(a),wire(a+1),.009,crimson,4)
    }
    for(const a of [-.438,.438]){
      box(x+a,.915,z+.411,.051,1.082,.057,ivory)
      box(x+a,.896,z-.031,.051,1.084,.043,ivory)
    }
    box(x,.717,z+.57,.919,.122,.317,ivory)
    m.rod(pt(x-.184,.776,z+.569),pt(x-.184,.899,z+.569),.022,steel)
    m.bush(...pt(x-.184,.929,z+.569),.049,.049,.049,crimson)
    m.rod(pt(x+.207,.839,z+.569),pt(x+.207,.863,z+.569),.069,gold,12)
    m.bush(...pt(x+.207,.87,z+.569),.066,.028,.064,wine)
    if(!level)continue
    const random=seeded(848+j)
    if(j!==2)for(let a=0;a<29;a++){
      const tint=[0x418776,0xf5b541,0xc64437,0x4f819e,ivory,0xac5675][Math.floor(random()*6)]
      const q=x+(a%5-2)*.158+.023*random(),t=z-.139+(Math.floor(a/5)%3)*.201,h=1.016+.16*Math.floor(a/15)+.099*random()
      m.bush(...pt(q,h,t),.105,.102,.106,tint)
      m.rod(pt(q,h-.006,t),pt(q,h+.004,t),.101,0xffdda2,9)
      m.bush(...pt(q-.021,h+.056,t+.077),.013,.022,.012,ivory)
    }
    else for(let a=0;a<11;a++){
      const q=x+(a%4-1.5)*.212+(a>=8?.213:0),t=z-.19+Math.floor(a/4)*.251,h=1.023+.015*random()
      const tint=[0x46977d,0x453f49,0xee8e9e,0xb5512b,0x6b94b5,0x9c644d,0x83ad80,0xdc6939,0x91857c,0xe28b3d,0xe9dbc2][a]
      m.bush(...pt(q,h,t+.05),.071,.086,.067,0xffe2be)
      m.bush(...pt(q,h+.098,t+.071),.039,.029,.036,0xffedd4)
      m.bush(...pt(q,h,t),.094,.127,.096,tint)
      m.bush(...pt(q,h+.122,t),.084,.089,.089,tint)
      for(const s of [-1,1]){
        const ear=a===9&&s>0
        m.bush(...pt(q+s*(ear?.073:.041),h+(ear?.176:.197),t),ear?.067:.032,[2,6,8,9].includes(a)&&!ear?.093:.039,.029,tint)
        m.bush(...pt(q+s*.041,h-.045,t+.075),.034,.037,.048,0xffe8bb)
        m.rod(pt(q+s*.023,h+.15,t+.068),pt(q+s*.023,h+.15,t+.098),.008,ink)
      }
    }
    m.rod(pt(x,1.97,z),pt(x,1.723,z),.009,ink)
    m.rod(pt(x,1.764,z),pt(x,1.669,z),.042,steel,7,.069)
    for(const s of [-1,1]){
      m.rod(pt(x,1.71,z),pt(x+.134*s,1.589,z),.017,steel)
      m.rod(pt(x+.134*s,1.589,z),pt(x+.112*s,1.512,z),.014,steel)
    }
  }
}

export function festoon(m:Batch,letters:Batch,near:boolean){
  const {pt,box}=counter(m,letters,0,-.00001)
  for(const a of [-129,-110,-91,-72,-53,-34,-15]){
    for(const d of [-11.219,11.219])box(a,-.58,d,.136,5.439,.137,teal)
    function line(x:number,z:number,u:number,v:number,n:number){
      const p=(t:number,h=0)=>pt(x+(u-x)*t,4.638-t*(1-t)*3.671+h,z+(v-z)*t)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n
        m.rod(p(j/n),p((j+1)/n),.011,ink,4)
        if(near)m.rod(p(t),p(t,-.103),.023,ink,5)
        m.rod(p(t,-.098),p(t,-.141),.017,0xffcf77,6,.062)
        m.rod(p(t,-.141),p(t,-.222),.062,0xffde96,6,.024)
      }
      if(x===u)m.lights.push(p(.5,-.152))
    }
    if(a!==-15)for(const s of [1,-1])line(a,s*11.219,a+19,s*11.219,16)
    line(a,-11.219,a,11.219,22)
  }
  for(const s of [-1,1]){
    box(-12.487,-.456,3.121*s,.21,5.817,.22,teal)
    box(-12.487,-.363,3.121*s,.334,1.223,.325,0x868176)
    box(-12.487,4.781,3.121*s,.478,.124,.519,crimson)
    m.rod(pt(-12.486,2.66,3.121*s),pt(-12.486,3.883,1.976*s),.083,teal,5)
  }
  box(-12.487,3.762,0,.21,.206,7.132,teal)
  box(-12.487,5.316,0,.284,.181,7.089,teal)
  for(const s of [-1,1]){
    const left=3.027*s,x=-12.487+.122*s
    banner(letters,pt(x,3.931,left),pt(x,3.931,-left),pt(x,5.34,-left),pt(x,5.34,left),7)
  }
}
