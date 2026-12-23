import { ground, type XY } from './terrain'

// These are the actual outward-facing edges in the footprint survey. The
// establishments are fictional. Work, errands and free exploration all use
// the same doors, even if the player hasn't picked a destination.
export interface Front {
  id:string
  house:XY
  edge:number
  name:string
  line:string
  base:number
  trim:number
  center:XY
  door:XY
  width:number
  angle:number
  level:number
}
function site(id:string,house:XY,edge:number,a:XY,b:XY,name:string,line:string,base:number,trim:number):Front{
  const width=Math.hypot(a[0]-b[0],a[1]-b[1])
  const center:XY=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const angle=Math.atan2(b[1]-a[1],a[0]-b[0])
  const door:XY=[center[0]+Math.sin(angle)*1.28,center[1]+Math.cos(angle)*1.28]
  return {id,house,edge,name,line,base,trim,center,door,width,angle,level:ground(...center)+.168}
}
export const fronts=[
  site('grove',[-2528,54],0,[-2518,48],[-2517,56],'Pilar’s Market','Fruit  •  Flowers  •  Breakfast',0x1c4642,0xeacc96),
  site('mina',[-3849,-1465],0,[-3841,-1454],[-3856,-1453],'MINA’S KITCHEN','Dumplings     •     Noodles     •     Tea',0x802b26,0xf6dfac),
  site('hall',[-872,4905],2,[-862,4907],[-866,4913],'PARISH HALL','Excelsior     •     Community Center',0x29445a,0xe3dab9),
  site('cafe',[-1305,907],2,[-1316,912],[-1316,903],'The Coffee Window','Roasted in San Francisco',0x774b35,0xf3d1a5),
  site('night',[545,-153],0,[548,-166],[558,-156],'HALF STEP','Live music     /     Doors at 7',0x15242c,0xff995c),
  site('hotel',[855,-2488],6,[895,-2451],[877,-2448],'NO. 9    •    NOB HILL','Hotel    &    Lobby Bar',0x242831,0xc5aa72),
  site('jazz',[-1130,-1405],7,[-1128,-1436],[-1126,-1429],'FILLMORE','The Listening Room',0x382129,0xf69c5d),
  site('bread',[2819,3474],0,[2819,3467],[2825,3472],'Early Bird','Bakery     •     Coffee     •     Sandwiches',0x67472b,0xf6d997),
  site('banquet',[371,1932],8,[378,1943],[367,1944],'24th Street Hall','Banquetes     •     Bodas     •     Fiestas',0x71362c,0xffdfad),
  site('mission',[176,1950],1,[180,1958],[173,1958],'','',0x32414a,0xe4d6b1),
  site('workshop',[2781,1523],2,[2786,1529],[2773,1524],'OPEN STUDIO','Ceramics   •   Classes   •   Dogpatch',0x1d4240,0xffe4b6),
]
export const venueRooms={
  grove:'market',mina:'mina',ferry:'ferry',bread:'bakery',mission:'rehearsal',
  banquet:'banquet',cafe:'cafe',hall:'parish',workshop:'studio'
} as const
export function venueKind(key:string){
  return Object.hasOwn(venueRooms,key)?venueRooms[key as keyof typeof venueRooms]:undefined
}
const parcels=new Map(fronts.map(f=>[f.house[0]*100000+f.house[1],f]))
export function namedFront(x:number,z:number,i:number){
  const f=parcels.get(x*100000+z)
  return f?.edge===i?f:undefined
}
