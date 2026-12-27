import {metric,unit,runway} from './plan.js'
import {abs,PI,mix,min,max,sin,cos,at,local,orient,hypot,range,height,noise,boxPixels,pixel,rand} from './math.js'

// Small site plans are interpretations of the named parcels. Use the same
// metric origin, pad dimensions and orientation in rendering and collision.
export const vault={...orient(metric(692),metric(470),PI*.5),w:132,d:14,y:97.42,h:6.23}
export const pit=orient(metric(210),metric(641),-.32)
export function excavate(w){
 const g=w.grid
 boxPixels(pit.x,pit.z,249,219,(k,dx,dz)=>{
  const u=(dx*pit.c+dz*pit.s)/208,v=(dz*pit.c-dx*pit.s)/155
  const r=Math.pow(Math.abs(u)**2.7+Math.abs(v)**2.7,1/2.7)
        +noise(dx*.014,dz*.014)*.033+noise(dx*.032,dz*.032)*.015
  if(r>1.12)return
  let bed=28.7+noise(dx*.032,dz*.027)*.45
  for(const t of [.292,.526,.734,.914])bed+=13*range(t,t+.083,r)
  // One sloping service road breaks the otherwise level benches.
  const ramp=range(21,5,abs(dz-dx*.151-32))*range(-28,18,dx)
  bed=mix(bed,29+max(0,dx)*.258,ramp)
  const cut=range(1.105,.925,r)
  g[k]=mix(g[k],min(g[k],bed),cut)
  w.masks[k*4+1]*=1-cut
  if(cut>.31)w.masks[k*4+2]=0
 })
 const b=vault
 boxPixels(b.x,b.z,34,b.w*.5+62,(k,dx,dz)=>{
  const x=abs(dz),z=abs(dx)
  const gate=range(b.w*.5+58,b.w*.5+7,x)
  const cut=range(34,10.7,z)*gate
  if(!cut)return
  const earth=range(10.7,15.8,z)*range(b.w*.5+8,b.w*.5-6,x)
  g[k]=mix(g[k],b.y-.177+earth*5.2,cut)
  w.masks[k*4+1]*=1-cut
  w.masks[k*4+2]=0
 })
}

// Insert after building placement. None of these local features consumes
// the house generator's random stream.
export function furnish(w,roads){
 const g=w.grid,rng=rand(8383)
 function add(kind,p,width,depth,h,base,solid=true,more={}){
  const item={...p,kind,w:width,d:depth,h,y:base??height(g,p.x,p.z),seed:Math.floor(rng()*43376),solid,...more}
  w.props.push(item)
  const radius=hypot(width,depth)/2+3
  boxPixels(item.x,item.z,radius,radius,(k,dx,dz)=>{
   if(abs(dx*p.c+dz*p.s)<width*.5+1.8&&abs(dz*p.c-dx*p.s)<depth*.5+1.8)w.occupied[k]=2
  })
  return item
 }
 function clear(p,wid,dep){
  for(let u of [-wid*.5,0,wid*.5])for(let v of [-dep*.5,0,dep*.5]){
   const [x,z]=at(p,u,v)
   if(height(roads,x,z)>-.94||height(g,x,z)<1)return false
  }
  for(const t of w.buildings){
   if(abs(t.x-p.x)+abs(t.z-p.z)>t.w+t.d+wid+dep+14)continue
   const [u,v]=local(p.x,p.z,t)
   const c=abs(cos(t.a-p.a)),s=abs(sin(t.a-p.a))
   if(abs(u)<(t.w+wid*c+dep*s)*.5+3.22&&abs(v)<(t.d+wid*s+dep*c)*.5+4.4)return false
  }
  return true
 }
 const site=(x,z,angle=0)=>orient(metric(x),metric(z),angle*PI/180)
 add('vault',vault,vault.w,vault.d,vault.h,vault.y)
 // Keep the end of the main ferry jetty at its mooring and start the
 // timber on the seaward side of the road, with 3.2 m of clear verge.
 for(const [x,z,len,wide] of [[362,708.762,99,12],[380,706.25,105,6],[352,711,82,6],[424,383.6,53,6]]){
  const p=site(x,z)
  const shore=[-.46,0,.46].map(i=>height(g,...at(p,wide*i,-len*.5)))
  add('jetty',p,wide,len,.64,max(...shore)+.14)
 }
 const court=site(520.25,406.81)
 const ground=height(g,court.x,court.z)
 boxPixels(court.x,court.z,29,22,(k,dx,dz)=>{
  const edge=max(abs(dx)-16,abs(dz)-9)
  if(roads[k]<-1)g[k]=mix(g[k],ground,range(12.6,4.01,edge))
 })
 add('court',court,32,18,.075)
 const rangePlot=site(420,219)
 add('range',rangePlot,65,79,4.2)
 for(const [x,z,a] of [[208,645,8],[215,644,-13]]){
  const p=site(x,z,a)
  if(clear(p,22,5))add('conveyor',p,22,5,9.5)
 }
 // Broken perimeter runs frame the gates. Leave the lane, stairs and
 // front doors clear, including where the road turns through a compound.
 function fence(o,width,depth,kind,breaks){
  for(let side=0;side<4;side++){
   const frame=orient(o.x,o.z,o.a+side*PI*.5),d=(side%2?width:depth)*.5
   const len=side%2?depth:width
   const n=Math.ceil(len/7.9),step=len/n
   for(let j=0;j<n;j++){
    const u=(j+.5)*step-len*.5
    if(abs(u)<breaks||(kind==='ancient'&&rng()<.24))continue
    const p=orient(...at(frame,u,d),frame.a)
    if(!clear(p,step,.52))continue
    if(abs(p.x+2495.4)<4&&abs(p.z+866.51)<.5)continue
    const ends=[-1,1].map(i=>height(g,...at(p,i*step*.5,0)))
    if(abs(ends[0]-ends[1])>.98)continue
    add(kind,p,step+.018,kind==='wire'?.19:.52,kind==='wire'?3.22:kind==='ancient'?1.3+rng()*2:1.72,min(...ends)-.28)
   }
  }
 }
 fence(site(770,461),160,142,'wire',7)
 fence(site(768,372),148,88,'pale',8)
 fence(site(517.1,402),105,129,'pale',9)
 fence(site(188,388),118,78,'pale',10)
 fence(site(386,402,-22),143,85,'ancient',8)
 fence(site(894,534),326,360,'wire',13)
 for(const [x,z] of [[884,523],[889,525],[897,525],[901,524],[905,524]]){
  const p=site(x,z)
  if(clear(p,11,7))add('transformer',p,10.9,6.2,6.6)
 }
 // Complete the square beside the bell tower. Keep the nave independent of
 // the tower so it can be entered through the front or the broken transept.
 const tower=w.props.find(p=>p.kind==='tower'&&p.h===21)
 const nave=orient(tower.x,tower.z+16.95,0)
 if(clear(nave,15.4,24.7))add('chapel',nave,15.4,24.7,14.3,tower.y+.15)
 // Two shaded walks leave an open line from the gate to the main entrance.
 for(const f of [-1,1]){
  const x=122+f*12.6,angle=f*PI*.5
  for(const z of [-787.5,-773.5]){
   add('planter',orient(x,z,0),3.12,4,.36)
   add('bench',orient(x-f*2.32,z,angle),2.36,.65,.999)
  }
  add('bin',orient(x-f*2.28,-775.72,angle),.694,.693,1.12)
  add('lamp',orient(x,-780.4,angle),.194,.194,6.56)
  add('bench',orient(court.x+f*8.64,court.z+11,PI),2.72,.66,.999)
  add('lamp',orient(court.x+f*15.12,court.z+11,PI),.211,.211,8.26)
  add('planter',orient(76+f*9,-817,0),3,3,.36)
  add('planter',orient(82+f*13,-746,0),3.2,3.2,.36)
 }
 add('van',orient(94,-836.8,-.09),5.16,2.02,2.29)
 add('bin',orient(96,-781.1,-PI*.5),.69,.69,1.12)
 // Ambulance bays west of the clinic's south entrance.
 for(const x of [-2513,-2524]){
  add('van',orient(x,-875.4,PI*.5),5.19,2.032,2.32,undefined,true,{medical:true})
 }
 for(const [x,z] of [[-2533,-879],[-2509,-917],[-2503,-897],[-2517,-916],[-2490,-871],[-2530,-911]]){
  add('planter',orient(x,z,0),2.74,2.81,.36)
 }
 for(const x of [-2491.7,-2499.37]){
  add('bench',orient(x,-873.49,0),2.19,.66,1)
  add('lamp',orient(x,-867.62,PI),.19,.19,6.43)
 }
 add('bin',orient(-2528,-885,0),1.23,.78,1.18)
}
