import { unpackFootprints } from './footprint-data'
import {halls,portHall} from './port-halls'
import {pierHalls,isPierFront,pierCanopies} from './pier-front'
import {elevation,glazedWall,glazing} from './curtain-wall'
import {towerRoof} from './tower-roof'
import {furnishings,homeOffset,homePanes,paneGroup,roomCount} from './home-panes'
import {diningDoors} from './food-fronts'
import {replacesRoof} from './fuel'
import {parcelNumber} from './directory'
import {pierceHouse} from './hill-parcels'
import {hillFace} from './hill-homes'
import {frontGarden,windowBox,thirdStreetBalcony} from './front-garden'
import {creekBlocks,replacedShed} from './mission-bay'
import {sideEntry,clearWalkway} from './residences'
import type {Pathways} from './pathways'
import {entranceDoor,garageDoor,type StreetWall} from './stoops'
import {retailers} from './high-street'
import {namedFront} from './fronts'
import * as T from 'three'
import { Batch, type V } from './geometry'
import {
  ground,
  seeded,
  contains,
  onLand,
  streets,
  nearest,
  type XY,
} from './terrain'
import { landmarkSites } from './landmarks'
export type Building = number[]
export const blocks = new Map<number, Building[]>()
export const skyline: Building[] = []
export const blockSize = 128
export function buildingCell(x: number, z: number) {
  return Math.floor(x / blockSize) + Math.floor(z / blockSize) * 1024
}
export function nearbyBuildings(x: number, z: number, r: number) {
  const results: Building[] = []
  for (let i = x - r; i < x + r + blockSize; i += blockSize)
    for (let j = z - r; j < z + r + blockSize; j += blockSize) {
      const b = blocks.get(buildingCell(i, j))
      if (b)
        for (const house of b)
          if ((house[1] - x) ** 2 + (house[2] - z) ** 2 <= r * r)
            results.push(house)
    }
  return results
}
async function footprintData() {
  const source = document.getElementById('footprints')
  if (source?.dataset?.src) {
    const response = await fetch(source.dataset.src)
    if (!response.ok || !response.body) throw Error('City data unavailable')
    return response.body
  }
  if (!source?.textContent) throw Error('Missing buildings')
  const raw = atob(source.textContent)
  const data = new Uint8Array(raw.length)
  for (let i = 0; i < data.length; i++) data[i] = raw.charCodeAt(i)
  return new Blob([data]).stream()
}
let task: Promise<void> | undefined
export function buildings(includeCanopies=false) {
  if (!task)
    task = (async () => {
      const stream = (await footprintData()).pipeThrough(
        new DecompressionStream('gzip'),
      )
      const records = unpackFootprints(new Uint8Array(await new Response(stream).arrayBuffer()))
      records.push(...creekBlocks,pierceHouse,...pierHalls())
      for (const b of records) {
        const [h, x, z] = b
        if (
          b.length < 9 || (!includeCanopies&&replacesRoof(x,z))|| replacedShed(h,x,z) ||
          landmarkSites.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < p.r ** 2)
        )
          continue
        clearWalkway(b)
        const id = buildingCell(x, z)
        let cluster = blocks.get(id)
        if (!cluster) {
          cluster = []
          blocks.set(id, cluster)
        }
        cluster.push(b)
        if (h > 47) skyline.push(b)
      }
    })().catch((e) => {
      task = undefined
      throw e
    })
  return task
}
export function footprint(b: Building) {
  const points: XY[] = []
  for (let i = 3; i < b.length - 1; i += 2)
    points.push([b[1] + b[i], b[2] + b[i + 1]])
  return points
}
export type Gable = { ax:number; az:number; dx:number; dz:number; w:number; rise:number; depth:number }
export type Collider = { x: number; z: number; r: number; points: XY[]; gables?:Gable[] }
export function collides(houses: Collider[], x: number, z: number) {
  return houses.some(
    (b) =>
      (x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r && contains(b.points, x, z),
  )
}
const paint = [
  0xd8d6ce, 0xe9dfc9, 0xd0d3cf, 0xc1c6c4, 0xbfcbd1, 0xe0d8d0, 0xe6e4da,
  0xc5ccc4, 0xdfd7cb, 0xb1c2c3, 0xd8c2ad, 0xd0d3d4, 0xc2b8af, 0xc1c4b9,
  0xc7c8c6, 0xbbc8d0, 0xd5d0ca, 0xc8b9b3, 0xcad4c9, 0xe0d5b8,
]
const trim = [
  0x48645e, 0x925443, 0x425764, 0x64756e, 0x836d5d, 0x3c555d, 0x6c6552,
  0x804337,
]
const rowHouse = [0xa2bfc8,0xdbc395,0xe9d9c4,0xd3a78a,0x90afa6,0xc3cbb4,0xb9a2af,0x9fb2c2,0xdabbb2,0xeee2cb,0xf0dbb4,0xe9e0d2,0xb0bca4,0xa59989,0xd7d3bf,0xc0b7a1]
const plantedHomes=new Map([
  [-2969,-2154,3],[2567,4137,8],[1015,4676,24],[-3242,5814,29],[-1353,3827,40],[-1388,1128,42],[-3607,5256,2],[2363,3884,27],
].map(([x,z,id])=>[x*100000+z,id]))

const roofColor = [0x909697, 0x838588, 0xa39d92, 0x768187]
const roadsByCell = new Map<number, ReturnType<typeof streets>>()
export function facadeRoads(x: number, z: number) {
  const index = buildingCell(x, z)
  let list = roadsByCell.get(index)
  if (!list) {
    const cx = Math.floor(x / 128) * 128 + 64,
      cz = Math.floor(z / 128) * 128 + 64
    list = streets().filter(
      (r) =>
        Math.abs(r.a[0] - cx) < r.len + 136 &&
        Math.abs(r.a[1] - cz) < r.len + 136 &&
        nearest(cx, cz, [r]).dist < 136,
    )
    roadsByCell.set(index, list)
  }
  return list
}

// Use the longest real wall to orient a five-quad proxy beyond the collision
// district. The near pass retains the full survey, including inset entries.
const shellCache = new WeakMap<Building, XY[]>()
function shell(b: Building) {
  const old = shellCache.get(b)
  if (old) return old
  const pts = footprint(b)
  if (pts.length <= 4) {
    shellCache.set(b, pts)
    return pts
  }
  let dx = 1,
    dz = 0,
    max = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      c = pts[(i + 1) % pts.length]
    const size = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2
    if (size > max) {
      max = size
      dx = (c[0] - a[0]) / Math.sqrt(size)
      dz = (c[1] - a[1]) / Math.sqrt(size)
    }
  }
  let left = Infinity,
    right = -Infinity,
    near = Infinity,
    far = -Infinity
  for (const [x, z] of pts) {
    const a = x * dx + z * dz,
      c = z * dx - x * dz
    left = Math.min(left, a)
    right = Math.max(right, a)
    near = Math.min(near, c)
    far = Math.max(far, c)
  }
  const at = (u: number, v: number): XY => [u * dx - v * dz, u * dz + v * dx]
  const points = [
    at(left, near),
    at(right, near),
    at(right, far),
    at(left, far),
  ]
  shellCache.set(b, points)
  return points
}

export function roadFront(centerX:number,centerZ:number,dx:number,dz:number,w:number,roads:ReturnType<typeof streets>|null){
  let street = roads?.length ? nearest(centerX, centerZ, roads) : null
  let gap = 0
  if (street) {
    const { road, t } = street
    const vx = road.a[0] + t * road.dx - centerX,
      vz = road.a[1] + t * road.dz - centerZ
    if (vx * dz - vz * dx > street.dist * 0.6 && street.dist < 28)
      gap = street.dist - road.width
  }
  // On corners the closest road can run past a side wall. Search for
  // the street that actually faces the entry instead.
  const corner=gap<=.28
  if(corner&&roads&&w>2.17&&street&&street.dist<16){
    let best=18.7
    for(const road of roads){
      const tx=centerX-road.a[0],tz=centerZ-road.a[1]
      const t=tx*road.dx+tz*road.dz
      if(t<-.5||t>road.len+.5)continue
      const x=t*road.dx-tx,z=t*road.dz-tz
      const d=Math.hypot(x,z)
      if(d>=best||d<road.width+.39||x*dz-z*dx<d*.804)continue
      best=d;gap=d-road.width;street={dist:d,road,t}
    }
  }
  return {street,corner,gap}
}

export function modelBuilding(
  b: Building,
  walls: Batch,
  solid: Batch,
  near: number,
  colliders: Collider[],
  paths?:Pathways,
  membrane?:Batch,
) {
  const [,x,z]=b
  const hall=x===1684&&z===-3706?8:halls.get(b)
  const rebuild=hall!==undefined&&near<170&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('props')!=='classic'
  const address=sideEntry(x,z)
  const h=address?.high??b[0]
  const g = ground(x, z)
  const seed = (Math.imul(x, 50334163) ^ Math.imul(z, 87363187)) >>> 0
  const random = seeded(seed)
  const china = x > 740 && x < 1320 && z < -2200 && z > -3200
  const warehouse =
    ((x > 1400 && z > 100 && z < 2500) || (x > 520 && z > -1100 && z < 100)) &&
    h < 24
  const modern = h >= 30 && random() > 0.24
  const tall = h >= 21
  const profile=elevation(seed,modern,warehouse,h)
  const victorian =
    h > 4 &&
    h < 21 &&
    !warehouse &&
    !china &&
    random() < (x < -1260 && z > 3150 ? 0.69 : 0.84)
  const hill=b===pierceHouse?6:x===-2969&&z===-2154?3:0
  const shade = hill===6?0xf1dfbf:hill===3?0xe0ddd2:modern
    ? 0xb1c6cd
    : china || warehouse
      ? [0xf2e7d8, 0xeac9b2, 0xd6d6c9, 0xe2cfc5][seed % 4]
      : victorian ? rowHouse[seed%rowHouse.length] : paint[seed % paint.length]
  const edge = trim[(seed >> 3) & 7],
    cream = seed % 3 === 0 ? 0xe3dbca : 0xeeeae1
  const roof = roofColor[(seed >> 7) & 3]
  const top = g + Math.max(3.6, h)
  const floors = hill===6?3:hill===3?4:Math.max(1, Math.round((top - g) / (modern ? 3.7 : 3.24)))
  const glazed=!hill&&floors>=2&&(tall||warehouse&&h>=9)
  const rise=(top-g)/floors
  const outside = near >= 175
  const simplified=outside&&(!glazed||b.length>43)
  const points = simplified ? shell(b) : footprint(b)
  let collider:Collider|undefined
  if (near < 170) {
    let radius = 0
    for (const [u, v] of points)
      radius = Math.max(radius, (u - x) ** 2 + (v - z) ** 2)
    collider={ x, z, points, r: Math.sqrt(radius) + 0.8 }
    colliders.push(collider)
  }
  if(x===-4271&&z===16)return
  const roads = near < 106 ? facadeRoads(x, z) : null
  const tenants=roads&&diningDoors(x,z)
  const classBand =
    modern || warehouse || (china && seed % 4 !== 2) ? 3 : victorian ? 0 : 1
  const tile = (seed >> 6) & 7
  for (let i = 0; i < points.length; i++) {
    const [ax, az] = points[i],
      [bx, bz] = points[(i + 1) % points.length]
    const w = Math.hypot(bx - ax, bz - az)
    if (!w) continue
    const dx = (bx - ax) / w,
      dz = (bz - az) / w
    const at = (s: number, y: number, depth = 0): V => [
      ax + s * dx + depth * dz,
      y,
      az + s * dz - depth * dx,
    ]
    const bottom = Math.min(ground(ax, az), ground(bx, bz), g) - 1.8
    if(near>235 && !glazed && w>=1.38){
      const width=Math.max(1,Math.round(w/2.91))
      walls.quad(at(w,bottom),at(0,bottom),at(0,top),at(w,top),shade,width,floors,-2048,seed%61)
      continue
    }
    if (w < 1.38) {
      solid.quad(at(0, bottom), at(w, bottom), at(w, top), at(0, top), shade)
      if (near < 36 && w >= 0.75 && roads && nearest(ax, az, roads).dist < 11) {
        for (let y = ground(ax, az); y < top - 0.32; y += 3) {
          const t = Math.min(top, y + 3)
          walls.quad(
            at(w, y, 0.01),
            at(0, y, 0.01),
            at(0, t, 0.01),
            at(w, t, 0.01),
            shade,
            0.012,
            0.122,
            0.001,
            0.001,
          )
        }
        if ((seed + i) % 3 !== 1) continue
        const u = w * 0.55,
          y = ground(ax, az)
        solid.box(
          ...at(u, y - 0.18, 0.045),
          0.08,
          top - y + 0.24,
          0.11,
          0x828988,
          dx,
          dz,
        )
        solid.box(...at(u, y + 1.24, 0.071), 0.36, 0.44, 0.17, 0x748485, dx, dz)
        solid.box(
          ...at(u, y + 1.39, 0.165),
          0.21,
          0.095,
          0.037,
          0x334947,
          dx,
          dz,
        )
      }
      continue
    }
    const centerX = (ax + bx) * 0.5,
      centerZ = (az + bz) * 0.5
    const close = near < 59
    const base = ground(centerX, centerZ)
    const natural = Math.min(base + 0.15, top - 2.4)
    // Match floor levels around the corners, including sloped streets.
    const levels=glazed?Math.max(1,Math.min(floors-1,Math.floor((top-natural-2.51)/rise))):floors-1
    const lintel=glazed?top-levels*rise:natural+(top-natural)/floors
    const wallSeed=(seed^Math.imul(i+1,140279))>>>0
    if(near>235){
      glazing({walls,at,seed:wallSeed,shade,lintel},w,top,levels,profile)
      solid.quad(at(0,bottom),at(w,bottom),at(w,lintel),at(0,lintel),modern?0x52646d:shade)
      continue
    }
    const fHeight=lintel-natural
    const {street,corner,gap:frontGap}=roadFront(centerX,centerZ,dx,dz,w,roads)
    let gap=frontGap
    const lobby=address?.e===i&&near<109?address:null
    if(lobby)gap=Math.max(.39,gap)
    const facade = gap > 0.28 && w > 1.7
    if(street&&facade)paths?.include(street.road,ax,az,bx,bz)
    const doorSide = !!((seed >> i) & 1)
    // The corner parcel and its rear neighbour share an entire wall.
    // Put both ground-floor tenants on the public frontage along Harkness.
    const harkness=x===1602&&z===5843&&i===5
    const partyWall=x===1603&&z===5851&&i===1
    const dining=tenants?.get(i)
    const store = harkness||!partyWall&&
      !hill && facade &&
      w > 3.6 &&
      (china ||
        warehouse ||
        tall ||
        (corner?seeded(seed^2399*i)():random()) < (street?.road.major ? 0.53 : 0.145))||!!dining
    const tone = modern ? 0xf8f5ec : shade
    // Local u runs along the counter-clockwise footprint. From the street,
    // the end of each edge is on the left, including lettering and numerals.
    function panel(
      a: number,
      b: number,
      y: number,
      t: number,
      row: number,
      col: number,
      tint: number,
      n = 1,
      l = 0,
      r = l,
      offset = 0,
    ) {
      if (b - a < 0.08 || t - y < 0.045) return
      if((row===0 || row===1) && near<106 && l===0 && r===0){
        const step=(b-a)/n,group=paneGroup(step),level=Math.round((y-natural)/fHeight)
        let previous=-1
        for(let j=0;j<n;j+=group){
          const count=Math.min(group,n-j),hi=b-j*step,lo=b-(j+count)*step
          let slot=furnishings(seed,i,level,(hi+lo)*.5)
          if(slot===previous)slot=(slot+3)%roomCount
          previous=slot
          if(facade && near<98 && y>=natural-.01){
            homePanes(walls.homes,at,seed,i,level,lo,hi,y,t,row,col+j,count,0,slot)
          }
          walls.quad(at(hi,y),at(lo,y),at(lo,t),at(hi,t),tint,count/8-.0016,.1234,
            row/8+.0008,((col+j)&7)/8+.0008+homeOffset(slot,col+j,count))
        }
        return
      }
      walls.quad(
        at(b, y, r),
        at(a, y, l),
        at(a, t, l),
        at(b, t, r),
        tint,
        n / 8 - 0.0016,
        1 / 8 - 0.0016,
        row / 8 + 0.0008,
        (col & 7) / 8 + 0.0008 + offset,
      )
    }
    function rail(
      a: number,
      b: number,
      y: number,
      height: number,
      d: number,
      tint: number,
      offset = 0,
    ) {
      if (b - a < 0.004 || height<=0 || d<=0) return
      solid.box(
        ...at((a + b) / 2, y, offset + d / 2),
        b - a,
        height,
        d,
        tint,
        dx,
        dz,
      )
    }
    function cornice(
      a: number,
      b: number,
      y: number,
      height: number,
      d: number,
      tint: number,
    ) {
      // Return-free bands only expose their face and underside at street level.
      solid.quad(
        at(a, y, d),
        at(b, y, d),
        at(b, y + height, d),
        at(a, y + height, d),
        tint,
      )
      solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), tint)
    }
    function upper(a: number, b: number, y: number, t: number, choice: number) {
      const n = Math.max(1, Math.round((b - a) / (modern ? 3.45 : 2.69)))
      if (classBand !== 3 || near > 132) {
        panel(a, b, y, t, classBand === 3 ? 1 : classBand, choice, tone, n)
        return
      }
      for (let j = 0; j < n; j += 4) {
        const count = Math.min(4, n - j)
        panel(
          a + ((b - a) * j) / n,
          a + ((b - a) * (j + count)) / n,
          y,
          t,
          3,
          modern ? 0 : 4,
          tone,
          count,
        )
      }
    }
    const resident=plantedHomes.get(x*100000+z)??0
    function flowers(u:number,y:number,d:number){
      windowBox(streetWall,u,y,d)
    }
    if (outside && !tall) {
      panel(
        0,
        w,
        bottom,
        top,
        classBand === 3 ? 1 : classBand,
        tile,
        shade,
        Math.max(1, Math.round(w / 2.94)),
      )
      continue
    }
    const port=rebuild&&i===(hall===8?3:0)
    const place=near<152?namedFront(x,z,i):undefined
    if(place?.id==='hall'){
      solid.quad(at(0,bottom),at(w,bottom),at(w,top),at(0,top),0xc79f75)
      continue
    }
    const streetWall:StreetWall={
      at,panel,rail,solid,walls,shade,edge,cream,close,victorian,lintel,gap,bottom,paths,
      houseNumber:street&&facade&&close?parcelNumber(x,z,points,street.road.name):undefined,
      fine:near<39,seed:wallSeed,
    }
    if(hill&&hillFace(streetWall,hill,i,w,natural,top,near))continue
    function groundWindow(a:number,b:number,choice:number){
      solid.quad(at(a,bottom),at(b,bottom),at(b,natural),at(a,natural),0x928f87)
      const count=Math.max(1,Math.round((b-a)/2.771))
      panel(a,b,natural,lintel,1,choice,shade,count)
      if(!close)return
      const stride=(b-a)/count
      for(let j=0;j<count;j++){
        const center=a+(j+.5)*stride
        const half=stride*(((choice+j)&7)%3?.432:.331)
        const lo=natural+.203*fHeight,hi=natural+.895*fHeight
        rail(center-half,center+half,lo-.083,.081,.152,cream)
        rail(center-half,center+half,hi,.103,.107,cream)
        for(const u of [center-half+.057,center+half-.057])
          rail(u-.044,u+.044,lo-.014,hi-lo+.031,.069,cream)
      }
    }
    const garage = !china && !warehouse && ![3,8,24,29,40,42].includes(resident) && (h <= 8 || seed % 4 === 0)
    if (place){
      solid.quad(at(0,bottom),at(w,bottom),at(w,Math.max(lintel,base+3.11)),at(0,Math.max(lintel,base+3.11)),place.base)
    }else if (!facade)
      solid.quad(
        at(0, bottom),
        at(w, bottom),
        at(w, natural),
        at(0, natural),
        facade ? 0x938f86 : shade,
      )
    if(place){
      if(place.id!=='banquet')cornice(0,w,lintel-.073,.105,.233,place.trim)
    }else if (!facade) {
      if (classBand === 3) upper(0, w, natural, lintel, tile)
      else
        panel(
          0,
          w,
          natural,
          lintel,
          1,
          tile + i,
          shade,
          Math.max(1, Math.round(w / 2.96)),
        )
    } else if (lobby) {
      const a=lobby.center-lobby.width*.5,b=a+lobby.width
      const piece=(l:number,h:number,shop?:number)=>{
        if(h-l<.004)return
        if(h-l<2.81||!store){
          groundWindow(l,h,tile+i+(l===0?0:4))
          return
        }
        retailers((u,y,d)=>at(l+u,y,d),(a,b,...args)=>rail(a+l,b+l,...args),walls,solid,seed,i+(l===0?0:13),china,h-l,bottom,lintel,fHeight,gap,close,shop,paths)
      }
      const right=lobby.resident===12
      piece(0,a,right?undefined:lobby.shop)
      piece(b,w,right?lobby.shop:undefined)
      if(lobby.resident===34&&near<72)thirdStreetBalcony(streetWall,lobby.center)
      entranceDoor({...streetWall,resident:lobby.resident},a,b,lobby.width>=2.47)
      cornice(0,w,lintel-.09,.1,.25,cream)
    } else if (store) {
      retailers(at,rail,walls,solid,seed,i,china,w,bottom,lintel,fHeight,gap,close,harkness?45:undefined,paths,harkness?32:undefined,dining)
      if(!port&&street&&isPierFront(street.road)&&fHeight>2.94&&gap>3.1) pierCanopies(solid,at,w,lintel,seed)
      cornice(0, w, lintel - 0.09, 0.1, 0.25, cream)
    } else if (w >= 14 && w < 42) {
      const sections = 2 * Math.max(1, Math.floor(w / 10)) + 1
      const stride = w / sections
      const metal = 0x344948
      for (let j = 0; j < sections; j++) {
        const a = j * stride,
          b = a + stride
        if (j === Math.floor(sections / 2)) {
          entranceDoor(streetWall,a,b,true)
          if (gap > 1.6 && fHeight > 2.5) {
            const y = lintel - 0.3
            rail(a - 0.18, b + 0.18, y, 0.17, 1.3, edge)
            rail(a - 0.22, b + 0.22, y + 0.15, 0.08, 1.35, cream)
            for (const u of [a + 0.06, b - 0.06]) {
              const [px, , pz] = at(u, 0, 1.19)
              rail(
                u - 0.04,
                u + 0.04,
                ground(px, pz) - 0.15,
                y - ground(px, pz) + 0.2,
                0.09,
                metal,
                1.17,
              )
              rail(u - 0.08, u + 0.08, y - 0.24, 0.09, 0.16, cream, 1.15)
            }
          }
        } else groundWindow(a,b,tile-j)
        if (j > 0) {
          rail(
            a - 0.1,
            a + 0.1,
            natural - 0.2,
            (glazed?lintel:top) - natural + 0.2,
            0.16,
            cream,
          )
          rail(a - 0.18, a + 0.18, lintel - 0.22, 0.28, 0.22, edge)
        }
      }
      if (close && floors >= 2 && !glazed) {
        const unit = Math.min(stride, 3.46)
        for (let f = 1; f < Math.min(5, floors); f++) {
          const y = natural + f * fHeight
          for (let j = 1; j < sections; j += 2) {
            const a = (j + 0.5) * stride - unit * 0.5,
              b = a + unit
            rail(a, b, y - 0.16, 0.16, 0.83, metal)
            rail(a, b, y + 0.85, 0.055, 0.04, metal, 0.78)
            for (let k = 0; k <= 12; k++) {
              const t = a + (k * unit) / 12
              solid.quad(
                at(t, y, 0.8),
                at(t + 0.033, y, 0.8),
                at(t + 0.033, y + 0.88, 0.8),
                at(t, y + 0.88, 0.8),
                metal,
              )
            }
            for (const u of [a, b])
              solid.rod(
                at(u, y + 0.855),
                at(u, y + 0.855, 0.78),
                0.036,
                metal,
                4,
              )
            if (f === 1 && j === 1) flowers((a + b) * 0.5, y + 0.73, 0.87)
          }
        }
      }
    } else if (w < 4.97) {
      entranceDoor(streetWall,0,w,w>3.16&&floors>2)
    } else {
      const doorW = Math.min(2.657, w * 0.415)
      const entry = doorSide ? 0 : w - doorW
      const start = doorSide ? doorW : 0,
        end = doorSide ? w : w - doorW
      entranceDoor(streetWall,entry,entry+doorW)
      if(garage)garageDoor(streetWall,start,end)
      else groundWindow(start,end,tile-i)
    }
    if(port){
      portHall(streetWall,hall,w,top,hall===8?7.9:Math.hypot(b[7]-b[5],b[8]-b[6]),collider)
      continue
    }
    if(glazed){
      glazedWall(streetWall,w,top,levels,profile,near,facade)
      continue
    }
    const apartment = facade && !store && w >= 14 && w < 42
    const bay =
      !place && facade && victorian && w > 4.25 && w < 17 && !apartment && floors > 1
    const depth = Math.min(0.91, Math.max(0.39, gap * 0.35))
    const bayCount = w >= 8.9 ? 2 : 1
    for (let f = 1; f < floors; f++) {
      const y = natural + f * fHeight,
        t = y + fHeight
      if (!bay) {
        upper(0, w, y, t, i + tile + f)
        if (facade && f < 5 && close) {
          cornice(0, w, y - 0.05, 0.12, 0.155, cream)
          if (!place && (china || warehouse)) {
            const balcony = Math.min(w * 0.73, 7),
              a = (w - balcony) * 0.5,
              b = a + balcony
            rail(a, b, y - 0.12, 0.13, 0.85, 0x374042)
            rail(a, b, y + 0.91, 0.04, 0.035, 0x273537, 0.805)
            for (let p = a; p < b; p += 0.38)
              rail(p, p + 0.024, y, 0.93, 0.026, 0x313e42, 0.79)
          }
        }
        continue
      }
      const span = w / bayCount
      for (let j = 0; j < bayCount; j++) {
        const u = (j + 0.5) * span
        const width = Math.min(span * 0.64, 4.4),
          a = u - width * 0.5,
          b = u + width * 0.5
        const l = a + width * 0.24,
          r = b - width * 0.24
        const choice = tile + j * 3 + f
        if (span - width > 3.1) {
          upper(j * span, a, y, t, choice + 2)
          upper(b, (j + 1) * span, y, t, choice + 3)
        } else {
          solid.quad(
            at(j * span, y),
            at(a, y),
            at(a, t),
            at(j * span, t),
            shade,
          )
          solid.quad(
            at(b, y),
            at((j + 1) * span, y),
            at((j + 1) * span, t),
            at(b, t),
            shade,
          )
        }
        if(near<98)homePanes(walls.homes,at,seed,i,f,a,b,y,t,7,choice,4,depth)
        const slot=furnishings(seed,i,f,(a+b)*.5),slope=depth/(width*.24)
        panel(a, l, y, t, 7, choice, shade, 1, 0, depth, homeOffset(slot,choice,1,-slope))
        panel(l, r, y, t, 7, choice + 1, shade, 2, depth,depth,homeOffset(slot,choice+1,4))
        panel(r, b, y, t, 7, choice + 3, shade, 1, depth, 0,homeOffset(slot,choice+3,1,slope))
        const cap = (h: number, color: number) =>
          solid.quad(
            at(a, h),
            at(l, h, depth),
            at(r, h, depth),
            at(b, h),
            color,
          )
        if (f === 1) cap(y, edge)
        if (f === floors - 1) cap(t, cream)
        for (const [s, e, p, q] of [
          [a, l, 0, depth],
          [l, r, depth, depth],
          [r, b, depth, 0],
        ]) {
          for (const [height, color, thickness, out] of [
            [y + 0.025, edge, 0.145, 0.085],
            [y + 0.39, cream, 0.11, 0.075],
            [t - 0.19, cream, 0.17, 0.104],
          ]) {
            solid.quad(
              at(s, height, p + out),
              at(e, height, q + out),
              at(e, height + thickness, q + out),
              at(s, height + thickness, p + out),
              color,
            )
            solid.quad(
              at(s, height, p),
              at(e, height, q),
              at(e, height, q + out),
              at(s, height, p + out),
              color,
            )
          }
        }
        if (close) {
          for (const u of [l, r])
            rail(
              u - 0.054,
              u + 0.054,
              y + 0.18,
              fHeight - 0.33,
              0.136,
              cream,
              depth - 0.048,
            )
          if (f === 1 && (tile + i + j) % 3 === 0)
            flowers((l + r) / 2, y + 0.305, depth + 0.04)
        }
      }
    }
    if(place){
      if(place.id!=='banquet')cornice(0,w,lintel-.073,.105,.233,place.trim)
    }else if (!facade) {
      if (
        close &&
        street &&
        street.dist < 14 &&
        w < 4.3 &&
        (seed + i) % 2 === 0
      ) {
        rail(0.21, 0.31, base - 0.3, top - base + 0.3, 0.12, 0x718080)
        for (let k = 0; k < 3; k++)
          rail(0.18, 0.34, base + 0.7 + k * 1.45, 0.06, 0.14, 0x434e4d)
        rail(0.12, 0.42, base + 1.07, 0.49, 0.185, 0x667475)
        rail(0.18, 0.36, base + 1.27, 0.13, 0.019, 0xa9b7ae, 0.185)
        if (w > 2.8) flowers(w * 0.6, base + 0.43, 0.04)
      }
      continue
    }
    cornice(0, w, top - 0.22, 0.18, 0.31, edge)
    cornice(0, w, top - 0.05, 0.17, 0.42, cream)
    cornice(0, w, lintel - 0.15, 0.17, 0.27, cream)
    if (close) {
      const u = 0.15
      rail(u - 0.05, u + 0.05, natural, top - natural, 0.135, 0x81898a)
      for (let f = 0; f < Math.min(5, floors); f++)
        rail(0.06, 0.24, natural + 0.95 + f * fHeight, 0.064, 0.15, 0x535e5e)
      if(!store&&!lobby&&(!apartment||resident)&&w<=41)
        frontGarden(streetWall,w,doorSide,resident,garage)
      if (victorian && !apartment) {
        for (let s = 0.36; s < w - 0.1; s += 0.62)
          cornice(s - 0.09, s + 0.09, top - 0.46, 0.27, 0.235, cream)
        if ((seed & 3) === 2 && w > 4.4 && w < 12) {
          const rise = Math.min(1.3, w * 0.145)
          if(collider&&paths?.signs.parts){
            ;(collider.gables??=[]).push({ax,az,dx,dz,w,rise,depth:2.7})
          }
          solid.tri(at(0, top), at(w, top), at(w * 0.5, top + rise), shade)
          solid.quad(
            at(0, top),
            at(w * 0.5, top + rise),
            at(w * 0.5, top + rise, -2.7),
            at(0, top, -2.7),
            roof,
          )
          solid.quad(
            at(w * 0.5, top + rise),
            at(w, top),
            at(w, top, -2.7),
            at(w * 0.5, top + rise, -2.7),
            roof,
          )
          for (const u of [0, w])
            solid.rod(
              at(u, top, 0.17),
              at(w * 0.5, top + rise, 0.17),
              0.12,
              cream,
              4,
            )
        }
      }
    }
  }
  if (membrane) {
    let reach=0,dx=1,dz=0
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],u=b[0]-a[0],v=b[1]-a[1],d=u*u+v*v
      if(d>reach){reach=d;dx=u/Math.sqrt(d);dz=v/Math.sqrt(d)}
    }
    const tint=[0xb5b7b4,0x848589,0xa7a4a1,0x7a8389,0xd1cbc0,0x8d8683,0x606064,0xaca499][seed>>7&7]
    const put=(i:number)=>{
      const [u,v]=points[i]
      membrane.put([u,top,v],tint,(u*dx+v*dz)/25.6,(v*dx-u*dz)/25.6)
    }
    if(points.length===4){put(0);put(1);put(2);put(2);put(3);put(0)}
    else for(const face of T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(...p)),[]))
      for(const i of face)put(i)
  } else if (points.length === 4) {
    const vertex = (i: number): V => [points[i][0], top, points[i][1]]
    solid.quad(vertex(0), vertex(1), vertex(2), vertex(3), roof)
  } else {
    const poly = points.map((p) => new T.Vector2(...p))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(poly, []))
      solid.tri(
        [points[a][0], top, points[a][1]],
        [points[b][0], top, points[b][1]],
        [points[c][0], top, points[c][1]],
        roof,
      )
  }
  // In the stunt district Backlot mounts the close plant with physical
  // surfaces, leaving space for the tank, turret and launch deck.
  if (h>=27 && (!membrane||near>372) && towerRoof(solid,b,simplified?footprint(b):points,top,near))return
  if (!membrane && near < 97 && h > 6 && seed % 3 !== 0) {
    solid.box(x, top, z, 1.23, 0.78, 1.68, 0xabb1af)
    solid.box(x, top + 0.78, z, 1.32, 0.11, 1.79, 0x838789)
  }
}

// Addresses from different surveys may land just inside a facade. Prefer the
// curb side of the original approach before trying a larger search circle.
export function clearEntrance(at: XY, dx: number, dz: number) {
  const candidates = nearbyBuildings(...at, 188).map((b) => ({
    x: b[1],
    z: b[2],
    points: footprint(b),
    r: 195,
  }))
  const clear = (a: number, b: number) =>
    !collides(candidates, a, b) &&
    !collides(candidates, a - 0.72, b) &&
    !collides(candidates, a + 0.72, b) &&
    !collides(candidates, a, b - 0.72) &&
    !collides(candidates, a, b + 0.72)
  for (let j = 0; j < 44; j++) {
    const n = j ? 16 : 1
    for (let i = 0; i < n; i++) {
      const theta = (i * Math.PI) / 8,
        c = Math.cos(theta),
        s = Math.sin(theta)
      const a = at[0] + (c * dx - s * dz) * j * 0.5,
        b = at[1] + (s * dx + c * dz) * j * 0.5
      if (clear(a, b) && onLand(a, b)) return [a, b] as XY
    }
  }
  return at
}
