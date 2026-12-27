import * as T from 'three'
import {sin,cos,abs,hypot,min,max,clamp,range} from './math.js'

// A water-space ribbon with one cross section per recorded stern position.
// Width grows as the pressure wave moves away from the hull. Old sections
// stay at their original positions even after a hard turn, reverse or stop.
const radius=68,limit=180,duration=6.62
const vertexShader=`
 attribute vec4 section;
 varying vec4 flow;
 uniform vec4 extent;
 void main(){
  flow=section;
  gl_Position=vec4((position.xz-extent.xy)*extent.z*2.,.0,1.);
 }
`
const fragmentShader=`
 varying vec4 flow;
 uniform vec2 boat;
 void main(){
  float x=abs(flow.x),age=flow.y,power=flow.z;
  float beam=boat.x,rake=boat.y;
  float t=max(0.,age);
  float a=age+1.;
  float hull=smoothstep(.0,.45,a);
  float width=beam*mix(.04,1.,smoothstep(.0,.788,a));
  float crest=width*.854+power*.481+t*(2.34+4.918*power);
  float edge=(x-crest)/(.214+beam*.183+power*.265+t*.384);
  float trail=smoothstep(-.261,.1,age);
  float fade=(1.-smoothstep(.0,6.5,t))*(.18+.82*power)*hull;
  float v=exp(-edge*edge*1.33);
  float ribbon=exp(-abs(edge)*.54)*(.48+.52*cos(3.633*edge));
  float wedge=exp(-abs(edge)*1.56);
  float core=exp(-1.6*pow(x/(beam*.69+t*.731+.024),2.))*trail;
  float airy=(v*.98+core*1.596/(1.+t*.642)+wedge*.546)*fade;
  float turbulent=mix(.17,1.,power)*(core+.821*ribbon+.382*exp(-abs(edge)*.386))*fade;
  float displacement=ribbon*fade*(.26+power*.72)*rake;
  gl_FragColor=vec4(airy,displacement,core*fade,turbulent);
 }
`
export class Keel{
 constructor(uniforms){
  this.samples=[];this.size=0
  this.frame=uniforms.washExtent={value:new T.Vector4(0,0,.5/radius,0)}
  this.texture=uniforms.washField={value:null}
  this.rotor=uniforms.rotor={value:new T.Vector4()}
  this.geometry=new T.BufferGeometry()
  this.vertices=new T.BufferAttribute(new Float32Array(6*limit),3).setUsage(T.DynamicDrawUsage)
  this.data=new T.BufferAttribute(new Float32Array(8*limit),4).setUsage(T.DynamicDrawUsage)
  this.geometry.setAttribute('position',this.vertices)
  this.geometry.setAttribute('section',this.data)
  const idx=[]
  for(let i=2;i<limit*2;i+=2)idx.push(i-2,i-1,i,i,i-1,i+1)
  this.geometry.setIndex(idx)
  this.vessel={value:new T.Vector2()}
  this.mesh=new T.Mesh(this.geometry,new T.ShaderMaterial({vertexShader,fragmentShader,
   depthTest:false,depthWrite:false,side:T.DoubleSide,transparent:true,
   blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   uniforms:{extent:this.frame,boat:this.vessel}}))
  this.mesh.material.forceSinglePass=true;this.mesh.frustumCulled=false
  this.eye=new T.Camera();this.color=new T.Color()
 }
 put(i,x,z,f,g,wide,age,amount){
  this.vertices.setXYZ(2*i,x-g*wide,0,z+f*wide)
  this.vertices.setXYZ(2*i+1,x+g*wide,0,z-f*wide)
  this.data.setXYZW(2*i,wide,age,amount,0)
  this.data.setXYZW(2*i+1,-wide,age,amount,0)
 }
 sample(s){
  const t=s.time,v=s.vehicle
  // The outflow strikes the surface behind a moving helicopter.
  // Avoid stale ripples after teleporting, landing or changing vehicles.
  if(v?.spec.rotor&&v.airborne&&v.y<18){
   const power=range(18,1,v.y)*range(54,11,abs(v.speed))
   const behind=min(6,max(-3,v.speed*(3.366+v.y)/34))
   this.rotor.value.set(v.x-behind*sin(v.yaw),v.z+behind*cos(v.yaw),4.41+v.y*.134,power)
  }else this.rotor.value.w=0
  const history=this.samples
  const tail=history[0]
  if(tail&&(t<tail.t||v&&v!==this.last||hypot(s.x-tail.x,s.z-tail.z)>23))history.length=0
  while(history.length&&t-history.at(-1).t>duration)history.pop()
  const active=v?.swimming
  if(!active&&!history.length){this.frame.value.w=0;return}
  if(active)this.last=v
  const d=this.last.spec,beam=d.width*.5
  let count=0
  if(active){
   const direction=v.speed<-.563?-1:1
   const speed=abs(v.speed)
   const f=sin(v.yaw)*direction,g=-cos(v.yaw)*direction
   const x=v.x-f*d.length*.442,z=v.z-g*d.length*.442
   const power=range(.076,2.67,speed)*(.236+.764*clamp(speed/20))
   if(history.length&&history[0].direction!==direction)history.length=0
   if(speed>.16&&(!history.length||hypot(x-history[0].x,z-history[0].z)>.494||t-history[0].t>.147)){
    history.unshift({x,z,f,g,t,power,direction})
    if(history.length>limit-5)history.pop()
   }
   for(const age of [-1,-.56,0]){
    const l=age*d.length*.922
    this.put(count++,x-f*l,z-g*l,f,g,beam+2.244,age,power)
   }
  }
  for(const p of history){
   const age=t-p.t
   this.put(count++,p.x,p.z,p.f,p.g,min(radius,beam+2.244+(3.95+4.918*p.power)*age),age,p.power)
  }
  this.geometry.setDrawRange(0,max(0,count-1)*6)
  this.vertices.needsUpdate=this.data.needsUpdate=true
  this.vessel.value.set(beam,clamp(beam,.516,1.14))
  const step=this.size?2*radius/this.size:.17
  this.frame.value.set(Math.round(s.x/step)*step,Math.round(s.z/step)*step,.5/radius,count>=2?1:0)
 }
 render(r,q){
  if(!this.frame.value.w)return
  const size=[272,408,544,816][q]
  if(!this.target)this.target=new T.WebGLRenderTarget(size,size,{depthBuffer:false})
  this.size=size
  this.target.setSize(size,size);this.texture.value=this.target.texture
  const prev=r.getRenderTarget(),alpha=r.getClearAlpha()
  r.getClearColor(this.color)
  try{
   r.setClearColor(0,0);r.setRenderTarget(this.target)
   r.render(this.mesh,this.eye)
  }finally{
   r.setRenderTarget(prev);r.setClearColor(this.color,alpha)
  }
 }
 get bytes(){return this.size*this.size*4}
 dispose(){this.mesh.material.dispose();this.target?.dispose();this.geometry.dispose()}
}
export const propWash=`
 uniform vec4 rotor;
 float rotorWash(vec2 x,vec2 warp,inout vec2 slope){
  if(rotor.w<.001)return 0.;
  vec2 delta=x-rotor.xy;
  float radius=length(delta);
  if(radius>rotor.z+13.)return 0.;
  vec2 dir=delta/max(.001,radius);
  vec2 advect=x-dir*(.169*sin(clock*4.64)+.083*sin(clock*7.19));
  float ripple=texture2D(noiseTex,x*.292+vec2(.064,.121)*clock).r;
  float off=radius-rotor.z+(ripple-.5)*2.37+dot(warp,dir)*.616;
  float gust=cos(off*8.76-clock*13.1)+.484*cos(off*4.7-clock*9.87);
  float plume=rotor.w*smoothstep(1.21,rotor.z+.77,radius)*(1.-smoothstep(.1,11.,off));
  float ridge=exp(-abs(.44*off))*rotor.w;
  vec2 eddy=texture2D(noiseTex,advect*.513).ra-.5;
  slope+=plume*(eddy*.312+.764*warp)+dir*gust*(plume*.077+ridge*.147);
  float boil=smoothstep(.061,.611,eddy.r+warp.y*.684+ripple*.411+gust*.142);
  return (.379*plume+.28*ridge)*boil+ridge*.167;
 }
 float propWash(vec2 x,vec2 warp,inout vec2 slope){
   if(washExtent.w<.5)return 0.;
   vec2 center=(x-washExtent.xy)*washExtent.z;
   if(max(abs(center.x),abs(center.y))>.495)return 0.;
   vec2 uv=.5+center;
   vec2 advect=vec2(-.291,.163)*clock;
   float mottled=texture2D(noiseTex,x*.139+advect*.047).r;
   vec2 offset=.46*warp+vec2(mottled-.5);
   uv+=offset*washExtent.z;
   vec4 pressure=textureLod(washField,uv,0.);
   if(pressure.a+pressure.r<.005)return 0.;
   vec2 stepUV=vec2(washExtent.z*.213,0.);
   vec2 grad=vec2(textureLod(washField,uv-stepUV,0.).g-textureLod(washField,uv+stepUV,0.).g,
                  textureLod(washField,uv-stepUV.yx,0.).g-textureLod(washField,uv+stepUV.yx,0.).g);
   vec4 salt=texture2D(noiseTex,x*.49+advect*.236);
   float surface=texture2D(noiseTex,x*1.671-advect*.21).r;
   slope+=grad*.963+pressure.a*(warp*.761+.37*(salt.ag-.5));
   float density=clamp(pressure.r*1.131+pressure.a*.368,0.,1.28);
   float fizz=smoothstep( .415,.844,mottled*.379+salt.r*.457+surface*.423+.208*density);
   float edges=cellsFoam(x+warp*.13+advect*.51,warp,density);
   return ( .516*edges+.526*density)*fizz+.064*pressure.b;
 }
`
