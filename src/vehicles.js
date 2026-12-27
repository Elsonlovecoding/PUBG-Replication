// SI units throughout. Length is measured along +X, the nose of the
// vehicle. Seat coordinates are the pelvis in the same local frame.
const land=(id,name,length,width,height,radius,base,speed,accel,grip,seat,paint,extra={})=>
 ({id,name,group:'Land',length,width,height,radius,base,speed,accel,grip,seat,paint,...extra})
const sea=(id,name,length,width,height,speed,accel,draft,seat,paint)=>
 ({id,name,group:'Water',boat:true,length,width,height,speed,accel,draft,seat,paint})
const air=(id,name,length,width,height,speed,accel,stall,climb,seat,paint,extra={})=>
 ({id,name,group:'Air',air:true,length,width,height,speed,accel,stall,climb,seat,paint,...extra})
export const roster=[
 land('sedan','Sedan',4.34,1.856,1.51,.329,2.685,33.9,5.9,.72,[.14,.575,-.385],0x8c4934),
 land('coupe','Sports coupe',4.48,1.936,1.33,.344,2.71,48.6,9.72,.56,[-.07,.476,-.401],0xb74627),
 land('hatch','Hatchback',3.706,1.75,1.496,.306,2.353,31.3,6.34,.71,[.13,.578,-.368],0x668a9a),
 land('suv','4×4',4.56,1.957,2.008,.405,2.73,33.6,6.1,.941,[.221,.941,-.416],0x6d744b),
 land('pickup','Pickup',5.29,2.016,1.924,.394,3.166,34.7,5.67,.886,[.766,.874,-.44],0xbd8d46),
 land('van','Cargo van',5.19,2.032,2.32,.384,3.594,27.8,4.86,.71,[1.19,.947,-.466],0x557778),
 land('ambulance','Ambulance',5.19,2.032,2.32,.384,3.594,30.8,5.43,.772,[1.19,.947,-.466],0xe2e1d7),
 land('bus','Island bus',7.44,2.328,2.862,.428,4.47,25.5,3.97,.647,[2.564,1.259,-.531],0xd5a754),
 land('truck','6×6 truck',7.61,2.52,3.033,.553,4.8,25.25,4.39,.88,[2.231,1.622,-.576],0x676950),
 land('tractor','Farm tractor',3.924,2.134,2.522,.637,2.321,14.5,4.38,1.034,[-.56,1.44,0],0x577c50,{open:true}),
 land('buggy','Dune buggy',3.465,1.89,1.598,.378,2.39,35.4,7.97,.97,[-.119,.54,-.312],0xe99526,{open:true}),
 land('quad','ATV',2.108,1.21,1.177,.304,1.371,25.8,8.23,.998,[-.14,.84,0],0xc84220,{open:true,bike:true}),
 land('rickshaw','Three-wheeler',2.909,1.429,1.801,.248,1.946,20.3,5.14,.78,[.363,.739,0],0x178578,{open:true}),
 land('bike','Motorcycle',2.122,.84,1.131,.341,1.428,42.5,10.85,.813,[-.15,.862,0],0x404e58,{bike:true,lean:true,open:true}),
 land('sidecar','Motorcycle & sidecar',2.178,1.643,1.178,.338,1.444,31.8,7.393,.823,[-.153,.851,-.366],0x6d744b,{bike:true,open:true}),
 land('scooter','Scooter',1.826,.723,1.153,.239,1.274,22.22,6.521,.736,[-.133,.779,0],0x86a9a0,{bike:true,lean:true,open:true}),
 land('cycle','Mountain bike',1.757,.624,1.08,.354,1.058,12.5,4.576,.82,[-.184,.921,0],0xca662f,{bike:true,lean:true,open:true}),
 land('carrier','Amphibious 8×8',6.619,2.58,2.58,.562,4.847,27.77,4.763,.982,[1.482,1.474,-.452],0x6b705c,{amphibious:true}),
 sea('jetski','Jet ski',2.892,1.107,1.037,30.5,8.12,.265,[-.149,.578,0],0x2d8999),
 sea('rib','Inflatable rescue boat',4.761,2.025,1.368,24.87,6.95,.422,[-.512,.505,0],0xe77828),
 sea('launch','Speedboat',6.622,2.296,1.413,36.18,6.46,.493,[.016,.517,.437],0x28748c),
 sea('cabin','Cabin cruiser',8.616,2.867,3.378,20.36,3.78,.777,[.544,1.347,.426],0xe0d9c5),
 air('heli','Helicopter',9.166,2.513,3.387,58.8,10.174,0,14.76,[1.663,1.236,-.416],0x4b625a,{rotor:true,span:11.692}),
 air('glider','Motor glider',4.095,1.582,2.971,36.562,5.135,10.73,8.292,[.456,.751,0],0xe0ad30,{span:10.32,open:true}),
 air('prop','Propeller plane',7.936,2.551,2.594,66.861,6.317,20.471,14.744,[.874,1.198,-.311],0xdadcd5,{span:10.562}),
 air('float','Seaplane',8.203,2.917,3.168,57.28,6.935,17.447,11.243,[.887,1.781,-.311],0xe4b52e,{span:10.597,float:true}),
 air('transport','Cargo aircraft',30.55,5.284,10.2,96.838,7.979,43.139,19.71,[12.946,4.955,-.616],0x707766,{span:41.3})
]
export const types=Object.fromEntries(roster.map(v=>[v.id,v]))
export const groups=['Land','Water','Air']
export const paintColors=[0x8a948c,0x918466,0x336477,0x8d3f2c,0xbaa677,0x48525d,0x3d534b]
export function steering(d){
 if(d.air)return d.rotor?'W / S speed   A / D turn   Space rise   C lower':'W power   S brake   A / D bank   Space climb   C land'
 if(d.boat)return 'W / S throttle   A / D steer   Shift boost   Space stop'
 return d.id==='cycle'?'W pedal   S brake   A / D steer   Shift sprint':'W / S drive   A / D steer   Shift boost   Space brake'
}
export function atCurb(p){
 const id=p.medical?'ambulance':p.kind==='van'?['van','pickup','van','suv'][p.seed%4]:
   ['hatch','sedan','suv','sedan','coupe','sedan','hatch'][p.seed%7]
 const d=types[id]
 p.model=id;p.w=d.length;p.d=d.width;p.h=d.height
}
export function curbColliders(c,p){
 const van=p.model==='van'||p.model==='ambulance',high=van?.922:p.h*.607
 return [c.box(p,0,0,p.w,p.d,p.y,p.y+high,'vehicle'),
  c.box(p,-.18,0,van?4.58:p.w*.573,p.d-.087,p.y+high-.011,p.y+p.h,'vehicle')]
}
export const headingOf=(prop)=>Math.atan2(prop.c,-prop.s)
export function vehicle(id,x,y,z,yaw,home,style){
 const spec=types[id]
 if(!spec)throw Error('Unknown vehicle '+id)
 return {id,spec,x,y,z,yaw,home,paint:style??spec.paint,speed:0,steer:0,turn:0,pitch:0,roll:0,spin:0,rpm:0,
  vertical:0,airborne:false,swimming:!!spec.boat||!!spec.float,braking:false,bodyLift:0,noise:0,boxes:[]}
}
