// Rebuild the small routing exception table from the bundled city geometry.
// Each direction of a road may have a different obstruction.
import {readFileSync,writeFileSync} from 'node:fs'
import {buildings,footprint,nearbyBuildings,collides} from '../src/buildings'
import {gzipSync} from 'node:zlib'
import {insideLandmark} from '../src/landmarks'
import {laneWidth} from '../src/lanes'
import {along,nearest,onLand,streets} from '../src/terrain'
const textContent=gzipSync(readFileSync('src/buildings.json'),{level:1}).toString('base64')
Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
await buildings()
Reflect.deleteProperty(globalThis,'document')
const table:Record<number,number>={}
for(const [i,r] of streets().entries()){
  const middle=along(r,r.len*.5)
  const near=nearbyBuildings(...middle,r.len*.5+135)
  const houses=[]
  for(const b of near){
    const d=nearest(b[1],b[2],[r]).dist
    let radius=0
    for(let j=3;j<b.length;j+=2)radius=Math.max(radius,b[j]**2+b[j+1]**2)
    const size=Math.sqrt(radius)+.5
    if(size>d-4.7)houses.push({x:b[1],z:b[2],points:footprint(b),r:size})
  }
  function safe(side:number){
    const count=Math.ceil(r.len/1.3)
    for(let j=0;j<=count;j++){
      const t=j*r.len/count
      for(const u of [0,-1.24,1.24]){
        const p=along(r,t,side+u)
        if(!onLand(...p)||insideLandmark(...p)||collides(houses,...p))return false
      }
    }
    return true
  }
  for(const dir of [1,-1]){
    if(safe(dir*laneWidth(r)))continue
    table[dir*(i+1)]=safe(dir*.89)?.89:safe(dir*.31)?.31:safe(0)?0:-1
  }
}
writeFileSync('src/lane-clearance.json',JSON.stringify(table)+'\n')
console.log(streets().length,'roads',Object.keys(table).length,'exceptions',Object.values(table).filter(v=>v<0).length,'closed lanes')
