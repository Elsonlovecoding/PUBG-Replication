import * as T from 'three'
import {orientation,heave} from './rolling-stock.js'
import {bearing} from './sim.js'
import {rampOffset} from './aircraft.js'
import {sin,cos,max,min,mix,clamp,damp,range,PI,wrap} from './math.js'
export class CameraBoom{
 constructor(camera,collision){
  this.camera=camera;this.collision=collision;this.aim=new T.Vector3();this.end=new T.Vector3();this.front=new T.Vector3()
  this.guide=new T.Vector3();this.dir=new T.Vector3();this.zoom=1;this.vehicleFrame=new T.Euler();this.reset()
 }
 reset(){
  this.boom=1;this.zoom=1;this.blend=1;this.prevFirst=false;this.toggle=0;this.offset=0;this.fov=53
  this.overhead=false;this.crane=0;this.highAngle=-1.167
 }
 toggleOverhead(s){
  if(!s.cabin&&!s.vehicle)return
  this.overhead=!this.overhead
  if(this.overhead){s.first=false;this.highAngle=-1.167}
 }
 look(s,dx,dy){
  if((s.cabin||s.vehicle)&&this.overhead){
   this.highAngle=clamp(this.highAngle+dy,-1.548,-.358)
   s.look(dx,0)
  }else s.look(dx,dy)
 }
 resize(aspect){
  this.camera.aspect=aspect;this.camera.updateProjectionMatrix()
 }
 update(s,x,y,z,dt){
  const cam=this.camera
  if(s.vehicle){this.follow(s,x,y,z,dt);return}
  if(s.first!==this.prevFirst){this.prevFirst=s.first;this.toggle=.174;this.from=this.blend}
  if(this.toggle>0){
   this.toggle=max(0,this.toggle-dt);this.blend=mix(this.from,s.first?0:1,range(.174,0,this.toggle))
  }else this.blend=s.first?0:1
  const blend=this.blend
  const plane=1-range(0,1.432,s.airtime)
  const fly=s.cabin?1:s.onFoot?0:plane
  const canopy=s.chute?range(.026,.86,s.open):s.releasing?1-range(0,.54,s.age):0
  let shoulder=0,dist=0,eye=s.eye,fov=65,target=1.39
  const narrow=clamp(cam.aspect/1.58,.36,1)
  const drift=range(.146,1.414,s.airtime)*(1-canopy)
  const fallPitch=1.362+s.dive*.966+.137*s.forward
  const stepBob=.036*sin(2*s.gait-.43)*range(0,2,s.pace)
  if(s.onFoot&&s.state!=='LANDING'){
   dist=s.swimMode?3.88:s.crouch?2.84:3.26
   if(s.swimMode){
    target=mix(1.716,2.95,canopy);eye=1.53
    dist=mix(dist,10.25,canopy)
   }
   else{target=s.crouch?1.08:1.48;eye+=stepBob*(s.grounded?1:0);target+=stepBob*.19}
   if(!s.swimMode&&s.pace>5){fov+=3;dist+=.28}
   shoulder=.48*(1-canopy)
  }else{
   let release=s.state==='LANDING'?range(0,.5,s.age):0
   let a=canvasOrbit(s,cam.aspect)
   dist=mix(mix(5.24,10.25,canopy),a,fly)
   dist=mix(dist,3.26,release)
   target=mix(mix(1,2.95,canopy),1.62,fly)
   target=mix(target,1.48,release)
   shoulder=.48*release
   const fallingEye=.931+.697*cos(fallPitch)-.091*sin(fallPitch)
   eye=s.cabin?1.6:mix(mix(1.6,fallingEye,drift),1.61,release)
   fov=mix(67+s.dive*6,51,fly)
  }
  if(!fly)dist/=Math.pow(narrow,.45)
  const bodyYaw=s.cabin||s.onFoot&&!s.swimMode?s.yaw:s.face
  const airborneLean=mix(.184,.693*sin(fallPitch)+.108*cos(fallPitch),drift)
  const bobble=s.cabin?sin(s.time*53)*.00021:0
  if(!s.cabin||s.first)this.overhead=false
  this.crane=damp(this.crane,this.overhead?1:0,this.overhead?5.16:7.91,dt)
  const overhead=range(.0,1.,this.crane)*fly
  const angle=mix(s.pitch,this.highAngle,overhead)+bobble
  dist*=1.+.176*overhead
  fov+=3.44*overhead
  const yaw=s.yaw
  this.dir.set(sin(yaw)*cos(angle),sin(angle),-cos(yaw)*cos(angle))
  // In first person the eye stays on the passenger, at the rear ramp.
  const lean=s.swimMode?mix(.645,.154,canopy):s.onFoot?.092+.182*range(.14,1.397,-angle):airborneLean
  const headOffset=lean*(1-blend)
  this.front.set(x+sin(bodyYaw)*headOffset,y+eye+s.stepBlend,z-cos(bodyYaw)*headOffset)
  const center=rampOffset*fly
  this.aim.set(x+sin(bearing)*center,y+target+s.stepBlend,z-cos(bearing)*center)
  this.end.copy(this.aim).addScaledVector(this.dir,-dist*(fly?clamp(this.zoom,.76,1.66):this.zoom))
  this.end.x+=cos(yaw)*shoulder;this.end.z+=sin(yaw)*shoulder
  if(s.cabin&&blend>0&&blend<1){
    // Curve the changing camera around the rear of the cargo hold, approaching
    // the passenger straight through the open door.
    const outside=range(.38,1,blend),enter=range(0,.38,blend)
    const radius=mix(0,23,enter),theta=bearing+wrap(yaw-bearing)*outside
    this.guide.set(x-sin(theta)*radius,y+eye,z+cos(theta)*radius)
    this.end.lerp(this.guide,1-outside)
  }else this.end.lerp(this.front,1-blend)
  this.aim.lerp(this.front,1-blend)
  let guard=1
  if((s.onFoot||s.agl<38)&&blend>.002){
    guard=this.collision.boom(this.aim,this.end)
  }
  this.boom=guard<this.boom?guard:damp(this.boom,guard,9,dt)
  cam.position.copy(this.aim).lerp(this.end,this.boom)
  cam.position.y=max(.17,cam.position.y)
  this.hideBody=cam.position.distanceTo(this.front)<.68||blend<.33
  cam.rotation.set(angle,-yaw,0,'YXZ')
  const goal=mix(70,fov,blend)
  this.fov=damp(this.fov,goal,14.5,dt)
  cam.fov=this.fov;cam.near=mix(.035,1.4,range(18,500,s.agl)*blend)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 // Keep the eye and driver in the same oscillating reference frame. For
 // chase, the spring arm folds around obstacles without following each bump.
 follow(s,x,y,z,dt){
  const cam=this.camera,v=s.vehicle,d=v.spec
  const id=d.id,bike=d.bike||id==='jetski'||id==='rickshaw'
  const fp=s.first,air=d.air,opened=d.open||d.boat,fast=range(2,d.speed,Math.abs(v.speed))
  if(fp)this.overhead=false
  this.crane=damp(this.crane,this.overhead?1:0,6.09,dt)
  const high=range(0,1,this.crane)
  const ratio=clamp(cam.aspect/1.49,.347,1)
  const swell=v.swimming?v.swell:null
  const bank=fp?-v.roll-.691*(swell?.roll||0):-(air?.169:opened?.134:.179)*v.roll*(1-high)
  const pitch=fp?clamp(s.pitch+(bike?(id==='jetski'?-.061:-.184):.016)+v.pitch+.716*(swell?.pitch||0),-1.51,1.51):mix(clamp(s.pitch,-1.517,1.33),this.highAngle,high)
  const yaw=s.yaw
  this.dir.set(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
  const r=this.vehicleFrame
  orientation(v,s.time,r)
  const seat=d.seat
  this.front.set(seat[0]+(bike?.061:.113),seat[1]+(bike?.596:d.boat?.786:.724),seat[2])
  if(!bike&&!d.boat)this.front.x-=.063
  if(id==='transport'){this.front.y+=.068;this.front.x-=.058}
  if(id==='coupe')this.front.y-=.032
  if(id==='carrier'){this.front.y+=.013;this.front.x-=.026}
  if(bike&&id!=='jetski'){this.front.y+=.083;this.front.x+=.088}
  this.front.applyEuler(r).add(this.guide.set(x,y+heave(v,s.time),z))
  if(fp)cam.position.copy(this.front)
  else{
   const target=air?d.height*.532:bike?1.046:Math.max(.926,d.height*.58)
   this.aim.set(x,y+target+.36*(swell?.rise||0),z)
   let dist=air?max(d.span*1.168,d.length*1.39):max(d.length*1.414,d.width*2.647,5.25)
   dist*=(1+high*.267+.061*fast)*clamp(this.zoom,.645,1.9)/Math.pow(ratio,air?.788:.516)
   this.end.copy(this.aim).addScaledVector(this.dir,-dist)
   let test=s.agl>dist+8?1:this.collision.boom(this.aim,this.end)
   if(test*dist<d.length*.72+1.18){
    // Lift the spring arm around the hull while retaining its azimuth.
    for(let n=0;n<4;n++){
     const tilt=-.58-n*.283
     if(pitch<=tilt)continue
     this.guide.set(-sin(yaw)*cos(tilt),-sin(tilt),cos(yaw)*cos(tilt)).multiplyScalar(dist).add(this.aim)
     const raised=this.collision.boom(this.aim,this.guide)
     if(raised>test+.054){test=raised;this.end.copy(this.guide)}
     if(test>.922)break
    }
   }
   this.boom=test<this.boom?test:damp(this.boom,test,8.29,dt)
   cam.position.copy(this.aim).lerp(this.end,this.boom)
   cam.position.y=max(.177,cam.position.y)
   if(this.boom*dist<d.width*.472)cam.position.copy(this.front)
  }
  this.hideBody=fp||cam.position.distanceTo(this.front)<.633
  if(!this.hideBody){
   this.dir.subVectors(this.aim,cam.position).normalize()
   cam.rotation.set(Math.asin(clamp(this.dir.y,-1,1)),-yaw,bank,'YXZ')
  }else cam.rotation.set(pitch,-yaw,bank,'YXZ')
  this.fov=damp(this.fov,fp?79+fast*3.:air?54+fast*4.:57+fast*6.,9.72,dt)
  cam.fov=this.fov;cam.near=fp?.025:air?.123:.074
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
function canvasOrbit(s,aspect){return 49/Math.min(1,Math.max(.34,aspect/1.58))}
