import * as T from 'three'
import {surfaceMat,IRON,tint} from './geometry.js'
import {Shell,PAINT,CHROME,RUBBER,LAMP,TAIL,black,tire,alloy,vinyl,steel,cream,red,rotorKit,wheelKit} from './chassis.js'
import {car} from './cars.js'
import {utility,smallVehicle} from './utility.js'
import {lightAircraft} from './light-aircraft.js'
import {boat} from './marine.js'
import {floatHull} from './buoyancy.js'
import {landingGear} from './flight-controls.js'
import {Aircraft} from './aircraft.js'
import {PI,cos,sin,abs,hypot,clamp,range,wrap} from './math.js'
import {flightDeck,yoke,pedals,controlColumn,Instruments} from './instruments.js'
import {prepareStandard,afterWater} from './daylight.js'
import {U} from './light.js'
import {handle,stick,stickAngle} from './small-panel.js'
import {rotorSweep} from './shutter.js'

// The parked and occupied versions share a body and wheel geometry. Only
// the immediate neighborhood gets the full running gear and transparent glass.
export function buildRide(d,color=d.paint){
 const body=new Shell(),glass=new Shell()
 if(d.air&&d.id!=='transport')lightAircraft(body,glass,d,color)
 else if(d.boat)boat(body,glass,d,color)
 else if(d.bike||d.id==='rickshaw')smallVehicle(body,glass,d,color)
 else if(['tractor','buggy','carrier'].includes(d.id))utility(body,glass,d,color)
 else if(d.id!=='transport')car(body,glass,d,color)
 return {body,glass}
}
function small(d,color){
 const k=new Shell(),l=d.length,w=d.width,h=d.height
 if(d.boat){
  k.panels([[-l*.48,w*.42,-.132,h*.341],[.29*l,.5*w,-.216,h*.416],[.5*l,.046,.036,h*.486]],color)
  k.box(.012,h*.451,0,l*.362,h*.443,w*.67,vinyl,IRON)
 }else if(d.bike){
  k.box(0,h*.523,0,l*.734,h*.36,w*.626,color,PAINT)
  for(let j of [-1,1])k.tube([d.base*j*.5,d.radius,-w*.114],[d.base*j*.5,d.radius,w*.114],d.radius,d.radius,black,RUBBER,7)
 }else{
  const box=['truck','van','bus','ambulance'].includes(d.id)
  k.box(0,h*.377,0,l,h*.524,w,color,PAINT)
  k.box(-l*.066,h*.734,0,l*(box?.844:.563),h*.437,w*.887,box?color:0x263b41,IRON)
  k.box(-l*.066,h*.968,0,l*(box?.844:.539),h*.068,w*.886,color,PAINT)
  for(let side of [-1,1]){
   k.box(side*l*.496,h*.435,0,.066,h*.11,w*.721,side===1?cream:red,side===1?LAMP:TAIL)
   if(d.medical)k.box(0,h*.56,side*w*.5,l*.796,h*.085,.024,red,PAINT)
   for(let t of [-1,1])k.tube([t*d.base*.5,d.radius,side*w*.347],[t*d.base*.5,d.radius,side*w*.508],d.radius,d.radius,tire,RUBBER,8)
  }
 }
 return k
}

function vehicleMaterial(light,glazed,driven){
 const mat=surfaceMat(light)
 mat.defines={MOTOR:1}
 mat.transparent=glazed;mat.depthWrite=!glazed
 mat.uniforms.vehicleSignals=U(new T.Vector4(0,0,glazed?.43:1,0))
 mat.name=(driven?'Occupied ':'Parked ')+(glazed?'glass':'coachwork')
 return mat
}
export function orientation(v,t,out){
 const d=v.spec
 let pitch=v.pitch,roll=d.air||d.lean||d.boat?v.roll:-v.roll
 if(v.swimming&&v.swell){
  pitch+=v.swell.pitch
  roll+=v.swell.roll
 }
 out.set(roll,PI/2-v.yaw,pitch,'YZX')
}
export function heave(v,time){
 if(v.swimming)return v.swell?.rise||0
 return v.bodyLift*.247
}

export class VehicleView{
 constructor(scene,light,fleet,mat){
  this.scene=scene;this.fleet=fleet;this.light=light
  this.body=vehicleMaterial(light,false,false);this.windows=vehicleMaterial(light,true,false)
  this.ride=vehicleMaterial(light,false,true);this.screen=vehicleMaterial(light,true,true)
  this.stick=handle()
  this.disc=new T.PlaneGeometry(2,2)
  this.column=controlColumn();this.spokes=yoke();this.crank=pedals();this.gauges=new Instruments()
  this.cache=new Map();this.wheelCache=new Map();this.live=new Map()
  this.cargo=new Aircraft(new T.Group(),mat,this.windows)
  prepareStandard(this.cargo.group)
  this.cargo.group.position.set(1.55,4.035,0);this.cargo.group.rotation.y=-PI/2
 }
 template(v,detail){
  const {spec:d,paint}=v,key=d.id+','+paint+','+detail
  if(this.cache.has(key))return this.cache.get(key)
  const k=detail?buildRide(d,paint):{body:small(d,paint)}
  if(d.id==='transport'){
   k.nose=new Shell()
   for(const x of [10.671,-1.647,-3.013])for(const s of [-1,1]){
    const z=(x>0?.362:1.785)*s
    const leg=x>0?k.nose:k.body
    leg.bar([x,2.54,z*.691],[x,1.444,z*.865],.18,steel,IRON)
    leg.bar([x,1.456,z*.865],[x,.57,z],.124,alloy,CHROME)
    leg.bar([x-.964,2.33,z*.691],[x,1.055,z],.112,steel,IRON)
    leg.bar([x,.637,0],[x,.637,z],.117,steel,IRON)
    leg.bar([x,1.556,z*.845],[x+.274,1.378,z*.905],.05,steel,IRON)
    leg.bar([x+.274,1.378,z*.905],[x,1.086,z*.929],.05,steel,IRON)
    k.body.wheel(x,.634,z,.473,x>0,'truck')
   }
  }
  const deck=d.id==='transport'?flightDeck(d):null
  const result={nose:k.nose?.geometry(),wheel:deck?.wheelCenter||k.body.wheelCenter,deck:deck?.geometry(),body:k.body.geometry(),windows:k.glass?.idx.length?k.glass.geometry():null,
   wheels:k.body.wheels.map(a=>{
    let key=[a.r,a.w,Math.sign(a.z),a.style].join()
    if(!this.wheelCache.has(key))this.wheelCache.set(key,wheelKit(a).geometry())
    return {...a,geo:this.wheelCache.get(key)}
   }),rotors:k.body.rotors.map(a=>({...a,geo:rotorKit(a).geometry(),blur:d.air?rotorSweep(a,this.light):null}))}
  this.cache.set(key,result);return result
 }
 create(v,detail,active=false,preview=false){
  const d=v.spec,m=this.template(v,detail),group=new T.Group()
  const body=active?this.ride:this.body,windows=active?this.screen:this.windows
  group.name=d.name
  const add=(geo,mat=body,shadow=detail)=>{
   const mesh=new T.Mesh(geo,mat)
   mesh.castShadow=shadow&&!preview;mesh.receiveShadow=!preview
   if(!preview)afterWater(mesh)
   if(!active&&!preview&&detail)mesh.layers.enable(2)
   group.add(mesh);return mesh
  }
  const shell=add(m.body),nose=m.nose?add(m.nose):null
  if(m.deck)add(m.deck)
  if(m.windows)add(m.windows,windows,false)
  let hull,wheel,crank
  if(m.wheel){
   wheel=add(stick(d)?this.stick:d.air?this.column:this.spokes)
   wheel.position.fromArray(m.wheel)
  }
  if(d.id==='cycle'&&detail){
   crank=add(this.crank)
   crank.position.set(-.03,.324,0)
  }
  if(d.id==='transport'){
   hull=preview?this.cargo.group.clone():this.cargo.group
   if(preview)hull.traverse(o=>o.layers.set(0))
   group.add(hull)
  }
  const wheels=m.wheels.map(a=>{
   const wheel=add(a.geo)
   wheel.position.set(a.x,a.y,a.z)
   if(nose)(a.front?nose:shell).add(wheel)
   return wheel
  })
  const rotors=m.rotors.map(a=>{
   const rotor=new T.Group();group.add(rotor)
   rotor.position.set(a.x,a.y,a.z)
   rotor.add(add(a.geo,body,false))
   if(a.blur&&!preview){
    const sweep=add(this.disc,a.blur,false)
    sweep.scale.set(a.r,a.r,1)
    sweep.rotation.set(a.axis===1?PI*.5:0,a.axis===0?-PI*.5:0,0)
    rotor.add(sweep)
   }
   return rotor
  })
  return {group,m,shell,nose,wheels,rotors,hull,detail,active,wheel,crank}
 }
 pose(obj,v,time,x,y,z){
  const {group,shell,m,wheels,rotors,hull,active}=obj,d=v.spec
  group.position.set(x,y+heave(v,time),z)
  if(obj.wheel){
   if(stick(d))obj.wheel.rotation.set(v.steer*.324,0,stickAngle(v),'XZY')
   else obj.wheel.rotation.x=v.steer*.596
  }
  if(obj.crank)obj.crank.rotation.z=-(v.crank||0)
  if(active)this.gauges.draw(this.fleet.sim,group,obj.wheel)
  orientation(v,time,group.rotation)
  const running=active||v.outbound
  const retract=v.outbound?1:v.retraction||0
  if(hull){
   this.cargo.window.material=active?this.screen:this.windows
   this.cargo.props[0].material.opacity=running?.67:0
   this.cargo.props[0].children[0].material.opacity=running?.252:1
   for(let j=0;j<4;j++)this.cargo.props[j].rotation.z=time*(running?107.:0)+j*1.27
   landingGear(shell,obj.nose,retract)
   this.cargo.controls.pose(time,v)
  }
  for(let i=0;i<wheels.length;i++){
   const a=m.wheels[i],o=wheels[i]
   o.rotation.set(0,a.front?-v.steer*.428:0,-v.spin,'YXZ')
  }
  for(let i=0;i<rotors.length;i++){
   const o=rotors[i],a=m.rotors[i]
   if(a.blur){
    o.children[0].visible=!running
    o.children[1].visible=!!running
   }
   const speed=d.rotor?(i===0?31.775:73.32):d.boat?84.735:106.372
   const turn=running?time*speed:1.077
   o.rotation.set(a.axis===0?turn:0,a.axis===1?turn:0,a.axis===2?turn:0)
  }
 }
 // Resolve the platform first so hands, instruments, hull and camera
 // use exactly the same wave transform at the interpolated player position.
 buoyancy(s,x,z){
  if(s.vehicle?.swimming)floatHull(s.vehicle,s.time,x,z,-s.collision.terrain(x,z))
 }
 update(s,camera,x,y,z,q){
  const p=camera.position,active=s.vehicle
  this.ride.uniforms.vehicleSignals.value.set(active?.lights?1:0,active?.braking?1:0,1,0)
  this.screen.uniforms.vehicleSignals.value.z=s.first?.094:.421
  for(const v of this.fleet.units){
   const d=v.spec,dist=hypot(p.x-v.x,p.z-v.z,p.y-v.y),driven=active===v
   const draw=driven||v.outbound&&dist<2400||dist<(d.id==='transport'?3250:d.air?672:d.boat?687:d.bike?189:354)*(q===0?.711:1)
   const detail=driven||!!d.air||dist<(q>1?103:61)
   let obj=this.live.get(v)
   if(obj&&(!draw||obj.detail!==detail||obj.active!==driven)){
    obj.group.removeFromParent();this.live.delete(v);obj=null
   }
   if(!draw)continue
   if(!obj){
    obj=this.create(v,detail,driven)
    this.live.set(v,obj);this.scene.add(obj.group)
   }
   if(!driven&&v.swimming)floatHull(v,s.time,v.x,v.z,-s.collision.terrain(v.x,v.z))
   this.pose(obj,v,s.time,driven?x:v.x,driven?y:v.y,driven?z:v.z)
  }
 }
 dispose(){
  for(const obj of this.live.values())obj.group.removeFromParent()
  for(const t of this.cache.values()){
   t.body.dispose();t.nose?.dispose();t.windows?.dispose();t.deck?.dispose()
   for(const r of t.rotors){r.geo.dispose();r.blur?.dispose()}
  }
  this.stick.dispose();this.disc.dispose();this.column.dispose();this.spokes.dispose();this.crank.dispose();this.gauges.dispose()
  for(const g of this.wheelCache.values())g.dispose()
  this.cargo.group.traverse(m=>{
   m.geometry?.dispose()
   if(m.material?.map){m.material.map.dispose();m.material.dispose()}
  })
  for(let m of [this.body,this.windows,this.ride,this.screen])m.dispose()
  this.live.clear();this.cache.clear();this.wheelCache.clear()
 }
}
