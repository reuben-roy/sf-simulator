import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {fresh,opportunities,atHome,base,execute,replay,player,atWork} from '../src/world'
import {roomKind,hasInterior} from '../src/room-kit'
import {roadside} from '../src/places'
test('Ray can bring his bunk to a gig, walk away and come back for it',()=>{
 const steps=['road:car:1841:w18:26']
 const w=replay({first:18,steps})
 assert.ok(atHome(w)&&atWork(w))
 assert.equal(roomKind(w),'van')
 assert.equal(roomKind(w,true),'rehearsal')
 assert.ok(hasInterior(w,true))
 assert.equal(base(w).key,'w18')
 execute(w,'travel:mina:bus')
 assert.equal(atHome(w),false)
 assert.equal(base(w).key,'w18')
 assert.equal(roomKind(w),'mina')
 assert.throws(()=>execute(w,'sleep'))
 execute(w,'travel:w18:bus')
 assert.equal(roomKind(w),'van')
 execute(w,'sleep')
 assert.equal(player(w).at,'w18')
 assert.deepEqual(w,replay({first:18,steps:steps.concat('travel:mina:bus','travel:w18:bus','sleep')}))
})
test('Park a van outside a named destination, leave it by bike, and take Muni back',()=>{
 const curb=roadside([728,1219])
 const steps=['road:car:504:'+curb,'road:bike:1402:grove','road:car:2001:mina:0:hire']
 const w=replay({first:18,steps})
 assert.equal(base(w).key,curb)
 assert.equal(atHome(w),false)
 const back='travel:'+curb+':bus'
 execute(w,back)
 assert.equal(atHome(w),true)
 assert.equal(roomKind(w),'van')
 assert.ok(opportunities(w).find(a=>a.id==='sleep'))
 assert.deepEqual(w,replay({first:18,steps:steps.concat(back)}))
 assert.throws(()=>execute(fresh(2),'road:car:32:mina:0:hire'))
 assert.throws(()=>execute(w,'road:bike:32:mina:0:hire'))
})
