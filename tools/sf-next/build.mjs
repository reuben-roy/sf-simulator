import { build } from 'esbuild'
import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(root, 'dist/sf-next')

await build({
  absWorkingDir: root,
  entryPoints: ['sf-next/main.ts', 'sf-next/tile-worker.ts', 'sf-next/gi-worker.ts'],
  outdir: out,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  sourcemap: true,
  logLevel: 'info',
})
await copyFile(resolve(root, 'sf-next/index.html'), resolve(out, 'index.html'))
