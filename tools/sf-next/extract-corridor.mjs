import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { tsImport } from 'tsx/esm/api'

const {
  CORRIDOR_ORIGIN: origin,
  CAMERA_PRESETS,
  SOLID_INDEX: M,
  sampleTerrainY,
} = await tsImport('../../sf-next/contracts.ts', import.meta.url)
const root = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root))
const json = (key) => JSON.parse(read('src/' + key + '.json'))
const { worldX, worldZ, radius } = origin
const round = (x) => Math.round(x * 1000) / 1000
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const heights = json('terrain')
const terrain = { minX: -512, minZ: -512, step: 8, nx: 129, nz: 129, heights: [] }
function cubic(a, b, c, d, u) {
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
function elevation(x, z) {
  const fx = (x + worldX) / 32 + 300,
    fz = (z + worldZ) / 32 + 300
  const i = Math.floor(fz) * 601 + Math.floor(fx)
  function row(offset) {
    const j = i + offset * 601
    return cubic(heights[j - 1], heights[j], heights[j + 1], heights[j + 2], fx % 1)
  }
  return round(0.5 * cubic(row(-1), row(0), row(1), row(2), fz % 1))
}
for (let z = -512; z <= 512; z += 8)
  for (let x = -512; x <= 512; x += 8) terrain.heights.push(elevation(x, z))
const hills = { minX: -1536, minZ: -1536, step: 32, nx: 97, nz: 97, heights: [] }
for (let z = -1536; z <= 1536; z += 32)
  for (let x = -1536; x <= 1536; x += 32) hills.heights.push(elevation(x, z))
// Keep distant footprints separate from the walkable corridor and the GI raster.
const skyline = []
const ground = (x, z) => round(sampleTerrainY(terrain, x, z))
const primary =
  /^(Columbus Ave|Jackson St|Pacific Ave|Broadway|Kearny St|Montgomery St|Washington St|Grant Ave|Stockton St)$/
const roads = [],
  segments = []
for (const street of json('geography').streets) {
  const { name } = street,
    major = street.major || primary.test(name)
  const width =
    name === 'Columbus Ave'
      ? 15
      : name === 'Broadway'
        ? 17
        : name === 'Jackson St'
          ? 10
          : major
            ? 12
            : / (Pl|Aly|Ln|Ct|Ter|Way)$/.test(name)
              ? 4.2
              : 7.5
  const pts = street.points.map(([lon, lat]) => [
    round((lon + 122.42) * 87900 - worldX),
    round((37.77 - lat) * 111000 - worldZ),
  ])
  let road
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1],
      dx = pts[i][0] - x,
      dz = pts[i][1] - z,
      len = Math.hypot(dx, dz)
    if (len < 0.01) continue
    const ux = dx / len,
      uz = dz / len,
      t = clamp(-x * ux - z * uz, 0, len)
    const d = Math.hypot(x + ux * t, z + uz)
    if (d > radius + 28) {
      road = undefined
      continue
    }
    const extent = Math.sqrt((radius + 28) ** 2 - (x * uz - z * ux) ** 2)
    const start = Math.max(0, -x * ux - z * uz - extent),
      end = Math.min(len, -x * ux - z * uz + extent)
    if (end - start < 0.1) continue
    const a = [round(x + start * ux), round(z + start * uz)],
      b = [round(x + end * ux), round(z + end * uz)]
    if (!road || road.points.at(-1).join() !== a.join()) {
      road = { name, major, width, points: [a] }
      roads.push(road)
    }
    road.points.push(b)
    segments.push({ name, major, width, x: a[0], z: a[1], ux, uz, len: end - start })
  }
}
function nearest(x, z) {
  let best = Infinity,
    spot
  for (const s of segments) {
    const t = clamp((x - s.x) * s.ux + (z - s.z) * s.uz, 0, s.len)
    const a = s.x + t * s.ux,
      b = s.z + t * s.uz
    const d = Math.hypot(x - a, z - b) - s.width / 2
    if (d < best) {
      best = d
      const side = Math.sign((z - b) * s.ux - (x - a) * s.uz)
      spot = { d, s, t, a, b, side }
    }
  }
  return spot
}
function distance(x, z, ring) {
  let inside = false,
    d = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i],
      [c, e] = ring[(i + 1) % ring.length]
    if (b > z !== e > z && x < a + ((c - a) * (z - b)) / (e - b)) inside = !inside
    const u = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1), 0, 1)
    d = Math.min(d, Math.hypot(x - a - u * (c - a), z - b - u * (e - b)))
  }
  return inside ? -d : d
}
function normalize(ring) {
  let changed = true
  while (changed && ring.length > 3) {
    changed = false
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [a, b] = ring[(i + ring.length - 1) % ring.length],
        [c, d] = ring[(i + 1) % ring.length]
      if (Math.abs((x - a) * (d - b) - (z - b) * (c - a)) <= 0.67 * Math.hypot(c - a, d - b)) {
        ring.splice(i, 1)
        changed = true
        break
      }
    }
  }
  const area = ring.reduce((sum, [x, z], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    return sum + x * b - z * a
  }, 0)
  if (area < 0) ring.reverse()
  return Math.abs(area) / 2
}
function color(hex) {
  return hex.match(/../g).map((s) => round(parseInt(s, 16) / 255))
}
const names = [
  'VESUVIO BOOKS',
  'CAFFÈ ROMA',
  'JACKSON SQUARE ANTIQUES',
  'COLUMBUS BAKERY',
  'NORTH BEACH RECORDS',
  'PACIFIC HARDWARE',
  'LIGURIA DELI',
  'TOSCA WINE & SPIRITS',
  'LANTERN COFFEE',
  'GIANNI & SONS',
  'MONTGOMERY OPTICAL',
  'THE BINDERY',
  'BAY CITY PRESS',
  'LUNA TRATTORIA',
  'GOLD STREET GALLERY',
  'IL PORTICO',
  'SERRA FLORIST',
  'FERRY ROASTERS',
  'GOLDEN GATE MARKET',
  'AQUILA TAILORS',
  'CARTA & CO.',
  'SIERRA CAMERA',
  'NORTH STAR TAVERN',
  'JACKSON TEA ROOM',
]
const buildings = []
for (const [id, record] of json('buildings').entries()) {
  let [height, X, Z] = record
  const x = X - worldX,
    z = Z - worldZ
  if (Math.hypot(x, z) > 1500) continue
  const ring = []
  for (let i = 3; i < record.length; i += 2) ring.push([x + record[i], z + record[i + 1]])
  if (ring.length < 3 || normalize(ring) < 9) continue
  if (Math.hypot(x, z) > radius) {
    // Retain parcel alignment using the longest edge. A single block replaces each distant roof.
    const edges = ring.map(([a, b], i) => {
      const [u, v] = ring[(i + 1) % ring.length]
      return [u - a, v - b]
    })
    const [dx, dz] = edges.reduce((a, b) => (Math.hypot(...a) > Math.hypot(...b) ? a : b))
    const len = Math.hypot(dx, dz)
    const extent = (u, v) => {
      const coords = ring.map(([a, b]) => (u * a + v * b) / len)
      return Math.round((Math.max(...coords) - Math.min(...coords)) * 0.91)
    }
    const width = extent(dx, dz),
      depth = extent(-dz, dx)
    if (width > 3 && depth > 3 && height >= 4)
      skyline.push([x, z, height, width, depth, round(Math.atan2(dz, dx))])
    continue
  }
  const seed = Math.imul(id + 12345, 2654435761) >>> 0
  const pick = (values) => values[seed % values.length]
  const style =
    height === 260
      ? 'pyramid'
      : x === -54 && z === -28
        ? 'flatiron'
        : height > 35
          ? 'tower'
          : z > 100 || height > 23
            ? 'stone'
            : z < -100 || x < -105
              ? pick(['edwardian', 'victorian', 'brick', 'edwardian'])
              : 'brick'
  const matLayer = {
    brick: pick([M.brickOld, M.brickRed, M.brickRed]),
    stone: M.stoneSmooth,
    tower: M.concrete,
    edwardian: M.stucco,
    victorian: M.paintedWood,
    pyramid: M.concrete,
    flatiron: M.stoneSmooth,
  }[style]
  const heritage = pick(['f3e3c9', 'bcc6b6', 'd5ac95', 'b8c7d2', 'e2c28f', 'e2d9c7', 'c5c1ad'])
  const wallColor = color(
    style === 'flatiron'
      ? '6da594'
      : style === 'brick'
        ? pick(['f3d7bd', 'eab09a', 'd2b8a4', 'f4decb', 'd9aa85'])
        : style === 'edwardian' || style === 'victorian'
          ? heritage
          : pick(['d6cdbd', 'eee7d8', 'c4c6c6', 'e7d4bd']),
  )
  const trimColor = color(
    style === 'flatiron' ? '447866' : pick(['c5b8a3', 'f3e5ce', 'b9ad98', 'ded3c1', 'e5dccb']),
  )
  const roofColor = color(pick(['b4a89d', '867f76', 'c6c1b7', 'a5a29b', '969391']))
  const hasStorefront =
    style !== 'pyramid' &&
    ring.some(([a, b]) => {
      const { s, d } = nearest(a, b)
      return s.major && d < 8
    })
  const shop = hasStorefront
    ? {
        storeName: style === 'flatiron' ? 'CAFFÈ VERDE' : names[(seed >>> 8) % names.length],
        awningColor: color(pick(['25483a', '682937', '263950', '383a39', '37564c', '713431'])),
      }
    : {}
  buildings.push({
    id,
    x,
    z,
    groundY: ground(x, z),
    height,
    style,
    matLayer,
    wallColor,
    trimColor,
    roofColor,
    ring,
    hasStorefront,
    ...shop,
    seed,
  })
}
const avenue = (name) => name === 'Columbus Ave' || name === 'Jackson St'
const trees = [],
  plots = gunzipSync(read('art/plots.bin'))
if (plots.length % 5) throw Error('Incomplete survey')
for (let i = 0; i < plots.length; i += 5) {
  const X = plots.readInt16LE(i) / 2 - worldX,
    Z = plots.readInt16LE(i + 2) / 2 - worldZ,
    code = plots[i + 4]
  if (Math.hypot(X, Z) > radius) continue
  const { s, d, t, a, b, side } = nearest(X, Z)
  if (d > 7.5 || !side || t < 1 || s.len - t < 1) continue
  const x = round(a - side * s.uz * (s.width / 2 + 1.03)),
    z = round(b + side * s.ux * (s.width / 2 + 1.03))
  if (
    nearest(x, z).d < 0.93 ||
    buildings.some((b) => distance(x, z, b.ring) < 1.15) ||
    trees.some((p) => Math.hypot(x - p.x, z - p.z) < 3.5) ||
    CAMERA_PRESETS.some(({ pos: [a, y, b] }) => y < 16 && Math.hypot(a - x, b - z) < 3.5)
  )
    continue
  const family = code >> 5,
    seed = Math.imul(i + 123, 2246822519) >>> 0
  const species = family === 1 ? 'palm' : family === 5 ? 'ficus' : family === 2 ? 'maple' : 'plane'
  const height = round(
    (avenue(s.name) ? 1.25 : 1) * Math.min(15, 3.05 + Math.sqrt(code & 31) * 1.465 + (family === 5 ? 2 : 0)),
  )
  trees.push({
    x,
    z,
    groundY: ground(x, z),
    height,
    crownRadius: round(height * (0.26 + (0.09 * (seed % 17)) / 16)),
    species,
    seed,
  })
}
// Infill sparse stretches with street plantings, leaving corners and narrow sidewalks open.
for (const s of segments.filter((s) => avenue(s.name))) {
  for (const side of [-1, 1]) {
    for (let t = 12 + side * 2; t < s.len - 10; t += 15) {
      const x = round(s.x + t * s.ux - side * s.uz * (s.width / 2 + 1.12))
      const z = round(s.z + t * s.uz + side * s.ux * (s.width / 2 + 1.12))
      if (
        Math.hypot(x, z) > 205 ||
        nearest(x, z).d < 1 ||
        trees.some((p) => Math.hypot(x - p.x, z - p.z) < 9) ||
        buildings.some((b) => distance(x, z, b.ring) < 1.65) ||
        CAMERA_PRESETS.some(({ pos: [a, y, b] }) => y < 16 && Math.hypot(a - x, b - z) < 8)
      )
        continue
      const seed = Math.imul(Math.round(x * 101 + z * 37), 2654435761) >>> 0
      const height = 9 + (seed % 15) / 5
      trees.push({
        x,
        z,
        groundY: ground(x, z),
        seed,
        height,
        crownRadius: round(height * 0.31),
        species: ['plane', 'ficus', 'maple', 'plane'][seed % 4],
      })
    }
  }
}
console.log({
  buildings: buildings.length,
  roads: roads.length,
  trees: trees.length,
  terrain: [terrain.nx, terrain.nz],
})
for (const style of ['pyramid', 'flatiron']) {
  const matches = buildings.filter((b) => b.style === style)
  if (matches.length !== 1) throw Error('Missing or duplicate ' + style)
  const [{ x, z, height }] = matches
  console.log(style, { x, z, height })
}
for (const {
  id,
  pos: [x, y, z],
} of CAMERA_PRESETS) {
  const eye = ground(x, z) + y
  const building = Math.min(
    ...buildings.filter((b) => b.groundY + b.height + 5 > eye).map((b) => distance(x, z, b.ring)),
  )
  const trunk = Math.min(
    ...trees.filter((t) => t.groundY + t.height > eye).map((t) => Math.hypot(t.x - x, t.z - z)),
  )
  if (building < 1 || trunk < 1) throw Error('Obstructed camera ' + id)
  console.log('camera', id, 'clear, min horizontal distance (m)', {
    building: round(building),
    trunk: round(trunk),
    street: nearest(x, z).s.name,
  })
}
mkdirSync(new URL('dist/sf-next/data/', root), { recursive: true })
writeFileSync(
  new URL('dist/sf-next/data/corridor.json', root),
  JSON.stringify({ origin, terrain, roads, buildings, trees, hills, skyline }),
)
