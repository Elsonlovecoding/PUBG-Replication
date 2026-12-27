import * as T from 'three'
import {Kit} from './geometry.js'
import {TAU,PI,sin,cos,rand,clamp,height} from './math.js'
import {vary,cast,air,lighting,shadowV} from './light.js'

// Small walk-over details have a bounded instance list and fade at grass range.
const vert=vary+shadowV+`
 attribute vec4 paint,rootData,ground;
 varying vec3 color;
 uniform vec3 anchor;
 void main(){
  
  float d=distance(rootData.xyz,anchor);
  float scale=rootData.w*(1.-smoothstep(12.,22.,d));
  scale*=smoothstep(.2,.81,distance(cameraPosition,rootData.xyz));
  mat2 spin=mat2(ground.x,ground.y,-ground.y,ground.x);
  vec2 p=spin*position.xz*scale;
  P=rootData.xyz+vec3(p.x,position.y*scale+dot(ground.zw,p)-.006,p.y);
  N=normal;
  N.xz=spin*N.xz;
  N=normalize(N+vec3(0.,.134,0.));
  if(paint.a>.004){
   P.x+=position.y*position.y*.165*sin(clock*1.94+P.x*.68+P.z*.45);
   N.y=abs(N.y)*.7+.3;
  }
  color=paint.rgb*(.994+.127*ground.x+.10*ground.y);
  `+cast+`
 }`
const frag=vary+lighting+air+`
 varying vec3 color;
 void main(){
  #include <logdepthbuf_fragment>
  vec3 n=normalize(N);
  if(dot(n,cameraPosition-P)<0.)n=-n;
  float noise=texture2D(noiseTex,P.xz*.42).a;
  vec3 base=diffuseSky(color*(.85+.392*noise),n,getShadowMask(),P);
  base+=color*vec3(.152,.185,.089)*max(0.,color.g-color.b)*2.9;
  gl_FragColor=vec4(aerial(base*contactShade(P),P),1.);
 }`
function makeKit(kind){
 const k=new Kit(),r=rand(882+kind)
 if(kind===0){
  // Loose stones. Small irregular faces, sunk into the slope.
  for(let j=0;j<5;j++){
   const x=r()*.51-.255,z=r()*.44-.22,s=.021+.067*r(),c=[0x958775,0x786e5d,0xb29e80,0x91847a,0x5a554b][j]
   for(let i=0;i<5;i++){
    let q=(i,a,h)=>[x+cos(i*TAU/5)*s*a,s*h,z+sin(i*TAU/5)*s*a*.724]
    k.quad(q(i,1,-.24),q(i,.51,.44),q(i+1,.51,.44),q(i+1,1,-.24),c,0,.46)
    k.quad(q(i,.51,.44),[x+.13*s,s*.69,z],q(i+1,.51,.44),null,c)
   }
  }
 }else if(kind===1){
  const m=[-.27,.034,.0],n=[.28,.059,.14],col=0x6c513b
  k.tube([-.89,.028,.08],m,.056,.044,col,0,6)
  k.tube(m,n,.043,.035,0x58412d,0,6)
  k.tube(n,[.87,.028,.04],.033,.018,0x66513e,0,5)
  k.tube(n,[.377,.027,.57],.018,.007,0x5d4939,0,4)
  k.tube(m,[-.199,.136,-.31],.023,.013,0x735937,0,4)
  k.tube([-.199,.136,-.31],[-.01,.16,-.455],.011,.007,0x967452,0,4)
 }else if(kind===2){
  // Seven arching fern fronds, each with a succession of opposed leaflets.
  for(let j=0;j<7;j++){
   const a=j*2.4,wide=.16+.39*r(),y=.27+.29*r()
   const v=(t,p=0)=>[cos(a)*t*wide-p*sin(a),y*sin(t*2.33)-p*p*2.7,sin(a)*t*wide+p*cos(a)]
   for(let i=0;i<8;i++){
    const t=i/8
    const col=i<3?0x46511f:i<6?0x687331:0x869139
    k.quad(v(t,-.006),v(t,.006),v(t+.125,.004),v(t+.125,-.004),col,2)
    if(!i)continue
    for(let side of [-1,1]){
     let off=side*.078*sin(t*PI)
     k.quad(v(t),v(t+.035,off),v(t+.118,off*1.21),v(t+.097),col,2,.695)
    }
   }
  }
 }else{
  const petals=kind===3?0xe4dcaf:0xbca7bb
  for(let j=0;j<6;j++){
   const a=r()*TAU
   const x=.18*cos(a),z=.174*sin(a),y=.221+.295*r(),u=x*1.41,v=z*1.48
   k.quad([x-.007,0,z],[x+.007,.0,z],[u+.003,y,v],[u-.003,y,v],0x5d6726,2)
   k.quad([x,0,z-.006],[x,0,z+.006],[u,y,v+.002],[u,y,v-.002],0x535922,2)
   for(let i=0;i<5;i++){
    const b=i*TAU/5
    let p=(q,t,h)=>[u+t*cos(q),y+h,v+t*sin(q)]
    k.quad([u,y,v],p(b-.4,.019,.008),p(b,.026,.016),p(b+.45,.02,.009),petals,2)
   }
   k.quad([u-.008,y+.006,v-.008],[u+.008,y+.006,v-.008],[u+.009,y+.011,v+.007],[u-.008,y+.011,v+.007],0xc18726,2)
  }
 }
 return k.geometry()
}

export class Undergrowth{
 constructor(scene,light){
  const mat=light.shader(vert,frag,{side:T.DoubleSide})
  this.groups=[240,90,222,129,83].map((count,i)=>{
   const base=makeKit(i),geo=new T.InstancedBufferGeometry()
   geo.setIndex(base.index)
   for(let [key,a] of Object.entries(base.attributes))geo.setAttribute(key,a)
   const roots=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
   const tilt=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
   geo.setAttribute('rootData',roots);geo.setAttribute('ground',tilt)
   geo.instanceCount=0
   const mesh=new T.Mesh(geo,mat)
   mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.renderOrder=2
   scene.add(mesh)
   return {mesh,geo,roots,tilt,buffer:new Float32Array(count*8)}
  })
 }
 reset(){for(const g of this.groups)g.used=0}
 seed(t,x,z,k,y,road,kind,px){
  const {grid,masks}=t
  const forest=masks[k*4+1]/255
  if(y<.07||kind||road>62)return
  const chance=(px&1023)/1024,v=(px>>>10&255)/255
  let type
  if(y<4.5||road>51){if(chance>.052)return;type=0}
  else if(forest>.48){
   if(chance>.046)return
   type=chance<.009?1:chance<.016?0:2
  }else{
   if(chance>.021)return
   type=chance<.007?0:chance<.009?1:v<.6?3:4
  }
  let g=this.groups[type]
  if(g.used===g.roots.count)return
  const dx=(grid[k+1]-grid[k-1])*.128,dz=(grid[k+2049]-grid[k-2049])*.128
  if(dx*dx+dz*dz>.26)return
  let n=g.used++*8,a=(px>>>18)*TAU/16384,b=g.buffer
  b[n++]=x;b[n++]=height(grid,x,z);b[n++]=z;b[n++]=.547+v*(type===0?1.466:.763)
  b[n++]=cos(a);b[n++]=sin(a);b[n++]=dx;b[n++]=dz
 }
 commit(){
  for(const g of this.groups){
   let count=g.geo.instanceCount=g.used
   if(!count)continue
   for(let i=0;i<count;i++){
    let b=g.buffer,n=i*8
    g.roots.setXYZW(i,b[n],b[n+1],b[n+2],b[n+3])
    g.tilt.setXYZW(i,b[n+4],b[n+5],b[n+6],b[n+7])
   }
   g.roots.needsUpdate=g.tilt.needsUpdate=true
  }
 }
 show(near){for(const g of this.groups)g.mesh.visible=near&&g.geo.instanceCount>0}
}
