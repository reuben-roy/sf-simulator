import {type Snapshot,type Debris,type Frame,type Site,type PaneStrike,emptyState,stride} from './model'

export const inAftermath=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('city')==='aftermath'
const databaseName=()=> 'meanwhile.structures.1/'+(document.documentElement?.dataset?.edition||'main')
const store='districts'
const contextID='@nearby'
const cell=(v:number)=>Math.floor(v/96)
const key=(x:number,z:number)=>x+1024*z
function valid(record:Snapshot){
  const s=record?.site,state=record?.state
  return typeof s?.id==='string'&&s.size?.length===3&&s.base?.length===3&&s.base.every(Number.isFinite)&&
    s.size.every(x=>Number.isFinite(x)&&x>0&&x<3000)&&Number.isFinite(state?.top)&&state.top>=0&&state.top<=s.size[1]&&
    (!record.panes||Array.isArray(record.panes)&&record.panes.length<=96&&record.panes.every(hit=>
      Array.isArray(hit)&&hit.length===5&&hit.every(Number.isFinite)))&&
    Array.isArray(state.damage)&&Array.isArray(record.pieces)&&record.pieces.every(p=>p.site===s.id&&
      p.p?.length===3&&p.q?.length===4&&p.v?.length===3&&p.w?.length===3&&
      p.bounds?.lo?.length===3&&p.bounds?.hi?.length===3&&Number.isSafeInteger(p.id)&&
      [...p.p,...p.q,...p.v,...p.w,...p.bounds.lo,...p.bounds.hi].every(Number.isFinite))
}
export class Ledger{
  readonly records=new Map<string,Snapshot>()
  private index=new Map<number,Set<Snapshot>>()
  private pieces=new Map<number,Debris>()
  private changed=new Set<string>()
  private database?:IDBDatabase
  // Only persist the live collision neighbourhood while a collapse can
  // resume. Intact sites never get individual save entries.
  private timer=0
  private updatedContext=false
  context:Site[]=[]
  focus=''
  setContext(sites:Site[]){this.context=sites;this.updatedContext=true}
  focusOn(id:string){this.focus=id;this.updatedContext=true}
  private notify?:()=>void
  next=1
  get persistent(){return !!this.database}
  static async open(onFailure?:()=>void){
    const ledger=new Ledger()
    ledger.notify=onFailure
    try{
      const db=await new Promise<IDBDatabase>((resolve,reject)=>{
        const req=indexedDB.open(databaseName(),1)
        req.onupgradeneeded=()=>req.result.createObjectStore(store,{keyPath:'site.id'})
        req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Save storage unavailable'))
        req.onsuccess=()=>resolve(req.result)
      })
      ledger.database=db
      const all=await new Promise<Snapshot[]>((resolve,reject)=>{
        const req=db.transaction(store).objectStore(store).getAll()
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
      })
      for(const item of all){
        try{
          if(item?.site?.id===contextID){
            const stored=item as unknown as {sites?:Site[];focus?:string}
            if(Array.isArray(stored.sites))ledger.context=stored.sites.filter(s=>s?.size?.length===3&&s.base?.length===3&&s.base.every(Number.isFinite))
            if(typeof stored.focus==='string')ledger.focus=stored.focus
          }else if(valid(item))ledger.restore(item)
        }catch{ /* Skip a corrupt district without losing the other streets. */ }
      }
      db.onversionchange=()=>{db.close();ledger.database=undefined;onFailure?.()}
    }catch{ledger.database=undefined;onFailure?.()}
    return ledger
  }
  private indexAt(s:Snapshot,x:number,z:number){
    const id=key(cell(x),cell(z))
    const current=this.index.get(id)
    if(current)current.add(s)
    else this.index.set(id,new Set([s]))
  }
  restore(data:Snapshot){
    const [x,,z]=data.site.base
    this.records.set(data.site.id,data);this.indexAt(data,x,z)
    for(const p of data.pieces){
      this.pieces.set(p.id,p)
      this.next=Math.max(this.next,p.id+1)
      this.indexAt(data,p.p[0],p.p[2])
    }
  }
  near(x:number,z:number,radius:number){
    const nearby=new Set<Snapshot>()
    for(let i=cell(x-radius);i<=cell(x+radius);i++)for(let j=cell(z-radius);j<=cell(z+radius);j++){
      const block=this.index.get(key(i,j))
      if(block)for(const record of block)nearby.add(record)
    }
    return nearby
  }
  markPane(site:Site,pane:PaneStrike){
    let record=this.records.get(site.id)
    if(!record){
      record={site,state:emptyState(site),pieces:[]}
      this.restore(record)
    }
    const hits=record.panes??=[]
    const prior=hits.find(p=>p[0]===pane[0]&&p[1]===pane[1])
    if(prior){
      if(prior[4])return
      prior[4]=1
    }else{
      if(hits.length>=96)return
      hits.push(pane)
    }
    this.changed.add(site.id)
    return prior??pane
  }
  getPiece(id:number){return this.pieces.get(id)}
  accept(frame:Frame,sites:Map<string,Site>){
    const touched=new Set<Snapshot>()
    const changed=(s:Snapshot)=>{touched.add(s);this.changed.add(s.site.id)}
    for(const {id,state} of frame.changes){
      const prior=this.records.get(id)
      if(prior){prior.state=state;changed(prior)}
      else{
        const site=sites.get(id)
        if(!site)continue
        const record:Snapshot={site,state,pieces:[]}
        this.restore(record);changed(record)
      }
    }
    for(const block of frame.spawned){
      const record=this.records.get(block.site)
      if(!record)continue
      const existing=this.pieces.get(block.id)
      if(existing){
        existing.scars=block.scars
        changed(record)
        continue
      }
      const piece:Debris={...block,p:[0,0,0],q:[0,0,0,1],v:[0,0,0],w:[0,0,0],sleeping:false}
      record.pieces.push(piece);this.pieces.set(piece.id,piece)
      this.next=Math.max(this.next,piece.id+1)
      changed(record)
    }
    for(const id of frame.retired){
      const piece=this.pieces.get(id)
      if(!piece)continue
      const s=this.records.get(piece.site)!
      s.pieces=s.pieces.filter(a=>a!==piece)
      this.pieces.delete(id);changed(s)
    }
    const m=frame.motion
    for(let i=0;i<m.length;i+=stride){
      const piece=this.pieces.get(m[i])
      if(!piece)continue
      const s=this.records.get(piece.site)!
      piece.sleeping=m[i+1]===1
      for(let j=0;j<3;j++){
        piece.p[j]=m[i+j+2];piece.v[j]=m[i+j+9];piece.w[j]=m[i+j+12]
      }
      for(let j=0;j<4;j++)piece.q[j]=m[i+j+5]
      if(piece.sleeping)this.indexAt(s,piece.p[0],piece.p[2])
      changed(s)
    }
    return touched
  }
  tick(seconds:number,immediate=false){
    this.timer+=seconds
    if((this.changed.size||this.updatedContext)&&(immediate||this.timer>.45))this.flush()
  }
  flush(){
    const db=this.database
    if(!db||(!this.changed.size&&!this.updatedContext))return
    this.timer=0
    try{
      const transaction=db.transaction(store,'readwrite')
      const table=transaction.objectStore(store)
      transaction.onabort=()=>{this.notify?.();this.database=undefined}
      for(const id of this.changed)table.put(this.records.get(id)!)
      if(this.updatedContext){
        table.put({site:{id:contextID},sites:this.context,focus:this.focus})
        this.updatedContext=false
      }
      this.changed.clear()
    }catch{this.notify?.();this.database=undefined}
  }
  reset(){
    this.context=[];this.updatedContext=false;this.focus=''
    this.records.clear();this.index.clear();this.pieces.clear();this.changed.clear();this.next=1
    if(this.database)this.database.transaction(store,'readwrite').objectStore(store).clear()
  }
  close(){this.flush();this.database?.close();this.database=undefined}
}
