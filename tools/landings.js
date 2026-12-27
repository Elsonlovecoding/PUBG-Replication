// Seeded approaches to roof eaves, rails, shorelines, forest, mountains and towns.
// Every attempt uses the same fixed timestep and collision controller as the game.
import {Fleet} from '../src/fleet.js'
import {buildWorld} from '../src/world.js'
import {Simulation} from '../src/sim.js'
import {Collision,R} from '../src/collision.js'
import {rand,TAU,at,sin,cos} from '../src/math.js'
import {bridges,peaks} from '../src/plan.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const world=buildWorld(),c=new Collision(world)
const random=rand(31289),pick=a=>a[Math.floor(random()*a.length)]
const s=new Simulation(c)
// Include the parked fleet, landing pads and docks in every collision query.
new Fleet(s)
const a=+process.argv[2]||6000
let stats={attempts:a,transitions:{},surfaces:{},under:0,overlap:0,locked:0,nonfinite:0,examples:[]}
let maxPenetration=0
for(let i=0;i<a;i++){
 let x,z,angle=random()*TAU
 switch(i%6){
  case 0:{
   const b=pick(world.buildings)
   ;[x,z]=at(b,(random()-.5)*(b.w+1),(random()<.5?-1:1)*(b.d*.5+random()-.42))
   break
  }
  case 1:{
   const [x0,z0,x1,z1,,width]=pick(bridges)
   const f=random(),n=(random()-.5)*(width+1.9)
   const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz)
   x=x0+dx*f-n*dz/L;z=z0+dz*f+n*dx/L
   break
  }
  case 2:{
   const [a,b,w,d]=pick(peaks);x=a+(random()-.5)*w*1.5;z=b+(random()-.5)*d*1.5;break
  }
  case 3:{
   const j=6*Math.floor(random()*world.trees.length/6)
   x=world.trees[j]+random()-.5;z=world.trees[j+2]+random()-.5;break
  }
  case 4:{
   const t=pick(world.towns);x=t.x+(random()-.5)*t.w*2;z=t.z+(random()-.5)*t.d*2;break
  }
  default:x=(random()-.5)*8000;z=(random()-.5)*8000
 }
 const h=c.landing(x,z)
 const v=random()*16.8
 s.reset()
 Object.assign(s,{x,y:h+1+random()*4,z,face:angle,yaw:angle,heading:angle,pitch:-.19,airtime:50,state:'PARACHUTING',grounded:false,open:1,vx:sin(angle)*v,vy:-1.8-random()*6,vz:-cos(angle)*v})
 s.measure();s.save()
 const controls={forward:pick([-1,0,1]),right:pick([0,0,1,-1])}
 let failed=''
 for(let j=0;j<60*70&&!s.onFoot;j++)s.tick(controls)
 if(!s.onFoot)throw new Error('no landing at '+[x,z])
 stats.transitions[s.state]=(stats.transitions[s.state]||0)+1
 for(let j=0;j<60;j++)s.tick({})
 let nearby=c.nearby(s.x,s.z,.85),collider=''
 const below=c.surface(s.x,s.z,s.y+.1,R-.018)
 if(!s.swimMode&&s.y<below-.06){failed='under';stats.under++}
 if(!Number.isFinite(s.x+s.y+s.z)){failed='nonfinite';stats.nonfinite++}
 const surface=s.swimMode?'sea':c.support?.kind||'ground'
 stats.surfaces[surface]=(stats.surfaces[surface]||0)+1
 for(let o of nearby){
  if(o.bottom>s.y+1.73||o.top+(o.rise||0)<s.y+.05)continue
  const d=c.distance(o,s.x,s.z)
  if(d>R-.006||c.top<s.y+.048)continue
  collider=o.kind
  maxPenetration=Math.max(maxPenetration,R-d)
  failed='overlap';stats.overlap++;break
 }
 let prev=[s.x,s.y,s.z],moved=false
 for(let dir=0;dir<8&&!moved;dir++){
  s.look(Math.PI*.25,0)
  for(let j=0;j<22;j++)s.tick({forward:1})
  moved=Math.hypot(s.x-prev[0],s.z-prev[2])>.284
 }
 if(!moved){failed+=' locked';stats.locked++}
 if(failed&&stats.examples.length<12)stats.examples.push({i,origin:[x,z],prev,surface,collider,failed})
}
stats.maxPenetration=maxPenetration
console.log(JSON.stringify(stats))
if(process.argv[3])writeFileSync('reports/'+process.argv[3]+'.json',JSON.stringify(stats,null,2)+'\n')
assert.equal(stats.nonfinite+stats.under+stats.overlap+stats.locked,0)
