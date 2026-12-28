import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import sharp from 'sharp'
import { tsImport } from 'tsx/esm/api'

const { SOLID_MATERIALS, DECAL_MATERIALS } = await tsImport('../../sf-next/contracts.ts', import.meta.url)

const out = fileURLToPath(new URL('../../dist/sf-next/assets/', import.meta.url))
await mkdir(out, { recursive: true })
const cache = (await mkdtemp(out + '.source-')) + '/'
process.on('exit', () => rmSync(cache, { recursive: true, force: true }))
const sky = 'kloofendal_48d_partly_cloudy_puresky'
// Source, repeat width in metres, target luminance in sRGB, saturation.
const solids = {
  asphalt: ['Asphalt023S', 1.6, 91, 0.65],
  asphaltOld: ['Asphalt031', 2.6, 109, 0.75],
  sidewalk: ['concrete_pavement', 3.2, 167, 0.5],
  granite: ['granite_tile', 2.3, 148, 0.6],
  brickRed: ['red_brick_03', 1.15, 137, 0.83],
  brickOld: ['brown_brick_02', 1.1, 155, 0.68],
  brickPainted: ['whitewashed_brick', 2, 192, 0.65],
  stucco: ['PaintedPlaster017', 2, 211, 0.7],
  concrete: ['Concrete025', 2, 178, 0.6],
  paintedWood: ['white_planks_clean', 1.8, 201, 0.3],
  metalDark: ['Metal063', 0.8, 84, 0.42],
  roofTar: ['tarred_gravel', 2.2, 79, 0.55],
  bark: ['bark_platanus', 1.5, 108, 0.9],
  soil: ['Ground048', 1.4, 88, 0.88],
  fabricAwning: ['rough_linen', 0.27, 205, 0.04],
  stoneSmooth: ['marble_01', 1.5, 192, 0.5],
}
const damage = 'AsphaltDamageSet001',
  wear = 'SurfaceImperfections017',
  twig = 'LeafSet005'
const decals = {
  crack: [damage],
  patchTar: [damage],
  manhole: ['ManholeCover004'],
  drain: ['Grate002'],
  oil: ['Leaking006', wear],
  leaves: ['LeafSet015', 'LeafSet021'],
  crosswalk: [wear, solids.asphalt[0]],
  lineYellow: [wear, solids.asphalt[0]],
}
const sources = [
  ...new Set([...Object.values(solids).map(([id]) => id), ...Object.values(decals).flat(), twig, sky]),
]
const ambient = (id) => /^[A-Z]/.test(id)
const phAPI = 'https://api.polyhaven.com/'
const cgAPI = 'https://ambientcg.com/api/v2/full_json?include=downloadData&'

async function download(url, name, size) {
  const path = cache + name
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'MeanwhileSF/1.0 asset compiler' },
        signal: AbortSignal.timeout(90000),
      })
      if (res.status !== 200) throw Error(url + ' HTTP ' + res.status)
      const bytes = Buffer.from(await res.arrayBuffer())
      if (!bytes.length || (size && bytes.length !== size))
        throw Error(url + ' incomplete file ' + bytes.length + ' / ' + size)
      await writeFile(path, bytes)
      return bytes
    } catch (e) {
      if (attempt === 3) throw e
      console.warn(e.message)
      await delay(1000 * 2 ** attempt)
    }
  }
}

const cg = JSON.parse(
  await download(cgAPI + 'id=' + sources.filter(ambient).join(','), 'ambient-v1.json'),
).foundAssets
const poly = JSON.parse(await download(phAPI + 'assets?t=textures', 'poly.json'))
poly[sky] = JSON.parse(await download(phAPI + 'info/' + sky, 'sky.json'))
async function fetchSource(id) {
  if (ambient(id)) {
    const asset = cg.find((a) => a.assetId === id)
    if (!asset || !['PBRPhotogrammetry', 'PBRApproximated'].includes(asset.creationMethod)) {
      const results = JSON.parse(
        await download(cgAPI + 'q=' + id.replace(/[0-9].*/, ''), id + '-search.json'),
      ).foundAssets
      throw Error(
        'Review replacement for ' +
          id +
          ' before reusing its crop: ' +
          results.filter((a) => a.creationMethod !== 'PBRProcedural').map((a) => a.assetId),
      )
    }
    const files = asset.downloadFolders.default.downloadFiletypeCategories.zip.downloads
    const zip = files.find((f) => f.attribute === '1K-JPG') ?? files.find((f) => f.attribute === '1K-PNG')
    if (!zip) throw Error('No 1K archive for ' + id)
    await download(zip.downloadLink, id + '.zip', zip.size)
  } else {
    if (!poly[id])
      throw Error(
        'Missing ' +
          id +
          ' in Poly Haven catalog. Candidates: ' +
          Object.keys(poly).filter((k) => k.includes(id.split('_')[0])),
      )
    const files = JSON.parse(await download(phAPI + 'files/' + id, id + '.json'))
    if (id === sky) {
      const hdr = files.hdri['2k'].hdr
      await download(hdr.url, 'sky.hdr', hdr.size)
    } else {
      for (const key of ['Diffuse', 'nor_gl', 'arm']) {
        const file = files[key]['1k'].jpg ?? files[key]['1k'].png
        await download(file.url, id + '-' + key, file.size)
      }
    }
  }
  console.log('Fetched', id)
}
const queue = [...sources].reverse()
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await fetchSource(queue.pop())
  }),
)

const size = 512,
  pixels = size * size
const byte = (value) => Math.round(Math.max(0, Math.min(255, value)))
const luma = (rgb, i) => rgb[i] * 0.2126 + rgb[i + 1] * 0.7152 + rgb[i + 2] * 0.0722
const credit = (id) =>
  ambient(id) ? 'ambientCG / ' + id : 'Poly Haven / ' + id + ' / ' + Object.keys(poly[id].authors).join(', ')
const link = (id) => (ambient(id) ? 'https://ambientcg.com/view?id=' : 'https://polyhaven.com/a/') + id
const manifest = {
  version: 1,
  sky: { hdr: 'sky/sky.hdr', credit: credit(sky), sunElevationDeg: 48, sunAzimuthDeg: 124.2 },
  solidSize: size,
  solid: [],
  decalSize: size,
  decals: [],
  foliage: { leafColor: 'foliage/leaf.c.webp', leafDetail: 'foliage/leaf.d.webp', credit: credit(twig) },
  wear: { detail: 'wear/wear.d.webp', credit: credit(wear) },
}
for (const dir of ['solid', 'decals', 'sky', 'foliage', 'wear']) await mkdir(out + dir, { recursive: true })
await writeFile(out + manifest.sky.hdr, await readFile(cache + 'sky.hdr'))

function extract(id, key) {
  return execFileSync('unzip', ['-p', cache + id + '.zip', '*_' + key + '.*'], {
    maxBuffer: 16 * 1024 * 1024,
  })
}

// All sources supply OpenGL normals. RGB and data maps share the same crop.
async function scan(id, crop) {
  const zip = ambient(id)
  const entries = zip ? execFileSync('unzip', ['-Z1', cache + id + '.zip'], { encoding: 'utf8' }) : ''
  async function load(key, mono = false) {
    const image = sharp(zip ? extract(id, key) : cache + id + '-' + key)
    if (crop) {
      const [left, top, width, height] = crop
      image.extract({ left, top, width, height })
    }
    if (mono) image.extractChannel(0)
    return image.resize(size, size, { fit: 'fill' }).raw().toBuffer()
  }
  const rgb = await load(zip ? 'Color' : 'Diffuse')
  const normal = await load(zip ? 'NormalGL' : 'nor_gl')
  const alpha = entries.includes('_Opacity.') ? await load('Opacity', true) : null
  let ao
  if (entries.includes('_AmbientOcclusion.')) {
    ao = await load('AmbientOcclusion', true)
  } else if (zip && id !== twig) {
    const height = await load('Displacement', true)
    const local = await sharp(height, { raw: { width: size, height: size, channels: 1 } })
      .blur(5)
      .extractChannel(0)
      .raw()
      .toBuffer()
    ao = height.map((h, p) => byte(255 - Math.max(0, local[p] - h) * 1.5))
  }
  const rough = zip ? await load('Roughness', true) : null
  const arm = zip ? null : await load('arm')
  const { color, detail } = blank()
  for (let p = 0; p < pixels; p++) {
    const i = p * 4,
      j = p * 3
    color[i] = rgb[j]
    color[i + 1] = rgb[j + 1]
    color[i + 2] = rgb[j + 2]
    color[i + 3] = alpha?.[p] ?? 255
    detail[i] = normal[j]
    detail[i + 1] = normal[j + 1]
    detail[i + 2] = rough?.[p] ?? arm[j + 1]
    detail[i + 3] = ao?.[p] ?? arm?.[j] ?? 255
  }
  return { color, detail }
}

function blank() {
  return {
    color: Buffer.alloc(pixels * 4),
    detail: Buffer.alloc(pixels * 4, Buffer.from([128, 128, 190, 255])),
  }
}
function encode(bytes, path, data = false) {
  return sharp(bytes, { raw: { width: size, height: size, channels: 4 } })
    .webp(data ? { lossless: true, effort: 4 } : { quality: 91, alphaQuality: 100, smartSubsample: true })
    .toFile(out + path)
}
async function pair(path, maps) {
  const color = path + '.c.webp',
    detail = path + '.d.webp'
  await Promise.all([encode(maps.color, color), encode(maps.detail, detail, true)])
  return { color, detail }
}

let road
for (const name of SOLID_MATERIALS) {
  const [id, tileMeters, target, saturation] = solids[name]
  const maps = await scan(id)
  const rgb = maps.color
  let mean = 0
  for (let i = 0; i < rgb.length; i += 4) mean += luma(rgb, i) / pixels
  for (let i = 0; i < rgb.length; i += 4) {
    const y = luma(rgb, i)
    for (let c = 0; c < 3; c++)
      rgb[i + c] = byte(target + (y - mean) * Math.min(1.45, target / mean) + (rgb[i + c] - y) * saturation)
  }
  if (name === 'asphalt') road = maps
  const files = await pair('solid/' + name, maps)
  manifest.solid.push({
    name,
    ...files,
    tileMeters,
    metalness: name === 'metalDark' ? 0.68 : 0,
    roughnessScale: { metalDark: 2.8, stucco: 1.4, concrete: 1.35, asphaltOld: 1.32 }[name] ?? 1,
    credit: credit(id),
  })
}

const grain = await sharp(extract(wear, 'Opacity')).resize(size, size).extractChannel(0).raw().toBuffer()
// Preserve the tiling boundary when isolating metre-scale weathering from the fine grit.
const pad = 32
const padded = await sharp(grain, { raw: { width: size, height: size, channels: 1 } })
  .extend({ left: pad, top: pad, bottom: pad, right: pad, extendWith: 'repeat' })
  .png()
  .toBuffer()
const broad = await sharp(padded)
  .blur(10)
  .extract({ left: pad, top: pad, width: size, height: size })
  .extractChannel(0)
  .raw()
  .toBuffer()
const weather = grain.map((v, i) => byte(92 + (broad[i] - 75) * 5 + (v - 75) * 0.65))
await sharp(weather, { raw: { width: size, height: size, channels: 1 } })
  .webp({ lossless: true })
  .toFile(out + manifest.wear.detail)

// Stamp photographed cutouts around their stem bases. Rotate tangent XY with
// the leaves, accounting for the image's downward Y and OpenGL's upward Y.
function stamp(dst, src, box, x, y, scale, degrees, brightness = 1) {
  const [left, top, right, bottom, baseX, baseY] = box
  const angle = (degrees * Math.PI) / 180,
    cos = Math.cos(angle),
    sin = Math.sin(angle)
  for (let v = 0; v < size; v++)
    for (let u = 0; u < size; u++) {
      const sx = Math.round(baseX + ((u - x) * cos + (v - y) * sin) / scale)
      const sy = Math.round(baseY + ((v - y) * cos - (u - x) * sin) / scale)
      if (sx < left || sx >= right || sy < top || sy >= bottom) continue
      const j = (sy * size + sx) * 4,
        i = (v * size + u) * 4
      const a = src.color[j + 3]
      if (a < 20 || (a < dst.color[i + 3] && a < 128)) continue
      for (let c = 0; c < 3; c++) dst.color[i + c] = byte(src.color[j + c] * brightness)
      dst.color[i + 3] = a
      const nx = src.detail[j] - 128,
        ny = src.detail[j + 1] - 128
      dst.detail[i] = byte(128 + cos * nx + sin * ny)
      dst.detail[i + 1] = byte(128 + cos * ny - sin * nx)
      dst.detail[i + 2] = src.detail[j + 2]
      dst.detail[i + 3] = src.detail[j + 3]
    }
}
const spray = blank(),
  branch = await scan(twig)
const branchBox = [0, 0, 218, 512, 145, 505]
for (const pose of [
  [260, 487, 0.81, -22, 0.82],
  [260, 487, 0.8, 42, 0.95],
  [254, 425, 0.79, 14, 1.15],
  [250, 378, 0.53, -43, 1.12],
  [257, 390, 0.57, 66, 1.07],
  [253, 335, 0.64, 1, 1.04],
  [252, 327, 0.56, 35, 1.25],
]) {
  stamp(spray, branch, branchBox, ...pose)
}
for (let i = 0; i < spray.color.length; i += 4) {
  spray.detail[i + 3] = byte(100 + luma(spray.color, i) * 0.85)
}
await pair('foliage/leaf', spray)

async function litter() {
  const maps = blank()
  const [red, gold] = await Promise.all(decals.leaves.map((id) => scan(id)))
  const poses = [
    [92, 102, 42],
    [155, 166, -57],
    [183, 212, 10],
    [223, 191, 86],
    [120, 352, 164],
    [179, 390, -128],
    [240, 295, 63],
    [367, 234, -140],
    [379, 320, 72],
    [407, 369, -75],
    [321, 361, 96],
    [293, 102, 36],
    [362, 135, 17],
    [97, 248, -32],
    [286, 433, -115],
  ]
  for (const [n, [x, y, angle]] of poses.entries()) {
    const l = (n % 4) * 128
    const box = n % 3 === 0 ? [0, 0, 165, 240, 84, 122] : [l, 0, l + 128, 256, l + 64, 100]
    stamp(maps, n % 3 === 0 ? red : gold, box, x, y, 0.23 + (n % 5) * 0.04, angle, 0.8)
  }
  return maps
}

for (const name of DECAL_MATERIALS) {
  const ids = decals[name]
  const paint = name === 'crosswalk' || name === 'lineYellow'
  const crop = {
    crack: [0, 265, 1024, 232],
    patchTar: [0, 0, 1024, 260],
    manhole: [163, 157, 700, 700],
    drain: [0, 188, 1024, 650],
  }[name]
  const maps = paint ? structuredClone(road) : name === 'leaves' ? await litter() : await scan(ids[0], crop)
  const { color, detail } = maps
  for (let p = 0; p < pixels; p++) {
    const i = p * 4,
      x = p % size,
      y = Math.floor(p / size)
    const edge = Math.min(x, y, size - 1 - x, size - 1 - y)
    const radius = Math.hypot(x - 255.5, y - 255.5)
    if (paint) {
      const pigment = name === 'crosswalk' ? [214, 211, 196] : [217, 164, 44]
      const light = (luma(color, i) - 91) * 0.65 - (grain[p] - 65) * 0.25
      for (let c = 0; c < 3; c++) color[i + c] = byte(pigment[c] + light)
      color[i + 3] = byte(Math.min(241, (128 - grain[p]) * 5, (edge - grain[p] * 0.055) * 110))
      detail[i + 2] = byte(detail[i + 2] * 0.66 + 40)
    } else if (name === 'manhole') {
      color[i + 3] = byte((241 - radius) * 45)
    } else if (name === 'crack' || name === 'patchTar') {
      for (let c = 0; c < 3; c++) color[i + c] = byte(color[i + c] * (name === 'crack' ? 0.31 : 0.49))
      color[i + 3] = byte(color[i + 3] * Math.min(1, edge / 12))
      detail[i + 2] = byte(detail[i + 2] * 0.8)
    } else if (name === 'oil') {
      const tone = grain[p] * 0.24 + luma(color, i) * 0.1
      color[i] = byte(tone)
      color[i + 1] = byte(tone * 0.94)
      color[i + 2] = byte(tone * 0.87)
      color[i + 3] = byte(color[i + 3] * 0.55 * Math.min(1, edge / 65))
      detail[i + 2] = byte(55 + grain[p] * 0.45)
    }
  }
  manifest.decals.push({ name, ...(await pair('decals/' + name, maps)), credit: ids.map(credit).join(' + ') })
}
const credits = [
  '# Meanwhile, SF — photographic sources',
  '',
  'All assets are CC0 1.0. See [ambientCG](https://docs.ambientcg.com/license/) and [Poly Haven](https://polyhaven.com/license).',
  '',
  'Albedo calibrated for vertex tinting. Normals use OpenGL orientation. Leaf sprays, litter, street markings and repairs use cropped, composited or recolored scans. The manifest maps each output to its sources.',
  '',
  ...sources.map((id) => '- [' + credit(id) + '](' + link(id) + ')'),
  '',
]
await writeFile(out + 'CREDITS.md', credits.join('\n'))
async function verify(path) {
  const source = await readFile(out + path)
  const image = sharp(source)
  const { width, height, channels } = await image.metadata()
  assert(width === size && height === size && source.length > 0, path)
  const { channels: stats } = await image.stats()
  if (path.endsWith('.d.webp') && path !== manifest.wear.detail) assert.equal(channels, 4, path)
  if (path.endsWith('.c.webp')) {
    const sigma = stats.slice(0, 3).map((c) => c.stdev.toFixed(2))
    assert(
      sigma.every((v) => Number(v) > 0),
      path,
    )
    if (!path.startsWith('solid/')) assert(stats[3].min === 0 && stats[3].max > 100, path)
    console.log(path, width + 'x' + height, source.length + ' bytes', 'RGB σ', sigma.join(' / '))
  }
}
for (const { color, detail } of [...manifest.solid, ...manifest.decals]) {
  await verify(color)
  await verify(detail)
}
for (const file of [manifest.foliage.leafColor, manifest.foliage.leafDetail, manifest.wear.detail])
  await verify(file)
assert(
  (await readFile(out + manifest.sky.hdr)).subarray(0, 1024).toString('ascii').includes('-Y 1024 +X 2048'),
)
await writeFile(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n')
