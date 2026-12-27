import {isPierFront} from './pier-front'
import {pierWalk,pierRails} from './pier-walk'
import { publicStairs, stairways } from './public-stairs'
import type {districtClient} from './district-client'
import {districtMesh,outerBuilding} from './district-buffers'
import {StreetReflections} from './street-reflections'
import {freightHall,freightPiers} from './structures/freight-hall'
import {yard,plots,details,industrial} from './structures/yard'
import {skylineStructures} from './structures/landscape'
import {fixture,type StreetFixture} from './structures/catalog'
import type {Box} from './clearance'
import {signField,streetPost} from './street-signs'
import {patioXY,courtyardTrees} from './kiln-court'
import {commons} from './commons'
import {inCommons,type Lunch} from './bay-grid'
import {Pathways,backOfWalk} from './pathways'
import {hills} from './ridges'
import {civicPlaza} from './civic'
import {plazaTrees} from './mission-floor'
import {embarcadero} from './embarcadero'
import {paintCrosswalks,inCrossing} from './zebra'
import {aquaticPark} from './cove'
import {shoreDetails} from './shore'
import {marketStalls} from './market-stalls'
import {nearStall,stallBounds} from './food-fronts'
import {forecourts} from './fuel-pumps'
import {fuelAt,nearbyFixtures} from './fuel'
import {parkTree,plantStreet} from './plantings'
import {inPlaza,musicSquare} from './concourse'
import {trackwork} from './rails'
import {grass} from './grass'
import {gradedStrip,curb} from './asphalt'
import {streetCells,partition,type Cell} from './street-cells'
import { start as parkStart, panhandle, onTrail, paintingKit } from './panhandle'
import { placeDetails, meadow } from './vistas'
import * as T from 'three'
import { Batch, surface, type Parts } from './geometry'
import {
  ground,
  junction,
  nearAsphalt,
  along,
  seeded,
  park,
  distance,
  nearest,
  streets,
  type Road,
  type XY,
} from './terrain'
import {
  type Collider,
  footprint,
  collides,
  nearbyBuildings,
  modelBuilding,
  skyline,
} from './buildings'

import { tree, forest } from './trees'
import { Paving, casting, hydrant, utilityPole } from './paving'

const cement = [0xdddcd6, 0xe2e0d9, 0xdeddd9, 0xcfd0ce, 0xe1ddd6, 0xdad9d3]
import {parkingFor} from './lanes'
import {parkedModel,bodies} from './lineup'
export type {Parked} from './lanes'
export type Furniture = {
  p: XY
  type: 'seat' | 'paper' | 'coffee' | Lunch
  name: string
}
function localRoad(
  r: Road,
  x: number,
  z: number,
  p: Paving,
  solid: Batch,
  furniture: Furniture[],posts:Box[],parts?:Parts,
) {
  const { dx, dz, width: w, len } = r
  const tx = (x - r.a[0]) * dx + (z - r.a[1]) * dz
  const lo = Math.max(0, Math.floor(tx - 440)),
    hi = Math.min(len, Math.ceil(tx + 440))
  const rand = seeded(r.seed)
  const m = p.trim
  const pos = (t: number, o: number, h = 0) => surface(...along(r, t, o), h)
  const strip = (
    t1: number,
    t2: number,
    a: number,
    b: number,
    c: number,
    h: number,
  ) => {
    m.quad(pos(t1, a, h), pos(t2, a, h), pos(t2, b, h), pos(t1, b, h), c)
  }
  const near = nearest(x, z, [r]).dist < 144
  trackwork(r,solid,lo,hi,near)
  const before = junction(r.a) ? 7.2 : 0,
    after = len - (junction(r.b) ? 7.2 : 0)
  const piers = isPierFront(r)
  const surfaceColor = piers ? 0x767a7d : [0x858886, 0x858789, 0x838589, 0x828382][r.seed % 4]
  const step = near ? 2.25 : 8
  const phase = rand() * 25
  for (let t = lo; t < hi; t += step) {
    const end = Math.min(hi, t + step)
    const a = t === 0 ? -0.08 : t,
      b = end === len ? end + 0.08 : end
    gradedStrip(p.street,
      pos(a, -w, 0.06),
      pos(b, -w, 0.06),
      pos(b, w, 0.06),
      pos(a, w, 0.06),
      surfaceColor,
      (b - a) / 12,
      1,
      (a + phase) / 12,
      .06,
    )
    const start = Math.max(t, before),
      finish = Math.min(end, after)
    if (finish <= start) continue
    const detail = near && Math.abs(start - tx) < 140
    if (piers && near && Math.abs(start-tx)<215) pierRails(m,r,start,finish)
    if (r.major) {
      strip(start, finish, -0.17, -0.055, 0xe0b15c, 0.077)
      strip(start, finish, 0.055, 0.17, 0xe0b15c, 0.077)
      if (detail && Math.floor(t / step) % 3 === 0)
        for (const s of [-1, 1])
          strip(start, finish, 3.4 * s, 3.5 * s, 0xe4e2d4, 0.08)
    }
    for (const side of [-1, 1]) {
      const edge = w * side,
        far = edge + side * backOfWalk,
        fill = cement[Math.floor(rand() * 6)]
      const driveway=fuelAt(...along(r,(start+finish)/2,edge),.22)
      gradedStrip(p.walk,
        pos(start, edge, driveway?.126:.18),
        pos(finish, edge, driveway?.126:.18),
        pos(finish, far, 0.18),
        pos(start, far, 0.18),
        fill,
        (finish - start) / 9,
        side,
        start / 9,
        driveway?.126:.18, .18,
      )
      if (!detail) continue
      if(driveway){
        curb(m,pos(start,edge,.052),pos(finish,edge,.052),.052,.126,0xa5a198)
        continue
      }
      curb(m,pos(start,far,-.099),pos(finish,far,-.099),-.099,.18,0xa5a198)
      const red =
        (start < before + 4.2 && before !== 0) ||
        (start > after - 5.6 && after < len)
      strip(
        start,
        finish,
        edge,
        edge + side * 0.2,
        red ? 0xb74f3f : 0xc3c1b9,
        0.191,
      )
      curb(m,
        pos(start, edge, 0.04),
        pos(finish, edge, 0.04),
        0.04,0.19,
        red ? 0x9e493a : 0x9d9b93,
      )
      strip(
        start,
        finish,
        edge - side * 0.01,
        edge - side * 0.3,
        0x84837d,
        0.074,
      )
      strip(start, finish, edge, edge - side * 0.07, 0x555454, 0.076)
      if (Math.floor(start / step) % 3 === 0 && finish - start > 1.5) {
        const lane = side * (w - 2.5)
        strip(start, start + 0.09, lane, lane + 0.52 * side, 0xd1cec3, 0.083)
        strip(
          start - 0.34,
          start + 0.39,
          lane,
          lane + 0.08 * side,
          0xd1cec3,
          0.083,
        )
      }
    }
  }
  if (!near || len < 18) return
  function plaque(
    t: number,
    u: number,
    mx: number,
    my: number,
    h: number,
    symbol: number,
  ) {
    const a = t - mx / 2,
      b = t + mx / 2,
      c = u - my / 2,
      d = u + my / 2
    casting(p, pos(a, c, h), pos(b, c, h), pos(b, d, h), pos(a, d, h), symbol)
  }
  const plate = (
    t: number,
    off: number,
    base: number,
    w: number,
    h: number,
    k: number,
    alongStreet = false,
  ) => {
    const corner = (a: number, b: number) =>
      pos(
        t + (alongStreet ? 0 : a * w),
        off + (alongStreet ? a * w : 0),
        base + b * h,
      )
    casting(
      p,
      corner(-0.5, 0),
      corner(0.5, 0),
      corner(0.5, 1),
      corner(-0.5, 1),
      k,
    )
  }
  for (const t of [0, len]) {
    if (
      (t === 0 && !before) ||
      (t === len && after === len) ||
      Math.abs(t - tx) > 120
    )
      continue
    const s = t === 0 ? 1 : -1
    for (let j = -w + 0.4; j < w - 0.35; j += 0.91)
      strip(t + s * 7.0, t + s * 9.5, j, j + 0.43, 0xe0e0d7, 0.093)
    strip(t + s * 10.34, t + s * 10.68, 0, -w * s, 0xeae6d9, 0.096)
    for (const side of [-1, 1]) {
      plaque(t + s * 8.36, side * (w + 0.67), 1.54, 0.88, 0.21, 7)
    }
    if (Math.abs(t - tx) < 96) {
      const u = -(w + 0.48) * s,
        pole = t + s * 10.7
      plaque(t + s * 11.42, -(w - 0.34) * s, 0.89, 0.49, 0.091, 3)
      const hydrantAt=along(r,t+s*10.86,-u)
      if(!fuelAt(...hydrantAt,1.4)&&!nearAsphalt(...hydrantAt,.22)){
        posts.push({p:hydrantAt,angle:0,width:.148,length:.148,reason:'Hydrant'})
        const first=solid.count
        hydrant(solid, r, t + s * 10.86, -u)
        if(parts)solid.mark(fixture(posts.at(-1)!)!,parts,first)
      }
      if(fuelAt(...along(r,pole,u),1.4)||nearAsphalt(...along(r,pole,u),.2))continue
      posts.push(streetPost(along(r,pole,u),Math.atan2(s*dx,s*dz),r.major))
    }
  }
  const supports: number[] = []
  const poles:StreetFixture[]=[]
  const wireSide = r.seed % 2 || r.major ? -1 : 1
  if (len > 45 && r.name!=='The Embarcadero' && Math.hypot(x + 2410, z - 1708) > 75 && !meadow(x, z)) {
    const step = (len - 30) / Math.max(1, Math.round((len - 30) / 39))
    for (let t = 15; t < len - 14.99; t += step)
      if (Math.abs(tx - t) < 119) {
        const off = wireSide * (w + 0.46)
        const [a, b] = along(r, t, off)
        if (!fuelAt(a,b,1.35)&&!nearStall(a,b)&&!nearAsphalt(a,b,.24)&&Math.hypot(x - a, z - b) > 5.75){
          supports.push(t)
          posts.push({p:[a,b],angle:0,width:.16,length:.16,reason:'Utility pole'})
          if(parts)poles.push(fixture(posts.at(-1)!)!)
        }
      }
    supports.forEach((t,i)=>{
      const start=solid.count
      let wires=0
      utilityPole(solid,r,wireSide*(w+.46),t,supports[i+1]??t,parts?()=>{
        solid.mark(poles[i],parts,start);wires=solid.count
      }:undefined)
      if(parts&&poles[i+1])solid.mark({lines:[poles[i].site.id,poles[i+1].site.id]},parts,wires)
    })
  }
  for (const side of [-1, 1]) {
    const decal = seeded(r.seed + side * 7253)
    for (let t = 17 + decal() * 9; t < len - 13; t += 21 + decal() * 17) {
      const offset = decal()
      if (Math.abs(tx - t) > 89||fuelAt(...along(r,t,side*(w+.56)),.74)) continue
      plaque(t, side * (w + 1.27 + offset * 0.86), 0.81, 0.52, 0.206, 6)
      if (offset > 0.55)
        plaque(t + 5.8, side * (0.7 + offset * 0.55), 0.94, 0.94, 0.085, 2)
      if (offset > 0.65 && !nearAsphalt(...along(r,t,(w+.52)*side),.18)) {
        const u = (w + 0.52) * side
        solid.rod(pos(t, u, 0.15), pos(t, u, 2.61), 0.03, 0x56635d, 4)
        solid.box(...pos(t, u, 1.95), 0.45, 0.64, 0.04, 0xecebe4, dx, dz)
        plate(t, u + side * 0.029, 1.95, 0.45, 0.64, offset > 0.83 ? 1 : 5)
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let t = 14 + rand() * 8; t < len - 11; t += 13 + rand() * 10) {
      const off = side * (w + 0.66),
        [px, pz] = along(r, t, off),
        v = rand()
      const d = Math.hypot(px - x, pz - z)
      if (
        d > 138 || nearAsphalt(px,pz,.38) || inCrossing([px,pz]) ||fuelAt(px,pz,1.85)||nearStall(px,pz)||
        (side === wireSide && supports.some((n) => Math.abs(n - t) < 3.2)) ||
        d < 8.2 ||
        meadow(px, pz) ||
        Math.hypot(px + 2410, pz - 1708) < 61
      )
        continue
      const y = ground(px, pz) + 0.17
      if(v<.59)continue
      else if (v < 0.8) {
        posts.push({p:[px,pz],angle:0,width:.1,length:.1,reason:'Street light'})
        const first=solid.count
        const top = pos(t, off, 6.25)
        solid.rod([px, y, pz], top, 0.094, 0x495356, 6, 0.065)
        solid.rod(top, pos(t, off - side * 1.88, 6.43), 0.066, 0x545f60, 5)
        solid.box(
          ...pos(t, off - side * 2, 6.29),
          0.37,
          0.2,
          1.16,
          0x4d595b,
          dx,
          dz,
        )
        solid.box(
          ...pos(t, off - side * 2, 6.16),
          0.34,
          0.07,
          0.9,
          0xf3e7c2,
          dx,
          dz,
        )
        solid.lights.push(pos(t,off-side*2,6.11))
        if (v > 0.67) {
          solid.box(px, y + 1.92, pz, 0.49, 0.68, 0.07, 0xe8e9df, dx, dz)
          if(!parts)plate(t, off - side * 0.049, 2.09, 0.49, 0.68, 1)
        }
        if(parts)solid.mark(fixture(posts.at(-1)!)!,parts,first)
      } else if (d < 105) {
        const p: XY = [px, pz]
        if (v < 0.89) {
          posts.push({p,angle:Math.atan2(dx,dz),width:.31,length:.98,reason:'Bench'})
          furniture.push({ p, type: 'seat', name: 'Rest on the bench' })
          for (const k of [-0.77, 0.77])
            solid.box(
              ...pos(t + k, off, 0.16),
              0.1,
              0.51,
              0.49,
              0x364343,
              dx,
              dz,
            )
          for (const k of [-0.18, 0, 0.18])
            solid.box(
              ...pos(t, off + k, 0.65),
              2,
              0.075,
              0.16,
              0x926955,
              dx,
              dz,
            )
          for (const k of [0.89, 1.07])
            solid.box(
              ...pos(t, off - side * 0.25, k),
              2,
              0.14,
              0.09,
              0x956a51,
              dx,
              dz,
            )
        } else {
          posts.push({p,angle:Math.atan2(dx,dz),width:.255,length:.28,reason:'Newspaper box'})
          furniture.push({ p, type: 'paper', name: 'Read the local paper' })
          solid.box(px, y, pz, 0.5, 1.21, 0.46, 0x426c7b, dx, dz)
          solid.box(px, y + 0.52, pz, 0.51, 0.54, 0.48, 0xe3e2db, dx, dz)
          solid.box(px, y + 0.89, pz, 0.52, 0.085, 0.49, 0x2e4145, dx, dz)
        }
      }
    }
    if (r.major && len > 35 && r.name!=='The Embarcadero') {
      for (
        let t = Math.max(lo, Math.floor((tx - 133) / 9) * 9);
        t < Math.min(hi, tx + 133);
        t += 9
      ) {
        for (const lane of [1.5, 2.24])
          solid.rod(
            pos(t, lane * side, 6.14),
            pos(Math.min(t + 9, hi), lane * side, 6.14),
            0.018,
            0x313a3f,
            3,
          )
        if (t % 27 === 0)
          solid.rod(
            pos(t, 0, 6.14),
            pos(t, (w + 1) * side, 6.5),
            0.023,
            0x333e41,
            3,
          )
      }
    }
  }
}
export type Batches = { yardKit?:import('./simready').Props<'yard'>; paint: T.Material; windows: T.Material; signs?:()=>T.Material; roofs?:T.Material }
const vegetation = new Uint8Array(1201 * 1201)
function greenSpace(x: number, z: number) {
  const index = x / 16 + 600 + (z / 16 + 600) * 1201
  if (!vegetation[index]) vegetation[index] = park(x + 8, z + 8) ? 2 : 1
  return vegetation[index] === 2
}

let sectors:Cell[]|undefined
export function horizon(mat: T.Material) {
  const mesh=new T.Mesh(hills(),mat)
  sectors??=partition(mesh.geometry,0,0,32)
  const group=new T.Group()
  group.add(...streetCells(mesh,0,0,sectors))
  return group
}
// Fast travel drains this in one pass. While walking, keep the previous block
// visible and build the next one a small piece at a time.
export function* growDistrict(x: number, z: number, mat: Batches, parts?:Parts,
  client?:ReturnType<typeof districtClient>,area=new T.Group()) {
  const buildings = nearbyBuildings(x, z, 466)
  const job=!parts&&!mat.roofs&&client?client.start({
    x,z,
    outer:buildings.filter(b=>outerBuilding(b,Math.hypot(b[1]-x,b[2]-z))),
    sky:skyline.filter(b=>{
      const d=Math.hypot(b[1]-x,b[2]-z)
      return d>466&&d<7300
    }),
  }):undefined
  const houses: Collider[] = [],
    furniture: Furniture[] = []
  const paths=new Pathways()
  paths.signs.parts=parts
  const posts:Box[]=[]
  const parkTrunks:XY[]=[]
  const paving = new Paving(),
    solid = new Batch(),
    walls = new Batch()
  const x0 = Math.round(x / 32) * 32,
    z0 = Math.round(z / 32) * 32
  for (let i = x0 - 640; i < x0 + 640; i += 16) {
    if ((i - x0) % 80 === 0) yield
    for (let j = z0 - 640; j < z0 + 640; j += 16) {
      const inPark = greenSpace(i, j)
      const tone =
        i < -7930 && j > -1000
          ? 0xf1ddb8
          : Math.hypot(i - 185, j + 1040) < 90
            ? 0xbbb9b3
            : inPark
              ? 0xb2c290
              : 0xc8c8bd
      const n = Math.hypot(i - x, j - z) < 165 ? 4 : 16
      for (let a = i; a < i + 16; a += n)
        for (let b = j; b < j + 16; b += n) {
          paving.land.quad(
            surface(a, b, -0.08),
            surface(a + n, b, -0.08),
            surface(a + n, b + n, -0.08),
            surface(a, b + n, -0.08),
            tone,
            n / 7,
            n / 7,
            b / 7,
            a / 7,
          )
        }
      if (
        inPark &&
        !meadow(i, j) &&
        Math.hypot(i - x, j - z) < 245
      ) {
        const stem=parkTree(i,j)
        if(!stem)continue
        const {x:tx,z:tz,random}=stem
        if (
          Math.hypot(tx - parkStart[0], tz - parkStart[1]) > 32 &&
          !inCommons(tx,tz) && !inPlaza(tx,tz) && !onTrail(tx, tz)
        ) {
          parkTrunks.push([tx,tz])
          tree(solid, tx, tz, random, Math.hypot(i - x, j - z) < 78)
        }
      }
    }
  }
  yield
  panhandle(solid, x, z, furniture)
  if(Math.hypot(x-parkStart[0],z-parkStart[1])<96){
    const kit=new Batch()
    paintingKit(kit)
    const mesh=kit.mesh(mat.paint)
    mesh.name='paintbox'
    area.add(mesh)
  }
  placeDetails(solid, x, z)
  stairways(solid, posts, x, z)
  shoreDetails(solid,x,z)
  aquaticPark(solid,paving.walk,x,z)
  const board=commons(solid,paving,furniture,x,z)
  if(board)area.add(board.mesh(mat.signs?.()??mat.paint,false))
  paintCrosswalks(solid,x,z)
  embarcadero(solid,paving.walk,x,z)
  civicPlaza(solid,paving.walk,furniture,x,z)
  plazaTrees(solid,furniture,x,z)
  if(Math.abs(x-2780)<211&&Math.abs(z-1530)<211){
    const rand=seeded(148248)
    for(const [u,v,h,s]of courtyardTrees)tree(solid,...patioXY(u,v),rand,true,undefined,h,s)
  }
  musicSquare(solid,paving.walk,furniture,x,z)
  yield
  const around = streets().filter(
    (r) =>
      Math.abs(r.a[0] - x) < r.len + 404 &&
      Math.abs(r.a[1] - z) < r.len + 404 &&
      nearest(x, z, [r]).dist < 404,
  )
  yield
  const reflections=new StreetReflections(x,z)
  reflections.grade()
  for (let i = 0; i < around.length; i++) {
    if (i % 6 === 0) yield
    reflections.road(around[i])
    localRoad(around[i], x, z, paving, solid, furniture,posts,parts)
  }
  const roofs=mat.roofs?new Batch():undefined
  while(job?.pending)yield 'waiting'
  const buffers=job?.buffers
  if(parts){
    yard(x,z,solid,paving,parts)
    for(const b of plots)if(Math.hypot(b[1]-x,b[2]-z)<466)buildings.push(b)
  }
  yield
  for (let i = 0; i < buildings.length; i++) {
    if (i % 4 === 0) yield
    const b = buildings[i]
    reflections.add(b)
    if(buffers&&outerBuilding(b,Math.hypot(b[1]-x,b[2]-z)))continue
    const firstWall=walls.count,firstTrim=solid.count,firstRoof=roofs?.count??0
    if(parts)paths.signs.owner=b
    const course=!!parts&&plots.includes(b)
    const freight=course&&mat.yardKit&&freightPiers.get(b[2])
    if(freight&&mat.yardKit){
      const gables=freightHall(b,freight,solid,paths.signs,mat.yardKit)
      houses.push({x:b[1],z:b[2],r:Math.hypot(b[3],b[4])+.3,points:footprint(b),gables})
    }else if(course&&b[0]>38){
      industrial(b,solid,walls,!!mat.yardKit)
      houses.push({x:b[1],z:b[2],r:Math.hypot(b[3],b[4])+.3,points:footprint(b)})
    }else modelBuilding(b, walls, solid, Math.hypot(b[1] - x, b[2] - z), houses,paths,roofs)
    if(parts){
      if(course&&!freight&&b[0]<=38)details(solid,b)
      walls.mark(b,parts,firstWall)
      solid.mark(b,parts,firstTrim)
      roofs?.mark(b,parts,firstRoof)
    }
  }
  yield
  paths.signs.owner=undefined
  paths.lay(paving.walk)
  houses.push(...nearbyFixtures(x,z,170))
  forecourts(solid,paving,paths.signs,x,z)
  houses.push(...stallBounds(x,z,170))
  marketStalls(solid,paths,x,z)
  yield
  const trunks=plantStreet(solid,x,z,houses)
  trunks.push(...parkTrunks)
  for(const r of around)if(isPierFront(r))pierWalk(solid,r,x,z,posts,trunks,paths.signs,parts)
  for(const flight of publicStairs){
    if(distance(flight.a,[x,z])>flight.length+165)continue
    const random=seeded(flight.a[0]*329)
    for(const side of [-1,1]){
      for(let t=5+random()*3;t<flight.length-4;t+=6+random()*5){
        const p=flight.point(t,side*(flight.half+2.5+random()*2.5))
        const d=Math.hypot(p[0]-x,p[1]-z)
        if(d>160||nearAsphalt(...p,2)||collides(houses,...p)||trunks.some(q=>distance(p,q)<3.5))continue
        const rng=seeded(p[0]*817+p[1]*911)
        tree(solid,...p,rng,d<75,undefined,5+4*rng())
        trunks.push(p)
      }
    }
  }
  yield
  if(typeof document!=='undefined'&&typeof document.createElement==='function')paths.signs.install(area)
  yield
  const packing=buffers&&client?client.pack({x,z,vertices:solid.copyVertices()}):undefined
  yield
  paving.add(area, mat.paint)
  const signs=signField(posts,area,mat.paint)
  if(parts)for(const post of posts)if(post.reason==='Signpost')parts.set(fixture(post)!,[])
  yield
  const lawn=grass(x,z,around,mat.paint)
  if(lawn?.length)area.add(...lawn)
  yield
  for(const part of forest(solid,mat.paint))area.add(part)
  yield
  while(packing?.pending)yield 'waiting'
  const packed=packing?.buffers
  const street=packed?districtMesh(packed.street,mat.paint,true):solid.mesh(mat.paint)
  if(parts)area.add(street)
  else area.add(...streetCells(street,x,z,packed?.cells))
  yield
  const windows=walls.mesh(mat.windows)
  const outerWindows=buffers&&districtMesh(buffers.walls,mat.windows,true)
  reflections.install(windows.geometry,outerWindows?.geometry)
  area.add(windows)
  if(buffers&&outerWindows)area.add(districtMesh(buffers.solid,mat.paint,true),outerWindows)
  if(roofs&&mat.roofs)area.add(roofs.mesh(mat.roofs))
  yield
  if(parts){skylineStructures(area,parts,mat.paint);yield}
  if(buffers){
    area.add(districtMesh(buffers.far,mat.paint,false),districtMesh(buffers.windows,mat.windows,false))
  }else{
    const far = new Batch(), farWindows=new Batch()
    for (const b of skyline) {
      const d = Math.hypot(b[1] - x, b[2] - z)
      if (d > 466 && d < 7300){
        const firstWall=farWindows.count,firstTrim=far.count
        modelBuilding(b, farWindows, far, Infinity, houses)
        if(parts){farWindows.mark(b,parts,firstWall);far.mark(b,parts,firstTrim)}
      }
    }
    area.add(far.mesh(mat.paint, false),farWindows.mesh(mat.windows,false))
  }
  const parked=parkingFor([x,z],around).filter(slot=>{
    const {p,angle}=slot
    const size=bodies[parkedModel(slot)]
    const extent=Math.max(2.5,size.length*.5)
    const u=Math.sin(angle),v=Math.cos(angle)
    for(const a of [-extent,0,extent])for(const b of [-1.17,0,1.17])
      if(collides(houses,p[0]+a*u-b*v,p[1]+a*v+b*u))return false
    return true
  })
  const shops=paths.shops.filter(door=>!collides(houses,...door.p)&&!collides(houses,...door.sill))
  return { area, workerBuilt:!!packed, parts, houses, reflections, homes:walls.homes, parked, furniture, roads: around.length?around:[nearest(x,z).road], lights:solid.lights,stairs:paths.stairs,entrances:paths.entrances,shops,trunks,posts,signs }
}

export function neighborhood(x: number, z: number, mat: Batches, parts?:Parts) {
  const it = growDistrict(x, z, mat, parts)
  for (;;) {
    const state = it.next()
    if (state.done) return state.value
  }
}
