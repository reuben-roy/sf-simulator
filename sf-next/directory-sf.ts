import { SF_DESTINATIONS } from './city-contracts'
import type { CityDirectoryHandle, DirectoryListing } from './gameplay-contracts'
import { loadRoadGraph } from './routing-sf'

type Site = [string, 'food' | 'gas', string, string, string, number, number]
type Run = { street: string; name: string; first: number; end: number }
type Entry = { listing: DirectoryListing; name: string; details: string }
const types: Record<string, string> = {
  street: 'st',
  avenue: 'ave',
  av: 'ave',
  boulevard: 'blvd',
  road: 'rd',
  drive: 'dr',
  alley: 'aly',
  court: 'ct',
  lane: 'ln',
  place: 'pl',
  parkway: 'pkwy',
  terrace: 'ter',
  circle: 'cir',
  square: 'sq',
  north: 'n',
  south: 's',
  east: 'e',
  west: 'w',
  highway: 'hwy',
}
function cleanName(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9½]+/g, ' ')
    .trim()
    .replace(/\b0+(\d+(?:st|rd|th|nd))\b/g, '$1')
    .replace(/\b[a-z]+\b/g, (s) => types[s] ?? s)
}

const cell = (x: number, z: number) => Math.floor(x / 80) + Math.floor(z / 80) * 1024

function rank({ name, details, listing }: Entry, q: string) {
  if (name === q || details === q) return 0
  if (name.startsWith(q) || (listing.kind === 'destination' && details.startsWith(q))) return 1
  if (name.includes(q)) return 2
  if (details.startsWith(q)) return 3
  return details.includes(q) ? 4 : -1
}

function unpack(bytes: ArrayBuffer) {
  const header = new DataView(bytes).getUint32(0, true)
  const [areas, zips, suffixes, rows]: [string[], string[], string[], [string, number][]] =
    JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, header)))
  const data = new DataView(bytes, 4 + header)
  const count = rows.reduce((sum, [, n]) => sum + n, 0)
  if (data.byteLength !== count * 9) throw Error('Incomplete address book')
  const runs: Run[] = []
  const streetId = new Uint16Array(count)
  const next = new Int32Array(count)
  const heads = new Map<number, number>()
  const number = (i: number) => data.getUint16(i * 9, true)
  const suffix = (i: number) => suffixes[data.getUint8(i * 9 + 2)]
  const xAt = (i: number) => data.getInt16(i * 9 + 3, true) / 3
  const zAt = (i: number) => data.getInt16(i * 9 + 5, true) / 3
  let first = 0
  for (const [street, n] of rows) {
    streetId.fill(runs.length, first, first + n)
    runs.push({ street, name: cleanName(street), first, end: first + n })
    first += n
  }
  for (let i = 0; i < count; i++) {
    const key = cell(xAt(i), zAt(i))
    next[i] = heads.get(key) ?? -1
    heads.set(key, i)
  }
  function listing(i: number): DirectoryListing {
    const street = runs[streetId[i]].street
    const label = number(i) + suffix(i) + ' ' + street
    const area = areas[data.getUint8(i * 9 + 7)]
    const zip = zips[data.getUint8(i * 9 + 8)]
    return {
      kind: 'address',
      label,
      address: label,
      street,
      area,
      zip,
      subtitle: [area, zip].filter(Boolean).join(' · '),
      x: xAt(i),
      z: zAt(i),
    }
  }
  function nearest(x: number, z: number) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null
    let best = Infinity,
      found = -1
    const center = cell(x, z)
    function visit(key: number) {
      for (let n = heads.get(key) ?? -1; n !== -1; n = next[n]) {
        const d2 = (xAt(n) - x) ** 2 + (zAt(n) - z) ** 2
        if (d2 < best) {
          best = d2
          found = n
        }
      }
    }
    visit(center)
    for (let r = 1; r <= 16; r++) {
      for (let i = -r; i < r; i++) {
        visit(center + i - r * 1024)
        visit(center - i + r * 1024)
        visit(center - r - i * 1024)
        visit(center + r + i * 1024)
      }
      if (best <= (80 * r) ** 2) return listing(found)
    }
    // In open water or large parks, prune distant cells by their nearest possible door.
    for (const key of heads.keys()) {
      const row = Math.round(key / 1024)
      const dx = Math.max(0, Math.abs((key - row * 1024) * 80 + 40 - x) - 40)
      const dz = Math.max(0, Math.abs(row * 80 + 40 - z) - 40)
      if (dx * dx + dz * dz < best) visit(key)
    }
    return found < 0 ? null : listing(found)
  }
  function search(digits: string, part: string, street: string, limit: number) {
    const matches = street
      ? runs
          .filter((r) => r.name.includes(street))
          .sort(
            (a, b) =>
              Number(b.name.startsWith(street)) - Number(a.name.startsWith(street)) ||
              a.name.length - b.name.length,
          )
      : runs
    const results: DirectoryListing[] = []
    const wanted = Number(digits)
    for (const { first, end } of matches) {
      for (let scale = 1; scale <= 10000 && wanted * scale <= 65535; scale *= 10) {
        let lo = first,
          hi = end
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (number(mid) < wanted * scale) lo = mid + 1
          else hi = mid
        }
        for (let i = lo; i < end && number(i) < (wanted + 1) * scale; i++) {
          if (part && suffix(i) !== part.toUpperCase()) continue
          results.push(listing(i))
          if (results.length >= limit) return results
        }
        if (part || !wanted || !street || results.length) break
      }
    }
    return results
  }
  return { count, nearest, search }
}

function streetListings(graph: Awaited<ReturnType<typeof loadRoadGraph>>) {
  const { names, xy, offsets, neighbor, street, length } = graph
  const longest = new Float32Array(names.length)
  const listings: DirectoryListing[] = []
  for (let u = 0; u < graph.count; u++) {
    for (let a = offsets[u]; a < offsets[u + 1]; a++) {
      const id = street[a] & 0x7fff
      if (length[a] <= longest[id]) continue
      longest[id] = length[a]
      const v = neighbor[a]
      const x = (xy[u * 2] + xy[v * 2]) / 2,
        z = (xy[u * 2 + 1] + xy[v * 2 + 1]) / 2
      listings[id] = {
        kind: 'street',
        label: names[id],
        street: names[id],
        area: 'San Francisco',
        subtitle: 'San Francisco',
        x,
        z,
      }
    }
  }
  return listings
}

export async function createCityDirectory(worldBaseUrl: string): Promise<CityDirectoryHandle> {
  const base = worldBaseUrl.replace(/\/?$/, '/')
  const [sites, streets] = await Promise.all([
    fetch(base + 'sites.json').then((r) => {
      if (!r.ok) throw Error(`Sites: HTTP ${r.status}`)
      return r.json() as Promise<Site[]>
    }),
    loadRoadGraph(base).then(streetListings),
  ])
  const entries: Entry[] = []
  const grid = new Map<number, DirectoryListing[]>()
  function add(listing: DirectoryListing, details = '') {
    entries.push({ listing, name: cleanName(listing.label), details: cleanName(details) })
  }
  for (const { id, name, neighborhood, description, x, z } of SF_DESTINATIONS) {
    add(
      {
        kind: 'destination',
        id,
        label: name,
        subtitle: neighborhood,
        street: name.split(/ · | & /)[0],
        area: neighborhood,
        x,
        z,
      },
      neighborhood + ' ' + description,
    )
  }
  for (const street of streets) add(street)
  for (const [id, kind, label, address, area, x, z] of sites) {
    const street = address
      .replace(/^\d+\w?\s+/, '')
      .replace(/\s+(?:#|Ste |Fl |Unit |Suite ).*$/i, '')
    const listing = {
      kind,
      id,
      label,
      address,
      area,
      street,
      subtitle: address + ' · ' + area,
      x,
      z,
    }
    add(listing, address)
    const key = cell(x, z)
    const bucket = grid.get(key)
    if (bucket) bucket.push(listing)
    else grid.set(key, [listing])
  }

  let addresses: ReturnType<typeof unpack> | undefined
  let pending: Promise<void> | undefined
  const controller = new AbortController()
  async function load() {
    const response = await fetch(base + 'addresses.bin', { signal: controller.signal })
    if (!response.ok || !response.body) throw Error(`Addresses: HTTP ${response.status}`)
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
    const bytes = await new Response(stream).arrayBuffer()
    if (!controller.signal.aborted) addresses = unpack(bytes)
  }

  function search(query: string, limit = 14) {
    const q = cleanName(
      query
        .replace(
          /\s*,?\s*(?:\b(?:san francisco|sf)\b[ ,]*)?(?:\b(?:california|ca)\b[ ,]*)?\b941\d\d(?:-\d{4})?(?:\s+usa)?$/i,
          '',
        )
        .replace(/[, ]+(?:san francisco|sf)(?:[, ]+(?:ca|california))?\s*$/i, ''),
    )
    if (!q || limit <= 0) return []
    const category = /^(gas|gas stations?|fuel|petrol)( near me)?$/.test(q)
      ? 'gas'
      : /^(food|restaurants?|eat|lunch|dinner)( near me)?$/.test(q)
        ? 'food'
        : undefined
    const numbered = /^(\d{1,5})([a-z½]?)(?: (.+))?$/.exec(q)
    const results =
      numbered && addresses
        ? addresses.search(numbered[1], numbered[2], numbered[3] ?? '', limit)
        : []
    if (results.length >= limit) return results
    const ranked: DirectoryListing[][] = [[], [], [], [], []]
    for (const entry of entries) {
      const { listing } = entry
      if (category) {
        if (listing.kind === category) results.push(listing)
        if (results.length >= limit) break
        continue
      }
      const score = rank(entry, q)
      if (score >= 0 && ranked[score].length < limit) ranked[score].push(listing)
    }
    for (const group of ranked) {
      for (const item of group) {
        if (results.length >= limit) return results
        results.push(item)
      }
    }
    return results
  }

  function nearbySites(x: number, z: number, radius: number, kind?: 'food' | 'gas') {
    if (radius < 0 || !Number.isFinite(radius)) return []
    const result: DirectoryListing[] = []
    const d2 = (s: DirectoryListing) => (x - s.x) ** 2 + (z - s.z) ** 2
    function visit(bucket?: DirectoryListing[]) {
      if (bucket)
        for (const s of bucket)
          if ((!kind || kind === s.kind) && d2(s) <= radius * radius) result.push(s)
    }
    const r = Math.ceil(radius / 80),
      center = cell(x, z)
    if (r > 24) {
      for (const bucket of grid.values()) visit(bucket)
    } else {
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) visit(grid.get(center + i + 1024 * j))
    }
    return result.sort((a, b) => d2(a) - d2(b))
  }

  return {
    loadAddresses() {
      if (controller.signal.aborted || addresses) return Promise.resolve()
      return (pending ??= load().finally(() => {
        pending = undefined
      }))
    },
    get addressesReady() {
      return !!addresses
    },
    get totalCount() {
      return entries.length + (addresses?.count ?? 0)
    },
    siteCount: sites.length,
    get addressCount() {
      return addresses?.count ?? 0
    },
    search,
    nearestAddress: (x, z) => addresses?.nearest(x, z) ?? null,
    nearbySites,
    dispose() {
      controller.abort()
      addresses = undefined
      entries.length = 0
      grid.clear()
    },
  }
}
