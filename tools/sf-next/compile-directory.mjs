import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { endianness } from 'node:os'
import { gunzipSync } from 'node:zlib'
import { tsImport } from 'tsx/esm/api'

const root = new URL('../../', import.meta.url)
const world = new URL('dist/sf-next/world/', root)
const read = (path) => readFileSync(new URL(path, root))
const { project } = await tsImport('../../src/terrain.ts', import.meta.url)
const { streets } = JSON.parse(read('src/geography.json'))
const sites = JSON.parse(read('src/local-sites.json')).map(
  ([code, kind, label, address, area, x, z]) => [code, kind, label, address, area, x / 3, z / 3],
)
const addresses = gunzipSync(read('art/addresses.bin'))
const header = addresses.readUInt32LE()
const runs = JSON.parse(addresses.subarray(4, 4 + header))[3]
const addressCount = runs.reduce((sum, [, count]) => sum + count, 0)
assert.equal(addresses.length, 4 + header + 9 * addressCount)

const radius = 1.5
const cells = new Map()
const nodes = []
function junction(point) {
  const [x, z] = project(point).map(Math.fround)
  const cell = Math.floor(x / radius) + 32768 * Math.floor(z / radius)
  let best = radius ** 2
  let match
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const nearby = cells.get(cell + i + j * 32768)
      if (!nearby) continue
      for (const n of nearby) {
        const d = (n.x - x) ** 2 + (n.z - z) ** 2
        if (d < best) {
          best = d
          match = n
        }
      }
    }
  }
  if (match) return match
  const node = { x, z, edges: new Map() }
  nodes.push(node)
  if (!cells.has(cell)) cells.set(cell, [])
  cells.get(cell).push(node)
  return node
}

for (const { points, name, major } of streets) {
  let a = junction(points[0])
  for (let i = 1; i < points.length; i++) {
    const b = junction(points[i])
    if (a === b) continue
    if (!a.edges.has(b) || major) {
      const edge = { name, major, length: Math.hypot(b.x - a.x, b.z - a.z) }
      a.edges.set(b, edge)
      b.edges.set(a, edge)
    }
    a = b
  }
}

const seen = new Set()
let mainland = new Set()
for (const node of nodes) {
  if (seen.has(node)) continue
  const component = new Set([node])
  for (const n of component) {
    seen.add(n)
    for (const next of n.edges.keys()) component.add(next)
  }
  if (component.size > mainland.size) mainland = component
}

const connected = [...mainland]
const ids = new Map(connected.map((node, i) => [node, i]))
const count = connected.length
const arcs = connected.reduce((sum, node) => sum + node.edges.size, 0)
assert.equal(endianness(), 'LE')
assert.ok(count > 10000 && count <= 65536)

// SFR1: counts, interleaved XZ, adjacency offsets, then parallel length, neighbor and street arrays.
const xy = new Float32Array(count * 2)
const offsets = new Uint32Array(count + 1)
const length = new Float32Array(arcs)
const neighbor = new Uint16Array(arcs)
const street = new Uint16Array(arcs)
const names = new Map()
let arc = 0
for (const [i, node] of connected.entries()) {
  xy[2 * i] = node.x
  xy[2 * i + 1] = node.z
  offsets[i] = arc
  for (const [next, edge] of node.edges) {
    if (!names.has(edge.name)) names.set(edge.name, names.size)
    neighbor[arc] = ids.get(next)
    length[arc] = edge.length
    street[arc] = names.get(edge.name) | (edge.major ? 0x8000 : 0)
    arc++
  }
}
offsets[count] = arcs
assert.ok(names.size <= 32768)
const graph = Buffer.concat([
  Buffer.from('SFR1'),
  ...[new Uint32Array([count, arcs]), xy, offsets, length, neighbor, street].map((a) =>
    Buffer.from(a.buffer),
  ),
  Buffer.from(JSON.stringify([...names.keys()])),
])
assert.ok(graph.length < 1_500_000)
mkdirSync(world, { recursive: true })
copyFileSync(new URL('art/addresses.bin', root), new URL('addresses.bin', world))
writeFileSync(new URL('sites.json', world), JSON.stringify(sites))
writeFileSync(new URL('road-graph.bin', world), graph)
console.log({
  addressCount,
  sites: sites.length,
  food: sites.filter((s) => s[1] === 'food').length,
  gas: sites.filter((s) => s[1] === 'gas').length,
  sourceStreets: streets.length,
  streetNames: names.size,
  nodes: count,
  excludedNodes: nodes.length - count,
  edges: arcs / 2,
  graphBytes: graph.length,
})
