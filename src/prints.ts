import {frames} from './film'
import {bytes} from './pack'

let pack:Promise<Blob[]>|undefined
async function load(){
  const data=await bytes('geary-film.bin')
  const offsets=new DataView(data)
  if(offsets.getUint32(0,true)!==frames)throw Error('Wrong length of reel.')
  let pos=(frames+1)*4
  const reel=Array.from({length:frames},(_,i)=>{
    const size=offsets.getUint32((i+1)*4,true)
    if(size<16||pos+size>data.byteLength)throw Error('Missing film frame.')
    const image=new Blob([new Uint8Array(data,pos,size)],{type:'image/webp'})
    pos+=size
    return image
  })
  return reel
}
export async function print(frame:number){
  if(!pack)pack=load().catch(e=>{pack=undefined;throw e})
  return (await pack)[frame]
}
export type Viewer=ReturnType<typeof viewer>
export function viewer(map:import('three').Texture){
  const screen=map.image as HTMLCanvasElement
  const ctx=screen.getContext('2d')!
  const ready=new Map<number,ImageBitmap>()
  const loading=new Set<number>()
  let wanted=-1,closed=false
  function light(n:number){
    const image=ready.get(n)
    if(!image||closed||n!==wanted||n===film.showing)return
    ctx.drawImage(image,0,0)
    map.needsUpdate=true
    film.showing=n
    film.failed=false
  }
  async function prepare(n:number){
    if(n<0||n>=frames||closed||loading.has(n)||ready.has(n))return
    loading.add(n)
    try{
      const image=await createImageBitmap(await print(n))
      if(closed){image.close();return}
      ready.set(n,image)
      light(n)
      for(const [key,texture] of ready){
        if(ready.size<=10)break
        if(key<wanted-2||key>wanted+4){texture.close();ready.delete(key)}
      }
    }catch{if(n===wanted)film.failed=true}
    finally{loading.delete(n)}
  }
  const film={
    showing:-1, failed:false, running:false,
    set(n:number){
      if(closed)return
      if(wanted===n&&!film.failed)return
      wanted=n
      film.failed=false
      light(n)
      for(const offset of [0,1,2,3,-1])void prepare(n+offset)
    },
    close(){
      closed=true
      for(const texture of ready.values())texture.close()
      ready.clear()
    }
  }
  return film
}
