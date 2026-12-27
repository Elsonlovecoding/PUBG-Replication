// Follow each road polyline with the real 60 Hz movement controller.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Fleet} from '../src/fleet.js'
import {buildWorld} from '../src/world.js'
import {Collision} from '../src/collision.js'
import {Simulation} from '../src/sim.js'
import {tileKey} from '../src/math.js'
import {bridges} from '../src/plan.js'
const w=buildWorld(),c=new Collision(w),s=new Simulation(c)
// Include the parked fleet, landing pads and docks in every collision query.
new Fleet(s)
const run={forward:1,sprint:true}
const report={paths:w.roads.length,runs:0,ticks:0,stopped:[],wet:[],finish:0}
const visited=new Set()
for(const [id,r] of w.roads.entries()){
 for(const reverse of [false,true]){
  const path=reverse?r.path.slice().reverse():r.path
  let [x,z]=path[0],y=c.terrain(x,z)
  if(r.bridge)y=bridges.find(([a,b,d,e])=>a===x&&b===z||d===x&&e===z)[4]
  s.reset();Object.assign(s,{x,y,z,state:'ON_FOOT',grounded:true,vx:0,vy:0,vz:0})
  s.save();s.measure()
  report.runs++
  let ok=true
  for(let j=1;j<path.length;j++){
   const [u,v]=path[j],dist=()=>Math.hypot(u-s.x,v-s.z)
   let limit=215+Math.ceil(60*dist()/6)
   while(dist()>.33&&limit-->0){
    s.yaw=Math.atan2(u-s.x,s.z-v)
    s.tick(run)
    report.ticks++
    if(report.ticks%20===0)visited.add(tileKey(s.x,s.z))
    if(s.swimMode){report.wet.push({id,j,x:s.x,z:s.z});ok=false;break}
   }
   if(dist()>.33){
    ok=false
    const obstacles=[...c.nearby(s.x,s.z,3)].filter(o=>o.top>s.y+.39&&o.bottom<s.y+1.79&&c.distance(o,s.x,s.z)<1.25).map(o=>[o.kind,+o.x.toFixed(2),+o.z.toFixed(2)])
    report.stopped.push({id,reverse,j,x:s.x,y:s.y,z:s.z,to:[u,v],obstacles:obstacles.slice(0,4)})
   }
   if(!ok)break
  }
  if(ok)report.finish++
 }
}
report.sectorsSampled=visited.size
writeFileSync('reports/routes.json',JSON.stringify(report,null,2)+'\n')
console.log(report.runs,'traversals,',report.ticks,'controller ticks,',report.sectorsSampled,'sectors,',report.finish,'reached the far endpoint')
console.log('stops',report.stopped.length,report.stopped.slice(0,3))
assert.equal(report.finish,report.runs)
