// Custom materials start from display-space pigments. Store the square root
// of Reinhard-compressed radiance so the same RGBA8 buffers retain highlights
// and dark detail even on devices without floating-point color attachments.
export const transfer=`
 vec3 storeLight(vec3 linearLight){
   vec3 c=max(linearLight,vec3(0.));
   return sqrt(c/(1.+c));
 }
 vec3 readLight(vec3 encoded){
   vec3 c=encoded*encoded;
   return c/max(vec3(.006),1.-c);
 }
 vec3 record(vec3 light){
   light=max(vec3(0.),light);
   return light*inversesqrt(1.+light*light);
 }
`

// Water is composited after the opaque world. Glass, rotor discs and
// other translucent details belong after both, or the sea erases them
// at the horizon. Pass 3 preserves those details in the planar mirror.
export function afterWater(o){
 if(o.material?.transparent&&!o.material.depthWrite&&o.layers.isEnabled(0)){
  o.layers.disable(0);o.layers.enable(1);o.layers.enable(3)
 }
}

// Include Three's skinned mesh, foliage, props, stencils and lines in the
// same exposure as the hand-written terrain, architecture and sea shaders.
export function prepareStandard(scene){
 const seen=new Set()
 scene.traverse(o=>{
  afterWater(o)
  const material=o.material
  if(!material||material.isShaderMaterial||seen.has(material))return
  seen.add(material)
  const compile=material.onBeforeCompile,id=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>id+'-radiance'
  material.onBeforeCompile=function(program,renderer){
   compile.call(this,program,renderer)
   program.fragmentShader=transfer+program.fragmentShader.replace(
     '#include <colorspace_fragment>','gl_FragColor.rgb=storeLight(gl_FragColor.rgb);')
  }
 })
}

export const dome=`
 uniform sampler2D skyTex;
 vec3 skyDome(vec3 dir){
  float ht=smoothstep(0.,1600.,max(cameraPosition.y,0.));
  float flow=clock*.000049;
  vec3 ray=normalize(dir-vec3(.76,0.,.43)*flow*max(0.,dir.y+.13));
  float elev=asin(clamp(ray.y,-.14,1.));
  float azimuth=atan(ray.z,ray.x)-atan(sun.z,sun.x);
  float phi=elev+(.022+.065*ht)*(1.-smoothstep(0.,.69,elev))+.06*sin(elev*2.25);
  vec2 uv=vec2(.595+azimuth*.159154943,phi*.636619772);
  vec3 src=textureLod(skyTex,uv,0.).rgb;
  float cc=clamp((src.b-src.r)*3.12,0.,1.);
  float align=max(0.,dot(dir,sun));
  vec3 clear=mix(vec3(.388,.737,.994),vec3(.134,.401,.753),smoothstep(.02,1.16,dir.y+.17*ht));
  vec3 sky=mix(src*vec3(1.072,1.063,1.052),mix(src,clear,.557),cc);
  // Limit the footprint as the view becomes horizontal. A clamped
  // perspective divide gives a distinct straight seam over open ocean.
  float gradient=ray.y+.119;
  float denom=.112+.5*(gradient+sqrt(gradient*gradient+.023));
  float sail=texture2D(noiseTex,ray.xz*.067/denom+flow*1.39).r;
  sky+=vec3(.14,.117,.092)*cc*smoothstep(.58,.83,sail);
  float backlit=pow(align,9.);
  sky+=vec3(.174,.117,.067)*backlit+vec3(.14,.096,.048)*pow(align,37.);
  vec3 horizon=fogColor(dir)+vec3(.13,.107,.079)*(sail-.47)*smoothstep(-.08,.127,dir.y+.034*ht);
  float vertical=smoothstep(.016,.932,ray.y+.14*ht);
  float veil=smoothstep(.143,.951,1.-cc);
  float solar=pow(align,5.);
  if(skyMood.x>.01){
   // Backlit edges glow while the shaded underside stays cool.
   vec3 copper=mix(vec3(.972,.616,.374),vec3(.17,.331,.637),sqrt(vertical));
   copper+=vec3(.639,.297,.068)*solar*(1.-vertical*.592);
   float density=clamp(src.r*1.62-.425,.0,1.);
   vec3 shade=mix(vec3(.471,.427,.474),vec3(1.186,.812,.555),density*density);
   shade+=vec3(.664,.352,.131)*(solar*.531+backlit)*mix(.3,1.,density);
   sky=mix(copper,shade,veil)+vec3(.38,.241,.079)*pow(align,39.);
  }else if(skyMood.y>.01){
   float cloud=texture2D(noiseTex,ray.xz*.119/max(.023,ray.y+.22)+flow*1.97).r;
   float soft=smoothstep(.278,.82,cloud*.68+sail*.45);
   vec3 blue=mix(vec3(.635,.721,.786),vec3(.213,.373,.496),vertical);
   vec3 gray=mix(vec3(.417,.504,.555),vec3(.872,.899,.914),clamp((src.r-.246)*1.63,0.,1.));
   sky=mix(blue,gray,clamp(.19+soft*.556+veil*.36,.0,1.));
   sky+=vec3(.196,.163,.134)*solar;
  }else if(skyMood.z>.01){
   vec3 twilight=mix(vec3(.542,.402,.475),vec3(.044,.103,.277),pow(vertical,.313));
   twilight+=vec3(.418,.153,.047)*solar*exp(-8.*max(0.,ray.y));
   vec3 scud=mix(vec3(.157,.181,.295),vec3(.523,.38,.391),pow(src.r,3.));
   sky=mix(twilight,scud,veil*.797);
  }
  return mix(horizon,sky,smoothstep(-.048,.154,dir.y+.036*ht));
 }
 vec3 skyLight(vec3 dir){
  float cosine=max(0.,dot(dir,sun));
  float halo=.18*pow(cosine,54.)+.42*pow(cosine,860.)+.79*pow(cosine,5700.);
  float disc=smoothstep(.999932,.999976,cosine);
  vec3 hue=mix(vec3(1.,.847,.616),vec3(1.,.647,.293),skyMood.x);
  disc=mix(disc,smoothstep(.999895,.999933,cosine),skyMood.x);
  return skyDome(dir)+hue*(halo+(7.5+2.5*skyMood.x)*disc)*(1.-skyMood.z-.953*skyMood.y);
 }
`
