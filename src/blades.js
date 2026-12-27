import * as T from 'three'
import {vary,lighting,shadowV,cast,air} from './light.js'
import {rand,sin,cos,TAU} from './math.js'

// Transition from ground cover to curved, wind-animated blades. Root locations
// use the same seeds as the more distant cross cards so crop boundaries stay put.
const bladeVertex=vary+shadowV+`
 attribute vec4 tuft;
 attribute vec3 crop;
 attribute vec4 blade;
 uniform vec3 anchor;
 uniform float closeRadius;
 varying vec3 bladeTint;
 void main(){
  float t=position.y;
  float a=6.2831853*crop.x;
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  float r=distance(tuft.xyz,anchor);
  float fade=1.-smoothstep(closeRadius*.71,closeRadius,r);
  float wheat=step(2.5,crop.y);
  fade*=smoothstep(.29,.98,distance(cameraPosition,tuft.xyz));
  float lengthScale=mix(blade.z*(.968+.197*sin(crop.x*72.+blade.x*87.)),.796+.245*blade.z,wheat);
  float h=tuft.w*lengthScale;
  vec2 dir=rot*blade.xy;
  vec2 base=rot*position.xz;
  float angle=dot(tuft.xz,vec2(.89,.525))+clock*2.17;
  float wind=sin(angle)*.166+.09*sin(tuft.x*.88+tuft.z*.42+clock*3.4);
  vec2 bend=(dir*mix(.623,.211,wheat)+vec2(.079+wind,.061+.083*sin(angle*.775)))*h;
  float spread=(1.28-min(.43,tuft.w*.69));
  float width=blade.w*mix(.0128,.0087,wheat)*(.819+lengthScale*.24)*spread;
  // Seed heads widen at the top of wheat stems.
  float head=step(.77,t)*wheat;
  width=mix(width*(1.-.765*t),blade.w*.0162,head);
  vec2 off=base+vec2(-dir.y,dir.x)*width+t*t*bend;
  if(blade.z<0.){off+=dir*.128*t;h=tuft.w*(.292-.3*blade.z);head=0.;}
  P=tuft.xyz+vec3(off.x,h*fade*t-.035,off.y);
  N=normalize(vec3(dir.x*.71,.64+t*.54,dir.y*.71));
  vec3 pasture=mix(vec3(.667,.573,.34),vec3(.282,.373,.156),crop.z);
  vec3 cereal=mix(vec3(.547,.437,.216),vec3(.779,.682,.424),smoothstep(.53,.94,t)+.09*head);
  bladeTint=mix(pasture,cereal,wheat);
  if(blade.z<0.)bladeTint=mix(pasture,cereal*.842,wheat);
  bladeTint*=mix(.652,1.251,t)*(.846+.191*crop.x+.148*abs(blade.z));
  `+cast+`
 }`
const bladeFragment=vary+lighting+air+`
 varying vec3 bladeTint;
 void main(){
  #include <logdepthbuf_fragment>
  float shade=getShadowMask();
  vec3 lit=diffuseSky(bladeTint,N,shade,P);
  float through=pow(max(0.,dot(normalize(P-cameraPosition),sun)),2.6);
  lit+=bladeTint*(vec3(.365,.287,.136)*through*shade+.09);
  float tip=pow(max(0.,dot(sun,reflect(normalize(P-cameraPosition),N))),16.);
  lit+=vec3(.216,.194,.137)*tip*shade;
  gl_FragColor=vec4(aerial(lit,P),1.);
 }`

export function blades(scene,light){
 const geo=new T.InstancedBufferGeometry()
 const xyz=[],data=[],idx=[],r=rand(3788)
 for(let i=0;i<14;i++){
  let a=TAU*r(),d=Math.sqrt(r())*.344,x=cos(a)*d,z=sin(a)*d
  let dir=a+1.154*(r()-.5),h=.449+.77*r(),w=.478+r()*.477
  let b=xyz.length/3
  for(let [t,k] of [[0,-1],[0,1],[.54,-1],[.54,1],[.817,-1],[.817,1],[1,0]]){
   xyz.push(x,t,z)
   data.push(cos(dir),sin(dir),h,k*w)
  }
  for(let j of [0,1,2,2,1,3,2,3,4,4,3,5,4,5,6])idx.push(j+b)
  if(i%2===0){
   for(let [t,k] of [[0,-1],[0,1],[1,0]]){
    xyz.push(x,t,z)
    data.push(cos(dir+.78),sin(dir+.78),-h,k*w*1.28)
   }
   idx.push(b+7,b+8,b+9)
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('blade',new T.Float32BufferAttribute(data,4));geo.setIndex(idx)
 const max=13000,tuft=new T.InstancedBufferAttribute(new Float32Array(max*4),4),crop=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
 geo.setAttribute('tuft',tuft);geo.setAttribute('crop',crop);geo.instanceCount=0
 const mesh=new T.Mesh(geo,light.shader(bladeVertex,bladeFragment,{side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=2
 scene.add(mesh)
 return {mesh,geo,tuft,crop}
}
