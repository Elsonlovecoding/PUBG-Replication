import {route,HALF} from './plan.js'
import {sin,cos,PI,clamp,min,max,mix,hypot,atan2,range,damp,wrap,turn,exp,sqrt} from './math.js'
import {R} from './collision.js'
import {destination} from './travel.js'
export const DT=1/60
export const journey=hypot(route.b[0]-route.a[0],route.b[1]-route.a[1])
export const bearing=atan2(route.b[0]-route.a[0],route.a[1]-route.b[1])
export const travel=journey/route.speed
export const transitions={
 AIRPLANE:['EXITING_AIRPLANE'],EXITING_AIRPLANE:['FREEFALL'],FREEFALL:['PARACHUTE_OPENING'],
 PARACHUTE_OPENING:['PARACHUTING','LANDING','SWIMMING'],PARACHUTING:['LANDING','SWIMMING'],
 LANDING:['ON_FOOT','SWIMMING'],ON_FOOT:['SWIMMING'],SWIMMING:['ON_FOOT']
}
export const nameOfState={DRIVING:'Driving',BOATING:'Boating',PILOTING:'Piloting',AIRPLANE:'In flight',EXITING_AIRPLANE:'Exit',FREEFALL:'Freefall',PARACHUTE_OPENING:'Opening',PARACHUTING:'Gliding',ON_FOOT:'On foot',SWIMMING:'Swimming',LANDING:'Landing'}
export class Simulation{
 constructor(collision){
  this.collision=collision;this.event=()=>{};this.waypoint=null;this.reset()
 }
 reset(){
  this.fleet?.release()
  Object.assign(this,{vehicle:null,fromVehicle:false,lastLook:0,time:0,age:0,frame:0,fx:0,fz:0,state:'AIRPLANE',x:route.a[0],y:route.y,z:route.a[1],
   vx:sin(bearing)*route.speed,vy:0,vz:-cos(bearing)*route.speed,
   yaw:bearing+.426,pitch:-.319,face:bearing,heading:bearing,first:false,grounded:false,crouch:false,
   wantCrouch:false,splash:false,entryX:0,entryZ:0,pace:0,gait:0,bank:0,dive:0,lean:0,open:0,flare:0,flightTime:0,
   wasLooking:false,anchor:0,anchorPitch:0,freeYaw:0,freePitch:0,forward:0,lateral:0,turnRate:0,landingPower:0,jumpQueued:0,deployQueued:false,
   surface:0,agl:0,lastSafe:null,step:0,eye:1.65,stamina:1,stepBlend:0,airtime:0,stuck:0,speed:route.speed})
  this.measure();this.save()
 }
 teleport(point){
  const {yaw,first,time,frame}=this
  const parking=this.vehicle||this.fleet?.outbound
  this.reset()
  // A driven vehicle is excluded from its own collision tests. Parking it
  // can add a roof under a map pin, including at a returning aircraft's bay.
  if(parking)point=destination(this.collision,...(point.requested||[point.x,point.z]))||point
  const {x,y,z,swim}=point
  Object.assign(this,{x,y,z,yaw,face:yaw,heading:yaw,first,time,frame,pitch:-.147,airtime:11,
   vx:0,vy:0,vz:0,grounded:!swim,state:swim?'SWIMMING':'ON_FOOT'})
  this.measure();this.save();this.event(this.state)
  return point
 }
 get cabin(){return this.state==='AIRPLANE'}
 get diving(){return this.state==='FREEFALL'||this.state==='EXITING_AIRPLANE'}
 get chute(){return this.state==='PARACHUTE_OPENING'||this.state==='PARACHUTING'}
 get onFoot(){return this.state==='ON_FOOT'||this.state==='LANDING'||this.state==='SWIMMING'}
 get swimMode(){return this.state==='SWIMMING'}
 get releasing(){return (this.state==='LANDING'||this.swimMode&&this.splash)&&this.age<.58}
 save(){this.oldX=this.x;this.oldY=this.y;this.oldZ=this.z}
 transition(next){
  if(!transitions[this.state].includes(next))throw Error('Unexpected flight transition '+this.state+' to '+next)
  this.state=next;this.age=0;this.event(next)
 }
 action(){
  if(this.cabin){this.transition('EXITING_AIRPLANE');this.airtime=0}
  else if(this.state==='EXITING_AIRPLANE')this.deployQueued=true
  else if(this.state==='FREEFALL')this.deploy()
  else if(this.vehicle||this.onFoot)this.fleet?.interact()
 }
 deploy(){
  if(this.state!=='FREEFALL')return
  this.heading=this.face;this.open=0;this.deployQueued=false;this.transition('PARACHUTE_OPENING')
 }
 jump(){
  if(this.state==='ON_FOOT'&&this.grounded&&!this.crouch)this.jumpQueued=.1
 }
 duck(){if(this.state==='ON_FOOT')this.wantCrouch=!this.wantCrouch}
 look(dx,dy){this.lastLook=this.time;this.yaw=wrap(this.yaw+dx);this.pitch=clamp(this.pitch+dy,-1.548,1.548)}
 measure(){
  this.speed=hypot(this.vx,this.vz)
  if(!this.onFoot)this.surface=this.collision.landing(this.x,this.z,this.y+.035)
  else this.surface=max(0,this.collision.surface(this.x,this.z,this.y+.405,.26))
  this.agl=max(0,this.y-this.surface)
 }
 tick(input,dt=DT){
  this.save()
  this.frame++;this.time+=dt;this.age+=dt
  let {forward=0,right=0,sprint=false,walk=false,alt=false}=input
  this.forward=forward;this.lateral=right
  if(this.fleet?.outbound)this.fleet.flyOn(dt)
  if(this.vehicle){this.fleet.step(input,dt);return}
  if(alt&&!this.wasLooking){this.anchor=this.yaw;this.anchorPitch=this.pitch}
  if(!alt&&this.wasLooking){this.freeYaw=wrap(this.anchor-this.yaw);this.freePitch=this.anchorPitch-this.pitch}
  if(!alt&&absVal(this.freeYaw)+absVal(this.freePitch||0)>.002){
    const t=1-exp(-14*dt)
    this.look(this.freeYaw*t,this.freePitch*t);this.freeYaw*=1-t;this.freePitch*=1-t
  }
  this.wasLooking=alt
  const yaw=alt?this.anchor:this.yaw
  this.fx=sin(yaw);this.fz=-cos(yaw)
  if(this.cabin){
    this.flightTime+=dt
    this.x=route.a[0]+this.vx*this.flightTime;this.z=route.a[1]+this.vz*this.flightTime
    if(this.flightTime>=travel)this.action()
  }else if(this.diving||this.chute)this.fly(dt,forward,right,sprint,yaw)
  else this.walk(dt,forward,right,sprint,walk,yaw)
  this.x=clamp(this.x,-HALF,HALF);this.z=clamp(this.z,-HALF,HALF)
  this.measure()
 }
 fly(dt,f,r,dive,yaw){
  this.airtime+=dt
  let inflation=0
  if(this.state==='EXITING_AIRPLANE'&&this.age>=.55)this.transition('FREEFALL')
  if(this.state==='FREEFALL'){
    const c=this.collision
    const predicted=max(c.landing(this.x+this.vx*1.2,this.z+this.vz*1.2),c.landing(this.x+this.vx*2.7,this.z+this.vz*2.7))
    if(this.deployQueued||this.agl<=250||this.y-predicted<max(186,-this.vy*3.65))this.deploy()
  }
  if(this.chute){
   if(this.state==='PARACHUTE_OPENING'&&this.age>=2.12)this.transition('PARACHUTING')
   this.open=this.state==='PARACHUTING'?1:clamp(this.age/2.12)
   inflation=range(.16,.91,this.open)
   this.flare=1-range(.6,6,this.agl)
   this.turnRate=damp(this.turnRate,r*1.29*(1-.12*max(0,-f)),4.7,dt)
   this.heading=wrap(this.heading+this.turnRate*dt*(.5+.5*inflation))
   if(!this.wasLooking)this.yaw=wrap(this.yaw+this.turnRate*dt*(.5+.5*inflation))
   this.face=turn(this.face,this.heading,1-exp(-7*dt))
   this.bank=damp(this.bank,-r*.39*inflation,3.7,dt)
  }else{
   this.dive=damp(this.dive,dive?1:0,3.3,dt)
   this.lean=damp(this.lean,r*.43,4.2,dt)
   this.face=turn(this.face,yaw+r*.29,1-exp(-4.6*dt))
  }
  const glide=mix(1.65,11,1+min(0,f))+max(0,f)*6.2
  let limit=48+22*this.dive
  const drag=9.81/(limit*limit)
  const canopyY=-6-2.45*max(0,f)+1.65*max(0,-f)-absVal(this.bank)*1.9+this.flare*2.5
  this.vy+=(1-inflation)*(-9.81-drag*this.vy*absVal(this.vy))*dt
  this.vy=damp(this.vy,canopyY,inflation*4.8,dt)
  let fw=5+(f<0?5:17)*f,lat=14*r,norm=max(1,hypot(fw,lat)/22)
  let tx=(this.fx*fw-this.fz*lat)/norm,tz=(this.fz*fw+this.fx*lat)/norm
  let spd=glide*(1-.71*this.flare)
  tx=mix(tx,sin(this.heading)*spd,inflation);tz=mix(tz,-cos(this.heading)*spd,inflation)
  let accel=mix(mix(.72,1.57,range(0,3,this.airtime)),2.8,inflation)
  this.vx=damp(this.vx,tx,accel,dt);this.vz=damp(this.vz,tz,accel,dt)
  if(!this.chute||this.agl>110){
   this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=this.vy*dt
  }else if(this.collision.sweepFlight(this,dt)){
   const ground=this.y
   this.landingPower=-this.vy;this.vy=0
   this.grounded=true;this.bank=0;this.lean=0;this.open=0;this.dive=0
   if(ground<.001&&this.collision.terrain(this.x,this.z)<-.86){this.setSwimming()}
   else this.transition('LANDING')
  }
 }
 setSwimming(){
  this.splash=this.chute||this.state==='LANDING'
  this.entryX=this.x;this.entryZ=this.z
  this.grounded=false;this.wantCrouch=this.crouch=false
  this.y=clamp(this.y,-1.25,0);this.vy=0;this.transition('SWIMMING')
 }
 walk(dt,f,r,sprint,walk,yaw){
  const c=this.collision
  if(this.state==='LANDING'&&this.age>.46)this.transition('ON_FOOT')
  const swim=this.swimMode
  if(!swim)this.crouch=this.wantCrouch||(this.crouch&&c.ceiling(this.x,this.y,this.z)-this.y<1.81)
  this.eye=damp(this.eye,this.crouch?1.08:1.65,12,dt)
  const body=this.crouch?1.22:1.79
  let speed=swim?2:this.crouch?1.7:walk?2.2:sprint?6.5:4.8
  let scale=max(1,hypot(f,r))
  let tx=(f*this.fx-r*this.fz)*speed/scale,tz=(f*this.fz+r*this.fx)*speed/scale
  const a=swim?4:this.grounded?(f||r?12:16):3.9
  this.vx=damp(this.vx,tx,a,dt);this.vz=damp(this.vz,tz,a,dt)
  const moving=!!(f||r)
  this.face=turn(this.face,moving?atan2(tx,-tz):this.face,1-exp(-dt*12))
  if(this.jumpQueued>0&&this.grounded&&!this.crouch&&c.ceiling(this.x,this.y,this.z)>this.y+body+.12){
   this.vy=5.4;this.grounded=false;this.event('JUMP')
  }
  this.jumpQueued=0
  this.x+=this.vx*dt;this.z+=this.vz*dt
  const step=this.grounded?.405:.03
  c.push(this,this.y,this.y+body,step)
  let h=c.surface(this.x,this.z,this.y+step,R-.0001)
  if(!swim&&h>this.y+.015&&!c.support){
   const gx=(c.terrain(this.x+.3,this.z)-c.terrain(this.x-.3,this.z))/.6
   const gz=(c.terrain(this.x,this.z+.3)-c.terrain(this.x,this.z-.3))/.6
   if(gx*gx+gz*gz>1.02){
    const p=max(0,this.vx*gx+this.vz*gz)/(gx*gx+gz*gz)
    this.vx-=p*gx;this.vz-=p*gz;this.x=this.oldX+this.vx*dt;this.z=this.oldZ+this.vz*dt
    // Projecting the velocity back along a hill replaces the position
    // already resolved against obstacles. Resolve this second path too.
    c.push(this,this.y,this.y+body,step)
    h=c.surface(this.x,this.z,this.y+step,R-.0001)
   }
  }
  if(swim){
    const sink=this.splash?.134*sin(min(PI,this.age*6.1)):0
    this.y=damp(this.y,-1.25+.048*sin(this.time*2.6)-sink,9.8,dt)
    if(h>-.91){
     this.stepBlend=clamp(this.y-h,-.38,0);this.y=h;this.grounded=true;this.transition('ON_FOOT')
    }
  }else{
   const roof=c.ceiling(this.x,this.y,this.z)
   if(h>this.y+step+.001||h+body>roof+.001){
    this.x=this.oldX;this.z=this.oldZ;this.vx=this.vz=0
    h=c.surface(this.x,this.z,this.y+step,R-.0001)
   }
   this.vy-=dt*13.7
   let y=this.y+this.vy*dt
   if(this.vy>0&&y+body>roof){y=roof-body;this.vy=0}
   if(y<=h||(this.grounded&&h>=this.y-.4&&this.vy<=0)){
    if(!this.grounded&&this.vy< -3.3)this.event('STEP_DOWN')
    this.stepBlend=clamp(this.stepBlend+this.y-h,-.38,.38)
    this.y=h;this.vy=0;this.grounded=true
   }else{this.grounded=false;this.y=y}
   if(this.y<-.935&&h<-.935)this.setSwimming()
  }
  this.stepBlend=damp(this.stepBlend,0,16,dt)
  const actual=hypot(this.x-this.oldX,this.z-this.oldZ)/dt
  this.pace=damp(this.pace,actual,12,dt)
  if(this.grounded||swim){
   let a=this.gait
   this.gait+=actual*dt*PI/(swim?.96:this.crouch?.58:clamp(.51+actual*.156,.66,1.52))
   if(Math.floor(this.gait/PI)!==Math.floor(a/PI)&&actual>.62)this.event(swim?'STROKE':'STEP')
  }
 }
}
function absVal(x){return Math.abs(x)}
