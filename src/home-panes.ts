import type {V} from './geometry'

// Frontages use a 2048px atlas. Keep the shader's cutouts and the painted
// sash in the same coordinates, including the small inset against bleeding.
const inset=2048*.0008
const tile=256
export const glassPixels=(row:number,col:number)=>{
  const bay=row===7,twin=row===1&&(col&7)%3!==0
  return {y:bay?23:34,w:bay?208:twin?195:145,h:bay?177:157}
}

export const roomCount=10
// The repeating frontage atlas ignores whole horizontal UV turns. Two turns
// leave room for a pair straddling the last column. Unlike a world-space
// hash, these coordinates survive streaming and clipping into pieces.
export function homeOffset(slot:number,col:number,panes:number,baySlope=0) {
  // Encode signed depth/run for the slanted panes. The reflected street
  // follows each face, but the view into the room follows the center wall.
  const layout=baySlope!==0?5+2*Math.round(Math.abs(baySlope)*16)+Number(baySlope<0):
    panes===4?3+(col&1):panes===1?0:1+(col&1)
  return -2*(1+slot+roomCount*layout)
}

export const paneGroup=(step:number)=>step<=3.18?2:1

export type HomePane={
  center:V
  rightX:number
  rightZ:number
  width:number
  height:number
  depth:number
  slot:number
  column:number
  // Center, width in metres, width in pixels and transom divisions.
  openings:number[]
  bottom:number
  glassHeight:number
}
type Edge=(u:number,height:number,depth?:number)=>V

export function furnishings(seed:number,edge:number,level:number,u:number){
  // Keep the architectural RNG independent. Blocks streamed in from another
  // direction have a different distance and level of detail.
  let h=seed^Math.imul(edge+1,0x89be19)^Math.imul(level+1,0x25721b)^Math.imul(Math.round(u*64),0x5bd1e995)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)%roomCount
}

// Flat panels can run the entire length of a block. Group one or two
// neighboring windows. All four panes of a projecting bay share one room.
export function homePanes(out:HomePane[], at:Edge, seed:number, edge:number, level:number,
  a:number,b:number,y:number,top:number,row:number,col:number,n:number,depth=0,assigned?:number){
  const width=b-a,height=top-y
  if(width<.93||height<2.13||height>5.8||level<0||level>3)return
  const start=at(b,y),end=at(a,y)
  const rightX=(end[0]-start[0])/width,rightZ=(end[2]-start[2])/width
  const glass=glassPixels(row,col)
  const bottom=height*(tile-inset-glass.y-glass.h)/(tile-inset*2)
  const glassHeight=height*glass.h/(tile-inset*2)
  function room(u:number,span:number,column:number,openings:number[]){
    out.push({center:at(u,y),rightX,rightZ,width:span,height,depth,
      slot:assigned??furnishings(seed,edge,level,u),column:column&7,openings,bottom,glassHeight})
  }
  function opening(x:number,span:number,j:number,count:number,which:number){
    const pixels=glassPixels(row,which).w
    const scale=span/(count*tile-2*inset)
    return [x+((j+.5)*tile-inset)*scale,pixels*scale,pixels,row===7||(which&7)%3===0?1:0]
  }
  if(depth>0){
    room((a+b)*.5,width,col,[
      ...opening(-width*.5,width*.24,0,1,col+3),
      ...opening(-width*.26,width*.52,0,2,col+1),
      ...opening(-width*.26,width*.52,1,2,col+2),
      ...opening(width*.26,width*.24,0,1,col),
    ])
    return
  }
  const step=width/n
  if(step<.91||step>6)return
  for(let j=0;j<n;){
    const count=Math.min(paneGroup(step),n-j)
    const x=step*(j+count*.5)
    const openings=opening(-x,width,j,n,col+j)
    if(count===2)openings.push(...opening(-x,width,j+1,n,col+j+1))
    room(b-x,count*step,col+j,openings)
    j+=count
  }
}
