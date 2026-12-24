import {inAftermath} from './structures/ledger'
import type {StoredPosition} from './driving'
import { readPictures } from './negatives'
import { validPosition } from './journey'
import { replay, type Run } from './world'
export interface Slot {
  key: string
  label: string
  run: Run
  time: number
  lead: number
  updated: number
  revision: string
}
export const edition=typeof document==='undefined'?'':document.documentElement?.dataset?.edition||''
const aftermath=inAftermath()
const prefix=aftermath?'meanwhile.aftermath/v1/'+(edition||'main')+'/':edition?'meanwhile.sf/checkpoints/'+edition+'/':'meanwhile.sf/v1/'
const lastDrive=(aftermath?'meanwhile.aftermath.last/':'meanwhile.sf.last/')+(edition||'main')
export function storeLast(key:string){
  try{localStorage.setItem(lastDrive,key)}catch{}
}
export function lastPlayed(list:Slot[]){
  try{
    const last=localStorage.getItem(lastDrive)
    return list.find(item=>item.key===last)
  }catch{return undefined}
}
// Early playable builds have their own shelves. An explicit continue link
// can copy the most recent matching run here without touching its source.
export function continueLife(lead:number,local:Slot[]){
  const latest=local.find(s=>s.lead===lead)
  if(aftermath)return latest&&{run:latest.run,key:latest.key}
  const load=(slot:Slot,copy=false)=>{
    const {run,world}=decode(JSON.stringify({...slot.run,version:1}))
    if(world.lead!==lead)throw Error('Resident mismatch')
    return {run,key:copy?undefined:slot.key}
  }
  const candidates:Slot[]=[]
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i)
      if(!key||key.startsWith(prefix)||!/^meanwhile\.sf\/(v1|checkpoints\/[\da-z-]+)\/[^/]+$/.test(key))continue
      try{
        const slot=JSON.parse(localStorage.getItem(key)!)
        if(slot?.lead===lead&&key.endsWith('/'+slot.key)&&Number.isFinite(slot.updated)&&slot.updated>(latest?.updated??0))
          candidates.push(slot)
      }catch{}
    }
  }catch{}
  for(const candidate of candidates.sort((a,b)=>b.updated-a.updated)){
    try{return load(candidate,true)}catch{}
  }
  if(latest)return {run:latest.run,key:latest.key}
}
export function readShelf(): { saves: Slot[]; alert: string } {
  const saves: Slot[] = []
  let alert = ''
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(prefix)) continue
      try {
        const s = JSON.parse(localStorage.getItem(key)!)
        if (
          !s?.run ||
          !Array.isArray(s.run.steps) ||
          !Number.isInteger(s.lead) ||
          s.lead < 1 ||
          s.lead > 42 ||
          prefix + s.key !== key ||
          !Number.isInteger(s.time)
        )
          throw Error()
        if(s.run.pictures!==undefined)s.run.pictures=readPictures(s.run.pictures,s.run.steps)
        saves.push(s)
      } catch {
        alert =
          'A damaged timeline was skipped. Other saves are still available.'
      }
    }
  } catch {
    alert =
      'Browser storage unavailable. Download a save before closing the game.'
  }
  return { saves: saves.sort((a, b) => b.updated - a.updated), alert }
}
export function put(slot: Slot, previous?: Slot) {
  try {
    const before = localStorage.getItem(prefix + slot.key)
    const fork =
      !!previous &&
      (!before || JSON.parse(before).revision !== previous.revision)
    const entry = fork ? { ...slot, key: newKey() } : slot
    localStorage.setItem(prefix + entry.key, JSON.stringify(entry))
    return {
      entry,
      warning: fork
        ? 'This save changed in another tab. Your progress continues in a separate timeline.'
        : '',
    }
  } catch {
    return {
      entry: slot,
      warning: 'Only saved in this tab. Download a backup from Menu.',
    }
  }
}
// Camera changes use the last confirmed action revision. A stale tab must
// never overwrite another tab's journal, even while a vehicle is moving.
export function checkpoint(slot:Slot,pose:StoredPosition){
  if(slot.lead!==pose.lead||slot.run.steps.length!==pose.step)return
  slot.run.street=pose
  try{
    const key=prefix+slot.key
    const current=localStorage.getItem(key)
    if(!current||JSON.parse(current).revision!==slot.revision)return
    localStorage.setItem(key,JSON.stringify(slot))
  }catch{ /* The in-memory export still includes the current position. */ }
}
export function removeSlot(slot: Slot) {
  try {
    const old = localStorage.getItem(prefix + slot.key)
    if (old && JSON.parse(old).revision !== slot.revision) return false
    localStorage.removeItem(prefix + slot.key)
    return true
  } catch {
    return false
  }
}
export function newKey() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}
export function download(run: Run) {
  const file = new Blob(
    [JSON.stringify({ version: 1, first: run.first, steps: run.steps, pictures:run.pictures, street:run.street })],
    { type: 'application/json' },
  )
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'meanwhile-sf-' + Date.now() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 2000)
}
export function decode(raw: string) {
  if (raw.length > 1400000) throw Error('Save too large')
  const data = JSON.parse(raw)
  if (data?.version !== 1) throw Error('Unknown save version')
  const run: Run = { first: data.first, steps: data.steps }
  const pictures=readPictures(data.pictures,run.steps)
  if(pictures?.length)run.pictures=pictures
  if(raw.length-(pictures?.reduce((n,p)=>n+p.image.length,0)??0)>1000000)throw Error('Save too large')
  const world=replay(run)
  if(validPosition(data.street,world))run.street=data.street
  return {run,world}
}
