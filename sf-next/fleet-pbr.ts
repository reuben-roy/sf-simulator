import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  SRGBColorSpace,
  Texture,
  type MeshPhysicalNodeMaterial,
  type Node,
} from 'three/webgpu'
import { attribute, mix, vec3 } from 'three/tsl'
import { bodies, models, type Series } from '../src/lineup'
import type { CityMaterialLibrary } from './city-contracts'

export async function assetBytes(base: string, file: string) {
  const response = await fetch(base.replace(/\/?$/, '/') + file)
  if (!response.ok) throw new Error(`${file} returned ${response.status}`)
  return response.arrayBuffer()
}

export function inflate(buffer: ArrayBuffer) {
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}

export async function packedTexture(bytes: ArrayBuffer, anisotropy: number) {
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
  const texture = new Texture(image)
  texture.flipY = false
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  texture.needsUpdate = true
  return texture
}

function parseFleet(file: ArrayBuffer) {
  let cursor = 0
  function range(bytes: number) {
    const start = cursor
    cursor += Math.ceil(bytes / 4) * 4
    if (cursor > file.byteLength) throw new Error('Truncated motorpool')
    return start
  }
  const result = new Map(
    models.map((model) => {
      const [n, opaque, glass, distant] = new Uint32Array(file, range(16), 4)
      const hubs = Float32Array.from(new Int16Array(file, range(32), 16), (v) => v / 4000)
      const position = Float32Array.from(new Int16Array(file, range(n * 6), n * 3), (v) => v / 4000)
      const normals = new Int8Array(file, range(n * 4), n * 4)
      const uv = new Uint16Array(file, range(n * 4), n * 2)
      const data = new Uint8Array(file, range(n * 4), n * 4)
      const near = new Uint16Array(file, range((opaque + glass) * 2), opaque + glass)
      const far = new Uint16Array(file, range(distant * 2), distant)
      const normal = new Float32Array(n * 3)
      const coating = new Float32Array(n * 4)
      for (let i = 0; i < n; i++) {
        coating[i * 4] = data[i * 4] >> 4 ? 16 : data[i * 4] & 15
        for (let k = 0; k < 3; k++) {
          normal[i * 3 + k] = normals[i * 4 + k] / 127
          coating[i * 4 + k + 1] = data[i * 4 + k + 1] / 255
        }
      }
      const attrs = {
        position: new BufferAttribute(position, 3),
        normal: new BufferAttribute(normal, 3),
        uv: new BufferAttribute(uv, 2, true),
        coating: new BufferAttribute(coating, 4),
      }
      function geometry(index: Uint16Array, hub?: Float32Array) {
        const g = new BufferGeometry()
        if (hub) {
          const vertices = [...new Set(index)]
          const remap = new Map(vertices.map((v, i) => [v, i]))
          for (const [name, attr] of Object.entries(attrs)) {
            const copy = new BufferAttribute(new Float32Array(vertices.length * attr.itemSize), attr.itemSize)
            vertices.forEach((v, i) => {
              for (let k = 0; k < attr.itemSize; k++) {
                copy.setComponent(i, k, attr.getComponent(v, k) - (name === 'position' ? hub[k] : 0))
              }
            })
            g.setAttribute(name, copy)
          }
          index = index.map((v) => remap.get(v)!)
        } else {
          for (const [name, attr] of Object.entries(attrs)) g.setAttribute(name, attr)
        }
        g.setIndex(new BufferAttribute(index, 1))
        g.computeBoundingSphere()
        return g
      }
      const parts = Array.from({ length: 5 }, () => [] as number[])
      for (let i = 0; i < opaque; i += 3) {
        const wheel = data[near[i] * 4] >> 4
        parts[wheel].push(near[i], near[i + 1], near[i + 2])
      }
      const wheels = parts.slice(1).map((indices, i) => {
        const hub = hubs.subarray(i * 4, i * 4 + 4)
        if (!indices.length || !(hub[3] > 0)) throw new Error(`Invalid wheel on ${model}`)
        return { hub, geometry: geometry(new Uint16Array(indices), hub) }
      })
      return [
        model,
        {
          wheels,
          coachwork: geometry(new Uint16Array(parts[0])),
          windows: geometry(near.subarray(opaque)),
          // Packed positions already include the hub offsets at neutral steering and zero spin.
          parked: geometry(near.subarray(0, opaque)),
          distant: geometry(far.subarray(0, distant - glass)),
        },
      ] as const
    }),
  )
  if (cursor !== file.byteLength) throw new Error('Unexpected motorpool layout')
  return result
}

export type FleetLibrary = Awaited<ReturnType<typeof createFleetLibrary>>
export type FleetCar = ReturnType<FleetLibrary['spawnCar']>

export async function createFleetLibrary(assetsBaseUrl: string, materials: CityMaterialLibrary) {
  const [cars, image] = await Promise.all([
    assetBytes(assetsBaseUrl, 'vehicles/motorpool.bin').then(inflate).then(parseFleet),
    assetBytes(assetsBaseUrl, 'vehicles/motorpool.webp'),
  ])
  const atlas = await packedTexture(image, 8)
  const finishes = new Map<number, MeshPhysicalNodeMaterial>()
  function finish(tint: number, glass = false, wheel = false) {
    const key = glass ? -1 : wheel ? -2 : tint
    let material = finishes.get(key)
    if (!material) {
      material = materials.createMotorpoolMaterial(atlas, tint, glass, wheel)
      finishes.set(key, material)
    }
    return material
  }

  // The paint shader is linear in its tint. Interpolating the endpoints leaves trim and lamps unchanged.
  const painted = materials.createMotorpoolMaterial(atlas, 0xffffff, false)
  const base = materials.createMotorpoolMaterial(atlas, 0, false)
  const wheel = finish(0xeeeeee, false, true)
  const tint = attribute('fleetTint', 'vec3')
  const tire = attribute('coating', 'vec4').x.equal(16)
  painted.colorNode = tire.select(
    wheel.colorNode as Node<'vec3'>,
    mix(base.colorNode as Node<'vec3'>, painted.colorNode as Node<'vec3'>, tint),
  )
  painted.emissiveNode = tire.select(
    vec3(0),
    mix(base.emissiveNode as Node<'vec3'>, painted.emissiveNode as Node<'vec3'>, tint),
  )
  painted.roughnessNode = tire.select(wheel.roughnessNode!, painted.roughnessNode!)

  function parkedBatch(model: Series, capacity: number) {
    const { parked, windows } = cars.get(model)!
    const colors = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    parked.setAttribute('fleetTint', colors)
    const body = new InstancedMesh(parked, painted, capacity)
    const glass = new InstancedMesh(windows, finish(0xffffff, true), capacity)
    body.name = 'Parked ' + model + ' coachwork'
    glass.name = 'Parked ' + model + ' windows'
    glass.instanceMatrix = body.instanceMatrix
    body.receiveShadow = glass.receiveShadow = true
    return { body, glass, colors }
  }

  function spawnCar(modelId: string, tintHex: number, movable = false, distant = false) {
    const model = modelId as Series
    if (!cars.has(model)) throw new RangeError(`Unknown vehicle ${modelId}`)
    const car = cars.get(model)!
    const { width, length, height, front, rear } = bodies[model]
    const root = new Group()
    root.name = model
    function add(name: string, geometry: BufferGeometry, material: MeshPhysicalNodeMaterial) {
      const mesh = new Mesh(geometry, material)
      mesh.name = name
      mesh.castShadow = name === 'coachwork' && !distant
      mesh.receiveShadow = true
      root.add(mesh)
      return mesh
    }
    const body = add(
      'coachwork',
      movable ? car.coachwork : distant ? car.distant : car.parked,
      finish(tintHex),
    )
    add('windows', car.windows, finish(0xffffff, true))
    const wheels = movable
      ? car.wheels.map(({ hub, geometry }, i) => {
          const mesh = add(i < 2 ? 'steer' : 'wheel', geometry, finish(0xeeeeee, false, true))
          mesh.position.fromArray(hub)
          mesh.userData = { wheel: i, r: hub[3], y: hub[1] }
          return mesh
        })
      : []
    function setDetail(near: boolean) {
      if (!movable || near === (body.geometry === car.coachwork)) return
      body.geometry = near ? car.coachwork : car.distant
      body.castShadow = near
      for (const mesh of wheels) mesh.visible = near
    }
    function setWheels(spin: number, steer: number) {
      if (body.geometry !== car.coachwork) return
      const tangent = Math.tan(steer)
      for (const mesh of wheels) {
        const angle =
          mesh.userData.wheel < 2
            ? Math.atan(tangent / (1 - (tangent * mesh.position.x) / (front - rear)))
            : 0
        mesh.rotation.set(spin / mesh.userData.r, angle, 0, 'YXZ')
      }
    }
    return {
      root,
      setWheels,
      setDetail,
      dimensions: { width, length, height },
    }
  }

  function dispose() {
    for (const car of cars.values()) {
      for (const wheel of car.wheels) wheel.geometry.dispose()
      for (const g of [car.coachwork, car.windows, car.parked, car.distant]) g.dispose()
    }
    cars.clear()
    for (const material of finishes.values()) material.dispose()
    finishes.clear()
    painted.dispose()
    base.dispose()
    atlas.dispose()
    atlas.image.close()
  }
  return {
    spawnCar,
    parkedBatch,
    getAvailableModels: (): string[] => [...cars.keys()],
    dispose,
  }
}
