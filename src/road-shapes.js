// The survey samples are unevenly spaced. A smoothed cubic with uniform
// parameters folds short segments back on themselves near intersections.
// Preserve the junctions, reject isolated traced spurs, and use local chord
// lengths for the tangents. All terrain, surfaces and traffic use this path.
import {region} from './plan.js'
import {min,curve,hypot,cos,sin,atan2,wrap,clamp,mix} from './math.js'

const gap=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
const direction=(a,b)=>atan2(b[1]-a[1],b[0]-a[0])
const key=p=>p.join(',')
export function roadShapes(routes){
 const shared=new Map()
 for(const [, ...points] of routes)for(const p of points)shared.set(key(p),(shared.get(key(p))||0)+1)
 return routes.map(([width,...points],index)=>{
  // The remaining paths are manually graded connectors, not image
  // traces. Their control points already describe clear turns.
  if(index>=region.traced)return {width,path:curve(points,4.6)}
  const fixed=p=>shared.get(key(p))>1
  // At labels a single traced point can cause a near reversal.
  for(let pass=0;pass<5;pass++){
   let changed=false
   for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1]
    if(Math.abs(wrap(direction(b,c)-direction(a,b)))<1.533)continue
    const k=!fixed(b)?i:gap(a,b)<gap(b,c)?i-1:i+1
    if(k===0||k===points.length-1||fixed(points[k]))continue
    if(min(gap(a,b),gap(b,c))>62)continue
    points.splice(k,1);changed=true
   }
   if(!changed)break
  }
  const path=[points[0]],pins=[true]
  const tangent=(a,b,c)=>{
   if(!a)return direction(b,c)
   if(!c)return direction(a,b)
   const theta=direction(a,b)
   return theta+.5*wrap(direction(b,c)-theta)
  }
  for(let i=0;i<points.length-1;i++){
   const b=points[i],c=points[i+1],alpha=tangent(points[i-1],b,c),beta=tangent(b,c,points[i+2])
   const distance=gap(b,c),n=Math.ceil(distance/4.3)
   const u=min(distance*.648,i?.427*(gap(points[i-1],b)+distance):distance)
   const v=min(distance*.648,i+2<points.length?.427*(gap(points[i+2],c)+distance):distance)
   for(let j=1;j<=n;j++){
    const t=j/n,r=1-t,q=t*t*(3-2*t)
    const first=t*r*r*u,last=-t*t*r*v
    path.push([mix(b[0],c[0],q)+first*cos(alpha)+last*cos(beta),mix(b[1],c[1],q)+first*sin(alpha)+last*sin(beta)])
    pins.push(j===n&&fixed(c))
   }
  }
  const original=path.slice()
  for(let pass=0;pass<9;pass++){
   const before=path.slice()
   for(let j=1;j<path.length-1;j++){
    const a=before[j-1],b=before[j],c=before[j+1]
    const x=.183*(a[0]+c[0])+.634*b[0],z=.183*(a[1]+c[1])+.634*b[1]
    const p=original[j],t=pins[j]?clamp(2.19/(hypot(x-p[0],z-p[1])||1)):1
    path[j]=[mix(p[0],x,t),mix(p[1],z,t)]
   }
  }
  return {path,width}
 })
}
