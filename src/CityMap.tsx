import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks'
import {
  BookOpen,
  BriefcaseBusiness,
  Church,
  Coffee,
  Croissant,
  Drum,
  Flag,
  Flower2,
  Guitar,
  Hammer,
  HardHat,
  Hotel,
  House,
  Landmark,
  LocateFixed,
  Minus,
  Mountain,
  Music,
  Plus,
  Sailboat,
  Scan,
  Ship,
  Store,
  TentTree,
  Trees,
  Utensils,
  Volleyball,
  Waves,
} from 'lucide-preact'
import {unproject,project as metres,onLand,streets} from './terrain'
import {paintClosures} from './structures/closure-map'
import type {Incidents} from './structures/city'
import {localSites,type Listing} from './directory'
import {mapStop} from './fast-travel'
import {siteIcon} from './FindAddress'
import { Avatar } from './Avatar'
import {shadeLand,rooftops,prepareTerrain,type RoofLayer} from './cartography'
import {drawMapBatches} from './map-batches'
import geography from './geography.json'
import { type Place, type Point, destinations, place, same, roadside } from './places'
import { route } from './routes'
import { type World, here, player, base as homeBase } from './world'

interface Props {
  incidents?:Incidents
  world: World
  selected: string | null
  onSelect: (key: string) => void
  position?: Place
  matches:Listing[]
  choose:(entry:Listing)=>void
  line?: Point[]
  drop: (point:Point)=>void
}
type View = { x: number; y: number; zoom: number }
type Box = { x: number; y: number; w: number; h: number }
type Marker=Pick<Place,'key'|'xy'|'name'|'listing'>&{approach?:string}
type Pin = {
  spot: Marker
  current: boolean
  selected: boolean
  size: number
  x: number
  y: number
  tip: Point
}
type Project = (p: number[]) => Point

const origin: View = { x: 0, y: 0, zoom: 1 }
const km: Project = ([lon, lat]) => [
  (lon + 122.44) * 87.9,
  (37.7605 - lat) * 111,
]
const limit = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))
const icons: Record<string, typeof House> = {
  grove: Store,
  mina: Utensils,
  hall: Church,
  mission: Drum,
  pier: Sailboat,
  park: Trees,
  courts: Volleyball,
  portola: BookOpen,
  night: Music,
  shore: Waves,
  cafe: Coffee,
  chinatown: Flower2,
  ferry: Ship,
  workshop: Hammer,
  square: Landmark,
  hill: Mountain,
  field: Flag,
  bread: Croissant,
  dock: Sailboat,
  hotel: Hotel,
  picnic: TentTree,
  avenue: Mountain,
  jazz: Guitar,
  room: House,
}
const districts: [string, number, number][] = [
  ['PRESIDIO', -122.466, 37.7986],
  ['SUNSET', -122.492, 37.7516],
  ['RICHMOND', -122.488, 37.7804],
  ['MISSION', -122.414, 37.7556],
  ['SOMA', -122.4015, 37.7807],
  ['BAYVIEW', -122.384, 37.7286],
  ['PACIFIC HEIGHTS', -122.44, 37.7926],
  ['EXCELSIOR', -122.427, 37.7204],
  ['NORTH BEACH', -122.409, 37.8017],
  ['CASTRO', -122.435, 37.7593],
  ['TWIN PEAKS', -122.4495, 37.7509],
  ['GOLDEN GATE PARK', -122.4876, 37.7698],
  ['POTRERO HILL', -122.3997, 37.7584],
  ['INGLESIDE', -122.4594, 37.7202],
  ['BERNAL HEIGHTS', -122.4138, 37.7401],
  ['LAKESHORE', -122.4884, 37.7298],
  ['MARINA', -122.436, 37.8015],
  ['HAIGHT-ASHBURY', -122.4466, 37.7707],
  ['PORTOLA', -122.4081, 37.7256],
  ['CHINATOWN', -122.4063, 37.7943],
  ['NOE VALLEY', -122.4328, 37.7492],
  ['DOGPATCH', -122.3885, 37.7565],
  ['HAYES VALLEY', -122.426, 37.7762],
  ['NOB HILL', -122.4158, 37.794],
  ['GLEN PARK', -122.434, 37.7348],
  ['MISSION BAY', -122.3916, 37.7705],
  ['TREASURE ISLAND', -122.37, 37.8251],
  ['VISITACION VALLEY', -122.4074, 37.715],
  ['CIVIC CENTER', -122.4178, 37.7792],
  ['JAPANTOWN', -122.43, 37.7858],
  ['FILLMORE', -122.4337, 37.78],
  ['PARKSIDE', -122.4841, 37.7426],
  ['HUNTERS POINT', -122.3744, 37.7266],
  ['OUTER MISSION', -122.45, 37.7159],
  ['FINANCIAL DISTRICT', -122.4011, 37.7944],
]
function trace(path: Path2D, coords: number[][], project: Project) {
  path.moveTo(...project(coords[0]))
  for (let i = 1; i < coords.length; i++) path.lineTo(...project(coords[i]))
  return path
}
function basePaths() {
  const polygons = (rings: number[][][]) => {
    const path = new Path2D()
    for (const ring of rings) trace(path, ring, km).closePath()
    return path
  }
  return {
    land: polygons(geography.land),
    green: polygons(geography.parks),
    water: polygons(geography.water),
  }
}
let baseMap:ReturnType<typeof basePaths>|undefined

// A long road can cross many cells. Cull against the segment bounds.
type Roads = { l:number; t:number; r:number; b:number; major?:Path2D; minor?:Path2D }
type StreetLabel={name:string;major:boolean;distance:number;x:number;y:number;angle:number}
let roads:Roads[]=[]
let labels:StreetLabel[]=[]
let roadWork:ReturnType<typeof buildRoads>|undefined

function* buildRoads(service:boolean) {
  const grid=new Map<number,Roads>()
  // Sort longest segments first within each road class. Five-metre
  // bands keep individual sorts short without changing tie order.
  const bands:StreetLabel[][]=[]
  function add(label:StreetLabel){
    const band=(label.major?0:128)+127-Math.min(127,Math.floor(label.distance*200))
    const group=bands[band]??=[]
    group.push(label)
  }
  let count=0
  for (const street of geography.streets) {
    if(++count%64===0)yield false
    const kind=street.major?'major':'minor'
    const ramp=street.name.includes('Ramp')
    let previous:Roads|undefined
    let end=km(street.points[0])
    for (let i = 1; i < street.points.length; i++) {
      const [x, y] = end
      end=km(street.points[i])
      const [tx, ty] = end
      const key=Math.floor((tx+x)/2)+Math.floor((ty+y)/2)*64
      let tile=grid.get(key)
      if(!tile){
        tile={l:x,r:x,t:y,b:y}
        grid.set(key,tile)
      }
      const ink=tile[kind]??=new Path2D()
      if(previous!==tile)ink.moveTo(x,y)
      ink.lineTo(tx,ty)
      previous=tile
      tile.l=Math.min(tile.l,x,tx)
      tile.r=Math.max(tile.r,x,tx)
      tile.t=Math.min(tile.t,y,ty)
      tile.b=Math.max(tile.b,y,ty)
      if(ramp)continue
      const distance = Math.hypot(tx - x, ty - y)
      if (distance < 0.035) continue
      add({
        name: street.name,
        major: street.major,
        distance,
        x: (x + tx) / 2,
        y: (y + ty) / 2,
        angle: Math.atan((ty - y) / (tx - x)),
      })
    }
  }
  roads=[...grid.values()]
  yield true
  if(service)for(const r of streets()){
    if(++count%1024===0)yield false
    if(!r.service)continue
    const [x,y]=km(unproject((r.a[0]+r.b[0])*.5,(r.a[1]+r.b[1])*.5))
    add({name:r.name,x,y,angle:Math.atan(r.dz/r.dx),distance:r.len/1000,major:false})
  }
  const sorted:StreetLabel[]=[]
  for(const band of bands)if(band){
    band.sort((a,b)=>b.distance-a.distance)
    sorted.push(...band)
    yield false
  }
  labels=sorted
}

function pathStroke(
  ctx: CanvasRenderingContext2D,
  p: Path2D,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(p)
}
function overlaps(a: Box, b: Box) {
  return (
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h
  )
}

function pinLayout(
  spots: Marker[],
  nearby: {item:Listing;d2:number}[],
  current: Place,
  selected: string | null,
  scale:number,
  project: Project,
  w: number,
  h: number,
) {
  const pins: Pin[] = []
  const narrow = w < 510 || h < 430
  const commerce:Point[]=[]
  const boxes: Box[] = [
    { x: w - 29, y: 94, w: 54, h: 185 },
    { x: w - 88, y: h - 10, w: 176, h: 24 },
    { x: 46, y: h - 16, w: 94, h: 30 },
  ]
  const featured=['field','ferry','hall','shore','mission','yard','mina','pier','hill','cafe','square','park']
  const show=(p:Marker)=>{
    if(p.listing||p.approach)return true
    if(p.key===current.key||p.key===selected||scale>=106)return true
    if(p.key===spots[1]?.key||p.key.startsWith('w')||p.key.startsWith('h')&&p.key[1]>='0'&&p.key[1]<='9')return true
    if(scale>68)return !['drumm','montgomery','grant','hyde','vanNess'].includes(p.key)
    const i=featured.indexOf(p.key)
    return i>=0&&i<(scale<25?6:scale<39?9:12)
  }
  const ordered = spots.filter(show).sort(
    (a, b) =>
      Number(b.key === current.key) - Number(a.key === current.key) ||
      Number(b.key === selected) - Number(a.key === selected),
  )
  for(let i=0;i<ordered.length+nearby.length;i++){
    const spot=ordered[i]??marker(nearby[i-ordered.length].item,'nearby:')
    const active = spot.key === current.key
    const chosen = spot.key === selected
    const ambient=spot.key.startsWith('nearby:')
    const size = active ? narrow?37:44 : chosen ? 34 : ambient?narrow?24:26:narrow ? 29 : 31
    const tip = project(spot.xy)
    const [tx, ty] = tip
    if (tx < 0 || tx > w || ty < 0 || ty > h) continue
    const half = size / 2 + 4
    const fit = (x: number, y: number) => ({
      x: limit(x, half, w - half),
      y: limit(y, half, h - half),
      w: size + 3,
      h: size + 3,
    })
    let best = fit(tx, ty)
    // Nearby venues keep a leader to their real coordinate when their buttons overlap.
    if(active){best.x=tx;best.y=ty}
    if(ambient&&commerce.some(([x,y])=>Math.hypot(x-tx,y-ty)<limit(Math.min(w,h)*.137,53,112)))continue
    if(ambient&&boxes.some(b=>Math.hypot(b.x-tx,b.y-ty)<(b.w+size)*.5+18))continue
    if (!active&&boxes.some((b) => overlaps(b, best))) {
      search: for (let r = 8; r <= 112; r += 4) {
        for (let i = 0; i < 24; i++) {
          const angle = (i / 12) * Math.PI
          const candidate = fit(
            tx + Math.cos(angle) * r,
            ty - Math.sin(angle) * r,
          )
          if (!boxes.some((b) => overlaps(b, candidate))) {
            best = candidate
            break search
          }
        }
      }
    }
    if(!active&&!chosen&&Math.hypot(best.x-tx,best.y-ty)>(spot.listing?55:scale<60?25:47))continue
    pins.push({
      spot,
      current: active,
      selected: chosen,
      size,
      x: best.x,
      y: best.y,
      tip,
    })
    boxes.push(best)
    if(ambient){commerce.push(tip);if(commerce.length>=limit(Math.floor(w*h/39500),6,24))break}
  }
  return { pins, boxes }
}

function paint(
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  view: View,
  scale: number,
  project: Project,
  path: Point[],
  layout: ReturnType<typeof pinLayout>,
  terrain:RoofLayer|undefined,
  incidents?:Incidents,
) {
  // Cap the backing store independently of CSS size on high-DPI displays.
  const pr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3600000/(w*h)), 4096/Math.max(w,h))
  const cw = Math.round(w * pr),
    ch = Math.round(h * pr)
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw
    canvas.height = ch
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const paths = (baseMap ??= basePaths())
  ctx.setTransform(pr, 0, 0, pr, 0, 0)
  const ocean=ctx.createLinearGradient(0,0,w,h)
  ocean.addColorStop(0,'#84b9bf')
  ocean.addColorStop(.5,'#a6cfd0')
  ocean.addColorStop(1,'#80b9c5')
  ctx.fillStyle=ocean
  ctx.fillRect(0, 0, w, h)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.save()
  ctx.translate(w / 2 - view.x * scale, h / 2 - view.y * scale)
  ctx.scale(scale, scale)
  pathStroke(ctx,paths.land,'#e8f8e95c',12/scale)
  pathStroke(ctx,paths.land,'#e8f8e9a1',5/scale)
  ctx.fillStyle = '#e5dfcf'
  ctx.fill(paths.land)
  pathStroke(ctx, paths.land, '#a9b1ab', 1 / scale)
  ctx.fillStyle = '#a6bea1'
  ctx.fill(paths.green)
  shadeLand(ctx,paths.land)
  if(terrain)rooftops(ctx,terrain)
  ctx.fillStyle = '#87bec1'
  ctx.fill(paths.water)
  const road = limit(scale / 56, 0.72, 6)+Math.max(0,scale-450)*.011
  const dx=(w/2+road+2)/scale,dy=(h/2+road+2)/scale
  const visible=roads.filter(t=>t.l<=view.x+dx&&t.r>=view.x-dx&&t.t<=view.y+dy&&t.b>=view.y-dy)
  const streets=(kind:'minor'|'major',color:string,width:number)=>{
    ctx.strokeStyle=color
    ctx.lineWidth=width/scale
    for(const tile of visible){
      const ink=tile[kind]
      if(ink)ctx.stroke(ink)
    }
  }
  streets('minor',scale<60?'rgba(255,254,248,.62)':'rgba(255,254,248,.9)',road*.78)
  streets('major','#bcb6a5',road*1.65+.95)
  streets('major','#fff7dc',road*1.65)
  ctx.restore()
  if(incidents){
    ctx.save()
    ctx.translate(...project(unproject(0,0)))
    ctx.scale(scale/1000,scale/1000)
    paintClosures(ctx,incidents,scale/1000)
    ctx.restore()
  }
  const south = project([-122.44, 37.70815])[1]
  if (south < h) {
    ctx.fillStyle = '#dcdad4'
    ctx.fillRect(0, south, w, h - south)
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(0, south)
    ctx.lineTo(w, south)
    ctx.strokeStyle = '#777f7e'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.setLineDash([])
  }
  const reserved = [...layout.boxes]
  for (let i = 1; i < path.length; i++) {
    const [x, y] = project(path[i - 1]),
      [x2, y2] = project(path[i])
    reserved.push({
      x: (x + x2) / 2,
      y: (y + y2) / 2,
      w: Math.abs(x2 - x) + 6,
      h: Math.abs(y2 - y) + 6,
    })
  }
  const widths=new Map<string,number>()
  const caption = (
    name: string,
    x: number,
    y: number,
    size: number,
    angle = 0,
    tone = 'district',
  ) => {
    if (x < 0 || x > w || y < 0 || y > h) return false
    const street = tone === 'street'
    ctx.font = street
      ? '550 ' + size + 'px "DM Sans Variable", system-ui'
      : '700 ' + size + 'px "DM Sans Variable", system-ui'
    ctx.letterSpacing = street ? '0px' : '1.1px'
    let width=street?widths.get(name):undefined
    if(width===undefined){
      width=ctx.measureText(name).width+(street?13:3)
      if(street)widths.set(name,width)
    }
    const box = {
      x,
      y,
      w:
        Math.abs(Math.cos(angle)) * width +
        Math.abs(Math.sin(angle)) * size +
        (street ? 12 : 4),
      h:
        Math.abs(Math.sin(angle)) * width +
        Math.abs(Math.cos(angle)) * size +
        (street ? 12 : 4),
    }
    if (
      x < box.w / 2 ||
      y < box.h / 2 ||
      w - x < box.w / 2 ||
      h - y < box.h / 2 ||
      reserved.some((b) => overlaps(b, box))
    )
      return false
    reserved.push(box)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = street ? 3 : 3.5
    ctx.strokeStyle =
      tone === 'sea' ? '#aad0d2' : street ? '#f5f3ee' : 'rgba(242,237,221,.86)'
    ctx.strokeText(name, 0, 0)
    ctx.fillStyle = tone === 'sea' ? '#245d6c' : street ? '#65543d' : '#31433d'
    ctx.fillText(name, 0, 0)
    ctx.restore()
    return true
  }
  const size = limit(8.25 + scale / 24, 9.25, 15)
  if(incidents&&scale>=195)caption('BREAKWATER YARD',...project(unproject(3752,2604)),size)
  for (const [name, lon, lat] of districts) {
    const [x, y] = project([lon, lat])
    const shift = Math.min(scale * 0.36, 24)
    if (!caption(name, x, y, size) && !caption(name, x, y + shift, size))
      caption(name, x, y - shift, size)
  }
  caption('SAN MATEO COUNTY', w / 2, south + 21, 10)
  caption(
    'PACIFIC OCEAN',
    ...project([-122.5195, 37.767]),
    11,
    -Math.PI / 2,
    'sea',
  )
  caption(
    'SAN FRANCISCO BAY',
    ...project([-122.3605, 37.767]),
    11,
    -Math.PI / 2,
    'sea',
  )
  if (scale >= 65) {
    const used = new Set<string>()
    for (const label of labels) {
      if (!label.major && scale < 195) break
      if(label.distance*scale<8||Math.abs(label.x-view.x)>dx||Math.abs(label.y-view.y)>dy||used.has(label.name))continue
      const x = w / 2 + (label.x - view.x) * scale,
        y = h / 2 + (label.y - view.y) * scale
      if (caption(label.name, x, y, 11, label.angle, 'street'))
        used.add(label.name)
    }
  }
  if (path.length > 1) {
    const line = trace(new Path2D(), path, project)
    pathStroke(ctx,line,'#4e262a66',8.5)
    pathStroke(ctx, line, '#fff6e9', 7)
    pathStroke(ctx, line, '#bd4626', 4.5)
  }
  for (const { tip, x, y, size } of layout.pins) {
    if (Math.hypot(x - tip[0], y - tip[1]) < size / 2 + 2) continue
    const connector = new Path2D()
    connector.moveTo(...tip)
    connector.lineTo(x, y)
    pathStroke(ctx, connector, '#f9f6ef', 3)
    pathStroke(ctx, connector, '#414c50', 1.4)
    ctx.fillStyle = '#414c50'
    ctx.beginPath()
    ctx.arc(...tip, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

const styles = `
.sfmap { position: absolute; inset: 0; overflow: hidden; isolation:isolate; background:#b6ccd2; font: 12px 'DM Sans Variable',system-ui,sans-serif; color:#232e32; user-select:none; }
.sfmap canvas { position:absolute; inset:0; width:100%; height:100%; cursor:grab; touch-action:none; }
.sfmap canvas:active { cursor:grabbing }
.sfmap button { color:#232e32; background:#fbfaf6; box-shadow:0 1px 4px #23313738; border:1px solid #414c5136; display:grid; place-items:center; padding:0; cursor:pointer; min-width:0; min-height:0; }
.sfmap .sfpin { touch-action:none; position:absolute; transform:translate(-50%,-50%); border-radius:50%; }
.sfmap .sfpin[data-kind=food],.sfmap .sfpin[data-kind=gas],.sfmap .sfpin[data-kind=street],.sfmap .sfpin[data-kind=address] { background:#a54822; color:#fffdf8; border:1.5px solid #fffaf2; }
.sfmap .sfpin[data-kind=gas] {background:#305d7c}
.sfmap .sfpin[data-kind=incident] {background:#802f19;color:#ffe3ad;border:2px solid #fff8e8;box-shadow:0 1px 5px #65332060}
.sfmap .sfpin:is([data-kind=street],[data-kind=address]) {background:#24615a}
.sfmap .sfpin[data-person] { z-index:2; background:#bc482e; border:none; box-shadow:0 0 0 2px #fff9f0,0 2px 6px #192a3055 }
.sfmap .sfpin[data-person] .face {border:none;border-radius:50%;display:block}
.sfmap .sfpin[aria-pressed=true]:not([data-person]) { color:white; z-index:1; background:#bc482e; box-shadow:0 0 0 2px #fff9f0,0 2px 6px #192a3050; border:0; }
.sfmap .sfpin:is(:hover,:focus-visible) {z-index:4; outline:2px solid #bc482e; outline-offset:1px; }
.sfmap .sfpin .sftip {display:none;pointer-events:none; position:absolute; bottom:calc(100% + 8px); left:50%; transform:translateX(-50%); font:600 12px/1.3 'DM Sans Variable',system-ui,sans-serif; background:#232e32; color:#fff; white-space:nowrap; padding:5px 8px; border-radius:5px; }
.sfmap .sfpin:is(:hover,:focus-visible) .sftip {display:block}
.sfmap .sfpin[data-low] .sftip {bottom:auto;top:calc(100% + 8px)}
.sfmap .sfpin[data-left] .sftip {left:-2px;transform:none}
.sfmap .sfpin[data-right] .sftip {left:auto;right:-2px;transform:none}
.sfmap .sftools { position:absolute; display:grid; gap:4px; right:10px; top:10px; z-index:3; }
.sfmap .sftools button { width:36px; height:36px; border-radius:8px; }
.sfmap .sftools button:hover:not(:disabled){ background:#fff; color:#bc482e; }
.sfmap .sftools button:disabled{ color:#727d80; opacity:.78; cursor:default; }
.sfmap .sfcredit { position:absolute; right:0; bottom:0; font-size:10px; color:#344346; background:#fffdf5db; padding:2px 6px; text-decoration:underline; }
.sfmap .sfscale { position:absolute; bottom:9px; left:12px; pointer-events:none; text-align:center; border:solid #3a4243; border-width:0 1px 2px; font-size:10px; font-weight:700; line-height:13px; background:#fffdf5ad; white-space:nowrap; }
.sfmap canvas:focus-visible{outline:3px solid #232e32;outline-offset:-3px}
`

function marker(entry:Listing,prefix:string):Marker{
  return {key:prefix+(entry.code??entry.label),xy:unproject(...entry.point),name:entry.label,listing:entry}
}

export default function CityMap({ world, incidents, selected, onSelect,position,line,drop,matches,choose }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const { w, h } = size
  const base = Math.max(1, Math.min((w - 32) / 13.6, (h - 42) / 11.7))
  const maxZoom=Math.max(15,3600/base)
  const current = position??here(world)
  const target = selected ? (position?mapStop(place(selected)):place(selected)) : null
  const spots=useMemo(()=>{
    const options = destinations(world.lead)
    const home=homeBase(world)
    if(world.lead===18&&home.key!==options[0].key)options.unshift(home)
    else options[0]=home
    if(position)for(let i=0;i<options.length;i++)options[i]=mapStop(options[i])
    if (target) options.unshift(target)
    options.unshift(current)
    return options.filter(
      (spot, i) => options.findIndex((p) => same(p.xy, spot.xy)) === i,
    )
  },[current, target, world, position])
  const selectedPin =
    target && same(current.xy, target.xy) ? current.key : selected
  const path = useMemo(
    () =>
      target && !same(current.xy, target.xy)
        ? line??route(current.xy, target.xy).points
        : [],
    [current,target,line],
  )
  const searching=matches.length>0&&!target
  // Fit the incoming scene before its first paint. A later resize, search
  // or route gets a new frame. Ordinary renders keep the user’s pan.
  const frame=useMemo<View>(()=>{
    if (!w || !h) return origin
    if (!path.length&&!searching) {
      const [x,y]=km(current.xy)
      const affected=incidents?.nearest(metres(current.xy),125)
      const close=affected?limit(Math.min(w,h)/430,.59,1.55):0
      return {x,y,zoom:Math.min(maxZoom,Math.max(3.6,295/base,1000*close/base))}
    }
    const coords = searching ? [km(current.xy),...matches.map(m=>km(unproject(...m.point)))] : path.map(km)
    const xs = coords.map((c) => c[0]),
      ys = coords.map((c) => c[1])
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys)
    const zoom = limit(
      Math.min((w - 120) / (r - l || 0.01), (h - 95) / (b - t || 0.01)) / base,
      1,
      Math.min(maxZoom,(searching?2000:1600)/base),
    )
    return { x: (l + r) / 2, y: (t + b) / 2, zoom }
  }, [path, w, h, matches, searching, incidents])

  const [camera,setCamera]=useState<{frame:View;view:View}>()
  const view=camera?.frame===frame?camera.view:frame
  function setView(next:View|((old:View)=>View)){
    setCamera(last=>({frame,view:typeof next==='function'?next(last?.frame===frame?last.view:frame):next}))
  }
  const scale = base * view.zoom
  const project: Project = (p) => {
    const [x, y] = km(p)
    return [w / 2 + (x - view.x) * scale, h / 2 + (y - view.y) * scale]
  }
  const pins:Marker[]=[...spots]
  const nearby:{item:Listing;d2:number}[]=[]
  if(incidents&&!searching&&w&&h){
    const visible:Point[]=[]
    for(const call of incidents.dispatch){
      const xy=unproject(...call.at),[x,y]=project(xy)
      if(x<0||y<0||x>w||y>h||visible.some(([u,v])=>Math.hypot(u-x,v-y)<52))continue
      const at=incidents.approach(call)
      if(!onLand(...at))continue
      visible.push([x,y])
      pins.push({key:'incident:'+call.id,name:'Damage · '+call.street,xy,approach:roadside(at)})
      if(visible.length===12)break
    }
  }
  if(searching){
    pins.splice(1,pins.length,...matches.map(r=>marker(r,'result:')))
  }else if(!target&&scale>=192&&w*h>0){
    const center=metres([-122.44+view.x/87.9,37.7605-view.y/111])
    const metersPerPixel=1000/scale
    for(const item of localSites(center,Math.hypot(w,h)*.5*metersPerPixel)){
      const dx=item.point[0]-center[0],dz=item.point[1]-center[1]
      if(Math.abs(dx)*2>w*metersPerPixel||Math.abs(dz)*2>h*metersPerPixel)continue
      nearby.push({item,d2:dx*dx+dz*dz})
    }
    // Only visible venues compete for pin space. Sort by fuel first,
    // then proximity, without recalculating distances during sorting.
    nearby.sort((a,b)=>Number(b.item.kind==='gas')-Number(a.item.kind==='gas')||a.d2-b.d2)
  }
  const layout = pinLayout(pins, nearby, current, selectedPin, scale, project, w, h)
  const state=useRef({view,scale,drop})
  state.current={view,scale,drop}
  const mile = 1.609344 * scale
  const units = [2, 1, 0.5, 0.25, 0.1, 0.05,0.02].find((n) => n * mile < 78) ?? 0.01

  useLayoutEffect(() => {
    const node = canvas.current!
    const measure = () => {
      const w=node.clientWidth,h=node.clientHeight
      setSize(old=>old.w===w&&old.h===h?old:{w,h})
    }
    const resize = new ResizeObserver(measure)
    measure()
    resize.observe(node)
    return () => resize.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!w || !h) return
    let terrain:RoofLayer|undefined
    function* prepare(){
      yield* (roadWork??=buildRoads(!!incidents))
      terrain=yield* prepareTerrain(scale,view.x,view.y,w,h)
    }
    const node=canvas.current!
    return drawMapBatches(prepare(),done=>{
      paint(node, w, h, view, scale, project, path, layout, terrain, incidents)
      node.setAttribute('aria-busy',String(!done))
    })
  }, [incidents,view, w, h, selected, current, world.lead, player(world).hasRoom,matches])

  function shifted(old:View, factor:number, from:Point, to:Point){
    const zoom=limit(old.zoom*factor,1,maxZoom)
    return {
      x:limit(old.x+(from[0]/old.zoom-to[0]/zoom)/base,-7.5,9.4),
      y:limit(old.y+(from[1]/old.zoom-to[1]/zoom)/base,-9.3,7.15),
      zoom,
    }
  }
  function move(factor:number,from:Point=[0,0],to:Point=from){
    setView(old=>shifted(old,factor,from,to))
  }
  useLayoutEffect(() => {
    const node = canvas.current!
    const surface=node.parentElement!
    // Touch and trackpad events may arrive faster than the display. Keep
    // every delta, but only lay out pins and paint once per animation frame.
    let pending:View|undefined,request=0
    function schedule(factor:number,from:Point,to:Point=from){
      pending=shifted(pending??state.current.view,factor,from,to)
      if(!request)request=requestAnimationFrame(()=>{
        request=0
        if(pending)setView(pending)
        pending=undefined
      })
    }
    const touches = new Map<number, Point>()
    const relative = (e: MouseEvent): Point => {
      const rect = node.getBoundingClientRect()
      return [
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2,
      ]
    }
    const gesture = () => {
      const [a, b] = touches.values()
      const center: Point = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a
      const span = b ? Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) : 1
      return { center, span }
    }
    let first:Point|undefined
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      const pin=(e.target as Element).closest('.sfpin')
      if(e.target!==node&&!pin)return
      const point=relative(e)
      touches.set(e.pointerId, point)
      first=touches.size===1?point:undefined
      // Preserve a normal button click for a tap. A drag or second finger
      // transfers capture to the map so the pin won't open on release.
      if(first&&pin)pin.setPointerCapture(e.pointerId)
      else for(const id of touches.keys())node.setPointerCapture(id)
    }
    const drag = (e: PointerEvent) => {
      if (!touches.has(e.pointerId)) return
      const next=relative(e)
      if(first&&Math.hypot(next[0]-first[0],next[1]-first[1])<=5)return
      if(first&&!node.hasPointerCapture(e.pointerId))node.setPointerCapture(e.pointerId)
      first=undefined
      const before = gesture()
      touches.set(e.pointerId,next)
      const after = gesture()
      schedule(after.span / before.span, before.center, after.center)
    }
    const up = (e: PointerEvent) => {
      if(e.type==='pointerup'&&e.target===node&&first&&touches.has(e.pointerId)){
        const [a,b]=relative(e)
        if(Math.hypot(a-first[0],b-first[1])<=5){
          const {scale,view,drop}=state.current
          drop([-122.44+(view.x+a/scale)/87.9,37.7605-(view.y+b/scale)/111])
        }
      }
      first=undefined
      touches.delete(e.pointerId)
    }
    const wheel = (e: WheelEvent) => {
      if (e.metaKey) return
      e.preventDefault()
      schedule(
        Math.exp(-limit(e.deltaY * (e.deltaMode ? 16 : 1), -180, 180) / (e.ctrlKey?122:400)),
        relative(e),
      )
    }
    surface.addEventListener('pointerdown', down)
    surface.addEventListener('pointermove', drag)
    surface.addEventListener('pointerup',up)
    node.addEventListener('lostpointercapture', up)
    surface.addEventListener('pointercancel', up)
    surface.addEventListener('wheel', wheel, { passive: false })
    return () => {
      cancelAnimationFrame(request)
      surface.removeEventListener('pointerdown', down)
      surface.removeEventListener('pointermove', drag)
      surface.removeEventListener('pointerup',up)
      node.removeEventListener('lostpointercapture', up)
      surface.removeEventListener('pointercancel', up)
      surface.removeEventListener('wheel', wheel)
    }
  }, [base,frame])

  function locate() {
    const [x, y] = km(current.xy)
    setView({ x, y, zoom: Math.min(maxZoom,Math.max(5,620/base,view.zoom)) })
  }
  return (
    <section class="sfmap" aria-label="San Francisco destinations">
      <style>{styles}</style>
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="City map. Arrow keys pan, plus and minus zoom, Home fits the city."
        onKeyDown={(e) => {
          const delta: Record<string, Point> = {
            ArrowRight: [-65, 0],
            ArrowLeft: [65, 0],
            ArrowDown: [0, -65],
            ArrowUp: [0, 65],
          }
          if (delta[e.key]) move(1, [0, 0], delta[e.key])
          else if (e.key === '+' || e.key === '=') move(1.5)
          else if (e.key === '-') move(1 / 1.5)
          else if (e.key === 'Home') setView(origin)
          else return
          e.preventDefault()
        }}
      />
      {layout.pins.map((pin) => {
        const { spot, size, x, y } = pin
        const Icon = spot.approach ? HardHat :
          (spot.listing&&siteIcon(spot.listing))??icons[spot.key] ??
          (spot.key.startsWith('street~')?Flag:spot.key.startsWith('w') ? BriefcaseBusiness : House)
        return (
          <button
            key={spot.key}
            type="button"
            class="sfpin"
            aria-label={pin.current?'You · '+spot.name:spot.name}
            data-place={spot.key}
            data-kind={spot.approach?'incident':spot.listing?.kind}
            data-longitude={spot.xy[0]}
            data-latitude={spot.xy[1]}
            title={spot.name}
            data-person={pin.current ? 'here' : undefined}
            aria-current={pin.current ? 'location' : undefined}
            data-low={y < 57 ? '' : undefined}
            data-left={x < 95 ? '' : undefined}
            data-right={x > w - 95 ? '' : undefined}
            aria-pressed={pin.selected}
            onClick={() => spot.listing&&!pin.current?choose(spot.listing):onSelect(spot.approach??spot.key)}
            style={{ left: x, top: y, width: size, height: size }}
          >
            {pin.current ? (
              <Avatar id={world.lead} size={size-6} />
            ) : (
              <Icon aria-hidden size={size * 0.55} strokeWidth={2.1} />
            )}
            <span class="sftip">{spot.name}</span>
          </button>
        )
      })}
      <div class="sftools">
        <button
          type="button"
          title="Zoom in"
          aria-label="Zoom in"
          disabled={view.zoom >= maxZoom}
          onClick={() => move(1.5)}
        >
          <Plus size={19} />
        </button>
        <button
          type="button"
          title="Zoom out"
          aria-label="Zoom out"
          disabled={view.zoom <= 1}
          onClick={() => move(1 / 1.5)}
        >
          <Minus size={19} />
        </button>
        <button
          type="button"
          title="Find my location"
          aria-label="Find my location"
          onClick={locate}
        >
          <LocateFixed size={18} />
        </button>
        <button
          type="button"
          title="Fit city"
          aria-label="Fit city"
          onClick={() => setView(origin)}
        >
          <Scan size={18} />
        </button>
      </div>
      <span class="sfscale" style={{ width: units * mile }}>
        {units} mi
      </span>
      <a
        class="sfcredit"
        href="https://data.sf.gov/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Map data · City and County of SF
      </a>
    </section>
  )
}
