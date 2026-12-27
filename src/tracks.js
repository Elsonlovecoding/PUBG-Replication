import * as T from 'three'
import {abs,sin,cos,hypot,max,range} from './math.js'
import {floorUnder} from './mobility.js'

// One reusable ring of ribbons in world coordinates. Samples follow the
// actual axle, tire width and ground below it. Limit time as well as count.
const CAPACITY=1536
const vertexShader=`
 attribute vec3 stamp;
 varying vec2 tread;
 varying vec3 ink;
 varying vec3 site;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){
  site=position;tread=uv;ink=stamp;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
 }`
const fragmentShader=`
 uniform float elapsed;
 uniform sampler2D noiseTex;
 varying vec2 tread;
 varying vec3 ink;
 varying vec3 site;
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  float age=elapsed-ink.x,style=ink.z;
  float ttl=style>1.5?6.7:style>.5?54.:33.;
  if(age<0.||age>ttl)discard;
  float fade=1.-smoothstep(ttl*.41,ttl,age);
  fade*=1.-smoothstep(36.,78.,distance(site,cameraPosition));
  vec2 noise=texture2D(noiseTex,site.xz*.334).ra;
  float edge=abs(tread.x+(noise.x-.5)*.153);
  float body=1.-smoothstep(.696,.997,edge);
  float groove=1.-smoothstep(.016,.083,abs(edge-.38));
  float pattern=.5+.5*sin(tread.y*43.+edge*3.447);
  float block=smoothstep(.241,.348,pattern+.167*noise.y);
  float relief=style<.5?.517+.46*block:.898+.102*block;
  float alpha=ink.y*body*fade*relief*(1.-groove*.43)*(.639+.756*noise.y);
  vec3 color=style<.5?vec3(.149,.112,.078):vec3(.067,.07,.068);
  if(style>1.5)color=vec3(.117,.143,.166);
  gl_FragColor=vec4(color,min(.76,alpha));
 }`

export class Tracks{
 constructor(scene,light){
  const g=this.geometry=new T.BufferGeometry()
  const idx=[]
  for(let i=0;i<CAPACITY*4;i+=4)idx.push(i,i+1,i+2,i+1,i+3,i+2)
  g.setIndex(idx)
  const attr=(key,count)=>{
   const a=new T.BufferAttribute(new Float32Array(CAPACITY*4*count),count)
   a.setUsage(T.DynamicDrawUsage)
   g.setAttribute(key,a)
   return a
  }
  this.p=attr('position',3);this.ink=attr('stamp',3);this.uv=attr('uv',2)
  this.elapsed={value:0}
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
   elapsed:this.elapsed,noiseTex:light.shared.noiseTex
  },transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mesh=this.mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false;mesh.renderOrder=1;mesh.layers.enable(2)
  scene.add(mesh)
  this.light=light;this.reset()
 }
 reset(){
  this.next=this.count=0;this.previous=null;this.until=-1
  this.mesh.visible=false;this.geometry.setDrawRange(0,0)
 }
 update(s,vehicleView){
  const v=s.vehicle,t=s.time
  if(t<this.elapsed.value||t>this.until+55&&this.count)this.reset()
  this.elapsed.value=t;this.mesh.visible=t<this.until
  if(!v||v.spec.boat||v.airborne||v.swimming||abs(v.speed)<.51){
   this.previous=null;return
  }
  const running=vehicleView.live.get(v)
  if(!running)return
  const wet=this.light.sky===2,offRoad=v.track==='dirt'||v.track==='grass'
  const speed=abs(v.speed),corner=abs(v.turn)*speed
  const slip=range(6.29,14.92,corner)
  const locked=(v.braking?1:slip)*range(2.5,8.66,speed)
  const strength=offRoad?.528+.164*locked:wet?.263*range(2.,16.,speed)+.172*locked:.436*locked
  if(strength<.02){this.previous=null;return}
  const kind=offRoad?0:wet?2:1
  const f=sin(v.yaw),g=-cos(v.yaw)
  const prev=this.previous
  const step=prev?hypot(v.x-prev.x,v.z-prev.z):0
  if(prev&&step<.367&&t-prev.t<.17)return
  const same=prev&&prev.v===v&&prev.kind===kind&&step>.001&&step<4.21&&t-prev.t<.283
  const next=this.next,site={x:v.x,z:v.z,t,v,kind,rows:[],length:same?prev.length+step:0}
  site.strength=strength*range(0,.83,site.length)
  const wheels=running.m.wheels
  for(let n=0;n<wheels.length;n++){
   const a=wheels[n]
   if(a.front&&locked<.45)continue
   const u=v.x+f*a.x-g*a.z,w=v.z+g*a.x+f*a.z
   const z=floorUnder(s.collision,u,w,v.y+.912)
   if(z<.02||abs(z-v.y-a.x*sin(v.pitch))>.472)continue
   const pad=a.w*(offRoad?.681:.563)
   const row=site.rows[n]=[]
   for(let sign of [-1,1]){
    const x=u-g*pad*sign,q=w+f*pad*sign
    const y=floorUnder(s.collision,x,q,z+.258)
    row.push(x,max(y,z-.114)+.021,q)
   }
   if(!same||!prev.rows[n]||abs(prev.rows[n][1]-row[1])>step*.77+.121)continue
   const base=this.next*4
   for(let j=0;j<4;j++){
    const other=j<2?prev:site,b=other.rows[n],k=j%2*3
    this.p.setXYZ(base+j,b[k],b[k+1],b[k+2])
    this.ink.setXYZ(base+j,t,other.strength*(a.front?.73:1),kind)
    this.uv.setXY(base+j,j%2?1:-1,other.length)
   }
   this.next=(this.next+1)%CAPACITY
   if(this.count<CAPACITY)this.count++
  }
  this.previous=site
  if(next===this.next)return
  this.until=max(this.until,t+(offRoad?33:wet?6.7:54))
  this.mesh.visible=true
  this.geometry.setDrawRange(0,this.count*6)
  for(const a of [this.p,this.ink,this.uv]){
   const scale=4*a.itemSize
   a.clearUpdateRanges()
   if(this.next<next)a.addUpdateRange(next*scale,(CAPACITY-next)*scale)
   const first=this.next<next?0:next
   if(this.next>first)a.addUpdateRange(first*scale,(this.next-first)*scale)
   a.needsUpdate=true
  }
 }
}
