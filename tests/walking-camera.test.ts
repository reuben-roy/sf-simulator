import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WalkingCamera } from '../src/walking-camera.ts'

test('no automatic yaw during key combinations, stick gestures, short taps or backing up', () => {
  const camera = new WalkingCamera()
  let time = 0
  for (const [forward,right] of [[0,1],[1,1],[1,0],[0.01,-0.99],[-1,0]]) {
    for(let i=0;i<90;i++){
      time+=1/60
      camera.drive(forward,right,true,time,1/60)
      assert.equal(camera.follow(0,.2,Math.atan2(-right,forward),time,1/60),undefined)
    }
  }
  camera.drive(0,0,false,time,1/60)
  assert.equal(camera.follow(0,.2,Math.PI,time+5,1/60),undefined)
  for(let i=0;i<60;i++)camera.drive(1,0,true,time+5+i/60,1/60)
  camera.drive(0,1,true,time+6,.08)
  camera.drive(0,0,false,time+6.1,.02)
  assert.equal(camera.follow(0,.2,-1.57,time+9,.02),undefined)
})

test('a committed turn eases in after release, with bounded angular speed and no overshoot', () => {
  for(const fps of [15,30,60,120]){
    const camera=new WalkingCamera(),dt=1/fps
    for(let i=0;i<fps;i++)camera.drive(0,-1,true,i*dt,dt)
    let yaw=0
    for(let i=0;i<4*fps;i++){
      const time=1+i*dt
      camera.drive(0,0,false,time,dt)
      const next=camera.follow(yaw,.2,Math.PI/2,time,dt)?.yaw??yaw
      if(i/fps<.3)assert.equal(next,0)
      assert.ok(next>=yaw&&next<=Math.PI/2)
      assert.ok(next-yaw<1.56*dt)
      yaw=next
    }
    assert.ok(Math.abs(yaw-Math.PI/2)<.002)
  }
})

test('manual orbit takes priority even midway through an automatic return',()=>{
  const camera=new WalkingCamera()
  camera.reset(.15)
  camera.look(0)
  const view=camera.follow(2,.6,0,2,.05)!
  assert.ok(view.yaw<2)
  camera.look(2)
  assert.equal(camera.follow(-.7,.8,0,3.4,.05),undefined)
  const next=camera.follow(-.7,.8,0,3.46,.05)!
  assert.ok(next.yaw<-.68&&next.yaw>-.7)
  for(let i=1;i<80;i++)camera.follow(next.yaw,next.tilt,0,3.46+i/20,.05)
  assert.ok(Math.abs(next.tilt-.15)<.002)
})

test('world-space walks follow across the angle seam and scripted views reset',()=>{
  const camera=new WalkingCamera()
  camera.drive(0,0,true,0,.05)
  const view=camera.follow(3.1,.2,-3.1,2,.05)!
  assert.ok(view.yaw>3.1&&view.yaw<Math.PI)
  camera.reset()
  assert.equal(camera.follow(1,.5,2,10,.05),undefined)
})
