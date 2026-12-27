import * as T from 'three'
import {range} from './math.js'

// Six low resolution views of the actual district, filtered for rough surfaces.
// Include walls, trees and terrain. Do not capture the character, sea or HUD.
// Refresh one face at a time when the observer moves, never sample the target
// currently being written, and never bring reflections across a teleport.
export class Neighborhood {
 constructor(light,world){
  this.light=light
  this.center=new T.Vector3(0,-1000,0)
  this.previous=new T.Vector3(0,-1000,0)
  this.nearTown=false
  this.blocks=world.buildings
  this.props=world.props.filter(p=>p.kind==='sedan'||p.kind==='van')
  this.camera=new T.CubeCamera(.52,139,null)
  this.camera.layers.set(2)
  this.targets=[]
  this.side=-1;this.slot=0;this.age=0
  this.bytes=0;this.amount=0;this.size=0
 }
 allocate(size){
  if(this.size===size)return
  this.dispose()
  this.size=size
  for(let i=0;i<2;i++){
   const rt=new T.WebGLCubeRenderTarget(size,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
   rt.texture.name='District '+i
   this.targets.push(rt)
  }
  this.bytes=2*6*size*size*(4+4*4/3)
 }
 reset(){
  this.side=-1;this.slot=0;this.age=0;this.amount=0
  this.center.set(0,-1000,0)
  this.light.shared.surroundings.value=null
  this.light.shared.probe.value.w=0
 }
 dispose(){
  for(const rt of this.targets)rt.dispose()
  this.targets.length=0;this.bytes=this.size=0;this.reset()
 }
 prepare(camera,q,altitude){
  const p=camera.position
  if(q<2||altitude>29){
   if(this.size)this.dispose()
   return false
  }
  if(this.previous.distanceToSquared(p)>8*8){
   this.previous.copy(p)
   const close=b=>(b.x-p.x)**2+(b.z-p.z)**2<103**2
   this.nearTown=this.blocks.some(close)||this.props.some(close)
  }
  if(!this.nearTown){
   if(this.size)this.reset()
   return false
  }
  this.allocate(q===3?192:128)
  if((this.side!==-1&&this.camera.position.distanceToSquared(p)>19*19)||
    (this.amount>0&&this.center.distanceToSquared(p)>23*23))this.reset()
  this.age++
  if(this.side===-1&&this.age>=5&&(this.center.distanceToSquared(p)>7.3**2||this.age>360)){
   this.camera.position.copy(p)
   this.side=0
  }
  if(this.light.shared.surroundings.value)this.amount=Math.min(1,this.amount+.097)
  this.light.shared.probe.value.set(this.center.x,this.center.y,this.center.z,this.amount*range(29,12,altitude))
  return this.side!==-1
 }
 capture(renderer,scene){
  if(this.side===-1)return
  const cam=this.camera,rt=this.targets[this.slot]
  if(cam.coordinateSystem!==renderer.coordinateSystem){
   cam.coordinateSystem=renderer.coordinateSystem
   cam.updateCoordinateSystem()
  }
  cam.updateMatrixWorld()
  const face=cam.children[this.side]
  const light=this.light.shared
  const saved=light.probe.value.w
  light.probe.value.w=0
  try{
   rt.texture.generateMipmaps=true
   renderer.setRenderTarget(rt,this.side)
   rt.texture.generateMipmaps=this.side===5
   renderer.render(scene,face)
  }finally{light.probe.value.w=saved}
  if(++this.side===6){
   this.center.copy(cam.position)
   light.surroundings.value=rt.texture
   this.slot=1-this.slot
   this.age=0;this.side=-1
  }
 }
}
