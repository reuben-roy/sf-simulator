// Metre coordinates are integral. Keep exact survey order for seeded geometry and saves.
export function packFootprints(houses) {
  const bytes = [83, 70, 1]
  function write(value) {
    if (!Number.isSafeInteger(value) || Math.abs(value) > 0x3fffffff)
      throw new Error('Expected an integral footprint coordinate')
    let n = (value << 1) ^ (value >> 31)
    while (n >= 128) {
      bytes.push((n & 127) | 128)
      n >>>= 7
    }
    bytes.push(n)
  }
  write(houses.length)
  let x = 0,
    z = 0
  for (const house of houses) {
    write(house.length)
    write(house[0])
    write(house[1] - x)
    write(house[2] - z)
    x = house[1]
    z = house[2]
    for (let i = 3; i < house.length; i++)
      write(house[i] - (i > 4 ? house[i - 2] : 0))
  }
  return Uint8Array.from(bytes)
}
