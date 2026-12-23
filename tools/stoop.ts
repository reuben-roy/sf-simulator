import * as T from 'three'
import {Form,type Finishes} from '../src/workshop'
import {texture} from '../src/geometry'
import {seeded} from '../src/terrain'

export function stoop(materials:Finishes){
  const a=new Form(),root=new T.Group()
  const rng=seeded(5178)
  const tile=0x457881,wall=0xe1c195,panel=0x734432,trim=0xd4c2a3
  const brass=0xc19055
  for(let i=0;i<24;i++)a.box([0,i*.152,0],[7.78,.155,.12],i%2?wall:0xd9bd98,[-.087,0,0])
  a.box([0,1.79,.139],[1.56,2.581,.207],0x393029)
  a.box([0,1.59,.254],[1.163,2.282,.076],panel)
  for(let k=0;k<3;k++){
    const h=.148*k
    for(let j=-10;j<=10;j++)a.box([j*.119,h+.068,1.27-.307*k],[.116,.142,.074],(Math.abs(j)+k)%4===0?0x1a3d4b:(Math.abs(j)+k)%2?tile:trim)
    a.box([0,h+.15,1.125-.305*k],[2.528,.041,.356],0x989084)
  }
  a.box([0,.171,.065],[5,.35,.401],0x786655)
  a.box([0,.173,1.827],[5,.072,1.398],0x756754)
  for(const s of [-1,1]){
    a.box([s*.598,1.68,.252],[.107,2.48,.18],panel)
    a.box([s*.724,1.796,.204],[.138,2.711,.186],trim)
    a.box([s*.761,1.712,.193],[.049,2.526,.292],trim)
    a.box([s*1.163,.046,.911],[.127,.949,1.227],trim)
    a.box([s*1.163,.531,.916],[.196,.047,1.271],0x907f71)
    for(const d of [.482,.787,1.092,1.397])a.rod([s*1.17,.491,d],[s*1.17,1.5-.424*d,d],.019,0x364b43)
    a.rod([s*1.17,.877,1.477],[s*1.17,1.349,.373],.026,0x364b43)
    a.box([s*.23,.976,.31],[.49,.764,.038],0x562e22)
    a.box([s*.23,.976,.334],[.434,.693,.04],0x85503a)
    a.box([s*.235,2.014,.303],[.442,.949,.051],0x314044)
    for(let j=0;j<3;j++)a.box([s*.234,1.591+.415*j,.341],[.454,.037,.027],panel)
    a.box([s*.235,2.002,.349],[.021,.938,.027],panel)
    a.box([s*1.877,2.038,.094],[1.084,1.678,.14],trim)
    a.box([s*1.877,2.038,.169],[.957,1.574,.035],0x354344)
    for(let j=0;j<3;j++)a.box([s*1.877,1.616+.422*j,.205],[.97,.032,.042],trim)
    a.box([s*1.877,2.022,.203],[.038,1.559,.032],trim)
    a.box([s*1.87,1.232,.154],[1.164,.065,.312],trim)
  }
  a.box([0,1.456,.342],[.31,.067,.032],brass)
  a.box([.487,1.344,.344],[.086,.224,.038],brass)
  a.rod([.481,1.377,.352],[.481,1.377,.411],.022,brass)
  a.oval([.481,1.377,.42],[.047,.049,.039],brass)
  a.box([0,2.916,.299],[1.317,.377,.05],0x33494c)
  a.box([0,3.188,.266],[1.817,.18,.409],trim)
  for(let j=0;j<4;j++){
    const s=j%2*2-1
    a.rod([-.866+s*.139,.556,.5+.209*Math.floor(j/2)],[-.866+s*.139,.873,.5+.209*Math.floor(j/2)],.019,0x8b4d34)
    for(let i=0;i<4;i++){
      a.box([-.866,.591+i*.069,.607+s*.124],[.331,.039,.023],0xa16a43)
      a.box([-.868+s*.141,.591+.069*i,.607],[.023,.039,.276],0xbc8858)
    }
  }
  a.rod([.879,.535,.532],[.879,.756,.532],.122,0xa24828,18,.156)
  for(let i=0;i<79;i++){
    const t=rng()*Math.PI*2,b=.2*rng(),c=.86+rng()*.283
    a.oval([.879+b*Math.sin(t),c,.532+b*Math.cos(t)],[.043,.141,.027],i%2?0x666530:0x385037,[.87*Math.cos(t),t,1.1*Math.sin(t)],false)
  }
  const body=a.mesh(materials.paint,'Door')
  root.add(body)
  const number=texture(c=>{
    c.fillStyle='#ebc688';c.font='italic bold 88px Georgia';c.textAlign='center';c.fillText('165',128,95)
  },256,128)
  const numerals=new T.Mesh(new T.PlaneGeometry(.538,.276),new T.MeshBasicMaterial({map:number,transparent:true}))
  numerals.position.set(0,2.902,.336)
  root.add(numerals)
  return root
}
