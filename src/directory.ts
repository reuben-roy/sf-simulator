import {bytes,inflate} from './pack'
import {type Road,type XY,streets,nearest,along,distance,contains} from './terrain'
import siteData from './local-sites.json'

// Coordinates are local metres, not the latitude/longitude used on the atlas.
// A parcel centroid and the place where a person can stand need not coincide.
export interface Listing{
  kind:'address'|'street'|'food'|'gas'
  label:string
  street:string
  area:string
  point:XY
  number?:number
  address?:string
  zip?:string
  code?:string
}
export type Category='food'|'gas'
const types:Record<string,string>={
  street:'st',avenue:'ave',av:'ave',boulevard:'blvd',road:'rd',drive:'dr',alley:'aly',
  court:'ct',lane:'ln',place:'pl',parkway:'pkwy',terrace:'ter',circle:'cir',square:'sq',
  north:'n',south:'s',east:'e',west:'w',highway:'hwy',
}
export function cleanName(text:string){
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.]/g,'')
    .replace(/&/g,' and ').replace(/[^a-z0-9½]+/g,' ').trim()
    .replace(/\b0+(\d+(?:st|rd|th|nd))\b/g,'$1')
    .replace(/\b[a-z]+\b/g,s=>types[s]??s)
}
const meter=3
const cell=(x:number,z:number)=>Math.floor(x/80)+Math.floor(z/80)*1024
const businesses=new Map<string,Listing>()
const names:{entry:Listing;name:string;address:string}[]=[]
const grid=new Map<number,Listing[]>()
for(const [code,kind,label,address,area,x,z] of siteData as [string,Category,string,string,string,number,number][]){
  const point:XY=[x/meter,z/meter]
  const street=address.replace(/^\d+\w?\s+/,'').replace(/\s+(?:#|Ste |Fl |Unit |Suite ).*$/i,'')
  const entry={kind,label,address,street,area,point,code}
  businesses.set(code,entry)
  names.push({entry,name:cleanName(label),address:cleanName(address)})
  const index=cell(...point)
  const group=grid.get(index)??[]
  group.push(entry)
  grid.set(index,group)
}
export const business=(code:string)=>businesses.get(code)
export function localSites(at:XY,radius:number,kind?:Category){
  const list:Listing[]=[]
  const [x,z]=at
  const r=Math.ceil(radius/80)
  const index=cell(x,z)
  if(r>15){
    for(const entry of businesses.values())if((!kind||entry.kind===kind)&&distance(at,entry.point)<=radius)list.push(entry)
    return list
  }
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const block=grid.get(index+i+j*1024)
    if(block)for(const entry of block)if((!kind||entry.kind===kind)&&distance(at,entry.point)<=radius)list.push(entry)
  }
  return list
}

interface Block {road:string;search:string;first:number;end:number;segments:Road[]}
const index=new Map<string,Block>()
const block=(road:string)=>{
  const search=cleanName(road)
  let b=index.get(search)
  if(!b)index.set(search,b={road,search,first:0,end:0,segments:[]})
  return b
}
let roadsReady=false
function roadIndex(){
  if(roadsReady)return
  for(const r of streets())block(r.name).segments.push(r)
  roadsReady=true
}
export function roadsNamed(name:string){
  roadIndex()
  return index.get(cleanName(name))?.segments
}
let data:DataView|undefined, areas:string[]=[],zips:string[]=[],suffixes:string[]=[]
let pending:Promise<void>|undefined
const width=9
// Addresses stay in a packed array. A sorted run per street makes exact
// lookups cheap. The spatial index is only needed for nearby door numbers.
let next:Int32Array
const heads=new Map<number,number>()
const pointAt=(i:number):XY=>[data!.getInt16(i*width+3,true)/meter,data!.getInt16(i*width+5,true)/meter]
const num=(i:number)=>data!.getUint16(i*width,true)
const hood=(i:number)=>areas[data!.getUint8(i*width+7)]
const numberSuffix=(i:number)=>suffixes[data!.getUint8(i*width+2)]
let rowStreet:Uint16Array,order:Block[]=[]
export function unpackAddresses(bytes:ArrayBuffer){
  roadIndex()
  const header=new DataView(bytes).getUint32(0,true)
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,header)))
  const rows=table[3] as [string,number][]
  const length=rows.reduce((n,row)=>row[1]+n,0)
  if(length*width+header+4!==bytes.byteLength)throw Error('Incomplete address book')
  ;[areas,zips,suffixes]=table
  data=new DataView(bytes,4+header)
  rowStreet=new Uint16Array(length)
  next=new Int32Array(length)
  order=[]
  heads.clear()
  let start=0
  for(const [name,count] of rows){
    const b=block(name)
    b.first=start
    b.end=start+count
    rowStreet.fill(order.length,start,b.end)
    order.push(b)
    start=b.end
  }
  for(let i=0;i<length;i++){
    const k=cell(...pointAt(i))
    next[i]=heads.get(k)??-1
    heads.set(k,i)
  }
}
export function loadAddresses(){
  if(data)return Promise.resolve()
  return pending??=bytes('addresses.bin').then(inflate).then(unpackAddresses).catch(e=>{pending=undefined;throw e})
}
export function addressCount(){return (data?.byteLength??0)/width}
function resolve(i:number):Listing{
  const street=order[rowStreet[i]].road
  const number=num(i)
  const label=number+numberSuffix(i)+' '+street
  return {kind:'address',label,address:label,number,street,area:hood(i),zip:zips[data!.getUint8(i*width+8)],point:pointAt(i)}
}
function closestIndex(p:XY,max:number){
  if(!data)return -1
  const base=cell(...p)
  let best=-1,d2=max*max
  const cells=Math.ceil(max/80)
  for(let j=-cells;j<=cells;j++)for(let i=-cells;i<=cells;i++){
    for(let n=heads.get(base+i+1024*j)??-1;n>=0;n=next[n]){
      const [x,z]=pointAt(n)
      const d=(x-p[0])**2+(z-p[1])**2
      if(d<d2){d2=d;best=n}
    }
  }
  return best
}
export function neighborhood(p:XY){
  const i=closestIndex(p,90)
  return i<0?'San Francisco':hood(i)
}
export function parcelNumber(x:number,z:number,outline:XY[],road:string){
  if(!data)return
  const b=index.get(cleanName(road))
  if(!b)return
  const base=cell(x,z)
  let best=-1,d2=20**2
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    for(let n=heads.get(base+i+1024*j)??-1;n>=0;n=next[n]){
      if(rowStreet[n]===undefined||order[rowStreet[n]]!==b)continue
      const [px,pz]=pointAt(n)
      const d=(px-x)**2+(pz-z)**2
      if(d<=d2&&contains(outline,px,pz)&&(best<0||d<d2||num(n)<num(best))){best=n;d2=d}
    }
  }
  if(best>=0)return num(best)
}

export function roadListing(b:Block,from:XY):Listing|undefined{
  if(!b.segments.length)return
  const n=nearest(...from,b.segments)
  const t=Math.max(Math.min(16,n.road.len*.5),Math.min(n.road.len-16,n.t))
  const point=along(n.road,t)
  return {kind:'street',label:b.road,street:b.road,area:neighborhood(point),point}
}
const normQuery=(raw:string)=>cleanName(raw.replace(/\s*,?\s*(?:\b(?:san francisco|sf)\b[ ,]*)?(?:\b(?:california|ca)\b[ ,]*)?\b941\d\d(?:-\d{4})?(?:\s+usa)?$/i,'')
  .replace(/[, ]+(?:san francisco|sf)(?:[, ]+(?:ca|california))?\s*$/i,''))
export function searchDirectory(raw:string,from:XY,limit=12,category?:Category){
  roadIndex()
  const q=normQuery(raw)
  const fuel=/^(?:gas|gas station|gas stations|petrol|fuel)(?: near me)?$/.test(q)
  const meals=/^(?:food|restaurant|restaurants|dinner|eat|lunch)(?: near me)?$/.test(q)
  if(category||fuel||meals){
    const kind=category??(fuel?'gas':'food')
    return names.filter(r=>r.entry.kind===kind&&(!q||fuel||meals||r.name.includes(q)||r.address.includes(q)))
      .map(v=>v.entry).sort((a,b)=>distance(a.point,from)-distance(b.point,from)).slice(0,limit)
  }
  if(!q)return []
  const numbered=/^(\d{1,5})([a-z½]?) (.+)$/.exec(q)
  const text=numbered?.[3]??q
  const wanted=numbered?Number(numbered[1]):-1
  const rank=(s:string)=>s===text?0:s.startsWith(text+' ')?1:s.startsWith(text)?2:s.includes(' '+text)?3:4
  const blocks=[...index.values()].filter(b=>b.search.includes(text))
    .sort((a,b)=>rank(a.search)-rank(b.search)||a.search.length-b.search.length)
  const exact:Listing[]=[],more:Listing[]=[]
  if(numbered){
    for(const b of blocks.slice(0,40)){
      let lo=b.first,hi=b.end
      while(lo<hi){
        const i=(lo+hi)>>1
        if(num(i)<wanted)lo=i+1
        else hi=i
      }
      const part=numbered[2].toUpperCase()
      for(let i=lo;i<b.end&&num(i)===wanted;i++){
        if(part&&numberSuffix(i)!==part)continue
        exact.push(resolve(i))
      }
      if(!exact.length&&rank(b.search)<3){
        for(let i=Math.max(b.first,lo-3);i<Math.min(b.end,lo+3);i++)more.push(resolve(i))
      }
      if(exact.length>=limit)break
    }
  }
  if(!numbered)for(const b of blocks.slice(0,limit)){
    const listing=roadListing(b,from)
    if(listing)(rank(b.search)<=1?exact:more).push(listing)
  }
  const sites=names.filter(r=>r.name.includes(q)||r.address.includes(q))
    .sort((a,b)=>Number(b.name===q)-Number(a.name===q)||Number(b.name.startsWith(q))-Number(a.name.startsWith(q))||
      distance(a.entry.point,from)-distance(b.entry.point,from)).map(v=>v.entry)
  // A street number with a public entrance should route to that entrance.
  // Retain the plain address as a choice for apartments over the store.
  const doors=numbered?sites.filter(e=>cleanName(e.address!)===q):[]
  return [...doors,...exact,...sites.filter(e=>!doors.includes(e)),...(numbered&&exact.length?[]:more)].slice(0,limit)
}

// Deep links should have the same semantics as the first search result,
 // but let people choose between multiple branches or tenants at one address.
export function destinationQuery(raw:string,from:XY){
  const entries=searchDirectory(raw,from)
  if(entries.length===1)return entries[0]
  const q=normQuery(raw)
  const doors=entries.filter(e=>e.code&&e.address&&cleanName(e.address)===q)
  if(doors.length)return doors.length===1?doors[0]:undefined
  const named=entries.filter(e=>cleanName(e.label)===q)
  if(named.length===1)return named[0]
}

// A save contains the sidewalk coordinate plus a short description of what
// the player sought. It can replay before the address file has been loaded.
function encode(s:string){return encodeURIComponent(s).replaceAll('~','%7E')}
export function pinSuffix(entry:Listing){
  if(entry.code)return '~b~'+entry.code
  return '~'+(entry.kind==='address'?'a':'r')+'~'+[entry.label,entry.area,entry.zip??''].map(encode).join('~')+
    '~'+Math.round(entry.point[0]*meter)+'~'+Math.round(entry.point[1]*meter)
}
export function pinListing(tags:string[]):Listing|undefined{
  const [type,a,b,c,x,z]=tags
  if(type==='b'&&tags.length===2)return businesses.get(a)
  if(!['a','r'].includes(type)||tags.length!==6||!a||!b||!/^\d{0,5}$/.test(c)||!(/^-?\d{1,5}$/.test(x)&&/^-?\d{1,5}$/.test(z)))return
  const point:XY=[Number(x)/meter,Number(z)/meter]
  if(Math.max(Math.abs(point[0]),Math.abs(point[1]))>11000)return
  const [label,area]=[a,b].map(decodeURIComponent)
  if(/[\x00-\x1f<>]/.test(label+area)||label.length>76||area.length>56)return
  const street=type==='a'?label.replace(/^\d+[A-Z½]? /,''):label
  const number=type==='a'?Number.parseInt(label):undefined
  if(type==='a'&&!Number.isSafeInteger(number))return
  return {kind:type==='a'?'address':'street',number,street,label,area,point,zip:c,address:type==='a'?label:undefined}
}
