// Thin films darken the asphalt. Water gathers preferentially in the
// worn track and pools in level hollows. The district probe fills gaps
// where an object casting a reflection is outside the screen.
export const glaze=`
 float runoff(vec3 p,vec3 n,vec3 view,float d,float shadow,
              float finish,float grit,inout vec3 color){
   float rain=skyMood.y+skyMood.z*.391;
   if(rain<.01||d>234.||finish<.018||n.y<.836||p.y<.342)return 0.;
   vec2 a=texture2D(noiseTex,p.xz*.0411).ra;
   vec2 b=texture2D(noiseTex,p.zx*.0157).ra;
   float coat=rain*(1.-smoothstep(131.,234.,d))*finish;
   float level=smoothstep(.968,.9997,n.y);
   float depression=.376*a.x+.357*b.x+.135*a.y+.132*b.y;
   float basin=smoothstep(.468,.557,depression+.113*(.5-grit))*level;
   float damp=coat*mix(.282,.91,basin);
   vec3 surface=normalize(mix(n,vec3(0.,1.,0.),.48*level*basin));
   vec2 grain=texture2D(noiseTex,p.xz*.527).ra-.5;
   float r=1.-smoothstep(8.,52.,d);
   surface.xz+=grain*(.023+.102*(1.-basin))*r;
   surface=normalize(surface);
   float nv=max(.0,dot(surface,view));
   float fresnel=.022+.978*fifth(1.-nv);
   float roughness=.441-.335*basin+.067*(a.y-.5);
   vec3 reflection=environment(reflect(-view,surface),roughness,d);
   vec3 sunlit=solarSpec(surface,view,vec3(.029),roughness,shadow);
   vec3 below=color*color*mix(1.,.429,coat);
   float weight=(.078+.856*fresnel)*damp;
   color=sqrt(mix(below,reflection,weight)+sunlit*damp);
   return clamp(damp*(.22+.63*fresnel)*(.52+.48*basin),.0,.85);
 }`

// The main color buffer reserves its opacity channel for the reflective
// coating of opaque roads. Trace only those pixels and use the same log
// depth reconstruction as the sea and ambient occlusion passes.
export const wetRoads=`
 uniform mat3 eyeAxes;
 uniform vec3 eyePosition;
 uniform sampler2D noiseTex;
 vec2 projectHit(vec3 p){return .5-.5*p.xy/(extent*p.z);}
 vec3 roadImage(vec3 color,float raw){
   float mask=1.-texture2D(rgb,vUv).a;
   if(mask<.037||raw>.489||raw<.043||quality<1.5)return color;
   vec3 pos=viewPoint(vUv);
   vec3 tx=tangentAt(vUv,pos,vec2(pixel.x,0.)),ty=tangentAt(vUv,pos,vec2(0.,pixel.y));
   vec3 normal=normalize(cross(tx,ty));
   vec3 up=vec3(0.,1.,0.)*eyeAxes;
   if(dot(normal,up)<.848)return color;
   vec3 world=eyeAxes*pos+eyePosition;
   vec2 surface=world.xz;
   vec2 undulation=texture2D(noiseTex,surface*.239).ra-.5;
   undulation+=.544*(texture2D(noiseTex,surface*.979).ar-.5);
   normal=normalize(mix(normal,up,.327)+vec3(undulation.x,.0,undulation.y)*eyeAxes*.011);
   vec3 direction=reflect(normalize(pos),normal);
   if(direction.z>-.041)return color;
   float stride=.057-.013*pos.z;
   float len=.074+stride,prev=.023;
   pos+=normal*(.034-.001*pos.z);
   for(int i=0;i<26;i++){
    vec3 point=pos+direction*len;
    vec2 uv=projectHit(point);
    vec2 room=min(uv,1.-uv);
    if(min(room.x,room.y)<.001)break;
    float depth=meter(depthAt(uv));
    float gap=-point.z-depth;
    if(gap>=0.&&gap<.392+1.31*stride){
     float a=prev,b=len;
     for(int j=0;j<5;j++){
      float m=.5*(a+b);
      vec3 probe=pos+direction*m;
      if(-probe.z>meter(depthAt(projectHit(probe))))b=m;else a=m;
     }
     vec3 hit=pos+direction*b;
     vec2 at=projectHit(hit);
     float error=abs(-hit.z-meter(depthAt(at)));
     float valid=1.-smoothstep(.043,.192+.0016*b,error);
     float fade=valid*smoothstep(.0,.056,min(room.x,room.y))*(1.-smoothstep(26.,55.,b));
     vec2 blur=pixel*(1.32-mask);
     vec3 image=readLight(rgbAt(at))*.52;
     image+=(readLight(rgbAt(at+blur))+readLight(rgbAt(at-blur)))*.24;
     return mix(color,min(image,vec3(2.97)),mask*fade);
    }
    prev=len;stride*=1.214;len+=stride;
    if(len>55.)break;
   }
   return color;
 }`
