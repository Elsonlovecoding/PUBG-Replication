import {metric,atlas} from './plan.js'
import {orient,abs,boxPixels,mix,min,max,range,PI} from './math.js'

// The two bright groups in the supplied school parcel describe the main
// block and the southern hall. Wings, court and internal spaces are authored.
// Rotate wings towards the courtyard and keep an unbroken roof walk.
export function campus(w,roads){
 const main=w.buildings.find(b=>b.chartX===518.5&&b.chartZ===400.3)
 const pool=w.buildings.find(b=>b.chartX===513&&b.chartZ===404.8)
 const group=w.buildings.filter(b=>b.source==='landmark'&&b.chartX>510&&b.chartX<525&&b.chartZ>=397&&b.chartZ<=402)
 if(group.length!==4||!main||!pool)throw Error('Check campus anchors after survey changes')
 // Use ward layouts for the four existing hospital blocks.
 for(const b of w.buildings)if(w.towns[b.town]?.type==='hospital'){
  b.clinic=true;b.rise=0
 }
 const x=metric(main.chartX),z=metric(main.chartZ),level=31.88
 const fill=(b,campus,kind,u,v,wid,dep,floors,fh,a=0,door=1.82)=>{
  Object.assign(b,orient(u,v,a),{campus,kind,w:wid,d:dep,y:level+.18,fh,floors,door,rise:0})
  if(b.source==='landmark'){b.chartX=atlas(u);b.chartZ=atlas(v)}
 }
 fill(main,'hall','school',x,z,46,20,3,3.57)
 fill(group[0],'class','school',x-32.7,z+12.8,20.7,19.4,3,3.57,-PI/2)
 fill(group[1],'class','school',x+30.65,z+15.8,34.2,15.3,3,3.57,PI/2)
 fill(group[2],'lodge','utility',79,-842.2,10,10.8,1,3.34,0,1.4)
 fill(group[3],'gym','gym',x,-841.96,31.6,18,1,8.4,0,2.66)
 fill(pool,'pool','pool',metric(pool.chartX),metric(pool.chartZ),22.6,19.3,1,8.87,0,2.66)
 const t=w.towns.find(t=>t.name==='School');t.y=level
 boxPixels(112,-796,83,85,(k,dx,dz)=>{
  const gap=max(abs(dx)-52,abs(dz)-61)
  const blend=range(19,0,gap)*range(-.55,-10,roads[k])
  w.grid[k]=mix(w.grid[k],level,blend)
  if(gap<1.6&&roads[k]<-1){
   w.occupied[k]=5;w.masks[k*4+1]=w.masks[k*4+2]=0
  }
 })
}
export function poolCut(w){
 const p=w.buildings.find(b=>b.campus==='pool')
 // Cover a ring beyond the pool to include intersecting ground triangles.
 // The surrounding terrace and the basin are separate collision surfaces.
 boxPixels(p.x,p.z,11.12,8.6,k=>{w.grid[k]=p.y-1.64})
}
