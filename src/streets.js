import {gardens} from './gardens.js'
import {Parcels} from './parcels.js'
import {at,local,orient,boxPixels,height,pixel,sin,cos,PI,rand,abs,hypot,floor,min,max} from './math.js'

// Furnish the graded lots after allocating buildings. Gate and path positions
// derive from the same face as the actual door in the collision mesh.
export function streets(w,roads,verge){
 const accents=rand(17389),random=rand(18941),plants=w.plants=[],grid=w.grid
 for(const town of w.towns){
  const {index,type}=town
  if(type==='summit')continue
  const city=type==='city',market=type==='market'
  const built=city||market||type==='port'||type==='base'||type==='plant'
  const near=p=>abs(p.x-town.x)<town.w+town.d+64&&abs(p.z-town.z)<town.w+town.d+64
  const homes=w.buildings.filter(near)
  const nearby=new Parcels(homes,82)
  const busy=new Parcels(w.props.filter(p=>p.solid&&near(p)&&!p.flat))
  function add(o,kind,u,v,wid,dep,h,options={}){
   const [x,z]=at(o,u,v)
   const y=height(grid,x,z)
   if(y<1.5)return
   // Long sections may not float above a slope or intrude into a junction.
   if(options.flat||options.level){
    for(const a of [-.5,0,.5])for(const b of [-.5,.5]){
     const [tx,tz]=at(o,u+a*wid,v+b*dep)
     if(abs(height(grid,tx,tz)-y)>(options.level||h+.036)||height(roads,tx,tz)>.28)return
    }
   }
   const obj={...orient(x,z,o.a),kind,w:wid,d:dep,h,seed:floor(random()*69691),y,solid:true,town:index,...options}
   if(!options.flat){
    const r=hypot(wid,dep)*.5
    if(height(roads,x,z)>-1.04||roads[pixel(x,z)]>.32)return
    if(wid>1.8&&[-.5,.5].some(q=>roads[pixel(...at(o,u+q*wid,v))]>-.12))return
    for(const b of nearby.at(x,z)){
     if(abs(b.x-x)>28+r||abs(b.z-z)>28+r)continue
     const [l,t]=local(x,z,b)
     const ca=abs(cos(o.a-b.a)),sa=abs(sin(o.a-b.a)),rx=.5*(ca*wid+sa*dep),rz=.5*(sa*wid+ca*dep)
     if(abs(l)<b.w*.5+.86+rx&&abs(t)<b.d*.5+rz+1.56)return
     if(abs(l)<b.door*.5+rx+.94&&abs(t)<b.d*.5+rz+10.7&&(t>0||b.door>2))return
    }
    for(const b of busy.at(x,z)){
     if(abs(b.x-x)>b.w+b.d+r+1.55||abs(b.z-z)>b.w+b.d+r+1.55)continue
     const [l,t]=local(x,z,b)
     if(abs(l)<b.w*.5+1.01+r&&abs(t)<b.d*.5+1.01+r)return
    }
    // Seat the four tires on sloping verges. Keep the chassis level.
    if(kind==='sedan'||kind==='van'){
     for(const a of [-1,1])for(const b of [-1,1]){
      const ground=height(grid,...at(obj,a*(wid*.5-.798),b*(dep*.5-.079)))
      obj.y=min(obj.y,ground-.016)
     }
    }
    busy.add(obj)
   }
   if(kind==='sapling')plants.push(x,y,z,h,random()<.7?1:0,random())
   else w.props.push(obj)
   boxPixels(x,z,wid+dep+3,wid+dep+3,(k,dx,dz)=>{
    if(abs(dx*o.c+dz*o.s)<wid*.5+1.17&&abs(dz*o.c-dx*o.s)<dep*.5+1.17)w.occupied[k]=1
   })
   return obj
  }
  // Build kerbs alongside the sampled road tangents. Independent segments
  // stop where the shoulder becomes a junction, steep embankment or empty land.
  let signs=0
  for(const road of w.roads){
   if(road.bridge)continue
   const {path,width}=road
   for(let i=0;i<path.length-1;i+=2){
    const [a,b]=path[i],[u,v]=path[min(i+2,path.length-1)]
    const x=(a+u)/2,z=(b+v)/2
    if(abs(x-town.x)+abs(z-town.z)>1.6*(town.w+town.d)+44)continue
    const [dx,dz]=local(x,z,town)
    const extent=max(abs(dx)/(town.w+5),abs(dz)/(town.d+5))
    if(extent>1.16)continue
    const angle=Math.atan2(v-b,u-a)
    const dist=hypot(u-a,v-b)
    if(dist<1.2)continue
    if(extent>.941&&width>5&&signs<4){
     const out=(x-town.x)*(u-a)+(z-town.z)*(v-b)>0
     const o=orient(x,z,angle+(out?0:PI))
     if(add(orient(...at(o,0,-width/2-3.47),o.a-PI/2),'townSign',0,0,2.89,.184,2.465))signs++
    }
    if(extent>1)continue
    let nearest=1e6
    for(const t of nearby.at(x,z)){
     const d=(t.x-x)**2+(t.z-z)**2
     if(d<nearest)nearest=d
    }
    if(nearest>79**2)continue
    for(const side of [0,PI]){
     const o=orient(x,z,angle+side)
     // The front of the local section faces the traffic lane.
     const edge=-width/2
     const walk=city||market?1.93:1.58
     const hard=built&&width>4&&nearest<53**2
     if(hard)add(o,'walk',0,edge-walk/2-.19,dist+.11,walk,.135,{flat:true})
     if(hard&&(i+(side?4:0))%10===0){
      add(o,'lamp',0,edge-1.67,.195,.195,6.87)
      const n=random()
      if(n<.17)add(o,'bin',3.6,edge-2.85,1.264,.847,1.236)
      else if(n<.36)add(o,'bench',3.6,edge-2.77,1.888,.68,.996)
      else if(n<.5)add(o,'streetSign',3.6,edge-2.61,.21,.21,2.96)
     }
     if((type==='plant'||type==='port'||type==='base')&&random()<.166){
      for(const t of [-1.94,1.94])add(o,'barrier',t,edge-2.44,3.32,.646,.895)
     }
     if(built&&accents()<.126&&nearest<38**2){
      const van=type==='port'||type==='base'||type==='plant'||accents()<.27
      const angle=o.a+(accents()-.5)*.163+(accents()<.5?0:PI)
      const bay=orient(...at(o,0,edge-(hard?3.89:2.24)),angle)
      add(bay,van?'van':'sedan',0,0,van?5.19:4.34,van?2.032:1.856,van?2.32:1.51,{level:.145})
     }
     if(random()<.26)add(o,'sapling',1.2,edge-3.91,.57,.56,4.71+random()*4.9)
    }
   }
  }
  for(const b of homes){
   if(b.town!==index||b.kind==='ruin')continue
   const width=b.door>2?min(9.8,b.door+1.94):1.76+random()*.37
   const front=b.d*.5
   let depth=1.31
   for(;depth<11;depth+=.64){
    const [x,z]=at(b,0,front+depth)
    if(height(roads,x,z)>-(built?2.2:.28)||abs(height(grid,x,z)-b.y+.18)>.109)break
   }
   depth-=.67
   if(depth>10)depth=b.door>2?4.78:2.25
   if(depth>1.2)add(b,'entry',0,front+depth*.5,width,depth,.073,{flat:true})
   if(b.campus)continue
   if(b.door<2&&random()<(built?.49:.72)){
    const gap=min(5.4,max(3.13,depth))
    const length=b.w*.5-1.82
    for(const s of [-1,1])if(length>1.3)add(b,'yard',s*(length*.5+1.77),front+gap,length,.238,.684+random()*.445)
   }
   if(b.door>2&&accents()<.68){
    for(const side of [-1,1])if(add(b,'freight',side*(b.w*.5+2.68),0,2.29,2.4,1.58,{level:.11}))break
   }else if(accents()<.53&&b.door<2){
    const side=accents()<.5?1:-1
    const o=orient(...at(b,side*(b.w*.5+4.3),0),b.a+PI*.5)
    for(const part of [-1,1])add(o,'fence',part*4.42,0,7.43,.162,1.12,{level:.43})
   }
   if(random()<.34&&b.w>10)add(b,'cabinet',b.w/2+1.69,0,1.22,.62,1.437)
   if(random()<.57)add(b,'sapling',-b.w/2-2,-b.d*.39,1.19,1.19,1.22+random()*1.335)
  }
 }
 // Sampling a long oblique approach can produce a string of duplicate
 // town limits. Keep one gateway per approach without reseeding property lots.
 const placed=[],removed=new Set()
 w.props=w.props.filter(p=>{
  if(p.kind==='hay')return verge.clearance(p.x,p.z)>1.491
  if(p.kind==='pole'&&verge.clearance(p.x,p.z)<.526){
   removed.add(p.x+','+p.z)
   return false
  }
  if(p.kind==='sign'||p.kind==='barrier'){
   for(const u of [-.5,0,.5])if(verge.clearance(...at(p,p.w*u,0))<p.d*.5+.17)return false
  }
  if(p.kind!=='townSign')return true
  if(placed.some(q=>q.town===p.town&&hypot(q.x-p.x,q.z-p.z)<118))return false
  placed.push(p);return true
 })
 for(const p of w.props)if(p.kind==='pole'&&p.next&&removed.has(p.next[0]+','+p.next[2]))delete p.next
 for(const p of w.props)if(p.kind==='planter'){
  plants.push(p.x,p.y+.23,p.z,6.9+(p.seed%18)*.14,p.seed%2,(p.seed%151)/151)
 }
 w.shrubs=gardens(w,verge)
}
