import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {N,HALF,STEP,SIZE,SIDE,CHUNK,bridges,route,uv,metres,gridName,ports,origin,spacing,metric,atlas,houses} from '../src/plan.js'
import {destination} from '../src/travel.js'
import {height,tileKey,pixel,at,local,orient,rand,wrap,clamp} from '../src/math.js'
import {buildWorld} from '../src/world.js'
import {indices,patch,overview,vertexCount} from '../src/mesh.js'
import {Collision,R} from '../src/collision.js'
import {CameraBoom} from '../src/camera.js'
import {Simulation,DT,travel,bearing} from '../src/sim.js'
import {Streaming} from '../src/stream.js'
import {uploadSuffix} from '../src/upload.js'
import {balcony,fireEscape} from '../src/structures.js'
import {Regulator} from '../src/monitor.js'

const w=buildWorld(),c=new Collision(w),PI=Math.PI
const near=(a,b,err=.001,msg='')=>assert.ok(Math.abs(a-b)<err,msg+' '+a+' vs '+b)
const fresh=()=>new Simulation(c)
function set(s,x,z,y,yaw=0,state='ON_FOOT'){
 Object.assign(s,{x,y,z,face:yaw,yaw,heading:yaw,pitch:-.15,airtime:10,vx:0,vy:0,vz:0,state,grounded:state==='ON_FOOT',open:state==='PARACHUTING'?1:0})
 s.measure();s.save()
 return s
}
function spawn(x,z,yaw=0,y=c.landing(x,z)){return set(fresh(),x,z,y,yaw)}
function tick(s,secs,controls={}){
 for(let i=0,n=Math.round(secs*60);i<n;i++)s.tick(controls)
 return s
}
function until(s,predicate,controls={},seconds=130){
 for(let i=0;i<seconds*60;i++){
  if(predicate(s))return s
  s.tick(controls)
 }
 assert.fail('State did not converge at '+[s.state,s.x,s.y,s.z])
}
const walk={forward:1},run={forward:1,sprint:true},brake={forward:-1}
test('physical extents, distance conversion, 1 km reference grid and metric triangulation',()=>{
 assert.equal(SIZE,8000);assert.equal(HALF*2,8000)
 assert.equal((N-1)*STEP,8000);assert.equal(SIDE*CHUNK,8000);assert.equal(w.grid.length,N*N)
 assert.equal(gridName(-4000,-4000),'A1');assert.equal(gridName(4000,4000),'H8');assert.equal(gridName(0,0),'E5')
 assert.equal(tileKey(4000,4000),1023);assert.equal(tileKey(-4000,-4000),0)
 assert.equal(pixel(4000,4000),w.grid.length-1)
 let random=rand(574)
 for(let i=0;i<400;i++){
  let x=random()*8000-4000,z=random()*8000-4000
  near(metres(uv(x)),x);near(metres(uv(z)),z)
  let id=tileKey(x,z),v=patch(w.grid,id,64).arr
  let a=(x+4000-(id%32)*250)/STEP,b=(z+4000-(id>>5)*250)/STEP,k=(Math.floor(a)+65*Math.floor(b))*6+1
  let dx=a%1,dz=b%1
  let y=dx+dz<1?(1-dx-dz)*v[k]+dx*v[k+6]+dz*v[k+390]:(dx+dz-1)*v[k+396]+(1-dx)*v[k+390]+(1-dz)*v[k+6]
  near(c.terrain(x,z),y)
 }
 near(Math.hypot(metres(.625)-metres(.25),metres(.5)-metres(0)),5000)
})
test('reference pixel centers, chart symbols and landmarks share one metric survey',()=>{
 assert.equal(origin,503);assert.equal(spacing,127)
 for(let n=-4;n<=4;n++){
  near(metric(origin+spacing*n),n*1000)
  near(atlas(n*1000),origin+spacing*n)
 }
 for(const [x,y] of [[445,496],[662,295],[187,389],[542,793],[961,21],[710,151],[518,402],[899,521]])assert.ok(c.terrain(metric(x),metric(y))>0,'dry reference '+[x,y])
 for(const [x,y] of [[381,740],[946,105],[182,868],[820,720],[645,907],[321,325],[592,275]])assert.ok(c.terrain(metric(x),metric(y))<0,'water reference '+[x,y])
 const sites=w.buildings.filter(b=>b.source==='symbol')
 assert.ok(sites.length>houses.length*.91)
 for(const b of sites)assert.ok(Math.hypot(metric(b.chartX)-b.x,metric(b.chartZ)-b.z)<5.701)
 for(const [kind,n] of [['cooling',2],['tower',5],['arrayTower',1],['quay',6]]){
  const features=w.props.filter(p=>p.kind===kind)
  assert.equal(features.length,n)
  for(const p of features){
   const spot=destination(c,p.x,p.z)
   assert.ok(spot&&Number.isFinite(spot.y)&&spot.offset<36,kind)
  }
 }
})
test('repeatable terrain and placement, dry roads and no stair-step discontinuities at merged junctions',()=>{
 const b=buildWorld()
 assert.ok(Buffer.from(w.grid.buffer).equals(Buffer.from(b.grid.buffer)))
 assert.ok(Buffer.from(w.masks.buffer).equals(Buffer.from(b.masks.buffer)))
 assert.ok(Buffer.from(w.trees.buffer).equals(Buffer.from(b.trees.buffer)))
 assert.deepEqual(b.buildings,w.buildings)
 for(const r of w.roads)if(!r.bridge){
  let prev
  for(const [x,z] of r.path){
   const y=c.terrain(x,z)
   assert.ok(y>1)
   if(prev)assert.ok(Math.abs(y-prev.y)<.35*Math.hypot(x-prev.x,z-prev.z)+.01,'road grade '+[x,z])
   prev={x,y,z}
  }
 }
})
test('all tile boundaries coincide with survey and adjacent levels, including matching normals and skirts',()=>{
 const preview=overview(w.grid)
 for(const s of [8,16,32,64]){
  let order=indices(s)
  assert.ok(order.every(i=>i<vertexCount(s)))
  for(let id=0;id<1024;id+=s===8?1:7){
   const a=patch(w.grid,id,s)
   assert.ok(a.high<=preview.bounds[id*2+1]&&a.low>=preview.bounds[id*2])
   for(let j=0;j<=s;j++){
    for(let index of [j,j*(s+1),s*(s+1)+j,j*(s+1)+s]){
     const [x,y,z]=a.arr.subarray(index*6,index*6+3)
     near(c.terrain(x,z),y)
    }
   }
   if(id%32!==31){
    const r=Math.max(8,s/2),b=patch(w.grid,id+1,r).arr
    for(let j=0;j<=r;j++){
     const p=((s+1)*j*s/r+s)*6,q=j*(r+1)*6
     for(let i=0;i<6;i++)assert.equal(a.arr[p+i],b[q+i])
    }
   }
  }
 }
})
test('aircraft route, early and late exits, forced exit and one transition per phase',()=>{
 for(const when of [.0,travel*.53,travel-.15,travel+1]){
  let s=fresh(),events=[]
  s.event=ev=>events.push(ev)
  tick(s,when)
  if(when<travel){
   near(s.y,1500);near(s.speed,90);near(Math.hypot(s.x-route.a[0],s.z-route.a[1]),s.flightTime*90)
   assert.ok(s.cabin);s.action()
  }else assert.equal(s.state,'FREEFALL')
  until(s,s=>s.onFoot)
  assert.deepEqual(events.slice(0,4),['EXITING_AIRPLANE','FREEFALL','PARACHUTE_OPENING','PARACHUTING'])
  assert.ok(s.landingPower>0&&s.landingPower<9.5)
  assert.ok(s.agl<.01);assert.equal(s.open,0)
  tick(s,1)
  assert.ok(['SWIMMING','ON_FOOT'].includes(s.state))
 }
})
test('neutral drag, vertical braking, steep dive, lateral steering, freelook, manual opening and control response',()=>{
 let s=fresh()
 s.action();tick(s,11,brake)
 assert.ok(s.speed<.03);assert.ok(s.vy> -48.1&&s.vy< -46)
 tick(s,5,walk)
 assert.ok(s.speed>21.5&&s.speed<=22.01)
 s.tick({alt:true,forward:1});let anchor=s.anchor;s.look(PI,.25)
 tick(s,.5,{alt:true,forward:1});near(s.fx,Math.sin(anchor))
 tick(s,1,walk);near(wrap(s.yaw-anchor),0,.004)
 s.action();tick(s,.62,{right:-1})
 assert.equal(s.state,'PARACHUTE_OPENING');let before=s.heading,progress=s.open,fall=s.vy
 s.action();assert.equal(s.open,progress)
 tick(s,1,{right:1})
 assert.ok(s.vy>fall+12&&s.vy< -5);assert.ok(Math.abs(wrap(s.heading-before))>.1)
 tick(s,1.5,{right:1})
 assert.equal(s.state,'PARACHUTING');assert.ok(s.bank<-.32&&s.vy>-8.5)
 const course=s.heading;s.look(1.3,.22)
 tick(s,2,walk);assert.ok(s.speed>16);assert.ok(Math.abs(wrap(course-s.heading))<.4)
 tick(s,2,brake);assert.ok(s.speed<1.8&&s.vy> -4.5)
 s=fresh();s.action();tick(s,16,{right:1,sprint:true})
 assert.ok(s.vy< -68&&s.vy> -70.1)
 assert.ok(s.vx*Math.cos(s.yaw)+s.vz*Math.sin(s.yaw)>12)
 until(s,s=>s.chute,run)
 assert.ok(s.agl>=235&&s.agl<=330)
 until(s,s=>s.onFoot,brake)
 assert.ok(s.landingPower<6)
})
test('waypoint steering, early F buffering, automatic opening and continuous touchdown',()=>{
 const s=fresh()
 s.action();s.action();tick(s,3)
 assert.equal(s.state,'PARACHUTING')
 s.waypoint=[s.x+183,s.z+177]
 const distance=()=>Math.hypot(s.waypoint[0]-s.x,s.waypoint[1]-s.z)
 const start=distance()
 for(let i=0;i<900;i++){
  const angle=Math.atan2(s.waypoint[0]-s.x,s.z-s.waypoint[1])
  s.tick({right:clamp(wrap(angle-s.heading)*2,-1,1),forward:1})
 }
 assert.ok(distance()<start*.24)
 s.reset();s.action();until(s,s=>s.chute)
 assert.ok(s.agl>245&&s.agl<251)
 let touched=false
 for(let i=0;i<60*90&&s.state!=='ON_FOOT';i++){
  s.tick({})
  if(s.state==='LANDING')touched=true
 }
 assert.ok(touched&&s.grounded)
})
const landingSites={
 grass:[-1450,0],crops:[-1440,0],hill:[-190,0],road:[-1310,0],bridge:[metric(679),metric(682.2)],
 beach:[360,710],water:[-3300,2750],intersection:[-1250,0],
 roof:at(w.buildings.find(b=>b.kind==='flats'),0,1.5),
 pitched:at(w.buildings.find(b=>b.kind==='house'),0,1.1)
}
for(const [kind,[x,z]] of Object.entries(landingSites))test('landing on '+kind+' allows continued movement',()=>{
 const g=c.landing(x,z),support=c.support?.kind
 if(kind==='bridge'){assert.equal(support,'bridge');near(g,11)}
 if(kind==='roof')assert.equal(support,'floor')
 if(kind==='pitched')assert.equal(support,'roof')
 if(kind==='hill')assert.ok(Math.hypot(c.terrain(x+1,z)-c.terrain(x,z),c.terrain(x,z+1)-c.terrain(x,z))>.5)
 if(kind==='beach')assert.ok(g>0&&g<2)
 if(kind==='water')near(g,0)
 if(kind==='road')assert.equal(c.groundType(x,g,z),'asphalt')
 if(kind==='crops')assert.ok(w.masks[pixel(x,z)*4+2]>0)
 if(kind==='intersection'){assert.ok(x%CHUNK===0&&z%CHUNK===0)}
 let s=set(fresh(),x,z+.34,g+2.9,0,'PARACHUTING')
 s.vy=-4.35
 until(s,s=>s.onFoot,brake,5)
 if(kind==='water')assert.equal(s.state,'SWIMMING')
 else {
  assert.equal(s.state,'LANDING')
  near(s.y,c.landing(s.x,s.z),.05)
  assert.ok(s.flare>.94)
 }
 tick(s,.64)
 const ox=s.x,oz=s.z
 tick(s,.54,walk)
 assert.ok(Math.hypot(ox-s.x,oz-s.z)>.38,'could not move on '+kind)
 assert.ok(s.swimMode||s.grounded||s.vy<0)
})
test('swim to land and back through shallows with no repeated transition',()=>{
 let s=spawn(1730,890),events=[]
 s.event=e=>{if(e==='SWIMMING'||e==='ON_FOOT')events.push(e)}
 s.setSwimming()
 tick(s,2,walk);assert.ok(s.swimMode);near(s.speed,2,.01)
 until(s,s=>s.state==='ON_FOOT',walk,21)
 tick(s,2,walk);assert.ok(s.y>0)
 until(s,s=>s.swimMode,brake,18)
 assert.deepEqual(events,['SWIMMING','ON_FOOT','SWIMMING'])
})
test('walk into every building and climb each flight of stairs from bottom landing to top',()=>{
 let doors=0,flights=0
 for(const b of w.buildings){
  const [x,z]=at(b,0,b.d/2+2.5),s=spawn(x,z,b.a,c.terrain(x,z))
  tick(s,1.5,walk)
  const [u,v]=local(s.x,s.z,b)
  assert.ok(v<b.d/2-.9,'door at '+b.id);near(s.y,b.y,.02,'floor at '+b.id)
  doors++
  if(b.floors<2)continue
  let levels=b.floors-Number(b.rise>0)
  for(let i=0;i<levels;i++){
   const t=spawn(...at(b,-Math.min(3.05,b.w/2-.58),-b.d/2+1.27),b.a+PI/2,b.y+i*b.fh)
   tick(t,3.05,{forward:1,walk:true})
   near(t.y,b.y+(i+1)*b.fh,.02,'stairs '+b.id+', level '+i)
   flights++
  }
 }
 console.log('Tested entrances',doors,'and stair flights',flights)
})
test('run the length of every bridge and across multiple chunk seams without falling below deck',()=>{
 for(const [x,z,u,v,y] of bridges){
  const s=spawn(x,z,Math.atan2(u-x,z-v),y),tiles=new Set()
  const d=Math.hypot(x-u,z-v)
  for(let i=0;i<Math.ceil(60*(d+5)/6.5);i++){
   s.tick(run)
   assert.ok(s.grounded&&s.state==='ON_FOOT'&&s.y>=y-.36)
   tiles.add(tileKey(s.x,s.z))
  }
  assert.ok(tiles.size>=1+Number(tileKey(x,z)!==tileKey(u,v)));assert.ok(Math.hypot(s.x-x,s.z-z)>d+3)
 }
})
test('walk, sprint, strafe, jump, crouch, low ceiling, wall sliding and solid barriers',()=>{
 let s=spawn(metric(679),metric(675),0,11)
 tick(s,1,{forward:1,walk:true});near(s.speed,2.2)
 tick(s,.9,walk);near(s.speed,4.8)
 tick(s,.9,run);near(s.speed,6.5)
 tick(s,.33,{...run,right:1});assert.ok(s.speed<=6.501)
 s.duck();tick(s,1,run);near(s.speed,1.7)
 s.jump();s.tick({});assert.ok(s.grounded)
 s.duck();tick(s,.5);s.jump();s.tick({})
 assert.ok(s.vy>5&&!s.grounded)
 let peak=s.y
 for(let i=0;i<60;i++){s.jump();s.tick({});peak=Math.max(peak,s.y);if(s.grounded)break}
 assert.ok(s.grounded&&peak>11.88&&peak<12.16)
 const b=w.buildings.find(b=>b.kind==='house')
 s=spawn(...at(b,b.w/2+1,1),b.a-PI*.25,b.y-.18)
 tick(s,.8,walk)
 let [u,v]=local(s.x,s.z,b)
 assert.ok(u>=b.w*.5+R-.002&&v<-.85)
 const lo=spawn(...at(b,-.12,-b.d/2+1.27),b.a,b.y)
 lo.crouch=true;lo.wantCrouch=false;lo.tick({})
 assert.ok(lo.crouch)
})
test('camera boom shortens next to walls and returns out in the open, first-person eye and pitch remain finite',()=>{
 const cam=new T.PerspectiveCamera(),boom=new CameraBoom(cam,c),b=w.buildings.find(b=>b.kind==='house')
 const s=spawn(...at(b,2.3,b.d/2+.68),b.a+PI,b.y-.18)
 const update=()=>boom.update(s,s.x,s.y,s.z,DT)
 update();assert.ok(boom.boom<.28)
 s.look(PI,0);for(let i=0;i<120;i++)update()
 assert.ok(boom.boom>.99)
 s.first=true;for(let i=0;i<17;i++)update()
 assert.ok(boom.hideBody);near(cam.position.y,s.y+1.65)
 for(let j=0;j<50;j++){
  s.look(j,Math.cos(j)*3);s.first=!s.first;update()
  assert.ok(cam.position.toArray().every(Number.isFinite));assert.ok(Math.abs(s.pitch)<PI/2)
 }
})
test('stream pools preserve complete coverage and reject stale jobs, including main-thread fallback',()=>{
 const scene=new T.Scene(),mat=new T.ShaderMaterial()
 const st=new Streaming(scene,mat,{...w,coarse:overview(w.grid)},null)
 for (const s of [8,16,32,64]){
  for(const page of st.pools[s].pages)page.mesh.onBeforeRender()
  assert.equal(mat.uniforms.lodLevel.value,s)
 }
 const cam=new T.PerspectiveCamera(67,1.78,.03,18000)
 const s=spawn(-40,420)
 const check=()=>{
  const slots=new Set()
  for(let a of st.chunks){
   const key=a.s+':'+a.slot
   assert.ok(!slots.has(key))
   slots.add(key)
   const p=st.pools[a.s],off=p.stride*a.slot
   near(p.array[off],a.x-125)
   near(p.array[off+2],a.z-125)
  }
  for(let [q,p] of Object.entries(st.pools))assert.equal(p.array.length/p.stride,+q===8?1024:st.chunks.filter(a=>a.s===+q).length+p.free.length)
 }
 function visit(x,z){
   set(s,x,z,c.landing(x,z));cam.position.set(s.x,s.y+2,s.z)
   st.update(cam,s,2,720)
 }
 visit(-40,420)
 let a=st.chunks[tileKey(-40,420)]
 st.install({id:a.id,s:16,...patch(w.grid,a.id,16)})
 assert.equal(st.stale,1)
 for(let j=0;j<144;j++){
  let t=j/143
  visit(-3999+7998*t,-3999+7998*t)
  if(j%11===0)check()
 }
 for(let i=0;i<150;i++)visit(-40,420)
 check();assert.equal(a.s,64)
 const pool=st.pools[a.s]
 assert.deepEqual(pool.array.slice(a.slot*pool.stride,(a.slot+1)*pool.stride),patch(w.grid,a.id,a.s).arr)
 st.dispose();mat.dispose();assert.equal(scene.children.length,0)
})
test('adaptive quality reacts to sustained pressure, observes cooldown and respects manual selection',()=>{
 let changes=[]
 const quality=new Regulator(q=>changes.push(q))
 for(let i=0;i<200;i++)quality.sample(34)
 assert.equal(quality.level,1)
 for(let i=0;i<1300;i++)quality.sample(16.66)
 assert.equal(quality.level,2)
 quality.set(3)
 for(let i=0;i<600;i++)quality.sample(60)
 assert.equal(quality.level,3);assert.deepEqual(changes,[1,2,3])
})
test('balcony thresholds and exterior staircases can be crossed in both directions',()=>{
 let balconyCount=0,escapes=0
 for(const b of w.buildings){
  if(balcony(b)){
   for(let level=1;level<b.floors;level++){
    let y=b.y+b.fh*level
    let s=spawn(...at(b,b.w*.5-2.46,b.d*.5-1.82),b.a+PI,y)
    tick(s,1.54,walk)
    let [u,v]=local(s.x,s.z,b)
    assert.ok(v>b.d*.5+.35&&v<b.d*.5+.86,'balcony railing '+[b.id,u,v,b.w,b.d])
    near(s.y,y)
    s.yaw=b.a
    tick(s,.681,walk)
    assert.ok(local(s.x,s.z,b)[1]<b.d*.5-.82)
    near(s.y,y)
    balconyCount++
   }
  }
  if(fireEscape(b)){
   let s=spawn(...at(b,-3.47,-b.d*.5-.872),b.a+PI/2,b.y-.18)
   tick(s,3.019,{forward:1,walk:true})
   near(s.y,b.y+b.fh,.014,'outer ascent '+b.id)
   s.yaw=b.a-PI/2
   tick(s,3.31,{forward:1,walk:true})
   near(s.y,b.y-.18,.203,'outer descent '+b.id)
   escapes++
  }
 }
 console.log('Verified balconies',balconyCount,'exterior flights',escapes)
})
test('turn, crouch, jump and clear an interior door then leave the building again',()=>{
 const b=w.buildings.find(b=>b.kind==='house')
 const s=spawn(...at(b,0,b.d*.5+3.54),b.a)
 tick(s,1.11,walk)
 s.duck();tick(s,.8,walk);assert.ok(s.crouch)
 s.duck();tick(s,.2);s.jump()
 let peak=s.y
 for(let i=0;i<90;i++){
  s.tick({})
  peak=Math.max(s.y,peak)
  assert.ok(s.y+1.79<b.y+b.fh-.18)
 }
 assert.ok(peak>b.y+.93)
 s.look(PI,0);tick(s,1.69,walk)
 assert.ok(local(s.x,s.z,b)[1]>b.d/2+1.24)
})
test('low frame cadence with fixed substeps gives identical flight and walking physics',()=>{
 function simulate(hz){
  let s=fresh();s.action()
  let total=0,steps=0
  for(let i=0;i<hz*68;i++){
   total+=1/hz
   let n=0
   while(total+1e-12>=DT&&n++<12){
    s.tick(steps<420?run:steps>=3600?walk:{})
    total-=DT;steps++
   }
  }
  return [s.x,s.y,s.z,s.state,s.vx,s.vz,s.time,steps]
 }
 const reference=simulate(60)
 for(let n of [10,12,24,30,50,75,90,120,144])assert.deepEqual(simulate(n),reference)
})
test('map hides rendering without dropping unapplied terrain or tree buffer edits',()=>{
 for(let attr of [new T.BufferAttribute(new Uint32Array(200),1),new T.InstancedInterleavedBuffer(new Float32Array(200),6)]){
  uploadSuffix(attr,20,136)
  uploadSuffix(attr,68,165)
  uploadSuffix(attr,48,92)
  assert.deepEqual(attr.updateRanges,[{start:20,count:145}])
  attr.clearUpdateRanges()
  uploadSuffix(attr,5,16)
  assert.deepEqual(attr.updateRanges,[{start:5,count:11}])
 }
})
test('a water landing releases the canopy while the body settles through the surface',()=>{
 const s=set(fresh(),-3400,3180,.02,0,'PARACHUTING')
 s.vy=-2.5;s.tick({})
 assert.ok(s.swimMode&&s.releasing)
 near(s.y,0)
 for(let i=0;i<38;i++){
  let y=s.y;s.tick(walk)
  assert.ok(Math.abs(y-s.y)<.24)
 }
 assert.ok(!s.releasing&&s.swimMode&&s.y< -1.17&&s.y> -1.38)
})

test('approach sweep catches thin decks, high beams and side impacts at speed',()=>{
 const mock=Object.create(Collision.prototype)
 Object.assign(mock,{terrain:()=>1,cells:new Map(),objects:[],queries:0})
 const span=orient(0,0,.215)
 mock.box(span,0,0,21,8,7.965,8,'deck')
 mock.box(span,0,0,.25,8,12.95,13,'beam')
 mock.box(span,5,0,.04,7,8,13,'wall')
 const fall=(x,z,y)=>({x,y,z,vx:0,vy:-63,vz:0})
 const high=fall(0,0,13.51)
 assert.equal(mock.sweepFlight(high,DT),true)
 near(high.y,13)
 assert.equal(mock.support.kind,'beam')
 const low=fall(0,0,8.257)
 assert.equal(mock.sweepFlight(low,DT),true)
 near(low.y,8);assert.equal(mock.support.kind,'deck')
 const side=fall(...at(span,4.43,0),9)
 side.vx=48*span.c;side.vz=48*span.s;side.vy=-8
 assert.equal(mock.sweepFlight(side,DT),false)
 const [u]=local(side.x,side.z,span)
 assert.ok(u<5-R)
 near(side.vx,0);near(side.vz,0)
})
test('all mountain pads remain level, all road links join the same network, and slopes stay bounded',()=>{
 let peak=0
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
   const k=j*N+i,h=w.grid[k],u=w.grid[k+1],v=w.grid[k+N],f=w.grid[k+1+N]
   peak=Math.max(peak,(h-u)**2+(h-v)**2,(f-u)**2+(f-v)**2)
 }
 assert.ok(Math.sqrt(peak)/STEP<2.3,'steepest triangle '+Math.sqrt(peak)/STEP)
 for(const t of w.towns)if(t.type==='summit'){
  for(let x=-t.w;x<=t.w;x+=4)for(let z=-t.d;z<=t.d;z+=4)near(c.terrain(...at(t,x,z)),t.y,.015,t.name)
 }
 const group=w.roads.map((r,i)=>i)
 for(const [i,r] of w.roads.entries())for(const [x,z] of [r.path[0],r.path.at(-1)]){
  for(const [j,t] of w.roads.entries()){
   if(group[i]===group[j])continue
   // A sampled junction need not have exactly coincident vertices.
   if(t.path.some(([u,v],k)=>{
    if(!k)return false
    const [a,b]=t.path[k-1],dx=u-a,dz=v-b
    const q=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))
    return Math.hypot(x-a-dx*q,z-b-dz*q)<(r.width+t.width)*.5+.1
   })){
    const old=group[j]
    for(let k=0;k<group.length;k++)if(group[k]===old)group[k]=group[i]
   }
  }
 }
 assert.equal(new Set(group).size,1)
})
test('lossless index packing covers seams and signed wraparound',async()=>{
 const {packWords,unpackWords}=await import('../src/packing.js')
 const r=rand(9821)
 for(let stride of [1,2]){
  const words=Uint16Array.from({length:8100},(_,i)=>i%11===0?65535:i%7===0?0:Math.floor(r()*65536))
  const bytes=packWords(words,stride)
  assert.deepEqual(unpackWords(bytes,stride,words.length),words)
  assert.throws(()=>unpackWords(bytes.slice(1),stride,words.length))
 }
})

test('enter the control tower and all four coastal lights, ascend each spiral, walk onto the gallery, return outside',()=>{
 const stations=w.props.filter(o=>o.kind==='beacon')
 assert.equal(stations.length,4)
 const airport=w.props.find(o=>o.kind==='control')
 assert.ok(airport)
 for(const station of [...stations,airport]){
  const s=spawn(...at(station,0,6.1),station.a)
  function to(u,v,frames=60){
   const [x,z]=at(station,u,v)
   for(let j=0;j<frames;j++){
    if(Math.hypot(s.x-x,s.z-z)<.127)return
    s.yaw=Math.atan2(x-s.x,s.z-z)
    s.tick({forward:1,walk:true})
   }
   assert.fail(station.name+' failed to reach '+[u,v])
  }
  to(0,2.42,202)
  function stair(i){const angle=i*PI/28;to(2.42*Math.sin(angle),2.42*Math.cos(angle))}
  for(let i=1;i<=230;i++)stair(i)
  near(s.y,station.y+20.32,.01)
  to(4.17*Math.sin(.672),4.17*Math.cos(.672),127)
  near(s.y,station.y+20.32,.01)
  to(2.42*Math.sin(.672),2.42*Math.cos(.672),120)
  for(let i=229;i>=0;i--)stair(i)
  to(0,7,245)
  near(s.y,c.terrain(s.x,s.z),.01)
  assert.equal(s.state,'ON_FOOT')
 }
})

test('16-bit terrain pages preserve every index at capacity and after a changing selection',()=>{
 const scene=new T.Scene(),mat=new T.ShaderMaterial()
 const st=new Streaming(scene,mat,{...w,coarse:overview(w.grid)},null)
 let bytes=0,totalPages=0
 for(const pool of Object.values(st.pools)){
  const slots=pool.array.length/pool.stride
  totalPages+=pool.pages.length
  for(const [step,first] of [[1,0],[2,1],[3,2],[1,0]]){
   for(let i=first;i<slots;i+=step)pool.select(i)
   pool.submit()
   let submitted=0
   for(let p of pool.pages){
    if(!p.mesh.visible)continue
    assert.ok(p.buffer.array instanceof Uint16Array)
    assert.equal(p.data.array.buffer,pool.array.buffer)
    assert.equal(p.data.array.byteOffset,pool.array.byteOffset+4*p.first*pool.stride)
    const cap=p.data.array.length/6
    assert.ok(cap<=65535)
    for(let n=0;n<p.last;n++){
     const local=p.prev[n]
     assert.equal(local+p.first,first+submitted*step)
     submitted++
     const b=n*pool.order.length
     for(let k=0;k<pool.order.length;k++){
      const q=p.buffer.array[b+k]
      if(q>=cap||q!==pool.order[k]+local*p.n)assert.fail('Invalid page index '+q)
     }
    }
    assert.equal(p.geom.drawRange.count,p.last*pool.order.length)
   }
   assert.equal(submitted,Math.ceil((slots-first)/step))
  }
  pool.submit()
  for(const p of pool.pages){
   assert.equal(p.mesh.visible,false)
   bytes+=p.buffer.array.byteLength
  }
 }
 assert.ok(totalPages<=9)
 console.log('Pages',totalPages,'MiB saved over Uint32',bytes/1048576)
 st.dispose();mat.dispose();assert.equal(scene.children.length,0)
})

test('port roads reach level aprons, clear the freight lanes and lead to all four pier ends',()=>{
 for(const [x,z,a] of ports){
  const port=orient(x,z,a)
  const quay=w.props.find(p=>p.kind==='quay'&&Math.hypot(p.x-x,p.z-z)<67)
  const deck=quay.y+2
  for(let u=-126;u<=126;u+=3)for(let v=-7;v<138;v+=2)
   assert.ok(c.terrain(...at(port,u,v))<deck,'terrain protrudes through quay')
  for(let side of [-1,1]){
   const s=spawn(...at(port,0,-20),a+PI)
   const move=(u,v)=>{
    const [tx,tz]=at(port,u,v)
    const d=()=>Math.hypot(s.x-tx,s.z-tz)
    let count=150+Math.ceil(d()*60/6)
    while(count-->0&&d()>.18){
     s.yaw=Math.atan2(tx-s.x,s.z-tz)
     s.tick(run)
     assert.equal(s.state,'ON_FOOT')
    }
    assert.ok(d()<=.18,'port '+[x,z]+' blocked at '+local(s.x,s.z,port))
   }
   const pier=85*side
   move(0,85);near(s.y,deck,.015)
   move(pier,85)
   move(pier,249);near(s.y,deck,.015)
   move(pier,85);move(0,85);move(0,-19)
   near(s.y,c.terrain(...at(port,0,-19)),.1)
  }
 }
})

test('walk through both Shelter portals and under the trusses, cross the court and reach each jetty tip',()=>{
 const trace=(p,u0,v0,u1,v1,base,height)=>{
  const [x,z]=at(p,u0,v0),[a,b]=at(p,u1,v1)
  const s=spawn(x,z,Math.atan2(a-x,z-b),base??c.terrain(x,z))
  const dist=()=>Math.hypot(s.x-a,s.z-b)
  let left=Math.ceil(60*(dist()/5.75+1))
  while(dist()>.18&&left-->0){
   s.tick(run)
   assert.equal(s.state,'ON_FOOT',p.kind+' '+[s.x,s.y,s.z])
  }
  assert.ok(dist()<.2,p.kind+' stopped at '+local(s.x,s.z,p))
  if(height!=null)near(s.y,height,.068,p.kind+' floor')
  return s
 }
 const tunnel=w.props.find(p=>p.kind==='vault'),end=tunnel.w*.5+4
 for(const t of [-1,1])trace(tunnel,-t*end,0,t*end,0)
 near(c.ceiling(tunnel.x,tunnel.y,tunnel.z),tunnel.y+3.8,.72)
 near(c.landing(tunnel.x,tunnel.z),tunnel.y+tunnel.h)
 const pitch=w.props.find(p=>p.kind==='court')
 for(const t of [-1,1])trace(pitch,t*19,2,-t*14,2,null,pitch.y+pitch.h)
 const piers=w.props.filter(p=>p.kind==='jetty')
 assert.equal(piers.length,4)
 for(const p of piers){
  const end=p.d*.5
  trace(p,0,-end-3.21,0,end-.93,null,p.y)
  trace(p,0,end-.93,0,-end-3.01,p.y)
 }
})

test('landing beside a rock on a steep hillside preserves capsule clearance during the slope slide',()=>{
 // Preserve the original outcrop independently of later changes in scatter.
 const c=new Collision({...w,buildings:[],props:[],trees:new Float32Array()})
 c.disc({x:684.7572613659358,z:-2799.423554302752,kind:'rock'},2.7568549061663132,80.531236228053,89.50193311825991,'rock',.445314361522163)
 const s=set(new Simulation(c),688.3675110999378,-2802.9833610836918,90.52007328588003,3.5555191140311893,'PARACHUTING')
 Object.assign(s,{pitch:-.19,airtime:50,vx:-5.186828765768056,vy:-7.387684673722833,vz:11.806832370554169})
 s.measure();s.save()
 for(let n=0;n<180&&!s.onFoot;n++)s.tick({right:1})
 assert.equal(s.state,'LANDING')
 let contacts=0
 for(let n=0;n<60;n++){
  s.tick({})
  for(const o of c.nearby(s.x,s.z,.8)){
   if(o.kind!=='rock'||o.top<s.y+.05)continue
   const gap=c.distance(o,s.x,s.z)
   if(gap<.5)contacts++
   assert.ok(gap>=R-.0001,'pushed back into the rock on frame '+n)
  }
 }
 assert.ok(contacts>0)
 assert.ok(s.grounded)
})

test('School has a through route in each sports hall and usable steps in and out of the empty pool',()=>{
 for(const room of ['pool','gym']){
  const b=w.buildings.find(b=>b.campus===room)
  for(const side of [-1,1]){
   const s=spawn(...at(b,0,side*(b.d*.5+3.4)),b.a+(side<0?PI:0))
   const z=t=>local(t.x,t.z,b)[1]*side
   until(s,t=>z(t)<.12,walk,6)
   near(s.y,b.y-(room==='pool'?1.36:0),.025)
   until(s,t=>z(t)<-b.d*.5-3.1,walk,6)
   near(s.y,c.landing(s.x,s.z),.04)
  }
 }
})
test('The pool walk climbs onto the diving board and drops into the basin',()=>{
 const b=w.buildings.find(b=>b.campus==='pool')
 const s=spawn(...at(b,-9.28,6.38),b.a,b.y)
 until(s,t=>local(t.x,t.z,b)[1]<1.13,{forward:1,walk:true},5)
 tick(s,.29);near(s.y,b.y+1.70,.019)
 s.yaw=PI/2
 until(s,t=>local(t.x,t.z,b)[0]>-2.79,walk,4)
 tick(s,.72)
 near(s.y,b.y-1.36,.026)
})
test('School and Hospital corridors connect to furnished rooms on every storey',()=>{
 const blocks=w.buildings.filter(b=>['hall','class'].includes(b.campus)||b.clinic)
 assert.equal(blocks.length,7)
 for(const b of blocks){
  for(let n=0;n<b.floors;n++)for(const dir of [-1,1]){
   const z=b.clinic?1.44:b.d/2-3.15,y=b.y+n*b.fh
   const s=spawn(...at(b,0,z),b.a+PI/2*dir,y)
   until(s,t=>local(t.x,t.z,b)[0]*dir>3.11,walk,2)
   near(s.y,y,.02)
   s.yaw+=PI
   until(s,t=>local(t.x,t.z,b)[0]*dir<.24,walk,2)
   near(s.y,y,.02)
  }
 }
})
test('Pochinki chapel entrance, central aisle, stepped altar and dome',()=>{
 const p=w.props.find(p=>p.kind==='chapel')
 const s=spawn(p.x,p.z+p.d*.5+2.1,0)
 until(s,t=>t.z<p.z-7.85,walk,9)
 near(s.y,p.y+.534,.02)
 s.yaw=PI
 until(s,t=>t.z>p.z+14.4,walk,9)
 near(s.y,c.terrain(s.x,s.z),.02)
 near(c.landing(p.x,p.z-5),p.y+15.63,.015)
 assert.equal(destination(c,p.x,p.z+3.2).place,'Pochinki Chapel')
})

test('Hospital south gate opens onto the ward corridor without jumping',()=>{
 const b=w.buildings.find(b=>b.clinic&&b.z> -889)
 const s=spawn(...at(b,0,b.d*.5+15),b.a)
 until(s,t=>local(t.x,t.z,b)[1]<1.7,walk,9)
 near(s.y,b.y,.03)
})
test('Nearby ground contact stays registered to the world across updates and map edges',async()=>{
 const {Footprints}=await import('../src/footprints.js')
 const data={},contact=new Footprints(data)
 const chunks=Array.from({length:1024},()=>({buildings:[],props:[],trees:[]}))
 const b=w.buildings.find(b=>b.campus==='hall')
 chunks[tileKey(b.x,b.z)].buildings.push(b)
 const probe=()=>{
  const n=contact.texture.image.width
  const i=Math.floor((b.x-contact.center.x)*4+n/2)
  const j=Math.floor((b.z+b.d*.5-contact.center.y)*4+n/2)
  return Uint8Array.from({length:24},(_,k)=>contact.pixels[(j*n+i-12+k)*4])
 }
 const update=(x,z)=>contact.update({x,z,agl:0},{chunks},[])
 update(b.x,b.z)
 const original=probe()
 assert.ok(original[12]>120)
 update(b.x+23.25,b.z+17.4)
 assert.deepEqual(probe(),original)
 for(const x of [-4000,4000])for(const z of [-4000,4000]){
  update(x,z)
  assert.equal(contact.pixels.some(Boolean),false)
 }
 contact.texture.dispose()
})


test('Continuous walk from the south gate through School to the roof and back via all three flights',()=>{
 const b=w.buildings.find(b=>b.campus==='hall')
 const s=spawn(111,-724)
 const go=(x,z,level,limit=1200)=>{
  for(let j=0;j<limit;j++){
   const dx=x-s.x,dz=z-s.z
   if(Math.hypot(dx,dz)<.09){
    if(level!==undefined)near(s.y,b.y+level*b.fh,.045,'course height')
    return
   }
   s.yaw=Math.atan2(dx,-dz)
   s.tick({forward:1,walk:true})
  }
  assert.fail('Blocked walking from '+[s.x,s.y,s.z]+' toward '+[x,z])
 }
 const advance=(u,v,n)=>go(...at(b,u,v),n)
 go(111,-740);go(116,-751);go(116,-770);go(122,-779)
 advance(0,5,0);advance(0,-7.17,0)
 for(let n=0;n<3;n++){
  advance(-3.42,-7.17,n);advance(-3.42,-8.73,n)
  advance(3.42,-8.73,n+1);advance(3.42,-7.17,n+1)
 }
 advance(3.42,0,3);assert.ok(s.grounded)
 for(let n=3;n>0;n--){
  advance(3.42,-7.17,n);advance(3.42,-8.73,n)
  advance(-3.42,-8.73,n-1);advance(-3.42,-7.17,n-1)
 }
 advance(0,-7.17,0);advance(0,6,0);go(122,-785)
 near(s.y,c.terrain(s.x,s.z),.05)
})
