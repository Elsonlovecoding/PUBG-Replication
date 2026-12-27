import test from 'node:test'
import assert from 'node:assert/strict'
import {Soundscape,surfField} from '../src/audio.js'
import {N} from '../src/plan.js'

// No audio device. Spy on commands that target the master bus.
function mix(){
 const bank=new Soundscape({})
 const targets=[]
 bank.ctx={state:'running',currentTime:1}
 bank.master={gain:{setTargetAtTime:(...values)=>targets.push(values)}}
 return {bank,targets}
}
test('unmuting from a pause menu never exposes the last engine sample',()=>{
 const {bank,targets}=mix()
 bank.quiet()
 assert.equal(bank.mute(),true)
 assert.equal(bank.mute(),false)
 assert.deepEqual(targets.map(v=>v[0]),[0,0,0])
})
test('pausing between audio updates also suppresses unmute until play resumes',()=>{
 const {bank,targets}=mix()
 bank.next=1.1
 bank.update({},true)
 assert.equal(bank.mute(),true)
 assert.equal(bank.mute(),false)
 assert.deepEqual(targets.map(v=>v[0]),[0,0])
 bank.update({},false)
 assert.equal(bank.mute(),true)
 assert.equal(bank.mute(),false)
 assert.ok(targets.at(-1)[0]>0)
})
test('repeated audio gestures while muted do not attach an output',()=>{
 const s=new Soundscape({})
 assert.equal(s.mute(),true)
 s.start();s.start()
 assert.equal(s.ctx,undefined)
 assert.equal(s.failed,false)
})

test('water to the east follows the listener while the shore stays in place',()=>{
 const grid=new Float32Array(N*N).fill(6)
 assert.deepEqual(surfField(grid,0,0,0),{pan:0,level:0})
 for(let j=0;j<N;j++)grid.fill(-6,j*N+(N>>1)+1,(j+1)*N)
 const north=surfField(grid,0,0,0),south=surfField(grid,0,0,Math.PI)
 const east=surfField(grid,0,0,Math.PI*.5)
 assert.ok(north.pan>.39&&south.pan<-.39)
 assert.ok(Math.abs(east.pan)<1e-6)
 assert.ok(Math.abs(north.pan+south.pan)<1e-6)
 assert.equal(north.level,south.level);assert.equal(north.level,1)
 grid.fill(-6)
 const offshore=surfField(grid,0,0,1)
 assert.ok(Math.abs(offshore.pan)<1e-6)
 assert.equal(offshore.level,1)
})

test('the footstep transient follows gait, camera rotation and perspective',()=>{
 const {bank}=mix()
 const out=[]
 bank.burst=(...args)=>out.push(args[6])
 const walk={gait:.1,face:0,yaw:0,first:true,pace:2}
 const floor={groundType:()=> 'asphalt'}
 const step=()=>{
  out.length=0
  bank.event('STEP',walk,floor)
  assert.equal(out.length,3)
  assert.ok(out.every(x=>x===out[0]))
  return out[0]
 }
 const a=step()
 walk.gait+=Math.PI
 assert.equal(step(),-a)
 walk.yaw=Math.PI
 assert.equal(step(),a)
 walk.first=false
 assert.ok(Math.abs(step())<Math.abs(a))
})
