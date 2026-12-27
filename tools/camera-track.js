// Film the same camera and integrated controls a player has in the game.
// Each edit can jump to a different hour or place. There are no rendered
// backdrops, downloaded clips, extra compositing passes or music tracks.
import {Output,BufferTarget,Mp4OutputFormat,CanvasSource,AudioBufferSource} from 'mediabunny'
import {Soundscape} from '../src/audio.js'

const ease=t=>t*t*(3-2*t)
const clamp=t=>Math.max(0,Math.min(t,1))
const clips=[
 ['island',0,4.25,({skip,cam})=>{
   skip(2.4)
   return u=>cam(.828-.543*u,-.319-.217*ease(u),1.027)
 }],
 ['top',0,3.25,({skip,cam,b,s})=>{
   skip(14);b.toggleOverhead(s);b.crane=1
   return u=>{cam(.39-.721*u,-.66,1.087);b.highAngle=-.983-.276*u}
 }],
 ['fields',0,3.5,({skip,cam,b,s})=>{
   skip(20.33);b.toggleOverhead(s);b.crane=1
   return u=>{cam(-.685+.52*u,-.74,.934);b.highAngle=-1.086-.274*ease(u)}
 }],
 ['flightdeck',0,3.25,({skip,steer,s,ride})=>{
   const v=ride('transport',{x:-816,y:644,z:1597,yaw:-.41,airborne:true,pitch:.024,roll:0})
   s.first=true
   steer(t=>({forward:1,right:t>.35&&t<2.22?.747:0,lift:t>2.1?.521:0}))
   return u=>{s.yaw=v.yaw-.16+.21*ease(u);s.pitch=-.239}
 }],
 ['overboard',0,2.75,({s,skip,cam})=>{
   skip(27.5)
   return u=>{if(u>.109&&s.cabin)s.action();cam(-.51+.72*u,-.256-.394*u,.965)}
 }],
 ['dive',0,2.75,({s,skip,cam,steer})=>{
   skip(27.5);s.action();skip(9.5);steer(()=>({forward:1}))
   return u=>cam(.073+.365*u,-.788-.218*u)
 }],
 ['silk',0,3.25,({s,skip,cam,steer})=>{
   skip(27.5);s.action();skip(28)
   steer(()=>({forward:1,right:.391}))
   return u=>cam(.136+.281*u,-.323-.132*u)
 }],
 ['village',3,3.25,({place,s,cam})=>{
   place(-465,31,-.236,42);s.first=true
   return u=>cam(-.404+.346*u,-.584+.117*u)
 }],
 ['driver',2,3,({drive,steer,s,skip})=>{
   const v=drive(-500.289,37.67,.63581);s.first=true
   steer(()=>({forward:1,sprint:true}));skip(1.05)
   return u=>{s.yaw=v.yaw+.075-.12*ease(u);s.pitch=-.176}
 }],
 ['slide',2,2.75,({drive,steer,skip,cam})=>{
   const v=drive(-274.407,-2784.805,1.11383)
   steer(t=>t>3.566?{brake:true,right:1}:{forward:1,sprint:true})
   skip(1.566)
   const y=v.yaw
   return u=>cam(y+2.888-.675*u,-.266-.228*u,1.217)
 }],
 ['beach',1,3.5,({s,place,cam})=>{
   place(-317,1071,4.03);s.first=true;s.time=16
   return u=>cam(3.83+.318*u,-.291+.138*u)
 }],
 ['boat',1,3.5,({ride,skip,steer,cam})=>{
   const v=ride('launch')
   steer(t=>({forward:1,sprint:true,right:t>2.43?.652:0}))
   skip(1.383)
   return u=>cam(v.yaw+.898-.467*u,-.248-.243*u,1.104)
 }],
 ['helm',1,3,({ride,skip,steer,s})=>{
   const v=ride('launch')
   s.first=true
   steer(t=>({forward:1,sprint:true,right:t>2.56?.468:0}))
   skip(1.95)
   return u=>{s.yaw=v.yaw-.123+.234*ease(u);s.pitch=-.182}
 }],
 ['wake',0,3.25,({ride,skip,steer,cam})=>{
   const v=ride('jetski')
   steer(t=>({forward:1,sprint:true,right:t>2.627?.692:0}))
   skip(1.4)
   const a=v.yaw
   return u=>cam(a+.253+.75*u,-.655-.453*u,1.632)
 }],
 ['rotor',1,3.25,({ride,skip,steer,s,cam})=>{
   const v=ride('heli',{x:-317,y:2.162,z:1124,yaw:3.591,airborne:true})
   v.speed=0;s.vx=s.vz=s.speed=0
   steer(t=>({lift:t>1.969?.447:0,forward:t>2?1:0}))
   return u=>cam(v.yaw+.792-.69*u,-.623+.424*ease(u),1.052)
 }],
 ['takeoff',3,3.5,({ride,skip,steer,cam})=>{
   const v=ride('transport')
   steer(()=>({forward:1,lift:1,sprint:true}));skip(4.95)
   const angle=v.yaw
   return u=>cam(angle+1.33-.862*ease(u),.024-.22*u,.804)
 }],
 ['seaplane',0,3.25,({ride,steer,cam})=>{
   const v=ride('float',{x:-816,y:216,z:1597,yaw:-.41,airborne:true})
   steer(t=>({right:t>.51&&t<2.12?.836:0,lift:.236,forward:1}))
   return u=>cam(v.yaw-1.+.713*u,-.355+.145*u)
 }],
 ['sun',1,4.75,({skip,cam})=>{
   skip(22.75)
   return u=>cam(3.736+.734*u,-.399+.139*u,.957)
 }]
]

window.film=async({fps,bitrate,pick})=>{
 const app=window.ks
 const {sim:s,renderer,boom:b,quality,input,inspect,fleet,light,api,stream,districts}=app
 const canvas=renderer.domElement,clock=app.manual()
 const tick=s.tick.bind(s);s.tick=()=>{}
 quality.set(3)
 const out=new Output({target:new BufferTarget(),format:new Mp4OutputFormat({fastStart:'in-memory'})})
 const video=new CanvasSource(canvas,{codec:'avc',bitrate,latencyMode:'quality',keyFrameInterval:2})
 out.addVideoTrack(video,{frameRate:fps})
 const track=new AudioBufferSource({codec:'aac',bitrate:192000})
 out.addAudioTrack(track)
 await out.start()
 let play=0
 const selected=clips.filter(c=>!pick.length||pick.includes(c[0]))
 const sampleRate=48000,total=selected.reduce((i,c)=>i+Math.round(fps*c[2]),0)
 if(!total)throw new Error('Empty film')
 const mix=new OfflineAudioContext(2,Math.round(sampleRate*total/fps),sampleRate)
 const sound=new Soundscape(app.world)
 sound.connect(mix)
 const report={fps,width:canvas.width,height:canvas.height,frames:total,edits:[]}
 const event=s.event.bind(s)
 let capture=false
 s.event=ev=>{event(ev);if(capture)sound.event(ev,s,s.collision)}
 const next=()=>new Promise(resolve=>setTimeout(resolve,0))
 for(const [id,sky,seconds,setup] of selected){
  capture=false
  const frames=Math.round(fps*seconds)
  input.restart();input.focused=true;input.clean=true
  while(light.sky!==sky)api.sky()
  sound.wet=sky===2
  app.hud.noticeTime=0
  let controls=()=>({}),position=0
  function simTick(){tick(controls(position/60));position++}
  const ctx={s,b,
   drive:(x,z,yaw)=>{
    inspect.place(x,z,yaw)
    const pose=fleet.delivery('coupe')
    if(!pose||!fleet.take(fleet.nearest('coupe',s,true),pose))throw new Error('Road unavailable')
    return s.vehicle
   },
   skip:seconds=>{for(let i=0;i<Math.round(60*seconds);i++)simTick()},
   ride:(kind,pose)=>{
    const v=fleet.nearest(kind,s,true)
    if(!fleet.take(v,pose))throw new Error('Could not board '+kind)
    return v
   },
   place:(...args)=>inspect.place(...args),
   steer:fn=>controls=fn,
   cam:(yaw,pitch,zoom=1)=>{s.yaw=yaw;s.pitch=pitch;b.zoom=zoom;s.lastLook=s.time}
  }
  const update=setup(ctx)
  update(0);s.save()
  // Prime the real tile streamer, post exposure and any planar reflections
  // before recording. Asynchronous jobs have to return to the main thread.
  for(let i=0,ready=0;i<140&&ready<4;i++){
   clock(1/30);await next()
   const busy=stream.wait.length+stream.busy+stream.done.length+districts.jobs.length
   ready=!busy&&i>=25?ready+1:0
  }
  const edit={name:id,start:play/fps,frames,sky,views:[]}
  report.edits.push(edit)
  capture=true
  let prev=0
  for(let i=0;i<frames;i++){
   sound.now=play/fps
   const count=Math.round(60*i/fps)
   while(prev<count){simTick();prev++}
   update(i/(frames-1))
   s.save();sound.update(s,false)
   clock(1/fps)
   const encoded=video.add(play/fps,1/fps,{keyFrame:i===0})
   const mark=[0,Math.floor(frames*.5),frames-1].indexOf(i)
   if(mark>=0){
    const state={frame:play,mode:s.state,model:s.vehicle?.id||null,x:s.x,y:s.y,z:s.z,kph:3.6*s.speed,agl:s.agl}
    edit.views.push(state)
    const gl=renderer.getContext()
    if(gl.getError()||gl.isContextLost())throw new Error('GL error during '+id)
    const preview=document.createElement('canvas');preview.width=640;preview.height=360
    preview.getContext('2d').drawImage(canvas,0,0,640,360)
    await window.sendFrame(id+'-'+mark,preview.toDataURL('image/jpeg',.931).split(',')[1])
   }
   await encoded
   play++
   if((i&3)===3)await next()
  }
  console.log('Edit',id,play,'of',total,edit.views.map(v=>Math.round(v.kph)).join('-'))
 }
 // Render the actual engine's procedural audio at matching timestamps.
 const samples=await mix.startRendering()
 const channels=[samples.getChannelData(0),samples.getChannelData(1)]
 let peak=0,energy=0,side=0
 for(let i=0;i<samples.length;i++){
  const fade=clamp(i/9600)*clamp((samples.length-i)/21300)
  for(const audio of channels){
   audio[i]*=fade
   peak=Math.max(peak,Math.abs(audio[i]));energy+=audio[i]*audio[i]
  }
  side+=((channels[0][i]-channels[1][i])*.5)**2
 }
 if(!Number.isFinite(peak)||peak<.003||side<.000001)throw new Error('Invalid stereo audio')
 // Normalize the pair together to preserve direction through camera cuts.
 const gain=Math.min(1.757,.89/peak)
 for(const audio of channels)for(let i=0;i<audio.length;i++)audio[i]*=gain
 report.audio={rms:gain*Math.sqrt(energy/(samples.length*2)),sideRms:gain*Math.sqrt(side/samples.length),peak:peak*gain,rate:sampleRate,samples:samples.length,channels:channels.length}
 await track.add(samples)
 await out.finalize()
 const file=out.target.buffer
 const transfer=new FileReader(),block=1024*1024*2
 for(let offset=0;offset<file.byteLength;offset+=block){
   const bytes=file.slice(offset,offset+block)
   const text=await new Promise((resolve,reject)=>{
    transfer.onload=()=>resolve(transfer.result.split(',')[1])
    transfer.onerror=()=>reject(transfer.error)
    transfer.readAsDataURL(new Blob([bytes]))
   })
   await window.sendMovie(text)
 }
 return {...report,bytes:file.byteLength,seconds:play/fps}
}
