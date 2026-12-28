import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const out = resolve(root, 'dist/sf-next/assets')
const actors = ['f001', 'f002', 'f004', 'f006', 'f011', 'm001', 'm002', 'm003', 'm009', 'm013']
const groups = {
  vehicles: ['motorpool.bin', 'motorpool.webp'],
  people: ['motion.bin', ...actors.map((id) => id + '.bin')],
}
for (const [dir, names] of Object.entries(groups)) {
  await mkdir(resolve(out, dir), { recursive: true })
  let bytes = 0
  for (const name of names) {
    const dest = resolve(out, dir, name)
    await copyFile(resolve(root, 'art', name), dest)
    bytes += (await stat(dest)).size
  }
  console.log(dir, names.length, 'files,', bytes, 'bytes')
}

const credits = resolve(out, 'CREDITS.md')
const existing = await readFile(credits, 'utf8').catch((error) => {
  if (error.code !== 'ENOENT') throw error
  return ''
})
const prior = existing
  .replace(/<!-- city assets -->[\s\S]*?<!-- end city assets -->/g, '')
  .replace('All assets are CC0 1.0.', 'The photographic sources in this section are CC0 1.0.')
  .trimEnd()
const notice = async (name) => (await readFile(resolve(root, 'assets', name), 'utf8')).trim()
const attribution = `<!-- city assets -->
${await notice('VEHICLES.md')}

# Microsoft Rocketbox

[Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) · Repacked characters and baked motion in \`people/\`.

${await notice('ROCKETBOX-LICENSE.md')}
<!-- end city assets -->`
await writeFile(credits, [prior, attribution].filter(Boolean).join('\n\n') + '\n')
