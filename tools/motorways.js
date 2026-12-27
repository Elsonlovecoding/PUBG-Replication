// A steering controller for route verification only. Drive the real body
// with accelerator, steering and brake. Never set velocity, yaw or position
// after spawning at one end of the road. All parked traffic stays present.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Simulation} from '../src/sim.js'
import {Fleet} from '../src/fleet.js'
import {Collision} from '../src/collision.js'
import {buildWorld} from '../src/world.js'
import {bridges} from '../src/plan.js'
import {vehicle} from '../src/vehicles.js'
import {drive,fitGround,overlaps} from '../src/mobility.js'
import {clamp,wrap} from '../src/math.js'
const world=buildWorld(),c=new Collision(world),fleet=new Fleet(new Simulation(c))
const {hypot,sin,cos,abs,atan2,min,max}=Math
const round=n=>Math.round(100*n)/100
const stats={parked:fleet.units.length,polylines:world.roads.length,trials:[],blocks:[]}
function follow(path,road,id,reverse,trial){
 const parts=[]
 let length=0
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,w]=path[i],dx=u-x,dz=w-z
  const n=hypot(dx,dz)
  if(n<.0001)continue
  parts.push({x,z,f:dx/n,g:dz/n,yaw:atan2(dx,-dz),a:length,b:length+n})
  length+=n
 }
 if(!parts.length)return
 const {x,z,yaw}=parts[0]
 const start=road.bridge?bridges.find(([a,b,u,w])=>a===x&&b===z||u===x&&w===z)[4]:c.terrain(x,z)
 const v=vehicle(trial.model,x,start,z,yaw,'Route')
 const initial=fitGround(c,v,x,z,yaw)
 v.y=initial.y;v.pitch=initial.pitch;v.roll=initial.roll
 trial.drives++;trial.bridges+=+!!road.bridge
 let segment=0
 function find(distance){
  let i=segment
  while(i<parts.length-1&&parts[i].b<distance)i++
  return parts[i]
 }
 let n=0,station=0,deviation=0
 let cause='timeout'
 while(n++<length*30+300){
  let p=parts[segment]
  const along=(v.x-p.x)*p.f+(v.z-p.z)*p.g
  station=max(station,p.a+along)
  if(station>=length-.175){
   trial.passed++;trial.km+=length*.001
   trial.maxDeviation=max(trial.maxDeviation,round(deviation))
   trial.slowestKph=min(trial.slowestKph,round(216*length/n))
   return
  }
  while(segment<parts.length-1&&station>=p.b)p=parts[++segment]
  const cross=abs((v.x-p.x)*p.g-(v.z-p.z)*p.f)
  deviation=max(deviation,cross)
  const look=clamp(3.1+.467*v.speed,4.1,12.81)
  const target=find(station+look)
  const tx=target.x+target.f*(station+look-target.a)-v.x,tz=target.z+target.g*(station+look-target.a)-v.z
  const error=wrap(atan2(tx,-tz)-v.yaw)
  const bend=max(abs(wrap(find(station+v.speed*.896+8).yaw-p.yaw)),abs(wrap(target.yaw-p.yaw)))
  const desired=min(road.width<5?14:20,17/(.773+2.97*bend),18/(1+2*abs(error)))
  const right=clamp((error-.105*v.turn)*2.41,-1,1)
  const control={right,forward:v.speed<desired?1:0,brake:v.speed>desired+1.369}
  trial.ticks++
  if(!drive(c,v,control,1/60)){cause='stopped';break}
  if(deviation>road.width*.47){cause='off route';break}
 }
 const d=v.spec,items=[]
 for(const b of c.nearby(v.x,v.z,10)){
  if(b.top+(b.rise||0)<v.y+.277||b.bottom>v.y+d.height+.15)continue
  if(overlaps(v.x,v.z,sin(v.yaw),-cos(v.yaw),d.length*.482+.323,d.width*.48+.21,b))items.push([b.kind,round(b.x),round(b.z)])
 }
 stats.blocks.push({id,reverse,model:d.id,cause,x:round(v.x),z:round(v.z),y:round(v.y),width:road.width,
   station:round(station),length:round(length),deviation:round(deviation),items:items.slice(0,5)})
}
const ids=process.argv.slice(2)
for(const model of ids.length?ids:['sedan','bike','truck','bus']){
 const trial={model,drives:0,passed:0,km:0,ticks:0,bridges:0,maxDeviation:0,slowestKph:300}
 stats.trials.push(trial)
 for(const [id,road] of world.roads.entries()){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(id)))continue
  for(const reverse of [false,true])follow(reverse?road.path.slice().reverse():road.path,road,id,reverse,trial)
 }
 trial.meanKph=round(trial.km*3600*60/trial.ticks)
 trial.km=round(trial.km)
 console.log(trial)
}
console.log('Problems',stats.blocks.length)
writeFileSync(process.env.REPORT||'reports/motorways.json',JSON.stringify(stats,null,2)+'\n')
assert.equal(stats.blocks.length,0)
