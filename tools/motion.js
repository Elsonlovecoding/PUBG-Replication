// Exercise real-time rendering with controls held and with a fixed camera
// replayed twice. Readback for the replay happens outside the FPS samples.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const errors=[],report={errors,tests:[],stability:[]}
const width=+(process.env.W||1440),height=+(process.env.H||810)
const quality=+(process.env.LEVEL||3),ms=+(process.env.MS||2050)
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.message.slice(0,550)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,920))})
 await p.goto(pathToFileURL('dist/PUBG Replication.html').href+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:120000})
 report.host=await p.evaluate(q=>{
  ks.quality.set(q)
  const r=ks.renderer,gl=r.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return {renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),resolution:[r.domElement.width,r.domElement.height],quality:ks.quality.mode()}
 },quality)
 console.log(report.host)
 const cases=[
  ['day flight',0,null,[]],['sunset overhead',1,'up',[]],['dusk town lights',3,[-465,31,-.236,54],['w']],
  ['wet street',2,[-476,-48,.04],['ArrowRight']],['sunset coast',1,[-317,1060,3.94],['a']],
  ['forest',0,[-300,-2000,1.36],['w']],['launch spray',1,'launch',['Shift','w']],
  ['after rain driver',2,'coupe',['w'],true],['dusk scooter',3,'scooter',['w']],
  ['flying',1,'heli',['w','Space']],['jetski',0,'jetski',['w'],true],['truck',0,'truck',['w']]
 ]
 for(const [label,sky,view,keys,fp] of cases){
  await p.evaluate(([sky,view,fp])=>{
   const {input:i,api,light,sim:s,boom,fleet,inspect}=ks
   i.restart()
   while(light.sky!==sky)api.sky()
   if(view==='up')boom.toggleOverhead(s)
   else if(typeof view==='string')fleet.take(fleet.nearest(view,s,true))
   else if(view){inspect.place(...view);s.pitch=view.length===4?-.463:-.117}
   if(fp)s.first=true
   i.focused=true
  },[sky,view,fp])
  await p.waitForTimeout(690)
  for(const key of keys)await p.keyboard.down(key)
  const sample=await p.evaluate(ms=>new Promise(resolve=>{
   const {renderer:r,effects,inspect,sim:s}=ks
   const start=performance.now(),frames=[]
   const origin=[s.x,s.y,s.z]
   let last=0,tris=0,calls=0
   const frame=t=>{
    if(last){
     frames.push(t-last);tris+=r.info.render.triangles;calls+=r.info.render.calls
    }
    if(t-start<ms||frames.length<19){
     last=t;requestAnimationFrame(frame);return
    }
    const n=frames.length
    frames.sort((a,b)=>a-b)
    const round=t=>Math.round(t*100)/100
    resolve({fps:round(1000*n/frames.reduce((a,b)=>a+b,0)),frames:n,p50:round(frames[n>>1]),
     p95:round(frames[Math.floor(n*.95)]),worst:round(frames[n-1]),over50:frames.filter(n=>n>50.5).length,
     meanTriangles:Math.round(tris/n),meanCalls:Math.round(calls/n),targetsMiB:effects.stats.targetsMiB,
     sceneMiB:round(inspect.resources().mb),travelMetres:round(Math.hypot(s.x-origin[0],s.y-origin[1],s.z-origin[2])),
     state:s.state,glError:r.getContext().getError()})
   }
   requestAnimationFrame(frame)
  }),ms)
  console.log(label,sample.fps,sample.p95,sample.worst,sample.glError)
  assert.equal(sample.glError,0)
  report.tests.push({label,sky,ms,...sample})
  for(const key of keys)await p.keyboard.up(key)
 }
 for(const sky of [2,3]){
  const analysis=await p.evaluate(async sky=>{
   const {input,light,api,sim:s,inspect,renderer:r,boom,stream}=ks
   input.restart();inspect.place(-476,-48,.04);s.first=true;s.pitch=-.235;s.time=17.068
   while(light.sky!==sky)api.sky()
   const saved=s.tick;s.tick=()=>{}
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const canvas=document.createElement('canvas')
   const w=canvas.width=248,h=canvas.height=139
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   for(let j=0;j<91;j++)await next()
   const capture=async angle=>{
    s.yaw=angle;s.save()
    await next()
    ctx.drawImage(r.domElement,0,0,w,h)
    return ctx.getImageData(0,0,w,h).data
   }
   const difference=(a,b)=>{
    let e=0,n=0
    for(let i=0;i<a.length;i+=4){
     e+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);n+=3
    }
    return Math.round(1000*e/n)/1000
   }
   const vals=[],frames=[]
   for(let j=0;j<=34;j++){
    const img=await capture(.04+j*.0036)
    if(j)vals.push(difference(img,frames.at(-1)))
    frames.push(img)
   }
   let maxReplayDelta=0
   for(let j=34;j>=0;j--){
    const img=await capture(.04+j*.0036)
    maxReplayDelta=Math.max(maxReplayDelta,difference(img,frames[j]))
   }
   const sum=vals.reduce((a,b)=>a+b)
   const lum=frames[0].reduce((a,b,i)=>a+(i%4===1?b:0),0)/(w*h)
   s.tick=saved
   return {sky,frames:frames.length,meanChange:sum/vals.length,worstChange:Math.max(...vals),maxReplayDelta,meanGreen:lum}
  },sky)
  console.log('Road pan',sky,analysis)
  report.stability.push(analysis)
  assert.ok(analysis.meanGreen>12&&analysis.meanGreen<248&&analysis.meanChange>.1&&analysis.worstChange<17&&analysis.maxReplayDelta<6)
 }
 assert.deepEqual(errors,[])
 mkdirSync('reports',{recursive:true})
 writeFileSync('reports/'+(process.env.OUT||'motion')+'.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
