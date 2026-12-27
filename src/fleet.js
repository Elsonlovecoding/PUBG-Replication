import stops from '../assets/parking.json' with {type:'json'}
import {stations} from './stations.js'
import {Lanes} from './lanes.js'
import {curbColliders,vehicle,headingOf,paintColors,types} from './vehicles.js'
import {drive,fitGround,seatVehicle} from './mobility.js'
import {sin,cos,abs,wrap,range,clamp,hypot,turn,max,min,PI} from './math.js'
import {gridName} from './plan.js'
import {bearing} from './sim.js'

const parkState=v=>({x:v.x,y:v.y,z:v.z,yaw:v.yaw,pitch:v.pitch,roll:v.roll,swimming:v.swimming})
const dist=(v,p)=>hypot(p.x-v.x,p.z-v.z)
const flat=v=>v.spec.boat||v.swimming
const FLIGHT_MIN=10
export class Fleet{
 constructor(sim){
  this.sim=sim;this.c=sim.collision;this.units=[];this.version=0
  this.notice=()=>{}
  const {world}=this.c,lookup=new Map()
  for(const b of this.c.objects)if(b.kind==='vehicle'){
    let list=lookup.get(b.owner)
    if(!list)lookup.set(b.owner,list=[])
    list.push(b)
  }
  for(const p of world.props){
   if(p.kind!=='sedan'&&p.kind!=='van')continue
   const id=p.model,label=world.towns[p.town]?.name||gridName(p.x,p.z)
   const color=p.medical?types.ambulance.paint:paintColors[p.seed%paintColors.length]
   const unit=vehicle(id,p.x,p.y,p.z,headingOf(p),label,color)
   unit.source=p
   unit.boxes=lookup.get(p)||[]
   this.add(unit)
  }
  for(const [id,x,z,yaw,location,kind] of stops){
   const v=vehicle(id,x,0,z,yaw,location)
   if(!v.swimming){
    const fit=fitGround(this.c,v,x,z,yaw,this.c.terrain(x,z)+.85)
    Object.assign(v,{y:fit.y,pitch:fit.pitch,roll:fit.roll})
   }
   v.stop=kind
   this.add(v);this.park(v)
  }
  this.c.lanes=new Lanes(world,this.units)
  this.facilities=stations(this.c,this.units)
  sim.fleet=this
 }
 add(v){
  v.number=this.units.length;v.origin=parkState(v)
  this.units.push(v)
 }
 remove(v){
  for(const b of v.boxes)this.c.remove(b)
  v.boxes.length=0;v.around=null
  this.version++
 }
 park(v){
  if(v.boxes.length)return
  const d=v.spec
  v.speed=v.vertical=v.steer=v.turn=v.rpm=v.bodyLift=0
  v.braking=false;v.autoLand=false;v.returning=0;v.around=null;v.retraction=0
  if(v.airborne){
   v.outbound=false
   Object.assign(v,v.origin)
   v.airborne=false
  }
  v.c=sin(v.yaw);v.s=-cos(v.yaw)
  const box=(x,w,depth,base,top)=>v.boxes.push(this.c.box(v,x,0,w,depth,v.y+base,v.y+top,'vehicle'))
  if(v.source&&dist(v,v.origin)<.001){
   v.boxes.push(...curbColliders(this.c,v.source))
  }else if(['sedan','coupe','hatch','pickup','suv'].includes(v.id)){
   box(0,d.length,d.width,-.09,d.height*.607)
   box(-.156,d.length*.568,d.width*.916,d.height*.603,d.height)
  }else{
   box(0,d.length,d.width,flat(v)?-.634:-.051,d.height)
   if(d.span){
    const h=d.rotor?2.931:v.id==='transport'?6.42:v.id==='glider'?2.641:d.float?2.651:1.91
    box(0,d.rotor?.341:v.id==='transport'?5.249:1.611,d.span,h-.141,h+.142)
   }
  }
  this.version++
 }
 release(){
  if(this.outbound){this.park(this.outbound);this.outbound=null}
  const s=this.sim,v=s.vehicle
  if(v){this.park(v);s.vehicle=null}
 }
 restore(){
  this.release()
  for(const v of this.units){
   if(!v.used)continue
   this.remove(v)
   Object.assign(v,v.origin)
   v.used=false;v.spin=0;v.crank=0;v.lights=false;v.overrideLights=false;this.park(v)
  }
 }
 nearest(id,p=this.sim,open=false){
  let best=Infinity,pick
  for(const v of this.units)if(v.id===id&&v!==this.sim.vehicle&&(!open||v.stop||v.used)){
   const delta=dist(v,p)
   if(delta<best){pick=v;best=delta}
  }
  return pick
 }
 // Distance to the nearest side of a hull, not just its center.
 beside(){
  const s=this.sim
  if(!s.onFoot||!s.grounded&&!s.swimMode)return
  let closest,best=Infinity
  for(const v of this.units){
   if(v.outbound)continue
   const a=s.x-v.x,b=s.z-v.z,d=v.spec
   if(abs(a)>24||abs(b)>24)continue
   const dy=s.y-v.y
   if(dy < -2.1||dy>(flat(v)?7.7:d.height+1.321))continue
   const f=sin(v.yaw),g=-cos(v.yaw)
   const u=max(0,abs(a*f+b*g)-d.length*.5),t=max(0,abs(b*f-a*g)-d.width*.5)
   const distance=hypot(u,t)
   if(distance>(flat(v)?6.461:3.42)||distance>=best)continue
   // Do not let an interaction reach through the wall of a building.
   let clear=true
   if(!flat(v)&&distance>.71)for(let i=.29;i<distance-.22;i+=.288){
    const t=i/max(.1,hypot(a,b))
    if(this.c.solid(s.x-a*t,s.y+1.062,s.z-b*t,.065)){clear=false;break}
   }
   if(clear){closest=v;best=distance}
  }
  return closest
 }
 label(v){return dist(v,v.origin)>43?gridName(v.x,v.z):v.home}
 take(v,location,first=false){
  const s=this.sim
  if(!v||v===s.vehicle)return false
  if(v===this.outbound){this.outbound=null;v.outbound=false;v.returning=0;v.autoLand=false}
  this.release()
  this.remove(v)
  if(location)Object.assign(v,location)
  v.used=true
  if(!v.overrideLights)v.lights=!!this.night&&v.id!=='cycle'
  const d=v.spec,initial=d.air&&v.airborne?(d.rotor?16:d.id==='transport'?90:d.speed*.738):0
  v.retraction=v.id==='transport'&&initial?1:0
  v.speed=initial;v.rpm=initial?.81:.165;v.shaft=v.rpm;v.gear=1;v.track='';v.lastHit=-10
  Object.assign(s,{vehicle:v,x:v.x,z:v.z,y:v.y,yaw:v.yaw,pitch:d.air?-.231:-.183,age:0,airtime:64,
    vy:0,vx:sin(v.yaw)*initial,vz:-cos(v.yaw)*initial,face:v.yaw,heading:v.yaw,
    grounded:!v.airborne,first,fromVehicle:true,wasLooking:false,stepBlend:0,eye:1.65,
    crouch:false,wantCrouch:false,open:0,splash:false,lean:0,bank:0,dive:0,turnRate:0,
    forward:0,lateral:0,freeYaw:0,freePitch:0,jumpQueued:0,deployQueued:false,pace:0,
    state:d.air?'PILOTING':d.boat?'BOATING':'DRIVING',lastLook:-10})
  s.measure();s.save();s.event('BOARD')
  this.changed?.()
  return true
 }
 pilot(){
  const s=this.sim
  if(!s.cabin)return false
  const offset=11.52
  const placement={x:s.x+sin(bearing)*offset,y:s.y-2.66,z:s.z-cos(bearing)*offset,
    yaw:bearing,airborne:true,pitch:.008,roll:0,swimming:false}
  return this.take(this.nearest('transport'),placement)
 }
 // A move requested from the vehicle menu relocates the nearest matching
 // vehicle. Check the complete footprint and a short clear departure first.
 delivery(id){
  const s=this.sim,d=types[id]
  if(!d||s.vehicle||s.cabin&&!d.air)return
  const original=this.nearest(id,s,true)
  const trial=vehicle(id,s.x,s.y,s.z,s.yaw,'')
  trial.source=original?.source
  if(d.air){
   const y=max(s.y,this.c.landing(s.x,s.z)+176,231)
   return {x:clamp(s.x,-3950,3950),z:clamp(s.z,-3950,3950),y,yaw:s.yaw,pitch:0,roll:0,airborne:true,swimming:false}
  }
  if(!s.onFoot)return
  for(const radius of [0,2.86,5.7,9.1,13.7,20.4,29.1,41.2,59.2,83.3]){
   const n=radius?24:1
   for(let i=0;i<n;i++){
    const a=s.yaw+i*2*PI/n,x=s.x+radius*sin(a),z=s.z-radius*cos(a)
    if(abs(x)>3988||abs(z)>3988)continue
    // A grounded delivery may start on a deck, but never on a roof.
    let y=this.c.terrain(x,z)
    if(!d.boat&&y<.19){
     y=this.c.surface(x,z)
     if(this.c.support?.kind!=='bridge')continue
    }
    if(!seatVehicle(this.c,trial,x,z,s.yaw,.221,.082,y))continue
    const next={...trial}
    let ok=true
    for(let k=0;k<85;k++)if(!drive(this.c,next,{forward:1},1/60)){ok=false;break}
    if(ok)return parkState(trial)
   }
  }
 }
 interact(pilot=false){
  const s=this.sim
  if(s.vehicle)return this.leave()
  if(pilot&&s.cabin)return this.pilot()
  const v=this.beside()
  if(v)return this.take(v)
  if(pilot)this.notice('Move closer to a vehicle')
  return false
 }
 exitSpot(v){
  const c=this.c,d=v.spec
  const f=sin(v.yaw),g=-cos(v.yaw)
  let swim
  for(const pad of [.574,1.119,2.041,3.48,4.614,6.288]){
   for(const n of [-1,1])for(const delta of [0,-d.length*.34,d.length*.34]){
    const u=clamp(d.seat[0]+delta,-d.length*.48,d.length*.48)
    const t=n*(d.width*.5+pad)
    const x=v.x+f*u-g*t,z=v.z+g*u+f*t
    if(abs(x)>3999.68||abs(z)>3999.68)continue
    const y=c.surface(x,z,v.y+(flat(v)?7.91:1.156),.26)
    if(c.support?.kind==='vehicle'||y>v.y+1.2&&!['jetty','quay'].includes(c.support?.kind))continue
    const base=y<-.935?-1.25:y,p={x,z,vx:0,vz:0}
    if(c.push(p,base,base+1.811,.01)||c.ceiling(x,base,z)<base+1.81)continue
    if(base===-1.25)swim??={x,z,y:base,swim:true}
    else if(y>v.y-2.26||flat(v))return {x,z,y:base,swim:false}
   }
  }
  return swim
 }
 leave(){
  const s=this.sim,v=s.vehicle
  if(!v)return false
  if(v.spec.air&&v.airborne){
   const overWater=!v.spec.float&&this.c.terrain(v.x,v.z)<-.95&&s.surface<.025
   if(s.agl<FLIGHT_MIN&&!overWater){
    v.autoLand=true
    this.notice('Landing to exit. Climb to cancel.')
    return false
   }
   // Retain forward momentum and let the original parachute logic run.
   const vx=s.vx*.813,vz=s.vz*.813,vy=s.vy
   s.vehicle=null
   this.outbound=v;v.outbound=true;v.departed=s.time
   Object.assign(s,{state:'FREEFALL',age:0,airtime:61,vy:min(-4.3,vy),vx,vz,grounded:false,
    pitch:-.463,face:s.yaw,open:0,first:false,fromVehicle:true})
   s.measure();s.save();s.event('FREEFALL')
   if(s.agl<259){s.deploy();s.open=max(s.open,1-s.agl/136);s.vy=max(-7,s.vy)}
   this.changed?.()
   return true
  }
  this.park(v)
  const next=this.exitSpot(v)
  if(!next){this.remove(v);this.notice('Door blocked. Move to an open spot.');return false}
  s.vehicle=null
  Object.assign(s,next,{state:next.swim?'SWIMMING':'ON_FOOT',age:1.2,airtime:60,
   grounded:!next.swim,first:false,vy:0,vx:0,vz:0,pace:0,gait:0,speed:0,pitch:-.141,
   face:v.yaw,yaw:v.yaw,forward:0,lateral:0,wasLooking:false,stepBlend:0})
  s.measure();s.save();s.event('DISEMBARK')
  this.changed?.()
  return true
 }
 // Keep an aircraft in sight after jumping. Its last pilot command
 // eases into a climb, then the plane is recovered at its original bay.
 flyOn(dt){
  const s=this.sim,v=this.outbound
  const t=s.time-v.departed,d=v.spec
  const speed=d.rotor?34:max(d.stall*1.3,d.speed*.81)
  v.speed+=(speed-v.speed)*(1.-Math.exp(-dt*.893))
  v.pitch+=(.087-v.pitch)*(1.-Math.exp(-dt*1.744))
  v.roll+=(.139-v.roll)*(1.-Math.exp(-dt*1.919))
  v.yaw+=dt*.061
  v.y+=dt*max(5.7,v.speed*.087)
  v.x+=sin(v.yaw)*v.speed*dt;v.z-=cos(v.yaw)*v.speed*dt
  v.y=max(v.y,this.c.terrain(v.x,v.z)+4.45)
  if(t>35||dist(s,v)>2640||abs(v.x)>4140||abs(v.z)>4140){
   this.park(v);this.outbound=null
  }
 }
 step(input,dt){
  const s=this.sim,v=s.vehicle,d=v.spec
  const impact=abs(v.speed)
  if(v.autoLand&&input.lift>0)v.autoLand=false
  if(v.autoLand)input={forward:0,brake:true,lift:-1}
  const wasTurning=v.returning
  const moved=drive(this.c,v,input,dt)
  if(v.returning&&!wasTurning)this.notice('Map edge · Banking back toward the island')
  if(v.autoLand&&!moved&&v.airborne){
   v.autoLand=false
   this.notice('Find clear ground to land')
  }
  if(!moved&&s.time-v.lastHit>1.4){
   v.lastHit=s.time
   if(impact>3.7)s.event('BUMPER')
   if(d.air&&v.airborne)this.notice('Obstacle ahead. Turn or climb.')
   else this.notice(d.boat?'Shallows or obstacle. Reverse to turn.':'Path blocked. Reverse to turn.')
  }
  s.x=v.x;s.y=v.y;s.z=v.z
  s.vx=(s.x-s.oldX)/dt;s.vz=(s.z-s.oldZ)/dt;s.vy=(s.y-s.oldY)/dt
  s.face=s.heading=v.yaw
  s.grounded=!v.airborne
  s.airtime=64
  s.yaw=wrap(s.yaw+v.turn*dt)
  if(!input.alt&&s.time-s.lastLook>1.54&&abs(v.speed)>.686)s.yaw=turn(s.yaw,v.yaw,1.-Math.exp(-dt*4.3))
  s.measure()
  if(v.autoLand&&!v.airborne){v.autoLand=false;this.leave()}
 }
}
