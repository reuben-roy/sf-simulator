import {
  AdditiveBlending,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  TorusGeometry,
} from 'three/webgpu'
import { mix, uniform, uv, vec3 } from 'three/tsl'
import { sampleCityGroundY, type CityTerrainData } from './city-contracts'
import type { RouteGuide3DHandle, RoutePlan } from './gameplay-contracts'

function ribbonGeometry(terrain: CityTerrainData, points: RoutePlan['points']) {
  const positions: number[] = []
  const coords: number[] = []
  const triangles: number[] = []
  let meters = 0
  let lastX = 0,
    lastZ = 0
  function section(x: number, z: number, dx: number, dz: number, distance: number) {
    const vertex = positions.length / 3
    for (const side of [-1, 1]) {
      const px = x - side * dz,
        pz = z + side * dx
      positions.push(px, sampleCityGroundY(terrain, px, pz) + 0.34, pz)
      coords.push(side, distance)
    }
    if (vertex) triangles.push(vertex - 2, vertex - 1, vertex, vertex, vertex - 1, vertex + 1)
  }
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    const dx = points[i][0] - x,
      dz = points[i][1] - z
    const length = Math.hypot(dx, dz)
    if (!length) continue
    const ux = dx / length,
      uz = dz / length
    if (!meters) {
      lastX = ux
      lastZ = uz
    }
    const miter = 1.32 / Math.max(0.6, 1 + lastX * ux + lastZ * uz)
    section(x, z, (lastX + ux) * miter, (lastZ + uz) * miter, meters)
    const steps = Math.ceil(length / 12)
    for (let j = 1; j < steps; j++) {
      const t = j / steps
      section(x + t * dx, z + t * dz, ux * 1.32, uz * 1.32, meters + t * length)
    }
    meters += length
    lastX = ux
    lastZ = uz
  }
  if (meters) section(...points[points.length - 1], lastX * 1.32, lastZ * 1.32, meters)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

export function createRouteGuide3D(terrain: CityTerrainData): RouteGuide3DHandle {
  const root = new Group()
  root.visible = false
  const time = uniform(0)
  const ribbon = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  })
  const edge = uv().x.abs()
  const phase = uv().y.add(edge.mul(1.1)).div(14).sub(time.mul(0.5)).fract().sub(0.5).abs()
  const pulse = phase.smoothstep(0.022, 0.05).oneMinus()
  const core = edge.smoothstep(0.56, 0.95).oneMinus()
  ribbon.colorNode = mix(vec3(0.005, 1.16, 0.58), vec3(0.55, 3.6, 3.85), pulse)
  ribbon.opacityNode = core.mul(0.64).add(pulse.mul(0.3)).mul(edge.smoothstep(0.8, 1).oneMinus())

  const beam = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const wave = uv().y.mul(3).sub(time.mul(0.75)).fract().smoothstep(0.7, 1)
  beam.colorNode = vec3(0.05, 1.9, 1.7)
  beam.opacityNode = wave.mul(0.32).add(0.26).mul(uv().y.smoothstep(0.3, 1).oneMinus())
  const column = new Mesh(new CylinderGeometry(0.48, 1.5, 72, 20, 1, true), beam)
  column.position.y = 36
  const halo = new MeshBasicNodeMaterial()
  halo.colorNode = vec3(0.16, 3.6, 3.1)
  const diamond = new Mesh(new TorusGeometry(2.25, 0.19, 8, 4), halo)
  const marker = new Group()
  marker.add(column, diamond)
  root.add(marker)
  let path: Mesh<BufferGeometry, MeshBasicNodeMaterial> | undefined
  let disposed = false

  function setRoute(route: RoutePlan | null) {
    if (disposed) return
    if (path) {
      root.remove(path)
      path.geometry.dispose()
      path = undefined
    }
    root.visible = !!route
    if (!route) return
    if (route.points.length > 1) {
      path = new Mesh(ribbonGeometry(terrain, route.points), ribbon)
      root.add(path)
    }
    const [x, z] = route.to
    marker.position.set(x, sampleCityGroundY(terrain, x, z), z)
    diamond.position.y = 9
  }
  return {
    root,
    setRoute,
    update(dt, x, z) {
      if (!root.visible) return
      time.value = (time.value + dt) % 256
      const dx = x - marker.position.x,
        dz = z - marker.position.z
      const scale = Math.min(4, 1 + Math.hypot(dx, dz) / 240)
      diamond.scale.setScalar(scale)
      diamond.rotation.y = Math.atan2(dx, dz)
      diamond.position.y = 9 * scale + 0.55 * Math.sin(time.value * Math.PI)
    },
    dispose() {
      if (disposed) return
      setRoute(null)
      disposed = true
      column.geometry.dispose()
      diamond.geometry.dispose()
      ribbon.dispose()
      beam.dispose()
      halo.dispose()
      root.clear()
      root.removeFromParent()
    },
  }
}
