import type {
  CityDirectoryHandle,
  DirectoryListing,
  DrivingTelemetry,
  RouteGuidance,
  RoutePlan,
  BreakawayState,
} from './gameplay-contracts'
import {
  SF_DESTINATIONS,
  type CityGlobalData,
  type CitySunPreset,
  type CityTileData,
  type PlayMode,
} from './city-contracts'

function minimap(city: CityGlobalData) {
  const map = document.querySelector<HTMLCanvasElement>('#map')!
  const c = map.getContext('2d')!
  function path(rings: [number, number][][]) {
    const result = new Path2D()
    for (const ring of rings) {
      ring.forEach(([x, z], i) => (i ? result.lineTo(x, z) : result.moveTo(x, z)))
      result.closePath()
    }
    return result
  }
  const land = path(city.landRings),
    parks = path(city.parkRings),
    water = path(city.waterRings)
  let streets = new Path2D(),
    major = new Path2D()
  function syncTiles(tiles: CityTileData[]) {
    streets = new Path2D()
    major = new Path2D()
    for (const tile of tiles)
      for (const road of tile.roads) {
        const p = road.major ? major : streets
        p.moveTo(road.pts[0], road.pts[1])
        for (let i = 2; i < road.pts.length; i += 2) p.lineTo(road.pts[i], road.pts[i + 1])
      }
  }
  function draw(x: number, z: number, yaw: number, mode: PlayMode, route: RoutePlan | null) {
    const r = map.width / 2
    c.clearRect(0, 0, map.width, map.height)
    c.save()
    c.translate(r, r)
    c.fillStyle = '#245875e6'
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.save()
    c.rotate(yaw - Math.PI)
    const zoom = r / (mode === 'fly' ? 480 : 205)
    c.scale(zoom, zoom)
    c.translate(-x, -z)
    c.fillStyle = '#203039'
    c.fill(land)
    c.fillStyle = '#385c52'
    c.fill(parks)
    c.fillStyle = '#245875'
    c.fill(water)
    c.lineWidth = 5 / zoom
    c.strokeStyle = '#89969a'
    c.stroke(streets)
    c.lineWidth = 8 / zoom
    c.strokeStyle = '#e4dfc8'
    c.stroke(major)
    if (route) {
      c.lineJoin = c.lineCap = 'round'
      c.beginPath()
      for (const [px, pz] of route.points) c.lineTo(px, pz)
      c.lineWidth = 14 / zoom
      c.strokeStyle = '#005c55'
      c.stroke()
      c.lineWidth = 8 / zoom
      c.strokeStyle = '#59ffdf'
      c.shadowColor = '#00f7c7'
      c.shadowBlur = 10
      c.stroke()
      const dx = route.to[0] - x,
        dz = route.to[1] - z
      const scale = Math.min(1, (r - 20) / (zoom * Math.hypot(dx, dz)))
      c.beginPath()
      c.arc(x + dx * scale, z + dz * scale, 12 / zoom, 0, 2 * Math.PI)
      c.fillStyle = '#03bc99'
      c.fill()
      c.strokeStyle = '#fff'
      c.lineWidth = 5 / zoom
      c.stroke()
    }
    c.restore()
    const nx = -Math.sin(yaw) * (r - 32),
      nz = Math.cos(yaw) * (r - 32)
    c.fillStyle = '#12222a'
    c.beginPath()
    c.arc(nx, nz, 22, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = '700 28px sans-serif'
    c.fillText('N', nx, nz + 10)
    c.beginPath()
    c.moveTo(0, -28)
    c.lineTo(19, 21)
    c.lineTo(0, 13)
    c.lineTo(-19, 21)
    c.closePath()
    c.lineWidth = 7
    c.strokeStyle = '#12222a'
    c.stroke()
    c.fillStyle = '#abf1d5'
    c.fill()
    c.restore()
  }
  return { draw, syncTiles }
}

const prompts = {
  bike: ['W Pedal', 'A D Steer', 'S Brake', 'B Bell', 'F Car', 'C Cam', 'H Hide'],
  car: ['W Drive', 'A D Steer', 'S Brake', 'Shift Slide', 'F Bike', 'C Cam', 'H Hide'],
  breakaway: [],
  fly: ['W A S D Fly', 'Q E Up/down', 'Shift Boost', 'V Return', 'H Hide'],
}
const el = (id: string) => document.getElementById(id)!
function label(id: string, text: string) {
  if (el(id).textContent !== text) el(id).textContent = text
}

type Controls = {
  setMode: (mode: PlayMode) => void
  cycleSun: () => void
  toggleAudio: () => void
  directory: CityDirectoryHandle
  routeTo: (x: number, z: number, label: string) => RoutePlan | null
  clearRoute: () => void
  toggleGuide: () => void
  go: (item: DirectoryListing) => void
  selectWeapon: (slot: 1 | 2 | 3) => void
  grapple: () => void
  jump: () => void
  target: () => void
  resetAftermath: () => void
  release: () => void
}

export function createHud(city: CityGlobalData, controls: Controls) {
  const map = minimap(city)
  const drawer = document.querySelector<HTMLDialogElement>('#drawer')!
  const modes = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode]'))
  const names = new Map<string, string>(city.neighborhoods.map((zone) => [zone.id, zone.name]))
  const { directory } = controls
  const search = document.querySelector<HTMLInputElement>('#search')!
  const chips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-kind]'))
  const weapons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-slot]'))
  const landmarks: DirectoryListing[] = SF_DESTINATIONS.map(({ id, name, neighborhood, x, z }) => ({
    id,
    label: name,
    subtitle: neighborhood,
    area: neighborhood,
    street: name,
    x,
    z,
    kind: 'destination',
  }))
  let category = 'all'
  function results() {
    const q = search.value.trim()
    const items = q
      ? directory.search(q, category === 'all' ? 14 : 200)
      : category === 'gas' || category === 'food'
        ? directory.search(category, 14)
        : landmarks
    const filtered = items.filter((item) => category === 'all' || item.kind === category).slice(0, 14)
    const rows = filtered.map((item) => {
      const row = document.createElement('div')
      const name = document.createElement('div')
      const detail = document.createElement('small')
      detail.textContent = item.subtitle
      name.append(item.label, detail)
      const route = document.createElement('button')
      route.textContent = 'Route'
      route.onclick = () => {
        if (controls.routeTo(item.x, item.z, item.label)) drawer.close()
        else label('status', 'No street route found here.')
      }
      const go = document.createElement('button')
      go.textContent = 'Go'
      go.onclick = () => {
        drawer.close()
        controls.go(item)
      }
      row.append(name)
      if (drawer.open) row.append(route)
      row.append(go)
      return row
    })
    el('destinations').replaceChildren(...rows)
    el('destinations').scrollTop = 0
    label(
      'status',
      !directory.addressesReady
        ? 'Loading street addresses…'
        : !rows.length
          ? 'No matches'
          : !q && category === 'all'
            ? 'Landmarks'
            : rows.length + ' results',
    )
  }
  search.onkeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      drawer.close()
    }
  }
  search.oninput = results
  for (const chip of chips)
    chip.onclick = () => {
      category = chip.dataset.kind!
      for (const button of chips) button.setAttribute('aria-pressed', String(button === chip))
      results()
    }
  results()
  function toggleDrawer() {
    if (drawer.open) drawer.close()
    else if (!el('hud').hidden) {
      controls.release()
      drawer.showModal()
      search.select()
      results()
      void directory
        .loadAddresses()
        .then(results, () => label('status', 'Addresses unavailable. Reopen to retry.'))
    }
  }
  el('guide').onclick = controls.toggleGuide
  el('clear').onclick = controls.clearRoute
  el('grapple').onclick = controls.grapple
  el('jump').onclick = controls.jump
  el('target').onclick = controls.target
  el('reset').onclick = controls.resetAftermath
  for (const button of weapons)
    button.onclick = () => controls.selectWeapon(Number(button.dataset.slot) as 1 | 2 | 3)
  const distance = (meters: number) =>
    meters >= 1000 ? (meters / 1000).toFixed(1) + ' km' : Math.round(meters) + ' m'
  let lastScore = 0
  const ammo = ['∞', '45', '6']
  function tactical(action: BreakawayState, aimed: boolean) {
    el('crosshair').classList.toggle('aimed', aimed)
    label('score', action.score.toLocaleString() + ' pts  ·  ×' + action.combo)
    if (lastScore !== action.score) {
      lastScore = action.score
      const callouts: Record<string, string> = {
        'Structural failure': 'Structural collapse',
        'Chain reaction': 'Neighbor cascade',
        'Rubble launched': 'Rubble restrike',
      }
      label('callout', (callouts[action.lastCallout] ?? action.lastCallout) + '!')
    }
    el('callout').hidden = !action.lastCallout
    el('callout').style.opacity = String(Math.max(0, Math.min(1, action.comboTimer - 2.5)))
    if (action.slot !== 1) ammo[action.slot - 1] = String(action.ammo)
    weapons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(action.slot === i + 1))
      label('ammo' + (i + 1), ammo[i])
    })
    const fill = action.reloading
      ? 1 - action.reloadFraction
      : action.slot === 1
        ? 1
        : action.ammo / action.maxAmmo
    el('magazine').style.transform = 'scaleX(' + fill + ')'
    label('hook', action.grappling ? 'Release' : 'Grapple')
    label('chute', action.parachuteOpen ? 'Cut chute' : action.grounded ? 'Jump' : 'Chute')
    el('target').title = action.targetHint
  }
  el('close').onclick = () => drawer.close()
  el('places').onclick = toggleDrawer
  el('sun').onclick = controls.cycleSun
  el('audio').onclick = controls.toggleAudio
  for (const button of modes) button.onclick = () => controls.setMode(button.dataset.mode as PlayMode)
  let lastMode: PlayMode | undefined
  function update(
    s: {
      mode: PlayMode
      x: number
      z: number
      yaw: number
      mph: number
      driving: DrivingTelemetry
      breakaway: BreakawayState
      target: unknown
      guidance: RouteGuidance | null
      guided: boolean
      sun: CitySunPreset
      audio: boolean
      hood: string
      road: string
      cross?: string
      backend: string
      fps: number
      drawCalls: number
      nearTiles: number
      midTiles: number
    },
    route: RoutePlan | null,
  ) {
    if (el('hud').hidden) return
    if (lastMode !== s.mode) {
      lastMode = s.mode
      const combat = s.mode === 'breakaway'
      for (const id of ['loadout', 'crosshair', 'score', 'callout']) el(id).hidden = !combat
      for (const id of ['speed', 'keys', 'stats']) el(id).hidden = combat
      el('telemetry').hidden = s.mode !== 'car'
      if (combat) {
        lastScore = 0
        ammo[1] = '45'
        ammo[2] = '6'
      }
      for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === s.mode))
      el('keys').replaceChildren(
        ...prompts[s.mode].map((prompt) => {
          const span = document.createElement('span')
          const keys = prompt.split(' ')
          const text = keys.pop()!
          for (const key of keys) {
            const kbd = document.createElement('kbd')
            kbd.textContent = key
            span.append(kbd)
          }
          span.append(text)
          return span
        }),
      )
    }
    if (s.mode === 'breakaway') tactical(s.breakaway, !!s.target)
    if (s.mode === 'car') {
      const t = s.driving
      label('gear', 'GEAR ' + (t.gear < 0 ? 'R' : t.gear))
      el('rpm').style.transform = 'scaleX(' + Math.min(1, t.rpm / 7500) + ')'
      label('slip', t.sliding ? 'SLIDE' : 'SLIP ' + Math.round(t.slip * 100) + '%')
      el('slip').classList.toggle('hot', t.sliding)
      el('wet').hidden = s.sun !== 'rain'
    }
    const g = s.guidance
    el('route').hidden = !g || s.mode === 'breakaway'
    if (g) {
      label(
        'turn',
        g.arrived
          ? 'Arrived · ' + route?.destinationLabel
          : 'In ' + distance(g.distToNextTurn) + ' · ' + g.nextTurn?.instruction,
      )
      label('remaining', g.arrived ? '' : distance(g.remainingMeters) + ' left')
      el('guide').hidden = s.mode === 'fly' || g.arrived
      el('guide').setAttribute('aria-pressed', String(s.guided))
    }
    const street = (name: string) =>
      name.replace(
        /\b(Ave|St|Blvd|Rd)$/,
        (short) => ({ Ave: 'Avenue', St: 'Street', Blvd: 'Boulevard', Rd: 'Road' })[short] ?? short,
      )
    label('hood', names.get(s.hood) ?? (s.hood === 'san-francisco' ? 'San Francisco' : s.hood))
    label('street', s.road ? street(s.road) + (s.cross ? ' at ' + street(s.cross) : '') : 'San Francisco Bay')
    label('mph', String(Math.round(s.mph)))
    label('light', s.sun)
    label('icon', { morning: '◒', afternoon: '☀', golden: '◓', fog: '≋', rain: '☂', night: '☾' }[s.sun])
    label('sound', s.audio ? 'Sound' : 'Muted')
    el('audio').setAttribute('aria-pressed', String(s.audio))
    label(
      'stats',
      s.backend +
        ' · ' +
        s.fps +
        ' fps · ' +
        s.drawCalls +
        ' calls · ' +
        (s.nearTiles + s.midTiles) +
        ' tiles',
    )
    map.draw(s.x, s.z, s.yaw, s.mode, route)
  }
  return {
    update,
    syncTiles: map.syncTiles,
    toggleDrawer,
    grapple: controls.grapple,
    get open() {
      return drawer.open
    },
    get visible() {
      return !el('hud').hidden
    },
    setVisible(value: boolean) {
      el('hud').hidden = !value
      if (!value) drawer.close()
    },
  }
}
