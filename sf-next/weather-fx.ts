import {
  AdditiveBlending,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  SpotLight,
  Vector3,
  type Scene,
} from 'three/webgpu'
import { attribute, cameraPosition, positionWorld, uv, vec3 } from 'three/tsl'
import { sampleCityGroundY, type CityTerrainData, type CitySunPreset } from './city-contracts'
import type { WeatherFXHandle } from './gameplay-contracts'

const drops = 900
const capacity = 140
const wrap = (x: number, period: number) => x - period * Math.floor(x / period + 0.5)

function rainVolume() {
  const material = new MeshBasicNodeMaterial({ color: 0xb8cede, transparent: true, depthWrite: false })
  const range = positionWorld.sub(cameraPosition).length()
  material.opacityNode = range.smoothstep(2.8, 5).mul(range.smoothstep(14, 20).oneMinus()).mul(0.28)
  const geometry = new CylinderGeometry(0.006, 0.009, 1, 4, 1, true)
  const mesh = new InstancedMesh(geometry, material, drops)
  mesh.name = 'Bay rain'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.count = 0
  const streak = new Object3D()
  streak.rotation.set(0.052, 0, 0.165)
  const streaks = Array.from({ length: drops }, () => {
    const speed = 17 + Math.random() * 8
    streak.scale.y = 0.65 + (speed - 17) * (0.3 / 8)
    streak.position.set(Math.random() * 36, Math.random() * 22, Math.random() * 36)
    streak.updateMatrix()
    return { speed, matrix: streak.matrix.clone() }
  })
  function update(dt: number, camera: Vector3, player: Vector3) {
    const dx = player.x - camera.x,
      dz = player.z - camera.z
    const lengthSq = dx * dx + dz * dz
    mesh.count = 0
    for (const { speed, matrix } of streaks) {
      const a = matrix.elements,
        dy = speed * dt
      const x = wrap(a[12] - camera.x + dy * 0.166, 36)
      const z = wrap(a[14] - camera.z - dy * 0.052, 36)
      a[12] = camera.x + x
      a[13] = camera.y + wrap(a[13] - camera.y - dy, 22)
      a[14] = camera.z + z
      // Clear the whole chase sightline, including 10 cm for the slanted tips.
      const t = lengthSq ? Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSq)) : 0
      if ((x - t * dx) ** 2 + (z - t * dz) ** 2 < 2.9 ** 2) continue
      mesh.setMatrixAt(mesh.count++, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}

function wheelMist(terrain: CityTerrainData) {
  const geometry = new PlaneGeometry()
  const opacity = new InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(DynamicDrawUsage)
  geometry.setAttribute('mistOpacity', opacity)
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const radial = uv().sub(0.5).length().smoothstep(0.02, 0.5).oneMinus()
  material.opacityNode = radial.mul(radial).mul(attribute('mistOpacity', 'float'))
  const mesh = new InstancedMesh(geometry, material, capacity)
  mesh.name = 'Wheel mist'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.count = 0
  const pool = Array.from({ length: capacity }, () => ({
    position: new Vector3(),
    velocity: new Vector3(),
    age: 0,
    lifetime: 0,
    water: false,
  }))
  const sprite = new Object3D()
  let cursor = 0,
    emission = 0
  function update(
    dt: number,
    camera: Vector3,
    car: Vector3,
    yaw: number,
    speed: number,
    wet: boolean,
    emit: boolean,
  ) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const rate = Math.min(70, 12 + Math.abs(speed) * 2.5)
    emission = emit ? emission + dt * rate : 0
    while (emission >= 1) {
      emission--
      for (const side of [-1, 1]) {
        const p = pool[cursor++ % capacity]
        const along = -1.42 - (speed * emission) / rate
        const x = car.x + s * along + side * c * 0.76,
          z = car.z + c * along - side * s * 0.76
        p.position.set(x, sampleCityGroundY(terrain, x, z) + 0.15, z)
        const outward = side * (Math.random() * 1.2 + 0.24)
        const back = -Math.sign(speed) * (0.65 + Math.random() * 1.45)
        p.velocity.set(s * back + c * outward, (wet ? 1.2 : 0.65) + Math.random(), c * back - s * outward)
        p.age = 0
        p.lifetime = wet ? 0.38 + Math.random() * 0.3 : 0.6 + Math.random() * 0.4
        p.water = wet
      }
    }
    let count = 0
    for (const p of pool) {
      p.age += dt
      if (p.age >= p.lifetime) continue
      const t = p.age / p.lifetime
      p.position.addScaledVector(p.velocity, dt)
      if (p.water) p.velocity.y -= 3.8 * dt
      sprite.position.copy(p.position)
      sprite.lookAt(camera)
      const size = 0.34 + t * (p.water ? 1.22 : 1.78)
      sprite.scale.set(size, size * 0.83, 1)
      sprite.updateMatrix()
      mesh.setMatrixAt(count, sprite.matrix)
      opacity.setX(count, (1 - t) ** 2 * (p.water ? 0.23 : 0.32))
      count++
    }
    mesh.count = count
    mesh.visible = count > 0
    if (count) {
      opacity.needsUpdate = true
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { mesh, update }
}

export function createWeatherFX(scene: Scene, terrain: CityTerrainData): WeatherFXHandle {
  const root = new Group()
  root.name = 'Weather and vehicle lights'
  const rain = rainVolume(),
    mist = wheelMist(terrain)
  const rig = new Group()
  const rearGlow = new PointLight(0xff5327, 0, 10)
  rearGlow.position.set(0, 0.88, -2.45)
  rig.add(rearGlow)
  const streetLight = new PointLight(0xffd29b, 0, 28)
  root.add(rain.mesh, mist.mesh, rig, streetLight)
  scene.add(root)
  mist.mesh.visible = false
  const coneGeometry = new ConeGeometry(2.65, 13, 24, 1, true)
  coneGeometry.translate(0, -6.5, 0).rotateX(-Math.PI / 2)
  const beamMaterial = new MeshBasicNodeMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  })
  beamMaterial.colorNode = vec3(1, 0.88, 0.66)
  beamMaterial.opacityNode = uv().y.pow(2).mul(0.037)
  const tailGeometry = new PlaneGeometry(0.45, 0.24)
  const tailMaterial = new MeshBasicNodeMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  })
  const distance = uv().sub(0.5).length()
  tailMaterial.opacityNode = distance.smoothstep(0.06, 0.5).oneMinus().pow(1.8)
  const lamps = [-1, 1].map((side) => {
    const light = new SpotLight(0xffefce, 0, 75, 0.46, 0.62)
    light.position.set(0.62 * side, 0.68, 1.94)
    light.target.position.set(0.89 * side, -0.52, 19)
    const cone = new Mesh(coneGeometry, beamMaterial)
    cone.position.copy(light.position)
    cone.rotation.x = 0.07
    const tail = new Mesh(tailGeometry, tailMaterial)
    tail.position.set(0.57 * side, 0.88, -1.96)
    tail.rotation.y = Math.PI
    rig.add(light, light.target, cone, tail)
    return { light, cone, tail }
  })
  let raining = false,
    night = false,
    driving = false,
    braking = false,
    firstPerson = false
  function lights() {
    const enabled = driving && (night || raining)
    rig.visible = enabled || (driving && braking)
    streetLight.visible = night
    streetLight.intensity = night ? 14 : 0
    rearGlow.visible = driving && night
    rearGlow.intensity = rearGlow.visible ? 4.5 : 0
    tailMaterial.color.setRGB(braking ? 4 : 1.25, 0.012, 0.004)
    for (const { light, cone, tail } of lamps) {
      light.visible = enabled
      light.distance = night ? 115 : 75
      light.angle = night ? 0.56 : 0.46
      light.penumbra = night ? 0.65 : 0.62
      light.intensity = enabled ? (night ? 195 : 35) : 0
      cone.visible = enabled && night
      tail.visible = rig.visible && !firstPerson
    }
  }
  function setPreset(name: CitySunPreset) {
    raining = name === 'rain'
    night = name === 'night'
    rain.mesh.visible = raining
    lights()
  }
  setPreset('afternoon')
  return {
    root,
    setPreset,
    update(dt, camera, player, yaw, speed, isCar, brake, sliding, first = false) {
      dt = Math.max(0, Math.min(dt, 0.1))
      driving = isCar
      braking = brake
      firstPerson = first
      if (raining) rain.update(dt, camera, player)
      if (night)
        streetLight.position.set(player.x, sampleCityGroundY(terrain, player.x, player.z) + 8, player.z)
      const spray = driving && ((raining && Math.abs(speed) > 4) || sliding)
      if (mist.mesh.count || spray) {
        mist.mesh.material.color.setHex(raining ? 0xcbd6dc : 0xb8b7b5)
        mist.update(dt, camera, player, yaw, speed, raining, spray)
      }
      lights()
      if (!rig.visible) return
      const s = Math.sin(yaw),
        c = Math.cos(yaw)
      const height = (x: number, z: number) => sampleCityGroundY(terrain, player.x + x, player.z + z)
      const grade = (height(s * 2, c * 2) - height(-s * 2, -c * 2)) * 0.25
      const bank = (height(c, -s) - height(-c, s)) * 0.5
      rig.position.copy(player)
      rig.rotation.set(-Math.atan(grade), yaw, Math.atan(bank), 'YXZ')
    },
    getStats() {
      return {
        rainActive: raining,
        nightActive: night,
        wetness: raining ? 1 : 0,
        sprayCount: mist.mesh.count,
        headlightOn: lamps[0].light.visible,
      }
    },
    dispose() {
      root.removeFromParent()
      streetLight.dispose()
      rearGlow.dispose()
      for (const { light } of lamps) light.dispose()
      for (const mesh of [rain.mesh, mist.mesh]) {
        mesh.dispose()
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      coneGeometry.dispose()
      beamMaterial.dispose()
      tailGeometry.dispose()
      tailMaterial.dispose()
    },
  }
}
