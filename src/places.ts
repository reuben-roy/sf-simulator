import {pinListing,pinSuffix,type Listing} from './directory'
import {stations,platform} from './rail'
import {nearest, onLand, unproject, type XY} from './terrain'
import { person, people } from './people'
export type Point = [number, number]
export type Place = {
  key: string
  listing?:Listing
  name: string
  hood: string
  xy: Point
  art: number
  about: string
  thing: [string, string, string]
  locals: number[]
}
type Spot = [
  string,
  string,
  string,
  Point,
  number,
  string,
  string,
  string,
  string,
  number[],
]
const spots: Spot[] = [
  [
    'grove',
    'Pilar’s market',
    'Haight-Ashbury',
    [-122.4486, 37.7695],
    1,
    'Oranges under the striped awning. A bell rings every time someone comes in.',
    'Sort the fruit crates',
    'Pilar lets you keep the bruised peaches. They smell like summer on the bus home.',
    'Somebody has set the softest peaches aside for you.',
    [9, 17, 19],
  ],
  [
    'mina',
    'Mina’s kitchen',
    'Inner Richmond',
    [-122.4638, 37.7831],
    2,
    'Twelve tables, a steamer and the familiar clack of mahjong tiles.',
    'Join a hand of mahjong',
    'You play a round with the regulars. June slips a handwritten scoring card under your tea.',
    'A lady taps the empty seat before you’ve even got your coat off.',
    [7, 26, 13, 2],
  ],
  [
    'hall',
    'Parish hall',
    'Excelsior',
    [-122.4298, 37.7258],
    5,
    'The floor is marked with tape. A red bass leans against an amplifier.',
    'Try the bass',
    'You play the chorus twice. Cora writes the changes on your wrist.',
    'The drummer waits for you to count everyone in.',
    [25, 28, 23],
  ],
  [
    'mission',
    'The rehearsal room',
    '24th & Mission',
    [-122.41835, 37.75225],
    7,
    'One unmarked door. Music comes through the wall from a room above the shops.',
    'Knock on the door',
    'A drummer opens up. “Grab a chair. We need an audience.”',
    'This time someone hands you a tambourine.',
    [18, 15, 40, 24],
  ],
  [
    'pier',
    'Aquatic Park',
    'Fisherman’s Wharf',
    [-122.4221, 37.8063],
    3,
    'Cold water, a line of swimmers and a sail slowly rounding the breakwater.',
    'Watch the morning swimmers',
    'A swimmer lends you binoculars. There’s a seal beside the pier.',
    'You recognize a red cap and they wave up from the beach.',
    [3, 8, 34],
  ],
  [
    'park',
    'Golden Gate Park',
    'Music Concourse',
    [-122.4664, 37.7702],
    4,
    'A saxophonist rehearses in the trees. Dancers meet here on Sundays at noon.',
    'Learn the eight count',
    'It takes half a song to stop looking at your feet. Someone asks if you’re free on Sunday.',
    'You know where to stand before the music starts.',
    [22, 21, 10, 28],
  ],
  [
    'courts',
    'Pick-up court',
    'Bayview',
    [-122.3888, 37.7352],
    4,
    'The net on the near hoop has been mended with orange twine.',
    'Play a half-court game',
    'A kid picks you first. One point down, you hit the shot that ties the game.',
    'Someone tosses you the ball before you’ve laced up.',
    [27, 16, 29],
  ],
  [
    'portola',
    'Branch library',
    'Portola',
    [-122.4059, 37.7276],
    6,
    'Community notices cover the wall by the door. There’s a chess board in the window.',
    'Play a game of chess',
    'Your opponent leaves you the board with a puzzle set up for tomorrow.',
    'You spot the move. The librarian stamps your scorecard.',
    [30, 20, 5, 38],
  ],
  [
    'night',
    'Half Step',
    'SoMa',
    [-122.4138, 37.7714],
    7,
    'A narrow club under the freeway. A sheet of paper by the door lists tonight’s acts.',
    'Help with soundcheck',
    'You take the far corner of the room. The bass shakes the ice in an empty glass.',
    'You get an invitation to the after-show breakfast.',
    [12, 42, 18, 6],
  ],
  [
    'shore',
    'Ocean Beach',
    'Outer Sunset',
    [-122.5108, 37.7608],
    3,
    'Sea wind blows the edges off every footprint. A kite hangs above the dunes.',
    'Fly a borrowed kite',
    'A little red triangle climbs out over the water. You let out the entire reel.',
    'The kite owner sees you coming and hands you the string.',
    [14, 31, 32],
  ],
  [
    'cafe',
    'The coffee window',
    'Castro',
    [-122.435, 37.7619],
    1,
    'People stop by for five minutes and leave an hour later. There’s a flyer for a Friday show.',
    'Trade a book',
    'You swap a paperback for one with a pressed flower inside.',
    'There’s a note for you on the bookshelf. “Did you guess the ending?”',
    [21, 42, 39],
  ],
  [
    'chinatown',
    'Stockton Street',
    'Chinatown',
    [-122.4083, 37.7949],
    1,
    'Steam from the buns curls out over the sidewalk. A photographer hangs prints in a window.',
    'Walk the alleys with a camera',
    'You catch a delivery van reflected in a brass door knocker.',
    'The photographer in the window recognizes you and saves a print.',
    [10, 41, 33],
  ],
  [
    'ferry',
    'Ferry Building',
    'Embarcadero',
    [-122.3936, 37.7955],
    3,
    'Ferry horns roll across the water. Commuters wait with bikes by the clock tower.',
    'Sketch the ferry slips',
    'You finish a tiny watercolor just before the next boat docks.',
    'You let a deckhand pick the color of the sky.',
    [4, 34, 35, 36],
  ],
  [
    'workshop',
    'Open studio',
    'Dogpatch',
    [-122.3884, 37.7562],
    6,
    'A warehouse full of workbenches. People bring half-finished things here on Fridays.',
    'Help build a prototype',
    'You find the loose joint. Somebody chalks your name up on the board.',
    'A box of parts and the good pliers are waiting on a workbench.',
    [1, 5, 11, 36],
  ],
  [
    'square',
    'Civic Center Plaza',
    'Civic Center',
    [-122.4185, 37.7793],
    8,
    'Fold-out chairs and a hand-painted placard. Neighbors are gathering on the steps.',
    'Take the microphone',
    'You get a minute. Someone in the crowd asks you to write it down.',
    'This time someone introduces you by name.',
    [37, 38, 39, 40],
  ],
  [
    'hill',
    'Twin Peaks',
    'Twin Peaks',
    [-122.4477, 37.7544],
    8,
    'The city spreads out in gray blocks below the ridge. A little strip of red marks a bus on Market.',
    'Record the wind',
    'You angle the mic away from the gusts and catch two ravens calling.',
    'You know which side of the wall keeps the mic out of the wind.',
    [15, 24, 32],
  ],
  [
    'field',
    'Crissy Field',
    'Presidio',
    [-122.4565, 37.8041],
    3,
    'Two terriers wait beside the kite flyers. Call a race from the grass, with the bridge peeking in and out of the fog.',
    'Walk to the warming hut',
    'You count six herons, then lose track following a dog into the surf.',
    'The dog knows you now. He brings you a tennis ball.',
    [1, 6, 14],
  ],
  [
    'bread',
    'Early Bird bakery',
    'Bayview',
    [-122.3881, 37.7386],
    2,
    'Hot bread and squeaky wheels. The first route leaves well before dawn.',
    'Shape a loaf',
    'A baker folds the dough with you. You take home a still-warm loaf.',
    'You can feel when the dough is ready now.',
    [8, 35, 11],
  ],
  [
    'dock',
    'Mission Creek',
    'Mission Bay',
    [-122.397, 37.7723],
    3,
    'Houseboats on one side and cranes on the other. A little line of runners passes by.',
    'Join the running group',
    'You make it to the bridge. The last runner doubles back to finish alongside you.',
    'A familiar runner falls in beside you. It’s easier today.',
    [22, 16, 31],
  ],
  [
    'hotel',
    'The lobby',
    'Nob Hill',
    [-122.4102, 37.7923],
    6,
    'A piano, a brass bell and a revolving door. The night staff know the whole city.',
    'Sit at the piano',
    'You find the first notes of an old standard. Someone by the elevator hums along.',
    'The desk clerk has a request this time.',
    [33, 15, 3],
  ],
  [
    'picnic',
    'Dolores Park',
    'Mission',
    [-122.4266, 37.7596],
    4,
    'The city skyline above the palms. There’s still a bit of sun on the hill.',
    'Join a picnic',
    'You help hold a blanket down and wind up in a spirited argument about the best burrito in town.',
    'Your corner of the picnic blanket is still open.',
    [23, 17, 41],
  ],
  [
    'avenue',
    'The painted steps',
    'Inner Sunset',
    [-122.4739, 37.7563],
    8,
    'Flowers and sea creatures climb a steep mosaic staircase between homes.',
    'Climb the tiled steps',
    'At the top, the ocean appears between two chimneys.',
    'You notice a tiny blue fish you missed last time.',
    [19, 26, 20],
  ],
  [
    'jazz',
    'Fillmore listening bar',
    'Western Addition',
    [-122.4328, 37.7831],
    7,
    'Worn stools, black-and-white photos and a shelf of carefully labeled records.',
    'Pick the next record',
    'The room goes quiet for an old horn solo. The owner lets you turn the record over.',
    'Your record is already on the turntable.',
    [37, 13, 25],
  ],
  [
    'banquet',
    '24th Street Hall',
    'Mission',
    person(23).work,
    5,
    'There’s a service bell at the kitchen pass. Beyond the double doors, a ballroom with a parquet floor.',
    'Help dress a table',
    'The cook gives you a bowl of limes and shows you how to fold the leaves back on each flower.',
    'This time you can fold a linen rose without looking at the diagram.',
    [],
  ],
  [
    'yard',
    'Fourth Street Yard',
    'Mission Bay',
    unproject(2516,-85.9),
    4,
    'Food stalls under bare bulbs. At the arcade by the gate, one of the prizes has an ear sewn on upside down.',
    'Try the claw machine',
    'The left claw comes down just late enough to make the whole row of rabbits wobble.',
    'A kid in a green cap points out the animal that nobody has ever won.',
    [],
  ],
]
export const publicPlaces: Place[] = spots.map(
  ([key, name, hood, xy, art, about, label, first, next, locals]) => ({
    key,
    name,
    hood,
    xy,
    art,
    about,
    thing: [label, first, next],
    locals,
  }),
)
for(const station of stations)publicPlaces.push({
  key:station.key,
  name:'California & '+station.name,
  hood:station.hood,
  xy:unproject(...platform(station)),
  art:8,
  about:'California Street cable car · '+[
    'A driver waves from the end of the line. A hill of polished steel rises behind the crossing.',
    'The hardware store is just opening. You smell coffee from the line at the corner.',
    'Past the hotel doors, the tracks fall away toward the bay. A cable rattles beneath the street.',
    'The shops are selling tea, suitcases and postcards with this very corner on them.',
    'The bell ricochets off the stone bank buildings. A messenger in bike shoes sprints across the tracks.',
    'Between the office towers you can hear the gulls at the Ferry Building.'
  ][stations.indexOf(station)],
  thing:['Wait for a break in traffic','A grip operator points out the slot where the cable runs. You can hear it even after the car has gone.','You know the pitch of the cable before the bell rings.'],
  locals:[]
})
export const places = new Map(publicPlaces.map((p) => [p.key, p]))
places.set('room', {
  key: 'room',
  name: 'Your new room',
  hood: 'Inner Richmond',
  xy: [-122.4671, 37.7805],
  art: 0,
  about: 'The keys are yours. A clean shelf in a shared refrigerator.',
  thing: ['Settle in', 'You unpack.', 'You rearrange the bed.'],
  locals: [],
})
for (const p of people) {
  const art = [
    0, 0, 9, 0, 12, 9, 0, 15, 0, 0, 15, 12, 15, 0, 9, 11, 0, 10, 17, 13, 16, 11,
    15, 15, 14, 0, 15, 0, 15, 16, 0, 0, 15, 0, 0, 0, 9, 0, 0, 0, 15, 16,
  ][p.id - 1]
  places.set('h' + p.id, {
    key: 'h' + p.id,
    name: p.place,
    hood: p.hood,
    xy: p.home,
    art,
    about: p.intro,
    thing: p.routine,
    locals: [],
  })
  places.set('w' + p.id, {
    key: 'w' + p.id,
    name: p.workplace,
    hood: publicPlaces.find((s) => same(s.xy, p.work))?.hood ?? 'San Francisco',
    xy: p.work,
    art:
      publicPlaces.find((s) => same(s.xy, p.work))?.art ??
      ([42, 18, 15, 13].includes(p.id) ? 7 : 6),
    about: p.desire,
    thing: p.routine,
    locals: [],
  })
}
export function same(a: Point, b: Point) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.00016
}
export function roadside(p:XY) {
  return 'street~'+Math.round(p[0]*100)+'~'+Math.round(p[1]*100)
}
const curbs=new Map<string,Place>()
export function place(key: string):Place {
  const p = places.get(key)??curbs.get(key)
  if(p)return p
  if(key.length<=143&&/^street~-?\d{1,7}~-?\d{1,7}(?:~|$)/.test(key)){
    const [,a,b,...extra]=key.split('~'),x=Number(a)/100,z=Number(b)/100
    const listing=pinListing(extra)
    if(extra.length&&!listing)throw Error('Unknown street destination')
    if(onLand(x,z)&&key===roadside([x,z])+(listing?pinSuffix(listing):'')){
      const road=nearest(x,z).road
      const spot:Place={key,listing,name:listing?.label??road.name,hood:listing?.area??'San Francisco',xy:unproject(x,z),art:6,locals:[],
        about:'You parked here. Pick your next stop on the map or keep walking.',
        thing:['Take a break','You watch the traffic pass.','The crosswalk signals change.']}
      if(curbs.size>255)curbs.clear()
      curbs.set(key,spot)
      return spot
    }
  }
  throw new Error('Unknown place')
}
export function close(a: Point, b: Point) {
  return Math.hypot((a[0] - b[0]) * 87.9, (a[1] - b[1]) * 111)
}
export function home(id: number) {
  return place('h' + id)
}
export function work(id: number) {
  return place('w' + id)
}
export function destinations(id: number) {
  const p = person(id)
  return [
    home(id),
    work(id),
    ...publicPlaces.filter((s) => !same(s.xy, p.work) && !same(s.xy, p.home)),
  ]
}
