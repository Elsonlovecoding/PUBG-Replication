import * as T from 'three'
import {rand,clamp} from './math.js'

// One tile stores a distance to the two nearest bubbles, a soft cell edge
// and its random thickness. Integer cell counts make the edges periodic.
export function bubbles(){
 const n=256,cells=16,r=rand(1953),a=new Float32Array(cells*cells*3)
 for(let i=0;i<a.length;i++)a[i]=r()
 const bytes=new Uint8Array(n*n*4)
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
  let x=col*cells/n,y=row*cells/n,k=(row*n+col)*4
  const u=Math.floor(x),v=Math.floor(y)
  let first=5,second=5,grain=0
  for(let j=v-1;j<=v+1;j++)for(let i=u-1;i<=u+1;i++){
   const t=((i&15)+cells*(j&15))*3
   const dx=x-i-.05-.90*a[t],dy=y-j-.05-.90*a[t+1],d=dx*dx+dy*dy
   if(d<first){second=first;first=d;grain=a[t+2]}
   else if(d<second)second=d
  }
  const gap=Math.sqrt(second)-Math.sqrt(first)
  bytes[k]=clamp(255-Math.round(873*gap),0,255)
  bytes[k+1]=clamp(Math.round(266*Math.sqrt(first)),0,255)
  bytes[k+2]=Math.round(255*grain)
  bytes[k+3]=clamp(255-Math.round(2014*gap),0,255)
 }
 const t=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 return t
}

export const disturbance=`
 uniform sampler2D bubbles;
 uniform vec4 span,deck;
 // Real bridge deck dimensions drive shade and the interaction at each pier.
 vec3 crossing(vec2 p){
   vec2 along=deck.xy,side=vec2(-along.y,along.x);
   vec2 local=p-span.xy;
   vec2 q=vec2(dot(local,along),dot(local,side));
   vec2 offset=sun.xz*(deck.w/sun.y);
   vec2 shadow=abs(q+vec2(dot(offset,along),dot(offset,side)))-vec2(span.z,span.w);
   float shade=1.-smoothstep(-.71,1.3,max(shadow.x,shadow.y));
   float dist=abs(q.x)-span.z;
   float support=abs(mod(q.x+span.z+.5*deck.z,deck.z)-.5*deck.z);
   float strut=abs(abs(q.y)-.677*(span.w-.192));
   vec2 around=max(vec2(support-2.13,strut-1.915),vec2(0.));
   float margin=length(around);
   float activePier=step(dist,-.5*deck.z);
   return vec3(shade,exp(-2.86*margin)*activePier,exp(-margin*.46)*activePier);
 }
 float cellsFoam(vec2 p, vec2 warp, float strength){
   vec4 fleck=texture2D(bubbles,(p+.088*warp)*1.18);
   vec4 lobe=texture2D(bubbles,(p.yx+.26*warp)*.253);
   float fizz=.126+.631*fleck.r+.434*lobe.r+.243*fleck.a;
   float cells=.316+.776*fizz+fleck.g*.35;
   float holes=(1.-smoothstep(.26,.558,lobe.g))*(.635+.296*fleck.b);
   return clamp(strength*cells*(1.-.774*holes)-.243*(1.-fleck.g)*lobe.b,0.,1.);
 }
 float wakeShape(vec2 x,vec2 warp,inout vec2 slope,out float cover){
   cover=0.;
   vec2 body=x-bather.xy;
   if(wake.w<.001||dot(body,body)>48.)return 0.;
   vec2 sideDir=vec2(-bather.w,bather.z);
   float side=dot(body,sideDir),back=-dot(body,bather.zw);
   float scatter=texture2D(noiseTex,x*.61+clock*.016).a;
   float cellular=texture2D(noiseTex,x*1.13-clock*.028).r;
   float s=abs(side);
   float trail=smoothstep(-.57,.35,back)*(1.-smoothstep(.36,4.7,back));
   float line=s-.245-.32*back+.16*(scatter-.5);
   float phase=line*15.1-1.4*clock+back*1.37;
   float feather=exp(-3.47*abs(line))*trail*wake.w;
   float u=length(vec2(side,back*.62));
   float rad=u+.09*(scatter-.5);
   float front=exp(-6.3*abs(rad-.387))*wake.w;
   cover=(1.-smoothstep(.0,.694,u))*.389;
   float bow=sin(13.*rad-6.67*clock)*exp(-1.65*u);
   slope+=normalize(body+vec2(.0001))*bow*.398*wake.w;
   slope+=sideDir*sign(side)*cos(phase)*feather*.302;
   float pulse=.58+.42*sin(back*6.4-clock*5.48+cellular*6.);
   float froth=(front*.943+feather*(.277+.68*pulse)+trail*exp(-1.73*s)*.48*wake.w)*smoothstep(.292,.671,scatter*.64+cellular*.46);
   if(wake.z<2.1){
    vec2 offset=x-wake.xy;
    float a=length(offset)-.316-1.68*wake.z+.185*(scatter-.5);
    float ring=exp(-4.2*abs(a))*(1.-smoothstep(.0,2.1,wake.z));
    slope+=normalize(offset+vec2(.0001))*ring*.51*sin(13.*a);
    froth+=ring*(.677+scatter);
   }
   return cellsFoam(x+.133*body,warp,froth*.916);
 }
 float foamLine(vec2 x,float depth,float level,vec2 warp,float d,float post){
   float coast=1.-smoothstep(.07,2.45,level);
   if(coast+post<.002)return 0.;
   float a=sin(dot(x,vec2(.132,.054))+.5*sin(x.y*.302));
   float t=clock*1.247+level*3.39+dot(x,vec2(.081,-.108))+1.62*a;
   float rough=texture2D(noiseTex,x*.054+warp*.02+clock*.0027).r;
   float face=.5+.5*sin(t+warp.x*2.1+rough*1.73);
   float fade=1.-smoothstep(92.,470.,d);
   float crest=smoothstep(.618,.978,face+.145*(rough-.51));
   float froth=coast*(.032+.44*crest+.175*face)*(.35+.75*rough);
   if(fade>.001){
    vec2 uv=x+warp*.255;
    vec2 flow=vec2(-.137,-.048)*clock;
    vec4 bubbles1=texture2D(noiseTex,(uv+flow)*.241);
    vec4 bubbles2=texture2D(noiseTex,(uv.yx-.24*flow)*.529);
    float volume=bubbles1.r*.59+bubbles2.a*.41+rough*.095;
    float broken=smoothstep(.31,.764,volume+.171*face-.094);
    // Thin, fast leading edge with a reticulated trailing film.
    float ridge=exp(-45.*abs(depth-.054+.123*(volume-.531)));
    float edge=(1.-smoothstep(.0,.263,depth))*(.204*broken+.902*ridge);
    float shore=coast*smoothstep(.503,.855,volume+crest*.178);
    float swell=sin(10.26*depth-clock*2.47+5.3*rough+2.42*warp.x);
    float comb=smoothstep(.445,.987,swell)*smoothstep(.11,.405,depth);
    float source=edge+shore*(.206+crest*.509)+comb*broken*coast*.532;
    source+=post*(.43+.81*broken);
    float lace=cellsFoam(x+flow,warp*1.19,source);
    froth=mix(froth,lace,fade);
   }
   return clamp(froth,0.,.988);
 }
`
