import * as T from 'three'
import {air,vary,cast,lighting,shadowV} from './light.js'
import {rand,PI,cos,sin} from './math.js'

// Middle-distance foliage has a three-dimensional silhouette, visible
// trunks and individually lit branches from the side and from overhead.
// Draw the same irregular spiral from all cameras, including the sea mirror.
const branchVertex=vary+shadowV+`
 attribute vec3 crown;
 attribute vec2 leafy;
 varying vec2 tex;
 varying vec3 tint;
 void main(){
  vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
  pos.x+=sin(clock*1.47+pos.z*.54)*.097*position.y*min(1.,length(instanceMatrix[1].xyz)*.207);
  P=pos;
  N=normalize(mat3(instanceMatrix)*crown);
  tex=uv;tint=instanceColor*leafy.x;
  if(leafy.y<.5)tint*=vec3(.312,.277,.215);
  `+cast+`
 }`
const branchFrag=vary+lighting+air+`
 uniform sampler2D crowns;
 varying vec2 tex;
 varying vec3 tint;
 void main(){
  #include <logdepthbuf_fragment>
  vec3 color=tint;
  if(tex.x>0.){
   vec4 p=texture2D(crowns,tex,-.383);
   if(p.a<.388)discard;
   color*=sRGBTransferOETF(p).rgb;
   color=mix(color,vec3(dot(color,vec3(.28,.6,.12))),.106);
  }
  vec3 norm=normalize(N);
  float key=dot(norm,sun);
  float shine=max(0.,dot(normalize(P-cameraPosition),sun));
  float shade=getShadowMask();
  vec3 lit=diffuseSky(color,norm,shade,P);
  lit+=color*(vec3(.301,.327,.353)*(1.-max(.0,key))+vec3(.303,.241,.081)*shine*shine*shade);
  gl_FragColor=vec4(aerial(lit,P),1.);
 }`
export function crownLayer(id,sunlight,scene){
 const shrub=id===4,pine=id>=2&&!shrub,r=rand(5415+id)
 const xyz=[],uv=[],norm=[],light=[],idx=[]
 function corner(x,y,z,a,b,c,u,v,m,leaf){
  xyz.push(x,y,z);norm.push(a,b,c);uv.push(u,v);light.push(m,leaf)
 }
 function quad(){
  const i=xyz.length/3
  idx.push(i,i+1,i+2,i,i+2,i+3)
  return [[0,0],[1,0],[1,1],[0,1]]
 }
 for(let i=0;i<4;i++){
  for(const [u,v] of quad()){
   const a=(i+u)*PI*.5,w=v?.007:.024
   corner(cos(a)*w,v*.64-.03,sin(a)*w,cos(a),0,sin(a),-1,-1,.73+.23*v,0)
  }
 }
 const count=shrub?17:pine?37:24
 for(let i=0;i<count;i++){
  const t=i/(count-1)
  const a=2.39996*i+.476*r(),l=cos(a),g=sin(a)
  const radius=shrub?(.223+.069*sin(t*PI))*(1.-.561*t*t):pine?(.009+.171*(1.-t)**.914)*(.74+.424*r())*(id===2?1:.87):
                     (.129+.108*sin(t*PI))*(.819+.464*r())*(id===1?.76:1)
  const y=shrub?.214+t*.493:pine?.242+t*.726:.399+.452*t+.049*(r()-.5)
  const width=shrub?.381+.187*r():pine?.199*(1.-t)+.115:.286+.169*r()
  const h=shrub?.447+.141*r():pine?.118+radius*.574:.308+.116*r()
  const tile=pine?6:shrub&&i%2||id===0?5:7
  // Each spray has a radial normal interpolated over its outer surface.
  // Alternating the slope fills vertical and horizontal sightlines.
  for(let j=0;j<(i%3===0?2:1);j++){
   const angle=shrub?(j?1.319:.315+.534*r()+.298*t):pine?(j?.16:1.023+.45*r()):j?.088:.51+1.08*r()
   for(const [u,v] of quad()){
    const dx=(u-.5)*width,dy=(v-.5)*h
    const w=radius-dy*sin(angle)
    const shade=(shrub?.671+.491*t:pine?.876+.552*t:.881+.411*t)*(.716+.3*v+.202*r())
    corner(w*l-dx*g,y+dy*cos(angle),w*g+dx*l,w*l-.67*dx*g,.056+.136*t+.287*dy,w*g+.67*dx*l,((tile%4)+.01+.98*u)/4,(1.01+.98*v)/3,shade,1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 const attrib=(name,data,n)=>geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
 attrib('position',xyz,3);attrib('uv',uv,2);attrib('crown',norm,3);attrib('leafy',light,2)
 geo.setIndex(idx)
 const mat=sunlight.shader(branchVertex,branchFrag,{side:T.DoubleSide})
 const mesh=new T.InstancedMesh(geo,mat,4448)
 if(shrub){
  mesh.castShadow=true
  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
   alphaTest:.394,side:T.DoubleSide,map:sunlight.crownsLinear})
 }
 mesh.receiveShadow=true
 mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.layers.enable(2)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 return mesh
}
