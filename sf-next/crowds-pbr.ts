import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  DetachedBindMode,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Matrix4,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector3,
} from 'three/webgpu'
import {
  sampleCityGroundY,
  type CityMaterialLibrary,
  type CityTerrainData,
  type TileBuildResult,
} from './city-contracts'
import { assetBytes, inflate, packedTexture } from './fleet-pbr'

const actors = ['f001', 'm001', 'f002', 'm002', 'f004', 'm003', 'f006', 'm009', 'f011', 'm013']
const joints = 22
const stride = joints * 16
const capacity = 32
type Span = TileBuildResult['sidewalkSpans'][number]

function parseClips(data: ArrayBuffer) {
  const view = new DataView(data)
  let offset = 0
  const clips = Array.from({ length: 8 }, () => {
    const count = view.getUint32(offset, true)
    const duration = view.getFloat32(offset + 4, true)
    const length = view.getFloat32(offset + 8, true)
    offset += 12
    const frames = new Float32Array(data, offset, count * stride)
    offset += frames.byteLength
    return { count, duration, length, frames }
  })
  if (offset !== data.byteLength) throw new Error('Unexpected motion layout')
  return clips
}

type Clip = ReturnType<typeof parseClips>[number]

async function decode(tag: string, file: ArrayBuffer, materials: CityMaterialLibrary) {
  const cut = 4 + new DataView(file).getUint32(0, true)
  const data = await inflate(file.slice(4, cut))
  const [count, indices, jointCount] = new Uint32Array(data, 0, 3)
  if (jointCount !== joints || data.byteLength !== 16 + stride * 4 + indices * 2 + count * 21) {
    throw new Error(`Invalid Rocketbox mesh ${tag}`)
  }
  const inverse = new Float32Array(data, 16, stride)
  const bind = Array.from({ length: joints }, (_, i) => new Matrix4().fromArray(inverse, i * 16))
  const geometry = new BufferGeometry()
  let offset = 16 + inverse.byteLength
  geometry.setIndex(new BufferAttribute(new Uint16Array(data, offset, indices), 1))
  offset += indices * 2
  const positions = Float32Array.from(new Int16Array(data, offset, count * 3), (v) => v / 10000)
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  offset += count * 6
  geometry.setAttribute('uv', new BufferAttribute(new Uint16Array(data, offset, count * 2), 2, true))
  offset += count * 4
  const normals = Float32Array.from(new Int8Array(data, offset, count * 3), (v) => v / 127)
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
  offset += count * 3
  const skin = new InterleavedBuffer(new Uint8Array(data, offset, count * 8), 8)
  geometry.setAttribute('skinIndex', new InterleavedBufferAttribute(skin, 4, 0))
  geometry.setAttribute('skinWeight', new InterleavedBufferAttribute(skin, 4, 4, true))
  const map = await packedTexture(file.slice(cut), 4)
  const material = materials.createPersonMaterial(map)
  return {
    tag,
    geometry,
    bind,
    material,
    dispose() {
      material.dispose()
      map.dispose()
      map.image.close()
      geometry.dispose()
    },
  }
}

function pose(skeleton: Skeleton, clip: Clip, phase: number) {
  const frame = (phase - Math.floor(phase)) * clip.count
  const a = Math.floor(frame)
  const b = (a + 1) % clip.count
  const t = frame - a
  // The clip stores absolute model-space poses. Three uploads the palette once per rendered frame.
  for (let j = 0; j < joints; j++) {
    const elements = skeleton.bones[j].matrixWorld.elements
    const from = a * stride + j * 16
    const to = b * stride + j * 16
    for (let k = 0; k < 16; k++) {
      const v = clip.frames[from + k]
      elements[k] = v + (clip.frames[to + k] - v) * t
    }
  }
}

function makeWalker(actor: Awaited<ReturnType<typeof decode>>, clip: Clip, index: number) {
  const bones = Array.from({ length: joints }, () => {
    const bone = new Bone()
    bone.matrixAutoUpdate = bone.matrixWorldAutoUpdate = false
    return bone
  })
  const body = new SkinnedMesh(actor.geometry, actor.material)
  body.name = actor.tag
  body.bindMode = DetachedBindMode
  body.bind(new Skeleton(bones, actor.bind), new Matrix4())
  body.boundingSphere = new Sphere(new Vector3(0, 0.98, 0), 1.16)
  body.castShadow = body.receiveShadow = true
  body.visible = false
  const speed = (clip.length / clip.duration) * (0.84 + ((index * 17) % 31) / 95)
  let span: Span | undefined
  let distance = 0,
    straight = 0,
    yaw = 0,
    phase = index * 0.319
  const radius = 0.26
  function assign(next?: Span) {
    span = next
    body.visible = !!span
    if (!span) return
    straight = Math.hypot(span.bx - span.ax, span.bz - span.az) - 1.6
    yaw = Math.atan2(span.bx - span.ax, span.bz - span.az)
    const start = index * 0.618034 + span.seed * 0.381966
    distance = (start - Math.floor(start)) * 2 * (straight + Math.PI * radius)
  }
  function update(dt: number, terrain: CityTerrainData) {
    if (!span) return
    const half = straight + Math.PI * radius
    distance = (distance + dt * speed) % (2 * half)
    const sign = distance < half ? 1 : -1
    const s = distance % half
    const turn = Math.max(0, s - straight) / radius
    const forward = Math.min(s, straight) + radius * Math.sin(turn)
    const side = sign * radius * Math.cos(turn)
    const along = 0.8 + (sign === 1 ? forward : straight - forward)
    const x = span.ax + Math.sin(yaw) * along + Math.cos(yaw) * side
    const z = span.az + Math.cos(yaw) * along - Math.sin(yaw) * side
    body.position.set(x, sampleCityGroundY(terrain, x, z) + 0.16, z)
    body.rotation.y = yaw + (sign === 1 ? 0 : Math.PI) - turn
    phase += (dt * speed) / clip.length
    pose(body.skeleton, clip, phase)
  }
  return {
    body,
    assign,
    update,
    get span() {
      return span
    },
  }
}

export async function createCrowdSystem(assetsBaseUrl: string, materials: CityMaterialLibrary) {
  const root = new Group()
  root.name = 'Sidewalks'
  const [clips, files] = await Promise.all([
    assetBytes(assetsBaseUrl, 'people/motion.bin').then(inflate).then(parseClips),
    Promise.all(actors.map((tag) => assetBytes(assetsBaseUrl, `people/${tag}.bin`))),
  ])
  const decoded = await Promise.allSettled(files.map((file, i) => decode(actors[i], file, materials)))
  const cast = decoded.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
  const failure = decoded.find((result) => result.status === 'rejected')
  if (failure) {
    for (const actor of cast) actor.dispose()
    throw failure.reason
  }
  const walkers = Array.from({ length: capacity }, (_, i) => {
    const actor = cast[i % cast.length]
    const walker = makeWalker(actor, clips[actor.tag.startsWith('m') ? 5 : 1], i)
    root.add(walker.body)
    return walker
  })
  const routes = new WeakMap<TileBuildResult, Span[]>()
  function sidewalks(tile: TileBuildResult) {
    const cached = routes.get(tile)
    if (cached) return cached
    const spans = tile.sidewalkSpans.flatMap((span) => {
      const { ax, az, bx, bz, y, seed } = span
      const count = Math.ceil(Math.hypot(bx - ax, bz - az) / 42)
      if (count <= 1) return [span]
      const dx = (bx - ax) / count,
        dz = (bz - az) / count
      return Array.from({ length: count }, (_, i) => ({
        ax: ax + i * dx,
        az: az + i * dz,
        bx: ax + (i + 1) * dx,
        bz: az + (i + 1) * dz,
        y,
        seed: seed + i,
      }))
    })
    routes.set(tile, spans)
    return spans
  }
  let count = 0
  function syncTiles(results: TileBuildResult[], terrain: CityTerrainData, x: number, z: number) {
    const occupied = new Set(walkers.map((w) => w.span))
    const candidates = []
    for (const tile of results) {
      for (const span of sidewalks(tile)) {
        const dx = span.bx - span.ax,
          dz = span.bz - span.az
        if (dx * dx + dz * dz < 25) continue
        const distance = Math.hypot(span.ax + dx / 2 - x, span.az + dz / 2 - z)
        if (distance < 300) candidates.push({ span, score: distance - (occupied.has(span) ? 26 : 0) })
      }
    }
    candidates.sort((a, b) => a.score - b.score)
    const selected = new Set(candidates.slice(0, capacity).map((c) => c.span))
    count = selected.size
    for (const walker of walkers) {
      if (walker.span && !selected.delete(walker.span)) walker.assign()
    }
    const available = selected.values()
    for (const walker of walkers) {
      if (walker.span) continue
      walker.assign(available.next().value)
      walker.update(0, terrain)
    }
  }
  function update(dt: number, terrain: CityTerrainData) {
    for (const walker of walkers) walker.update(dt, terrain)
  }
  function dispose() {
    for (const walker of walkers) walker.body.skeleton.dispose()
    for (const actor of cast) actor.dispose()
    count = 0
    root.clear()
    root.removeFromParent()
  }
  return {
    root,
    syncTiles,
    update,
    get count() {
      return count
    },
    dispose,
  }
}
