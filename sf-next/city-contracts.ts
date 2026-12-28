import type {
  BufferGeometry,
  Color,
  Data3DTexture,
  Group,
  MeshPhysicalNodeMaterial,
  MeshStandardNodeMaterial,
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
} from 'three/webgpu'
import {
  DECAL_INDEX,
  DECAL_MATERIALS,
  SOLID_INDEX,
  SOLID_MATERIALS,
  VERTEX_ATTRS,
  type AssetManifest,
  type BuildingStyle,
  type DecalMaterialName,
  type SolidMaterialName,
  type UrbanGIVolume,
} from './contracts'

export {
  DECAL_INDEX,
  DECAL_MATERIALS,
  SOLID_INDEX,
  SOLID_MATERIALS,
  VERTEX_ATTRS,
  type AssetManifest,
  type BuildingStyle,
  type DecalMaterialName,
  type SolidMaterialName,
  type UrbanGIVolume,
}

// Canonical San Francisco world-meter projection (matches src/terrain.ts):
//   worldX = (lon + 122.42) * 87900    (approx -8000 .. +5500, +X = East)
//   worldZ = (37.77 - lat) * 111000    (approx -6900 .. +6900, +Z = South)
//   Y      = elevation in meters       (0 = SF Bay sea level)
export const TILE_SIZE = 512
export const TERRAIN_GRID = 601
export const TERRAIN_STEP = 32
export const TERRAIN_HALF = 300 * TERRAIN_STEP // 9600m

export type CitySunPreset = 'morning' | 'afternoon' | 'golden' | 'fog' | 'rain' | 'night'
export type PlayMode = 'bike' | 'car' | 'fly' | 'breakaway'
export type TileLOD = 'near' | 'mid'

export type NeighborhoodId =
  | 'north-beach'
  | 'jackson-square'
  | 'chinatown'
  | 'financial'
  | 'embarcadero'
  | 'nob-hill'
  | 'russian-hill'
  | 'pacific-heights'
  | 'marina'
  | 'presidio'
  | 'alamo-square'
  | 'haight'
  | 'mission'
  | 'castro'
  | 'soma'
  | 'civic-center'
  | 'twin-peaks'
  | 'sunset'
  | 'richmond'
  | 'golden-gate-park'
  | 'potrero'
  | 'bayview'
  | 'san-francisco'

export interface NeighborhoodZone {
  id: NeighborhoodId
  name: string
  x: number
  z: number
  radius: number
  dominantStyle: BuildingStyle
}

export interface CityTerrainData {
  grid: number // 601
  step: number // 32
  half: number // 9600
  /** Int16Array of half-meters (multiply by 0.5 for meters), length 601*601 */
  halfMeters: Int16Array
}

export function sampleCityGroundY(terrain: CityTerrainData, wx: number, wz: number): number {
  const fx = Math.min(terrain.grid - 1.0001, Math.max(0, wx / terrain.step + 300))
  const fz = Math.min(terrain.grid - 1.0001, Math.max(0, wz / terrain.step + 300))
  const ix = Math.floor(fx)
  const iz = Math.floor(fz)
  const u = fx - ix
  const v = fz - iz
  const i = ix + iz * terrain.grid
  const h = terrain.halfMeters
  const y =
    0.5 *
    ((h[i] * (1 - u) + h[i + 1] * u) * (1 - v) +
      (h[i + terrain.grid] * (1 - u) + h[i + terrain.grid + 1] * u) * v)
  return y
}

export function tileCoord(wx: number, wz: number): [number, number] {
  return [Math.floor(wx / TILE_SIZE), Math.floor(wz / TILE_SIZE)]
}

export function tileKey(tx: number, tz: number): string {
  return `${tx}_${tz}`
}

export interface CityManifest {
  version: number
  tileSize: number
  terrainFile: string // e.g. 'terrain.bin' (raw Int16Array, 601*601)
  cityFile: string // e.g. 'city.json'
  tiles: Record<string, { file: string; buildings: number; roads: number; trees: number }>
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  totals: { buildings: number; roads: number; trees: number; tiles: number; skylineBuildings: number }
}

/** Compact skyline tower entry for global distant SF skyline rendering */
export interface FarBuildingRecord {
  h: number
  x: number
  z: number
  g: number // groundY
  style: number // 0=brick,1=edwardian,2=victorian,3=stone,4=tower
  w: number // approx width
  d: number // approx depth
  yaw: number // radians
  rgb: [number, number, number] // sRGB 0..1
  roof: [number, number, number] // sRGB 0..1
  ownerKey?: string
}

export interface CityGlobalData {
  neighborhoods: NeighborhoodZone[]
  landRings: [number, number][][] // world [x, z]
  parkRings: [number, number][][] // world [x, z]
  waterRings: [number, number][][] // world [x, z]
  /** Major arterial roads simplified for minimap & city-wide routing */
  majorRoads: { name: string; major: boolean; width: number; pts: [number, number][] }[]
  /** All SF buildings >= 26m tall (excluding custom landmark footprints) */
  skyline: FarBuildingRecord[]
  /** Tallest building < 26m per occupied 64m cell [x, z, h] for unbroken distant city massing */
  lowRise?: [number, number, number][]
}

/** Per-512m tile data in world coordinates (compact JSON) */
export interface TileBuilding {
  id: number
  x: number
  z: number
  g: number // groundY
  h: number // height
  style: BuildingStyle
  mat: number // index into SOLID_MATERIALS
  wall: [number, number, number]
  trim: [number, number, number]
  roof: [number, number, number]
  /** Flat relative offsets [dx0, dz0, dx1, dz1, ...] from (x, z), CCW */
  ring: number[]
  shop: number // 0 or 1
  store?: string
  awning?: [number, number, number]
  seed: number
}

export interface TileRoad {
  name: string
  major: boolean
  width: number
  /** Flat world [x0, z0, x1, z1, ...] */
  pts: number[]
}

export interface TileTree {
  x: number
  z: number
  g: number
  h: number
  r: number
  sp: 'plane' | 'ficus' | 'palm' | 'maple'
  seed: number
}

export interface TilePark {
  /** Flat world [x0, z0, ...] */
  ring: number[]
}

export interface CityTileData {
  tx: number
  tz: number
  hood: NeighborhoodId
  buildings: TileBuilding[]
  roads: TileRoad[]
  trees: TileTree[]
  parks: TilePark[]
}

/** Zero-copy transferable mesh buffer produced by tile-worker.ts */
export interface BuiltSurfaceBuffer {
  kind: 'solid' | 'solidNoShadow' | 'decal' | 'glass' | 'leaf' | 'sign'
  position: Float32Array
  normal: Float32Array
  uv: Float32Array
  color: Float32Array // 4 floats per vert
  aMat?: Float32Array // 2 floats per vert
  index: Uint32Array
  /** Optional sign canvas text entries if kind === 'sign' */
  signAtlasKey?: string
}

export interface TileBuildResult {
  key: string
  tx: number
  tz: number
  lod: TileLOD
  surfaces: BuiltSurfaceBuffer[]
  /** Curbside parking slots for living-city fleet placement */
  parkingSlots: { x: number; y: number; z: number; yaw: number; seed: number; wide: boolean }[]
  /** Sidewalk anchor segments for Rocketbox pedestrian spawning */
  sidewalkSpans: { ax: number; az: number; bx: number; bz: number; y: number; seed: number }[]
  /** Building footprint colliders (AABB + flat ring) for player collision */
  colliders: { x: number; z: number; r: number; h: number; ring: number[] }[]
  /** Storefront sign labels placed in this tile */
  signs: { text: string; ax: number; az: number; bx: number; bz: number; y0: number; y1: number; bg: [number, number, number]; fg: [number, number, number] }[]
  buildMs: number
  triangles: number
}

/** Extended MaterialLibrary supporting full-city PBR water, vehicles, and Rocketbox people */
export interface CityMaterialLibrary {
  manifest: AssetManifest
  solid: MeshStandardNodeMaterial
  decal: MeshStandardNodeMaterial
  glass: MeshPhysicalNodeMaterial
  leaf: MeshStandardNodeMaterial
  water: MeshPhysicalNodeMaterial
  carPaint: MeshPhysicalNodeMaterial
  carRubber: MeshStandardNodeMaterial
  carGlass: MeshPhysicalNodeMaterial
  /** WebGPU PBR material for art/motorpool.bin using motorpool.webp + per-instance/mesh paint tint */
  createMotorpoolMaterial: (atlasTex: Texture, tintHex: number, isGlass: boolean, isWheel?: boolean) => MeshPhysicalNodeMaterial
  /** WebGPU PBR material for Rocketbox pedestrians using their decoded WebP clothing/skin texture */
  createPersonMaterial: (mapTex: Texture) => MeshStandardNodeMaterial
  signMaterial: (canvasOrTex: HTMLCanvasElement | Texture, emissive?: number) => MeshStandardNodeMaterial
  setWetness?: (wetness: number) => void
  setNightFactor?: (night: number) => void
  updateTime: (seconds: number) => void
  dispose: () => void
}

/** Sliding 3D Urban-Canyon GI Volume that follows the player anywhere across SF */
export interface SlidingUrbanGI extends UrbanGIVolume {
  /** Current world XZ center of the 512m×512m GI volume */
  readonly centerX: number
  readonly centerZ: number
  /** Call every frame with player world position + loaded tiles; async-rebakes via Web Worker when player moves > 96m */
  follow: (wx: number, wz: number, tiles: Iterable<CityTileData>) => void
  /** Force immediate rebake at target world position (e.g. after teleporting to a new neighborhood) */
  recenterNow: (wx: number, wz: number, tiles: Iterable<CityTileData>) => Promise<void>
  readonly busy: boolean
}

export interface CityEngineHandle {
  renderer: any // WebGPURenderer
  scene: Scene
  camera: PerspectiveCamera
  sunDir: Vector3
  sunColor: Color
  skyColor: Color
  gi: SlidingUrbanGI
  isWebGPU: boolean
  setSunPreset: (preset: CitySunPreset) => void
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

export interface SFDestination {
  id: string
  name: string
  neighborhood: string
  description: string
  /** Spawn world [x, z] on the street */
  x: number
  z: number
  /** Initial heading in radians (0 = +Z South, Math.PI = -Z North, Math.PI/2 = +X East) */
  yaw: number
  /** Optional aerial/elevated camera offset for verification shots */
  aerialPos?: [number, number, number]
  aerialTarget?: [number, number, number]
}

// 8 iconic destinations spanning the entire San Francisco city
export const SF_DESTINATIONS: SFDestination[] = [
  {
    id: 'north-beach',
    name: 'Columbus Ave & Jackson St',
    neighborhood: 'North Beach · Jackson Square',
    description: 'Historic red-brick storefronts & trees looking down Columbus Ave toward the Sentinel Building & Transamerica Pyramid',
    x: 1252,
    z: -3020,
    yaw: 0.84, // looking SE down Columbus toward Transamerica Pyramid (1515, -2794)
  },
  {
    id: 'embarcadero',
    name: 'The Embarcadero · Ferry Building',
    neighborhood: 'Embarcadero Waterfront',
    description: 'Palm-lined Bay waterfront promenade looking toward the Ferry Building clock tower & Bay Bridge',
    x: 1865,
    z: -3190,
    yaw: 0.72,
  },
  {
    id: 'chinatown',
    name: 'Grant Ave & California St',
    neighborhood: 'Chinatown · Nob Hill',
    description: 'Steep Chinatown & Nob Hill climb beside ornate balconies and Downtown towers',
    x: 1255,
    z: -2420,
    yaw: 0.05,
  },
  {
    id: 'alamo-square',
    name: 'Steiner St · Painted Ladies',
    neighborhood: 'Alamo Square',
    description: 'Classic SF Victorian bay-window row houses overlooking Alamo Square and the Downtown skyline',
    x: -1095,
    z: -680,
    yaw: 1.52,
  },
  {
    id: 'mission',
    name: 'Valencia St & 20th St',
    neighborhood: 'Mission District',
    description: 'Flat sunny bike corridor lined with Victorian flats, corner cafés, and street trees',
    x: -115,
    z: 1240,
    yaw: 3.08,
  },
  {
    id: 'crissy-field',
    name: 'Crissy Field · Golden Gate Vista',
    neighborhood: 'Presidio · Marina',
    description: 'Bayfront bike path looking west directly toward the Golden Gate Bridge & Marin Headlands',
    x: -3650,
    z: -3780,
    yaw: -1.42,
  },
  {
    id: 'twin-peaks',
    name: 'Twin Peaks Overlook',
    neighborhood: 'Twin Peaks',
    description: 'High panoramic vista looking northeast across Market Street, Sutro Tower, and the entire SF peninsula & Bay',
    x: -2310,
    z: 1710,
    yaw: 0.78,
  },
  {
    id: 'market-fidi',
    name: 'Market St & Montgomery St',
    neighborhood: 'Financial District',
    description: 'Downtown skyscraper canyon lined with Salesforce Tower, stone facades, and busy city traffic',
    x: 1580,
    z: -2110,
    yaw: 0.78,
  },
]
