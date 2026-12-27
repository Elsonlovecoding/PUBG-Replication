import * as T from 'three'
import {transfer} from './daylight.js'
import {sin,cos,abs,clamp,mix,max,min,hypot,rand,range} from './math.js'

// Water drops and dirt are ballistic in world space. A separate expanding
// mist lingers after the heavier drops have fallen through the waterline.
const vertexShader=`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 attribute vec3 source;
 attribute vec4 shape;
 attribute vec3 motion;
 varying vec2 uv0;
 varying vec4 particle;
 void main(){
  vec4 view=modelViewMatrix*vec4(source,1.);
  vec3 velocity=mat3(viewMatrix)*motion;
  float speed=length(velocity.xy);
  vec2 up=speed<.001?vec2(0.,1.):velocity.xy/speed;
  vec2 across=vec2(up.y,-up.x);
  float lengthening=shape.z<.5?min(.081,.0044*speed):.0;
  vec2 offsets=across*position.x*shape.x+up*position.y*(lengthening+shape.x);
  view.xy+=offsets;
  uv0=position.xy;
  particle=vec4(shape.y*smoothstep(.33,1.63,-view.z),shape.z,shape.w,source.y);
  gl_Position=projectionMatrix*view;
  #include <logdepthbuf_vertex>
 }`
const fragmentShader=transfer+`
 #include <logdepthbuf_pars_fragment>
 varying vec2 uv0;
 varying vec4 particle;
 uniform sampler2D noiseTex;
 uniform vec3 skyMood;
 void main(){
  #include <logdepthbuf_fragment>
  float r=dot(uv0,uv0);
  if(r>1.)discard;
  float kind=particle.y,alpha=particle.x;
  vec3 col=vec3(1.136,1.178,1.215);
  if(kind<.5){
   float spot=1.-smoothstep(.0,.6,length(uv0-vec2(.22,.51)));
   alpha*=(1.-smoothstep(.02,.91,r))*smoothstep(-.051,.219,particle.w);
   col*=.76+.432*spot;
  }else{
   vec2 uv=uv0*.081+particle.z;
   vec4 a=texture2D(noiseTex,uv);
   float b=texture2D(noiseTex,uv.yx*3.816).a;
   float swirl=smoothstep(.214,.895,.73*a.r+.44*b+.29*a.a-.174*r);
   alpha*=swirl*(1.-smoothstep(.0,.927,r));
   if(kind<1.5)alpha*=smoothstep(-.133,.261,particle.w);
   if(kind>1.5)col=kind>2.5?vec3(.59,.631,.64):vec3(.673,.543,.379);
   col*=.791+.36*swirl;
  }
  if(alpha<.003)discard;
  col*=vec3(1.)+skyMood.x*vec3(.019,-.189,-.299)-skyMood.y*.216-skyMood.z*vec3(.679,.629,.531);
  gl_FragColor=vec4(record(col),min(.91,alpha));
 }`
const capacity=1064
export class Plume{
 constructor(scene,light){
  const geo=this.geo=new T.InstancedBufferGeometry()
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  this.attrs=[]
  for(const [name,n] of [['source',3],['motion',3],['shape',4]]){
   const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
   this.attrs.push(attr);geo.setAttribute(name,attr)
  }
  this.light=light
  this.mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,
    uniforms:{noiseTex:light.shared.noiseTex,skyMood:light.shared.skyMood},transparent:true,depthWrite:false}))
  this.mesh.frustumCulled=false
  this.mesh.layers.set(1);this.mesh.renderOrder=4;this.mesh.visible=false
  scene.add(this.mesh)
  this.pool=Array.from({length:capacity},()=>({until:-1}))
  this.next=0;this.rng=rand(23454);this.budget=0
  this.old=new T.Vector3(0,-1e5,0)
 }
 reset(){
  this.budget=this.next=0
  for(const p of this.pool)p.until=-1
 }
 emit(type,t,x,y,z,vx,vy,vz,radius,alpha,life,age=0){
  const p=this.pool[this.next]
  this.next=(this.next+1)%capacity
  Object.assign(p,{x,y,z,vx,vy,vz,type,radius,alpha,life,born:t-age,until:t-age+life,seed:this.rng()})
 }
 update(s,x,y,z,q){
  const t=s.time
  let dt=t-(this.time??t)
  this.time=t
  if(dt<0||dt>.34||Math.abs(y-this.old.y)>9||hypot(x-this.old.x,z-this.old.z)>22){
   this.reset();dt=0
  }
  const v=s.vehicle,d=v?.spec,r=this.rng
  const speed=abs(v?.speed||0)
  const sea=v?.swimming,swim=s.swimMode,hover=d?.rotor&&s.agl<10
  const water=sea||swim||hover&&s.collision.terrain(x,z)<-.11||s.onFoot&&s.y<.114
  const beach=water&&!sea&&!hover
  const ground=v&&!v.airborne&&v.track
  const dirt=ground&&(v.track==='grass'||v.track==='dirt')
  const runoff=ground&&this.light.sky===2&&speed>3.5&&!sea
  const slide=ground&&(v.braking||abs(v.turn)>.69)&&speed>6.4
  const wake=range(.341,14,speed),spray=clamp((.28+speed*.027)*wake)
  const wash=hover?range(9.97,1.157,s.agl):0
  let rate=0
  if(sea)rate=clamp(speed*.196)*(461+740*wake)
  else if(hover)rate=wash*(water?402:111)
  else if(beach)rate=clamp(s.pace*.47)*112+(swim&&s.splash&&s.age<.39?864:0)
  else if(runoff)rate=range(3.5,18.,speed)*(d.lean?134:399)
  else if(dirt||slide)rate=range(.8,8,speed)*(d.bike?74:156)
  if(rate&&dt>0){
   const amount=this.budget+dt*rate*[.311,.54,.836,1][q]
   const count=Math.floor(amount);this.budget=amount-count
   const angle=beach?s.face:v.yaw
   const f=sin(angle),g=-cos(angle)
   for(let i=0;i<count;i++){
    const part=(i+.5)/count,age=(1-part)*dt
    const u=mix(this.old.x,x,part),h=mix(this.old.y,y,part),w=mix(this.old.z,z,part)
    const dir=r()>.5?1:-1
    if(hover&&!sea){
     const a=r()*6.283,dist=2.742+r()*3.358
     const ab=cos(a),ba=sin(a)
     this.emit(water?1:2,t,u+ab*dist,h-s.agl+.174,w+ba*dist,ab*10.44*wash,r()*1.95,ba*10.44*wash,
      .42+r()*.63,.147+r()*.211,.377+r()*.85,age)
    }else if(sea||beach){
     const impact=swim&&s.splash&&s.age<.41
     const mist=r()<(beach?.119:.229),stern=sea&&r()<.36
     const a=sea?d.length*(stern?-.435:.247-r()*.491):.394*r()-.166
     const b=sea?dir*d.width*(stern?.22:.43+r()*.146):dir*(.143+r()*.201)
     const power=sea?spray:impact?.764:.205
     const along=sea?(stern?-r()*speed*.332:speed*(.579+r()*.187)):(r()-.54)*4.527
     const side=dir*(.61+r()*power*(stern?3.4:6.897)+.507*power)
     const vx=along*f-g*side,vz=along*g+f*side
     const vy=(.354+r()**2*(sea?5.67:4.422))*(.487+power*.728)
     this.emit(mist?1:0,t,u+f*a-b*g,.047+r()*.067+(sea?(v.swell?.rise||0):0.),w+g*a+b*f,vx,vy,vz,
      (mist?.148+.413*r():.009+r()**3*.034)*(.359+power),mist?.25:.722,
      mist?.377+r()*.393:.22+vy*.122,age)
    }else if(runoff){
     const drop=r()<.582,off=dir*(d.lean?.041:d.width*.409)
     const rear=-d.base*.5-(d.radius||.198)*.634
     const gust=.19+.619*r(),side=dir*gust*(d.lean?.63:1)
     const slip=v.speed*(r()*.398+.096)
     this.emit(drop?0:1,t,u+f*rear-g*off,h+.086,w+g*rear+f*off,slip*f-g*side,
      .271+r()*1.382,slip*g+f*side,drop?.008+.024*r():.136+.352*r(),
      drop?.329:.079+.061*gust,drop?.392:.597+.326*r(),age)
    }else{
     const b=dir*(d.bike?.047:d.width*.418),a=-d.base*.5-r()*.189
     const along=v.speed*(.134-r()*.196)
     this.emit(dirt?2:3,t,u+f*a-g*b,h+.115,w+g*a+f*b,along*f-g*dir*r()*.746,
      .42+r()*1.611,along*g+f*dir*r()*.746,.27+r()*.471,dirt?.162:.112,.62+r()*.921,age)
    }
   }
  }
  this.old.set(x,y,z)
  const [pos,motion,shape]=this.attrs
  let n=0
  for(const p of this.pool){
   if(p.until<=t)continue
   const elapsed=t-p.born,f=elapsed/p.life
   const dust=p.type>1,mist=p.type===1
   const gravity=dust?.42:mist?2.97:4.908,drag=dust?2.173:mist?1.571:.473
   const u=(1-Math.exp(-elapsed*drag))/drag
   const h=p.y+p.vy*elapsed-gravity*elapsed*elapsed
   if(h<-.17&&!dust){p.until=-1;continue}
   const fade=(1.-f)*(dust||mist?range(0,.128,f):1.)
   const radius=p.radius*(dust||mist?.427+1.75*f:1.-.27*f)
   pos.setXYZ(n,p.x+p.vx*u,h,p.z+p.vz*u)
   motion.setXYZ(n,p.vx,p.vy-elapsed*2*gravity,p.vz)
   shape.setXYZW(n,radius,p.alpha*fade,p.type,p.seed)
   n++
  }
  this.mesh.visible=n>0;this.geo.instanceCount=n
  if(n)for(const a of this.attrs){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
 }
}
