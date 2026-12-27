import * as T from 'three'

// Ask the depth test if any ocean pixels reached the screen. Read only
// completed queries and always draw the ocean itself. The extra camera
// goes idle when terrain or buildings obscure the water. Wet sand, jumps,
// fast turns and a newly restored context always get a full reflection.
export class WaterVisibility{
 constructor(renderer,sea){
  const gl=this.gl=renderer.getContext(),key=gl.ANY_SAMPLES_PASSED
  this.reset()
  this.position=new T.Vector3()
  this.rotation=new T.Quaternion()
  sea.onBeforeRender=()=>{
   if(!this.start)return
   this.query??=gl.createQuery()
   if(!this.query)return
   gl.beginQuery(key,this.query)
   this.active=true
  }
  sea.onAfterRender=()=>{
   if(!this.active)return
   gl.endQuery(key)
   this.active=false;this.pending=true
  }
 }
 reset(){
  this.query=null;this.pending=this.hidden=this.active=this.start=false
  this.skip=0
 }
 test(camera,near){
  this.start=false
  const gl=this.gl
  if(this.pending&&gl.getQueryParameter(this.query,gl.QUERY_RESULT_AVAILABLE)){
   this.pending=false
   this.hidden=!gl.getQueryParameter(this.query,gl.QUERY_RESULT)
   this.skip=this.hidden?0:5
  }
  if(!near||gl.isContextLost())return false
  const changed=this.position.distanceToSquared(camera.position)>6||
   Math.abs(camera.quaternion.dot(this.rotation))<.9985||
   Math.abs(camera.fov-this.fov)>1.6||camera.aspect!==this.aspect
  if(changed)this.hidden=false
  if(!this.pending&&(changed||this.skip===0)){
   this.position.copy(camera.position);this.rotation.copy(camera.quaternion)
   this.fov=camera.fov;this.aspect=camera.aspect
   this.start=true
  }else if(!this.pending)this.skip--
  return this.hidden
 }
 dispose(){
  if(this.query)this.gl.deleteQuery(this.query)
  this.reset()
 }
}
