import * as T from 'three'
import { bytes, inflate, photo } from './pack'
import type { Batch, V } from './geometry'

const sets = {
  pier: ['fence', 'bin', 'cone'],
  market: ['truck', 'crate'],
  yard: ['power', 'case', 'drum', 'blue', 'portal', 'truss'],
} as const
type Area = keyof typeof sets
type Model = (typeof sets)[Area][number]
type Data = { p: number[]; i: number[]; c?: number[]; uv?: number[] }
export type Placement = [position: V, size: V, yaw?: number, tint?: number]
export type Props<A extends Area> = {
  place: (
    parent: T.Object3D,
    name: Exclude<(typeof sets)[A][number], 'portal' | 'truss'>,
    items: Placement[],
  ) => void
  stamp: (
    batch: Batch,
    name: Extract<(typeof sets)[A][number], 'portal' | 'truss'>,
    position: V,
    size: V,
  ) => void
  dispose: () => void
}

export async function simready<A extends Area>(
  area: A,
): Promise<Props<A> | undefined> {
  if (new URLSearchParams(location.search).get('props') === 'classic') return
  const shapes = new Map<Model, T.BufferGeometry>()
  const instances = new Set<T.InstancedMesh>()
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.73,
    flatShading: true,
    side: T.DoubleSide,
  })
  const engine = new T.MeshStandardMaterial({
    roughness: 0.62,
    flatShading: true,
    side: T.DoubleSide,
  })
  function dispose() {
    for (const mesh of instances) mesh.dispose()
    for (const geo of shapes.values()) geo.dispose()
    paint.dispose()
    engine.dispose()
  }
  try {
    const raw = await inflate(await bytes('simready-' + area + '.bin'))
    const data: Record<Model, Data> = JSON.parse(new TextDecoder().decode(raw))
    if (area === 'yard') engine.map = await photo('simready-power')
    const color = new T.Color()
    for (const name of sets[area]) {
      const { p, i, c, uv } = data[name]
      if (name === 'portal' || name === 'truss') continue
      const geo = new T.BufferGeometry()
      shapes.set(name, geo)
      geo.setIndex(i)
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          p.map((v) => v / 16000),
          3,
        ),
      )
      if (uv)
        geo.setAttribute(
          'uv',
          new T.Float32BufferAttribute(
            uv.map((v) => v / 16000),
            2,
          ),
        )
      if (c)
        geo.setAttribute(
          'color',
          new T.Float32BufferAttribute(
            c.flatMap((v) => color.setHex(v).toArray()),
            3,
          ),
        )
    }
    return {
      dispose,
      stamp(batch, name, [x, y, z], [w, h, d]) {
        const { p, i, c } = data[name]
        for (const v of i)
          batch.put(
            [
              x + (w * p[v * 3]) / 16000,
              y + (h * p[v * 3 + 1]) / 16000,
              z + (d * p[v * 3 + 2]) / 16000,
            ],
            c![v],
          )
      },
      place(parent, name, items) {
        if (!items.length) return
        const geometry = shapes.get(name)!
        const material = name === 'power' ? engine : paint
        if (area === 'yard') {
          for (const [position, size, yaw = 0] of items) {
            const mesh = new T.Mesh(geometry, material)
            mesh.position.set(...position)
            mesh.rotation.y = yaw
            mesh.scale.set(...size)
            mesh.castShadow = mesh.receiveShadow = true
            parent.add(mesh)
          }
          return
        }
        const pose = new T.Object3D()
        const mesh = new T.InstancedMesh(geometry, material, items.length)
        mesh.name = 'SimReady ' + name
        for (const [
          index,
          [position, size, yaw = 0, tint = 0xffffff],
        ] of items.entries()) {
          pose.position.set(...position)
          pose.rotation.y = yaw
          pose.scale.set(...size)
          pose.updateMatrix()
          mesh.setMatrixAt(index, pose.matrix)
          mesh.setColorAt(index, color.setHex(tint))
        }
        mesh.castShadow = mesh.receiveShadow = true
        instances.add(mesh)
        parent.add(mesh)
      },
    }
  } catch (error) {
    dispose()
    console.warn('Using original scenery for ' + area, error)
  }
}
