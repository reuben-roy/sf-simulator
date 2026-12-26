import * as T from 'three'

export type Cell = {
  indices: Uint16Array | Uint32Array
  sphere: [number, number, number, number]
}

// Keep each triangle intact. A bench or a wire can span several cells, so
// bounds must include all three corners even when the first selects its cell.
export function partition(source:T.BufferGeometry,x:number,z:number,scale=1):Cell[]{
  const positions=source.getAttribute('position')
  const index=source.index
  const count=index?.count??positions.count
  if(count<90000)return []
  const counts=new Uint32Array(36),keys=new Uint8Array(count/3)
  const band=(d:number)=>d< -144?0:d< -48?1:d<0?2:d<48?3:d<144?4:5
  for(let i=0;i<count;i+=3){
    const v=index?index.getX(i):i
    const key=band((positions.getX(v)-x)/scale)+6*band((positions.getZ(v)-z)/scale)
    keys[i/3]=key
    counts[key]+=3
  }
  const bounds=Array.from(counts,()=>new T.Box3())
  const buffers=Array.from(counts,n=>positions.count<65536?new Uint16Array(n):new Uint32Array(n))
  counts.fill(0)
  const point=new T.Vector3()
  for(let i=0;i<count;i+=3){
    const key=keys[i/3],box=bounds[key],target=buffers[key]
    for(let j=i;j<i+3;j++){
      const v=index?index.getX(j):j
      target[counts[key]++]=v
      box.expandByPoint(point.fromBufferAttribute(positions,v))
    }
  }
  const cells:Cell[]=[]
  for(const [i,indices] of buffers.entries()){
    if(!indices.length)continue
    const {center:c,radius}=bounds[i].getBoundingSphere(new T.Sphere())
    cells.push({indices,sphere:[c.x,c.y,c.z,radius]})
  }
  return cells
}

export function streetCells(street:T.Mesh,x:number,z:number,cells=partition(street.geometry,x,z)){
  if(!cells.length)return [street]
  return cells.map(({indices,sphere})=>{
    const geometry=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(street.geometry.attributes))geometry.setAttribute(name,attribute)
    geometry.setIndex(new T.BufferAttribute(indices,1))
    const [cx,cy,cz,r]=sphere
    geometry.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),r)
    const mesh=new T.Mesh(geometry,street.material)
    mesh.castShadow=street.castShadow
    mesh.receiveShadow=street.receiveShadow
    return mesh
  })
}
