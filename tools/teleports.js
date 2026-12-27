import {Fleet} from '../src/fleet.js'
import {buildWorld} from '../src/world.js'
import {Simulation} from '../src/sim.js'
import {Collision,R} from '../src/collision.js'
import {destination} from '../src/travel.js'
import {bridges} from '../src/plan.js'
import {rand,TAU,at,clamp} from '../src/math.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const w=buildWorld(),c=new Collision(w),s=new Simulation(c)
// Include the parked fleet, landing pads and docks in every collision query.
new Fleet(s)
const random=rand(1880),pick=a=>a[Math.floor(random()*a.length)]
const total=+process.argv[2]||36000
const report={total,attempts:{},surfaces:{},shifted:0,maxShiftM:0,failures:0,examples:[]}
const fail=(x,z,group,d,why)=>{
 report.failures++
 report.reasons??={};report.reasons[why]=(report.reasons[why]||0)+1
 if(report.examples.length<8)report.examples.push({x,z,group,d,why})
}
function test(x,z,group){
 const d=destination(c,x,z)
 report.attempts[group]=1+(report.attempts[group]||0)
 if(!d)return fail(x,z,group,d,'no candidate')
 report.surfaces[d.where]=1+(report.surfaces[d.where]||0)
 if(d.offset>.001)report.shifted++
 report.maxShiftM=Math.max(report.maxShiftM,d.offset)
 s.first=!!(report.shifted%2);const first=s.first
 s.teleport(d)
 if(!Number.isFinite(s.x+s.y+s.z)||!s.onFoot||s.swimMode!==d.swim||s.first!==first||
  s.vx||s.vz||s.vy||s.open||s.oldX!==d.x||s.oldZ!==d.z||s.oldY!==d.y)return fail(x,z,group,d,'invalid arrival')
 for(let j=0;j<18;j++)s.tick({})
 if(group==='bridge'&&(d.kind!=='bridge'||!bridges.some(([a,b,u,v,y,w])=>x>=Math.min(a,u)-w/2&&x<=Math.max(a,u)+w/2&&z>=Math.min(b,v)-w/2&&z<=Math.max(b,v)+w/2&&Math.abs(d.y-y)<.25)))return fail(x,z,group,d,'not on deck')
 if(s.swimMode!==d.swim||Math.abs(d.y-s.y)>.32||Math.hypot(s.x-d.x,s.z-d.z)>.1)return fail(x,z,group,d,'unstable')
 for(const o of c.nearby(s.x,s.z,.87)){
  if(o.bottom>s.y+1.71||o.top+(o.rise||0)<s.y+.05)continue
  if(c.distance(o,s.x,s.z)<R-.005&&c.top>s.y+.05)return fail(x,z,group,d,'collision '+o.kind)
 }
 for(let dir=0;dir<8;dir++){
   s.look(Math.PI*.25,0)
   for(let j=0;j<22;j++)s.tick({forward:1})
   if(Math.hypot(s.x-d.x,s.z-d.z)>.284)return
 }
 fail(x,z,group,d,'no exit')
}
for(let i=0;i<total;i++){
 if(i<w.buildings.length){const b=w.buildings[i];test(b.x,b.z,'building');continue}
 switch(i%7){
  case 0:{
   const b=pick(w.buildings)
   test(...at(b,(random()-.5)*(b.w+2),(random()-.5)*(b.d+2)),'facade');break
  }
  case 1:{
   const [x,z,u,v,,width]=pick(bridges)
   const f=random(),n=(random()-.5)*width
   const dx=u-x,dz=v-z,L=Math.hypot(dx,dz)
   test(x+dx*f-n*dz/L,z+dz*f+n*dx/L,'bridge');break
  }
  case 2:{
   const n=Math.floor(random()*w.trees.length/6)*6
   test(w.trees[n],w.trees[n+2],'trunk');break
  }
  case 3:{
   const p=pick(w.props)
   test(p.x,p.z,'prop');break
  }
  case 4:{
   const p=pick(c.objects)
   test(p.x,p.z,'solid');break
  }
  case 5:test(Math.floor(random()*33)*250-4000,Math.floor(random()*33)*250-4000,'seam');break
  default:test(random()*8000-4000,random()*8000-4000,'random')
 }
}
writeFileSync('reports/teleports.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
assert.equal(report.failures,0)
