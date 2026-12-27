import * as T from 'three'
import {Scenery} from './geometry.js'
import {architecture} from './architecture.js'
import {prop,bridge,markings} from './infrastructure.js'
import {bridges} from './plan.js'
import {min,max,hypot,clamp,tileKey} from './math.js'
const localOnly=new Set(['lamp','sign','hay','wall','fence','pole','rock','walk','entry','sedan','van','freight','wire','pale','ancient','townSign','streetSign','bin','yard','cabinet','bench','barrier'])
function batch(k,mat,cast){
 if(!k.xyz.length)return null
 const mesh=k.mesh(mat,cast)
 mesh.receiveShadow=true;mesh.layers.enable(2)
 return mesh
}
// For distant silhouettes a single index stream is filtered by the visible sectors.
// A queued replacement is swapped atomically. Each close mesh owns its geometry.
class Horizon{
 constructor(scene,mat,items,emit){
  const k=new Scenery()
  for(const item of items){
   const start=k.idx.length
   emit(k,item)
   item.far=[start,k.idx.length]
  }
  const mesh=this.mesh=k.mesh(mat,false)
  scene.add(mesh);mesh.frustumCulled=false
  const g=mesh.geometry
  this.list=g.index.array.slice()
  g.index.setUsage(T.DynamicDrawUsage)
  this.dirty=true
 }
 update(items){
  if(!this.dirty)return
  const a=this.mesh.geometry.index
  let total=0
  for(let unit of items){
   if(unit.s!==2||!unit.active)continue
   const [i,j]=unit.far
   a.array.set(this.list.subarray(i,j),total);total+=j-i
  }
  a.clearUpdateRanges()
  if(total){a.addUpdateRange(0,total);a.needsUpdate=true}
  this.mesh.geometry.setDrawRange(0,total);this.mesh.visible=total>0
  this.dirty=false
 }
}
export class Districts{
 constructor(scene,world,stream,mat){
  this.scene=scene;this.mat=mat;this.stream=stream
  this.jobs=[];this.frames=0;this.time=0
  this.sites=world.buildings.map(b=>({b,sector:stream.chunks[tileKey(b.x,b.z)],x:b.x,z:b.z,s:2,active:true,mesh:null,used:0}))
  this.cells=stream.chunks.filter(c=>c.props.length).map(c=>({c,x:c.x,z:c.z,s:2,active:true,mesh:null,used:0}))
  this.houses=new Horizon(scene,mat,this.sites,(k,item)=>architecture(k,item.b,2))
  this.services=new Horizon(scene,mat,this.cells,(k,item)=>{
   for(let p of item.c.props)if(!localOnly.has(p.kind))prop(k,p,false)
  })
  this.bridges=bridges.map(b=>bridge(b,mat))
  this.markings=markings(world,mat)
  scene.add(...this.bridges,this.markings)
 }
 swap(a,s){
  let mesh=null
  if(s!==2){
   const k=new Scenery()
   if(a.c){
    for(let p of a.c.props){
     if(p.kind==='sedan'||p.kind==='van')continue
     if(s&&p.kind==='rock'&&p.w<1.33)continue
     prop(k,p,!s)
    }
   }else architecture(k,a.b,s)
   mesh=batch(k,this.mat,s===0)
   if(mesh)this.scene.add(mesh)
  }
  if(a.mesh){a.mesh.removeFromParent();a.mesh.geometry.dispose()}
  if(a.s===2||s===2)(a.c?this.services:this.houses).dirty=true
  a.mesh=mesh;a.s=s
 }
 update(sim,cam,q){
  const start=performance.now()
  this.jobs.length=0;this.frames++
  // A new detail batch can be expensive on the first view of a port.
  // Confirm a sector stays in range for two updates before replacing its
  // coarse version. Keep the nearest building responsive even on a jump.
  this.markings.visible=sim.agl<3450
  let factor=[.61,.77,1,1.16][q]
  const test=(a,cell)=>{
   let dx=a.x-sim.x,dz=a.z-sim.z
   let d=Math.sqrt(dx*dx+dz*dz+sim.agl*sim.agl)
   let target=cell?(d<213*factor+87?0:d<588*factor+110?1:2):(d<59*factor+17?0:d<290*factor+37?1:2)
   if(target>a.s){
    let bound=a.s===0?(cell?216*factor+110:66*factor+21):(cell?652*factor+110:334*factor+50)
    if(d<bound)target=a.s
   }
   if(cell){
    const show=a.c.visible||d<300
    if(a.active!==show){a.active=show;this.services.dirty=true}
   }
   if(!cell){
    const show=a.sector.visible||d<350
    if(a.active!==show){a.active=show;this.houses.dirty=true}
   }
   if(target===a.s){a.used=this.frames;a.requestFrame=0;return}
   if(target===2){
    if(d>1180||this.frames-a.used>93)this.swap(a,2)
    return
   }
   if(target>a.s&&this.frames-a.used<48)return
   const previous=a.requestFrame
   a.requestFrame=this.frames
   if(a.s===2&&(cell||d>32)&&previous!==this.frames-1)return
   a.target=target
   a.priority=(cell?max(3,d-154):d)+(target>a.s?205:0)
   this.jobs.push(a)
  }
  for(let a of this.sites)test(a,false)
  for(let c of this.cells)test(c,true)
  this.jobs.sort((a,b)=>a.priority-b.priority)
  let i=0
  while(i<this.jobs.length&&i<9&&(!i||performance.now()-start<.96)){
   let a=this.jobs[i++];this.swap(a,a.target)
  }
  this.houses.update(this.sites);this.services.update(this.cells)
  this.time=performance.now()-start
 }
}
