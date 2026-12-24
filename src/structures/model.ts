// This module crosses the worker boundary. Coordinates are metres in the
// game world. A structure's origin is the centre of its footprint at grade.
// Fracture bounds always refer to the original (unrotated) local frame.
export type V=[number,number,number]
export type XZ=[number,number]
export type Q=[number,number,number,number]
export type Bounds={lo:V;hi:V}
export type Material='timber'|'masonry'|'concrete'|'steel'|'sheet'
export type StructureKind='building'|'bridge'|'pylon'|'viaduct'|'mast'|'sign'|'light'|'hydrant'|'tank'|'fuel'|'car'|'turret'|'freight'|'generator'
export type Site={
  id:string
  kind:StructureKind
  base:V
  yaw:number
  size:V
  material:Material
  outline?:XZ[]
  // Deck clearance and the local positions of the columns underneath it.
  clearance?:number
  piers?:XZ[]
  links?:string[]
  portal?:number
  grade?:number
}
export type Blow={at:V;direction:V;power:number;mode:'direct'|'blast'|'impact'|'crush'}
export type Seats={bottom:number;top:number;width:number;points:XZ[];loss?:number[]}
export type State={top:number;damage:[number,number][];lean?:number;bearings?:Seats}
// A scar lives on the piece, in the original building frame. Its location
// survives rotation, settlement, streaming and a trip through IndexedDB.
export type Scar={at:V;loss:number}
export type Block={id:number;site:string;bounds:Bounds;generation:number;mass:number;scars?:Scar[];compacted?:boolean}
export type Pose={p:V;q:Q;v:V;w:V}
export type Debris=Block&Pose&{sleeping:boolean}
export type PaneStrike=[column:number,row:number,u:number,v:number,broken:0|1]
export type Snapshot={site:Site;state:State;pieces:Debris[];panes?:PaneStrike[]}
export type Patch={id:string;state:State}
export type Contact={at:V;energy:number;mass?:number;site:string;other?:string}
export type Fracture={site:string;cut:number;point:V;direction:V}
export type GroundTile={x:number;z:number;height:number;slopeX:number;slopeZ:number;side:number}
export type ScenePatch={solids:Site[];tiles:GroundTile[];viewer?:V;restore?:Snapshot[];nextId?:number}
export type Command={type:'kick';id:number;blow:Blow}|{type:'hit';site:Site;blow:Blow}|{type:'scene';scene:ScenePatch}|{type:'reset'}
export type Frame={
  // Poses use the layout [id, asleep, px,py,pz,qx,qy,qz,qw,vx,vy,vz,wx,wy,wz].
  motion:Float32Array
  spawned:Block[]
  retired:number[]
  cuts:Fracture[]
  changes:Patch[]
  contacts:Contact[]
  awake:number
  stepping:number
  elapsed:number
  heap:number
}
export const stride=15
export const clamp=(a:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,a))
export const plus=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const minus=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scale=(a:V,s:number):V=>[a[0]*s,a[1]*s,a[2]*s]
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const length=(a:V)=>Math.hypot(...a)
export const norm=(a:V):V=>scale(a,1/Math.max(.00001,length(a)))
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const yawQ=(yaw:number):Q=>[0,Math.sin(yaw*.5),0,Math.cos(yaw*.5)]
export function turn(v:V,q:Q):V{
  const axis:V=[q[0],q[1],q[2]]
  const c=cross(axis,v)
  return plus(v,scale(plus(scale(c,q[3]),cross(axis,c)),2))
}
export const undo=(v:V,q:Q):V=>turn(v,[-q[0],-q[1],-q[2],q[3]])
export const local=(s:Site,p:V)=>undo(minus(p,s.base),yawQ(s.yaw))
export const world=(s:Site,p:V)=>plus(s.base,turn(p,yawQ(s.yaw)))
export const extent=(b:Bounds)=>minus(b.hi,b.lo)
export const center=(b:Bounds)=>scale(plus(b.hi,b.lo),.5)
export const volume=(b:Bounds)=>{const [w,h,d]=extent(b);return w*h*d}
export const whole=({size:[w,h,d]}:Site,low=0,high=h):Bounds=>({lo:[-w/2,low,-d/2],hi:[w/2,high,d/2]})
export const isSpan=(s:Site)=>s.kind==='bridge'||s.kind==='viaduct'
export const isPole=(s:Site)=>s.kind==='mast'||s.kind==='light'
export const isPost=(s:Site)=>s.kind==='sign'||isPole(s)||s.kind==='hydrant'
export const isFrame=(s:Site)=>s.kind==='building'||s.kind==='pylon'||isSpan(s)||isPost(s)
export const siteID=(kind:StructureKind,x:number,z:number)=>kind+'/'+Math.round(x*100)+'/'+Math.round(z*100)
export const emptyState=(site:Site):State=>({top:site.size[1],damage:[]})

// Tuned game coefficients. Density is averaged over the hollow envelope,
// capacity is relative to the original load, not a real engineering rating.
export const materials={
  timber:   {density:.19,capacity:1.76,brace:.21,ductility:.52,absorb:.82,split:5.9,friction:.76,bounce:.12},
  masonry:  {density:.48,capacity:1.64,brace:.11,ductility:.22,absorb:.96,split:4.2,friction:.86,bounce:.055},
  concrete: {density:.61,capacity:1.94,brace:.25,ductility:.44,absorb:1.16,split:6.9,friction:.82,bounce:.065},
  steel:    {density:.44,capacity:2.18,brace:.42,ductility:1.04,absorb:1.34,split:9.6,friction:.64,bounce:.16},
  sheet:    {density:.1,capacity:1.6,brace:.09,ductility:.29,absorb:.48,split:4.6,friction:.56,bounce:.18},
} as const
