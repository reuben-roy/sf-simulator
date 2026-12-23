import * as T from 'three'

// Files written by tools/homes/bake.py. Positions in 1/4096 m and UVs
// in top-left image coordinates, split along the lightmap chart boundaries.
export function roomMesh(data:ArrayBuffer) {
  const [n,count]=new Uint32Array(data,0,2)
  if(n>65535 || !n || count%3 || 8+10*n+2*count!==data.byteLength)throw new Error('Invalid room mesh')
  const geometry=new T.BufferGeometry()
  const positions=Float32Array.from(new Int16Array(data,8,n*3),v=>v/4096)
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.BufferAttribute(new Uint16Array(data,8+6*n,n*2),2,true))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(data,8+10*n,count),1))
  return geometry
}
