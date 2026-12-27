import * as T from 'three'
import {CHUNK,HALF,SIDE,region} from './plan.js'
import {clamp,max,min,hypot,range,tileKey} from './math.js'
import {indices,vertexCount,patch,overview} from './mesh.js'
import {survey} from './world.js'
import {uploadSuffix} from './upload.js'

const frame=()=>new Promise(resolve=>setTimeout(resolve,0))
export async function startSurvey(progress){
 let worker
 try{
  const url=URL.createObjectURL(new Blob(['self.region=',JSON.stringify(region),';',__WORKER__],{type:'text/javascript'}))
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  const world=await new Promise((resolve,reject)=>{
   worker.onmessage=e=>e.data.w?resolve(e.data.w):progress(e.data.progress)
   worker.onerror=e=>{e.preventDefault();reject(e)}
   worker.onmessageerror=reject
   worker.postMessage({start:true})
  })
  return {world,worker}
 }catch(e){
  worker?.terminate()
  const it=survey();let t=performance.now()
  for(;;){
   let r=it.next()
   if(r.done){r.value.coarse=overview(r.value.grid);return {world:r.value,worker:null}}
   if(performance.now()-t>7){progress(r.value);await frame();t=performance.now()}
  }
 }
}

// Keep each geometry below the WebGL 2 primitive restart index. Each page
// shares a subarray of the pool's terrain data and uses compact local indices.
// All four levels together need at most nine terrain draws.
class TerrainPage{
 constructor(scene,mat,s,count,array,order,first){
  const geom=this.geom=new T.BufferGeometry(),n=vertexCount(s)
  this.stride=n*6;this.n=n;this.order=order;this.first=first
  const data=this.data=new T.InterleavedBuffer(array,6)
  data.setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
  geom.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3))
  this.buffer=new T.BufferAttribute(new Uint16Array(this.order.length*count),1).setUsage(T.DynamicDrawUsage)
  geom.setIndex(this.buffer);geom.setDrawRange(0,0)
  this.list=new Int32Array(count);this.prev=new Int32Array(count).fill(-1);this.last=0;this.count=0
  this.mesh=new T.Mesh(geom,mat)
  if(s>=32)this.mesh.layers.enable(2)
  mat.uniforms.lodLevel??={value:s}
  this.mesh.onBeforeRender=()=>{mat.uniforms.lodLevel.value=s;mat.uniformsNeedUpdate=true}
  this.mesh.name='Relief '+s;this.mesh.frustumCulled=false;this.mesh.receiveShadow=true
  this.mesh.renderOrder=-5-s;scene.add(this.mesh)
 }
 put(arr,slot){
  const p=(slot-this.first)*this.stride
  this.data.array.set(arr,p)
  // A map can hide rendering while the worker keeps supplying patches.
  // Coalesce deferred edits instead of appending ranges indefinitely.
  if(this.data.updateRanges.length>48){this.data.clearUpdateRanges();this.data.addUpdateRange(0,this.data.array.length)}
  else this.data.addUpdateRange(p,this.stride)
  this.data.needsUpdate=true
 }
 select(slot){this.list[this.count++]=slot-this.first}
 submit(){
  let c=this.count;this.count=0
  this.mesh.visible=c>0
  let i=0
  while(i<c&&i<this.last&&this.list[i]===this.prev[i])i++
  if(i===c&&this.last===c)return
  const order=this.order,len=order.length,array=this.buffer.array,start=i*len
  for(;i<c;i++){
   let slot=this.prev[i]=this.list[i],offset=slot*this.n,b=i*len
   for(let j=0;j<len;j++)array[b+j]=offset+order[j]
  }
  this.last=c;this.geom.setDrawRange(0,len*c)
  uploadSuffix(this.buffer,start,c*len)
 }
 dispose(){this.mesh.removeFromParent();this.geom.dispose()}
}

class TerrainPool{
 constructor(scene,mat,s,count,base){
  this.stride=vertexCount(s)*6
  this.order=indices(s)
  this.array=base||new Float32Array(count*this.stride)
  this.free=base?[]:Array.from({length:count},(_,i)=>count-1-i)
  this.capacity=Math.floor(65535/vertexCount(s))
  this.pages=[]
  for(let first=0;first<count;first+=this.capacity){
   const end=min(first+this.capacity,count)
   const data=this.array.subarray(first*this.stride,end*this.stride)
   this.pages.push(new TerrainPage(scene,mat,s,end-first,data,this.order,first))
  }
 }
 put(array){
  const slot=this.free.pop()
  this.pages[Math.floor(slot/this.capacity)].put(array,slot)
  return slot
 }
 select(slot){this.pages[Math.floor(slot/this.capacity)].select(slot)}
 submit(){for(const page of this.pages)page.submit()}
 dispose(){for(const page of this.pages)page.dispose()}
}

export class Streaming{
 constructor(scene,mat,w,worker){
  this.scene=scene;this.w=w;this.worker=worker;this.mat=mat
  this.frustum=new T.Frustum();this.matrix=new T.Matrix4()
  this.dir=new T.Vector3()
  this.busy=0;this.done=[];this.wait=[];this.counts=[0,0,0,0];this.readies=0
  this.pools={8:new TerrainPool(scene,mat,8,1024,w.coarse.arr)}
  for(let [s,n] of [[16,287],[32,104],[64,36]])this.pools[s]=new TerrainPool(scene,mat,s,n)
  this.chunks=Array.from({length:1024},(_,id)=>{
   let x=(id%SIDE)*CHUNK-HALF,z=(id>>5)*CHUNK-HALF,lo=w.coarse.bounds[2*id],hi=w.coarse.bounds[2*id+1]
   return {id,x:x+125,z:z+125,s:8,target:8,slot:id,pending:0,collision:true,land:hi>=-4,visible:false,phase:'ACTIVE',used:0,
     bounds:new T.Box3(new T.Vector3(x,lo-28,z),new T.Vector3(x+250,hi+69,z+250)),trees:[],buildings:[],roads:[],props:[]}
  })
  for(let b of w.buildings)this.chunks[tileKey(b.x,b.z)].buildings.push(b)
  for(let p of w.props)this.chunks[tileKey(p.x,p.z)].props.push(p)
  for(let r of w.roads){
   let old=-1
   for(let [x,z] of r.path){let key=tileKey(x,z);if(key!==old)this.chunks[key].roads.push(r);old=key}
  }
  for(let i=0;i<w.trees.length;i+=6)this.chunks[tileKey(w.trees[i],w.trees[i+2])].trees.push(i)
  if(worker){
   worker.onmessage=e=>{this.busy-=e.data.packets.length;for(const p of e.data.packets){this.chunks[p.id].phase='CPU_READY';this.done.push(p)}}
   worker.onerror=e=>{e.preventDefault();this.fallback()}
   worker.onmessageerror=()=>this.fallback()
  }
  this.stale=0;this.time=0;this.clock=0
 }
 fallback(){
  this.worker?.terminate();this.worker=null;this.busy=0;this.done.length=0
  for(const c of this.chunks){c.pending=0;c.phase='ACTIVE'}
 }
 drop(c){
  if(c.s!==8)this.pools[c.s].free.push(c.slot)
  c.s=8;c.slot=c.id;c.phase='ACTIVE'
 }
 install(p){
  const c=this.chunks[p.id]
  c.pending=0
  if(c.target!==p.s){this.stale++;c.phase='ACTIVE';return}
  const pool=this.pools[p.s]
  if(!pool.free.length){
   let victim
   for(const a of this.chunks)if(a.s===p.s&&a.target!==a.s&&(!victim||victim.used>a.used))victim=a
   if(!victim){c.phase='ACTIVE';return}
   this.drop(victim)
  }
  c.phase='GPU_UPLOAD'
  const old=c.s,slot=c.slot
  c.slot=pool.put(p.arr);c.s=p.s
  if(old!==8)this.pools[old].free.push(slot)
  c.phase='ACTIVE';this.readies++
 }
 update(camera,sim,quality,screenH){
  const t=performance.now(),p=camera.position
  this.clock++
  camera.updateMatrixWorld();camera.getWorldDirection(this.dir)
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  this.wait.length=0
  const prediction=clamp(sim.agl/max(6,-sim.vy),1.7,6)
  const ax=sim.x+sim.vx*prediction,az=sim.z+sim.vz*prediction
  const scale=[.63,.81,.98,1.07][quality]*clamp(Math.sqrt(screenH/760),.88,1.06)
  this.counts.fill(0)
  for(let c of this.chunks){
   if(!c.land)continue
   let dx=c.x-p.x,dz=c.z-p.z,d=Math.sqrt(dx*dx+dz*dz)
   const range3=Math.sqrt(d*d+sim.agl*sim.agl*.78)
   c.dist=d;c.visible=this.frustum.intersectsBox(c.bounds)||(this.capture&&d<316)||!!(this.reflection&&d<1580&&this.reflection.intersectsBox(c.bounds))
   let near=Math.hypot(c.x-ax,c.z-az)
   const error=Math.min(range3,near+sim.agl*.60)/scale
   let s=error<(c.s===64?590:502)||range3<278?64:error<(c.s===32?1160:1020)?32:error<(c.s===16?2260:2090)?16:8
   c.target=s
   if(s===c.s){c.used=this.clock;continue}
   if(s===8){
    if(this.clock-c.used>90||d>3150)this.drop(c)
    else c.phase='CACHED'
   }else if(!c.pending){
    c.priority=error-(c.visible?240:0)-max(0,(dx*this.dir.x+dz*this.dir.z)/(d+1))*110-(d<300?1200:near<245?630:0)+(c.s>s?400:0)
    this.wait.push(c)
   }
  }
  this.wait.sort((a,b)=>a.priority-b.priority)
  let n=0
  while(this.done.length&&performance.now()-t<1.6&&n++<12)this.install(this.done.shift())
  if(this.worker){
   if(this.wait.length&&this.busy+this.done.length<18){
    const batch=this.wait.slice(0,9).map(c=>{c.pending=c.target;c.phase='GENERATING';return [c.id,c.pending]})
    this.busy+=batch.length;this.worker.postMessage(batch)
   }
  }else{
   let ran=0
   for(const c of this.wait){
    if(ran>=5||(ran&&performance.now()-t>1.55))break
    this.install({id:c.id,s:c.target,...patch(this.w.grid,c.id,c.target)});ran++
   }
  }
  for(let c of this.chunks)if(c.visible){this.pools[c.s].select(c.slot);this.counts[6-Math.log2(c.s)]++}
  for(let s of [8,16,32,64])this.pools[s].submit()
  this.time=performance.now()-t
 }
 dispose(){
  this.worker?.terminate()
  for(let p of Object.values(this.pools))p.dispose()
  this.done.length=this.wait.length=0
 }
}
