import {Form,trim,rubber,steel,marker,type Finish} from '../workshop'

// Vale's two compact silhouettes share the grip and shoulder anchors of the
// character rig. The receiver points along +Z in local space.
const blue:Finish=[0x28464d,.37],alloy:Finish=[0x61737a,.72],brass:Finish=[0xf5b863,.68]
const paint:Finish=[0xe66922,.31],ink:Finish=[0x10161e,.13],ceramic:Finish=[0xe2dac4,.31]
function shoulder(){
  const f=new Form()
  f.box([0,-.021,-.108],[.076,.105,.263],blue)
  f.box([0,.032,-.099],[.079,.028,.187],trim)
  f.box([0,-.026,-.237],[.09,.149,.034],rubber)
  for(const x of [-.04,.04])f.box([x,-.017,-.097],[.006,.029,.14],ink)
  f.box([0,-.103,.092],[.049,.167,.071],rubber,[-.23,0,0])
  f.box([0,-.05,.153],[.041,.041,.137],ink)
  f.box([0,.065,.146],[.05,.034,.204],trim)
  return f
}

export function machineGun(){
  const f=shoulder()
  f.box([0,.004,.174],[.119,.146,.36],alloy)
  f.box([0,.061,.184],[.117,.054,.337],blue)
  f.box([0,.083,.162],[.075,.023,.28],trim)
  for(let i=0;i<11;i++)f.box([0,.097,.036+i*.024],[.076,.008,.012],alloy)
  // Sight hood, lens and luminous bead.
  f.rod([0,.139,.09],[0,.139,.21],.048,trim,12)
  f.oval([0,.139,.091],[.042,.042,.009],[0x1f5b72,.84],undefined,false)
  f.oval([0,.139,.081],[.004,.004,.004],marker,undefined,false)
  for(const s of [-1,1]){
    f.box([s*.061,.013,.111],[.009,.056,.176],ink)
    f.box([s*.066,.02,.061],[.003,.029,.07],paint)
    f.box([s*.064,.041,.291],[.013,.024,.093],brass)
  }
  // Offset feed box and a visible curved band of brass.
  f.box([-.053,-.115,.262],[.206,.19,.164],blue)
  for(let i=0;i<4;i++)f.box([-.118+i*.041,-.143,.179],[.024,.064,.008],trim)
  f.box([-.054,-.193,.262],[.218,.037,.181],trim)
  f.box([-.053,-.071,.262],[.209,.036,.166],paint)
  for(let i=0;i<8;i++){
    const a=i*.22,x=-.055-.079*Math.sin(a),y=-.035+.092*Math.cos(a)
    f.rod([x,y,.21],[x,y,.296],.012,brass,8,.01)
    f.rod([x,y,.296],[x,y,.328],.01,alloy,8,.002)
  }
  f.rod([0,0,.33],[0,0,.84],.034,ink,12)
  f.rod([0,0,.33],[0,0,.598],.064,blue,8)
  for(let i=0;i<7;i++){
    f.rod([0,0,.343+i*.035],[0,0,.359+i*.035],.066,i===5?paint:trim,8)
  }
  f.box([0,-.092,.45],[.048,.14,.065],rubber,[.15,0,0])
  f.rod([0,0,.721],[0,0,.837],.044,alloy,12)
  f.rod([0,0,.757],[0,0,.768],.046,paint,12)
  f.rod([0,0,.836],[0,0,.839],.033,ink,12)
  return f
}

export function scattergun(){
  const f=shoulder()
  f.box([0,.003,.134],[.126,.131,.28],ceramic)
  f.box([0,.066,.151],[.133,.041,.251],trim)
  f.box([0,.086,.073],[.071,.019,.131],alloy)
  f.rod([-.105,-.037,.24],[.105,-.037,.24],.115,trim,16)
  for(const s of [-1,1]){
    f.rod([s*.101,-.037,.24],[s*.112,-.037,.24],.096,paint,16)
    f.rod([s*.11,-.037,.24],[s*.116,-.037,.24],.055,ink,16)
    for(let j=0;j<6;j++){
      const a=Math.PI*j/3
      f.rod([s*.114,-.037+.071*Math.sin(a),.24+.071*Math.cos(a)],
        [s*.117,-.037+.071*Math.sin(a),.24+.071*Math.cos(a)],.009,steel,6)
    }
    const x=s*.044
    f.rod([x,0,.24],[x,0,.679],.044,alloy,12)
    f.rod([x,0,.531],[x,0,.681],.046,trim,12)
    f.rod([x,0,.643],[x,0,.653],.047,paint,12)
    f.rod([x,0,.681],[x,0,.684],.037,ink,12)
  }
  f.box([0,-.047,.444],[.174,.087,.171],paint)
  for(let i=0;i<4;i++)f.box([0,-.055,.383+i*.032],[.178,.081,.017],rubber)
  f.box([0,.052,.62],[.013,.039,.021],marker)
  return f
}
