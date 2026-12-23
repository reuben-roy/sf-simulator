import {test} from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {filmGate} from '../src/lens-frame'
import {smallPrint,earlierPictures,readPictures} from '../src/negatives'
import {cameraLocation,sendPrint,answerPrint} from '../src/album'
import {waltzStep} from '../src/dance'
import {beat,ending} from '../src/waltz'
import {decode} from '../src/saves'
import {saturdayRun,doors,burst} from '../src/saturday'
import {execute,fresh,mails,replay} from '../src/world'

test('the viewfinder uses the exact center in both orientations',()=>{
  for(const [width,height] of [[390,844],[320,568],[844,390],[844,830],[1520,928],[2560,1080]]){
    const gate=filmGate(width,height)
    assert.ok(Math.abs(gate.width/gate.height-(height>width*1.13?2/3:1.5))<1e-9)
    assert.equal(gate.width+2*gate.x,width)
    assert.equal(gate.height+2*gate.y,height)
    assert.ok(gate.x>=6&&gate.y>=7)
  }
})

test('three pages, one shared message, one reply, no consent on behalf of the recipient',()=>{
  const run=saturdayRun(28)
  const w=replay(run)
  assert.equal(cameraLocation(w),'hall')
  assert.throws(()=>execute(w,'photo:first:0:41'))
  for(const to of [28,0.5,44,1,-2,NaN])assert.throws(()=>sendPrint(w,'stage',0,to))
  const moments=['photo:stage:0:41','saturday:band','saturday:doors','photo:first:1:41','photo:sugar:2:0']
  for(const id of moments){execute(w,id);run.steps.push(id)}
  assert.deepEqual(replay(run),w)
  assert.deepEqual(w.wedding!.prints!.map(p=>p.at),[burst,doors,doors+2])
  assert.equal(w.wedding!.prints!.length,3)
  assert.equal(mails(w,41).filter(m=>m.photo).length,2)
  assert.equal(mails(w,28).filter(m=>m.photo).length,2)
  assert.equal(w.people[41].items.filter(i=>i.includes('Wedding album')).length,2)
  assert.equal(w.people[28].items.filter(i=>i.includes('Wedding album')).length,3)
  assert.equal(answerPrint(w).length,0)
  assert.throws(()=>execute(w,'turn:41'))
  assert.throws(()=>execute(w,'photo:company:2:41'))
  assert.throws(()=>execute(w,'photo:stage:1:0'))
  for(const option of [0,1]){
    const branch=replay({first:28,steps:[...run.steps.slice(0,-1),'turn:41']})
    const id='print-reply:7:'+option
    assert.equal(answerPrint(branch).length,4)
    execute(branch,id)
    assert.equal(answerPrint(branch).length,2)
    assert.throws(()=>execute(branch,'print-reply:7:0'))
    assert.equal(branch.people[23].items.some(i=>i.includes('An envelope for Elena')),option===0)
    assert.equal(mails(branch,28).at(-1)?.from,41)
    execute(branch,'turn:28')
    assert.equal(branch.wedding!.prints!.length,2)
  }
  assert.equal(mails(w,28).at(-1)?.from,28)
})
test('the site, date and subject must all match',()=>{
  const w=fresh(23)
  assert.throws(()=>execute(w,'photo:water:0:10'))
  const kitchen=replay(saturdayRun(41))
  assert.throws(()=>execute(kitchen,'photo:lamps:0:28'))
  assert.throws(()=>execute(kitchen,'photo:water:3:10'))
  assert.throws(()=>execute(kitchen,'photo:water:0:10:1'))
  execute(kitchen,'photo:water:0:10')
  execute(kitchen,'turn:10')
  assert.throws(()=>execute(kitchen,'photo:stage:0:23'))
  assert.equal(kitchen.wedding?.prints?.length,1)
})
test('import and branching keep the exact JPEG with its exposure and reject misplaced or damaged images',async()=>{
  const data=async(width:number,height:number)=>'data:image/jpeg;base64,'+(await sharp({create:{width,height,channels:3,background:'#b03820'}}).jpeg().toBuffer()).toString('base64')
  const picture=await data(768,512)
  assert.ok(smallPrint(picture))
  assert.ok(smallPrint(await data(512,768)))
  assert.ok(!smallPrint(await data(768,768)))
  assert.ok(!smallPrint(picture.substring(0,picture.length-4)))
  assert.ok(!smallPrint('data:image/svg+xml;base64,'+picture.split(',')[1]))
  assert.ok(!smallPrint('https://invalid.example/a.jpg'))
  const run=saturdayRun(41)
  run.steps.push('photo:water:0:28')
  run.pictures=[{step:4,image:picture}]
  const restored=decode(JSON.stringify({version:1,...run}))
  assert.deepEqual(restored.run,run)
  assert.deepEqual(restored.world,replay(run))
  assert.equal(earlierPictures(run.pictures,3),undefined)
  assert.deepEqual(earlierPictures(run.pictures,4),run.pictures)
  for(const bad of [null,[1],{step:1},[{step:3,image:picture}],[...run.pictures,...run.pictures],[{step:4,image:'javascript:bad'}]]){
    assert.throws(()=>readPictures(bad,run.steps))
  }
})

test('both dancers return on the downbeat and plant the weighted foot throughout every step',()=>{
  const worldFoot=(seconds:number,role:1|-1,j:number)=>{
    const pose=waltzStep(seconds,role)
    const {x,z,y}=pose.feet[j]
    return [pose.x+Math.cos(pose.yaw)*x+Math.sin(pose.yaw)*z,y,pose.z+Math.cos(pose.yaw)*z-Math.sin(pose.yaw)*x]
  }
  const distance=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]))
  for(const role of [-1,1] as const){
    for(const j of [0,1])assert.ok(distance(worldFoot(0,role,j),worldFoot(ending,role,j))<.0001)
    for(let i=0;i<36;i++){
      const d=[0,1].map(j=>distance(worldFoot((i+.125)*beat,role,j),worldFoot((i+.636)*beat,role,j)))
      assert.ok(Math.min(...d)<1e-5)
      assert.ok(Math.max(...d)>.01)
    }
  }
})
