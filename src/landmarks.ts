import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three'
import { project } from './terrain'

type Ground = (x: number, z: number) => number
const point = (x: number, y: number, z: number) => new Vector3(x, y, z)
const tau = Math.PI * 2
const directions = [-1, 1]
const stone = 0xd1cdc1
const ivory = 0xeee9d9
const mortar = 0x9a9c97
const slate = 0x526168
const shadow = 0x32464e
const copper = 0x617d79
const brass = 0xc69a50
const cream = 0xffefc8
const orange = 0xc85437
const oxide = 0x973b29
const beacon = 0xe86843

// Each landmark is a single static batch, so the camera can cull it independently.
class Model {
  private positions: number[] = []
  private colors: number[] = []
  private ink = new Color()
  originX = 0
  get count(){return this.positions.length/3}

  tri(a: Vector3, b: Vector3, c: Vector3, color: number) {
    this.positions.push(
      this.originX + a.x,
      a.y,
      a.z,
      this.originX + b.x,
      b.y,
      b.z,
      this.originX + c.x,
      c.y,
      c.z,
    )
    const { r, g, b: blue } = this.ink.setHex(color)
    this.colors.push(r, g, blue, r, g, blue, r, g, blue)
  }

  face(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: number) {
    this.tri(a, b, c, color)
    this.tri(c, d, a, color)
  }

  join(a: Vector3[], b: Vector3[], color: number, capped = true) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.face(a[i], a[j], b[j], b[i], color)
      if (capped && i > 0 && j !== 0) {
        this.tri(a[0], a[j], a[i], color)
        this.tri(b[0], b[i], b[j], color)
      }
    }
  }

  box(
    x: number,
    low: number,
    z: number,
    width: number,
    high: number,
    depth: number,
    color: number,
    topWidth = width,
    topDepth = depth,
  ) {
    const rectangle = (y: number, w: number, d: number) => [
      point(x + w / 2, y, z + d / 2),
      point(x + w / 2, y, z - d / 2),
      point(x - w / 2, y, z - d / 2),
      point(x - w / 2, y, z + d / 2),
    ]
    this.join(
      rectangle(low, width, depth),
      rectangle(high, topWidth, topDepth),
      color,
    )
  }

  beam(
    start: Vector3,
    end: Vector3,
    width: number,
    color: number,
    depth = width,
  ) {
    const axis = end.clone().sub(start).normalize()
    const ref = Math.abs(axis.y) > 0.99 ? point(1, 0, 0) : point(0, 1, 0)
    const side = ref.cross(axis).setLength(width / 2)
    const up = axis
      .clone()
      .cross(side)
      .setLength(depth / 2)
    const section = (p: Vector3) => [
      p.clone().add(side).add(up),
      p.clone().sub(side).add(up),
      p.clone().sub(side).sub(up),
      p.clone().add(side).sub(up),
    ]
    this.join(section(start), section(end), color)
  }

  drum(
    low: number,
    high: number,
    base: number,
    top: number,
    color: number,
    count = 16,
  ) {
    this.join(ring(low, base, count), ring(high, top, count), color)
  }

  mesh(material: MeshLambertMaterial) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return new Mesh(g, material)
  }
}

function radial(radius: number, angle: number, y: number) {
  return point(radius * Math.sin(angle), y, radius * Math.cos(angle))
}
function ring(y: number, r: number, n: number) {
  return Array.from({ length: n }, (_, i) => radial(r, (i * tau) / n, y))
}

function pyramid(m: Model) {
  m.box(0, -8, 0, 59, 2, 59, stone)
  m.box(0, 2, 0, 38, 19, 38, shadow)
  for (const sign of directions) {
    for (let i = -24; i < 24; i += 8) {
      const y = (i / 8) % 2 ? 2 : 19
      m.beam(
        point(i, y, sign * 24),
        point(i + 8, 21 - y, sign * 24),
        2.2,
        ivory,
      )
      m.beam(
        point(sign * 24, y, i),
        point(sign * 24, 21 - y, i + 8),
        2.2,
        ivory,
      )
    }
  }
  const width = (y: number) => (52 * (260 - y)) / 242
  for (let i = 0; i < 44; i++) {
    const low = 18 + 4 * i
    const a = width(low),
      b = width(low + 2.5),
      c = width(low + 4)
    m.box(0, low, 0, a, low + 2.5, a, ivory, b, b)
    m.box(0, low + 2.5, 0, b - 0.4, low + 4, b - 0.4, slate, c - 0.4, c - 0.4)
  }
  for (const s of directions) {
    for (const t of directions) {
      m.beam(point(25 * s, 18, 25 * t), point(6.7 * s, 194, 6.7 * t), 2, ivory)
    }
    m.box(s * 14, 95, 0, 8, 169, 8, stone, 6, 6)
    m.box(s * 14, 169, 0, 6, 175, 6, ivory, 4, 4)
    m.box(s * 17, 117, 0, 1.4, 164, 3, mortar)
  }
  m.box(0, 194, 0, width(194), 258, width(194), 0xf4ede2, 0.6, 0.6)
  m.drum(258, 260, 0.7, 0.45, beacon, 6)
}

function salesforce(m: Model) {
  const section = (y: number) => {
    const r = 36 - 12 * (y / 326) ** 2
    const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.64
    return Array.from({ length: 24 }, (_, i) => {
      const a = (i * tau) / 24
      return point(square(Math.sin(a)) * r, y, square(Math.cos(a)) * r)
    })
  }
  m.box(0, -8, 0, 76, 3, 76, mortar)
  m.join(section(3), section(12), shadow)
  const glass = [0x587b85, 0x678a95, 0x799ba6, 0x8daab3, 0xa3bbc0]
  for (let i = 0; i < 69; i++) {
    const h = 12 + ((326 - 12) * i) / 69
    const next = 12 + ((326 - 12) * (i + 1)) / 69
    const crown = i >= 61
    const a = section(h),
      b = section(next - (crown ? 1.7 : 0.85)),
      c = section(next)
    m.join(a, b, crown ? 0xbaccd0 : glass[Math.floor(i / 13)], false)
    m.join(b, c, crown ? ivory : 0xc0cccb, false)
  }
  const rim = section(326)
  for (let i = 1; i < rim.length - 1; i++)
    m.tri(rim[0], rim[i], rim[i + 1], 0xd4dedd)
  for (const a of ring(3, 33, 12)) m.beam(a, point(a.x, 12, a.z), 1.3, stone)
}

function sutro(m: Model) {
  const levels = [
    [0, 34],
    [46, 27],
    [93, 21],
    [141, 16],
    [188, 20],
    [233, 27],
  ]
  const leg = (i: number, j: number) =>
    radial(levels[i][1], (j * tau) / 3, levels[i][0])
  for (let i = 0; i < levels.length; i++) {
    const color = i % 2 ? ivory : orange
    for (let j = 0; j < 3; j++) {
      const p = leg(i, j),
        q = leg(i, j + 1)
      if (i === 0) m.box(p.x, -14, p.z, 11, 5, 11, mortar, 7, 7)
      else {
        m.beam(p, q, 3.4, color)
        m.beam(p.clone().setY(p.y - 4), q.clone().setY(q.y - 4), 1.6, color)
      }
      if (i < levels.length - 1) {
        const top = leg(i + 1, j)
        const middle = p.clone().lerp(top, 0.5)
        m.beam(p, middle, 4.2, color)
        m.beam(middle, top, 4.2, color === orange ? ivory : orange)
        m.beam(p, leg(i + 1, j + 1), 1.25, 0x8c8882)
        m.beam(q, top, 1.25, 0x8c8882)
      } else {
        for (let k = 0; k < 7; k++) {
          const w = 4.3 - k * 0.42
          m.box(
            p.x,
            233 + k * 9,
            p.z,
            w,
            242 + k * 9,
            w,
            k % 2 ? ivory : orange,
            w - 0.42,
            w - 0.42,
          )
        }
        m.box(p.x, 296, p.z, 1.65, 298, 1.65, beacon)
      }
    }
  }
  m.drum(229, 233, 26, 26, oxide, 3)
  m.drum(232, 240, 8, 8, stone, 6)
  m.box(0, -14, 0, 27, 7, 19, mortar)
}

function coit(m: Model) {
  m.drum(-12, 1, 24, 23, mortar)
  m.drum(1, 8, 16, 16, stone)
  m.drum(8, 9, 17, 17, ivory)
  m.drum(9, 51, 10, 8.7, stone)
  for (let i = 0; i < 16; i++) {
    const angle = (i * tau) / 16
    m.beam(radial(10, angle, 9), radial(8.7, angle, 51), 1, ivory)
  }
  m.drum(51, 54, 9, 11.3, ivory)
  m.drum(54, 62, 9.7, 9.7, shadow)
  for (const p of ring(54, 10, 12)) m.box(p.x, 54, p.z, 2, 62, 2, stone)
  m.drum(62, 64, 11.6, 11.6, ivory)
  m.drum(64, 64.2, 8.8, 8.8, slate)
}

function cityHall(m: Model) {
  m.box(0, -10, 0, 88, 3, 130, mortar)
  m.box(0, 3, 0, 78, 23, 124, stone)
  m.box(0, 23, 0, 80, 25, 126, ivory)
  m.box(0, 25, 0, 77, 29, 123, slate, 68, 114)
  for (const z of [-48, 0, 48]) {
    m.box(0, 3, z, 83, 25, 23, stone)
    m.box(0, 25, z, 85, 27, 25, ivory)
  }
  for (const s of directions) {
    for (const z of [-48, 0, 48]) {
      m.box(s * 41.6, 6, z, 0.5, 22, 21, slate)
      for (let i = -10; i <= 10; i += 4)
        m.box(s * 42.2, 6, z + i, 1.7, 23, 1.8, ivory)
    }
    for (let i = -33; i <= 33; i += 4)
      if (Math.abs(i) > 13) {
        m.box(s * 39.1, 6, i, 0.3, 13, 2.5, slate)
        m.box(s * 39.1, 15, i, 0.3, 21, 2.5, slate)
      }
    for (let i = 0; i < 4; i++) m.box(s * (42 + i), 0, 0, 2, 5.5 - i, 24, stone)
  }
  m.drum(26, 31, 25, 24, stone)
  m.drum(31, 34, 25, 25, ivory)
  m.drum(34, 47, 19, 19, slate)
  for (const p of ring(34, 20, 24)) m.beam(p, p.clone().setY(47), 2.9, stone)
  m.drum(47, 50, 22, 22, ivory)
  m.drum(50, 54, 20, 19, stone)
  const profile = [
    [54, 19],
    [62, 18],
    [70, 15],
    [76, 10],
    [79, 5],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i - 1],
      [y1, r1] = profile[i]
    m.drum(y0, y1, r0, r1, copper, 24)
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12
      m.beam(radial(r0, a, y0), radial(r1, a, y1), 0.9, brass)
    }
  }
  m.drum(79, 81, 6, 6, brass)
  m.drum(81, 86, 4, 4, ivory, 8)
  m.drum(86, 90, 5, 0.9, copper)
  m.drum(90, 94, 0.9, 0.4, brass, 8)
}

function ferry(m: Model) {
  m.box(0, -9, 0, 44, 3, 200, mortar)
  m.box(0, 3, 0, 36, 16, 194, stone)
  m.box(0, 16, 0, 38, 17, 196, ivory)
  m.box(0, 17, 0, 37, 24, 196, copper, 7, 186)
  m.box(0, 24, 0, 8, 25, 187, slate)
  for (const s of directions) {
    for (let i = -90; i <= 90; i += 6)
      if (Math.abs(i) > 9) {
        const x = s * 18.2
        m.box(x, 3, i, 0.5, 10, 4.2, shadow)
        m.box(x, 10, i, 0.5, 11.5, 4.2, shadow, 0.5, 2.4)
        m.box(x, 12.6, i, 0.5, 15, 4.2, slate)
      }
  }
  // The clock projects toward the Embarcadero, west of the ferry hall's roofline.
  m.originX = -14
  m.box(0, -6, 0, 23, 4, 26, mortar)
  m.box(0, 3, 0, 21, 53, 21, ivory)
  for (const z of [-6, 0, 6]) {
    m.box(-10.6, 3, z, 0.6, 12, 4.5, shadow)
    m.box(-10.6, 12, z, 0.6, 14, 4.5, shadow, 0.6, 1.3)
    m.box(-10.6, 15, z, 0.6, 19, 3, slate)
  }
  m.box(-11, 9, 0, 6, 9.6, 23, copper)
  for (const z of [-10, 10]) m.box(-13.5, 2, z, 0.8, 9, 0.8, slate)
  for (let i = 0; i < 4; i++) {
    const n = radial(1, (i * tau) / 4, 0),
      right = point(n.z, 0, -n.x)
    const front = (x: number, y: number, z: number) =>
      n.clone().multiplyScalar(z).addScaledVector(right, x).setY(y)
    for (let j = -1; j <= 1; j++) {
      m.beam(front(4 * j, 24, 10.5), front(4 * j, 36, 10.5), 2.7, slate, 1)
      m.beam(front(4 * j, 54, 8), front(4 * j, 63, 8), 1.8, ivory)
    }
    const clock = (a: number, r: number, z: number) =>
      front(Math.sin(a) * r, 44 + Math.cos(a) * r, z)
    for (let k = 0; k < 24; k++) {
      const a = (k * tau) / 24,
        b = ((k + 1) * tau) / 24
      m.tri(
        front(0, 44, 10.7),
        clock(b, 5.8, 10.7),
        clock(a, 5.8, 10.7),
        shadow,
      )
      m.tri(front(0, 44, 10.8), clock(b, 5.1, 10.8), clock(a, 5.1, 10.8), cream)
      if (k % 2 === 0) m.beam(clock(a, 4.2, 11), clock(a, 4.9, 11), 0.4, shadow)
    }
    m.beam(front(0, 44, 11.2), clock(-tau / 6, 3.1, 11.2), 0.6, shadow)
    m.beam(front(0, 44, 11.2), clock(tau / 6, 4, 11.2), 0.43, shadow)
  }
  for (const h of [21, 37, 51]) m.box(0, h, 0, 23, h + 1.6, 23, stone)
  m.box(0, 53, 0, 15, 63, 15, slate)
  m.box(0, 63, 0, 19, 65, 19, ivory)
  m.box(0, 65, 0, 17, 69, 17, copper, 5, 5)
  m.drum(69, 73, 3, 1.2, ivory, 8)
  m.drum(73, 76, 0.7, 0.35, brass, 6)
}

export type Span={kind:'pylon'|'bridge'|'cable'|'viaduct'|'anchor';first:number;count:number;start:number;end:number;y:number;next:number;w:number;h:number;links?:number[]}
function suspension(m: Model, gate: boolean, terrainAt: (z: number) => number, sections?:Span[]) {
  let first=0
  const mark=(kind:Span['kind'],start:number,end:number,y:number,next:number,w:number,h:number,links?:number[])=>{
    if(sections&&m.count>first)sections.push({kind,first,count:m.count-first,start,end,y,next,w,h,links})
    first=m.count
  }
  // Local z runs from San Francisco to the far anchorage. Each main cable
  // follows a parabolic span, with shorter backstays down to its anchors.
  const half = gate ? 640 : 352
  const side = gate ? 343 : 354
  const width = gate ? 32 : 30
  const halfDeck = width / 2
  const tower = gate ? 227 : 143
  const centers = gate ? [0] : [-706, 706]
  const length = centers.at(-1)! + half + side
  const frame = gate ? orange : 0x7f919a
  const girder = gate ? oxide : 0x5d717c
  const cable = gate ? 0xb7472d : 0x6d818b
  const roadway = gate ? 75 : 68
  const sag = gate ? 5 : 3
  const floor = gate ? 9 : 11
  const deck = (z: number) =>
    roadway - sag * ((gate ? z : Math.abs(z) - 706) / (half + side)) ** 2
  const offset = halfDeck + 2.6

  const lane = (
    a: number,
    b: number,
    low: number,
    high: number,
    braces: boolean,
  ) => {
    const along = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: number,
    ) => {
      m.beam(point(x, low + y, a), point(x, high + y, b), w, color, h)
    }
    along(0, -1, width, 2, slate)
    along(0, 0.12, 0.52, 0.24, gate ? brass : stone)
    if (braces) along(0, 1 - floor, width - 2, 2, girder)
    for (const s of directions) {
      const edge = s * (halfDeck - 0.4)
      along(edge, 0.3, 1, 1.9, frame)
      if (braces) {
        m.beam(
          point(edge, low - 1, a),
          point(edge, (low + high) * 0.5 - floor + 1, (a + b) / 2),
          1.2,
          frame,
        )
        m.beam(
          point(edge, (low + high) * 0.5 - floor + 1, (a + b) / 2),
          point(edge, high - 1, b),
          1.2,
          frame,
        )
      }
    }
  }

  for (const center of centers) {
    for (const sideSign of directions) {
      const z = center + half * sideSign
      const y = deck(z)
      m.box(0, -13, z, 64, 7, 35, mortar, 59, 31)
      m.box(0, 7, z, 57, 11, 29, stone)
      for (const s of directions) {
        const x = s * offset
        m.box(x, 10, z, 10, tower, 15, frame, 6, 8)
        if (gate)
          for (const r of directions) {
            m.box(x, 14, z + r * 5, 2, tower - 3, 2, oxide, 1.5, 1.5)
          }
        m.box(x, tower - 2, z, 7, tower, 10, frame)
        m.box(x, tower, z, 1.6, tower + 1.2, 1.6, beacon)
      }
      m.box(0, y - floor - 7, z, offset * 2 + 4, y - floor, 11, frame)
      if (gate) {
        for (const h of [21, 42, 97, 126, 154, 181, 206, 221]) {
          m.box(0, h, z, offset * 2, h + 5, 7, frame)
          m.box(0, h, z, offset * 2, h + 1.3, 8, oxide)
        }
      } else {
        for (const [bottom, top] of [
          [10, 49],
          [77, 106],
          [106, 139],
        ]) {
          for (const s of directions)
            m.beam(
              point(-offset * s, bottom, z),
              point(offset * s, top, z),
              3,
              frame,
            )
          m.box(0, top - 1, z, offset * 2, top + 2, 6, frame)
        }
      }
      mark('pylon',z-6,z+6,0,0,offset*2+9,tower)
    }
    const height = (distance: number) => {
      if (distance <= half)
        return roadway + 7 + (tower - 2 - roadway - 7) * (distance / half) ** 2
      const v = (distance - half) / side
      return (
        (tower - 2) * (1 - v) +
        (deck(center + half + side) + 3) * v -
        (gate ? 60 : 36) * v * (1 - v)
      )
    }
    const spans = [
      [-half - side, -half, 12],
      [-half, half, gate ? 48 : 26],
      [half, half + side, 12],
    ]
    for (const [left, right, count] of spans) {
      for (let i = 0; i < count; i++) {
        const a = left + ((right - left) * i) / count
        const b = left + ((right - left) * (i + 1)) / count
        const y0 = deck(center + a),
          y1 = deck(center + b)
        lane(center + a, center + b, y0, y1, true)
        const ends=[center+left,center+right].map(p=>Math.abs(p-center)===half?p:NaN)
        mark('bridge',center+a,center+b,y0,y1,width,floor,ends)
        for (const s of directions) {
          const x = s * halfDeck
          const p = point(x, height(Math.abs(a)), center + a)
          const q = point(x, height(Math.abs(b)), center + b)
          m.beam(p, q, gate ? 2.8 : 2.1, cable)
          if (i > 0)
            m.beam(point(x, y0 - 1, center + a), p, gate ? 1.2 : 1, frame)
        }
        mark('cable',center+a,center+b,y0,y1,width,floor,ends)
      }
    }
  }
  if (!gate) {
    m.box(0, -10, 0, 51, deck(0) + 7, 42, mortar, 43, 32)
    mark('anchor',-21,21,0,0,51,deck(0)+7)
  }
  for (const s of directions) {
    const end = gate ? (s < 0 ? 1340 : 1200) : s < 0 ? 1850 : 1570
    const start = length * s
    const lip = deck(start)
    const finish = terrainAt(end * s) + 0.4
    m.box(0, -10, start, 49, lip - 1, 40, mortar, 41, 35)
    mark('anchor',start-20,start+20,0,0,49,lip-1)
    const count = Math.ceil((end - length) / 65)
    for (let i = 0; i < count; i++) {
      const a = start + (s * (end - length) * i) / count
      const b = start + (s * (end - length) * (i + 1)) / count
      const y = lip + ((finish - lip) * i) / count
      const next = lip + ((finish - lip) * (i + 1)) / count
      lane(a, b, y, next, false)
      const base = terrainAt(a) - 10
      if (i > 0 && y - 2 > base) {
        m.box(0, base, a, 14, y - 2, 8, mortar)
        m.box(0, y - 6, a, 29, y - 2, 9, stone)
      }
      mark('viaduct',a,b,y,next,width,2)
    }
  }
}

function site(
  name: string,
  lon: number,
  lat: number,
  r: number,
  angle: number,
  draw: (m: Model) => void,
) {
  const [x, z] = project([lon, lat])
  return { name, x, z, r, angle, draw }
}

// Centers follow the corresponding SF building footprints, rounded to six decimal places.
const buildings = [
  site('Transamerica Pyramid', -122.402765, 37.795171, 43, 0.16, pyramid),
  site('Salesforce Tower', -122.396894, 37.789784, 55, 0.785, salesforce),
  site('Sutro Tower', -122.452844, 37.755252, 50, 0, sutro),
  site('Coit Tower', -122.405848, 37.802432, 34, 0, coit),
  site('Ferry Building', -122.393413, 37.795541, 104, 0.638, ferry),
  site('San Francisco City Hall', -122.419215, 37.77927, 84, 0.16, cityHall),
]
export const landmarkSites: { x: number; z: number; r: number }[] =
  buildings.map(({ x, z, r }) => ({
    x,
    z,
    r,
  }))

export function landmarks(ground: Ground = () => 0, sections?:Map<BufferGeometry,Span[]>): Group {
  const group = new Group()
  group.name = 'San Francisco landmarks'
  const material = new MeshLambertMaterial({ vertexColors: true })
  for (const { name, x, z, angle, draw } of buildings) {
    const model = new Model()
    draw(model)
    const mesh = model.mesh(material)
    mesh.name = name
    mesh.position.set(x, ground(x, z), z)
    mesh.rotation.y = angle
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
  }
  const bridges = [
    {
      name: 'Golden Gate Bridge',
      center: project([-122.47845, 37.8196]),
      angle: -3.04,
      gate: true,
    },
    {
      name: 'Bay Bridge · Western Crossing',
      center: project([-122.377805, 37.7982]),
      angle: 2.438,
      gate: false,
    },
  ]
  for (const {
    name,
    center: [x, z],
    angle,
    gate,
  } of bridges) {
    const model = new Model()
    const spans:Span[]|undefined=sections?[]:undefined
    suspension(model, gate, (t) =>
      ground(x + Math.sin(angle) * t, z + Math.cos(angle) * t),spans,
    )
    const mesh = model.mesh(material)
    if(spans)sections!.set(mesh.geometry,spans)
    mesh.position.set(x, 0, z)
    mesh.rotation.y = angle
    mesh.name = name
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

const bases = [
  [30, 30],
  [34, 34],
  [12, 12],
  [17, 17],
  [22, 100],
  [44, 65],
]
export const landmarkBounds=buildings.map((b,i)=>({p:[b.x,b.z] as [number,number],angle:b.angle,width:bases[i][0],length:bases[i][1],reason:'Landmark'}))
export function insideLandmark(x: number, z: number) {
  return buildings.some((b, i) => {
    const dx = x - b.x,
      dz = z - b.z,
      c = Math.cos(b.angle),
      s = Math.sin(b.angle)
    return (
      Math.abs(dx * c - dz * s) < bases[i][0] &&
      Math.abs(dx * s + dz * c) < bases[i][1]
    )
  })
}
