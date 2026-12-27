import * as T from 'three'
import {clamp,height} from './math.js'

// A second, ground-locked shadow field covers the descent between the
// island-wide bake and the moving high-res shadow camera. Project each
// tree silhouette onto its local slope and sweep the actual roof boxes.
// The field only needs a redraw after travelling 64 m or changing the sun.
const vertexShader=`
 uniform vec3 sun;
 uniform vec4 shadeRect;
 attribute vec4 item;
 attribute vec4 shape;
 varying vec3 shadowUV;
 void main(){
  vec2 x=item.xy-shadeRect.xy;
  if(max(abs(x.x),abs(x.y))>590.){
   gl_Position=vec4(2.,2.,2.,1.);return;
  }
  vec2 delta=-sun.xz*(item.z/sun.y);
  #ifdef TREE
    vec2 d=normalize(delta);
    float t=position.y+.5;
    vec2 width=vec2(-d.y,d.x);
    x+=width*position.x*item.z*(.77+shape.y*.22);
    float lengthScale=clamp(1./(1.+dot(delta,shape.zw)/item.z),.49,1.69);
    x+=delta*t*lengthScale+item.z*d*(t-.62)*.307;
    x+=item.z*d*.058*(1.-t);
    shadowUV=vec3((vec2(mod(item.w,4.),2.-floor(item.w/4.))+.015+.97*uv)/vec2(4.,3.),t);
  #else
    vec2 v=position.xz*shape.zw;
    x+=vec2(dot(shape.xy,vec2(v.x,-v.y)),dot(shape.yx,v))+delta*(.5+position.y);
    shadowUV=vec3(0.,0.,1.);
  #endif
  gl_Position=vec4(x*shadeRect.z*2.,0.,1.);
 }
`
const fragmentShader=`
 uniform sampler2D crowns;
 varying vec3 shadowUV;
 void main(){
  float shade=.377;
  #ifdef TREE
    float tree=texture2D(crowns,shadowUV.xy,-.44).a;
    shade=smoothstep(.07,.81,tree)*(.252+.163*shadowUV.z);
  #endif
  gl_FragColor=vec4(shade);
 }
`
function group(tree,shared,world){
 const g=new T.InstancedBufferGeometry().copy(tree?new T.PlaneGeometry(1,1):new T.BoxGeometry(1,1,1))
 const items=[],shapes=[]
 if(tree){
  const t=world.trees,h=world.grid
  for(let i=0;i<t.length;i+=6){
   const x=t[i],z=t[i+2],s=t[i+3],species=t[i+4]
   if(species>3)continue
   items.push(x,z,s,species)
   const dx=(height(h,x+7,z)-height(h,x-7,z))/14,dz=(height(h,x,z+7)-height(h,x,z-7))/14
   shapes.push(0,t[i+5],clamp(dx,-.6,.6),clamp(dz,-.6,.6))
  }
 }else for(const b of world.buildings){
  items.push(b.x,b.z,b.fh*b.floors+.62,0)
  shapes.push(b.c,b.s,b.w,b.d)
 }
 const data=arr=>new T.InstancedBufferAttribute(Float32Array.from(arr),4)
 g.setAttribute('item',data(items));g.setAttribute('shape',data(shapes))
 g.instanceCount=items.length/4
 const mat=new T.ShaderMaterial({defines:tree?{TREE:1}:{},vertexShader,fragmentShader,
  uniforms:shared,depthWrite:false,depthTest:false,side:T.DoubleSide,transparent:true,
  blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(g,mat)
 mesh.frustumCulled=false
 return mesh
}
export class Penumbra{
 constructor(light,world){
  this.l=light
  const u=light.shared
  this.rect=u.shadeRect={value:new T.Vector4(0,0,1/896,0)}
  this.field=u.shadeMap={value:null}
  this.graph=new T.Scene()
  this.graph.add(group(true,u,world),group(false,u,world))
  this.eye=new T.Camera()
  this.clear=new T.Color()
 }
 invalidate(){this.rect.value.w=0}
 update(sim,q){
  const area=this.rect.value,solar=this.l.shared.sun.value
  if(sim.agl>510||q<1){this.invalidate();return}
  const size=[1,768,1280,1792][q]
  if(this.size===size&&this.elevation===solar.y&&area.w&&Math.max(Math.abs(sim.x-area.x),Math.abs(sim.z-area.y))<64)return
  this.l.shadeBytes=Math.ceil(size*size*4/3)
  this.size=size;this.elevation=solar.y
  if(!this.buffer)this.buffer=new T.WebGLRenderTarget(size,size,{depthBuffer:false,format:T.RedFormat,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  area.set(Math.round(sim.x/64)*64,Math.round(sim.z/64)*64,1/896,1)
  this.buffer.setSize(size,size);this.field.value=this.buffer.texture
  const r=this.l.renderer,alpha=r.getClearAlpha(),target=r.getRenderTarget()
  r.getClearColor(this.clear)
  try{
   r.setClearColor(0,0);r.setRenderTarget(this.buffer)
   r.render(this.graph,this.eye)
  }finally{
   r.setRenderTarget(target);r.setClearColor(this.clear,alpha)
  }
 }
 dispose(){
  this.buffer?.dispose()
  for(const m of this.graph.children){m.geometry.dispose();m.material.dispose()}
 }
}
