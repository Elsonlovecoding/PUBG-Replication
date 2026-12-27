// Exercise the packaged game without its ?test entry point. Redirect the
// constructor to an offline bus before the page loads, and step that bus
// between keyboard events. There is no connection to an audio device.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const result={errors:[],requests:[],context:'OfflineAudioContext',liveOutput:false}
try{
 const p=await browser.newPage({viewport:{width:1120,height:630}})
 await p.context().setOffline(true)
 p.on('request',r=>{if(/^https?:/.test(r.url()))result.requests.push(r.url().slice(0,60))})
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,190))})
 await p.addInitScript(()=>{
  window.meter={contexts:0,attempts:[],audio:null}
  const m=window.meter
  // Production can request the default sink. Log the request but give the
  // game only an offline buffer, with the test in control of its clock.
  class Monitor extends OfflineAudioContext{
   constructor(options={}){
    super(1,7*48000,48000)
    m.contexts++
    m.audio=this
    m.initial=options?.sinkId?.type||'default'
   }
   get sinkId(){return {type:'none'}}
   async setSinkId(name){m.attempts.push(name===''?'default':String(name))}
   async resume(){} // Only advance using the test's explicit clock below.
   async close(){}
  }
  for(const key of ['AudioContext','webkitAudioContext'])Object.defineProperty(window,key,{value:Monitor})
 })
 await p.goto(pathToFileURL('dist/PUBG Replication.html').href)
 await p.waitForSelector('#kestrel[data-ready=true]',{timeout:120000})
 await p.waitForTimeout(250)
 result.before=await p.evaluate(()=>[window.meter.contexts,!!window.ks])
 assert.deepEqual(result.before,[0,false])
 const render=async()=>p.evaluate(async()=>{
  for(let i=0;i<7;i++)await new Promise(requestAnimationFrame)
 })
 const key=async key=>{await p.keyboard.press(key);await render()}
 await key('v')
 const start=await p.evaluate(()=>{
  const m=window.meter,c=m.audio
  // Half-second waypoints let the game schedule its next volume update
  // even when event delivery falls between simulation frames.
  if(!c)return m.contexts
  m.blocks=Array.from({length:13},(_,i)=>c.suspend((i+1)*.5))
  m.finish=c.startRendering()
  return m.contexts
 })
 assert.equal(start,1)
 const blocks=['cockpit','keyboardMute','unmuteDuringPause','heldOnPause','resume','help','leaveHelp']
 const keys=[['u'],['Escape','u'],[],['Escape'],['h'],['h']]
 for(let block=0;block<13;block++){
  await p.evaluate(i=>window.meter.blocks[i],block)
  if(block%2===1)for(const k of keys[(block-1)/2])await key(k)
  await render()
  await p.evaluate(()=>OfflineAudioContext.prototype.resume.call(window.meter.audio))
 }
 const read=await p.evaluate(async blocks=>{
  const m=window.meter
  const data=(await m.finish).getChannelData(0)
  function level(t){
   const sub=data.subarray(Math.round(t*48000),Math.round((t+.1)*48000))
   return +Math.sqrt(sub.reduce((s,y)=>s+y*y,0)/sub.length).toFixed(8)
  }
  return {contexts:m.contexts,initial:m.initial,attempts:m.attempts,
   rms:Object.fromEntries(blocks.map((key,i)=>[key,level(i+.88)])),earlyUnmute:level(2.002)}
 },blocks)
 Object.assign(result,read)
 console.log(result)
 assert.equal(result.contexts,1)
 assert.equal(result.initial,'none')
 assert.deepEqual(result.attempts,['default'])
 for(const key of ['cockpit','resume','leaveHelp'])assert.ok(result.rms[key]>.01,key)
 for(const key of ['keyboardMute','unmuteDuringPause','heldOnPause','help'])assert.ok(result.rms[key]<.00012,key)
 assert.ok(result.earlyUnmute<.00012)
 assert.deepEqual(result.errors,[])
 assert.deepEqual(result.requests,[])
 result.passed=true
 writeFileSync('reports/gestures.json',JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}
