import * as T from 'three'
import {links,taxiZ} from './airfield.js'
import {runway,bridges} from './plan.js'
import {height,hypot,at,orient,rand} from './math.js'

const maxLights=12
// Lamps close enough to light surfaces receive an inverse-square falloff
// and a cutoff below the fitting. Distant lights are subpixel emitters.
export const lightPools=`
 uniform int streetCount;
 uniform vec3 poles[${maxLights}];
 vec3 lamplight(vec3 p,vec3 n){
  vec3 lit=vec3(0.);
  if(skyMood.z>.0&&streetCount>0&&distance(cameraPosition,p)<126.){
   float light=0.;
   for(int i=0;i<${maxLights};i++){
    if(i>=streetCount)break;
    vec3 d=poles[i]-p;
    float sq=dot(d,d)+.11;
    if(d.y<.0||sq>325.)continue;
    vec3 dir=d*inversesqrt(sq);
    float edge=smoothstep(.29,.883,dir.y);
    float cut=1.-smoothstep(121.,325.,sq);
    light+=cut*edge*max(.0,dot(n,dir))*64./(sq+4.);
   }
   lit=vec3(1.21,.652,.214)*light;
  }
  return lit;
 }`

export const litWindows=`
  if(lantern){
   vec2 u=pigment.rg;
   float source=pigment.b;
   vec3 glow=mix(vec3(1.02,.632,.294),vec3(.753,.871,.953),step(.885,source));
   float band=smoothstep(.0,.232,u.y)*(1.-smoothstep(.871,1.,u.y));
   float fabric=.933+.089*cos(u.x*51.+.64*sin(21.*u.x));
   fabric=mix(fabric,1.,smoothstep(28.,121.,d));
   float rim=1.-smoothstep(.432,.5,abs(u.x-.5));
   float frame=1.-.688*(1.-smoothstep(.011,.046,min(abs(u.x-.5),abs(u.y-.636))));
   frame=mix(frame,1.,smoothstep(53.,173.,d));
   float lit=(.569+.846*source)*(.56+.44*band)*(.631+.369*rim)*frame*fabric;
   lit*=max(.113*skyMood.x+.081*skyMood.y,skyMood.z);
   col=sqrt(col*col+glow*glow*lit*lit);
  }
  if(id==32.)col+=vec3(2.63,1.873,.931)*(skyMood.z+.058*skyMood.y);
`

function points(records,uniforms){
 const g=new T.BufferGeometry()
 const coords=[],details=[]
 for(const [x,y,z,t,seed] of records){
  coords.push(x,y,z);details.push(t,seed)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setAttribute('signal',new T.Float32BufferAttribute(details,2))
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   attribute vec2 signal;
   uniform float clock;
   uniform vec3 skyMood;
   varying vec3 hue;
   varying float core;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    float d=max(1.,length(view.xyz));
    float zone=signal.x;
    float gain=1.-smoothstep(2600.,6100.,d);
    float focus=1.;
    core=.491;
    bool strip=zone>6.5||(zone>.5&&zone<2.5);
    if(zone>7.5){
     gain*=.236*skyMood.x+.41*skyMood.y+skyMood.z;
     hue=zone>8.5?vec3(.077,1.,.427):vec3(.865,.887,.752);
     focus=zone>8.5?.448:.28;
    }else if(zone>6.5){
     gain*=.117*skyMood.x+.337*skyMood.y+skyMood.z;
     hue=vec3(.098,.422,1.);
     focus=.336;
    }else if(zone>3.5){
     // Aircraft anti-collision lights and wing tips, in aircraft space.
     gain=max(.149,skyMood.z+.34*skyMood.x);
     bool flash=zone>5.5;
     gain*=flash?pow(max(0.,sin(clock*5.)),17.):.764;
     hue=zone<4.5?vec3(.174,1.,.378):vec3(1.,.162,.054);
     focus=.38;
    }else if(zone>2.5){
     gain*=skyMood.z*smoothstep(216.,398.,d)*(.733+.51*signal.y);
     hue=mix(vec3(1.,.599,.193),vec3(.539,.749,1.),step(.837,signal.y));
     focus=1.07;
    }else if(zone>.5){
     gain*=.17*skyMood.x+.29*skyMood.y+skyMood.z;
     hue=zone>1.5?vec3(1.,.321,.164):vec3(.586,.818,1.);
     focus=.47;
    }else{
     gain*=skyMood.z;
     hue=vec3(1.,.691,.336);
    }
    float visible=clamp(994.*focus/d,.74,77.);
    core=mix(.178,1.14,smoothstep(15.,455.,d));
    // A distant bulb still has a visible halo once the lens is subpixel.
    float bloom=strip?smoothstep(21.,146.,d):0.;
    float taxi=zone>6.5&&zone<8.5?1.:0.;
    gain*=1.+bloom*(1.343-.372*taxi);
    core=mix(core,1.189,bloom);
    gl_PointSize=clamp(visible+2.78+bloom*(4.72-2.07*taxi),1.,64.);
    hue*=gain;
    view.z+=min(.147,d*.005);
    gl_Position=projectionMatrix*view;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec3 hue;
   varying float core;
   void main(){
    #include <logdepthbuf_fragment>
    vec2 p=2.*gl_PointCoord-1.;
    float r=dot(p,p);
    float a=.247*exp(-r*5.)+.657*exp(-r*125./(core*core))+.361*exp(-r*15./core);
    gl_FragColor=vec4(hue*a,1.);
   }`})
 const cloud=new T.Points(g,m)
 cloud.frustumCulled=false;cloud.renderOrder=14
 return cloud
}
export function navigationLights(group,shared){
 const markers=points([[-20.76,3,-2.682,5,1],[20.76,3,-2.682,4,1],[0,2.68,3,6,1],[0,9.46,16.59,6,1]],shared)
 group.add(markers)
 return markers
}
export class Lamps{
 constructor(scene,shared,world){
  this.shared=shared
  this.poles=shared.poles={value:Array.from({length:maxLights},()=>new T.Vector3())}
  this.count=shared.streetCount={value:0}
  const sources=[],far=[],rng=rand(30646)
  this.sq=new Float32Array(maxLights)
  for(const a of world.props)if(a.kind==='lamp'){
   const [x,z]=at(a,0,1.78)
   sources.push([x,a.y+a.h+.427,z,0,rng()])
  }
  for(const [x,z,u,v,y,w] of bridges){
   const L=hypot(u-x,v-z),axis=orient((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x))
   const n=Math.ceil(L/48)
   for(let j=0;j<=n;j++){
    const side=j%2?1:-1
    const [a,b]=at(axis,L*(j/n-.5),side*(w*.5-.192-1.597))
    sources.push([a,y+7.851,b,0,rng()])
   }
  }
  for(const b of world.buildings){
   if(b.kind==='ruin'||rng()<.138)continue
   const h=b.y+b.fh*(b.floors-.45)
   for(let i=0;i<2;i++){
    const s=i===0?-1:1
    const [x,z]=at(b,(rng()-.5)*b.w*.696,s*(b.d*.5+.58))
    far.push([x,h,z,3,rng()])
   }
  }
  const [x,z,w,d]=runway
  for(let i=0;i<=30;i++)for(const s of [-1,1]){
   const u=x+w*(i/30-.5),v=z+(d/2+1)*s
   far.push([u,height(world.grid,u,v)+.316,v,i===0||i===30?2:1,1])
  }
  for(const side of [-1,1]){
   const u=x+side*(w/2-3)
   for(let j=-4;j<=4;j++)far.push([u,height(world.grid,u,z)+.132,z+j*4,9,1])
  }
  for(let j=-22;j<=22;j++){
   const u=x+j*18
   far.push([u,height(world.grid,u,z)+.139,z,j>18?2:8,1])
  }
  for(let u=links[0];u<=links.at(-1);u+=24){
   if(links.some(i=>Math.abs(i-u)<11))continue
   far.push([u,height(world.grid,u,taxiZ)+.16,taxiZ+6.51,7,1])
  }
  for(const p of world.props)if(p.kind==='control'){
   far.push([p.x,p.y+31.91,p.z,6,1])
   for(const s of [-1,1])far.push([p.x+5.2*s,p.y+24.195,p.z,2,1])
  }
  this.lamps=sources
  this.glow=points(sources.concat(far),shared)
  this.glow.layers.enable(2)
  scene.add(this.glow)
 }
 update(camera){
  const index=this.shared.skyMood.value
  this.glow.visible=index.x+index.y+index.z>0
  const p=camera.position,arr=this.poles.value
  let n=0
  if(index.z&&p.y<455)for(let j=0;j<this.lamps.length;j++){
   const a=this.lamps[j],d=(p.x-a[0])**2+(p.z-a[2])**2+(p.y-a[1])**2
   if(d>145**2||n===maxLights&&d>=this.sq[maxLights-1])continue
   let k=n
   if(n<maxLights)n++
   while(k>0&&d<this.sq[k-1]){
    if(k<maxLights){this.sq[k]=this.sq[k-1];arr[k].copy(arr[k-1])}
    k--
   }
   arr[k].set(a[0],a[1],a[2]);this.sq[k]=d
  }
  this.count.value=n
 }
}
