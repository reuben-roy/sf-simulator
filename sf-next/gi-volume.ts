import {
  ClampToEdgeWrapping,
  type Color,
  Data3DTexture,
  DataTexture,
  Vector2,
  HalfFloatType,
  LinearFilter,
  RedFormat,
  RGBAFormat,
  UnsignedByteType,
  type Node,
  type Vector3,
} from 'three/webgpu'
import { float, mix, texture, texture3D, uniform, vec3 } from 'three/tsl'
import type { CorridorData, UrbanGIVolume } from './contracts'
import { TILE_SIZE, type CityTerrainData, type CityTileData, type SlidingUrbanGI } from './city-contracts'
import {
  bakeGI,
  count,
  levels,
  minSkyVis,
  span,
  width,
  type BakeRequest,
  type Lighting,
  type Occluders,
  type WorkerRequest,
} from './gi-worker'

declare module './city-contracts' {
  interface SlidingUrbanGI {
    setHiddenBuildings?: (ids: ReadonlySet<number>) => void
  }
}

function lighting(dir: Vector3, light: Color, sky: Color): Lighting {
  return { sun: { x: dir.x, y: dir.y, z: dir.z }, light: light.toArray(), sky: sky.toArray() }
}

function probes(x: number, z: number) {
  const giCenter = uniform(new Vector2(x, z))
  const bounds = { minX: x - span / 2, minZ: z - span / 2, sizeX: span, sizeZ: span, sliceHeights: levels }
  const ground = new DataTexture(new Uint16Array(count), width, width, RedFormat, HalfFloatType)
  ground.minFilter = ground.magFilter = LinearFilter
  const data = new Uint8Array(count * levels.length * 4)
  for (let i = 3; i < data.length; i += 4) data[i] = 255
  const volume = new Data3DTexture(data, width, width, levels.length)
  volume.format = RGBAFormat
  volume.type = UnsignedByteType
  volume.magFilter = volume.minFilter = LinearFilter
  volume.wrapS = volume.wrapT = volume.wrapR = ClampToEdgeWrapping

  volume.needsUpdate = ground.needsUpdate = true
  return {
    texture: volume,
    bounds,
    get centerX() {
      return giCenter.value.x
    },
    get centerZ() {
      return giCenter.value.y
    },
    swap(cx: number, cz: number, result: ReturnType<typeof bakeGI>) {
      volume.image.data = result.data
      ground.image.data = result.heights
      volume.needsUpdate = ground.needsUpdate = true
      giCenter.value.set(cx, cz)
      bounds.minX = cx - span / 2
      bounds.minZ = cz - span / 2
    },
    sampleTSL(pos: any, normal: any) {
      const uv = pos.xz.sub(giCenter).add(normal.xz.mul(1.25)).div(span).add(0.5)
      const height = pos.y.sub(texture(ground, uv).r)
      let slice: Node<'float'> = float(0.5)
      for (let k = 1; k < levels.length; k++) {
        const low = levels[k - 1]
        slice = slice.add(
          height
            .sub(low)
            .div(levels[k] - low)
            .saturate(),
        )
      }
      const probe = texture3D(volume, vec3(uv, slice.div(levels.length)))
      const edge = uv.sub(0.5).abs()
      const fade = edge.x.max(edge.y).smoothstep(0.46, 0.5).max(height.smoothstep(108, 140))
      const facing = normal.y.mul(0.5).add(0.5)
      const skyVis = mix(probe.a, 1, fade)
        .mul(mix(0.57, 1.06, facing))
        .clamp(minSkyVis, 1)
      const bounce = probe.rgb
        .mul(2)
        .mul(mix(1.4, 0.72, facing))
        .mul(fade.oneMinus())
      // Coastal terrain slopes down to the offshore floor at -2 m.
      const shore = height.smoothstep(0.1, 2).oneMinus().mul(fade.oneMinus())
      return { skyVis, bounce, shore }
    },

    dispose() {
      volume.dispose()
      ground.dispose()
    },
  }
}

export function createUrbanGI(
  corridor: CorridorData,
  sunDir: Vector3,
  sunColor: Color,
  skyColor: Color,
): UrbanGIVolume {
  const field = probes(0, 0)
  const tiles: Occluders[] = [
    {
      buildings: corridor.buildings.map((b) => ({
        x: 0,
        z: 0,
        g: b.groundY,
        h: b.height,
        ring: b.ring.flat(),
        wall: b.wallColor,
        roof: b.roofColor,
      })),
      trees: corridor.trees.map((t) => ({ x: t.x, z: t.z, g: t.groundY, h: t.height, r: t.crownRadius })),
    },
  ]
  const updateSun: UrbanGIVolume['updateSun'] = (dir, light, sky) => {
    field.swap(
      0,
      0,
      bakeGI(corridor.terrain, { centerX: 0, centerZ: 0, tiles, ...lighting(dir, light, sky) }),
    )
  }
  updateSun(sunDir, sunColor, skyColor)
  return { ...field, updateSun }
}

export function createSlidingUrbanGI(
  terrain: CityTerrainData,
  centerX: number,
  centerZ: number,
  sunDir: Vector3,
  sunColor: Color,
  skyColor: Color,
  initialTiles?: Iterable<CityTileData>,
): SlidingUrbanGI {
  const field = probes(centerX, centerZ)
  let light = lighting(sunDir, sunColor, skyColor)
  let worker: Worker | undefined
  let previous: Occluders[] = []
  let running: BakeRequest | undefined
  let pending: BakeRequest | undefined
  let disposed = false
  let initialized = false
  let nearby: CityTileData[] = []
  let hiddenBuildings = new Set<number>()
  let filtered = new WeakMap<CityTileData, Occluders>()
  const waiters: (() => void)[] = []

  function complete(result: ReturnType<typeof bakeGI>) {
    if (!running || disposed) return
    if (!pending) {
      field.swap(running.centerX, running.centerZ, result)
      initialized = true
    }
    running = undefined
    if (pending) {
      const next = pending
      pending = undefined
      dispatch(next)
    } else {
      for (const resolve of waiters.splice(0)) resolve()
    }
  }

  function fallback() {
    worker?.terminate()
    worker = undefined
    previous = []
    if (running && !disposed) complete(bakeGI(terrain, running))
  }

  function dispatch(request: BakeRequest) {
    if (running) {
      pending = request
      return
    }
    running = request
    if (!worker) return fallback()
    try {
      const tiles = request.tiles.map((tile) => {
        const i = previous.findIndex((t) => t.buildings === tile.buildings && t.trees === tile.trees)
        return i < 0 ? tile : i
      })
      worker.postMessage({ ...request, tiles } satisfies WorkerRequest)
      previous = request.tiles
    } catch {
      fallback()
    }
  }

  if (typeof Worker !== 'undefined') {
    try {
      worker = new Worker('./gi-worker.js', { type: 'module' })
      worker.onmessage = ({ data }) => complete(data)
      worker.onerror = (event) => {
        event.preventDefault()
        fallback()
      }
      worker.onmessageerror = fallback
      // Keep a worker-local terrain copy across moves. The live terrain must stay readable.
      worker.postMessage({ terrain } satisfies WorkerRequest)
    } catch {
      fallback()
    }
  }

  function localTiles(x: number, z: number, tiles: Iterable<CityTileData>) {
    // Include adjacent centroids for footprints crossing the edge. Skip roads and parks.
    const reach = span / 2 + TILE_SIZE / 2 + 64
    const local = []
    for (const t of tiles) {
      if (Math.abs((t.tx + 0.5) * TILE_SIZE - x) <= reach && Math.abs((t.tz + 0.5) * TILE_SIZE - z) <= reach)
        local.push(t)
    }
    return local
  }

  function occluders(tile: CityTileData): Occluders {
    const cached = filtered.get(tile)
    if (cached) return cached
    const { buildings, trees } = tile
    const visible = hiddenBuildings.size && buildings.some((b) => hiddenBuildings.has(b.id))
      ? buildings.filter((b) => !hiddenBuildings.has(b.id))
      : buildings
    const packed = { buildings: visible, trees }
    filtered.set(tile, packed)
    return packed
  }

  function schedule(x: number, z: number, tiles: CityTileData[]) {
    nearby = tiles
    dispatch({
      centerX: x,
      centerZ: z,
      tiles: tiles.map(occluders),
      ...light,
    })
  }
  if (initialTiles) schedule(centerX, centerZ, localTiles(centerX, centerZ, initialTiles))

  return {
    texture: field.texture,
    bounds: field.bounds,
    sampleTSL: field.sampleTSL,
    get centerX() {
      return field.centerX
    },
    get centerZ() {
      return field.centerZ
    },
    get busy() {
      return !!running
    },
    setHiddenBuildings(ids) {
      if (disposed || (ids.size === hiddenBuildings.size && [...ids].every((id) => hiddenBuildings.has(id)))) return
      hiddenBuildings = new Set(ids)
      filtered = new WeakMap()
      initialized = false
      const target = pending ?? running
      if (target) schedule(target.centerX, target.centerZ, nearby)
    },
    follow(x, z, tiles) {
      if (running || disposed) return
      const moved = Math.hypot(field.centerX - x, field.centerZ - z) > 96
      const cx = moved ? x : field.centerX,
        cz = moved ? z : field.centerZ
      const local = localTiles(cx, cz, tiles)
      if (moved || !initialized || local.length !== nearby.length || local.some((t) => !nearby.includes(t))) {
        schedule(cx, cz, local)
      }
    },
    recenterNow(x, z, tiles) {
      if (disposed) return Promise.resolve()
      const ready = new Promise<void>((resolve) => waiters.push(resolve))
      schedule(x, z, localTiles(x, z, tiles))
      return ready
    },
    updateSun(dir, color, sky) {
      if (disposed) return
      light = lighting(dir, color, sky)
      const target = pending ?? running ?? field
      schedule(target.centerX, target.centerZ, nearby)
    },
    dispose() {
      disposed = true
      worker?.terminate()
      running = pending = undefined
      previous = []
      nearby = []
      for (const resolve of waiters.splice(0)) resolve()
      field.dispose()
    },
  }
}
