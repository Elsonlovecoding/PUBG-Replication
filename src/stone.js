// One weathered material for exposed faces and loose fragments. Evaluate in
// three planes so stratification continues around an outcrop as the grade turns.
export const stone=`
 uniform sampler2D cracksTex;

 float stoneValue(vec3 p,vec3 wt){
  return dot(wt,vec3(texture2D(cracksTex,p.zy).g,
                     texture2D(cracksTex,p.xz).g,
                     texture2D(cracksTex,p.xy).g));
 }
 vec2 outcrop(vec3 p,vec3 normal,float d){
  vec3 wt=normal*normal;wt*=wt;wt/=dot(wt,vec3(1.));
  // Gently tilt the bedding plane and weather it at two separate scales.
  p.y+=.134*p.x+.061*p.z;
  float breaks=texture2D(noiseTex,(p.xz+vec2(.481,.272)*p.y)*.0124).r-.5;
  float layer=texture2D(noiseTex,vec2(.0028*(p.x-p.z),.017*p.y+.01*breaks)).a;
  vec3 seam=p*vec3(.044,.073,.044)+breaks*.042;
  float large=stoneValue(seam,wt)-.5;
  float small=stoneValue(p*.27+vec3(.23,.15,.47),wt)-.5;
  float seamShade=smoothstep(.14,.37,layer+.471*large);
  float relief=large*.942+small*(.877-smoothstep(55.,309.,d)*.824);
  float stratum=(layer-.52)*.211+breaks*.31;
  return vec2(clamp(.947+relief*1.56+stratum-.14*(1.-seamShade),.385,1.58),relief+stratum*.51);
 }
 // Screen-space surface gradient for a scalar height. The same approximation
 // is valid on diagonal slopes and vertical faces without a tangent mesh.
 vec3 roughen(vec3 n,vec3 p,float h,float weight){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 ax=cross(dy,n),ay=cross(n,dx);
  float value=dot(dx,ax);
  vec3 grad=(dFdx(h)*ax+dFdy(h)*ay)*(sign(value)/max(abs(value),.000001));
  return normalize(n-weight*clamp(grad,vec3(-2.3),vec3(2.3)));
 }
`
