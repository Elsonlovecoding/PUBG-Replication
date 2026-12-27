import {clamp,range,hypot,pixel,sin,cos,min,max,PI} from './math.js'
const db=(param,n,t,time=.062)=>param.setTargetAtTime(n,t,time)
// Estimate the bearing and extent of open water from the simulation's own
// elevation grid. Sample in world space so looking left or right moves the
// shore smoothly around the listener without changing its source strength.
export function surfField(grid,x,z,yaw){
 let dx=0,dz=0,weight=0
 for(let i=0;i<12;i++){
  const u=cos(i*PI/6),v=sin(i*PI/6)
  let gain=0
  for(const reach of [14,36,72]){
   const h=grid[pixel(x+u*reach,z+v*reach)]
   gain=max(gain,range(.28,-.81,h)*(1-reach*.009))
  }
  dx+=gain*u;dz+=gain*v;weight+=gain
 }
 const pan=.66*(dx*cos(yaw)+dz*sin(yaw))/max(weight,1)
 return {pan,level:range(0,4.2,weight)}
}
// One small bank of reusable filtered noise and harmonic engine layers. No recordings.
export class Soundscape{
 constructor(world){
  this.world=world;this.muted=false;this.failed=false;this.loops=[]
 }
 start(){
  if(this.failed||this.muted)return
  try{
   if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
   let C=window.AudioContext||window.webkitAudioContext
   if(!C)return
   // A cold output device can stall a frame. Set up a silent graph on
   // the first gesture, then let the browser attach its normal output asynchronously.
   // Automated QA never attaches to speakers. The normal game opts into
   // audio only on a user gesture and still supports its mute control.
   const test=new URLSearchParams(location.search).has('test')
   const defer=test||!this.immediate&&window.isSecureContext&&typeof C.prototype.setSinkId==='function'
   let c
   try{c=new C({latencyHint:'interactive',sampleRate:48000,...(defer?{sinkId:{type:'none'}}:{})})}
   catch{c=new C()}
   this.ctx=c
   if(!test&&defer&&c.sinkId?.type==='none'){
    c.setSinkId('').catch(()=>{
     if(this.ctx!==c||this.disposed)return
     this.stopGraph();this.immediate=true
     if(!this.muted)this.start()
    })
   }
   this.connect(c,!test)
  }catch{this.failed=true;this.ctx?.close().catch(()=>{});this.ctx=null}
 }
 // The same voice bank can also be scheduled into an offline context.
 connect(c,output=true){
   this.ctx=c
   const limiter=c.createDynamicsCompressor()
   limiter.threshold.value=-16;limiter.knee.value=16;limiter.ratio.value=7
   if(output)limiter.connect(c.destination)
   this.master=c.createGain();this.master.gain.value=this.muted||this.frozen?0:.35;this.master.connect(limiter)
   // Mid/side noise retains the wind and sea when summed to mono.
   const wave=this.bank=c.createBuffer(2,c.sampleRate*4,c.sampleRate)
   const left=wave.getChannelData(0),right=wave.getChannelData(1)
   for(let i=0;i<left.length;i++){
    const mid=(Math.random()-.5)*1.463,side=(Math.random()-.5)*.692
    left[i]=mid+side;right[i]=mid-side
   }
   const channel=(type,f,q=1,directional=false)=>{
    const g=c.createGain();g.gain.value=0
    const stereo=directional&&c.createStereoPanner?.()
    if(stereo)g.connect(stereo).connect(this.master)
    else g.connect(this.master)
    const src=type==='noise'?c.createBufferSource():c.createOscillator()
    let freq
    if(type==='noise'){
     src.buffer=wave;src.loop=true
     const filter=c.createBiquadFilter();filter.type='bandpass'
     filter.frequency.value=f;filter.Q.value=q
     src.connect(filter).connect(g);freq=filter.frequency
     src.start(0,Math.random()*3.9)
    }else{
     src.type=type;src.frequency.value=f;src.connect(g);freq=src.frequency
     src.start()
    }
    this.loops.push(src)
    return {gain:g.gain,freq,pan:stereo?.pan}
   }
   this.wind=channel('noise',600,.52,true)
   this.rush=channel('noise',174,.78)
   this.fabric=channel('noise',2550,.9)
   this.ocean=channel('noise',821,.9,true)
   this.leaves=channel('noise',4200,.61)
   this.prop=channel('triangle',69)
   this.hum=channel('sine',45)
   this.harmonic=channel('sine',135)
   this.vibration=channel('noise',86,1.65)
   this.detail=channel('noise',771,.916,true)
   this.tread=channel('noise',1971,1.6)
   this.mechanical=channel('triangle',119,1,true)
   // Blade pass modulation runs at audio rate, independent of the frame
   // rate. The tone and noise vary together as a blade passes the cabin.
   const modulation=c.createOscillator()
   this.loops.push(modulation)
   this.beat=modulation.frequency
   this.beat.value=20.23
   this.pulse=c.createGain()
   this.pulse.gain.value=0
   modulation.connect(this.pulse).connect(this.detail.gain);modulation.start()
   this.next=0
 }
 burst(freq,duration,amp,end=freq,tone=false,offset=0,pan=0){
  const c=this.ctx
  if(!c||this.muted||c.state!=='running'&&this.now==null)return
  const t=(this.now??c.currentTime)+offset
  let src=tone?c.createOscillator():c.createBufferSource(),f,g=c.createGain()
  if(!tone){
   src.buffer=this.bank
   let filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=.91
   src.connect(filter).connect(g);f=filter.frequency
  }else{src.type='sine';src.connect(g);f=src.frequency}
  f.setValueAtTime(freq,t);f.exponentialRampToValueAtTime(end,t+duration)
  if(pan&&c.createStereoPanner){
   const p=c.createStereoPanner();p.pan.value=pan;g.connect(p).connect(this.master)
  }else g.connect(this.master)
  g.gain.setValueAtTime(.0001,t)
  g.gain.exponentialRampToValueAtTime(amp,t+min(.023,duration*.22))
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  if(tone)src.start(t);else src.start(t,Math.random()*(3.89-duration))
  src.stop(t+duration+.01)
 }
 event(ev,sim,collision){
  if(!this.ctx||this.failed||this.muted)return
  // Alternate impacts with the same stride phase that animates the feet.
  const pan=ev==='STEP'||ev==='STROKE'?((Math.floor(sim.gait/PI)&1)?1:-1)*cos(sim.face-sim.yaw)*(sim.first?.285:.123):0
  const noise=(f,d,a,e,t,o)=>this.burst(f,d,a,e,t,o,pan)
  if(ev==='BOARD'){
   noise(178,.21,.58,72);noise(655,.16,.31,231,false,.046)
   if(sim.vehicle.id!=='cycle')noise(51,.61,.156,108,true,.155)
  }else if(ev==='DISEMBARK'){
   noise(462,.18,.391,232);noise(156,.22,.58,75,false,.097)
  }else if(ev==='BUMPER'){
   noise(262,.417,.782,53);noise(987,.157,.243,322);noise(109,.234,.164,51,true)
  }else if(ev==='PARACHUTE_OPENING'){
   noise(1800,.83,.87,350)
   noise(485,1.19,1.55,82,false,.48)
   noise(142,.52,.28,48,true,.83)
   noise(2650,.48,.38,1731,false,1.24)
  }else if(ev==='LANDING'||ev==='STEP_DOWN'){
   noise(330,.31,.91,97);noise(121,.214,.195,48,true);noise(1156,.28,.21,680,false,.092)
  }else if(ev==='SWIMMING'||ev==='STROKE'){
   noise(714,ev==='STROKE'?.43:1.21,.81,1908)
   noise(296,.46,.716,224)
  }else if(ev==='STEP'||ev==='JUMP'){
   const type=collision.groundType(sim.x,sim.y,sim.z)
   let base={asphalt:565,grass:2453,dirt:1214,concrete:427}[type],a=clamp(sim.pace*.084,.16,.47)
   noise(base*(.8+Math.random()*.27),.203,a,base*.54)
   noise(201,.125,a*.99,87)
   if(type==='concrete'||type==='asphalt')noise(139,.109,a*.134,65,true)
  }
 }
 update(s,frozen){
  // Re-enabling the sound preference in a paused menu must not reopen
  // the master bus, even between two scheduled parameter updates.
  this.frozen=frozen
  if(!this.ctx||this.failed)return
  let t=this.now??this.ctx.currentTime
  if(t<this.next)return
  this.next=t+.049
  db(this.master.gain,this.muted||frozen?0:.32,t)
  if(frozen||this.muted)return
  const plane=s.cabin?1:s.onFoot?0:1-range(0,5.2,s.airtime)
  const flutter=.73+.18*sin(t*4.31)+.1*sin(t*31)
  const v=s.vehicle,d=v?.spec,rpm=v?.rpm||0,engine=!!v&&v.id!=='cycle'
  const diesel=d?.length>6||v?.id==='tractor'
  const rate=v?.shaft??rpm
  const revs=d?.rotor?40.46:d?.air?41+rpm*49:d?.boat?21+rpm*79:d?.bike?34+rate*119:diesel?21+rate*31:26+rate*69
  const enclosed=!!v&&s.first&&!d.open&&!d.boat
  const wind=s.cabin?.037:clamp(hypot(s.vy,s.speed)/64,0,1)*(enclosed?.29:1)
  db(this.wind.gain,.023+.54*wind,t)
  db(this.wind.freq,435+wind*1090+124*sin(t*1.5),t)
  db(this.rush.gain,.077+wind*.75,t)
  const power=engine?(.389+rate*.647)*(enclosed?.693:1):0
  const load=s.forward>.1?.9:.46
  db(this.mechanical.gain,power*(diesel?.056:.031)*load+plane*.021,t)
  db(this.mechanical.freq,engine?revs*(d?.air?2.03:diesel?2.485:3.996):91.11,t)
  db(this.detail.gain,d?.rotor?.542:plane*.282+power*(d?.air?.233:.181)*load,t)
  db(this.detail.freq,d?.rotor?193:d?.air||plane?893:revs*7.635,t)
  db(this.pulse.gain,d?.rotor?.507:plane*.143,t)
  db(this.beat,d?.rotor?20.229:65.21,t)
  db(this.prop.gain,plane*(.106+.024*sin(t*9.14))+power*.103,t)
  db(this.hum.gain,plane*(.222+flutter*.034)+power*.207,t)
  db(this.vibration.gain,plane*(s.first?1.03:.74)+power*(d?.air?.71:.48),t)
  db(this.harmonic.gain,plane*(.031+flutter*.016)+power*.038,t)
  db(this.prop.freq,engine?revs*1.516:71+.22*sin(t*5),t)
  db(this.hum.freq,engine?revs:45,t)
  db(this.harmonic.freq,engine?revs*3.014:135,t)
  db(this.vibration.freq,engine?revs*1.831:86,t)
  const rough=v?.track==='dirt'||v?.track==='grass'
  const skid=v&&!v.airborne&&!v.swimming?range(.2,7,s.speed)*((rough?.269:.115)+(v.braking?.185:0)):0
  const road=v&&!d.air&&!v.swimming&&range(1,24,s.speed)
  db(this.tread.gain,road?(enclosed?.51:1)*road*(rough?.081:this.wet?.269:.113):0,t)
  db(this.tread.freq,rough?1167:this.wet?2987:1733,t)
  db(this.fabric.gain,s.chute?.094*flutter:skid*flutter,t)
  db(this.fabric.freq,skid?(rough?909:1260):2550,t)
  let k=pixel(s.x,s.z)
  const shore=s.y<13?surfField(this.world.grid,s.x,s.z,s.yaw):null
  const sea=range(13,1,s.y)*(s.swimMode?.79:1)*(shore?.level||0)
  if(this.ocean.pan){
   const side=sin(s.face-s.yaw)
   const drift=(cos(s.yaw)*s.vx+sin(s.yaw)*s.vz)/max(8,s.speed)
   db(this.ocean.pan,shore?.pan||0,t,.126)
   db(this.wind.pan,clamp(drift,-1,1)*.315,t,.118)
   db(this.detail.pan,side*(d?.boat?-.28:.335),t,.084)
   db(this.mechanical.pan,side*(d?.boat?-.177:.227),t,.084)
  }
  const surge=clamp(.51+.312*sin(t*1.247)+.279*sin(t*1.864))
  db(this.ocean.gain,sea*(.072+.273*surge)+(v?.swimming?.45*rpm:0),t)
  db(this.ocean.freq,573+533*surge,t)
  db(this.leaves.gain,range(51,4,s.agl)*this.world.masks[k*4+1]/255*.081*flutter,t)
 }
 quiet(){this.frozen=true;if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.035)}
 mute(){
  this.muted=!this.muted
  if(!this.muted)this.start()
  if(this.ctx)this.master.gain.setTargetAtTime(this.muted||this.frozen?0:.32,this.ctx.currentTime,.025)
  return this.muted
 }
 stopGraph(){
  if(!this.ctx)return
  for(let src of this.loops)src.stop()
  this.loops.length=0;this.ctx.close().catch(()=>{})
  this.ctx=null;this.master=this.bank=null
 }
 dispose(){this.disposed=true;this.stopGraph()}
}
