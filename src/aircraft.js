import * as T from 'three'
import {Kit,AIRFRAME,GLASS,BEACON,tint} from './geometry.js'
import {sin,cos,TAU,PI,rand,mix,range} from './math.js'
import {bearing} from './sim.js'
import {livery,rotor,blades} from './markings.js'
import {navigationLights} from './lamps.js'
import {FlightControls} from './flight-controls.js'
import {route} from './plan.js'
const paint=0x737969,deep=0x424b47,edge=0x252d2c,metal=0x979c90,glass=0x0e2130,yellow=0xdca74a
const dark=0x343a38
export const rampOffset=11.52
const random=rand(935)
function fuselage(k,windows){
 // z, vertical center, radius across, vertical radius
 const sections=[[-15.2,-.28,.11,.16],[-15.08,-.25,.66,.62],[-14.65,-.219,1.2,.96],[-14.03,-.186,1.51,1.164],[-13.2,-.094,1.78,1.466],[-12.1,.25,1.954,1.86],[-10.9,.31,2.136,2.02],[-9,.28,2.235,2.18],[-6.3,.23,2.26,2.22],[-2,.23,2.26,2.22],[1.6,.23,2.26,2.22],[4.9,.24,2.26,2.22],[7.6,.33,2.22,2.13],[9.3,.655,2.17,1.97],[11.5,1.21,1.84,1.51],[13.7,1.88,1.42,1.06],[16.5,2.33,.74,.71],[18.66,2.73,.058,.105]]
 const ring=([z,y,w,h],i,expand=0)=>[sin(i*TAU/40)*(w+expand),y+cos(i*TAU/40)*(h+expand),z]
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i]
  const slope=(a[2]-b[2])/(b[0]-a[0]),yslope=(a[3]-b[3])/(b[0]-a[0])
  for(let j=-20;j<20;j++){
   if(i>=13&&i<=15&&Math.abs(j+.5)>10)continue
   let col=i<3?deep:Math.abs(j+.5)>13?0x989d96:paint
   const pane=(i===4&&Math.abs(j+.5)<5.7)||(i===5&&Math.abs(j+.5)<7.4)||(i===6&&Math.abs(j+.5)>=4&&Math.abs(j+.5)<7)
   if(pane)col=glass
   const skin=pane&&windows?windows:k
   const id=skin.xyz.length/3
   for(let [section,l] of [[a,j],[b,j],[b,j+1],[a,j+1]]){
    const pt=ring(section,l)
    skin.vertex(pt,[sin(l*TAU/40),cos(l*TAU/40),slope*Math.abs(sin(l*TAU/40))+yslope*Math.abs(cos(l*TAU/40))],tint(col,.975+random()*.035),pane?GLASS:AIRFRAME)
   }
   skin.idx.push(id,id+1,id+2,id,id+2,id+3)
   if(i===6||i===4||i===12||i===15)k.beam(ring(a,j,.004),ring(a,j+1,.004),.014,deep,0,5)
   if(!pane&&j%7===0)k.beam(ring(a,j,.006),ring(b,j,.006),.008,deep,0,4)
  }
 }
 for(let side of [-1,1]){
  // Broad, raked windshield with a center post and two side posts.
  // Each frame follows the actual glazing, including the curved sill.
  for(const j of [0,5,7]){
   const foot=Math.min(j,6)*side
   if(j<7)k.beam(ring(sections[3],foot,.009),ring(sections[4],side*j,.009),j===0?.033:.052,deep,4)
   k.beam(ring(sections[4],side*j,.009),ring(sections[5],side*j,.009),j===0?.033:.048,deep,4)
  }
  for(const j of [4,7])k.beam(ring(sections[5],side*j,.016),ring(sections[6],side*j,.015),.038,deep,4)
  for(let j=0;j<6;j++)k.beam(ring(sections[3],j*side,.016),ring(sections[3],(j+1)*side,.016),.034,deep,4)
  // Wipers rest low against the glazing. A pair of nozzles projects
  // through the nose skin just forward of the windshield.
  k.beam([.831*side,.871,-14.078],[.527*side,1.102,-13.636],.018,dark,4)
  k.beam([.164*side,1.167,-13.681],[.938*side,.936,-13.681],.016,edge,4)
  k.column(.497*side,.851,-14.134,.044,.075,dark,4)
  for(let j=0;j<8;j++){
   let z=-8.51+j*2.096
   k.tube([side*2.135,.52,z],[side*2.292,.52,z],.294,.294,deep,4,16)
   k.tube([side*2.295,.52,z],[side*2.302,.52,z],.233,.23,glass,GLASS,16)
  }
  // Filleted sponsons below the cargo deck.
  k.tube([2.025*side,-1.06,-4.31],[2.025*side,-1.06,4.37],.751,.78,deep,AIRFRAME,22)
  for(let s of [-1,1])k.tube([2.025*side,-1.06,s*4.31],[1.72*side,-1.06,s*6.9],.762,.134,deep,AIRFRAME,22)
  k.box(side*2.699,-1.12,0,.141,.57,6.88,paint,AIRFRAME)
  for(let j=0;j<7;j++)k.box(side*2.786,-1.12,1.6+j*.18,.04,.35,.084,dark,0)
  for(let j=0;j<3;j++)k.beam([side*2.602,-.58,-2+j*2.33],[side*2.602,-1.55,-2+j*2.33],.031,edge)
  for(let j=0;j<4;j++)k.box(side*2.24,.112,4.82+j*.232,.027,.154,.098,0xb5975b,8)
  for(let j=0;j<7;j++)k.beam([side*1.126,2.202,-6+j*1.43],[side*1.237,2.129,-6+j*1.43],.025,deep,8)
  // Opening jambs and exposed cargo ribs
  for(let j=0;j<8;j++){
   let z=7.24-j*1.355
   const arc=u=>[side*2.083*sin(u),.27+2.045*cos(u),z]
   for(let i=0;i<12;i++)k.beam(arc(i*.204),arc((i+1)*.204),.065,0x747971,8,6)
   k.tube([side*1.42,-1.39,z],[side*1.46,-.235,z],.049,.033,deep,8)
   if(j<=4){
    // Fold-down canvas web seats.
    k.box(side*1.52,-.448,z,.954,.145,.985,0x79453b,9)
    for(let m=0;m<4;m++){
     let t=z-.45+m*.296
     k.beam([side*1.76,-.36,t],[side*1.81,.917,t],.047,0x9d543d,9)
     k.beam([side*1.772,-.24+m*.268,z-.519],[side*1.772,-.24+m*.268,z+.519],.039,0x994a38,9)
    }
    k.beam([side*1.826,.925,z-.67],[side*1.826,.925,z+.67],.042,dark)
    k.beam([side*1.23,-1.313,z-.29],[side*1.45,-.434,z],.029,dark)
   }
   if(j%2===1)k.box(side*.472,2.19,z,.21,.09,1.06,0xf0dfae,15)
  }
  // Ramp hinge, vertical jamb and hydraulic struts with exposed piston rods.
  k.box(side*1.938,-.232,7.697,.23,2.19,.31,deep,8)
  k.beam([side*1.929,.768,7.683],[side*2.103,.821,8.813],.129,metal,8,8)
  k.beam([side*1.901,-1.318,7.652],[side*2.103,.821,8.813],.108,deep,8,8)
  k.tube([side*1.84,.655,8.688],[side*2.18,.655,8.688],.158,.158,edge,4,12)
  for(let j=0;j<2;j++){
   let a=[side*(1.921+j*.154),.648,8.683],b=[side*(1.825+j*.104),-1.301,11.54-j*.76]
   const lerp=t=>a.map((x,i)=>mix(x,b[i],t))
   k.tube(a,lerp(.591),.098,.082,j?deep:0x87754c,4,12)
   for(let s of [.062,.55])k.tube(lerp(s),lerp(s+.026),.106,.106,edge,4,12)
   k.tube(lerp(.583),b,.045,.045,0xc8c9c4,4,12)
   k.box(b[0],-1.328,b[2],.13,.251,.31,dark,4)
   k.tube([b[0]-.091,b[1],b[2]],[b[0]+.091,b[1],b[2]],.067,.067,metal,4,9)
  }
  // Red fire bottles and their clamps are tied to the last cargo bulkhead.
  const fx=side*1.766
  k.column(fx,-1.159,7.934,.108,.592,0x96382d,4,12)
  k.tube([fx,-.567,7.934],[fx,-.498,7.934],.108,.046,0xb04131,4,12)
  k.column(fx,-.493,7.934,.036,.096,metal)
  k.box(fx,-.411,7.934,.189,.044,.045,edge,4)
  for(let v of [-1.048,-.655])k.column(fx,v,7.934,.113,.048,edge)
  k.box(fx,-.824,8.043,.112,.189,.018,0xd3cbb6,9)
  k.beam([fx,-.41,7.934],[fx+side*.144,-.482,7.933],.018,edge)
  k.beam([fx+side*.144,-.482,7.933],[fx+side*.148,-1.122,7.94],.018,edge)
  k.box(side*1.614,.305,7.344,.49,.148,.128,edge,4)
  k.box(side*1.604,.894,7.104,.48,1.334,.227,deep,8)
  k.box(side*1.677,.946,7.221,.74,.132,.117,edge,4)
  for(let j of [0,1,2]){
    let y=1.182-.29*j
    k.tube([side*1.62,y,7.385],[side*1.62,y,7.45],.131,.13,metal,4,12)
  }
  k.box(side*1.94,-1.36,8.76,.124,.18,7.48,yellow,8)
  k.box(side*1.83,-1.506,8.94,.236,.232,7.16,deep,4)
  for(let j=0;j<11;j++)k.box(side*1.94,-1.26,6+j*.61,.128,.029,.29,edge)
  for(let j=0;j<2;j++){
    k.beam([side*(1.213+j*.185),1.688,-7.44],[side*(1.213+j*.185),1.688,7.69],.043,j?deep:0x77613d)
    k.beam([side*.73,2.015,-7.47],[side*.73,2.015,8.25],.021,dark)
  }
  // Floor tie-downs, equipment boxes, door handles and ramp lights.
  for(let j=0;j<20;j++){
    k.box(side*.817,-1.398,-7+j*.797,.154,.049,.53,metal,8)
    k.column(side*.70,-1.403,-7+j*.797,.062,.027,dark,8)
  }
  for(let j=0;j<4;j++){
   let z=-6+j*1.91
   k.box(side*1.136,-.71,z,1.195,1.287,1.72,j%2?0x757760:0x655f46,9)
   for(let p of [-1,1])k.box(side*1.137,-.71,z+p*.561,1.22,1.31,.1,edge,9)
  }
  k.box(side*1.61,.886,7.32,.36,1.02,.23,edge,4)
  for(let j=0;j<3;j++)k.tube([side*1.62,1.182-.29*j,7.431],[side*1.62,1.182-.29*j,7.535],.109,.093,[0x642721,0x66512a,0x6cff85][j],j===2?15:8,12)
 }
 k.box(0,-1.51,1.39,3.71,.203,21.97,deep,AIRFRAME)
 k.tube([0,.265,-8],[0,.265,-7.78],2.122,2.119,deep,AIRFRAME,28)
 k.box(0,-.364,-7.73,1.36,2.36,.16,0x535c52,AIRFRAME)
 k.box(0,.245,-7.633,.815,.476,.078,glass,GLASS)
 k.box(0,1.03,-7.70,.431,.137,.128,0xffe7bc,15)
 for(let j=0;j<15;j++)k.box(0,-1.403,6.19-j*.882,3.02,.044,.024,edge,4)
 for(let i=0;i<13;i++){
  const z=7.72+i*.371
  k.box(0,-1.393,z,3.59,.037,.078,metal,4)
  for(let side of [-1,1]){
   k.tube([side*1.405,-1.409,z+.168],[side*1.405,-1.396,z+.168],.083,.083,edge,4,12)
   for(let j of [-1,1])k.column(side*(1.342+j*.14),-1.379,z,.015,.017,0x575d54,4,6)
  }
 }
 k.box(0,-1.504,12.437,3.97,.184,.18,metal,4)
 for(let j=-7;j<=7;j++)k.box(j*.259,-1.401,12.445,.231,.04,.171,j%2?edge:yellow,8)
 for(let x of [-.93,.93])k.box(x,-1.39,8,.23,.042,8.75,edge)
 // Top door and the beveled lip where the ramp meets the tail.
 k.quad([-1.945,.735,9.7],[1.945,.735,9.7],[1.42,1.811,13.73],[-1.42,1.811,13.73],deep,8)
 for(let j=-1;j<=1;j++)k.beam([j*1.351,.693,9.747],[j*1.19,1.794,13.671],.056,edge,8)
 k.box(0,1.748,13.689,2.776,.158,.192,deep)
 // Navigation aerials on the center spine.
 for(let j of [-8,3.94,5.02]){
  k.tube([0,2.445,j],[0,2.85,j+.247],.128,.029,deep,8,9)
 }
 for(let j of [-7.2,6.34])k.tube([0,2.341,j-.388],[0,2.33,j+.46],.196,.189,metal,8,10)
 k.tube([0,2.45,-8],[0,3.2,-7.54],.166,.05,deep,8)
 k.column(0,2.48,3,.15,.17,0xff4022,BEACON)
}
function wing(k,side,tail,controls){
 const len=tail?8.36:20.74,off=tail?13.76:-2.68
 const profile=(f,u,h=0)=>{
  const thickness=tail?.24:.59
  const breadth=tail?4.38-f*2.2:7.14-f*4.27
  return [side*(f*len), (tail?2.92:2.15)+f*(tail?.31:.85)+thickness*h*(1-f*.66),off+f*(tail?1.84:.74)+(u-.5)*breadth]
 }
 const edgeH=u=>Math.pow(Math.max(0,sin(Math.pow(u,.72)*PI)),.64)
 const panel=[0,.008,.034,.09,.182,.314,.515,.71,.839,.965,1]
 const n=tail?8:18,split=tail?n:11
 const main=controls.hinge(tail?'elevator':'flap',side,profile(2/n,.71),profile(split/n,.71))
 const outer=tail?null:controls.hinge('aileron',side,profile(split/n,.71),profile(1,.71))
 for(let i=0;i<n;i++){
  let a=i/n,b=(i+1)/n
  for(let j=0;j<panel.length-1;j++){
   let u=panel[j],v=panel[j+1],h=edgeH(u),l=edgeH(v)
   const surface=i<2||j<7?k:i<split?main:outer
   if(surface!==k){
    if(j===7)surface.quad(profile(a,u,h),profile(b,u,h),profile(b,u,-h*.86),profile(a,u,-h*.86),deep,8)
    if(i===2||i===split)surface.quad(profile(a,u,h),profile(a,v,l),profile(a,v,-l*.86),profile(a,u,-h*.86),deep,8)
    if(i===split-1&&!tail)surface.quad(profile(b,u,h),profile(b,v,l),profile(b,v,-l*.86),profile(b,u,-h*.86),deep,8)
   }
   for(let s of [-.86,1]){
    let col=j<2?deep:(j>=7?0x656f64:paint)
    if(i===n-1)col=deep
    if(i===n-2)col=yellow
    if(i===n-3&&j>=7)col=deep
    surface.quad(profile(a,u,h*s),profile(a,v,l*s),profile(b,v,l*s),profile(b,u,h*s),tint(col,.963+random()*.061),8)
    if(i===n-1)surface.quad(profile(b,u,h),profile(b,v,l),profile(b,v,-l*.86),profile(b,u,-h*.86),deep,8)
   }
   if(i%3===1&&j>=7)surface.beam(profile(b,u,h+.014),profile(b,v,l+.014),.022,dark,0,4)
   if(j===7||j===3||j===9)surface.beam(profile(a,u,h+.019),profile(b,u,h+.019),j===7?.024:.014,deep,0,4)
  }
 }
 if(!tail){
  k.tube(profile(1,.21),profile(1,.31),.092,.13,side>0?0x32ff72:0xff5136,BEACON,9)
  for(let u of [.16,.35,.54,.71,.9]){
   let a=profile(u,.77,-.9),b=profile(u,1.16,-.33)
   k.tube(a,b,.182,.034,deep,8,7)
  }
  for(let u of [.225,.487,.753])for(let j=0;j<3;j++){
   let l=u+.012*j
   k.beam(profile(l,.51,edgeH(.51)+.045),profile(l,.69,edgeH(.69)+.032),.024,deep)
  }
  for(let u of [.147,.387,.661]){
   const top=profile(u,.315,edgeH(.315)+.016)
   k.column(...top,.225,.035,deep,8)
   k.column(top[0],top[1]+.032,top[2],.16,.025,paint,8)
  }
 }
 return profile
}
function rudder(k,controls){
 let a=[9.8,2.61],b=[14.04,9.31],c=[16.64,9.31],d=[16.52,2.62]
 const on=(side,j,u)=>[side*mix(.47,.152,j),mix(a[1],b[1],j),mix(mix(a[0],b[0],j),mix(d[0],c[0],j),u)]
 const control=controls.hinge('rudder',0,on(0,0,.72),on(0,1,.72))
 control.quad(on(-1,0,.72),on(1,0,.72),on(1,1,.72),on(-1,1,.72),deep,8)
 let bars=[0,.11,.343,.51,.636,.721,.81,.887,1]
 for(let side of [-1,1]){
  for(let j=1;j<bars.length;j++){
   let s=bars[j-1],t=bars[j]
   for(let [u,v] of [[0,.078],[.078,.72],[.72,1]]){
    const col=j===6||j===8?yellow:j>=7?dark:u===0?deep:u===.72?0x535d58:paint
    const surface=u===.72?control:k
    surface.quad(on(side,s,u),on(side,s,v),on(side,t,v),on(side,t,u),col,8)
   }
   control.beam(on(side,s,.73),on(side,t,.73),.021,edge)
   if(j%2)control.beam(on(side,t,.74),on(side,t,1),.013,edge)
  }
 }
 for(const [i,surface] of [[0,k],[1,control]])surface.quad(on(1,0,i),on(-1,0,i),on(-1,1,i),on(1,1,i),deep,8)
 k.quad(on(1,1,0),on(-1,1,0),on(-1,1,.72),on(1,1,.72),metal,8)
 control.quad(on(1,1,.72),on(-1,1,.72),on(-1,1,1),on(1,1,1),metal,8)
 k.beam([0,9.29,13.53],[0,9.29,17.22],.148,deep)
 k.column(0,9.35,16.59,.1,.12,0xff4325,BEACON)
 return on
}
function engine(k,x,y,z){
 let barrel=(a,b,ra,rb,c)=>k.tube([x,y,z+a],[x,y,z+b],ra,rb,c,AIRFRAME,24)
 barrel(-3,1.8,1.045,.95,paint)
 barrel(-3.71,-3,.893,1.045,deep)
 barrel(-3.85,-3.706,.84,.91,metal)
 barrel(-3.9,-3.86,.795,.8,edge)
 barrel(-3.98,-3.92,.61,.61,dark)
 barrel(-4.04,-3.45,.32,.42,metal)
 barrel(-4.82,-4.01,.054,.449,deep)
 barrel(-4.48,-4.37,.233,.284,yellow)
 barrel(1.8,2.43,.952,.81,0x515952)
 barrel(2.431,3.32,.81,.395,deep)
 barrel(3.318,3.47,.399,.316,metal)
 barrel(3.47,3.55,.313,.271,dark)
 for(let u of [-2.95,-2.42,-.812,1.75]){
  let rad=1.062-(u+3)*.02
  barrel(u,u+.046,rad,rad,deep)
 }
 for(let i=0;i<4;i++)k.tube([x-.185,y-.805,z+2.07+i*.15],[x+.185,y-.805,z+2.07+i*.15],.048,.048,edge,8)
 for(let side of [-1,1]){
  k.tube([x+side*.77,y-.43,z-2.24],[x+side*1.07,y-.52,z-.78],.28,.326,0x484338,4,14)
  k.tube([x+side*1.07,y-.52,z-.78],[x+side*1.092,y-.52,z-.717],.27,.283,0x1b1d1b,0,14)
 }
}
export class Aircraft{
 constructor(scene,mat,glassMaterial){
  const k=new Kit(),windows=glassMaterial?new Kit():null
  fuselage(k,windows)
  const wings=[],controls=this.controls=new FlightControls()
  for(let side of [-1,1]){wings.push(wing(k,side,false,controls));wing(k,side,true,controls)}
  const fin=rudder(k,controls)
  this.props=[]
  this.group=new T.Group()
  // Keep the aerial thin and continuous even at a fraction of a pixel.
  const wire=new T.BufferGeometry().setFromPoints([new T.Vector3(0,3.2,-7.54),new T.Vector3(0,8.56,14.8)])
  this.group.add(new T.Line(wire,new T.LineBasicMaterial({color:edge,opacity:.349,transparent:true,depthWrite:false})))
  this.passenger=new T.Vector3()
  const blur=rotor(),pair=blades()
  const disc=new T.PlaneGeometry(4.54,4.54)
  for(let x of [-11.45,-5.82,5.82,11.45]){
   let y=1.92+Math.abs(x)*.035,z=-2.37+Math.abs(x)*.072
   engine(k,x,y,z)
   const prop=new T.Mesh(disc,blur)
   prop.position.set(x,y,z-4.072)
   prop.add(new T.Mesh(...pair))
   this.props.push(prop);this.group.add(prop)
  }
  const body=k.mesh(mat);this.group.add(body)
  if(windows){
   this.window=windows.mesh(glassMaterial,false)
   this.group.add(this.window)
  }
  controls.build(this.group,mat)
  livery(this.group,fin,wings)
  if(mat.uniforms?.skyMood)navigationLights(this.group,mat.uniforms)
  scene.add(this.group)
 }
 update(s,x,y,z){
  const t=s.cabin?0:s.airtime
  this.group.visible=s.cabin||(!s.fromVehicle&&!s.onFoot&&t<31)
  if(!this.group.visible)return
  const lead=rampOffset+(s.cabin?0:s.time*route.speed)
  this.group.position.set((s.cabin?x:route.a[0])+sin(bearing)*lead,route.y+1.38+sin(s.time*.81)*.106,(s.cabin?z:route.a[1])-cos(bearing)*lead)
  this.group.rotation.set(.014+sin(s.time*1.5)*.004,-bearing,.043*sin(s.time*.246)-.017,'YXZ')
  for(let i=0;i<this.props.length;i++)this.props[i].rotation.z=s.time*102.43+i*1.27
  this.controls.pose(s.time)
  if(t<.71){
   const pos=this.passenger.set(0,-1.37,rampOffset).applyQuaternion(this.group.quaternion)
   pos.x+=sin(bearing)*rampOffset;pos.y+=this.group.position.y-route.y;pos.z-=cos(bearing)*rampOffset
   pos.multiplyScalar(1-range(.14,.71,t))
   // A short push-off clears the lip before gravity takes over.
   pos.y+=.20*Math.sin(PI*range(0,.456,t))
   return pos
  }
 }
}
