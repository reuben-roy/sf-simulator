import * as T from 'three'
import {RoomKit,revolved,pi,quarter} from './room-kit'
import {drawF,lettering} from './lettering'
import {fuchsia} from './hummingbird'
import {Form,tau} from './workshop'
import {day,player} from './world'
import {seeded} from './terrain'
import type {V} from './geometry'

const brass=0xbd8f4e,bronze=0x735131,green=0x35483d
const ink=[0xbc4928,0xf1e4ce,0x294061,0xebb742,0x28786d,0x412224,0x1f2021]

function seat(k:RoomKit) {
  const a=k.hardware,f=k.carpentry
  const timber=k.finish(0xbd9274,'shabby',[1.53,.32])
  const trim=k.finish(green,undefined,[1,1],.411)
  for(const s of [-.818,.818]){
    for(const side of [-1,1]){
      a.rod([s,-.093,side*.262],[s,.372,side*.211],.036,green,12,.028)
      a.box([s,.328,side*.231],[.082,.084,.076],0x2c3b31)
      a.rod([s,.612,side*.213],[s,.381,side*.207],.021,green,12)
      for(const y of [.112,.28,.511])a.rod([s,y-.05,-.241],[s,y+.04,.213],.009,0x203529,8)
    }
    a.line(32,u=>[s,.431+Math.sin(u*pi)*.223,.013+Math.cos(u*pi)*.27],.024,green,14)
    k.box([s,.668,.012],[.084,.042,.293],trim,.017)
    a.rod([s,.15,-.19],[s,1.023,-.307],.029,green,12)
    a.oval([s,1.023,-.307],[.031,.032,.032],green)
    a.box([s,.387,.002],[.1,.051,.602],0x2f4339)
    for(const x of [-.029,.029])a.rod([s+x,.446,-.237],[s+x,.41,.253],.011,0x344a3d,8)
    k.shade([s,.005,0],.58,1.1,.66)
  }
  for(let i=0;i<4;i++){
    const z=.228-i*.151
    k.box([0,.427,z],[2.135,.058,.139],timber,.008)
    for(const s of [-.819,.819])a.oval([s,.456,z],[.009,.002,.009],0x847865)
  }
  for(let i=0;i<3;i++){
    const y=.604+i*.155,z=-.206-.021*i
    k.box([0,y,z],[2.126,.128,.063],timber,.009).rotation.x=-.13
    for(const s of [-.819,.819]){
      for(const d of [-.029,.029])
        a.rod([s,y+d,z],[s,y+d,z+.04],.008,0x927961,10,.007)
    }
  }
  const plaque=k.box([0,.92,-.209],[.31,.084,.008],brass,.006)
  plaque.rotation.x=-.13
  k.decal([0,.922,-.201],.293,.073,c=>{
    c.fillStyle='#322118'
    c.textAlign='center'
    c.font='italic 39px Georgia';c.fillText('For those who sit awhile',256,53)
    c.font='bold 21px Georgia';c.fillText('T H E   P A N H A N D L E    •    1 9 9 4',256,99)
    c.strokeStyle='#725138'
    c.lineWidth=3;c.strokeRect(4,4,504,120)
  },[-.132,0,0],k.static,512,128)
  k.shade([0,.025,.07],3.1,1.52,.71)
  for(const s of [-1,1])k.shade([s*.818,.02,.161],.349,.309,.86)
  k.block(0,0,2.14,.689)
}

function oilskin(k:RoomKit){
  const fabric=k.finish(0x507469,'twill',[1.59,.87])
  const leather=k.finish(0x433228,'cloth',[.16,.68])
  const folds=new Form()
  for(let j=0;j<3;j++){
    const center=-.498+j*.017,h=.498+j*.066
    folds.grid(96,31,(u,v)=>{
      const a=u*2*pi,du=v-.5
      const m=1-.346*Math.pow(2*du,8)
      const l=.029*Math.cos(a)*m
      const x=Math.sin(a)*m*.347+.021*Math.sin(a*3+j)
      const pinch=Math.pow(1-Math.min(1,Math.abs(x-.114)*8.6),3)
      const q=.009*Math.sin(a*11+3*v+5*j)+.006*Math.sin(a*7-6*v)
      return [x+center,h+(l+q+.002*Math.sin(v*24+j))*(1-pinch*.57),.054+du*.427]
    },0xffffff,(u,v)=>[u*2,v])
  }
  k.mesh(folds,fabric)
  k.box([-.496,.531,.057],[.57,.124,.416],fabric,.052)
  k.box([-.374,.566,.052],[.061,.233,.442],leather,.023)
  const a=k.hardware
  for(const s of [-1,1]){
    a.box([-.374+s*.032,.595,.275],[.006,.05,.008],brass)
    a.box([-.374,.595+s*.023,.275],[.066,.006,.008],brass)
  }
  a.rod([-.374,.572,.276],[-.374,.604,.283],.002,brass)
  k.shade([-.485,.459,.042],.91,.648,.71)
  k.mark('coat',[-.558,.673,.025],'Folded coat',['rest','eight','sleep','room'],[-.412,.93,.516])
}
function pens(k:RoomKit){
  const x=-.035,z=.023,y=.457,m=k.hardware,f=k.carpentry
  const steel=0xbac1c3
  revolved(m,x,y,z,[[0,.003],[.073,.003],[.077,.013],[.077,.191],[.08,.191],[.079,.195],[.074,.196],[.071,.18],[.071,.01],[0,.01]],steel)
  revolved(f,x,y,z,[[.079,.013],[.079,.178]],0x24415a)
  revolved(f,x,y,z,[[.0794,.064],[.0794,.074],[.078,.074],[.078,.167],[.079,.168],[.079,.176]],0xcbb67f)
  revolved(f,x,y,z,[[0,.135],[.072,.139]],0x282621)
  const rng=seeded(784)
  for(let j=0;j<16;j++){
    const a=j*2.4,ex=Math.cos(a),ez=Math.sin(a)
    const end=.245+rng()*.159,angle=.312*rng()+.053
    const pt=(t:number):V=>[x+ex*t*angle,y+t,z+ez*t*angle]
    const r=.0047+.0025*rng(),speed=j%3===1?.022:r*1.4
    const color=ink[j%ink.length]
    f.rod(pt(.075),pt(end),r,j%2?0xae7540:color,9,r*1.18)
    m.rod(pt(end),pt(end+.035),r*1.3,steel,9,speed*.72)
    f.rod(pt(end+.035),pt(end+.068),speed*.71,0xd2b081,9,speed*.73)
    f.rod(pt(end+.06),pt(end+.083),speed*.74,color,9,r*.63)
    for(let i=0;i<4;i++){
      const p=pt(end+.064),q=pt(end+.085+.003*rng())
      const off=(rng()-.5)*speed
      f.rod([p[0]-ez*off,p[1],p[2]+ex*off],[q[0]-ez*off,q[1],q[2]+ex*off],.001,color,5,.00042)
    }
    for(let j=0;j<3;j++){
      const theta=a+.13*j
      k.porcelain.oval([x+.079*Math.cos(theta),y+.17-j*.006,z+.079*Math.sin(theta)],[.004,.009+rng()*.019,.004],color,undefined,false)
    }
  }
  k.shade([x,y+.001,z],.261,.25,.81)
}
function casework(k:RoomKit){
  const a=k.hardware,f=k.carpentry
  const walnut=k.finish(0xb47a46,'oak',[1.74,.64])
  const ash=k.finish(0x91613e,'ash',[.45,.51])
  k.shade([.412,.46,.026],.932,.627,.78)
  k.box([.414,.478,.038],[.586,.039,.366],walnut,.004)
  for(const i of [-1,1]){
    k.box([.414+i*.281,.549,.034],[.022,.157,.376],ash,.004)
    k.box([.414,.549,.034+i*.179],[.581,.162,.023],walnut,.004)
    f.box([.414,.512,.032+i*.176],[.545,.14,.012],0x836244)
    a.box([.414+i*.218,.632,-.151],[.064,.026,.02],bronze)
    a.rod([.414+i*.218-.034,.633,-.151],[.414+i*.218+.035,.633,-.151],.007,brass,12)
    const h=.414+i*.256
    for(const y of [.463,.612]){
      a.box([h,y,.218],[.063,.026,.007],brass)
      a.box([.414+i*.294,y,.19],[.005,.027,.062],brass)
      for(const s of [-1,1])a.rod([h+s*.023,y,.217],[h+s*.023,y,.224],.003,bronze)
    }
  }
  k.box([.414,.801,-.17],[.584,.355,.039],walnut,.004).rotation.x=-.126
  k.box([.414,.805,-.145],[.537,.317,.014],ash,.003).rotation.x=-.126
  for(const s of [-1,1]){
    a.box([.412+s*.191,.546,.227],[.053,.071,.024],brass)
    a.box([.412+s*.191,.544,.241],[.036,.046,.007],bronze)
    a.box([.412+s*.191,.544,.247],[.021,.043,.012],brass)
    a.rod([.412+s*.116,.546,.213],[.412+s*.082,.546,.297],.008,brass,12)
  }
  a.box([.414,.974,-.182],[.069,.049,.012],brass)
  f.rod([.327,.546,.294],[.501,.546,.294],.014,0x583428,14)
  k.box([.414,.542,.028],[.544,.103,.324],0xb19477,.003)
  k.box([.458,.604,.018],[.022,.051,.313],ash,.002)
  const rng=seeded(58)
  for(let i=0;i<6;i++){
    const x=.2+i%3*.088,z=.026+(.5-Math.floor(i/3))*.106
    const c=ink[i]
    revolved(a,x,.596,z,[[.034,0],[.038,.003],[.038,.061],[.041,.061],[.041,.066],[.033,.066],[.032,.027]],0xbab8a9)
    revolved(k.porcelain,x,.598,z,[[.034,.058],[0,.058]],c)
    revolved(f,x,.595,z,[[.039,.008],[.039,.047]],c)
    for(let i=0;i<10;i++){
      const q=rng()*pi*2
      k.porcelain.oval([x+.036*Math.sin(q),.661,z+.036*Math.cos(q)],[.003,.002+.003*rng(),.004],c,undefined,false)
    }
    k.shade([x,.596,z],.146,.145,.51)
  }
  k.box([.291,.804,-.115],[.222,.277,.01],0x254438,.003).rotation.x=-.133
  const style=lettering(k.world)
  const finish=style==='blue'||style==='cream'?style:'gilded'
  const backdrop=(complete:boolean)=>{
    return k.decal([.291,.804,-.106],.213,.264,c=>{
      const rng=seeded(274)
      c.fillStyle='#244738';c.fillRect(0,0,512,640)
      c.strokeStyle='#dcc481';c.lineWidth=2;c.strokeRect(12,12,488,616)
      for(let i=0;i<5500;i++){
        c.fillStyle='rgba(248,219,156,'+rng()*.22+')'
        c.fillRect(rng()*512,rng()*640,rng()*5,rng()*2)
      }
      c.font='italic 28px Georgia';c.textAlign='center';c.fillStyle='#fbebbf'
      c.fillText('Pilar’s Market',256,61)
      c.font='20px Georgia';c.fillText('HAIGHT   •   18 IN.   •   BEA',256,598)
      c.strokeStyle='rgba(223,217,192,.5)';c.lineWidth=1
      for(const y of [95,270,516]){c.beginPath();c.moveTo(33,y);c.lineTo(479,y);c.stroke()}
      c.save()
      c.translate(61,95);c.scale(2.17,2.17)
      c.globalAlpha=complete?1:.78
      drawF(c,finish)
      c.restore()
      if(!complete){
        c.globalCompositeOperation='source-atop'
        c.strokeStyle='#314c40';c.lineWidth=5
        for(let i=0;i<316;i++){
          const y=101+rng()*412,x=96+rng()*305
          c.beginPath();c.moveTo(x,y);c.lineTo(x-13,y+17);c.stroke()
        }
      }
    },[-.13,0,0],k.static,512,640)
  }
  const prep=backdrop(false),painted=backdrop(true)
  const gift=new T.Group()
  const paper=new T.Group()
  k.static.add(gift,paper)
  gift.position.set(.582,.822,-.103);gift.rotation.set(-.139,0,-.075)
  paper.position.set(.566,.608,.045);paper.rotation.set(-quarter,0,.111)
  k.box([0,0,0],[.177,.244,.014],0xf0dec1,.002,0,paper)
  k.decal([0,0,.008],.166,.232,c=>{
    c.fillStyle='#dabb6b';c.fillRect(0,0,512,720)
    c.fillStyle='#333e49';c.font='27px Georgia';c.textAlign='center';c.fillText('G E N U I N E',256,132);c.fillText('23¾ K',256,513)
    c.font='bold 52px Georgia';c.fillText('GOLD LEAF',256,348)
    c.strokeStyle='#553f24';c.lineWidth=3;c.strokeRect(33,33,446,654)
  },[0,0,0],paper,512,720)
  k.box([.576,.821,-.123],[.192,.255,.005],0xece1c5,.001).rotation.set(-.139,0,-.075)
  const wish=k.decal([.578,.821,-.115],.176,.24,c=>{
    c.fillStyle='#6d5040'; c.font='italic 39px Georgia';c.textAlign='center'
    c.fillText('For my niece',256,569)
    c.strokeStyle='#a59472';c.lineWidth=3;c.beginPath();c.arc(239,264,144,.23,4.91);c.bezierCurveTo(125,198,175,369,379,298);c.stroke()
    c.strokeRect(22,22,468,651)
  },[-.139,0,-.075],k.static,512,697)
  k.box([0,0,0],[.189,.254,.003],0xe9d6aa,.002,0,gift)
  k.decal([0,0,.002],.17,.23,c=>{
    const sky=c.createLinearGradient(11,20,70,695)
    sky.addColorStop(0,'#152837');sky.addColorStop(.71,'#2c5567');sky.addColorStop(1,'#9ba5ab')
    c.fillStyle=sky;c.fillRect(0,0,512,720)
    c.font='italic 44px Georgia';c.textAlign='center';c.fillStyle='#fff0bb'
    c.fillText('Make a wish.',256,616)
    c.lineWidth=3;c.strokeStyle='#ffe8b1';c.strokeRect(20,20,472,680)
    c.fillStyle='#fcebd1'
    for(let i=0;i<46;i++){
      c.beginPath();c.arc(48+rng()*409,40+rng()*444,.5+rng()*3,0,2*pi);c.fill()
    }
  },[0,0,0],gift,512,720)
  const gold=new Form()
  for(let i=0;i<1419;i++){
    const q=tau*rng(),r=Math.sqrt(rng())*.046,x=r*Math.cos(q),y=r*Math.sin(q)
    if(Math.hypot(x-.022,y-.018)<.041)continue
    gold.box([x,.025+y,.00276+rng()*.0005],[.0023+rng()*.0043,.003+rng()*.004,.00016],rng()>.42?0xfbc150:rng()>.45?0xffeca2:0xd39d3d,[.421*(rng()-.5),.345*(rng()-.5),q])
  }
  k.mesh(gold,k.detail,gift)
  for(let i=0;i<41;i++){
    const x=.483+rng()*.071,z=.038+rng()*.107
    a.oval([x,.617+.03*rng(),z],[.001+rng()*.004,.001,.002+rng()*.003],0xe6b64f,[rng(),rng(),rng()],false)
  }
  k.mark('kit',[.291,.8,-.106],'Paint box',['practice'],[.316,.876,.37])
  k.mark('gold',[.583,.823,-.108],'Birthday card',['item'],[.628,.87,.412])
  k.animation.push((t,w)=>{
    const l=player(w)
    const done=l.marks.item!==undefined
    gift.visible=done;wish.visible=!done
    painted.visible=l.marks.practice===day(w.now)||style!=='missing'
    prep.visible=!painted.visible

    if(done)gift.rotation.y=.067*Math.sin(t*1.83)
  })
}
export function paintbox(k:RoomKit){
  k.start={x:-.21,y:1.233,z:1.072,yaw:-.3,tilt:-.435}
  k.halfWidth=2.38;k.length=2.71
  seat(k)
  oilskin(k)
  pens(k)
  casework(k)
  const x=.942,y=.457,z=.064
  revolved(k.carpentry,x,y,z,[[.032,0],[.036,.003],[.05,.12],[.047,.119],[.032,.012],[0,.012]],0xece1cf)
  revolved(k.carpentry,x,y,z,[[.042,.036],[.047,.08]],0x91654a)
  revolved(k.porcelain,x,y,z,[[.044,.118],[.052,.12],[.053,.125],[.048,.13],[.046,.138],[0,.138]],0x26211f)
  k.shade([x,y+.002,z],.17,.164,.67)
  const bun=k.prop('pastry',[x-.018,.466,z+.125],-.27,.786)
  k.animation.push((t,w)=>{bun.visible=player(w).marks.breakfast!==day(w.now)})
  k.mark('coffee',[x,.617,z],'Paper cup',['breakfast','eat'],[.84,.89,.44])
  fuchsia(k)
  k.mark('exit',[.1,1.09,2.44],'Go to the path',['@exit'])
}
