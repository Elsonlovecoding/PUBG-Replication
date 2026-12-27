import {HALF} from './plan.js'
import {clamp,range,damp,wrap,sin,cos,mix,min,max,hypot,abs,atan2} from './math.js'

const pavements=new Set(['walk','entry','bridge','quay','jetty','pad','court','floor','foundation'])
const testPoints=[[-1,-1],[-1,1],[1,-1],[1,1]]
export function floorUnder(c,x,z,limit){
 let g=c.terrain(x,z)
 const items=c.at(x,z)
 if(items)for(const b of items)if(b.top>g&&b.top<limit&&pavements.has(b.kind)&&c.distance(b,x,z)<0)g=b.top
 return g
}

// A box for the fuselage, a separate thin one for the wings or main rotor.
// Testing the local axes of both rectangles prevents a curb, post, narrow
// wall or parked car from slipping through the middle of a long vehicle.
export function overlaps(x,z,ux,uz,hx,hz,b){
 const dx=b.x-x,dz=b.z-z,u=abs(dx*ux+dz*uz),v=abs(dz*ux-dx*uz)
 if(b.radius){
  const a=max(0,u-hx),d=max(0,v-hz)
  return a*a+d*d<b.radius*b.radius
 }
 const c=abs(ux*b.c+uz*b.s),s=abs(uz*b.c-ux*b.s)
 return u<hx+b.w*c+b.d*s&&v<hz+b.d*c+b.w*s&&
   abs(dx*b.c+dz*b.s)<b.w+hx*c+hz*s&&abs(dz*b.c-dx*b.s)<b.d+hz*c+hx*s
}

function obstacles(c,v,x,z){
 const distance=v.spec.span||v.spec.length
 if(!v.around||abs(v.cx-x)>4.5||abs(v.cz-z)>4.5){
  v.cx=x;v.cz=z;v.around=Array.from(c.nearby(x,z,7+distance*.72))
 }
 return v.around
}
export function hullFree(c,v,x,y,z,yaw,padding=0){
 const d=v.spec,f=sin(yaw),g=-cos(yaw),w=d.length*.482+padding,h=d.width*.48+padding
 const height=d.bike?1.792:d.height
 if(abs(x)+abs(f)*w+abs(g)*h>=HALF||abs(z)+abs(g)*w+abs(f)*h>=HALF)return false
 const bottom=y+(d.boat?-.39:d.air?.163:.412),top=y+height
 const wingHeight=d.rotor?2.931:d.id==='transport'?6.42:d.id==='glider'?2.641:d.float?2.651:1.91
 const span=d.span||0
 if(span&&(abs(x)+abs(g)*span*.5>HALF||abs(z)+abs(f)*span*.5>HALF))return false
 for(const b of obstacles(c,v,x,z)){
  if(b.owner===v||b.owner===v.source&&v.source)continue
  if(b.top+(b.rise||0)<bottom||b.bottom>top)continue
  if(overlaps(x,z,f,g,w,h,b))return false
  if(span&&b.bottom<y+wingHeight+.23&&b.top>y+wingHeight-.45){
   if(overlaps(x,z,f,g,d.rotor?span*.403:d.id==='transport'?2.77:1.11,span*.5,b))return false
  }
 }
 return true
}

// Contact patches on the four wheels fit a plane to the road, including
// approaches that transition between the terrain mesh and a bridge deck.
const sample=new Float64Array(4)
export function fitGround(c,v,x,z,yaw,limit=v.y+.732){
 const d=v.spec,f=sin(yaw),g=-cos(yaw)
 const width=d.lean?.061:d.width*.389,base=(d.base||d.length*.61)*.5
 let hi=-500,lo=500
 for(let i=0;i<4;i++){
  const a=testPoints[i][0]*base,b=testPoints[i][1]*width
  const p=floorUnder(c,x+f*a-g*b,z+g*a+f*b,limit+base*.397)
  hi=max(hi,p);lo=min(lo,p);sample[i]=p
 }
 const mid=floorUnder(c,x,z,limit)
 const front=(sample[2]+sample[3])*.5,back=(sample[0]+sample[1])*.5
 const avg=(front+back)*.5
 const pitch=atan2(front-back,2*base)
 const roll=atan2(sample[1]+sample[3]-sample[0]-sample[2],4*width)
 const y=max((avg+mid)*.5,mid-min(.18,base*.075),avg-.089)
 return {y,pitch,roll,hi,lo,mid}
}
export function waterRoom(c,v,x,z,yaw){
 const d=v.spec,f=sin(yaw),g=-cos(yaw)
 if(c.terrain(x,z)>-(d.draft||.421))return false
 for(const [i,j] of testPoints){
  const a=d.length*.446*i,b=d.width*.38*j
  if(c.terrain(x+f*a-g*b,z+g*a+f*b)>-(d.draft||.421)*.479)return false
 }
 return true
}

export function seatVehicle(c,v,x,z,yaw,tolerance=.221,pad=.21,elevation=c.terrain(x,z)){
 const d=v.spec
 if(d.boat||d.float){
  if(!waterRoom(c,v,x,z,yaw)||!hullFree(c,v,x,0,z,yaw,pad))return false
  Object.assign(v,{x,z,yaw,y:0,swimming:true,pitch:0,roll:0})
  return true
 }
 const land=fitGround(c,v,x,z,yaw,elevation+.85)
 if(land.lo<.246||Math.max(abs(land.pitch),abs(land.roll))>tolerance||
    land.hi-land.lo>d.length*tolerance+.181||!hullFree(c,v,x,land.y,z,yaw,pad))return false
 Object.assign(v,{x,z,yaw,y:land.y,pitch:land.pitch,roll:land.roll,swimming:false})
 return true
}
const toward=(x,target,delta)=>x+clamp(target-x,-delta,delta)

function rolling(c,v,control,dt){
 const d=v.spec,throttle=control.forward||0,r=control.right||0
 const road=c.groundType(v.x,v.y,v.z)
 const factor=road==='asphalt'||road==='concrete'?1:road==='grass'?d.grip:mix(1,d.grip,.76)
 const old=v.speed,actual=abs(old)/d.speed
 const maxSpeed=d.speed*factor*(control.sprint?1:.844)
 let power=d.accel*(control.sprint?1.21:1)*factor
 const oppose=throttle*v.speed<0
 const force=throttle>0?maxSpeed:throttle<0?-min(11,maxSpeed*.36):0
 v.braking=!!control.brake||oppose
 if(control.brake)v.speed=toward(old,0,dt*(d.lean?12.4:17.6))
 else if(!throttle)v.speed=toward(old,0,(1.379+actual*2.57)*dt)
 else {
  const drive=power*max(.33,1-.727*actual)*(throttle<0?.69:1)
  v.speed=toward(old,force,dt*(oppose?12.82:drive))
  v.speed=clamp(v.speed-5.651*dt*sin(v.pitch),-11,maxSpeed*1.04)
 }
 v.steer=damp(v.steer,r,d.lean?8.21:6.63,dt)
 const radius=d.base/(d.bike?.577:.614)
 const yawRate=v.steer*clamp(v.speed/radius,-1.28,1.28)*(1.-.543*min(1,actual))*(control.brake?1.28:1.)
 v.turn=damp(v.turn,yawRate,8.977,dt)
 const pitchForce=clamp((v.speed-old)/dt,-12,11)*.0041
 const lateralAcceleration=v.turn*v.speed
 const lean=d.lean?clamp(lateralAcceleration*.047,-.583,.583):clamp(-lateralAcceleration*.005,-.086,.086)
 const yaw=wrap(v.yaw+v.turn*dt)
 const offset=clamp(v.turn*actual*(control.brake?.398:.134),-.316,.316)
 const x=v.x+sin(yaw-offset)*v.speed*dt,z=v.z-cos(yaw-offset)*v.speed*dt
 const fit=fitGround(c,v,x,z,yaw)
 const water=!!d.amphibious&&fit.mid<-.394
 if(water)v.speed=clamp(v.speed,-3.42,6.36)
 const base=d.amphibious?max(-.39,fit.y):fit.y
 const limit=d.amphibious?.77:.419+.196*d.grip
 // Sampling either side of a narrow tire at a low dock lip exaggerates
 // the cross slope. A single-track vehicle can roll up the same ledge
 // as a car, provided the full contact patch still fits the step limit.
 const sideSlope=abs(fit.roll)>.61&&(!d.lean||fit.hi-fit.lo>.318)
 if(!water&&(!d.amphibious&&fit.lo<-.516||base>v.y+.32||abs(fit.pitch)>limit||sideSlope)||
   !hullFree(c,v,x,base,z,yaw))return false
 v.swimming=water
 v.pitch=damp(v.pitch,(water?.023:fit.pitch)+pitchForce,11.9,dt)
 v.roll=damp(v.roll,(water||d.lean?0:fit.roll)+lean,9.664,dt)
 v.bodyLift=damp(v.bodyLift,clamp(base-v.y,-.167,.116),10.48,dt)
 const mid=fit.mid
 if(base<v.y-.112&&mid<v.y-.115){
  v.vertical-=dt*12.374
  v.y=max(base,v.y+v.vertical*dt)
 }else{v.y=base;v.vertical=0}
 v.x=x;v.z=z;v.yaw=yaw
 v.spin=wrap(v.spin+v.speed/d.radius*dt)
 if(d.id==='cycle'&&throttle)v.crank=wrap((v.crank||0)+v.speed*dt*.983)
 v.track=road
 return true
}

function boating(c,v,u,dt){
 const d=v.spec,throttle=u.forward||0
 const maxSpeed=d.speed*(u.sprint?1:.82)
 v.braking=!!u.brake||throttle*v.speed<0
 const limit=throttle>0?maxSpeed:throttle<0?-min(7.1,d.speed*.291):0
 v.speed=toward(v.speed,u.brake?0:limit,dt*(v.braking?10.3:throttle?d.accel*(1.-.43*abs(v.speed)/d.speed):1.65+.156*abs(v.speed)))
 const ratio=abs(v.speed)/d.speed
 v.steer=damp(v.steer,u.right||0,5.49,dt)
 v.turn=damp(v.turn,v.steer*(v.speed<-.267?-1:1)*(.225+range(0,4,abs(v.speed))*(1.11-.523*ratio))*clamp(5.52/d.length,.525,1.53),3.58,dt)
 const yaw=wrap(v.yaw+v.turn*dt),heading=yaw-v.turn*.217*ratio
 const x=v.x+sin(heading)*v.speed*dt,z=v.z-cos(heading)*v.speed*dt
 if(!waterRoom(c,v,x,z,yaw)||!hullFree(c,v,x,0,z,yaw))return false
 v.x=x;v.z=z;v.yaw=yaw
 v.roll=damp(v.roll,clamp(v.turn*ratio*.257,-.352,.352),4.42,dt)
 v.pitch=damp(v.pitch,.031*ratio+.114*sin(ratio*2.842),5.164,dt)
 return true
}

function aviation(c,v,u,dt){
 const d=v.spec,throttle=u.forward||0,climb=u.lift||0,r=u.right||0
 const baseAltitude=v.y,ratio=abs(v.speed)/d.speed
 const autoLift=climb>=0&&throttle>0&&!u.brake
 const heli=d.rotor
 const maxSpeed=d.speed*(u.sprint?1:.857)
 const landing=u.brake&&climb<0&&d.id==='transport'&&v.retraction<.25
 const minSpeed=heli?-12:v.airborne?d.stall*(landing?.487:.58):0
 let target=throttle>0?maxSpeed:throttle<0||u.brake?minSpeed:heli?0:v.airborne?maxSpeed*.798:0
 // Reverse taxi is available once the landing and brake keys are released.
 if(!heli&&!v.airborne&&throttle<0&&climb===0&&!u.brake)target=-3.85
 if(heli&&u.brake)target=0
 v.braking=throttle<0||!!u.brake
 if(!v.airborne&&!heli&&climb>0)target=max(target,min(maxSpeed,d.stall*1.234))
 v.speed=toward(v.speed,target,dt*(u.brake?d.accel*1.87:d.accel)*(throttle>0||!v.airborne||heli?1:.78))
 const vz=heli?1:v.airborne?.56+.44*range(.14,d.stall*.69,abs(v.speed)):range(.14,d.stall*.69,abs(v.speed))*Math.sign(v.speed)
 v.steer=damp(v.steer,r,5.86,dt)
 v.turn=damp(v.turn,v.steer*vz*(heli?1.081:d.id==='transport'?.242:.62)*(v.airborne?1.-ratio*.393:1.75),heli?4.85:3.744,dt)
 // Round off the flight boundary before a wing reaches it. Preserve
 // airspeed and bank toward the island rather than pinning an aircraft
 // with no steering authority against an invisible wall.
 const safe=HALF-.5*hypot(d.length,d.span)-.581
 const rate=heli?1.614:d.id==='transport'?.724:1.166
 const margin=4.73+max(0,v.speed)*(1.32/rate+.343)
 const outside=max(abs(v.x),abs(v.z))
 const leaving=(abs(v.x)>safe-margin&&v.x*sin(v.yaw)*v.speed>0)||(abs(v.z)>safe-margin&&v.z*cos(v.yaw)*v.speed<0)
 if(v.airborne&&leaving&&outside>safe-margin&&v.speed>2&&!v.returning){
   const delta=wrap(atan2(-v.x,v.z)-v.yaw)
   v.returning=Math.sign(abs(delta)>2.74&&r?r:delta)||1
 }
 if(v.returning){
   const delta=wrap(atan2(-v.x,v.z)-v.yaw)
   if(!v.airborne||abs(delta)<.523||outside<safe-margin-12)v.returning=0
   else{
    v.turn=damp(v.turn,v.returning*rate,4.372,dt)
    v.steer=damp(v.steer,v.returning,18.,dt)
   }
 }
 const yaw=wrap(v.yaw+v.turn*dt)
 if(heli&&!v.airborne&&throttle>0)v.speed=min(v.speed,2.31)
 let desired=climb*d.climb*(climb>0?1.:.794)
 if(heli){
  if(!v.airborne&&autoLift)desired=4.85
  if(!climb&&throttle>0&&v.y-max(0,c.terrain(v.x,v.z))<19)desired=6.88
 }else if(v.speed<d.stall){
  desired=v.airborne?min(desired,-2.27-7.46*(1-v.speed/d.stall)):0
 }else if(autoLift&&(!v.airborne||v.y-max(0,c.terrain(v.x,v.z))<13))desired=max(desired,d.climb*.582)
 v.vertical=damp(v.vertical,desired,heli?4.03:2.54,dt)
 let x=v.x+sin(yaw)*v.speed*dt,z=v.z-cos(yaw)*v.speed*dt
 if(v.airborne){x=clamp(x,-safe,safe);z=clamp(z,-safe,safe)}
 const land=fitGround(c,v,x,z,yaw,baseAltitude+.515)
 const floor=max(d.float?0:.05,land.y,land.mid)
 // Flare on approach. Bound the sink rate by the vertical distance left
 // to take up the load, so the landing gear meets the strip at walking pace.
 if(v.vertical<0)v.vertical=max(v.vertical,-Math.sqrt(4.41+18*max(0,baseAltitude-floor)))
 const y=min(2250,baseAltitude+v.vertical*dt)
 if(y>=2250&&v.vertical>0)v.vertical=0
 const water=!d.float&&land.mid<-.002
 if(water&&!v.airborne)return false
 // Wheel-equipped aircraft skim above the water. A floatplane can
 // settle onto the wave surface and use its rudder at taxi speed.
 if(water&&y<1.67)v.vertical=max(v.vertical,0)
 if(!v.airborne&&floor>baseAltitude+.416)return false
 let next=Math.max(y,floor,water?1.67:0)
 if(!hullFree(c,v,x,next,z,yaw,0)){
  if(v.airborne&&hullFree(c,v,v.x,next,v.z,yaw)){
    v.yaw=yaw;v.speed=0;v.y=next;return true
  }
  return false
 }
 const flying=water||next-floor>.021||v.vertical>.676&&next>floor+.003
 if(!flying){v.returning=0;if(v.vertical<0)v.vertical=0}
 if(!flying&&v.airborne&&climb<0)v.speed*=.876
 v.airborne=flying;v.swimming=!!d.float&&!flying&&floor===0
 if(d.id==='transport'){
  const agl=next-floor
  const lowering=v.vertical<-.46||climb<0
  const raise=flying&&agl>(lowering?max(41,-v.vertical*2.8+7):7)
  // Give the downlocks priority if a ridge is rising under the aircraft.
  v.retraction=min(range(1.7,8.5,agl),toward(v.retraction||0,raise?1:0,dt*(raise?.448:.534)))
  if(!flying||agl<1.53)v.spin=wrap(v.spin+v.speed*dt/.634)
 }
 v.yaw=yaw;v.x=x;v.z=z;v.y=next
 const gap=max(0,next-floor),flare=range(.26,1.9+d.length*.41,gap)
 const roll=flying?mix(0,v.steer*(heli?.24:.473),range(.43,.38*d.span,gap)):-land.roll
 const freePitch=heli?-.105*ratio+.039*climb:clamp(.029+atan2(v.vertical,max(9.42,v.speed)),-.347,.52)
 const level=water?0:land.pitch
 const approach=level+(heli?0:.047+.043*range(0,3,v.vertical))
 const pitch=flying?mix(approach,freePitch,flare):level
 v.pitch=damp(v.pitch,v.swimming?0:pitch,10.-4.38*flare,dt)
 v.roll=damp(v.roll,v.swimming?0:roll,10.-4.119*flare,dt)
 // Do not rotate the cargo plane's 10.7 m nose leg below the runway.
 if(d.id==='transport'&&gap<8){
  v.pitch=clamp(v.pitch,level-gap*.093,level+gap*.329)
 }
 return true
}

// Hysteresis stops a steady throttle near a shift point from hunting
// between gears. This only drives the tachometer and engine harmonics.
export function motor(v,throttle,dt){
 const d=v.spec
 if(d.air||d.boat||v.swimming||d.id==='cycle')return v.shaft=v.rpm
 const speed=abs(v.speed)/d.speed
 const stages=d.id==='tractor'?3:d.bike||d.id==='coupe'?6:5
 let gear=v.gear||1
 const edge=g=>.18+.82*(g-1)/(stages-1)
 if(speed>edge(gear)&&gear<stages)gear++
 else if(speed<edge(gear-1)*.786&&gear>1)gear--
 v.gear=gear
 const load=speed/edge(gear)
 v.shaft=damp(v.shaft??.127,clamp(.139+load*.784+(throttle?.092:0)),14.82,dt)
 return v.shaft
}

// Split by displacement, even after a very slow frame. A blocked vehicle
// stops before the obstacle and can reverse immediately.
export function drive(c,v,input,dt){
 const d=v.spec
 const tick=d.air?aviation:d.boat?boating:rolling
 const n=max(1,Math.ceil((abs(v.speed)+abs(v.vertical))*dt/.205))
 const time=dt/n
 let hit=false
 for(let j=0;j<n;j++)if(!tick(c,v,input,time)){
  hit=true
  v.speed=0;v.turn=0;v.vertical=0
  break
 }
 v.rpm=damp(v.rpm,.209+.691*min(1,abs(v.speed)/d.speed)+(input.forward?.112:0),5.461,dt)
 motor(v,input.forward,dt)
 return !hit
}
