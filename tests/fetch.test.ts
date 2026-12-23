import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {advance,runTime} from '../src/pursuit'
import {turf,fieldPoint,hz,trajectory,contest,dogRace,packToss,pad,radius,readToss,release,whistle} from '../src/fetch'
import {followRace,lawn,runners} from '../src/track-camera'
import {fieldPass,fresh,replay} from '../src/world'
import {duneBarrier} from '../src/shore'
import {dogSurface} from '../src/terrier'
import {canineRig,standing} from '../src/canine'
import {views} from '../src/vistas'

const travel='travel:field:bus'
const field=replay({first:1,steps:[travel]})
test('red wins a short roll, blue wins a long toss and a whistle can turn a close race',()=>{
  const game=dogRace(field,fieldPass(field))
  assert.equal(game.act?.minutes,55)
  assert.equal(contest({...game.toss,power:0}).lead,0)
  assert.equal(contest({...game.toss,power:2}).lead,1)
  assert.equal(game.shot.lead,1)
  for(const fps of [15,30,60,120]){
    const q=dogRace(field)
    q.ready=true
    release(q)
    while(q.t<q.shot.first-5)advance(q,1/fps)
    const tick=q.t
    q.paused=true
    advance(q,1/fps)
    assert.equal(q.t,tick)
    q.paused=false
    whistle(q)
    assert.equal(q.shot.lead,0)
    const locked=packToss(q.toss)
    while(q.stage==='run'){
      advance(q,1/fps)
      whistle(q)
      assert.equal(packToss(q.toss),locked)
    }
    assert.equal(q.stage,'home')
    release(q,true)
    assert.equal(packToss(q.toss),locked)
    assert.equal(q.shot.lead,0)
  }
})

test('every throw stays on the grass and can be replayed across a save',()=>{
  const w=dogRace(field)
  let count=0
  for(let aim=-15;aim<=15;aim++)for(let power=0;power<=2;power++){
    const {flight,bounce}=trajectory(aim,power)
    for(const ball of flight){
      assert.ok(ball.y>=radius+turf(ball.u,ball.d)-1e-8)
    }
    for(const favorite of [0,1])for(const call of [-1,bounce[0]-12,bounce[0],bounce[0]+16]){
      const toss={...w.toss,aim,power,favorite,call}
      const key=packToss(toss)
      assert.deepEqual(readToss(key),toss)
      w.shot=contest(w.toss=toss)
      w.stage='run'
      const {first,legs,end}=w.shot
      assert.ok(first<end&&end<flight.length)
      for(let j=0;j<=end;j++){
        const a=legs[0][j],b=legs[1][j]
        assert.ok(Math.hypot(a.u-b.u,a.d-b.d)>.46)
        if(j)assert.ok(a.d>=legs[0][j-1].d&&b.d>=legs[1][j-1].d)
      }
      for(let i=0;i<runTime(w)*hz;i+=6){
        w.t=i;w.elapsed=i/hz
        for(const j of [0,1]){
          const {u,d}=runners(w,j,1)
          assert.equal(duneBarrier(...fieldPoint(u,d)),false)
        }
      }
      count++
    }
  }
  assert.equal(count,744)
})

test('the tracking camera clears the coffee cart, picnic, gulls and fence while keeping the winner on screen',()=>{
  const w=dogRace(field)
  const c=new T.PerspectiveCamera(56,1,.09,4000)
  const v=new T.Vector3()
  const [x,z,h]=views.field
  const cart=[x+8.25*Math.sin(h)+6.15*Math.cos(h),z+8.25*Math.cos(h)-6.15*Math.sin(h)]
  let samples=0
  for(let aim=-15;aim<=15;aim+=3)for(let power=0;power<3;power++)for(const favorite of [0,1])for(const call of [false,true]){
    const a={favorite,power,aim,nickname:0,call:-1}
    if(call)a.call=contest(a).first
    w.toss=a;w.shot=contest(a);w.stage='run'
    for(const aspect of [.39,.418,.665,.666,.912,1.146,1.647,2.23]){
      c.aspect=aspect
      const dur=runTime(w)
      for(let i=11;i<dur*hz;i+=4){
        w.t=i;w.elapsed=i/hz
        const poses=[runners(w,0,aspect),runners(w,1,aspect)]
        const {eye,look,fov}=followRace(w,poses,aspect,i/hz)
        c.position.set(...eye);c.fov=fov
        c.lookAt(...look);c.updateProjectionMatrix();c.updateMatrixWorld()
        const [ex,,ez]=eye
        assert.ok(Math.hypot(ex-cart[0],ez-cart[1])>1.73)
        assert.ok(Math.hypot(ex+3218.47,ez+3939.61)>.69)
        assert.ok(Math.hypot(ex+3226.69,ez+3929.84)>1.49)
        assert.equal(duneBarrier(ex,ez),false)
        const q=poses[w.shot.lead]
        for(const [d,y] of [[0,.194],[.321,.336],[-.213,.279]]){
          v.set(...pad(q.u-d*Math.sin(q.facing),y+lawn+q.pose.jump+d*Math.sin(q.pose.lean),q.d+d*Math.cos(q.facing))).project(c)
          assert.ok(Math.abs(v.x)<.953&&v.y<.85&&v.y>-.596&&Math.abs(v.z)<1,'cropped winner at '+[i,aspect,packToss(a)])
        }
        samples++
      }
    }
  }
  assert.ok(samples>145000)
})

test('the name comes back two mornings later for the resident who chose it',()=>{
  const a=dogRace(field)
  const code='chase:'+packToss({...a.toss,nickname:4,call:a.shot.first})
  const day1=[travel,code]
  const rest=['travel:h1:bus','sleep']
  const load=(steps:string[])=>replay({first:1,steps})
  const w=load(day1)
  assert.match(w.log.at(-1)!.text,/Golden Gait/)
  assert.equal(fieldPass(w),undefined)
  assert.throws(()=>load([code]))
  assert.throws(()=>load([...day1,code]))
  assert.equal(dogRace(load([...day1,...rest,travel])).returning,false)
  const visit=[...day1,...rest,'sleep',travel]
  const again=dogRace(load(visit))
  assert.equal(again.returning,true)
  assert.equal(again.toss.nickname,4)
  assert.match(load([...visit,code]).log.at(-1)!.text,/champion/)
  const other=replay({first:2,steps:[travel]})
  assert.equal(fieldPass(other)?.minutes,35)
  assert.equal(dogRace(other).returning,false)
  assert.equal(field.flags.racer1,undefined)
  for(const n of ['','fg3','01f2zz','00f304','1234','00f200aa','000100:0','2512xy'])
    assert.throws(()=>load([travel,'chase:'+n]))
})

test('paws plant and lift without piercing the ground. The belly stays attached through a gallop',()=>{
  const b=gunzipSync(readFileSync(new URL('../art/terrier.bin',import.meta.url)))
  const g=dogSurface(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer,0)
  const rig=canineRig(),mesh=new T.SkinnedMesh(g,new T.MeshBasicMaterial())
  mesh.bind(rig.skeleton)
  const a=g.getAttribute('position')
  const paws=Array.from({length:a.count},(_,i)=>i).filter(i=>a.getY(i)<.03)
  const pos=Array.from({length:a.count},()=>new T.Vector3())
  for(const speed of [0,.7,2,3.7,5,6,7.55,8.8]){
    let lifted=0
    for(let p=0;p<30;p++){
      rig.set({...standing(),speed,phase:p/30})
      for(const b of rig.skeleton.bones)b.updateMatrixWorld()
      const all=p%5===0
      if(all){
        for(const [i,q]of pos.entries())mesh.applyBoneTransform(i,q.fromBufferAttribute(a,i))
        const index=g.index!.array
        for(let i=0;i<index.length;i+=3){
          const [a,b,c]=[pos[index[i]],pos[index[i+1]],pos[index[i+2]]]
          assert.ok(Math.max(a.distanceToSquared(b),b.distanceToSquared(c),c.distanceToSquared(a))<.13**2)
        }
      }
      let low=1
      for(const i of paws)low=Math.min(low,(all?pos[i]:mesh.applyBoneTransform(i,pos[i].fromBufferAttribute(a,i))).y)
      assert.ok(low>=-.00021)
      if(low>.001)lifted++
    }
    if(speed<1)assert.equal(lifted,0)
    else if(speed>5)assert.ok(lifted>=10&&lifted<=18)
  }
  rig.skeleton.dispose();g.dispose();mesh.material.dispose()
})
