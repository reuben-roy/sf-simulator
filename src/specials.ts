import {type Form,tau} from './workshop'
import type {V} from './geometry'
import type {Dish} from './neighborhood-counter'
import {revolved,pi} from './room-kit'

type Random=()=>number
const leaves=[0x436a16,0x658b24,0x3e671b,0x339135]
const sesame=[0xffdda3,0xefd4a5,0xbf873e]

function slice(f:Form,r:Random,red:boolean){
  const half=.497
  const spot=(u:number,v:number):V=>{
    const a=(u*2-1)*half,dist=.154*v
    return [Math.sin(a)*dist,.009+.0012*Math.sin(23*v+7*u)*Math.sin(7*u)+.0054*v*v,Math.cos(a)*dist-.081]
  }
  f.grid(24,16,spot,0xd79445)
  for(const edge of [0,1])f.grid(17,1,(u,v)=>{const [x,y,z]=spot(edge,u);return [x,y-.008*v,z]},0xc57723)
  f.grid(24,16,(u,v)=>{const [x,y,z]=spot(u,.93*v);return [x,y+.002,z]},0xb1300e)
  f.grid(37,24,(u,v)=>{
    const [x,y,z]=spot(.035+.93*u,v*(.879+.026*Math.sin(47*u)))
    return [x,y+.003+.002*Math.sin(27*u+12*v)*Math.sin(17*v-5*u),z]
  },0xedc06b)
  f.grid(42,12,(u,v)=>{
    const a=u*2*half-half,t=v*tau
    const [x,y,z]=spot(u,.959)
    const d=.011+.0019*Math.sin(u*33)+.0014*Math.sin(u*24)
    return [x+Math.sin(a)*Math.cos(t)*d,y+.002+Math.sin(t)*d,z+Math.cos(a)*Math.cos(t)*d]
  },0xce7b30)
  for(let j=0;j<95;j++){
    const [x,y,z]=spot(r(),.96)
    const s=.0004+r()**3*.003
    f.oval([x,y+.011+r()*.002,z],[s,.001,s*.614],j%3===0?0x562d15:0x97471f,[0,r()*6,0],false)
  }
  for(let j=0;j<128;j++){
    const [x,y,z]=spot(.043+r()*.908,.07+Math.sqrt(r())*.783)
    const s=.001+r()**2*.005
    f.oval([x,y+.004,z],[s,.0013,s*.648],j%5===0?0xa64216:j%3?0xffdf87:0xe38127,[0,r()*6,0],false)
  }
  for(const [x,z] of [[-.019,.021],[.024,.033],[.002,-.024]]){
    const y=.017+(z+.012)*.031
    f.oval([x,y,z],[.021,.0028,.02],red?0x9d280f:0xffebb0)
    f.oval([x,y+.001,z],[.019,.0023,.018],red?0xb43317:0xf3e8be)
    if(red)for(let i=0;i<26;i++){
      const a=i*2.4,d=.017*Math.sqrt(r())
      f.oval([x+d*Math.cos(a),y+.0038-d*.067,z+d*Math.sin(a)],[.001,.00053,.0015],i%3?0xd45e2b:0xe99554,undefined,false)
    }
    else {
      const a=r()*5
      f.oval([x+.009,y+.006,z],[.008,.002,.017],leaves[0],[.12,a,0])
      f.line(9,u=>[x+.009+Math.sin(a)*(u-.5)*.031,y+.008+(u-.5)*.001,z+Math.cos(a)*(u-.5)*.031],.0004,leaves[1])
    }
  }
}
function taco(f:Form,r:Random,pork:boolean){
  const corn=(u:number,v:number):V=>{
    const a=(v-.5)*2.51,t=(u-.5)*2.
    const rad=Math.sqrt(Math.max(0,1-t*t))
    return [(.021+.006*Math.sin(5*t))*Math.sin(a*1.6)*rad+.002*Math.sin(6*t),.003+(.067-.061*Math.cos(a))*rad+.004*t*t,t*.074]
  }
  f.grid(30,20,corn,0xffce6f)
  for(const sign of [-1,1]){
    f.line(30,u=>corn(u,sign>0?1:0),.0017,0xf3b75f)
    for(let i=0;i<44;i++){
      const [x,y,z]=corn(.043+.911*r(),sign<0?r()*.23:1-r()*.23)
      f.oval([x+sign*.0005,y,z],[.001,.0007+r()*.002,.001+r()*.004],i%3?0xd9983b:0x99521a,[r()*4,0,.3],false)
    }
  }
  for(let j=0;j<46;j++){
    const z=(r()-.5)*.111
    f.oval([r()*.024-.012,.033+r()*.008-z*z*3,z],[.008,.007,.011],pork?[0x7e3415,0x973816,0xc56928][j%3]:[0x875731,0x754523,0x63321a][j%3],[r(),r(),.13],false)
  }
  for(let j=0;j<72;j++){
    const z=(r()-.5)*.11,x=(r()-.5)*.032
    f.box([x,.046+r()*.006-z*z*4.4,z],[.005,.004,.007],j%3?j%2?0xd42115:0xfff8da:0x957090,[r(),r()*5,r()])
  }
  for(let j=0;j<25;j++){
    const z=(r()-.5)*.12,x=(r()-.5)*.037
    f.oval([x,.053-z*z*4,z],[.005,.00087,.008],leaves[j%4],[r()-.5,r()*6,r()-.5],false)
  }
}
function slider(f:Form,r:Random,veggie:boolean){
  revolved(f,0,0,0,[[0,0],[.037,0],[.046,.006],[.047,.014],[.045,.016],[0,.017]],0xbb6325)
  revolved(f,0,0,0,[[0,.015],[.046,.015],[.047,.019],[0,.019]],0xffde97)
  for(let j=0;j<17;j++){
    const a=j*tau/17
    f.oval([Math.cos(a)*.04,.023,Math.sin(a)*.04],[.015,.004,.016],leaves[j%4],[r()-.4,a,.041],false)
  }
  f.oval([0,.034,0],[.048,.011,.047],veggie?0x4a2e1d:0x65240f)
  for(let j=0;j<84;j++){
    const a=tau*r()
    f.oval([Math.cos(a)*.044,.034,Math.sin(a)*.044],[.004,.005,.006],j%3?0x713013:0x38190a,[r(),a,r()],false)
  }
  if(!veggie)f.grid(29,27,(u,v)=>{
    const x=(u-.5)*.086,z=(v-.5)*.086,d=Math.max(0,Math.hypot(x,z)-.034)
    return [x,.045-d*d*29,z]
  },0xfda916)
  f.oval([.005,.046,0],[.046,.0047,.048],0xc03318)
  for(const y of [.049,.052])f.line(36,t=>[Math.cos(t*tau)*.04,y,Math.sin(t*tau)*.04],.0024,0xf3e2ce,7)
  revolved(f,0,0,0,[[0,.051],[.044,.051],[.047,.054],[.046,.058],[0,.059]],0xf1c378)
  revolved(f,0,0,0,[[.047,.056],[.048,.059],[.047,.063],[.041,.072],[.032,.077],[.022,.08],[.01,.081],[0,.081]],0xc57122)
  for(let j=0;j<61;j++){
    const a=j*2.4,d=Math.sqrt(r())*.04
    f.oval([Math.cos(a)*d,.082-d*d*5.6,Math.sin(a)*d],[.00097,.00071,.0025],sesame[j%3],[0,r()*6,0],false)
  }
}
function doughnut(f:Form,r:Random){
  const ring=(u:number,v:number,d=.014):V=>{
    const a=tau*u,b=tau*v
    const rad=.029+d*Math.cos(b)
    return [rad*Math.cos(a),.016+Math.sin(b)*d,rad*Math.sin(a)]
  }
  f.grid(42,19,(u,v)=>ring(u,v),0xd58c3d)
  f.grid(48,12,(u,v)=>ring(u,.51*v-.036*Math.sin(55*u),.0152),0x50200b)
  for(let i=0;i<70;i++){
    const p=ring(r(),.094+.282*r(),.01552)
    f.oval(p,[.0028,.00081,.00091],[0xefe5cd,0xf1988b,0xfcd76b,0x9dbab8][i%4],[0,r()*tau,.3],false)
  }
}
export function portions(id:Dish){
  if(id==='taco'||id==='pepperoni'||id==='margherita'||id==='cheeseburger'||id==='mushroom')return 2
  if(id==='donut')return 1
  if(id==='carnitas')return 3
}
export function prepareSpecial(f:Form,id:Dish,r:Random,n:number){
  if(id==='carnitas'||id==='taco'){
    taco(f,r,id==='carnitas')
    return {x:(n-(id==='taco'?.5:1))*.062,z:0,yaw:-.2}
  }
  if(id==='pepperoni'||id==='margherita'){
    slice(f,r,id==='pepperoni')
    return {x:n?.044:-.044,z:-.004,yaw:n?.44:-.44}
  }
  if(id==='donut'){doughnut(f,r);return {x:0,z:0,yaw:0}}
  slider(f,r,id==='mushroom')
  return {x:n?.052:-.052,z:n?.013:-.013,yaw:n?0:-.2}
}
