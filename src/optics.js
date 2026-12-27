import * as T from 'three'
import {fullV,refraction,occlusion,highlights,bloom,develop,meterScene} from './compose.js'
import {exhaustUniforms,positionExhaust} from './heat.js'
import {RearView} from './rearview.js'
import {WaterVisibility} from './glints.js'
import {prepareStandard} from './daylight.js'
import {U} from './light.js'
import {range} from './math.js'
import {Neighborhood} from './probe.js'
import {vapor,cloudPass} from './clouds.js'

const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{depthBuffer:depth,stencilBuffer:false,generateMipmaps:false})
const vector=()=>U(new T.Vector2())
const reflectY=new T.Matrix4().makeScale(1,-1,1)
const waterPlane=new T.Plane(new T.Vector3(0,1,0),0)
const clip=new T.Vector4(),corner=new T.Vector4(),localPlane=new T.Plane()

// Reflect the eye and its basis about mean sea level. Reflecting the camera's
// vertical axis as well keeps the basis right handed. The oblique near plane
// removes land, legs and pillars below sea level without a second set of shaders.
export function reflectedView(source,mirror,clipFromWorld){
 mirror.far=source.far;mirror.near=source.near
 mirror.matrixWorld.multiplyMatrices(reflectY,source.matrixWorld).multiply(reflectY)
 mirror.matrix.copy(mirror.matrixWorld)
 mirror.position.setFromMatrixPosition(mirror.matrixWorld)
 mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert()
 const proj=mirror.projectionMatrix.copy(source.projectionMatrix)
 const e=proj.elements
 e[0]*=.874;e[5]*=.874
 localPlane.copy(waterPlane).applyMatrix4(mirror.matrixWorldInverse)
 clip.set(localPlane.normal.x,localPlane.normal.y,localPlane.normal.z,localPlane.constant)
 const inv=mirror.projectionMatrixInverse.copy(proj).invert()
 corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(inv)
 const dot=corner.dot(clip)
 if(dot<=.00001)return false
 clip.multiplyScalar(2/dot)
 e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
 inv.copy(proj).invert()
 clipFromWorld.multiplyMatrices(proj,mirror.matrixWorldInverse)
 return true
}

// Tiles 62.5 m across give a conservative distance to possible water.
// Include a guard strip around narrow inlets and the edge of the island.
export function waterTiles(grid){
 const out=[]
 for(let z=0;z<2048;z+=16)for(let x=0;x<2048;x+=16){
  let wet=false
  outer:for(let j=z;j<=z+16;j++){
   let idx=j*2049+x
   for(let end=idx+16;idx<=end;idx++)if(grid[idx]<.35){wet=true;break outer}
  }
  if(wet)out.push((x+8)*3.90625-4000,(z+8)*3.90625-4000)
 }
 return new Float32Array(out)
}
const NAMES=['below','contact','sun','glow','film','exposure','clouds']
export class Optics{
 constructor(renderer,scene,env,light,world){
  this.rear=new RearView()
  this.waterTest=new WaterVisibility(renderer,env.sea)
  this.renderer=renderer;this.light=light;this.scene=scene;this.env=env
  prepareStandard(scene)
  this.district=new Neighborhood(light,world)
  const main=this.main=target(true)
  this.samples=renderer.extensions.has('WEBGL_multisampled_render_to_texture')||/OculusBrowser/.test(navigator.userAgent)?0:Math.min(4,renderer.capabilities.maxSamples)
  main.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  main.depthTexture.minFilter=main.depthTexture.magFilter=T.NearestFilter
  const below=this.below=target(),mirror=this.mirror=target(true)
  const contact=this.contact=target(),sun=this.sun=target(),glow=this.glow=target()
  contact.texture.magFilter=contact.texture.minFilter=T.NearestFilter
  this.skyLayer=target()
  this.vapor=vapor()
  this.meters=[target(),target()]
  this.meter=0;this.lastView=new T.Vector3(0,-1000,0)
  this.targets=[main,below,mirror,contact,sun,glow,...this.meters,this.skyLayer]
  this.eye=new T.PerspectiveCamera();this.eye.matrixAutoUpdate=false;this.eye.matrixWorldAutoUpdate=false
  this.eye.layers.enable(3)
  this.wetTiles=waterTiles(world.grid)
  this.lastCheck=new T.Vector3(Infinity,Infinity,Infinity)
  this.sunView=new T.Vector3()
  this.flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms=this.uniforms={...exhaustUniforms(),
   rgb:U(main.texture),depthMap:U(main.depthTexture),hot:U(sun.texture),lightMap:U(glow.texture),aoMap:U(contact.texture),
   skyBuffer:U(this.skyLayer.texture),cloudMix:U(0),weatherMap:light.shared.weatherMap,noiseTex:light.shared.noiseTex,
   sun:light.shared.sun,skyMood:light.shared.skyMood,clock:light.shared.clock,eyeAxes:U(new T.Matrix3()),
   eyePosition:U(new T.Vector3()),vaporMap:U(this.vapor),
   extent:vector(),solar:U(new T.Vector3()),pixel:vector(),aoPixel:vector(),hotPixel:vector(),lightPixel:vector(),
   farLog:U(0),quality:light.shared.grade,exposure:U(.77),pupil:U(this.meters[0].texture),seconds:U(.016),cut:U(1)
  }
  this.passes=[refraction,occlusion,highlights,bloom,develop,meterScene,cloudPass].map((fragmentShader,i)=>
   new T.ShaderMaterial({uniforms,vertexShader:fullV,fragmentShader,name:NAMES[i],depthWrite:false,depthTest:false,toneMapped:false}))
  const tri=new T.BufferGeometry()
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  this.quad=new T.Mesh(tri,this.passes[0]);this.quad.frustumCulled=false
  const water=env.uniforms
  water.mirrorMap.value=mirror.texture;water.belowMap.value=below.texture
  this.targets.forEach((rt,i)=>{rt.texture.name=['Island radiance','Transmission','Mirrored scene','Occlusion','Sunlight','Glare','History A','History B','Cloud layer'][i]})
  this.stats={mirror:false,water:true,transmission:false}
  this.width=this.height=0;this.grade=-1
  this.matrix=new T.Matrix4();this.frustum=new T.Frustum()
 }
 size(w,h,q){
  if(w===this.width&&h===this.height&&q===this.grade)return
  const u=this.uniforms
  this.width=w;this.height=h;this.grade=q
  const set=(rt,f,px)=>{
    const W=Math.max(1,Math.round(w*f)),H=Math.max(1,Math.round(h*f))
    rt.setSize(W,H)
    if(px)px.value.set(1/W,1/H)
  }
  // Multisample the full geometry pass on Ultra. Keep the resolved
  // color and depth for transmission, then add the water at the same depth.
  const samples=q===3?this.samples:0
  if(this.main.samples!==samples){
    this.main.dispose()
    this.main.samples=samples
  }
  this.stats.samples=samples
  set(this.main,1,u.pixel);set(this.mirror,[0,.287,.424,.56][q]);set(this.below,[0,.417,.61,.764][q])
  set(this.contact,q>1?.5:0,u.aoPixel)
  set(this.sun,.25,u.hotPixel);set(this.glow,.125,u.lightPixel)
  set(this.skyLayer,[.227,.342,.451,.591][q])
  this.env.uniforms.pixelSize.value.copy(u.pixel.value)
  this.fixedBytes=this.targets.reduce((bytes,t)=>bytes+t.width*t.height*(t.depthBuffer?8:4),w*h*samples*8+this.vapor.image.data.byteLength)
 }
 pass(i,dest){
   this.quad.material=this.passes[i]
   this.renderer.setRenderTarget(dest)
   this.renderer.render(this.quad,this.flat)
 }
 prepare(camera,stream,q,sim,elapsed,plane,cargo){
  const r=this.renderer
  this.size(r.domElement.width,r.domElement.height,q)
  const p=camera.position
  const u=this.uniforms,s=this.env.uniforms
  u.seconds.value=elapsed
  u.cut.value=p.distanceToSquared(this.lastView)>18*18?1:0
  this.lastView.copy(p)
  u.eyeAxes.value.setFromMatrix4(camera.matrixWorld)
  u.eyePosition.value.copy(p)
  const running=sim.vehicle||sim.fleet?.outbound
  const powered=plane?.group.visible
  const engine=powered?plane:running?.id==='transport'?cargo:null
  this.stats.heat=positionExhaust(u,camera,q>=2&&!sim.first?engine:null,powered?1:running?.rpm)
  this.stats.clouds=u.cloudMix.value=range(113,476,sim.agl)
  const t=Math.tan(camera.fov*Math.PI/360)
  u.extent.value.set(t*camera.aspect,t)
  const dir=this.sunView.copy(u.sun.value).transformDirection(camera.matrixWorldInverse)
  const x=.5+.5*dir.x/(Math.max(.001,-dir.z)*t*camera.aspect),y=.5+.5*dir.y/(Math.max(.001,-dir.z)*t)
  u.solar.value.set(x,y,dir.z<-.02?range(-.092,.155,Math.min(x,1-x,y,1-y)):0)
  s.farLog.value=u.farLog.value=Math.log2(camera.far+1)
  if(p.distanceToSquared(this.lastCheck)>6.25){
   this.lastCheck.copy(p)
   let near=1e10
   const ts=this.wetTiles
   for(let i=0;i<ts.length;i+=2){
     const a=p.x-ts[i],b=p.z-ts[i+1]
     near=Math.min(near,a*a+b*b)
   }
   this.dist=Math.max(0,Math.sqrt(near)-46)
  }
  // Only shorelines inside the grass radius can reflect a nearby blade.
  if(this.dist<126)this.eye.layers.enable(4);else this.eye.layers.disable(4)
  const dist=Math.hypot(this.dist,p.y)
  // Render the world a second time only at low altitude near reflective water.
  const near=range([0,248,393,535][q]||1,[0,116,227,359][q],dist)
  let reflected=q>0?near*range(177,78,p.y):0
  this.stats.occluded=this.waterTest.test(camera,reflected>.001&&this.dist>56)
  if(this.stats.occluded)reflected=0
  stream.reflection=null
  if(reflected>.001&&reflectedView(camera,this.eye,s.mirrorClip.value)){
    this.frustum.setFromProjectionMatrix(s.mirrorClip.value)
    stream.reflection=this.frustum
  }else reflected=0
  s.mirrorState.value.set(reflected,q>0?range(167,76,dist):0.)
  this.env.setBridge(p);this.env.keel.sample(sim)
  this.stats.mirror=reflected>.001
  this.stats.transmission=s.mirrorState.value.y>.001
  this.stats.distance=Math.round(this.dist)
  stream.capture=this.district.prepare(camera,q,sim.agl)
  this.light.targetsBytes=this.fixedBytes+this.district.bytes+this.env.keel.bytes+(this.light.shadeBytes||0)
  this.stats.probe=this.district.amount
  this.stats.targetsMiB=Math.round(this.light.targetsBytes/10485.76)/100
 }
 render(camera){
  const r=this.renderer,scene=this.scene,q=this.grade
  const saved=r.autoClear,mask=camera.layers.mask
  // Count all geometry, shadows, the mirror and post passes for this frame.
  r.info.autoReset=false;r.info.reset()
  r.autoClear=true
  try{
   this.env.keel.render(r,q)
   const shore=this.light.shared.wetMap
   shore.value=null
   this.rear.render(r,scene)
   if(this.stats.mirror){
    r.setRenderTarget(this.mirror)
    r.render(scene,this.eye)
    shore.value=this.mirror.texture
   }
   this.stats.reflectionCalls=r.info.render.calls
   r.setRenderTarget(this.main)
   camera.layers.enable(4)
   r.render(scene,camera)
   this.stats.worldCalls=r.info.render.calls-this.stats.reflectionCalls
   this.district.capture(r,scene)
   this.stats.probeCalls=r.info.render.calls-this.stats.worldCalls-this.stats.reflectionCalls
   r.autoClear=false
   if(this.stats.transmission)this.pass(0,this.below)
   r.setRenderTarget(this.main)
   camera.layers.set(1)
   r.render(scene,camera)
   camera.layers.mask=mask
   if(q>1)this.pass(1,this.contact)
   if(this.stats.clouds>.001)this.pass(6,this.skyLayer)
   this.pass(2,this.sun);this.pass(3,this.glow)
   this.meter=1-this.meter
   this.pass(5,this.meters[this.meter])
   this.uniforms.pupil.value=this.meters[this.meter].texture
   this.pass(4,null)
  }finally{
   camera.layers.mask=mask;r.autoClear=saved
   if(r.getRenderTarget())r.setRenderTarget(null)
  }
 }
 dispose(){
  this.waterTest.dispose();this.rear.dispose();this.district.dispose();this.vapor.dispose();this.env.keel.dispose()
  for(const rt of this.targets)rt.dispose()
  for(const mat of this.passes)mat.dispose()
  this.quad.geometry.dispose()
  this.light.targetsBytes=0
 }
}
