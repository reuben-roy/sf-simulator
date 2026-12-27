import {phoneScreen} from './street-profile'
import * as T from 'three'

// One fetch per packed resource on the web. The standalone build resolves the
// exact same bytes from inert script elements, even on a file:// origin.
export async function bytes(file: string): Promise<ArrayBuffer> {
  const inline = document.getElementById('data-' + file)
  if (!inline) {
    const response = await fetch('./' + file)
    if (!response.ok) throw new Error(file + ' returned ' + response.status)
    return response.arrayBuffer()
  }
  const binary = atob(inline.textContent || '')
  const data = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i)
  return data.buffer
}

export async function inflate(buffer: ArrayBuffer) {
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export async function textureFromBytes(data: ArrayBuffer, colour = true) {
  const image = await createImageBitmap(new Blob([data], {type:'image/webp'}), {
    premultiplyAlpha: 'none', colorSpaceConversion: 'none',
  })
  const map = new T.Texture(image)
  map.flipY = false
  if(colour)map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}

const textures = new Map<string,Promise<T.Texture>>()
export function photo(name:string,colour=true) {
  let result=textures.get(name)
  if(!result){
    const file=name+'.webp'
    const small=(name==='canopy'||name==='motorpool')&&phoneScreen()&&!document.getElementById('data-'+file)
    const source=small?bytes(name+'-small.webp').catch(()=>bytes(file)):bytes(file)
    result=source.then(data=>textureFromBytes(data,colour)).then(map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=8
      return map
    })
    textures.set(name,result)
    result.catch(()=>textures.delete(name))
  }
  return result
}

// tools/sculpt.py stores each part as a pair of counts, signed positions
// (32 samples per millimetre), and an unsigned triangle index buffer.
export function sculptures(buffer:ArrayBuffer){
  let at=0
  return ()=>{
    const header=new DataView(buffer,at,8)
    const n=header.getUint32(0,true),c=header.getUint32(4,true)
    at+=8
    const pos=Float32Array.from(new Int16Array(buffer,at,n*3),v=>v/32000)
    at+=n*6
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(buffer,at,c),1))
    at+=c*2
    geometry.computeVertexNormals()
    return {pos,geometry}
  }
}
