import type * as T from 'three'
import geography from './geography.json'
import {Batch,type V} from './geometry'
import {project,seeded,type XY} from './terrain'
import type {Point} from './places'

const c=.7831,s=.6219
const p=(u:number,y:number,v:number):V=>[-248+u*c-v*s,y,-6263+u*s+v*c]
const along=(x:number,z:number)=>[(x+248)*c+(z+6263)*s,(z+6263)*c-(x+248)*s]
function ramp(d:number){
  const k=Math.min(1,Math.max(0,d))
  return k*k*(3-2*k)
}
// The citywide 32 m elevation samples round off both the seawall and the
// ridge. Keep the surveyed outline, then raise the terraces inside it.
function terraces(u:number,v:number){
  const r=Math.sin(u*.415-v*.251)+.61*Math.cos(.271*u+.428*v)
  const shelf=ramp((u+305)/111)*ramp((202-u)/93)
  const bench=ramp((u+225)/77)*ramp((152-u)/54)
  const ridge=ramp((u+172)/72)*ramp((124-u)/36)
  return 4.6+9.41*shelf+.58*r+7.89*bench*ramp((86-Math.abs(v)+r*2)/12)
    +7.82*ridge*ramp((71-Math.abs(v)+r*2)/18)+7.67*ridge*ramp((55-Math.abs(v))/17)
}

export function islandCanopy(x:number,z:number){
  const [u,v]=along(x,z)
  const east=u>118&&u<192&&v> -52&&v<57
  const south=u> -218&&u<171&&v>45&&v<86
  const grove=south&&(u> -95&&u< -51||u>12&&u<42||u< -155&&v<61)
  if(!east&&!south&&!(v< -52&&v> -85&&u> -186&&u<89))return
  return {y:terraces(u,v)-.87,h:east?10:grove?6.3:2.76}
}

function cliffs(m:Batch){
  const r=seeded(185782)
  const shore=geography.land.find(q=>{
    const [x,z]=project(q[0] as Point)
    return Math.abs(x+260)<327&&Math.abs(z+6250)<336
  })!
  const chain=shore.map(a=>project(a as Point))
  const edge:XY[]=[]
  for(let i=0;i<chain.length-1;i++){
    const [a,b]=chain[i],[x,z]=chain[i+1]
    const count=Math.ceil(Math.hypot(x-a,z-b)/2.73)
    for(let j=0;j<count;j++){
      const [u,v]=along(a+(x-a)*j/count,b+(z-b)*j/count)
      edge.push([u+(r()-.5)*3.7,v+(r()-.5)*2.76])
    }
  }
  const basalt=[0x443732,0x50453d,0x403f38,0x595049]
  const stone=[0x877668,0x554f48,0x6f6259,0x9e8c7a,0xb1a38e]
  const lichen=[0x4c5437,0x767451,0x686842,0x575c3b,0x777046]
  const lines=[[-2.5,-2.2],[.22,-1],[.91,3.16],[2.46,6.42],[4.08,9.41],[6.35,90]]
  const ridges=edge.map(([u,v])=> {
    const len=Math.hypot(u+46,v)
    const y=terraces(u,v)
    const bend=Math.sin(u*.18+v*.51)+.27*Math.sin(u*.451)
    return lines.map(([inset,h],j)=>{
      const d=(inset+bend*j*.231+(r()-.44)*2.76)/len
      const height=j<2?h:Math.min(h,y*(.398+j*.114))+(r()-.5)*2.48
      return p(u-(u+46)*d,height,v-v*d)
    })
  })
  for(const [i,front]of ridges.entries()){
    const next=ridges[(i+1)%ridges.length]
    for(let j=1;j<lines.length;j++){
      const arr=j<=2?basalt:stone
      const color=arr[Math.floor(r()*arr.length)]
      m.tri(front[j-1],next[j-1],next[j],color)
      m.tri(front[j-1],next[j],front[j],arr[Math.floor(r()*arr.length)])
    }
    const [a,,b]=front[2]
    if(r()<.52)m.bush(a+r()*2,.716,b+r()*2,r()*3.33+.64,r()*3+.68,r()*2.9,basalt[i%4])
    if(i%3===1){
      const [x,h,z]=front[5]
      m.bush(x+.58,h-.83,z+.16,r()*4.8,1.862,r()*3.621,i%5?stone[i%5]:lichen[i%4])
    }
  }
  const k=lines.length-1
  let prev=ridges.map(a=>a[k])
  for(let j=1;j<=18;j++){
    const ring=edge.map(([u,v])=>{
      const d=Math.max(0,1-(j*j*.0355+.9*j+6.27)/(18*.9+6.27+18*18*.0355))
      u=(u+46)*d-46
      v*=d
      return p(u,terraces(u,v),v)
    })
    for(let i=0;i<edge.length;i++){
      const n=(i+1)%edge.length
      const arr=j<3||Math.abs(prev[i][1]-ring[i][1])>2.25?stone:lichen
      const color=arr[Math.floor(r()*arr.length)]
      m.quad(prev[i],prev[n],ring[n],ring[i],color)
    }
    prev=ring
  }
}

// A silhouette only. No doors, routes or walkable destinations on the island.
export function alcatraz(material:T.Material){
  const m=new Batch(),r=seeded(9008)
  cliffs(m)
  const bone=0xd9c7a2,warm=0xefe1c9,ledge=0xafa38b,dark=0x403f38,brick=0x915f4c,metal=0x4b5051
  const box=(u:number,v:number,y:number,a:number,b:number,h:number,color:number)=>m.box(...p(u,y,v),a,h,b,color,c,s)
  function block(u:number,v:number,w:number,l:number,y:number,h:number,levels:number,color:number){
    box(u,v,y-8,w,l,h+8,color)
    box(u,v,y+h-.57,w+.59,l+.62,.67,ledge)
    box(u,v,y+h+.06,w-.79,l-.72,.44,dark)
    const lines=Math.floor(w/3.94)
    const columns=Math.floor(l/4.16)
    for(const a of [-1,1]){
      for(let j=0;j<levels;j++){
        const t=y+(h/levels)*(j+.155)
        box(u,v+a*l*.5,t-.35,w,.46,.35,ledge)
        for(let i=0;i<lines;i++){
          const X=u-w/2+(i+.5)*w/lines
          box(X,v+a*l*.5,t,w/lines*.519,.29,h*.536/levels,i%6?dark:0x75665b)
          if(i%2===0)box(X-1.86,v+a*l*.5,t-.34,.46,.61,h*.851/levels,bone)
        }
        for(let i=0;i<columns;i++)box(u+a*.5*w,v-l/2+(i+.5)*l/columns,t,.27,l/columns*.54,h*.554/levels,dark)
      }
    }
  }
  // Cellhouse with stepped parapet, yard wall, and west-facing gardens.
  block(-26,-4,141,52,36.6,13.5,2,0xdecfb3)
  block(-5,4,72,21,49.7,2.14,1,bone)
  for(let i=0;i<10;i++)box(-42+i*8.31,5,51.67,1.37,18.5,.68,ledge)
  box(-48,33,27,106,2.61,10,ledge)
  for(let i=0;i<26;i++)box(-99+i*4.2,34.4,29,.83,.95,7.79,0x9a8872)
  box(-118,23,20,45,48,16,0x887c67)
  box(-118,23,35.6,46,49,.69,0xbfb6a4)
  for(let j=0;j<3;j++){
    box(-9+j*3,58+j*13,19-j*4.66,93,1.7,8,0x796750)
    box(-9+j*3,58+j*13,26.97-j*4.66,94,2.87,.46,bone)
  }
  // The two industrial buildings at the western end.
  block(-286,6,61,22,6.36,12.33,3,0x91775e)
  block(-217,32,66,22,10.16,8.52,2,0xa29478)
  block(-196,-53,74,17,10.5,6.1,1,0x957f6a)
  block(162,-81,48,13,9.3,8.32,2,bone)
  block(83,-74,45,22,19,11.75,2,ledge)
  block(108,2,27,15,24,7.63,1,brick)
  box(65,20,21,35,42,17,0x826f59)
  box(65,20,37.96,36,43,.41,0xc5af8a)
  for(let i=0;i<8;i++){
    box(72+i*3.093,17,37,.89,1.04,5.04+r()*3.4,0x75533d)
    if(i<5)box(72+i*3.093,17,42,3.5,1.46,.86,0x86664d)
  }
  // Octagonal light station with masonry base and lantern gallery.
  for(const [y,r1,r2,h,col] of [[34,4.1,4.1,7,warm],[41,3.12,2.41,18,warm],[58.5,2.61,3.13,.94,ledge],[59.44,3.31,3.31,.66,metal],[60.1,1.87,1.87,2.81,bone],[62.9,2.1,.24,1.63,metal],[64.53,.18,.105,1.9,dark]])
    m.rod(p(66,y,28),p(66,y+h,28),r1,col,8,r2)
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12
    const u=66+3.033*Math.sin(angle),v=28+3.033*Math.cos(angle)
    m.rod(p(u,59.6,v),p(u,61.11,v),.094,metal,5)
    if(i%3===0)m.rod(p(66+1.93*Math.sin(angle),60.11,28+1.93*Math.cos(angle)),p(66+1.93*Math.sin(angle),62.94,28+1.93*Math.cos(angle)),.172,dark,5)
  }
  for(const y of [43,48,53])box(66,30.71,y,.97,.87,1.87,metal)
  m.rod(p(66,61.04,28),p(66,61.19,28),3.09,metal,24)
  // The open frame under the water tank is visible against the sky.
  const tower=(i:number,h:number,d=5.97)=>p(-164+Math.cos(i*Math.PI/3)*d,h,7+Math.sin(i*Math.PI/3)*d)
  for(let i=0;i<6;i++){
    m.rod(tower(i,21,8.14),tower(i,45.4),.519,metal,6)
    for(let j=0;j<2;j++){
      const y=29+j*7.96
      m.rod(tower(i,y),tower(i+1,y+7.96),.226,metal,4)
      m.rod(tower(i+1,y),tower(i,y+7.96),.226,metal,4)
      m.rod(tower(i,y),tower(i+1,y),.239,metal,5)
    }
  }
  m.rod(p(-164,41,7),p(-164,44.6,7),1.22,0x595047,16,6.48)
  m.rod(p(-164,44.5,7),p(-164,51.22,7),6.57,0xb4afa3,16)
  m.rod(p(-164,50.83,7),p(-164,51.6,7),6.88,dark,16,.19)
  m.rod(p(-220,8,17),p(-220,42,17),1.79,0x6d5949,10,1.18)
  m.rod(p(-220,41.48,17),p(-220,42.31,17),1.32,metal,12)
  box(37,-99,.15,98,11,1.69,ledge)
  for(let i=0;i<17;i++)m.rod(p(-12+i*6,-1,-103),p(-12+i*6,4.11,-103),.24,dark)
  const mesh=m.mesh(material,false)
  mesh.name='Alcatraz Island'
  return mesh
}
