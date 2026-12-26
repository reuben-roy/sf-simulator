import elevations from './terrain.json'
import {blocks,buildingCell,blockSize} from './buildings'
import {project} from './terrain'

// The map and street scene use different reference points for the same
// survey. Position the hillshade by the centre of a 32 metre survey cell.
const [ox,oz]=project([-122.44,37.7605])
let relief:HTMLCanvasElement|undefined

function* shade(){
  const canvas=document.createElement('canvas')
  const size=601
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const image=ctx.createImageData(size,size)
  for(let i=size;i<elevations.length-size;i++){
    if(i%16384===0)yield false
    const dx=(elevations[i+1]-elevations[i-1])/128
    const dz=(elevations[i+size]-elevations[i-size])/128
    const slope=dx*.83+dz*.64
    const amount=(slope+.013)*.93
    const sunlight=amount>0
    const highlight=Math.max(0,Math.min(1,elevations[i]/511))
    image.data[4*i]=sunlight?255:38
    image.data[4*i+1]=sunlight?232:69
    image.data[4*i+2]=sunlight?161:65
    image.data[4*i+3]=Math.min(123,Math.abs(amount)*242+highlight*21)
  }
  ctx.putImageData(image,0,0)
  relief=canvas
}
let shading:ReturnType<typeof shade>|undefined
export function shadeLand(c:CanvasRenderingContext2D,land:Path2D){
  if(!relief)return
  c.save()
  c.clip(land)
  c.drawImage(relief,(-9616-ox)/1000,(-9616-oz)/1000,19.232,19.232)
  c.restore()
}

// Four by four survey cells per tile. The street scene already owns the
// spatial index. Keep only enough vector tiles for the map and a short pan.
const tileSize=blockSize*4
const tiles=new Map<number,Path2D[]>()
const tileLimit=256

function roofTile(x:number,z:number){
  const key=buildingCell(x,z)
  let paths=tiles.get(key)
  if(paths){
    tiles.delete(key)
  }else{
    paths=[]
    for(let u=x;u<x+tileSize;u+=blockSize)for(let v=z;v<z+tileSize;v+=blockSize){
      const houses=blocks.get(buildingCell(u,v))
      if(!houses)continue
      for(const b of houses){
        const path=paths[b[0]<18?0:b[0]<56?1:2]??=new Path2D()
        const dx=b[1]-ox,dz=b[2]-oz
        path.moveTo((dx+b[3])/1000,(dz+b[4])/1000)
        for(let i=5;i<b.length-1;i+=2)path.lineTo((dx+b[i])/1000,(dz+b[i+1])/1000)
        // fill() closes each outline implicitly. Repeated closePath() on a
        // growing multi-polygon path can take seconds in Chromium.
      }
    }
    if(tiles.size>=tileLimit)tiles.delete(tiles.keys().next().value!)
  }
  tiles.set(key,paths)
  return paths
}

const roofColors=['#c7bfac','#b7ad9c','#ada18e']
export type RoofLayer={roofs:Path2D[][];alpha:number}
export function* prepareTerrain(scale:number,centerX:number,centerY:number,w:number,h:number){
  yield* (shading??=shade())
  // Keep the footprint pass local even on an ultrawide display.
  const threshold=Math.max(207,w/6.4,h/6.4)
  if(scale<=threshold||!blocks.size)return
  const x=ox+centerX*1000,z=oz+centerY*1000
  const dx=w*500/scale+blockSize,dz=h*500/scale+blockSize
  const roofs:Path2D[][]=[]
  for(let i=Math.floor((x-dx)/tileSize)*tileSize;i<=x+dx;i+=tileSize)
    for(let j=Math.floor((z-dz)/tileSize)*tileSize;j<=z+dz;j+=tileSize){
      const cold=!tiles.has(buildingCell(i,j))
      const tile=roofTile(i,j)
      if(tile.length)roofs.push(tile)
      if(cold)yield false
    }
  return {roofs,alpha:Math.min(1,(scale-threshold)/196)}
}
export function rooftops(c:CanvasRenderingContext2D,{roofs,alpha}:RoofLayer){
  c.save()
  c.globalAlpha=alpha
  for(const [i,color] of roofColors.entries()){
    if(i){
      c.save()
      c.translate(.0025*i,.003*i)
      c.fillStyle='#51443637'
      for(const tile of roofs)if(tile[i])c.fill(tile[i])
      c.restore()
    }
    c.fillStyle=color
    for(const tile of roofs)if(tile[i])c.fill(tile[i])
  }
  c.restore()
}
