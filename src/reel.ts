import * as T from 'three'
import {RoomKit,quarter,pi} from './room-kit'
import {type V} from './geometry'
import {Form,tau} from './workshop'
import {firstLook} from './film'
import {viewer} from './prints'

function wheel(k:RoomKit,origin:V,full:boolean){
  const wheel=new T.Group()
  wheel.position.set(...origin)
  k.static.add(wheel)
  const reel=new Form()
  const film=new Form()
  const spokes=6
  const r=.122
  const chrome=0xccc8b8
  for(const side of [-1,1]){
    const z=side*.009
    reel.rod([0,0,z-.0015],[0,0,z+.0015],.041,chrome,48)
    for(let i=0;i<spokes;i++){
      const a=i/spokes*tau
      const pt=(h:number,v:number,d=z):V=>[Math.sin(a)*h+Math.cos(a)*v,Math.cos(a)*h-Math.sin(a)*v,d]
      reel.grid(12,4,(u,v)=>pt(.035+.077*u,(v-.5)*(.011+.021*(2*u-1)**2)),chrome)
      for(const s of [-1,1])reel.line(12,u=>pt(.035+.077*u,s*(.0055+.0105*(2*u-1)**2)),.0015,chrome)
      reel.rod(pt(.031,.012,z+.0009),pt(.031,.012,z+.0024),.002,0x434742,8)
    }
    reel.grid(100,2,(u,v)=>[Math.sin(u*tau)*(r-v*.015),Math.cos(u*tau)*(r-v*.015),z],chrome)
    for(const rim of [r-.015,r])reel.line(100,u=>[Math.sin(u*tau)*rim,Math.cos(u*tau)*rim,z],.0019,chrome)
  }
  const radius=full?.098:.067
  film.rod([0,0,-.007],[0,0,.007],radius,0x332625,100)
  for(let i=0;i<23;i++){
    const d=radius-i*.002
    film.line(80,u=>[Math.sin(u*tau)*d,Math.cos(u*tau)*d,.0069],.00045,i%3?0x4d372a:0x976a4d,4)
  }
  reel.rod([0,0,.011],[0,0,.018],.019,0xb8b3a1,32)
  film.rod([0,0,.018],[0,0,.027],.011,0x182023,24)
  reel.box([0,0,.029],[.019,.006,.005],0xa8a99f)
  reel.rod([.076,0,.008],[.076,0,.046],.005,0x877e73,14)
  film.rod([.076,0,.023],[.076,0,.049],.008,0x2a2320,16,.009)
  k.mesh(reel,k.detail,wheel)
  k.mesh(film,k.bare,wheel)
  return wheel
}

export function moviola(k:RoomKit,x:number,z:number){
  const y=.793,cy=y+.237,front=z+.097
  const m=k.hardware,p=k.carpentry
  const enamel=k.finish(0x395657,undefined,[1,1],.4)
  k.shade([x,.791,z+.04],.86,.453,.78)
  k.box([x,y+.023,z],[.456,.045,.269],0x26231e,.012)
  k.box([x,y+.071,z],[.425,.072,.228],enamel,.007)
  k.box([x,cy,z],[.382,.281,.173],enamel,.016)
  k.box([x,cy,front-.008],[.366,.262,.024],0x9e9e8f,.011)
  k.box([x,cy,front+.002],[.352,.25,.029],0x202422,.008)
  const face=front+.017
  const screen=k.decal([x,cy,face],.304,.228,c=>{
    c.fillStyle='#c6ae86';c.fillRect(0,0,576,432)
  },[0,0,0],k.static,576,432,true)
  const map=screen.material.map!
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  screen.material.transparent=false
  screen.material.color.setScalar(1.44)
  const reel=k.reel=viewer(map)
  k.disposal.push(reel.close)
  reel.set(Number(k.world.flags.geary??firstLook))
  const glow=new T.PointLight(0xffd4a1,.136,.497,1.59)
  glow.position.set(x,cy,face+.034)
  k.static.add(glow)
  const reels:T.Group[]=[]
  for(const side of [-1,1]){
    const hx=x+side*.345,hy=y+.339
    m.rod([x+side*.18,y+.103,z],[hx,hy,z],.016,0xaaa89b,12)
    p.rod([hx,hy,z-.029],[hx,hy,z+.031],.033,0x2e413e,24)
    m.rod([hx,hy,z+.028],[hx,hy,z+.076],.011,0xddd6bd,20)
    reels.push(wheel(k,[hx,hy,z+.067],side<0))
    const d=side>0?.067:.098
    const path:V[]=[[hx+side*d,hy,z+.067],[hx+side*d*.791,hy-d*.553,z+.067],[hx+side*d*.53,hy-d*.853,z+.067],[x+side*.213,y+.032,z+.067],[x+side*.191,y+.036,z+.067],[x+side*.145,y+.08,z+.067]]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const pt=(u:number,v:number):V=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+v*.013]
      const n=Math.max(4,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.005))
      p.face(pt(0,-.5),pt(1,-.5),pt(1,.39),pt(0,.39),0x321d15)
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+.46)/n
        p.face(pt(u,.39),pt(v,.39),pt(v,.5),pt(u,.5),0x2e2015)
      }
    }
    const hx2=x+side*.21
    m.rod([hx2,y+.042,z+.045],[hx2,y+.042,z+.102],.012,0xb9b2a5,24)
    for(const shift of [-1,1]){
      m.rod([x+side*.162,cy+shift*.113,face],[x+side*.162,cy+shift*.113,face+.001],.003,0xa8a798,14)
      p.box([x+side*.162,cy+shift*.113,face+.001],[.004,.001,.0006],0x292525)
    }
    for(let j=0;j<17;j++)p.box([x+side*.188,y+.086+j*.006,z-.032],[.008,.003,.063],0x281f1d)
    m.rod([x+side*.166,y+.072,front],[x+side*.166,y+.072,front+.036],.022,0xbfbbae,36)
    p.rod([x+side*.166,y+.072,front+.036],[x+side*.166,y+.072,front+.041],.018,0x241b19,32)
    p.box([x+side*.166,y+.082,front+.041],[.0015,.009,.001],0xe9daba)
  }
  k.decal([x,y+.071,front+.018],.258,.033,c=>{
    c.fillStyle='#24251e';c.fillRect(0,0,746,96)
    c.fillStyle='#c7bf9e';c.font='bold 19px Arial'
    c.fillText('FOCUS',25,53);c.fillText('FRAME',641,53)
    c.font='italic 44px Georgia';c.fillText('Pacific',212,62)
    c.font='bold 30px Arial';c.fillText('8   EDITOR',369,61)
    c.fillStyle='#eb6328';c.beginPath();c.arc(150,46,11,0,tau);c.fill()
  },[0,0,0],k.static,746,96,true)
  const canX=x+.365,canZ=z+.184
  k.shade([canX,.794,canZ],.376,.376,.728)
  for(let i=0;i<3;i++){
    const b=.793+i*.027
    m.rod([canX,b,canZ],[canX,b+.021,canZ],.125,0x87857a,54)
    p.rod([canX,b+.021,canZ],[canX,b+.027,canZ],.127,i===2?0xa06938:0x57605b,64)
  }
  k.decal([canX,.8747,canZ],.163,.082,c=>{
    c.fillStyle='#ffdfa9';c.fillRect(0,0,462,232)
    c.fillStyle='#36312a';c.font='italic 66px Georgia';c.fillText('Geary · 78',43,114)
    c.font='bold 32px Arial';c.fillText('REVERSAL    /    8 mm',51,178)
  },[-quarter,-.294,0],k.static,462,232)
  k.mark('can',[canX,.89,canZ],'Film cans',['item','practice'],[canX,.94+.336,canZ+.243])
  k.mark('editor',[x,cy,face],'Run the home movie',['@film'],[x,cy+.002,face+.482])
  k.animation.push(t=>{
    const n=Math.max(0,reel.showing)
    reels[0].rotation.z=.5+n*.055
    reels[1].rotation.z=-.6+n*.081
    const light=reel.running?.122+.037*Math.cos(t*18*2*pi):.104
    glow.intensity=light
  })
}
