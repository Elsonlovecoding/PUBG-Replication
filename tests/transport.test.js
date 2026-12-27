import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {destination} from '../src/travel.js'
import {groups} from '../src/vehicles.js'
import {buildRide,orientation,heave} from '../src/rolling-stock.js'
import {wheelKit,rotorKit} from '../src/chassis.js'
import {FlightControls,landingGear} from '../src/flight-controls.js'
import {flightDeck} from '../src/instruments.js'
import {runway} from '../src/plan.js'
import {Fleet} from '../src/fleet.js'
import {Simulation,DT,bearing} from '../src/sim.js'
import {Collision} from '../src/collision.js'
import {buildWorld} from '../src/world.js'
import {roster,vehicle} from '../src/vehicles.js'
import {drive,motor,seatVehicle,overlaps,waterRoom} from '../src/mobility.js'
import {orient,at,wrap} from '../src/math.js'
const world=buildWorld(),c=new Collision(world),s=new Simulation(c),f=new Fleet(s)
function reset(){f.restore();s.reset()}
function advance(frames,input){for(let i=0;i<frames;i++)s.tick(input)}
function displacement(a,b=a.origin){return Math.hypot(a.x-b.x,a.z-b.z)}

const initial=c.objects.length
const parked=()=>c.objects.filter(o=>o.kind==='vehicle')
const fields=['x','y','z','steer','speed','yaw','roll','pitch','vertical','rpm','turn','spin','bodyLift']
const finite=v=>{for(const n of fields)assert.ok(Number.isFinite(v[n]),v.id+' '+n)}
const active=id=>{
 reset()
 const v=f.nearest(id,s,true)
 assert.ok(f.take(v))
 return v
}
const step=(v,frames,controls)=>{
 for(let i=0;i<frames;i++)s.tick(controls)
 finite(v)
}
test('every model has a reserved departure, a name and a complete driver position',()=>{
 assert.equal(f.units.length,278)
 assert.equal(f.units.filter(v=>v.source).length,178)
 assert.equal(roster.length,27)
 assert.deepEqual(groups.map(g=>roster.filter(v=>v.group===g).length),[18,4,5])
 assert.equal(f.units.filter(v=>v.stop).length,100)
 for(const d of roster){
  const v=f.nearest(d.id,s,true)
  assert.ok(v.stop&&v.home&&d.seat.length===3&&d.seat.every(Number.isFinite))
  assert.ok(Math.abs(d.seat[2])<d.width*.5&&Math.abs(d.seat[0])<d.length*.5)
  assert.ok([d.length,d.height,d.width,d.speed,d.accel].every(x=>Number.isFinite(x)&&x>0))
  assert.ok(d.air||d.boat||d.base>0&&d.radius>0&&d.grip>0)
 }
})

test('enter, leave and re-enter every one of the 278 vehicles without stale colliders',()=>{
 for(const v of f.units){
  reset()
  const boxes=[...v.boxes]
  assert.ok(f.take(v),v.id)
  assert.deepEqual([v.x,v.y,v.z],[s.x,s.y,s.z])
  for(const b of boxes)assert.ok(!c.at(b.x,b.z)?.includes(b))
  assert.equal(s.state,v.spec.air?'PILOTING':v.spec.boat?'BOATING':'DRIVING')
  assert.equal(v.boxes.length,0)
  s.action()
  assert.ok(s.onFoot&&!s.vehicle,v.id+' exit '+v.number)
  assert.equal(f.beside()?.number,v.number)
  for(const b of v.boxes)assert.ok(c.at(b.x,b.z)?.includes(b))
  s.action()
  assert.equal(s.vehicle?.number,v.number,'boarding '+v.id+' '+v.number)
 }
 reset()
 assert.equal(c.objects.length,initial)
 const colliders=parked()
 assert.equal(colliders.length,f.units.reduce((a,b)=>a+b.boxes.length,0))
 assert.equal(new Set(colliders).size,colliders.length)
})

test('the 178 town vehicles can pull away using throttle, steering or reverse',()=>{
 for(const v of f.units.filter(v=>v.source)){
  let best=0
  for(const forward of [1,-1])for(const right of [0,1,-1]){
   if(best>6)continue
   reset();f.take(v)
   for(let i=0;i<200;i++)s.tick({forward,right:i<74?right:0})
   finite(v)
   best=Math.max(best,displacement(v))
  }
  assert.ok(best>=6,v.id+' '+v.number+' trapped after '+best+' m')
 }
 reset()
})

test('all 100 marked departures allow 100 m of straight travel and every aircraft takes off',()=>{
 let shortest=Infinity
 for(const v of f.units.filter(v=>!v.source)){
  reset();f.take(v)
  for(let i=0;i<720&&v.lastHit<0;i++)s.tick({forward:1,sprint:true})
  const run=displacement(v)
  finite(v)
  assert.ok(run>=100,v.home+' '+v.id+' '+v.number+' moved only '+run+' m')
  shortest=Math.min(shortest,run)
  if(v.spec.air)assert.ok(v.airborne&&s.agl>1,[v.id,v.home,v.lastHit,v.x,v.y,v.z,s.agl].join(' '))
 }
 console.log('Shortest marked departure',shortest.toFixed(2),'m')
 reset()
})

test('braking, reverse and turn response for all land and marine craft',()=>{
 for(const d of roster.filter(v=>!v.air)){
  const v=active(d.id)
  step(v,140,{forward:1})
  const point={x:v.x,z:v.z},nose=v.yaw
  assert.ok(v.speed>3.1&&displacement(v)>5,d.id)
  step(v,Math.ceil(v.speed/(10*DT))+3,{brake:true})
  assert.equal(v.speed,0,d.id+' brakes')
  step(v,62,{forward:-1})
  assert.ok(v.speed<0,d.id+' reversing')
  step(v,15,{forward:-1,right:.27})
  assert.ok(v.speed<-.1&&displacement(v,point)>0,d.id+' reverse')
  assert.ok(Math.abs(wrap(v.yaw-nose))>.002,d.id+' reverse turn')
  assert.ok(f.leave(),d.id+' exit')
  assert.ok(f.beside()===v,d.id+' park')
 }
 reset()
})

test('shoreline, water depth and amphibious transition use the island survey',()=>{
 const x=-317,z=1043
 for(const id of ['carrier','sedan']){
  reset()
  const tmp=vehicle(id,x,c.terrain(x,z),z,Math.PI,'')
  assert.ok(seatVehicle(c,tmp,x,z,tmp.yaw))
  const {y,yaw,pitch,roll}=tmp
  const v=f.nearest(id,s,true);f.take(v,{x,y,z,yaw,pitch,roll})
  step(v,556,{forward:1,sprint:true})
  assert.equal(v.swimming,id==='carrier')
  if(v.swimming)assert.ok(c.terrain(v.x,v.z)<-2&&v.speed>3)
  else assert.ok(v.speed===0&&v.lastHit>=0&&c.terrain(v.x,v.z)>-1)
  step(v,1190,{forward:-1})
  assert.ok(!v.swimming&&v.y>1&&v.z<z)
 }
 const v=active('launch')
 assert.equal(waterRoom(c,v,x,z,0),false)
 assert.equal(waterRoom(c,v,-3521,2840,0),true)
 assert.equal(seatVehicle(c,v,x,z,0),false)
 assert.ok(f.leave())
 reset()
})

test('aircraft can brake to a landing and relaunch from the runway, helipad or open water',()=>{
 for(const d of roster.filter(v=>v.air)){
  const v=active(d.id)
  const frames=d.rotor?70:d.id==='transport'?416:247
  step(v,frames,{forward:1,lift:1})
  assert.ok(v.airborne&&s.agl>3&&v.speed>0,d.id+' climb')
  step(v,254,{forward:-1,brake:true,lift:-1})
  assert.equal(v.airborne,false,d.id+' landing')
  assert.equal(v.swimming,!!d.float)
  assert.equal(v.speed,0)
  step(v,frames,{forward:1,lift:1})
  assert.ok(v.airborne&&s.agl>3,d.id+' relaunch')
 }
 reset()
})

test('pilot takeover, flight continuity, ejection and safe parachute deployment',()=>{
 reset();advance(244,{})
 const origin={x:s.x,y:s.y,z:s.z}
 assert.ok(f.interact(true))
 const v=s.vehicle
 assert.equal(v.id,'transport')
 assert.equal(v.yaw,bearing)
 assert.ok(v.airborne&&displacement(v,origin)<15&&Math.abs(v.y-origin.y)<4)
 step(v,79,{forward:1,right:1,lift:1})
 assert.ok(s.y>origin.y+5&&s.agl>500)
 const jump={x:s.x,z:s.z}
 assert.ok(f.leave())
 assert.equal(s.state,'FREEFALL')
 assert.ok(v.outbound&&f.outbound===v&&!v.boxes.length)
 advance(90,{})
 assert.ok(displacement(v,jump)>70&&v.y>s.y)
 s.action();advance(156,{})
 assert.equal(s.state,'PARACHUTING')
 assert.ok(s.open===1&&!s.vehicle)
 advance(2100,{})
 assert.ok(!v.outbound&&!f.outbound&&v.boxes.length>0)
 assert.equal(displacement(v),0)
 reset()
})

test('at low altitude exit lands the aircraft automatically, climb cancels the landing',()=>{
 const v=active('heli')
 step(v,32,{lift:1})
 assert.ok(v.airborne&&s.agl<10)
 assert.equal(f.leave(),false)
 assert.ok(v.autoLand)
 step(v,9,{lift:1})
 assert.ok(!v.autoLand)
 assert.equal(f.leave(),false)
 step(v,215,{})
 assert.ok(!s.vehicle&&!v.airborne&&s.onFoot&&f.beside()===v)
 reset()
})

test('map boundary banks all five aircraft back inwards without losing control',()=>{
 for(const d of roster.filter(v=>v.air)){
  for(let j=0;j<4;j++){
   reset()
   const yaw=(j+1)*Math.PI*.5
   const v=f.nearest(d.id,s,true)
   f.take(v,{x:3940*Math.sin(yaw),y:638,z:-3940*Math.cos(yaw),airborne:true,swimming:false,yaw})
   let returning=false
   for(let i=0;i<741;i++){
    s.tick({forward:1})
    if(v.returning)returning=true
    assert.ok(Math.abs(v.x)<4000&&Math.abs(v.z)<4000)
   }
   assert.ok(returning&&!v.returning&&v.speed>10&&Math.hypot(v.x,v.z)<3850,d.id+' side '+j)
  }
 }
 reset()
})

test('low flight over water avoids a stuck aircraft, allows disembarkation and swimming',()=>{
 for(const d of roster.filter(v=>v.air)){
  reset()
  const v=f.nearest(d.id,s,true)
  f.take(v,{x:-3517,y:17,z:2828,airborne:true,swimming:false,yaw:0})
  step(v,254,{forward:-1,brake:true,lift:-1})
  if(!d.float)assert.ok(v.airborne&&v.y>1.2,d.id)
  else assert.ok(v.swimming&&!v.airborne)
  assert.ok(f.leave())
  advance(140,{})
  assert.ok(s.swimMode,d.id+' water exit')
 }
 reset()
})

test('map travel parks the current unit, restart restores the exact fleet and contacts',()=>{
 const v=active('suv')
 step(v,162,{forward:1})
 const stop={x:v.x,z:v.z}
 const target=destination(c,1700,897)
 s.teleport(target)
 assert.equal(s.vehicle,null)
 assert.ok(s.onFoot&&displacement(v,stop)===0&&v.boxes.length)
 f.take(f.nearest('heli'),f.delivery('heli'))
 assert.ok(s.vehicle?.airborne)
 reset()
 assert.equal(c.objects.length,initial)
 for(const v of f.units){
  assert.equal(displacement(v),0)
  assert.ok(!v.airborne&&!v.lights&&!v.used&&v.boxes.length)
 }
})

test('a pin under your active vehicle resolves after the hull parks',()=>{
 for(const id of ['sedan','bus','launch','transport']){
  const v=active(id),requested=[s.x,s.z]
  const p={...destination(c,...requested),requested}
  const resolved=s.teleport(p)
  const check=destination(c,...requested)
  assert.equal(resolved.where,check.where)
  assert.ok(s.onFoot&&!s.vehicle&&v.boxes.length)
  assert.equal(s.y,check.y);assert.equal(s.z,check.z);assert.equal(s.x,check.x)
  assert.ok(!c.solid(s.x,s.y+.463,s.z,.13),id)
 }
 reset()
})

test('a recovered plane has no stale bank or landing command',()=>{
 const v=active('transport')
 step(v,630,{forward:1,lift:1})
 assert.ok(v.airborne&&f.leave())
 assert.ok(v.outbound)
 v.returning=1;v.autoLand=true
 assert.ok(f.take(v))
 assert.equal(f.outbound,null)
 assert.ok(!v.outbound&&!v.returning&&!v.autoLand)
 step(v,2,{})
 reset()
})

test('rotated body contact, corners, trees and stopping at a thin obstacle',()=>{
 const box={...orient(0,0,Math.PI*.5),w:.031,d:2}
 assert.ok(overlaps(.2,.01,1,0,2,.81,box))
 assert.ok(!overlaps(.2,1,1,0,2,.81,box))
 assert.ok(overlaps(0,0,1,0,2,.81,{x:2.1,z:.87,radius:.22}))
 assert.ok(!overlaps(0,0,1,0,2,.81,{x:2.19,z:1.01,radius:.22}))
 const obstacle={...box,bottom:0,top:2}
 const mock={terrain:()=>1,at:()=>null,groundType:()=>'asphalt',nearby:()=>[obstacle]}
 const v=vehicle('coupe',0,1,5,0,'')
 v.speed=44
 assert.equal(drive(mock,v,{forward:1},.18),false)
 assert.equal(v.speed,0)
 assert.ok(v.z>2.12)
 assert.ok(drive(mock,v,{forward:-1},DT))
 assert.ok(v.speed<0)
})

test('all procedural chassis, seats, glazing, wheels, rotors and instrument panels are finite',()=>{
 function inspect(g,name){
  const p=g.getAttribute('position')
  assert.ok(p.count>2&&g.index.array.every(n=>n>=0&&n<p.count),name)
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),name)
  g.computeBoundingSphere()
  assert.ok(Number.isFinite(g.boundingSphere.radius)&&g.boundingSphere.radius<44,name)
  g.dispose()
 }
 for(const d of roster){
  const {body,glass}=buildRide(d,d.paint)
  if(d.id!=='transport')inspect(body.geometry(),d.id)
  else inspect(flightDeck(d).geometry(),d.id+' deck')
  if(glass?.idx.length)inspect(glass.geometry(),d.id+' glass')
  for(const item of body.wheels)inspect(wheelKit(item).geometry(),d.id+' wheel')
  for(const item of body.rotors)inspect(rotorKit(item).geometry(),d.id+' rotor')
  const angle=new T.Euler(),pose=vehicle(d.id,12,3,14,.873,'')
  orientation(pose,3,angle)
  assert.ok(angle.toArray().slice(0,3).every(Number.isFinite)&&Number.isFinite(heave(pose,.11)))
 }
})

test('automatic shifts change engine speed without hunting or altering road speed',()=>{
 const v={spec:{id:'coupe',speed:50},rpm:1,speed:8.99}
 for(let i=0;i<20;i++)motor(v,true,1/60)
 const from=v.shaft
 assert.equal(v.gear,1)
 v.speed=9.18
 for(let i=0;i<20;i++)motor(v,true,1/60)
 assert.equal(v.gear,2);assert.ok(v.shaft<from-.21);assert.equal(v.speed,9.18)
 v.speed=8.91;motor(v,false,1/60);assert.equal(v.gear,2)
 v.speed=5.91;motor(v,false,1/60);assert.equal(v.gear,1)
 v.speed=50
 for(let i=0;i<40;i++)motor(v,true,1/60)
 assert.equal(v.gear,6)
 assert.ok(v.shaft<=1)
 v.swimming=true;v.rpm=.43
 assert.equal(motor(v,true,1/60),v.rpm)
})

test('transport raises both bogies, deploys them before touchdown and flares above the strip',()=>{
 const v=active('transport')
 const main=new T.Group(),nose=new T.Group()
 let midway=0,last=0,grounded=false
 for(let i=0;i<1120;i++){
  const sink=v.vertical,brake=i>=550
  s.tick(brake?{forward:-1,lift:-1,brake:true}:{forward:1,lift:1})
  const f=v.retraction
  if(!brake)assert.ok(f>=last)
  if(i===550)assert.equal(f,1)
  if(f>0&&f<1)midway++
  assert.ok(Math.abs(last-f)<.011)
  landingGear(main,nose,f)
  nose.updateMatrix()
  const axle=new T.Vector3(10.671,.634,.362).applyMatrix4(nose.matrix)
  assert.ok(axle.y>=.633&&axle.x<=10.672)
  if(f===0)assert.ok(main.visible&&nose.visible)
  if(f===1)assert.ok(!main.visible&&!nose.visible&&axle.y>2.6)
  if(brake&&!v.airborne&&!grounded){
   grounded=true
   assert.equal(f,0)
   assert.ok(sink>-2.6&&Math.abs(v.pitch)<.02)
  }
  last=f
 }
 assert.ok(grounded&&midway>212)
 assert.equal(v.speed,0)
 reset()
})

test('opposed ailerons and paired elevators rotate about their swept hinges',()=>{
 const controls=new FlightControls(),scene=new T.Group(),mat=new T.MeshBasicMaterial()
 for(const name of ['aileron','elevator','flap'])for(let side of [-1,1]){
  const k=controls.hinge(name,side,[side*3,2,8],[side*8,2.3,7])
  k.box(side*5,2.2,8,.2,.1,2,0x667766)
 }
 controls.build(scene,mat)
 controls.pose(13,{steer:1,vertical:12,spec:{climb:20},retraction:.5,speed:50})
 for(const {mesh,origin,axis} of controls.joints){
  mesh.updateMatrix()
  assert.ok(new T.Vector3().applyMatrix4(mesh.matrix).distanceTo(origin)<1e-6)
  assert.ok(axis.clone().applyMatrix4(mesh.matrix).distanceTo(origin.clone().add(axis))<1e-6)
  mesh.geometry.dispose()
 }
 assert.ok(scene.children[0].quaternion.x*scene.children[1].quaternion.x<0)
 assert.ok(scene.children[2].quaternion.x*scene.children[3].quaternion.x>0)
 mat.dispose()
})
