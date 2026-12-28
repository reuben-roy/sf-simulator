import type { Group, PerspectiveCamera, Vector3 } from 'three/webgpu'
import type {
  CitySunPreset,
  CityTileData,
  TileBuildResult,
  TileBuilding,
} from './city-contracts'

// ============================================================================
// 1. CITY DIRECTORY & DIJKSTRA ROUTING CONTRACTS
// ============================================================================

export type DirectoryKind = 'address' | 'food' | 'gas' | 'destination' | 'street'

export interface DirectoryListing {
  kind: DirectoryKind
  label: string
  subtitle: string
  street: string
  area: string
  /** World meters (matching CityTerrainData projection) */
  x: number
  z: number
  address?: string
  zip?: string
  id?: string
}

export interface RouteTurn {
  /** Cumulative distance along route in meters */
  meters: number
  street: string
  /** Turn angle in radians (+ left, - right, 0 straight) */
  angle: number
  instruction: string
  x: number
  z: number
}

export interface RoutePlan {
  from: [number, number]
  to: [number, number]
  destinationLabel: string
  /** World [x, z] polyline vertices along SF streets */
  points: [number, number][]
  turns: RouteTurn[]
  totalMeters: number
  bikeSeconds: number
  carSeconds: number
  activeStreet: string
}

export interface RouteGuidance {
  remainingMeters: number
  nextTurn: RouteTurn | null
  distToNextTurn: number
  offRouteMeters: number
  arrived: boolean
  /** Lookahead point [x, z] along route for guided drive steering */
  steerTarget: [number, number]
  activeStreet: string
}

export interface CityDirectoryHandle {
  loadAddresses: () => Promise<void>
  readonly addressesReady: boolean
  readonly totalCount: number
  readonly siteCount: number
  readonly addressCount: number
  search: (query: string, limit?: number) => DirectoryListing[]
  nearestAddress: (x: number, z: number) => DirectoryListing | null
  nearbySites: (x: number, z: number, radius: number, kind?: 'food' | 'gas') => DirectoryListing[]
  dispose: () => void
}

export interface CityRouterHandle {
  readonly ready: boolean
  readonly nodeCount: number
  readonly edgeCount: number
  computeRoute: (
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    destinationLabel: string,
  ) => RoutePlan | null
  getGuidance: (route: RoutePlan, x: number, z: number, yaw: number) => RouteGuidance
  dispose: () => void
}

export interface RouteGuide3DHandle {
  readonly root: Group
  setRoute: (route: RoutePlan | null) => void
  update: (dt: number, x: number, z: number) => void
  dispose: () => void
}

// ============================================================================
// 2. DEEP DRIVING & WEATHER FX CONTRACTS
// ============================================================================

export interface DrivingInput {
  /** -1 reverse .. +1 full throttle */
  throttle: number
  /** 0 .. 1 foot brake */
  brake: number
  /** -1 right .. +1 left steering input */
  steer: number
  handbrake: boolean
  wet: boolean
  guided?: boolean
}

export interface DrivingTelemetry {
  speed: number
  mph: number
  lateralSpeed: number
  yawRate: number
  gear: number
  rpm: number
  steerAngle: number
  /** 0..1 tire skid / slip intensity */
  slip: number
  /** 0..1 handbrake engagement */
  handbrake: number
  /** Effective tire grip multiplier (lower in rain) */
  wetGrip: number
  /** Suspension chassis pitch (rad), roll (rad), heave (m) */
  pitch: number
  roll: number
  heave: number
  wheelSteer: number
  wheelSpin: number
  braking: boolean
  sliding: boolean
  dents: [number, number, number, number]
  impactCount: number
  lastImpactReason: string
  lastImpactForce: number
  airborne: boolean
  onCurb: boolean
}

export interface RubbleCollider {
  x: number
  z: number
  r: number
  /** Flat world [x0, z0, x1, z1, ...] convex polygon */
  ring: number[]
  topY: number
}

export interface DeepDriverHandle {
  reset: (x: number, z: number, yaw: number, body?: string) => void
  syncEnvironment: (
    tiles: CityTileData[],
    near: TileBuildResult[],
    traffic: { x: number; z: number; r: number }[],
    rubbleColliders?: RubbleCollider[],
  ) => void
  step: (dt: number, input: DrivingInput, outPos: Vector3) => DrivingTelemetry
  getTelemetry: () => DrivingTelemetry
  getState: () => {
    x: number
    y: number
    z: number
    yaw: number
    speed: number
    pitch: number
    roll: number
    wheelSteer: number
    wheelSpin: number
    braking: boolean
    sliding: boolean
  }
}

export interface WeatherFXHandle {
  readonly root: Group
  setPreset: (preset: CitySunPreset) => void
  update: (
    dt: number,
    cameraPos: Vector3,
    playerPos: Vector3,
    playerYaw: number,
    playerSpeed: number,
    isCar: boolean,
    braking: boolean,
    sliding: boolean,
    isFirstPerson?: boolean,
  ) => void
  getStats: () => {
    rainActive: boolean
    nightActive: boolean
    wetness: number
    sprayCount: number
    headlightOn: boolean
  }
  dispose: () => void
}

// ============================================================================
// 3. BREAKAWAY & NEXT-GEN WEBGPU PBR STRUCTURAL DESTRUCTION CONTRACTS
// ============================================================================

export type WeaponId = 'rocket' | 'machine' | 'scatter'

export interface DestructionImpactRequest {
  origin: [number, number, number]
  dir: [number, number, number]
  hitPoint: [number, number, number]
  hitNormal: [number, number, number]
  buildingId?: number
  debrisId?: number
  weapon: WeaponId
  radius: number
  force: number
  impulse: number
  shattersGlass: boolean
}

export interface DestructionDebrisBody {
  id: number
  siteId: number
  kind: 'slab' | 'chunk' | 'beam' | 'glass' | 'cornice' | 'brick' | 'rebar'
  p: [number, number, number]
  q: [number, number, number, number]
  size: [number, number, number]
  mat: number
  tint: [number, number, number]
  settled: boolean
  speed: number
  mass: number
  /** 0..1 scorched soot factor */
  scorch: number
}

export interface BreachCrater {
  /** Local building coordinates [x, y, z] relative to (b.x, b.g, b.z) */
  local: [number, number, number]
  world: [number, number, number]
  normal: [number, number, number]
  radius: number
  floorIndex: number
}

export interface ExposedFloorDeck {
  /** World Y of the walkable floor top */
  y: number
  /** Flat world polygon [x0, z0, ...] */
  ring: number[]
  /** World-space breach holes cut into this deck [cx, cz, radius] */
  holes: [number, number, number][]
}

export interface DestructionSiteSnapshot {
  siteId: number
  tileKey: string
  building: TileBuilding
  topHeight: number
  originalHeight: number
  intactRatio: number
  /** Progressive lean before/during structural failure */
  tiltAngle: number
  tiltAxis: [number, number]
  breachedFloors: number[]
  severedColumns: number[]
  totalColumns: number
  collapsed: boolean
  glassShattered: number[]
  craters: BreachCrater[]
  exposedDecks: ExposedFloorDeck[]
  settledRubbleCount: number
  activeRubbleCount: number
  structuralStress: number
  /** True while actively tilting/pancaking */
  collapsing: boolean
}

export interface DestructionStats {
  physicsLoaded: boolean
  workerActive: boolean
  damagedSites: number
  collapsedSites: number
  activeBodies: number
  settledBodies: number
  glassShardsBroken: number
  lastImpactMs: number
  totalDebrisDrawCalls: number
  rubbleRestrikes: number
  neighborCascades: number
}

export interface DestructionStrikeResult {
  hit: boolean
  siteId?: number
  breached: boolean
  collapsed: boolean
  neighborCollapsed: boolean
  glassBroken: number
  rubbleRestruck: number
  scoreDelta: number
  callout?: string
}

export interface DestructionRaycastHit {
  dist: number
  point: Vector3
  normal: Vector3
  kind: 'building' | 'rubble' | 'floor' | 'ground'
  buildingId?: number
  debrisId?: number
}

export interface DestructionClientHandle {
  readonly root: Group
  readonly loaded: boolean
  /** Strictly lazy: spawns destruction-worker.js & loads Jolt WASM only when called */
  ensureLoaded: () => Promise<void>
  syncTiles: (tiles: CityTileData[]) => void
  strike: (req: DestructionImpactRequest) => Promise<DestructionStrikeResult>
  raycastDestructible: (origin: Vector3, dir: Vector3, maxDist: number) => DestructionRaycastHit | null
  step: (dt: number, cameraPos: Vector3) => void
  getHiddenBuildingIds: () => ReadonlySet<number>
  getRubbleColliders: () => RubbleCollider[]
  /** Walkable top Y surfaces (broken exposed floor decks + settled rubble slabs) at world (x, z) */
  getWalkableSurfaces: (x: number, z: number) => { y: number; normalY: number; siteId?: number }[]
  getSiteSnapshot: (siteId: number) => DestructionSiteSnapshot | null
  getStats: () => DestructionStats
  resetAftermath: () => void
  onHiddenBuildingsChanged: (cb: (ids: ReadonlySet<number>) => void) => void
  onCollapseComplete: (cb: (siteId: number, x: number, z: number) => void) => void
  dispose: () => void
}

export interface BreakawayState {
  active: boolean
  weapon: WeaponId
  slot: 1 | 2 | 3
  weaponName: string
  ammo: number
  maxAmmo: number
  reloading: boolean
  reloadFraction: number
  grappling: boolean
  grapplePoint: [number, number, number] | null
  parachuteOpen: boolean
  grounded: boolean
  altitude: number
  speed: number
  score: number
  combo: number
  comboTimer: number
  lastCallout: string
  damagedSites: number
  collapsedSites: number
  activeRubble: number
  settledRubble: number
  glassBroken: number
  physicsLoaded: boolean
  targetHint: string
}

export interface BreakawayControllerHandle {
  readonly root: Group
  readonly weaponRig: Group
  enter: (x: number, y: number, z: number, yaw: number, elevateToVantage?: boolean) => Promise<void>
  exit: () => { x: number; y: number; z: number; yaw: number }
  selectWeapon: (slot: 1 | 2 | 3) => void
  firePrimary: (camera: PerspectiveCamera) => Promise<{
    fired: boolean
    hit: boolean
    breached: boolean
    collapsed: boolean
    siteId?: number
    scoreDelta: number
    rubbleRestruck: number
    glassBroken: number
    callout?: string
  }>
  fireGrapple: (camera: PerspectiveCamera) => boolean
  releaseGrapple: () => void
  toggleParachute: () => boolean
  cycleStuntTarget: () => { x: number; y: number; z: number; yaw: number; label: string } | null
  syncTiles: (tiles: CityTileData[], near: TileBuildResult[]) => void
  update: (
    dt: number,
    keys: Set<string>,
    camera: PerspectiveCamera,
    lookYaw: number,
    lookPitch: number,
  ) => BreakawayState
  getState: () => BreakawayState
  getDestruction: () => DestructionClientHandle
  dispose: () => void
}
