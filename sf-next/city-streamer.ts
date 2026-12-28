import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh } from 'three/webgpu'
import {
  TILE_SIZE,
  VERTEX_ATTRS,
  tileCoord,
  tileKey,
  type CityManifest,
  type CityMaterialLibrary,
  type CityTerrainData,
  type CityTileData,
  type TileBuildResult,
  type TileLOD,
} from './city-contracts'

function shopSigns(signs: TileBuildResult['signs'], materials: CityMaterialLibrary) {
  const cols = Math.ceil(Math.sqrt(signs.length / 6))
  const rows = Math.ceil(signs.length / cols)
  const canvas = document.createElement('canvas')
  const width = Math.min(384, Math.floor(4096 / cols))
  const height = Math.min(64, Math.floor(4096 / rows))
  canvas.width = cols * width
  canvas.height = rows * height
  const ctx = canvas.getContext('2d')!
  ctx.font = `bold ${Math.floor(height * 0.67)}px Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const rgb = (c: number[]) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  signs.forEach(({ ax, az, bx, bz, y0, y1, text, bg, fg }, i) => {
    const x = (i % cols) * width,
      y = Math.floor(i / cols) * height
    ctx.fillStyle = rgb(bg)
    ctx.fillRect(x, y, width, height)
    ctx.fillStyle = rgb(fg)
    ctx.fillText(text, x + width / 2, y + height * 0.53, width - 24)
    const u = (x + 4) / canvas.width,
      v = 1 - (y + height - 4) / canvas.height
    const r = (x + width - 4) / canvas.width,
      t = 1 - (y + 4) / canvas.height
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az)
    uv.push(u, v, r, v, r, t, u, t)
    const j = 4 * i
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const map = new CanvasTexture(canvas)
  const material = materials.signMaterial(map, 0.12)
  const mesh = new Mesh(geometry, material)
  mesh.receiveShadow = true
  return {
    mesh,
    dispose() {
      material.dispose()
      map.dispose()
      canvas.width = canvas.height = 0
    },
  }
}

function mount(result: TileBuildResult, data: CityTileData, materials: CityMaterialLibrary) {
  const group = new Group()
  group.name = result.key + ' ' + result.lod
  const meshes: Mesh[] = []
  for (const surface of result.surfaces) {
    const { kind, position, normal, color, uv, aMat, index } = surface
    if (kind === 'sign') continue
    const geometry = new BufferGeometry()
    geometry.setAttribute(VERTEX_ATTRS.position, new BufferAttribute(position, 3))
    geometry.setAttribute(VERTEX_ATTRS.normal, new BufferAttribute(normal, 3))
    geometry.setAttribute(VERTEX_ATTRS.uv, new BufferAttribute(uv, 2))
    geometry.setAttribute(VERTEX_ATTRS.color, new BufferAttribute(color, 4))
    if (aMat) geometry.setAttribute(VERTEX_ATTRS.mat, new BufferAttribute(aMat, 2))
    geometry.setIndex(new BufferAttribute(index, 1))
    const mesh = new Mesh(geometry, materials[kind === 'solidNoShadow' ? 'solid' : kind])
    mesh.castShadow = result.lod === 'near' && kind === 'solid'
    mesh.receiveShadow = true
    mesh.name = kind
    meshes.push(mesh)
  }
  const signs = result.signs.length ? shopSigns(result.signs, materials) : undefined
  if (signs) meshes.push(signs.mesh)
  for (const mesh of meshes) group.add(mesh)
  return {
    group,
    result,
    data,
    dispose() {
      group.removeFromParent()
      for (const mesh of meshes) mesh.geometry.dispose()
      signs?.dispose()
    },
  }
}

type Job = { id: number; key: string; lod: TileLOD; data: CityTileData; stale?: boolean }
type Slot = { worker: Worker; job?: Job }
type Reply =
  { type: 'built'; id: number; result: TileBuildResult } | { type: 'error'; id: number; message: string }

export function createCityStreamer(
  worldBaseUrl: string,
  manifest: CityManifest,
  terrain: CityTerrainData,
  materials: CityMaterialLibrary,
  onLoadedTilesChanged?: (loadedKeys: Set<string>) => void,
) {
  const root = new Group()
  const base = worldBaseUrl.replace(/\/?$/, '/')
  const cache = new Map<string, CityTileData>()
  const mounted = new Map<string, ReturnType<typeof mount>>()
  let hiddenBuildings = new Set<number>()
  const rebuild = new Set<string>()
  const fetching = new Map<string, AbortController>()
  const workers: Slot[] = []
  const desired = new Map<string, TileLOD>()
  const failures = new Map<string, number>()
  const waiters = new Set<() => void>()
  let serial = 0,
    disposed = false,
    center = ''
  function remember(key: string, data: CityTileData) {
    cache.delete(key)
    cache.set(key, data)
    if (cache.size > 48) cache.delete(cache.keys().next().value!)
  }
  function notify() {
    for (const check of waiters) check()
    onLoadedTilesChanged?.(new Set(mounted.keys()))
  }
  function failed(key: string, error: unknown) {
    if (disposed || !desired.has(key)) return
    const count = (failures.get(key) ?? 0) + 1
    failures.set(key, count)
    if (count === 3) console.error('City tile failed', key, error)
    for (const check of waiters) check()
  }
  function spawn(restarts = 0) {
    const worker = new Worker('./tile-worker.js', { type: 'module' })
    const slot: Slot = { worker }
    workers.push(slot)
    const terrainBuffer = terrain.halfMeters.slice().buffer
    worker.postMessage({ type: 'init', terrainBuffer }, [terrainBuffer])
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      const job = slot.job
      if (disposed || !job || job.id !== data.id) return
      slot.job = undefined
      restarts = 0
      if (!job.stale && desired.get(job.key) === job.lod) {
        if (data.type === 'error') failed(job.key, data.message)
        else {
          try {
            const next = mount(data.result, job.data, materials)
            root.add(next.group)
            mounted.get(job.key)?.dispose()
            mounted.set(job.key, next)
            rebuild.delete(job.key)
            failures.delete(job.key)
          } catch (error) {
            failed(job.key, error)
          }
          notify()
        }
      }
      pump()
    }
    worker.onerror = (event) => {
      if (disposed || !workers.includes(slot)) return
      worker.terminate()
      const job = slot.job
      slot.job = undefined
      if (job && !job.stale) failed(job.key, event.message)
      workers.splice(workers.indexOf(slot), 1)
      if (restarts < 2) spawn(restarts + 1)
      pump()
      for (const check of waiters) check()
    }
  }
  for (let i = 0; i < 3; i++) spawn()
  async function request(key: string) {
    const controller = new AbortController()
    fetching.set(key, controller)
    try {
      const response = await fetch(base + manifest.tiles[key].file, { signal: controller.signal })
      if (!response.ok) throw new Error(`HTTP ${response.status} for tile ${key}`)
      const data: CityTileData = await response.json()
      if (tileKey(data.tx, data.tz) !== key) throw new Error('Tile coordinates disagree with manifest')
      if (!controller.signal.aborted) remember(key, data)
    } catch (error) {
      if (!controller.signal.aborted) failed(key, error)
    } finally {
      if (fetching.get(key) === controller) fetching.delete(key)
      pump()
    }
  }
  function setHiddenBuildings(ids: ReadonlySet<number>) {
    if (disposed) return
    const changed = new Set<number>()
    for (const id of ids) if (!hiddenBuildings.has(id)) changed.add(id)
    for (const id of hiddenBuildings) if (!ids.has(id)) changed.add(id)
    if (!changed.size) return
    hiddenBuildings = new Set(ids)
    const affected = (data: CityTileData) => data.buildings.some((b) => changed.has(b.id))
    for (const { job } of workers) {
      if (job && affected(job.data)) job.stale = true
    }
    for (const key of desired.keys()) {
      const data = mounted.get(key)?.data ?? cache.get(key)
      if (!data || !affected(data)) continue
      rebuild.add(key)
      failures.delete(key)
    }
    pump()
  }
  function pump() {
    if (disposed) return
    const queue = rebuild.size ? new Set([...rebuild, ...desired.keys()]) : desired.keys()
    for (const key of queue) {
      const lod = desired.get(key)!
      const old = mounted.get(key)
      if (
        (old?.result.lod === lod && !rebuild.has(key)) ||
        fetching.has(key) ||
        (failures.get(key) ?? 0) >= 3 ||
        workers.some((slot) => slot.job?.key === key)
      )
        continue
      const data = old?.data ?? cache.get(key)
      if (!data) {
        if (fetching.size < 8) void request(key)
        continue
      }
      const slot = workers.find((s) => !s.job)
      if (!slot) continue
      remember(key, data)
      slot.job = { key, lod, data, id: ++serial }
      const tile = hiddenBuildings.size
        ? { ...data, buildings: data.buildings.filter((b) => !hiddenBuildings.has(b.id)) }
        : data
      slot.worker.postMessage({ type: 'build', id: serial, tile, lod })
    }
  }
  function update(wx: number, wz: number) {
    const [tx, tz] = tileCoord(wx, wz)
    const key = tileKey(tx, tz)
    if (disposed || center === key) return
    center = key
    desired.clear()
    failures.clear()
    const entries = []
    for (let z = tz - 2; z <= tz + 2; z++)
      for (let x = tx - 2; x <= tx + 2; x++) {
        const k = tileKey(x, z)
        if (!manifest.tiles[k]) continue
        const near = Math.max(Math.abs(x - tx), Math.abs(z - tz)) <= 1
        const distance = Math.hypot((x + 0.5) * TILE_SIZE - wx, (z + 0.5) * TILE_SIZE - wz)
        entries.push({ k, near, distance })
      }
    entries.sort((a, b) => Number(b.near) - Number(a.near) || a.distance - b.distance)
    for (const { k, near } of entries) {
      desired.set(k, near ? 'near' : 'mid')
      const data = mounted.get(k)?.data ?? cache.get(k)
      if (data) remember(k, data)
    }
    for (const k of rebuild) if (!desired.has(k)) rebuild.delete(k)
    for (const [k, controller] of fetching)
      if (!desired.has(k)) {
        fetching.delete(k)
        controller.abort()
      }
    let changed = false
    for (const [k, tile] of mounted)
      if (!desired.has(k)) {
        tile.dispose()
        mounted.delete(k)
        changed = true
      }
    pump()
    if (changed) notify()
    else for (const check of waiters) check()
  }
  function waitUntilSettled(wx: number, wz: number, timeoutMs = 15000) {
    update(wx, wz)
    const target = center
    const core = [...desired.keys()].filter((k) => desired.get(k) === 'near')
    return new Promise<void>((resolve, reject) => {
      const finish = (reason?: string) => {
        clearTimeout(timer)
        waiters.delete(check)
        if (reason) reject(new Error(reason))
        else resolve()
      }
      const check = () => {
        if (disposed || target !== center) return finish('City tile request superseded or disposed')
        const missing = core.filter((k) => rebuild.has(k) || mounted.get(k)?.result.lod !== 'near')
        if (!missing.length) return finish()
        if (!workers.length || missing.some((k) => (failures.get(k) ?? 0) >= 3))
          finish('Failed to load city tiles ' + missing.join(', '))
      }
      const timer = setTimeout(() => finish('Timed out waiting for city tiles around ' + target), timeoutMs)
      waiters.add(check)
      check()
    })
  }
  function getNearestRoadInfo(wx: number, wz: number) {
    const local = mounted.get(tileKey(...tileCoord(wx, wz)))
    let hood: string = local?.data.hood ?? 'san-francisco'
    let road = '',
      dist = Infinity,
      cross: string | undefined,
      second = Infinity
    for (const { data } of mounted.values()) {
      if (Math.abs(wx / TILE_SIZE - data.tx - 0.5) > 1.5 || Math.abs(wz / TILE_SIZE - data.tz - 0.5) > 1.5)
        continue
      for (const { name, pts } of data.roads)
        for (let i = 2; i < pts.length; i += 2) {
          const dx = pts[i] - pts[i - 2],
            dz = pts[i + 1] - pts[i - 1],
            x = wx - pts[i - 2],
            z = wz - pts[i - 1]
          const t = Math.min(1, Math.max(0, (x * dx + z * dz) / (dx * dx + dz * dz || 1)))
          const d = (x - t * dx) ** 2 + (z - t * dz) ** 2
          if (d < dist) {
            if (road !== name) {
              cross = road || undefined
              second = dist
            }
            dist = d
            road = name
            if (!local) hood = data.hood
          } else if (name !== road && d < second) {
            second = d
            cross = name
          }
        }
    }
    return { road, cross: second < 40 ** 2 ? cross : undefined, dist: Math.sqrt(dist), hood }
  }
  function getStats() {
    let nearTiles = 0,
      midTiles = 0,
      totalTriangles = 0,
      pending = 0
    for (const { result } of mounted.values()) {
      if (result.lod === 'near') nearTiles++
      else midTiles++
      totalTriangles += result.triangles + result.signs.length * 2
    }
    for (const [key, lod] of desired)
      if ((rebuild.has(key) || mounted.get(key)?.result.lod !== lod) && (failures.get(key) ?? 0) < 3) pending++
    return { nearTiles, midTiles, pending, totalTriangles, workerCount: workers.length }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    for (const slot of workers) slot.worker.terminate()
    workers.length = 0
    for (const controller of fetching.values()) controller.abort()
    for (const tile of mounted.values()) tile.dispose()
    fetching.clear()
    desired.clear()
    rebuild.clear()
    hiddenBuildings.clear()
    cache.clear()
    mounted.clear()
    notify()
  }
  return {
    root,
    update,
    setHiddenBuildings,
    waitUntilSettled,
    getStats,
    getNearestRoadInfo,
    dispose,
    getLoadedTiles: () => Array.from(mounted.values(), (t) => t.data),
    getNearTileResults: () => Array.from(mounted.values(), (t) => t.result).filter((r) => r.lod === 'near'),
  }
}
