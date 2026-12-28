import {
  TERRAIN_GRID,
  TERRAIN_HALF,
  TERRAIN_STEP,
  type CityTerrainData,
  type CityTileData,
  type TileLOD,
} from './city-contracts'
import { buildTileGeometry } from './tile-builder'

type Request =
  | { type: 'init'; terrainBuffer: ArrayBuffer }
  | { type: 'build'; id: number; tile: CityTileData; lod: TileLOD }

let terrain: CityTerrainData | undefined
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if (data.type === 'init') {
    terrain = {
      grid: TERRAIN_GRID,
      half: TERRAIN_HALF,
      step: TERRAIN_STEP,
      halfMeters: new Int16Array(data.terrainBuffer),
    }
    return
  }
  const { id, tile, lod } = data
  try {
    if (terrain?.halfMeters.length !== TERRAIN_GRID * TERRAIN_GRID) throw new Error('Invalid city terrain')
    const result = buildTileGeometry(tile, terrain, lod)
    const transfer: Transferable[] = []
    for (const surface of result.surfaces) {
      for (const array of [
        surface.position,
        surface.normal,
        surface.uv,
        surface.color,
        surface.aMat,
        surface.index,
      ]) {
        if (array) transfer.push(array.buffer)
      }
    }
    self.postMessage({ type: 'built', id, result }, { transfer })
  } catch (error) {
    self.postMessage({ type: 'error', id, message: String(error) })
  }
}
