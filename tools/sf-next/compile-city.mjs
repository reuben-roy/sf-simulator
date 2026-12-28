import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { endianness } from 'node:os'
import { gunzipSync } from 'node:zlib'
import { tsImport } from 'tsx/esm/api'

const start = performance.now()
const root = new URL('../../', import.meta.url)
const world = new URL('dist/sf-next/world/', root)
const read = (path) => readFileSync(new URL(path, root))
const json = (name) => JSON.parse(read(`src/${name}.json`))
const {
  SF_DESTINATIONS,
  SOLID_INDEX: M,
  TILE_SIZE,
  TERRAIN_GRID,
  TERRAIN_STEP,
  TERRAIN_HALF,
  sampleCityGroundY,
  tileCoord,
  tileKey,
} = await tsImport('../../sf-next/city-contracts.ts', import.meta.url)
const { project, onLand, contains } = await tsImport('../../src/terrain.ts', import.meta.url)
const { landmarkSites, landmarks, insideLandmark } = await tsImport(
  '../../src/landmarks.ts',
  import.meta.url,
)
const round = (n) => Math.round(n * 1000) / 1000
const projectRing = (points) => points.map((p) => project(p).map(round))
const terrain = {
  grid: TERRAIN_GRID,
  step: TERRAIN_STEP,
  half: TERRAIN_HALF,
  halfMeters: Int16Array.from(json('terrain')),
}
assert.equal(terrain.halfMeters.length, TERRAIN_GRID ** 2)
const ground = (x, z) => sampleCityGroundY(terrain, x, z)
const geography = json('geography')
const landRings = geography.land.map(projectRing)
const waterRings = geography.water.map(projectRing)
const parkRings = geography.parks.map(projectRing)

const neighborhoods = [
  ['north-beach', 'North Beach', -122.4103, 37.8005, 740, 'edwardian'],
  ['jackson-square', 'Jackson Square', -122.4033, 37.7969, 420, 'brick'],
  ['chinatown', 'Chinatown', -122.4076, 37.7944, 470, 'brick'],
  ['financial', 'Financial District', -122.4012, 37.792, 810, 'tower'],
  ['embarcadero', 'Embarcadero', -122.3944, 37.7956, 840, 'stone'],
  ['nob-hill', 'Nob Hill', -122.415, 37.793, 760, 'edwardian'],
  ['russian-hill', 'Russian Hill', -122.419, 37.8015, 760, 'victorian'],
  ['pacific-heights', 'Pacific Heights', -122.4382, 37.7925, 1370, 'victorian'],
  ['marina', 'Marina', -122.4375, 37.802, 1240, 'edwardian'],
  ['presidio', 'Presidio', -122.465, 37.798, 2040, 'brick'],
  ['alamo-square', 'Alamo Square', -122.4346, 37.7764, 1080, 'victorian'],
  ['haight', 'Haight-Ashbury', -122.4469, 37.7702, 1080, 'victorian'],
  ['mission', 'Mission District', -122.4148, 37.758, 1660, 'edwardian'],
  ['castro', 'Castro', -122.435, 37.7614, 1120, 'victorian'],
  ['soma', 'SoMa', -122.4037, 37.7785, 1540, 'brick'],
  ['civic-center', 'Civic Center', -122.4183, 37.7796, 1060, 'stone'],
  ['twin-peaks', 'Twin Peaks', -122.4477, 37.7544, 1580, 'edwardian'],
  ['sunset', 'Sunset', -122.486, 37.7525, 3120, 'edwardian'],
  ['richmond', 'Richmond', -122.482, 37.7805, 2770, 'edwardian'],
  ['golden-gate-park', 'Golden Gate Park', -122.4825, 37.7695, 2550, 'stone'],
  ['potrero', 'Potrero Hill', -122.4005, 37.757, 1490, 'edwardian'],
  ['bayview', 'Bayview', -122.389, 37.733, 2930, 'edwardian'],
  ['san-francisco', 'San Francisco', -122.438, 37.764, 11000, 'edwardian'],
].map(([id, name, lon, lat, radius, dominantStyle]) => {
  const [x, z] = project([lon, lat]).map(round)
  return { id, name, x, z, radius, dominantStyle }
})
const parkCenter = neighborhoods.find((zone) => zone.id === 'golden-gate-park')
const goldenGatePark = parkRings.find((ring) => contains(ring, parkCenter.x, parkCenter.z))
assert(goldenGatePark, 'Missing Golden Gate Park boundary')
const parkBox = bounds(goldenGatePark)
function neighborhood(x, z) {
  if (x >= 740 && x <= 1340 && z >= -3000 && z <= -2100) return 'chinatown'
  if (
    x >= parkBox.minX &&
    x <= parkBox.maxX &&
    z >= parkBox.minZ &&
    z <= parkBox.maxZ &&
    contains(goldenGatePark, x, z)
  )
    return 'golden-gate-park'
  let best = Infinity,
    id = 'san-francisco'
  for (const zone of neighborhoods) {
    if (zone.id === 'golden-gate-park' || zone.id === 'chinatown' || zone.id === 'san-francisco')
      continue
    const d = (x - zone.x) ** 2 + (z - zone.z) ** 2
    if (d <= zone.radius ** 2 && d < best) {
      best = d
      id = zone.id
    }
  }
  return id
}

const tiles = new Map()
function tile(tx, tz) {
  const key = tileKey(tx, tz)
  let entry = tiles.get(key)
  if (!entry) {
    const hood = neighborhood((tx + 0.5) * TILE_SIZE, (tz + 0.5) * TILE_SIZE)
    entry = { tx, tz, hood, buildings: [], roads: [], trees: [], parks: [] }
    tiles.set(key, entry)
  }
  return entry
}

function bounds(points) {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity
  for (const [x, z] of points) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
  }
  return { minX, maxX, minZ, maxZ }
}
function eachCell({ minX, maxX, minZ, maxZ }, size, visit) {
  for (let i = Math.floor(minX / size); i <= Math.floor(maxX / size); i++)
    for (let j = Math.floor(minZ / size); j <= Math.floor(maxZ / size); j++) visit(i, j)
}
function cellIndex() {
  const cells = new Map()
  const key = (i, j) => i + 2048 * j
  return {
    add(box, item) {
      eachCell(box, 32, (i, j) => {
        const k = key(i, j)
        const list = cells.get(k)
        if (list) list.push(item)
        else cells.set(k, [item])
      })
    },
    at(x, z) {
      return cells.get(key(Math.floor(x / 32), Math.floor(z / 32)))
    },
  }
}

function clip([x, z], [bx, bz], minX, maxX, minZ, maxZ) {
  const dx = bx - x,
    dz = bz - z
  let lo = 0,
    hi = 1
  if (dx === 0) {
    if (x < minX || x > maxX) return
  } else {
    const a = (minX - x) / dx,
      b = (maxX - x) / dx
    lo = Math.max(lo, Math.min(a, b))
    hi = Math.min(hi, Math.max(a, b))
  }
  if (dz === 0) {
    if (z < minZ || z > maxZ) return
  } else {
    const a = (minZ - z) / dz,
      b = (maxZ - z) / dz
    lo = Math.max(lo, Math.min(a, b))
    hi = Math.min(hi, Math.max(a, b))
  }
  if (hi > lo)
    return [round(x + lo * dx), round(z + lo * dz), round(x + hi * dx), round(z + hi * dz)]
}
function intersects(points, minX, maxX, minZ, maxZ) {
  return (
    contains(points, (minX + maxX) / 2, (minZ + maxZ) / 2) ||
    points.some((p, i) => clip(p, points[(i + 1) % points.length], minX, maxX, minZ, maxZ))
  )
}
for (const points of parkRings) {
  const ring = points.flat()
  eachCell(bounds(points), TILE_SIZE, (tx, tz) => {
    const x = tx * TILE_SIZE,
      z = tz * TILE_SIZE
    if (intersects(points, x, x + TILE_SIZE, z, z + TILE_SIZE)) tile(tx, tz).parks.push({ ring })
  })
}

function fraction(x, z, [a, b], [c, d]) {
  const dx = c - a,
    dz = d - b
  return Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
}
function distanceSq(x, z, a, b) {
  const t = fraction(x, z, a, b)
  return (x - a[0] - t * (b[0] - a[0])) ** 2 + (z - a[1] - t * (b[1] - a[1])) ** 2
}

const arterial = new Map([
  ['The Embarcadero', 22],
  ['Market St', 20],
  ['Van Ness Ave', 22],
  ['Geary Blvd', 22],
  ['Geary St', 16],
  ['19th Ave', 21],
  ['Columbus Ave', 16],
])
const commercial = new Set([
  'Grant Ave',
  'Valencia St',
  'Haight St',
  'Fillmore St',
  'Chestnut St',
  'Irving St',
  'Clement St',
  '24th St',
  'Castro St',
  'Jackson St',
  'Montgomery St',
  'Kearny St',
  'Polk St',
  'Divisadero St',
])
const palms = new Set(['The Embarcadero', 'Market St', 'Dolores St'])
const margin = 24
const corridors = cellIndex()
const roads = geography.streets.map(({ name, major, points }) => ({
  name,
  major: major || arterial.has(name),
  width: arterial.get(name) ?? (major ? 14 : 9),
  pts: projectRing(points),
}))
const occurrences = new Map()
for (const { name, major, width, pts } of roads) {
  const pieces = new Map()
  for (const point of pts) {
    const key = point.join()
    occurrences.set(key, (occurrences.get(key) ?? 0) + 1)
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i]
    if (a[0] === b[0] && a[1] === b[1]) continue
    const box = {
      minX: Math.min(a[0], b[0]) - margin,
      maxX: Math.max(a[0], b[0]) + margin,
      minZ: Math.min(a[1], b[1]) - margin,
      maxZ: Math.max(a[1], b[1]) + margin,
    }
    const shop = major || commercial.has(name),
      palm = palms.has(name)
    if (shop || palm) corridors.add(box, { a, b, width, shop, palm })
    eachCell(box, TILE_SIZE, (tx, tz) => {
      const x = tx * TILE_SIZE,
        z = tz * TILE_SIZE
      const part = clip(
        a,
        b,
        x - margin,
        x + TILE_SIZE + margin,
        z - margin,
        z + TILE_SIZE + margin,
      )
      if (!part || (part[0] === part[2] && part[1] === part[3])) return
      const key = tileKey(tx, tz)
      const prev = pieces.get(key)
      if (prev && prev.at(-2) === part[0] && prev.at(-1) === part[1]) prev.push(part[2], part[3])
      else {
        tile(tx, tz).roads.push({ name, major, width, pts: part })
        pieces.set(key, part)
      }
    })
  }
  assert(pieces.size, `Empty street: ${name}`)
}

// Keep shared junctions intact when simplifying the global navigation lines.
function simplify(pts) {
  const result = [pts[0]]
  function append(first, last) {
    let split = -1,
      error = 2 ** 2
    for (let i = first + 1; i < last; i++) {
      if (occurrences.get(pts[i].join()) > 1) {
        split = i
        break
      }
      const d = distanceSq(...pts[i], pts[first], pts[last])
      if (d > error) {
        error = d
        split = i
      }
    }
    if (split === -1) result.push(pts[last])
    else {
      append(first, split)
      append(split, last)
    }
  }
  append(0, pts.length - 1)
  return result
}
const majorRoads = roads.filter((r) => r.major).map((r) => ({ ...r, pts: simplify(r.pts) }))

// landmarkSites contains the six onshore sites. Bridge spans are in each mesh's local XZ frame.
const sections = new Map()
const bridges = landmarks(undefined, sections)
  .children.filter((m) => sections.has(m.geometry))
  .map((mesh) => {
    const c = Math.cos(mesh.rotation.y),
      s = Math.sin(mesh.rotation.y)
    const { x, z } = mesh.position
    const spans = sections.get(mesh.geometry).filter((span) => span.kind !== 'cable')
    const local = ([a, b]) => [(a - x) * c - (b - z) * s, (a - x) * s + (b - z) * c]
    const halfWidth = Math.max(...spans.map((span) => span.w / 2))
    const reach =
      halfWidth +
      Math.max(...spans.map((span) => Math.max(Math.abs(span.start), Math.abs(span.end))))
    return { x, z, local, spans, halfWidth, reach }
  })
assert.equal(landmarkSites.length + bridges.length, 8)
function replaced(points, box) {
  for (const { x, z, r } of landmarkSites) {
    if (x + r < box.minX || x - r > box.maxX || z + r < box.minZ || z - r > box.maxZ) continue
    if (
      contains(points, x, z) ||
      points.some((a, i) => distanceSq(x, z, a, points[(i + 1) % points.length]) < r * r)
    )
      return true
  }
  for (const { x, z, local, spans, halfWidth, reach } of bridges) {
    if (
      x + reach < box.minX ||
      x - reach > box.maxX ||
      z + reach < box.minZ ||
      z - reach > box.maxZ
    )
      continue
    const ring = points.map(local)
    const b = bounds(ring)
    if (b.minX > halfWidth || b.maxX < -halfWidth) continue
    if (
      spans.some(
        (span) =>
          span.end >= b.minZ &&
          span.start <= b.maxZ &&
          intersects(ring, -span.w / 2, span.w / 2, span.start, span.end),
      )
    )
      return true
  }
  return false
}

function hash(x, z) {
  let n = Math.imul(x * 2, 0x1f1f1f1f) ^ Math.imul(z * 2, 0x9e3779b1)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
const pick = (arr, n) => arr[n % arr.length]
const palette = (hex) =>
  hex
    .split(' ')
    .map((value) => value.match(/../g).map((channel) => round(parseInt(channel, 16) / 255)))
const heritage = palette(
  'a5b5a1 98aaae 829bad f1dfbc d8ae89 e1bd84 c9a5a0 bcc7ba dabda6 ece0cb b4b7c2 d1b9b7',
)
const pastel = palette('c6d3c1 ced8d9 ead4c0 dbc2b8 e6d5ad bbcdd3 e3ded1 d1d0c3 c3c9b6 d8c7bd')
const brick = palette('dfab91 d5b49d ecc9ab d5997e b98876 cba189 f0d7c1 e2bead')
const stone = palette('d0c4ae eae4d7 b1aba2 c6b2a4 d2c7b6 e4d7c0 c1c1b9')
const tower = palette('e1d9cb c6c9c5 67747b 645c55 bca994 828d92 d6c8b7 596773 a4a4a1')
const trim = palette('efe5d1 f5eddc e8dac5 596e6b 546473 805e53 f6eddb d9cbb8')
const chinatownTrim = palette('934333 416c5f b78846 953d37 507567 bd9656')
const roofs = palette(
  '555451 726f68 928b81 a29789 656768 484b4d bfb7a6 d4d5cf dedfd9 bcbcb6 8f8a80 66615c',
)
const terraCotta = palette('a96548 b77459 995a45')
const awnings = palette('224b40 873e35 283f54 8a6439 633544 2d5a54 353e43 a1513b')
const sentinel = palette('6da594 447866 537f72')
const stores = {
  'north-beach': [
    'LIGURIA DELI',
    'NORTH BEACH BOOKS',
    'PORTOFINO CAFFÈ',
    'COLUMBUS BAKERY',
    'LUNA TRATTORIA',
  ],
  'jackson-square': ['JACKSON ANTIQUES', 'PACIFIC BINDERY', 'GOLD ST GALLERY', 'BAY CITY PRESS'],
  chinatown: [
    'GRANT TEA HOUSE',
    'GOLDEN WOK',
    'JADE GARDEN',
    'LOTUS BAKERY',
    'LUCKY PRODUCE',
    'PEARL DIM SUM',
  ],
  mission: [
    'VALENCIA RECORDS',
    'CAFÉ MISION',
    'CASA DE PAN',
    'LA ESTRELLA',
    'MISSION BIKES',
    'TAQUERIA SOL',
  ],
  haight: ['HAIGHT VINYL', 'BLUE MOON VINTAGE', 'ASHBURY MUSIC', 'FOG CITY THREADS'],
  castro: ['CASTRO CAMERA', 'TWIN PEAKS CAFÉ', 'RAINBOW BOOKS', 'CASTRO FLORIST'],
  sunset: ['IRVING BAKERY', 'OCEAN BEACH SURF', 'SUNSET NOODLE', 'FOGLINE COFFEE'],
  richmond: ['CLEMENT PRODUCE', 'RICHMOND BOOKS', 'BALBOA BAKERY', 'PACIFIC DIM SUM'],
  financial: ['MONTGOMERY OPTICAL', 'MARKET ROASTERS', 'BAY TAILORS', 'SANSOME DELI'],
  embarcadero: ['FERRY ROASTERS', 'BAY OYSTER BAR', 'PIER FISH CO.', 'PORTSIDE CAFÉ'],
}
const commonStores = [
  'FOG CITY MARKET',
  'PACIFIC HARDWARE',
  'BAY CLEANERS',
  'SIERRA COFFEE',
  'GOLDEN GATE DELI',
  'MARIN FLORIST',
  'CALIFORNIA OPTICAL',
  'SUNRISE BAKERY',
  'BAY CITY BIKES',
  'SEACLIFF PHARMACY',
  'BAY BOOKS',
  'WEST COAST PIZZA',
]
const painted = new Set([
  'alamo-square',
  'haight',
  'pacific-heights',
  'castro',
  'north-beach',
  'mission',
  'nob-hill',
  'russian-hill',
])
function styleFor(hood, h, x, z, seed) {
  if (x === 1316 && z === -2947) return 'flatiron'
  if (h >= 34) return h >= 62 || seed % 4 !== 0 ? 'tower' : 'stone'
  if (hood === 'chinatown') return seed % 3 ? 'brick' : 'edwardian'
  if (h < 28 && (hood === 'jackson-square' || hood === 'soma')) return 'brick'
  if (h > 22) return 'stone'
  if (painted.has(hood)) return seed % 5 < 3 ? 'victorian' : 'edwardian'
  if (x < -2500 || hood === 'sunset' || hood === 'richmond')
    return seed % 5 ? 'edwardian' : 'victorian'
  if (hood === 'financial' || hood === 'civic-center' || hood === 'embarcadero')
    return seed % 4 ? 'stone' : 'brick'
  return pick(['edwardian', 'edwardian', 'victorian', 'brick'], seed)
}
function facade(style, hood, x, seed) {
  const n = seed >>> 5,
    m = seed >>> 10
  const west = x < -2500
  const edging = pick(hood === 'chinatown' ? chinatownTrim : trim, seed >>> 16)
  switch (style) {
    case 'flatiron':
      return [M.stoneSmooth, sentinel[0], sentinel[1]]
    case 'tower':
      return [M.concrete, pick(tower, n), pick(stone, m)]
    case 'stone':
      return [M.stoneSmooth, pick(stone, n), edging]
    case 'brick':
      return [pick([M.brickRed, M.brickOld, M.brickPainted, M.brickRed], m), pick(brick, n), edging]
    case 'victorian':
      return [M.paintedWood, pick(west ? pastel : heritage, n), edging]
    case 'edwardian':
      return [
        !west && m % 5 === 0 ? M.brickPainted : M.stucco,
        pick(west ? pastel : heritage, n),
        edging,
      ]
  }
}
function frontage([x, z]) {
  return corridors
    .at(x, z)
    ?.some((s) => s.shop && distanceSq(x, z, s.a, s.b) < (s.width / 2 + 9) ** 2)
}
const styles = { brick: 0, edwardian: 1, victorian: 2, stone: 3, tower: 4, flatiron: 3 }
function farBuilding({ h, style, wall, roof }, points) {
  let yaw = 0,
    longest = 0
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      [a, b] = points[(i + 1) % points.length]
    const length = (a - x) ** 2 + (b - z) ** 2
    if (length > longest) {
      longest = length
      yaw = Math.atan2(b - z, a - x)
    }
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const { minX, maxX, minZ, maxZ } = bounds(points.map(([x, z]) => [x * c + z * s, z * c - x * s]))
  const u = (minX + maxX) / 2,
    v = (minZ + maxZ) / 2
  const x = round(u * c - v * s),
    z = round(u * s + v * c)
  return {
    x,
    z,
    g: ground(x, z),
    h,
    w: round(maxX - minX),
    d: round(maxZ - minZ),
    yaw: Math.round(yaw * 1e6) / 1e6,
    style: styles[style],
    rgb: wall,
    roof,
  }
}

const footprints = cellIndex()
const skyline = []
let excluded = 0
const buildings = json('buildings')
for (const [id, row] of buildings.entries()) {
  const [h, x, z] = row,
    ring = row.slice(3)
  const points = []
  for (let i = 0; i < ring.length; i += 2) points.push([x + ring[i], z + ring[i + 1]])
  const box = bounds(points)
  footprints.add(box, points)
  if (replaced(points, box)) {
    excluded++
    continue
  }
  const hood = neighborhood(x, z),
    seed = hash(x, z)
  const style = styleFor(hood, h, x, z, seed)
  const [mat, wall, trim] = facade(style, hood, x, seed)
  const roof =
    style === 'flatiron'
      ? sentinel[2]
      : pick(h < 18 && seed % 19 === 0 ? terraCotta : roofs, seed >>> 12)
  const shop = Number(style === 'flatiron' || hood === 'chinatown' || points.some(frontage))
  const b = { id, x, z, g: ground(x, z), h, style, mat, wall, trim, roof, ring, shop, seed }
  if (shop) {
    const names = stores[hood] && seed % 4 !== 0 ? stores[hood] : commonStores
    b.store = style === 'flatiron' ? 'CAFFÈ VERDE' : pick(names, seed >>> 6)
    b.awning = pick(hood === 'chinatown' ? chinatownTrim : awnings, seed >>> 22)
  }
  const [btx, btz] = tileCoord(x, z)
  tile(btx, btz).buildings.push(b)
  if (h >= 26) skyline.push({ ...farBuilding(b, points), ownerKey: `${btx}_${btz}` })
}

const plots = gunzipSync(read('art/plots.bin'))
assert.equal(plots.length % 5, 0, 'Incomplete tree record')
function insideBuilding(x, z) {
  return insideLandmark(x, z) || footprints.at(x, z)?.some((p) => contains(p, x, z))
}
let water = 0,
  inside = 0
for (let i = 0; i < plots.length; i += 5) {
  const x = plots.readInt16LE(i) / 2,
    z = plots.readInt16LE(i + 2) / 2,
    code = plots[i + 4]
  if (!onLand(x, z)) {
    water++
    continue
  }
  if (insideBuilding(x, z)) {
    inside++
    continue
  }
  const seed = hash(x, z),
    family = code >> 5
  const palm =
    family === 5 ||
    family === 1 ||
    corridors.at(x, z)?.some((s) => s.palm && distanceSq(x, z, s.a, s.b) < (s.width / 2 + 9) ** 2)
  const sp = palm
    ? 'palm'
    : family === 2
      ? 'maple'
      : family === 4
        ? 'ficus'
        : pick(['plane', 'ficus', 'maple', 'plane'], seed)
  const h = round(Math.min(15, 3.05 + Math.sqrt(code & 31) * 1.465 + (palm ? 2 : 0)))
  const r = round(h * (palm ? 0.2 : 0.26 + (0.09 * (seed % 17)) / 16))
  tile(...tileCoord(x, z)).trees.push({ x, z, g: ground(x, z), h, r, sp, seed })
}

function nearestRoad({ id, x, z }) {
  const key = tileKey(...tileCoord(x, z)),
    entry = tiles.get(key)
  assert(
    entry &&
      entry.buildings.length + entry.roads.length + entry.trees.length + entry.parks.length > 0,
    `Empty destination: ${id}`,
  )
  let best = Infinity,
    nearest
  for (const { name, pts } of roads) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        d = distanceSq(x, z, a, b)
      if (d >= best) continue
      const t = fraction(x, z, a, b)
      best = d
      nearest = {
        id,
        tile: key,
        road: name,
        x: round(a[0] + t * (b[0] - a[0])),
        z: round(a[1] + t * (b[1] - a[1])),
        distance: round(Math.sqrt(d)),
      }
    }
  }
  assert(nearest)
  assert(
    onLand(nearest.x, nearest.z) && !insideBuilding(nearest.x, nearest.z),
    `Blocked road point: ${id}`,
  )
  assert(tiles.has(tileKey(...tileCoord(nearest.x, nearest.z))), `Missing road tile: ${id}`)
  return nearest
}
const destinations = SF_DESTINATIONS.map(nearestRoad)
const snappedDestinations = SF_DESTINATIONS.map((dest, i) => ({
  ...dest,
  x: destinations[i].x,
  z: destinations[i].z,
}))
const lowRiseCells = new Map()
for (const entry of tiles.values()) {
  for (const b of entry.buildings) {
    if (b.h >= 26) continue
    const ck = `${Math.floor(b.x / 64)}_${Math.floor(b.z / 64)}`
    const prev = lowRiseCells.get(ck)
    if (!prev || b.h > prev[2]) lowRiseCells.set(ck, [b.x, b.z, b.h])
  }
}
const lowRise = [...lowRiseCells.values()]
const city = {
  neighborhoods,
  landRings,
  parkRings,
  waterRings,
  majorRoads,
  skyline,
  lowRise,
  snappedDestinations,
}
const totals = {
  buildings: 0,
  roads: roads.length,
  trees: 0,
  tiles: tiles.size,
  skylineBuildings: skyline.length,
}
const manifest = {
  version: 1,
  tileSize: TILE_SIZE,
  terrainFile: 'terrain.bin',
  cityFile: 'city.json',
  tiles: {},
  bounds: bounds(
    [...tiles.values()].flatMap(({ tx, tz }) => [
      [tx * TILE_SIZE, tz * TILE_SIZE],
      [(tx + 1) * TILE_SIZE, (tz + 1) * TILE_SIZE],
    ]),
  ),
  totals,
}
const sizes = []
const tileDir = new URL('tiles/', world)
mkdirSync(tileDir, { recursive: true })
function write(file, data) {
  const path = new URL(file, world)
  writeFileSync(path, data)
  return statSync(path).size
}
let bytes = 0
for (const [key, entry] of tiles) {
  const file = `tiles/t_${key}.json`
  const buildings = entry.buildings.length,
    roads = entry.roads.length,
    trees = entry.trees.length
  manifest.tiles[key] = { file, buildings, roads, trees }
  totals.buildings += buildings
  totals.trees += trees
  const size = write(file, JSON.stringify(entry))
  sizes.push(size)
  bytes += size
}
assert.equal(totals.buildings + excluded, buildings.length)
assert.equal(totals.trees + water + inside, plots.length / 5)
const raw = Buffer.from(terrain.halfMeters.buffer)
bytes += write(manifest.terrainFile, endianness() === 'LE' ? raw : raw.swap16())
bytes += write(manifest.cityFile, JSON.stringify(city))
bytes += write('manifest.json', JSON.stringify(manifest))
for (const file of readdirSync(tileDir)) {
  const match = /^t_(-?\d+_-?\d+)\.json$/.exec(file)
  if (match && !tiles.has(match[1])) unlinkSync(new URL(file, tileDir))
}
sizes.sort((a, b) => a - b)
const median = (sizes[Math.floor((sizes.length - 1) / 2)] + sizes[Math.floor(sizes.length / 2)]) / 2
console.log('Buildings surveyed', buildings.length, 'landmark overlaps', excluded)
console.log('Trees surveyed', plots.length / 5, 'water', water, 'inside buildings', inside)
console.log('World', totals)
console.log(
  'World bytes',
  bytes,
  'largest tile KB',
  sizes.at(-1) / 1000,
  'median tile KB',
  median / 1000,
)
console.table(destinations)
console.log('Compiled in', round((performance.now() - start) / 1000), 'seconds')
