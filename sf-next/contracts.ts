import type { Data3DTexture, DataArrayTexture, Texture, Color, Vector3, PerspectiveCamera, Scene } from 'three/webgpu'
import type { MeshPhysicalNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu'

// Real San Francisco coordinates centered on Columbus Ave & Jackson St
// World projection from src/terrain.ts:
//   worldX = (lon + 122.42) * 87900
//   worldZ = (37.77 - lat) * 111000
export const CORRIDOR_ORIGIN = {
  worldX: 1370,
  worldZ: -2919,
  lon: 1370 / 87900 - 122.42,
  lat: 37.77 - -2919 / 111000,
  radius: 440,
} as const

export const SOLID_MATERIALS = [
  'asphalt',      // 0: primary roadway asphalt
  'asphaltOld',   // 1: weathered side-street asphalt
  'sidewalk',     // 2: SF concrete sidewalk paving
  'granite',      // 3: curbs, sills, lintels, plinths, steps
  'brickRed',     // 4: historic Jackson Square red brick
  'brickOld',     // 5: weathered brown/tan brick
  'brickPainted', // 6: painted North Beach brick
  'stucco',       // 7: SF Edwardian/Victorian stucco/plaster
  'concrete',     // 8: precast concrete & Transamerica facade
  'paintedWood',  // 9: Victorian wood siding, bay trim, frames
  'metalDark',    // 10: wrought iron fire escapes, mullions, lampposts
  'roofTar',      // 11: flat roof tar/gravel membrane
  'bark',         // 12: street tree bark
  'soil',         // 13: tree pit soil & mulch
  'fabricAwning', // 14: storefront canvas awning
  'stoneSmooth',  // 15: Financial District limestone/granite facade
] as const

export type SolidMaterialName = (typeof SOLID_MATERIALS)[number]
export const SOLID_INDEX: Record<SolidMaterialName, number> = Object.fromEntries(
  SOLID_MATERIALS.map((name, i) => [name, i]),
) as Record<SolidMaterialName, number>

export const DECAL_MATERIALS = [
  'crack',      // 0: asphalt fissure crack
  'patchTar',   // 1: dark tar/asphalt repair patch
  'manhole',    // 2: cast-iron utility / sewer cover
  'drain',      // 3: gutter storm drain grate
  'oil',        // 4: subtle lane oil / grime stain
  'leaves',     // 5: scattered fallen leaves along gutters/tree pits
  'crosswalk',  // 6: worn white thermoplastic crosswalk bar
  'lineYellow', // 7: worn double-yellow road paint
] as const

export type DecalMaterialName = (typeof DECAL_MATERIALS)[number]
export const DECAL_INDEX: Record<DecalMaterialName, number> = Object.fromEntries(
  DECAL_MATERIALS.map((name, i) => [name, i]),
) as Record<DecalMaterialName, number>

export type BuildingStyle =
  | 'brick'
  | 'edwardian'
  | 'victorian'
  | 'stone'
  | 'tower'
  | 'pyramid'
  | 'flatiron'

export interface CorridorTerrain {
  minX: number
  minZ: number
  step: number
  nx: number
  nz: number
  heights: number[]
}

export interface CorridorRoad {
  name: string
  major: boolean
  width: number
  points: [number, number][] // local [x, z]
}

export interface CorridorBuilding {
  id: number
  x: number
  z: number
  groundY: number
  height: number
  style: BuildingStyle
  matLayer: number // index into SOLID_MATERIALS
  wallColor: [number, number, number] // sRGB 0..1
  trimColor: [number, number, number] // sRGB 0..1
  roofColor: [number, number, number] // sRGB 0..1
  ring: [number, number][] // CCW local [x, z]
  hasStorefront: boolean
  storeName?: string
  awningColor?: [number, number, number]
  seed: number
}

export interface CorridorTree {
  x: number
  z: number
  groundY: number
  height: number
  crownRadius: number
  species: 'plane' | 'ficus' | 'palm' | 'maple'
  seed: number
}

export interface CorridorData {
  origin: {
    worldX: number
    worldZ: number
    lon: number
    lat: number
    radius: number
  }
  terrain: CorridorTerrain
  roads: CorridorRoad[]
  buildings: CorridorBuilding[]
  trees: CorridorTree[]
}

export function sampleTerrainY(t: CorridorTerrain, lx: number, lz: number): number {
  const fx = Math.max(0, Math.min(t.nx - 1.0001, (lx - t.minX) / t.step))
  const fz = Math.max(0, Math.min(t.nz - 1.0001, (lz - t.minZ) / t.step))
  const ix = Math.floor(fx)
  const iz = Math.floor(fz)
  const u = fx - ix
  const v = fz - iz
  const i = iz * t.nx + ix
  const h00 = t.heights[i]
  const h10 = t.heights[i + 1]
  const h01 = t.heights[i + t.nx]
  const h11 = t.heights[i + t.nx + 1]
  return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v
}

export interface AssetManifest {
  version: number
  sky: {
    hdr: string
    preview?: string
    credit: string
    sunElevationDeg: number
    sunAzimuthDeg: number
  }
  solidSize: number
  solid: {
    name: SolidMaterialName
    color: string
    detail: string // RGBA: R=normalX, G=normalY, B=roughness, A=ao
    tileMeters: number
    metalness: number
    roughnessScale: number
    credit: string
  }[]
  decalSize: number
  decals: {
    name: DecalMaterialName
    color: string  // RGBA with alpha cutout/mask
    detail: string // RGBA: R=normalX, G=normalY, B=roughness, A=height/ao
    credit: string
  }[]
  foliage: {
    leafColor: string  // RGBA alpha-cutout photographed leaf spray
    leafDetail: string // RGBA normalX, normalY, roughness, translucency
    credit: string
  }
  wear: {
    detail: string // world-space grime/variation noise map
    credit: string
  }
}

export interface UrbanGIVolume {
  texture: Data3DTexture
  bounds: {
    minX: number
    minZ: number
    sizeX: number
    sizeZ: number
    sliceHeights: readonly number[]
  }
  /**
   * Returns TSL nodes { skyVis: Node<float>, bounce: Node<vec3> }
   * given TSL world position (vec3) and world normal (vec3) nodes.
   */
  sampleTSL: (worldPosNode: any, worldNormalNode: any) => {
    skyVis: any
    bounce: any
  }
  updateSun: (sunDir: Vector3, sunColor: Color, skyColor: Color) => void
  dispose: () => void
}

export interface MaterialLibrary {
  manifest: AssetManifest
  solidArray: DataArrayTexture
  solidDetailArray: DataArrayTexture
  decalArray: DataArrayTexture
  decalDetailArray: DataArrayTexture
  leafColor: Texture
  leafDetail: Texture
  wearMap: Texture
  solid: MeshStandardNodeMaterial
  decal: MeshStandardNodeMaterial
  glass: MeshPhysicalNodeMaterial
  leaf: MeshStandardNodeMaterial
  carPaint: MeshPhysicalNodeMaterial
  carRubber: MeshStandardNodeMaterial
  carGlass: MeshPhysicalNodeMaterial
  signMaterial: (canvasOrTex: HTMLCanvasElement | Texture, emissive?: number) => MeshStandardNodeMaterial
  dispose: () => void
}

export type SunPresetName = 'morning' | 'afternoon' | 'golden'

export interface CameraPreset {
  id: number
  name: string
  description: string
  pos: [number, number, number]    // local [x, yOffsetAboveGround, z]
  target: [number, number, number] // local [x, yOffsetAboveGround, z]
  fov: number
}

// 4 curated verification views across Columbus Ave & Jackson Square
export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 1,
    name: 'Columbus Ave · Street View',
    description: 'Eye-level view looking SE down Columbus Ave past brick/Edwardian storefronts & street trees toward the Sentinel Building & full Transamerica Pyramid spire',
    pos: [-118, 1.75, -101],
    target: [55, 48, 48],
    fov: 56,
  },
  {
    id: 2,
    name: 'Columbus & Jackson · Intersection',
    description: 'Elevated 3/4 view over Columbus Ave & Jackson St intersection (matching bikenyc-2 composition)',
    pos: [-46, 12.0, -40],
    target: [32, 12.0, 26],
    fov: 54,
  },
  {
    id: 3,
    name: 'Jackson Square · Brick & Storefronts',
    description: 'Close-up along historic red-brick Jackson St showing 3D recessed windows, awnings, tree pits, decals & urban-canyon GI bounce',
    pos: [56, 1.85, -14],
    target: [-10, 5.5, -2],
    fov: 50,
  },
  {
    id: 4,
    name: 'North Beach → Skyline · Aerial',
    description: 'High aerial looking SE across North Beach & Jackson Square toward the full Transamerica Pyramid spire, Financial District & SF Bay',
    pos: [-235, 165, -230],
    target: [105, 58, 85],
    fov: 50,
  },
]

export interface EngineHandle {
  renderer: any // WebGPURenderer
  scene: Scene
  camera: PerspectiveCamera
  sunDir: Vector3
  sunColor: Color
  skyColor: Color
  gi: UrbanGIVolume
  isWebGPU: boolean
  setSunPreset: (preset: SunPresetName) => void
  renderFrame: () => void
  resize: (w: number, h: number) => void
  getStats: () => {
    backend: string
    isWebGPU: boolean
    drawCalls: number
    triangles: number
    geometries: number
    textures: number
    cascades: number
    giReady: boolean
    postEnabled: boolean
  }
  dispose: () => void
}

/**
 * Shared vertex attribute contract between corridor geometry builders and PBR TSL materials:
 * - position: vec3 (local corridor meters)
 * - normal:   vec3 (unit outward normal)
 * - uv:       vec2 (world meters for 'solid'; 0..1 per quad for 'decal', 'leaf', 'glass')
 * - color:    vec4 (rgb = tint 0..1, a = vertex AO 0..1 [or opacity for decals / warmth for glass])
 * - aMat:     vec2 (x = layer index into DataArrayTexture, y = weathering/grime factor 0..1)
 */
export const VERTEX_ATTRS = {
  position: 'position',
  normal: 'normal',
  uv: 'uv',
  color: 'color',
  mat: 'aMat',
} as const

