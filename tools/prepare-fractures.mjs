// Bake a small atlas of normalized cut locations for long, wide and
// compact sections. The impact selects the seam and its orientation.
// No trajectories or poses are stored in the atlas.
import {writeFile} from 'node:fs/promises'
let seed=0x478b3
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const seams=Array.from({length:32},(_,i)=>{
  const n=2+(i%4)
  return Array.from({length:n-1},(_,j)=>+((j+1+(random()-.5)*.47)/n).toFixed(4))
})
await writeFile('src/structures/seams.json',JSON.stringify(seams)+'\n')
