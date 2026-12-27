import * as T from 'three'
import {max,min,round,clamp,PI,hypot,at,cos,sin,orient} from './math.js'
import {gridName,ports,metric,runway} from './plan.js'
export const presets=['Low','Medium','High','Ultra']
export class Regulator{
 constructor(change){
  this.change=change;this.level=2;this.auto=true
  this.times=new Float32Array(180)
  this.seen=0;this.index=0;this.ema=16.67
  this.fast=0;this.slow=0;this.cool=4;this.scale=1;this.avg=16.67;this.p95=16.67
 }
 mode(){return (this.auto?'Auto  ·  ':'')+presets[this.level]}
 set(q,auto=false,scale=1){
  this.auto=auto;this.level=q;this.scale=scale
  this.slow=this.fast=0;this.cool=6
  this.change(q)
 }
 cycle(){this.auto?this.set(0):this.level===3?this.set(2,true):this.set(this.level+1)}
 resolution(w,h){
  const q=this.level,ratio=[.76,.91,1.14,1.5][q]
  const cap=[620000,970000,1600000,2592000][q]
  const preferred=Math.min(Math.max(1,devicePixelRatio),ratio)
  const scale=Math.min(preferred,Math.sqrt(cap/(w*h)))*this.scale
  return [max(1,round(w*scale)),max(1,round(h*scale))]
 }
 sample(ms){
  if(ms<1||ms>405)return
  this.times[this.index]=ms;this.index=(this.index+1)%180
  this.seen=min(180,this.seen+1)
  this.ema+=(ms-this.ema)*.05
  if(this.index%20===0){
   const sorted=this.times.slice(0,this.seen).sort()
   this.p95=sorted[Math.ceil(.95*this.seen)-1]
   this.avg=sorted.reduce((a,b)=>a+b,0)/this.seen
  }
  this.cool-=ms*.001
  if(!this.auto||this.seen<75||this.cool>0)return
  if(this.ema>24.6&&this.avg>23.7||this.avg>28){
   this.slow+=ms*.001;this.fast=0
  }else if(this.avg<17.65&&this.p95<20){
   this.fast+=ms*.001;this.slow=0
  }else{this.slow=max(0,this.slow-ms*.00067);this.fast=max(0,this.fast-ms*.002)}
  if(this.slow>2.12){
   if(this.level>0)this.set(this.level-1,true)
   else if(this.scale>.71)this.set(0,true,this.scale-.103)
  }else if(this.fast>12.5){
   if(this.scale<1)this.set(0,true)
   else if(this.level<3)this.set(this.level+1,true)
  }
 }
}
const fixed=v=>v.toFixed(1)
const xyz=(p)=>[p.x,p.y,p.z].map(n=>fixed(n)).join('  ')
export function resources(scene,light){
 const buffers=new Set(),images=new Set(),objects=new Set()
 function count(a){if(a?.buffer)buffers.add(a.buffer)}
 scene.traverse(o=>{
  if(!o.geometry)return
  objects.add(o.geometry)
  for(let a of Object.values(o.geometry.attributes))count(a.array)
  count(o.geometry.index?.array);count(o.instanceMatrix?.array);count(o.instanceColor?.array)
  if(o.material?.map)images.add(o.material.map)
 })
 for(let u of Object.values(light.shared))if(u.value?.isTexture&&!u.value.isRenderTargetTexture)images.add(u.value)
 let bytes=0
 for(let buf of buffers)bytes+=buf.byteLength
 for(let img of images){
  const i=img.image
  if(i)bytes+=i.width*i.height*(img.format===T.RedFormat?1:img.format===T.RGFormat?2:4)*(img.generateMipmaps?1.333:1)
 }
 bytes+=8*light.sun.shadow.mapSize.x**2+(light.targetsBytes||0)
 return {geos:objects.size,images:images.size,buffers:buffers.size,mb:bytes/1048576}
}
export class Inspector{
 constructor(app){
  Object.assign(this,app)
  this.slow=false;this.rotate=false;this.travel=false;this.last=0;this.display='';this.showShapes=false
  this.streamMs=0
 }
 resources(){return resources(this.scene,this.light)}
 text(t,ms){
  if(t-this.last<225&&this.display)return this.display
  this.last=t
  const {sim:s,stream:m,renderer,scene,light,camera,districts,quality:q}=this
  const i=renderer.info,mem=resources(scene,light)
  const active=m.counts.reduce((a,b)=>a+b,0)
  const pending=m.wait.length+m.done.length+m.busy
  return this.display=[
    round(1000/q.avg)+' FPS   '+fixed(ms)+' ms   '+q.mode(),
    'Mean '+fixed(q.avg)+' ms  P95 '+fixed(q.p95)+' ms',
    'P  '+xyz(s),
    'C  '+xyz(camera.position),
    'AGL '+fixed(s.agl)+' m   ASL '+fixed(s.y)+' m',
    s.state+'  '+(s.first?'FPP':'TPP')+'  '+gridName(s.x,s.z),
    'Tiles '+active+'  LOD '+m.counts.join('/'),
    'Queue '+pending+'  '+(m.worker?'Worker '+m.busy:'Main thread'),
    'Stream '+fixed(this.streamMs)+' ms  jobs '+districts.jobs.length,
    'Physics '+this.cost.toFixed(2)+' ms  ·  '+this.collision.queries+' queries',
    'Collision '+(this.collision.duration||0).toFixed(2)+' ms',
    i.render.calls+' draws   '+round(i.render.triangles/1000)+'k triangles',
    i.memory.geometries+' geometry  '+i.memory.textures+' textures',
    'Est. GPU assets '+round(mem.mb)+' MiB',
    renderer.domElement.width+' × '+renderer.domElement.height+' px',
    '0–9  Locations  ·  T  Go to pin',
    'B  Tiles  ·  L  Solids  ·  J  Drop',
    'P  Slow FPS  ·  N  Spin  ·  Z  Fast'
  ].join('\n')
 }
 place(x,z,yaw=0,agl=0,base=null){
  const s=this.sim
  const g=base??s.collision.landing(x,z)
  let first=s.first
  s.reset();this.boom.reset()
  Object.assign(s,{x,y:g+agl,z,first,yaw,pitch:-.15,face:yaw,heading:yaw,airtime:11,
    state:agl>280?'FREEFALL':agl>0?'PARACHUTING':'ON_FOOT',grounded:!agl,open:agl>0&&agl<=280?1:0,vx:0,vy:0,vz:0})
  if(!agl&&g<=0&&s.collision.terrain(x,z)<-.95)s.setSwimming()
  s.measure();s.save();this.input.clear()
 }
 key(key){
  const {sim:s,input:i,light}=this
  if(/^Digit[0-9]$/.test(key)){
   const world=s.collision.world
   const b=world.buildings.find(b=>b.kind==='house'&&world.towns[b.town]?.name==='Pochinki')
   const lamp=world.props.find(p=>p.kind==='beacon')
   const port=orient(...ports[0])
   const list=[
    [...at(lamp,0,13),lamp.a],[...at(b,0,b.d*.5+3.2),b.a],
    [-2181,-1844,.57],[1635,-2761,2],[metric(679),1354,0,0,11],
    [runway[0],runway[1],1.571],[-3160,2740,-.4],[...at(port,0,12),port.a+PI],
    [7,2879,1.27],[0,0,0,337]]
   this.place(...list[+key.at(-1)]);i.closeMap();i.paused=false
  }else if(key==='KeyT'){
   if(s.waypoint){if(!i.map)i.toggleMap();this.hud.map.select(...s.waypoint)}
   else this.api.notice('Set a map marker first')
  }else if(key==='KeyB'){light.shared.inspect.value=(light.shared.inspect.value+1)%3}
  else if(key==='KeyP')this.slow=!this.slow
  else if(key==='KeyJ')this.place(s.x,s.z,s.yaw,360)
  else if(key==='KeyN')this.rotate=!this.rotate
  else if(key==='KeyZ')this.travel=!this.travel
  else if(key==='KeyL')this.showShapes=!this.showShapes
  else return false
  return true
 }
 update(dt){
  const {sim:s,input:i}=this
  if(i.debug&&!i.frozen){
   if(this.rotate)s.look(dt*4,0)
   if(this.travel){
    let x=s.x+sin(s.yaw)*dt*300,z=s.z-cos(s.yaw)*dt*300
    this.place(clamp(x,-3999,3999),clamp(z,-3999,3999),s.yaw,58)
   }
  }
  if(i.debug&&this.showShapes)this.drawSolids()
  if(this.boxes)this.boxes.visible=i.debug&&this.showShapes
 }
 drawSolids(){
  if(!this.boxes){
   const g=new T.BoxGeometry()
   this.boxes=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffbf3d,transparent:true,opacity:.38,wireframe:true,depthTest:false}),1024)
   this.boxes.frustumCulled=false;this.boxes.renderOrder=20
   this.scene.add(this.boxes);this.marker=new T.Matrix4()
  }
  const s=this.sim,boxes=this.boxes
  if(hypot(s.x-(this.bx??100000),s.z-(this.bz??100000))<3)return
  this.bx=s.x;this.bz=s.z
  boxes.count=0
  for(const o of this.collision.nearby(s.x,s.z,45)){
   if(hypot(o.x-s.x,o.z-s.z)>44||boxes.count===1024)continue
   let r=o.radius
   this.marker.makeRotationY(r?0:-atan(o.s,o.c))
   this.marker.scale(new T.Vector3(2*(r||o.w),o.top-o.bottom,2*(r||o.d)))
   this.marker.setPosition(o.x,(o.bottom+o.top)*.5,o.z)
   boxes.setMatrixAt(boxes.count++,this.marker)
  }
  boxes.instanceMatrix.needsUpdate=true
 }
}
const atan=Math.atan2
export function release(scene,renderer,light){
 const resources=new Set()
 for(let u of Object.values(light.shared))if(u.value?.isTexture)resources.add(u.value)
 scene.traverse(o=>{
  if(o.isInstancedMesh)resources.add(o)
  if(o.geometry)resources.add(o.geometry)
  if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
  if(o.customDepthMaterial)resources.add(o.customDepthMaterial)
  if(o.skeleton)resources.add(o.skeleton)
 })
 for(const res of resources)res.dispose()
 light.sun.shadow.dispose();renderer.dispose()
}
