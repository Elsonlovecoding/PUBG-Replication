import {abs,min,max,sin,cos,floor,clamp,sqrt,round} from './math.js'

// Preserve the original survey for grading and distant views. Nearby
// asphalt and dirt have separate signed edge distances so that adjoining
// surfaces never interpolate through an empty strip of grass.
const key=(x,z)=>floor(x/64)+floor(z/64)*256
// Road paint and dirt never compete at the same point. Signed distances
// for tracks stop at byte 136 (2 m half-width). In the middle of a wide
// paved lane, 137..255 instead hold subpixel coverage of the broken line.
const stripeBase=137
const distance=(p,u,v)=>{
 if(p.pad)return p.r-sqrt(u*u+v*v)
 if(p.bay)return min(p.long-abs(u*p.f+v*p.g),p.r-abs(v*p.f-u*p.g))
 const a=clamp((u*p.f+v*p.g)*p.inv)
 const x=u-a*p.f,z=v-a*p.g
 return p.r-sqrt(x*x+z*z)
}
export class Lanes{
 constructor(world,units){
  this.cells=new Map()
  const add=p=>{
   const endx=p.bay?p.x+p.long:p.x+p.f,endz=p.bay?p.z+p.long:p.z+p.g
   const beginX=p.bay?p.x-p.long:p.x,beginZ=p.bay?p.z-p.long:p.z
   const r=p.r+4.25
   p.left=min(beginX,endx)-r;p.right=max(beginX,endx)+r
   p.top=min(beginZ,endz)-r;p.bottom=max(beginZ,endz)+r
   for(let i=floor(p.left/64);i<=floor(p.right/64);i++)for(let j=floor(p.top/64);j<=floor(p.bottom/64);j++){
    const k=i+j*256
    let bucket=this.cells.get(k)
    if(!bucket)this.cells.set(k,bucket=[])
    bucket.push(p)
   }
  }
  let route=0
  const sections=[]
  for(const road of world.roads){
   if(road.bridge)continue
   const r=road.width*.5,path=road.path
   let station=0
   route++
   for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[a,b]=path[j],f=a-x,g=b-z
    const l=f*f+g*g
    if(l<=.00001)continue
    const len=sqrt(l),p={x,z,r,f,g,inv:1/l,channel:road.width<=4?2:1,len,station,route}
    add(p)
    if(r>=3&&station>=3&&j<path.length-1)sections.push(p)
    station+=len
   }
  }
  for(const p of sections){
   const x=p.x+p.f*.5,z=p.z+p.g*.5
   const crossing=this.cells.get(key(x,z)).some(q=>q.route!==p.route&&distance(q,x-q.x,z-q.z)>-1.38)
   if(!crossing)p.period=p.r>=4?12:9
  }
  for(const v of units){
   const {x,z,yaw}=v.origin
   if(v.stop==='pad')add({x,z,channel:3,pad:true,f:0,g:0,r:7.44})
   if(v.stop==='bus'||v.stop==='stop'){
    const f=sin(yaw),g=-cos(yaw)
    add({x:x+.443*g,z:z-.443*f,f,g,channel:3,r:2.375,long:max(4.35,v.spec.length*.5+2.43),bay:true})
   }
  }
 }
 // Positive outside the pavement. Include verges so that an object can
 // keep its whole footprint clear, even between two terrain survey points.
 clearance(x,z){
  let gap=4.25
  const list=this.cells.get(key(x,z))
  if(list)for(const p of list){
   if(x>p.right||x<p.left||z>p.bottom||z<p.top)continue
   gap=min(gap,-distance(p,x-p.x,z-p.z))
  }
  return gap||0
 }
 road(x,z){
  const list=this.cells.get(key(x,z))
  if(!list)return
  let track=false
  for(const p of list){
   if(x>p.right||x<p.left||z<p.top||z>p.bottom)continue
   if(distance(p,x-p.x,z-p.z)<0)continue
   if(p.channel!==2)return 'asphalt'
   track=true
  }
  if(track)return 'dirt'
 }
 // Draw a metric quarter-metre tile, snapped to the same lattice as the
 // footprint map. The red channel stays available for contact shadows.
 raster(x,z,n,pixels){
  const extent=n/8,ox=x-extent+.125,oz=z-extent+.125,visited=new Set()
  for(let i=floor((x-extent)/64);i<=floor((x+extent)/64);i++)for(let j=floor((z-extent)/64);j<=floor((z+extent)/64);j++){
   const bucket=this.cells.get(i+j*256)
   if(!bucket)continue
   for(const p of bucket){
    if(visited.has(p))continue
    visited.add(p)
    const i0=max(0,floor(4*(p.left-ox))),i1=min(n-1,floor(4*(p.right-ox))+1)
    const j0=max(0,floor(4*(p.top-oz))),j1=min(n-1,floor(4*(p.bottom-oz))+1)
    for(let a=j0;a<=j1;a++){
     const v=oz+a*.25-p.z
     let k=(a*n+i0)*4+p.channel
     for(let b=i0;b<=i1;b++,k+=4){
      const u=ox+b*.25-p.x
      const d=distance(p,u,v)
      const signed=round(92+22*d)
      if(signed<=pixels[k])continue
      pixels[k]=min(255,signed)
      if(p.period&&d>p.r-.59){
       const station=p.station+clamp((u*p.f+v*p.g)*p.inv)*p.len
       const end=abs(station%p.period-p.period*.5)-p.period*.181
       const gap=max(end,p.r-d)
       pixels[k+1]=stripeBase+round((255-stripeBase)*clamp(1.-gap/.482))
      }else if(p.channel===1&&pixels[k+1]>=stripeBase)pixels[k+1]=0
     }
    }
   }
  }
 }
}
