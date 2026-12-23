import * as T from 'three'
import {Form} from './workshop'
import {quarter,pi,RoomKit} from './room-kit'
import {texture,type V} from './geometry'
import {seeded} from './terrain'
import {bayDeck} from './baydeck'
import {booths} from './stalls'
import {marketLights,polishedStone} from './terrazzo'
import {skyline} from './room-shell'
import type {Conditions} from './weather'
import {tod,type World} from './world'

const ash=0x6f6453,umber=0x584939,cap=0xddc9a3,stone=0xe3d1b3
const iron=0x343334,cable=0x555456,white=0xf6ecd9
const sides=[1,-1]
const bay=7.28,height=13.28,span=5.52

// Narrow courses of cream brick, broken up to suggest the glaze in the
// arches. The UV scale stays in metres on jogs in the wall.
function brick(k:RoomKit){
  const rand=seeded(66105)
  const map=k.own(texture(g=>{
    g.fillStyle='#b3a08c';g.fillRect(0,0,1024,1024)
    const face=['#ede5ce','#e6dbbe','#eee3c8','#efdfc8','#ebdfce','#eddbc5','#f4e4cc','#efe3c8']
    for(let j=0;j<32;j++)for(let i=-1;i<12;i++){
      const x=(i+.5*(j%2))*1024/12,y=j*32
      g.fillStyle=face[Math.floor(rand()*face.length)]
      g.fillRect(x+1,y+1,83.21,30.2)
      g.fillStyle='rgba(85,56,32,.17)';g.fillRect(x+1,y+1,83.21,1.61)
      g.fillStyle='rgba(255,255,246,.73)';g.fillRect(x+1,y+28.7,83.21,2)
    }
    for(let i=0;i<44000;i++){
      g.fillStyle=rand()>.47?'rgba(242,241,221,.08)':'rgba(86,65,50,.03)'
      g.fillRect(rand()*1024,rand()*1024,rand()*4,rand()*3)
    }
  },1024,1024))
  return k.own(new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,roughness:.497}))
}
function cover(f:Form,x:number,z:number,y:number,w:number,h:number,sideways=false){
  const P=(u:number,v:number):V=>[x+(sideways?(u-.5)*w:0),y+h*v,z+(sideways?0:(u-.5)*w)]
  f.grid(1,1,P,0xffffff,(u,v)=>[u*w/2.64,(v*h+y)/2.64])
}

function gallery(k:RoomKit,bricks:Form,glass:Form,s:number,j:number){
  const z=j*bay
  const f=k.carpentry,b=k.hardware
  const x=span*s
  // The lower transoms have a wide segmental arch. The upper floor
  // has a much steeper semicircle and a white diamond lattice.
  const top=(u:number)=>3.172+.926*Math.sqrt(Math.max(0,1-(u/3.141)**2))
  const stage=(u:number,h:number,r=0):V=>[x-s*r,h,z+u]
  bricks.grid(24,1,(u,v)=>{
    const a=(u-.5)*6.28
    return stage(a,v?5.784:top(a))
  },0xffffff,(u,v)=>[6.28*u/2.64,(v?5.784:top((u-.5)*6.28))/2.64])
  const side=z+bay*.5
  for(const n of sides){
    cover(bricks,x,z+3.389*n,0,.498,5.779)
    f.box(stage(n*3.142,1.61,-.123),[.244,3.264,.276],umber)
    f.box(stage(n*3.134,1.592,.049),[.136,3.192,.048],iron)
  }
  f.grid(25,1,(u,v)=>stage((u-.5)*6.28,top((u-.5)*6.28)-v*.269,.041),umber)
  f.grid(25,1,(u,v)=>stage((u-.5)*6.28,top((u-.5)*6.28)-.27,.04-v*.26),iron)
  f.line(27,t=>stage((t-.5)*6.28,top((t-.5)*6.28),.039),.033,ash,6)
  if(j!==0){
    f.box(stage(0,2.665),[.192,.133,6.42],iron)
    for(let h=-4;h<=4;h++){
      const a=h*.673
      f.box(stage(a,2.606+(top(a)-2.606)/2,-.06),[.123,top(a)-2.61,.041],iron)
    }
  }
  f.box([x-s*.111,2.943,side],[.27,5.883,.455],0xd9c5a3)
  f.box([x-s*.136,.343,side],[.369,.712,.573],ash)
  f.box([x-s*.132,5.396,side],[.421,.486,.691],iron)
  f.box([x-s*.137,5.772,z],[.644,.337,bay],0x7d7360)
  f.box([x-s*.137,5.979,z],[.656,.174,bay],cap)
  for(let i=0;i<5;i++)b.box([x-s*.337,6.497,z+bay*(i/5-.5)],[.065,1.057,.059],cable)
  b.rod([x-s*.337,7.007,z-bay*.5],[x-s*.337,7.007,z+bay*.5],.059,0xa68c61,8)
  glass.face(stage(-3.64,6.1,.29),stage(3.64,6.1,.29),stage(3.64,6.956,.29),stage(-3.64,6.956,.29),0x83999c)
  cover(bricks,x+.143*s,z,5.99,bay,7.23)
  f.box(stage(0,6.55),[.355,1.058,bay],stone)
  f.box(stage(0,7.226),[.541,.19,bay],cap)
  const arched=(u:number,y:number,r=0):V=>stage(u,y,r+.061)
  const arc=(a:number,r:number,d:number)=>arched(Math.cos(a)*r,9.031+Math.sin(a)*r,d)
  const radius=2.823
  const grille=0x5b6261
  f.face(arched(-radius,7.306),arched(radius,7.306),arched(radius,9.031),arched(-radius,9.031),grille)
  f.grid(26,1,(u,v)=>arc(u*pi,v*radius,.008),grille)
  for(let n=0;n<28;n++){
    const offset=n/28
    f.grid(1,1,(u,v)=>arc((offset+.0342*u)*pi,radius+.341*v,.074),n%3?0xdeccae:cap)
  }
  for(const a of [-1,1])f.box(arched(a*2.95,8.177,.031),[.137,1.741,.298],cap)
  for(const r of [radius,radius+.306])f.line(30,t=>arc(t*pi,r,.116),.072,0xf1e1c6,6)
  for(let i=-6;i<=6;i++){
    const a=i*.43
    f.box(arched(a,8.127+Math.sqrt(radius**2-a*a)*.5,.067),[.083,1.785+Math.sqrt(radius**2-a*a),.056],white)
  }
  for(const q of sides)for(let i=-8;i<8;i++){
    const h=i*.536
    const disc=2*radius**2-h*h
    if(disc<=0)continue
    const lo=Math.max((-h-Math.sqrt(disc))*.5,-1.727-h)
    const hi=(-h+Math.sqrt(disc))*.5
    if(lo<hi)f.rod(arched(q*lo,9.031+lo+h,.071),arched(q*hi,9.031+hi+h,.071),.029,white,4)
  }
  for(const n of [-1,1])f.box(stage(3.373*n,9.907),[.343,5.764,.318],stone)
  for(const [h,d,w]of [[12.366,.284,.117],[12.662,.542,.215],[12.821,.756,.152]])
    f.box(stage(0,h),[d,w,bay],cap)
}

function truss(k:RoomKit,z:number,low=false){
  const f=k.carpentry
  const chord=0x403d39
  const ridge=height+2.352
  for(const s of sides){
    const toe:V=[(span-.263)*s,6.896,z]
    const foot:V=[4.748*s,10.496,z]
    const crown:V=[0,13.679,z]
    const flank=(x:number):V=>[s*x,ridge-.4181*x,z]
    f.line(12,t=>[s*(5.241-.483*t*t),6.892+t*3.623,z],.083,chord,6)
    f.line(19,t=>[s*4.75*Math.cos(t*quarter),10.5+3.179*Math.sin(t*quarter),z],.115,chord,6)
    f.rod(toe,[s*5.24,7.819,z],.117,iron,6)
    f.rod(foot,flank(5.463),.092,iron,6)
    f.rod(foot,flank(2.887),.058,chord,5)
    f.rod([s*3.167,12.849,z],flank(5.467),.058,chord,5)
    f.rod([s*3.167,12.849,z],flank(1.57),.056,chord,5)
    f.rod(flank(3.432),crown,.058,chord,5)
    f.rod(flank(0),flank(span),.128,iron,5)
    if(low)continue
    const drop=T.MathUtils.lerp(8.027,8.311,Math.sin(z))
    const a=s*3.245
    f.rod([a,12.889,z],[a,drop,z],.013,iron,4)
    f.rod([a,drop,z],[a,drop-.268,z],.081,iron,9,.247)
    k.lightbulbs.oval([a,drop-.273,z],[.228,.049,.228],0xffedc4,undefined,false)
  }
  f.rod([0,ridge,z],[0,13.676,z],.051,iron,5)
}

function skylight(k:RoomKit,bricks:Form,glass:Form){
  const f=k.carpentry,L=bay*4.5
  const light=new Form(),roof=new Form()
  const point=(side:number,a:number,z:number,r=0):V=>[side*a,height+2.485-.4181*a+r,z]
  for(const s of sides){
    light.face(point(s,0,-L),point(s,1.71,-L),point(s,1.71,L),point(s,0,L),white)
    roof.grid(1,1,(u,v)=>point(s,1.723+3.943*u,(v-.5)*L*2),0xffffff,(u,v)=>[u*4,v*26])
    for(const a of [1.74,3.363,5.037])f.rod(point(s,a,-L,-.226),point(s,a,L,-.226),.112,iron)
    for(let j=-58;j<=58;j++){
      const z=j*.566
      f.rod(point(s,0,z,-.021),point(s,1.813,z,-.021),.026,0x8c8e89,5)
      if(j%2===0)f.rod(point(s,1.803,z,-.056),point(s,5.731,z,-.056),.067,0xbfaa8b,5)
    }
    for(let j=-4;j<=4;j++)gallery(k,bricks,glass,s,j)
  }
  f.box([0,height+2.439,0],[.152,.161,L*2],0x60584b)
  for(let i=-5;i<5;i++)truss(k,(i+.5)*bay)
  const glow=k.own(new T.MeshBasicMaterial({side:T.DoubleSide,color:0xfff9eb}))
  k.mesh(light,glow,k.static,false).name='skylight'
  k.mesh(roof,k.finish(0xccbda5,'ash',[1.4,1]))
}


function foyer(k:RoomKit,bricks:Form,glass:Form){
  const f=k.carpentry
  for(const s of sides){
    const z=bay*4.477*s
    cover(bricks,0,z,0,11.27,16.4,true)
    for(let j=-2;j<=2;j++){
      const x=j*1.946
      f.box([x,1.754,z-.071*s],[1.958,3.519,.147],umber)
      f.box([x,1.754,z-.158*s],[1.736,3.283,.05],0x6e7068)
      f.box([x,1.854,z-.188*s],[1.684,2.813,.04],0x455258)
      f.box([x,2.615,z-.221*s],[1.782,.08,.058],iron)
    }
    // A glazed bridge spans the aisle above the far doors.
    for(const a of sides){
      const d=27.31*s+a*2.133
      f.box([0,4.073,d],[span*2,.681,.286],0xc4b397)
      f.box([0,4.477,d],[span*2,.116,.27],iron)
      for(let i=0;i<=8;i++){
        const x=span*(i/4-1)
        f.box([x,8.369,d],[.103,8.032,.16],0x8e897d)
      }
      for(const h of [6.421,8.45,10.48,12.5])f.box([0,h,d],[span*2,.096,.117],0x8c877b)
      glass.face([-span,4.454,d],[span,4.454,d],[span,12.42,d],[-span,12.42,d],0x527896)
    }
    f.box([0,4.144,s*27.31],[span*2,.517,4.238],0xeae0cc)
    const frame=24.702*s
    for(let i=-3;i<=3;i++){
      const x=i*1.537
      f.box([x,1.774,frame],[.095,3.548,.142],iron)
      f.box([x,2.761,frame],[1.574,.106,.172],iron)
      f.box([x,3.52,frame],[1.57,.156,.192],iron)
      f.box([x,1.138,frame],[1.481,.066,.045],0x635040)
      f.box([x,.129,frame],[1.51,.243,.095],0x8d7d65)
    }
    glass.face([-span,0,frame],[span,0,frame],[span,3.44,frame],[-span,3.44,frame],0x6e9bad)
    k.decal([0,3.313,frame-.107*s],1.14,.319,g=>{
      g.fillStyle='#51372c';g.fillRect(0,0,512,128)
      g.fillStyle='#ff8c54';g.font='bold 87px Arial';g.textAlign='center';g.fillText('E X I T',256,94)
    },[0,s>0?pi:0,0],k.static,512,128,true)
    const x=16.181*s
    f.box([s*10.902,4.071,0],[10.951,.188,6.308],0xebe0c7)
    for(let j=0;j<6;j++){
      const a=(6.274+j*1.795)*s
      f.box([a,3.942,0],[.197,.135,6.261],0xcab998)
      for(const n of sides){
        const q=3.13*n
        f.box([a,2.013,q],[.377,4.11,.414],0xd5c5a8)
        f.box([a,.251,q],[.477,.539,.543],ash)
      }
      f.rod([a,3.893,0],[a,3.698,0],.027,0x735840)
      k.lightbulbs.oval([a,3.574,0],[.138,.147,.137],0xffedc8,undefined,false)
    }
    for(const n of sides){
      const q=3.179*n
      cover(bricks,s*10.975,q,0,10.526,4.179,true)
      for(const h of [.169,.337,1.433,3.537])
        f.box([10.9*s,h,q-.075*n],[10.889,h<.29?.345:.078,.178],h<.4?ash:0xcebb94)
    }
    f.box([x,3.851,0],[.186,.538,6.372],stone)
    for(let i=-2;i<=2;i++){
      if(i===0&&s>0)continue
      const a=i*1.479
      f.box([x,1.847,a],[.159,3.745,.096],iron)
      if(s===1)continue
      if(i===2)break
      f.box([x,1.932,a+.742],[.028,3.783,1.481],0x495260)
      f.box([x,1.439,a+.742],[.126,.069,1.492],0x8d7355)
      f.box([x,2.531,a+.742],[.124,.096,1.488],iron)
      f.box([x,.145,a+.742],[.151,.29,1.476],umber)
    }
    k.block(s*10.621,-14.051,11.213,21.979)
    k.block(s*10.621,14.051,11.213,21.979)
  }
  k.mark('exit',[-15.96,1.48,.269],'Return to the Embarcadero',[],undefined,14)
}

// A sloping wash of light crosses the stone where it falls through each
// roof light. The moving view vector controls the sheen on the polished path.
function paving(k:RoomKit){
  const floor=new Form()
  const rng=seeded(2213)
  const tint=[0x9d9b93,0xa2a199,0xb5b4ab,0xacaaa6,0xaeaba4,0xaaa89d]
  for(let j=-24;j<24;j++){
    const z=j*1.423
    for(let i=-4;i<4;i++){
      const x=i*1.423
      const shade=j%5===0?0xeee8dd:tint[Math.floor(rng()*tint.length)]
      floor.grid(1,1,(u,v)=>[x+1.423*u,-.003,z+1.423*v],shade,(u,v)=>[(x+1.423*u)/2.23,(z+1.423*v)/2.23])
    }
  }
  floor.grid(1,1,(u,v)=>[u*32.609-16.304,-.009,v*6.558-3.279],0xb7b4aa,(u,v)=>[u*15,v*3])
  const mat=k.finish(0xa7a5a1,'tile',[1,1])
  mat.vertexColors=true
  const ground=k.mesh(floor,mat,k.static,false)
  ground.name='Polished terrazzo'
  k.setups.push(Promise.all(k.setups.slice()).then(()=>{if(!k.aborted)polishedStone(k,ground,mat)}))
  k.box([0,-.09,0],[11.49,.132,68],0x605a51,0).name='floor base'
}

export function hallLight(k:RoomKit,w:World,weather:Conditions,night:boolean){
  const {fill,sun,window,interior,scene}=k
  const roof=scene.getObjectByName('skylight') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  const cloud=[1,2,4].includes(weather)
  scene.getObjectByName('shop-light')!.userData.night.value=Number(night)
  const color=night?0x213045:cloud?0xc2d0db:0xfffef6
  roof.material.color.setHex(color)
  const late=weather===3||tod(w.now)>871
  const dir=new T.Vector3(late?-.125:.039,1,.324).normalize()
  sun.position.copy(dir).multiplyScalar(37)
  sun.shadow.camera.near=2
  sun.shadow.camera.far=79
  sun.shadow.camera.top=sun.shadow.camera.right=26
  sun.shadow.camera.left=sun.shadow.camera.bottom=-26
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.024
  sun.intensity=night?.06:cloud?.657:3.494
  fill.intensity=night?.66:cloud?1.49:1.883
  fill.color.setHex(night?0xb6c9d8:cloud?0xd6e0ec:0xfff2da)
  fill.groundColor.setHex(night?0xe8ac81:0xe1bea2)
  window.position.set(10.214,2.987,-.403);window.distance=17
  window.color.setHex(night?0xffd7a3:0xfff1dd)
  window.intensity=night?27:18
  interior.position.set(-.61,4.075,-6.339)
  interior.intensity=night?56:21
  interior.distance=21
  scene.environmentIntensity=night?.24:.36
  scene.fog=new T.FogExp2(night?0x302f35:0xb6ab9a,night?.015:.0094)
}

export function grandNave(k:RoomKit){
  k.halfWidth=16.108;k.ceiling=15.86;k.length=24.46
  k.start={x:-.442,y:1.585,z:4.418,yaw:-.025,tilt:.177}
  skyline(k)
  const bricks=new Form(),glass=new Form()
  skylight(k,bricks,glass)
  foyer(k,bricks,glass)
  paving(k)
  booths(k)
  bayDeck(k)
  marketLights(k)
  k.mesh(bricks,brick(k))
  k.mesh(glass,k.own(new T.MeshStandardMaterial({color:0xc1d5dd,roughness:.145,metalness:.32,side:T.DoubleSide,transparent:true,opacity:.387,depthWrite:false})),k.static,false)
}
