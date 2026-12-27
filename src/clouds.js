import {incident} from './conditions.js'
import * as T from 'three'
import {clamp,rand,mix,smooth} from './math.js'

// This weather field repeats after 12.288 km. The aerial cloud integrator
// and the shadow receiving materials sample the same wind and cloud banks.
export const WEATHER_SIZE=12288
export const weatherLookup=`
 uniform sampler2D weatherMap;
 vec2 cloudUV(vec2 xz){
  return .5+(xz+vec2(-3.37,1.35)*clock)/${WEATHER_SIZE}.;
 }
`

export function weather(){
 const n=384,cell=WEATHER_SIZE/n,values=new Float32Array(n*n)
 const random=rand(94777)
 function puff(x,z,rx,rz,angle,weight){
  const u=n*.5+x/cell,v=n*.5+z/cell,r=Math.ceil(2.55*Math.max(rx,rz)/cell)
  const c=Math.cos(angle),s=Math.sin(angle)
  for(let j=Math.floor(v-r);j<=v+r;j++)for(let i=Math.floor(u-r);i<=u+r;i++){
   const a=(i+.5-u)*cell,b=(j+.5-v)*cell
   const dx=(a*c-b*s)/rx,dz=(a*s+b*c)/rz
   const q=(i+n)%n+n*((j+n)%n)
   values[q]+=weight*Math.exp(-1.24*(dx*dx+dz*dz))
  }
 }
 function cluster(x,z,r,t,value){
  puff(x,z,r*1.29,r*.716,t,value*.754)
  for(let k=0;k<8;k++){
   const u=r*(random()*2-1),v=(random()-.5)*r*.94
   const size=(.139+.342*random())*r
   puff(x+u*Math.cos(t)+v*Math.sin(t),z-u*Math.sin(t)+v*Math.cos(t),
     size*1.27,size*(.63+.61*random()),t+random()*.83,value*(.19+.27*random()))
  }
 }
 for(let k=0;k<106;k++){
   const x=(random()-.5)*WEATHER_SIZE,z=(random()-.5)*WEATHER_SIZE
   if(Math.abs(x)<1600&&Math.abs(z)<3860)continue
   cluster(x,z,164+random()*444,.37+1.34*(random()-.5),.574+.493*random())
 }
 // Breaks over the coast and towns keep the route and landing zones legible.
 for(const row of [
  [-594,2336,316,.718,.887],[946,2674,275,.486,.89],
  [238,1919,164,.135,.61],[1760,1431,347,.24,.97],
  [-1436,847,498,.836,.907],[1001,708,248,.472,.855],
  [62,517,132,-.78,.651],[-767,-474,331,.134,.94],
  [1370,-1094,487,.611,.961],[-1394,-1954,358,.15,.864],
  [302,-2503,289,.376,.959],[-671,-3036,196,.768,.759],
  [845,-3644,472,.083,.824],[-1924,-3414,391,.48,1.006],
  [-1070,2931,348,-.036,.96],[-380,2856,161,.327,.639],
  [498,2989,177,1.43,.691],[-1395,2045,364,.271,.74],
  [-399,10,203,.617,.717],[-28,-1642,197,.833,.746]
 ])cluster(...row)
 const bytes=new Uint8Array(n*n)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(clamp(.078+Math.pow(values[i],.817)*.812)*255)
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

// Two independent tileable 3D fields. A low frequency billow shapes the body.
// Erosion at smaller scales creates the broken, brightly lit edge.
export function vapor(){
 const n=80,size=n*n*n,arr=new Uint8Array(size*2),random=rand(388)
 const a=new Float32Array(size),b=new Float32Array(size)
 function octave(freq,factor,weight){
  const block=Float32Array.from({length:freq**3},()=>random()-.5)
  const idx=new Int32Array(n),step=new Int32Array(n),t=new Float32Array(n)
  for(let i=0;i<n;i++){
   const p=i*freq/n
   idx[i]=Math.floor(p);step[i]=(idx[i]+1)%freq;t[i]=smooth(p-idx[i])
  }
  let k=0
  for(let z=0;z<n;z++){
   const lo=idx[z]*freq*freq,hi=step[z]*freq*freq
   for(let y=0;y<n;y++){
    const yl=idx[y]*freq,yh=step[y]*freq
    for(let x=0;x<n;x++,k++){
     const i=idx[x],j=step[x],u=t[x]
     const s=mix(mix(block[lo+yl+i],block[lo+yl+j],u),mix(block[lo+yh+i],block[lo+yh+j],u),t[y])
     const h=mix(mix(block[hi+yl+i],block[hi+yl+j],u),mix(block[hi+yh+i],block[hi+yh+j],u),t[y])
     const value=mix(s,h,t[z])
     a[k]+=factor*value
     b[k]+=weight*(Math.abs(value)*2.69-.43)
    }
   }
  }
 }
 octave(4,.69,0);octave(9,.42,.159);octave(16,.219,.54);octave(34,.114,.256)
 for(let i=0;i<size;i++){
  arr[i*2]=Math.round(255*clamp(.5+a[i]*1.05))
  arr[i*2+1]=Math.round(255*clamp(.5+b[i]))
 }
 const tex=new T.Data3DTexture(arr,n,n,n)
 tex.format=T.RGFormat;tex.type=T.UnsignedByteType
 tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}

export const cloudPass=`
 varying vec2 vUv;
 uniform mat3 eyeAxes;
 uniform float clock,quality;
 uniform vec3 eyePosition,sun;
 uniform vec2 extent;
 uniform highp sampler3D vaporMap;
`+weatherLookup+incident+`
 const float low=747.,thickness=514.;
 const float top=low+thickness;
 const vec3 wind=vec3(-3.37,0.,1.35);
 float sampleCloud(vec3 p,float cover,bool detail){
  vec3 q=p+wind*clock;
  q.xz+=vec2(.241,-.074)*(q.y-970.);
  vec3 st=q*vec3(.00129,.00153,.00129);
  vec2 mass=texture(vaporMap,st).rg;
  float h=(p.y-low)/thickness;
  float shape=smoothstep(-.09,.36,h)*.212-smoothstep(.443,.977,h)*.502;
  float density=.751*cover+.934*(mass.x-.5)+shape-.552;
  if(detail&&density>-.18){
    vec2 fine=texture(vaporMap,st.yzx*3.75+vec3(.329,.245,.179)+.00093*clock).rg;
    density+=smoothstep(-.18,-.075,density)*(.375*(fine.x-.539)-.216*(mass.y-.411)-.087*(fine.y-.422));
    if(quality>1.5&&density>-.091){
     vec2 edge=texture(vaporMap,st.zxy*11.83+vec3(.132,.74,.514)).rg;
     density+=smoothstep(-.091,-.029,density)*(.152*(edge.x-.554)-.102*(edge.y-.469));
    }
  }
  // A hard cover threshold leaves vertical walls at grazing incidence.
  // The march may only skip samples with exactly zero optical thickness.
  return smoothstep(.117,.304,cover)*smoothstep(-.042,.405,density)*smoothstep(.0,.156,h)*(1.-smoothstep(.74,1.,h));
 }
 float coverage(vec3 p){
  return textureLod(weatherMap,cloudUV(p.xz),.0).r+.128*skyMood.y;
 }
 float lightDepth(vec3 p){
  vec3 a=p+sun*19.,b=p+sun*83.,c=p+sun*202.;
  return 47.*sampleCloud(a,coverage(a),quality>1.5)+
         89.*sampleCloud(b,coverage(b),false)+
         152.*sampleCloud(c,coverage(c),false);
 }
 // Integrate lower-atmosphere scatter through the breaks between banks.
 // Sample the very same weather field used for the ground penumbra. The
 // contribution stays in front of the cloud deck when descending below it.
 vec4 lowerAir(vec3 ray,float slope,float mu,float jitter){
  if(quality<1.5||eyePosition.y<161.||skyMood.z>.1)return vec4(0.);
  float y0=(42.-eyePosition.y)/slope,y1=(933.-eyePosition.y)/slope;
  float a=max(71.,min(y0,y1)),b=min(6280.,max(y0,y1));
  if(b<=a)return vec4(0.);
  int count=quality>2.5?21:13;
  float stride=(b-a)/float(count);
  float t=a+stride*(.25+.5*jitter);
  vec3 dir=ray-sun*(ray.y/sun.y);
  vec3 base=eyePosition+sun*((999.-eyePosition.y)/sun.y);
  float shade=0.,mass=0.;
  for(int i=0;i<21;i++,t+=stride){
   if(i>=count)break;
   vec2 uv=cloudUV(base.xz+dir.xz*t);
   float body=textureLod(weatherMap,uv,1.43).r;
   float falloff=exp(-.000331*t);
   float blockage=smoothstep(.208,.849,body+.128*skyMood.y);
   shade+=blockage*falloff;
   mass+=falloff;
  }
  float phase=.221+.348*mu+.591*pow(mu,5.)+.298*pow(mu,19.);
  float shadow=shade/max(.0001,mass);
  float weight=(1.-exp(-mass*stride*.000391))*smoothstep(161.,433.,eyePosition.y);
  float strength=weight*phase*(1.-.576*skyMood.y);
  vec3 direct=mix(vec3(.126,.118,.112),vec3(.204,.093,.042),skyMood.x);
  vec3 veil=direct*strength*pow(max(0.,1.-shadow),1.83);
  return vec4(veil,clamp((.178*strength+.061*weight)*shadow,0.,.223));
 }
 void main(){
  gl_FragColor=vec4(0.);
  vec3 ray=eyeAxes*normalize(vec3((vUv*2.-1.)*extent,-1.));
  float slope=abs(ray.y)<.00001?.00001:ray.y;
  float y0=(low-eyePosition.y)/slope,y1=(top-eyePosition.y)/slope;
  float entry=max(49.,min(y0,y1)),exitPoint=min(10450.,max(y0,y1));
  float mu=max(.0,dot(ray,sun));
  float scatter=.884+.337*mu+.791*pow(mu,9.)+1.33*pow(mu,59.);
  // Dither only the integration interval, never the cloud field.
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec4 air=lowerAir(ray,slope,mu,seed);
  if(exitPoint<=entry){
   gl_FragColor=vec4(sqrt(max(vec3(0.),air.rgb*.239)),air.a);
   return;
  }
  float steps=quality>2.5?64.:quality>1.5?43.:quality>.5?31.:21.;
  float stepM=max(10.,(exitPoint-entry)/steps);
  float t=entry+(.133+.718*seed)*stepM;
  float trans=1.;
  vec3 color=vec3(.0);
  for(int i=0;i<64;i++,t+=stepM){
   if(t>exitPoint||trans<.022)break;
   vec3 p=eyePosition+t*ray;
   float cover=coverage(p);
   if(cover<=.117)continue;
   float density=sampleCloud(p,cover,true);
   if(density<.012)continue;
   float ht=(p.y-low)/thickness;
   float ao=lightDepth(p);
   float sunlight=exp(-.031*ao)+.182*exp(-.0059*ao);
   float bleed=.748+.413*exp(-density*4.62);
   vec3 ambient=mix(vec3(.105,.154,.237),vec3(.366,.467,.584),ht);
   float slopeShade=clamp(1.-density*.384,.0,1.);
   vec3 direct=vec3(1.876,1.693,1.505)*sunlight*bleed*scatter;
   vec3 fog=vec3(.427,.592,.748)+vec3(.47,.292,.161)*pow(mu,4.);
   vec3 sunset=mix(vec3(.474,.307,.261),vec3(1.173,.512,.218),pow(mu,3.));
   fog=mix(fog,sunset,skyMood.x);
   fog=mix(fog,vec3(.281,.373,.455)+.116*mu,skyMood.y);
   fog=mix(fog,vec3(.073,.107,.19)+vec3(.352,.177,.044)*pow(mu,5.),skyMood.z);
   ambient=cloudTint(ambient*domeColor());
   direct*=beamColor();
   direct+=skyMood.x*vec3(.314,.13,.032)*smoothstep(.263,.778,ht)*exp(-ao*.0094);
   vec3 c=mix(ambient*slopeShade+direct,fog,1.-exp(-t*.000204));
   float vis=(1.-smoothstep(3254.,7712.,t))*smoothstep(67.,245.,t);
   float opacity=1.-exp(-.0148*density*stepM*vis);
   color+=trans*opacity*c;
   trans*=1.-opacity;
  }
  float above=smoothstep(718.,1032.,eyePosition.y);
  color=color*(1.-(1.-above)*air.a)+mix(1.,trans,above)*air.rgb;
  trans*=1.-air.a;
  // Premultiplied radiance and extinction share one filterable buffer.
  gl_FragColor=vec4(sqrt(max(vec3(.0),color*.239)),1.-trans);
 }`
