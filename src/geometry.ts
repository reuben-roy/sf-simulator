import {glassPixels,type HomePane} from './home-panes'
import {residentialPaint} from './door-paint'
import * as T from 'three'
import { ground, seeded } from './terrain'
export type V = [number, number, number]
const color = new T.Color()
const leafShape = new T.DodecahedronGeometry(1, 0).getAttribute('position')
export const surface = (x: number, z: number, h = 0): V => [
  x,
  ground(x, z) + h,
  z,
]

export type Section={geometry:T.BufferGeometry;material:T.Material;first:number;count:number}
export type Parts=Map<object,Section[]>

// City geometry is batched into a handful of meshes per neighborhood.
export class Batch {
  // Optional ownership of contiguous triangle runs. The ordinary game keeps
  // the original batches and pays no per-building draw or allocation cost.
  private slices?:{owner:object;parts:Parts;first:number;count:number}[]
  get count(){return this.used/8}
  mark(owner:object,parts:Parts,first:number){
    if(this.count>first)(this.slices??=[]).push({owner,parts,first,count:this.count-first})
  }
  lights:V[]=[]
  homes:HomePane[]=[]
  panes:import('./shop-pixels').Pane[]=[]
  private values = new Float32Array(8 * 2048)
  private used = 0
  private tint = -1
  private cr = 0
  private cg = 0
  private cb = 0
  put(v: V, c: number, u = 0, w = 0) {
    const i = this.used
    if (i === this.values.length) {
      const larger = new Float32Array(this.values.length * 2)
      larger.set(this.values)
      this.values = larger
    }
    if (this.tint !== c) {
      color.setHex(c)
      this.tint = c
      this.cr = color.r
      this.cg = color.g
      this.cb = color.b
    }
    const a = this.values
    a[i] = v[0]
    a[i + 1] = v[1]
    a[i + 2] = v[2]
    a[i + 3] = this.cr
    a[i + 4] = this.cg
    a[i + 5] = this.cb
    a[i + 6] = u
    a[i + 7] = w
    this.used = i + 8
  }
  tri(a: V, b: V, c: V, tint: number) {
    this.put(a, tint)
    this.put(b, tint)
    this.put(c, tint)
  }
  quad(
    a: V,
    b: V,
    c: V,
    d: V,
    tint: number,
    s = 1,
    t = 1,
    base = 0,
    offset = 0,
  ) {
    this.put(a, tint, offset, base)
    this.put(b, tint, offset + s, base)
    this.put(c, tint, offset + s, base + t)
    this.put(c, tint, offset + s, base + t)
    this.put(d, tint, offset, base + t)
    this.put(a, tint, offset, base)
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    dx = 1,
    dz = 0,
    base = true,
  ) {
    const corner = (s: number, t: number): V => [
      x + (s * w * dx - t * d * dz) / 2,
      y,
      z + (s * w * dz + t * d * dx) / 2,
    ]
    const bottom = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
    const top = bottom.map(([x, y, z]): V => [x, y + h, z])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(bottom[i], bottom[j], top[j], top[i], tint)
    }
    this.quad(top[0], top[1], top[2], top[3], tint)
    if (base) this.quad(bottom[0], bottom[1], bottom[2], bottom[3], tint)
  }
  bush(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
  ) {
    for (let i = 0; i < leafShape.count; i++) {
      this.put(
        [
          x + w * leafShape.getX(i),
          y + h * leafShape.getY(i),
          z + d * leafShape.getZ(i),
        ],
        tint,
      )
    }
  }
  rod(a: V, b: V, r: number, tint: number, steps = 5, end = r) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const axis = new T.Vector3(
      0,
      Math.abs(dir.y) > 0.9 ? 0 : 1,
      Math.abs(dir.y) > 0.9 ? 1 : 0,
    )
      .cross(dir)
      .normalize()
    const axisB = dir.clone().cross(axis)
    const point = (i: number, base: V, r: number): V => {
      const u = Math.cos((i * 2 * Math.PI) / steps) * r,
        v = Math.sin((i * 2 * Math.PI) / steps) * r
      return [
        base[0] + u * axis.x + v * axisB.x,
        base[1] + u * axis.y + v * axisB.y,
        base[2] + u * axis.z + v * axisB.z,
      ]
    }
    for (let i = 0; i < steps; i++)
      this.quad(
        point(i, a, r),
        point(i + 1, a, r),
        point(i + 1, b, end),
        point(i, b, end),
        tint,
      )
  }
  mesh(material: T.Material, shadows = true) {
    const g = new T.BufferGeometry()
    const count = this.used / 8
    const positions = new Float32Array(count * 3)
    const colors = new Uint8Array(count * 3)
    const normals = new Int16Array(count * 3)
    const uv =
      'map' in material && material.map ? new Float32Array(count * 2) : null
    const a = this.values
    for (let i = 0, j = 0, k = 0; i < this.used; i += 8, j += 3, k += 2) {
      positions[j] = a[i]
      positions[j + 1] = a[i + 1]
      positions[j + 2] = a[i + 2]
      colors[j] = Math.round(a[i + 3] * 255)
      colors[j + 1] = Math.round(a[i + 4] * 255)
      colors[j + 2] = Math.round(a[i + 5] * 255)
      if (uv) {
        uv[k] = a[i + 6]
        uv[k + 1] = a[i + 7]
      }
      if (i % 24 === 0) {
        const ax = a[i + 8] - a[i],
          ay = a[i + 9] - a[i + 1],
          az = a[i + 10] - a[i + 2]
        const bx = a[i + 16] - a[i],
          by = a[i + 17] - a[i + 1],
          bz = a[i + 18] - a[i + 2]
        const nx = ay * bz - az * by,
          ny = az * bx - ax * bz,
          nz = ax * by - ay * bx
        const inv = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
        for (let n = j; n < j + 9; n += 3) {
          normals[n] = nx * inv
          normals[n + 1] = ny * inv
          normals[n + 2] = nz * inv
        }
      }
    }
    g.setAttribute('position', new T.BufferAttribute(positions, 3))
    g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
    g.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    this.used = 0
    if (this.values.length > 32768) this.values = new Float32Array(8 * 2048)
    if(this.slices){
      for(const {owner,parts,first,count} of this.slices){
        let list=parts.get(owner)
        if(!list)parts.set(owner,list=[])
        list.push({first,count,geometry:g,material})
      }
      this.slices=undefined
    }
    const m = new T.Mesh(g, material)
    if(this.panes.length){m.userData.panes=this.panes;this.panes=[]}
    m.castShadow = shadows
    m.receiveShadow = true
    return m
  }
}
export function texture(
  draw: (c: CanvasRenderingContext2D) => void,
  w: number,
  h: number,
) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function frontages(): T.CanvasTexture {
  // Eight strips share the same material, so house numbers, individual
  // painted doors and hundreds of lit windows cost one textured draw call.
  const cache = frontages as { atlas?: T.CanvasTexture }
  if (cache.atlas) return cache.atlas.clone()
  cache.atlas = texture(
    (c) => {
      const random = seeded(28347)
      const fill = (
        color: string | CanvasGradient,
        x: number,
        y: number,
        w: number,
        h: number,
      ) => {
        c.fillStyle = color
        c.fillRect(x, y, w, h)
      }
      const fade = (
        a: string,
        b: string,
        x: number,
        y: number,
        w: number,
        h: number,
        horizontal = false,
      ) => {
        const gradient = c.createLinearGradient(
          x,
          y,
          x + (horizontal ? w : 0),
          y + (horizontal ? 0 : h),
        )
        gradient.addColorStop(0, a)
        gradient.addColorStop(1, b)
        fill(gradient, x, y, w, h)
      }
      const bevel = (x: number, y: number, w: number, h: number, depth = 3) => {
        fill('#060f214e', x, y, w, depth)
        fill('#10192345', x, y, depth, h)
        fill('#fffdeb63', x, y + h - depth, w, depth)
        fill('#ffffff42', x + w - depth, y, depth, h)
      }
      const stone = '#eae7db',
        dark = '#2b3a41',
        white = '#fffef6'
      function glass(
        x: number,
        y: number,
        w: number,
        h: number,
        style: number,
      ) {
        c.save()
        c.beginPath()
        c.rect(x, y, w, h)
        c.clip()
        const lit = style !== 3 && random() > 0.8
        fade(
          lit ? '#deaa6e' : '#98b5c3',
          lit ? '#f7d59b' : '#506573',
          x,
          y,
          w,
          h,
        )
        for (let i = 0; i < 5; i++) {
          const u = x + (i * w) / 5,
            top = y + h * (0.26 + random() * 0.28)
          fill(lit ? '#85553666' : '#1a2d3cc9', u, top, w * 0.216, h)
          fill('#d2dce03b', u, top, w * 0.216, 3)
          for (let j = 0; j < 5; j++)
            fill(
              random() > 0.83 ? '#fce0a257' : '#8db8c038',
              u + 4,
              top + 10 + j * 18,
              w * 0.09,
              9,
            )
        }
        fade('#1b272e00', lit ? '#472614af' : '#0d1c2dcc', x, y, w, h)
        if (style !== 3) {
          const curtain = ['#cec5ad', '#e7d7bd', '#c4d2ca', '#bdc3c0'][
            Math.floor(random() * 4)
          ]
          if (random() > 0.3) {
            fade('#303d4a85', '#1620220a', x, y, w, h * 0.7)
            for (const right of [false, true]) {
              const sw = w * (0.09 + random() * 0.18),
                u = right ? x + w - sw : x
              fill(curtain + 'ca', u, y, sw, h)
              for (let j = 0; j < sw; j += 6) fill('#303b4a26', u + j, y, 2, h)
            }
          }
          const drop = random() ** 2 * h * 0.67 + 11
          fill(curtain, x, y, w, drop)
          for (let u = y + 5; u < y + drop; u += 5)
            fill('#080b222d', x, u, w, 1)
          fill('#b1a998', x, y + drop - 2, w, 2)
          if (random() > 0.55) {
            const u = x + w * (0.2 + 0.6 * random())
            for (let k = 0; k < 9; k++) {
              c.fillStyle = '#455841'
              c.beginPath()
              c.ellipse(
                u + random() * 16 - 8,
                y + h - 19 - random() * 14,
                5,
                10,
                random() * 3,
                0,
                Math.PI * 2,
              )
              c.fill()
            }
            fill('#ad674a', u - 9, y + h - 14, 18, 14)
            fill('#ce825a', u - 11, y + h - 16, 22, 5)
          }
        }
        c.fillStyle = '#f2f8f726'
        c.beginPath()
        c.moveTo(x, y + h * 0.16)
        c.lineTo(x + w, y - h * 0.13)
        c.lineTo(x + w, y + h * 0.12)
        c.lineTo(x, y + h * 0.41)
        c.fill()
        fade('#0a121c99', '#0f1a2300', x, y, w, 18)
        fade('#0a121c88', '#0f1a2300', x, y, 10, h, true)
        c.restore()
      }
      for (let band = 0; band < 8; band++)
        for (let i = 0; i < 8; i++) {
          c.save()
          c.translate(i * 256, (7 - band) * 256)
          c.beginPath()
          c.rect(0, 0, 256, 256)
          c.clip()
          fill(white, 0, 0, 256, 256)
          if (band === 0 || band === 7) {
            for (let y = 0; y < 256; y += 10) {
              fill('#26364426', 0, y, 256, 1.45)
              fill('#ffffffa9', 0, y + 2, 256, 1)
            }
          }
          if (band === 3) {
            const brick = i >= 4
            if (brick) {
              fill('#9a7661', 0, 0, 256, 256)
              for (let row = 0; row < 27; row++)
                for (let j = -1; j < 12; j++)
                  fill(
                    random() > 0.5 ? '#be8977' : '#ab7663',
                    j * 23 + (row % 2) * 11,
                    row * 10,
                    22,
                    9,
                  )
            } else fill('#40535a', 0, 0, 256, 256)
            const x = brick ? 18 : 4,
              y = brick ? 33 : 10,
              w = 256 - 2 * x,
              h = brick ? 175 : 221
            glass(x, y, w, h, band)
            const color = brick ? '#293a3e' : '#6e8890'
            const n = brick ? 4 : 3
            for (let j = 1; j < n; j++)
              fill(color, x + (w * j) / n - 2, y, 4, h)
            for (const j of brick ? [0.25, 0.5, 0.75] : [0.2])
              fill(color, x, y + h * j - 2, w, 4)
            if (brick) {
              fill(stone, x - 6, y - 9, w + 12, 8)
              fill(stone, x - 6, y + h, w + 12, 7)
            }
            if (!brick) fill('#25383d', 0, 246, 256, 10)
          } else if (band === 2 || band === 4 || band === 5 || band === 6) {
            residentialPaint(c,band,i)
          } else {
            const bay = band === 7,
              twin = band === 1 && i % 3 !== 0
            const {w, y, h} = glassPixels(band,i), x = 128 - w / 2
            const surround = i % 4 === 2 ? '#d9dbd3' : white
            fade('#2f3e4c66', '#39465200', x - 18, y - 17, w + 44, h + 62)
            fill('#7b8382', x - 10, y - 10, w + 20, h + 20)
            fill(surround, x - 8, y - 9, w + 16, h + 17)
            fill('#3d494f', x - 3, y - 3, w + 6, h + 6)
            glass(x, y, w, h, band)
            const bars = twin ? 3 : bay ? 1 : 1
            for (let j = 1; j <= bars; j++)
              fill(
                surround,
                x + (w * j) / (bars + 1) - 2,
                y,
                j === 2 && twin ? 9 : 4,
                h,
              )
            fill(surround, x, y + 35, w, 6)
            fill(surround, x, y + 96, w, 5)
            if (bay || i % 3 === 0)
              for (let j = 1; j < 6; j++)
                fill(surround, x + (w * j) / 6, y, 3, 35)
            fill('#7b8382', x - 15, y + h + 10, w + 30, 7)
            fill(white, x - 15, y + h + 5, w + 30, 7)
            if (!bay) {
              fill(white, x - 15, y - 16, w + 30, 8)
              fill('#566568', x - 15, y - 10, w + 30, 3)
            }
            if (bay) bevel(16, 222, 224, 25)
          }
          fade('#202b3a50', '#21314100', 0, 0, 256, 21)
          if (band === 2 || band === 4 || band === 5)
            fade('#252e3900', '#252d386d', 0, 217, 256, 39)
          c.restore()
        }
      const grain = document.createElement('canvas')
      grain.width = grain.height = 128
      const gc = grain.getContext('2d')!
      const noise = gc.createImageData(128, 128)
      for (let i = 0; i < noise.data.length; i += 4) {
        noise.data[i] =
          noise.data[i + 1] =
          noise.data[i + 2] =
            random() < 0.5 ? 0 : 255
        noise.data[i + 3] = random() * 13
      }
      gc.putImageData(noise, 0, 0)
      c.fillStyle = c.createPattern(grain, 'repeat')!
      c.fillRect(0, 0, 2048, 2048)
    },
    2048,
    2048,
  )
  return cache.atlas.clone()
}
