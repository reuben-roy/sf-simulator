import {Box2,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,SRGBColorSpace,
  Texture,Vector2,type WebGLRenderer} from 'three'
import {bytes,textureFromBytes} from './pack'

type Sheet={pixels:Uint8Array,width:number,height:number}
type Pair=[Sheet,Sheet]|[Texture,Texture]

// WebKit can decode a large WebP on the caller's thread. Both atlases are
// opaque sRGB, so Canvas readback preserves the decoded channel values.
const decoder=`
onmessage=async({data})=>{
  try{
    const maps=[]
    for(const source of data){
      const bitmap=source instanceof ImageBitmap?source:await createImageBitmap(source,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
      const {width,height}=bitmap
      const ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
      ctx.drawImage(bitmap,0,0)
      bitmap.close()
      const pixels=new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer)
      maps.push({pixels,width,height})
    }
    postMessage(maps,maps.map(m=>m.pixels.buffer))
  }catch{postMessage(null)}
}
`

// On an opaque file origin WebKit can't reopen WebP blobs in workers.
// Decode in the document and transfer the finished bitmaps instead.
async function localBitmap(file:Blob){
  const url=URL.createObjectURL(file)
  try{
    const image=new Image()
    image.decoding='async'
    image.src=url
    await image.decode()
    return await createImageBitmap(image,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
  }finally{URL.revokeObjectURL(url)}
}

async function decode(files:ArrayBuffer[]):Promise<[Sheet,Sheet]>{
  const blobs=files.map(data=>new Blob([data],{type:'image/webp'}))
  const bitmaps=location.protocol==='file:'&&navigator.vendor.startsWith('Apple')
    ?await Promise.all(blobs.map(localBitmap)):undefined
  const url=URL.createObjectURL(new Blob([decoder],{type:'text/javascript'}))
  try{
    const worker=new Worker(url,{name:'Meanwhile SF · shop windows'})
    try{
      return await new Promise<[Sheet,Sheet]>((resolve,reject)=>{
        worker.onmessage=({data})=>data?resolve(data):reject()
        worker.onmessageerror=reject
        worker.onerror=e=>{e.preventDefault();reject()}
        worker.postMessage(bitmaps??blobs,bitmaps??[])
      })
    }finally{worker.terminate()}
  }finally{URL.revokeObjectURL(url)}
}

async function readShops():Promise<Pair>{
  const files=await Promise.all([bytes('displays.webp'),bytes('signs.webp')])
  if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
    try{return await decode(files)}catch{ /* use the same bytes on the main thread */ }
  }
  return Promise.all([textureFromBytes(files[0]),textureFromBytes(files[1])])
}

let cached:Promise<Pair>|undefined
export function shopPhotos(){
  if(!cached){
    cached=readShops()
    cached.catch(()=>{cached=undefined})
  }
  return cached
}

function allocate(source:Texture|Sheet){
  const map=source instanceof Texture?new Texture(source.image):new DataTexture(source.pixels,source.width,source.height)
  map.colorSpace=SRGBColorSpace
  map.wrapS=map.wrapT=RepeatWrapping
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.anisotropy=8
  map.generateMipmaps=true
  map.flipY=false
  // Reserve storage without the initial full-image upload.
  map.source.dataReady=false
  map.needsUpdate=true
  return map
}

// Keep the preview bound until the two high-resolution maps, including
// their mip chains, are complete. Each scene owns its GPU allocations.
export function stageShopTextures(renderer:WebGLRenderer,photos:Pair,
  ready:(windows:Texture,signs:Texture)=>void,retry:()=>void){
  const targets=photos.map(allocate)
  const region=new Box2(),offset=new Vector2(),strip=new DataTexture()
  let atlas=0,row=0,frame=0
  function dispose(){
    cancelAnimationFrame(frame)
    renderer.domElement.removeEventListener('webglcontextlost',abort)
    for(const texture of targets)texture.dispose()
  }
  function abort(){
    dispose()
    retry()
  }
  function copy(){
    const photo=photos[atlas],texture=targets[atlas]
    if(renderer.getContext().isContextLost()){abort();return}
    // The first transfer also commits memory for the whole texture.
    const end=Math.min(row+(row?256:16),photo.height)
    texture.mipmapsAutoUpdate=end===photo.height
    try{
      offset.set(0,row)
      if(photo instanceof Texture){
        region.min.set(0,row)
        region.max.set(photo.width,end)
        renderer.copyTextureToTexture(photo,texture,region,offset)
      }else{
        const stride=photo.width*4
        strip.image={data:photo.pixels.subarray(row*stride,end*stride),width:photo.width,height:end-row}
        renderer.copyTextureToTexture(strip,texture,null,offset)
      }
    }catch{abort();return}
    row=end
    if(row===photo.height){
      // A restored context can now re-upload the whole image.
      texture.source.dataReady=true
      row=0
      atlas++
    }
    if(atlas<photos.length)frame=requestAnimationFrame(copy)
    else{
      renderer.domElement.removeEventListener('webglcontextlost',abort)
      ready(targets[0],targets[1])
    }
  }
  renderer.domElement.addEventListener('webglcontextlost',abort)
  frame=requestAnimationFrame(copy)
  return dispose
}
