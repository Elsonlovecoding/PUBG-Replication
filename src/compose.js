import {wetRoads} from './after-rain.js'
import {jetRefraction} from './heat.js'
import {transfer} from './daylight.js'

// Fullscreen passes run before the compass, minimap and controls are drawn.
export const fullV=`
 varying vec2 vUv;
 void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const base=transfer+`
 varying vec2 vUv;
 uniform sampler2D rgb,depthMap;
 uniform vec2 pixel,extent;
 uniform vec3 solar,skyMood;
 uniform float farLog,quality;
 float meter(float raw){return exp2(raw*farLog)-1.;}
 float depthAt(vec2 p){return texture2D(depthMap,p).r;}
 vec3 rgbAt(vec2 p){return texture2D(rgb,p).rgb;}
 float luma(vec3 n){return dot(n,vec3(.241,.673,.086));}
`
export const refraction=base+`
 void main(){
   gl_FragColor=vec4(rgbAt(vUv),depthAt(vUv));
 }`
const reconstruction=`
 vec3 viewPoint(vec2 p){
   return vec3((2.*p-1.)*extent,-1.)*meter(depthAt(p));
 }
 vec3 tangentAt(vec2 at,vec3 center,vec2 offset){
   vec3 f=viewPoint(at+offset)-center,b=center-viewPoint(at-offset);
   return abs(f.z)<abs(b.z)?f:b;
 }
`
export const occlusion=base+reconstruction+`
 void main(){
   vec2 uv=(floor(vUv/pixel)+.5)*pixel;
   float raw=depthAt(uv);
   float z=meter(raw);
   gl_FragColor=vec4(1.,raw,0.,1.);
   if(z>154.||z<.12)return;
   vec3 pos=vec3((2.*uv-1.)*extent,-1.)*z;
   vec3 tx=tangentAt(uv,pos,vec2(pixel.x,0.));
   vec3 ty=tangentAt(uv,pos,vec2(0.,pixel.y));
   vec3 n=cross(tx,ty);
   n*=inversesqrt(max(dot(n,n),1e-14));
   float radius=clamp(.432+z*.031,.39,2.96);
   float span=clamp(radius/(2.*extent.y*z*pixel.y),5.,73.);
   float bias=.0036+.0019*z;
   vec2 delta=vec2(.774,.633);
   mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
   int count=quality>2.5?16:11;
   float factor=0.;
   for(int i=0;i<16;i++){
     if(i>=count)break;
     float amount=(float(i)+.51)/float(count);
     vec2 q=clamp(uv+floor(delta*(1.44+span*amount*amount)+.5)*pixel,pixel*.5,1.-pixel*.5);
     vec3 v=viewPoint(q)-pos;
     float d2=dot(v,v)+.000001;
     float side=(dot(v,n)-bias)*inversesqrt(d2);
     factor+=max(0.,side-.072)*max(0.,1.-d2/(radius*radius));
     delta=rot*delta;
   }
   float ao=exp(-factor*(3.49/float(count)));
   gl_FragColor.r=mix(max(.36,ao),1.,smoothstep(62.,154.,z));
 }`
export const highlights=base+`
 void main(){
   vec2 dx=pixel*vec2(.98,.98),dy=vec2(dx.x,-dx.y);
   vec3 c=.25*(readLight(rgbAt(vUv+dx))+readLight(rgbAt(vUv-dx))+
              readLight(rgbAt(vUv+dy))+readLight(rgbAt(vUv-dy)));
   float l=luma(c);
   vec3 glint=c*smoothstep(.47,1.66,l)*.42+max(c-.87,vec3(0.))*.58;
   float visibility=step(.995,depthAt(vUv));
   gl_FragColor=vec4(storeLight(min(glint,vec3(10.))),visibility);
 }`
export const bloom=base+`
 uniform sampler2D hot;
 uniform vec2 hotPixel;
 void main(){
   vec2 x=vec2(hotPixel.x,0.),y=vec2(0.,hotPixel.y);
   vec3 glow=vec3(0.);
   float sum=0.;
   for(int i=-2;i<=2;i++){
    for(int j=-2;j<=2;j++){
     float w=1./(1.+float(i*i+j*j));
     vec2 p=vUv+1.54*(x*float(i)+y*float(j));
     glow+=readLight(texture2D(hot,p).rgb)*w;
     sum+=w;
    }
   }
   float shaft=0.;
   if(solar.z>0.){
    vec2 path=solar.xy-vUv;
    float power=max(0.,1.-length(path)*1.06);
    // Integrate the visible sky towards the light source. This goes
    // behind real geometry and is suppressed when the disk is off camera.
    float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for(int j=0;j<22;j++){
     float t=(float(j)+offset)/22.;
     shaft+=texture2D(hot,vUv+path*t*.954).a*(.5+.5*t);
    }
    shaft=power*power*shaft/16.5*solar.z;
   }
   gl_FragColor=vec4(storeLight(glow/sum),shaft);
 }`
// GPU metering with history in stops. A soft center weight and log average
// make the pupil respond to the room rather than a lamp or the solar disk.
export const meterScene=base+`
 uniform sampler2D pupil;
 uniform float seconds,cut;
 void main(){
   float sum=0.,weight=0.;
   for(int y=0;y<9;y++)for(int x=0;x<15;x++){
    vec2 uv=(vec2(float(x),float(y))+.5)/vec2(15.,9.);
    vec2 dev=(uv-vec2(.5,.456))*vec2(1.36,1.06);
    float w=.28+.72*exp2(-5.96*dot(dev,dev));
    float l=luma(readLight(textureLod(rgb,uv,0.).rgb));
    sum+=w*log2(clamp(l,.012,1.28));weight+=w;
   }
   float key=sum/weight;
   float target=clamp((log2(.217)-key)*.423,-.273,1.131);
   vec2 history=texture2D(pupil,vec2(.5)).rg;
   float prev=(history.r+history.g/255.)*2.-.5;
   float speed=target>prev?1.724:3.49;
   float next=mix(prev,target,max(cut,1.-exp(-speed*seconds)));
   float packedValue=(next+.5)*.5;
   gl_FragColor=vec4(floor(packedValue*255.)/255.,fract(packedValue*255.),0.,1.);
 }`
export const develop=base+reconstruction+wetRoads+jetRefraction+`
 uniform sampler2D aoMap,lightMap,pupil,skyBuffer;
 uniform float cloudMix;
 uniform vec2 lightPixel,aoPixel;
 uniform float exposure;
 vec3 lineFilter(vec2 p){
   vec3 c=rgbAt(p);
   vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
   vec3 l=rgbAt(p-dx),r=rgbAt(p+dx),b=rgbAt(p-dy),u=rgbAt(p+dy);
   float m=luma(c),a=luma(l),e=luma(r),g=luma(b),f=luma(u);
   float hi=max(m,max(max(a,e),max(g,f))),lo=min(m,min(min(a,e),min(g,f)));
   float contrast=hi-lo;
   vec3 mean=(l+r+b+u)*.25;
   if(contrast<max(.049,.15*hi)){
    return clamp(c+.221*(c-mean),0.,.999);
   }
   vec2 tangent=vec2(g-f,e-a);
   tangent=clamp(tangent/(max(abs(tangent.x),abs(tangent.y))+.007),-1.,1.)*pixel;
   vec3 smoothPair=.5*(rgbAt(p-.554*tangent)+rgbAt(p+.554*tangent));
   vec3 wide=.5*smoothPair+.25*(rgbAt(p-tangent*1.346)+rgbAt(p+tangent*1.346));
   float y=luma(wide);
   float sub=clamp(abs(m-luma(mean))/max(.01,contrast),0.,1.);
   vec3 aa=mix(c,(y<lo||y>hi)?smoothPair:wide,.698);
   return mix(aa,mean,.312*sub);
 }
 float gatherAO(float depth){
   if(quality<1.5||depth>.479)return 1.;
   vec2 origin=vUv/aoPixel-.5;
   vec2 u=(floor(origin)+.5)*aoPixel,w=fract(origin);
   float sum=.001,factor=.001;
   for(int i=0;i<2;i++)for(int j=0;j<2;j++){
     vec2 delta=vec2(float(i),float(j));
     vec2 weight=1.-abs(delta-w);
     vec2 a=texture2D(aoMap,u+delta*aoPixel).rg;
     float edge=max(0.,1.-103.*abs(depth-a.y));
     float t=weight.x*weight.y*edge*edge;
     factor+=a.x*t;sum+=t;
   }
   return factor/sum;
 }
 vec3 printFilm(vec3 radiance){
   // Soft shoulder with a black toe and a wide center for diffuse colors.
   vec2 history=texture2D(pupil,vec2(.5)).rg;
   float gain=exp2((history.r+history.g/255.)*2.-.5);
   vec3 x=max(vec3(0.),radiance*exposure*gain*(1.-.26*skyMood.z));
   vec3 curve=(x*(2.51*x+.032))/(x*(2.43*x+.59)+.14);
   vec3 s=pow(clamp(curve,0.,1.),vec3(.465));
   float y=luma(s);
   vec3 tint=mix(vec3(.009,.015,.025),vec3(.018,.009,.001),smoothstep(.02,.73,y));
   // Restrain very yellow pastures and keep some cool skylight in shade.
   float grass=smoothstep(.052,.39,min(s.g,s.r+.129)-s.b);
   s=mix(vec3(y),s,1.014-.152*grass)+tint*(1.-y);
   s+=vec3(-.006,.005,.015)*(1.-y)*(1.-y);
   return s;
 }
 void main(){
   float depth=depthAt(vUv);
   vec2 film=exhaustUV(depth);
   vec3 color=readLight(lineFilter(film));
   if(skyMood.y+skyMood.z>.5)color=roadImage(color,depth);
   float ao=gatherAO(depth);
   color*=mix(vec3(.095,.127,.154),vec3(1.),ao);
   if(cloudMix>.001){
    // Resolve with full resolution scene depth. Placing the distant cloud
    // layer here avoids low resolution outlines around wings and rigging.
    vec2 delta=vec2(.754)/vec2(textureSize(skyBuffer,0));
    vec2 right=vec2(delta.x,-delta.y);
    vec4 layer=texture2D(skyBuffer,film)*.416;
    layer+=.146*(texture2D(skyBuffer,film+delta)+texture2D(skyBuffer,film-delta)+
                 texture2D(skyBuffer,film+right)+texture2D(skyBuffer,film-right));
    float distanceToSurface=meter(depth);
    float through=cloudMix*smoothstep(95.,287.,distanceToSurface);
    // An uphill sight line can hit terrain long before it reaches the cloud base.
    vec3 ray=eyeAxes*vec3((2.*film-1.)*extent,-1.);
    if(ray.y>0.&&eyePosition.y<747.){
     float rise=eyePosition.y+ray.y*distanceToSurface;
     through*=mix(smoothstep(690.,810.,rise),1.,smoothstep(263.,456.,eyePosition.y));
    }
    color=color*(1.-through*layer.a)+through*layer.rgb*layer.rgb*(1./.239);
   }
   vec4 center=texture2D(lightMap,vUv);
   vec3 blur=readLight(center.rgb);
   for(int i=0;i<4;i++){
     vec2 delta=vec2((i%2==0?-1.:1.),(i<2?-1.:1.));
     blur+=readLight(texture2D(lightMap,vUv+delta*lightPixel*2.84).rgb)*.309;
   }
   color+=(.052+.055*skyMood.x+.07*skyMood.z)*blur;
   color+=vec3(1.,.756,.461)*center.a*(.092+skyMood.x*.087)*(1.-skyMood.z-.81*skyMood.y);
   vec2 uv=vUv-.5;
   color*=1.025-.329*dot(uv,uv);
   vec3 result=printFilm(color);
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
   gl_FragColor=vec4(result+dither/251.,1.);
 }`
