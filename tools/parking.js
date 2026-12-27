// Place additional vehicles on clear shoulders and beside real docks.
// Keep the existing city cars, runway and every building in place.
import {writeFileSync} from 'node:fs'
import {buildWorld} from '../src/world.js'
import {Lanes} from '../src/lanes.js'
import {Collision} from '../src/collision.js'
import {types,roster,vehicle} from '../src/vehicles.js'
import {seatVehicle,hullFree,drive} from '../src/mobility.js'
import {sin,cos,hypot,wrap,PI,rand} from '../src/math.js'
import assert from 'node:assert/strict'

const world=buildWorld(),c=new Collision(world),sites=[],random=rand(13405)
function park(v,place,kind='stop'){
 const {spec:d,x,z,y,yaw}=v
 const entry=[d.id,+x.toFixed(3),+z.toFixed(3),+yaw.toFixed(5),place,kind]
 sites.push(entry)
 const owner={x,z,c:sin(yaw),s:-cos(yaw),kind:'vehicle'}
 c.box(owner,0,0,d.length,d.width,y-.24,y+d.height,'vehicle')
 if(d.span)c.box(owner,0,0,2.5,d.span,y+1.25,y+2.65,'vehicle')
}
const valid=(v,dist=75)=>{
 // A later vehicle must leave previous departures clear as well.
 for(const [id,x,z,yaw] of sites){
  const prior=types[id],f=sin(yaw),g=-cos(yaw)
  const dx=v.x-x,dz=v.z-z,along=dx*f+dz*g
  const half=.5*(prior.width+v.spec.length)+.42
  if(along>0&&along<(prior.air?45:105)&&Math.abs(dz*f-dx*g)<half)return false
 }
 const trial={...v,around:null},n=700
 for(let k=0;k<n;k++){
  if(!drive(c,trial,{forward:1,sprint:true},1/60))return false
  if(hypot(trial.x-v.x,trial.z-v.z)>dist)return true
 }
 return false
}
function bySite(id,x,z,yaw,label,kind,explore=false){
 for(let trial=0;trial<(explore?165:1);trial++){
  const angle=trial*2.39996,r=trial*.512
  const a=x+r*cos(angle),b=z+r*sin(angle)
  for(const adjust of (kind==='berth'?[0,-.18,.18,.4,-.4,.62,-.62,.91,-.91,1.3,-1.3,2,-2,3.1]:[0])){
   const v=vehicle(id,a,0,b,yaw+adjust,label)
   if(!seatVehicle(c,v,a,b,yaw+adjust,.139,.279)||!valid(v,id==='heli'?27:id==='transport'?201:86))continue
   park(v,label,kind);return
  }
 }
 throw Error('No site for '+id+' at '+label)
}

bySite('transport',-59,2457,PI/2,'West runway','runway')
bySite('prop',208,2421.5,PI/2,'Sosnovka Airfield','runway')
bySite('glider',278,2483,PI/2,'South apron','runway')
// Four fully usable service stands. Keep a straight departure to the taxiway or open field.
bySite('prop',379,2394,PI,'East apron','runway')
bySite('heli',417,2392,2.007,'East apron','pad')
bySite('truck',341,2386,PI,'East apron','apron')
bySite('pickup',302,2406,PI/2,'Control tower','apron')
for(const [x,z,name] of [[405,2494,'Sosnovka Airfield'],[28,-715,'School'],[-658,30,'Pochinki'],[-2093,-972,'Hospital'],[2916,298,'Mylta Power'],[1103,-1729,'Yasnaya Polyana']])
 bySite('heli',x,z,.543,name,'pad',true)
for(const [id,x,z,a,name] of [
 ['launch',-1100.5,1662,3.134,'Ferry Pier'],['jetski',-1118,1654,3.15,'Ferry Pier'],
 ['rib',-963,1647,3.16,'Ferry Pier'],['cabin',-1196,1663,3.27,'Ferry Pier'],
 ['float',-1149,1687,2.606,'Ferry Pier'],['jetski',-615,-926,2.19,'Boatyard'],
 ['rib',-628,-935,-1.48,'Boatyard'],['launch',-2093,-1554,-2.92,'Georgopol'],
 ['cabin',-1856,-1511,-.262,'Container Port'],['jetski',-2043,-1570,.389,'Container Port'],
 ['launch',2038,1711,.383,'Novorepnoye'],['rib',1891,1682,-.88,'Novorepnoye'],
 ['cabin',2141,1779,1.113,'Novorepnoye'],['float',1734,1429,1.695,'South Channel'],
 ['rib',-2238,2173,2.157,'Primorsk'],['launch',3089,-722,.52,'Lipovka'],
 ['jetski',1100,911,3.112,'East beach'],['float',-3268,1387,-2.941,'West Channel'],
 ['jetski',-304,1128,2.851,'West Bridge'],['jetski',1438,1216,-2.826,'East Bridge']
])bySite(id,x,z,a,name,'berth',true)

const lanes=new Lanes(world,[])
function shoulder(x,z,yaw,d){
 const f=sin(yaw),g=-cos(yaw)
 for(let i=-2;i<=2;i++){
  const t=i*d.length*.251
  if(lanes.clearance(x+f*t,z+g*t)<d.width*.5+.47)return false
 }
 return true
}
const stops=world.roads.filter(r=>!r.bridge&&r.width>=5).flatMap(r=>{
 const options=[]
 for(let i=3;i<r.path.length-3;i+=3){
  let [x,z]=r.path[i],[a,b]=r.path[i-2],[u,v]=r.path[i+2]
  if(Math.abs(z-2457)<73&&Math.abs(x-346)<530)continue
  if(c.terrain(x,z)<2.5)continue
  const yaw=Math.atan2(u-a,b-v)
  for(let side of [-1,1]){
   const angle=wrap(yaw+(side<0?PI:0))
   const d=(r.width*.5+2.14)*side
   options.push({x:x+cos(yaw)*d,z:z+sin(yaw)*d,yaw:angle})
  }
 }
 return options
})
const ferry=world.props.find(p=>p.kind==='jetty'&&p.w===12)
const combinations=[
 'bike coupe rickshaw sedan', 'buggy sidecar', 'cycle scooter ambulance', 'hatch',
 'bus pickup cycle van', 'quad truck sedan', 'suv scooter', 'truck carrier van',
 'ambulance cycle', 'tractor quad', 'bike buggy','sidecar cycle',
 'rickshaw bus', 'pickup', 'truck bike', 'glider', 'quad',
 'coupe suv', 'carrier', 'buggy', 'bike', 'truck', 'bus suv sedan',
 'tractor cycle', 'truck pickup', 'hatch scooter ambulance', 'bus bike van',
 'suv sidecar sedan','carrier truck buggy van sedan ambulance','bike','quad','suv','pickup'
]
for(let i=0;i<world.towns.length;i++){
 const t=world.towns[i],list=combinations[i]
 if(!list||i===15||i===29)continue
 for(const id of list.split(' ')){
  const near=p=>Math.hypot(p.x-t.x,p.z-t.z)
  const choices=stops.filter(p=>near(p)<970&&!sites.some(([,x,z])=>hypot(x-p.x,z-p.z)<58))
  choices.sort((a,b)=>near(a)-near(b))
  const start=sites.length
  search:for(const radius of [102,68,38])for(let p of choices){
   // Allow a clear pedestrian approach to the large ferry jetty
   // on both verges and keep a turning area for the westbound bus.
   if(t.name==='Ferry Pier'){
    if(Math.abs(p.x-ferry.x)<40)continue
    if(id==='bus'&&sin(p.yaw)>-.5)continue
   }
   const v=vehicle(id,p.x,0,p.z,p.yaw,t.name)
   if(!shoulder(p.x,p.z,p.yaw,v.spec))continue
   if(!seatVehicle(c,v,p.x,p.z,p.yaw,.135,.354)||!valid(v,radius))continue
   park(v,t.name,id==='bus'?'bus':'stop')
   break search
  }
  if(sites.length===start)console.log('No bay for',id,t.name)
 }
}
// Runway and dock clearance is checked again after every later placement.
const all=new Set(['sedan','van','ambulance',...sites.map(a=>a[0])])
for(const d of roster)assert.ok(all.has(d.id),d.id+' is missing a physical spawn')
console.log(sites.length+' additional vehicles in '+new Set(sites.map(a=>a[4])).size+' areas')
console.log(Object.fromEntries(roster.map(d=>[d.id,sites.filter(a=>a[0]===d.id).length])))
writeFileSync('assets/parking.json','[\n'+sites.map(row=>' '+JSON.stringify(row)).join(',\n')+'\n]\n')
