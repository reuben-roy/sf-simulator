import { plotRegions } from './plot-regions.mjs'
import { packFootprints } from './pack-footprints.mjs'
import { build } from 'esbuild'
import { checkPhysicsImports } from './check-physics-imports.mjs'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import sharp from 'sharp'
import { gzipSync } from 'node:zlib'

// Only stage the assets emitted by this build. dist/web can also contain
// large, standalone checkpoint downloads and local testing files.
const site = process.argv.includes('--site')
const out = site ? 'dist/cloudflare' : 'dist/web'
if (site) await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })
const bundle = await build({
  entryPoints: ['src/main.tsx'],
  metafile: true,
  bundle: true,
  write: false,
  minify: true,
  outdir: out,
  platform: 'browser',
  legalComments: 'inline',
  target: 'es2022',
  assetNames: '[name]',
  loader: { '.woff2': 'file' },
  plugins: [
    {
      name: 'webp-art',
      setup(b) {
        b.onResolve({ filter: /\.png$/ }, ({ resolveDir, path }) => ({
          path: resolve(resolveDir, path.replace(/\.png$/, '.webp')),
          namespace: 'webp',
        }))
        b.onLoad({ filter: /.*/, namespace: 'webp' }, async ({ path }) => ({
          loader: 'file',
          contents: await sharp(path.replace(/\.webp$/, '.png'))
            .webp({ quality: 87 })
            .toBuffer(),
        }))
      },
    },
  ],
})
const files = new Map(
  bundle.outputFiles.map((file) => [basename(file.path), file]),
)
const licenses = await Promise.all(
  [
    'preact',
    'three',
    'jolt-physics',
    'lucide-preact',
    '@fontsource-variable/dm-sans',
    '@fontsource-variable/fraunces',
  ].map(
    async (pkg) =>
      pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
  ),
)
const city = gzipSync(packFootprints(JSON.parse(await readFile('src/buildings.json','utf8'))), { level: 9 })
const art = await Promise.all((await readdir('art')).filter(f=>/\.(bin|webp)$/.test(f)).sort().map(async file=>[file,await readFile('art/'+file)]))
// Keep WASM off the main thread and out of ordinary resident runs.
const physics=await build({
  entryPoints:['src/structures/worker.ts'],platform:'browser',format:'esm',metafile:true,
  minify:true,bundle:true,write:false,target:'es2022',external:['node:*'],
})
checkPhysicsImports(bundle.metafile,physics.metafile)
art.push(['structures.bin',gzipSync(physics.outputFiles[0].contents,{level:9})])
const district=await build({
  entryPoints:['src/district-worker.ts'],platform:'browser',format:'iife',metafile:true,
  minify:true,bundle:true,write:false,target:'es2022',
})
checkPhysicsImports(district.metafile,physics.metafile)
art.push(['district.bin',gzipSync(district.outputFiles[0].contents,{level:9})])
const packed = art.map(([file,data])=>'<script type="application/octet-stream" id="data-'+file+'">'+data.toString('base64')+'</script>').join('')
licenses.push('maath · https://github.com/pmndrs/math · MIT\n' + await readFile('assets/MAATH-LICENSE.md','utf8'))
licenses.push('Microsoft Rocketbox\n' + await readFile('assets/ROCKETBOX-LICENSE.md','utf8'), 'Environment scans by Poly Haven · CC0 1.0 · https://polyhaven.com/')
licenses.push(await readFile('assets/VEHICLES.md','utf8'))
licenses.push(await readFile('assets/SIMREADY.md','utf8'))
const notices = licenses
  .join('\n\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const css = files
  .get('main.css')
  .text.replace(/url\(["']?\.\/([^"')]+)["']?\)/g, (_, name) => {
    const mime = name.endsWith('.woff2') ? 'font/woff2' : 'image/webp'
    return (
      'url(data:' +
      mime +
      ';base64,' +
      Buffer.from(files.get(name).contents).toString('base64') +
      ')'
    )
  })
const js = files.get('main.js').text.replaceAll('</script', '<\\/script')
const cityTitle = 'Meanwhile, SF — A city of 42 lives'
const driveTitle = 'Meanwhile, SF · Street Drive'
const page = (offline, drive = false) => `<!doctype html><html lang="en"${drive ? ' data-edition="14-street-drive" data-seat="2"' : ''}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light"><meta name="theme-color" content="#253338">
<meta name="description" content="Live a different life on the streets of San Francisco. A single-player 3D life simulation.">
<title>${drive ? driveTitle : cityTitle}</title><link rel="icon" href="data:,">
${offline ? '<style>' + css + '</style>' : '<link rel="stylesheet" href="./main.css"><script defer src="./main.js"></script>'}
</head><body><script id="footprints" type="application/octet-stream"${offline ? '>' + city.toString('base64') : ' data-src="./city.bin">'}<\/script>
${offline ? packed : ''}<div id="app"></div><noscript>Enable JavaScript in your browser to play Meanwhile, SF.</noscript>
<template id="licenses">${notices}</template>${offline ? '<script>' + js + '</script>' : ''}</body></html>`

async function publish(path, data) {
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, data)
  await rename(temp, path)
}
const standalone = page(true)
const [bayPlots,otherPlots]=plotRegions(await readFile('art/plots.bin'))
const small = await Promise.all(['canopy','motorpool'].map(async name=>[
  name+'-small.webp', await sharp('art/'+name+'.webp').resize(name==='canopy'?1152:2048).webp({quality:84}).toBuffer()
]))
await Promise.all([
  ...Array.from(files, ([name, file]) =>
    publish(out + '/' + name, file.contents),
  ),
  ...art.map(([name,data])=>publish(out+'/'+name,data)),
  publish(out + '/city.bin', city),
  publish(out + '/plots-bay.bin',bayPlots),
  publish(out + '/plots-rest.bin',otherPlots),
  ...small.map(([name,data])=>publish(out+'/'+name,data)),
  ...(!site ? [publish('dist/index.html', standalone)] : []),
])
const root = 'https://sf-simulator.explosion.fun/'
function webPage(drive) {
  const web = page(false, drive)
  if (!site) return web
  const url = root + (drive ? 'drive' : '')
  const description = drive
    ? 'Take the wheel of Imani’s hatchback on Jules Avenue. Turn right onto De Montfort Avenue and try the same corner in the rain.'
    : 'Drive the Embarcadero, take a Muni shift or follow a friend home. Play 42 connected lives in San Francisco, right in your browser.'
  const meta = `<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${drive ? driveTitle : cityTitle}">
<meta property="og:url" content="${url}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${root}${drive ? 'street-drive' : 'sunbreak'}.jpg">
<meta property="og:image:alt" content="${drive ? 'Imani turns right from Jules Avenue in a red hatchback.' : 'Imani’s red hatchback sprays water on the Embarcadero in San Francisco.'}">
<meta name="twitter:card" content="summary_large_image">`
  return web.replace('</head>', meta + '\n</head>')
}
if (site) {
  for (const name of ['sunbreak','street-drive']) {
    await publish(out + '/' + name + '.jpg', await sharp('assets/scene-' + name + '.webp').jpeg({quality:90}).toBuffer())
  }
}
await publish(out + '/index.html', webPage(false))
await publish(out + '/drive.html', webPage(true))
console.log(
  site ? 'Public browser game in ' + out : 'Browser game in dist/web · Standalone dist/index.html · ' +
    (Buffer.byteLength(standalone) / 1e6).toFixed(2) +
    ' MB',
)
