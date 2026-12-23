// Bake a seamless flour/grain pattern and tangent surface from periodic fields.
// The score and the shape stay on the actual mesh in the player's browser.
import sharp from 'sharp'

const size=512,n=size*size
let state=13741
function random(){
  state=(1664525*state+1013904223)>>>0
  return state/4294967296
}
const sat=t=>Math.max(0,Math.min(t,1))
const smooth=t=>t*t*(3-2*t)
function field(count){
  const values=Float32Array.from({length:count*count},()=>random()-.5)
  const v=(x,y)=>values[(x%count)+count*(y%count)]
  return (u,b)=>{
    const a=count*u,h=count*b
    const x=Math.floor(a),y=Math.floor(h),i=smooth(a-x),j=smooth(h-y)
    return (v(x,y)*(1-i)+v(x+1,y)*i)*(1-j)+(v(x,y+1)*(1-i)+v(x+1,y+1)*i)*j
  }
}
const [wide,middle,crumb,crack,coarse]=[9,19,85,32,217].map(field)
const albedo=Buffer.alloc(3*n),surface=Buffer.alloc(3*n)
const height=new Float32Array(n)
const channel=x=>Math.round(255*sat(x))
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,u=x/size,v=y/size
  const big=wide(u,v)*.53+middle(u,v)*.43
  const grain=crumb(u,v)*.68+coarse(u,v)*.39
  const dust=random()-.5
  const powder=sat(big*1.29+.13+dust*.29+grain*.68)
  const split=1-sat(Math.abs(crack(u+1+grain*.007,v+1+grain*.008))*24)
  const pore=sat((-grain-.19)*6.5)+Number(random()<.017)*.83
  const r=.868+big*.27+grain*.24+dust*.146-.102*split-.198*pore
  const g=r-.109+grain*.061+big*.121
  const b=g-.172+grain*.14
  for(const [j,c] of [r,g,b].entries())albedo[3*i+j]=channel(c+(1-c)*powder)
  height[i]=.31*big+grain*.52+dust*.108-.116*split-pore*.173+.048*powder
  surface[i*3+2]=channel(.681+.243*powder+dust*.223)
}
const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size]
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x
  const a=(at(x-1,y)-at(x+1,y))*1.759,b=(at(x,y-1)-at(x,y+1))*1.759
  const scale=.5/Math.hypot(a,b,1)
  surface[i*3]=channel(a*scale+.5)
  surface[i*3+1]=channel(b*scale+.5)
}
for(const [key,buffer,quality] of [['crust',albedo,84],['crust-surface',surface,79]]){
  const out=await sharp(buffer,{raw:{width:size,height:size,channels:3}}).webp({quality,effort:6}).toFile('art/'+key+'.webp')
  console.log(key,out.size,'bytes')
}
