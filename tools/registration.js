// Quantify placement against the supplied chart. A strong signal is a 2D
// observation, not ground truth about a building's function or geometry.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spacing,origin,metric,houses,bridges,coast,unit} from '../src/plan.js'
import {buildWorld} from '../src/world.js'
import {height,local} from '../src/math.js'
import sharp from 'sharp'
for(const dir of ['reports','scratch'])mkdirSync(dir,{recursive:true})
const w=buildWorld(),png=await sharp('assets/map.webp').removeAlpha().raw().toBuffer({resolveWithObject:true})
const round=n=>+n.toFixed(3)
const stats=a=>{
 a.sort((a,b)=>a-b)
 return {count:a.length,mean:round(a.reduce((n,v)=>n+v,0)/a.length),median:round(a[Math.floor(a.length*.5)]),p95:round(a[Math.floor(a.length*.95)]),max:round(a.at(-1))}
}
const info=png.info
assert.equal(info.width,1008);assert.equal(info.height,1008)
const sites=new Map(w.buildings.filter(b=>b.source==='symbol').map(b=>[[b.chartX,b.chartZ].join(),b]))
const offsets=[],unmatched=[],near=[]
const objects=w.buildings.concat(w.props.filter(p=>['beacon','tank','tower','waterTower','quay','container','arrayTower','crane','cooling','radar','stack','radio'].includes(p.kind)))
for(const [u,v,angle,area] of houses){
 const x=metric(u),z=metric(v),b=sites.get([u,v].join())
 if(b){offsets.push(Math.hypot(x-b.x,z-b.z));continue}
 let nearest=Infinity,o
 for(const p of objects){
  if(Math.abs(x-p.x)>nearest+p.w+p.d)continue
  const [a,b]=local(x,z,p)
  const d=Math.hypot(Math.max(0,Math.abs(a)-p.w/2),Math.max(0,Math.abs(b)-p.d/2))
  if(d<nearest){nearest=d;o=p}
 }
 near.push(nearest)
 unmatched.push({u,v,angle,area,alt:round(height(w.grid,x,z)),nearest:o.kind,gap:round(nearest)})
}
const samples={land:0,water:0,landToWater:0,waterToLand:0}
const pix=png.data
// A second, independent, conservative water-color check. The white
// border, chart lettering and ambiguous coastal pixels are excluded.
for(let j=39;j<=936;j++)for(let i=38;i<=943;i++){
 const k=(j*info.width+i)*3
 const r=pix[k],g=pix[k+1],b=pix[k+2]
 if(r>123||g>123||b>137)continue
 const ocean=height(w.grid,metric(i),metric(j))<0
 if(b-r>=18&&g-r>8){samples.water++;if(!ocean)samples.waterToLand++}
 if(b-r<=-6&&g>21){samples.land++;if(ocean)samples.landToWater++}
}
const attempts=samples.land+samples.water,errors=samples.landToWater+samples.waterToLand
const report={artworkPx:[info.width,info.height],origin,spacing,metersPerPixel:unit,rings:coast.length,coastVertices:coast.reduce((n,a)=>n+a.length,0),bridges:bridges.length,
 colorCheck:{...samples,attempts,agreementPct:round(100*(1-errors/attempts))},
 candidates:houses.length,placementsOffsetM:stats(offsets),coincident:offsets.filter(d=>d<.001).length,
 candidateCentersWithoutOwnBuilding:unmatched.length,insideAnotherFootprint:near.filter(d=>d<.001).length,
 withinOnePixel:near.filter(d=>d<unit).length,nearestBuildingOrLandmarkEdgeM:stats(near)}
console.log(JSON.stringify(report))
writeFileSync('reports/registration.json',JSON.stringify(report,null,2)+'\n')
writeFileSync('scratch/unmatched.json',JSON.stringify(unmatched.sort((a,b)=>b.gap-a.gap),null,1)+'\n')
assert.ok(report.colorCheck.agreementPct>96)
assert.ok(offsets.length>houses.length*.91&&report.placementsOffsetM.max<5.701)
// The optional chart-review document uses the same image, scale and
// footprint records, including every unassigned candidate in decreasing gap order.
const placements={unit,origin,
 sites:w.buildings.map(b=>[b.x,b.z,b.w,b.d,b.a,b.campus||(b.clinic?'clinic':b.kind),
   ['symbol','landmark','inferred'].indexOf(b.source),b.floors,null,b.chartX??null,b.chartZ??null]),
 towns:w.towns.map(t=>[t.name,t.x,t.z,t.w,t.d]).sort((a,b)=>a[0]<b[0]?-1:a[0]===b[0]?0:1),
 unmatched:unmatched.map(p=>[p.u,p.v,p.gap])}
assert.equal(placements.sites.length+placements.unmatched.length,w.buildings.length+report.candidateCentersWithoutOwnBuilding)
assert.ok(placements.sites.every(a=>a[6]>=0&&a.slice(0,5).every(Number.isFinite)))
const review=readFileSync('tools/placement.html','utf8').replace('@@DATA@@',JSON.stringify(placements))
 .replace('@@ART@@',readFileSync('assets/map.webp').toString('base64'))
writeFileSync('reports/placement.html',review)
