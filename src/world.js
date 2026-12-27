import {N,HALF,STEP,CHUNK,SIDE,coast,peaks,bridges,towns,routes,farmRegions,runway,ports} from './plan.js'
import {sin,cos,PI,hypot,sqrt,min,max,abs,exp,floor,round,rand,clamp,mix,range,noise,fractal,pixel,tileKey,height,boxPixels,orient,at} from './math.js'
import {settle,plant,approaches} from './population.js'
import {excavate,furnish} from './sites.js'
import {groundUse} from './ground-use.js'
import {poolCut} from './campus.js'
import {streets} from './streets.js'
import {Lanes} from './lanes.js'
import {bearingByte,hedgerows} from './harvest.js'
import {finishAirport} from './airfield.js'
import {roadShapes} from './road-shapes.js'

// Rasterize the survey outline and sign a two-pass 8-neighbour distance transform.
function distanceField(){
 const n=1025, dx=8000/(n-1), land=new Uint8Array(n*n), d=new Float32Array(n*n).fill(1000)
 for(const loop of coast)for(let j=0;j<n;j++){
  const crossings=[],z=j*dx-HALF
  for(let q=0;q<loop.length;q++){
   let [x0,z0]=loop[q],[x1,z1]=loop[(q+1)%loop.length]
   if((z0<=z)!=(z1<=z))crossings.push(x0+(x1-x0)*(z-z0)/(z1-z0))
  }
  crossings.sort((a,b)=>a-b)
  for(let i=0;i<crossings.length;i+=2){
   const end=Math.ceil((crossings[i+1]+HALF)/dx)
   for(let k=Math.ceil((crossings[i]+HALF)/dx);k<end;k++)land[j*n+k]^=1
  }
 }
 for(let k=n;k<d.length;k++){
   if(land[k]!=land[k-1])d[k]=d[k-1]=.5
   if(land[k]!=land[k-n])d[k]=d[k-n]=.5
 }
 for(let k=n+1;k<d.length;k++)d[k]=min(d[k],d[k-n]+1,d[k-1]+1,d[k-n-1]+1.414,d[k-n+1]+1.414)
 for(let k=d.length-n-2;k>=0;k--)d[k]=min(d[k],d[k+1]+1,d[k+n]+1,d[k+n-1]+1.414,d[k+n+1]+1.414)
 for(let k=0;k<d.length;k++)d[k]*=land[k]?dx:-dx
 return (x,z)=>{
  x=clamp((x+HALF)/dx,0,n-1.001);z=clamp((z+HALF)/dx,0,n-1.001)
  const i=floor(x),j=floor(z),k=i+j*n
  return mix(mix(d[k],d[k+1],x-i),mix(d[k+n],d[k+n+1],x-i),z-j)
 }
}
function baseRow(j,shore,grid,masks){
 const z=j*STEP-HALF
 for(let i=0;i<N;i+=2){
  const k=j*N+i,x=i*STEP-HALF
  const a=fractal(x*.0049+9,z*.0049)
  const coastDist=shore(x,z)+noise(x*.038,z*.038)*2.6
  if(coastDist<0){grid[k]=max(-40,coastDist*.17)+range(5,150,-coastDist)*a*5;continue}
  const b=fractal(x*.006,z*.006+31),u=x+a*89,v=z+b*89
  let peak=0
  for(let t=0;t<hills.length;t++){
   const p=hills[t],xx=u-p.x,zz=v-p.z
   if(abs(xx)>p.r||abs(zz)>p.r)continue
   const tx=(xx*p.c+zz*p.s)/p.w,tz=(zz*p.c-xx*p.s)/p.d
   const w=max(0,1-(tx*tx+tz*tz)*.49)
   peak+=p.h*w*w*w
  }
  const wet=fractal(x*.0012,z*.0012)+.38*b
  const roll=fractal(u*.0021+18,v*.0021)
  const ridge=1-abs(fractal(u*.006,v*.006))
  const plain=38+wet*21+roll*34+noise(u*.006,v*.006)*5
  const cliff=range(.07,.59,noise(x*.0014,z*.0014))*.95
  const falloff=mix(range(-80,498,coastDist),range(-5,95,coastDist),cliff)
  const rock=peak*(.73+ridge*ridge*.29+roll*.17)+range(22,120,peak)*(a*16+b*9)
  const h=max(8,plain+rock)
  grid[k]=mix(min(h,coastDist*.078),h,falloff*range(0,85,coastDist))+(3*a+1.6*b)*range(0,70,coastDist)
  masks[k*4]=clamp(105+wet*133+roll*56,0,255)
  masks[k*4+1]=clamp(89+fractal(x*.0035+19,z*.0035-12)*200+min(peak*.53,65)+wet*38+b*36,0,255)*range(3,19,grid[k])
 }
}
const hills=peaks.map(([x,z,w,d,h,a])=>({...orient(x,z,a),w,d,h,r:max(w,d)*1.5}))
function finishRow(j,grid,masks){
 let z=j*STEP-HALF
 for(let i=0;i<N;i++){
  const k=j*N+i,step=j%2?N:1
  if(!(j%2||i%2))continue
  const h=grid[k]=(grid[k-step]+grid[k+step])*.5
  if(h<0)continue
  masks[k*4]=(masks[(k-step)*4]+masks[(k+step)*4])*.5
  masks[k*4+1]=(masks[(k-step)*4+1]+masks[(k+step)*4+1])*.5
 }
 for(let i=0;i<N;i++){
  const k=j*N+i,x=i*STEP-HALF
  if(grid[k]<0)continue
  const rough=range(55,180,grid[k])
  grid[k]+=noise(x*.063,z*.063)*(.26+rough*2.55)*range(0,5,grid[k])
 }
}
function farms(w){
 const random=rand(812)
 const tint=w.tint=new Uint8Array(1025*1025*4)
 const colors=[[0,0],[177,146],[141,122],[114,93],[107,119],[167,132],[145,139]]
 for(let [x,z,width,depth,a] of farmRegions){
  let o=orient(x,z,a)
  for(let v=-depth/2;v<depth/2;){
   const d=72+random()*198,skew=random()*.35-.175
   for(let u=-width/2-random()*83;u<width/2;){
    const wid=55+random()*217,crop=1+floor(random()*6),extra=random()*12+5
    let [xx,zz]=at(o,u+wid/2,v+d/2)
    u+=wid+extra
    const center=pixel(xx,zz)
    if(w.grid[center]<9||w.grid[center]>83||w.masks[4*center+1]>178||random()<.07)continue
    let r=wid*.72+d*.72
    boxPixels(xx,zz,r,r,(k,dx,dz)=>{
     let t=dz*o.c-dx*o.s,l=dx*o.c+dz*o.s-t*skew
     if(abs(t)>d*.5-2||abs(l)>wid*.5||w.grid[k]<6||w.grid[k]>99)return
     w.masks[k*4+2]=crop*32
     w.masks[k*4+1]*=.018
     // Store colour and row bearing, not categorical indices, in the
     // filtered survey. Aprons and road cuttings are cleared after grading.
     if((k%N)%2===0&&(floor(k/N)%2)===0){
      const p=((floor(k/N)>>1)*1025+((k%N)>>1))*4
      const c=colors[crop],s=.94+.078*Math.sin(xx*11.7+zz*4.3)+.042*Math.cos(zz)
      tint[p]=c[0]*s;tint[p+1]=c[1]*s
      tint[p+2]=bearingByte(a,skew,crop);tint[p+3]=255
     }
    })
    w.fields.push([xx,zz,wid,d,a,skew,crop])
   }
   v+=d+8
  }
 }
}
function level(w,x,z,a,ww,dd,y,margin,mode=0){
 const c=cos(a),s=sin(a),u=ww*.5,v=dd*.5
 boxPixels(x,z,abs(c)*u+abs(s)*v+margin*1.42,abs(c)*v+abs(s)*u+margin*1.42,(k,l,t)=>{
  const width=abs(l*c+t*s)-u,depth=abs(t*c-l*s)-v
  // Rounded margins and a little local variation prevent artificial
  // rectangular rims around the larger graded areas.
  let edge=max(width,depth)
  if(margin>55&&edge>0){
    if(min(width,depth)>0)edge=sqrt(width*width+depth*depth)
    edge*=1+.184*noise(l*.009+37,t*.008-8)*range(5,59,edge)
  }
  const p=1-range(0,margin,edge)
  if(p<=0||w.grid[k]<0&&mode!==240&&mode!==-1)return
  w.grid[k]=mix(w.grid[k],y,p)
  w.masks[k*4+1]*=1-p
  if(p>.45)w.masks[k*4+2]=max(0,mode)
 })
}
// Roads at crossings must use a single continuous elevation. Build two constrained
// envelopes over the union of their shoulders. Pad heights and bridge decks act
// as anchors. The up- and down-sweeps are independent of the route insertion order.
function matchSlopes(w,dist,orig){
 const mask=new Uint8Array(N*N)
 const anchor=(o,a,b)=>boxPixels(o.x,o.z,abs(o.c)*a+abs(o.s)*b,abs(o.c)*b+abs(o.s)*a,(k,dx,dz)=>{
  if(abs(dx*o.c+dz*o.s)<=a&&abs(dz*o.c-dx*o.s)<=b)mask[k]=1
 })
 for(const [x,z,a] of ports)anchor(orient(...at(orient(x,z,a),0,64),a),132,78)
 for(const t of w.towns)if(t.type==='summit')anchor(t,t.w+6,t.d+6)
  anchor(orient(runway[0],runway[1]),runway[2]/2,runway[3]/2)
 for(let [x,z,u,v] of bridges){anchor(orient(x,z),12,12);anchor(orient(u,v),12,12)}
 const size=N*N,up=new Float32Array(size).fill(1e4),down=new Float32Array(size).fill(-1e4)
 const cells=[]
 for(let i=0;i<size;i++)if(dist[i]>-13.7)cells.push(i)
 function sweep(){
  const step=STEP*.207
  for(let pass=0;pass<28;pass++){
   let changed=false
   const delta=pass%2?1:-1
   for(let i=0;i<cells.length;i++){
    let k=cells[delta===1?cells.length-1-i:i],h=k+delta,v=k+delta*N
    let u=min(up[k],min(up[h],up[v])+step,min(up[v+1],up[v-1])+step*1.4142)
    let l=max(down[k],max(down[h],down[v])-step,max(down[v+1],down[v-1])-step*1.4142)
    if(u<up[k]-.0001||l>down[k]+.0001)changed=true
    up[k]=u;down[k]=l
   }
   // A winding pass can span several changes in sweep direction.
   if(!changed&&pass>0)break
  }
 }
 for(let i of cells)up[i]=down[i]=max(3.2,w.grid[i])
 sweep()
 for(let i of cells){
   w.grid[i]=(up[i]+down[i])*.5
   up[i]=mask[i]?max(3.2,orig[i]):1e4
   down[i]=mask[i]?max(3.2,orig[i]):-1e4
 }
 sweep()
 for(let i of cells)w.grid[i]=clamp(w.grid[i],down[i],up[i])
 // Half-width averaging takes the hard edge off grade changes.
 for(let pass=0;pass<3;pass++){
  for(let i of cells)up[i]=mask[i]?w.grid[i]:(w.grid[i]*4+w.grid[i+1]+w.grid[i-1]+w.grid[i+N]+w.grid[i-N])*.125
  for(let i of cells)w.grid[i]=up[i]
 }
 for(let i of cells)w.grid[i]=mix(orig[i],w.grid[i],range(-13.65,-5.2,dist[i]))
 // Project the finished shoulder elevations into the hillside using a
 // second, much steeper envelope. A 70 m road cut needs a wider transition
 // than a shallow farm track. Narrow fixed shoulders can leave deep slits.
 up.fill(1e4);down.fill(-1e4)
 for(let k of cells)if(dist[k]>=-5.3)up[k]=down[k]=w.grid[k]
 const limit=N*N-N-1
 for(let sign of [-1,1]){
  const first=sign<0?N+1:limit-1,last=sign<0?limit:N
  for(let k=first;k!==last;k-=sign){
   if(orig[k]<-.05||dist[k]>=-5.3)continue
   const a=k+sign,b=k+sign*N
   const rate=dist[k]<-13?(.74+.17*w.masks[k*4+1]/255):.53
   const dr=rate*STEP,dd=dr*1.4142
   up[k]=min(up[k],min(up[a],up[b])+dr,min(up[b+1],up[b-1])+dd)
   down[k]=max(down[k],max(down[a],down[b])-dr,max(down[b+1],down[b-1])-dd)
  }
 }
 const cut=[]
 for(let k=N+1;k<limit;k++){
  if(dist[k]>=-5.3||orig[k]<.04)continue
  let y=w.grid[k]
  if(y<up[k]-9&&y>down[k]+9&&dist[k]<-14)continue
  // Fade borrowed relief through the last few metres of the cut.
  let edge=min(up[k]-y,y-down[k])
  const delta=(1-range(0,9,edge))*1.82*range(-5.3,-13.2,dist[k])
  let q=clamp(y,down[k]+delta,up[k]-delta)
  if(up[k]-down[k]<delta*2)q=(up[k]+down[k])*.5
  w.grid[k]=max(.03,q)
  cut.push(k)
 }
 // Feather the junction with the original hillside while preserving the
 // road surface. The unmodified grid already carries all terrain noise.
 for(let pass=0;pass<5;pass++){
   for(let k of cut)up[k]=(w.grid[k]*3+w.grid[k+1]+w.grid[k-1]+w.grid[k+N]+w.grid[k-N])/7
   for(let k of cut)w.grid[k]=mix(w.grid[k],up[k],range(-5.3,-12,dist[k])*.82)
 }
 // Erode isolated spikes and soften the foot of steep, sea-facing bluffs.
 // Both sweeps preserve beaches, causeways, and finished approach grades.
 const cliff=STEP*1.14,corner=cliff*1.4142,g=w.grid
 cut.length=0
 for(let sign of [-1,1]){
  const first=sign<0?N+1:limit-1,last=sign<0?limit:N
  for(let k=first;k!==last;k-=sign){
   if(g[k]<2||dist[k]>=-5.3||mask[k])continue
   const a=k+sign,b=k+sign*N
   const v=min(min(g[a],g[b])+cliff,min(g[b+1],g[b-1])+corner)
   if(v<g[k]){g[k]=v;cut.push(k)}
  }
 }
 for(let k of cut)up[k]=(g[k]*3+g[k+1]+g[k-1]+g[k+N]+g[k-N])/7
 for(let k of cut)g[k]=up[k]
}
// Reconcile the edge of a flat foundation with steep relief. Trim isolated
// cliffs in a sparse queue, preserving all occupied slabs, the waterline and
// the driveline. The four-neighbour bound limits both terrain triangles.
function embankments(w,road){
 const g=w.grid,threshold=STEP*1.42,limit=g.length-N-1
 let list=[]
 for(let k=N+1;k<limit;k++){
  if(abs(g[k]-g[k+1])>threshold||abs(g[k]-g[k+N])>threshold)list.push(k)
 }
 const active=new Set()
 const fixed=k=>w.occupied[k]===5||road[k]>=-.35||abs(g[k])<.52
 for(let n=0;list.length&&n<18;n++){
  active.clear()
  for(const k of list){
   if(k<=N||k>=limit)continue
   for(const i of [k+1,k-1,k-N,k+N]){
    const diff=g[k]-g[i],excess=abs(diff)-threshold
    if(excess<.006)continue
    const a=fixed(k),b=fixed(i)
    if(a&&b)continue
    const amount=(diff>0?1:-1)*(excess+.012)*(a||b?1:.5)
    if(!a){g[k]=g[k]<0?min(-.04,g[k]-amount):max(.04,g[k]-amount);active.add(k)}
    if(!b){g[i]=g[i]<0?min(-.04,g[i]+amount):max(.04,g[i]+amount);active.add(i)}
   }
  }
  list=Array.from(active)
 }
}
function grade(w){
 const paths=roadShapes(routes)
 // Settlement pads leave the waterline intact, including harbors and river bends.
 for(const town of w.towns){
  const {x,z,a,w:wx,d:dz,type}=town
  const shore=['coast','port','spawn'].includes(type)
  let y=shore?5.2:clamp(height(w.grid,x,z),5,320)
  for(const [p,q,u,v,deck] of bridges)for(const [tx,tz] of [[p,q],[u,v]]){
   const l=(tx-x)*town.c+(tz-z)*town.s,t=(tz-z)*town.c-(tx-x)*town.s
   const reach=hypot(max(0,abs(l)-wx-23),max(0,abs(t)-dz-23))
   y=min(y,deck+reach*.142)
  }
  town.y=y
  if(type!=='quarry'&&type!=='bunker')level(w,x,z,a,wx*2+8,dz*2+8,y,shore?82:145)
 }
 for(const [x,z,a] of ports){
  const pos=orient(x,z,a)
  level(w,...at(pos,0,-24),a,295,79,5.2,51)
  boxPixels(x,z,243,243,(k,dx,dz)=>{
   const u=abs(dx*pos.c+dz*pos.s),v=dz*pos.c-dx*pos.s
   const q=range(179,134,u)*range(-26,-14,v)*range(189,143,v)
   if(w.grid[k]>5.2)w.grid[k]=mix(w.grid[k],5.2,q)
  })
 }
 // Grade both ends of rotated bridges. Only the approach pads may lift the shore.
 for(const [x,z,u,v,y,width] of bridges){
  const dx=u-x,dz=v-z,len=hypot(dx,dz),c=dx/len,s=dz/len
  boxPixels(x+dx*.5,z+dz*.5,abs(dx)*.5+110,abs(dz)*.5+110,(k,l,t)=>{
   const side=abs(t*c-l*s),edge=len*.5-abs(l*c+t*s)
   const h=y-4.2*range(0,45,edge)
   const f=range(-80,0,edge)*range(88,12,side)
   w.grid[k]=mix(w.grid[k],min(w.grid[k],h),f)
   if(side<width+6&&edge>-4)w.masks[k*4+1]=0
  })
  for(const [px,pz] of [[x,z],[u,v]])level(w,px,pz,0,29,29,y,34,-1)
 }
 const [x,z,width,depth]=runway
 let air=w.towns.find(t=>t.type==='base')
 // Keep the radio compounds on their own graded bench, even where
 // a neighboring settlement or mountain approach overlaps its apron.
 for(const t of w.towns)if(t.type==='summit')level(w,t.x,t.z,t.a,t.w*2+22,t.d*2+22,t.y,90)
 level(w,x,z,0,width+42,depth+72,air.y,73)
 level(w,x,z,0,width,depth,air.y,4,240)
  // Smooth the longitudinal height profile before cutting the road corridor.
 const roadMask=new Float32Array(N*N).fill(-40)
 const orig=w.grid.slice()
 for(const road of paths){
  const {width,path}=road,rad=width*.5
  const profile=path.map(([x,z])=>max(3.2,height(orig,x,z)))
  let y=profile.map((a,i)=>{
   let s=0,n=0
   for(let j=max(0,i-13);j<=min(i+13,profile.length-1);j++){
    const weight=14-abs(i-j);n+=weight;s+=weight*profile[j]
   }
   return mix(a,s/n,range(0,9,min(i,profile.length-1-i)))
  })
  for(let j=1;j<path.length;j++){
   let [a,b]=path[j-1],[x,z]=path[j],dx=x-a,dz=z-b,dd=max(.001,dx*dx+dz*dz),reach=rad+20
   boxPixels(x,z,reach,reach,(k,u,v)=>{
    let q=clamp(-(dx*u+dz*v)/dd)
    let xx=u+q*dx,zz=v+q*dz
    let dist=rad-sqrt(xx*xx+zz*zz)
    if(dist< -14||dist<roadMask[k])return
    roadMask[k]=dist
    w.grid[k]=mix(orig[k],mix(y[j],y[j-1],q),range(-14,-2,dist))
    // A continuous edge distance encoded on opposite sides of neutral for gravel and asphalt.
    let s=clamp(round(64+dist*5),0,123)
    w.masks[k*4+3]=width<=4?128+s:128-s
    if(dist>=-2)w.masks[k*4+1]=0
   })
  }
  w.roads.push(road)
 }
 matchSlopes(w,roadMask,orig)
 for(let [x,z,u,v,y,width] of bridges){
  w.roads.push({width,path:[[x,z],[u,v]],bridge:true})
 }
 return roadMask
}
export function* survey(){
 const w={grid:new Float32Array(N*N),masks:new Uint8Array(N*N*4),roads:[],fields:[],buildings:[],trees:[],props:[],
  towns:towns.map(([name,x,z,w,d,a,type],index)=>{
    let block=type==='base'||type==='plant'?63:type==='city'?48:type==='summit'?42:52
    return {...orient(x,z,a),name,nx:Math.ceil(w/block),nz:Math.ceil(d/block),type,index,block,w,d}
  })}
 const shore=distanceField()
 for(let i=3;i<w.masks.length;i+=4)w.masks[i]=128
 for(let j=0;j<N;j+=2){baseRow(j,shore,w.grid,w.masks);if(j%16===0)yield j*.51/N}
 for(let pass=0;pass<2;pass++)for(let j=pass;j<N;j+=2){
  finishRow(j,w.grid,w.masks);if((j-pass)%88===0)yield .51+pass*.045+j*.045/N
 }
 farms(w);excavate(w);yield .65
 const roadMask=grade(w);yield .73
 const roadway=w.grid.slice()
 const edges=new Lanes(w,[])
 settle(w,roadMask,level,edges);yield .75
 // A sloping house pad can meet an arterial. Keep its shoulder blend off the travel lane.
 for(let k=0;k<roadMask.length;k++)if(roadMask[k]>-3.5)w.grid[k]=mix(w.grid[k],roadway[k],range(-3.5,-.1,roadMask[k]))
 for(const t of w.towns)if(t.type==='summit')level(w,t.x,t.z,t.a,t.w*2+12,t.d*2+12,t.y,6)
 approaches(w,roadMask);yield .77
 embankments(w,roadMask)
 // Keep the final shoulder of the approach below the port deck, even
 // after neighboring foundations and their outer slopes have settled.
 for(const [x,z,a] of ports){
  const p=orient(x,z,a)
  boxPixels(x,z,197,197,(k,dx,dz)=>{
   if(abs(dx*p.c+dz*p.s)<132&&abs(dz*p.c-dx*p.s-65)<76)w.grid[k]=min(w.grid[k],5.225)
  })
 }
 furnish(w,roadMask);yield .782
 streets(w,roadMask,edges);yield .809
 groundUse(w);poolCut(w)
 // Keep static footprints for the streaming grass pass.
 for(let j=0;j<=1024;j++)for(let i=0;i<=1024;i++){
   const k=(j*2*N+i*2)*4,offset=(j*1025+i)*4
   if(!w.masks[k+2]||w.masks[k+2]===240)w.tint.fill(0,offset,offset+4)
 }
 w.clear=new Uint8Array(Math.ceil(N*N/8))
 // Hay has a finer footprint in the contact pass. Keep wheat at its edges.
 for(let i=0;i<w.occupied.length;i++)if(w.occupied[i]&&w.occupied[i]!==7)w.clear[i>>3]|=1<<(i&7)
 yield .82
 hedgerows(w,roadMask)
 yield* plant(w,roadMask)
 finishAirport(w)
 return w
}
export function buildWorld(){
 let gen=survey(),r;do{r=gen.next()}while(!r.done);return r.value
}
