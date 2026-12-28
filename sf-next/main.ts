import { createCityAudio } from './audio'
import { createBikeRig } from './bike-view'
import {
  SF_DESTINATIONS,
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
const presets: CitySunPreset[] = ['morning', 'afternoon', 'golden', 'fog']
const modes: PlayMode[] = ['bike', 'car', 'fly']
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
  const living = await createLivingCity('./assets', terrain, materials)
  const player = createPlayer(camera, terrain, city, manifest, living.fleet)
  const { state, keys } = player
  const { position } = state
  const bike = createBikeRig(materials)
  camera.add(bike.cockpit)
  scene.add(living.root, player.root)
  const hud = createHud(city, {
    setMode,
    cycleSun,
    toggleAudio: audio.toggle,
    teleport: (id) => {
      void teleport(id).catch(fail)
    },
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
      mph: state.speed * 2.23694,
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
  }
  function cycleSun() {
    setSun(presets[(presets.indexOf(sun) + 1) % presets.length])
  }
  function setMode(mode: PlayMode) {
    if (!modes.includes(mode)) throw new RangeError('Unknown mode ' + mode)
    player.setMode(mode)
    if (state.mode !== mode) void teleport(destination.id, { mode }).catch(fail)
  }
  function render(dt: number, time: number) {
    if (haze && streetDensity !== undefined) {
      haze.density = state.mode === 'fly' && sun !== 'fog' ? Math.min(streetDensity, 0.00015) : streetDensity
    }
    materials.updateTime(time / 1000)
    bike.update(dt, state, camera.aspect)
    engine.renderFrame()
    if (!dt || time - lastHud >= 100) {
      lastHud = time
      if (hud.visible) hud.update(getStats())
      audio.update(state.speed, state.mode)
    }
  }
  async function teleport(placeId: string, opts: Options = {}) {
    const next = SF_DESTINATIONS.find((d) => d.id === placeId)
    if (!next) throw new RangeError('Unknown place ' + placeId)
    if (opts.mode && !modes.includes(opts.mode)) throw new RangeError('Unknown mode ' + opts.mode)
    if (opts.view && !views.includes(opts.view)) throw new RangeError('Unknown view ' + opts.view)
    if (opts.sun) setSun(opts.sun)
    ready = false
    loading.hidden = false
    destination = next
    progress.textContent = 'Arriving in ' + next.neighborhood + '…'
    keys.clear()
    audio.update(0, 'fly')
    await streamer.waitUntilSettled(next.x, next.z, 30000)
    player.syncTiles(streamer.getLoadedTiles(), streamer.getNearTileResults())
    player.teleport(next, opts.mode ?? state.mode, opts.view)
    await streamer.waitUntilSettled(position.x, position.z, 30000)
    syncTiles()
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
  async function driveForward(seconds: number) {
    if (!ready || driving || hud.open || !(seconds > 0 && Number.isFinite(seconds)))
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
        player.update(dt, state.mode === 'fly' ? [] : living.getTrafficColliders(), driving)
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
    if (e.code === 'KeyM' && !e.repeat) {
      hud.toggleDrawer()
      return
    }
    if (hud.open) return
    if (movement.has(e.code)) {
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
        return
      e.preventDefault()
      keys.add(e.code)
    } else if (!e.repeat) {
      switch (e.code) {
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
  canvas.addEventListener('pointerdown', (e) => {
    if (!ready || !e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    player.setDragging(true)
    lastX = e.clientX
    lastY = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    player.drag(e.clientX - lastX, e.clientY - lastY)
    lastX = e.clientX
    lastY = e.clientY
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
