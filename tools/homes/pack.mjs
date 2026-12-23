// Optional art pipeline. The packed meshes in art/ are used at build time.
import {copyFile, stat} from 'node:fs/promises'
import sharp from 'sharp'

for (const id of process.argv.length>2 ? process.argv.slice(2) : Array.from({length:10}, (_,i)=>i)) {
  const name='inside-'+String(id).padStart(2,'0')
  await copyFile('.test-output/homes/'+name+'.bin','art/'+name+'.bin')
  const result=await sharp('.test-output/homes/'+name+'.png').webp({quality:91,effort:5,smartSubsample:true}).toFile('art/'+name+'.webp')
  const mesh=await stat('art/'+name+'.bin')
  console.log(name, Math.round(mesh.size/1024),'KiB mesh,',Math.round(result.size/1024),'KiB lightmap')
}
