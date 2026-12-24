import {Color} from 'three'
import type {Batch,V} from './geometry'

// Shop signs use UV rows 3 through 8. Glass uses higher rows, disjoint
// from the negative office rows in the same damage texture.
export const shopRow=16
// Separate neighbouring storefronts whose panes round to the same
// half-metre. The odd stride also spreads their damage texture probes.
export const shopStride=8193
export function shopColumn(x:number,blue:number){
  return Math.floor(x)+Math.floor(blue*48)*shopStride
}
// The red and green channels run across a single pane. Blue selects a
// shop, even on cut triangles. Batch.put converts sRGB tints to linear.
const tiles=Array.from({length:48},(_,i)=>new Color(0,0,(i+.5)/48).getHex())

type Front={
  slot:number; a:number; b:number; level:number; sign:number; left:number; right:number
  sill:number; center:number; door:number; top:number; count:number; trim:number; shade:number
}
type Rail=(a:number,b:number,y:number,h:number,d:number,c:number)=>void

export function shopPanes(walls:Batch,at:(u:number,y:number,d:number)=>V,rail:Rail,front:Front){
  const {slot,a,b,level,sign,left,right,sill,center,door,top,count,trim,shade}=front
  const blue=tiles[slot]
  function panel(l:number,r:number,low:number,high:number,upper:number){
    if(high-low<.01||r<=l)return
    const p=at(r,low,.031),q=at(l,low,.031),s=at(l,high,.031),t=at(r,high,.031)
    // Neighbouring panes get stable addresses on a half-metre grid. Wrap
    // after 2,048 m, well beyond the 540 m district restore radius.
    const along=Math.abs(p[0]-q[0])>Math.abs(p[2]-q[2])
    const side=along?p[0]>q[0]:p[2]>q[2]
    const x=((Math.round(p[0]+q[0])&4095)-2048)*2+Number(along)
    const y=shopRow+(Math.round(p[2]+q[2])&4095)*4+Number(side)*2+upper
    // Fractional UVs span the whole room. A pane divider must never
    // restart the interior, including on the other side of the door.
    const u=x+.008+.984*(b-r)/(b-a),v=x+.008+.984*(b-l)/(b-a)
    const h=y+.008+.984*(low-level)/(sign-level),k=y+.008+.984*(high-level)/(sign-level)
    walls.put(p,blue,u,h)
    walls.put(q,blue|0xff0000,v,h)
    walls.put(s,blue|0xffff00,v,k)
    walls.put(s,blue|0xffff00,v,k)
    walls.put(t,blue|0x00ff00,u,k)
    walls.put(p,blue,u,h)
  }
  // Use the same edges for the real frames and their clear openings.
  // A shot into a jamb or kick plate must not reach the glass behind it.
  const jamb=.126,cap=sign-.051,sillTop=sill+.025
  rail(a,a+jamb,level-.12,sign-level+.156,.192,trim)
  rail(left,right,level-.045,sill-level+.045,.12,shade)
  rail(left,right,sillTop-.068,.068,.211,trim)
  rail(a,b,cap,.094,.171,trim)
  const l=center-door*.5,r=center+door*.5
  const doorTrim=.11,header=top-.091,kick=.435
  rail(l+.002,l+doorTrim,level,sign-level,.162,trim)
  rail(r-doorTrim,r-.002,level,sign-level,.162,trim)
  rail(l,r,header,.106,.156,trim)
  rail(l,r,level,kick,.138,trim)
  const split=sign>level+2.118?sign-.371:cap
  const bar=.024
  for(let i=0;i<count;i++){
    const x=left+(right-left)*i/count,y=left+(right-left)*(i+1)/count
    if(i)rail(x-bar,x+bar,sill,sign-sill,.095,trim)
    const from=i?x+bar:Math.max(a+jamb,x),to=i+1<count?y-bar:y
    panel(from,to,sillTop,split,0)
    panel(from,to,split+.047,cap,1)
  }
  if(split<cap)rail(left,right,split,.047,.113,trim)
  const from=Math.max(a+jamb,l+doorTrim)
  panel(from,r-doorTrim,level+kick,header,0)
  panel(from,r-doorTrim,header+.106,cap,1)
}
