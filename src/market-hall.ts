import type { RoomKit } from './room-kit'
import type { V } from './geometry'

const brass = 0xc59954,
  enamel = 0x18473e,
  ivory = 0xffe7b6,
  red = 0xb43e24

function mosaic(c: CanvasRenderingContext2D) {
  c.fillStyle = '#947f63'
  c.fillRect(0, 0, 1536, 1024)
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 32; j++) {
      const x = i * 32,
        y = j * 32
      c.fillStyle = ['#e9d4ad', '#e5cfad', '#efdcbb', '#ebd6b4'][
        (i * 7 + j * 31 + i * j) % 4
      ]
      c.fillRect(x + 1, y + 1, 31, 31)
      c.fillStyle = (i + j) % 2 ? '#275649' : '#993e29'
      c.beginPath()
      c.moveTo(x - 6, y)
      c.lineTo(x, y - 6)
      c.lineTo(x + 6, y)
      c.lineTo(x, y + 6)
      c.fill()
    }
  for (const [offset, width] of [
    [96, 15],
    [113, 4],
    [130, 4],
  ]) {
    c.strokeStyle = offset === 113 ? '#b2512c' : '#244c40'
    c.lineWidth = width
    c.strokeRect(384 + offset, offset, 1152 - offset * 2, 1024 - offset * 2)
  }
}

export function marketHall(k: RoomKit) {
  const f = k.carpentry
  const tiles = k.decal(
    [0, 0, 0],
    11.64,
    7.82,
    mosaic,
    [-Math.PI / 2, 0, 0],
    k.static,
    1536,
    1024,
  )
  tiles.material.transparent = false
  for (const z of [-2.22, 0, 2.22])
    f.box([1.37, 3.58, z], [8.79, 0.126, 0.22], enamel)
  for (const x of [-2.74, -0.47, 1.83, 4.165]) {
    const arch = (i: number, dh = 0, dx = 0): V => {
      const t = (i * Math.PI) / 40
      return [x + dx, 2.039 + Math.sin(t) * 1.39 + dh, Math.cos(t) * 3.768]
    }
    f.box([x, 3.46, 0], [0.18, 0.16, 7.59], enamel)
    for (const side of [-1, 1]) {
      f.box([x, 2.76, side * 3.742], [0.22, 1.49, 0.17], enamel)
      f.box([x, 2.065, side * 3.715], [0.29, 0.095, 0.29], brass)
      for (let i = 2; i < 16; i += 2) {
        const n = side === 1 ? i : 40 - i
        const [a, y, z] = arch(n)
        f.rod([a, y, z], [a, 3.44, z], 0.024, enamel)
        f.rod([a + 0.063, y, z], [a + 0.104, y, z], 0.035, brass, 9)
      }
    }
    for (const d of [0, -0.091]) {
      f.path(
        Array.from({ length: 41 }, (_, i) => arch(i, d, d ? 0.042 : 0)),
        d ? 0.022 : 0.091,
        d ? brass : enamel,
        8,
      )
    }
    f.box([x, 3.387, 0], [0.278, 0.302, 0.32], brass)
  }
  for (const side of [-1, 1]) {
    const x = 0.31 + side * 2.847
    f.rod([x, 2.14, -2.417], [x, 3.62, -2.417], 0.018, brass)
    f.rod([x, 2.128, -2.417], [x, 2.403, -3.75], 0.036, enamel)
    f.rod([x, 2.086, -2.417], [x, 2.172, -2.417], 0.051, brass)
  }
  const n = 29,
    w = 5.69 / n
  for (let i = 0; i < n; i++) {
    const x = 0.31 + (i - (n - 1) * 0.5) * w
    const tint = i % 2 ? ivory : red
    f.box([x, 2.271, -3.09], [w, 0.024, 1.382], tint, [0.21, 0, 0])
    f.box([x, 2.068, -2.414], [w, 0.127, 0.033], tint)
    f.oval(
      [x, 2.005, -2.414],
      [w * 0.5, w * 0.47, 0.016],
      tint,
      undefined,
      false,
    )
  }
  f.box([0.31, 2.126, -2.387], [5.72, 0.025, 0.029], brass)
  for (const [z, label] of [
    [-2.21, 'PRODUCE'],
    [2.21, 'BAKERY'],
  ] as const) {
    for (const s of [-1, 1])
      f.rod(
        [1.84, 2.71, z + s * 0.496],
        [1.84, 3.44, z + s * 0.496],
        0.009,
        brass,
      )
    f.box([1.84, 2.536, z], [0.054, 0.39, 1.36], enamel)
    k.decal(
      [1.869, 2.536, z],
      1.34,
      0.37,
      (c) => {
        c.fillStyle = '#20473a'
        c.fillRect(0, 0, 768, 212)
        c.lineWidth = 5
        c.strokeStyle = '#e7b367'
        c.strokeRect(7, 7, 754, 198)
        c.fillStyle = '#ffe8c6'
        c.font = 'bold 91px Georgia'
        c.textAlign = 'center'
        c.fillText(label, 384, 138, 633)
      },
      [0, Math.PI / 2, 0],
      k.static,
      768,
      212,
    )
  }
}
