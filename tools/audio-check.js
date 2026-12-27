// Measure the game's signal in an OfflineAudioContext. There is no
// speaker, audible stream, or media element in this harness.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {roster} from '../src/vehicles.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:920,height:540}})
 await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 await p.goto(pathToFileURL('dist/PUBG Replication.html').href+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:120000})
 const data=await p.evaluate(async ids=>{
  const {world,sound,sim:s,input,collision,fleet,inspect}=window.ks
  window.ks.manual()
  if(sound.ctx)throw new Error('Unexpected live audio')
  const rate=48000
  const report={rate,source:'OfflineAudioContext',errors:[],segments:{},levels:{}}
  function graph(seconds){
   const c=new OfflineAudioContext(2,seconds*rate,rate)
   const g=new sound.constructor(world)
   g.connect(c)
   return g
  }
  function measure(pcm,start,stop){
   const samples=pcm.subarray(Math.round(start*rate),Math.round(stop*rate))
   let peak=0,sum=0
   for(const a of samples){
    if(!Number.isFinite(a))throw Error('Nonfinite signal')
    peak=Math.max(peak,Math.abs(a));sum+=a*a
   }
   const rms=Math.sqrt(sum/samples.length)
   return {rms:+rms.toFixed(7),peak:+peak.toFixed(5),dBFS:rms>1e-8?+(20*Math.log10(rms)).toFixed(1):null}
  }
  input.restart()
  const phases=['flight','wind','fabric','steps','swim',...ids]
  const bank=graph(phases.length*2)
  let play=0
  s.event=ev=>bank.event(ev,s,collision)
  for(const id of phases){
   input.restart()
   bank.now=play/60
   let control={}
   if(ids.includes(id)){
    const v=fleet.nearest(id,s,true)
    if(!fleet.take(v))throw Error(id+' unavailable')
    control={forward:1,sprint:true,lift:v.spec.air?1:0}
   }else if(id==='wind'||id==='fabric'){
    s.event=()=>{}
    s.action()
    for(let k=0;k<720;k++)s.tick({})
    s.event=ev=>bank.event(ev,s,collision)
    if(id==='fabric')s.action()
   }else if(id==='steps'){
    inspect.place(-476,-48,0)
    control={forward:1}
   }else if(id==='swim'){
    inspect.place(-317,1190,3.15)
    control={forward:1}
   }
   for(let k=0;k<120;k++){
    bank.now=play++/60
    s.tick(control)
    bank.update(s,false)
   }
   report.segments[id]={state:s.state}
  }
  const rendered=await bank.ctx.startRendering()
  const pcm=rendered.getChannelData(0),right=rendered.getChannelData(1)
  const side=new Float32Array(pcm.length)
  for(let i=0;i<side.length;i++)side[i]=(pcm[i]-right[i])*.5
  report.channels=rendered.numberOfChannels
  for(const [i,id] of phases.entries()){
   const a=2*i+.7,b=2*i+1.96
   Object.assign(report.segments[id],measure(pcm,a,b),{right:measure(right,a,b),side:measure(side,a,b).rms})
  }
  // Keep the position fixed on the southern shore and turn the camera
  // through 180 degrees. Check the resulting waveforms in both ears.
  input.restart();s.event=()=>{}
  inspect.place(-317,1071,Math.PI/2)
  const coast=graph(4)
  coast.now=0;s.yaw=Math.PI/2;coast.update(s,false)
  coast.now=2;s.yaw=-Math.PI/2;coast.update(s,false)
  const shore=await coast.ctx.startRendering()
  report.shore={x:s.x,z:s.z}
  for(const [i,side] of ['left','right'].entries()){
   const a=shore.getChannelData(i)
   report.shore[side]={east:measure(a,.9,1.95).rms,west:measure(a,2.9,3.95).rms}
  }
  // Toggle the actual master gain at exact instants without scheduling
  // any transitions over the mute interval.
  input.restart();s.event=()=>{}
  const g=graph(5),c=g.ctx
  g.now=0;g.update(s,false)
  const first=c.suspend(1)
  const second=c.suspend(2)
  const third=c.suspend(3)
  const fourth=c.suspend(4)
  const done=c.startRendering()
  await first
  if(!g.mute())throw Error('mute')
  await c.resume()
  await second
  if(g.mute())throw Error('unmute')
  // Unmute resumes the existing suspended offline context.
  await third
  g.now=c.currentTime;g.update(s,true)
  await c.resume()
  await fourth
  g.now=c.currentTime;g.update(s,false)
  await c.resume()
  const bus=await done,mix=bus.getChannelData(0)
  for(const [i,id] of ['on','muted','unmuted','paused','resumed'].entries())
   report.levels[id]={...measure(mix,i+.79,i+.99),rightRms:measure(bus.getChannelData(1),i+.79,i+.99).rms}
  if(sound.ctx)throw Error('A real-time context was created')
  report.liveOutput=false
  return report
 },roster.map(d=>d.id))
 console.log('Offline output',data.levels)
 assert.deepEqual(errors,[])
 assert.equal(data.liveOutput,false)
 assert.equal(data.channels,2)
 console.log('Camera turn',data.shore)
 const {left,right}=data.shore
 assert.ok(right.east>left.east*1.23&&left.west>right.west*1.23,'Shore direction')
 for(const [name,L] of Object.entries(data.segments)){
  assert.ok(L.right.rms>.00035&&L.right.peak<1&&L.side>.0001,name+' right RMS '+L.right.rms+' peak '+L.right.peak+' side '+L.side)
  assert.ok(L.rms>.00035&&L.peak<1,name+' RMS '+L.rms+' peak '+L.peak)
 }
 assert.equal(data.segments.swim.state,'SWIMMING')
 assert.equal(data.segments.steps.state,'ON_FOOT')
 const {on,muted,unmuted,paused,resumed}=data.levels
 assert.ok(on.rms>.012&&unmuted.rms>.012&&resumed.rms>.012)
 assert.ok(muted.rms<.000002&&paused.rms<.000002)
 assert.ok(muted.rightRms<.000002&&paused.rightRms<.000002&&resumed.rightRms>.012)
 writeFileSync('reports/audio.json',JSON.stringify(data,null,2)+'\n')
 console.log('All',Object.keys(data.segments).length,'in-game audio samples passed. No output device used.')
}finally{await browser.close()}
