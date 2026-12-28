import { PointLight, Vector3 } from 'three/webgpu'
import { createCityDirectory } from './directory-sf'
import { createCityRouter } from './routing-sf'
import { createRouteGuide3D } from './route-guide'
import { createWeatherFX } from './weather-fx'
import { createDestructionClient } from './destruction-client'
import { createBreakawayController } from './breakaway-mode'
import type { DrivingInput, RouteGuidance, RoutePlan } from './gameplay-contracts'
import { createCityAudio } from './audio'
import { createBikeRig } from './bike-view'
import {
  SF_DESTINATIONS,
  type SFDestination,
  TERRAIN_GRID,
  TERRAIN_HALF,
  TERRAIN_STEP,
  type AssetManifest,
  type CityGlobalData,
  type CityManifest,
  type CityTileData,
  type CitySunPreset,
  type PlayMode,
} from './city-contracts'
import { createCityStreamer } from './city-streamer'
import { buildFarCity } from './far-city'
import { createHud } from './hud'
import { buildCityLandmarks } from './landmarks-pbr'
import { createLivingCity } from './living-city'
import { createCityMaterialLibrary } from './materials'
import { createPlayer, type View } from './player'
import { createCityEngine } from './renderer'

type Options = { mode?: PlayMode; view?: View; sun?: CitySunPreset }
const canvas = document.querySelector<HTMLCanvasElement>('#city')!
const loading = document.getElementById('loading')!
const progress = document.getElementById('progress')!
const query = new URLSearchParams(location.search)
const presets: CitySunPreset[] = ['morning', 'afternoon', 'golden', 'fog', 'rain', 'night']
const modes: PlayMode[] = ['bike', 'car', 'fly', 'breakaway']
const views: View[] = ['fp', 'chase', 'aerial']
let sun = presets.find((s) => s === query.get('sun')) ?? 'afternoon'
let destination = SF_DESTINATIONS.find((d) => d.id === query.get('place')) ?? SF_DESTINATIONS[0]
let ready = false
const errors: string[] = []
const audio = createCityAudio()

function fail(reason: unknown) {
  const message = reason instanceof Error ? reason.message : String(reason)
  if (!errors.includes(message)) errors.push(message)
  ready = false
  loading.hidden = false
  progress.textContent = 'Unable to render San Francisco. ' + message
  loading.dataset.error = message
}
window.addEventListener('error', (e) => fail(e.error ?? e.message))
window.addEventListener('unhandledrejection', (e) => fail(e.reason))

async function get(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(url + ' returned HTTP ' + response.status)
  return response
}
async function json<T>(url: string): Promise<T> {
  return (await get(url)).json()
}
const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))

async function createApp() {
  const [manifest, buffer, city, assets] = await Promise.all([
    json<CityManifest>('./world/manifest.json'),
    get('./world/terrain.bin').then((r) => r.arrayBuffer()),
    json<CityGlobalData>('./world/city.json'),
    json<AssetManifest>('./assets/manifest.json'),
  ])
  if (buffer.byteLength !== 2 * TERRAIN_GRID * TERRAIN_GRID) throw new Error('Invalid terrain size')
  const terrain = {
    grid: TERRAIN_GRID,
    half: TERRAIN_HALF,
    step: TERRAIN_STEP,
    halfMeters: new Int16Array(buffer),
  }
  progress.textContent = 'Preparing the sky and streets…'
  const engine = await createCityEngine(
    canvas,
    terrain,
    './assets/' + assets.sky.hdr,
    [destination.x, destination.z],
    sun,
  )
  const { camera, scene, gi, renderer } = engine
  const device = renderer.backend?.device
  device?.addEventListener('uncapturederror', (e: { error: Error }) => fail(e.error))
  device?.lost.then(({ message }: { message: string }) => fail('WebGPU device lost. ' + message))
  const resize = () => engine.resize(innerWidth, innerHeight)
  window.addEventListener('resize', resize)
  resize()
  const materials = await createCityMaterialLibrary('./assets', gi, engine.sunDir, engine.sunColor)
  const farCity = buildFarCity(terrain, city, materials)
  let dirty = true,
    tiles: CityTileData[] = []
  const streamer = createCityStreamer('./world', manifest, terrain, materials, (keys) => {
    farCity.setLoadedTiles(keys)
    dirty = true
  })
  streamer.update(destination.x, destination.z)
  scene.add(camera, farCity.group, buildCityLandmarks(terrain, materials), streamer.root)
  const [living, directory, router] = await Promise.all([
    createLivingCity('./assets', terrain, materials),
    createCityDirectory('./world'),
    createCityRouter('./world'),
  ])
  const guide = createRouteGuide3D(terrain)
  const weather = createWeatherFX(scene, terrain)
  const destruction = createDestructionClient(terrain, materials, scene)
  const breakaway = createBreakawayController(terrain, materials, destruction)
  scene.add(guide.root, breakaway.root)
  camera.add(breakaway.weaponRig)
  // Keep the light count stable during muzzle flashes so WebGPU doesn't recompile the entire city on fire.
  const muzzleLight = breakaway.weaponRig.getObjectByProperty('isPointLight', true)
  const muzzle = muzzleLight?.parent
  if (muzzleLight instanceof PointLight) breakaway.weaponRig.add(muzzleLight)
  destruction.onHiddenBuildingsChanged((ids) => {
    streamer.setHiddenBuildings(ids)
    gi.setHiddenBuildings?.(ids)
  })
  destruction.onCollapseComplete((_id, x, z) => {
    void gi.recenterNow(x, z, streamer.getLoadedTiles())
  })
  let route: RoutePlan | null = null
  let guidance: RouteGuidance | null = null
  let guided = false
  let returnMode: PlayMode = 'bike'
  let input: Omit<DrivingInput, 'wet'> | undefined
  const player = createPlayer(camera, terrain, city, manifest, living.fleet, breakaway)
  const { state, keys } = player
  const { position } = state
  const bike = createBikeRig(materials)
  camera.add(bike.cockpit)
  scene.add(living.root, player.root)
  const hud = createHud(city, {
    setMode,
    cycleSun,
    toggleAudio: audio.toggle,
    directory,
    routeTo,
    clearRoute,
    toggleGuide,
    resetAftermath,
    go: (item) => {
      const mode = state.mode === 'car' ? 'car' : 'bike'
      const travel =
        item.kind === 'destination' && item.id
          ? teleport(item.id, { mode })
          : teleportCoords(item.x, item.z, state.yaw, mode)
      void travel.catch(fail)
    },
    selectWeapon: breakaway.selectWeapon,
    grapple: () =>
      breakaway.getState().grappling ? breakaway.releaseGrapple() : breakaway.fireGrapple(camera),
    jump: () => {
      keys.add('Space')
      player.update(0, [])
      keys.delete('Space')
    },
    target: breakaway.cycleStuntTarget,
    release: () => keys.clear(),
  })
  hud.setVisible(query.get('hud') !== '0')
  let fps = 0,
    frameCount = 0,
    lastTime = 0,
    lastFps = 0,
    lastHud = 0
  let driving = false
  function syncTiles() {
    tiles = streamer.getLoadedTiles()
    const near = streamer.getNearTileResults()
    player.syncTiles(tiles, near)
    if (destruction.loaded || state.mode === 'breakaway') breakaway.syncTiles(tiles, near)
    living.syncTiles(tiles, near, position.x, position.z)
    hud.syncTiles(tiles)
    dirty = false
  }
  function getStats() {
    const { x, y, z } = position
    const road = streamer.getNearestRoadInfo(x, z)
    const zone = SF_DESTINATIONS.find((place) => Math.hypot(x - place.x, z - place.z) < 165)
    if (zone) road.hood = zone.neighborhood.split(' · ')[0]
    return {
      ...engine.getStats(),
      ...streamer.getStats(),
      ...living.getStats(),
      ...destruction.getStats(),
      weather: weather.getStats(),
      driving: player.getDrivingTelemetry(),
      breakaway: breakaway.getState(),
      target: getTarget(),
      addressCount: directory.addressCount,
      siteCount: directory.siteCount,
      guidance,
      guided,
      ...road,
      ready,
      errors: [...errors],
      fps,
      place: destination.id,
      mode: state.mode,
      view: state.mode === 'fly' ? 'aerial' : state.firstPerson ? 'fp' : 'chase',
      firstPerson: state.firstPerson,
      hud: hud.visible,
      sun,
      audio: audio.enabled,
      x,
      y,
      z,
      yaw: state.yaw,
      speed: state.speed,
      mph: state.mode === 'car' ? player.getDrivingTelemetry().mph : state.speed * 2.23694,
      giCenter: [gi.centerX, gi.centerZ],
      giBusy: gi.busy,
      totals: manifest.totals,
    }
  }
  const haze = scene.fog && 'density' in scene.fog ? scene.fog : null
  let streetDensity = haze?.density
  function setSun(preset: CitySunPreset) {
    if (!presets.includes(preset)) throw new RangeError('Unknown light ' + preset)
    if (sun !== preset) {
      engine.setSunPreset(preset)
      streetDensity = haze?.density
    }
    sun = preset
    player.setWet(sun === 'rain')
    materials.setWetness?.(sun === 'rain' ? 1 : 0)
    materials.setNightFactor?.(sun === 'night' ? 1 : 0)
    weather.setPreset(sun)
  }
  setSun(sun)
  function cycleSun() {
    setSun(presets[(presets.indexOf(sun) + 1) % presets.length])
  }
  function setGuidedDrive(on: boolean) {
    guided = !!(on && guidance && !guidance.arrived && (state.mode === 'bike' || state.mode === 'car'))
    player.setGuidedSteering(guided && guidance ? guidance.steerTarget : null)
    return guided
  }
  function toggleGuide() {
    setGuidedDrive(!guided)
  }
  function clearRoute() {
    route = guidance = null
    guide.setRoute(null)
    setGuidedDrive(false)
  }
  function routeTo(x: number, z: number, label: string) {
    const plan = router.computeRoute(position.x, position.z, x, z, label)
    if (!plan) return null
    route = plan
    guidance = router.getGuidance(route, position.x, position.z, state.yaw)
    guide.setRoute(route)
    setGuidedDrive(false)
    return route
  }
  function getTarget() {
    if (state.mode !== 'breakaway') return null
    const hit = destruction.raycastDestructible(camera.position, camera.getWorldDirection(new Vector3()), 140)
    if (!hit || hit.kind === 'ground') return null
    return { kind: hit.kind, point: hit.point.toArray(), buildingId: hit.buildingId, debrisId: hit.debrisId }
  }
  function aimAt(x: number, y: number, z: number) {
    player.aimAt(x, y, z)
    return getTarget()
  }
  function aimAtNearestBuilding(minHeight = 16) {
    if (state.mode !== 'breakaway') return null
    const origin = camera.position
    const distance = (b: { x: number; z: number }) => Math.hypot(b.x - origin.x, b.z - origin.z)
    const hidden = destruction.getHiddenBuildingIds()
    const candidates = tiles.flatMap((t) =>
      t.buildings.filter((b) => b.h >= minHeight && !hidden.has(b.id) && distance(b) < 135),
    )
    candidates.sort((a, b) => distance(a) - distance(b))
    for (const b of candidates.slice(0, 48)) {
      const point = new Vector3(b.x, b.g + Math.min(0.6 * b.h, 38), b.z)
      const hit = destruction.raycastDestructible(origin, point.clone().sub(origin), 125)
      if (hit?.buildingId === b.id && hit.dist > 7) {
        aimAt(point.x, point.y, point.z)
        return { id: b.id, x: b.x, z: b.z, ground: b.g, height: b.h, point: hit.point.toArray() }
      }
    }
    return null
  }
  async function enterBreakaway(opts: { elevateToVantage?: boolean } = {}) {
    if (state.mode === 'breakaway') return breakaway.getState()
    returnMode = state.mode
    keys.clear()
    setGuidedDrive(false)
    breakaway.syncTiles(tiles, streamer.getNearTileResults())
    await breakaway.enter(position.x, position.y, position.z, state.yaw, opts.elevateToVantage)
    if (breakaway.getState().active) {
      player.setMode('breakaway')
      bike.cockpit.visible = false
      await renderer.compileAsync(scene, camera)
    }
    return breakaway.getState()
  }
  async function setMode(mode: PlayMode) {
    if (!modes.includes(mode)) throw new RangeError('Unknown mode ' + mode)
    if (mode === 'breakaway') return enterBreakaway()
    breakaway.exit()
    player.setMode(mode)
    if (state.mode !== mode) await travel(destination, { mode })
    if (mode === 'fly') setGuidedDrive(false)
  }
  function resetAftermath() {
    destruction.resetAftermath()
    void gi.recenterNow(position.x, position.z, streamer.getLoadedTiles())
  }
  const firePrimary = () => breakaway.firePrimary(camera)
  const fireGrapple = () => breakaway.fireGrapple(camera)
  function render(dt: number, time: number) {
    if (haze && streetDensity !== undefined) {
      haze.density = state.mode === 'fly' && sun !== 'fog' ? Math.min(streetDensity, 0.00015) : streetDensity
    }
    materials.updateTime(time / 1000)
    bike.update(dt, state, camera.aspect)
    const car = player.getDrivingTelemetry()
    weather.update(
      dt,
      camera.position,
      position,
      state.yaw,
      state.speed,
      state.mode === 'car',
      car.braking,
      car.sliding,
      state.firstPerson,
    )
    guide.update(dt, position.x, position.z)
    if (muzzle && muzzleLight && breakaway.weaponRig.visible) muzzleLight.position.copy(muzzle.position)
    engine.renderFrame()
    if (!dt || time - lastHud >= 100) {
      lastHud = time
      if (hud.visible) hud.update(getStats(), route)
      audio.update(state.speed, state.mode)
    }
  }
  async function teleport(placeId: string, opts: Options = {}) {
    const next = SF_DESTINATIONS.find((d) => d.id === placeId)
    if (!next) throw new RangeError('Unknown place ' + placeId)
    return travel(next, opts)
  }
  function teleportCoords(x: number, z: number, yaw = state.yaw, mode = state.mode) {
    if (![x, z, yaw].every(Number.isFinite) || Math.max(Math.abs(x), Math.abs(z)) > terrain.half)
      throw new RangeError('Coordinates outside the city')
    return travel(
      { x, z, yaw, id: 'custom', name: '', description: '', neighborhood: 'San Francisco' },
      { mode },
    )
  }
  async function travel(next: SFDestination, opts: Options) {
    if (opts.mode && !modes.includes(opts.mode)) throw new RangeError('Unknown mode ' + opts.mode)
    if (opts.view && !views.includes(opts.view)) throw new RangeError('Unknown view ' + opts.view)
    if (opts.sun) setSun(opts.sun)
    const mode = opts.mode ?? state.mode
    breakaway.exit()
    clearRoute()
    ready = false
    loading.hidden = false
    destination = next
    progress.textContent = 'Arriving in ' + next.neighborhood + '…'
    keys.clear()
    audio.update(0, 'fly')
    await streamer.waitUntilSettled(next.x, next.z, 30000)
    player.syncTiles(streamer.getLoadedTiles(), streamer.getNearTileResults())
    player.teleport(next, mode === 'breakaway' ? 'bike' : mode, opts.view)
    await streamer.waitUntilSettled(position.x, position.z, 30000)
    syncTiles()
    if (mode === 'breakaway') await enterBreakaway()
    living.update(0, position.x, position.z)
    await gi.recenterNow(position.x, position.z, tiles)
    bike.update(0, state, camera.aspect)
    await renderer.compileAsync(scene, camera)
    for (let i = 0; i < 4; i++) {
      const now = await nextFrame()
      if (errors.length) throw new Error(errors[0])
      if (dirty) syncTiles()
      render(0, now)
    }
    await device?.queue.onSubmittedWorkDone()
    if (errors.length) throw new Error(errors[0])
    frameCount = fps = 0
    lastTime = lastFps = performance.now()
    loading.hidden = true
    ready = true
  }
  async function simulateDrive({
    seconds,
    throttle = 0,
    brake = 0,
    steer = 0,
    handbrake = false,
  }: Partial<Omit<DrivingInput, 'wet'>> & { seconds: number }) {
    if (
      state.mode !== 'car' ||
      !ready ||
      driving ||
      input ||
      hud.open ||
      seconds <= 0 ||
      ![seconds, throttle, brake, steer].every(Number.isFinite)
    )
      throw new Error('Invalid car input')
    input = { throttle, brake, steer, handbrake }
    try {
      let peakSlip = 0
      const end = performance.now() + seconds * 1000
      do {
        await nextFrame()
        if (!ready || state.mode !== 'car' || hud.open) throw Error('Drive interrupted')
        peakSlip = Math.max(peakSlip, player.getDrivingTelemetry().slip)
      } while (performance.now() < end)
      return { ...player.getDrivingTelemetry(), peakSlip }
    } finally {
      input = undefined
    }
  }
  async function driveForward(seconds: number) {
    if (!ready || driving || input || hud.open || !(seconds > 0 && Number.isFinite(seconds)))
      throw new Error('Invalid ride request')
    const start = position.clone()
    const times: number[] = []
    const began = await nextFrame()
    let previous = began
    driving = true
    try {
      do {
        const now = await nextFrame()
        if (!ready) throw new Error(errors[0] ?? 'Ride interrupted')
        if (now > previous) times.push(now - previous)
        previous = now
      } while (previous - began < seconds * 1000)
    } finally {
      driving = false
    }
    times.sort((a, b) => a - b)
    const middle = (times.length - 1) / 2
    return {
      movedMeters: Math.hypot(position.x - start.x, position.z - start.z),
      minFps: 1000 / times[times.length - 1],
      medianFps: 2000 / (times[Math.floor(middle)] + times[Math.ceil(middle)]),
    }
  }
  function frame(time: number) {
    if (errors.length) return
    if (ready) {
      const dt = Math.min(Math.max(0, (time - lastTime) / 1000), 0.2)
      lastTime = time
      if (dirty) syncTiles()
      if (!hud.open) {
        living.update(dt, position.x, position.z)
        if (route) {
          guidance = router.getGuidance(route, position.x, position.z, state.yaw)
          setGuidedDrive(guided)
        }
        player.update(
          dt,
          state.mode === 'fly' || state.mode === 'breakaway' ? [] : living.getTrafficColliders(),
          driving,
          input,
        )
        if (destruction.loaded) destruction.step(dt, camera.position)
        if (
          state.mode === 'breakaway' &&
          (keys.has('KeyE') || keys.has('Enter')) &&
          breakaway.getState().weapon === 'machine'
        )
          void firePrimary()
        streamer.update(position.x, position.z)
        gi.follow(position.x, position.z, tiles)
      }
      frameCount++
      if (time - lastFps >= 500) {
        fps = Math.round((frameCount * 1000) / (time - lastFps))
        frameCount = 0
        lastFps = time
      }
      render(dt, time)
    }
    requestAnimationFrame(frame)
  }
  const movement = new Set([
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'KeyQ',
    'KeyE',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'ShiftLeft',
    'ShiftRight',
  ])
  window.addEventListener('keydown', (e) => {
    if (!ready || e.metaKey || e.altKey || e.ctrlKey) return
    if (hud.open) return
    if (['Slash', 'KeyP', 'KeyM'].includes(e.code) && !e.repeat && hud.visible) {
      e.preventDefault()
      hud.toggleDrawer()
      return
    }
    if (
      (e.code === 'Space' || e.code === 'Enter') &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(':focus-visible')
    )
      return
    if (
      state.mode === 'breakaway' &&
      ['Digit1', 'Digit2', 'Digit3', 'Enter', 'KeyE', 'KeyG', 'KeyQ', 'Space'].includes(e.code)
    ) {
      e.preventDefault()
      if (e.repeat) return
      if (e.code.startsWith('Digit')) breakaway.selectWeapon(Number(e.code.at(-1)) as 1 | 2 | 3)
      else if (e.code === 'KeyG') breakaway.cycleStuntTarget()
      else if (e.code === 'KeyQ') hud.grapple()
      else {
        keys.add(e.code)
        if (e.code === 'Space') player.update(0, [])
        else void firePrimary()
      }
      return
    }
    if (movement.has(e.code)) {
      e.preventDefault()
      keys.add(e.code)
    } else if (!e.repeat) {
      switch (e.code) {
        case 'KeyX':
          void setMode(state.mode === 'breakaway' ? returnMode : 'breakaway')
          break
        case 'KeyG':
          toggleGuide()
          break
        case 'KeyF':
          setMode(state.mode === 'car' ? 'bike' : 'car')
          break
        case 'KeyV':
          setMode(state.mode === 'fly' ? player.priorMode : 'fly')
          break
        case 'KeyC':
          player.toggleCamera()
          break
        case 'KeyB':
          if (state.mode === 'bike') {
            bike.ring()
            audio.ring()
          }
          break
        case 'KeyH':
          hud.setVisible(!hud.visible)
          break
        case 'KeyL':
          cycleSun()
          break
        case 'KeyK':
          audio.toggle()
          break
      }
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    player.setDragging(false)
  })
  let lastX = 0,
    lastY = 0
  let dragged = 0
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (ready && state.mode === 'breakaway' && e.button === 2) {
      hud.grapple()
      return
    }
    dragged = 0
    if (!ready || !e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    player.setDragging(true)
    lastX = e.clientX
    lastY = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    dragged += Math.hypot(e.clientX - lastX, e.clientY - lastY)
    player.drag(e.clientX - lastX, e.clientY - lastY)
    lastX = e.clientX
    lastY = e.clientY
  })
  canvas.addEventListener('pointerup', (e) => {
    if (
      ready &&
      state.mode === 'breakaway' &&
      canvas.hasPointerCapture(e.pointerId) &&
      dragged < 5 &&
      e.button === 0
    )
      void firePrimary()
  })
  canvas.addEventListener('lostpointercapture', () => player.setDragging(false))
  await teleport(destination.id, {
    mode: modes.find((m) => m === query.get('mode')) ?? 'bike',
    view: views.find((v) => v === query.get('view')),
  })
  requestAnimationFrame(frame)
  return {
    get ready() {
      return ready
    },
    teleport,
    teleportCoords,
    loadAddresses: directory.loadAddresses,
    searchDirectory: (q: string) => directory.search(q, 14),
    routeTo,
    clearRoute,
    setGuidedDrive,
    enterBreakaway,
    selectWeapon: breakaway.selectWeapon,
    aimAt,
    aimAtNearestBuilding,
    firePrimary,
    fireGrapple,
    releaseGrapple: breakaway.releaseGrapple,
    toggleParachute: breakaway.toggleParachute,
    getRubbleColliders: destruction.getRubbleColliders,
    getSiteSnapshot: destruction.getSiteSnapshot,
    resetAftermath,
    simulateDrive,
    setSun,
    setMode,
    setHud: hud.setVisible,
    driveForward,
    getStats,
  }
}

declare global {
  interface Window {
    __sfCity: Awaited<ReturnType<typeof createApp>>
    __sfNext: Awaited<ReturnType<typeof createApp>>
  }
}
createApp()
  .then((app) => {
    window.__sfCity = window.__sfNext = app
  })
  .catch((error) => {
    fail(error)
    console.error(error)
  })
