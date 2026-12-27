import {buildWorld} from '../src/world.js'
import {bridges,route,N,STEP,SIZE,SIDE,CHUNK} from '../src/plan.js'
import {height,max,clamp} from '../src/math.js'
import {balcony,fireEscape} from '../src/structures.js'
import {steps} from '../src/beacon.js'
import {Collision} from '../src/collision.js'
import {Simulation} from '../src/sim.js'
import {Fleet} from '../src/fleet.js'
import {roster,groups} from '../src/vehicles.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
mkdirSync('reports',{recursive:true})
mkdirSync('scratch',{recursive:true})
console.time('generation')
const w=buildWorld()
console.timeEnd('generation')
// Integrate the portion of each finest-level terrain triangle on the dry
// side of sea level. The complement handles the two-dry-vertices case.
function dry(a,b,c){
 const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
 if(lo>=0)return 1
 if(hi<=0)return 0
 const mid=a+b+c-lo-hi
 return mid<=0?hi*hi/((hi-lo)*(hi-mid)):1-lo*lo/((lo-hi)*(lo-mid))
}
let lo=Infinity,hi=-Infinity,land=0,maxSlope=0,peak
for(let k=0;k<w.grid.length;k++){
 const a=w.grid[k]
 if(a>hi){hi=a;peak=[(k%N)*STEP-SIZE/2,Math.floor(k/N)*STEP-SIZE/2]}
 lo=Math.min(lo,a)
 if(k%N===N-1||k>=N*(N-1))continue
 const b=w.grid[k+1],c=w.grid[k+N],d=w.grid[k+N+1]
 land+=dry(a,b,c)+dry(d,b,c)
 maxSlope=Math.max(maxSlope,(a-b)**2+(a-c)**2,(d-b)**2+(d-c)**2)
}
const fixed=v=>+v.toFixed(4)
land*=STEP*STEP*.5/1e6
const km2=SIZE**2/1e6
let roads=0,minRoad=Infinity,maxGrade=0
for(let r of w.roads){
 let last
 for(let [x,z] of r.path){
  let h=r.bridge?0:height(w.grid,x,z)
  if(!r.bridge)minRoad=Math.min(minRoad,h)
  if(last){
   let length=Math.hypot(x-last.x,z-last.z)
   roads+=length
   if(length>0)maxGrade=Math.max(maxGrade,Math.abs(h-last.h)/length)
  }
  last={x,h,z}
 }
}
const kinds=a=>Object.fromEntries(Object.entries(Object.groupBy(a,v=>v.kind)).sort().map(([k,list])=>[k,list.length]))
const vegetation={broadleaf:0,conifer:0,shrub:0}
for(let i=4;i<w.trees.length;i+=6){
 const id=w.trees[i]
 vegetation[id===4?'shrub':id<2?'broadleaf':'conifer']++
}
vegetation.trees=vegetation.broadleaf+vegetation.conifer
vegetation.plantedShrubs=w.shrubs
vegetation.fieldHedges=w.boundaryShrubs
const fleet=new Fleet(new Simulation(new Collision(w)))
const vehicles={types:roster.length,parked:fleet.units.length,street:fleet.units.filter(v=>v.source).length,
 reserved:fleet.units.filter(v=>v.stop).length,areas:new Set(fleet.units.filter(v=>v.stop).map(v=>v.home)).size,
 categories:Object.fromEntries(groups.map(g=>[g,roster.filter(d=>d.group===g).length])),
 models:Object.fromEntries(roster.map(d=>[d.name,fleet.units.filter(v=>v.id===d.id).length]))}
const routeMetres=Math.hypot(route.a[0]-route.b[0],route.a[1]-route.b[1])
const report={
 surface:{widthM:SIZE,depthM:SIZE,areaKm2:km2,landKm2:fixed(land),waterKm2:fixed(km2-land),elevationsM:[fixed(lo),fixed(hi)],highestXZ:peak,steepestTriangleDegrees:fixed(Math.atan(Math.sqrt(maxSlope)/STEP)*180/Math.PI)},
 grid:{samplesPerAxis:N,spacingM:STEP,sectors:SIDE**2,sectorM:CHUNK,finestTriangles:2*(N-1)**2},
 flight:{...route,distanceM:fixed(routeMetres),seconds:fixed(routeMetres/route.speed)},
 roadNetwork:{polylines:w.roads.length,totalPolylineKm:fixed(roads/1000),minimumSampledTerrainM:fixed(minRoad),maxSampledGradePercent:fixed(maxGrade*100),
 bridges:bridges.map(([x,z,x2,z2,height,width,name])=>({name,lengthM:Math.hypot(x2-x,z2-z),height,width}))},
 fields:w.fields.length,vegetation,vehicles,
 buildings:{total:w.buildings.length,byOrigin:Object.fromEntries(Object.entries(Object.groupBy(w.buildings,b=>b.source)).map(([key,a])=>[key,a.length])),byType:kinds(w.buildings),
  internalFlights:w.buildings.reduce((n,b)=>n+(b.floors<2?0:b.floors-Number(b.rise>0)),0),
  externalFlights:w.buildings.filter(fireEscape).length,
  balconies:w.buildings.reduce((n,b)=>n+(balcony(b)?b.floors-1:0),0)},
 props:{total:w.props.length,byType:kinds(w.props)},
 lighthouses:w.props.filter(p=>p.kind==='beacon').map(({name,x,z})=>({name,x,z,steps})),
 districts:w.towns.map(({name,x,y,z,type,index})=>({name,x,z,elevationM:fixed(y),type,buildings:w.buildings.filter(b=>b.town===index).length}))
}
writeFileSync('reports/world.json',JSON.stringify(report,null,2)+'\n')
console.log(report.surface,report.vegetation,report.buildings,report.props.total+' props',report.districts.length+' districts')
console.log('Road length including bridges',report.roadNetwork.totalPolylineKm,'km')
const img=Buffer.alloc(N*N*3)
for(let k=0;k<N*N;k++){
 const h=w.grid[k],f=w.masks[k*4+2],tree=w.masks[k*4+1]
 const col=h<0?[40+h*.7,110+h,145+h*.9]:h<3?[221,203,154]:f?[188-f*.23,157-f*.19,83]:[151-tree*.35,165-tree*.28,94-tree*.12]
 const shade=clamp(.9+((w.grid[k+1]??h)-(w.grid[k-1]??h)+(w.grid[k+N]??h)-(w.grid[k-N]??h))*.04,.4,1.4)
 for(let i=0;i<3;i++)img[k*3+i]=clamp((col[i]+max(0,h-80)*.22)*shade,0,255)
}
function mapline(path,width,col){
 return '<polyline fill="none" stroke="'+col+'" stroke-width="'+width+'" points="'+path.map(([x,z])=>(x+4000)+','+(z+4000)).join(' ')+'"/>'
}
const svg='<svg viewBox="0 0 8000 8000" width="2049" height="2049" xmlns="http://www.w3.org/2000/svg">'+w.roads.map(r=>mapline(r.path,r.width+3,r.bridge?'#ffc652':r.width>=5?'#faf1d6':'#c5a291')).join('')+w.buildings.map(b=>'<rect x="'+(b.x+4000-b.w*.5)+'" y="'+(b.z+4000-b.d*.5)+'" width="'+b.w+'" height="'+b.d+'" transform="rotate('+(b.a*180/Math.PI)+' '+(b.x+4000)+' '+(b.z+4000)+')" fill="#653922"/>').join('')+mapline([route.a,route.b],5,'white')+'</svg>'
const merged=await sharp(img,{raw:{width:N,height:N,channels:3}}).composite([{input:Buffer.from(svg)}]).png().toBuffer()
await sharp(merged).resize(1000).png().toFile('scratch/survey.png')
