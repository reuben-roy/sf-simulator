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
  function draw(x: number, z: number, yaw: number, mode: PlayMode) {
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
  teleport: (id: string) => void
  release: () => void
}

export function createHud(city: CityGlobalData, controls: Controls) {
  const map = minimap(city)
  const drawer = document.querySelector<HTMLDialogElement>('#drawer')!
  const modes = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode]'))
  const names = new Map<string, string>(city.neighborhoods.map((zone) => [zone.id, zone.name]))
  const places = SF_DESTINATIONS.map((dest, i) => {
    const button = document.createElement('button')
    const number = document.createElement('span')
    number.textContent = String(i + 1).padStart(2, '0')
    const detail = document.createElement('small')
    detail.textContent = dest.name
    button.append(number, dest.neighborhood, detail)
    button.title = dest.description
    button.value = dest.id
    button.onclick = () => {
      drawer.close()
      controls.teleport(dest.id)
    }
    el('destinations').append(button)
    return button
  })
  function toggleDrawer() {
    if (drawer.open) drawer.close()
    else {
      controls.release()
      drawer.showModal()
    }
  }
  el('close').onclick = () => drawer.close()
  el('places').onclick = toggleDrawer
  el('sun').onclick = controls.cycleSun
  el('audio').onclick = controls.toggleAudio
  for (const button of modes) button.onclick = () => controls.setMode(button.dataset.mode as PlayMode)
  let lastMode: PlayMode | undefined
  function update(s: {
    mode: PlayMode
    x: number
    z: number
    yaw: number
    speed: number
    place: string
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
  }) {
    if (el('hud').hidden) return
    if (lastMode !== s.mode) {
      lastMode = s.mode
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
    for (const button of places) button.setAttribute('aria-current', String(button.value === s.place))
    const street = (name: string) =>
      name.replace(
        /\b(Ave|St|Blvd|Rd)$/,
        (short) => ({ Ave: 'Avenue', St: 'Street', Blvd: 'Boulevard', Rd: 'Road' })[short] ?? short,
      )
    label('hood', names.get(s.hood) ?? (s.hood === 'san-francisco' ? 'San Francisco' : s.hood))
    label('street', s.road ? street(s.road) + (s.cross ? ' at ' + street(s.cross) : '') : 'San Francisco Bay')
    label('mph', String(Math.round(s.speed * 2.23694)))
    label('light', s.sun)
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
    map.draw(s.x, s.z, s.yaw, s.mode)
  }
  return {
    update,
    syncTiles: map.syncTiles,
    toggleDrawer,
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
