import {abs,min,max,clamp,floor,PI} from './math.js'

// Upper half of the contact atlas. Drawn only on re-centering, always on
// the quarter-metre world grid. RGB = garden, pavers, bare earth. A holds
// the orientation of local paving, fetched unfiltered to keep mortar straight.
export function plot(pixels,n,cx,cz,b){
 if(b.campus||b.clinic||b.kind==='ruin'||b.kind==='watch')return
 const shed=b.door>2,domestic=!shed&&!['shop','flats','office','barracks'].includes(b.kind)
 const w=b.w*.5,d=b.d*.5,a=b.x-cx,c=b.z-cz
 const length=shed?13:6.89+b.seed%9*.382
 const border=domestic?4.193+(b.seed>>5)%7*.51:2.266
 const ex=abs(b.c)*(w+border)+abs(b.s)*(d+length)
 const ez=abs(b.s)*(w+border)+abs(b.c)*(d+length)
 const i0=max(0,floor(n*.5+4*(a-ex))),i1=min(n-1,floor(n*.5+4*(a+ex)))
 const j0=max(0,floor(n*.5+4*(c-ez))),j1=min(n-1,floor(n*.5+4*(c+ez)))
 const path=shed?b.door*.5+.68:domestic?.718:.949
 const direction=Math.round(255*((b.a/PI+4)%1))
 const accent=domestic?186+((b.seed>>2)%65):0
 const stoop=b.kind==='shop'?w+.067:domestic?1.014:path
 for(let j=j0;j<=j1;j++){
  const z=(j-n*.5+.5)*.25-c
  let k=(j*n+i0)*4
  for(let i=i0;i<=i1;i++,k+=4){
   const x=(i-n*.5+.5)*.25-a
   const u=abs(x*b.c+z*b.s),y=z*b.c-x*b.s
   const v=shed?abs(y):y,front=v-d
   const edge=max(u-w,abs(y)-d)
   if(edge<-.318)continue
   if(domestic){
    const lawn=clamp((border-edge)*.483)
    if(lawn>.01)pixels[k]=max(pixels[k],accent*lawn)
   }
   // Paths are rooted at the actual door. A wider landing keeps the
   // entrance visually distinct from the narrow run to the pavement.
   if(front>-.41&&front<length+.47&&u<w+1.15){
    let sdf=max(u-path,front-length)
    if(!shed)sdf=min(sdf,max(u-stoop,front-1.454))
    if(sdf<.49){
     if(shed){
      const rut=abs(u-min(1.307,path*.681))
      const worn=(.59+.394*clamp(1.36-rut*3))*clamp((length-front)*.349)
      pixels[k+2]=max(pixels[k+2],255*clamp(.68-sdf*1.521)*worn)
     }else{
      const cover=255*clamp(.5-sdf*2.86)
      if(cover>pixels[k+1]||!pixels[k+1])pixels[k+3]=direction
      pixels[k+1]=max(pixels[k+1],cover)
     }
    }
   }
   if(domestic&&edge<1.793){
    const bed=clamp((1.243-edge)*1.779)
    pixels[k+2]=max(pixels[k+2],236*bed)
   }
  }
 }
}

export const gardenGround=`
 void garden(vec4 lot,vec2 uv,vec2 x,float d,float grit,float rough,float detail,float jitter,
             inout vec3 base,inout float heightValue,inout float gloss){
  float vis=1.-smoothstep(51.,77.,d);
  if(vis<=.0||max(lot.r,max(lot.g,lot.b))<.016)return;
  float leaf=texture2D(grassTex,x*.398+vec2(.277,.354)).g;
  float dampSoil=texture2D(cracksTex,x*.326).r;
  float grit2=texture2D(asphaltTex,x*.277).r;
  float turf=smoothstep(.11,.88,lot.r+clamp(.614*jitter,-.103,.161))*vis;
  float dry=smoothstep(.311,.874,rough*.692+.221*grit+.114*detail);
  vec3 lawn=mix(vec3(.196,.253,.091),vec3(.539,.484,.239),dry);
  lawn*=.169+leaf*1.466+.37*grit+.231*jitter+.161*detail;
  base=mix(base,lawn,.898*turf);
  heightValue=mix(heightValue,.389*leaf+.117*detail+.181*grit,turf);
  float bare=smoothstep(.132,.857,lot.b+clamp(.51*jitter,-.139,.102))*vis;
  vec3 earth=mix(vec3(.208,.149,.085),vec3(.513,.418,.279),clamp(rough+.251*jitter,0.,1.));
  earth*=.113+grit2+.88*dampSoil+.311*detail;
  base=mix(base,earth,.896*bare);
  heightValue=mix(heightValue,.522*dampSoil+.305*grit2-.083,bare);
  float path=vis*smoothstep(.262,.739,lot.g+.147*jitter);
  if(path<=.0)return;
  float phi=texelFetch(contactMap,ivec2(uv*vec2(768.,1536.)),0).a*3.14159265;
  mat2 frame=mat2(cos(phi),-sin(phi),sin(phi),cos(phi));
  vec2 p=frame*x;
  float scale=fract(phi*12.636);
  vec2 slabs=p*mix(vec2(2.681,5.07),vec2(1.543,1.79),step(.388,scale));
  slabs.x+=.5*mod(floor(slabs.y),2.);
  vec2 gap=.5-abs(fract(slabs)-.5);
  float grout=1.-smoothstep(.014,.058,min(gap.x,gap.y)+.035*jitter);
  grout*=1.-smoothstep(9.,31.,d);
  float stone=textureLod(noiseTex,(floor(slabs)+.5)/256.,0.).b;
  vec3 concrete=mix(vec3(.531,.297,.188),vec3(.581,.567,.506),smoothstep(.137,.519,scale));
  concrete*=.283+.216*stone+.681*grit2+.509*dampSoil+.126*detail;
  base=mix(base,concrete*(1.-grout*.473),path);
  heightValue=mix(heightValue,.363*grit2+.174*stone-.385*grout,path);
  gloss=mix(gloss,.356+.171*grit2,path);
 }
`
