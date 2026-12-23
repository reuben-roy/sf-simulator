import type {Picture} from './album'
export const printSize=768
const header='data:image/jpeg;base64,'
const limit=114688

// Accept only small JPEGs with the two aspect ratios produced by the camera.
// Each print must belong to an actual exposure in this branch of the journal.
export function smallPrint(url:unknown):url is string{
  if(typeof url!=='string'||url.length>limit||!url.startsWith(header))return false
  const raw=url.slice(header.length)
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(raw)||raw.length%4)return false
  let bytes:string
  try{bytes=atob(raw)}catch{return false}
  const u=(i:number)=>bytes.charCodeAt(i)
  const word=(i:number)=>u(i)*256+u(i+1)
  if(word(0)!==0xffd8||word(bytes.length-2)!==0xffd9)return false
  let ok=false
  for(let i=2;i<bytes.length-4;){
    if(u(i)!==255)return false
    const format=u(i+1),n=word(i+2)
    if(n<2||i+n+2>=bytes.length)return false
    if(format===0xda)return ok
    if(format===0xc0||format===0xc1||format===0xc2){
      if(ok||n<8||u(i+4)!==8)return false
      const h=word(i+5),w=word(i+7)
      if(Math.max(w,h)!==printSize||Math.min(w,h)!==printSize*2/3)return false
      ok=true
    }else if(format>=0xc0&&format<0xd0&&format!==0xc4)return false
    i+=n+2
  }
  return false
}

export function readPictures(value:unknown,steps:string[]):Picture[]|undefined{
  if(value===undefined)return
  if(!Array.isArray(value)||value.length>3)throw Error('Invalid album.')
  let previous=0
  return value.map(entry=>{
    const step=entry?.step
    if(!Number.isInteger(step)||step<=previous||typeof steps[step-1]!=='string'||!steps[step-1].startsWith('photo:')||!smallPrint(entry?.image))throw Error('Invalid print.')
    previous=step
    return {step,image:entry.image}
  })
}
export function earlierPictures(prints:Picture[]|undefined,index:number){
  const earlier=prints?.filter(p=>p.step<=index)
  return earlier?.length?earlier:undefined
}
