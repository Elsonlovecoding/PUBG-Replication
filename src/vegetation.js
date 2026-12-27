import * as T from 'three'
import {crownLayer} from './canopy.js'
import {atlas,meadow} from './botany.js'
import {Kit} from './geometry.js'
import {vary,lighting,shadowV,cast,air,U} from './light.js'
import {blades} from './blades.js'
import {Undergrowth} from './undergrowth.js'
import {uploadSuffix} from './upload.js'
import {rand,height,pixel,PI,TAU,min,max,sin,cos,hypot,range,abs,floor,round,clamp,noise} from './math.js'
import {tramline} from './harvest.js'
import {bridges} from './plan.js'

const treeVertex=vary+shadowV+`
 attribute vec4 center;
 attribute vec2 extra;
 uniform vec3 anchor;
 uniform float treeLimit;
 varying vec2 tex;
 varying float lightness;
 varying vec3 variation;
 void main(){
  float species=extra.x,seed=extra.y,s=center.w;
  float cutoff=treeLimit*(species>3.5?.413:1.)*(.87+.26*seed);
  if((species>3.5||s>3.)&&distance(anchor,center.xyz)<cutoff-1.8){
   gl_Position=vec4(2.,2.,2.,1.);return;
  }
  vec3 view=cameraPosition-center.xyz;
  float dist=length(view);
  float at=view.y/max(.1,dist);
  vec2 north=normalize(view.xz+.00001);
  vec2 east=vec2(north.y,-north.x);
  float x=position.x,y=position.y;
  float w=s*(.77+seed*.22);
  vec2 tile=vec2(mod(species,4.),2.-floor(species/4.));
  vec3 normal;
  if(at>.672&&species<3.5){
   float a=seed*6.28318;
   vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(x,y-.5);
   vec2 offset=v*w*(species>1.5?.704:.907);
   P=center.xyz+vec3(offset.x,s*(species>1.5?.52:.692),offset.y);
   normal=vec3(v.x,.277,v.y);
   tile.y=0.;
  }else{
   float tilt=smoothstep(.27,.88,at)*.761;
   vec2 offset=x*w*east-north*sin(tilt)*(y-.6)*s;
   P=center.xyz+vec3(offset.x,(y-.6)*cos(tilt)*s+.593*s,offset.y);
   P.x+=sin(clock*1.52+center.x)*y*y*.071;
   vec2 outwards=east*x+north*.148;
   normal=vec3(outwards.x,y*.56-.143,outwards.y);
  }
  N=normal;
  tex=(tile+.006+.988*uv)/vec2(4.,3.);
  lightness=.788+.172*seed+(tile.y>.5?.217*y:.083);
  if(species>1.5&&species<3.5)lightness*=.997;
  variation=mix(vec3(.784,.917,.954),vec3(1.137,1.005,.906),seed);
  if(seed>.971&&species<1.5)variation*=vec3(1.247,.87,.838);
  `+cast+`
 }`
const treeFrag=vary+air+`
 varying vec2 tex;
 varying vec3 variation;
 varying float lightness;
 uniform sampler2D crowns;
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  vec4 p=texture2D(crowns,tex,-.59);
  if(p.a<.338)discard;
  vec3 c=sRGBTransferOETF(p).rgb*variation*lightness;
  vec3 n=normalize(N);
  float facing=dot(sun,n);
  float spec=max(.0,dot(normalize(P-cameraPosition),sun));
  c=mix(c,vec3(dot(c,vec3(.28,.6,.12))),.103);
  vec3 lit=diffuseSky(c,n,1.,P);
  vec3 col=lit+c*((1.-max(.0,facing))*vec3(.186,.197,.233)+.198*spec*spec);
  gl_FragColor=vec4(aerial(col,P),1.);
 }`
function forest(scene,light,world){
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3))
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
 geo.setIndex([0,1,2,0,2,3])
 let t=world.trees,n=t.length/6
 const attrs=new T.InstancedInterleavedBuffer(new Float32Array(t.length),6).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('center',new T.InterleavedBufferAttribute(attrs,4,0))
 geo.setAttribute('extra',new T.InterleavedBufferAttribute(attrs,2,4))
 geo.instanceCount=n
 const mat=new T.ShaderMaterial({uniforms:light.shared,vertexShader:treeVertex,fragmentShader:treeFrag,side:T.DoubleSide})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false
 mesh.renderOrder=4
 scene.add(mesh)
 let list=null,old=[],order=[],count=0
 // Sort once by terrain sector. Repack only the changed suffix when a camera
 // crosses the spatial boundary of an existing visible group.
 mesh.updateSectors=(chunks,cam)=>{
   if(!list){
    let i=0
    const sorted=new Float32Array(t.length)
    list=chunks.filter(chunk=>chunk.trees.length>0).map(chunk=>{
     const a=i
     for(let j of chunk.trees)for(let k=0;k<6;k++)sorted[i++]=t[j+k]
     return {chunk,source:sorted.subarray(a,i),n:i-a}
    })
   }
   order.length=0
   for(let a of list){
    const c=a.chunk
    if(c.visible||c.dist<340)order.push(a)
   }
   let i=0,ptr=0
   while(i<order.length&&i<old.length&&order[i]===old[i])ptr+=order[i++].n
   if(i===order.length&&i===old.length)return
   const start=ptr
   for(;i<order.length;i++){
    let e=order[i];attrs.array.set(e.source,ptr);ptr+=e.n
   }
   const tmp=old;old=order;order=tmp
   geo.instanceCount=ptr/6
   mesh.visible=ptr>0
   uploadSuffix(attrs,start,ptr)
 }
 return mesh
}
function closeTree(scene,light,id){
 const pine=id===2||id===3,k=new Kit(),r=rand(128+id),p=new T.Vector3()
 const g=new T.BufferGeometry(),xyz=[],uv=[],idx=[],colors=[]
 const leafColor=new T.Color()
 const branch=(x,y,z,w,h,a,b,sprite,bri)=>{
  const start=xyz.length/3
  for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const dx=(u-.5)*w,dy=(v-.5)*h
   xyz.push(x+dx*cos(a)-dy*sin(b)*sin(a),y+dy*cos(b),z+dx*sin(a)+dy*sin(b)*cos(a))
   uv.push(((sprite%4)+.01+.98*u)/4,(2-floor(sprite/4)+.01+.98*v)/3)
   let yb=bri*(.77+v*.29)
   colors.push(yb,yb,yb)
  }
  idx.push(start,start+1,start+2,start,start+2,start+3)
 }
 let bark=0x5c5141
 const lean=pine?.003:.013
 k.tube([0,-.091,0],[0,.034,0],.037,.023,bark,3,10,false)
 k.tube([0,.034,0],[lean,.28,-lean*.6],.023,.016,bark,3,10,false)
 k.tube([lean,.28,-lean*.6],[.014,.752,.013],.016,.006,bark,3,9,false)
 for(let i=0;i<6;i++){
  let a=TAU*i/6+.42*r(),d=.041+.026*r()
  let base=[cos(a)*.015,.032+r()*.024,sin(a)*.015],joint=[cos(a)*.034,.004+(.016*r()),sin(a)*.034]
  k.tube(base,joint,.01,.008,bark,3,6,false)
  k.tube(joint,[cos(a)*d,-.019,sin(a)*d],.008,.001,bark,3,5,false)
 }
 let n=pine?39:23
 for(let i=0;i<n;i++){
  const fi=i/n
  const a=2.39996*i+r()*.286
  const radius=pine?.229*(1-fi)*(.75+r()*.44):(.133+sin(fi*PI)*.088+r()*.064)*(id===1?.67:1)
  const y=pine?.244+fi*.737:.328+fi*.353
  let start=[lean+( .014-lean)*fi,y,-lean*.55+.017*fi]
  let half=[cos(a)*radius*.53,y+(pine?.014:.12),sin(a)*radius*.53]
  let end=[cos(a)*radius,y+(pine?-.039:.148+r()*.117),sin(a)*radius]
  k.tube(start,half,pine?.006:.011,pine?.0039:.006,bark,3,5,false)
  k.tube(half,end,.005,.001,0x423427,3,4,false)
  const width=pine?(.308-fi*.179):.269+r()*.149
  const size=pine?width*.542:width
  const shade=pine?.706+fi*.7:.701+fi*.805
  const sprite=pine?6:id===1?7:5
  branch(...end,width,size,a+1.57,.02+r()*.591,sprite,shade)
  branch(...end,width*.91,size*.83,a,1+r()*.97,sprite,shade)
  if(!pine)branch(...half,width*.91,size*.97,a,-.426,sprite,shade)
  if(pine){
   branch(...half,width*.83,size*1.06,a+.41,-.31-r()*.53,6,shade*.85)
   branch(...end,width*.69,size*1.26,a+1.41,-.8+r()*.93,6,shade*.96)
  }else{
   branch(end[0]*1.19,end[1]-.027,end[2]*1.19,width*.55,size*.56,a+2.42,-1.17+r()*2.32,sprite,shade*.88)
  }
 }
 for(let j=0;j<4;j++)branch(0,.813,0,pine?.22:.47,.397,j*PI*.25,.02,pine?6:5,1.18)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals()
 const trunk=k.geometry()
 let barkMat=new T.MeshLambertMaterial({color:bark,side:T.DoubleSide})
 barkMat.onBeforeCompile=shader=>{
  shader.uniforms.bark=light.shared.barkTex
  shader.vertexShader='varying vec3 parcel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nparcel=(instanceMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='uniform sampler2D bark;varying vec3 parcel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uv=vec2(parcel.x*1.286+parcel.z*.716,parcel.y*.335);
    float tex=texture2D(bark,uv).r*.71+texture2D(bark,vec2(parcel.z*1.37-parcel.x,parcel.y*.451)).r*.41;
    float furrow=sin(uv.x*148.+sin(tex*14.)+sin(parcel.y*7.31));
    diffuseColor.rgb*=.24+tex*tex*3.93+.069*furrow;
    diffuseColor.rgb+=vec3(.017,.018,.011)*smoothstep(.547,.618,tex);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.168,.196,.086)*tex,.46*smoothstep(.517,.669,tex));`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
    vec3 rx=cross(dpdy,normal),ry=cross(normal,dpdx);
    float area=dot(dpdx,rx);
    float heightValue=(tex-.547)*.048+furrow*.0018;
    vec3 gradient=rx*dFdx(heightValue)+ry*dFdy(heightValue);
    normal=normalize(max(.0000001,abs(area))*normal-sign(area)*gradient);
   `)
 }
 const leafMat=new T.MeshLambertMaterial({map:light.crownsLinear,vertexColors:true,side:T.DoubleSide,alphaTest:.39})
 leafMat.onBeforeCompile=shader=>{
  shader.uniforms.clock=light.shared.clock
  shader.uniforms.keySun=light.shared.sun
  shader.vertexShader='uniform float clock;varying vec3 sprayNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float gust=clock*1.721+instanceMatrix[3].z*1.193;
   float leaf=sin(clock*4.09+position.x*23.+position.y*64.);
   transformed.x+=(.0056*sin(gust+position.z*9.)+.00189*leaf)*position.y;
   transformed.z+=.0062*position.y*position.y*sin(gust*.741+.433*leaf);
   sprayNormal=normalize(mat3(instanceMatrix)*vec3(position.x,position.y-.536,position.z));
  `)
  shader.fragmentShader='uniform vec3 keySun;varying vec3 sprayNormal;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     normal=normalize(normal*.431+mat3(viewMatrix)*normalize(sprayNormal)*.756);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 fromSun=mat3(viewMatrix)*(-keySun);
    float facing=max(.0,dot(fromSun,normalize(vViewPosition)));
    float t=pow(facing,3.4)*(.25+.75*max(.0,dot(keySun,sprayNormal)));
    outgoingLight+=diffuseColor.rgb*(vec3(.225,.247,.214)+vec3(1.26,.912,.457)*t);
    outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.282,.618,.1))),.068);
    #include <opaque_fragment>`)
 }
 const objects=[new T.InstancedMesh(trunk,barkMat,140),new T.InstancedMesh(g,leafMat,140)]
 for(let o of objects){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.count=0;o.layers.enable(2);scene.add(o)}
 return objects
}

const bladeV=vary+shadowV+`
 attribute vec4 tuft;
 attribute vec3 crop;
 uniform vec3 anchor;
 uniform float forageRadius,closeRadius;
 varying float alpha;
 varying vec2 tex;
 varying vec3 C;
 void main(){
  float seed=crop.x;
  float dist=distance(tuft.xyz,anchor);
  float fade=1.-smoothstep(forageRadius*.53,forageRadius,dist);
  alpha=closeRadius>.1?smoothstep(closeRadius*.46,closeRadius*.85,dist):1.;
  alpha*=fade*smoothstep(.408,1.192,distance(cameraPosition,tuft.xyz));
  // Edge-on grass cards disappear as the eye rises over a roof.
  alpha*=1.-smoothstep(.36,.85,abs(normalize(cameraPosition-tuft.xyz).y));
  if(alpha<.025){gl_Position=vec4(2.,2.,2.,1.);return;}
  float dir=seed*43.82+position.z;
  float w=tuft.w*1.51+.238;
  vec2 offset=vec2(cos(dir),sin(dir))*position.x*w;
  float wind=sin(dot(tuft.xz,vec2(.68,.51))+clock*2.52)*.106+.046*sin(tuft.z*5.+clock*3.);
  P=tuft.xyz+vec3(offset.x,position.y*tuft.w*fade-.032,offset.y);
  P.x+=wind*position.y*position.y*tuft.w;
  N=normalize(vec3(-.3,1.,.12));
  tex=vec2((crop.y+.01+uv.x*.98)*.25,uv.y*.996);
  C=mix(vec3(.68,.574,.33),vec3(.312,.384,.183),crop.z);
  if(crop.y>2.5)C=mix(vec3(.479,.418,.216),vec3(.718,.611,.359),uv.y);
  C*=.872+seed*.273;
  `+cast+`
 }`
const bladeF=vary+air+lighting+`
 varying vec2 tex;
 varying vec3 C;
 varying float alpha;
 uniform sampler2D blades;
 void main(){
  #include <logdepthbuf_fragment>
  vec4 px=texture2D(blades,tex,-.415);
  float coverage=smoothstep(.064,.76,px.a)*alpha;
  if(coverage<.147)discard;
  float shade=getShadowMask();
  vec3 c=C*(.648+px.g*.717)*(.853+.351*tex.y);
  gl_FragColor=vec4(aerial(diffuseSky(c,N,shade,P),P)*(.83+coverage*.17),1.);
 }`
function bladePool(scene,light){
 const g=new T.InstancedBufferGeometry(),n=38000
 const tuft=new T.InstancedBufferAttribute(new Float32Array(n*4),4),crop=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,-.5,0,1.57,.5,0,1.57,.5,1,1.57,-.5,1,1.57],3))
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2))
 g.setAttribute('tuft',tuft);g.setAttribute('crop',crop)
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
 g.instanceCount=0
 const grass=new T.Mesh(g,light.shader(bladeV,bladeF,{side:T.DoubleSide}))
 grass.frustumCulled=false;grass.renderOrder=3;grass.receiveShadow=true
 scene.add(grass)
 return {grass,g,tuft,crop}
}
export class Vegetation{
 constructor(scene,light,w,stream,contact){
  this.contact=contact
  this.w=w;this.light=light;this.stream=stream
  const sprays=light.shared.sprays.value
  const crowns=atlas(sprays)
  delete light.shared.sprays
  light.shared.treeLimit=U(250)
  light.crownsLinear=crowns;crowns.colorSpace=T.SRGBColorSpace
  Object.assign(light.shared,{crowns:U(crowns),blades:U(meadow(sprays)),anchor:U(new T.Vector3()),forageRadius:U(63),closeRadius:U(12)})
  this.far=forest(scene,light,w)
  this.middle=[0,1,2,3,4].map(id=>crownLayer(id,light,scene))
  this.near=[0,1,2,3].map(id=>closeTree(scene,light,id))
  this.matrix=new T.Matrix4();this.shade=new T.Color()
  this.patch=bladePool(scene,light);this.close=blades(scene,light);this.last='';this.lastGrass=''
  this.ground=new Undergrowth(scene,light)
  for(const o of [this.patch.grass,this.close.mesh,...this.ground.groups.map(e=>e.mesh)])o.layers.set(4)
  // Fill separate buffers across several frames, keeping the old patch drawable.
  this.staging=[this.patch,this.close].map(m=>({tuft:m.tuft.clone(),crop:m.crop.clone()}))
  this.live={tuft:this.close.tuft.clone(),crop:this.close.crop.clone(),count:0}
  this.previous=new T.Vector3();this.direction=new T.Vector3();this.forward=new T.Vector3()
  this.cone=0;this.repack=true
  this.sight=new T.Quaternion();this.crown=new T.Sphere()
 }
 update(sim,camera,q){
  const t=this.w.trees,position=camera.position
  this.far.updateSectors(this.stream.chunks,camera)
  const {frustum,reflection}=this.stream
  // Keep all directions during cubemap captures and while a driver
  // uses the mirrors. Include the oblique water camera near the shore.
  const wide=this.stream.capture||!!(sim.vehicle&&sim.first)
  const key=[round(position.x/2.5),round(position.y/2.5),round(position.z/2.5),q,wide,!!reflection,round(camera.fov),camera.aspect].join()
  if(this.last!==key||abs(this.sight.dot(camera.quaternion))<.99965){
   this.sight.copy(camera.quaternion);this.last=key
   for(let group of this.near)for(let mesh of group)mesh.count=0
   for(let mesh of this.middle)mesh.count=0
   const radius=this.light.shared.treeLimit.value=[72,149,212,268][q]
   if(sim.agl<radius*1.19+42)for(const c of this.stream.chunks){
    if(c.dist>radius*1.13+206)continue
    for(let i of c.trees){
     const x=t[i],y=t[i+1],z=t[i+2],s=t[i+3],id=t[i+4],seed=t[i+5]
     const shrub=id===4
     const d=hypot(position.x-x,position.y-y,position.z-z)
     if(d>radius*(shrub?.413:1)*(.87+.26*seed)+2.65)continue
     // Preserve the full set of nearby shadow casters. Middle crowns do
     // not cast shadows, so only submit those visible from either view.
     // Radius includes camera motion, tilt, wind and crown width.
     if(!wide&&!shrub&&d>39.1){
      const sphere=this.crown
      sphere.center.set(x,y+s*.5,z)
      sphere.radius=s*.93+5+d*.083
      if(!frustum.intersectsSphere(sphere)&&!reflection?.intersectsSphere(sphere))continue
     }
     const span=s*(.836+seed*.321)
     const matrix=this.matrix.makeRotationY(seed*TAU).scale(this.light.shared.anchor.value.set(span,s,s*(1.118-.26*seed))).setPosition(x,y,z)
     const dark=id>1?.934:1
     this.shade.setRGB((.81+.29*seed)*dark,(1.02-.12*seed)*dark,(.71+.11*seed)*dark)
     if(shrub){
      this.shade.setRGB(.787+.416*seed,1.062-.083*seed,.69+.291*seed)
      if(seed>.88)this.shade.setRGB(1.388,.72,.674)
     }
     if(shrub||d>39.1){
      const mesh=this.middle[id]
      if(mesh.count<mesh.instanceMatrix.count){
       mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,this.shade)
      }
      continue
     }
     for(let mesh of this.near[id]){
      if(mesh.count>=140)continue
      mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,this.shade)
     }
    }
   }
   for(const mesh of this.middle){
    mesh.visible=mesh.count>0
    if(mesh.visible){
     uploadSuffix(mesh.instanceMatrix,0,mesh.count*16)
     uploadSuffix(mesh.instanceColor,0,mesh.count*3)
    }
   }
   for(let group of this.near)for(let mesh of group){
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
  }
  this.light.shared.anchor.value.copy(position)
  this.patch.grass.visible=sim.agl<115&&!sim.swimMode
  this.close.mesh.visible=this.patch.grass.visible&&sim.agl<26&&q>0
  this.ground.show(sim.agl<25&&q>0&&!sim.swimMode)
  if(!this.patch.grass.visible)return
  let px=round(position.x/8)*8,pz=round(position.z/8)*8,tag=px+' '+pz+' '+q
  // Keep drawing the last complete patch over a moving boundary. A
  // staging patch is useful only if its center is stable across frames.
  if(tag!==this.requestedGrass){this.requestedGrass=tag;return}
  if(tag!==this.lastGrass){
   this.lastGrass=tag
   this.pending=this.seedGrass(px,pz,q)
  }
  if(this.pending){
   const deadline=performance.now()+.63
   do{
    if(this.pending.next().done){this.pending=null;break}
   }while(performance.now()<deadline)
  }
  if(this.close.mesh.visible)this.selectBlades(camera)
 }
 // Curved blades subdivide every nearby tuft into 77 triangles. Filter
 // against an expanded lens cone before submitting those instances.
 // The margin covers wind, full stalk length and motion between updates.
 selectBlades(camera){
  const eye=camera.position,dir=camera.getWorldDirection(this.forward)
  const t=Math.tan(camera.fov*PI/360)
  const cone=1/Math.sqrt(1+t*t*(1+camera.aspect*camera.aspect))
  if(!this.repack&&Math.abs(this.cone-cone)<.018&&this.previous.distanceToSquared(eye)<.49&&dir.dot(this.direction)>.997)return
  this.cone=cone;this.previous.copy(eye);this.direction.copy(dir);this.repack=false
  const {tuft,crop,geo}=this.close,src=this.live
  const r=this.light.shared.closeRadius.value+.82,a=src.tuft.array
  let n=0
  for(let i=0;i<src.count;i++){
   const j=i*4,x=a[j]-eye.x,y=a[j+1]-eye.y,z=a[j+2]-eye.z
   const d=x*x+y*y+z*z
   if(d>r*r)continue
   const margin=1.26+a[j+3]*1.58
   if(x*dir.x+y*dir.y+z*dir.z<Math.sqrt(d)*(cone-.097)-margin)continue
   tuft.copyAt(n,src.tuft,i);crop.copyAt(n,src.crop,i);n++
  }
  geo.instanceCount=n
  uploadSuffix(tuft,0,n*4);uploadSuffix(crop,0,n*3)
 }
 *seedGrass(px,pz,q){
  const {tuft,crop}=this.staging[0],{grid,masks}=this.w
  this.ground.reset()
  const radius=[30,43,59,74][q],spacing=[.78,.58,.48,.425][q]
  let n=0,near=0
  const closeRadius=[0,8.5,12.5,15.5][q],small=this.staging[1]
  const count=Math.ceil((radius+6)/spacing)
  const cx=round(px/spacing),cz=round(pz/spacing)
  for(let j=-count;j<=count;j++){
   if((j+count)%10===9)yield
   for(let i=-count;i<=count;i++){
   const d=(j*j+i*i)*spacing*spacing
   if(d>(radius+6)**2)continue
   let v=(Math.imul(cx+i,73856093)^Math.imul(cz+j,19349663))>>>0
   v=Math.imul(v^(v>>>16),0x7feb352d)>>>0;v=Math.imul(v^(v>>>15),0x846ca68b)>>>0
   const rand=(v&255)/256
   if(rand>.97/(1+d*.00082))continue
   const x=(cx+i+((v>>16)&255)/256)*spacing,z=(cz+j+((v>>8)&255)/256)*spacing
   let k=pixel(x,z),y=grid[k],road=abs(masks[k*4+3]-128),kind=masks[k*4+2]
   if(road>62||y<=0||kind===240||this.contact?.pavement(x,z))continue
   const trimmed=!!(this.w.clear[k>>3]&(1<<(k&7)))
   if(trimmed&&!this.contact?.lawn(x,z))continue
   if(q>0&&d<806)this.ground.seed(this.w,x,z,k,y,road,kind,(Math.imul(v,0x7fa4c89b)^(v>>>13))>>>0)
   if(road>59||y<2.56)continue
   const steep=hypot(grid[k-1]-grid[k+1],grid[k-2049]-grid[k+2049])
   if(steep>3.2)continue
   const fields=kind===32||kind===160||kind===192
   let patch=noise(x*.2013,z*.2013)
   if(patch<-.48&&rand>.48||kind===96&&rand>.109)continue
   let s=trimmed?.153:fields?.566:.376
   s*=(.737+.688*rand+.397*patch)*(road>47?.51:1)
   if(kind&&!trimmed){
    const mark=tramline(this.w.tint,x,z)
    if(mark<.255&&rand>.147)continue
    s*=.164+.836*range(.19,.679,mark)
   }
   if(!fields)s*=1.047-.39*masks[k*4+1]/255
   if(n>=tuft.count)break
   tuft.setXYZW(n,x,height(grid,x,z),z,s)
   crop.setXYZ(n,(v>>>24)/256,fields?3:(v>>>24)%3,clamp(masks[k*4]/220+patch*.42-.03))
   if(q>0&&d<(closeRadius+6.4)**2&&near<small.tuft.count){
    small.tuft.copyAt(near,tuft,n);small.crop.copyAt(near,crop,n);near++
   }
   n++
  }
  }
  for(let name of ['tuft','crop']){
   const src=this.staging[0][name],a=this.patch[name]
   a.array.set(src.array.subarray(0,n*a.itemSize))
   uploadSuffix(a,0,n*a.itemSize)
  }
  this.staging[1]=this.live;this.live=small;this.live.count=near;this.repack=true
  this.ground.commit()
  this.light.shared.closeRadius.value=closeRadius
  this.light.shared.forageRadius.value=radius
  this.patch.g.instanceCount=n;this.close.geo.instanceCount=0
 }
}
