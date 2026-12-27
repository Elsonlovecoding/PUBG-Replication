// Lighting calculations below use linear radiance, with a conversion at
// either end for the display-referred pigments authored in the mesh kit.
export const brdf=`
 float fifth(float x){float x2=x*x;return x2*x2*x;}
 // Trowbridge-Reitz normal distribution with height-correlated Smith
 // visibility. A finite angular sun and pixel footprint limit hot specks.
 vec3 solarSpec(vec3 n,vec3 v,vec3 f0,float rough,float shadow){
   float nl=dot(n,sun);
   if(nl<=0.||shadow<=.001)return vec3(0.);
   float nv=clamp(dot(n,v),.022,1.);
   vec3 h=normalize(v+sun);
   float nh=clamp(dot(n,h),.001,1.),vh=clamp(dot(v,h),0.,1.);
   float a=rough*rough,a2=a*a+.000093;
   float g=(nh*a2-nh)*nh+1.;
   float D=a2/max(g*g,1e-8);
   float gv=nl*sqrt(nv*nv*(1.-a2)+a2);
   float gl=nv*sqrt(nl*nl*(1.-a2)+a2);
   vec3 fresnel=f0+(1.-f0)*fifth(1.-vh);
   vec3 direct=vec3(1.716,1.428,1.142)*(shadow*nl*.5*D/(gv+gl));
   return min(vec3(24.),fresnel*direct*beamColor());
 }
 // Split-sum fit for the integrated glossy reflection lobe.
 vec3 ambientSpec(float nv,vec3 f0,float rough){
   vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
   float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;
   vec2 ab=vec2(-1.04,1.04)*a+r.zw;
   return max(vec3(.0),f0*ab.x+ab.y);
 }
`

export const localSky=`
 uniform samplerCube surroundings;
 uniform vec4 probe;
 vec3 environment(vec3 direction,float rough,float d){
   float y=direction.y;
   vec3 sky=mix(fogColor(direction),vec3(.231,.52,.804)*sqrt(domeColor()),smoothstep(.0,.86,y));
   if(rough<.543&&d<316.&&y>-.22){
    sky=mix(sky,skyDome(direction),(1.-smoothstep(.083,.547,rough))*(1.-smoothstep(103.,316.,d)));
   }
   vec3 below=mix(vec3(.136,.173,.184),vec3(.434,.388,.295),clamp(-y*1.19,0.,1.));
   vec3 base=mix(below*sqrt(domeColor()),sky,smoothstep(-.112-rough*.24,.081+rough*.24,y));
   if(probe.w>.003&&d<104.){
    // Project into the local room or intersection so the image moves
    // with parallax as the eye moves past a pane of glass.
    vec3 ray=normalize(P-probe.xyz+direction*(18.+d*.86));
    float mip=.03+rough*(2.32+4.7*rough);
    vec3 radiance=readLight(textureLod(surroundings,ray,mip).rgb);
    float mixIn=probe.w*(1.-smoothstep(29.,104.,d))*(.997-.37*rough);
    return mix(base*base,min(radiance,vec3(3.2)),mixIn);
   }
   return base*base;
 }
`

export const finish=brdf+localSky+`
 vec3 finishSurface(vec3 diffuse,vec3 pigmentColor,vec3 n,vec3 v,float shadow,float d,
                    float material,float rough,float metal,float shine){
   float nv=clamp(dot(n,v),.0,1.);
   vec3 reflectance=mix(vec3(.038),clamp(pigmentColor*pigmentColor*.74+.233,.069,.868),metal);
   float isPane=material==5.?1.:0.;
   reflectance=mix(reflectance,vec3(.108,.123,.135),isPane);
   vec3 direct=solarSpec(n,v,reflectance,rough,shadow);
   vec3 reflection=environment(reflect(-v,n),rough,d);
   vec3 indirect=ambientSpec(nv,reflectance,rough)*reflection;
   float viewFactor=fifth(1.-nv);
   float occlusion=mix(.32,1.,shadow);
   if(isPane>.5)occlusion=.92+.08*shadow;
   vec3 spec=shine*(direct+indirect*occlusion);
   vec3 scatter=diffuse*diffuse*(1.-.74*metal);
   if(isPane>.5){
    scatter*=.249*(1.-viewFactor);
    spec*=vec3(.859,.968,1.028);
   }
   return sqrt(max(vec3(.0),scatter+spec));
 }`
