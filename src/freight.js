// Deck coordinates are relative to the landward end of each cargo yard.
import {ports} from './plan.js'
function local(i){
 const [x,z,a]=ports[i],c=Math.cos(a),s=Math.sin(a)
 return 'mat2('+[c,-s,s,c].map(k=>k.toFixed(8))+')*(p.xz-vec2('+x.toFixed(6)+','+z.toFixed(6)+'))'
}
export const dockPaint=`
 float inkLine(float x,float halfW){
  float feather=max(.003,fwidth(x)*.68);
  return 1.-smoothstep(halfW-feather,halfW+feather,abs(x));
 }
 vec3 freight(vec3 p,vec3 surface,float wear,float fine,float d){
   vec2 u=p.x<0.?${local(0)}:${local(1)};
   float l=abs(u.x),z=u.y;
   vec2 slab=u*vec2(.137,.182);
   float tint=hash12(floor(slab));
   vec2 joint=(fract(slab+.5)-.5)*vec2(7.299,5.495);
   float grout=max(inkLine(joint.x,.014),inkLine(joint.y,.014));
   float crack=texture2D(cracksTex,p.xz*.138).r;
   float mottled=texture2D(noiseTex,p.xz*.041).r;
   float scrub=texture2D(noiseTex,p.xz*.171).a;
   float oil=smoothstep(.62,.818,.69*mottled+.15*scrub+.245*wear);
   vec3 concrete=surface*(.62+.122*tint+.733*crack+.114*wear-.294*oil-.43*grout);
   float pier=abs(l-85.);
   float guard=z>136.5?inkLine(pier-16.62,.136):max(inkLine(l-126.69,.138),inkLine(z-135.9,.138)*step(18.,pier));
   float apron=step(z,72.)*step(-6.,z);
   // Diagonal hatching along the crane rails, with a pair of worn tyre paths.
   float rail=inkLine(pier-5.26,.119)*step(92.,z)*step(z,135.);
   float diagonal=abs(fract((u.x+z)*.62)-.5);
   rail=max(rail,step(diagonal,.112)*step(111.,z)*step(z,123.)*step(pier,5.25));
   float lane=inkLine(l-6.77,.116)*step(z,82.);
   float divide=step(.43,fract((z+5.)/7.))*inkLine(u.x,.092)*step(z,75.);
   vec2 cell=abs(mod(u+vec2(8.,-10.5),vec2(16.,9.))-vec2(8.,4.5));
   float corner=max(inkLine(cell.x-6.43,.076)*step(.81,cell.y)*step(cell.y,1.72),
                    inkLine(cell.y-1.65,.066)*step(5.17,cell.x)*step(cell.x,6.46));
   corner*=step(8.,l)*step(l,103.)*step(10.5,z)*step(z,64.);
   float bay=inkLine(z-7.17,.116)*step(9.,l)*step(l,102.);
   float tyre=inkLine(abs(l-3.39)-.94,.206)*apron;
   float arrows=0.;
   vec2 v=vec2(abs(l-3.37),mod(z+18.,29.)-14.);
   v.y*=sign(u.x);
   arrows=max(inkLine(v.x,.149)*step(-1.61,v.y)*step(v.y,.61),
     inkLine(v.x+.61*v.y-.891,.16)*step(-.09,v.y)*step(v.y,1.49))*apron;
   concrete*=1.-tyre*(.058+.219*mottled);
   float ivory=max(divide,arrows);
   float amount=max(guard,max(lane,max(rail,max(corner,bay))));
   float alpha=smoothstep(.11,.582,.46*fine+.45*scrub+.25*crack);
   float fade=1.-smoothstep(68.,193.,d);
   vec3 color=mix(concrete,vec3(.796,.639,.301),amount*.842*alpha*fade);
   return mix(color,vec3(.837,.82,.716),ivory*.82*alpha*fade);
 }`
