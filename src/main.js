import * as T from 'three'
import {Inspector,Regulator,release} from './monitor.js'
import {Soundscape} from './audio.js'
import {nameOfState} from './sim.js'
import {mix,min,max,clamp} from './math.js'
import {setSky,skies} from './conditions.js'
import {Lighting,materials,U} from './light.js'
import {atmosphere,groundVertex,groundFrag} from './landscape.js'
import {Streaming,startSurvey} from './stream.js'
import {Simulation,DT} from './sim.js'
import {Collision} from './collision.js'
import {CameraBoom} from './camera.js'
import {Input} from './input.js'
import {surfaceMat} from './geometry.js'
import {Aircraft} from './aircraft.js'
import {explorer} from './explorer.js'
import {Wing} from './wing.js'
import {Hud} from './hud.js'
import {Districts} from './districts.js'
import {Vegetation} from './vegetation.js'
import {Footprints} from './footprints.js'
import {Penumbra} from './penumbra.js'
import {bakeShade} from './botany.js'
import {Stations} from './stations.js'
import {Tracks} from './tracks.js'
import {Plume} from './plume.js'
import {garage} from './garage.js'
import {Fleet} from './fleet.js'
import {VehicleView} from './rolling-stock.js'
import {Optics} from './optics.js'

const root=document.getElementById('kestrel')
const $=q=>root.querySelector(q)
async function run(){
 const renderer=new T.WebGLRenderer({canvas:$('#view'),logarithmicDepthBuffer:true,antialias:false,alpha:false,premultipliedAlpha:false,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(54,1,1.5,45000)
 const scene=new T.Scene()
 const status=$('#phase'),pending=root.querySelector('#loading')
 const progress=(label,num)=>{
  status.textContent=label+'  '+num+'%'
  pending.style.setProperty('--load',num+'%')
 }
 const survey=r=>progress(r<.65?'Surveying island':r<.73?'Grading roads':r<.82?'Building settlements':'Growing forests',Math.round(r*83))
 const [{world,worker},tex]=await Promise.all([startSurvey(survey),materials()])
 progress('Preparing terrain',84)
 await new Promise(r=>setTimeout(r,0))
 const light=new Lighting(renderer,scene,world,tex)
 const contact=new Footprints(light.shared)
 const ao=bakeShade(world)
 light.shared.occlusion=U(ao)
 const shade=new Penumbra(light,world)
 const env=atmosphere(scene,light)
 const mat=light.shader(groundVertex,groundFrag,{side:T.DoubleSide})
 const stream=new Streaming(scene,mat,world,worker)
 progress('Preparing routes',88)
 const collision=new Collision(world)
 const sim=new Simulation(collision),fleet=new Fleet(sim)
 const boom=new CameraBoom(camera,collision)
 const objectMat=surfaceMat(light),exterior=surfaceMat(light,true)
 const woods=new Vegetation(scene,light,world,stream,contact)
 const depots=new Stations(scene,exterior,fleet.facilities)
 const districts=new Districts(scene,world,stream,exterior)
 progress('Preparing flight',95)
 const plane=new Aircraft(scene,objectMat)
 const vehicleView=new VehicleView(scene,light,fleet,objectMat)
 const actor=await explorer(scene,objectMat,collision,light)
 const wing=new Wing(scene,objectMat,actor)
 const plume=new Plume(scene,light),tracks=new Tracks(scene,light)
 const effects=new Optics(renderer,scene,env,light,world)
 let previous=0,total=0,animation,redraw=true,visible=true,lost=false,stopped=false
 const sound=new Soundscape(world)
 const muteKey='pubg-replication.muted'
 if(!__EMBED__){
  try{sound.muted=localStorage.getItem(muteKey)==='1'}catch{}
 }
 sim.event=ev=>{sound.event(ev,sim,collision);if(nameOfState[ev])$('#status').textContent=nameOfState[ev]}
 const api={
  resume:()=>{previous=0;total=0;redraw=true},
  pause:()=>{sound.quiet();redraw=true},
  gesture:()=>sound.start(),
  mute:()=>{
   api.notice(sound.mute()?'Sound off':'Sound on')
   if(!__EMBED__){
    try{localStorage.setItem(muteKey,sound.muted?'1':'0')}catch{}
   }
   saveSettings()
  }
 }
 const input=new Input(root,sim,boom,api)
 const hud=new Hud(root,sim,input,api,world,stream.chunks)
 fleet.changed=()=>{
  input.clear();boom.reset();api.resume()
  $('#status').textContent=(nameOfState[sim.state]||sim.state)+(sim.vehicle?'  '+sim.vehicle.spec.name:'')
 }
 fleet.notice=message=>api.notice(message)
 await hud.map.atlas.ready
 progress('Starting engines',99)
 const quality=new Regulator(q=>{light.setQuality(q);resize()})
 api.quality=()=>{quality.cycle();api.notice(quality.mode());saveSettings()}
 api.mode=()=>quality.mode()
 api.skyName=()=>skies[light.sky].name
 function applySky(index){
  setSky(light,index);effects.district.reset();shade.invalidate()
  sound.wet=index===2
  fleet.night=index===3
  const v=sim.vehicle
  if(v&&!v.overrideLights)v.lights=fleet.night&&v.id!=='cycle'
  effects.lastView.set(0,-1000,0);redraw=true
 }
 api.sky=()=>{
  applySky((light.sky+1)%skies.length)
  api.notice(api.skyName());saveSettings()
 }
 const app={plume,tracks,fleet,vehicleView,effects,api,root,world,stream,renderer,scene,sim,camera,boom,light,collision,hud,input,actor,woods,districts,wing,plane,sound,quality}
 const viewer=garage(app)
 const inspect=new Inspector(app)
 api.teleport=p=>{
  input.closeMap();input.clear()
  inspect.travel=inspect.slow=inspect.rotate=false
  p=sim.teleport(p);boom.reset();api.resume()
  api.notice('Arrived  ·  '+(p.place||p.where))
 }
 api.diagnostic=key=>inspect.key(key)
 api.waypoint=saveSettings
 api.muted=()=>sound.muted
 api.debug=on=>{
  collision.track(on);inspect.display=''
  if(!on){inspect.rotate=inspect.travel=inspect.slow=inspect.showShapes=false;light.shared.inspect.value=0}
  redraw=true
 }
 api.reset=()=>{inspect.rotate=inspect.travel=inspect.slow=false;$('#status').textContent=nameOfState.AIRPLANE}
 function saveSettings(){
  if(!__EMBED__||!window.openai?.setWidgetState)return
  const settings={q:quality.auto?-1:quality.level,muted:sound.muted,sky:light.sky,waypoint:sim.waypoint}
  window.openai.setWidgetState({modelContent:null,privateContent:settings})?.catch(()=>{})
 }
 function restoreSettings(state){
  const pref=state?.privateContent
  if(!pref)return
  if(Number.isInteger(pref.q)&&pref.q>=-1&&pref.q<=3)quality.set(pref.q===-1?2:pref.q,pref.q===-1)
  if(Number.isInteger(pref.sky)&&skies[pref.sky]&&pref.sky!==light.sky)applySky(pref.sky)
  sound.muted=pref.muted===true
  const wp=pref.waypoint
  if(wp===null||Array.isArray(wp)&&wp.length===2&&wp.every(n=>Number.isFinite(n)&&Math.abs(n)<=4000))sim.waypoint=wp
 }
 function resize(){
  let w=max(1,root.clientWidth),h=max(1,root.clientHeight)
  renderer.setSize(...quality.resolution(w,h),false);boom.resize(w/h);hud.resize(w,h);redraw=true
 }
 const observer=new ResizeObserver(resize);observer.observe(root);resize()
 let visibility
 const signals={signal:input.abort.signal}
 if(__EMBED__){
  restoreSettings(window.openai?.widgetState)
  window.addEventListener('openai:set_globals',e=>restoreSettings(e.detail?.globals?.widgetState),signals)
  if(window.IntersectionObserver){
   visibility=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting
    if(!visible&&input.focused)input.pause()
    if(!visible)sound.quiet()
    previous=0
   })
   visibility.observe(root)
  }
 }
 renderer.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;input.pause()
  $('#phase').textContent='Graphics interrupted. Restoring scene…';$('#loading').hidden=false
 },signals)
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  lost=false;previous=0;redraw=true;shade.invalidate();effects.waterTest.reset();effects.district.reset();effects.lastView.set(0,-1000,0);renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 },signals)
 function dispose(){
  if(stopped)return
  stopped=true;cancelAnimationFrame(animation);observer.disconnect();visibility?.disconnect()
  input.dispose();viewer.dispose();vehicleView.dispose();sound.dispose();stream.dispose();shade.dispose();effects.dispose();mat.dispose();release(scene,renderer,light)
 }
 window.addEventListener('pagehide',event=>{if(!event.persisted)dispose();else input.pause()},signals)
 const render=t=>{
  if(stopped)return
  animation=requestAnimationFrame(render)
  if(document.hidden||lost||!visible){previous=0;return}
  const slow=input.debug&&inspect.slow
  if(slow&&t-previous<88)return
  const delta=previous?t-previous:1000*DT,elapsed=clamp(delta*.001,0,.2)
  if(input.frozen&&!redraw&&delta<46)return
  previous=t
  if(!input.frozen&&!slow&&!input.map)quality.sample(delta)
  const start=performance.now()
  collision.queries=0;collision.duration=0
  if(!input.frozen){
   total+=elapsed
   for(let i=0;total>=DT&&i<12;i++){sim.tick(input.read());total-=DT}
  }
  inspect.update(elapsed)
  inspect.cost=performance.now()-start
  sound.update(sim,input.frozen)
  if(!redraw&&input.frozen){hud.draw(input.debug?inspect.text(t,delta):null,elapsed);return}
  let a=clamp(total/DT)
  let x=mix(sim.oldX,sim.x,a),y=mix(sim.oldY,sim.y,a),z=mix(sim.oldZ,sim.z,a)
  const ramp=plane.update(sim,x,y,z)
  if(ramp){x+=ramp.x;y+=ramp.y;z+=ramp.z}
  vehicleView.buoyancy(sim,x,z)
  boom.update(sim,x,y,z,elapsed)
  actor.update(sim,boom,x,y,z,elapsed)
  wing.update(sim,x,y,z)
  const q=quality.level
  vehicleView.update(sim,camera,x,y,z,q)
  plume.update(sim,x,y,z,q);tracks.update(sim,vehicleView)
  effects.prepare(camera,stream,q,sim,elapsed,plane,vehicleView.cargo)
  effects.rear.prepare(sim,vehicleView,stream,q)
  const streamStart=performance.now()
  stream.update(camera,sim,q,renderer.domElement.height)
  contact.update(sim,stream,world.trees)
  districts.update(sim,camera,q)
  depots.update(camera,q)
  woods.update(sim,camera,q)
  inspect.streamMs=performance.now()-streamStart
  if(redraw||!input.map||hud.amount<1){
   light.update(sim,camera,actor)
   light.fixtures.update(scene,camera.position,plane.group)
   shade.update(sim,q)
   effects.render(camera)
  }
  hud.draw(input.debug?inspect.text(t,delta):null,elapsed)
  if(redraw){$('#loading').hidden=true;root.dataset.ready='true';redraw=false}
 }
 if(!__EMBED__&&location.search.includes('test'))window.ks={...app,inspect,dispose,
  // Manual capture advances the regular render path at an exact frame
  // interval. Normal play and measured benchmarks always use native RAF.
  manual(){
   cancelAnimationFrame(animation)
   return dt=>{render((previous||100)+dt*1000);cancelAnimationFrame(animation)}
  }
 }
 animation=requestAnimationFrame(render)
}
run().catch(err=>{
 const message=String(err.message||err)
 $('#phase').textContent=/context|WebGL|GPU/i.test(message)?
   'This game needs WebGL 2. Enable graphics acceleration and reopen it in a modern browser.':
   'The game could not start. Reopen the standalone edition to try again.'
 $('#loading').setAttribute('role','alert')
 console.error(err)
})
