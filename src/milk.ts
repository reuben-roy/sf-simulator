import {type Mark,packCard,unpackCard} from './postcard'
import {seeded} from './terrain'
export const sampler=['Heart','Rosetta','Tulip','Paw']
export const milkSlip='Coffee Window stamp'
export const froth=['Pour','Fine line','Pull through']
export const wet=(x:number,y:number)=>Math.hypot(x-.5,y-.5)<.48
export function savePour(line:Mark[]){
  if(!line.length||line[0].ink===2||line.some(p=>p.ink<0||p.ink>2||!Number.isInteger(p.ink)||Math.hypot(.5-p.x,.5-p.y)>.489))throw Error('Pour inside the cup.')
  return packCard({plain:true,layers:[],pen:line}).slice(4)
}
export function pourFrom(code:string){
  const {pen}=unpackCard('----'+code)
  if(code!==savePour(pen))throw Error('That pour is incomplete.')
  return pen
}

export function example(i:number):Mark[]{
  const out:Mark[]=[]
  function line(ink:number,n:number,at:(u:number)=>[number,number]){
    for(let j=0;j<=n;j++){
      const [x,y]=at(j/Math.max(n,1))
      out.push({x,y,ink,join:j!==0})
    }
  }
  function petal(x:number,y:number,w:number,h:number,n=8){
    line(0,n,u=>[x+w*Math.cos(u*Math.PI),y+h*Math.sin(u*Math.PI)])
  }
  if(i===0){
    line(0,40,u=>[.5+(.164-u*.14)*Math.cos(u*12.566),.432+(.129-u*.119)*Math.sin(u*12.566)])
    line(2,7,u=>[.5,.281+u*.451])
  }else if(i===1){
    line(1,32,u=>[.5+.265*Math.sin(u*9*Math.PI)*(1-u*.739),.776-u*.476-.097*Math.abs(Math.sin(u*9*Math.PI))*(1-u*.796)])
    petal(.5,.269,.03,.041,6)
    line(2,6,u=>[.5,.226+u*.557])
    line(1,2,u=>[.5,.312+u*.498])
  }else if(i===2){
    for(let j=0;j<3;j++)petal(.5,.546-j*.096,.18-j*.056,.086-j*.022)
    line(2,6,u=>[.5,.28+.451*u])
    line(1,2,u=>[.5,.391+.397*u])
  }else{
    petal(.5,.648,.124,-.043)
    petal(.5,.53,.027,.071,6)
    for(const [x,y]of [[.236,.404],[.397,.279],[.603,.279],[.764,.404]]){
      line(0,4,u=>[x+.011*Math.sin(u*Math.PI*2),y-.012*Math.cos(u*Math.PI*2)])
    }
  }
  return pourFrom(savePour(out))
}

// Backtrace the milk displaced by each dab into the previous density field.
// A pull transports the existing foam with the tip of the pick. Pouring
// displaces it radially and deposits a new, white center.
export function crema(n=208){
  const r=seeded(972381)
  const start=new Float32Array(n*n),grain=new Float32Array(n*n)
  const field=new Float32Array(n*n),last=new Float32Array(n*n)
  let prior:Mark[]=[]
  let saved:Float32Array|undefined
  const noise=new Float32Array(58*58)
  for(let i=0;i<noise.length;i++)noise[i]=r()-.5
  function detail(x:number,y:number){
    const i=Math.floor(x)+Math.floor(y)*58,u=x%1,v=y%1
    return (noise[i]*(1-u)+noise[i+1]*u)*(1-v)+(noise[i+58]*(1-u)+noise[i+59]*u)*v
  }
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n,y=(Math.floor(i/n)+.5)/n
    const dist=Math.hypot(x-.5,y-.5),q=detail(x*7,y*7)
    const wave=Math.sin(dist*33+x*7-q*2.6+detail(x*3,y*3)*13)
    const edge=Math.max(0,(dist-.431)/.069)
    const fleck=r()
    start[i]=.194+q*.086+detail(x*49,y*49)*.042+.027*wave+edge*.136-.217*Math.max(0,(dist-.484)/.016)
    grain[i]=r()*.053-.028+(fleck<.017+edge*.024?-.111:fleck>.989?.21:0)
  }
  const byte=new Uint8ClampedArray(n*n*4)
  const clamp=(a:number)=>Math.max(0,Math.min(n-1.003,a))
  function add(p:Mark,prev?:Mark){
    const pull=p.ink===2,thick=p.ink===0,begin=!p.join||!prev
    const x0=n*(begin?p.x:prev.x),y0=n*(begin?p.y:prev.y)
    const dx=p.x*n-x0,dy=p.y*n-y0
    const count=begin?1:Math.ceil(Math.hypot(dx,dy)/(n*(pull?.021:thick?.034:.014)))
    const stepX=dx/count,stepY=dy/count
    for(let j=1;j<=count;j++){
      const x=x0+stepX*j,y=y0+stepY*j
      const rad=n*(pull?.076:thick?(begin?.053:.038):begin?.019:.0108)
      const width=rad*(pull?2.46:thick?4.27:3.22),width2=width*width
      const a=Math.max(0,Math.floor(x-width)),b=Math.min(n-1,Math.ceil(x+width))
      const c=Math.max(0,Math.floor(y-width)),d=Math.min(n-1,Math.ceil(y+width))
      last.set(field)
      for(let v=c;v<=d;v++)for(let u=a;u<=b;u++){
        const h=u+.5-x,k=v+.5-y,len=h*h+k*k
        if(len>width2)continue
        const decay=1-len/width2
        const flow=pull?Math.exp(-1.362*len/(rad*rad))*.785*decay:Math.min(1,.696*rad*rad/(.193+len))*decay*decay
        const px=clamp(u-flow*(pull?stepX:h)),py=clamp(v-flow*(pull?stepY:k))
        const iu=Math.floor(px),iv=Math.floor(py),f=px-iu,g=py-iv,idx=iu+iv*n
        const from=((1-f)*last[idx]+f*last[idx+1])*(1-g)+((1-f)*last[idx+n]+f*last[idx+n+1])*g
        const alpha=pull?0:Math.max(0,Math.min(1,(1.08-len/(rad*rad))*2.65))
        field[v*n+u]=from+alpha*((thick?.947:.985)-from)
      }
    }
  }
  function render(line:Mark[]){
    let common=0
    while(common<prior.length&&common<line.length){
      const a=prior[common],b=line[common]
      if(a.x!==b.x||a.y!==b.y||a.ink!==b.ink||a.join!==b.join)break
      common++
    }
    if(!common){field.set(start)}
    else if(common===prior.length-1&&saved){field.set(saved)}
    else if(common!==prior.length){field.set(start);common=0}
    if(common===line.length&&prior.length!==line.length)saved=undefined
    for(let i=common;i<line.length;i++){
      if(i===line.length-1){saved??=new Float32Array(n*n);saved.set(field)}
      add(line[i],line[i-1])
    }
    prior=line.slice()
    for(let i=0;i<n*n;i++){
      const v=Math.max(0,Math.min(1,field[i]+grain[i]*(1-.674*field[i])))
      const bright=Math.min(1,.051+1.031*v)
      byte[4*i]=81+177*Math.pow(bright,.525)
      byte[4*i+1]=33+216*Math.pow(bright,.819)
      byte[4*i+2]=7+215*Math.pow(bright,1.08)
      byte[4*i+3]=255
    }
    return byte
  }
  return {render}
}
