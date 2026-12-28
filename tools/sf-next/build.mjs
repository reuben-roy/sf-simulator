import { build } from 'esbuild'
import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { checkPhysicsImports } from '../check-physics-imports.mjs'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(root, 'dist/sf-next')
const options = {
  absWorkingDir: root,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  sourcemap: true,
  metafile: true,
  logLevel: 'info',
}
const main = await build({
  ...options,
  entryPoints: ['sf-next/main.ts', 'sf-next/tile-worker.ts', 'sf-next/gi-worker.ts'],
  outdir: out,
})
const physics = await build({
  ...options,
  entryPoints: ['sf-next/destruction-worker.ts'],
  outfile: resolve(out, 'destruction-worker.js'),
  external: ['node:*'],
})
checkPhysicsImports(main.metafile, physics.metafile)
for (const path of Object.keys(main.metafile.inputs)) {
  if (/(^|\/)(jolt-physics\/|sf-next\/destruction-worker\.ts$)/.test(path))
    throw Error('Only the destruction worker can import ' + path)
}
for (const path of Object.keys(physics.metafile.inputs)) {
  if (/(^|\/)((three|preact)\/|src\/(terrain|geography|buildings)\.json$)/.test(path))
    throw Error('Unexpected destruction worker dependency ' + path)
}
console.log('Verified lazy physics and isolated destruction worker')
await copyFile(resolve(root, 'sf-next/index.html'), resolve(out, 'index.html'))
