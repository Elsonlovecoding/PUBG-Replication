import * as T from 'three'
import {shape} from './cars.js'
import {PI} from './math.js'

// One wide rear-facing camera feeds both side reflectors and the cabin
// mirror. Each mirror samples the part of the field that it can see.
const vertexShader=`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec2 vUv;
 void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
 }`
const fragmentShader=`
 #include <logdepthbuf_pars_fragment>
 uniform sampler2D feed;
 uniform float side;
 varying vec2 vUv;
 void main(){
  #include <logdepthbuf_fragment>
  vec2 p=vUv*2.-1.;
  vec2 q=abs(p)-vec2(.76,.636);
  float edge=length(max(q,vec2(0.))*vec2(1.4,.88));
  if(edge>.323)discard;
  vec2 st=p*(1.-.079*dot(p,p));
  vec2 uv=vec2(.5-side*.289,.53)+st*vec2(side==0.?-.272:-.225,side==0.?.207:.325);
  vec3 color=texture2D(feed,uv).rgb*vec3(.882,.96,1.)+.017;
  color+=vec3(.041,.048,.053)*smoothstep(.19,.99,st.y-.35*st.x);
  color=mix(color,vec3(.065,.071,.077),smoothstep(.209,.254,edge));
  gl_FragColor=vec4(color,1.);
 }`

export class RearView{
 constructor(){
  this.eye=new T.PerspectiveCamera(53,2.52,.164,397)
  this.eye.layers.set(2)
  this.target=new T.WebGLRenderTarget(424,168,{depthBuffer:true})
  this.group=new T.Group()
  this.panels=[]
  this.plane=new T.PlaneGeometry(1,1)
  for(let s of [-1,0,1]){
   const m=new T.Mesh(this.plane,new T.ShaderMaterial({vertexShader,fragmentShader,
     uniforms:{feed:{value:this.target.texture},side:{value:s}}}))
   this.panels.push(m);this.group.add(m)
  }
  this.last=-1
 }
 mount(v,parent){
  this.group.removeFromParent()
  const d=v.spec,[nose,high,,,belt]=shape[v.id]||[],D=d.width*.5,[x,y,z]=d.seat
  const tall=d.height>2.15
  for(let s of [-1,1]){
   const panel=this.panels[s+1]
   if(d.bike||d.id==='rickshaw'){
    panel.position.set(x+.579,y+.389,z+s*.363)
    panel.lookAt(x-.102,y+.602,z)
    panel.scale.set(.154,.094,1)
    continue
   }
   panel.position.set(nose-(tall?.564:.508),belt+(tall?.209:.163),s*(D+(tall?.072:.049)))
   panel.lookAt(x-.342,y+.477,z*.416)
   panel.scale.set(tall?.261:.216,tall?.258:d.height>1.8?.144:.126,1)
  }
  const cabin=this.panels[1]
  cabin.position.set(Math.min((high||0)-.066,x+.537),d.height-.172,z*.083)
  cabin.lookAt(x-.48,y+.623,z*.675)
  cabin.scale.set(.19,.066,1)
  cabin.visible=!!shape[v.id]&&!tall
  parent.add(this.group)
  this.last=-1;this.prime=52
 }
 prepare(s,view,stream,q){
  const v=s.vehicle
  this.active=s.first&&!!v&&(!!shape[v.id]||v.spec.bike&&v.id!=='cycle'||v.id==='rickshaw')
  if(!this.active){this.group.removeFromParent();return}
  const parent=view.live.get(v).group
  if(parent!==this.group.parent)this.mount(v,parent)
  if(this.prime>0)this.prime--
  this.active=this.prime>0&&this.prime%6===0||s.time<this.last||s.time-this.last>=[.106,.073,.046,.029][q]
  if(!this.active)return
  this.last=s.time
  const eye=this.eye
  eye.position.set(-v.spec.length*.484,v.spec.height*.819,0).applyQuaternion(parent.quaternion).add(parent.position)
  eye.rotation.set(-.146-v.pitch,PI-v.yaw,v.roll,'YXZ')
  stream.capture=true
 }
 render(r,scene){
  if(!this.active)return
  r.setRenderTarget(this.target)
  r.render(scene,this.eye)
 }
 dispose(){
  this.group.removeFromParent()
  this.target.dispose();this.plane.dispose()
  for(const panel of this.panels)panel.material.dispose()
 }
}
