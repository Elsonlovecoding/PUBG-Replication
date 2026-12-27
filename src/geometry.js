import * as T from 'three'
import {sin,cos,hypot,TAU} from './math.js'
import {vary,cast,shadowV,air,lighting} from './light.js'
import {stone} from './stone.js'
import {dockPaint} from './freight.js'
import {dome} from './daylight.js'
import {litWindows} from './lamps.js'
import {glaze} from './after-rain.js'
import {finish} from './surface.js'
import {fixtures} from './fixtures.js'
// A static mesh records a material ID alongside display-referred albedo and occlusion.
// Indices are local, so a whole city block can share one vertex buffer.
export const PLAIN=0,STUCCO=1,TILE=2,WOOD=3,IRON=4,GLASS=5,TARMAC=6,BRICK=7,AIRFRAME=8,FABRIC=9,STONE=10,BEACON=11,CLAD=12,CARGO=13,PLATE=14
export const worldVertex=shadowV+vary+`
 attribute vec4 paint;
 varying vec4 pigment;
 varying vec3 localP;
 void main(){
  localP=position;
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(modelMatrix)*normal);
  #ifdef MOTOR
   if(dot(N,cameraPosition-P)<0.)N=-N;
  #endif
  pigment=vec4(paint.rgb,paint.a*255.);
  `+cast+`
 }`
export const worldFragment=vary+lighting+air+stone+dome+finish+glaze+fixtures+`
 uniform sampler2D signTex,planksTex,roofTex,saltTex,asphaltTex;
 #ifdef MOTOR
 uniform vec4 vehicleSignals;
 #endif
 varying vec4 pigment;
 varying vec3 localP;
 ${dockPaint}
 float seam(float uv,float width){float e=abs(fract(uv+.5)-.5);return 1.-smoothstep(0.,max(fwidth(uv)*1.2,width),e);}
 void main(){
  #include <logdepthbuf_fragment>
  vec3 n=normalize(N);vec3 albedo=pigment.rgb;
  float id=floor(pigment.a+.5);
  bool lantern=id==30.;
  if(lantern){id=5.;albedo=vec3(.129,.158,.173);}
  vec3 v=cameraPosition-P;
  float d=length(v);v/=max(d,.0001);
  // Exterior reflection on the control tower. Preserve a clear view from the cab.
  if(id==33.){if(dot(n,v)<0.)discard;id=5.;}
  if(dot(n,v)<0.)n=-n;
  float rough=.84,metal=0.,shine=0.;
  float bumped=0.,heightValue=0.;
  vec3 unperturbed=n;
  if(id>0.&&d<1050.){
   #ifdef MOTOR
   vec3 U=localP;
   #else
   vec3 U=(id==8.||id==9.||id==14.)?localP:P;
   #endif
   vec2 uv=abs(n.y)>.66?U.xz:vec2(abs(n.x)>.65?U.z:U.x,U.y);
   if(id==8.)uv=abs(n.y)>.66?U.xz:vec2(U.z+.314*U.x,U.y);
   float wear=texture2D(noiseTex,uv*.032).r;
   float micro=texture2D(noiseTex,uv*.281).a;
   float grit=texture2D(saltTex,uv*.21).r;
   shine=.268;
   float weather=.796+grit*.395+wear*.108+micro*.06;
   if(id==1.||id==7.||id==10.||id==22.){
    albedo*=.56+grit*.84+wear*.21+micro*.07;
    albedo*=1.-.21*smoothstep(.73,.9,texture2D(noiseTex,uv*vec2(.35,.03)).r)*smoothstep(.41,.8,wear);
    // Flaked render, showing a broken edge of mortar or original brick.
    float lime=0.;
    if(id==22.&&d<287.){
     float hair=texture2D(cracksTex,uv*.129).r;
     float streak=texture2D(noiseTex,uv*vec2(.527,.02)).a;
     float drips=texture2D(noiseTex,uv*vec2(.12,.029)).r;
     float rain=smoothstep(.546,.806,streak*.32+drips*.666+grit*.132);
     float gap=wear*.34+micro*.16+hair*.365+grit*.42+drips*.09;
     float fade=1.-smoothstep(141.,286.,d);
     lime=(1.-smoothstep(.413,.445,gap))*fade;
     albedo*=1.-fade*(.29*rain+.36*(1.-smoothstep(.42,.495,gap)));
     albedo=mix(albedo,vec3(.307,.258,.211)+grit*.25,lime*.8);
    }
    if(id==7.||lime>.15){
     vec2 b=uv*vec2(3.8,10.);
     b.x+=.5*floor(mod(b.y,2.));
     float mortar=max(seam(b.y,.12),seam(b.x,.043));
     heightValue-=.429*mortar*(id==7.?1.:lime);
     vec3 clay=id==7.?albedo:vec3(.426,.24,.153)*(.49+grit);
     clay*=.775+.4*hash12(floor(b));
     clay=mix(clay,vec3(.67,.595,.47),mortar*.64*(1.-smoothstep(15.,46.,d)));
     albedo=mix(albedo,clay,id==7.?1.:lime*.926);
    }
    heightValue+=grit*.74-lime*.37+micro*.134;
    bumped=.061;
    rough=.831+.117*wear;
    if(id==10.){
     float cracks=texture2D(cracksTex,uv*.226).r;
     albedo*=.64+.99*cracks;
     heightValue+=cracks*.49;
     rough-=.135;
    }
   }
   if(id==21.){
    vec2 tile=uv*3.88;
    float line=max(seam(tile.x,.048),seam(tile.y,.048));
    albedo*=mix(.782+.304*hash12(floor(tile)),.429,line*(1.-smoothstep(12.,29.,d)));
    albedo*=.437+grit*.7+wear*.31;
    heightValue=grit*.073-line*.52;
    bumped=.042;rough=.235+.22*wear;shine=.946;
   }
   if(id==20.){
    if(n.y>.7)albedo=freight(P,albedo,wear,micro,d);
    else albedo*=weather*(.74+.58*grit);
   }
   if(id==18.){
    vec2 exposed=outcrop(P,n,d);
    albedo*=exposed.x;
    heightValue=exposed.y;bumped=.187;rough=.756;shine=.518;
   }
   if(id==2.){
    vec3 tile=texture2D(roofTex,uv*.255).rrr;
    albedo*=mix(vec3(1.),tile*1.8,.94)*weather;
    heightValue=tile.x+grit*.114;bumped=.106;rough=.691+.183*grit;shine=.649;
   }
   if(id==3.){
    vec3 oak=texture2D(planksTex,uv*vec2(.33,.197)).rgb;
    albedo*=oak*vec3(2.58,3.19,4.)*weather;
    heightValue=oak.g+.14*grit+.092*micro;
    bumped=.069;rough=.58+.254*wear;shine=.527;
    if(P.y<1.61){
     float soaked=1.-smoothstep(.043,1.28,P.y+.331*(micro-.5));
     albedo*=1.-.42*soaked;
     rough-=.34*soaked;shine+=.457*soaked;
    }
   }
   if(id==4.||id==12.||id==13.){
    albedo*=weather*weather;
    float oxide=smoothstep(.7,.84,wear*.72+grit*.41);
    albedo=mix(albedo,vec3(.356,.175,.093),.74*oxide);
    heightValue=.199*grit-.707*oxide+micro*.082;
    bumped=.027;
    metal=mix(.207,.009,oxide);rough=.339+.188*wear+.324*oxide;shine=.824;
    if(max(albedo.r,max(albedo.g,albedo.b))<.198){metal=.017;rough+=.196;shine=.38;}
    if(id==12.||id==13.){
      float rib=uv.x*5.5;
      float raised=sin(6.2831853*rib);
      float corrugation=smoothstep(-.69,.61,raised);
      heightValue+=.411*corrugation;
      bumped=.048;rough+=.099;
      albedo*=1.+(.077*corrugation-.104*seam(rib,.092))*(1.-smoothstep(31.,115.,d));
    }
   }
   if(id==5.){
    float drip=texture2D(noiseTex,uv*vec2(.226,.018)).a;
    float dust=smoothstep(.49,.88,wear*.58+.167*micro+.284*drip+.14*grit);
    rough=.067+.137*dust+.057*grit;shine=1.32-.287*dust;
    heightValue=wear+.028*drip;
    bumped=.0057;
    albedo*=.791+grit*.35+.226*drip;
   }
   if(id==6.){
    float stone=texture2D(asphaltTex,uv*.17).r,crack=texture2D(cracksTex,uv*.134).r;
    albedo*=.12+stone*1.19+crack*.82;
    heightValue=stone+.453*crack;bumped=.038;
    rough=.625+.263*wear;shine=.599;
   }
   if(id==8.||id==14.){
    vec2 panel=vec2(uv.x*1.04,uv.y*.84);
    vec2 dx=abs(fract(panel+.5)-.5),px=max(fwidth(panel),vec2(.0001));
    vec2 joint=1.-smoothstep(vec2(.0),px*.93+vec2(.008),dx);
    float seams=max(joint.x*clamp(.032/px.x,0.,1.),joint.y*clamp(.036/px.y,0.,1.));
    float edgeFade=1.-smoothstep(.14,.47,max(px.x,px.y));
    float panelTone=(hash12(floor(panel))-.5)*.074*edgeFade;
    float grime=texture2D(noiseTex,uv*vec2(.24,.047)).r;
    float streak=texture2D(noiseTex,uv*vec2(.97,.033)).a;
    float tarmish=texture2D(cracksTex,uv*.082).r;
    float dust=smoothstep(.52,.87,grime*.56+wear*.33+streak*.15+micro*.09);
    albedo*=.751+.37*grit+.20*wear+.165*micro+.092*tarmish+panelTone-.14*dust-.227*seams;
    albedo=mix(albedo,vec3(.71,.68,.56),.039*streak);
    // Small recessed fasteners follow panel joints. Fade them before
    // the image footprint becomes too large to resolve their spacing.
    vec2 fasten=abs(fract((panel.yx-.019)*vec2(7.,8.))-.5)/vec2(7.,8.);
    float radius=min(length(vec2(dx.x-.033,fasten.x)),length(vec2(dx.y-.026,fasten.y)));
    float rivet=(1.-smoothstep(.004,.014+px.y,radius))*(1.-smoothstep(.013,.061,max(px.x,px.y)));
    heightValue=.062*micro+.21*wear-.144*seams+.137*rivet;
    bumped=.039;
    albedo*=1.-.253*rivet;
    rough=.311+.137*dust+.098*grit;
    metal=.141+.092*streak;
    shine=.842;
    if(id==8.){
     float upper=smoothstep(.4,2.4,U.y);
     float axial=1.-smoothstep(2.19,3.54,abs(U.x));
     float underWing=1.-smoothstep(2.8,5.24,abs(U.z+2.1));
     albedo*=1.-.231*axial*underWing*(1.-upper);
     float engine=min(abs(abs(U.x)-5.82),abs(abs(U.x)-11.45));
     albedo*=1.-.277*(1.-smoothstep(.0,1.48,engine))*smoothstep(-3.6,.18,U.z)*(.48+.83*streak);
    }
    if(id==14.){rough+=.094;metal=.316;}
   }
   if(id==9.){
    albedo*=.89+micro*.09+grit*.168;
    heightValue=grit+.311*micro;bumped=.024;
    rough=.741;shine=.333;
   }
   if(id==16.){
    vec2 blocks=uv*vec2(.954,1.08);
    float joint=max(seam(blocks.x,.018),seam(blocks.y,.018));
    float tone=.825+.218*hash12(floor(blocks));
    float border=joint*(1.-smoothstep(16.,80.,d));
    float stains=texture2D(cracksTex,uv*.059).r;
    heightValue=grit+.43*stains-.357*border;
    bumped=.052;rough=.587+stains*.27;shine=.52;
    albedo*=tone*(.345+grit*.868+.352*stains+.172*micro+.206*wear)*(1.-border*.49);
   }
   #ifdef MOTOR
   // A dielectric clear coat over the colored metal, rubber with broad
   // grazing reflections, and bright but rough brushed aluminum.
   if(id==23.){
    float runoff=texture2D(noiseTex,uv*vec2(.31,.024)).a;
    float dirt=smoothstep(.7,.91,grit*.742+.336*wear+.314*runoff)*(1.-smoothstep(.147,.993,U.y));
    float chip=smoothstep(.826,.914,.47*wear+.376*micro+.323*runoff);
    albedo*=.895+.096*wear+.084*grit+.087*micro;
    albedo=mix(albedo,vec3(.373,.343,.256),dirt*.434);
    albedo*=1.-.263*chip;
    rough=.223+grit*.094+dirt*.279+chip*.158;
    heightValue=wear*.24+runoff*.09-chip*.247;
    bumped=.0098;shine=1.089;metal=.189;
   }
   if(id==24.){rough=.179+grit*.165;metal=.852;shine=1.134;albedo*=weather;}
   if(id==25.||id==26.){
    albedo*=.632+.416*grit+.279*micro+.147*wear;
    rough=.662+.24*wear;shine=id==25.?.383:.643;
    heightValue=micro*.61+grit;bumped=.023;
   }
   if(id==27.||id==28.){shine=1.32;rough=.167;metal=.387;}
   if(id==29.){albedo*=.77+.28*sin(U.y*109.);shine=.481;rough=.41;}
   #endif
   #ifndef MOTOR
   if(id==34.){
    vec3 pos=pigment.xyz*2.-1.;
    float radius=length(pos.yz);
    float face=1.-smoothstep(.722,.756,radius);
    float turn=atan(pos.z+.00002,pos.y)*.15915494;
    float edge=abs(pos.x);
    float bands=(1.-smoothstep(.006,.027,abs(edge-.488)))*(1.-face);
    float spiral=radius*16.34-turn+.414*grit+.093*sin(turn*12.566)+.158*sin(pos.z*19.3);
    float roll=.5+.5*sin(6.283185*spiral);
    float wrap=.5+.5*cos(turn*207.35+micro+pos.x*1.48);
    float straw=texture2D(saltTex,vec2(edge*1.35,turn*.547)+vec2(.51*radius,.076*micro)).r;
    float grain=mix(wrap,roll,face);
    float grainScale=1.-smoothstep(7.,23.,d);
    float fibers=texture2D(saltTex,vec2(spiral*.009,turn*.613)+pos.yz*.261).r;
    float layers=.246+.62*grit+.197*straw+.192*micro+.11*wear+.284*fibers+.126*(grain-.46)*grainScale;
    layers*=.517+.491*smoothstep(-.753,-.127,pos.y);
    albedo=mix(vec3(.721,.595,.347),vec3(.379,.291,.153),bands)*layers;
    albedo*=1.-.224*face*(1.-smoothstep(.0,.094,radius));
    heightValue=.076*grain+.344*grit+.047*micro-.145*bands;
    rough=.87+.076*micro;shine=.185;bumped=.0084;
   }
   #endif
   if(id==17.)albedo=texture2D(signTex,pigment.rg).rgb*(.89+.21*wear+.064*micro);
  }
  // Compute all screen-space derivatives before the material branch so a
  // silhouette never reuses an undefined tangent from another surface.
  float detail=1.-smoothstep(16.,id==18.?119.:72.,d);
  vec3 perturbed=roughen(unperturbed,P,heightValue,bumped*detail);
  vec3 dxN=dFdx(perturbed),dyN=dFdy(perturbed);
  float spread=dot(dxN,dxN)+dot(dyN,dyN);
  rough=clamp(sqrt(rough*rough+min(.081,spread*.12)),.074,.99);
  n=perturbed;
  if(skyMood.y>.01&&id!=5.&&id!=15.&&id!=9.&&id!=6.&&id!=8.&&id!=11.&&id<24.){
    float damp=smoothstep(.11,.89,n.y+.237);
    rough*=1.-.46*damp;
    albedo*=1.-.167*damp;
    shine+=.289*damp;
  }
  float shade=getShadowMask();
  vec3 col=diffuseSky(albedo,n,shade,P);
  if(shine>.0&&d<480.)col=mix(col,finishSurface(col,albedo,n,v,shade,d,id,rough,metal,shine),1.-smoothstep(198.,480.,d));
  if(id==9.)col+=albedo*vec3(.25,.18,.118)*shade*max(.0,dot(-n,sun));
  if(bulbCount>0&&d<19.&&id!=15.&&grade>.5){
   float fade=1.-smoothstep(11.,19.,d);
   col=sqrt(col*col+roomLight(P,n,v,albedo,rough)*fade);
  }
  ${litWindows}
  if(id==15.)col=albedo*vec3(1.937,1.892,1.72);
  if(id==19.){
    float ray=pow(max(0.,dot(n.xz,vec2(cos(clock*.86),sin(clock*.86)))),4.);
    col=mix(col+vec3(.04,.08,.118),vec3(1.31,1.15,.62),ray);
  }
  if(id==11.)col=albedo*(.58+1.22*pow(max(0.,sin(clock*5.)),12.));
  #ifndef MOTOR
  if(d<19.&&id!=9.)col*=contactShade(P);
  #endif
  float coverage=1.;
  if(id==6.)coverage-=runoff(P,unperturbed,v,d,shade,1.,heightValue,col);
  #ifdef MOTOR
   if(id==27.)col+=albedo*(.166+.795*vehicleSignals.x);
   if(id==28.)col+=albedo*(.27+1.958*vehicleSignals.y);
   if(id==5.)coverage=vehicleSignals.z;
  #endif
  gl_FragColor=vec4(aerial(col,P),coverage);
 }`
export function surfaceMat(light,closed=false){
 const side=closed?T.FrontSide:T.DoubleSide
 return light.shader(worldVertex,worldFragment,{side,shadowSide:side})
}
const temp=new T.Vector3(),other=new T.Vector3()
export function tint(col,v){
 return (Math.min(255,(col>>16)*v)<<16)|(Math.min(255,((col>>8)&255)*v)<<8)|Math.min(255,(col&255)*v)
}
export class Kit{
 constructor(){
  this.xyz=[];this.nor=[];this.paint=[];this.idx=[]
  this.set()
 }
 set(o){
  this.c=o?.c??1;this.s=o?.s??0;this.x=o?.x||0;this.z=o?.z||0;return this
 }
 vertex(p,n,col,mat=0,ao=1){
  const c=this.c,s=this.s
  this.xyz.push(this.x+p[0]*c-p[2]*s,p[1],this.z+p[0]*s+p[2]*c)
  this.nor.push(n[0]*c-n[2]*s,n[1],n[0]*s+n[2]*c)
  this.paint.push((col>>16)*ao/255,((col>>8)&255)*ao/255,(col&255)*ao/255,mat)
 }
 quad(a,b,c,d,color,mat=0,ao=1,enclosed=false){
  temp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  other.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  let n=temp.cross(other).normalize().toArray(),i=this.xyz.length/3
  this.vertex(a,n,color,mat,ao);this.vertex(b,n,color,mat,ao);this.vertex(c,n,color,mat)
  this.idx.push(i,i+1,i+2)
  if(d){this.vertex(d,n,color,mat);this.idx.push(i,i+2,i+3)}
  if(this.cull&&!enclosed){
   this.idx.push(i,i+2,i+1)
   if(d)this.idx.push(i,i+3,i+2)
  }
 }
 emitter(x,y,z,area){
  this.emitters??=[]
  const flux=Math.min(2.087,.628+area*1.967)
  this.emitters.push(new T.Vector4(this.x+x*this.c-z*this.s,y-.033,this.z+x*this.s+z*this.c,flux))
 }
 box(x,y,z,w,h,d,col,mat=0,ao=.91,rot=0){
  if(mat===15)this.emitter(x,y,z,w*d)
  let X=w*.5,Y=h*.5,Z=d*.5,s=sin(rot),c=cos(rot)
  const p=(u,v,t)=>[x+u*c-t*s,y+v,z+u*s+t*c]
  let a=p(-X,-Y,-Z),b=p(X,-Y,-Z),e=p(X,-Y,Z),f=p(-X,-Y,Z)
  let g=p(-X,Y,-Z),j=p(X,Y,-Z),k=p(X,Y,Z),l=p(-X,Y,Z)
  const solid=w*h*d>0
  this.quad(b,a,g,j,col,mat,ao,solid);this.quad(f,e,k,l,col,mat,ao,solid)
  this.quad(a,f,l,g,col,mat,ao,solid);this.quad(e,b,j,k,col,mat,ao,solid)
  this.quad(l,k,j,g,col,mat,1,solid);this.quad(a,b,e,f,col,mat,1,solid)
 }
 // A tapered cylinder between arbitrary points, with optional end caps.
 tube(a,b,r,q,col,mat=0,segments=8,caps=true){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)
  if(len<1e-6)return
  const dir=[dx/len,dy/len,dz/len]
  let u=temp.fromArray(dir).cross(other.set(0,Math.abs(dir[1])>.95?0:1,Math.abs(dir[1])>.95?1:0)).normalize().toArray()
  let v=other.fromArray(dir).cross(temp.fromArray(u)).toArray()
  const k=this.xyz.length/3
  for(let i=0;i<segments;i++){
   let ang=i*TAU/segments,h=cos(ang),l=sin(ang)
   let n=[u[0]*h+v[0]*l,u[1]*h+v[1]*l,u[2]*h+v[2]*l]
   let pa=[a[0]+n[0]*r,a[1]+n[1]*r,a[2]+n[2]*r],pb=[b[0]+n[0]*q,b[1]+n[1]*q,b[2]+n[2]*q]
   if(q!==r){
    const incline=(r-q)/len
    n=[n[0]+dir[0]*incline,n[1]+dir[1]*incline,n[2]+dir[2]*incline]
   }
   this.vertex(pa,n,col,mat,.95);this.vertex(pb,n,col,mat)
   let x=k+i*2,y=k+((i+1)%segments)*2
   this.idx.push(x,y,x+1,x+1,y,y+1)
   if(this.cull&&!caps&&Math.max(r,q)>.12)this.idx.push(x,x+1,y,x+1,y+1,y)
  }
  if(caps){
   for(let h=0;h<2;h++){
    let j=this.xyz.length/3
    for(let i=0;i<segments;i++){
     let ang=i*TAU/segments,radius=h?q:r
     this.vertex((h?b:a).map((t,k)=>t+radius*(u[k]*cos(ang)+v[k]*sin(ang))),h?dir:dir.map(t=>-t),col,mat)
     if(i>1){if(h)this.idx.push(j,j+i-1,j+i);else this.idx.push(j,j+i,j+i-1)}
    }
   }
  }
 }
 beam(a,b,r,col,mat=4,n=5){this.tube(a,b,r,r,col,mat,n,false)}
 column(x,y,z,r,h,col,mat=4,n=12){if(mat===15)this.emitter(x,y,z,Math.PI*r*r);this.tube([x,y,z],[x,y+h,z],r,r,col,mat,n)}
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  const normals=new Int8Array(this.nor.length),paint=new Uint8Array(this.paint.length)
  for(let i=0;i<normals.length;i+=3){
   const x=this.nor[i],y=this.nor[i+1],z=this.nor[i+2]
   const inv=127/(Math.sqrt(x*x+y*y+z*z)||1)
   normals[i]=Math.round(x*inv);normals[i+1]=Math.round(y*inv);normals[i+2]=Math.round(z*inv)
  }
  for(let i=0;i<paint.length;i++)paint[i]=i%4===3?this.paint[i]:Math.round(Math.min(1,this.paint[i])*255)
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  g.setAttribute('paint',new T.BufferAttribute(paint,4,true))
  g.setIndex(this.idx);g.computeBoundingSphere()
  return g
 }
 mesh(mat,shadow=true){
  let mesh=new T.Mesh(this.geometry(),mat)
  if(this.emitters)mesh.userData.emitters=this.emitters
  mesh.castShadow=mesh.receiveShadow=shadow;return mesh
 }
}

// Static buildings and bridge spans consist mostly of sealed boxes.
// Let the rasterizer reject their back faces. Open sheets such as roofs,
// banners and the sides of large open pipes share vertices with their
// reverse winding so they remain visible from indoors as well.
export class Scenery extends Kit{
 cull=true
}
