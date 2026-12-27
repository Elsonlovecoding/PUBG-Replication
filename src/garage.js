import * as T from 'three'
import {groups,roster,types,steering} from './vehicles.js'
import {formatDistance} from './chart.js'
import {clamp,sin,cos,max,min,hypot} from './math.js'

// Reuse the game's WebGL context. A preview costs one small draw on
// selection or drag. The main simulation stays frozen until a choice.
class Turntable{
 constructor(renderer,view,canvas,input){
  this.r=renderer;this.view=view;this.canvas=canvas
  this.ctx=canvas.getContext('2d')
  this.scene=new T.Scene()
  this.eye=new T.PerspectiveCamera(28,1,.027,500)
  this.rt=new T.WebGLRenderTarget(1,1,{samples:4,depthBuffer:true})
  this.floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;
   void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;
   void main(){vec2 corner=max(abs(p)-vec2(.44,.322),0.);
    float l=dot(corner,corner);
    float a=(.46*exp(-10.*l)+.33*exp(-91.*l))*(1.-smoothstep(.81,1.,max(abs(p.x),abs(p.y))));
    gl_FragColor=vec4(.023,.034,.044,a);}`
  }))
  this.floor.rotation.x=-Math.PI/2;this.scene.add(this.floor)
  this.center=new T.Vector3()
  this.lut=Uint8ClampedArray.from({length:256},(_,i)=>{
   const n=i*i/(255*255),x=1.36*n/max(.006,1.-n)
   return Math.pow(clamp((x*(2.51*x+.032))/(x*(2.43*x+.59)+.14)),.465)*255
  })
  const listen=(key,fn)=>canvas.addEventListener(key,fn,{signal:input.abort.signal})
  let last
  listen('pointerdown',e=>{
   last=e;canvas.setPointerCapture(e.pointerId);e.preventDefault()
  })
  listen('pointermove',e=>{
   if(e.pointerId!==last?.pointerId)return
   this.angle-=(e.clientX-last.clientX)*.0112
   this.pitch=clamp(this.pitch+(e.clientY-last.clientY)*.0092,.017,1.37)
   last=e;this.request()
  })
  listen('lostpointercapture',()=>last=null)
  this.resize=new ResizeObserver(()=>this.request());this.resize.observe(canvas)
 }
 show(v){
  this.hide()
  const obj=this.view.create(v,true,false,true)
  const d=v.spec
  this.obj=obj;this.scene.add(obj.group)
  if(obj.hull)for(const child of obj.hull.children)if(child.material?.transparent&&child.children[0])child.rotation.z=1.47
  const box=new T.Box3().setFromObject(obj.group,true)
  box.getCenter(this.center)
  const dim=box.getSize(new T.Vector3())
  this.floor.scale.set(d.length*1.82,d.width*2.206,1)
  this.floor.position.set(this.center.x,box.min.y,this.center.z)
  this.half=dim.y*.5
  this.corner=Math.hypot(dim.x,dim.z)*(d.air?.421:.5)
  this.angle=.942;this.pitch=d.air?.347:.243
  this.canvas.setAttribute('aria-label',d.name+' 3D preview. Drag to rotate.')
  this.request()
 }
 hide(){
  this.obj?.group.removeFromParent()
  this.obj=null;cancelAnimationFrame(this.frame);this.frame=null
 }
 request(){
  if(!this.frame&&this.obj)this.frame=requestAnimationFrame(()=>{
   this.frame=null;if(this.obj)this.render()
  })
 }
 render(){
  const r=this.r,canvas=this.canvas,cam=this.eye
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||r.getContext().isContextLost())return
  const res=min(1.63,990/w,557/h)
  const u=Math.round(res*w),v=Math.round(res*h)
  cam.aspect=u/v
  const tan=Math.tan(cam.fov*Math.PI/360)
  const radius=max(this.corner*1.17/cam.aspect,this.half*.957+this.corner*sin(this.pitch)*.868)
  const dist=(radius/tan+this.corner*.416)
  cam.position.set(cos(this.angle)*cos(this.pitch),sin(this.pitch),-sin(this.angle)*cos(this.pitch)).multiplyScalar(dist).add(this.center)
  cam.lookAt(this.center)
  cam.updateProjectionMatrix()
  if(canvas.width!==u||canvas.height!==v){
   canvas.width=u;canvas.height=v
   this.image=this.ctx.createImageData(u,v)
   this.pixels=new Uint8Array(4*u*v)
  }
  this.rt.setSize(u,v)
  const old=r.getRenderTarget(),color=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),clear=r.autoClear
  const U=this.view.light.shared,lamp=U.bulbCount.value,sun=U.sun.value.clone(),probe=U.probe.value.w
  const sky=U.skyMood.value.clone(),head=U.drivingLight.value.x
  try{
   U.skyMood.value.set(0,0,0);U.drivingLight.value.x=0
   U.sun.value.set(.228,.871,-.596).normalize()
   U.bulbCount.value=0;U.probe.value.w=0
   r.setClearColor(0,0);r.setRenderTarget(this.rt);r.autoClear=true
   r.render(this.scene,cam)
   r.readRenderTargetPixels(this.rt,0,0,u,v,this.pixels)
  }finally{
   r.autoClear=clear;r.setClearColor(color,alpha);r.setRenderTarget(old)
   U.skyMood.value.copy(sky);U.drivingLight.value.x=head
   U.sun.value.copy(sun);U.bulbCount.value=lamp;U.probe.value.w=probe
  }
  // WebGL blends transparent surfaces into a premultiplied buffer. Get
  // straight radiance back before applying the display curve.
  const out=this.image.data,p=this.pixels,lut=this.lut
  for(let k=0;k<out.length;k+=4){
   const a=p[k+3];out[k+3]=a
   if(!a)continue
   const gain=255/a
   for(let j=k;j<k+3;j++)out[j]=lut[min(255,Math.round(p[j]*gain))]
  }
  this.ctx.putImageData(this.image,0,0)
 }
 dispose(){
  this.hide();this.resize.disconnect();this.rt.dispose()
  this.floor.geometry.dispose();this.floor.material.dispose()
 }
}
const choose=(q,pressed)=>q.setAttribute('aria-pressed',String(!!pressed))
export function garage({root,api,input,fleet,sim,renderer,vehicleView,hud}){
 const el=root.querySelector('#fleet'),q=s=>el.querySelector(s)
 const nav=q('nav'),list=q('.choices'),go=q('.drive'),bring=q('.deliver'),close=q('.dismiss')
 const desk=new Turntable(renderer,vehicleView,q('canvas'),input)
 const all=groups.map(value=>roster.filter(v=>v.group===value))
 let group=0,index=0,current,here
 const button=(parent,title,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=title;b.setAttribute('aria-label',title);b.onclick=fn
  parent.append(b);return b
 }
 function reveal(){
  const pos=list.children[index]
  if(!pos||!input.garage)return
  if(pos.offsetTop<list.scrollTop)list.scrollTop=pos.offsetTop
  if(pos.offsetTop+pos.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=pos.offsetTop+pos.offsetHeight-list.clientHeight
 }
 const resize=new ResizeObserver(reveal);resize.observe(list)
 input.abort.signal.addEventListener('abort',()=>resize.disconnect())
 function select(i){
  const opts=all[group]
  index=(i+opts.length)%opts.length
  const d=opts[index],id=d.id
  const resume=sim.vehicle?.id===id
  current=resume?sim.vehicle:fleet.nearest(id,sim,true)||fleet.nearest(id)
  const pos=list.children[index]
  for(const item of list.children)choose(item,item===pos)
  reveal()
  const distance=hypot(current.x-sim.x,current.z-sim.z)
  q('h3').textContent=d.name
  q('.limit').textContent=Math.round(d.speed*3.6)+' km/h'
  q('.station strong').textContent=resume?'In use':fleet.label(current)
  q('.far').textContent=resume?'':formatDistance(distance)
  q('.instructions').textContent=hud.touch?(d.air?'Use the arrows to steer. Hold Rise to climb.':'Use the arrows to steer. Hold Boost for speed.'):steering(d)
  go.textContent=resume?'Resume':d.air?'Pilot now':d.boat?'Launch now':d.bike?'Ride now':'Drive now'
  here=resume?null:fleet.delivery(id)
  bring.hidden=!here
  bring.textContent=d.air?'Fly from here':'Bring here'
  desk.show(current)
 }
 function tab(i,id){
  group=(i+groups.length)%groups.length
  const options=all[group]
  for(let j=0;j<nav.children.length;j++)choose(nav.children[j],j===group)
  list.replaceChildren()
  options.forEach((d,j)=>{
   const b=button(list,d.name,()=>select(j))
   b.dataset.order=String(j+1).padStart(2,'0')
  })
  list.scrollTop=0
  select(max(0,options.findIndex(d=>d.id===id)))
 }
 groups.forEach((group,i)=>button(nav,group,()=>tab(i)).dataset.count=all[i].length)
 api.openFleet=()=>{
  if(input.garage||input.frozen)return
  if(input.map)input.closeMap()
  input.focus();input.clear();input.unlock();input.garage=true;api.pause()
  el.hidden=false;root.querySelector('#helm').inert=true
  const d=sim.vehicle?.spec||current?.spec||types.sedan
  tab(groups.indexOf(d.group),d.id)
  go.focus({preventScroll:true})
 }
 api.closeFleet=(focus=true)=>{
  input.garage=false;el.hidden=true;desk.hide()
  input.clear();input.helm.inert=false
  if(focus)input.helm.focus({preventScroll:true})
  api.resume()
 }
 const board=placement=>{
  const v=current
  api.closeFleet()
  if(v!==sim.vehicle)fleet.take(v,placement)
 }
 go.onclick=()=>board()
 bring.onclick=()=>{if(here)board(here)}
 q('.locate').onclick=()=>{
  api.closeFleet();input.toggleMap()
  const chart=hud.map
  chart.changeZoom(10)
  chart.restoreStreets=chart.atlas.streets;chart.atlas.streets=true
  chart.interest=current;chart.cx=current.x;chart.cz=current.z;chart.limit()
 }
 close.onclick=()=>api.closeFleet()
 el.onclick=e=>{if(e.target===el)api.closeFleet()}
 api.fleetKey=e=>{
  const k=e.code
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(k==='Tab'){
   const items=[...el.querySelectorAll('button')].filter(b=>!b.hidden)
   items[(items.indexOf(document.activeElement)+(e.shiftKey?-1:1)+items.length)%items.length].focus()
  }else if(k==='ArrowLeft'||k==='ArrowRight')tab(group+(k==='ArrowRight'?1:-1))
  else if(k==='ArrowUp'||k==='ArrowDown')select(index+(k==='ArrowDown'?1:-1))
  else if(k==='Escape'||k==='KeyB'){if(!e.repeat)api.closeFleet()}
  else if(k==='Enter'){
   if(e.target!==go&&el.contains(e.target))return
   if(!e.repeat)board()
  }
  else if(k==='Space'&&el.contains(e.target))return
  e.preventDefault()
 }
 return desk
}
