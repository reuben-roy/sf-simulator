import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Sphere,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Raycaster,
  RingGeometry,
  Vector3,
  type Material,
} from 'three/webgpu'
import { attribute, uv } from 'three/tsl'
import { seeded } from '../src/seeded'
import type { V } from '../src/structures/model'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { CityMaterialLibrary } from './city-contracts'
import type {
  DestructionDebrisBody as Piece,
  DestructionImpactRequest,
  DestructionRaycastHit,
} from './gameplay-contracts'
import type { Site, Replacement } from './destruction-worker'

const tau = Math.PI * 2

function surfaceGeometry(vertices: Float32Array, indices: Uint32Array) {
  const g = new BufferGeometry()
  const data = new InterleavedBuffer(vertices, 14)
  g.setAttribute('position', new InterleavedBufferAttribute(data, 3, 0))
  g.setAttribute('normal', new InterleavedBufferAttribute(data, 3, 3))
  g.setAttribute('uv', new InterleavedBufferAttribute(data, 2, 6))
  g.setAttribute('color', new InterleavedBufferAttribute(data, 4, 8))
  g.setAttribute('aMat', new InterleavedBufferAttribute(data, 2, 12))
  g.setIndex(new BufferAttribute(indices, 1))
  return g
}

function twin(s: Site, data: Replacement, materials: CityMaterialLibrary, glow: Material) {
  const root = new Group(),
    pivot = new Group(),
    b = s.building
  const lamps = data.lamps.map((p) => new Vector3(...p))
  pivot.position.set(b.x, b.g + (s.collapsing ? s.failure * s.rise : 0), b.z)
  root.add(pivot)
  let radius = 0
  for (let i = 0; i < b.ring.length; i += 2) radius = Math.max(radius, Math.hypot(b.ring[i], b.ring[i + 1]))
  const h = s.topHeight * 0.5
  const bounds = new Sphere(new Vector3(b.x, b.g + h, b.z), Math.hypot(radius + 8, h + 10))
  for (const { kind, moving, vertices, indices } of data.surfaces) {
    const geometry = surfaceGeometry(vertices, indices)
    geometry.boundingSphere = bounds
    const mesh = new Mesh(
      geometry,
      kind === 'glass' ? materials.glass : kind === 'lamps' ? glow : materials.solid,
    )
    mesh.name = kind
    mesh.castShadow = mesh.receiveShadow = kind === 'solid' || kind === 'deck'
    if (moving) {
      mesh.position.copy(pivot.position).negate()
      pivot.add(mesh)
    } else root.add(mesh)
  }
  return {
    root,
    pivot,
    lamps,
    ruin: s.collapsed,
    dispose() {
      root.removeFromParent()
      root.traverse((obj) => {
        if (obj instanceof Mesh) obj.geometry.dispose()
      })
    },
  }
}

export function insideDeck(r: number[], x: number, z: number) {
  let hit = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < r[i] + ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]))
      hit = !hit
  return hit
}

function primeInstance(mesh: InstancedMesh) {
  mesh.count = 1
  mesh.visible = true
  mesh.setMatrixAt(0, new Matrix4().makeScale(0.00001, 0.00001, 0.00001))
  mesh.setColorAt(0, new Color(1, 1, 1))
}

function pools(root: Group, materials: CityMaterialLibrary) {
  const beam = mergeGeometries([
    new BoxGeometry(1, 0.82, 0.17),
    ...[-0.45, 0.45].map((y) => new BoxGeometry(1, 0.1, 1).translate(0, y, 0)),
  ])
  const glass = new BufferGeometry()
  glass.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.29, 0.07, -0.09, 0.5, -0.05], 3),
  )
  glass.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1], 2))
  glass.setIndex([0, 1, 2])
  glass.computeVertexNormals()
  const rock = new IcosahedronGeometry(0.59, 0),
    pos = rock.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const n = 0.94 + 0.15 * Math.sin(x * 17 + y * 21 + z * 35)
    pos.setXYZ(i, x * n + y * 0.13, y * n, z * n - x * 0.19)
  }
  rock.computeVertexNormals()
  function pool(g: BufferGeometry, isGlass = false) {
    if (!g.hasAttribute('color'))
      g.setAttribute(
        'color',
        new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 4).fill(1), 4),
      )
    const layer = new InstancedBufferAttribute(new Float32Array(280 * 2), 2).setUsage(DynamicDrawUsage)
    g.setAttribute('aMat', layer)
    const mesh = new InstancedMesh(g, isGlass ? materials.glass : materials.solid, 280)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = !isGlass
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    primeInstance(mesh)
    root.add(mesh)
    return { mesh, layer }
  }
  const slabMesh = pool(new BoxGeometry()),
    chunkMesh = pool(rock),
    beamMesh = pool(beam),
    glassMesh = pool(glass.toNonIndexed(), true)
  const groups = [slabMesh, chunkMesh, beamMesh, glassMesh],
    matrix = new Matrix4(),
    q = new Quaternion(),
    p = new Vector3(),
    size = new Vector3(),
    tint = new Color()
  return {
    update(pieces: Iterable<Piece>) {
      for (const { mesh } of groups) mesh.count = 0
      for (const body of pieces) {
        const { mesh, layer } =
          body.kind === 'glass'
            ? glassMesh
            : body.kind === 'beam' || body.kind === 'rebar'
              ? beamMesh
              : body.kind === 'slab' || body.kind === 'cornice'
                ? slabMesh
                : chunkMesh
        const i = mesh.count++
        mesh.setMatrixAt(
          i,
          matrix.compose(p.fromArray(body.p), q.fromArray(body.q), size.fromArray(body.size)),
        )
        mesh.setColorAt(i, tint.fromArray(body.tint).multiplyScalar(1 - body.scorch * 0.73))
        layer.setXY(i, body.mat, 0.35)
      }
      for (const { mesh, layer } of groups) {
        mesh.visible = !!mesh.count
        if (mesh.count) {
          mesh.instanceMatrix.needsUpdate = true
          mesh.instanceColor!.needsUpdate = true
          layer.needsUpdate = true
        }
      }
    },
    calls: () => groups.filter((g) => g.mesh.count).length,
    dispose() {
      for (const { mesh } of groups) {
        mesh.dispose()
        mesh.geometry.dispose()
        mesh.removeFromParent()
      }
    },
  }
}

function effects(root: Group) {
  const rand = seeded(397)
  const flash = new PointLight(0xff8832, 0, 55)
  const ring = new Mesh(
    new RingGeometry(0.93, 1, 64),
    new MeshBasicNodeMaterial({
      color: 0xffbd6d,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  const core = new Mesh(
    new IcosahedronGeometry(1, 2),
    new MeshBasicNodeMaterial({
      color: new Color(6, 1.9, 0.31),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  root.add(flash, ring, core)
  for (const mesh of [ring, core]) {
    mesh.frustumCulled = false
    mesh.scale.setScalar(0.00001)
  }
  let age = Infinity
  type Particle = {
    p: Vector3
    v: Vector3
    age: number
    life: number
    size: number
    phase: number
    smoke: boolean
    lingering: boolean
  }
  const dust: Particle[] = [],
    smokeTrail: Particle[] = [],
    sparks: Particle[] = []
  const haze = new MeshStandardNodeMaterial({
    roughness: 1,
    transparent: true,
    depthWrite: false,
  })
  const glow = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const st = uv().sub(0.5).mul(2)
  const edge = st.length().add(st.x.mul(9).sin().mul(st.y.mul(11).cos()).mul(0.092))
  haze.opacityNode = edge.smoothstep(0.08, 0.97).oneMinus().mul(attribute('aFade', 'float'))
  glow.opacityNode = attribute('aFade', 'float')
  function cloud(g: BufferGeometry, m: Material, n: number) {
    const fade = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage)
    g.setAttribute('aFade', fade)
    const mesh = new InstancedMesh(g, m, n)
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.visible = false
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    primeInstance(mesh)
    root.add(mesh)
    return { mesh, fade }
  }
  const puffs = cloud(new PlaneGeometry(), haze, 496),
    streaks = cloud(new BoxGeometry(), glow, 128)
  function plume(at: V, n: number, strength: number, smoke = false, spark = false, lingering = false) {
    const pool = spark ? sparks : lingering ? smokeTrail : dust
    for (let i = 0; i < n; i++) {
      const phase = rand() * tau,
        speed = (0.16 + rand()) * strength
      const p = new Vector3(...at),
        v = new Vector3(Math.sin(phase) * speed, rand() * strength + 1, Math.cos(phase) * speed)
      if (smoke) {
        v.multiplyScalar(0.36)
        v.y = 1.7 + rand() * 2.4
      }
      if (lingering) {
        v.set(Math.cos(phase) * 0.57, 1.78 + rand() * 0.94, Math.sin(phase) * 0.65)
      }
      if (pool.length >= (spark ? 128 : lingering ? 256 : 240)) pool.shift()
      pool.push({
        p,
        v,
        phase,
        age: 0,
        life: lingering
          ? 7.5 + rand() * 3.4
          : spark
            ? 0.24 + rand() * 0.73
            : smoke
              ? 4.3 + rand() * 4
              : 1.3 + rand() * 2.6,
        size: lingering ? 3.4 + rand() * 2.35 : (0.5 + rand()) * (smoke ? 3 : Math.sqrt(strength)),
        smoke,
        lingering,
      })
    }
  }
  const matrix = new Matrix4(),
    size = new Vector3(),
    q = new Quaternion(),
    dir = new Vector3(),
    zAxis = new Vector3(0, 0, 1),
    yAxis = new Vector3(0, 1, 0),
    tint = new Color()
  function animate(
    pool: Particle[],
    { mesh, fade }: typeof puffs,
    dt: number,
    camera: Vector3,
    spark = false,
  ) {
    if (pool !== smokeTrail) mesh.count = 0
    for (let j = pool.length - 1; j >= 0; j--) {
      const f = pool[j],
        t = (f.age += dt) / f.life
      if (t >= 1) {
        pool[j] = pool.at(-1)!
        pool.pop()
        continue
      }
      const i = mesh.count++
      f.v.multiplyScalar(Math.exp(-dt * (spark ? 1.15 : f.smoke || f.lingering ? 0.17 : 1.64)))
      f.v.y += dt * (spark ? -10 : f.smoke || f.lingering ? 0.58 : 0.7)
      f.p.addScaledVector(f.v, dt)
      if (spark) {
        q.setFromUnitVectors(yAxis, dir.copy(f.v).normalize())
        size.set(0.027, 0.09 + f.v.length() * 0.012, 0.027)
        tint.setRGB(7, 1.3 + (1 - t) * 2.7, 0.16)
        fade.setX(i, 1 - t * t)
      } else {
        f.p.x += dt * (0.76 + Math.sin(f.age * 1.6 + f.phase) * 0.63)
        f.p.z += dt * 0.52 * Math.cos(f.age * 1.29 + f.phase)
        q.setFromUnitVectors(zAxis, dir.subVectors(camera, f.p).normalize())
        const r = f.size * (0.34 + 2.4 * Math.sqrt(t))
        size.set(r, r * (0.83 + 0.16 * Math.cos(f.phase)), 1)
        tint.setHex(f.smoke ? 0x383738 : 0xd5bc96).multiplyScalar(1 + 0.22 * Math.sin(f.phase))
        const alpha = f.lingering
          ? (1 - t ** 2) * ((f.smoke ? 0.46 : 0.23) + 0.09 * Math.sin(f.phase))
          : (1 - t) ** 1.7 * (f.smoke ? 0.44 : 0.61)
        fade.setX(i, Math.min(1, t * 14) * alpha)
      }
      mesh.setMatrixAt(i, matrix.compose(f.p, q, size))
      mesh.setColorAt(i, tint)
    }
    mesh.visible = !!mesh.count
    if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
      fade.needsUpdate = true
    }
  }
  return {
    blast(req: DestructionImpactRequest) {
      const where = req.hitPoint
      plume(where, req.weapon === 'rocket' ? 54 : 10, req.weapon === 'rocket' ? 24 : 10, false, true)
      if (req.weapon !== 'rocket') {
        plume(where, 5, 2)
        return
      }
      age = 0
      flash.position.fromArray(where).addScaledVector(dir.fromArray(req.hitNormal), 1.4)
      flash.intensity = 320
      core.position.copy(flash.position)
      ring.position.copy(flash.position)
      ring.quaternion.setFromUnitVectors(zAxis, dir.fromArray(req.hitNormal).normalize())
      plume(where, 24, 9)
      plume(where, 14, 4, true)
    },
    plume,
    step(dt: number, camera: Vector3) {
      age += dt
      flash.intensity = age < 0.38 ? 320 * Math.exp(-age * 14) : 0
      core.visible = age < 0.24
      ring.visible = age < 0.28
      if (core.visible) {
        core.scale.setScalar(0.65 + Math.sqrt(age) * 6)
        core.material.opacity = 1 - age / 0.24
      }
      if (ring.visible) {
        ring.scale.setScalar(1 + (age / 0.28) * 15)
        ring.material.opacity = 0.72 * (1 - age / 0.28) ** 2
      }
      animate(dust, puffs, dt, camera)
      if (smokeTrail.length) animate(smokeTrail, puffs, dt, camera)
      animate(sparks, streaks, dt, camera, true)
    },
    dispose() {
      for (const m of [ring, core, puffs.mesh, streaks.mesh]) {
        m.geometry.dispose()
        m.removeFromParent()
      }
      for (const m of [ring.material, core.material, haze, glow]) m.dispose()
      puffs.mesh.dispose()
      streaks.mesh.dispose()
      flash.removeFromParent()
      flash.dispose()
    },
  }
}

export function destructionRenderer(root: Group, materials: CityMaterialLibrary) {
  const rubble = pools(root, materials),
    fx = effects(root)
  const glow = new MeshStandardNodeMaterial({
    color: 0xe1cd9b,
    emissive: 0xffb263,
    emissiveIntensity: 3.6,
  })
  const lights = [new PointLight(0xffbf77, 0, 9), new PointLight(0xffbb6c, 0, 8)]
  root.add(...lights)
  const twins = new Map<number, ReturnType<typeof twin>>()
  const primer = surfaceGeometry(new Float32Array(42), new Uint32Array([0, 1, 2]))
  const samples = [materials.solid, materials.glass, glow].map((material) => {
    const mesh = new Mesh(primer, material)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = material === materials.solid
    root.add(mesh)
    return mesh
  })
  const caster = new Raycaster(),
    axis = new Vector3()
  let priming = 2,
    hasDebris = false
  let clock = 0,
    time = 0,
    pulse = 0
  function lean(s: Site) {
    const t = twins.get(s.siteId)
    if (t) t.pivot.quaternion.setFromAxisAngle(axis.set(s.tiltAxis[0], 0, s.tiltAxis[1]), s.tiltAngle)
  }
  return {
    lean,
    blast: fx.blast,
    plume: fx.plume,
    update(pieces: Iterable<Piece>) {
      hasDebris = true
      rubble.update(pieces)
    },
    calls: () => (hasDebris ? rubble.calls() : 0),
    replace(s: Site, data: Replacement) {
      twins.get(s.siteId)?.dispose()
      twins.delete(s.siteId)
      if (data.surfaces.length) {
        const t = twin(s, data, materials, glow)
        twins.set(s.siteId, t)
        root.add(t.root)
        lean(s)
      }
    },
    raycast(id: number, origin: Vector3, dir: Vector3, max: number): DestructionRaycastHit | null {
      const t = twins.get(id)
      if (!t) return null
      t.root.updateMatrixWorld(true)
      caster.set(origin, dir)
      caster.far = max
      caster.near = 0.002
      const hit = caster.intersectObject(t.root, true)[0]
      if (!hit?.face) return null
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
      return {
        point: hit.point,
        dist: hit.distance,
        normal,
        buildingId: id,
        kind: t.ruin ? 'rubble' : hit.object.name === 'deck' ? 'floor' : 'building',
      }
    },
    step(dt: number, camera: Vector3, sites: Map<number, Site>) {
      time += dt
      const flicker =
        1 +
        0.047 * Math.sin(time * 23) +
        0.032 * Math.sin(time * 67) -
        0.26 * Math.max(0, Math.sin(time * 4.1)) ** 64
      glow.emissiveIntensity = 3.9 * flicker
      clock += dt
      const emit = clock >= 0.105
      if (emit) {
        clock = 0
        pulse++
      }
      let near: Vector3[] | undefined,
        dist = 72 ** 2
      for (const [id, t] of twins) {
        const s = sites.get(id)!
        for (const lamp of t.lamps) {
          const d = lamp.distanceToSquared(camera)
          if (d < dist) {
            dist = d
            near = [lamp]
          }
        }
        if (emit && s.collapsing) for (const c of s.craters.slice(-3)) fx.plume(c.world, 4, 2)
      }
      if (emit && pulse % 2 === 0) {
        for (const s of sites.values()) {
          if (!s.mound) continue
          const [x, y, z] = s.mound.peak
          if ((x - camera.x) ** 2 + (z - camera.z) ** 2 > 460 ** 2) continue
          const phase = s.building.seed + pulse * 0.064
          fx.plume([x + Math.sin(phase) * 1.6, y - 0.25, z + Math.cos(phase) * 1.5], 1, 2, true, false, true)
          if (pulse % 4 === 0)
            fx.plume(
              [x + Math.cos(phase) * 3.7, y - 0.88, z + Math.sin(phase) * 3.7],
              1,
              2,
              false,
              false,
              true,
            )
        }
      }
      if (near) {
        const closest = near[0]
        let next: Vector3 | undefined,
          other = Infinity
        for (const t of twins.values())
          if (t.lamps.includes(closest)) {
            for (const lamp of t.lamps) {
              const d = lamp.distanceToSquared(camera)
              if (lamp !== closest && d < other) {
                other = d
                next = lamp
              }
            }
            break
          }
        if (next) near.push(next)
      }
      for (const [i, light] of lights.entries()) {
        const p = near?.[i]
        light.intensity = p ? (i ? 28 : 34) * flicker : 0
        if (p) light.position.copy(p)
      }
      // compileAsync invokes onAfterRender even before the MRT and shadow passes have drawn.
      if (priming && --priming) return
      if (samples[0].visible) {
        for (const mesh of samples) mesh.visible = false
        if (!hasDebris) rubble.update([])
      }
      fx.step(dt, camera)
    },
    dispose() {
      for (const t of twins.values()) t.dispose()
      for (const l of lights) {
        l.removeFromParent()
        l.dispose()
      }
      for (const sample of samples) sample.removeFromParent()
      primer.dispose()
      rubble.dispose()
      fx.dispose()
      glow.dispose()
    },
  }
}
