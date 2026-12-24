import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Structure} from '../src/structures/support'
import {bearing,buildLayout} from '../src/structures/lattice'
import {type Site,type XZ,type Material,world} from '../src/structures/model'

const tower=(material:Material='steel',yaw=0):Site=>({id:'tower',kind:'building',base:[1562,19,-1807],size:[24,96,18],yaw,material})
function run(graph:Structure,steps=600){
  let yielded=0
  for(let tick=1;tick<=steps;tick++){
    const r=graph.advance(1/60)
    yielded+=r.yielded
    if(r.failure||!r.unstable)return {failure:r.failure,tick,yielded}
  }
  throw Error('unresolved load')
}
test('reaction projects onto a surviving edge, including degenerate layouts',()=>{
  assert.deepEqual(bearing([[1,-1],[1,3],[2,1]],[0,0]),[1,0])
  assert.deepEqual(bearing([[3,-4],[3,4]],[1,8]),[3,4])
  assert.deepEqual(bearing([[4,2]],[1,3]),[4,2])
  assert.deepEqual(bearing([[3,8],[-4,8],[-4,-2],[3,-2]],[1,1]),[1,1])
})
test('an intact tower carries its load around a single lost column, including after restream',()=>{
  const g=new Structure(tower())
  g.weaken(0,0,1)
  const result=run(g)
  assert.equal(result.failure,undefined)
  const snapshot=g.snapshot()
  assert.equal(snapshot.damage.length,1)
  const copy=new Structure(tower(),snapshot)
  assert.equal(run(copy).failure,undefined)
  assert.deepEqual(copy.snapshot(),snapshot)
})
for(const sign of [-1,1])test('mirrored column loss tips toward unsupported side '+sign,()=>{
  const g=new Structure(tower())
  g.layout.columns.forEach((c,i)=>{if(c.x*sign>0)g.weaken(0,i,1)})
  const {failure,tick}=run(g)
  assert.ok(failure&&failure.direction[0]*sign>.99&&Math.abs(failure.direction[2])<.001)
  assert.ok(tick>1&&failure.arm>2&&failure.seats.length>0)
})
test('orientation and high local strikes respect the original frame and lower floors',()=>{
  const g=new Structure(tower('concrete',Math.PI/2))
  g.layout.columns.forEach((c,i)=>{if(c.x>0)g.weaken(6,i,1)})
  const {failure}=run(g)
  assert.ok(failure&&failure.direction[2]<-.99)
  assert.equal(g.top,g.layout.floors[6])
  assert.equal(new Structure(g.site,g.snapshot()).top,g.top)
  assert.equal(run(g).failure,undefined)
})
test('a symmetric cut drops without a scripted lean',()=>{
  const g=new Structure(tower())
  g.layout.columns.forEach((_,i)=>g.weaken(0,i,1))
  const {failure}=run(g)
  assert.ok(failure&&failure.arm===0&&failure.seats.length===0)
  assert.deepEqual(failure.direction,[0,0,0])
})
test('overloaded members buckle and transfer load over successive ticks',()=>{
  const g=new Structure(tower('masonry'))
  g.layout.columns.forEach((c,i)=>{if(Math.abs(c.x)>5)g.weaken(0,i,1)})
  const result=run(g)
  assert.ok(result.tick>1&&result.yielded>=4&&result.failure)
})
test('same corner hit can leave a scar without bringing down an intact steel frame',()=>{
  const g=new Structure(tower())
  g.strike({at:world(g.site,[12,1,9]),power:1,mode:'direct',direction:[-1,0,0]})
  assert.ok(g.loss.some(n=>n===1))
  assert.equal(run(g).failure,undefined)
})
test('the same load exceeds masonry capacity while a steel frame can bridge it',()=>{
  const outcome=(mat:Material)=>{
    const g=new Structure(tower(mat))
    g.layout.columns.forEach((c,i)=>{if(Math.abs(c.x)>5)g.weaken(0,i,1)})
    return run(g)
  }
  assert.ok(outcome('masonry').failure)
  assert.equal(outcome('steel').failure,undefined)
})
test('a deck loses a bank of piers, timber posts and service equipment can detach',()=>{
  const piers:XZ[]=[[-2,8],[2,8],[-2,-8],[2,-8]]
  for(const kind of ['bridge','viaduct','tank','fuel'] as const){
    const g=new Structure({...tower(),kind,piers,clearance:7,size:[8,8,20]})
    g.weaken(0,0,1);g.weaken(0,1,1)
    const {failure}=run(g)
    assert.ok(failure&&failure.high===7&&failure.direction[2]>.99)
  }
  for(const kind of ['mast','sign','light','hydrant','car','turret','freight','generator'] as const){
    const g=new Structure({...tower('timber'),kind,size:[.32,9,.32]})
    g.strike({at:g.site.base,direction:[1,0,0],mode:'direct',power:1})
    assert.ok(run(g).failure)
  }
})
test('concave floor plans carry more weight on the occupied wing',()=>{
  const layout=buildLayout({...tower(),outline:[[-12,9],[-12,-9],[12,-9],[12,-3],[-6,-3],[-6,9]]})
  assert.ok(layout.columns.length<12)
  assert.ok(layout.columns.reduce((v,c)=>v+c.x*c.share,0)<-1)
})
