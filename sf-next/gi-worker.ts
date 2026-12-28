import { toHalfFloat } from 'three/src/extras/DataUtils.js'
import { SRGBToLinear } from 'three/src/math/ColorManagement.js'
import { sampleCityGroundY, type CityTerrainData, type TileBuilding, type TileTree } from './city-contracts'
import { sampleTerrainY, type CorridorTerrain } from './contracts'

export interface Lighting {
  sun: { x: number; y: number; z: number }
  light: number[]
  sky: number[]
}

export type Occluders = {
  buildings: Pick<TileBuilding, 'x' | 'z' | 'g' | 'h' | 'ring' | 'wall' | 'roof'>[]
  trees: Pick<TileTree, 'x' | 'z' | 'g' | 'h' | 'r'>[]
}

export interface BakeRequest extends Lighting {
  centerX: number
  centerZ: number
  tiles: Occluders[]
}

// Unchanged tiles refer to the preceding message by index. Only one bake runs at a time.
export type WorkerRequest =
  { terrain: CityTerrainData } | (Omit<BakeRequest, 'tiles'> & { tiles: (Occluders | number)[] })

export const width = 128
const step = 4
export const span = width * step
export const count = width * width
export const minSkyVis = 0.09
export const levels = [0.5, 2, 4, 7, 11, 16, 22, 30, 40, 52, 66, 84, 108, 140] as const
const center = (i: number) => (i + 0.5) * step - span / 2
const firstCell = (x: number) => Math.max(0, Math.ceil((x + span / 2) / step - 0.5))
const rays = Array.from({ length: 16 }, (_, i) => {
  const angle = (2 * Math.PI * i) / 16
  const x = Math.cos(angle),
    z = Math.sin(angle)
  const samples = [1, 2, 3, 4, 6, 9, 13, 19, 27, 39, 55].map((r) => {
    const dx = Math.round(x * r),
      dz = Math.round(z * r)
    const distance = Math.hypot(dx, dz) * step
    return { dx, dz, invDistance: 1 / distance, falloff: 1 / (1 + distance * 0.04) }
  })
  return { x, z, samples }
})

function rasterize(terrain: CityTerrainData | CorridorTerrain, cx: number, cz: number, tiles: Occluders[]) {
  const ground = new Float32Array(count)
  const heights = new Uint16Array(count)
  for (let i = 0; i < count; i++) {
    const x = cx + center(i % width),
      z = cz + center(Math.floor(i / width))
    ground[i] = 'grid' in terrain ? sampleCityGroundY(terrain, x, z) : sampleTerrainY(terrain, x, z)
    heights[i] = toHalfFloat(ground[i])
  }
  const top = ground.slice()
  const walls = new Float32Array(count * 3)
  const roofs = new Float32Array(count * 3)
  roofs.fill(0.15)
  const canopy = new Float32Array(count * levels.length)
  for (const tile of tiles) {
    for (const building of tile.buildings) {
      const { ring, g, h } = building
      const bx = building.x - cx,
        bz = building.z - cz
      let minZ = Infinity,
        maxZ = -Infinity
      for (let j = 1; j < ring.length; j += 2) {
        minZ = Math.min(minZ, ring[j])
        maxZ = Math.max(maxZ, ring[j])
      }
      const start = firstCell(bz + minZ),
        end = Math.min(width, firstCell(bz + maxZ))
      if (start >= end) continue
      const wall = building.wall.map(SRGBToLinear),
        roof = building.roof.map(SRGBToLinear)
      for (let z = start; z < end; z++) {
        const line = center(z) - bz
        const intersections: number[] = []
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          const a = ring[j + 1],
            b = ring[i + 1]
          if (line < Math.min(a, b) || line >= Math.max(a, b)) continue
          intersections.push(bx + ring[j] + ((line - a) * (ring[i] - ring[j])) / (b - a))
        }
        intersections.sort((a, b) => a - b)
        for (let i = 1; i < intersections.length; i += 2) {
          const right = Math.min(width, firstCell(intersections[i]))
          for (let x = firstCell(intersections[i - 1]); x < right; x++) {
            const index = z * width + x
            if (g + h <= top[index]) continue
            top[index] = g + h
            walls.set(wall, index * 3)
            roofs.set(roof, index * 3)
          }
        }
      }
    }

    for (const tree of tile.trees) {
      const tx = tree.x - cx,
        tz = tree.z - cz
      const radius = tree.r + step / 2
      const y = tree.g + tree.h - tree.r
      for (let z = firstCell(tz - radius); z < Math.min(width, firstCell(tz + radius)); z++) {
        for (let x = firstCell(tx - radius); x < Math.min(width, firstCell(tx + radius)); x++) {
          const index = z * width + x
          const d2 = (center(x) - tx) ** 2 + (center(z) - tz) ** 2
          const chord = Math.sqrt(Math.max(0, radius * radius - d2))
          if (!chord) continue
          for (let k = 0; k < levels.length; k++) {
            const path = Math.min(2 * chord, y + chord - ground[index] - levels[k])
            if (path <= 0) break
            const voxel = k * count + index
            canopy[voxel] = Math.max(canopy[voxel], 0.48 * (path / (2 * radius)) ** 2)
          }
        }
      }
    }
  }
  return { ground, top, walls, roofs, heights, canopy }
}

function sunShadows(top: Float32Array, sun: Lighting['sun']) {
  const stride = Math.max(Math.abs(sun.x), Math.abs(sun.z), 1e-6)
  const shadow = new Float32Array(count).fill(-Infinity)
  for (let s = 1; s < width; s++) {
    const dx = Math.round((s * sun.x) / stride),
      dz = Math.round((s * sun.z) / stride)
    const drop = (s * step * sun.y) / stride
    const offset = dz * width + dx
    for (let z = Math.max(0, -dz); z < Math.min(width, width - dz); z++) {
      const end = z * width + Math.min(width, width - dx)
      for (let i = z * width + Math.max(0, -dx); i < end; i++) {
        shadow[i] = Math.max(shadow[i], top[i + offset] - drop)
      }
    }
  }
  return shadow
}

export function bakeGI(terrain: CityTerrainData | CorridorTerrain, request: BakeRequest) {
  const { centerX, centerZ, tiles, sun, light, sky } = request
  const { ground, top, walls, roofs, heights, canopy } = rasterize(terrain, centerX, centerZ, tiles)
  const data = new Uint8Array(count * levels.length * 4)
  const shadow = sunShadows(top, sun)
  const solar = sun.y > 0 ? light : [0, 0, 0],
    diffuse = sky
  const directions = rays.map((ray) => ({
    ...ray,
    incidence: Math.max(0, -ray.x * sun.x - ray.z * sun.z),
  }))
  const horizon = new Float32Array(levels.length)
  const blockage = new Float32Array(levels.length)
  const reflected = new Float32Array(levels.length * 3)
  const nearbyFloor = new Float32Array(3)
  for (let i = 0; i < count; i++) {
    const x = i % width,
      z = Math.floor(i / width)
    const base = ground[i]
    let first = 0
    while (first < levels.length && base + levels[first] <= top[i]) first++
    if (first === levels.length) continue
    blockage.fill(0)
    reflected.fill(0)
    nearbyFloor.fill(0)
    for (const ray of directions) {
      horizon.fill(0)
      let highest = base + levels[first]
      for (const sample of ray.samples) {
        const sx = x + sample.dx,
          sz = z + sample.dz
        if (sx < 0 || sx >= width || sz < 0 || sz >= width) break
        const hit = sz * width + sx
        if (sample === ray.samples[0] && Math.abs(top[hit] - top[i]) < step / 2 && top[hit] >= shadow[hit]) {
          const weight = (sample.falloff * (1 - canopy[hit]) * sun.y) / rays.length
          for (let c = 0; c < 3; c++) nearbyFloor[c] += roofs[3 * hit + c] * weight
        }
        if (top[hit] <= highest) continue
        highest = top[hit]
        const litFrom = Math.max(ground[hit], shadow[hit])
        for (let k = first; k < levels.length; k++) {
          const y = base + levels[k]
          if (y >= highest) break
          const slope = (highest - y) * sample.invDistance
          const occlusion = slope / Math.sqrt(1 + slope * slope)
          const previous = horizon[k]
          if (occlusion <= previous) continue
          horizon[k] = occlusion
          blockage[k] += occlusion - previous
          if (!ray.incidence || litFrom >= highest) continue
          const shade = Math.max(0, litFrom - y) * sample.invDistance
          const lit = occlusion - Math.max(previous, shade / Math.sqrt(1 + shade * shade))
          const weight = lit * ray.incidence * sample.falloff
          for (let c = 0; c < 3; c++) reflected[3 * k + c] += walls[3 * hit + c] * weight
        }
      }
    }
    const direct = top[i] >= shadow[i] ? sun.y : 0
    for (let k = first; k < levels.length; k++) {
      const voxel = k * count + i
      const vis = Math.max(minSkyVis, (1 - blockage[k] / rays.length) * (1 - canopy[voxel]))
      const floor = 0.32 / (1 + (base + levels[k] - top[i]) * 0.08)
      for (let c = 0; c < 3; c++) {
        const surface = floor * roofs[3 * i + c]
        const floorLight = surface * direct * (1 - canopy[i]) * 0.6 + floor * nearbyFloor[c] * 0.4
        const irradiance = (reflected[3 * k + c] * 1.25) / rays.length + floorLight
        const bounce = solar[c] * irradiance + diffuse[c] * surface * vis
        data[voxel * 4 + c] = Math.round(Math.max(0, Math.min(1, bounce * 0.5)) * 255)
      }
      data[voxel * 4 + 3] = Math.round(vis * 255)
    }
  }
  // Extend neighboring probes into walls so trilinear filtering never mixes street light with black.
  for (let k = 0; k < levels.length; k++) {
    for (let i = 0; i < count; i++) {
      if (ground[i] + levels[k] > top[i]) continue
      const dst = 4 * (k * count + i)
      let src = dst
      for (const offset of [-1, 1, -width, width]) {
        const j = i + offset
        if (j < 0 || j >= count || Math.abs((j % width) - (i % width)) > 1) continue
        if (ground[j] + levels[k] > top[j]) {
          src = dst + 4 * offset
          break
        }
      }
      if (src === dst) data[dst + 3] = Math.round(minSkyVis * 255)
      else data.copyWithin(dst, src, src + 4)
    }
  }

  return { data, heights }
}

// The same bake is imported on the main thread for browsers that cannot start a worker.
if (typeof self !== 'undefined' && typeof document === 'undefined') {
  let terrain: CityTerrainData | undefined
  let previous: Occluders[] = []
  self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
    if ('terrain' in data) {
      terrain = data.terrain
      return
    }
    if (!terrain) throw new Error('Missing GI terrain')
    const tiles = data.tiles.map((tile) => (typeof tile === 'number' ? previous[tile] : tile))
    previous = tiles
    const result = bakeGI(terrain, { ...data, tiles })
    self.postMessage(result, { transfer: [result.data.buffer, result.heights.buffer] })
  }
}
