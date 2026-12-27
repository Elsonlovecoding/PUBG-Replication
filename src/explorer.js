import * as T from 'three'
import {Kit,FABRIC} from './geometry.js'
import {sin,cos,PI,range,damp,mix,min,max,clamp,wrap,atan2} from './math.js'
import {drivePose} from './driver.js'
import {bearing} from './sim.js'
import {unpackWords} from './packing.js'
const turnJoint=(a,b,w)=>a+wrap(b-a)*w
const decode=(str,Type)=>new Type(Uint8Array.from(atob(str),ch=>ch.charCodeAt(0)).buffer)
const words=([b64,stride,n])=>unpackWords(decode(b64,Uint8Array),stride,n)
async function body(light){
 const data=__SPECIALIST__
 const skin=new T.BufferGeometry()
 let pos=decode(data.POSITION,Int16Array)
 skin.setAttribute('position',new T.BufferAttribute(Float32Array.from(pos,(v,i)=>v*data.scale/32767+data.offset[i%3]),3))
 skin.setAttribute('normal',new T.BufferAttribute(decode(data.NORMAL,Int8Array),3,true))
 skin.setAttribute('uv',new T.BufferAttribute(words(data.TEXCOORD_0),2,true))
 skin.setAttribute('wardrobe',new T.BufferAttribute(decode(data.COLOR_0,Uint8Array),3,true))
 skin.setAttribute('skinIndex',new T.BufferAttribute(decode(data.JOINTS_0,Uint8Array),4))
 skin.setAttribute('skinWeight',new T.BufferAttribute(decode(data.WEIGHTS_0,Uint8Array),4,true))
 skin.setIndex(new T.BufferAttribute(words(data.index),1))
 const tex=new Image()
 tex.src='data:image/webp;base64,'+data.atlas
 await tex.decode()
 const map=new T.Texture(tex);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 const uniform={value:0},dampness={value:0}
 const mat=new T.MeshStandardMaterial({map,roughness:.78,metalness:.009})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.fp=uniform;shader.uniforms.wet=dampness
  shader.uniforms.fabricGrain=light.shared.noiseTex;shader.uniforms.keySun=light.shared.sun
  shader.vertexShader='attribute vec3 wardrobe;varying vec3 dress; varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndress=wardrobe;rest=position;')
  shader.fragmentShader='uniform float fp,wet;uniform vec3 keySun;uniform sampler2D fabricGrain; varying vec3 dress; varying vec3 rest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(fp>.5&&(rest.y>1.448+.10*smoothstep(.135,.207,abs(rest.x))||length(vViewPosition)<(fp>1.5?.061:.188)))discard;
  // A rider leans over the bars, placing the upper torso at the near
  // plane. Keep the forearms and hands without slicing across the shirt.
  if(fp>1.5&&rest.y>.826&&abs(rest.x)<.165)discard;
  float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
  float seam=1.-smoothstep(.0,.014,abs(abs(rest.x)-.159));
  float cuffs=(1.-smoothstep(.003,.032,abs(rest.y-.953)))*smoothstep(.21,.249,abs(rest.x));
  float axilla=1.-smoothstep(.03,.177,abs(rest.y-1.317)-abs(rest.x)*.14);
  float drape=rest.x+.043*sin(10.*rest.y+6.*rest.z)+.012*sin(38.*rest.z+rest.y*18.);
  float fan=(rest.y-1.37)*67.+abs(rest.x)*19.+sin(17.*rest.z+40.*rest.x)*1.24;
  float gathers=sin(85.*drape)+.42*sin(145.*drape+13.1*rest.y);
  float folds=.031*gathers+.054*axilla*sin(fan)+sin(rest.y*98.+sin(rest.x*47.+rest.z*32.)*2.21)*.02;
  vec2 weave=vec2(dot(rest,vec3(212.,692.,386.)),dot(rest,vec3(-840.,310.,407.)));
  vec2 weft=(1.-smoothstep(vec2(1.),vec2(4.8),fwidth(weave)))*sin(weave);
  float cloth=dot(weft,vec2(.024,.018));
  vec2 surface=vec2(rest.x+rest.z*.72,rest.y+rest.z*.153);
  vec4 fiber=texture2D(fabricGrain,surface*1.33);
  vec4 nap=texture2D(fabricGrain,surface*vec2(.751,.096));
  float dirt=.216*(1.-smoothstep(.91,1.11,rest.y));
  float waist=(1.-smoothstep(.20,.227,abs(rest.x)))*smoothstep(.858,.892,rest.y)*(1.-smoothstep(1.12,1.156,rest.y));
  float u=rest.x,v=rest.y;
  float front=smoothstep(.057,.122,rest.z);
  float cut=smoothstep(.951,.956,v+.006*sin(11.*u));
  float shirt=mix(dress.g,cut,waist);
  float jeans=mix(dress.b,1.-cut,waist);
  float rumple=sin(128.*v+cos(u*36.+sin(63.*v))+.74*sin(47.*u+rest.z*18.))*.059;
  folds+=rumple*(.18+waist+1.-smoothstep(.03,.113,abs(v-1.175)));
  float lapel=front*(1.-smoothstep(.010,.018,abs(u+.002)));
  float piping=(1.-smoothstep(.0009,.0037,abs(abs(u+.002)-.015)))*front;
  float button=1.-smoothstep(.0035,.0058,length(vec2(u+.001,mod(v+.012,.082)-.041)));
  vec2 pocket=abs(vec2(u-.099,v-1.248))-vec2(.049,.062);
  float stitching=1.-smoothstep(.0,.0028,abs(max(pocket.x,pocket.y)));
  float yoke=(1.-smoothstep(.0016,.005,abs(v-1.348+.114*abs(u))))*(1.-smoothstep(.149,.19,abs(u)));
  float placket=front*(1.-smoothstep(.001,.003,abs(u-.012)));
  float stitch=smoothstep(-.3,.3,sin(v*930.));
  float seamLight=1.+lapel*.137-piping*.392-button*front*.47-stitching*front*.26-yoke*(1.-front)*.246+placket*stitch*.184;
  seamLight*=1.-.192*exp(-26.*abs(v-1.469+.35*abs(u)))*(1.-smoothstep(.05,.136,abs(u)));
  float gatherZone=smoothstep(.094,.172,abs(u))+.57*(1.-smoothstep(.996,1.231,v));
  float lift=(gathers*.00076+sin(fan)*.00094*axilla+rumple*(.007+.015*gatherZone))*(shirt+.46*jeans);
  lift+=(.0015*lapel+.001*stitching*front-.0011*piping)*shirt;
  float edge=abs(v-.93+.004*sin(u*14.));
  float belt=waist*(1.-smoothstep(.02,.022,edge));
  float loop=max(1.-smoothstep(.005,.008,abs(abs(u)-.11)),1.-smoothstep(.006,.009,abs(abs(u)-.165)));
  float buckle=front*(1.-smoothstep(.033,.039,abs(u)));
  float creases=sin(73.*v+43.*u+.57*sin(62.*u+11.*v)+sin(rest.z*68.+v*34.)*.93);
  float armpit=exp(-33.*abs(abs(u)-.186)-18.*abs(v-1.343));
  float stripe=.088*(smoothstep(.11,.24,abs(u))+.486)*creases;
  float linenDye=clamp(.371+l*2.757,.38,.638);
  vec3 upper=vec3(.87,.828,.78)*linenDye*(1.+folds+stripe+cloth-.072*seam-dirt-.22*cuffs-.43*armpit);
  lift+=shirt*(.012*stripe-.005*armpit);
  upper*=seamLight;
  vec3 denim=vec3(.083,.117,.153)*(.254+min(l,1.)*4.96)*(1.+folds*1.53+cloth-.119*seam);
  vec2 pocketB=abs(vec2(abs(u)-.089,v-.834))-vec2(.048,.048);
  float welt=1.-smoothstep(.001,.004,abs(max(pocketB.x,pocketB.y)));
  denim*=1.-welt*.37*(1.-front);
  float foldKnee=exp(-13.*abs(v-.514));
  float kneeRipples=sin(v*114.+6.*sin(31.*u+rest.z*7.));
  denim*=1.+foldKnee*(.19+.133*kneeRipples);
  lift+=.0021*kneeRipples*foldKnee*jeans;
  diffuseColor.rgb=mix(diffuseColor.rgb,upper,clamp(shirt,0.,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,denim,clamp(jeans,0.,1.));
  vec3 hide=vec3(.058,.031,.017)*(.88+cloth-.28*smoothstep(.015,.019,edge));
  hide=mix(hide,denim*1.35,loop);
  hide=mix(hide,vec3(.287,.241,.159)*(.37+.58*smoothstep(.012,.017,edge)),buckle);
  diffuseColor.rgb=mix(diffuseColor.rgb,hide,belt);
  float skinRegion=smoothstep(.35,.83,dress.r);
  float hair=smoothstep(1.643,1.718,v+.019*(nap.a-.5)-.038*front);
  float skin=skinRegion*(1.-hair);
  float weaveArea=clamp(shirt+jeans-belt,0.,1.);
  float oil=smoothstep(.24,.93,fiber.a*.63+.327*nap.r+.173*fiber.r);
  float dampMask=wet*clamp(.993+.184*(nap.a-.61)-hair*.265,0.,1.);
  float drops=smoothstep(.736,.949,fiber.a*.88+nap.g*.13);
  diffuseColor.rgb*=1.-.43*hair;
  diffuseColor.rgb*=1.+weaveArea*(.114*(fiber.r-.5)+.09*(fiber.a-.5))+.39*hair*(nap.a-.5);
  diffuseColor.rgb*=1.-dampMask*clamp(.481*shirt+.461*jeans+.16*(1.-hair),0.,.71);
  lift+=weaveArea*(cloth*.00136+.000317*(fiber.a-.5))+.00043*hair*(nap.a-.5);
  lift+=.000261*dampMask*drops+.000066*skin*(fiber.g-.5);`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(.497+.124*nap.r,.768+.187*fiber.r,weaveArea);
   roughnessFactor=mix(roughnessFactor,.533-.128*oil,skin);
   roughnessFactor=mix(roughnessFactor,.35+.204*nap.a,hair);
   roughnessFactor=mix(roughnessFactor,.178+.231*weaveArea+.12*oil-.159*drops,dampMask);
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   float facing=clamp(dot(normal,eye),0.,1.);
   vec3 lightDir=mat3(viewMatrix)*keySun;
   float wrap=smoothstep(-.487,.553,dot(lightDir,normal));
   float through=pow(max(.0,dot(-eye,lightDir)),4.);
   float rim=pow(1.-facing,3.);
   // Warm light around the ears and knuckles, and a softer grazing
   // highlight on the raised fibers of dry cloth.
   outgoingLight+=diffuseColor.rgb*vec3(.166,.064,.036)*skin*(.129+.607*wrap+through*(.368+.855*rim));
   outgoingLight+=vec3(.083,.088,.096)*weaveArea*rim*(.286+.716*wrap)*(1.-dampMask);
   outgoingLight+=diffuseColor.rgb*rim*(.31+.749*through)*hair;
   vec3 skyRay=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
   vec3 skyLight=mix(vec3(.074,.11,.122),vec3(.347,.566,.831),smoothstep(-.12,.547,skyRay.y));
   outgoingLight+=skyLight*(.023+rim*.372)*(.089+dampMask*(.612+.249*drops)+.14*skin);
   #include <opaque_fragment>`)
  // Recover the gradient of the folds in view space. Deformation follows
  // the skinned surface, including the elbows, waist and knees.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 jx=cross(sy,normal),jy=cross(normal,sx);
   float detCloth=dot(sx,jx);
   vec3 gradCloth=(dFdx(lift)*jx+dFdy(lift)*jy)*sign(detCloth)/max(.0000002,abs(detCloth));
   normal=normalize(normal-clamp(gradCloth,vec3(-.214),vec3(.214)));
  `)
 }
 const mesh=new T.SkinnedMesh(skin,mat)
 const bones=[],list={}
 for(let [name,parent,x,y,z] of data.bones){
  const bone=new T.Bone()
  bone.name=name;bone.position.set(x,y,z)
  ;(parent<0?mesh:bones[parent]).add(bone)
  bones.push(bone);list[name]=bone
 }
 mesh.add(bones[0]);mesh.updateMatrixWorld(true)
 mesh.bind(new T.Skeleton(bones))
 mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=true
 return {mesh,bones:list,uniform,dampness}
}
function shirtCollar(mat){
 // Top roll, two pointed leaves and an inset facing follow the chest.
 const k=new Kit(),ivory=0xc4bab0
 const roll=[[0,1.543,-.071],[.039,1.542,-.068],[.068,1.538,-.057],[.089,1.53,-.034],[.1,1.524,-.006],[.101,1.519,.024],[.094,1.515,.051],[.079,1.507,.083],[.054,1.497,.108],[.023,1.477,.132]]
 const hem=[[0,1.499,-.097],[.047,1.498,-.096],[.083,1.496,-.093],[.109,1.494,-.078],[.126,1.492,-.044],[.13,1.49,.019],[.118,1.48,.076],[.097,1.463,.119],[.079,1.438,.138],[.061,1.409,.159]]
 for(let side of [-1,1]){
  const local=([x,y,z])=>[side*x,y-1.212,z+.009]
  for(let i=1;i<roll.length;i++){
   const a=local(hem[i-1]),b=local(hem[i]),c=local(roll[i]),d=local(roll[i-1])
   k.quad(a,b,c,d,i>=7?0xdad0c8:ivory,FABRIC,.92)
   k.beam(a,b,.0012,0xa39b94,FABRIC,4)
   k.beam(c,d,.0027,0xddd3cb,FABRIC,5)
   const inner=v=>[v[0]*.736,v[1]-.034,v[2]*.788]
   k.quad(c,d,inner(d),inner(c),0x998e80,FABRIC)
  }
  k.quad(local(roll.at(-1)),local(hem.at(-1)),local([.019,1.456,.139]),null,0xcfc4ba,FABRIC)
 }
 return k.mesh(mat)
}
function gear(mat){
 const k=new Kit()
 const fabric=0x6e6450,trim=0x373830,strap=0x514f3f,moss=0x5a5b49,buckle=0x888873
 // Compartment shell. Bevel the corners and cinch both ends.
 const ring=[[.122,-.077],[.167,-.12],[.178,-.242],[.134,-.302],[.088,-.321],[-.088,-.321],[-.134,-.302],[-.178,-.242],[-.167,-.12],[-.122,-.077]]
 const v=(i,y,r)=>[ring[i][0]*r,y,(ring[i][1]+.18)*r-.18]
 for(let [a,b,r,t,c] of [[-.235,-.201,.8,1,moss],[-.201,.092,1,1.04,fabric],[.092,.171,1.04,.92,moss],[.171,.222,.92,.68,strap]]){
  for(let i=0;i<10;i++){
   let j=(i+1)%10
   k.quad(v(i,a,r),v(j,a,r),v(j,b,t),v(i,b,t),c,FABRIC,.87)
   if(a===-.235)k.quad(v(i,a,r),v(j,a,r),[0,a,-.18],null,strap,9)
   if(b===.222)k.quad(v(i,b,t),v(j,b,t),[0,b,-.18],null,moss,9)
   if(b===.171||a===-.201)k.beam(v(i,b,t),v(j,b,t),.008,trim)
  }
 }
 k.box(0,-.072,-.328,.214,.25,.052,moss,9)
 k.box(0,.039,-.364,.211,.058,.021,fabric,9)
 k.box(0,.139,-.312,.124,.047,.015,trim)
 k.box(0,.14,-.321,.079,.014,.002,0xd89e4f)
 k.box(0,-.139,-.36,.071,.044,.006,0x272c29)
 for(let side of [-1,1]){
  k.box(side*.114,-.02,-.329,.035,.35,.038,trim,9)
  k.box(side*.114,.021,-.349,.042,.048,.009,buckle,4)
  k.box(side*.114,.021,-.356,.026,.029,.004,trim,4)
  k.box(side*.177,-.092,-.179,.063,.154,.122,strap,9)
  const points=[[.127,.161,-.18],[.143,.245,-.127],[.139,.269,-.018],[.133,.254,.096],[.126,.19,.162],[.122,.109,.197],[.121,.008,.205],[.128,-.095,.205],[.155,-.181,.163],[.199,-.185,.066],[.195,-.178,-.064],[.165,-.18,-.123]]
  for(let i=1;i<points.length;i++){
   let a=points[i-1],b=points[i],f=(p,u)=>[(p[0]+u)*side,p[1],p[2]]
   k.quad(f(a,-.027),f(a,.027),f(b,.027),f(b,-.027),strap,9)
   k.beam(f(a,.027),f(b,.027),.006,trim)
   k.beam(f(a,-.027),f(b,-.027),.006,trim)
  }
  k.box(.12*side,.083,.199,.073,.067,.029,trim)
  k.box(.12*side,.083,.218,.048,.045,.012,buckle,4)
  k.box(.12*side,.083,.227,.034,.022,.01,strap,9)
 }
 k.box(0,.023,.204,.233,.036,.026,strap)
 k.box(0,.023,.219,.052,.044,.025,trim)
 k.box(0,.023,.236,.022,.031,.011,buckle,4)
 k.beam([.096,.158,-.15],[.084,.217,-.21],.011,buckle)
 return k.mesh(mat)
}
export async function explorer(scene,mat,collision,light){
 const {mesh,bones:b,uniform,dampness}=await body(light)
 const pack=gear(mat),collar=shirtCollar(mat)
 b.Chest.add(pack,collar)
 const root=new T.Group()
 scene.add(root);root.add(mesh)
 const foot=new T.Vector3()
 let airborne=0,last=-1,packDrop=0,contact=0
 return {root,b,mesh,pack,
  update(s,boom,x,y,z,dt){
   const t=s.time,k=s.gait
   const ground=s.onFoot&&!s.swimMode
   const swim=s.swimMode?range(0,s.splash?.42:.215,s.age):0
   const stroke=range(.1,1.29,s.pace)
   const fp=boom.hideBody
   uniform.value=fp?(s.vehicle?2:1):0
   collar.visible=!fp
   dampness.value=s.cabin?0:damp(dampness.value,swim,swim?5:.047,dt)
   root.visible=true
   if(s.vehicle){
    pack.visible=false;contact=0;airborne=0;packDrop=1;last=t
    drivePose(s,root,b,x,y,z)
    return
   }
   if(s.time<last){airborne=contact=0;packDrop=0}
   last=s.time
   packDrop=damp(packDrop,s.releasing?range(.03,.44,s.age):s.onFoot?1:0,15,dt)
   pack.visible=!fp&&packDrop<.969&&swim<.91
   pack.scale.setScalar(1-.61*packDrop)
   pack.position.set(0,-packDrop*.47,-packDrop*.27)
   const air=s.cabin||s.onFoot?0:range(.15,1.42,s.airtime)
   const ch=s.chute?range(.12,.795,s.open):s.releasing?1-range(.02,.35,s.age):0
   const fall=air*(1-ch)
   const landing=s.state==='LANDING'?sin(clamp(s.age/.46)*PI):0
   const run=range(.18,2.65,s.pace)*(ground&&s.grounded?1:0)
   const sprint=range(2.4,6.46,s.pace)
   airborne=damp(airborne,ground&&!s.grounded?1:0,ground&&!s.grounded?16:21,dt)
   const jump=ground?airborne:0
   const knee=range(1.65,1.08,s.eye)
   const swing=sin(k),bob=.035*sin(2*k+.89)*run
   const pitch=fall*(1.411+s.dive*.966+.137*s.forward)-ch*.246+swim*(1.074+stroke*.287)+run*(.092+sprint*.146)*(fp?.09:1)+knee*.271+landing*(fp?.12:.36)
   const side=wrap(s.face-s.yaw)
   root.position.set(x,y,z)
   root.rotation.set(0,PI-s.face,0,'YXZ')
   const rise=.0034*sin(t*3.8)+bob-.061*run-.037*sprint*run-.423*knee-.214*landing+.165*ch+swim*(.108+.103*stroke)-.06*jump
   b.Hips.position.set(0,.92+rise,.01-.107*knee)
   b.Hips.rotation.set(pitch,.1*swing*run,(s.lean*fall-s.bank*ch)*.88+sin(k)*run*.047+.013*sin(t*1.31)*(1-run),'ZXY')
   b.Spine.rotation.set(.116*knee+(fp?.015:.141)*jump-.081*fall+.01*sin(t*2.7),-.15*swing*run,.024*cos(t*1.2))
   b.Chest.rotation.set(.076*sin(t*2.23)*fall,-.128*swing*run,.06*sin(t*2)*swim)
   b.Neck.rotation.set(-pitch*.42-.17*swim,-clamp(side,-1,1)*.41,0)
   b.Head.rotation.set(-s.pitch*.48-pitch*.16+cos(t*1.86)*.016,clamp(side,-1,1)*.8,0)
   for(let i of [-1,1]){
    const suffix=i===1?'L':'R'
    const walk=sin(k)*i,push=max(0,cos(k)*i)
    let thigh=0,shin=0,footAng=0
    let shoulder=.033+.031*sin(t*1.97+i)+.038*i,shoulderZ=-.113+run*.184+.009*sin(t*2.03+i)
    let elbow=-.237-run*(.46+sprint*.59)
    if(ground){
     // A planted foot moves backward at ground speed. During recovery the
     // heel rises and the foot swings ahead along a smooth return arc.
     const phase=(k/(2*PI)+(i<0?.5:0))%1
     const stance=mix(.422,.25,sprint)
     const swing=clamp((phase-stance)/(1-stance))
     const stride=s.crouch?.58:clamp(.51+s.pace*.156,.66,1.52)
     const travel=phase<stance?1-2*phase/stance:-cos(swing*PI)
     const drive=sin(PI*swing)
     const advance=run*stride*stance*(travel-.236*sprint*sin(swing*PI*2))
     const sweep=drive*(.129+.224*sprint)*(1+.4*cos(swing*PI))*run
     const zz=advance+.132*knee-.01
     const xz=x-cos(s.face)*.139*i+sin(s.face)*advance
     const zy=z-sin(s.face)*.139*i-cos(s.face)*advance
     const floor=collision.surface(xz,zy,y+.344,.069)
     const delta=clamp(floor-y,-.17,.218)*(1-drive*.69)
     const down=clamp(.799+rise-sweep-delta,.22,.802)
     const bend=Math.acos(clamp((down*down+zz*zz-.412*.412-.39*.39)/(2*.412*.39),-.988,.995))
     const rotate=atan2(zz,down)+atan2(.39*sin(bend),.412+.39*cos(bend))
     const flex=range(.008,.092,max(run,knee,Math.abs(delta)))
     thigh=(.061-rotate-pitch)*flex
     shin=(bend-.154)*flex
     footAng=(rotate-bend+.092+drive*.56*sprint)*flex
     shoulder+=run*(.287+travel*(.429+sprint*.378))-.312*knee
     elbow-=.18*knee
    }
    thigh-=jump*(i>0?1.17:.47)+landing*.98;shin+=jump*(i>0?1.4:1.16)+1.37*landing;footAng-=landing*.68
    shoulder+=jump*.19-landing*.42;shoulderZ+=jump*.42+landing*.72
    let flutter=sin(t*4.1+i*2.2)
    thigh=mix(thigh,.127-.109*i+.045*flutter,fall)
    shin=mix(shin,.69+.28*i+.11*flutter-.52*s.dive,fall)
    footAng=mix(footAng,.33,fall)
    shoulder=mix(shoulder,.052+.08*flutter,fall)
    shoulderZ=mix(shoulderZ,1.89-1.68*s.dive+.32*s.lateral*i+.091*flutter,fall)
    elbow=mix(elbow,-.43+.11*flutter,fall)
    // Draw the real forearms into the slipstream as the eye tilts down.
    // Keep the same rig and let the stance unwind during perspective changes.
    const reach=(1-boom.blend)*fall*(1-s.dive)*range(.22,1.178,-s.pitch)
    shoulder=mix(shoulder,-.821+.055*flutter,reach)
    shoulderZ=mix(shoulderZ,2.036+.116*i*s.lateral+.063*flutter,reach)
    elbow=mix(elbow,-.328+.052*sin(t*4+i),reach)
    thigh=mix(thigh,-.813-.21*i+.116*sin(t*2.15+i)+.44*s.flare,ch)
    shin=mix(shin,.94+.13*flutter-.58*s.flare,ch)
    shoulder=mix(shoulder,-.49+.43*s.bank*i,ch)
    shoulderZ=mix(shoulderZ,2.30+.43*s.bank*i,ch)
    elbow=mix(elbow,-.72-s.bank*i*.27,ch)
    if(swim){
     const paddle=sin(t*2.91+i*.47)
     thigh=mix(thigh,mix(.126+.17*paddle,.36*walk-.09,stroke),swim)
     shin=mix(shin,mix(.36-.27*paddle,push*.61,stroke),swim)
     const reach=wrap(k+i*PI*.5)
     shoulder=turnJoint(shoulder,-.75+.427*paddle,swim)
     shoulder=turnJoint(shoulder,reach,swim*stroke)
     shoulderZ=mix(shoulderZ,mix(1.029-.21*paddle,.36+.32*push,stroke),swim)
     elbow=mix(elbow,-.37-.49*push,swim)
    }
    b['Thigh'+suffix].rotation.set(thigh,.025*i,(fall*.354+ch*.09+jump*.15+.03*knee)*i)
    b['Shin'+suffix].rotation.set(shin,0,0)
    b['Foot'+suffix].rotation.set(footAng,0,0)
    b['Shoulder'+suffix].rotation.set(shoulder,0,shoulderZ*i,'ZXY')
    b['Elbow'+suffix].rotation.set(elbow,0,0)
    b['Hand'+suffix].rotation.set(.13,0,0)
   }
   if(ground&&s.grounded){
    let delta=0
    for(let key of ['FootL','FootR']){
     b[key].getWorldPosition(foot)
     const floor=collision.surface(foot.x,foot.z,y+.36)
     delta=max(delta,floor+.112-foot.y)
    }
    contact=damp(contact,clamp(delta,0,.138),21,dt)
    root.position.y+=contact
   }
   if(s.cabin){
    b.Hips.rotation.z-=.062*sin(t*.49);b.Spine.rotation.x+=.121
    for(const key of ['ThighL','ThighR'])b[key].rotation.x-=.143
    for(const key of ['ShinL','ShinR'])b[key].rotation.x+=.256
    b.Head.rotation.y+=.243*sin(t*.73)
   }
   if(fp&&s.onFoot&&!s.swimMode)root.rotation.y=PI-s.yaw
  }}
}
