import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {checkPhysicsImports} from '../tools/check-physics-imports.mjs'

async function graph(contents) {
  const {metafile}=await build({
    stdin:{contents,resolveDir:process.cwd(),loader:'ts'},metafile:true,
    bundle:true,write:false,platform:'browser',format:'esm',external:['node:*'],
  })
  return metafile
}

test('physics stays out of resident startup and the worker gets terrain only through local patches',async()=>{
  const client=await graph("export {physicsClient} from './src/structures/client'")
  const seeded=await graph("export {seeded} from './src/seeded'")
  checkPhysicsImports(client,seeded)
  const duplicate=await graph("export {seeded} from './src/terrain'")
  assert.throws(()=>checkPhysicsImports(client,duplicate),/src\/seeded\.ts/)
  const eager=await graph("export {simulation} from './src/structures/world'")
  assert.throws(()=>checkPhysicsImports(eager,seeded),/structures\/client\.ts/)
})
