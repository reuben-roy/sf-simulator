import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {incident,contactToken,chargeFor,postKey,readContacts,type StreetImpact} from '../src/claims'
import {execute,fresh,player,replay} from '../src/world'
import {signField,signTilt,streetPost} from '../src/street-signs'
import {recovery} from '../src/stumble'
import {touch,carBox} from '../src/bumpers'

const sign:StreetImpact={kind:'sign',speed:10.7,p:[1027.43,-1936.74],direction:-.181}
const walker:StreetImpact={kind:'person',speed:9.5,p:[1016.76,-1995.11],direction:-2.878}

test('a collision spends available cash, keeps rent separate and restores the balance on replay',()=>{
  const w=fresh(29),start=player(w).cash,now=w.now
  const id=contactToken([sign,walker])
  assert.equal(chargeFor(sign),460)
  assert.equal(chargeFor(walker),3280)
  const charge=chargeFor(sign)+chargeFor(walker)
  const bill=incident(w,id)
  assert.deepEqual(bill.notice,{label:'Pedestrian collision',paid:start,owed:charge-start})
  execute(w,id)
  assert.equal(w.now,now)
  assert.equal(player(w).cash,0)
  assert.equal(player(w).debt,0)
  assert.equal(player(w).marks.collisionBills,charge-start)
  assert.equal(w.downSigns?.[postKey(sign.p)],sign.direction)
  assert.ok(w.log.at(-1)?.text.includes('liability'))
  assert.ok(w.log.at(-1)?.text.includes('Sign replacement'))
  assert.deepEqual(replay({first:29,steps:[id]}),w)
  assert.throws(()=>execute(w,contactToken([sign])))
  assert.throws(()=>execute(w,'claims:pay'))
  player(w).cash=127
  execute(w,'claims:pay')
  assert.equal(player(w).marks.collisionBills,charge-start-127)
  assert.equal(player(w).cash,0)
  player(w).cash=charge
  execute(w,'claims:pay')
  assert.equal(player(w).marks.collisionBills,0)
  assert.equal(player(w).cash,start+127)
  assert.throws(()=>execute(w,'claims:pay'))
  assert.equal(fresh(29).downSigns,undefined)
})

test('the city retains damage across residents but the driver keeps the costs',()=>{
  const w=fresh(29)
  execute(w,contactToken([sign]))
  const original=player(w).marks.collisionBills
  w.lead=31
  assert.equal(player(w).marks.collisionBills,undefined)
  const post=streetPost(sign.p,.16,false)
  const field=signField([post],new T.Group(),new T.MeshBasicMaterial())
  field.restore(w.downSigns)
  assert.ok(post.yielded)
  assert.equal(touch(carBox(sign.p,0,'hybrid'),post),undefined)
  assert.equal(w.people[29].marks.collisionBills,original)
  const standing=streetPost(sign.p,.16,false)
  assert.ok(touch(carBox(sign.p,0,'hybrid'),standing))
  const tilt=(t:number)=>signTilt(sign.p,.16,sign.direction,t,sign.speed)
  assert.equal(tilt(0),0)
  assert.ok(tilt(.2)>0&&tilt(.2)<tilt(.45))
  assert.ok(tilt(2)>1.2&&tilt(2)<1.85)
})

test('malformed measurements, extra fields and duplicate signs cannot modify the timeline',()=>{
  const w=fresh(29),copy=fresh(29)
  const ok=contactToken([walker])
  assert.deepEqual(readContacts(ok),[walker])
  for(const token of ['impact:','impact:s~1~2~-~-1','impact:p~1~2~-4~6','impact:p~1~2~99~18000',
     'impact:p~0~0~502~5','impact:p~1~0~1~5:9999',ok+'~2',contactToken([sign,sign])]){
    assert.throws(()=>execute(w,token))
    assert.deepEqual(w,copy)
  }
})

test('a brush, a fall and a recovery finish in a neutral pose',()=>{
  for(const speed of [.5,2.5,8,20,49]){
    let low=0
    for(let i=0;i<1200;i++){
      const {drop,lean,spread,lift}=recovery(speed,i/90)
      assert.ok(drop>=0&&drop<=1&&spread>=0&&spread<=1&&Math.abs(lean)<1.65&&lift>=0)
      low=Math.max(low,drop)
    }
    const end=recovery(speed,13)
    assert.equal(end.done,true)
    assert.ok(!end.drop&&!end.lean&&!end.spread&&end.lift<.001)
    assert.ok(speed<1?low<.2:low>.92)
  }
})
