import * as T from 'three'
import { along, ground, type Road } from './terrain'
import { isPierFront } from './pier-front'
import { simready, type Placement } from './simready'
import { texture } from './geometry'
import type { Box } from './clearance'

export function pierRepairs(scene: T.Scene, renderer: T.WebGLRenderer) {
  let active = true
  let loading = false
  let posts: Box[] = []
  const obstacles: Box[] = []
  const root = new T.Group()
  scene.add(root)
  async function install(road: Road) {
    const assets = await simready('pier')
    if (!assets) return
    if (!active) {
      assets.dispose()
      return
    }
    const panels: Placement[] = [],
      bins: Placement[] = [],
      cones: Placement[] = []
    const yaw = Math.atan2(-road.dz, road.dx)
    function add(
      items: Placement[],
      t: number,
      d: number,
      size: [number, number, number],
      turn = 0,
    ) {
      const p = along(road, t, d)
      const angle = yaw + turn
      items.push([[p[0], ground(...p) + 0.181, p[1]], size, angle])
      obstacles.push({
        p,
        angle,
        width: size[0] / 2,
        length: size[2] / 2,
        reason: 'Pier maintenance',
      })
    }
    for (const t of [306, 266, 229]) {
      for (const step of [-1, 0, 1])
        add(panels, t + step * 1.85, 8.4, [1.83, 0.816, 0.47])
      for (const side of [-1, 1]) {
        add(cones, t + side * 3.22, 8.27, [0.47, 0.76, 0.47], side * 0.2)
        add(cones, t + side * 4.55, 7.94, [0.47, 0.76, 0.47], side * 0.59)
      }
    }
    for (const t of [315, 296, 279, 253, 237])
      add(bins, t, 8.52, [0.65, 1.02, 0.65])
    assets.place(root, 'fence', panels)
    assets.place(root, 'bin', bins)
    assets.place(root, 'cone', cones)
    const mesh = texture(
      (c) => {
        c.scale(4, 4)
        c.strokeStyle = '#acb9b8'
        c.lineWidth = 0.65
        c.beginPath()
        for (let i = -128; i < 256; i += 7) {
          c.moveTo(i, 0)
          c.lineTo(i + 128, 128)
          c.moveTo(i, 0)
          c.lineTo(i - 128, 128)
        }
        c.stroke()
        c.strokeStyle = '#626b6f'
        c.lineWidth = 3.6
        c.strokeRect(1.8, 1.8, 124.4, 124.4)
      },
      512,
      512,
    )
    const sheet = new T.PlaneGeometry(1.78, 1.2)
    const wire = new T.MeshLambertMaterial({
      map: mesh,
      side: T.DoubleSide,
      alphaTest: 0.33,
    })
    const grid = new T.InstancedMesh(sheet, wire, panels.length)
    for (const [i, [[x, y, z]]] of panels.entries()) {
      grid.setMatrixAt(
        i,
        new T.Matrix4().makeRotationY(yaw).setPosition(x, y + 1.404, z),
      )
    }
    root.add(grid)
    if (root.visible) posts.push(...obstacles)
    renderer.shadowMap.needsUpdate = true
  }
  return {
    visit(roads: Road[], next: Box[]) {
      posts = next
      const road = roads.find(isPierFront)
      root.visible = !!road
      if (!road) return
      posts.push(...obstacles)
      if (!loading) {
        loading = true
        void install(road)
      }
    },
    close() {
      active = false
    },
  }
}
