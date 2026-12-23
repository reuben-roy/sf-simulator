import * as T from 'three'
import { Batch, texture } from './geometry'
import {nearest,streets,type XY} from './terrain'
import {laneWidth} from './lanes'
import { obstacle, type staticDistrict } from './locomotion'
import { atHome, availableStory, player, type World } from './world'
import { pending } from './crossings'
import { person } from './people'

export type Meeting = {
  other: number
  title: string
  text: string
  group: 'story' | 'crossing'
  hint: string
}
export function meeting(w: World): Meeting | null {
  const reply = pending(w)
  if (reply)
    return {
      other: reply.from,
      title: reply.title,
      text: reply.text,
      group: 'crossing',
      hint: person(reply.from).name + ' is waiting for your answer.',
    }
  const s = availableStory(w)
  if (!s || !atHome(w)) return null
  const opening = player(w).progress === 0
  const hint =
    opening && w.lead === 2
      ? 'Celeste brought your first real booking.'
      : opening && w.lead === 19
        ? 'Pilar has a dry spot for your paint box.'
        : s.title
  return { other: s.other, title: s.title, text: s.text, group: 'story', hint }
}

// A gap in moving traffic can look walkable during the initial frame.
// Keep the whole line to a conversation clear of the vehicle lanes.
export function meetingLane(origin:XY){
  const roads=streets().filter(r=>Math.abs(r.a[0]-origin[0])<r.len+19&&
    Math.abs(r.a[1]-origin[1])<r.len+19&&nearest(...origin,[r]).dist<r.width+11)
  const limits=roads.map(r=>Math.max(Math.min(r.width+.391,nearest(...origin,[r]).dist-.16),
    Math.min(r.width-.21,laneWidth(r)+1.724)))
  return (point:XY)=>roads.some((r,i)=>nearest(...point,[r]).dist<limits[i])
}

// Pick a short, continuous walking line, including elbow room at the far end.
export function meetingPoint(
  origin: XY,
  angle: number,
  side: number,
  area: ReturnType<typeof staticDistrict> & {trunks?:XY[];stairs?:import('./pathways').Landing[]},
) {
  const [x, z] = origin
  const inLane=meetingLane(origin)
  const keepClear=!inLane(origin)
  let best: XY = [x, z],
    limit = 0
  for (const a of [
    0,
    0.06,
    -0.06,
    0.13,
    -0.13,
    0.26,
    -0.26,
    0.45,
    -0.45,
    0.8,
    -0.8,
    1.2,
    -1.2,
    Math.PI,
    Math.PI/2,
    -Math.PI/2,
    2.32,-2.32,2.82,-2.82,
  ]) {
    const dx = Math.sin(angle + a * side),
      dz = Math.cos(angle + a * side)
    for (let t = 0.24; t < 9; t += 0.24) {
      const spot: XY = [x + dx * t, z + dz * t]
      if (obstacle(spot, area)||keepClear&&inLane(spot)||area.trunks?.some(p=>Math.hypot(p[0]-spot[0],p[1]-spot[1])<.673)) break
      if(area.stairs?.some(s=>{
        const px=spot[0]-s.x,pz=spot[1]-s.z
        const out=px*s.dz-pz*s.dx
        return out>-.1&&out<s.run+.285&&Math.abs(px*s.dx+pz*s.dz)<s.half+.22
      }))break
      if (
        t > limit && !inLane(spot) &&
        !obstacle([spot[0] + 0.43 * dz, spot[1] - 0.43 * dx], area) &&
        !obstacle([spot[0] - 0.43 * dz, spot[1] + 0.43 * dx], area)
      ) {
        best = spot
        limit = t
      }
    }
    if (limit >= 7.2) break
  }
  return best
}

function poster(m: Batch, group: T.Group, art: 'club' | 'market') {
  const isClub = art === 'club'
  const canvas = texture(
    (c) => {
      c.fillStyle = isClub ? '#173938' : '#27634f'
      c.fillRect(0, 0, 256, 320)
      c.textAlign = 'center'
      c.strokeStyle = '#ffdaa0'
      c.lineWidth = 3
      c.strokeRect(9, 9, 238, 302)
      c.fillStyle = isClub ? '#ec9269' : '#fbac57'
      c.beginPath()
      c.arc(128, 123, 83, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#fff8dc'
      c.font = 'bold 21px sans-serif'
      c.fillText(isClub ? 'LIVE IN SOMA' : 'PILAR’S', 128, 38)
      c.fillStyle = isClub ? '#162f2c' : '#2c534b'
      c.font = 'bold 85px Georgia'
      c.fillText(isClub ? '½' : 'F', 128, 155)
      c.fillStyle = '#fff6db'
      c.font = 'bold 36px Georgia'
      c.fillText(isClub ? 'Half Step' : 'PRODUCE', 128, 250)
      c.font = 'bold 17px sans-serif'
      c.fillText(isClub ? 'ONE NIGHT • 3 BANDS' : 'HAIGHT STREET', 128, 284)
    },
    256,
    320,
  )
  const sign = new T.Mesh(
    new T.PlaneGeometry(0.75, 0.97),
    new T.MeshBasicMaterial({ map: canvas }),
  )
  sign.position.set(0, 0.82, 0.123)
  group.add(sign)
  m.box(0, 0.23, 0.04, 0.83, 1.13, 0.148, 0x986446)
  for (const side of [-1, 1]) {
    m.box(side * 0.39, 0, 0.038, 0.065, 1.42, 0.155, 0xad7c4b)
    m.rod([side * 0.39, 0.02, -0.52], [side * 0.39, 1.26, 0], 0.043, 0x714731)
  }
}
export function meetingProps(id: number, material: T.Material) {
  const group = new T.Group(),
    m = new Batch()
  if (id === 9) {
    poster(m, group, 'market')
    for (let j = 0; j < 3; j++)
      m.box(0.62, 0.15 + j * 0.1, 0.42, 0.69, 0.08, 0.45, 0xc69866)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 3; k++)
        m.bush(
          0.36 + j * 0.125,
          0.44 + 0.025 * (j % 2),
          0.28 + k * 0.134,
          0.077,
          0.076,
          0.071,
          j % 2 ? 0xdc702e : 0xe8a64c,
        )
    const inks = [0xba4d21, 0x326285, 0xe6ae48]
    for (let i = 0; i < 3; i++) {
      const dx = -0.4 + i * 0.25
      m.rod([dx, 0, 0.47], [dx, 0.275, 0.47], 0.112, 0xbfc1be, 12)
      m.rod([dx, 0.064, 0.47], [dx, 0.237, 0.47], 0.113, inks[i], 12)
      m.bush(dx, 0.268, 0.47, 0.126, 0.04, 0.126, inks[i])
      m.rod([dx, 0.22, 0.47], [dx + i * 0.04, 0.53, 0.51], 0.015, 0x805133)
    }
  } else if (id === 12) {
    poster(m, group, 'club')
    m.box(-0.03, 0.01, 0.44, 0.73, 0.49, 0.37, 0x2f3130)
    m.box(-0.03, 0.084, 0.63, 0.68, 0.34, 0.015, 0x574c42)
    for (let i = 0; i < 7; i++)
      m.box(-0.33 + i * 0.098, 0.435, 0.643, 0.028, 0.032, 0.01, 0xe6bc76)
    m.box(0, 0.51, 0.47, 0.28, 0.057, 0.08, 0x252320)
    for (let i = 0; i < 3; i++)
      m.box(
        0.41,
        0.5 + i * 0.013,
        0.43,
        0.245,
        0.013,
        0.16,
        [0xe6cca0, 0xe4c7b1, 0xf8e9d1][i],
      )
  }
  if (group.children.length) group.add(m.mesh(material))
  return group
}
