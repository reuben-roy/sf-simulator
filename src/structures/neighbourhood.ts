import {type V,type Site,type GroundTile,type ScenePatch,clamp} from './model'
import {type Target} from '../breakaway/space'
import {ground} from '../terrain'
import {type Ledger} from './ledger'
import {siteFor,identify} from './catalog'

const unit=48
const cell=(x:number)=>Math.floor(x/unit)
const id=(i:number,j:number)=>i*1024+j
export class Neighbourhood{
  readonly targets=new Map<string,Target>()
  readonly sites=new Map<string,Site>()
  private grid=new Map<number,Target[]>()
  private zones=new Map<string,{x:number;z:number;r:number}>()
  private tiles=new Map<number,GroundTile>()
  private surrounding=new Map<string,Site>()
  private dirty=false
  constructor(private ledger:Ledger){}
  resume(){
    const unfinished=[...this.ledger.records.values()].filter(d=>d.pieces.some(p=>!p.sleeping)||d.state.lean||d.state.bearings&&!d.state.bearings.loss)
    if(!unfinished.length)return false
    for(const s of this.ledger.context){
      this.sites.set(s.id,s);this.surrounding.set(s.id,s)
    }
    for(const data of unfinished){
      this.track(data.site)
      for(const p of data.pieces)if(!p.sleeping)this.follow(p.p[0],p.p[2])
    }
    return true
  }
  install(targets:Iterable<Target>){
    this.targets.clear();this.grid.clear()
    for(const t of targets){
      const k=identify(t)
      if(!k||this.targets.has(k))continue
      this.targets.set(k,t)
      const code=id(cell(t.x),cell(t.z))
      const bucket=this.grid.get(code)
      if(bucket)bucket.push(t);else this.grid.set(code,[t])
    }
    // A district can stream in while a distant collapse is still running.
    // Keep its existing collision neighbourhood until Jolt is quiet.
    for(const {x,z,r} of this.zones.values())this.around(x,z,r)
  }
  track(s:Site){
    this.sites.set(s.id,s);this.surrounding.set(s.id,s)
    if(this.zones.has(s.id))return
    const [x,,z]=s.base,[w,h,d]=s.size
    const r=clamp(Math.max(w,d)*.67+h*1.13+38,58,445)
    this.zones.set(s.id,{x,z,r})
    this.around(x,z,r)
  }
  // Fast fragments on steep streets can outrun the originating block.
  // Expand only at the edge, before the last two rows of ground tiles.
  follow(x:number,z:number){
    if(this.tiles.has(id(Math.round(x/24),Math.round(z/24)))&&
      this.tiles.has(id(Math.round(x/24)+2,Math.round(z/24)))&&
      this.tiles.has(id(Math.round(x/24)-2,Math.round(z/24)))&&
      this.tiles.has(id(Math.round(x/24),Math.round(z/24)+2))&&
      this.tiles.has(id(Math.round(x/24),Math.round(z/24)-2)))return
    this.around(x,z,61)
  }
  get loaded(){return this.surrounding.size>0}
  private around(x:number,z:number,r:number){
    this.dirty=true
    for(let i=cell(x-r)-1;i<=cell(x+r)+1;i++)for(let j=cell(z-r)-1;j<=cell(z+r)+1;j++){
      for(const t of this.grid.get(id(i,j))??[]){
        if((t.x-x)**2+(t.z-z)**2>(r+t.radius)**2)continue
        const s=siteFor(t)
        this.sites.set(s.id,s)
        this.surrounding.set(s.id,s)
      }
    }
    for(const s of this.ledger.near(x,z,r)){
      this.surrounding.set(s.site.id,s.site);this.sites.set(s.site.id,s.site)
    }
    const side=24
    const radius=r+66
    // Neighbouring tiles estimate the local grade at their shared edge.
    for(let i=Math.floor((x-radius)/side);i<=Math.ceil((x+radius)/side);i++)
      for(let j=Math.floor((z-radius)/side);j<=Math.ceil((z+radius)/side);j++){
        const code=id(i,j)
        if(this.tiles.has(code))continue
        const u=i*side,v=j*side
        if(Math.hypot(u-x,v-z)>radius+side)continue
        const a=side/2
        this.tiles.set(code,{x:u,z:v,side,height:ground(u,v)+.092,
          slopeX:(ground(u+a,v)-ground(u-a,v))/side,slopeZ:(ground(u,v+a)-ground(u,v-a))/side})
      }
  }
  patch(viewer:V):ScenePatch|undefined{
    if(!this.dirty)return
    this.dirty=false
    const solids=[...this.surrounding.values()]
    const restore=solids.flatMap(s=>this.ledger.records.get(s.id)??[])
    return {solids,tiles:[...this.tiles.values()],restore,viewer,nextId:this.ledger.next}
  }
  clear(){
    this.zones.clear();this.surrounding.clear();this.tiles.clear();this.sites.clear();this.dirty=false
  }
}
