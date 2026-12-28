import { Box3, Group, Quaternion, Ray, Scene, ShapeUtils, Vector2, Vector3 } from 'three/webgpu'
import {
  sampleCityGroundY,
  tileKey,
  type CityMaterialLibrary,
  type CityTerrainData,
  type CityTileData,
  type TileBuilding,
} from './city-contracts'
import type {
  DestructionClientHandle,
  DestructionDebrisBody as Piece,
  DestructionImpactRequest,
  DestructionRaycastHit as Hit,
  DestructionStrikeResult as Result,
  DestructionStats,
  RubbleCollider,
} from './gameplay-contracts'
import type { Command, Event, Parcel, Patch, Site, Replacement } from './destruction-worker'
import { destructionRenderer, insideDeck } from './destruction-pbr'

type Entry = {
  building: TileBuilding
  tileKey: string
  ring: number[]
  radius: number
  parcel?: Parcel
}
type Save = { sites: Site[]; rubble: Piece[] }
type Pending = {
  resolve: (value: Result) => void
  reject: (e: Error) => void
  start: number
}
const patchWidth = 192
function entry(building: TileBuilding, key: string): Entry {
  const { x, z, ring } = building
  let radius = 0
  for (let i = 0; i < ring.length; i += 2) radius = Math.max(radius, Math.hypot(ring[i], ring[i + 1]))
  return {
    building,
    tileKey: key,
    radius,
    ring: ring.map((n, i) => n + (i % 2 ? z : x)),
  }
}
function parcel(e: Entry) {
  if (!e.parcel) {
    const points: Vector2[] = []
    for (let i = 0; i < e.ring.length; i += 2) points.push(new Vector2(e.ring[i], e.ring[i + 1]))
    e.parcel = {
      building: e.building,
      tileKey: e.tileKey,
      triangles: ShapeUtils.triangulateShape(points, []),
    }
  }
  return e.parcel
}

function ledger() {
  let db: IDBDatabase | undefined
  let opening: Promise<IDBDatabase | undefined> | undefined
  function open() {
    if (!opening)
      opening = new Promise<IDBDatabase | undefined>((resolve) => {
        if (typeof indexedDB === 'undefined') {
          resolve(undefined)
          return
        }
        const req = indexedDB.open('sf-next-destruction', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('aftermath')
        req.onerror = req.onblocked = () => resolve(undefined)
        req.onsuccess = () => {
          db = req.result
          resolve(db)
        }
      }).catch(() => undefined)
    return opening
  }
  return {
    async read(): Promise<Save | undefined> {
      const db = await open()
      if (!db) return
      return new Promise<Save | undefined>((resolve) => {
        const req = db.transaction('aftermath').objectStore('aftermath').get('v1')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(undefined)
      })
    },
    write(save?: Save) {
      if (!db) return
      const store = db.transaction('aftermath', 'readwrite').objectStore('aftermath')
      if (save) store.put(save, 'v1')
      else store.delete('v1')
    },
    async clear() {
      if (!db) await open()
      this.write()
    },
    close() {
      db?.close()
    },
  }
}

function polygon(points: Vector3[]) {
  points.sort((a, b) => a.x - b.x || a.z - b.z)
  const hull: Vector3[] = []
  for (let pass = 0; pass < 2; pass++) {
    const start = hull.length
    for (const p of points) {
      while (hull.length >= start + 2) {
        const a = hull[hull.length - 2],
          b = hull[hull.length - 1]
        if ((b.x - a.x) * (p.z - a.z) > (b.z - a.z) * (p.x - a.x)) break
        hull.pop()
      }
      hull.push(p)
    }
    hull.pop()
    points.reverse()
  }
  return hull.flatMap((p) => [p.x, p.z])
}

function obb() {
  const local = new Ray(),
    box = new Box3(),
    q = new Quaternion(),
    center = new Vector3(),
    point = new Vector3()
  return (ray: Ray, p: Piece, limit: number): Hit | null => {
    center.fromArray(p.p)
    const [w, h, d] = p.size,
      r2 = (w * w + h * h + d * d) * 0.25
    if (ray.distanceSqToPoint(center) > r2) return null
    q.fromArray(p.q).invert()
    local.origin.copy(ray.origin).sub(center).applyQuaternion(q)
    local.direction.copy(ray.direction).applyQuaternion(q)
    box.max.set(w / 2, h / 2, d / 2)
    box.min.copy(box.max).negate()
    if (!local.intersectBox(box, point)) return null
    const dist = point.distanceTo(local.origin)
    if (dist > limit || dist < 0.002) return null
    const dx = Math.abs(point.x / w),
      dy = Math.abs(point.y / h),
      dz = Math.abs(point.z / d)
    const normal =
      dx > dy && dx > dz
        ? new Vector3(Math.sign(point.x), 0, 0)
        : dy > dz
          ? new Vector3(0, Math.sign(point.y), 0)
          : new Vector3(0, 0, Math.sign(point.z))
    return {
      dist,
      point: ray.at(dist, new Vector3()),
      normal: normal.applyQuaternion(q.invert()),
      kind: 'rubble',
      debrisId: p.id,
    }
  }
}

export function createDestructionClient(
  terrain: CityTerrainData,
  materials: CityMaterialLibrary,
  scene: Scene,
): DestructionClientHandle {
  const root = new Group()
  root.name = 'Aftermath'
  scene.add(root)
  const tiles = new Map<string, CityTileData>(),
    index = new Map<number, Entry>(),
    hidden = new Set<number>()
  const sites = new Map<number, Site>(),
    pieces = new Map<number, Piece>(),
    sent = new Set<number>(),
    patches = new Set<string>()
  const dirty = new Map<number, Replacement>()
  const pending = new Map<number, Pending>(),
    save = ledger(),
    boxHit = obb()
  const ground = (x: number, z: number) => sampleCityGroundY(terrain, x, z)
  let worker: Worker | undefined,
    ready: Promise<void> | undefined,
    loaded = false,
    disposed = false
  let failReady: ((e: Error) => void) | undefined
  let view: ReturnType<typeof destructionRenderer> | undefined
  let seq = 0,
    dtPending = 0,
    inFlight = false,
    active = 0,
    lastImpactMs = 0,
    restrikes = 0,
    cascades = 0
  let generation = 0,
    saveTimer: ReturnType<typeof setTimeout> | undefined,
    colliders: RubbleCollider[] | undefined
  let onHidden: ((ids: ReadonlySet<number>) => void) | undefined,
    onCollapse: ((id: number, x: number, z: number) => void) | undefined
  const render = () => (view ??= destructionRenderer(root, materials))
  function persist() {
    clearTimeout(saveTimer)
    saveTimer = undefined
    if (sites.size) save.write({ sites: [...sites.values()], rubble: [...pieces.values()] })
  }
  function queueSave() {
    if (!saveTimer) saveTimer = setTimeout(persist, 720)
  }
  function syncTiles(data: CityTileData[]) {
    if (tiles.size === data.length && data.every((t) => tiles.get(tileKey(t.tx, t.tz)) === t)) return
    tiles.clear()
    index.clear()
    for (const t of data) {
      const key = tileKey(t.tx, t.tz)
      tiles.set(key, t)
      for (const b of t.buildings) index.set(b.id, entry(b, key))
    }
    for (const s of sites.values())
      if (!index.has(s.siteId)) index.set(s.siteId, entry(s.building, s.tileKey))
  }
  function context(entries: Entry[], at: [number, number, number][]) {
    const nearby: Parcel[] = [],
      local: Patch[] = []
    for (const e of entries) {
      if (sent.has(e.building.id)) continue
      sent.add(e.building.id)
      nearby.push(parcel(e))
    }
    for (const [cx, , cz] of at) {
      for (let i = Math.floor((cx - 92) / patchWidth); i <= Math.floor((cx + 92) / patchWidth); i++)
        for (let j = Math.floor((cz - 92) / patchWidth); j <= Math.floor((cz + 92) / patchWidth); j++) {
          const key = i + ',' + j
          if (patches.has(key)) continue
          patches.add(key)
          const x = i * patchWidth,
            z = j * patchWidth,
            step = patchWidth / 24,
            heights = new Float32Array(625)
          for (let k = 0; k < 625; k++)
            heights[k] = ground(x + (k % 25) * step, z + Math.floor(k / 25) * step)
          local.push({ x, z, step, heights })
        }
    }
    return { nearby, patches: local }
  }
  function send(msg: Command) {
    worker!.postMessage(msg, 'patches' in msg ? msg.patches.map((p) => p.heights.buffer) : [])
  }
  function refresh(id: number) {
    const data = dirty.get(id)
    if (!data) return
    dirty.delete(id)
    render().replace(sites.get(id)!, data)
  }
  function receive(frame: Extract<Event, { type: 'frame' }>) {
    if (frame.tick) inFlight = false
    const previous = active
    let notify = false
    const collapsed: Site[] = []
    for (const data of frame.replacements) dirty.set(data.siteId, data)
    for (const s of frame.sites) {
      const old = sites.get(s.siteId),
        b = s.building
      sites.set(s.siteId, s)
      if (!hidden.has(s.siteId)) {
        hidden.add(s.siteId)
        notify = true
      }
      if (!index.has(b.id)) index.set(b.id, entry(b, s.tileKey))
      if (s.collapsed && (!old?.collapsed || old.topHeight > s.topHeight)) collapsed.push(s)
    }
    if (notify) onHidden?.(new Set(hidden))
    for (const s of collapsed) {
      const b = s.building
      if (loaded && s.mound) render().plume(s.mound.peak, 46, 11)
      onCollapse?.(s.siteId, b.x, b.z)
    }
    for (const [id, angle] of frame.lean) {
      const s = sites.get(id)
      if (s) {
        s.tiltAngle = angle
        render().lean(s)
      }
    }
    for (const p of frame.spawned) pieces.set(p.id, p)
    for (const id of frame.retired) pieces.delete(id)
    const a = frame.poses
    for (let i = 0; i < a.length; i += 10) {
      const p = pieces.get(a[i])
      if (!p) continue
      p.settled = !!a[i + 1]
      p.p = [a[i + 2], a[i + 3], a[i + 4]]
      p.q = [a[i + 5], a[i + 6], a[i + 7], a[i + 8]]
      p.speed = a[i + 9]
    }
    if (a.length || frame.spawned.length || frame.retired.length || frame.sites.length) {
      colliders = undefined
      active = 0
      for (const s of sites.values()) s.activeRubbleCount = s.settledRubbleCount = 0
      for (const p of pieces.values()) {
        const s = sites.get(p.siteId)!
        if (p.settled) s.settledRubbleCount++
        else {
          s.activeRubbleCount++
          active++
        }
      }
      render().update(pieces.values())
    }
    if (frame.sites.length || (previous && !active) || frame.reply) queueSave()
    for (const p of frame.dust.slice(0, 16)) render().plume(p, 5, 4.5)
    cascades += frame.cascades
    if (frame.reply) {
      const { id, result } = frame.reply,
        op = pending.get(id)
      if (op) {
        pending.delete(id)
        lastImpactMs = performance.now() - op.start
        restrikes += result.rubbleRestruck
        op.resolve(result)
      }
    }
  }
  function shutdown(reason: Error) {
    worker?.terminate()
    worker = undefined
    failReady?.(reason)
    failReady = undefined
    ready = undefined
    loaded = false
    inFlight = false
    dtPending = 0
    for (const op of pending.values()) op.reject(reason)
    pending.clear()
    sent.clear()
    patches.clear()
  }
  function ensureLoaded() {
    if (disposed) return Promise.reject(Error('Destruction client disposed'))
    if (ready) return ready
    const instance = (worker = new Worker('./destruction-worker.js', {
      type: 'module',
    }))
    const snapshot = sites.size
      ? Promise.resolve({
          sites: [...sites.values()],
          rubble: [...pieces.values()],
        })
      : save.read().catch(() => undefined)
    ready = new Promise<void>((resolve, reject) => {
      failReady = reject
      let restoring = false
      const finish = () => {
        render()
        loaded = true
        failReady = undefined
        resolve()
      }
      instance.onerror = (e) => {
        if (worker === instance) shutdown(Error(e.message || 'Destruction worker failed'))
      }
      instance.onmessage = async ({ data }: MessageEvent<Event>) => {
        if (instance !== worker) return
        try {
          if (data.type === 'ready') {
            const saved = await snapshot
            if (instance !== worker) return
            if (saved?.sites.length) {
              const entries = saved.sites.map((s) => entry(s.building, s.tileKey))
              const points: [number, number, number][] = entries.map(({ building: b }) => [b.x, b.g, b.z])
              restoring = true
              send({
                type: 'restore',
                ...saved,
                ...context(entries, points.concat(saved.rubble.map((p) => p.p))),
              })
            } else {
              for (const e of index.values()) {
                if (e.building.h < 14 || e.building.h > 24 || e.radius < 15 || e.radius > 26) continue
                send({ type: 'prime', parcel: parcel(e) })
                break
              }
              finish()
            }
          } else {
            receive(data)
            if (restoring) {
              restoring = false
              finish()
            }
          }
        } catch (e) {
          shutdown(e instanceof Error ? e : Error(String(e)))
        }
      }
    })
    return ready
  }
  async function strike(req: DestructionImpactRequest) {
    const current = generation
    await ensureLoaded()
    if (current !== generation) throw Error('Aftermath reset')
    const [x, , z] = req.hitPoint
    const near: Entry[] = []
    const at = [req.hitPoint]
    const target = req.buildingId === undefined ? undefined : index.get(req.buildingId)
    if (target) at.push([target.building.x, target.building.g, target.building.z])
    for (const e of index.values()) {
      const b = e.building
      if (
        b.id === req.buildingId ||
        Math.hypot(x - b.x, z - b.z) < e.radius + 54 ||
        (target &&
          Math.hypot(target.building.x - b.x, target.building.z - b.z) < target.radius + e.radius + 40)
      )
        near.push(e)
    }
    render().blast(req)
    const id = ++seq
    return new Promise<Result>((resolve, reject) => {
      pending.set(id, { resolve, reject, start: performance.now() })
      send({ type: 'strike', id, req, ...context(near, at) })
    })
  }
  function step(dt: number, camera: Vector3) {
    if (!loaded) return
    dt = Math.min(0.1, Math.max(0, dt))
    for (const id of dirty.keys()) refresh(id)
    view?.step(dt, camera, sites)
    if (!active) {
      let leaning = false
      for (const s of sites.values())
        if (s.collapsing) {
          leaning = true
          break
        }
      if (!leaning) return
    }
    dtPending = Math.min(0.1, dtPending + dt)
    if (!inFlight && dtPending >= 1 / 60) {
      send({ type: 'step', dt: dtPending })
      dtPending = 0
      inFlight = true
    }
  }
  function raycastDestructible(origin: Vector3, direction: Vector3, maxDist: number) {
    if (maxDist <= 0 || !direction.lengthSq()) return null
    const dir = direction.clone().normalize(),
      ray = new Ray(origin, dir),
      temp = new Vector3()
    let best: Hit | null = null,
      limit = Math.min(maxDist, terrain.half * 3)
    function accept(hit: Hit | null) {
      if (hit && hit.dist <= limit && hit.dist > 0.001) {
        best = hit
        limit = hit.dist
      }
    }
    for (const p of pieces.values()) accept(boxHit(ray, p, limit))
    const slope = dir.x ** 2 + dir.z ** 2
    for (const { building: b, ring, radius } of index.values()) {
      const site = sites.get(b.id)
      const r = radius + (site?.collapsing ? b.h * 0.11 : site?.mound ? 5 : 0) + 0.5
      const dx = b.x - origin.x,
        dz = b.z - origin.z
      const t = slope ? Math.min(limit, Math.max(0, (dx * dir.x + dz * dir.z) / slope)) : 0
      if ((dx - dir.x * t) ** 2 + (dz - dir.z * t) ** 2 > r * r) continue
      if (site) {
        refresh(b.id)
        accept(view?.raycast(b.id, origin, dir, limit) ?? null)
        continue
      }
      if (dir.y < 0) {
        const dist = (b.g + b.h - origin.y) / dir.y
        if (dist > 0 && dist <= limit && insideDeck(ring, origin.x + dir.x * dist, origin.z + dir.z * dist))
          accept({
            dist,
            point: ray.at(dist, new Vector3()),
            kind: 'building',
            buildingId: b.id,
            normal: new Vector3(0, 1, 0),
          })
      }
      if (!slope) continue
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const x = ring[i] - origin.x,
          z = ring[i + 1] - origin.z,
          u = ring[j] - ring[i],
          v = ring[j + 1] - ring[i + 1]
        const det = dir.x * v - dir.z * u
        if (Math.abs(det) < 1e-8) continue
        const dist = (x * v - z * u) / det,
          f = (x * dir.z - z * dir.x) / det
        if (dist < 0.001 || dist > limit || f < 0 || f > 1) continue
        const y = origin.y + dist * dir.y
        if (y < b.g || y > b.g + b.h) continue
        const normal = new Vector3(-v, 0, u).normalize()
        if (normal.dot(dir) > 0) normal.negate()
        accept({
          dist,
          point: ray.at(dist, new Vector3()),
          normal,
          buildingId: b.id,
          kind: 'building',
        })
      }
    }
    function clearance(t: number) {
      ray.at(t, temp)
      return temp.y - ground(temp.x, temp.z)
    }
    let prev = 0
    for (let t = Math.min(2, limit); t <= limit; t = Math.min(t + 2, limit)) {
      if (clearance(t) <= 0) {
        let lo = prev,
          hi = t
        for (let i = 0; i < 13; i++) {
          const mid = (lo + hi) / 2
          if (clearance(mid) > 0) lo = mid
          else hi = mid
        }
        const point = ray.at(hi, new Vector3()),
          { x, z } = point
        const normal = new Vector3(
          ground(x - 0.5, z) - ground(x + 0.5, z),
          1,
          ground(x, z - 0.5) - ground(x, z + 0.5),
        ).normalize()
        accept({ dist: hi, point, normal, kind: 'ground' })
        break
      }
      if (t === limit) break
      prev = t
    }
    return best
  }
  function getWalkableSurfaces(x: number, z: number) {
    const surfaces: { y: number; normalY: number; siteId: number }[] = []
    for (const s of sites.values()) {
      if (s.mound) {
        const e = index.get(s.siteId)!
        if (!insideDeck(e.ring, x, z)) continue
        const t = s.mound.triangles
        const slabStart = t.length - s.mound.slabs.length * 18
        for (let i = 0; i < t.length; i += 9) {
          const px = x - t[i],
            pz = z - t[i + 2]
          const ax = t[i + 3] - t[i],
            az = t[i + 5] - t[i + 2],
            bx = t[i + 6] - t[i],
            bz = t[i + 8] - t[i + 2]
          const area = ax * bz - az * bx
          if (!area) continue
          const u = (px * bz - pz * bx) / area,
            v = (ax * pz - az * px) / area
          if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue
          const ay = t[i + 4] - t[i + 1],
            by = t[i + 7] - t[i + 1]
          const normalY = Math.abs(area) / Math.hypot(area, ay * bz - az * by, ax * by - ay * bx)
          surfaces.push({
            y: t[i + 1] + u * ay + v * by,
            normalY,
            siteId: s.siteId,
          })
          if (i < slabStart) i = slabStart - 9
          else if ((i - slabStart) % 18 === 0) i += 9
        }
        continue
      }
      for (const deck of s.exposedDecks) {
        let u = x,
          v = z,
          y = deck.y,
          normalY = 1
        const b = s.building,
          base = b.g + s.failure * s.rise
        if (s.collapsing && s.tiltAngle && deck.y > base) {
          const axis = new Vector3(s.tiltAxis[0], 0, s.tiltAxis[1])
          const n = new Vector3(0, 1, 0).applyAxisAngle(axis, s.tiltAngle)
          normalY = n.y
          y = base + (deck.y - base - n.x * (x - b.x) - n.z * (z - b.z)) / n.y
          const local = new Vector3(x - b.x, y - base, z - b.z).applyAxisAngle(axis, -s.tiltAngle)
          u = b.x + local.x
          v = b.z + local.z
        }
        if (!insideDeck(deck.ring, u, v)) continue
        if (
          deck.holes.some(([a, b, r]) => {
            const dx = u - a,
              dz = v - b
            if (dx * dx + dz * dz > r * r * 1.011) return false
            const angle = (Math.round((Math.atan2(dz, dx) * 16) / Math.PI) * Math.PI) / 16
            return dx * Math.cos(angle) + dz * Math.sin(angle) <= r
          })
        )
          continue
        surfaces.push({ y, normalY, siteId: s.siteId })
      }
    }
    const ray = new Ray(new Vector3(x, 1500, z), new Vector3(0, -1, 0))
    for (const p of pieces.values()) {
      if (!p.settled || p.kind === 'glass') continue
      const hit = boxHit(ray, p, 2000)
      if (hit)
        surfaces.push({
          y: hit.point.y,
          normalY: hit.normal.y,
          siteId: p.siteId,
        })
    }
    return surfaces.sort((a, b) => b.y - a.y)
  }
  function getRubbleColliders() {
    if (colliders) return colliders
    colliders = []
    for (const s of sites.values()) {
      if (!s.mound) continue
      const { ring, radius, building: b } = index.get(s.siteId)!
      colliders.push({
        x: b.x,
        z: b.z,
        r: radius,
        ring,
        topY: s.mound.peak[1],
      })
    }
    const q = new Quaternion()
    for (const p of pieces.values()) {
      const [x, y, z] = p.p,
        street = ground(x, z)
      if (p.kind === 'glass' || p.mass < 12 || y - street > 2.5 + Math.max(...p.size) * 0.5) continue
      q.fromArray(p.q)
      const corners: Vector3[] = []
      let r = 0,
        topY = -Infinity,
        low = Infinity
      for (let i = 0; i < 8; i++) {
        const v = new Vector3(
          p.size[0] * (i & 1 ? 0.5 : -0.5),
          p.size[1] * (i & 2 ? 0.5 : -0.5),
          p.size[2] * (i & 4 ? 0.5 : -0.5),
        ).applyQuaternion(q)
        r = Math.max(r, Math.hypot(v.x, v.z))
        topY = Math.max(topY, y + v.y)
        low = Math.min(low, y + v.y)
        v.x += x
        v.z += z
        corners.push(v)
      }
      if (low < street + 1.7 && topY > street + 0.16)
        colliders.push({ x, z, r, topY, ring: polygon(corners) })
    }
    return colliders
  }
  function getStats(): DestructionStats {
    let collapsedSites = 0,
      glassShardsBroken = 0
    for (const s of sites.values()) {
      if (s.collapsed) collapsedSites++
      glassShardsBroken += s.glassShattered.length
    }
    return {
      physicsLoaded: loaded,
      workerActive: !!worker,
      damagedSites: sites.size,
      collapsedSites,
      activeBodies: active,
      settledBodies: pieces.size - active,
      glassShardsBroken,
      lastImpactMs,
      totalDebrisDrawCalls: view?.calls() ?? 0,
      rubbleRestrikes: restrikes,
      neighborCascades: cascades,
    }
  }
  function clear() {
    generation++
    clearTimeout(saveTimer)
    saveTimer = undefined
    shutdown(Error('Aftermath closed'))
    view?.dispose()
    view = undefined
    dirty.clear()
    sites.clear()
    pieces.clear()
    hidden.clear()
    colliders = undefined
    active = lastImpactMs = restrikes = cascades = 0
    const data = [...tiles.values()]
    tiles.clear()
    index.clear()
    syncTiles(data)
  }
  return {
    root,
    get loaded() {
      return loaded
    },
    ensureLoaded,
    syncTiles,
    strike,
    step,
    raycastDestructible,
    getWalkableSurfaces,
    getRubbleColliders,
    getStats,
    getHiddenBuildingIds: () => hidden,
    getSiteSnapshot: (id) => sites.get(id) ?? null,
    onHiddenBuildingsChanged: (cb) => {
      onHidden = cb
    },
    onCollapseComplete: (cb) => {
      onCollapse = cb
    },
    resetAftermath() {
      clear()
      void save.clear()
      onHidden?.(new Set())
    },
    dispose() {
      if (disposed) return
      disposed = true
      persist()
      clear()
      save.close()
      root.removeFromParent()
      tiles.clear()
      index.clear()
    },
  }
}
