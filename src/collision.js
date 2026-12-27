import {height,local,at,orient,clamp,abs,min,max,hypot,sqrt,cos,sin,floor,pixel} from './math.js'
import {siteParts,cupola} from './site-parts.js'
import {shell,posts} from './profiles.js'
import {atCurb,curbColliders} from './vehicles.js'
import {bridges} from './plan.js'
import {structures} from './structures.js'
import {lightCollision} from './beacon.js'
const cell=(x,z)=>floor((x+4096)/24)+floor((z+4096)/24)*512
const EPS=.001
export const R=.315
export class Collision{
 constructor(world){
  this.world=world;this.cells=new Map();this.objects=[];this.queries=0
  this.terrain=(x,z)=>height(world.grid,x,z)
  this.support=null
  for(const [x,z,u,v,y,width] of bridges){
   const b=orient((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x))
   const len=hypot(u-x,v-z)
   this.box(b,0,0,len+.6,width,y-1.2,y,'bridge')
   for(let side of [-1,1])this.box(b,0,(width*.5-.25)*side,len,.46,y,y+1.04,'rail')
   let bays=Math.ceil(len/48)
   const edge=width*.5-.192
   for(let i=1;i<bays;i++){
    const k=len*(i/bays-.5)
    for(const side of [-1,1]){
     this.box(b,k,edge*.675*side,2.62,2.03,-57,y-1.43,'pier')
     this.box(b,k,edge*.677*side,4.26,3.83,-.49,1.75,'footing')
    }
    this.box(b,k,0,3.08,width,-3.401+y,y-.97,'bearings')
   }
   if(len>=450){
    for(const side of [-1,1]){
     this.box(b,0,edge*side,len,.481,y+10.65,y+11.348,'girder')
     for(let i=0;i<=bays*4;i++){
      const k=len*(i/(bays*4)-.5)
      this.box(b,k,edge*side,.475,.457,y,y+11.21,'truss')
      if(side===1&&i<bays*4)this.box(b,k,0,.389,width,y+10.712,y+11.308,'crossbeam')
     }
    }
   }
  }
  for(let b of world.buildings)structures(b,(...args)=>this.box(b,...args))
  for(let p of world.props){
    if(!p.solid)continue
    if(p.kind==='chapel'){
     const center={...p,z:p.z-5}
     for(let j=1;j<cupola.length;j++){
      const [h0,r0]=cupola[j-1],[h1,r1]=cupola[j],n=Math.ceil((h1-h0)/.22)
      for(let i=0;i<n;i++)this.disc(center,r0+(r1-r0)*i/n,p.y+h0+(h1-h0)*i/n,p.y+h0+(h1-h0)*(i+1)/n,'dome')
     }
     this.disc(center,.148,p.y+14.15,p.y+15.63,'antenna')
    }
    if(['chapel','vault','jetty','court','conveyor','range'].includes(p.kind))
     siteParts(p,(x,z,w,d,a,b,id,col,mat,rise)=>this.box(p,x,z,w,d,p.y+a,p.y+b,id,rise))
    else if(p.kind==='sedan'||p.kind==='van'){
     atCurb(p);curbColliders(this,p)
    }else if(p.kind==='transformer'){
     this.box(p,0,0,p.w,p.d,p.y-.19,p.y+.72,'pad')
     this.box(p,0,0,p.w*.75,4.96,p.y+.71,p.y+3.79,'transformer')
     for(let i of [-1,1]){
      this.box(p,0,1.45*i,8,1.16,p.y+3.45,p.y+4.61,'pipe')
      for(let j of [-1,0,1])this.box(p,j*3,1.42*i,.61,.61,p.y+4.2,p.y+6.61,'pole')
     }
    }else if(p.kind==='beacon'||p.kind==='control')lightCollision(this,p)
    else if(p.kind==='cooling'){
     this.disc(p,p.w*.507,p.y-3,p.y+p.h*.086,'cooling')
     for(let i=1;i<shell.length;i++){
      const [v,r]=shell[i-1],[t,s]=shell[i]
      this.disc(p,p.w*max(r,s),p.y+v*p.h,p.y+t*p.h,t===1?'grate':'cooling')
     }
    }else if(p.kind==='tower'){
     this.box(p,0,0,p.w,p.d,p.y-2,p.y+p.h*.71,'tower')
     for(let j=0;j<6;j++)this.box(p,0,0,p.w*(1-j/6),p.d*(1-j/6),p.y+p.h*(.71+.29*j/6),p.y+p.h*(.71+.29*(j+1)/6),'tower')
    }else if(p.kind==='arrayTower'){
     for(const q of posts){
      const x=p.w*q
      for(const i of [-1,1])this.box(p,x,p.d*.38*i,2.75,2.47,p.y-1.23,p.y+1.83,'leg')
      this.box(p,x,0,.82,p.d*.82,p.y,p.y+p.h,'arrayTower')
     }
     for(const f of [.34,.66,1])this.box(p,0,0,p.w,p.d,p.y+f*p.h-.51,p.y+f*p.h+.01,'arrayTower')
     for(const i of [-1,1])this.box(p,0,p.d*.38*i,p.w,.58,p.y+p.h/6,p.y+p.h,'arrayTower')
    }
    else if(p.kind==='tank')this.disc(p,p.w*.514,p.y-.91,p.y+p.h,'tank',.69)
    else if(p.kind==='stack'){
     for(let i=0;i<5;i++)this.disc(p,p.w*(.58-i*.052),p.y+p.h*i/5-.315,p.y+p.h*(i+1)/5+.117)
    }
    else if(p.kind==='rock')this.disc(p,p.d*.536,p.y-p.h*(.42+p.bedding),p.y+p.h*.885,'rock',p.h*.117)
    else if(p.kind==='quay'){
      this.box(p,0,0,p.w,p.d,p.y,p.y+2,'quay')
      for(const i of [-1,1])for(const j of [-1,1]){
       this.box(p,i*(p.w/2-2),j*(p.d/2-2),3,3,p.y-50,p.y+.5,'pier')
       this.box(p,i*(p.w/2-2),j*(p.d/2-2),.583,.583,p.y+2,p.y+2.56,'bollard')
      }
    }else if(p.kind==='crane'){
      for(let i of [-1,1]){
       for(let j of [-1,1])for(let t=0;t<5;t++){
        const v=3.925-t*.377
        this.box(p,i*v,j*v,1.15,1.15,p.y+2.2*t,p.y+2.2*(t+1),'craneLeg')
       }
       this.box(p,i*2.5,.45,.852,1.45,p.y+10,p.y+34,'craneMast')
      }
      this.box(p,0,0,9,9,p.y+9,p.y+11,'crane')
      this.box(p,0,8,5.68,48,p.y+23.495,p.y+24.505,'crane')
      this.box(p,0,8,5.4,48,p.y+26.7,p.y+27.1,'crane')
      this.box(p,0,-14,6.32,4.62,p.y+21.335,p.y+26.665,'craneWeight')
      this.box(p,0,4.1,5.38,5,p.y+21.07,p.y+23.99,'craneCab')
      this.box(p,0,25,2.38,.831,p.y+8.625,p.y+9.375,'pulley')
    }else if(p.kind==='waterTower'){
      const y=p.y+p.h
      for(let i of [-1,1])for(let j of [-1,1]){
       for(let t=0;t<3;t++){
        let xo=p.w*(.477-t*.037)
        this.box(p,i*xo,j*xo,.36,.36,p.y-1+(p.h-3)*t/3,p.y-1+(p.h-3)*(t+1)/3,'leg')
       }
      }
      this.disc(p,p.w*.75,y-4.31,y,'waterTower',.69)
      this.disc(p,p.w*.48,y-6.3,y-4,'funnel')
      this.disc(p,.174,p.y,y-5,'riser')
    }else if(p.kind==='radio'||p.kind==='radar'){
      const y=p.y+p.h
      for(let i=0;i<5;i++)this.disc(p,2.86-i*.558,p.y+p.h*i/5,p.y+p.h*(i+1)/5,p.kind)
      if(p.kind==='radar'){
       this.disc(p,6.63,y-4,y+1.16,'dome')
       this.disc(p,5.68,y+1.16,y+4.125,'dome')
       this.disc(p,3.954,y+4.125,y+5.09,'dome',.82)
      }else{
       this.box(p,0,0,2.5,1.03,y-4,y+1.5,'array')
       this.disc(p,.188,y+1.5,y+4.62,'antenna')
      }
    }else this.box(p,0,0,p.w,p.d,p.y,p.y+p.h,p.kind)
  }
  const t=world.trees
  for(let i=0;i<t.length;i+=6){
   if(t[i+3]<4)continue
   const r=.088+t[i+3]*.0135
   this.add({x:t[i],z:t[i+2],bottom:t[i+1]-1,top:t[i+1]+t[i+3]*.71,kind:'tree',radius:r},r,r)
  }
 }
 // Instrument only while diagnostics are enabled. Queries dispatched by a
 // higher-level movement step are timed once here, never once per collider.
 track(on){
  for(const name of ['surface','push','ceiling','solid']){
   if(!on){delete this[name];continue}
   const fn=Collision.prototype[name]
   this[name]=function(...args){
    let t=performance.now()
    let r=fn.apply(this,args)
    this.duration+=performance.now()-t
    return r
   }
  }
 }
 nearby(x,z,r){
  const objects=new Set()
  for(let p=x-r;p<=x+r+24;p+=24)for(let q=z-r;q<=z+r+24;q+=24){
    const a=this.cells.get(cell(p,q))
    if(a)for(let o of a)objects.add(o)
  }
  return objects
 }
 add(o,ex,ez){
  this.objects.push(o)
  const a=cell(o.x-ex-1,o.z-ez-1),b=cell(o.x+ex+1,o.z+ez+1)
  for(let iz=a>>9;iz<=b>>9;iz++)for(let ix=a&511;ix<=(b&511);ix++){
   const k=iz*512+ix
   let list=this.cells.get(k)
   if(!list){list=[];this.cells.set(k,list)}
   list.push(o)
  }
  return o
 }
 remove(o){
  // Vehicles leave both the spatial index and the debug object list when
  // occupied. Their new parking spot gets a fresh, correctly oriented hull.
  const ex=o.radius||abs(o.c)*o.w+abs(o.s)*o.d
  const ez=o.radius||abs(o.s)*o.w+abs(o.c)*o.d
  const a=cell(o.x-ex-1,o.z-ez-1),b=cell(o.x+ex+1,o.z+ez+1)
  for(let iz=a>>9;iz<=b>>9;iz++)for(let ix=a&511;ix<=(b&511);ix++){
   const key=iz*512+ix,list=this.cells.get(key)
   if(!list)continue
   const i=list.indexOf(o)
   if(i>=0)list.splice(i,1)
   if(!list.length)this.cells.delete(key)
  }
  const i=this.objects.indexOf(o)
  if(i>=0){const last=this.objects.pop();if(i<this.objects.length)this.objects[i]=last}
 }
 at(x,z){return this.cells.get(cell(x,z))}
 disc(p,radius,bottom,top,kind=p.kind,rise=0){
  return this.add({owner:p,x:p.x,z:p.z,radius,bottom,top,kind,rise},radius,radius)
 }
 box(base,u,v,w,d,bottom,top,kind='wall',rise=0){
  const x=base.x+base.c*u-base.s*v,z=base.z+base.s*u+base.c*v
  const o={x,z,c:base.c,s:base.s,w:w*.5,d:d*.5,bottom,top,kind,rise,owner:base}
  return this.add(o,abs(o.c)*o.w+abs(o.s)*o.d,abs(o.s)*o.w+abs(o.c)*o.d)
 }
 // Signed horizontal clearance. The gradient in world space is used for wall sliding.
 distance(o,x,z){
  const dx=x-o.x,dz=z-o.z
  if(o.radius){
   let r=sqrt(dx*dx+dz*dz)
   this.nx=r?dx/r:1;this.nz=r?dz/r:0;this.top=o.rise?o.top+o.rise*max(0,1-r/o.radius):o.top
   return r-o.radius
  }
  const u=dx*o.c+dz*o.s,v=dz*o.c-dx*o.s,au=abs(u),av=abs(v)
  const f=o.rise?min(1,av/o.d):0
  this.top=o.rise?o.top+o.rise*(o.owner.kind==='hangar'?sqrt(1-f*f):1-f):o.top
  const a=au-o.w,b=av-o.d
  let mx=0,mz=0,dist
  if(a>0&&b>0){
   dist=sqrt(a*a+b*b);mx=(u<0?-a:a)/dist;mz=(v<0?-b:b)/dist
  }else if(a>b){mx=u<0?-1:1;dist=a}
  else{mz=v<0?-1:1;dist=b}
  this.nx=mx*o.c-mz*o.s;this.nz=mz*o.c+mx*o.s
  return dist
 }
 surface(x,z,limit=Infinity,r=.0){
  this.queries++
  let ground=this.terrain(x,z),support=null
  const list=this.cells.get(cell(x,z))
  if(list)for(let o of list){
   if(o.kind==='tree'||o.bottom>limit||o.top+o.rise<ground)continue
   if(this.distance(o,x,z)>r)continue
   let h=this.top
   if(h>ground&&h<=limit+EPS){ground=h;support=o}
  }
  this.support=support
  return ground
 }
 landing(x,z,limit=Infinity){return max(0,this.surface(x,z,limit,R*.46))}
 // Sweep the descending body along its velocity before snapping to a surface.
 // Horizontal samples are less than half the radius. Between consecutive
 // samples we check the complete vertical interval, including thin slabs.
 sweepFlight(body,dt){
  let n=Math.max(1,Math.ceil(hypot(body.vx,body.vz)*dt/.122),Math.ceil(abs(body.vy)*dt/.228))
  const step=dt/n
  for(let i=0;i<n;i++){
   const x=body.x,z=body.z,y=body.y
   body.x+=body.vx*step;body.z+=body.vz*step
   this.push(body,y,y+1.72,.017)
   const floor=this.landing(body.x,body.z,y+.021)
   let next=y+body.vy*step
   if(next<=floor){
    // Resolve contact along the last short span on a grade. Keep the
    // resolved horizontal push for a building edge or railing.
    if(!this.support&&floor>0){
      let lo=0,hi=1
      for(let j=0;j<5;j++){
       const mid=(lo+hi)*.5
       const h=this.terrain(x+(body.x-x)*mid,z+(body.z-z)*mid)
       if(y+(next-y)*mid>h)lo=mid
       else hi=mid
      }
      body.x=x+(body.x-x)*hi;body.z=z+(body.z-z)*hi
      body.y=max(0,this.terrain(body.x,body.z))
    }else body.y=floor
    return true
   }
   body.y=next
  }
  return false
 }
 ceiling(x,y,z,r=R){
  this.queries++
  let high=Infinity
  const list=this.cells.get(cell(x,z))
  if(list)for(let o of list){
   if(o.bottom<y+.01||o.bottom>=high||((o.kind==='walk'||o.kind==='entry')&&o.top<y+.406)||((o.kind==='step'||o.kind==='outerStep')&&o.top<y+.52))continue
   if(this.distance(o,x,z)<r-.0001)high=o.bottom
  }
  return high
 }
 push(p,feet,head,step){
  this.queries++
  let hit=false
  for(let j=0;j<4;j++){
   let changed=false
   const list=this.cells.get(cell(p.x,p.z))
   if(!list)break
   for(let o of list){
    if(o.bottom>=head-EPS||o.top+(o.rise||0)<=feet+step+EPS)continue
    let d=this.distance(o,p.x,p.z)
    if(d>=R||this.top<=feet+step+EPS)continue
    const dist=R-d+.0002
    p.x+=this.nx*dist;p.z+=this.nz*dist
    const dot=p.vx*this.nx+p.vz*this.nz
    if(dot<0){p.vx-=dot*this.nx;p.vz-=dot*this.nz}
    changed=hit=true
   }
   if(!changed)break
  }
  return hit
 }
 solid(x,y,z,r=.12){
  this.queries++
  if(y<this.terrain(x,z)+r||y<.15)return true
  const list=this.cells.get(cell(x,z))
  if(list)for(const o of list){
   if(y>o.bottom-r&&this.distance(o,x,z)<r&&y<this.top+r)return true
   // The diagonal timber braces run between the surveyed pier piles.
   // Prevent the chase camera from slipping between them into the truss.
   if(o.kind==='jetty'&&o.owner.kind==='jetty'&&y<o.top&&y>o.top-5.053){
    const u=x-o.x,v=z-o.z
    if(abs(abs(u*o.c+v*o.s)-o.w+.22)<r+.312&&abs(v*o.c-u*o.s)<o.d+r)return true
   }
  }
  return false
 }
 boom(origin,end){
  const len=origin.distanceTo(end),n=Math.ceil(len/.115)
  for(let i=1;i<=n;i++){
   const t=i/n
   if(this.solid(origin.x+(end.x-origin.x)*t,origin.y+(end.y-origin.y)*t,origin.z+(end.z-origin.z)*t,.124))return max(0,(i-1)/n)
  }
  return 1
 }
 groundType(x,y,z){
  const g=this.surface(x,z,y+.1,.2)
  if(this.support)return this.support.kind==='bridge'?'asphalt':'concrete'
  const p=pixel(x,z)*4,m=this.world.masks
  if(m[p+2]===240)return 'asphalt'
  if(this.lanes){
   const road=this.lanes.road(x,z)
   if(road)return road
  }else if(m[p+3]<64)return 'asphalt'
  const k=(Math.round((z+4000)*.128)*1025+Math.round((x+4000)*.128))*4
  if(this.world.cover?.[k+3]>166)return 'concrete'
  if(m[p+3]>192||g<4||m[p+2]>0)return 'dirt'
  return 'grass'
 }
}
