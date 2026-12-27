export function unpackFootprints(data: Uint8Array): number[][] {
  // Earlier standalone tools embed the original survey as JSON.
  if (data[0] === 91) return JSON.parse(new TextDecoder().decode(data))
  if (data[0] !== 83 || data[1] !== 70 || data[2] !== 1)
    throw Error('Unsupported building survey')
  let p = 3
  function read() {
    let n = 0
    for (let shift = 0; shift <= 28 && p < data.length; shift += 7) {
      const b = data[p++]
      n |= (b & 127) << shift
      if (b < 128) return (n >>> 1) ^ -(n & 1)
    }
    throw Error('Invalid footprint coordinate')
  }
  const count = read()
  if (count < 0 || count > data.length / 4)
    throw Error('Invalid building count')
  let x = 0,
    z = 0
  const houses: number[][] = []
  for (let k = 0; k < count; k++) {
    const length = read()
    if (length < 3 || length > data.length - p)
      throw Error('Invalid footprint length')
    const row = new Array<number>(length)
    row[0] = read()
    row[1] = x += read()
    row[2] = z += read()
    for (let i = 3; i < length; i++) row[i] = read() + (i > 4 ? row[i - 2] : 0)
    houses.push(row)
  }
  if (p !== data.length) throw Error('Trailing footprint data')
  return houses
}
