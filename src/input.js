import {clamp} from './math.js'
export class Input{
 constructor(root,sim,boom,api){
  this.sim=sim;this.boom=boom;this.api=api;this.root=root
  this.abort=new AbortController()
  this.helm=root.querySelector('#helm')
  this.held=new Map()
  this.keys=new Set();this.sensitivity=.0028
  this.paused=false;this.confirm=false;this.debug=false;this.map=false;this.help=false;this.hints=true
  this.focused=false;this.allowLock=!__EMBED__&&!!root.requestPointerLock
  const on=(target,type,fn,opts={})=>target.addEventListener(type,fn,{signal:this.abort.signal,...opts})
  // A compatibility click can be retargeted after a tap opens a
  // dialog under the finger. Require a fresh press on its own button
  // before selecting a vehicle or confirming a teleport. Native
  // keyboard and accessibility activations have a zero click count.
  for(const modal of root.querySelectorAll('[role="dialog"]')){
   let press=null
   on(modal,'pointerdown',e=>{press=e.target.closest('button')||e.target},{capture:true})
   on(modal,'pointercancel',()=>{press=null},{capture:true})
   on(modal,'click',e=>{
    if(e.detail>0&&press!==(e.target.closest('button')||e.target)){
     e.preventDefault();e.stopImmediatePropagation()
    }
    press=null
   },{capture:true})
  }
  on(this.helm,'click',e=>{
   if(e.detail===0){
    this.focus()
    if(this.paused)this.resume()
    else if(!this.frozen&&!this.map)this.sim.action()
   }
  })
  on(window,'keydown',e=>this.key(e))
  on(window,'keyup',e=>this.keys.delete(e.code))
  on(root,'pointerdown',e=>this.down(e))
  on(root,'pointermove',e=>this.move(e))
  on(root,'lostpointercapture',e=>{if(e.pointerId===this.id){this.drag=false;this.pinch=null}
   else if(this.pinch?.id===e.pointerId)this.pinch=null})
  on(root,'pointerup',e=>this.up(e));on(root,'pointercancel',e=>this.up(e))
  on(root,'contextmenu',e=>e.preventDefault())
  on(root,'wheel',e=>{
   if(e.target.closest?.('#fleet'))return
   if(e.target.closest?.('#destination')){e.preventDefault();return}
   if(__EMBED__&&!this.focused&&!this.map)return
   e.preventDefault()
   if(this.frozen||this.help)return
   if(this.map)this.api.mapZoom?.(e)
   else this.boom.zoom=clamp(this.boom.zoom*Math.exp(e.deltaY*.0016),.55,1.87)
  },{passive:false})
  on(document,'pointerlockchange',()=>{
    const was=this.locked
    this.locked=document.pointerLockElement===root
    if(was&&!this.locked&&!this.garage&&!this.map&&!this.help&&!this.confirm&&!this.paused&&!this.userUnlock)this.pause()
    if(!this.locked)this.userUnlock=false
  })
  on(document,'pointerlockerror',()=>{this.allowLock=false})
  on(window,'blur',()=>this.pause())
  on(document,'visibilitychange',()=>{if(document.hidden)this.pause()})
 }
 get frozen(){return this.paused||this.confirm||this.help||!!this.garage}
 focus(){this.focused=true;this.api.gesture?.()}
 key(e){
  const key=e.code
  if(this.garage){this.api.fleetKey?.(e);return}
  if(!this.frozen&&e.target.closest?.('#destination')&&(key==='Enter'||key==='Space'))return
  if(e.ctrlKey||e.metaKey||!['KeyE','KeyW','KeyA','KeyS','KeyD','KeyC','KeyV','KeyO','KeyF','KeyH','KeyI','KeyM','KeyR','KeyQ','KeyX','KeyP','KeyG','KeyB','KeyN','KeyL','KeyT','KeyZ','ControlLeft','ShiftLeft','ShiftRight','AltLeft','AltRight','Space','Enter','Escape','F3','Backspace','Delete','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyY','KeyU','Digit0','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','BracketLeft','BracketRight','Equal','Minus','KeyJ'].includes(key))return
  e.preventDefault();if(e.repeat)return
  // Muting as the first gesture should never wake the audio device.
  if(key==='KeyU'){this.focused=true;this.api.mute?.();return}
  this.focus()
  if(key==='F3'){this.debug=!this.debug;this.api.debug?.(this.debug);return}
  if(this.confirm){
   if(['KeyY','Enter'].includes(key)){this.restart();return}
   if(['Escape','KeyN','KeyR'].includes(key)){this.confirm=false;this.api.resume?.()}
   return
  }
  if(key==='KeyR'){this.askRestart();return}
  if(key==='Escape'){
   if(this.help)this.toggleHelp()
   else if(this.paused)this.resume()
   else if(this.map){if(!this.api.cancelTrip?.())this.toggleMap()}
   else this.pause()
   return
  }
  if(key==='KeyH'){this.toggleHelp();return}
  if(this.map&&!this.frozen&&['Enter','KeyY','KeyP','KeyN','Backspace','KeyT'].includes(key)){this.api.mapKey(key);return}
  if(!this.help&&!this.paused&&this.debug&&this.api.diagnostic?.(key))return
  if(key==='KeyT'&&!this.map){this.api.sky?.();return}
  if(key==='KeyI'&&!this.map&&!this.frozen){
   this.clean=!this.clean;this.api.notice?.(this.clean?'Press I to restore controls':'Controls on');return
  }
  if(key==='KeyG'){this.api.quality?.();return}
  if(key==='BracketLeft'||key==='BracketRight'){this.sensitivity=clamp(this.sensitivity*(key==='BracketLeft'?.87:1.149),.00048,.014);this.api.notice?.('Look sensitivity  '+Math.round(this.sensitivity*100000/2.8)+'%');return}
  if(key==='KeyX'){this.fullscreen();return}
  if(this.frozen){if(key==='Enter'||key==='Space')this.resume();return}
  if(key==='KeyM'){this.toggleMap();return}
  if(key==='KeyB'&&!this.api.hasDestination?.()){this.api.openFleet?.();return}
  if(key==='KeyV'){this.sim.first=!this.sim.first;return}
  if(this.map){this.api.mapKey?.(key);return}
  if(key==='KeyL'&&this.sim.vehicle){
   const v=this.sim.vehicle;v.lights=!v.lights;v.overrideLights=true
   this.api.notice(v.lights?'Lights on':'Lights off')
   return
  }
  if(key==='KeyE'){this.sim.fleet?.interact(true);return}
  if(key==='KeyO'){this.boom.toggleOverhead(this.sim);return}
  if(key==='KeyF')this.sim.action()
  if(key==='Space')this.sim.jump()
  if(key==='KeyC')this.sim.duck()
  this.keys.add(key)
 }
 fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen?.()
  else if(document.fullscreenEnabled)this.root.requestFullscreen().catch(()=>{})
  else this.api.notice?.('Fullscreen unavailable in this view')
 }
 read(){
  if(this.frozen||this.map)return {}
  const a=k=>+this.keys.has(k)
  if(a('ArrowLeft')||a('ArrowRight')||a('ArrowUp')||a('ArrowDown'))this.boom.look(this.sim,(a('ArrowRight')-a('ArrowLeft'))*.027,(a('ArrowUp')-a('ArrowDown'))*.018)
  return {brake:!this.sim.vehicle?.spec.air&&a('Space'),lift:a('Space')-(a('KeyC')||a('ControlLeft')),forward:a('KeyW')-a('KeyS'),right:a('KeyD')-a('KeyA'),sprint:a('ShiftLeft')||a('ShiftRight'),alt:a('AltLeft')||a('AltRight'),walk:a('KeyQ')}
 }
 askRestart(){this.confirm=true;this.clear();this.unlock();this.api.pause?.()}
 toggleHelp(){
  this.help=!this.help;this.clear()
  if(this.help){this.closeMap();this.paused=false;this.unlock();this.api.pause?.()}
  else this.api.resume?.()
 }
 closeMap(){
  this.map=false;this.root.classList.remove('map');this.api.closeMap?.()
 }
 toggleMap(){
  this.clear()
  if(this.map){this.closeMap();return}
  this.map=true;this.root.classList.add('map');this.unlock();this.api.openMap?.()
 }
 hold(e,key){
  this.held.get(e.pointerId)?.()
  this.keys.add(key)
  const end=ev=>{
   if(ev&&e.pointerId!==ev.pointerId)return
   window.removeEventListener('pointerup',end)
   window.removeEventListener('pointercancel',end)
   this.held.delete(e.pointerId)
   this.keys.delete(key)
  }
  this.held.set(e.pointerId,end)
  const opts={signal:this.abort.signal}
  window.addEventListener('pointerup',end,opts)
  window.addEventListener('pointercancel',end,opts)
 }
 clear(){
  for(const release of this.held.values())release()
  this.keys.clear();this.drag=false;this.pinch=null
 }
 unlock(){if(document.pointerLockElement===this.root){this.userUnlock=true;document.exitPointerLock()}}
 pause(){
  if(this.garage)this.api.closeFleet?.(false)
  this.clear();this.help=false;this.paused=true;this.focused=false;this.unlock();this.api.pause?.()
 }
 resume(){this.clear();this.help=false;this.paused=false;this.focus();this.api.resume?.()}
 restart(){
  this.closeMap();this.confirm=this.paused=this.help=this.clean=false;this.clear()
  this.sim.fleet?.restore();this.sim.reset();this.boom.reset();this.api.reset?.();this.api.resume?.()
 }
 down(e){
  if(e.target.closest?.('#destination,#fleet')||this.garage)return
  e.preventDefault()
  // Give keyboard focus to a real native control, including inside a sandboxed frame.
  if(document.activeElement!==this.helm)this.helm.focus({preventScroll:true})
  this.focus()
  if(this.map&&this.drag&&e.pointerType==='touch'&&e.pointerId!==this.id&&!this.frozen){
   if(!this.pinch){
    this.pinch={id:e.pointerId,x:e.clientX,y:e.clientY}
    this.api.mapPinch(1,this.lastX,this.lastY,0,0)
    try{this.root.setPointerCapture(e.pointerId)}catch{}
   }
   return
  }
  if(this.api.tap?.(e))return
  if(this.confirm)return
  if(this.paused){this.resume();return}
  if(this.help)return
  if(!this.map&&e.button!==0)return
  if(this.drag)return
  this.moved=0;this.drag=true;this.id=e.pointerId;this.lastX=e.clientX;this.lastY=e.clientY
  try{this.root.setPointerCapture(e.pointerId)}catch{}
  if(this.map){this.api.mapDown?.(e);return}
  this.moved=0
 }
 up(e){
  if(this.pinch&&(e.pointerId===this.pinch.id||e.pointerId===this.id)){
   if(e.pointerId===this.id)this.drag=false
   this.pinch=null
   return
  }
  if(e.pointerId!==this.id)return
  if(e.type==='pointercancel'){this.drag=false;return}
  if(this.drag&&this.map)this.api.mapUp?.(e)
  if(this.drag&&this.moved<4&&this.allowLock&&!this.locked&&!this.frozen&&!this.map&&e.pointerType==='mouse'){
   try{const p=this.root.requestPointerLock();p?.catch(()=>{this.allowLock=false})}catch{this.allowLock=false}
  }
  this.drag=false
 }
 move(e){
  const pinch=this.pinch
  if(this.map&&pinch&&this.drag&&!this.frozen&&(e.pointerId===this.id||e.pointerId===pinch.id)){
   const dist=()=>Math.max(5,Math.hypot(this.lastX-pinch.x,this.lastY-pinch.y))
   const x=(this.lastX+pinch.x)/2,y=(this.lastY+pinch.y)/2,old=dist()
   if(e.pointerId===this.id){this.lastX=e.clientX;this.lastY=e.clientY}
   else {pinch.x=e.clientX;pinch.y=e.clientY}
   this.api.mapPinch(dist()/old,x,y,(this.lastX+pinch.x)/2-x,(this.lastY+pinch.y)/2-y)
   return
  }
  if(this.frozen||(!this.locked&&(!this.drag||this.id!==e.pointerId)))return
  let dx=this.locked?e.movementX:e.clientX-this.lastX,dy=this.locked?e.movementY:e.clientY-this.lastY
  this.lastX=e.clientX;this.lastY=e.clientY;this.moved+=Math.abs(dx)+Math.abs(dy)
  if(this.map){this.api.mapPan?.(dx,dy);return}
  this.boom.look(this.sim,dx*this.sensitivity,-dy*this.sensitivity)
 }
 dispose(){this.clear();this.abort.abort();this.unlock()}
}
