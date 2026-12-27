import {simready} from './simready'
import {pierRepairs} from './pier-repairs'
import { stairHeight } from './public-stairs'
import { outputRatio } from './upscale'
import {homeViews} from './home-view'
import {loadAddresses,neighborhood as districtName} from './directory'
import {waitingAt,greeting} from './pickup'
import {morningChoice} from './morning'
import {address} from './address'
export {address} from './address'
import type {Scope} from './optics'
import {harbor} from './harbor'
import {alcatraz} from './island'
import {terrace} from './cove'
import {pastime,onTheBeach} from './pastimes'
import {ocean} from './ocean'
import {plazaWalk,marketBooths,missionCorner,plazaObstacle} from './plaza'
import {sale} from './last-dance'
import {bandAtDoor} from './waltz'
import {mission} from './mission'
import {civicGround} from './civic'
import {portGround} from './embarcadero'
import {crossingPriority,port as ferryBlock} from './zebra'
import {damage} from './structures/city'
import {responders} from './structures/response'
import {inYard} from './structures/yard'
import {aftermath,clearSpot} from './structures/aftermath'
import {historicDistrict} from './heritage'
import {breeze} from './breeze'
import {bayRaces} from './bay-races'
import {type Challenge,waiting} from './fetch'
import type {Flight} from './flight'
import type {ThroughWindow} from './rooms'
import {fronts} from './fronts'
import {shops} from './shopfront'
import {coffeeStand} from './counter'
import {streetProfile} from './street-profile'
import {treeSurvey,baySurvey,distantForest} from './plantings'
import {stopAt,cablePosition} from './rail'
import {cableCar} from './cable'
import {prepareGrass} from './grass'
import {contactShadows} from './contact'
import {directions,track,cue,miles,ahead, type Trip} from './navigation'
import {followLane,reservePath} from './assist'
import {roadside,work} from './places'
import {rateLabel,travelCost,nearVan,carShare} from './journey'
import {conditions,lighting,type Conditions} from './weather'
import {contactToken,incident,type CollisionNotice} from './claims'
import {respond} from './stumble'
import type {Deflection} from './clearance'
import {kioskVendors} from './market-stalls'
import {neighborhoodLife} from './neighbors'
import {traffic,chassis,poseRoad} from './traffic'
import {type Box,overlaps} from './clearance'
import type {Parked} from './lanes'
import { drive,pickup as findRide, riding, legalRoadPosition,exitVehicle,offset as roadOffset,type VehicleState,type StoredPosition,type Transport } from './driving'
import { validPosition, carLabel } from './journey'
import {snapshotCars,recoverBody,movedCars} from './bodywork'
import {roadEffects} from './road-effects'
import {garage} from './garage'
import {onLand} from './terrain'
import {onStep,apronHeight,backOfWalk} from './pathways'
import { Lens } from './lens'
import {prepareForest} from './trees'
import { preparePaving } from './paving'
import { outdoors, facades } from './outdoors'
import {forecourtY,fuelAt,closeFuel,stationByCode} from './fuel'
import {fuelMeter} from './fuel-meter'
import { walkStep, obstacle } from './locomotion'
import { onTrail,kitAngle,kitPosition } from './panhandle'
import {acrossWall,sidewalkGroup,findDoorway,homeWalk} from './pavement-talk'
import { meeting, meetingProps, meetingPoint } from './encounters'
import { person } from './people'
import { mineral, marineSky } from './light'
import { Radar } from './radar'
import { cartPosition } from './kiosk'
import type { createStreetSound } from './sound'
import {letteringMaterial} from './yard-lettering'
import {inCommons,prizeDoor,yardPath,foodCost,yardXY,arcadeBoard} from './bay-grid'
import {foodYard} from './lunch-crowd'
import { views } from './vistas'
import { distantCity } from './skyline'
import * as T from 'three'
import { makeFigure, prepareCast } from './figures'
import {lookDrag} from './look'
import {WalkingCamera,lookDelay} from './walking-camera'
import {clipFacade} from './window-clip'
import type {ShopDoor,Doorway} from './pathways'
import {atCounter} from './food-fronts'
import {venueEntries,type StreetEntry,pickWindow,shopTitle,nearbyMeal,streetShop,privateDoor,walkToShop,frontage} from './shop-access'
import {businesses} from './shop-names'
import { motorWorks,wheelPose } from './vehicles'
import {loadMotorpool,struckCar} from './motorpool'
import {setOnRoad,parkedSafe,speedOf} from './handling'
import {readmit,driftAfterContact,obstacles} from './bumpers'
import {parkedModel,streetColor,bodies,modelsByName,activeBody} from './lineup'
import { finishes } from './workshop'
import { frontages, surface } from './geometry'
import { collides, buildings } from './buildings'
import { along, distance, ground, nearest, type XY } from './terrain'
import {districtClient} from './district-client'
import {
  growDistrict,
  neighborhood,
  horizon,
  type Furniture,
} from './streetscape'
import { insideLandmark } from './landmarks'
import { destinations, place, same } from './places'
import {atHome,base,company,here,tod,player,canLetter,type World} from './world'

export type Interact = { label: string; sub: string; id: string }
export type StreetInputs = {
  canEnter:boolean
  openShop:(door:ShopDoor)=>void
  flight?:Flight|null
  chase?:Challenge|null
  scope?:Scope|null
  transportState:(mode:'foot'|Transport)=>void
  resume?:StoredPosition
  departure:{mode:Transport;stamp:number;stop?:boolean;chase?:boolean}|null
  checkpoint:(pose:StoredPosition)=>void
  setGuide:(key:string)=>void
  world: World
  sound?: ReturnType<typeof createStreetSound> | null
  toggleSound:()=>void
  radio:boolean
  toggleRadio:()=>void
  weather:Conditions
  setWeather:(weather:Conditions)=>void
  guide: string
  indoors:boolean
  paused: boolean
  conversation: boolean
  refocus: number
  arrival: number
  act: (id: string) => void
}
export type Pedal='throttle'|'turn'|'brake'|'handbrake'
export type Controls = {
  savePosition:()=>void
  windowView:ThroughWindow
  enter:()=>void
  assist:()=>void
  weather:()=>void
  board:(mode:Transport)=>void
  pedal:(pointer:number,key?:Pedal,value?:number)=>void
  home: () => void
  camera: () => void
  zoom: (n: number) => void
  orbit: (n: number) => void
  hide:()=>void
  photograph:()=>void
  interact: () => void
  destroy: () => void
  stick: XY
}
export type StreetHUD = {
  transport:(mode:Transport|'foot')=>void
  assist:(state:boolean)=>void
  prompt:HTMLElement
  speed:HTMLElement
  message:(text:string)=>void
  report:(notice:CollisionNotice)=>void
  mini: HTMLCanvasElement
  meters: HTMLElement
  action: (i: Interact | null) => void
  street: (s: string,area:string) => void
  error: () => void
  ready: () => void
  compass: HTMLElement
  marker: HTMLElement
  status: HTMLElement
}
function pavement(
  x: number,
  z: number,
  roads: ReturnType<typeof neighborhood>['roads'],
) {
  const stair=stairHeight(x,z)
  if(stair!==undefined)return stair
  const lot=fuelAt(x,z)
  if(lot)return forecourtY(x,z,lot)+.015
  const { dist, road } = nearest(x, z, roads)
  return (
    ground(x, z) +
    (inCommons(x,z)?.079:dist <= road.width ? 0.085 : dist < road.width + backOfWalk ? 0.194 : terrace(x,z)??portGround(x,z)??civicGround(x,z)??plazaWalk(x,z)??apronHeight(dist-road.width)+.014)
  )
}
function disposeGroup(group: T.Object3D, materials = false) {
  group.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line) {
      if(o instanceof T.InstancedMesh)o.dispose()
      o.geometry.dispose()
      if (materials) {
        for (const m of [o.material].flat()) {
          m.map?.dispose()
          m.dispose()
        }
      }
    }
  })
  group.removeFromParent()
}
export async function explore(
  canvas: HTMLCanvasElement,
  inputs: () => StreetInputs,
  hud: StreetHUD,
  signal: AbortSignal,
): Promise<Controls | undefined> {
  const radar = new Radar(hud.mini,damage)
  let destination = ''
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('WebGL 2 unavailable')
  const who=inputs().world
  const other=meeting(who)?.other
  const resume=inputs().resume
  const localSurvey=!!resume&&resume.place.startsWith('street~')&&validPosition(resume,who)&&baySurvey(resume.x,resume.z)
  const [air,yardKit]=await Promise.all([outdoors(),damage?simready('yard'):undefined,buildings(),treeSurvey(localSurvey),loadMotorpool(),loadAddresses().catch(()=>undefined),prepareCast(who.lead,...(other?[other]:[]))])
  if (signal.aborted) {yardKit?.dispose();return}
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    ext &&
    /swiftshader|llvmpipe|software/i.test(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    )
  const profile=streetProfile(!!software,matchMedia('(pointer: coarse)').matches,Math.min(innerWidth,innerHeight),window.devicePixelRatio||1)
  canvas.dataset.profile=software?'software':profile.phone?'phone':'desktop'
  let quality = profile.maxRatio
  const lens=new Lens(renderer,air,!!software,{street:true,phone:profile.phone})
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const palette=finishes(air,()=>inputs().world.flags.dee)
  const stores=shops(palette)
  const motors=motorWorks(palette)
  let presentation = lens.presentation
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  let shadowAt=0
  let shadowX = Infinity,
    shadowZ = Infinity
  const beforeFrame = performance.now()
  let frames = 0,
    dropped = 0

  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.09, 12000)
  const meter=fuelMeter(scene)
  const repairs=pierRepairs(scene,renderer)
  const atmosphere = new T.FogExp2(0xe1e7e9, 0.00046)
  scene.fog = atmosphere
  scene.background = atmosphere.color
  const sky = marineSky(atmosphere.color,air)
  scene.add(sky,stores.layer)
  const sun = new T.DirectionalLight(0xffedd0, 2.15)
  const light = new T.HemisphereLight(0xecf3ff, 0xc9c1bc, 1.85)
  const extent = 29
  Object.assign(sun.shadow.camera, {
    left: -extent,
    right: extent,
    top: extent,
    bottom: -extent,
    near: 1,
    far: 200,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.castShadow = true
  sun.shadow.mapSize.set(profile.shadowSize,profile.shadowSize)
  sun.shadow.bias = -0.000085
  sun.shadow.normalBias = 0.032
  sun.shadow.radius = 1.47
  scene.add(sun, light, sun.target)
  const mat = {
    yardKit,
    signs:letteringMaterial,
    paint: mineral(
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),air,
    ),
    windows: new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: frontages(),
    }),
  }
  const homes=homeViews(scene,air,profile.light)
  const nightLights=air.uniforms.darkness
  let conditionsIndex:Conditions=inputs().weather,baseFog=.00278
  function weather(){
    conditionsIndex=((conditionsIndex+1)%conditions.length) as Conditions
    inputs().setWeather(conditionsIndex)
    stamp=''
    advise(conditions[conditionsIndex]+(conditionsIndex===2?' · Brake earlier on wet streets':conditionsIndex>2?' · Your clock stays the same':''),2.3)
  }
  facades(mat.windows,air)
  preparePaving(mat.paint,air)
  prepareForest(mat.paint,air)
  prepareGrass(mat.paint,air)
  const bay=ocean(air,atmosphere)
  const boats=harbor(scene,atmosphere,bay.material,sun,light,signal,resize)
  const heritage=damage?()=>{}:historicDistrict(scene,mat.paint,air)
  const wreckage=damage&&aftermath(scene,damage,air)
  const venues=damage?venueEntries.filter(v=>!damage!.closed.has(v.venue.id)):venueEntries
  function service(p:XY,range:number){
    const station=closeFuel(p,range)
    return station&&damage?.tenants.has(station.code)?undefined:station
  }
  scene.add(horizon(mat.paint), bay)
  const contacts=contactShadows(),groundShadow=contacts.add
  const plaza=mission(scene,palette,air,groundShadow,signal)
  const shade=groundShadow(scene,.86,.58)
  const id = inputs().world.lead
  const wind=breeze(scene,groundShadow,id,signal,resize)
  const field=bayRaces(scene,groundShadow,signal,resize,id)
  const avatar = makeFigure(id)
  scene.add(avatar.root)
  avatar.root.traverse((o) => (o.castShadow = false))
  let firstPerson=true, headPitch=.07, headHeight=0, bob=0
  let lastReach=Infinity
  const walkingCamera = new WalkingCamera()
  function switchCamera(){
    walkingCamera.reset()
    firstPerson=!firstPerson
    headPitch=.07
    resize()
  }
  let pickupMix=0
  let conversationMix = 0,
    rotation = 0,
    focusIndex = -1,
    port = 0,
    offset = 0
  let encounter: ReturnType<typeof meeting> = null
  let character: T.Group | undefined, display: T.Group | undefined
  let meetAt: XY | undefined
  let markerTarget: XY | undefined
  let targetStop = 0.44

  type Neighbor = {
    yielded?:Deflection
    fig: ReturnType<typeof makeFigure>
    busy?:ReturnType<typeof onTheBeach>
    id: number
    pos: XY
    speed: number
    home: XY
    angle: number
  }
  let passers: Neighbor[] = []
  let pickup:ReturnType<typeof waitingAt>,pickupFigure:Neighbor|undefined
  let walkingToStop:XY|undefined,lookAtStop:XY|undefined
  let stopRetries=0,blockedUntil=0
  let addressDoor:Doorway|undefined,restaurant:ShopDoor|undefined
  let approachOnExit=false
  const autos=traffic(motors,id,groundShadow)
  const response=damage&&responders(damage,scene,motors,groundShadow)
  const crowds=neighborhoodLife(id,groundShadow,makeFigure,damage)
  const diners=foodYard(groundShadow)
  const counters=kioskVendors(scene)
  scene.add(crowds.root,diners.root)
  const rentalCars=new Map<T.Group,Parked>()
  const displaced=new Map<number,Parked>()
  scene.add(autos.root)
  let props = new T.Group(),
    distant: T.Group | null = null
  const vendor=coffeeStand(palette), kiosk=vendor.root
  groundShadow(kiosk,1.984,1.467)
  scene.add(kiosk)
  const keys = new Set<string>()
  const stick: XY = [0, 0]
  let x = 0,
    z = 0,
    yaw = 0,
    tilt = 0.275,
    boom = 5.3,
    phase = 0,
    last = 0,
    time = 0,
    frame = 0,
    lastHUD = -1,
    stamp = '',
    night = false
  let district: ReturnType<typeof neighborhood>,
    center: XY = [0, 0],
    locKey = '',
    neighborKey = '',
    primary: Interact | null = null,
    goal: XY | null = null
  let closestStreet = '',
    direction = 1
  let furniture: Furniture[] = []
  let exits: { p: XY; key: string; name: string }[] = []
  let lodging:import('./pathways').Doorway|undefined
  let doorPath:XY[]=[]
  let counter:XY|undefined
  const entryName=(door:StreetEntry)=>'venue' in door?place(door.venue.id).name:shopTitle(door)
  let focusedShop:StreetEntry|undefined
  let approach:{door:StreetEntry;p:XY;last:XY;wait:number;attempt:number}|undefined
  const clawWindow=yardXY(...arcadeBoard)
  function walkTo(p:XY,stop:number){
    approach=undefined
    goal=p
    targetStop=stop
    if(!inCommons(...p)||distance([x,z],p)>41)return
    counter=p
    doorPath=yardPath([x,z],p,passers.map(o=>o.pos))
  }
  function approachDestination(retry=false){
    if(!retry)stopRetries=0
    blockedUntil=0
    const target=pickup??(restaurant&&{p:restaurant.sill,angle:restaurant.yaw})??(addressDoor&&{p:addressDoor.sill,angle:addressDoor.yaw})
    if(!target||ride||distance([x,z],target.p)>34)return
    const {p:sill,angle}=target
    const cars=autos.list.filter(car=>distance(car.p,[x,z])<7)
    const area={...district,dynamic:parked?[chassis(parked),...cars]:cars}
    const visitors=passers.map(o=>o.pos)
    const gap=restaurant?1.977:addressDoor?Math.max(2.25,addressDoor.stairs*.286+1.82):1.91
    for(const d of [gap,gap+.52,gap-.38]){
      for(const shift of [0,-.58,.58,-1.13,1.13]){
        const p=roadOffset(sill,angle,d,shift)
        if(obstacle(p,area,coffee)||visitors.some(v=>distance(v,p)<.94))continue
        const door={p,yaw:angle,sill,stairs:0,height:0,number:0}
        doorPath=homeWalk([x,z],door,area,visitors,coffee,meetAt)
        if(acrossWall(doorPath.at(-1)??[x,z],p,area.houses))continue
        lookAtStop=sill
        goal=walkingToStop=p
        targetStop=.29
        approach=undefined
        lastHUD=-1
        return
      }
    }
  }
  function approachHome(){
    approach=undefined
    if(!lodging)return
    doorPath=homeWalk([x,z],lodging,district,passers.map(p=>p.pos),coffee,meetAt)
    goal=lodging.p
    targetStop=.287
  }
  let coffee: XY | undefined
  let angleStart = 0
  const transport=garage(id,motors,palette)
  let cable:ReturnType<typeof cableCar>|undefined,coach:Box|undefined
  const under=groundShadow(transport.root,3.32,6.95)
  transport.root.visible=false
  const traces=roadEffects(air,profile.light)
  scene.add(transport.root,traces.root)
  let ride:VehicleState|undefined,parked:VehicleState|undefined
  let pan=0,headTilt=0,entering=0,returnLook=0,parking=false
  let takeFrame=false,zoomCar=0
  const clean=()=>hud.status.dataset.film==='yes'
  function hide(){
    if(clean())delete hud.status.dataset.film
    else{hud.status.dataset.film='yes';canvas.focus({preventScroll:true})}
  }
  const photograph=()=>{takeFrame=true}
  function saveFrame(){
    takeFrame=false
    canvas.toBlob(blob=>{
      if(!blob||signal.aborted)return
      const link=document.createElement('a')
      link.download='Meanwhile SF - '+(closestStreet||'San Francisco').replace(/[^ a-z0-9-]/gi,'')+' - '+Date.now()+'.png'
      link.href=URL.createObjectURL(blob)
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    },'image/png')
  }
  const previousEye=new T.Vector3(),previousView=new T.Quaternion()
  let lastDeparture=0,lastSave=-1,lastMessage='',messageUntil=0,restored=false
  let lastPosition=''
  let trip:Trip|undefined,following=false,stalled=0,lastPlan=-4,nowTurning=''
  let arrival=inputs().arrival
  let arriving=''
  function navigate(guide:string){
    trip=ride&&guide?directions(ride.p,address(guide).at,ride.yaw):undefined
    nowTurning=''
    lastPlan=time
    if(ride){
      radar.path=trip?.line??[]
      radar.target=trip?.finish??(guide?address(guide).at:null)
    }
  }
  function engage(active:boolean){
    if(active===following)return
    if(ride?.mode==='car'){
      ride.guided=active
      if(!active)setOnRoad(ride,district)
    }
    following=active
    hud.assist(active)
    stalled=0
  }
  function assist(){
    if(!ride||inputs().paused||inputs().conversation)return
    if(following){
      engage(false)
      advise('Manual control')
      return
    }
    if(!inputs().guide){
      const job=work(id)
      const key=morningChoice(inputs().world)&&locKey==='powell'?'ferry':locKey===job.key?base(inputs().world).key:job.key
      inputs().setGuide(key)
      advise('Route set · G to follow')
      return
    }
    if(ride.speed<-.2||parking){advise('Stop before following the route');return}
    navigate(inputs().guide)
    if(!trip){advise('Move closer to a connected street');return}
    engage(true)
    forgetKeys()
    advise('Following route · Steer or brake to take over')
  }
  function atStop(){
    const guide=inputs().guide
    if(!ride||!guide)return
    const e=exits.find(e=>e.key===guide)??(guide.startsWith('street~')?{key:guide,p:address(guide).at,name:place(guide).name}:undefined)
    if(e&&(distance(e.p,ride.p)<22||trip&&distance(trip.finish,ride.p)<12))return e
  }
  const pedal={throttle:0,turn:0,brake:false,handbrake:false}
  const fingers=new Map<number,{key:Pedal,value:number}>()
  function releasePedals(){
    pedal.throttle=pedal.turn=0
    pedal.brake=pedal.handbrake=false
  }
  // A newer touch wins on its axis. Lifting it restores an older
  // touch if still held. Pointer-up and lost capture may both fire.
  function setPedal(pointer:number,key?:Pedal,value=1){
    if(key)fingers.set(pointer,{key,value})
    else if(!fingers.delete(pointer))return
    releasePedals()
    for(const {key,value} of fingers.values()){
      if(key==='brake'||key==='handbrake')pedal[key]=true
      else pedal[key]=value
    }
  }
  function advise(message:string,duration=2.4){
    lastMessage=message
    messageUntil=time+duration
    hud.message(message)
  }
  function checkpoint(force=false) {
    if(!locKey||!restored||signal.aborted||here(inputs().world).key!==locKey)return
    if(!force&&time-lastSave<1.4)return
    lastSave=time
    const w=inputs().world
    const heading=!ride&&!firstPerson&&walkingCamera.following?rotation:yaw
    const state:StoredPosition={lead:id,place:locKey,step:w.step,x,z,yaw:heading,eyes:firstPerson,route:inputs().guide,mode:ride?.mode??'foot',metre:ride?.metres??0}
    const car=ride??parked
    const rental=car?.rental
    if(rental)state.rental={p:[...rental.p],angle:rental.angle,seed:rental.seed,series:rental.series}
    state.bodywork=snapshotCars(car?.gearbox,district.parked,displaced)
    if(parked)state.parked={p:[...parked.p],yaw:parked.yaw,mode:parked.mode}
    const key=JSON.stringify(state)
    if(lastPosition!==key){inputs().checkpoint(state);lastPosition=key}
  }
  window.addEventListener('pagehide',()=>checkpoint(true),{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint(true)},{signal})
  function restore(){
    const s=inputs().resume
    restored=true
    if(!s||!validPosition(s,inputs().world)||!onLand(s.x,s.z))return
    const p:XY=[s.x,s.z]
    const original:XY=[x,z]
    if(distance(center,p)>43)loadDistrict(...p)
    const recovered=movedCars(s.bodywork,district.parked)
    for(const [seed,slot] of recovered){
      displaced.set(seed,slot)
      removeCar(slot)
      district.parked.push(slot)
      spawnParked(slot)
    }
    if(s.rental)removeCar(s.rental)
    if(s.mode==='foot'?obstacle(p,district,coffee):s.mode==='car'?!readmit(p,s.yaw,activeBody(id,s.rental),district):legalRoadPosition(p,s.yaw,s.mode,district)){
      if(distance(center,original)>43)loadDistrict(...original)
      return
    }
    x=s.x;z=s.z;yaw=s.yaw;rotation=avatar.root.rotation.y=yaw;firstPerson=s.eyes
    if(s.mode!=='foot'){
      ride=riding(s.mode,p,s.yaw)
      ride.metres=s.metre
      parked=undefined
      hud.transport(s.mode)
    } else if(s.parked&&onLand(...s.parked.p))parked=riding(s.parked.mode,s.parked.p,s.parked.yaw)
    const active=ride??parked
    if(active){
      active.rental=s.rental
      if(active.mode==='car'){
        active.body=activeBody(id,s.rental)
        setOnRoad(active,district)
        if(active.gearbox)recoverBody(active.gearbox,s.bodywork)
      }
    }
    resize()
  }
  function forgetKeys(){
    stick[0]=stick[1]=0
    fingers.clear()
    releasePedals()
    keys.clear()
    goal=null
  }
  function leave(){
    if(!ride)return
    engage(false)
    if(ride.mode==='car'?!parkedSafe(ride):Math.abs(ride.speed)>1.2){
      parking=true
      advise('Braking to a stop',1.5)
      return
    }
    const lot=service(ride.p,5.7)
    const preferCurb=lot?Math.sin(ride.yaw-lot.yaw)<0:locKey.startsWith('street~')||!!atStop()?.key.startsWith('street~')
    const p=exitVehicle(ride,{...district,dynamic:[...autos.list,...crowds.people,...response?.boxes??[]]},coffee,preferCurb)
    if(!p){approachOnExit=false;advise('No room to get out. Pull forward.');return}
    const was=ride
    const exit=atStop()??(was.metres>18?exits.find(e=>distance(e.p,was.p)<14):undefined)
    const walk=exit&&distance(exit.p,p)>22?Math.round(distance(exit.p,p)):0
    trip=undefined;nowTurning='';hud.prompt.textContent=''
    parked=was
    parked.speed=parked.roll=parked.pitch=parked.steer=0
    setOnRoad(parked,district)
    ride=undefined
    parking=false
    ;[x,z]=p
    pan=headTilt=entering=0
    headHeight=0
    yaw=was.yaw
    if(lot){
      const local=lot.local(x,z)
      const u=lot.islands.reduce((best,u)=>Math.abs(local[0]-u)<Math.abs(local[0]-best)?u:best)
      const [px,pz]=lot.at(u,0)
      yaw=Math.atan2(px-x,pz-z)
      headPitch=.141
    }
    rotation=yaw
    walkingCamera.reset()
    forgetKeys()
    resize()
    hud.transport('foot')
    hud.speed.textContent=''
    destination='@'
    lastHUD=-1
    renderer.shadowMap.needsUpdate=true
    checkpoint(true)
    if(was.metres>=16||exit){
      const metres=Math.min(500000,Math.round(was.metres))
      const dest=exit?.key??(distance([x,z],address(locKey).at)>22?roadside([x,z]):'-')
      const rental=id===18&&was.mode==='car'&&!!was.rental
      arriving=dest
      inputs().act('road:'+was.mode+':'+metres+':'+dest+(walk||rental?':'+walk:'')+(rental?':hire':''))
      was.metres=0
    }else if(!approachOnExit)advise(was.mode==='bike'?'Bike parked':'Back on foot',1.5)
  }
  function removeCar(slot:Parked) {
    district.parked=district.parked.filter(o=>o.seed!==slot.seed&&distance(slot.p,o.p)>.1)
    for(const [car,o] of rentalCars)if(o.seed===slot.seed||distance(slot.p,o.p)<.1){motors.release(car);car.removeFromParent();rentalCars.delete(car)}
  }
  let steppingOut: {key:string;at:XY;angle:number}|undefined
  function crossThreshold(door:StreetEntry){
    approach=undefined
    forgetKeys()
    const nearby=parked&&distance([x,z],parked.p)<24?parked.p:undefined
    const side=nearby?Math.sign((nearby[0]-x)*Math.cos(door.yaw)-(nearby[1]-z)*Math.sin(door.yaw)):1
    // Look along the sidewalk when stepping out, with the parked bike or car in view.
    yaw=door.yaw+(side||1)*(firstPerson?1.224:1.479)
    headPitch=.074
    tilt=.163
    walkingCamera.reset(tilt)
    rotation=avatar.root.rotation.y=door.yaw
    lastHUD=-1
    checkpoint(true)
    if('venue' in door){
      const site=place(door.venue.id)
      if(same(here(inputs().world).xy,site.xy))inputs().act('venue')
      else {
        const dest=exits.find(e=>same(place(e.key).xy,site.xy))?.key??site.key
        steppingOut={key:dest,at:[x,z],angle:yaw}
        inputs().act('front:'+dest)
        if(here(inputs().world).key!==dest)steppingOut=undefined
      }
    }else inputs().openShop(atCounter(door,here(inputs().world).listing?.code))
  }
  function visitShop(door:StreetEntry,attempt=0){
    const from:XY=[x,z]
    if(ride||inputs().paused||inputs().conversation)return
    if(distance(from,door.p)<1.7&&frontage(door,from)>=-.085&&!acrossWall(from,door.p,district.houses)){
      crossThreshold(door)
      return
    }
    const route=walkToShop(from,door,district,passers.map(o=>o.pos),coffee,meetAt,parked?chassis(parked):undefined)
    if(!route){advise('Approach the front of '+entryName(door)+' from the sidewalk.');return}
    doorPath=route.path
    goal=route.p
    targetStop=.404
    approach={door,p:goal,wait:0,last:from,attempt}
    lastHUD=-1
  }
  function fromPrivate(door:Doorway){
    const near=nearbyMeal([x,z],district.shops)
    advise('#'+door.number+' is a private home.'+(near?' Food nearby at '+shopTitle(near)+'.':''),3)
    if(near){
      focusedShop=near
      setAction({id:'shop',label:'Walk to '+shopTitle(near),sub:'Food nearby · '+Math.ceil(distance(near.p,[x,z]))+' m'})
    }
  }
  function enter(){
    if(ride||inputs().paused||inputs().conversation)return
    if(approach&&goal===approach.p)return
    if(focusedShop){visitShop(focusedShop);return}
    if(primary?.id==='venue'||primary?.id.startsWith('enter:')){inputs().act(primary.id);return}
    if(!inputs().canEnter){
      const home=privateDoor([x,z],yaw,district.entrances,district.houses)
      if(home)fromPrivate(home)
      else advise('Face a shop door or walk closer to enter.')
      return
    }
    if(distance(address(locKey).at,[x,z])>22){advise('Go back to the door · R to return');return}
    inputs().act('inside')
  }
  function board(mode:Transport,selection?:Parked) {
    if(inputs().paused||inputs().conversation)return
    if(ride){leave();return}
    const collecting=id===18&&mode==='car'&&nearVan(inputs().world)&&!selection
    const sameRide=parked&&(!collecting||!parked.rental)&&parked.mode===mode&&distance(parked.p,[x,z])<18
    const chosenVehicle=mode==='car'&&!collecting?selection??(!sameRide||!parked||distance(parked.p,[x,z])>11?district.parked.find(o=>distance(o.p,[x,z])<2.94):undefined):undefined
    let chosen:VehicleState|undefined
    if(chosenVehicle){
      const without={...district,parked:district.parked.filter(k=>k!==chosenVehicle)}
      if(!legalRoadPosition(chosenVehicle.p,chosenVehicle.angle,mode,without)){
        chosen=riding(mode,[...chosenVehicle.p],chosenVehicle.angle)
        displaced.delete(chosenVehicle.seed)
        chosen.rental=chosenVehicle
        removeCar(chosenVehicle)
      }else if(selection){advise('This car is boxed in. Try another.');return}
    }
    const available={...district,dynamic:response?[...autos.list,...response.boxes]:autos.list}
    if(!chosen&&inputs().guide&&mode==='bike'){
      const p=findRide([x,z],yaw,'car',available)
      if(p)chosen=riding('bike',p.p,p.yaw)
    }
    const startFrom=mode==='bike'&&onTrail(x,z)&&meetAt&&distance(meetAt,[x,z])<12?roadOffset([x,z],yaw,0,-.99):[x,z] as XY
    const clear=sameRide&&parked&&(mode==='car'?readmit(parked.p,parked.yaw,activeBody(id,parked.rental),available):!legalRoadPosition(parked.p,parked.yaw,mode,available))
    chosen??=clear&&parked?parked:findRide(startFrom,yaw,mode,available)
    if(chosen&&id===18&&mode==='car'&&!chosen.rental&&!collecting)chosen.rental={p:[...chosen.p],angle:chosen.yaw,seed:.72}
    if(!chosen){advise(mode==='car'?'Come closer to a street':'Find an open spot');return}
    if(distance(chosen.p,center)>42)loadDistrict(...chosen.p)
    previousEye.copy(camera.position);previousView.copy(camera.quaternion)
    entering=distance(chosen.p,[x,z])<18?.59:.02
    ride=chosen;parked=undefined
    if(ride.mode==='car'){
      ride.body=activeBody(id,ride.rental)
      setOnRoad(ride,district)
    }
    if(cable)cable.root.visible=false
    ride.metres=0;ride.hit=''
    yaw=rotation=chosen.yaw
    ;[x,z]=chosen.p
    pan=headTilt=0
    parking=false
    firstPerson=true
    forgetKeys()
    setAction(null)
    hud.marker.textContent=''
    markerTarget=undefined
    hud.transport(mode)
    advise(mode==='bike'?'Pedal with W · S to slow down':modelsByName[activeBody(id,ride.rental)]+' · '+rateLabel(id===18&&ride.rental?2:id)+(matchMedia('(pointer:coarse)').matches?'':' · W go · S brake · Shift slide'),3.7)
    resize()
    renderer.shadowMap.needsUpdate=true
    destination=''
    lastHUD=-1
    checkpoint(true)
  }

  const setAction = (a: Interact | null) => {
    if (a?.id !== primary?.id || a?.label !== primary?.label || a?.sub!==primary?.sub) hud.action(a)
    primary = a
  }
  function rotate(v: number) {
    if(ride){
      pan=firstPerson?T.MathUtils.clamp(pan+v,-2.33,2.33):Math.atan2(Math.sin(pan+v),Math.cos(pan+v))
      returnLook=time+lookDelay
      return
    }
    if(!firstPerson)walkingCamera.look(time)
    yaw += v
    goal = null
  }
  function zoom(v: number) {
    if(ride&&!firstPerson){
      if(v<0&&zoomCar<=-1.55){switchCamera();zoomCar=0}
      else zoomCar=T.MathUtils.clamp(zoomCar+v,-1.65,6.6)
      return
    }
    if(firstPerson && v>0){boom=4.4;switchCamera()}
    else if(!firstPerson && v<0 && boom<3.1)switchCamera()
    else boom = T.MathUtils.clamp(boom + v, 2.25, 30)
  }
  function interact() {
    if (inputs().paused || inputs().conversation) return
    if(ride){approachOnExit=primary?.id==='park';leave();return}
    if(primary?.id==='meet'){approachDestination();return}
    if(primary?.id==='walking-meet'){goal=null;lastHUD=-1;return}
    if(primary?.id==='shop'&&focusedShop)visitShop(focusedShop)
    else if(primary?.id==='walking-shop'){approach=undefined;goal=null;lastHUD=-1}
    else if (primary) inputs().act(primary.id)
    else if (markerTarget&&markerTarget===lodging?.p)approachHome()
    else if (markerTarget) {
      walkTo(markerTarget,markerTarget===meetAt?2.48:.6)
    }
  }
  function nearby(w: World) {
    const event = meeting(w)
    const request=morningChoice(w)?waitingAt(locKey):undefined
    const group = company(w)
      .filter((p) => p.id !== event?.other && p.id!==request?.id)
      .slice(0, 3)
    const key = [event?.title, request?.action, ...group.map((p) => p.id)].join('|')
    if (key === neighborKey) return
    neighborKey = key
    for (const p of passers){p.busy?.dispose();p.fig.dispose()}
    passers = []
    pickup=request
    pickupFigure=undefined
    walkingToStop=undefined
    if(pickup){
      const {p:pos,id,angle}=pickup
      const fig=makeFigure(id)
      groundShadow(fig.root,.88,.62)
      pickupFigure={fig,id,pos,home:pos,angle,speed:0,busy:greeting(fig,id<0,angle)}
      passers.push(pickupFigure)
      scene.add(fig.root)
    }
    const entry = address(here(w).key),
      r = entry.road
    const angle =
      views[locKey]?.[2] ?? Math.atan2(r.dx * direction, r.dz * direction)
    const [ox, oz] = entry.at
    if (display) {
      display.traverse((o) => {
        if (o instanceof T.Mesh && o.material !== mat.paint) {
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
      disposeGroup(display)
    }
    character = undefined
    display = undefined
    meetAt = undefined
    encounter = event
    if (event) {
      const pos = meetingPoint(
        entry.at,
        angle,
        entry.side * direction,
        district,
      )
      const fig = makeFigure(event.other)
      const facing = Math.atan2(ox - pos[0], oz - pos[1])
      meetAt = pos
      character = fig.root
      groundShadow(fig.root, .87,.56)
      passers.push({
        fig,
        id: event.other,
        pos,
        speed: 0,
        home: pos,
        angle: facing,
      })
      scene.add(fig.root)
      display = meetingProps(event.other, mat.paint)
      const right = direction * entry.side
      const a = pos[0] + Math.cos(angle) * right * 1.07,
        b = pos[1] - Math.sin(angle) * right * 1.07
      display.position.set(a, pavement(a, b, district.roads), b)
      display.rotation.y = facing + 0.29 * right
      scene.add(display)
    }
    const facade=fronts.find(f=>same(here(w).xy,place(f.id).xy))
    const spot=group.length?sidewalkGroup(entry.at,district,facade,meetAt??pickup?.p,coffee):undefined
    for (let i = 0; i < group.length; i++) {
      const d = (event ? 16 : 4.8) + i * 1.65,
        side = i % 2 ? -0.47 : 0.45
      const off = views[locKey] ? side * 6 : side
      const stop=pastime(locKey,i)
      const pos = stop?.pos??spot?.(i,[
        ox + Math.sin(angle) * d - Math.cos(angle) * off,
        oz + Math.cos(angle) * d + Math.sin(angle) * off,
      ])
      if(!pos)continue
      const fig=makeFigure(group[i].id)
      groundShadow(fig.root, .81,.58)
      passers.push({
        fig,
        id: group[i].id,
        pos,
        speed: 0,
        home: pos,
        angle: stop?.angle??Math.atan2(ox-pos[0],oz-pos[1])+(i%2?.29:-.3),
        busy: stop?onTheBeach(fig,group[i].id,stop.angle,stop.item):undefined,
      })
      scene.add(fig.root)
    }
  }
  type District = ReturnType<typeof neighborhood>
  const builder=damage?undefined:districtClient()
  let preparing:
    { center: XY; stage: ReturnType<typeof growDistrict>; area:T.Group } | undefined
  function cancelPreparation(){
    if(preparing)disposeGroup(preparing.area)
    preparing=undefined
  }
  function stream() {
    if (!preparing) return
    const until = performance.now() + profile.stageMs
    do {
      const state = preparing.stage.next()
      if(state.value==='waiting')return
      if (state.done) {
        const [cx, cz] = preparing.center
        preparing = undefined
        if (distance([cx, cz], [x, z]) < 45) {
          loadDistrict(cx, cz, state.value)
          if (!ride&&radar.target) radar.refresh([x, z], district, coffee, meetAt)
        } else disposeGroup(state.value.area)
        return
      }
    } while (performance.now() < until)
  }
  function loadDistrict(px: number, pz: number, built?: District) {
    cancelPreparation()
    if (district) disposeGroup(district.area)
    props.removeFromParent()
    center = [px, pz]
    district = built ?? neighborhood(px, pz, mat,damage?new Map():undefined)
    canvas.dataset.districtBuild=!built?'immediate':built.workerBuilt?'worker':'staged'
    if(wreckage)canvas.dataset.rubble=String(wreckage.apply(district,[px,pz])??0)
    district.signs.restore(inputs().world.downSigns)
    scene.add(district.area)
    repairs.visit(district.roads,district.posts)
    stores.visit(px,pz,inputs().world)
    plaza.visit(px,pz)
    props = new T.Group()
    scene.add(props)
    for(const [group,slot]of rentalCars)if(slot.motion){
      displaced.set(slot.seed,slot)
      motors.release(group)
    }
    rentalCars.clear()
    if(displaced.size)district.parked=district.parked.map(o=>displaced.get(o.seed)??o)
    const occupied=ride??parked
    if(occupied?.rental)removeCar(occupied.rental)
    for (const car of district.parked) {
      if(distance(center,car.p)>121)continue
      spawnParked(car)
    }
    updateFurniture()
    renderer.shadowMap.needsUpdate = true
  }
  function spawnParked(car:Parked){
    const series=parkedModel(car)
    const size=bodies[series]
    const body=motors.make(series,streetColor(series,car.seed),!!car.motion||distance(car.p,center)<57,!!car.motion,Math.floor(car.seed*3447)%8)
    groundShadow(body,size.width*1.81,size.length*1.5)
    rentalCars.set(body,car)
    poseRoad(body,...car.p,car.angle)
    body.getObjectByName('coachwork')!.castShadow=true
    body.userData.mobile=!!car.motion
    props.add(body)
  }
  function updateFurniture() {
    furniture = [...district.furniture]
    if (coffee)
      furniture.push({ name: 'Coffee & a roll', type: 'coffee', p: coffee })
  }
  function relocate(w: World) {
    focusedShop=approach=undefined
    const moved = locKey !== here(w).key
    const exit=steppingOut?.key===here(w).key?steppingOut:undefined
    steppingOut=undefined
    const preserve=(exit||arriving===here(w).key)&&parked
    const keep=preserve?parked:undefined
    const lastStep:XY=[x,z]
    const lastYaw=yaw
    arriving=''
    engage(false)
    trip=undefined
    hud.prompt.textContent=''
    hud.speed.textContent=''
    autos.reset()
    crowds.reset()
    response?.reset()
    ride=parked=undefined
    hud.transport('foot')
    parking=false
    forgetKeys()
    locKey = here(w).key
    const e = address(locKey)
    const r = e.road
    direction =
      ground(...along(r, e.pos + 38)) > ground(...along(r, e.pos - 38)) ? -1 : 1
    ;[x, z] = keep&&distance(lastStep,e.at)<22?lastStep:e.at
    angleStart =
      views[locKey]?.[2] ?? Math.atan2(r.dx * direction, r.dz * direction)
    const sign = direction * e.side,
      view = views[locKey]
    headHeight=0
    headPitch=locKey==='park'?-.133:locKey==='ferry'?-.146:locKey==='square'?-.159:locKey==='field'?-.012:locKey==='hill'?.089:.072
    yaw = angleStart
    tilt =
      locKey === 'hill'
        ? 0.23
        : locKey === 'ferry' || locKey === 'square'
          ? -0.03
          : view
            ? 0.15
            : 0.205
    boom = view ? 6.6 : 5.15
    rotation = avatar.root.rotation.y = angleStart
    goal = null
    phase = 0
    const scenic = [
      'field',
      'hill',
      'pier',
      'picnic',
      'dock',
      'ferry',
    ].includes(locKey)
    stamp=''
    baseFog =
      stopAt(locKey) ? .000253 : locKey === 'hill' ? 0.00012 : scenic ? 0.000192 : 0.00278
    if (scenic && !distant) {
      distant = distantCity(air)
      distant.add(alcatraz(mat.paint))
      if(localSurvey){
        // The cached skyline trees cover the whole city, even on a waterfront start.
        treeSurvey().then(()=>{
          if(!signal.aborted)distant?.add(distantForest(air))
        }).catch(()=>console.warn('Distant tree survey unavailable'))
      }else distant.add(distantForest(air))
      scene.add(distant)
    }

    if(distant)distant.visible=scenic
    if (moved || distance(center, [x, z]) > 10 || !rentalCars.size) loadDistrict(x, z)
    if(damage)[x,z]=clearSpot([x,z],district,damage)
    const obstructed = (a: number, b: number) =>
      collides(district.houses, a, b) ||
      collides(district.houses, a - 0.68, b) ||
      collides(district.houses, a + 0.68, b) ||
      collides(district.houses, a, b - 0.68) ||
      collides(district.houses, a, b + 0.68)

    if (!view)
      for (let i = 0; i < 9; i++) {
        let overlap = false
        for (let t = 0.5; t < 6; t += 0.5)
          if (obstructed(x - Math.sin(yaw) * t, z - Math.cos(yaw) * t)) {
            overlap = true
            break
          }
        if (!overlap) break
        yaw -= sign * 0.07
      }
    lodging=!damage?.has(here(w))&&atHome(w)&&(player(w).hasRoom||![13,18,19].includes(id))?
      findDoorway(e.at,district.entrances,district.houses,id):undefined
    const listing=here(w).listing
    const entry=listing?.kind==='food'?district.shops.find(s=>s.tenants?.includes(listing.code!)):undefined
    restaurant=entry?atCounter(entry,listing?.code):undefined
    if(restaurant)yaw=rotation=avatar.root.rotation.y=Math.atan2(restaurant.center[0]-x,restaurant.center[1]-z)
    addressDoor=listing?.kind==='address'?
      findDoorway(e.at,district.entrances.filter(entry=>entry.number===listing.number),district.houses):undefined
    if(addressDoor)yaw=rotation=avatar.root.rotation.y=Math.atan2(addressDoor.sill[0]-x,addressDoor.sill[1]-z)
    const pumps=listing?.kind==='gas'?stationByCode(listing.code!):undefined
    if(pumps)yaw=rotation=avatar.root.rotation.y=pumps.yaw+Math.PI
    coffee = cartPosition(locKey, e, direction, district)
    updateFurniture()
    kiosk.visible = !!coffee
    if(coffee)kiosk.rotation.y=Math.atan2(x-coffee[0],z-coffee[1])
    if (coffee)
      kiosk.position.set(
        coffee[0],
        pavement(...coffee, district.roads),
        coffee[1],
      )
    exits = [base(w), ...destinations(id).slice(id===18&&base(w).key!=='h18'?0:1)]
      .filter((p) => !same(p.xy, here(w).xy))
      .map((p) => ({ p: address(p.key).at, key: p.key, name: p.name }))
    neighborKey = 'reset'
    nearby(w)
    if (meetAt) {
      const targetAngle = Math.atan2(meetAt[0] - x, meetAt[1] - z)
      if (
        firstPerson||!obstructed(
          x - Math.sin(targetAngle) * boom,
          z - Math.cos(targetAngle) * boom,
        )
      )
        yaw = targetAngle
      rotation = avatar.root.rotation.y = targetAngle
      port = -sign
      const openSide = (s: number) => {
        for (let t = 0.1; t <= 1.05; t += 0.1) {
          const a = x - t * (Math.sin(yaw) * boom + Math.cos(yaw) * s * 1.8)
          const b = z - t * (Math.cos(yaw) * boom - Math.sin(yaw) * s * 1.8)
          if (obstructed(a, b)) return false
        }
        return true
      }
      if (!openSide(port) && openSide(-port)) port *= -1
      offset = port * 1.63
    }
    const facade=fronts.find(f=>same(here(w).xy,place(f.id).xy))
    if(facade&&!meetAt){
      yaw=Math.atan2(facade.center[0]-x,facade.center[1]-z)
      if(canvas.clientWidth<canvas.clientHeight*.75 && facade.id==='grove')yaw+=.198
      if(facade.id==='mission')yaw+=.336
      if(facade.id==='banquet')yaw+=.057
      headPitch=facade.id==='mission'?-.168:facade.id==='hall'?-.182:facade.id==='banquet'?-.104:-.027
    }
    if(locKey==='yard'&&!meetAt){
      yaw=Math.atan2(prizeDoor[0]-x,prizeDoor[1]-z)+(canvas.clientWidth<canvas.clientHeight?.117:.228)
      headPitch=-.019
    }
    const station=stopAt(locKey)
    coach=undefined
    if(cable)cable.root.visible=false
    if(station){
      const dir=station.key==='drumm'?-1:1
      const at=cablePosition(station.x,dir)
      if(!cable){
        cable=cableCar(palette)
        contacts.add(cable.root,4.16,13.1)
        scene.add(cable.root)
      }
      cable.root.visible=true
      cable.pose(station.x,dir,time)
      coach={p:at.p,angle:at.yaw,width:1.27,length:4.81,reason:'Cable car'}
      const look=roadOffset(at.p,at.yaw,-1.13,0)
      yaw=Math.atan2(look[0]-x,look[1]-z)
      headPitch=-.007
    }
    const startPad=roadOffset([x,z],yaw,4.88,0)
    parked=keep??(coach||id===18&&!nearVan(w)?undefined:findRide(startPad,yaw,'car',district))
    if(keep?.rental)removeCar(keep.rental)
    if(keep&&locKey.startsWith('street~')&&!addressDoor&&!restaurant&&!pumps)yaw=lastYaw
    if(exit){
      ;[x,z]=exit.at
      yaw=rotation=avatar.root.rotation.y=exit.angle
      tilt=.163
      headPitch=.074
      parked=keep
    }
    walkingCamera.reset(tilt)
    resize()
    targetStop = 0.43

    destination = ''
    radar.guide([x, z], null)
    setAction(null)
    lastHUD = -1
    lastReach=Infinity
  }
  const start = () => { if(ride){leave();return} relocate(inputs().world);checkpoint(true) }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    presentation = lens.presentation
    renderer.setDrawingBufferSize(w, h, outputRatio(w,h,quality,presentation))
    camera.aspect = w / h
    camera.fov = ride?(firstPerson?(w/h<.76?89:ride.mode==='bike'?77:73):63):firstPerson ? (w/h<0.75?79:66) : w / h > 1.32 ? 59 : w / h < 0.7 ? 69 : 62
    if(firstPerson&&!ride) {
      const preset:Record<string,number>={hill:31,field:43,pier:51,shore:53,ferry:62,square:65,hall:69,banquet:72,w23:72}
      camera.fov=(preset[locKey]??66)*(w/h<.75?1.204:1)
    }
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  const drag = { x: 0, y: 0, id: -1, dist: 0 }
  const onKey = (e: KeyboardEvent) => {
    if (
      inputs().paused || inputs().flight ||inputs().scope||inputs().chase||
      inputs().conversation ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      /INPUT|TEXTAREA|SELECT/.test((e.target as Element)?.tagName)
    )
      return
    if (
      ![
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyQ',
        'KeyE',
        'KeyR',
        'KeyF',
        'KeyC',
        'KeyB',
        'KeyT',
        'KeyG',
        'KeyJ','KeyH','KeyP',
        'Enter',
        'Space',
        'ArrowUp',
        'ArrowLeft',
        'ArrowRight',
        'ArrowDown',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    )
      return
    if(e.code==='KeyH'&&!e.repeat)hide()
    if(e.code==='KeyP'&&!e.repeat)photograph()
    if(e.code==='KeyF'&&!e.repeat)board('car')
    if(e.code==='KeyG'&&!e.repeat)assist()
    if(e.code==='Enter'){
      if((e.target as Element)?.closest?.('button,a,[role=button]'))return
      if(!e.repeat)enter()
    }
    if(e.code==='KeyJ'&&!e.repeat&&ride?.mode==='car'){
      advise(inputs().radio?'Radio off':'Now playing · Sunday, Side A')
      inputs().toggleRadio()
    }
    if(e.code==='KeyT'&&!e.repeat)weather()
    if(e.code==='KeyB'&&!e.repeat)board('bike')
    if(e.code==='KeyC'&&!e.repeat)switchCamera()
    if (e.code === 'KeyE' && !e.repeat) interact()
    if (e.code === 'KeyR' && !e.repeat) start()
    keys.add(e.code)
    e.preventDefault()
  }
  window.addEventListener('keydown', onKey, { signal })
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&clean()){hide();e.preventDefault();e.stopPropagation()}
  },{signal,capture:true})
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal })
  window.addEventListener(
    'blur',
    () => {
      forgetKeys()
      checkpoint(true)
    },
    { signal },
  )
  // A street label can slide under a fingertip while turning. Share
  // the look gesture and reserve its click for a stationary tap.
  const beginLook = (e:PointerEvent) => {
      if (inputs().paused || inputs().conversation || drag.id!==-1) return
      const target=e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)
      Object.assign(drag, {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        dist: 0,
      })
    }
  const turnLook = (e:PointerEvent) => {
      if (drag.id !== e.pointerId) return
      const {left:dx,up:dy}=lookDrag(e.clientX-drag.x,e.clientY-drag.y,e.pointerType)
      rotate(dx*.0065)
      if(ride)headTilt=T.MathUtils.clamp(headTilt-dy*.004,-.56,.65)
      else if(firstPerson)headPitch=T.MathUtils.clamp(headPitch-dy*.004,-1.24,1.31)
      else tilt=T.MathUtils.clamp(tilt-dy*.004,-.11,1.18)
      drag.x = e.clientX
      drag.y = e.clientY
      drag.dist += Math.abs(dx) + Math.abs(dy)
    }
  const endLook=(e:PointerEvent)=>{
    if(e.pointerId!==drag.id)return
    if(!ride&&!firstPerson&&drag.dist>6)walkingCamera.look(time)
    drag.id=-1
  }
  for(const surface of [canvas,hud.marker]){
    surface.addEventListener('pointerdown',beginLook,{signal})
    surface.addEventListener('pointermove',turnLook,{signal})
    surface.addEventListener('lostpointercapture',endLook,{signal})
    surface.addEventListener('pointercancel',endLook,{signal})
  }
  hud.marker.addEventListener('pointerup',endLook,{signal})
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (drag.id !== e.pointerId) return
      endLook(e)
      if(drag.dist<=6&&clean()){hide();return}
      if (drag.dist > 6||ride) return
      const r = canvas.getBoundingClientRect()
      const uv = new T.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      )
      const cast = new T.Raycaster()
      cast.setFromCamera(uv, camera)
      const ray = cast.ray
      if(pickup&&pickupFigure&&distance([x,z],pickup.p)<24&&cast.intersectObject(pickupFigure.fig.root,true).length){
        if(distance([x,z],pickup.p)<3.34)inputs().act(pickup.action)
        else approachDestination()
        return
      }
      const under=stores.layer.children.find(o=>o.visible&&o.position.distanceTo(camera.position)<28&&cast.intersectObject(o,true).length)
      if(under){
        const front=fronts.find(f=>f.id===under.name)!
        const site=venues.find(e=>e.venue===front)
        const letter=front.id==='grove'&&canLetter(inputs().world)&&same(here(inputs().world).xy,place(front.id).xy)
        if(site&&!letter&&distance(site.p,[x,z])<25){
          visitShop(site)
        }else if(distance(front.center,[x,z])<8.7){
          const w=inputs().world
          if(same(here(w).xy,place(front.id).xy))inputs().act(front.id==='grove'&&canLetter(w)?'letter':'venue')
          else inputs().act('enter:'+front.id)
        }else{goal=front.door;targetStop=1.071}
        return
      }
      if(coffee&&distance(coffee,[x,z])<25&&cast.intersectObject(kiosk,true).length){
        if(distance(coffee,[x,z])<3.34)inputs().act('street:coffee')
        else {goal=coffee;targetStop=1.86}
        return
      }
      if(cable?.root.visible&&coach&&distance(coach.p,[x,z])<13&&cast.intersectObject(cable.root,true).length){
        inputs().act('board:cable')
        return
      }
      if(parked&&distance(parked.p,[x,z])<18&&cast.intersectObject(parked.mode==='car'?transport.car:transport.root,true).length){
        board(parked.mode)
        return
      }
      const visible=Array.from(rentalCars.keys()).filter(car=>distance(rentalCars.get(car)!.p,[x,z])<12)
      const hit=cast.intersectObjects(visible,true).find(o=>o.object.name==='coachwork'||o.object.name==='windows')
      if(hit){
        const slot=rentalCars.get(hit.object.parent as T.Group)
        if(slot){board('car',slot);return}
      }
      if(lodging&&distance(lodging.p,[x,z])<22){
        const origin=lodging.sill
        const front=new T.Plane().setFromNormalAndCoplanarPoint(
          new T.Vector3(Math.sin(lodging.yaw),0,Math.cos(lodging.yaw)),
          new T.Vector3(origin[0],lodging.height,origin[1]))
        const pt=ray.intersectPlane(front,new T.Vector3())
        if(pt&&pt.y>=lodging.height-.43&&pt.y<lodging.height+2.54&&
          distance([pt.x,pt.z],origin)<1.055&&!acrossWall([x,z],lodging.p,district.houses)){
          if(distance(lodging.p,[x,z])<1.62)enter()
          else approachHome()
          return
        }
      }
      const shop=pickWindow(ray,district.shops,[x,z],district.houses)
      if(shop){visitShop(shop);return}
      const home=pickWindow(ray,district.entrances,[x,z],district.houses)
      if(home){fromPrivate(home);return}
      for (let t = 0.3; t < 85; t += 0.28) {
        const v = ray.at(t, new T.Vector3())
        if (v.y < ground(v.x, v.z) + 0.2) {
          targetStop = 0.43
          walkTo([v.x,v.z],.43)
          break
        }
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'wheel',
    (e) => {
      if(inputs().paused||inputs().conversation||e.ctrlKey||e.metaKey||e.altKey)return
      e.preventDefault()
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY))rotate(lookDrag(-e.deltaX,0,'mouse').left*.004)
      else if(e.deltaY)zoom(Math.sign(e.deltaY)*Math.min(.85, Math.abs(e.deltaY)*.012))
    },
    { passive: false, signal },
  )
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      hud.error()
    },
    { signal },
  )
  let lastArea:XY=[Infinity,Infinity]
  function updateHUD(w: World) {
    const guide = inputs().guide
    if (guide !== destination) {
      destination = guide
      if(!guide)engage(false)
      navigate(guide)
      if(!ride)radar.guide(
        [x, z],
        guide ? address(guide).at : null,
        district,
        coffee,
        meetAt,
      )
    }
    if(ride&&trip&&!following){
      const delta=track(trip,[x,z])
      if(delta>7&&time-lastPlan>1.35)navigate(guide)
    }
    if(ride&&trip) {
      radar.path=[[x,z],...trip.line.slice(trip.position+1)]
      const tip=cue(trip)
      nowTurning=tip.arrow+'  '+tip.instruction+' · '+tip.street
      if(hud.prompt.textContent!==nowTurning)hud.prompt.textContent=nowTurning
      hud.meters.textContent=miles(trip.length-trip.progress)+(trip.lastWalk>22?' + walk':'')
    }else if (guide && radar.target) {
      const d = distance(radar.target, [x, z])
      hud.meters.textContent =
        d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'
    }
    if(!ride||!trip){nowTurning='';hud.prompt.textContent=''}
    radar.draw(
      x,
      z,
      yaw,
      district.roads,
      address(locKey).at,
      exits.map((e) => e.p),meetAt,parked?.p,coffee,
    )
    const near = nearest(x, z, district.roads)
    const streetName = damage&&inYard(x,z)?'Breakwater Yard':
      onTrail(x, z) && near.dist > near.road.width
        ? 'Panhandle Trail'
        : near.dist > 22 &&
            views[locKey] &&
            distance([x, z], address(locKey).at) < 150
          ? here(w).name
          : near.road.name
    if (streetName !== closestStreet || distance(lastArea,[x,z])>60) {
      lastArea=[x,z]
      hud.street(streetName,districtName(lastArea))
      closestStreet = streetName
    }
    focusedShop=undefined
    const range=pickup?distance([x,z],pickup.p):Infinity
    if(ride){
      const bill=travelCost(w,ride.mode,Math.round(ride.metres),id===18&&!!ride.rental)
      hud.speed.textContent=Math.round(Math.abs(ride.speed)*2.23694)+(ride.speed<-.01?' mph · R':' mph')+(ride.metres>16?' · '+bill.minutes+' min':'')+(bill.units?' · '+(ride.mode==='car'?'$'+bill.units:'−'+bill.units+' energy'):'')
      const filling=ride.mode==='car'&&service([x,z],5.4)
      if(filling&&(!guide||guide===locKey||place(guide).listing?.code===filling.code)){
        setAction({id:'park',label:'Park at '+filling.site.label,sub:'Get out at the pump'})
      }else if(!guide&&locKey.startsWith('street~')&&distance([x,z],address(locKey).at)<22){
        setAction({id:'park',label:'Park at '+here(w).name,sub:'Get out here'})
      }else if(pickup&&range<26&&!guide){
        setAction({id:'park',label:'Meet '+pickup.who,sub:'Park and get out'})
      } else if(atStop()){
        setAction({id:'park',label:'Park & visit '+place(guide).name,sub:trip&&trip.lastWalk>22?miles(trip.lastWalk)+' on foot':'Get out here'})
      } else setAction(null)
      if (hud.marker.textContent) hud.marker.textContent=''
      markerTarget=undefined
      return
    }
    const candidates: { p: XY; action: Interact; range: number }[] = []
    if (meetAt && encounter)
      candidates.push({
        p: meetAt,
        range: 3.52,
        action: {
          id: 'encounter',
          label: 'Talk to ' + person(encounter.other).name,
          sub: encounter.title,
        },
      })
    for (const o of passers)
      if (o!==pickupFigure && o.id!==undefined && o.id !== encounter?.other && (!goal || goal !== meetAt) &&
        distance(o.pos,[x,z])<38 && !acrossWall([x,z],o.pos,district.houses))
        candidates.push({
          p: o.pos,
          range: 3.4,
          action: {
            id: 'talk:' + o.id,
            label: 'Talk to ' + person(o.id).name,
            sub: 'Conversation',
          },
        })
    for (const f of furniture)
      candidates.push({
        p: f.p,
        range: 3.35,
        action: {
          label: f.name,
          id: 'street:' + f.type,
          sub:
            f.type === 'coffee'
              ? '$4 · 10 min'
              : f.type === 'seat'
                ? '15 min'
                : f.type==='paper'?'5 min':'$'+foodCost[f.type]+' · 15 min',
        },
      })
    if(guide.startsWith('street~')){
      const at=address(guide).at
      candidates.push({p:at,range:6,action:{id:'enter:'+guide,label:'Arrive at '+place(guide).name,sub:'End directions'}})
    }
    for (const e of exits)
      candidates.push({
        p: e.p,
        range: 8,
        action: {
          id: 'enter:' + e.key,
          label: 'Visit ' + e.name,
          sub: 'On foot',
        },
      })
    if(locKey==='mission')for(const [i,[a,b,t]]of marketBooths.entries()){
      const p=missionCorner.at(a+Math.sin(t)*1.26,b+Math.cos(t)*1.26)
      if(distance([x,z],p)>6.4)continue
      const option=sale(w,i)
      if(!option)continue
      const {id,label,cost,minutes}=option
      candidates.push({p,range:2.76,action:{id,label,sub:(cost?'$'+(-cost):'Free')+' · '+minutes+' min'}})
    }
    const from = distance([x, z], address(locKey).at)
    if(coach&&cable?.root.visible)candidates.push({
      p:coach.p,range:11.5,
      action:{id:'board:cable',label:'Board cable car',sub:'$8 · To '+(locKey==='drumm'?'Van Ness':'Drumm')+' · Get off at any stop'}
    })
    const door=fronts.find(f=>!damage?.closed.has(f.id)&&same(here(w).xy,place(f.id).xy))
    const offer=door?.id==='grove'&&canLetter(w)
    if(offer)candidates.push({p:door.door,range:9.6,action:{id:'letter',label:'Paint the missing F',sub:w.flags.deposit?'$60 left on delivery':'$90 sign order'}})
    if(door&&distance(door.door,[x,z])<4){
      candidates.push({p:door.door,range:4,action:{id:'venue',label:'Enter '+place(door.id).name,sub:'Look around'}})
    }
    if(locKey==='ferry'){
      for(const u of [-9.8,-4.9,0,4.9,9.8]){
        const p=ferryBlock.at(u,24.35)
        if(distance([x,z],p)<=10.35)candidates.push({p,range:10.35,action:{id:'venue',label:'Enter the marketplace',sub:'Ferry Building'}})
      }
    }
    if(distance([x,z],prizeDoor)<26)candidates.push({p:prizeDoor,range:3.19,action:{id:'claw',label:'Play the claw machine',sub:'Penny Palace'}})
    if(locKey==='pier'&&from<19)candidates.push({p:address(locKey).at,range:19,action:{id:'watch',label:'Borrow binoculars',sub:player(w).marks.pier===Math.floor(w.now/1440)?'Look again':'35 min · Free'}})
    if(locKey==='shore'&&from<16)candidates.push({p:address(locKey).at,range:16,action:{id:'fly',label:'Fly a borrowed kite',sub:player(w).marks.shore===Math.floor(w.now/1440)?'Practice':'35 min · Free'}})
    if(locKey==='field'){
      const played=player(w).marks[w.lead===1?'routine':'lastRace']===Math.floor(w.now/1440)
      candidates.push({p:waiting,range:12,action:{id:'race',label:'Call the dog races',sub:played?'Play again':w.lead===1?'55 min · Free':'35 min · Free'}})
    }
    if (locKey!=='yard'&&locKey!=='field'&&!coach && from < 3 && !locKey.startsWith('street~') && (!encounter || guide))
      candidates.push({
        p: address(locKey).at,
        range: 3,
        action: { label: here(w).name, id: 'inside', sub: 'Look around' },
      })
    const alignment=(p:XY)=>Math.cos(yaw-Math.atan2(p[0]-x,p[1]-z))
    const facingDoor=lodging&&distance(lodging.p,[x,z])<18&&
      alignment(lodging.sill)>.905&&(!meetAt||alignment(lodging.sill)>alignment(meetAt)+.00014||goal===lodging.p)&&
      !acrossWall([x,z],lodging.p,district.houses)
    const latch=lodging&&facingDoor?{
      p:lodging.p,range:1.614,action:{id:'inside',label:'Go home',sub:'#'+lodging.number+' · '+base(w).name},
      d:distance(lodging.p,[x,z])}:undefined
    const closest = candidates
      .map((c) => ({ ...c, d: distance(c.p, [x, z]) }))
      .sort((a, b) => a.d - b.d)
    const actionable =
      closest.find((c) => c.action.id === 'enter:' + guide && c.d < c.range) ??
      closest.find(c=>c.action.id==='letter'&&c.d<c.range)??
      closest.find(c=>c.action.id==='board:cable'&&c.d<c.range) ??
      (latch&&latch.d<latch.range?latch:undefined)??
      closest.find((c) => c.action.id === 'encounter' && c.d < c.range) ??
      (goal === meetAt ? undefined : closest.find((c) => c.d < c.range))
    if(approach&&goal===approach.p){
      setAction({id:'walking-shop',label:'Walking to '+entryName(approach.door),sub:Math.ceil(distance([x,z],approach.p))+' m · Cancel'})
      markerTarget=undefined
      hud.marker.textContent=''
      return
    }
    if(restaurant&&!guide){
      const d=distance([x,z],restaurant.p)
      if(goal&&goal===walkingToStop){
        setAction({id:'walking-meet',label:'Walking to '+shopTitle(restaurant),sub:Math.ceil(d)+' m · Cancel'})
        hud.marker.textContent=''
        markerTarget=undefined
        return
      }
      if(!goal&&d<26&&(d<2.1||from<6.2||parked&&distance(parked.p,[x,z])<3.23||alignment(restaurant.sill)>.952)&&
        !acrossWall([x,z],restaurant.p,district.houses)){
        focusedShop=restaurant
        const verb=restaurant.stall?'Order at ':d<1.73?'Enter ':'Walk to '
        setAction({id:'shop',label:verb+shopTitle(restaurant),
          sub:d<1.73?(restaurant.stall?'Walk-up counter':'Open · Come inside'):(Math.ceil(d)+' m · '+(restaurant.stall?'Walk-up counter':'Restaurant'))})
        hud.marker.textContent=''
        markerTarget=undefined
        return
      }
    }
    const fuel=service([x,z],5.64)
    if(fuel&&!goal&&!guide){
      const available=!!parked&&parked.mode==='car'&&distance(parked.p,fuel.middle)<8.7&&(!parked.rental||id!==18)&&activeBody(id,parked.rental)!=='electric'&&!carShare(id)
      setAction({id:'pump:'+fuel.code+':'+(available?'car':'shop'),label:available?'Pay at pump':fuel.site.label,sub:available?fuel.site.label:'Coffee and snacks'})
      hud.marker.textContent=''
      markerTarget=undefined
      return
    }
    const site=streetShop([x,z],yaw,venues,district.houses)
    const nearbyDoor=site??streetShop([x,z],yaw,district.shops,district.houses)
    const privateEntry=!nearbyDoor&&!facingDoor&&(!actionable||locKey.startsWith('street~'))?
      privateDoor([x,z],yaw,district.entrances,district.houses):undefined
    const food=privateEntry?nearbyMeal([x,z],district.shops):undefined
    focusedShop=nearbyDoor??food
    if(addressDoor&&!guide&&(!goal||goal===walkingToStop)&&!site){
      const d=distance([x,z],addressDoor.sill)
      if(d>3.79&&d<32&&!acrossWall([x,z],addressDoor.sill,district.houses)){
        focusedShop=undefined
        setAction({id:goal?'walking-meet':'meet',label:(goal?'Walking to ':'Walk to ')+here(w).name,
          sub:Math.ceil(d)+' m · '+(goal?'Cancel':'Front door')})
        hud.marker.textContent=''
        markerTarget=undefined
        return
      }
      if(d<=3.79&&privateEntry===addressDoor)focusedShop=undefined
    }
    if(pickup&&!guide&&range<26&&!acrossWall([x,z],pickup.p,district.houses)&&(
      walkingToStop&&goal===walkingToStop||!goal&&(range<3.34||!actionable&&!site||!!parked&&distance(parked.p,[x,z])<3.1))){
      focusedShop=undefined
      const sub=Math.ceil(range)+' m'
      if(goal)setAction({id:'walking-meet',label:'Walking to '+pickup.who,sub:sub+' · Cancel'})
      else if(range>3.34)setAction({id:'meet',label:'Meet '+pickup.who,sub:sub+' · Walk over'})
      else setAction(locKey==='ferry'?
        {id:pickup.action,label:'Take the airport fare',sub:'Ask Denise to open · 1h 5m · +$48'}:
        {id:pickup.action,label:'Help Denise set up',sub:'Decline the fare · 35 min'})
      hud.marker.textContent=''
      markerTarget=undefined
      return
    }else if(focusedShop&&(!actionable||!['letter','inside','encounter','venue','board:cable','claw'].includes(actionable.action.id)&&(site||!actionable.action.id.startsWith('enter:')))){
      const d=distance([x,z],focusedShop.p)
      const label=entryName(focusedShop)
      const kind='venue' in focusedShop?'Entrance':businesses[focusedShop.slot%12]
      setAction({id:'shop',label:('stall' in focusedShop&&focusedShop.stall?'Order at ':d<1.7?'Enter ':'Walk to ')+label,sub:privateEntry?
        '#'+privateEntry.number+' is private · Food '+Math.ceil(d)+' m away':kind+(d<1.7?' · Open':' · '+Math.ceil(d)+' m')})
    }else {
      focusedShop=undefined
      setAction(actionable?.action ?? null)
    }
    const marker = (!guide&&latch&&latch.d>=latch.range?latch:undefined)??
      ((!guide &&
        closest.find(
          (c) => c.action.id === 'encounter' && c.d >= c.range && c.d < 65,
        )) ||
      (closest.find(
        (c) => c.action.id === 'enter:' + guide && c.d > c.range && c.d < 100,
      ) ??
        closest.find(
          (c) =>
            c.d >= c.range &&
            c.d < 38 &&
            c.action.id !== 'inside' &&
            c.action.id !== 'street:seat' &&
            c.action.id !== 'street:paper',
        )))
    markerTarget = marker?.p
    if (marker) {
      const personal = marker.action.id === 'encounter'
      const speaking=marker.action.id.startsWith('talk:')
      const v = new T.Vector3()
      if(marker===latch&&lodging)v.set(lodging.sill[0],lodging.height+1.534,lodging.sill[1])
      else v.set(...surface(...marker.p,personal?2.65:speaking?2.14:3.05))
      v.project(camera)
      if (v.z > 0 && v.z < 1 && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.76) {
        hud.marker.style.setProperty('--point', (v.x + 1) * 50 + 'vw')
        hud.marker.style.top = (1 - v.y) * 50 + '%'
        const text = (marker===latch&&lodging?'Home · #'+lodging.number:marker.action.label) + ' · ' + Math.ceil(marker.d) + ' m'
        if (hud.marker.textContent !== text) hud.marker.textContent = text
        hud.marker.dataset.type = personal ? 'story' : 'place'
        hud.marker.onclick = (e) => {
          if(e.detail&&drag.dist>6)return
          if(marker===latch){approachHome();return}
          walkTo(marker.p,personal?2.49:marker.action.id==='street:coffee'?1.92:0.9)
          if (personal) setAction(null)
        }
        return
      }
    }
    if (hud.marker.textContent) hud.marker.textContent = ''
    markerTarget = undefined
  }
  function render(now: number) {
    if (signal.aborted) return
    frame = requestAnimationFrame(render)
    const { world: w, paused,indoors } = inputs()
    // A newly selected life can start directly in a conversation. Draw the
    // correct street once behind it before suspending the simulation.
    const still=paused&&!indoors&&(!canvas.dataset.ready||outsideAt>=0||locKey!==here(w).key||stamp!==w.step+'-'+w.now)
    if (
      paused&&!still ||
      (inputs().scope?.pause&&!inputs().scope?.shot) ||
      document.hidden ||
      !canvas.clientWidth ||
      !canvas.clientHeight
    ) {
      keys.clear()
      goal = null
      last = now
      return
    }
    const dt = still?0:Math.min(0.09, (now - last) * 0.001)
    if (!still&&dt < 0.015) return
    if(still)forgetKeys()
    outsideAt=-1
    last = now
    time += dt
    const live = inputs()
    if(arrival!==live.arrival){
      arrival=live.arrival
      restored=false
      arriving=''
      entering=pan=headTilt=0
      headHeight=0
      focusIndex=-1
      hud.message('')
    }
    if (here(w).key !== locKey || live.refocus !== focusIndex) {
      focusIndex = live.refocus
      relocate(w)
    }
    if(!restored)restore()
    if(approachOnExit&&!ride){
      approachOnExit=false
      approachDestination()
    }
    if(!live.guide&&following)engage(false)
    if(live.departure&&live.departure.stamp!==lastDeparture){
      lastDeparture=live.departure.stamp
      if(live.departure.stop)leave()
      else if(!ride){
        board(live.departure.mode)
        if(live.departure.chase){
          entering=0
          firstPerson=false
          resize()
        }
      }
      else if(ride.mode!==live.departure.mode)advise('Park first to change vehicles')
    }
    if(lastMessage&&time>messageUntil){lastMessage='';hud.message('')}
    const talking = live.conversation
    if(live.flight||live.scope||live.chase){forgetKeys();if(following)engage(false)}
    if (talking) {
      keys.clear()
      goal = null
      stick[0] = stick[1] = 0
    }
    conversationMix +=
      (Number(talking) - conversationMix) * (1 - Math.exp(-dt * 7))
    if (!talking && conversationMix < 0.005) conversationMix = 0
    air.uniforms.oceanTime.value = time
    if (presentation !== lens.presentation) { resize(); frames = dropped = 0 }
    if (presentation === 'auto' && !talking && now - beforeFrame > 2000) {
      frames++
      if (dt > 0.035) dropped++
      if (frames === 72) {
        const next = dropped > 47 ? Math.max(0.62, quality * 0.83) : quality
        if (quality !== next) {
          quality = next
          resize()
        }
        frames = dropped = 0
      }
    }
    if(live.weather!==conditionsIndex){conditionsIndex=live.weather;stamp=''}
    if (stamp !== w.step + '-' + w.now) {
      stamp = w.step + '-' + w.now
      stores.visit(x,z,w)
      nearby(w)
      night=lighting(w.now,conditionsIndex,air,atmosphere,sun,light,baseFog)
      renderer.shadowMap.needsUpdate=true
      hud.status.dataset.weather=String(conditionsIndex)
      lastHUD = -1
    }
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const walkingView=!ride&&!firstPerson&&!live.flight&&!live.scope&&!live.chase
    if(!ride&&keys.has('KeyQ')){
      const turn=dt*1.54
      if(walkingView)walkingCamera.look(time)
      yaw+=turn
    }
    let forward =
        down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + stick[1],
      right = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick[0]
    let vx = Math.sin(yaw) * forward - Math.cos(yaw) * right,
      vz = Math.cos(yaw) * forward + Math.sin(yaw) * right
    if (forward || right) goal = null
    if(approach&&goal!==approach.p)approach=undefined
    const framedWalk=!!goal&&(!!approach||goal===lodging?.p||goal===prizeDoor||goal===walkingToStop)
    if(framedWalk)walkingCamera.reset()
    if(approach){
      const {p,door,last}=approach
      const d=distance([x,z],p)
      if(d<.49&&!acrossWall([x,z],door.p,district.houses)){
        crossThreshold(door)
        return
      }
      if(distance(last,[x,z])<.046)approach.wait+=dt
      else {approach.last=[x,z];approach.wait=0}
      if(approach.wait>1.3){
        const attempt=approach.attempt+1
        goal=null;approach=undefined
        if(d<1.72||attempt<3)visitShop(door,attempt)
        else advise('The way is blocked. Step closer to '+entryName(door)+'.')
      }
      const target=doorPath[0]??door.sill
      const angle=Math.atan2(target[0]-x,target[1]-z)-yaw
      yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*7))
      headPitch+=(.05-headPitch)*(1-Math.exp(-dt*6))
    }
    if (goal) {
      if(goal===lodging?.p){
        const approach=Math.atan2(lodging.sill[0]-x,lodging.sill[1]-z)-yaw
        yaw+=Math.atan2(Math.sin(approach),Math.cos(approach))*(1-Math.exp(-dt*13))
      }
      if(goal===prizeDoor&&drag.id===-1){
        const angle=Math.atan2(clawWindow[0]-x,clawWindow[1]-z)-yaw
        yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*10.7))
        headPitch+=(.052-headPitch)*(1-Math.exp(-dt*5))
      }
      if(lookAtStop&&goal===walkingToStop){
        const a=Math.atan2(lookAtStop[0]-x,lookAtStop[1]-z)-yaw
        yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*6.3))
        headPitch+=(.08-headPitch)*(1-Math.exp(-dt*5))
      }
      const threshold=goal===walkingToStop||goal===lodging?.p||goal===counter||goal===approach?.p
      if(threshold)while(doorPath.length&&distance(doorPath[0],[x,z])<.016)doorPath.shift()
      const waypoint=threshold&&doorPath.length?doorPath[0]:goal
      vx = waypoint[0] - x
      vz = waypoint[1] - z
      if (waypoint===goal&&Math.hypot(vx, vz) < targetStop) {
        if(lookAtStop&&goal===walkingToStop){
          rotation=Math.atan2(lookAtStop[0]-x,lookAtStop[1]-z)
          if(addressDoor)advise(here(w).name+' · Private residence',3.6)
        }
        goal = null
        vx = vz = 0
      }
    }
    const mag = Math.hypot(vx, vz)
    let moving = false
    const streetObjects:Box[]=[]
    if(coach&&cable){
      const station=stopAt(locKey)!
      if(!ride&&(!parked||!overlaps(parked.p,parked.yaw,2.6,1.1,coach))){
        cable.root.visible=distance([x,z],coach.p)<93
        if(cable.root.visible){
          cable.pose(station.x,station.key==='drumm'?-1:1,time)
          streetObjects.push(coach)
        }
      }else cable.root.visible=false
    }
    if(!ride&&parked)streetObjects.push(chassis(parked))
    for(const o of passers)if(!o.yielded&&distance(o.pos,[x,z])<38)streetObjects.push({
      p:o.pos,angle:o.angle,width:.29,length:.26,reason:'Pedestrian',
      onYield:hit=>{o.yielded=hit;o.speed=0}
    })
    if(coffee)streetObjects.push({p:roadOffset(coffee,kiosk.rotation.y,-.19,0),angle:kiosk.rotation.y,width:.963,length:.765,reason:'Coffee cart'})
    if(response){
      const focus:Box=ride?chassis(ride):{p:[x,z],angle:yaw,width:.38,length:.33,reason:'Pedestrian'}
      response.tick(dt,time,district,[focus,...streetObjects,...autos.list,...crowds.people],reducedMotion.matches)
      streetObjects.push(...response.boxes)
    }
    const collisionScene={...district,dynamic:[...streetObjects,...autos.list,...crowds.people]}
    if(ride) {
      if(time>returnLook&&drag.id===-1&&(!clean()||firstPerson)){
        pan*=Math.exp(-dt*4.8)
        headTilt*=Math.exp(-dt*4.8)
      }
      if(keys.has('KeyQ'))pan=1.31
      const gas=parking?0:forward+pedal.throttle
      const turn=-(right+pedal.turn)
      const handbrake=ride.mode==='car'&&(pedal.handbrake||keys.has('ShiftLeft')||keys.has('ShiftRight'))
      const brake=parking||pedal.brake||keys.has('Space')
      const wet=conditionsIndex===5||air.uniforms.raining.value>.5
      if(following&&(brake||handbrake||turn||gas||!trip||live.guide!==destination))engage(false)
      if(following&&trip){
        const done=followLane(ride,trip,collisionScene,dt,wet)
        stalled=ride.hit?stalled+dt:0
        if(done){
          engage(false)
          advise('Arrived · Get out to visit '+place(live.guide).name,3)
        }else if(stalled>5.5){
          engage(false)
          advise('Route blocked · Steer around or press G to retry',3)
        }else if(stalled>1.05&&lastMessage!=='Waiting for a gap')advise('Waiting for a gap',1.5)
      }else{
        drive(ride,{gas,turn,brake,wet,handbrake},collisionScene,dt)
        if(ride.hit&&ride.mode==='bike'&&lastMessage!==ride.hit+' · Reverse or steer away')advise(ride.hit+' · Reverse or steer away',1.8)
      }
      ;[x,z]=ride.p
      yaw=ride.yaw
      moving=speedOf(ride)>.05
      const contacts=ride.gearbox?.contacts
      if(contacts?.length){
        const token=contactToken(contacts.splice(0,4))
        const bill=incident(w,token)
        checkpoint(true)
        live.act(token)
        hud.report(bill.notice)
      }else if(parking&&speedOf(ride)<.21)leave()
    } else if (mag > (goal ? .001 : .07)) {
      const speed = Math.min(goal?mag:Infinity,(down('ShiftLeft', 'ShiftRight') ? 6.5 : 3.2) * dt)
      const ax = (vx / mag) * speed,
        az = (vz / mag) * speed
      let ox = x,
        oz = z
      ;[x, z] = walkStep([x, z], [ax, az], {...district,dynamic:[...streetObjects,...autos.list]}, coffee)
      if(goal===walkingToStop){
        if(x!==ox||z!==oz)blockedUntil=0
        else if(!blockedUntil)blockedUntil=time+.25
        else if(time>=blockedUntil){
          if(++stopRetries<4)approachDestination(true)
          else {goal=null;advise('The path is blocked. Step closer and try again.')}
        }
      }else if (x === ox && z === oz&&!approach) goal = null
      if (
        meetAt &&
        distance(meetAt, [x, z]) < 1.1 &&
        distance(meetAt, [x, z]) < distance(meetAt, [ox, oz])
      ) {
        x = ox
        z = oz
        goal = null
      }
      moving = x !== ox || z !== oz
      phase += Math.hypot(x - ox, z - oz) * 3.35
      rotation = Math.atan2(vx, vz)
    }
    if(!preparing&&distance(center,[x,z])>45){
      const area=new T.Group()
      preparing={center:[x,z],area,stage:growDistrict(x,z,mat,damage?new Map():undefined,builder,area)}
    }
    stream()
    const y = onStep(district.stairs,x,z,pavement(x, z, district.roads))
    if (talking && meetAt) rotation = Math.atan2(meetAt[0] - x, meetAt[1] - z)
    const difference = rotation - avatar.root.rotation.y
    avatar.root.rotation.y +=
      Math.atan2(Math.sin(difference), Math.cos(difference)) *
      (1 - Math.exp(-dt * 14))
    if(walkingView&&!framedWalk&&!conversationMix&&!talking&&drag.id===-1&&!clean()){
      walkingCamera.drive(forward,right,moving,time,dt)
      const view=walkingCamera.follow(yaw,tilt,avatar.root.rotation.y,time,dt)
      if(view){yaw=view.yaw;tilt=view.tilt}
    }
    avatar.root.position.set(x, y, z)
    hud.status.dataset.x = x.toFixed(2)
    hud.status.dataset.z = z.toFixed(2)
    hud.status.dataset.moving = String(moving)
    shade.position.set(x, y + 0.03, z)
    avatar.step(moving ? phase : time, moving, !!down('ShiftLeft','ShiftRight'))

    if(district.signs.tick(dt))renderer.shadowMap.needsUpdate=true
    const observer:Box=ride?chassis(ride):{p:[x,z],angle:yaw,width:.38,length:.33,reason:'Pedestrian'}
    for (const [i, o] of passers.entries()) {
      if(o.yielded){
        const done=respond(o.fig,o.pos,o.angle,o.yielded,dt,time,district,observer,
          (px,pz)=>onStep(district.stairs,px,pz,pavement(px,pz,district.roads)))
        if(done)o.yielded=undefined
        continue
      }
      if (o.speed) {
        const t = ((time * o.speed + 34) % 68) - 34
        o.pos = [
          o.home[0] + Math.sin(o.angle) * t,
          o.home[1] + Math.cos(o.angle) * t,
        ]
      }
      o.fig.root.position.set(
        o.pos[0],
        onStep(district.stairs,...o.pos,pavement(...o.pos, district.roads)),
        o.pos[1],
      )
      if(o.busy){o.busy.update(time,dt,Math.atan2(x-o.pos[0],z-o.pos[1]),distance(o.pos,[x,z]));continue}
      o.fig.root.rotation.y =
        o.fig.root === character && distance(o.pos, [x, z]) < 12
          ? Math.atan2(x - o.pos[0], z - o.pos[1])
          : o.angle
      o.fig.step(o.speed ? time * o.speed * 4 + i : time, !!o.speed)
    }
    if((ride?.mode!=='car'||following)&&(district.parked.some(o=>o.motion)||autos.list.some(o=>o.motion)||response?.boxes.some(o=>o.motion))){
      driftAfterContact(obstacles(collisionScene,[x,z],58),dt)
    }
    for(const [group,o]of rentalCars)if(o.motion){
      if(!group.userData.mobile){
        group.removeFromParent()
        rentalCars.delete(group)
        spawnParked(o)
        continue
      }
      poseRoad(group,...o.p,o.angle)
      wheelPose(group,0,o.motion.travel??0,true,false,time)
      struckCar(group,o.motion,time)
    }
    crowds.tick(dt,time,[x,z],district,[observer,...streetObjects,...autos.list],night)
    const rightOfWay=ride?(following&&trip?reservePath(ride,trip,observer):[]):crossingPriority(x,z)
    autos.tick(dt,time,[x,z],district.roads,district.parked,[observer,...streetObjects,...crowds.people],rightOfWay)
    diners.tick(time,dt,[x,z])
    counters.tick(district.shops,x,z,time)
    vendor.tend(time,[x,z])
    if (
      Math.hypot(shadowX - x, shadowZ - z) > 4.7 || time-shadowAt>profile.shadowInterval||
      renderer.shadowMap.needsUpdate
    ) {
      shadowAt=time
      shadowX = x
      shadowZ = z
      const d = air.uniforms.sunVector.value
      sun.position.set(x + d.x * 78, y + Math.max(0.18, d.y) * 78, z + d.z * 78)
      sun.target.position.set(x, y, z)
      renderer.shadowMap.needsUpdate = true
    }
    const mix = conversationMix
    const to = meetAt ? Math.atan2(meetAt[0] - x, meetAt[1] - z) : yaw
    const delta = to - yaw
    const adjusted = yaw + mix * Math.atan2(Math.sin(delta), Math.cos(delta))
    const sin = Math.sin(adjusted),
      cos = Math.cos(adjusted)
    let look=firstPerson||!!live.flight||!!live.scope||!!live.chase
    const active=ride??parked
    transport.root.visible=!!active&&distance(active.p,[x,z])<132
    under.visible=active?.mode==='car'
    if(active?.mode==='car'){
      const s=bodies[active.body??activeBody(id,active.rental)]
      under.scale.set(s.width*1.81,1,s.length*1.51)
      const spring=active.gearbox?.spring
      under.position.y=spring&&!active.guided?.017+spring.roadHeight-spring.level:.017
    }
    if(active&&transport.root.visible)transport.pose(active,!!ride,look,time,air.uniforms.raining.value>.5,closestStreet,live.guide?place(live.guide).name:'',w.now,nowTurning,live.radio,district)
    if(!paused)traces.update(ride,dt,air.uniforms.dampness.value,autos.list,x,z)
    if(!paused)live.sound?.update({
      gearbox:ride?.guided?undefined:ride?.gearbox,
      mode:ride?.mode??'foot',speed:ride?.speed??0,phase,moving:moving&&!ride,talking,
      spool:live.flight?.rate,
      band:!ride?bandAtDoor(x,z,adjusted,now*.001):undefined,
      wet:air.uniforms.raining.value>.5,night,cabin:look,
      street:{x,z,yaw:adjusted+(ride?pan:0),traffic:autos.list},
      record:live.radio&&ride?.mode==='car'?(look?.51:.18):0
    })
    if(clean()&&(live.paused||live.conversation||live.flight||live.scope||live.chase))hide()
    const state=hud.status.dataset
    state.crowd=String(crowds.people.length)
    if(response){
      state.rescue=response.phase
      state.detours=String(crowds.detours)
    }
    state.following=String(following)
    state.blocked=ride?.hit??''
    state.remaining=trip?String((trip.length-trip.progress).toFixed(2)):''
    state.traffic=String(autos.list.length)
    state.view=live.chase?'chase':live.scope?'binoculars':live.flight?'kite':look?ride?.mode==='car'?'cockpit':ride?'bars':'eyes':'chase'
    state.vehicle=ride?.mode??'foot'
    state.model=ride?.mode==='car'?activeBody(id,ride.rental):''
    const transmission=ride?.gearbox
    state.gear=String(transmission?.gear??0)
    state.rpm=String(Math.round(transmission?.rpm??0))
    state.severity=String(transmission?.impact.strength.toFixed(3)??0)
    state.damage=String(transmission?.dents.reduce((sum,n)=>sum+n,0).toFixed(3)??0)
    state.curb=String(transmission?.spring.curb??0)
    state.bump=String(transmission?.bumpId??0)
    state.slide=String(transmission?.skid.toFixed(2)??0)
    state.impact=String(transmission?.impact.id??0)
    state.impactKind=transmission?.impact.kind??''
    state.fallen=String(district.posts.filter(p=>p.yielded).length)
    state.responding=String(crowds.people.filter(p=>p.yielded).length+passers.filter(p=>p.yielded).length)
    state.collisionCosts=String(w.people[id].marks.claimTotal||0)
    state.shove=String(district.parked.filter(o=>o.motion).length)
    state.yawRate=String(transmission?.omega.toFixed(3)??0)
    state.speed=String(ride?.speed.toFixed(3)??0)
    state.shop=focusedShop?entryName(focusedShop):''
    state.dining=restaurant?.listing??''
    state.approaching=goal===walkingToStop&&goal?'destination':goal&&approach?'door':''
    const meterValue=meter(w,x,z,now)
    if(meterValue!==state.fuelSale)state.fuelSale=meterValue
    state.address=addressDoor?String(addressDoor.number):''
    state.heading=yaw.toFixed(4)
    state.cameraYaw=(adjusted+(ride?pan:0)).toFixed(4)
    state.facing=(ride?ride.yaw:avatar.root.rotation.y).toFixed(4)
    state.look=(ride?pan:yaw).toFixed(4)
    state.tilt=(ride?headTilt:look?headPitch:tilt).toFixed(4)
    state.steer=String(ride?.steer.toFixed(4)??0)
    state.bank=String(ride?.roll.toFixed(4)??0)
    state.distance=String(ride?.metres.toFixed(2)??0)
    checkpoint()
    avatar.root.visible=shade.visible=!look&&!ride
    if(ride) {
      transport.view(ride,camera,look,pan,headTilt,dt,entering>0,collisionScene,zoomCar,reducedMotion.matches)
      if(entering>0){
        entering=Math.max(0,entering-dt)
        const k=1-T.MathUtils.smoothstep(entering,0,.59)
        camera.position.lerp(previousEye,1-k)
        camera.quaternion.slerp(previousView,1-k)
      }
    }else if(look){
      bob+=(Number(moving)-bob)*(1-Math.exp(-dt*12))
      const targetY=y+1.62
      headHeight=headHeight?headHeight+(targetY-headHeight)*(1-Math.exp(-dt*19)):targetY
      const lean=Math.sin(phase)*bob*.032
      const pitch=headPitch*(1-mix)+mix*.069
      camera.position.set(x+lean*cos,headHeight-Math.cos(phase*2)*bob*.022+Math.sin(time*1.75)*.004,z-lean*sin)
      camera.rotation.set(-pitch,Math.PI+adjusted,-lean*.21,'YXZ')
    } else {
    // Frame both people from just over Yusuf's shoulder. Release the
    // framing if the player turns, walks away, or starts a new route.
    const framing=pickup&&!live.guide&&!meetAt?
      (1-T.MathUtils.smoothstep(distance([x,z],pickup.p),2.83,6.8))*
      T.MathUtils.smoothstep(Math.cos(Math.atan2(pickup.p[0]-x,pickup.p[1]-z)-adjusted),.67,.985):0
    pickupMix+=(framing-pickupMix)*(1-Math.exp(-dt*5.81))
    const back = boom * Math.cos(tilt) * (1 - 0.52 * mix)*(1-(camera.aspect<.73?.48:.623)*pickupMix)
    const nearMeeting =
      meetAt && !live.guide
        ? Math.min(1, Math.max(0, (20 - distance(meetAt, [x, z])) / 6))
        : 0
    const targetOffset =
      nearMeeting * port * (1.63 - 0.53 * mix) * Math.min(1, boom / 4.2)+pickupMix*(locKey==='ferry'?-1:1)*(camera.aspect<.73?1.69:1.883)
    offset += (targetOffset - offset) * (1 - Math.exp(-dt * 7))
    const px = sin * back + cos * offset,
      pz = cos * back - sin * offset
    const reach = Math.hypot(px, pz)
    let fraction = 1
    for (let d = 0.45; d <= reach + 0.25; d += 0.23) {
      const a = x - (px * d) / reach,
        b = z - (pz * d) / reach
      if (insideLandmark(a, b) || plazaObstacle(a,b) || collides(district.houses, a, b)||
          (d>.81&&d<5.8&&district.parked.some(o=>{
            if(Math.abs(o.p[0]-a)>3.7||Math.abs(o.p[1]-b)>3.7)return false
            const model=bodies[parkedModel(o)]
            if(model.height<1.56||model.height+.12<1.35+d*.209&&d>1.881)return false
            const u=Math.sin(o.angle),v=Math.cos(o.angle)
            return Math.abs((a-o.p[0])*v-(b-o.p[1])*u)<model.width*.5+.127&&Math.abs((a-o.p[0])*u+(b-o.p[1])*v)<model.length*.5+.119
          }))) {
        fraction = Math.min(1, Math.max(0.76, d - 0.41) / reach)
        break
      }
    }
    const clear=reach*fraction
    if(clear>lastReach)fraction=(lastReach+(clear-lastReach)*(1-Math.exp(-dt*6.8)))/reach
    lastReach=reach*fraction
    const pulled=1-T.MathUtils.smoothstep(lastReach,.78,3.78)
    const cx = x - px * fraction,
      cz = z - pz * fraction
    const cy = Math.max(
      ground(cx, cz) + 0.67,
      y + 1.46 + boom * Math.sin(tilt) * (1 - mix) * fraction*(1-.9*pickupMix) + mix * 0.57 + .213*pulled,
    )
    camera.position.set(cx, cy, cz)
    const stride = (1.56 + 0.72 * nearMeeting) * (1 - mix) + mix * 0.84 - (camera.aspect<.73?.62:.48)*pickupMix
    camera.lookAt(
      x + sin * stride,
      y + 1.72 + boom * 0.04 * fraction - mix * 0.57 - .473*pulled - pickupMix*(.546+boom*.04*fraction),
      z + cos * stride,
    )
    }
    wind.tick(time,dt,camera,live.world,x,z,moving&&!ride,live.flight)
    field(camera,time,dt,live.chase,live.sound)
    if(live.chase){
      const d=air.uniforms.sunVector.value
      const {x:cx,y:cy,z:cz}=camera.position
      const size=live.chase.stage==='aim'?11:5.3
      Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias=.005
      sun.shadow.bias=-.000032
      sun.position.set(cx+d.x*78,cy+Math.max(.18,d.y)*78,cz+d.z*78)
      sun.target.position.set(cx,cy,cz)
      renderer.shadowMap.needsUpdate=true
      shadowX=Infinity
    }else if(sun.shadow.camera.right!==extent){
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias=.032;sun.shadow.bias=-.000085
      renderer.shadowMap.needsUpdate=true
    }
    heritage(camera.position,w.now)
    plaza.tick(time,dt,x,z)
    boats.tick(renderer,camera,time,!software&&!ride,dt,live.scope)
    sky.position.copy(camera.position)
    camera.updateMatrixWorld()
    const windows=homes.update(district.homes,camera,x,y+1.62,z)
    if(canvas.dataset.windows!==String(windows))canvas.dataset.windows=String(windows)
    hud.compass.style.transform = 'rotate(' + (yaw - Math.PI) + 'rad)'
    if (time - lastHUD > (moving || drag.id !== -1 ? 0.025 : 0.10)) {
      lastHUD = time
      updateHUD(w)
    }
    air.uniforms.chaseSubject.value.set(x,transport.root.position.y+1.06,z,ride&&!look?1.58:0)
    if(ride?.mode==='car'&&firstPerson)transport.cabin.reflect(renderer,scene,sky,time,camera,transport.car)
    if(!profile.light&&!look&&!paused&&!entering&&!takeFrame&&!reducedMotion.matches&&ride?.mode==='car'&&drag.id===-1){
      lens.shutter.expose(camera,transport.root,ride.body??activeBody(id,ride.rental),dt,Math.abs(ride.speed))
    }else lens.shutter.reset()
    lens.draw(scene,camera,district.lights,ride?transport.root:undefined,ride?.mode==='car'&&look,ride?.mode==='bike')
    if(takeFrame)saveFrame()
    if(live.scope?.shot){
      const capture=live.scope.shot
      live.scope.shot=undefined
      capture(canvas)
    }
    if (!canvas.dataset.ready) {
      canvas.dataset.ready = 'true'
      hud.ready()
      // Load the remaining survey after control, before a trip can leave the bay tiles.
      if(localSurvey)requestAnimationFrame(()=>treeSurvey().catch(()=>console.warn('Tree survey unavailable beyond the waterfront')))
    }
  }
  // The exterior keeps its own depth buffer. A window is an actual opening
  // in the room above this canvas. Project both cameras through the same eye.
  const outdoorsCamera=new T.PerspectiveCamera()
  const windowClip=new T.Frustum(),projection=new T.Matrix4(), opening=new T.Box3()
  let outsideAt=-1,windowStamp=''
  const windowView:ThroughWindow=(k,eye,w,weather,t)=>{
    if(signal.aborted||!canvas.clientWidth)return
    if(locKey!==here(w).key||focusIndex!==inputs().refocus){
      focusIndex=inputs().refocus
      relocate(w)
    }
    const van=k.kind==='van',park=k.kind==='camp',ferry=k.kind==='ferry'
    const side=k.halfWidth,depth=k.length
    windowClip.setFromProjectionMatrix(projection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    opening.min.set(side-.03,.08,-depth)
    opening.max.set(side+.12,k.ceiling,depth)
    const shop=k.shop
    if(shop){
      opening.min.set(-side,.15,2.38)
      opening.max.set(side,2.61,2.55)
      if(!windowClip.intersectsBox(opening))return
    }else if(ferry){
      opening.min.set(16.001,.06,-3.16)
      opening.max.set(16.412,4.151,3.16)
      if(eye.position.x<15.6&&!windowClip.intersectsBox(opening))return
    }else if(!park&&!windowClip.intersectsBox(opening)){
      if(!van)return
      opening.min.x=-side-.12
      opening.max.x=-side+.03
      if(!windowClip.intersectsBox(opening))return
    }
    const at=address(locKey)
    const dt=outsideAt>=0?Math.max(0,Math.min(.08,t-outsideAt)):0
    outsideAt=t
    const hash=[locKey,weather,w.step,w.now].join()
    if(windowStamp!==hash||t<.01){
      windowStamp=hash
      night=lighting(w.now,weather,air,atmosphere,sun,light,baseFog)
      renderer.shadowMap.needsUpdate=true
      stamp=''
    }
    const {road,side:s}=at
    const axle=van&&parked?.mode==='car'?parked:null
    const homeEntry=k.home&&!k.front&&!park&&!van?lodging:undefined
    const step=homeEntry&&roadOffset(homeEntry.sill,homeEntry.yaw,1.24,0)
    const [ox,oz]=shop?shop.center:ferry?ferryBlock.at(0,-6.63):park?[kitPosition[0],kitPosition[2]]:k.front?.door??axle?.p??step??at.at
    const rot=shop?shop.yaw:ferry?ferryBlock.yaw+Math.PI*.5:park?kitAngle:k.front?k.front.angle-Math.PI/2:axle?axle.yaw+Math.PI:homeEntry?homeEntry.yaw-Math.PI/2:Math.atan2(road.dx*s,road.dz*s)
    const dx=eye.position.x-(shop||park||van||ferry?0:k.front||homeEntry?side:side-.85)
    const alongZ=eye.position.z+(shop?-2.48:van?.678:0)
    const ax=ox+dx*Math.cos(rot)+alongZ*Math.sin(rot)
    const az=oz-dx*Math.sin(rot)+alongZ*Math.cos(rot)
    const height=park?-.001:van?.456:k.kind==='suite'?8:k.kind==='rehearsal'?4.233:k.home?3.35:.21
    const cam=outdoorsCamera
    cam.position.set(ax,(shop?shop.height:ferry?2.773:pavement(ox,oz,district.roads)+height)+eye.position.y,az)
    cam.rotation.set(eye.rotation.x,eye.rotation.y+rot,0,'YXZ')
    cam.fov=eye.fov;cam.aspect=eye.aspect
    // The exterior shell of the building is between the street and the room.
    // Clip the view at the sill so it can never appear inside its own window.
    cam.near=shop||van||park||ferry?.086:Math.max(.063,Math.min(k.front||homeEntry?16.:3.,(side-eye.position.x)*(k.front||homeEntry?.975:.69)))
    cam.far=12000
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    if(shop)clipFacade(cam,shop.center,shop.yaw)
    time+=dt
    const stopped=parked?[chassis(parked)]:[]
    crowds.tick(dt,time,[x,z],district,[...stopped,...autos.list],night)
    autos.tick(dt,time,[x,z],district.roads,district.parked,[...stopped,...crowds.people],[])
    air.uniforms.oceanTime.value=time
    sky.position.copy(cam.position)
    avatar.root.visible=shade.visible=false
    under.visible=transport.root.visible=!van&&!!parked
    if(parked&&!van)transport.pose(parked,false,false,time,false,'','',w.now,'',false,district)
    if(time-shadowAt>.24||renderer.shadowMap.needsUpdate){
      shadowAt=time
      const d=air.uniforms.sunVector.value
      sun.position.set(ox+d.x*78,cam.position.y+Math.max(.18,d.y)*78,oz+d.z*78)
      sun.target.position.set(ox,cam.position.y,oz)
      renderer.shadowMap.needsUpdate=true
    }
    const bench=park?district.area.getObjectByName('paintbox'):undefined
    if(bench)bench.visible=false
    heritage(cam.position,w.now)
    const outer=ferry?scene.getObjectByName('Ferry Building · street view'):undefined
    if(outer)outer.visible=false
    if(ferry)boats.tick(renderer,cam,time,!software,dt)
    lens.shutter.reset()
    lens.draw(scene,cam,district.lights)
    if(bench)bench.visible=true
    if(outer)outer.visible=true
  }
  frame = requestAnimationFrame(render)
  return {
    windowView,enter,assist,weather,stick,board,pedal:setPedal,hide,photograph,
    savePosition:()=>checkpoint(true),
    home: start,
    camera:switchCamera,
    interact,
    zoom,
    orbit: rotate,
    destroy() {
      cancelAnimationFrame(frame)
      cancelPreparation()
      builder?.dispose()
      observer.disconnect()
      autos.reset()
      crowds.reset()
      response?.reset()
      cable?.destroy()
      wreckage?.dispose()
      homes.dispose()
      diners.dispose()
      counters.dispose()
      vendor.dispose()
      transport.destroy()
      avatar.dispose()
      for(const p of passers){p.busy?.dispose();p.fig.dispose()}
      yardKit?.dispose()
      repairs.close()
      disposeGroup(scene, true)
      sun.shadow.dispose()

      contacts.dispose()
      for(const body of rentalCars.keys())motors.release(body)
      motors.destroy()
      palette.dispose()
      lens.destroy()
      renderer.dispose()
      hud.marker.onclick = null
    },
  }
}
