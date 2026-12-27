import * as T from 'three'
import {vary,lighting,shadowV,cast,air} from './light.js'
import {pit} from './sites.js'
import {furrows} from './harvest.js'
import {pavementSource} from './airfield.js'
import {stone} from './stone.js'
import {swash} from './waves.js'
import {dome} from './daylight.js'
import {makeOcean} from './ocean.js'
import {glaze} from './after-rain.js'
import {brdf,localSky} from './surface.js'
export const groundVertex=shadowV+vary+`
 varying float vDetail;
 uniform float lodLevel;
 void main(){
  vDetail=lodLevel;
  P=position;
  N=normalize(normal);
  `+cast+`
 }`
export const cover=`
 uniform sampler2D masks,roads,grassTex,turfTex,asphaltTex,crops;
 vec3 grassColor(vec4 m,float macro,float h){
  float moisture=clamp(m.r*1.33+macro*.69-.372,0.,1.);
  vec3 dry=vec3(.603,.517,.318),green=vec3(.271,.351,.198);
  vec3 base=mix(dry,green,moisture);
  base=mix(base,vec3(.245,.303,.16),smoothstep(.405,.88,m.g));
  base=mix(base,vec3(.332,.36,.214),smoothstep(138.,290.,h));
  return base;
 }`
import {gardenGround} from './plots.js'
export const groundFrag=vary+lighting+air+cover+stone+swash+brdf+dome+localSky+glaze+`
 varying float vDetail;
 uniform sampler2D occlusion,contactMap,wetMap,shadeMap;
 uniform vec4 shadeRect;
 uniform vec2 mirrorState;
 uniform mat4 mirrorClip;
 uniform vec2 contactCenter;
 uniform float inspect;
 ${gardenGround}
 float airPad(vec2 delta,vec2 halfSize){
   vec2 v=abs(delta)-halfSize+2.44;
   return length(max(v,0.))+min(max(v.x,v.y),0.)-2.44;
 }
 void main(){
  #include <logdepthbuf_fragment>
  if(P.y < -14.)discard;
  vec2 x=P.xz;
  float d=length(P-cameraPosition);
  vec2 st=(x*(2048./8000.)+1024.5)/2049.;
  vec4 m=texture2D(masks,(x*.128+512.5)/1025.);
  float raw=textureLod(roads,st,0.).r;
  vec3 n=normalize(N);
  float macro=texture2D(noiseTex,x*.0004).r;
  float mesa=texture2D(noiseTex,x*.00213).r;
  float rough=texture2D(noiseTex,x*.013).r;
  float detail=texture2D(noiseTex,x*.051).a;
  float jitter=(mesa-.5)*.52+(rough-.5)*.37+(detail-.5)*.11;
  float r=clamp(1.-n.y,0.,1.);
  vec3 base=grassColor(m,macro,P.y);
  vec2 pq=x-vec2(${pit.x.toFixed(2)},${pit.z.toFixed(2)});
  float quarry=1.-smoothstep(.86,1.1,length(vec2(.949*pq.x-.315*pq.y,.315*pq.x+.949*pq.y)/vec2(208.,155.))+.13*jitter);
  float rock=max(smoothstep(.048,.225,r+jitter*.225),quarry*.94);
  float beachWidth=.49+1.386*smoothstep(.247,.799,mesa-.252*jitter);
  float sand=1.-smoothstep(1.8,5.6,(P.y+jitter*3.1+rock*9.)/beachWidth);
  // Carry the same arriving swell onto the foreshore and leave a darker
  // tide band above it. The submerged surface is retained for refraction.
  float weather=sin(dot(x,vec2(.132,.054))+.5*sin(x.y*.302));
  float seaEdge=surge(x,-P.y,weather);
  float damp=(1.-smoothstep(.164,.885,P.y-jitter*.37-.24*seaEdge));
  float road=(abs(raw*255.-128.)-64.)*.2;
  vec2 lotUV=((x-contactCenter)/192.+.5)*vec2(1.,.5);
  vec4 parcel=textureLod(contactMap,clamp(lotUV,vec2(.0),vec2(1.,.49951)),0.);
  float precise=1.-smoothstep(56.,79.,d);
  vec3 margins=(parcel.gba*255.-92.)/22.;
  float apron=margins.z;
  float tar=max(margins.x,apron);
  float brush=(parcel.b*255.-137.)/118.;
  float centerStripe=smoothstep(1.73,2.326,margins.x)*smoothstep(.561,.808,brush);
  // In the middle of a paved road B contains paint instead of dirt.
  road=mix(road,margins.x>2.04?tar:max(tar,margins.y),precise);
  vec4 field=textureLod(crops,(x*.128+512.5+vec2(jitter,rough-.48)*.42)/1025.,0.);
  float crop=smoothstep(.09,.846,field.a);
  float grainRelief=0.;
  if(field.a>.08){
    vec3 fm=field.rgb/max(.08,field.a);
    ${furrows}
  }
  vec3 soil=vec3(.518,.418,.302);
  float bare=smoothstep(.605,.977,mesa*.71+rough*.46+detail*.2)*.65;
  base=mix(base,soil,bare*(1.-crop*.73));
  vec3 cliff=mix(vec3(.276,.292,.287),vec3(.48,.452,.393),smoothstep(.15,.79,mesa+.22*jitter));
  float pockets=smoothstep(.65,.91,n.y)*smoothstep(.58,.796,rough+mesa*.209);
  cliff=mix(cliff,vec3(.265,.303,.153),pockets*.746);
  cliff=mix(cliff,vec3(.368,.327,.263)*(.75+.46*rough+.28*jitter),quarry*.91);
  float relief=0.;
  if(rock>.001&&d<990.){
   vec2 face=outcrop(P,n,d);
   cliff*=mix(face.x,1.,smoothstep(520.,979.,d));
   relief=face.y*rock;
  }
  base=mix(base,cliff,rock);
  float pebbles=smoothstep(.527,.911,.62*rough+.51*mesa);
  vec3 sandColor=mix(vec3(.742,.664,.534),vec3(.396,.352,.279),damp);
  base=mix(base,sandColor*(1.-.311*pebbles),sand);
  base*=.789+macro*.285+jitter*mix(.558,.375,crop)+rough*.14;
  float closeup=1.-smoothstep(130.,740.,d);
  float grit=.5;
  // Rotate and warp a second turf sample. Break up long-distance
  // repetition without letting high-frequency noise stretch the mip levels.
  vec2 warp=vec2(mesa-.5,macro-.5)*.124;
  float turf=texture2D(turfTex,x*.0182+warp).r;
  float grassland=texture2D(turfTex,mat2(.858,.514,-.514,.858)*x*.0241-warp.yx).r;
  float ave=mix(turf,grassland,smoothstep(.376,.66,rough*.57+mesa*.44));
  base*=.713+.729*ave;
  float grazingLand=(1.-rock)*(1.-crop)*(1.-sand);
  vec3 bracken=mix(vec3(.91,.924,.829),vec3(1.06,.954,.782),smoothstep(.423,.89,mesa+.133*rough));
  base*=mix(vec3(1.),bracken,smoothstep(.42,.864,grassland+rough*.31)*grazingLand);
  if(d<740.){
    vec3 grass=texture2D(grassTex,x*.31).rgb;
    float earth=texture2D(cracksTex,x*.16).r;
    float grains=texture2D(asphaltTex,x*.16).g;
    float stones=.502+relief*.165;
    grit=mix(grass.g*.88+grass.r*.12,earth+.14,bare);
    grit=mix(grit,stones*1.43,rock);
    grit=mix(grit,grains*.738,sand);
    base*=mix(1.,clamp(.06+1.87*grit,.42,1.77),closeup);
    base*=mix(vec3(1.),vec3(grass.r*1.06+.37,grass.g*1.1+.44,grass.b*1.15+.6),closeup*.48*(1.-sand)*(1.-rock));
  }
  float heightValue=.423*grit+.184*detail+grainRelief;
  float gloss=0.;
  // Distinguish garden paths and tire-worn yards from exposed concrete.
  if(m.b>.022){
    float grit2=texture2D(cracksTex,x*.119).r;
    float aggregate=texture2D(asphaltTex,x*.162).r;
    vec2 slabs=abs(fract(x*.211+vec2(.24,.365))-.5)*4.74;
    float seam=1.-smoothstep(.008,.033+min(1.,d*.001),min(slabs.x,slabs.y));
    vec3 concrete=vec3(.476,.466,.429)*(.038+aggregate*1.06+grit2*.843+.16*rough);
    concrete*=1.-.36*seam*(1.-smoothstep(14.,51.,d));
    float heat=clamp(jitter+.14*(grit2-.33),-.42,.45);
    float used=smoothstep(.036,.9,m.b+.6*heat);
    vec3 gravel=mix(vec3(.371,.294,.21),vec3(.623,.553,.414),rough);
    gravel*=.376+aggregate*.73+grit2*.79+heat*.57;
    base=mix(base,gravel,.78*used);
    base=mix(base,concrete,smoothstep(.18,.88,m.a+.4*heat)*.954);
    heightValue=mix(heightValue,.341*grit2+.258*aggregate-.23*seam,used);
    gloss=.18*used;
  }
  if(d<77.){
   vec2 coord=lotUV+vec2(.0,.5);
   garden(textureLod(contactMap,coord,0.),coord,x,d,grit,rough,detail,jitter,base,heightValue,gloss);
  }
  float paved=mix(1.-step(.5,raw),smoothstep(-.2,.26,tar),precise);
  float shoulder=smoothstep(-3.2,-.85,road+1.4*jitter)*.79;
  base=mix(base,vec3(.555,.46,.343)*(.42+grit*1.02+jitter),shoulder);
  ${pavementSource()}
  float path=max(runwayMask,smoothstep(-.29,.241,road+jitter*mix(.69,.25,paved)));
  if(path>.0){
    float t=texture2D(asphaltTex,x*.1667).r;
    float cracks=texture2D(cracksTex,x*.122).r;
    float lineRadius=abs(road-.436);
    float aa=clamp(fwidth(road)*.81,.035,.317);
    float band=1.-smoothstep(.079-aa,.079+aa,lineRadius);
    band*=1.-smoothstep(43.,119.,d);
    band*=1.-precise*smoothstep(-.643,-.11,apron);
    vec3 highway=vec3(.327,.322,.319)*(.087+1.15*t+cracks*.99+rough*.087);
    float paint=max(.85*band,centerStripe*precise);
    float wear=smoothstep(.206,.401,cracks)*(.799+.407*t);
    highway+=vec3(.547,.529,.458)*(paint*(1.-runwayMask)*wear);
    float tire=smoothstep(.71,1.15,road)*(1.-smoothstep(1.5,1.91,road));
    float tarPatch=smoothstep(.69,.788,.69*rough+.18*mesa+.31*detail-.2*(t-.5));
    float sealed=tarPatch*(1.-smoothstep(51.,179.,d));
    float street=path*max(paved,runwayMask);
    float grit2=texture2D(asphaltTex,x*.471+cracks*.004).r;
    float patchNoise=texture2D(noiseTex,x*.236).a;
    float tracks=cos(road*27.74+patchNoise*2.753);
    float streak=sin(road*19.97+detail*.89)+.55*tracks;
    highway*=1.-.113*tire-.22*sealed;
    highway*=.839+.307*grit2+.066*patchNoise-.042*streak*tire*(1.-smoothstep(15.,81.,d));
    heightValue=mix(heightValue,.291*t+.251*cracks+.159*grit2-.107*sealed,street);
    gloss=mix(gloss,.261+.37*sealed+.144*tire+.134*grit2,street);
    highway*=1.-skid*(.639+.346*patchNoise);
    if(apronMix>0.){
     vec2 joints=abs(fract(x/6.331)-.5)*6.331;
     float seam=1.-smoothstep(.013,.047+min(.66,d*.0011),min(joints.x,joints.y));
     float aggregate=.029+t*.99+cracks*.817+.159*rough;
     float tile=texture2D(noiseTex,(floor(x/6.331)+.5)/256.).r;
     float stain=smoothstep(.27,.74,.38*rough+.44*patchNoise+.41*tile);
     float line=seam*(1.-smoothstep(29.,137.,d));
     highway=mix(highway,vec3(.531,.526,.499)*aggregate*(1.-.36*line-.1*stain),apronMix);
     heightValue-=.176*line;
     gloss=mix(gloss,.187+.143*stain,apronMix);
    }
    vec3 track=vec3(.62,.518,.379)*(.69+grit*.42+jitter+cracks*.27);
    base=mix(base,mix(track,highway,max(paved,runwayMask)),path);
  }
  if(d<42.){
   float localShade=parcel.r*(1.-smoothstep(24.,42.,d));
   vec3 grime=vec3(.304,.245,.154)*(.41+grit+.32*rough);
   base=mix(base,grime,localShade*(.082+.229*rough+.186*detail))*(1.-localShade*.482);
  }
  float shadow=getShadowMask();
  float bump=rock*(1.-sand)*(1.-path);
  float detailFalloff=1.-smoothstep(11.,52.,d);
  vec3 view=normalize(cameraPosition-P);
  // A scalar relief field perturbs the physical surface normal. This
  // keeps highlights on tar, pebbles and seams fixed in world space.
  float bumpScale=mix(.066,.029,sand)*detailFalloff;
  bumpScale=mix(bumpScale,.208*(1.-smoothstep(33.,153.,d)),bump);
  heightValue=mix(heightValue,relief,bump);
  n=roughen(n,P,heightValue,bumpScale);
  vec4 reliefMap=texture2D(occlusion,x/8000.+.5);
  float amber=skyMood.x+skyMood.z*.68;
  float ridgeShade=mix(1.,reliefMap.a,amber);
  shadow*=ridgeShade;
  vec3 color=diffuseSky(base,n,shadow,P);
  float wet=damp*sand*(1.-path)*smoothstep(-.103,.018,P.y);
  if(d<202.&&(gloss+bump+sand)>.01){
    float roughness=clamp(.87-.53*gloss-.116*bump+.114*(detail-.5),.27,.97);
    vec3 reflectance=vec3(.041);
    float grazing=clamp(dot(n,view),.0,1.);
    vec3 spec=solarSpec(n,view,reflectance,roughness,shadow);
    vec3 sky=ambientSpec(grazing,reflectance,roughness)*vec3(.269,.447,.664);
    spec+=sky*(.239+.721*shadow);
    float intensity=min(1.,gloss*1.479+.534*bump+.163*sand);
    color=sqrt(color*color+spec*intensity*(1.-smoothstep(103.,202.,d)));
  }
  if(wet>.01){
   // The retreating wave leaves a reflective film. Reuse the sea's mirror
   // view so trees, bridges and clouds continue from the water onto the sand.
   vec2 hue=texture2D(noiseTex,x*.097).ra;
   float filmGrain=texture2D(asphaltTex,x*.274).g;
   float sheen=1.-smoothstep(.098,.591,P.y+.125*rough-.54*seaEdge+.11*(hue.x-.5));
   vec3 normalWet=normalize(mix(n,normalize(N),.318+.381*sheen)+vec3(.043*(hue.x-.5),.0,.047*(hue.y-.5)));
   vec3 r=reflect(-view,normalWet);
   float nv=clamp(dot(view,normalWet),0.,1.);
   float spread=clamp(.506-.347*sheen+.153*(filmGrain-.5),.109,.756);
   vec3 sky=skyDome(r);sky*=sky;
   if(cameraPosition.y>.0&&mirrorState.x>.001&&d<370.){
     vec3 bias=r-vec3(-view.x,view.y,-view.z);
     vec4 clip=mirrorClip*vec4(vec3(P.x,.0,P.z)+bias*min(11.,d*.263),1.);
     vec2 uv=clip.xy/max(.01,clip.w)*.5+.5;
     vec2 margin=min(uv,1.-uv);
     float mask=mirrorState.x*smoothstep(.0,.043,min(margin.x,margin.y));
     vec2 delta=vec2(.0142,.0032)*spread;
     vec3 reflected=.5*(texture2D(wetMap,uv+delta).rgb+texture2D(wetMap,uv-delta).rgb);
     sky=mix(sky,min(vec3(2.),readLight(reflected)),mask*(.382+.546*sheen));
   }
   vec3 glint=solarSpec(normalWet,view,vec3(.021),spread,shadow);
   float reflectivity=.023+.961*fifth(1.-nv);
   float polish=wet*(.36+.684*sheen);
   vec3 reflected=mix(color*color,sky,reflectivity*polish);
   color=sqrt(reflected+glint*polish*(.194+.632*filmGrain));
  }
  float coating=max(path*max(paved,runwayMask),min(1.,m.a*1.6)*.63);
  float mirrorWet=runoff(P,normalize(N),view,d,shadow,coating,grit,color);
  color*=contactShade(P);
  if(P.y<.01){
    float grain=texture2D(asphaltTex,x*.236).g;
    vec3 bottom=vec3(.759,.674,.505)*(.198+grain*1.33);
    bottom=mix(bottom,vec3(.147,.24,.164),smoothstep(.617,.846,rough*.53+mesa*.39+grain*.18));
    color=mix(color,bottom*mix(.59,1.,shadow),smoothstep(.0,.369,-P.y));
  }
  float projected=max(.147*(1.-reliefMap.r),(ridgeShade-reliefMap.b)*.73);
  float baked=mix(1.-reliefMap.r,projected,amber);
  float contrast=1.-skyMood.y*.513-skyMood.z*.584;
  baked*=contrast;
  float occlusionMix=(.14+.86*smoothstep(20.,105.,d));
  if(shadeRect.w>.5&&d<420.){
   vec2 shadeUv=(x-shadeRect.xy)*shadeRect.z+.5;
   float crisp=texture2D(shadeMap,shadeUv,.125).r;
   crisp=mix(crisp,textureLod(shadeMap,shadeUv,1.36).r,.254+.297*smoothstep(109.,314.,d));
   float blend=(1.-smoothstep(245.,385.,d));
   float live=1.-smoothstep(14.+grade*6.,30.+grade*6.,d);
   float groundShadow=contrast*crisp*(1.-.931*live*(1.-.38*shadow))+.136*baked*(1.-crisp);
   color*=1.-mix(baked*occlusionMix,groundShadow,blend);
  }else color*=1.-baked*occlusionMix;
  float aloft=smoothstep(89.,726.,d);
  float hill=(reliefMap.g-.502)*(.714+.13*skyMood.x-.251*skyMood.y);
  vec3 earthTint=mix(vec3(.923,1.013,.996),vec3(1.061,.956,.862),smoothstep(.316,.74,mesa+.174*jitter));
  color*=mix(vec3(1.),earthTint,aloft*(1.-path)*(1.-sand));
  color*=1.+aloft*(hill*(1.-.73*path)+jitter*.205+.083*(detail-.56));
  color*=1.-.127*aloft*(1.-sand)*(1.-.3*crop);
  if(inspect>0.){
    vec2 e=abs(fract(x/250.+.5)-.5);
    if(inspect>1.5){
     vec3 hue=vDetail>50.?vec3(.24,.89,.49):vDetail>25.?vec3(.22,.78,.965):vDetail>10.?vec3(.922,.728,.252):vec3(.773,.42,.89);
     color=mix(color,hue,.49);
    }
    color=mix(color,vec3(1.,.31,.02),1.-smoothstep(.001,.007,min(e.x,e.y)));
  }
  gl_FragColor=vec4(aerial(color,P),1.-mirrorWet);
 }`

export function atmosphere(scene,light){
 const sky=new T.Mesh(new T.SphereGeometry(10,36,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:light.shared,
  vertexShader:`varying vec3 v;
   void main(){v=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}`,
  fragmentShader:vary+air+dome+`
   varying vec3 v;
   void main(){gl_FragColor=vec4(record(skyLight(normalize(v))),1.);}`
 }))
 sky.frustumCulled=false;sky.renderOrder=15;sky.layers.enable(2);scene.add(sky)
 return {sky,...makeOcean(scene,light)}
}
