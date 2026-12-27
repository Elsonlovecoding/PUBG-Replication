import * as T from 'three'
import {Lamps,lightPools} from './lamps.js'
import {incident} from './conditions.js'
import {transfer} from './daylight.js'
import {Fixtures} from './fixtures.js'
import {weather,weatherLookup} from './clouds.js'
import {signs} from './signs.js'
import {N} from './plan.js'
import {clamp,rand,noise,min,max} from './math.js'
export const sunDir=new T.Vector3(-.69,.85,.43).normalize()
export const U=value=>({value})
export const vary=`
 varying vec3 P,N;
 uniform vec3 sun;
 uniform float clock;
 uniform float grade;
`
export const lighting=`
 #include <logdepthbuf_pars_fragment>
 #include <common>
 #include <packing>
 #include <shadowmap_pars_fragment>
 uniform bool receiveShadow;
 #include <shadowmask_pars_fragment>
`
export const shadowV=`
 #include <logdepthbuf_pars_vertex>
 #include <common>
 #include <shadowmap_pars_vertex>
`
export const cast=`
 vec4 worldPosition=vec4(P,1.);
 vec3 transformedNormal=mat3(viewMatrix)*N;
 #include <shadowmap_vertex>
 gl_Position=projectionMatrix*viewMatrix*worldPosition;
 #include <logdepthbuf_vertex>
`
export const air=transfer+weatherLookup+incident+lightPools+`
 uniform sampler2D noiseTex;
 uniform vec3 bootL,bootR;
 uniform vec4 hull,chassis,drivingLight;
 float contactHull(vec3 p){
   if(chassis.z<.001||abs(p.y-chassis.w)>1.3)return 1.;
   vec2 diff=p.xz-hull.xy;
   vec2 corner=abs(vec2(dot(diff,hull.zw),dot(diff,vec2(-hull.w,hull.z))))-chassis.xy;
   float q=length(max(corner,vec2(0.)));
   return 1.-chassis.z*(1.-smoothstep(.0,.89,q))*(1.-smoothstep(.155,1.3,abs(p.y-chassis.w)));
 }
 float contactShade(vec3 p){
   vec3 a=p-bootL,b=p-bootR;
   a.y*=2.74;b.y*=2.74;
   float r=min(dot(a,a),dot(b,b));
   return chassis.z>0.?contactHull(p):r>.62?1.:1.-.354*exp(-r*29.)-.139*exp(-r*5.3);
 }
 float cloudCover(vec3 p){
   vec2 shift=sun.xz*(max(0.,999.-p.y)/sun.y);
   vec2 uv=cloudUV(p.xz+shift);
   float mass=textureLod(weatherMap,uv,1.433).r;
   float turbulence=texture2D(noiseTex,uv*2.467).r;
   return smoothstep(.26,.877,mass+.247*(turbulence-.5));
 }
 vec3 fogColor(vec3 dir){
   float sf=max(dot(sun,dir),0.);
   float h=smoothstep(20.,1510.,cameraPosition.y);
   float sunward=pow(sf,4.);
   vec3 clear=mix(vec3(.765,.85,.905),vec3(.635,.775,.886),h)+vec3(.335,.192,.08)*sunward;
   vec3 amber=mix(vec3(.885,.666,.523),vec3(.654,.583,.598),h)+vec3(.855,.45,.138)*sunward;
   vec3 rain=mix(vec3(.692,.763,.791),vec3(.537,.621,.707),h)+vec3(.133,.116,.097)*sunward;
   vec3 dusk=mix(vec3(.399,.439,.575),vec3(.233,.312,.468),h)+vec3(.509,.224,.067)*sunward;
   return mix(mix(mix(clear,amber,skyMood.x),rain,skyMood.y),dusk,skyMood.z);
 }
 vec3 atmosphereAt(vec3 color,vec3 pos){
   vec3 v=pos-cameraPosition;
   float d=length(v);
   vec3 dir=v/max(.01,d);
   float h=smoothstep(50.,1750.,abs(cameraPosition.y));
   float layer=1.-smoothstep(90.,1620.,pos.y);
   float cloud=cloudCover(pos)*(1.-smoothstep(724.,1270.,pos.y));
   vec3 sunlight=color*(1.-cloud*vec3(.338,.298,.226)*(1.+skyMood.x*.269-.651*skyMood.y-.719*skyMood.z));
   // Integrate a shallow band of sea mist separately from the clearer air above.
   float density=mix(.000325,.000137,h)*(.58+.42*layer);
   float seaHaze=exp2(-max(0.,(cameraPosition.y+pos.y)*.009))*.000086;
   float tau=pow(max(.0000001,d*(density+seaHaze)*(1.+.194*skyMood.x+.692*skyMood.y+.221*skyMood.z)),1.22);
   vec3 beta=vec3(.853,1.017,1.186);
   float front=max(0.,dot(sun,dir));
   vec3 haze=mix(vec3(.421,.581,.719)+vec3(.348,.225,.106)*pow(front,5.),fogColor(dir),smoothstep(.18,1.75,tau));
   vec3 amberHaze=vec3(.573,.415,.403)+vec3(.609,.281,.076)*pow(front,3.);
   vec3 deepHaze=vec3(.189,.243,.384)+vec3(.294,.114,.061)*pow(front,5.);
   vec3 fog0=mix(amberHaze,deepHaze,skyMood.z);
   haze=mix(haze,mix(fog0,fogColor(dir),smoothstep(.115,1.49,tau)),skyMood.x+skyMood.z);
   haze=mix(haze,mix(vec3(.36,.464,.522),fogColor(dir),smoothstep(.184,1.44,tau)),skyMood.y);
   vec3 tr=exp(-beta*tau);
   return mix(haze,sunlight,tr);
 }
 vec3 aerial(vec3 c,vec3 p){return record(atmosphereAt(c,p));}
 vec3 diffuseSky(vec3 c,vec3 n,float shade,vec3 where){
   float facing=max(0.,dot(n,sun));
   vec3 sky=mix(vec3(.147,.128,.117),vec3(.283,.367,.463),clamp(.49+.51*n.y,0.,1.));
   vec3 bounce=vec3(.058,.037,.021)*max(0.,-n.y+.422);
   sky*=domeColor();bounce*=domeColor();
   vec3 direct=vec3(1.69,1.43,1.131)*shade*facing*beamColor();
   if(drivingLight.x>.5){
    // Two headlights with a cutoff above the driver's line of sight.
    vec2 local=where.xz-hull.xy;
    float forward=dot(local,hull.zw)-chassis.x*1.16;
    if(forward>0.&&forward<35.){
     float across=abs(dot(local,vec2(-hull.w,hull.z)))-chassis.y*.816;
     float up=where.y-chassis.w-drivingLight.y-drivingLight.z*forward;
     vec2 offset=vec2(across,up)*vec2(1.193,2.3)/(.916+forward*.339);
     float beam=(1.-smoothstep(.074,.791,up))*exp(-dot(offset,offset));
     beam*=.138+max(.0,dot(n,normalize(vec3(-hull.z*forward,-up,-hull.w*forward))));
     direct+=vec3(1.286,1.043,.736)*beam*7.66/(1.+forward*forward*.043);
    }
   }
   return c*sqrt(sky+bounce+direct+lamplight(where,n));
 }
 float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
`
function data(arr,n,type=T.RGBAFormat,repeat=false,mips=true){
 const t=new T.DataTexture(arr,n,n,type)
 t.magFilter=T.LinearFilter
 t.minFilter=mips?T.LinearMipMapLinearFilter:T.LinearFilter
 t.generateMipmaps=mips
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.needsUpdate=true
 return t
}
function makeNoise(){
 const arr=new Uint8Array(256*256*4)
 const random=rand(19228)
 for(let i=0;i<65536;i++){
  const x=i%256,z=i>>8
  // Make a tiled spectrum by wrapping the noise lattice at integral octaves.
  const periodic=(freq)=>{
   const u=x/256,v=z/256
   return ((1-u)*noise(u*freq+3,v*freq+2)+u*noise((u-1)*freq+3,v*freq+2))*(1-v)+
     ((1-u)*noise(u*freq+3,(v-1)*freq+2)+u*noise((u-1)*freq+3,(v-1)*freq+2))*v
  }
  arr[i*4]=clamp(128+periodic(7)*94+periodic(17)*56+periodic(38)*31+periodic(79)*17+random()*11,0,255)
  arr[i*4+1]=random()*255;arr[i*4+2]=random()*255;arr[i*4+3]=clamp(128+periodic(42)*130+periodic(93)*64,0,255)
 }
 return data(arr,256,T.RGBAFormat,true)
}
// Periodic deep water slope field. Every mode has integer wave counts
// across the tile, so crossed bands can slide freely without edge seams.
// Summing gradients keeps the two components physically correlated.
function oceanSlopes(){
 const rng=rand(80464),x=new Float32Array(65536),z=new Float32Array(65536)
 const table=Float32Array.from({length:256},(_,i)=>Math.sin(i*Math.PI/128))
 for(let i=0;i<39;i++){
  const phi=.93+(rng()+rng()-1)*1.57,cycles=4+25*rng()**1.87
  const k=Math.round(Math.cos(phi)*cycles),l=Math.round(Math.sin(phi)*cycles)
  const amp=(.74+.52*rng())/Math.hypot(k,l),dx=k*amp,dz=l*amp
  let phase=Math.floor(rng()*256)
  for(let row=0;row<256;row++){
   let f=phase+row*l
   for(let col=0,j=row*256;col<256;col++,j++,f+=k){
    const slope=table[f&255]
    x[j]+=dx*slope;z[j]+=dz*slope
   }
  }
 }
 const buf=new Uint8Array(131072)
 for(let i=0;i<x.length;i++){
  buf[i*2]=clamp(128+x[i]*14.2,0,255)
  buf[i*2+1]=clamp(128+z[i]*14.2,0,255)
 }
 const tex=data(buf,256,T.RGFormat,true)
 tex.anisotropy=4
 return tex
}
// The GPU only needs a single channel for these detail maps. Retain the
// original resolution and release the browser's temporary RGBA decode.
function scalarTexture(image,channel){
 const c=document.createElement('canvas')
 const w=c.width=image.width,h=c.height=image.height
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0)
 const values=ctx.getImageData(0,0,w,h).data
 const pixels=new Uint8Array(w*h)
 for(let i=0;i<pixels.length;i++)pixels[i]=values[i*4+channel]
 c.width=c.height=1
 const tex=data(pixels,w,T.RedFormat,true)
 tex.image.height=h;tex.flipY=true
 return tex
}
export async function materials(){
 const images=__IMAGES__,tex={}
 await Promise.all(Object.entries(images).map(async([key,data])=>{
   const image=new Image()
   image.src=data;await image.decode()
   if(key==='leaves'){tex.sprays=U(image);return}
   const channel={bark:0,crag:0,cracks:0,asphalt:1,turf:1,sand:0,salt:0,roof:0}[key]
   const t=channel!==undefined?scalarTexture(image,channel):new T.Texture(image)
   t.needsUpdate=true;t.wrapS=T.RepeatWrapping
   if(key!=='sky'){
    t.wrapT=T.RepeatWrapping;t.anisotropy=4
    if(key==='bark')t.wrapT=t.wrapS=T.MirroredRepeatWrapping
   }
   else{t.generateMipmaps=false;t.minFilter=T.LinearFilter}
   tex[key+'Tex']=U(t)
 }))
 // Pair equal-sized scalar images. They keep separate UVs and mip chains
 // while using a single texture unit even on minimum-spec WebGL 2 hardware.
 for(const [a,b] of [['asphaltTex','sandTex'],['cracksTex','cragTex']]){
   const {width,height,data:r}=tex[a].value.image,g=tex[b].value.image.data
   if(r.length!==g.length)throw new Error('Material size mismatch')
   const rg=new Uint8Array(r.length*2)
   for(let i=0;i<r.length;i++){rg[i*2]=r[i];rg[i*2+1]=g[i]}
   const combined=data(rg,width,T.RGFormat,true)
   combined.image.height=height;combined.flipY=true;combined.anisotropy=4
   tex[a]=U(combined);delete tex[b]
 }
 tex.weatherMap=U(weather());tex.noiseTex=U(makeNoise());tex.signTex=U(signs());tex.slopeMap=U(oceanSlopes())
 return tex
}
export class Lighting{
 constructor(renderer,scene,world,tex){
  this.renderer=renderer;this.sky=0
  // Use square-root depth encoding for finer steps in the shallows.
  // Sample this texture at the same half-texel centers as the terrain survey.
  const shore=new Uint8Array(N*N),roads=new Uint8Array(N*N),cover=world.cover
  for(let i=0;i<roads.length;i++){
    roads[i]=world.masks[i*4+3]
    shore[i]=Math.round(Math.sqrt(Math.max(0,1-world.grid[i]))*32)
  }
  this.shared={...tex,drivingLight:U(new T.Vector4()),hull:U(new T.Vector4()),chassis:U(new T.Vector4()),surroundings:U(null),probe:U(new T.Vector4()),bootL:U(new T.Vector3()),bootR:U(new T.Vector3()),sun:U(sunDir.clone()),skyMood:U(new T.Vector3()),clock:U(0),grade:U(2),bather:U(new T.Vector4()),wake:U(new T.Vector4()),roads:U(data(roads,N,T.RedFormat,false,false)),masks:U(data(cover,1025,T.RGBAFormat)),crops:U(data(world.tint,1025,T.RGBAFormat,false,false)),shoal:U(data(shore,N,T.RedFormat,false,false)),inspect:U(0)}
  this.lamps=new Lamps(scene,this.shared,world)
  this.fixtures=new Fixtures(this.shared)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  let sun=this.sun=new T.DirectionalLight(0xffebcd,3.96)
  this.ambient=new T.HemisphereLight(0xc4ddff,0xb79c7f,1.16)
  scene.add(sun,sun.target,this.ambient);sun.castShadow=true
  for(const layer of [1,2]){sun.layers.enable(layer);this.ambient.layers.enable(layer)}
  sun.shadow.normalBias=.024;sun.shadow.bias=-.00013
  this.right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),sunDir).normalize()
  this.up=new T.Vector3().crossVectors(sunDir,this.right).normalize()
  this.aim=new T.Vector3()
  this.setQuality(2)
 }
 setQuality(q){
  this.shared.grade.value=q
  this.radius=[21,31,36,48][q]
  const shadow=this.sun.shadow,r=this.radius,n=[768,1152,1408,2048][q]
  if(shadow.mapSize.x!==n){
   if(shadow.map){shadow.map.dispose();shadow.map=null}
   shadow.mapSize.setScalar(n);this.renderer.shadowMap.needsUpdate=true
  }
  Object.assign(shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.5,far:280})
  shadow.camera.updateProjectionMatrix()
 }
 update(sim,camera,actor){
  this.lamps.update(camera)
  const v=sim.vehicle
  this.shared.drivingLight.value.x=0
  if(v){
   const d=v.spec
   if(v.lights)this.shared.drivingLight.value.set(1,d.air?1.22:d.bike?.92:d.boat?.68:d.height*.429,v.pitch-.061,0)
   this.shared.hull.value.set(v.x,v.z,Math.sin(v.yaw),-Math.cos(v.yaw))
   this.shared.chassis.value.set(d.length*.401,d.width*.397,v.swimming||v.airborne?0:d.air?.271:d.bike?.346:.543,v.y)
  }else this.shared.chassis.value.z=0
  if(sim.grounded&&!sim.swimMode&&!v){
   actor.b.FootL.localToWorld(this.shared.bootL.value.set(0,-.097,.056))
   actor.b.FootR.localToWorld(this.shared.bootR.value.set(0,-.097,.056))
  }else{
   this.shared.bootL.value.set(0,-1000,0);this.shared.bootR.value.set(0,-1000,0)
  }
  this.shared.clock.value=sim.time%16000
  const wet=sim.swimMode?1:sim.onFoot&&sim.y<.11?clamp(.21-sim.y,0,.62):0
  this.shared.bather.value.set(sim.x,sim.z,Math.sin(sim.face),-Math.cos(sim.face))
  this.shared.wake.value.set(sim.entryX,sim.entryZ,sim.swimMode&&sim.splash?sim.age:9,wet*(.29+.71*clamp(sim.pace*.49)))
  const s=this.sun,p=this.aim.set(sim.x,sim.y+1,sim.z)
  if(sim.agl<90){
   p.x+=Math.sin(sim.yaw)*this.radius*.23;p.z-=Math.cos(sim.yaw)*this.radius*.23
  }
  const step=this.radius*2/s.shadow.mapSize.x
  for(let axis of [this.right,this.up]){
    let v=p.dot(axis);p.addScaledVector(axis,Math.round(v/step)*step-v)
  }
  s.position.copy(p).addScaledVector(this.shared.sun.value,140);s.target.position.copy(p)
  this.renderer.shadowMap.needsUpdate=true
 }
 shader(vertexShader,fragmentShader,options={}){
  return new T.ShaderMaterial({vertexShader,fragmentShader,lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...this.shared},...options})
 }
}
