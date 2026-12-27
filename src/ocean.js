import * as T from 'three'
import {Keel,propWash} from './keel.js'
import {vary,air,cast,lighting,shadowV,U} from './light.js'
import {dome} from './daylight.js'
import {bubbles,disturbance} from './foam.js'
import {waveGrid,bathymetry,waveVary,displacement} from './waves.js'
import {bridges} from './plan.js'

const waterVertex=vary+shadowV+displacement+`
 void main(){oceanVertex();`+cast+`}`
const waterFragment=vary+lighting+air+dome+bathymetry+waveVary+disturbance+propWash+`
 uniform sampler2D slopeMap,mirrorMap,belowMap,asphaltTex;
 uniform mat4 mirrorClip;
 uniform vec2 mirrorState,pixelSize;
 uniform float farLog;
 vec2 ourUv(vec2 p){return clamp(p,vec2(.002),vec2(.998));}
 float interior(vec2 p){
   vec2 t=min(p,1.-p);
   return smoothstep(.0,.047,min(t.x,t.y));
 }
 // A reflection cone intercepts the same moving layer as the cloud march.
 // Filter over a larger footprint for distant facets and glancing rays.
 vec3 cloudImage(vec3 sky,vec3 ray,vec3 reflectedRay,float dist){
   vec3 r=mix(reflectedRay,vec3(ray.x,-ray.y,ray.z),mix(.35,.72,smoothstep(47.,1490.,dist)));
   if(r.y<.128||grade<.5)return sky;
   vec2 uv=cloudUV(P.xz+r.xz*(962./r.y));
   float lod=1.22+1.38*(1.-r.y)+.42*smoothstep(300.,4207.,dist);
   float mass=textureLod(weatherMap,uv,lod).r+.125*skyMood.y;
   float puff=smoothstep(.218,.759,mass);
   float glow=pow(max(0.,dot(r,sun)),6.);
   vec3 scattering=domeColor()*vec3(.218,.294,.473);
   scattering+=beamColor()*(.49+.56*glow)*mix(1.2,.34,puff*puff);
   vec3 underside=sqrt(cloudTint(scattering));
   return mix(sky,underside,puff*.864*smoothstep(.128,.369,r.y));
 }
 vec3 reflected(vec3 ray,vec3 reflectedRay,float dist){
   vec3 sky=mix(fogColor(reflectedRay),vec3(.154,.468,.805)*sqrt(domeColor()),smoothstep(.0,.74,reflectedRay.y));
   if(grade>.5&&dist<1350.)sky=mix(skyDome(reflectedRay),sky,smoothstep(355.,1340.,dist));
   sky=cloudImage(sky,ray,reflectedRay,dist);
   if(mirrorState.x>.001&&dist<1200.){
     vec3 bias=reflectedRay-vec3(ray.x,-ray.y,ray.z);
     float scale=min(dist*.425,17.+dist*.072);
     // Anchor the reflected image to the still-water plane. The changing
     // slopes break the image with a bounded perspective-correct offset.
     vec3 point=vec3(P.x,0.,P.z)+bias*scale;
     vec4 clip=mirrorClip*vec4(point,1.);
     vec2 uv=.5+.5*clip.xy/max(.01,clip.w);
     float blend=interior(uv)*mirrorState.x*(1.-smoothstep(535.,1200.,dist));
     vec3 scene=sqrt(readLight(textureLod(mirrorMap,ourUv(uv),0.).rgb));
     sky=mix(sky,min(scene,vec3(2.4)),blend*step(.01,clip.w));
   }
   return sky;
 }
 // Logarithmic view depth is stored with RGB in the small refraction pass.
 // Avoid collecting foreground geometry when a wave bends a ray over land.
 vec3 transmitted(vec2 bend,float depth,float d,vec3 floorColor,inout float path){
   if(mirrorState.y<.01||d>164.)return floorColor;
   vec2 uv=gl_FragCoord.xy*pixelSize;
   float viewZ=max(0.,vFragDepth-1.);
   float lightDistance=clamp(1.09*depth+.04,.0,min(1.,d*.35));
   
   vec3 shift=mat3(viewMatrix)*vec3(bend.x,0.,bend.y);
   vec2 offset=vec2(shift.x,shift.y-shift.z*.45)*(.21*lightDistance/max(.47,d));
   vec2 q=uv+offset;
   vec4 scene=texture2D(belowMap,ourUv(q));
   float z=exp2(scene.a*farLog)-1.;
   if(z<viewZ-.06){
      q=uv;scene=texture2D(belowMap,q);z=exp2(scene.a*farLog)-1.;
   }
   float gap=max(0.,z-viewZ)*d/max(viewZ,.05);
   float safe=interior(q)*mirrorState.y*step(viewZ-.08,z);
   safe*=1.-smoothstep(max(2.6,depth*3.8),max(6.3,depth*9.),gap);
   safe*=1.-smoothstep(61.,164.,d);
   float nearBody=1.-smoothstep(.43,2.,length(P.xz-bather.xy));
   float solid=1.-smoothstep(path*.32+.3,path*.62+.67,gap);
   // At a steep viewing angle use the actual ground. At grazing angles
   // mix toward a bent ray projected down to the surveyed floor.
   float mixIn=max(nearBody,solid)+.896*(1.-smoothstep(.32,3.83,depth));
   path=mix(path,min(path,gap),safe*max(nearBody,solid)*.82);
   return mix(floorColor,sqrt(readLight(scene.rgb)),clamp(mixIn,0.,1.)*safe);
 }
 vec3 oceanColor(vec3 ray,vec3 normal,float depth,float d,vec2 warp,float shade){
   vec3 refracted=refract(ray,normal,.75018);
   float through=depth/max(.5,-refracted.y);
   vec2 bed=P.xz+refracted.xz*through;
   float basin=texture2D(noiseTex,bed*.00193+warp*.0062).r;
   float bar=texture2D(noiseTex,bed*.00637).r;
   float trench=texture2D(noiseTex,bed*.0297+bar*.042).r;
   float bank=smoothstep(.41,.723,basin*.62+.33*bar+.23*trench);
   float lens=clamp(.065+.27*bar+.16*basin+.49*bank,0.,1.);
   vec3 shoals=mix(vec3(.201,.653,.701),vec3(.054,.515,.476),lens);
   vec3 deep=mix(vec3(.026,.158,.268),vec3(.032,.303,.396),basin);
   float aloft=smoothstep(353.,1458.,d);
   float cay=texture2D(noiseTex,bed*.0043+vec2(.23,-.17)*basin).r;
   float sediment=smoothstep(.218,.761,.62*cay+.197*bar+.261*trench);
   float band=mix(.106+.052*bar,.031+.233*sediment,aloft);
   float shallows=exp2(-max(0.,depth-1.)*band);
   shoals=mix(shoals,vec3(.157,.447,.42),sediment*.48*aloft);
   vec3 body=mix(deep,shoals,shallows);
   body*=.84+.18*bar+.25*trench;
   vec3 sand=mix(vec3(.713,.651,.487),vec3(.217,.361,.216),bank*.84);
   float caustic=0.;
   if(depth<12.&&d<495.){
    vec2 uv=bed+warp*.12;
    float r=texture2D(asphaltTex,uv*.162).g;
    sand*=.313+1.219*r;
    float ripple=cos(uv.x*29.+uv.y*11.+trench*16.);
    sand*=1.+ripple*.056*(1.-smoothstep(7.,32.,d));
    vec2 st=bed*.163+warp*.043;
    vec4 l1=texture2D(bubbles,st+clock*vec2(.029,.016));
    vec4 l2=texture2D(bubbles,st.yx*1.23+vec2(.021,-.018)*clock);
    float k=min(l1.r,l2.r)*.52+l1.r*l2.r+l1.a*.29;
    caustic=(k-.163)*.763*smoothstep(.021,.65,depth)*(1.-smoothstep(40.,490.,d));
   }
   vec3 bottom=transmitted(warp,depth,d,sand,through);
   bottom*=1.+vec3(.729,.812,.696)*caustic*shade;
   // Selective attenuation removes red first. Blue-green scattering
   // continues into deep water and darkens below cloud and bridge shadows.
   vec3 trans=exp(-vec3(.746,.343,.302)*through);
   vec3 water=sqrt(mix(body*body,bottom*bottom,trans));
   return water*mix(vec3(.495,.592,.63),vec3(1.048,1.056,1.022),shade);
 }
 void main(){
   #include <logdepthbuf_fragment>
   vec3 ray=P-cameraPosition;
   float d=length(ray);
   ray/=max(.0001,d);
   vec2 x=P.xz;
   float level=bedDepth(x),depth=max(0.,level+P.y);
   if(level<-.62&&d<285.)discard;
   vec2 t=clock*vec2(.0198,.0127);
   vec4 coarse=texture2D(noiseTex,x*.0009+t*.038);
   vec4 broad=texture2D(noiseTex,x*.0079-t*.043);
   vec2 curl=vec2(coarse.a-.5,broad.a-.5);
   float longView=smoothstep(273.,1756.,d);
   vec2 stream=vec2(coarse.r-.5,broad.r-.5);
   vec2 p=x+curl*3.1+vec2(broad.r,coarse.r)*4.33+stream*longView*30.;
   mat2 turn=mat2(.638,.770,-.770,.638);
   vec2 swell=texture2D(slopeMap,p*.00498-t*1.14).rg-.5;
   vec2 mid=(texture2D(slopeMap,turn*p*.01882-t*1.95).rg-.5)*turn;
   vec2 fine=texture2D(slopeMap,x*.079-t*3.41+mid*.031).rg-.5;
   vec2 capillary=vec2(0.);
   if(grade>.5&&d<205.){
     capillary=(texture2D(slopeMap,x*turn*.299-t*6.15+swell*.024).rg-.5)*transpose(turn);
     capillary*=1.-smoothstep(63.,205.,d);
   }
   float wind=.68+.42*broad.r+.36*coarse.r;
   float shelf=smoothstep(.04,1.67,depth);
   vec2 slope=-seaSlope.xy+(swell*.165+mid*.227+fine*.229+capillary*.136+curl*.089)*wind;
   slope*=.53+.47*shelf;
   if(longView>.0){
     vec2 wash=vec2(dot(x,vec2(.782,.623)),dot(x,vec2(-.623,.782)));
     vec4 lane=texture2D(noiseTex,wash*vec2(.000463,.00274)+coarse.r*.037+t*.022);
     vec2 seaWind=(vec2(coarse.r,lane.r)-.5)*vec2(.061,.074);
     slope=mix(slope,.271*slope+seaWind,longView);
   }
   vec2 warp=mid+fine*.53+swell*.66+capillary*.39;
   float cover;
   float froth=wakeShape(x,warp,slope,cover);
   froth+=(propWash(x,warp,slope)+rotorWash(x,warp,slope))*smoothstep(.0,.31,depth);
   vec3 truss=crossing(x);
   float foam=foamLine(x,depth,level,warp,d,truss.y);
   float nearCrest=smoothstep(.181,.307,waterLevel+dot(warp,vec2(.083,.032)));
   foam+=nearCrest*.478*smoothstep(.3,.762,broad.a*.512+fine.x+capillary.y*.64);
   vec3 n=normalize(vec3(slope.x,1.,slope.y));
   vec3 reflectedRay=reflect(ray,n);
   float facing=clamp(dot(-ray,n),0.,1.);
   float glancing=clamp(1.-max(facing,-ray.y*.66),0.,1.);
   float fresnel=.02037+.97963*pow(glancing,5.);
   vec3 reflection=reflected(ray,reflectedRay,d);
   float shadow=min(getShadowMask(),1.-.74*truss.x);
   float light=shadow*smoothstep(-.08,.54,dot(n,sun));
   vec3 sea=oceanColor(ray,n,depth,d,warp,light);
   sea*=1.-cover-.32*truss.z;
   sea*=sqrt(domeColor()*.694+beamColor()*.306);
   float sunAlignment=max(0.,dot(reflectedRay,sun));
   // A narrow sun disk and a broader lobe for unresolved microfacets.
   // The lobe spreads as the pixel footprint grows in the distance.
   float farGlare=smoothstep(21.,1520.,d);
   float spec=pow(sunAlignment,mix(2240.,117.,farGlare))*(1.-.932*farGlare);
   spec=spec*5.9+.61*pow(sunAlignment,143.)+.099*pow(sunAlignment,19.);
   vec3 sparkle=vec3(1.,.861,.659)*spec*shadow*beamColor()*(1.-skyMood.z);
   if(skyMood.x>0.)sparkle+=vec3(.88,.318,.045)*pow(sunAlignment,89.)*shadow*(.21+farGlare*.32);
   vec3 color=sqrt(max(vec3(0.),mix(sea*sea,reflection*reflection,clamp(fresnel*1.04+.014,0.,.989))+sparkle));
   // Allow the last few millimetres of the breaking wave to thin
   // into the sand. The sand pass already holds the sky's wet highlight.
   float film=1.;
   if(depth<.34&&d<124.&&mirrorState.y>.01){
     vec3 substrate=sqrt(readLight(texture2D(belowMap,gl_FragCoord.xy*pixelSize).rgb));
     float opacity=smoothstep(-.016,.194,depth+warp.x*.061);
     film=mix(1.,opacity,mirrorState.y*(1.-smoothstep(69.,124.,d)));
     color=mix(substrate,color,film);
   }
   float white=clamp(foam*smoothstep(.004,.246,film)+froth,0.,.962);
   vec3 foamLight=vec3(.969,1.003,1.021)*mix(.592,1.104,light)*(.953+.112*warp.x);
   color=mix(color,foamLight*sqrt(.737*domeColor()+.263*beamColor()),white);
   color=atmosphereAt(color,P);
   if(d>7820.)color=mix(color,skyDome(ray),smoothstep(7820.,14740.,d));
   gl_FragColor=vec4(record(color),1.);
 }`

export function makeOcean(scene,light){
 const uniforms={
  mirrorMap:U(null),belowMap:U(null),mirrorClip:U(new T.Matrix4()),
  mirrorState:U(new T.Vector2()),pixelSize:U(new T.Vector2()),farLog:U(0),
  span:U(new T.Vector4()),deck:U(new T.Vector4())
 }
 const keel=new Keel(uniforms)
 light.shared.bubbles=U(bubbles())
 light.shared.wetMap=U(null)
 light.shared.mirrorClip=uniforms.mirrorClip
 light.shared.mirrorState=uniforms.mirrorState
 const material=light.shader(waterVertex,waterFragment,{side:T.DoubleSide})
 Object.assign(material.uniforms,uniforms)
 const sea=new T.Mesh(waveGrid(),material)
 sea.name='Ocean';sea.layers.set(1);sea.frustumCulled=false;sea.receiveShadow=true;scene.add(sea)
 const crossings=bridges.map(([x,z,u,v,h,w])=>{
  const l=Math.hypot(u-x,v-z)
  return {
   span:new T.Vector4((x+u)*.5,(z+v)*.5,l*.5,w*.5),
   deck:new T.Vector4((u-x)/l,(v-z)/l,l/Math.ceil(l/48),h)
  }
 })
 function setBridge({x,z}){
  let best=Infinity
  for(const c of crossings){
   const dx=x-c.span.x,dz=z-c.span.y
   const v=Math.max(0,Math.abs(dx*c.deck.x+dz*c.deck.y)-c.span.z)
   const u=dx*c.deck.y-dz*c.deck.x
   if(v*v+u*u<best){
     best=v*v+u*u
     uniforms.span.value.copy(c.span);uniforms.deck.value.copy(c.deck)
   }
  }
 }
 return {sea,uniforms,setBridge,keel}
}
