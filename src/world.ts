import {drying,potteryActions,throwPot,type Piece} from './pottery'
import {callRace} from './fetch'
import {manicure} from './sisters'
import {arcadeAct,type Mascot,settlePrize} from './claw'
import {lunches,foodCost} from './bay-grid'
import {advanceSaturday,backgroundWeek,saturdaySpot,saturdayActions,burst,doors,bookVenue,type Booking} from './saturday'
import {milkSlip,pourFrom} from './milk'
import {reading,type Library} from './chapbooks'
import {duetAct} from './turns'
import {sendPrint,answerPrint,type Picture} from './album'
import {salvage} from './packing'
import {inThePlaza,songbook} from './last-dance'
import {decodeBake,shades,takeHome,windowCard} from './bakebook'
import {inscriptions,unpackCard} from './postcard'
import {checkPan,crop,bakeryContact,hasFruit} from './peaches'
import {dinnerOptions} from './dinner'
import {dinnerHour,dinnerEnd} from './orders'
import {lesson,exchange} from './mahjong'
import {readTake,memoFriend} from './tape'
import {exposure,frameNumber,firstLook} from './film'
import {type Finish} from './lettering'
import {cableFare,lineTime,stations,stopAt} from './rail'
import {firstFare,morningToken} from './morning'
import {incident,settleClaim} from './claims'
import {rideAction,stationActions} from './journey'
import {counterActions} from './neighborhood-counter'
import type {StoredPosition, Transport} from './driving'
import { remember, pending, type Crossing } from './crossings'
import { people, person } from './people'
import { home, work, place, publicPlaces, same, type Place } from './places'
import { stories } from './stories'
import { invitationsFor, inviteActions } from './circles'
import { objects } from './objects'
import { route,crossBay } from './routes'
export const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]
export const day = (t: number) => Math.floor(t / 1440)
export const tod = (t: number) => t % 1440
export const clock = (t: number) =>
  (Math.floor(t / 60) % 12 || 12) +
  ':' +
  String(t % 60).padStart(2, '0') +
  (tod(t) < 720 ? ' am' : ' pm')
export const duration = (t: number) =>
  [
    Math.floor(t / 60) ? Math.floor(t / 60) + 'h' : '',
    t % 60 ? (t % 60) + 'm' : '',
  ]
    .filter(Boolean)
    .join(' ')
export const dollars = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v))
const key = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)].join('/')
export interface Life {
  at: string
  vanAt?:string
  cash: number
  energy: number
  fullness: number
  debt: number
  fare: number
  items: string[]
  visits: Record<string, number>
  marks: Record<string, number>
  hasRoom: boolean
  practice: number
  progress: number
}
export type Log = {
  active: boolean
  who: number
  time: number
  at: string
  title: string
  text: string
  index: number
  other?: number
  cash: number
}
export type Text = {
  from: number
  to: number
  time: number
  body: string
  due?: number
  clip?:string
  print?:number
  card?:string
  photo?:boolean
  kind?: 'news' | 'help' | 'meet'
  spot?: string
  index: number
}
export type Plan = {
  a: number
  b: number
  at: string
  start: number
  done?: boolean
  missed?: boolean
}
export interface World {
  downSigns?:Record<string,number>
  pottery?:Piece[]
  mascot?:Mascot
  library?:Library
  wedding?:Booking
  first: number
  lead: number
  now: number
  people: Record<number, Life>
  bonds: Record<string, number>
  flags: Record<string, string>
  crossings: Crossing[]
  log: Log[]
  texts: Text[]
  plans: Plan[]
  step: number
}
export interface Act {
  picture?:string
  id: string
  label: string
  group: string
  minutes: number
  reason?: string
  cost?: number
  energy?: number
  food?: number
  hint?: string
  other?: number
  outcome: string
  effect?: () => void
}
export type Run = { first: number; steps: string[]; pictures?:Picture[]; street?:StoredPosition }
export function fresh(id: number): World {
  person(id)
  const all: Record<number, Life> = {},
    bonds: Record<string, number> = {}
  for (const p of people) {
    all[p.id] = {
      at: 'h' + p.id,
      cash: p.cash,
      debt: 0,
      energy: 87,
      fullness: 68,
      fare: 0,
      items: [p.item],
      visits: {},
      marks: {},
      hasRoom: false,
      practice: 0,
      progress: 0,
    }
    for (const o of p.contacts) bonds[key(p.id, o)] = 2
  }
  const w: World = {
    first: id,
    lead: id,
    now: 450,
    people: all,
    bonds,
    flags: {},
    crossings: [],
    log: [],
    texts: [],
    plans: [],
    step: 0,
  }
  incoming(w, id, 0)
  return w
}
export function player(w: World) {
  return w.people[w.lead]
}
export function bond(w: World, other: number, who = w.lead) {
  return w.bonds[key(who, other)] ?? 0
}
export function friends(w: World, id = w.lead) {
  return people.filter((p) => p.id !== id && key(id, p.id) in w.bonds)
}
function link(w: World, b: number, delta: number, a = w.lead) {
  if (a !== b) w.bonds[key(a, b)] = clamp(bond(w, b, a) + delta, -4, 12)
}
function addItem(l: Life, s: string) {
  if (!l.items.includes(s)) l.items.push(s)
}
function note(
  w: World,
  title: string,
  text: string,
  other?: number,
  cash = 0,
  who = w.lead,
  at = w.people[who].at,
  time = w.now,
) {
  w.log.push({
    active: who === w.lead,
    who,
    time,
    at,
    title,
    text,
    index: w.step,
    other,
    cash,
  })
}
export const festivals = [
  {
    spot: 'grove',
    time: 540,
    end: 840,
    title: 'One missing letter',
    ids: [19, 9, 17],
    detail:
      'The wind took the F off the produce sign. Bea has a sketch and Pilar has a ladder.',
  },
  {
    spot: 'mina',
    time: dinnerHour,
    end: dinnerEnd,
    title: 'A table for twelve',
    ids: [2, 3, 7, 13, 26, 1],
    detail:
      'A private dinner and a family mahjong night have landed in the same tiny restaurant.',
  },
  {
    spot: 'hall',
    time: burst,
    end: doors,
    title: 'The wedding needs a hall',
    ids: [25, 28, 23, 18, 22, 10, 41],
    detail:
      'A pipe burst on 24th. Eighty guests are due at six and the dancers already booked this room.',
  },
]
export function calendar(w: World) {
  const sun = (Math.floor(day(w.now) / 7) * 7 + 6) * 1440
  return [
    ...festivals.map(e=>e.spot==='hall'&&w.now<burst?{...e,title:'Cora’s last dance',detail:'Dress rehearsal on Madrid Street. Friends and family can help set up for the six o’clock show.'}:e),
    {
      spot: 'park',
      time: sun + 690,
      end: sun + 840,
      title: 'Swing in the park',
      ids: [22, 26, 28, 2],
      detail:
        'No partner required. Listen for the trumpets. A few regulars are heading for noodles afterward.',
    },
  ]
}
export function shift(id: number, t: number) {
  const [start, len] = person(id).shift
  return (tod(t) - start * 60 + 1440) % 1440 < len * 60
}
export function whereabouts(w: World, id: number): Place {
  if (id === w.lead) return place(player(w).at)
  const p = person(id),
    time = tod(w.now),
    d = day(w.now)
  const meeting = w.plans.find(
    (m) =>
      !m.done &&
      !m.missed &&
      [m.a, m.b].includes(id) &&
      w.now >= m.start &&
      w.now < m.start + 90,
  )
  if (meeting) return place(meeting.at)
  const call=saturdaySpot(w,id)
  if(call)return place(call)
  const e = calendar(w).find(
    (e) => e.time <= w.now && w.now < e.end && e.ids.includes(id),
  )
  if (e) return place(e.spot)
  if (shift(id, w.now) && (d + id) % 7 !== 0) return work(id)
  const nearby = publicPlaces.filter((s) => s.locals.includes(id))
  if (nearby.length && time >= 540 && time < 1260)
    return nearby[(d + Math.floor(time / 150) + p.id) % nearby.length]
  return sleepingPlace(w,id)
}
export function here(w: World) {
  return place(player(w).at)
}
export function localSpot(p: Place) {
  return publicPlaces.find((s) => same(s.xy, p.xy))
}
export function company(w: World, p = here(w)) {
  return people.filter(
    (x) => x.id !== w.lead && same(whereabouts(w, x.id).xy, p.xy),
  )
}
export function mails(w: World, id = w.lead) {
  return w.texts.filter((t) => t.to === id || t.from === id)
}
const meetPlace = (id: number) =>
  publicPlaces.find((s) => s.locals.includes(id)) || place('picnic')
function incoming(w: World, id: number, d: number) {
  const connections = friends(w, id)
  if (!connections.length) return
  const o = connections[(id + d) % connections.length].id
  const spot = meetPlace(o)
  const lines = [
    'There’s a quiet corner here. Want to sit for a while?',
    'I saved you a seat. Tell me how it went.',
    'I could use a second opinion on something. Got an hour?',
    'Found a place you’d like. Can we catch up?',
    'Long day yesterday. Let’s get outside for a bit.',
  ]
  w.texts.push({
    from: o,
    to: id,
    time: w.now,
    body:
      lines[(d + id) % lines.length] + ' ' + spot.name + ' tomorrow at noon?',
    kind: 'meet',
    due: (d + 1) * 1440 + 660,
    spot: spot.key,
    index: w.step,
  })
}
function answer(w: World, msg: Text, accept: boolean) {
  delete msg.due
  const id = msg.to,
    friend = msg.from
  const name = person(id).name
  let body = 'I can’t today. Can we try another time?'
  if (accept && msg.kind === 'meet' && msg.spot) {
    const start = (day(msg.time) + 1) * 1440 + 720
    if (
      start + 90 > w.now &&
      !w.plans.some(
        (m) =>
          !m.done &&
          !m.missed &&
          m.start === start &&
          [id, friend].some((n) => n === m.a || n === m.b),
      )
    ) {
      w.plans.push({ a: id, b: friend, at: msg.spot, start })
      body = 'Yes! See you at ' + place(msg.spot).name + ' at noon.'
      link(w, id, 1, friend)
    } else body = 'I’m double booked. Let’s pick another day.'
  } else if (accept && msg.kind === 'help') {
    const contact = friends(w, id).find(
      (p) => p.id !== friend && !(key(friend, p.id) in w.bonds),
    )
    if (contact) {
      link(w, contact.id, 1, friend)
      body = 'I told ' + contact.name + ' about you. You can message them now.'
    } else
      body = 'Let me ask around. I know a place looking for a hand this week.'
    w.people[friend].marks.lead = day(w.now) + 3
  } else if (accept) {
    const lines = [
      'I’m still thinking about ' +
        person(id).desire.toLowerCase() +
        '. Thanks for making time.',
      'You caught me with my shoes on and nowhere to be. I really needed that call.',
      'Better now. There’s a long story in it. Let me tell you over coffee.',
    ]
    body = lines[(w.step + friend) % lines.length]
    link(w, id, 1, friend)
  }
  w.texts.push({ from: id, to: friend, time: w.now, body, index: w.step })
  if (friend === w.lead) note(w, name + ' replied', body, id)
}
function advance(w: World, minutes: number, background=false) {
  const id = w.lead,
    l = player(w),
    before = w.now
  w.now += minutes
  const d = day(w.now)
  l.energy = clamp(
    l.energy - (Math.floor(w.now / 35) - Math.floor(before / 35)),
  )
  l.fullness = clamp(
    l.fullness - (Math.floor(w.now / 16) - Math.floor(before / 16)),
  )
  for (const m of w.plans)
    if (!m.done && !m.missed && w.now >= m.start + 90) {
      m.missed = true
      link(w, m.a, -1, m.b)
      if ([m.a, m.b].includes(id))
        note(
          w,
          'Missed a plan',
          'The 90-minute window at ' + place(m.at).name + ' closed.',
          m.a === id ? m.b : m.a,
        )
    }
  for (const m of w.texts.slice())
    if (m.due !== undefined && w.now >= m.due) {
      if (m.to === id) delete m.due
      else answer(w, m, bond(w, m.from, m.to) > 0 || m.kind === 'news')
    }
  for (let i = day(before) + 1; i <= d; i++) {
    for (const p of people) {
      const a = w.people[p.id]
      if (p.id !== id||background) {
        const worked = (i + p.id) % 7 > 1
        if (worked) a.cash += p.income
        a.cash = Math.max(0, a.cash - 18)
      }
      if (i % 30 === 0) {
        const rent = a.hasRoom ? 1050 : p.rent
        const paid = Math.min(a.cash, rent)
        a.cash -= paid
        a.debt += rent - paid
        if (p.id === id && rent)
          note(
            w,
            'Rent day',
            dollars(paid) +
              ' paid.' +
              (a.debt ? ' Outstanding balance ' + dollars(a.debt) + '.' : ''),
            undefined,
            -paid,
          )
      }
    }
    if (i % 3 === 0) incoming(w, id, i)
    if (i % 7 === 0) {
      const recent = w.log.filter(
        (e) => e.who === id && e.time >= (i - 7) * 1440 && e.time < i * 1440,
      )
      const names = [
        ...new Set(
          recent.filter((e) => e.other).map((e) => person(e.other!).name),
        ),
      ]
      const spots = new Set(recent.map((e) => e.at))
      note(
        w,
        'Week ' + i / 7 + ' in the city',
        'You spent time in ' +
          spots.size +
          ' ' +
          (spots.size === 1 ? 'place' : 'places') +
          '. ' +
          (names.length
            ? 'Your week crossed paths with ' + names.join(', ') + '. '
            : '') +
          'You carried ' +
          dollars(l.cash) +
          ' into Monday.',
      )
    }
  }
  const nextMorning=4*1440+9*60
  if(before<nextMorning&&w.now>=nextMorning&&w.flags.supperGuest){
    const to=Number(w.flags.supperGuest)
    const choice=dinnerOptions(to,w.people[to].items).find(c=>c.name===w.flags.dinner)
    const next=choice?.morning??(w.flags.dinner==='pitch'?
      [26,'Grace left her copy of the receipt under a saucer. I saved it with the scorecards.']:
      [3,'The tiles got louder as the evening went on. My table stayed an extra hour just to watch.']) as [number,string]
    const [from,body]=next
    if(from!==w.lead){
      w.texts.push({from,to,time:nextMorning,body,index:w.step})
      note(w,'The morning after Mina’s',body,from,0,to,whereabouts(w,to).key,nextMorning)
    }
  }
  settlePrize(w,before)
  advanceSaturday(w,before)
  for (const e of festivals)
    if (before < e.end && e.end <= w.now && !w.flags[e.spot]) {
      w.flags[e.spot] =
        e.spot === 'grove'
          ? 'The grocer hung a temporary sign.'
          : e.spot === 'mina'
            ? 'The regulars played in the back room.'
            : 'The couple took the party to the courtyard.'
      if (e.ids.includes(id))
        note(
          w,
          e.title,
          w.flags[e.spot],
          e.ids.find((n) => n !== id),
        )
    }
}
export function availableStory(w: World) {
  const l = player(w)
  if (l.progress >= stories[w.lead].length || day(w.now) < (l.marks.nextStory ?? 0))return
  const scene=stories[w.lead][l.progress]
  if(w.lead===2&&l.progress===2&&w.flags.dee){
    return {...scene,text:'Your oldest customer pays a renewal invoice. Theo asks what to do with the money left after expenses. Dee hands you a corner of birthday cake. You press your matching nails together to get a fleck of icing off.'}
  }
  if(w.lead===20&&l.progress===2){
    if(l.items.includes('Private reel'))return {
      ...scene,text:'The house lights are down. In your pocket is a reel marked PRIVATE. You promised June. What will you put on the screen instead?',
      options:[
        {label:'Run the dance hall footage',result:'June sits in the booth with you. All eighty seats start keeping time with the band on the screen.',minutes:55,bond:3,item:'Dance hall program'},
        {label:'Keep the booth for June and her sister',result:'After the last guest leaves, her sister comes through the side door with a bag of almond cookies. You thread the reel a second time.',minutes:25,bond:2,item:'Two empty envelopes',energy:4}
      ]
    }
    if(l.items.includes('June’s caption'))return {
      ...scene,text:'Your thumb is on the switch. On the lectern is June’s note about her sister. Who should read it?',
      options:[
        {label:'Read the caption as promised',result:'“My sister, who took the long way home so I could ride.” A woman in the last row lifts her hand. June lifts hers.',minutes:55,bond:3,item:'Signed screening program'},
        {label:'Invite June to the microphone',result:'She lets you read the first line and takes it from there. You learn three new things about your old street.',minutes:25,bond:2,energy:4,item:'Annotated film can'}
      ]
    }
  }
  return scene
}
export function arrivals(w: World, spot: Place, origin?:string) {
  const l = player(w)
  // Free roaming doesn't advance the action history. Keep the actual start
  // point in the trip record so a replay can compute the same fare and ETA.
  if(origin&&!/^street~-?\d{1,6}~-?\d{1,6}$/.test(origin))throw Error('Invalid trip origin')
  const from = origin?place(origin):here(w)
  if (same(from.xy, spot.xy)) return []
  const trip = route(from.xy, spot.xy)
  const crossing=crossBay(from.xy,spot.xy)
  const miles = (trip.km * 0.621371).toFixed(1)
  const d = Math.max(0.08, trip.km)
  const transit = 10 + Math.ceil(d * 3.9)
  const modes: [string, string, number, number, number][] = [
    ['walk', 'Walk', Math.ceil(d * 13), 0, -Math.ceil(d * 3)],
    ['bus', 'Muni', transit, l.fare >= w.now + transit ? 0 : 3, 0],
    ['ride', 'Ride hail', 5 + Math.ceil(d * 2.7), Math.ceil(7 + 2.5 * d), 0],
  ]
  return modes.map(([k, label, minutes, cost, energy]): Act => ({
    id: 'travel:' + spot.key + ':' + k + (origin?':'+origin:''),
    group: 'travel',
    reason:crossing&&k==='walk'?'Take Muni across the bay':undefined,
    label,
    minutes,
    cost: -cost,
    energy,
    hint: miles + ' mi · Arrive ' + clock(w.now + minutes),
    outcome:
      spot.name +
      ' · ' +
      (localSpot(spot)?.about ||
        'You arrive at ' + clock(w.now + minutes) + '.'),
    effect: () => {
      l.at = spot.key
      if (k === 'bus' && cost) l.fare = w.now + 120
    },
  }))
}
export function disabled(w: World, a: Act) {
  const l = player(w)
  if (a.reason) return a.reason
  if ((a.cost || 0) + l.cash < 0) return 'Not enough cash'
  if ((a.energy || 0) + l.energy < 0) return 'Rest first'
  if (a.group!=='road'&&(a.energy || 0) < 0 && l.fullness < 4) return 'Eat first'
  return ''
}
export function sleepingPlace(w:World,id:number){
  const l=w.people[id]
  if(l.hasRoom)return place('room')
  if(id===18&&l.vanAt&&l.vanAt!=='h18'){
    const spot=place(l.vanAt)
    return {...spot,name:'Your van · '+spot.name}
  }
  return home(id)
}
export function base(w: World) {
  return sleepingPlace(w,w.lead)
}
export function atHome(w: World) {
  return same(here(w).xy, base(w).xy)
}
export function atWork(w: World) {
  return same(here(w).xy, work(w.lead).xy)
}
export function upcoming(w: World) {
  return w.plans.filter(
    (m) => !m.done && !m.missed && [m.a, m.b].includes(w.lead),
  )
}
export function cityEvent(w: World) {
  const s = localSpot(here(w))
  return calendar(w).find(
    (e) =>
      e.spot === s?.key &&
      w.now >= e.time &&
      w.now < e.end &&
      !w.flags['event' + e.time],
  )
}
export function cableTrips(w:World):Act[] {
  const from=stopAt(here(w).key)
  if(!from)return []
  return stations.filter(stop=>stop!==from).map(dest=>({
    id:'cable:'+dest.key,group:'cable',
    label:'Cable car to '+dest.name,
    minutes:lineTime(from,dest),cost:-cableFare,
    hint:dest.hood+' · '+(dest.x>from.x?'Eastbound':'Westbound'),
    outcome:place(dest.key).about,
    effect:()=>{
      player(w).at=dest.key
      player(w).marks.cableRides=(player(w).marks.cableRides||0)+1
    },
  }))
}
export function canLetter(w:World){
  return [19,9,17].includes(w.lead)&&!w.flags.event540&&(w.now<840||!!w.flags.deposit)
}
function signOrder(w:World):Act[]{
  const lead=w.lead
  const bea=lead===19,viewer=lead===17
  const other=bea?9:19
  const charge=w.flags.deposit?60:90
  const amount=(price:number)=>bea?price:viewer?0:-price
  const pay=(price:number)=>{
    if(lead!==9)w.people[9].cash-=price
    if(lead!==19)w.people[19].cash+=price
    link(w,9,1,19)
  }
  const jobs:Act[]=[]
  if(!w.flags.deposit&&!viewer)jobs.push({
    id:'letter:deposit',group:'commission',other,
    label:bea?'Ask for a $30 deposit':'Pay Bea $30 up front',minutes:5,cost:amount(30),
    reason:w.people[9].cash<90?'Pilar needs $90 in the till':undefined,
    outcome:'Pilar writes “$60 on delivery” on a paper bag. The ladder can stay out until two. After that she’ll tape up a cardboard F until the paint dries.',
    effect:()=>{
      pay(30)
      w.flags.deposit='30'
      addItem(w.people[19],'Sign order · $60 due')
      note(w,'The first $30','Pilar and Bea settle on $90 for one removable letter. $60 is still due.',lead,-amount(30),other,'grove')
    },
  })
  for(const finish of ['gilded','cream','blue'] as Finish[]){
    const style={gilded:'Gold leaf',cream:'Warm ivory',blue:'Pacific blue'}[finish]
    const outcome=(viewer?'You hold the ladder. ':bea?'You slip the letter onto the two hooks. ':'Bea slips the letter onto two hooks. ')+
      (finish==='gilded'?'A bus goes by and the F lights up gold. Bea saves the offcuts for her niece.':finish==='blue'?'The blue matches the first coat of paint under the old green trim. Pilar brings out a photo from opening day.':'From the crosswalk, you can’t tell which letter is new. That was the whole idea.')+
      ' Pilar pays '+(w.flags.deposit?'the remaining $60.':'$90.')
    jobs.push({
      id:'letter:'+finish,group:'commission',label:style+' lettering',
      minutes:finish==='gilded'?40:30,energy:bea?-8:-3,cost:amount(charge),other,outcome,
      reason:w.people[9].cash<charge?'Pilar needs '+dollars(charge)+' in the till':undefined,
      effect:()=>{
        pay(charge)
        if(viewer)link(w,19,2)
        delete w.flags.deposit
        w.flags.marketLetter=finish
        w.flags.event540=w.flags.grove=outcome
        const kit=w.people[19]
        kit.items=kit.items.filter(i=>i!=='Sign order · $60 due')
        addItem(kit,style+' sample')
        for(const teller of [9,19,17])if(teller!==lead)
          note(w,'Fresh produce',outcome,lead,teller===17?0:teller===9?-charge:charge,teller,'grove')
      },
    })
  }
  return jobs
}
export function opportunities(w: World) {
  const actions: Act[] = [],
    id = w.lead,
    p = person(id),
    l = player(w),
    d = day(w.now)
  const add = (a: Act) => actions.push(a)
  const once = (name: string) => l.marks[name] === d
  const mark = (name: string) => {
    l.marks[name] = d
  }
  for(const [food,title,detail,story] of lunches)add({
    id:'street:'+food,group:'street',label:title,hint:detail,minutes:15,cost:-foodCost[food],energy:7,food:32,outcome:story,
  })
  add({
    id: 'street:coffee',
    group: 'street',
    label: 'Coffee & a roll',
    minutes: 10,
    cost: -4,
    energy: 8,
    food: 19,
    outcome:
      'The roll is still warm. The vendor slides it across the counter in a little white bag.',
  })
  add({
    id: 'street:seat',
    group: 'street',
    label: 'Rest on the bench',
    minutes: 15,
    energy: 10,
    outcome:
      here(w).key === 'h19'
        ? 'A runner stops to tie her shoe. Her dog sets a tennis ball at your feet. For the next fifteen minutes, you have a job.'
        : 'A dog is waiting for its human outside a shop. Every time the door opens, the tail starts up again.',
  })
  const headline = calendar(w).find(
    (e) => e.end > w.now && !w.flags['event' + e.time],
  )
  add({
    id: 'street:paper',
    group: 'street',
    label: 'Read the local paper',
    minutes: 5,
    outcome: headline
      ? 'The neighborhood listings mention “' +
        headline.title +
        '” at ' +
        place(headline.spot).name +
        ' on ' +
        days[day(headline.time) % 7] +
        ' at ' +
        clock(headline.time) +
        '. ' +
        headline.detail
      : 'A photo essay by the local high school follows the morning fog from Ocean Beach to the Mission.',
  })
  const reply = pending(w)
  if (reply)
    reply.answers.forEach((option, index) =>
      add({
        id: 'crossing-' + reply.index + '-' + index,
        group: 'crossing',
        label: option.label,
        minutes: option.minutes,
        cost: -(option.pay || 0),
        outcome: option.text,
        other: reply.from,
        effect: () => {
          reply.resolved = true
          reply.choice = index
          reply.answeredAt = w.now
          if(reply.object==='mascot'&&w.mascot){
            w.mascot.choice=index
            w.mascot.start=day(w.now)
          }
          const recipient = w.people[reply.from]
          if (option.give) addItem(recipient, option.give)
          if(option.send){
            w.texts.push({from:w.lead,to:reply.from,index:w.step,time:w.now,body:option.send})
          }
          if(reply.frame!==undefined){
            w.texts.push({from:w.lead,to:reply.from,index:w.step,time:w.now,
              body:index===0?'Will you read this first? “My sister, who took the long way home so I could ride.”':'Howard, let’s keep this one between us. Two copies, please.'})
          }
          if (option.item) addItem(l, option.item)
          if (option.pay && reply.from === 2) recipient.cash += option.pay
          link(w, reply.from, option.bond)
          note(
            w,
            reply.title,
            option.text,
            w.lead,
            reply.from === 2 ? option.pay || 0 : 0,
            reply.from,
          )
        },
      }),
    )
  const story = availableStory(w)
  if (story)
    story.options.forEach((c, i) =>
      add({
        group: 'story',
        id: 'story' + l.progress + '-' + i,
        label: c.label,
        outcome: c.result,
        minutes: c.minutes,
        cost: c.cash,
        other: story.other,
        energy: c.energy,
        effect: () => {
          if(l.progress===1&&(id===10||id===28))w.flags.elbows=i===0?'yes':'no'
          l.progress++
          l.marks.nextStory = l.progress === 2 ? Math.max(6, d + 1) : d + 1
          if (c.item) addItem(l, c.item)
          link(w, story.other, c.bond ?? 1)
        },
      }),
    )
  actions.push(...saturdayActions(w),...answerPrint(w))
  const event = cityEvent(w)
  if (event&&!(event.spot==='grove'&&w.flags.deposit)) {
    const stored = 'event' + event.time
    const friend = event.ids.find((n) => n !== id)!
    const scene = (label: string, result: string, other: number, cost = 0) => {
      if (other === id) other = friend
      add({
        group: 'event',
        id: stored + '-' + other + '-' + label,
        label,
        minutes: 40,
        other,
        cost,
        outcome: result,
        effect: () => {
          if (event.spot === 'grove' && cost !== 0) {
            const recipient = id === 19 ? 9 : 19
            w.people[recipient].cash -= cost
          }
          if(event.spot==='grove')w.flags.marketLetter=result.includes('hooks')?'gilded':'class'
          if(event.spot==='hall'&&w.wedding)bookVenue(w,w.wedding,result.includes('courtyard')?'yard':'share')
          w.flags[event.spot] = result
          w.flags[stored] = result
          link(w, other, 2)
          addItem(l, event.title)
          for (const n of event.ids)
            if (n !== id) note(w, event.title, result, id, 0, n, event.spot)
        },
      })
    }
    if (event.spot === 'grove') {
      if (w.people[9].cash >= 90)
        scene(
          id === 19
            ? 'Paint a removable F'
            : id === 9
              ? 'Commission Bea'
              : 'Help hang a new sign',
          'The painted F hangs from two little hooks. Bea tucks the leftover gold leaf into an envelope for her niece.',
          19,
          id === 19 ? 90 : id === 9 ? -90 : 0,
        )
      scene(
        id === 17 ? 'Film the lettering lesson' : 'Teach a lettering class',
        'There are tiny gold letters in windows all over Haight. Rina gives Bea the credit and the grocer saves a shelf for her brushes.',
        17,
      )
    } else if (event.spot === 'mina') {
      for(const choice of dinnerOptions(id,l.items)){
        const {name,to,label,minutes,text,title,question,answers}=choice
        add({
          group:'event',id:'supper:'+name,label,minutes,other:to,outcome:text,
          effect:()=>{
            w.flags.supperGuest=String(id)
            w.flags.dinner=name
            w.flags.mina=w.flags[stored]=text
            link(w,to,2)
            addItem(l,event.title)
            w.crossings.push({from:id,to,index:w.step,time:w.now,title,text:question,answers,place:event.spot})
            for(const n of event.ids)if(n!==id)note(w,event.title,text,id,0,n,event.spot)
          }
        })
      }
      scene(
        id === 2
          ? 'Show Grace a real booking'
          : id === 3
            ? 'Invite Imani to sit'
            : 'Make room for Imani',
        'The pitch takes seven minutes. Grace asks to meet the people who actually use the software. There’s time left for dumplings.',
        id === 2 ? 3 : 2,
      )
      scene(
        id === 13
          ? 'Sneak in through the kitchen'
          : 'Keep a table for the regulars',
        'The tiles come out. Kit spends the whole evening with his mother. The founders agree to talk on Friday instead.',
        26,
      )
    } else if (event.spot === 'hall') {
      scene(
        id === 25
          ? 'Ask Cora to share the hall'
          : id === 28
            ? 'Offer the stage after the show'
            : 'Get the dancers and couple talking',
        'Nobody cancels. The dancers take the first set, the wedding takes the second and the guests move the chairs between songs.',
        28,
      )
      scene(
        'Take dinner to the courtyard',
        'Luz strings lights between two trees. Ray unloads the trays just in time to make soundcheck. People dance in their coats.',
        23,
      )
    } else {
      scene(
        'Ask someone to dance',
        'A first dance, three missed steps and a new name in your phone. Next Sunday you’ll have a partner.',
        22,
      )
      scene(
        'Stay for noodles',
        'The regulars squeeze you onto the bench. Somebody has a room opening up in the Richmond.',
        26,
        -9,
      )
    }
  }
  for (const m of upcoming(w)) {
    if (
      w.now >= m.start &&
      w.now < m.start + 90 &&
      same(here(w).xy, place(m.at).xy)
    ) {
      const o = m.a === id ? m.b : m.a
      add({
        group: 'event',
        id: 'meet' + m.start,
        label: 'Meet ' + person(o).name,
        other: o,
        energy: 10,
        minutes: 45,
        outcome:
          person(o).name +
          ' puts the phone away. “I’ve been meaning to ask. How’s it going with that plan of yours?” It’s good to have someone remember.',
        effect: () => {
          m.done = true
          link(w, o, 3)
          l.marks.lead = d + 3
        },
      })
    }
  }
  const site = localSpot(here(w))
  actions.push(...potteryActions(w,site?.key==='workshop'))
  if(site?.key==='mission'||site?.key==='hall')actions.push(...inThePlaza(w,site.key,other=>link(w,other,1)))
  if(site?.key==='grove'&&canLetter(w))actions.push(...signOrder(w))
  const invitation = invitationsFor(w).find((inv) => inv.key === site?.key)
  if (invitation)
    actions.push(
      ...inviteActions(w, invitation, () => link(w, invitation.host, 2)),
    )
  const nextHere = [
    ...upcoming(w).map((m) => ({
      time: m.start,
      spot: m.at,
      title: 'your meetup',
    })),
    ...calendar(w),
    { time: d * 1440 + p.shift[0] * 60, spot: 'w' + id, title: 'your shift' },
  ]
    .filter(
      (a) =>
        a.time > w.now &&
        a.time - w.now < 720 &&
        same(here(w).xy, place(a.spot).xy),
    )
    .sort((a, b) => a.time - b.time)[0]
  if (nextHere)
    add({
      group: 'here',
      id: 'until',
      label: 'Wait for ' + nextHere.title,
      minutes: nextHere.time - w.now,
      hint: 'Until ' + clock(nextHere.time),
      energy: 8,
      outcome:
        'It’s ' + clock(nextHere.time) + '. Time for ' + nextHere.title + '.',
    })
  if(!once('yard'))add({
    group:site?.key==='yard'?'here':'street',id:site?.key==='yard'?'localyard':'street:claw',
    label:'Try the claw machine',minutes:20,energy:5,cost:-1,hint:'Penny Palace',
    outcome:'The left prong comes down a little late. A kid behind you tells you to aim right next time.',
    effect(){mark('yard');l.visits.yard=(l.visits.yard||0)+1}
  })
  if(site?.key==='field'&&w.lead!==1&&!once('lastRace'))add({
    id:'field-race',group:'here',label:'Throw the tennis ball',minutes:35,energy:7,
    outcome:'Two terriers come panting back for a second round. A woman in a Giants cap pockets the ball.',
    effect:()=>mark('lastRace')
  })
  if (site && site.key!=='yard'&&!once(site.key)) {
    const n = l.visits[site.key] || 0
    add({
      group: 'here',
      id: 'local' + site.key,
      label: site.thing[0],
      minutes: 35,
      outcome: site.thing[n ? 2 : 1],
      energy: 7,
      food: site.art === 2 || site.art === 1 ? 15 : 0,
      effect: () => {
        mark(site.key)
        l.visits[site.key] = n + 1
        const o = site.locals.find(
          (x) => x !== id && company(w).some((p) => p.id === x),
        )
        if (o) link(w, o, 1)
      },
    })
  }
  if (atHome(w)) {
    const rough = [18, 19, 21].includes(id) && !l.hasRoom
    if (!once('breakfast'))
      add({
        group: 'here',
        id: 'breakfast',
        label: rough ? 'Pick up hot breakfast' : 'Make breakfast',
        cost: rough ? -4 : -2,
        minutes: 20,
        food: 50,
        energy: 9,
        outcome: rough
          ? 'A paper cup warms both hands. You find a patch of sun to sit in.'
          : 'The edges of the egg go crisp. You eat it over the sink while the coffee cools.',
        effect: () => mark('breakfast'),
      })
    if(!rough&&!once('breakfast')) {
      const finishes=[
        ['sunny','Sunny side up','You mop up the runny yolk with the last piece of toast.'],
        ['easy','Over easy','You catch the egg in the middle of the pan. Crisp edges, a soft yolk and just enough toast.'],
        ['golden','Over hard','You cut the egg in two, wrap it in toast and eat at the window.']
      ]
      for(const [kind,title,result] of finishes){
        add({
          group:'kitchen',id:'egg:'+kind,label:title,minutes:20,cost:-2,
          energy:kind==='easy'?13:9,food:50,
          outcome:result+(kind==='easy'?' The timing came back to you.':''),
          effect:()=>{mark('breakfast');l.marks.eggs=(l.marks.eggs||0)+1;if(kind==='easy')l.marks.easy=(l.marks.easy||0)+1}
        })
      }
    }
    if(!rough||id===21) {
      const playing=l.marks.playing>w.now
      add(playing?{
        group:'here',id:'silence',label:'Lift the needle',minutes:1,
        outcome:'The last note hangs in the room. The needle goes back in its cradle.',
        effect:()=>{l.marks.playing=0},
      }:{
        group:'here',id:'needle',label:'Put on Sunday, Side A',minutes:1,
        outcome:l.marks.record===undefined?'You lower the needle into the groove. Bass first, then the horn.':'This time you catch the bass pickup.',
        effect:()=>{l.marks.playing=w.now+32;mark('record')}
      })
    }
    if(id===2&&!once('apron')){
      const lint=once('cat')
      add({
        group:'here',id:lint?'laundry':'apron',
        label:lint?'Wash and pack the apron':'Pack your clean apron',
        minutes:lint?23:2,
        outcome:lint?'With the last of the cat hair out, you roll the navy apron into your bag.':'You take the clean apron off the hook before the cat can get to it. Ready for Mina’s.',
        effect:()=>mark('apron')
      })
    }
    if (!once('practice'))
      add({
        group: 'here',
        id: 'practice',
        label:
          id === 2
            ? 'Rehearse your pitch'
            : id === 19
              ? 'Sketch new lettering'
              : 'Practice · ' + p.skills[0],
        minutes: 40,
        energy: -5,
        outcome:
          l.practice % 3 === 2
            ? 'The hard part finally clicks. You can charge more for your next shift.'
            : 'One quiet stretch to get better at ' +
              p.skills[0].toLowerCase() +
              '. Your notes are there for tomorrow.',
        effect: () => {
          mark('practice')
          l.practice++
        },
      })
    if (id === 2 && !once('cat'))
      add({
        group: 'here',
        id: 'cat',
        label: 'Feed the cat',
        minutes: 5,
        energy: 4,
        outcome:once('apron')?'He sniffs the empty hook, then settles for the warm spot beside the window.':'He waits until you turn away, then curls up on the only clean apron. It needs a wash before your shift.',
        effect: () => mark('cat'),
      })
    if (l.debt > 0 && l.cash > 0) {
      const pay = Math.min(l.cash, l.debt)
      add({
        group: 'here',
        id: 'debt',
        label: 'Catch up on rent',
        cost: -pay,
        minutes: 5,
        outcome: 'You file the rent receipt.',
        effect: () => {
          l.debt -= pay
        },
      })
    }
    if (rough && friends(w).some((o) => bond(w, o.id) >= 5))
      add({
        group: 'here',
        id: 'room',
        label: 'Take the room in the Richmond',
        cost: -350,
        minutes: 120,
        hint: '$1,050 monthly · $350 deposit',
        outcome:
          'You get the key and a shelf in the fridge. You can leave your belongings at home tonight.',
        effect: () => {
          l.hasRoom = true
          addItem(l, 'Room key')
          l.at = 'room'
        },
      })
  }
  const obj = objects[id]
  if (!once('item'))
    add({
      group: 'bag',
      id: 'item',
      label: obj[0],
      minutes: 15,
      energy: 4,
      outcome: obj[l.marks.item === undefined ? 1 : 2],
      effect: () => {
        mark('item')
        addItem(l, obj[3])
      },
    })
  if (!once('routine') && !(id===6&&drying(w)))
    add({
      group: 'personal',
      id: 'routine',
      label: p.routine[0],
      minutes: 55,
      energy: 13,
      outcome: p.routine[l.marks.routine === undefined ? 1 : 2],
      effect: () => mark('routine'),
    })
  if (atWork(w)) {
    const [hour, len] = p.shift
    const start = hour * 60
    const wait = (start - tod(w.now) + 1440) % 1440
    const late = (tod(w.now) - start + 1440) % 1440
    const active = late < len * 60
    const remaining = active ? len * 60 - late : len * 60
    const first = active ? 0 : wait
    const shiftDay = day(w.now + (active ? -late : wait))
    const when = active ? 'On shift' : 'Start ' + clock(start)
    const borrow=id===2&&once('cat')&&!once('apron')&&shiftDay===d
    const earn = Math.round(
      p.income * (1 + Math.min(0.4, Math.floor(l.practice / 3) * 0.05)),
    )
    if (l.marks.work !== shiftDay && !(id===18&&shiftDay===5&&w.wedding?.reply==='lift'))
      for (const i of [0, 1]) {
        const hours = i === 0 ? remaining : Math.min(120, remaining)
        const income = Math.round((earn * hours) / (len * 60))
        add({
          group: 'here',
          id: 'job' + i,
          label: p.tasks[i],
          minutes: first + hours + (borrow?15:0),
          cost: income,
          energy: -Math.ceil(hours / 18),
          hint:
            when +
            ' · ' +
            (i ? 'Short shift' : 'Finish shift') +
            (first ? ' incl. wait' : '')+(borrow?' · 15 min to borrow an apron':''),
          reason: first > 240 ? 'Opens at ' + clock(start) : undefined,
          outcome:
            (borrow?'The apron at home is covered in cat hair. You spend fifteen minutes finding a spare. ':'')+
            p.workplace +
            ' · ' +
            p.tasks[i] +
            '. ' +
            (income
              ? 'You bring home ' + dollars(income) + '.'
              : 'Your family has the afternoon covered.') +
            ' ' +
            (i
              ? 'You save some time for yourself.'
              : 'You leave everything ready for the next person.'),
          effect: () => {
            if(borrow)mark('apron')
            l.marks.work = shiftDay
            l.practice += i ? 0 : 1
          },
        })
      }
  }
  if (!once('odd'))
    add({
      group: 'personal',
      id: 'odd',
      label: 'Pick up a neighborhood errand',
      minutes: 75,
      energy: -10,
      cost: 26,
      outcome: [
        'Three grocery bags up four flights of stairs. The woman at the top tips you with a bag of lemons.',
        'You deliver a stack of freshly printed menus before lunch. They spell your name right this time.',
        'You walk two enormous dogs who insist on stopping at every driveway.',
      ][d % 3],
      effect: () => mark('odd'),
    })
  if ((l.marks.lead ?? -1) >= d && !once('lead'))
    add({
      group: 'personal',
      id: 'lead',
      label: 'Follow up on a referral',
      minutes: 95,
      energy: -12,
      cost: 75,
      outcome:
        'They know who sent you. A quick afternoon job turns into an open invitation to come back.',
      effect: () => {
        mark('lead')
        delete l.marks.lead
      },
    })
  add({
    group: 'care',
    id: 'eat',
    label: 'Grab a bite',
    minutes: 20,
    food: 55,
    cost: -9,
    energy: 8,
    outcome: 'A warm sandwich and ten quiet minutes watching the street.',
  })
  if (l.cash < 9 || l.fullness < 20)
    add({
      group: 'care',
      id: 'meal',
      label: 'Share a community meal',
      minutes: 45,
      food: 45,
      energy: 5,
      outcome:
        'You pull up a folding chair. There’s a little extra soup to take with you.',
    })
  add({
    group: 'care',
    id: 'rest',
    label: 'Take a breather',
    minutes: 40,
    energy: 26,
    outcome: 'You sit down and let the city get on with it for a while.',
  })
  add({
    group: 'care',
    id: 'hour',
    label: 'Wait an hour',
    minutes: 60,
    energy: 4,
    outcome: 'The light shifts. A different crowd goes by.',
  })
  if (atHome(w)) {
    const wake =
      tod(w.now) >= 1320
        ? 1440 + 450 - tod(w.now)
        : tod(w.now) < 330
          ? 450 - tod(w.now)
          : 1440 + 450 - tod(w.now)
    add({
      group: 'care',
      id: 'sleep',
      label: wake > 900 ? 'End the day early' : 'Sleep until 7:30 am',
      minutes: wake,
      energy: 175,
      food: 35,
      outcome:
        'You wake up to ' +
        days[day(w.now + wake) % 7] +
        ' morning. There are footsteps outside.',
    })
    if (tod(w.now) < 720 || tod(w.now) > 1410)
      add({
        group: 'care',
        id: 'eight',
        label: 'Sleep eight hours',
        minutes: 480,
        energy: 110,
        outcome: 'Eight hours later, the city sounds completely different.',
      })
  }
  return actions
}
export function conversation(w: World, other: number): Act[] {
  const out: Act[] = [],
    id = w.lead,
    l = player(w),
    d = day(w.now)
  const o = person(other)
  if (other === id) return out
  const present = company(w).some((p) => p.id === other)
  const known = key(other, id) in w.bonds
  const score = bond(w, other)
  const waiting = w.texts.find(
    (t) => t.from === other && t.to === id && t.due !== undefined,
  )
  if (waiting) {
    for (const yes of [true, false])
      out.push({
        group: 'phone',
        id: 'answer:' + other + ':' + Number(yes),
        other,
        label: yes
          ? waiting.kind === 'meet'
            ? 'Count me in'
            : waiting.kind === 'help'
              ? 'Share a lead'
              : 'Make time to talk'
          : 'Maybe another day',
        minutes: 5,
        outcome: yes
          ? 'You make time to reply.'
          : 'You let them know before they make plans.',
        effect: () => answer(w, waiting, yes),
        reason:
          yes &&
          waiting.kind === 'meet' &&
          upcoming(w).some(
            (m) => m.start === (day(waiting.time) + 1) * 1440 + 720,
          )
            ? 'You have plans'
            : undefined,
      })
  }
  if (present && l.marks['talk' + other] !== d)
    out.push({
      group: 'visit',
      id: 'talk:' + other,
      other,
      label: known ? 'Spend time together' : 'Introduce yourself',
      minutes: 30,
      energy: 5,
      outcome: known
        ? o.name +
          ' tells you what’s on their mind. “I’m trying to ' +
          o.desire[0].toLowerCase() +
          o.desire.slice(1) +
          '. How about you?”'
        : 'You get talking about ' +
          o.skills[0].toLowerCase() +
          '. ' +
          o.name +
          ' adds their number to your phone.',
      effect: () => {
        l.marks['talk' + other] = d
        link(w, other, 2)
      },
    })
  if (
    !known ||
    waiting ||
    w.texts.some((t) => t.from === id && t.to === other && t.due !== undefined)
  )
    return out
  const spot = meetPlace(other)
  const send = (
    kind: 'news' | 'meet' | 'help',
    label: string,
    body: string,
    reason?: string,
  ) => {
    const mark = kind + other
    out.push({
      group: 'phone',
      id: 'msg:' + other + ':' + kind,
      other,
      label,
      minutes: 5,
      reason:
        reason || (l.marks[mark] === d ? 'Already sent today' : undefined),
      hint: kind === 'meet' ? 'Tomorrow · noon' : undefined,
      outcome:
        'Sent to ' +
        o.name +
        '. ' +
        (shift(other, w.now)
          ? 'They’re working. Give them a little time.'
          : 'Check your phone again in a little while.'),
      effect: () => {
        l.marks[mark] = d
        w.texts.push({
          from: id,
          to: other,
          time: w.now,
          body,
          kind,
          due: w.now + (shift(other, w.now) ? 80 : 25),
          spot: spot.key,
          index: w.step,
        })
      },
    })
  }
  send(
    'news',
    'Check in',
    'How’s your day going? I’ve been thinking about you.',
  )
  send(
    'meet',
    'Invite to ' + spot.name,
    'How about ' + spot.name + ' tomorrow at noon?',
    upcoming(w).some((m) => day(m.start) === d + 1)
      ? 'Already booked'
      : undefined,
  )
  send(
    'help',
    'Ask for an introduction',
    'Could you put me in touch with someone looking for help?',
    score < 3 ? 'Get closer first' : undefined,
  )
  return out
}
export function playAlongAct(w:World,count:number):Act{
  const first=opportunities(w).find(a=>a.id==='localmission')
  if(!Number.isInteger(count)||count<0||count>12||!first)throw Error('That set has finished.')
  const signed=count>=10,l=player(w)
  return {...first,id:'waltz:'+count,label:'Last Dance at the rehearsal room',outcome:signed?
      'A second chorus and half a dozen feet stamping the floor. The drummer signs your copy of the music. “Show them this on Saturday. The band can always use another pair of hands.”':
      count>0?'By the last bar you can hear it coming. One, two, three. The pianist slips you the music on your way out.':
      'The woman on the bench leaves half the seat free. The pianist hands you the music as you leave.',
    effect:()=>{
      first.effect?.()
      if(!l.items.includes(songbook))l.items.push(songbook)
      if(signed&&l.marks.encore===undefined){l.marks.encore=w.now;l.practice++}
    }
  }
}
export function tapeAct(w:World,clip:string,share=false):Act{
  const {instrument,notes}=readTake(clip)
  const l=player(w),id=w.lead,spot=localSpot(here(w))?.key
  const available=instrument==='bass' ?
    id===25&&atHome(w)||['hall','mission','jazz','night'].includes(spot||'')||['w15','w13'].includes(here(w).key):
    instrument==='drums' ?
    id===18&&atHome(w)&&!l.hasRoom||spot==='mission'||here(w).key==='w15':
    atHome(w)&&[15,24,6,28].includes(id)||['hotel','mission','jazz','night','hall'].includes(spot||'')||['w15','w13'].includes(here(w).key)
  const other=share?memoFriend(id):0
  if(!available||share&&!other)throw Error('No recording here.')
  const label=instrument==='keys'?'Piano sketch':instrument==='bass'?'Bass line':'Drum break'
  const partner=other?person(other).name:''
  const today=day(w.now),first=l.marks.music!==today
  const sent=l.marks.lastDemo===today
  const before=w.texts.findLast(m=>m.to===id&&m.from===other&&m.clip)
  return {
    group:'studio',id:'record:'+clip+':'+Number(share),label:share?'Send your take to '+partner:'Save your take',
    hint:notes.length+' notes · '+label,minutes:share?15:10,other:other||undefined,energy:first?5:0,
    reason:share&&sent?'You already sent a take today':undefined,
    outcome:share?
      before?'You answer '+partner+' with a take of your own. Both parts are in your messages.':
      'You send '+partner+' a recording. The last beat hangs in the air while you wait.':
      'You keep the take. Come back to an instrument to listen to it again.',
    effect:()=>{
      w.flags['take'+id]=clip
      if(first){l.practice++;l.marks.music=today}
      if(share){
        l.marks.lastDemo=today
        link(w,other,1)
        w.texts.push({from:id,to:other,index:w.step,time:w.now,clip,body:before?'Try yours against this. Can we play it together?':id===25?'Cora, I finally took the bass out of its case. Does the hall still have an amp?':id===28?'I’ve got the hall until six. Can you put a bass line under this?':id===18?'Still tapping this out on the old snare. Where would you come in?':'Is this how you remember the chorus? I can’t find the last note.'})
      }
    }
  }
}
function saveStill(w:World,frame:number){
  w.flags.geary=String(frame)
  w.texts.push({from:20,to:26,index:w.step,time:w.now,print:frame,body:exposure(frame).body})
}
export function filmAct(w:World,frame:number):Act{
  const image=exposure(frame)
  if(w.lead!==20||!atHome(w)||player(w).progress!==0)throw Error('Howard has already put this reel away.')
  const send=opportunities(w).find(a=>a.id==='story0-0')
  if(!send)throw Error('The reel is unavailable.')
  return {
    ...send,id:'print:'+frame,label:'Send June frame '+frameNumber(frame),outcome:image.reply,
    effect:()=>{
      send.effect?.()
      if(frame<8){
        const items=player(w).items
        const i=items.indexOf('Motorcycle still')
        if(i!==-1)items[i]='Doorstep still'
      }
      saveStill(w,frame)
    }
  }
}
export function loafAct(w:World,code:string,show:boolean):Act{
  const dough=opportunities(w).find(a=>a.id==='localbread')
  if(!dough)throw Error('There’s no dough to shape here.')
  const loaf=decodeBake(code)
  const finish=shades[loaf.heat]+' crust'
  return {...dough,id:'bake:'+code+':'+Number(show),
    label:show?'Put your loaf in the window':'Take the loaf home',
    outcome:finish+'. '+(show?'You sign a paper label. For the next day, people coming up Innes can see your work through the glass.':
      'You listen to it crackle on the counter. Someone wraps it in brown paper with a little bag of salt.'),
    effect:()=>{
      dough.effect?.()
      const l=player(w)
      const category=show?'label':'loaf'
      w.flags[category+w.lead]=code
      l.marks[category]=w.now+dough.minutes
      if(show)w.flags.breadWindow=code+':'+w.lead+':'+l.marks[category]
      addItem(l,show?windowCard:takeHome)
    }
  }
}
export function latteAct(w:World,code:string):Act{
  const l=player(w)
  if(localSpot(here(w))?.key!=='cafe'||l.marks.latte===day(w.now))throw Error('The coffee is already poured.')
  pourFrom(code)
  return {
    id:'latte:'+code,label:'A latte and a window seat',minutes:10,cost:-5,food:9,energy:6,group:'here',
    outcome:'You turn the handle toward the window to catch the light. The barista stamps the design on your loyalty card.',
    effect(){
      w.flags['latte'+w.lead]=code
      l.marks.latte=day(w.now)
      l.marks.cups=(l.marks.cups||0)+1
      addItem(l,milkSlip)
    }
  }
}
export function potteryPass(w:World){
  return opportunities(w).find(a=>a.id===(w.lead===6?'routine':'studio-class'))
}

export function fieldPass(w:World){
  return localSpot(here(w))?.key==='field'?
    opportunities(w).find(a=>a.id===(w.lead===1?'routine':'field-race')):undefined
}
export function arcadePass(w:World,routine=false){
  return opportunities(w).find(a=>routine?a.id==='routine'&&w.lead===17:a.id==='localyard'||a.id==='street:claw')
}
export function bookAct(w:World,slot:number,guess:number,slip:number,write:boolean){
  return reading(w,opportunities(w).find(a=>a.id==='localcafe'),slot,guess,slip,write)
}
export function fruitAct(w:World,bag:string,send:boolean):Act{
  const sort=opportunities(w).find(a=>a.id==='localgrove')
  if(!sort||!checkPan(day(w.now),bag))throw Error('Check the fruit and the scale again.')
  const address=person(bakeryContact(w.lead)),date=day(w.now)
  const already=hasFruit(w,date)
  if(send&&already)throw Error('The bakery has enough peaches.')
  const goal=crop(date).goal
  return {
    ...sort,id:'fruit:'+bag+':'+Number(send),other:send?address.id:undefined,
    label:send?'Save the peaches for '+address.name:'Take home the soft peaches',
    outcome:send?'The peaches go back to Early Bird with the empty bread trays. You write “For '+address.name+'” in the space where Pilar usually puts the price.':
      'The bag is exactly '+goal+' ounces. You bite into the softest peach over the sink. The other two are for later.',
    effect:()=>{
      sort.effect?.()
      const l=player(w)
      if(!send){addItem(l,'Two ripe peaches');return}
      const text='I packed three for you. Use them today. The smallest one has a thumbprint in it.'
      link(w,address.id,1)
      w.texts.push({from:w.lead,to:address.id,index:w.step,time:w.now,body:text})
      w.crossings.push({
        from:w.lead,to:address.id,index:w.step,time:w.now,place:'bread',object:'peaches',
        title:'A bag from Haight Street',
        text:person(w.lead).name+' sent over three soft peaches. The oven is still hot. You could make a tray of tarts or cook them down for the morning crew.',
        answers:[
          {label:'Put the tarts in the window',minutes:35,bond:2,item:'Peach tart recipe',give:'Bakery window photo',
           text:'You write the grower’s name and '+person(w.lead).name+'’s on a card. The first person through the door wants the card, too.',
           send:'You’re in the window at Early Bird. I owe you a tart.'},
          {label:'Make jam for the early shift',minutes:30,bond:1,item:'Early shift jam',give:'A jar from Early Bird',
           text:'The bread crew keep a spoon in the jar. You put a smaller one aside to go back to Haight with the bread.',
           send:'Cinnamon or ginger next time? I put your jar in with the bread.'}
        ]
      })
    }
  }
}

export function cardAct(w:World,code:string,to=0,note=0):Act{
  const visit=opportunities(w).find(a=>a.id==='localferry')
  const other=friends(w).find(p=>p.id===to)
  if(!visit||to!==0&&!other||!Number.isInteger(note)||!inscriptions[note]||!to&&note!==0)
    throw Error('This postcard is unavailable.')
  unpackCard(code)
  const date=day(w.now)
  return {
    ...visit,id:['card',code,to,note].join(':'),other:other?.id,
    label:other?'Send a watercolor to '+other.name:'Keep the watercolor',
    outcome:other?'You send '+other.name+' a picture. “'+inscriptions[note]+'”':
      'A cool breeze lifts the corners. You wait for the paper to dry, then slip it into your bag.',
    effect:()=>{
      visit.effect?.()
      const l=player(w)
      addItem(l,'Ferry Building watercolor')
      w.flags['card'+w.lead]=code
      l.marks.postcard=date
      if(other)w.texts.push({from:w.lead,to:other.id,index:w.step,time:w.now,body:inscriptions[note],card:code})
    }
  }
}
export function coveAct(w:World,waved:boolean,seal:boolean):Act{
  const look=opportunities(w).find(a=>a.id==='localpier')
  if(!look)throw Error('The binoculars are back in the bag.')
  const before=player(w).marks.wave!==undefined
  return {
    ...look,id:'cove:'+(waved?'wave':'watch')+':'+Number(seal),
    label:waved?'Wave across the cove':'Watch the cove',
    outcome:(waved?before?'The swimmer in the red cap spots you again. You exchange a wave across the cove.':
      'You wave at the swimmer in the red cap. They turn around to see who you mean, then wave back with their whole arm.':
      'You hand back the binoculars. A swimmer counts out the last lap on cold fingers.')+
      (seal?' On the float, a seal lifts its chin for a better look at you.':''),
    effect:()=>{
      look.effect?.()
      if(waved)player(w).marks.wave=day(w.now)
      if(seal)player(w).marks.seal=day(w.now)
    }
  }
}
export function kiteAct(w:World,high:boolean):Act{
  const flight=opportunities(w).find(a=>a.id==='localshore')
  if(!flight)throw Error('No kite here today.')
  const before=player(w).marks.kite!==undefined
  return {
    ...flight,id:'kite:'+(high?'high':'short'),
    label:high?'Catch the wind over Ocean Beach':'Give the kite back',
    outcome:high?(before?'The owner tips the reel over. Your initials have nearly worn away. You take the pencil and trace them a second time.':
      'The red kite hangs so still that a gull tries to land on it. The owner hands you a pencil. “Put your initials on the reel. Everybody does.”'):
      'You wind the string back on. The stranger you borrowed it from shakes the sand out of the tail and offers you a turn next time.',
    effect:()=>{
      flight.effect?.()
      if(high){player(w).marks.kite=day(w.now);addItem(player(w),'Initials on a kite reel')}
    }
  }
}
export function tileAct(w:World,index:number,draw:number):Act{
  const play=opportunities(w).find(a=>a.id==='localmina')
  const today=day(w.now)
  if(!play||!exchange(lesson(w.lead,today),index,draw))throw Error('Incomplete mahjong hand.')
  return {
    ...play,id:'tiles:'+index+':'+draw,label:'Complete the hand at table eight',
    outcome:w.lead===26?'You tap the final tile on the felt. Kit remembers that sound from his first lesson.':
      player(w).marks.mahjong===undefined?'Four sets and a pair. Mina’s mother writes your name inside the lid of the tile box. There’s an open seat for you next Thursday.':
      'You turn the last tile over. Someone has already brought out your usual tea.',
    effect:()=>{
      play.effect?.()
      const l=player(w)
      l.marks.mahjong=today
      addItem(l,'Table eight · scorecard')
      if(w.lead!==26&&company(w).some(p=>p.id===26))link(w,26,1)
    }
  }
}
export function serviceStart(w:World,job:Act){
  const [hour,len]=person(w.lead).shift
  const late=(tod(w.now)-hour*60+1440)%1440
  const actual=late<len*60?60*len-late:60*len
  return w.now+job.minutes-(restaurantShift(w.lead)==='job1'?Math.min(120,actual):actual)
}
export function duringDinner(w:World,job:Act){
  return !w.flags['event'+dinnerHour]&&serviceStart(w,job)<dinnerEnd&&w.now+job.minutes>dinnerHour
}
export function lastOrder(w:World,job:Act){
  if(duringDinner(w,job))return Math.min(dinnerEnd-1,w.now+job.minutes-1,Math.max(dinnerHour+45,serviceStart(w,job)+30))
  return serviceStart(w,job)+Math.floor((w.now+job.minutes-serviceStart(w,job))*.883)
}
export function restaurantShift(id:number){
  return id===2?'job0':id===7?'job1':''
}
export function serviceAct(w:World,choice:string):Act {
  const slot=restaurantShift(w.lead)
  const shift=slot&&opportunities(w).find(a=>a.id===slot)
  if(!shift||localSpot(here(w))?.key!=='mina')throw Error('No dinner shift here.')
  const party=duringDinner(w,shift),pitch=choice==='pitch'
  if(party?choice!=='regulars'&&!pitch:choice!=='serve')throw Error('This order is for a different night.')
  const imani=w.lead===2
  const guest=pitch?3:26
  const noteText=party?pitch?
    imani?'“You booked this table with my software.” Grace looks at your apron, then at the receipt. She asks for a copy with your name on it.':
      'You put two chairs at the head of Grace’s table. Imani borrows your pen and draws a seating plan on the receipt.':
    imani?'You slip Grace a card and finish serving the regulars. At closing time June shows you what she wrote on the back. “Founder. Ask her tomorrow.”':
      'You hang the curtain. By the time the founders finish dinner, Kit has lost three hands to June’s date at table eight.':
    imani?'You set the last basket down at table two. The man with the crossword saves you his last dumpling.':
      'You slip the last order under the clip. The cook has put a second bowl of noodles under the lamp for you.'
  return {
    ...shift,id:'plates:'+choice,other:party?guest:undefined,
    outcome:noteText+' '+(shift.cost?'You take home '+dollars(shift.cost)+'.':''),
    effect:()=>{
      shift.effect?.()
      const l=player(w)
      l.marks.orders=(l.marks.orders??0)+3
      if(party){
        w.flags['event'+dinnerHour]=w.flags.mina=noteText
        const other=guest
        const supper=lastOrder(w,shift)
        link(w,other,2)
        w.flags.dinner=choice
        w.flags.supperGuest=String(w.lead)
        addItem(l,'A table for twelve')
        w.texts.push({from:w.lead,to:other,body:pitch?
          imani?'That was me at table two. Can I show you the booking program tomorrow?':'I found a window table for Imani. Please make sure she gets to speak before you leave.':
          imani?'June, will you keep a seat for me at eight when I get off?':'The tiles can stay out. Bring your date in through the kitchen.',
          time:supper,index:w.step})
        addItem(l,pitch?'Table two receipt':'Key to the tile cabinet')
        const guests=festivals.find(e=>e.spot==='mina')!.ids
        for(const id of guests)if(id!==w.lead)note(w,'Thursday at Mina’s',noteText,w.lead,0,id,'mina',supper)
      }
    }
  }
}
// These actions replay from the journal even after a later city reset.
// The interaction layer offers them only for the affected address.
export function relief(w:World):Act[]{
  const options:Act[]=[],l=player(w)
  if(atHome(w)){
    const wake=450+(tod(w.now)>=450?1440:0)-tod(w.now)
    options.push({id:'relief:bed',group:'relief',label:'Take a bed at the shelter',
      minutes:wake,food:28,energy:112,hint:'No charge · Breakfast at 7:30 am',
      outcome:'A volunteer finds a cot by the radiator. You wake to paper cups of coffee and a call for people to help fold the blankets.'})
  }
  if(atWork(w)){
    const date=day(w.now)
    options.push({id:'relief:dispatch',group:'relief',label:'Help at the relief tent',minutes:180,
      hint:'Pack food boxes · $54 for three hours',cost:54,energy:-14,food:8,
      reason:l.marks.relief===date?'You’ve covered today’s relief shift.':undefined,
      outcome:'You move boxes down the line until the last van leaves. The coordinator signs your pay slip and passes you a sandwich.',
      effect:()=>{l.marks.relief=date}})
  }
  return options
}
function inspectStreet(w:World,key:string):Act{
  if(w.step||!/^street~-?\d{1,7}~-?\d{1,7}$/.test(key))throw Error('Invalid starting street')
  const to=place(key)
  return {id:'visit:'+key,group:'opening',label:'Aftermath · '+to.name,minutes:0,
    outcome:'Crews have marked the damaged area. Check the map for closures.',
    effect:()=>{player(w).at=to.key}}
}
export const maxSteps = 15000
export function execute(w: World, token: string) {
  if (w.step >= maxSteps) throw Error('This timeline has reached its limit.')
  if (token.startsWith('turn:')) {
    const other = Number(token.split(':')[1]),
      old = w.lead
    const last = w.log.findLast(
      (e) =>
        e.active && e.index === w.step && e.who === old && e.other === other,
    )
    if (
      token !== 'turn:' + other ||
      !last ||
      last.other !== other ||
      last.who !== old ||
      other === old
    )
      throw Error('No crossing here')
    const memory = w.crossings.find(
      (c) => c.index === last.index && c.from === old && c.to === other,
    )
    const at = whereabouts(w, other).key
    w.lead = other
    w.step++
    const l = player(w)
    l.at = at
    note(
      w,
      'Meanwhile, ' + person(other).name,
      memory?.text ??
        'You crossed paths with ' +
          person(old).name +
          ' at ' +
          clock(last.time) +
          '. ' +
          last.title +
          '. You have plans of your own.',
      old,
    )
    return
  }
  const [kind, param] = token.split(':')
  if (
    kind === 'travel' &&
    !param?.startsWith('street~')&&
    !publicPlaces.some((s) => s.key === param) &&
    param !== base(w).key &&
    !(w.lead===18&&param==='h18')&&
    param !== work(w.lead).key
  )
    throw Error('Invalid destination.')
  const source =
    kind==='relief'?relief(w):kind==='visit'?[inspectStreet(w,param)]:
    token===morningToken?[firstFare(w)]:
    token==='saturday:week'?[backgroundWeek(w)]:
    kind==='chase'?[callRace(w,fieldPass(w),param)]:
    kind==='lacquer'?[manicure(w,opportunities(w).find(a=>a.id==='routine'),param)]:
    kind==='pot'&&/^[01][a-z0-9]{25}$/.test(param)?[throwPot(w,potteryPass(w),param.slice(1),param[0]==='1')]:
    kind==='claw'&&/^[ry][01][a-z0-9]+$/.test(param)?[arcadeAct(w,arcadePass(w,param[0]==='r'),param.slice(2),param[1]==='1')]:
    kind==='duet'?[duetAct(w,param)]:
    kind==='photo'?[sendPrint(w,param,Number(token.split(':')[2]),Number(token.split(':')[3]))]:
    kind==='print-reply'?answerPrint(w):
    kind==='trays'?[salvage(w,param||'')]:
    kind==='waltz'?[playAlongAct(w,Number(param))]:
    kind==='bake'?[loafAct(w,param,token.split(':')[2]==='1')]:
    kind==='latte'?[latteAct(w,param)]:
    kind==='book'&&/^[0-2][01][0-2][01]$/.test(param)?[bookAct(w,+param[0],+param[1],+param[2],param[3]==='1')]:
    kind==='fruit'?[fruitAct(w,param,token.split(':')[2]==='1')]:
    kind==='card'?[cardAct(w,param,Number(token.split(':')[2]),Number(token.split(':')[3]))]:
    kind==='cove'?[coveAct(w,param==='wave',token.split(':')[2]==='1')]:
    kind==='kite'?[kiteAct(w,param==='high')]:
    kind==='plates'?[serviceAct(w,param)]:
    kind==='tiles'?[tileAct(w,Number(param),Number(token.split(':')[2]))]:
    kind==='print'?[filmAct(w,Number(param))]:
    kind==='record'?[tapeAct(w,param,token.split(':')[2]==='1')]:
    kind==='impact'?[incident(w,token)]:
    token==='claims:pay'?[settleClaim(w)]:
    kind==='station'?stationActions(w,param):
    kind==='counter'?counterActions(w,Number(param),token.split(':')[3]):
    kind==='cable'?cableTrips(w):
    kind==='road'?[rideAction(w,param as Transport,Number(token.split(':')[2]),token.split(':')[3],Number(token.split(':')[4]??0),token.split(':')[5]==='hire')]:
    kind === 'travel'
      ? arrivals(w, place(param),token.split(':')[3])
      : ['msg', 'talk', 'answer'].includes(kind)
        ? conversation(w, Number(param))
        : opportunities(w)
  const a = source.find((x) => x.id === token)
  if (!a || disabled(w, a)) throw Error('That choice is no longer available.')
  const l = player(w)
  l.cash += a.cost || 0
  w.step++
  a.effect?.()
  if(w.lead===20&&a.id==='story0-0')saveStill(w,firstLook)
  const response = kind === 'answer' ? w.texts.at(-1)?.body : undefined
  advance(w, a.minutes,token==='saturday:week')
  l.energy = clamp(l.energy + (a.energy || 0))
  l.fullness = clamp(l.fullness + (a.food || 0))
  if ((a.group === 'story'||kind==='plates') && a.other)
    remember(w, a.other, a.id, a.label, a.outcome)
  const outcome=token==='saturday:doors'&&w.wedding?.house?w.wedding.house:response||a.outcome
  note(w, a.label, outcome, a.other, a.cost)
}
export function replay(run: Run) {
  if (
    !Array.isArray(run.steps) ||
    !Number.isInteger(run.first) ||
    run.first < 1 ||
    run.first > 42 ||
    run.steps.length > maxSteps
  )
    throw Error('Unsupported save.')
  const w = fresh(run.first)
  for (const t of run.steps) {
    if (typeof t !== 'string' || t.length > 180) throw Error('Invalid entry.')
    execute(w, t)
  }
  return w
}
