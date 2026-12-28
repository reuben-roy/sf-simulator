import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, MathUtils, Mesh } from 'three/webgpu'
import { float, positionWorld, texture, vec2 } from 'three/tsl'
import type { MaterialLibrary } from './contracts'
import {
  SOLID_INDEX as M,
  TILE_SIZE,
  VERTEX_ATTRS,
  sampleCityGroundY,
  tileCoord,
  tileKey,
  type CityTerrainData,
  type CityGlobalData,
  type CityMaterialLibrary,
  type FarBuildingRecord,
} from './city-contracts'
import { Batch, box, cross, diff, frame, random, unit, type P, type XY } from './corridor-geometry'

function parksAt(rings: XY[][]) {
  const rows = new Map<number, [XY, XY][]>()
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      const start = Math.floor(Math.min(a[1], b[1]) / 64),
        end = Math.floor(Math.max(a[1], b[1]) / 64)
      for (let j = start; j <= end; j++) {
        let row = rows.get(j)
        if (!row) rows.set(j, (row = []))
        row.push([a, b])
      }
    }
  }
  let lastZ = Infinity
  const crossings: number[] = []
  return (x: number, z: number) => {
    if (z !== lastZ) {
      crossings.length = 0
      for (const [[ax, az], [bx, bz]] of rows.get(Math.floor(z / 64)) ?? []) {
        if (az > z !== bz > z) crossings.push(ax + ((z - az) * (bx - ax)) / (bz - az))
      }
      crossings.sort((a, b) => a - b)
      lastZ = z
    }
    let i = 0
    while (i < crossings.length && x >= crossings[i]) i++
    return i % 2 === 1
  }
}

function terrainTint(inPark: ReturnType<typeof parksAt>, x: number, y: number, z: number): P {
  const noise = Math.sin(x / 92 + z / 41) * Math.cos(z / 127 - x / 67)
  const headland = z < -5300 || (x > 3500 && z < -4100)
  const grass = headland || inPark(x, z) || y > 170 || ((x + 2420) / 540) ** 2 + ((z - 1650) / 890) ** 2 < 1
  const dry = MathUtils.smoothstep(noise + y / 720, -0.65, 0.96)
  const tint: P = grass
    ? [0.18 + dry * 0.32, 0.32 + dry * 0.14, 0.15 + dry * 0.07]
    : [0.46 + noise * 0.04, 0.45 + noise * 0.04, 0.42 + noise * 0.04]
  const crissy = Math.min(-3760 - z, z + 4510, x + 5000, -2740 - x)
  const coast = MathUtils.smoothstep(Math.max(crissy, -7550 - x) + noise * 27, -36, 48)
  if (coast > 0) {
    const sand = coast * (1 - MathUtils.smoothstep(y + noise * 2, 3, 11))
    const wet = MathUtils.smoothstep(y, -1, 3) * 0.29 + 0.71
    tint[0] = MathUtils.lerp(tint[0], 0.94 * wet, sand)
    tint[1] = MathUtils.lerp(tint[1], 0.8 * wet, sand)
    tint[2] = MathUtils.lerp(tint[2], 0.57 * wet, sand)
  }
  return tint
}

type GroundMaterials = CityMaterialLibrary & Pick<MaterialLibrary, 'solidArray' | 'wearMap'>

function groundMaterial(materials: GroundMaterials) {
  const surface = materials.solid.clone()
  const p = positionWorld.xz
  const rotated = vec2(p.dot(vec2(0.8, 0.6)), p.dot(vec2(-0.6, 0.8)))
  const soil = texture(materials.solidArray, rotated.div(13)).depth(float(M.soil).toInt()).r
  const cover = texture(materials.wearMap, rotated.div(183)).r.sub(0.37)
  const mottling = texture(materials.wearMap, p.div(51)).r.sub(0.37)
  const variation = cover.mul(0.63).add(mottling.mul(0.31)).add(soil.sub(0.15).mul(0.55))
  surface.colorNode = surface.colorNode!.mul(variation.clamp(-0.32, 0.29).add(1))
  return surface
}

type GridBounds = { left: number; right: number; back: number; front: number }

const cells = 200,
  minX = -8600,
  minZ = -7600,
  stepX = 74,
  stepZ = 76

function gridAxis(origin: number, step: number, start: number, end: number, detail: boolean) {
  const axis: number[] = []
  for (let i = start; i < end; i++) {
    const a = origin + i * step
    axis.push(a)
    if (detail) for (let u = (Math.floor(a / 16) + 1) * 16; u < a + step; u += 16) axis.push(u)
  }
  axis.push(origin + end * step)
  return axis
}

function peninsula(terrain: CityTerrainData, inPark: ReturnType<typeof parksAt>, bounds?: GridBounds) {
  const xs = gridAxis(minX, stepX, bounds?.left ?? 0, bounds?.right ?? cells, !!bounds)
  const zs = gridAxis(minZ, stepZ, bounds?.back ?? 0, bounds?.front ?? cells, !!bounds)
  const stride = xs.length,
    n = stride * zs.length
  const pos = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    color = new Float32Array(n * 4),
    mat = new Float32Array(n * 2)
  const indices = new Uint32Array((stride - 1) * (zs.length - 1) * 6)
  function height(x: number, z: number) {
    if (bounds) {
      // Match the coarse edge between shared vertices so the inserted patch has no cracks.
      if (x === xs[0] || x === xs[stride - 1]) {
        const d = (z - minZ) % stepZ
        if (d)
          return (
            sampleCityGroundY(terrain, x, z - d) * (1 - d / stepZ) +
            sampleCityGroundY(terrain, x, z - d + stepZ) * (d / stepZ)
          )
      }
      if (z === zs[0] || z === zs[zs.length - 1]) {
        const d = (x - minX) % stepX
        if (d)
          return (
            sampleCityGroundY(terrain, x - d, z) * (1 - d / stepX) +
            sampleCityGroundY(terrain, x - d + stepX, z) * (d / stepX)
          )
      }
    }
    return sampleCityGroundY(terrain, x, z)
  }
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < stride; i++) {
      const k = i + j * stride,
        x = xs[i],
        z = zs[j],
        y = height(x, z)
      pos.set([x, y - 0.35, z], k * 3)
      uv.set([x, z], k * 2)
      mat.set([M.concrete, 0.32], k * 2)
      const [r, g, b] = terrainTint(inPark, x, y, z)
      color.set([r, g, b, 0.94], k * 4)
      if (i && j) {
        const a = k - stride - 1,
          b = k - stride,
          c = k - 1
        // The lower diagonal keeps both triangles below the bilinear terrain sampled by roads.
        const low = pos[3 * a + 1] + pos[3 * k + 1] < pos[3 * b + 1] + pos[3 * c + 1]
        indices.set(low ? [a, c, k, a, k, b] : [a, c, b, b, c, k], 6 * (i - 1 + (j - 1) * (stride - 1)))
      }
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute(VERTEX_ATTRS.position, new BufferAttribute(pos, 3))
  geometry.setAttribute(VERTEX_ATTRS.uv, new BufferAttribute(uv, 2))
  geometry.setAttribute(VERTEX_ATTRS.color, new BufferAttribute(color, 4))
  geometry.setAttribute(VERTEX_ATTRS.mat, new BufferAttribute(mat, 2))
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  return geometry
}

function adaptiveGround(
  group: Group,
  terrain: CityTerrainData,
  city: CityGlobalData,
  surface: CityMaterialLibrary['solid'],
) {
  const inPark = parksAt(city.parkRings)
  const base = peninsula(terrain, inPark)
  const ground = new Mesh(base, surface)
  ground.name = 'Peninsula, Marin Headlands, Alcatraz, Treasure and Yerba Buena islands'
  ground.receiveShadow = true
  group.add(ground)
  const index = base.getIndex()!.setUsage(DynamicDrawUsage),
    source = index.array.slice()
  let bounds: GridBounds | undefined, patch: Mesh | undefined
  function replace(next?: GridBounds) {
    if (patch) {
      patch.geometry.dispose()
      patch.removeFromParent()
      patch = undefined
    }
    bounds = next
    let offset = 0
    for (let j = 0; j < cells; j++) {
      const row = j * cells * 6
      if (next && j >= next.back && j < next.front) {
        index.array.set(source.subarray(row, row + next.left * 6), offset)
        offset += next.left * 6
        index.array.set(source.subarray(row + next.right * 6, row + cells * 6), offset)
        offset += (cells - next.right) * 6
      } else {
        index.array.set(source.subarray(row, row + cells * 6), offset)
        offset += cells * 6
      }
    }
    base.setDrawRange(0, offset)
    index.needsUpdate = true
    if (next) {
      patch = new Mesh(peninsula(terrain, inPark, next), surface)
      patch.name = 'Street terrain'
      patch.receiveShadow = true
      group.add(patch)
    }
  }
  return (loaded: ReadonlySet<string>) => {
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      f = -Infinity
    for (const key of loaded) {
      const [tx, tz] = key.split('_').map(Number)
      l = Math.min(l, tx)
      r = Math.max(r, tx)
      b = Math.min(b, tz)
      f = Math.max(f, tz)
    }
    if (!loaded.size || r - l > 6 || f - b > 6) {
      if (bounds) replace()
      return
    }
    const x0 = (l * TILE_SIZE - minX) / stepX,
      x1 = ((r + 1) * TILE_SIZE - minX) / stepX
    const z0 = (b * TILE_SIZE - minZ) / stepZ,
      z1 = ((f + 1) * TILE_SIZE - minZ) / stepZ
    if (
      bounds &&
      x0 >= bounds.left + 1 &&
      x1 <= bounds.right - 1 &&
      z0 >= bounds.back + 1 &&
      z1 <= bounds.front - 1
    )
      return
    const padX = Math.max(2, Math.ceil(((4 - r + l) * TILE_SIZE) / (2 * stepX)) + 2)
    const padZ = Math.max(2, Math.ceil(((4 - f + b) * TILE_SIZE) / (2 * stepZ)) + 2)
    const next = {
      left: Math.max(0, Math.floor(x0) - padX),
      right: Math.min(cells, Math.ceil(x1) + padX),
      back: Math.max(0, Math.floor(z0) - padZ),
      front: Math.min(cells, Math.ceil(z1) + padZ),
    }
    if (next.left < next.right && next.back < next.front) replace(next)
    else if (bounds) replace()
  }
}

function horizon(terrain: CityTerrainData) {
  const hills = new Batch()
  function patch(nx: number, nz: number, point: (i: number, j: number) => P, tint: P) {
    const rows = Array.from({ length: nz + 1 }, (_, j) =>
      Array.from({ length: nx + 1 }, (_, i) => point(i, j)),
    )
    const normals = rows.map((row, j) =>
      row.map((_, i) => {
        const dx = diff(row[Math.min(i + 1, nx)], row[Math.max(i - 1, 0)])
        const dz = diff(rows[Math.min(j + 1, nz)][i], rows[Math.max(j - 1, 0)][i])
        return unit(cross(dz, dx))
      }),
    )
    for (let j = 1; j <= nz; j++) {
      for (let i = 1; i <= nx; i++) {
        const q = [rows[j - 1][i - 1], rows[j][i - 1], rows[j][i], rows[j - 1][i]]
        if (q.every((p) => p[1] < -1)) continue
        const n = [normals[j - 1][i - 1], normals[j][i - 1], normals[j][i], normals[j - 1][i]]
        hills.face(
          q,
          M.concrete,
          tint,
          0.95,
          q.map(([x, , z]) => [x, z]),
          0.32,
          n,
        )
      }
    }
  }
  const ridge = (x: number, z: number) =>
    Math.sin(z / 930 + x / 650) * 0.16 +
    Math.cos(z / 480 - x / 320) * 0.08 +
    Math.cos(x / 180 + z / 155) * 0.035
  const green: P = [0.29, 0.38, 0.23]
  const marin = (x: number, z: number): P => {
    const w = Math.max(0, Math.min(1, Math.max(-x - 8600, -z - 7600) / 1400))
    const shore = Math.min(
      1,
      (-z - 6150 + 400 * Math.sin(x / 670)) / 1450,
      (-x - 2450 - 1000 * Math.cos(z / 1700)) / 1200,
      (x + 15600) / 2400,
    )
    const y = Math.max(-9, shore * 380 * (0.69 + ridge(x, z)))
    return [x, (sampleCityGroundY(terrain, x, z) - 0.35) * (1 - w) + y * w, z]
  }
  patch(100, 26, (i, j) => marin(-8600 + 74 * i, -7600 - (26 - j) * 350), green)
  patch(
    26,
    75,
    (i, j) => marin(-8600 - (26 - i) * 300, j <= 26 ? -7600 - (26 - j) * 350 : -7600 + (j - 26) * 76),
    green,
  )
  patch(
    44,
    112,
    (i, j) => {
      const z = -19000 + j * 340,
        x = 7600 + i * 315
      const coast = 10300 + 1400 * Math.sin(z / 3200) + 450 * Math.cos(z / 900)
      const slope = Math.max(-0.025, Math.min(1, (x - coast) / 6500))
      return [x, Math.max(-10, slope * 670 * (0.71 + ridge(x, z))), z]
    },
    [0.32, 0.41, 0.37],
  )
  patch(
    200,
    15,
    (i, j) => {
      const x = -8600 + 74 * i,
        z = 7600 + j * 450
      const mix = Math.min(1, j / 4)
      const bluff = Math.max(
        -10,
        Math.min(1, (x + 7500) / 1300, (4100 - x) / 2900) * 340 * (0.72 + ridge(x, z)),
      )
      return [x, (sampleCityGroundY(terrain, x, z) - 0.35) * (1 - mix) + bluff * mix, z]
    },
    green,
  )
  const alcatraz = frame(
    -305,
    sampleCityGroundY(terrain, -305, -6280),
    -6280,
    Math.cos(0.48),
    -Math.sin(0.48),
  )
  box(hills, alcatraz, -73, -24, -23, 146, 36, 46, M.concrete, [0.91, 0.84, 0.68])
  box(hills, alcatraz, -42, -12, 32, 9, 43, 9, M.stoneSmooth, [0.98, 0.95, 0.88])
  box(hills, alcatraz, -44, 31, 30, 13, 5, 13, M.metalDark, [0.53, 0.51, 0.47])
  return hills
}

class SkylineBatch extends Batch {
  indexCount = 0
  override face(...args: Parameters<Batch['face']>) {
    super.face(...args)
    this.indexCount += args[0].length === 4 ? 6 : 3
  }
}

function building(s: Batch, glass: Batch, b: FarBuildingRecord) {
  const { x, g, z, h, yaw, style, rgb, roof } = b
  const w = Math.max(b.w * 0.9, b.w - 0.7),
    d = Math.max(b.d * 0.9, b.d - 0.7)
  const f = frame(x, g, z, Math.cos(yaw), Math.sin(yaw))
  const mat = [M.brickRed, M.stucco, M.stucco, M.stoneSmooth, M.concrete][style] ?? M.concrete
  const curtain = style === 4
  const pane: P = curtain ? [0.47, 0.68, 0.83] : [0.6, 0.68, 0.72]
  const corners: XY[] = [
    [-w / 2, d / 2],
    [w / 2, d / 2],
    [w / 2, -d / 2],
    [-w / 2, -d / 2],
  ]
  const top = h - 1.25,
    rim = 0.29
  const floors = Math.max(2, Math.round((top - 4) / (curtain ? 6.8 : 8)))
  const rise = (top - 4) / floors
  for (let i = 0; i < 4; i++) {
    const [u, v] = corners[i],
      [r, t] = corners[(i + 1) % 4]
    const length = i % 2 ? d : w
    const dx = (r - u) / length,
      dz = (t - v) / length
    const at = (p: number, y: number, out: number) => f(u + p * dx - out * dz, y, v + p * dz + out * dx)
    s.face(
      [at(0, -7, 0), at(length, -7, 0), at(length, top, 0), at(0, top, 0)],
      mat,
      rgb,
      [0.38, 0.38, 0.96, 0.96],
    )
    const inset = Math.min(length * 0.14, curtain ? 0.5 : 1.3)
    for (let j = 0; j < floors; j++) {
      const y = 4 + j * rise,
        end = y + rise * (curtain ? 0.8 : 0.48)
      glass.face(
        [
          at(inset, y, 0.18),
          at(length - inset, y, 0.18),
          at(length - inset, end, 0.18),
          at(inset, end, 0.18),
        ],
        0,
        pane,
        0.15 + (0.23 * j) / floors,
      )
    }
    s.face(
      [at(0, top, 0), at(length, top, 0), at(length + rim, top, rim), at(-rim, top, rim)],
      mat,
      rgb,
      0.54,
    )
    s.face(
      [at(-rim, top, rim), at(length + rim, top, rim), at(length + rim, h, rim), at(-rim, h, rim)],
      mat,
      rgb,
    )
  }
  s.face(
    corners.map(([u, v]) => f(u + Math.sign(u) * rim, h, v + Math.sign(v) * rim)),
    M.concrete,
    roof,
  )
  if (h >= 58) box(s, f, -w * 0.23, h, -d * 0.22, w * 0.46, Math.min(5, h * 0.025), d * 0.44, M.granite, roof)
}

type RoofSample = [x: number, z: number, height: number]

function streetAxes(roads: CityGlobalData['majorRoads']) {
  const axes = new Map<string, P>()
  for (const road of roads)
    for (let i = 1; i < road.pts.length; i++) {
      const [x, z] = road.pts[i - 1],
        [u, v] = road.pts[i]
      const dx = u - x,
        dz = v - z,
        len = Math.hypot(dx, dz)
      if (len < 1) continue
      const steps = Math.ceil(len / (TILE_SIZE / 2))
      for (let j = 0; j <= steps; j++) {
        const key = tileKey(...tileCoord(x + (dx * j) / steps, z + (dz * j) / steps))
        if ((axes.get(key)?.[2] ?? 0) < len) axes.set(key, [dx / len, dz / len, len])
      }
    }
  return axes
}

type Finish = [layer: number, tint: P]
const flatRoofs: Finish[] = [
  [M.roofTar, [0.48, 0.52, 0.57]],
  [M.roofTar, [0.84, 0.79, 0.72]],
  [M.roofTar, [0.68, 0.72, 0.79]],
  [M.concrete, [0.24, 0.29, 0.34]],
  [M.concrete, [0.49, 0.53, 0.56]],
  [M.concrete, [0.76, 0.72, 0.62]],
]
const clayRoofs: Finish[] = [
  [M.concrete, [0.63, 0.21, 0.11]],
  [M.concrete, [0.41, 0.13, 0.065]],
]
const neutralWalls: Finish[] = [
  [M.stucco, [0.84, 0.77, 0.64]],
  [M.concrete, [0.5, 0.51, 0.54]],
  [M.stucco, [0.72, 0.61, 0.54]],
]
const pastelWalls: Finish[] = [
  [M.stucco, [0.44, 0.63, 0.66]],
  [M.stucco, [0.54, 0.68, 0.54]],
  [M.stucco, [0.91, 0.71, 0.45]],
]
const brickWalls: Finish[] = [
  [M.brickRed, [0.88, 0.61, 0.46]],
  [M.brickOld, [0.78, 0.57, 0.43]],
]

function lowRoof(
  s: Batch,
  terrain: CityTerrainData,
  [x, z, h]: RoofSample,
  zones: CityGlobalData['neighborhoods'],
  axis?: P,
) {
  const seed = Math.imul(x, 73856093) ^ Math.imul(z, 19349663)
  const rng = random(seed ^ (seed >>> 16))
  const g = sampleCityGroundY(terrain, x, z)
  const f = frame(x, g, z, axis?.[0], axis?.[1])
  const w = 18 + rng() * 10,
    d = 16 + rng() * 11
  const corners: XY[] = [
    [-w, d],
    [w, d],
    [w, -d],
    [-w, -d],
  ]
  const height = h * (0.91 + rng() * 0.18)
  const top = corners.map(([u, v]) => f(u, height, v))
  const base: P[] = top.map(([a, , b]) => [a, Math.min(g, sampleCityGroundY(terrain, a, b)) - 4, b])
  let west = 0,
    brick = 0
  for (const zone of zones) {
    const distance = ((x - zone.x) ** 2 + (z - zone.z) ** 2) / zone.radius ** 2
    const weight = 1 - MathUtils.smoothstep(distance, 0.45, 1.6)
    if (zone.id === 'sunset' || zone.id === 'richmond') west = Math.max(west, weight)
    if (zone.id === 'mission' || zone.id === 'soma') brick = Math.max(brick, weight)
  }
  const choose = (finishes: Finish[]) => finishes[Math.floor(rng() * finishes.length)]
  const rust = rng() < 0.12 + 0.13 * west + 0.08 * brick
  const [roofMat, roof] = choose(rust ? clayRoofs : flatRoofs)
  const masonry = rng() < 0.08 + 0.55 * brick
  const pastel = rng() < 0.18 + 0.55 * west
  const [wallMat, wall] = choose(masonry ? brickWalls : pastel ? pastelWalls : neutralWalls)
  s.face(top, roofMat, roof, 0.87 + rng() * 0.13)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    s.face([base[i], base[j], top[j], top[i]], wallMat, wall, [0.19, 0.19, 0.87, 0.87])
  }
}

function skyline(
  group: Group,
  terrain: CityTerrainData,
  city: CityGlobalData,
  materials: CityMaterialLibrary,
) {
  const solid = new SkylineBatch(),
    glass = new SkylineBatch(true)
  const tiles = new Map<string, { towers: FarBuildingRecord[]; roofs: RoofSample[] }>()
  function bucket(key: string) {
    let tile = tiles.get(key)
    if (!tile) tiles.set(key, (tile = { towers: [], roofs: [] }))
    return tile
  }
  for (const b of city.skyline) {
    if (b.h < 26 || b.w <= 0 || b.d <= 0) continue
    const key = b.ownerKey ?? tileKey(...tileCoord(b.x, b.z))
    bucket(key).towers.push(b)
  }
  const axes = streetAxes(city.majorRoads)
  for (const roof of city.lowRise ?? []) bucket(tileKey(...tileCoord(roof[0], roof[1]))).roofs.push(roof)
  const ranges: { key: string; start: number[]; end: number[]; hidden: boolean }[] = []
  for (const [key, { towers, roofs }] of tiles) {
    const start = [solid.indexCount, glass.indexCount]
    for (const b of towers) building(solid, glass, b)
    for (const roof of roofs) lowRoof(solid, terrain, roof, city.neighborhoods, axes.get(key))
    ranges.push({ key, start, end: [solid.indexCount, glass.indexCount], hidden: false })
  }
  const meshes = [
    solid.mesh(group, materials.solid, 'Distant city masonry and roofs', false),
    glass.mesh(group, materials.glass, 'Distant window bands', false),
  ]
  const sources = meshes.map((mesh) => {
    const index = mesh?.geometry.getIndex()
    index?.setUsage(DynamicDrawUsage)
    return index?.array.slice()
  })
  function setLoadedTiles(loaded: ReadonlySet<string>) {
    let changed = false
    for (const r of ranges) {
      const hidden = loaded.has(r.key)
      if (hidden !== r.hidden) changed = true
      r.hidden = hidden
    }
    if (!changed) return
    meshes.forEach((mesh, i) => {
      const src = sources[i]
      if (!mesh || !src) return
      const index = mesh.geometry.getIndex()!
      let offset = 0
      for (const { start, end, hidden } of ranges) {
        if (hidden) continue
        index.array.set(src.subarray(start[i], end[i]), offset)
        offset += end[i] - start[i]
      }
      mesh.geometry.setDrawRange(0, offset)
      mesh.visible = offset > 0
      index.needsUpdate = true
    })
  }
  return setLoadedTiles
}

export function buildFarCity(
  terrain: CityTerrainData,
  globalData: CityGlobalData,
  materials: GroundMaterials,
) {
  const group = new Group()
  group.name = 'San Francisco Bay and distant city'
  const surface = groundMaterial(materials)
  const refine = adaptiveGround(group, terrain, globalData, surface)
  horizon(terrain).mesh(group, surface, 'Marin, East Bay and San Bruno ridges', false)
  const water = new Batch()
  water.face(
    [
      [-22000, -0.15, 22000],
      [22000, -0.15, 22000],
      [22000, -0.15, -22000],
      [-22000, -0.15, -22000],
    ],
    0,
  )
  water.mesh(group, materials.water, 'Pacific Ocean, Golden Gate Strait and San Francisco Bay', false)
  const mask = skyline(group, terrain, globalData, materials)
  function setLoadedTiles(loaded: ReadonlySet<string>) {
    mask(loaded)
    refine(loaded)
  }
  function setNearMask(minTx: number, maxTx: number, minTz: number, maxTz: number) {
    const keys = new Set<string>()
    for (let tx = minTx; tx <= maxTx; tx++) for (let tz = minTz; tz <= maxTz; tz++) keys.add(tileKey(tx, tz))
    setLoadedTiles(keys)
  }
  function dispose() {
    surface.dispose()
    for (const mesh of group.children) if (mesh instanceof Mesh) mesh.geometry.dispose()
    group.clear()
    group.removeFromParent()
  }
  return { group, setLoadedTiles, setNearMask, dispose }
}
