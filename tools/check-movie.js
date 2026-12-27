// Decode samples from every edit. Nothing is ever played, even silently.
// Chrome stays offline, headless, with process audio muted and the video
// element detached, paused and muted at zero volume.
import {Input,ALL_FORMATS,FilePathSource,EncodedPacketSink} from 'mediabunny'
import {chromium} from 'playwright'
import {writeFileSync,readFileSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const set=process.env.SET||'movie'
const path=process.env.OUTPUT||'dist/Island flight.mp4'
const root='scratch/'+set
const log=JSON.parse(readFileSync(root+'/edits.json','utf8'))
assert.equal(statSync(path).size,log.bytes)
const film=new Input({source:new FilePathSource(path),formats:ALL_FORMATS})
const compressed={packets:[],edits:log.edits.map(e=>e.start)}
const result={width:log.width,height:log.height,fps:log.fps,seconds:log.seconds,frames:log.frames,bytes:log.bytes}
try{
 const video=await film.getPrimaryVideoTrack(),audio=await film.getPrimaryAudioTrack()
 const channels=await audio.getNumberOfChannels()
 const stats=await video.computePacketStats(),sound=await audio.computePacketStats()
 assert.equal(await video.getDisplayWidth(),log.width)
 assert.equal(await video.getDisplayHeight(),log.height)
 assert.equal(await video.getCodec(),'avc')
 assert.equal(stats.packetCount,log.frames)
 assert.equal(await audio.getCodec(),'aac')
 assert.equal(channels,2)
 assert.equal(log.audio.channels,channels)
 assert.ok(log.audio.sideRms>.001)
 assert.equal(await audio.getSampleRate(),48000)
 assert.ok(Math.abs(await video.computeDuration()-log.seconds)<.01)
 // AAC encoders pad the bitstream with complete 1,024-sample access units.
 const padding=Math.round((await audio.computeDuration()-log.seconds)*48000)
 assert.ok(padding>=0&&padding<=4096)
 assert.ok(Math.abs(stats.averagePacketRate-log.fps)<.02)
 assert.ok(sound.packetCount>log.seconds*43)
 assert.ok(log.audio.rms>.002&&log.audio.peak<1)
 result.video={codec:'H.264',...stats}
 result.audio={codec:'AAC',channels,padding,...sound,source:log.audio}
 const config=await audio.getDecoderConfig()
 compressed.config={...config,description:Array.from(config.description)}
 for await(const packet of new EncodedPacketSink(audio).packets()){
  compressed.packets.push([packet.type,Math.round(packet.timestamp*1e6),Buffer.from(packet.data).toString('base64')])
 }
}finally{film.dispose()}

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
const preview=root+'/review.html'
writeFileSync(preview,'<!doctype html><meta charset="utf-8"><title>Frame decoder</title>')
try{
 const p=await browser.newPage()
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(preview).href)
 // WebCodecs returns PCM planes in memory. There is no playback path.
 const decoded=await p.evaluate(async ({packets,config,edits})=>{
  config.description=Uint8Array.from(config.description)
  const levels=edits.map(()=>[0,0,0])
  let error,n=0,peak=0,energy=0,side=0,j=0
  const decoder=new AudioDecoder({
   error:e=>{error=e.message},
   output:frame=>{
    try{
     if(frame.numberOfChannels!==2||frame.sampleRate!==48000){error='Unexpected audio format';return}
     const L=new Float32Array(frame.numberOfFrames),R=new Float32Array(L.length)
     frame.copyTo(L,{planeIndex:0,format:'f32-planar'})
     frame.copyTo(R,{planeIndex:1,format:'f32-planar'})
     for(let i=0;i<L.length;i++,n++){
      if(j+1<edits.length&&n>=edits[j+1]*48000)j++
      const l=L[i],r=R[i]
      peak=Math.max(peak,Math.abs(l),Math.abs(r))
      energy+=l*l+r*r;side+=.25*(l-r)*(l-r)
      levels[j][0]+=l*l;levels[j][1]+=r*r;levels[j][2]++
     }
    }finally{frame.close()}
   }
  })
  decoder.configure(config)
  for(const [type,timestamp,bytes] of packets){
   const data=Uint8Array.from(atob(bytes),x=>x.charCodeAt(0))
   decoder.decode(new EncodedAudioChunk({type,timestamp,data}))
   if(decoder.decodeQueueSize>60)await new Promise(r=>setTimeout(r,2))
   if(error)throw new Error(error)
  }
  await decoder.flush()
  if(error)throw new Error(error)
  decoder.close()
  const rms=(sum,count)=>+Math.sqrt(sum/count).toFixed(6)
  return {samplesPerChannel:n,rms:rms(energy,2*n),sideRms:rms(side,n),peak:+peak.toFixed(6),
   perShot:levels.map(([l,r,k])=>[rms(l,k),rms(r,k)])}
 },compressed)
 assert.ok(decoded.peak<1&&decoded.rms>.001&&decoded.sideRms>.001)
 assert.ok(Math.abs(decoded.samplesPerChannel-log.audio.samples)<=4096)
 assert.ok(decoded.perShot.every(pair=>pair.every(x=>x>.0005)))
 result.audio.decoded=decoded
 console.log('Decoded',decoded.samplesPerChannel,'samples per channel, peak',decoded.peak,'rms',decoded.rms)
 const size=await p.evaluate(async url=>{
  const v=document.createElement('video')
  v.autoplay=false;v.defaultMuted=true;v.muted=true;v.volume=0;v.preload='auto'
  const wait=kind=>new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('Timeout '+kind)),12500)
   v.addEventListener(kind,()=>{clearTimeout(timer);ok()},{once:true})
   v.onerror=()=>{clearTimeout(timer);fail(Error(v.error?.message||kind))}
  })
  const ready=wait('loadeddata');v.src=url
  await ready
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=180;document.body.append(canvas)
  const c=canvas.getContext('2d')
  c.imageSmoothingQuality='high'
  window.sample=async t=>{
   const done=wait('seeked')
   v.currentTime=t
   await done
   if(!v.paused||!v.muted||v.volume!==0)throw new Error('Invalid review audio state')
   c.drawImage(v,0,0,320,180)
   return v.currentTime
  }
  return [v.videoWidth,v.videoHeight]
 },pathToFileURL(path).href)
 assert.deepEqual(size,[log.width,log.height])
 const raw=async img=>sharp(img).resize(320,180).removeAlpha().raw().toBuffer()
 let n=0,worst=0,minimum=Infinity
 const samples={}
 for(const cut of log.edits){
  assert.equal(cut.views.length,3)
  samples[cut.name]=[]
  for(const [i,view] of cut.views.entries()){
   const expected=await raw(root+'/'+cut.name+'-'+i+'.jpg')
   await p.evaluate(t=>window.sample(t),(view.frame+.32)/log.fps)
   const actual=await raw(await p.locator('canvas').screenshot())
   assert.equal(actual.length,expected.length)
   let err=0,mean=0,square=0
   for(let k=0;k<actual.length;k++){
    err+=(actual[k]-expected[k])**2;mean+=actual[k];square+=actual[k]**2
   }
   const rms=Math.sqrt(err/actual.length),sd=Math.sqrt(square/actual.length-(mean/actual.length)**2)
   assert.ok(sd>5.4&&rms<16,cut.name+' #'+i+' deviation '+sd.toFixed(3)+' error '+rms.toFixed(3))
   worst=Math.max(worst,rms);minimum=Math.min(minimum,sd)
   samples[cut.name].push({frame:view.frame,error:+rms.toFixed(2),deviation:+sd.toFixed(2)});n++
  }
 }
 result.checks={frames:n,maxError:+worst.toFixed(2),minDeviation:+minimum.toFixed(2),samples}
 writeFileSync((set==='movie'?'reports':'scratch/'+set)+'/movie.json',JSON.stringify(result,null,2)+'\n')
 console.log('Verified',log.width+'x'+log.height,log.seconds+'s',n,'decoded frames, max RGB error',worst.toFixed(2),'of 255')
}finally{await browser.close()}
