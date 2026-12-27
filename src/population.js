import {at,orient,local,noise,fractal,sin,cos,PI,TAU,rand,clamp,min,max,abs,range,hypot,round,floor,pixel,height,boxPixels} from './math.js'
import {N,STEP,bridges,runway,lights} from './plan.js'
import {fireEscape} from './structures.js'
import {Parcels} from './parcels.js'
import {clearTrees,freeCurbs} from './curb.js'
import {campus} from './campus.js'
import {villages} from './settlements.js'
export const family={
 cottage:[9.6,8.6,1,1.93],house:[10.5,9.6,2,1.82],brick:[11.6,9.3,2,1.69],
 flats:[26,12.4,4,0],shop:[12,9.5,2,0],warehouse:[23,22,1,2.66,6.22],barn:[14,19,1,3.6,4.85],
 hut:[5.58,5.421,1,1.24],shed:[7.1,6.3,1,1.18],garage:[10,7,1,0],office:[21,12.7,3,0],school:[28,14.2,3,1.98],
 factory:[30,19,1,2.91,7.72],utility:[9,7,1,0],barracks:[25,11,2,1.65],hangar:[34,36,1,4.2,7.1],
 watch:[7,7,4,0],wharf:[12,14,1,2.25,4.3],ruin:[10,8,1,0]}
function reserve(mask,o,w,d,pad,fn){
 const r=abs(o.c)*(w*.5+pad)+abs(o.s)*(d*.5+pad)
 const t=abs(o.s)*(w*.5+pad)+abs(o.c)*(d*.5+pad)
 boxPixels(o.x,o.z,r,t,(k,dx,dz)=>{
  if(abs(dx*o.c+dz*o.s)<w*.5+pad&&abs(dz*o.c-dx*o.s)<d*.5+pad)fn(k)
 })
}
export function settle(w,road,level,edges){
 const random=rand(999),pick=a=>a[floor(random()*a.length)],occupied=w.occupied=new Uint8Array(N*N)
 const terrain=(x,z)=>height(w.grid,x,z)
 function build(type,x,z,angle,town=-1,padY=null){
  let [width,depth,floors,rise,fh=3.12]=family[type]
  let a=orient(x,z,angle),y=terrain(x,z)
  if(y<1.04)return
  const wide=width>15
  width+=random()*1.23-.63;depth+=random()*.85-.42
  if(type==='flats')floors=3+floor(random()*3)
  let good=true,low=y,high=y
  const apron=type==='utility'||type==='garage'
  reserve(occupied,a,width,depth,apron?3.51:1.88,k=>{
   if(road[k]>-.32||occupied[k]||w.grid[k]<.05)good=false
   low=min(low,w.grid[k]);high=max(high,w.grid[k])
  })
  if(!good||high-low>(type==='hut'?9.2:town>=0?6:5.05))return
  // The survey grid is wider than a small shed. Check its actual rim
  // against the analytic road ribbon as well as the sampled footprint.
  for(const s of [-1,1]){
   for(let i=0;i<=width;i+=1.51)if(edges.clearance(...at(a,i-width*.5,s*depth*.5))<.481)return
   for(let i=0;i<=depth;i+=1.51)if(edges.clearance(...at(a,s*width*.5,i-depth*.5))<.481)return
  }
  if(padY!==null)y=padY
  if(type==='warehouse'&&w.towns[town]?.type==='port'&&abs(y-w.towns[town].y)<2.7)y=w.towns[town].y
  const building={...a,y:y+.18,w:width,d:depth,kind:type,floors,fh,rise,town,
    seed:floor(random()*100000),door:['garage','hangar','factory','barn','wharf','warehouse'].includes(type)?min(5.5,width*.45):1.28}
  if(type==='hangar')building.door=width*.67
  level(w,x,z,angle,width+9,depth+8,y,town<0?11:5.5,0)
  reserve(occupied,building,width,depth,3.3,k=>{occupied[k]=1;w.masks[k*4+1]=0})
  building.id=w.buildings.length
  w.buildings.push(building)
  return building
 }
 function prop(kind,x,z,a,width,d,h,solid=true,y=terrain(x,z),force=false){
  let k=pixel(x,z)
  if(!force&&(y<1.5||occupied[k]||road[k]>-.95))return
  const p={...orient(x,z,a),y,w:width,d,h,kind,solid,seed:floor(random()*99999)}
  if(solid||kind==='quay')reserve(occupied,p,width,d,1.8,i=>occupied[i]=kind==='hay'?7:2)
  w.props.push(p)
  return p
 }
 for(const [x,z,u,v,,width] of bridges){
  reserve(occupied,orient((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x)),hypot(u-x,v-z)+18,width+8,2,i=>occupied[i]=3)
 }
 reserve(occupied,orient(runway[0],runway[1]),runway[2],runway[3],13,i=>occupied[i]=3)
 for(const [,x,z,a] of lights){
  const y=terrain(x,z);level(w,x,z,a,22,23,y,20)
 }
 villages(w,build,prop)
 campus(w,road)
  for(let r of w.roads){
  if(r.bridge||r.path.length<24)continue
  let first=null
  for(let j=2;j<r.path.length;j+=9){
   let [x,z]=r.path[j],[lx,lz]=r.path[j-2],a=Math.atan2(z-lz,x-lx),o=orient(x,z,a)
   let [px,pz]=at(o,0,r.width*.5+2.53)
   if(r.width>5){
    let pp=prop('pole',px,pz,a,.32,.32,7.73)
    if(pp&&first&&hypot(first.x-pp.x,first.z-pp.z)<60&&abs(first.y-pp.y)<8)first.next=[pp.x,pp.y,pp.z,pp.a]
    first=pp
    if(j===2&&r.path.length>=70)prop('sign',...at(o,0,-r.width*.5-2.8),a+PI*.5,2.7,.17,2.4)
   }
   if(j%5===1&&random()<.4&&r.width>4)prop('lamp',...at(o,0,-r.width*.5-2.1),a,.24,.24,6.25)
  }
 }
  // Adjacent lots can grade the same vertex. Anchor each occupied slab after
 // all roadside outbuildings have been placed, including its interpolation ring.
 for(const b of w.buildings){
  reserve(occupied,b,b.w,b.d,4.4,k=>{w.grid[k]=b.y-.18})
  reserve(occupied,b,b.w,b.d,1.15,k=>{occupied[k]=5})
 }
 for(let [x,z,width,depth,a] of w.fields){
  if(random()>.56)continue
  const o=orient(x,z,a)
  for(let i=0;i<12;i++){
   const [u,v]=at(o,(random()-.5)*width*.86,(random()-.5)*depth*.85)
   if(w.masks[pixel(u,v)*4+2])prop('hay',u,v,a+random()*.44,1.57,1.6,1.51)
  }
 }
 // High pipe runs join adjacent bulk storage vessels without blocking
 // the ground between them. The pipe rack is a collision surface too.
 const tanks=w.props.filter(p=>p.kind==='tank'&&p.w>7)
 for(let i=0;i<tanks.length;i++)for(let j=0;j<i;j++){
  const a=tanks[i],b=tanks[j],dx=b.x-a.x,dz=b.z-a.z
  if(hypot(dx,dz)>20.1||abs(a.y-b.y)>.55)continue
  prop('pipe',(a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(dz,dx),10.72,1.14,.524,true,max(a.y,b.y)+4.609,true)
 }
}
export function* plant(w,roads){
 const random=rand(6355),trees=w.plants,g=w.grid,m=w.masks,occupied=w.occupied
 // Jittered microplots. The mask and additional noise select woodland or scattered pasture.
 for(let j=0;j<1050;j++){
  for(let i=0;i<1050;i++){
   let x=(i+.08+.84*random())*8000/1050-4000,z=(j+.08+.84*random())*8000/1050-4000
   let k=pixel(x,z),h=g[k]
   if(h<2||occupied[k]||roads[k]>-3.18||m[k*4+2]>0)continue
   const density=m[k*4+1]/255,wet=m[k*4]/255
   const slope=hypot(g[k+1]-g[k-1],g[k+N]-g[k-N])/(STEP*2)
   const mass=range(.348,.811,density+noise(x*.018,z*.018)*.129)
   const lush=range(1.88,13,h)*range(.89,.43,slope)
   const chance=(.014+mass*.847+wet*.019)*lush
   const n=random()
   if(n<chance){
    const pine=clamp((h-46)/229+.19*noise(x*.003,z*.003)+.13)
    const species=random()<pine?(random()<.5?2:3):(random()<.54?0:1)
    const size=(6+random()*8+mass*3)*(species>=2?1.28:1)
    trees.push(x,height(g,x,z),z,size,species,random())
   }else if(n<chance+.035*lush){
    trees.push(x,height(g,x,z),z,.89+random()*1.64,4,random())
   }else if(n>.994&&h>=2||slope>.36&&n>.88||h<4&&n>.963){
    const r=.49+random()**2*(slope>.34?5.28:1.8)
    w.props.push({...orient(x,z,random()*TAU),w:r*1.31,h:r*.74,d:r,kind:'rock',bedding:min(3.2,slope),solid:r>.85,y:height(g,x,z)-.18*r,seed:floor(random()*999999)})
   }
  }
  if(j%81===0)yield .82+j/1050*.169
 }
 clearTrees(trees,freeCurbs(w))
 w.trees=new Float32Array(trees);delete w.occupied;delete w.plants
}

// The roof mark gives the long axis but the aerial image cannot identify
// the front. Prefer a door with a clear level approach. Check both directions
// against actual neighbouring walls, once the roads are at their final height.
export function approaches(w,road){
 const g=w.grid,localBlocks=new Parcels(w.buildings,42)
 for(const b of w.buildings){
  if(b.campus)continue
  const neighbors=localBlocks.at(b.x,b.z).filter(a=>a!==b&&abs(a.x-b.x)<42&&abs(a.z-b.z)<42)
  const rear=fireEscape(b)
  const score=face=>{
   let cost=0
   for(const t of [.4,1.5,2.6,4]){
    const [x,z]=at(b,0,(b.d*.5+t)*face)
    const dy=abs(height(g,x,z)-b.y+.18)
    cost+=max(0,dy-.1)*(t<1?14:t<3?2:.1)
    for(const n of neighbors){
     const [u,v]=local(x,z,n)
     if(abs(u)<n.w*.5+.91&&abs(v)<n.d*.5+1.38)cost+=t<3?100:6
    }
   }
   if(rear){
    for(const x0 of [-2.63,-3.57,-4.22]){
     const [x,z]=at(b,x0*face,-(b.d*.5+.881)*face)
     cost+=19*max(0,abs(height(g,x,z)-b.y+.18)-.038)
    }
   }
   return cost
  }
  if(score(1)>score(-1)+.013){b.a+=PI;b.c=-b.c;b.s=-b.s}
  // Level a small threshold without changing the center of a road.
  const pad=(u,v,rad)=>{
   const [x,z]=at(b,u,v)
   boxPixels(x,z,rad,rad,(k,dx,dz)=>{
    if(road[k]<-.38&&g[k]>0&&abs(g[k]-b.y+.18)<3){
     g[k]=b.y-.18;w.occupied[k]=5
    }
   })
  }
  pad(0,b.d*.5+.49,3.88)
  if(rear)pad(-3.51,-b.d*.5-.872,5.02)
 }
 // A nearby shoulder or yard must not project through an enclosed floor.
 for(const b of w.buildings){
  reserve(w.occupied,b,b.w,b.d,2.87,k=>{
   if(road[k]<-.49&&g[k]>b.y-.11){
    g[k]=b.y-.11;w.occupied[k]=5
   }
  })
 }
 // A later slab can change the slope outside its neighbor. Check both
 // alternatives for small doors once more after every cut is complete.
 for(const b of w.buildings)if(!b.campus&&b.floors===1&&!fireEscape(b)&&b.door<2){
  const rise=face=>abs(height(g,...at(b,0,face*(b.d*.5+2.5)))-b.y+.18)
  if(rise(1)>1.922&&rise(-1)<1.35){
   b.a+=PI;b.c=-b.c;b.s=-b.s
  }
 }
}
