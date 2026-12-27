import test from 'node:test'
import assert from 'node:assert/strict'
import {Lanes} from '../src/lanes.js'
import {buildWorld} from '../src/world.js'
import {at} from '../src/math.js'

function raster(lanes,x,z,n=192){
 const data=new Uint8Array(n*n*4)
 lanes.raster(x,z,n,data)
 return (u,v)=>{
  const i=Math.floor(n*.5+(u-x)*4),j=Math.floor(n*.5+(v-z)*4)
  assert.ok(i>=0&&j>=0&&i<n&&j<n)
  const p=(i+j*n)*4
  return Array.from(data.subarray(p,p+4))
 }
}
test('a stripe follows the road and keeps the same phase across contact tile boundaries',()=>{
 const path=Array.from({length:62},(_,i)=>[-100+i*4,.375])
 const lanes=new Lanes({roads:[{width:8,path},{width:4,path:[[-58,14],[74,14]]}]},[])
 const a=raster(lanes,0,0),b=raster(lanes,16,0)
 let marks=0
 for(let i=-31;i<91;i++){
  const x=i/4+.125
  const p=a(x,.375)
  assert.deepEqual(p,b(x,.375))
  if(p[2]>200)marks++
  assert.ok(a(x,1.875)[2]<137)
  assert.ok(a(x,14)[2]<=136)
  assert.equal(lanes.road(x,0),'asphalt')
  assert.equal(lanes.road(x,14),'dirt')
 }
 assert.ok(marks>23&&marks<73)
 assert.equal(lanes.clearance(1,4.375),0)
 assert.equal(lanes.clearance(1,5.375),1)
})
test('center lines stop at the crossing, leaving a continuous paved junction',()=>{
 const path=Array.from({length:41},(_,i)=>[-80+i*4,0])
 const lanes=new Lanes({roads:[{width:8,path},{width:6,path:path.map(([x,z])=>[z,x])}]},[])
 const a=raster(lanes,0,0)
 for(let i=-11;i<=11;i++){
  for(const p of [a(i/4,0),a(0,i/4)]){
   assert.ok(p[1]>143)
   assert.ok(p[2]<137)
  }
 }
})
test('road verges stay clear of hay and poles, including between terrain samples',()=>{
 const world=buildWorld(),lanes=new Lanes(world,[])
 const limits=world.props.filter(p=>p.kind==='townSign')
 const poles=new Set(world.props.filter(p=>p.kind==='pole').map(p=>p.x+','+p.z))
 for(const p of world.props){
  if(p.kind==='hay')assert.ok(lanes.clearance(p.x,p.z)>1.49)
  if(p.kind==='pole'){
   assert.ok(lanes.clearance(p.x,p.z)>.525)
   if(p.next)assert.ok(poles.has(p.next[0]+','+p.next[2]))
  }
 }
 for(const a of limits)for(const b of limits)if(a!==b&&a.town===b.town){
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=118)
 }
})
test('each timber jetty ends beyond the road verge and retains the ferry moorings',()=>{
 const world=buildWorld(),lanes=new Lanes(world,[])
 const piers=world.props.filter(p=>p.kind==='jetty')
 assert.equal(piers.length,4)
 for(const p of piers){
  // Sample the entire deck, including the portion that rests on dry land.
  for(let v=-p.d/2;v<=p.d/2;v+=.5)for(let u=-p.w/2;u<=p.w/2;u+=.5){
   const [x,z]=at(p,u,v)
   assert.ok(lanes.clearance(x,z)>1.75,'Jetty obstructs the shoulder at '+x+', '+z)
  }
 }
 const ferry=piers.find(p=>p.w===12)
 const [x,z]=at(ferry,0,ferry.d/2)
 assert.ok(Math.abs(x+1110.23622)<.01&&Math.abs(z-1669.67323)<.01)
})
