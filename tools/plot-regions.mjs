import { gzipSync, gunzipSync } from 'node:zlib'

// Split on 128 m cell boundaries. Within-cell order controls seeded vegetation.
export function plotRegions(compressed) {
  const data = gunzipSync(compressed)
  if (data.length % 5) throw Error('Incomplete tree survey')
  const bay = [],
    rest = []
  for (let i = 0; i < data.length; i += 5) {
    const x = data.readInt16LE(i) / 2,
      z = data.readInt16LE(i + 2) / 2
    const region = x >= 0 && z < -1024 ? bay : rest
    for (let j = i; j < i + 5; j++) region.push(data[j])
  }
  return [bay, rest].map((bytes) =>
    gzipSync(Uint8Array.from(bytes), { level: 9 }),
  )
}
