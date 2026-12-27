import {metric,unit,houses,ports,lights} from './plan.js'
import {at,local,orient,rand,pixel,abs,PI,TAU,cos,sin,hypot,floor,min,max} from './math.js'

// Hand-set architectural groups under place names and around industrial symbols.
// Chart positions are pixel centers. Rotation describes the wall containing the entrance.
const landmarks=[
 ['school',518,402,0],['school',523,402,0],['office',511,399,90],['warehouse',519,397,0],
 ['office',187,389,0],['office',191,389,0],['office',183,389,0],['school',187,385,0],
 ['school',766,372,1],['office',773,374,90],['brick',769,369,0],['garage',762,375,0],
 ['barracks',543,777,0],['barracks',537,781,-90],['barracks',549,781,90],
 ['office',568,789,0],['office',564,789,0],['office',560,789,0],
 ['hangar',503,807,0],['hangar',511,807,0],['hangar',519,807,0],['watch',533,808,0],
 ['barracks',578,782,0],['barracks',573,782,0],['barracks',568,782,0],
 ['garage',554,790,0],['watch',539,789,0],
 ['office',770,457,0],['warehouse',765,464,0],['warehouse',770,464,0],['warehouse',776,465,0],
 ['watch',757,466,0],['watch',774,450,0],
 ['factory',887,531,0],['factory',902,540,0],['factory',895,540,0],['factory',887,540,0],
 ['warehouse',902,552,0],['warehouse',895,552,0],['factory',825,525,-27],
 ['warehouse',258,336,0],['warehouse',226,343,0],
 ['hangar',960,18,34],['watch',967,17,34],
 ['flats',541,406,0],['flats',546,406,0],['flats',541,410,0],['flats',546,410,0],
 ['flats',541,414,0],['flats',546,414,0],
 ['office',710,154,22],['watch',721,153,8],['watch',657,779,0],['ruin',705,145,0],
 ['office',461,156,17],['office',673,289,1],
 ['shop',444,495,37],['house',447,493,36],['brick',443,498,36],['brick',449,502,37],
 ['house',440,500,36],['house',445,504,38],
 ['warehouse',348,706,4],['warehouse',355,706,4],
 ['barn',666,558,-20],['house',663,562,1],['barn',651,563,-18],
 ['barracks',417,208,3],['barracks',424,208,2]
]
export function villages(w,build,prop){
 const random=rand(2419),pick=a=>a[floor(random()*a.length)]
 function put(kind,x,z,a,width,depth,h,lift=0){
  const px=metric(x),pz=metric(z),y=w.grid[pixel(px,pz)]+lift
  if(y<1)return
  return prop(kind,px,pz,a,width,depth,h,true,y,true)
 }
 for(let i=0;i<ports.length;i++){
  const [x,z,a]=ports[i],p=orient(x,z,a)
  const ground=5.2
  const place=(kind,u,v,width,d,h,dy)=>prop(kind,...at(p,u,v),a,width,d,h,true,ground+dy,true)
  place('quay',0,65,256,144,2,-1.79)
  for(const j of [-1,1]){
   place('quay',j*85,192,35,126,2,-1.79)
   place('crane',j*85,117,9,9,37,.21)
  }
  for(let j=0;j<6;j++)for(let k=-6;k<=6;k++){
   if(!k||random()<.245)continue
   const levels=1+floor(random()*2.29)
   for(let u=0;u<levels;u++)place('container',k*16,15+j*9,12.16,2.44,2.59,.21+u*2.59)
  }
 }
 for(const [i,[name,x,z,a,paint]] of lights.entries()){
  let y=w.grid[pixel(x,z)]
  if(y<.3)continue
  const light=prop('beacon',x,z,a,10,10,25.56,true,y,true)
  Object.assign(light,{number:i,paint,name})
 }
 for(const [kind,x,z,wid,depth,h,a=0] of [
   ['cooling',885,519,61,61,99],['cooling',900,519,69,69,113],
   ['stack',889,532,7,7,63],['stack',898,528,6,6,66],['stack',820,523,5,5,52],
   ['radio',712,147,7,7,74],['radar',718,150,13,13,22],['radio',655,786,6,6,72],
   ['radio',660,782,6,6,67],['radar',652,794,12,12,18],['radar',554,767,11,11,21],
   ['radar',559,768,11,11,19],['radio',516,789,5,5,49],['radio',513,787,5,5,45],
   ['arrayTower',542,793,48,10,43],['radio',965,23,4,4,28],
   ['tower',426,484,8,9,21],['tower',439,491,8,8,16],['tower',384,400,8,9,15],
   ['tower',148,148,7,7,16],['tower',824,125,7,7,15]
 ])put(kind,x,z,a,wid,depth,h)
 for(const [x,z,k,n,s] of [[897,536,4,2,15],[831,530,2,3,15],[571,774,4,2,18],[591,791,2,3,18],[702,737,2,2,14],[242,341,2,1,12],[962,24,2,1,8]]){
  for(let i=0;i<k;i++)for(let j=0;j<n;j++)put('tank',x+i*s/unit,z+j*s/unit,0,s*.68,s*.68,s*.79)
 }
 // Town membership, source coordinates and elevation are recorded independently.
 const nearest=(x,z)=>{
  let town,score=1.65
  for(let t of w.towns){
   const u=x-t.x,v=z-t.z,p=max(abs(u*t.c+v*t.s)/(t.w+6),abs(v*t.c-u*t.s)/(t.d+6))
   if(p<score){town=t;score=p}
  }
  return town
 }
 function fit(x,z,angle,area,type,origin,reach=5){
  let px=metric(x),pz=metric(z),t=nearest(px,pz),usage=t?.type
  const a=angle*PI/180
  const k=type||(usage==='city'||usage==='hospital'?area>=4?pick(['flats','flats','office','barracks']):pick(['brick','house','shop','garage']):
    usage==='base'||usage==='prison'?area>=5?'barracks':pick(['utility','barracks','garage','watch']):
    usage==='plant'||usage==='port'?area>=6?'warehouse':pick(['utility','wharf','garage']):
    usage==='ruin'||usage==='summit'||usage==='quarry'?pick(['ruin','ruin','brick','cottage']):
    usage==='market'?pick(['house','house','brick','shop','brick','cottage']):
    area>=7?'barn':area===1&&random()<.46?'shed':pick(['cottage','house','cottage','house','brick','garage','cottage','ruin','house']))
  const face=a+(random()<.5?0:PI)
  const tries=type?[k]:[k,k,'house','shed']
  for(let i=0;i<tries.length;i++){
   const rot=face+(i===1?PI*.5:0)
   const count=reach===0?1:9
   for(let j=0;j<count;j++){
    const r=j?reach*(j>4?1:.52):0,ang=j*(TAU/4)+(j>4?.785:0)
    const b=build(tries[i],px+r*cos(ang),pz+r*sin(ang),rot,t?.index??-1)
    if(b){
      b.source=origin;b.chartX=x;b.chartZ=z
      return b
    }
   }
  }
 }
 for(const [kind,x,z,a] of landmarks)fit(x,z,a,8,kind,'landmark',10)
 const crowded=[]
 for(const [x,z,a,area] of [...houses].sort((a,b)=>b[3]-a[3])){
  if(!fit(x,z,a,area,null,'symbol',5.7))crowded.push([x,z,a,area])
 }
 // Local lots beneath text and in tightly merged symbols are estimates.
 for(const [x,z,a,nx,nz,dx,dz,kinds] of [
  [445,499,34,8,6,3,3,'house brick shop house cottage'],[434,492,30,4,5,3.1,3.3,'brick house garage shop'],
  [203,267,20,7,3,4.2,3.5,'flats office brick'],[228,272,24,5,4,4,3,'flats garage shop'],
  [185,354,7,9,5,4.3,3.7,'flats office flats brick'],[215,348,2,6,4,4.5,3.7,'house shop flats'],
  [494,354,-6,9,4,3.6,3.5,'house shop brick cottage'],[664,294,4,10,6,4.5,3.63,'flats office brick shop house'],
  [470,150,18,7,6,3.4,3.3,'house brick shop cottage'],[136,157,12,8,4,3.5,3.4,'house cottage barn'],
  [753,756,26,6,4,3.9,3.5,'wharf garage brick cottage'],[751,586,18,8,3,3.51,3.4,'house shop utility brick'],
  [869,405,-15,7,4,3.25,3.2,'house brick cottage'],[205,744,15,7,6,3.3,3.3,'house cottage shop brick'],
  [387,400,-19,6,4,3.4,3.4,'ruin ruin ruin watch'],[769,458,0,4,3,4.7,3.8,'warehouse barracks'],
  [347,710,-10,6,2,4.1,3.2,'wharf brick garage'],[818,126,-15,4,4,3.9,3.6,'cottage brick garage'],
  [268,477,-5,4,3,3.6,3.3,'cottage barn brick'],[539,780,0,7,5,4.6,3.6,'barracks garage utility'],
  [576,785,0,6,5,4.4,3.3,'office barracks utility'],[700,153,16,4,3,4,4,'ruin cottage watch']
 ]){
  const p=orient(x,z,a*PI/180)
  const types=kinds.split(' ')
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const [u,v]=at(p,(i-(nx-1)/2)*dx,(j-(nz-1)/2)*dz)
   fit(u,v,a,5,pick(types),'inferred',2.35)
  }
 }
 // A one-pixel mark can describe a small outbuilding on a steep bank,
 // an existing landmark, or part of a larger footprint. Keep the large
 // shapes intact and fit a small pitched outbuilding only on unclaimed land.
 for(const [x,z,a] of crowded){
  const u=metric(x),v=metric(z)
  const near=b=>{
   if(abs(b.x-u)+abs(b.z-v)>b.w+b.d+16)return false
   const [i,j]=local(u,v,b)
   return hypot(max(0,abs(i)-b.w*.5),max(0,abs(j)-b.d*.5))<5.96
  }
  if(w.buildings.some(near)||w.props.some(near))continue
  const t=nearest(u,v)
  for(let i=0;i<=24;i++){
   const r=i===0?0:i<=8?2.64:i<=16?4.45:5.7
   const ang=i*PI/4+(i>8&&i<=16?PI/8:0)
   const b=build('hut',u+r*cos(ang),v+r*sin(ang),a*PI/180,t?.index??-1)
   if(b){
    b.source='symbol';b.chartX=x;b.chartZ=z;break
   }
  }
 }
 // Roadside poles, paired utility wires, overgrown lots and landmarks.
 for(const t of w.towns){
  if(['port','base','house','bunker','range','spawn'].includes(t.type))continue
  for(let j=0;j<14;j++){
   const u=(random()-.5)*t.w*2,v=(random()-.5)*t.d*2
   if(prop('waterTower',...at(t,u,v),t.a,4,4,17+random()*4))break
  }
 }
}
