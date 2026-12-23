// Freeze one offline edition and a matching link in the local browser game.
// A previously released edition must stay playable after the next build.
import { readFile, writeFile, mkdir, copyFile, constants } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const [id,lead,...words]=process.argv.slice(2)
const title=words.join(' ')
if(!/^\d\d-[a-z][a-z-]+$/.test(id)||!/^\d+$/.test(lead)||+lead<1||+lead>42||!title||/[<>&"]/.test(title))throw Error('Provide an edition such as 02-fleet 2 Street cars')
const input=await readFile('dist/index.html','utf8')
if(!input.includes('<html lang="en">')||!input.includes('data-motorpool.bin')||input.includes('src="./main.js"'))throw Error('Build the latest standalone file first')
const html=input.replace('<html lang="en">','<html lang="en" data-edition="'+id+'" data-seat="'+lead+'">')
  .replace(/<title>[^<]+<\/title>/,'<title>Meanwhile, SF · '+title+'</title>')
const file='checkpoints/'+id+'.html'
await mkdir('checkpoints',{recursive:true})
await writeFile(file,html,{flag:'wx'})
await copyFile(file,'dist/web/'+id+'.html',constants.COPYFILE_EXCL)
console.log(file,Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
