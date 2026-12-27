// Track wall-clock presentation gaps and individual frame stages using
// the same offline HTML that a player opens. No canvas readbacks in-loop.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const errors=[],report={errors,runs:[]}
const width=+(process.env.W||1440),height=+(process.env.H||810)
const q=+(process.env.LEVEL??3),length=+(process.env.MS||5300)
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.message.slice(0,512)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,750))})
 const url=pathToFileURL(process.env.BUILD||'dist/PUBG Replication.html')
 url.search='?test'
 await p.goto(url.href)
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:120000})
 report.host=await p.evaluate(q=>{
  ks.quality.set(q)
  const r=ks.renderer,gl=r.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  const samples=window.costs={}
  for(const record of ['sim.tick','stream.update','districts.update','effects.prepare','effects.render','actor.update','vehicleView.update','woods.update','plume.update','tracks.update','hud.draw']){
   const [name,fn]=record.split('.'),o=ks[name],raw=o[fn]
   const key=name==='effects'?fn:name
   o[fn]=function(...a){
    const start=performance.now()
    const res=raw.apply(this,a)
    samples[key]=(samples[key]||0)+performance.now()-start
    return res
   }
  }
  return {renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),resolution:[r.domElement.width,r.domElement.height],quality:ks.quality.mode()}
 },q)
 const requested=process.argv.slice(2)
 const runs=requested.length?requested:['launch','launch','launch','coupe','coupe','coupe','transport','transport','heli','bank']
 for(const id of runs){
  await p.evaluate(id=>{
   const {api,fleet,sim:s,input,light}=ks
   input.restart()
   while(light.sky!==(id==='coupe'?2:id==='bank'?0:1))api.sky()
   if(id==='bank')ks.boom.toggleOverhead(s)
   else if(id==='transport')fleet.pilot()
   else fleet.take(fleet.nearest(id,s,true))
   if(id==='coupe')s.first=true
   input.focused=true
  },id)
  await p.waitForTimeout(813)
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  if(id==='heli')await p.keyboard.down('Space')
  const sample=await p.evaluate(({ms,id})=>new Promise(resolve=>{
   const {sim:s,renderer:r}=ks
   const start=performance.now(),ax=s.x,az=s.z,frames=[]
   let prior
   const tick=t=>{
    const row={dt:t-prior,now:Math.round(t-start),cpu:{...costs},programs:r.info.programs.length}
    if(prior)frames.push(row)
    for(const k of Object.keys(costs))costs[k]=0
    prior=t
    if(t-start<ms||frames.length<18){requestAnimationFrame(tick);return}
    const n=frames.length,round=v=>Math.round(v*100)/100
    const percentile=(a,f)=>round(a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*f))])
    const times=frames.map(f=>f.dt)
    const cpu={}
    for(const key of Object.keys(costs)){
     const arr=frames.map(f=>f.cpu[key]||0)
     cpu[key]=[.5,.95,.99,1].map(f=>percentile(arr,f))
    }
    const outliers=frames.flatMap((row,i)=>{
     if(row.dt<=34)return []
     const trend=frames.slice(Math.max(0,i-2),i+1)
     const cpu=Object.fromEntries(Object.keys(costs).map(k=>[k,round(Math.max(...trend.map(f=>f.cpu[k]||0)))]).filter(a=>a[1]>=1))
     return [{elapsed:row.now,gap:round(row.dt),programs:trend.map(f=>f.programs),cpu}]
    })
    resolve({id,frames:n,ms,travel:round(Math.hypot(s.x-ax,s.z-az)),speed:round(s.speed),
     fps:round(1000*n/times.reduce((a,b)=>a+b,0)),p50:percentile(times,.5),p95:percentile(times,.95),
     p99:percentile(times,.99),max:percentile(times,1),over50:times.filter(v=>v>50.5).length,
     outliers:outliers.slice(0,20),cpu,error:r.getContext().getError()})
   }
   requestAnimationFrame(tick)
  }),{ms:length,id})
  await p.keyboard.up('Shift');await p.keyboard.up('w')
  if(id==='heli')await p.keyboard.up('Space')
  console.log(id,sample.fps,sample.p95,sample.p99,sample.max,sample.travel,sample.over50)
  report.runs.push(sample)
  assert.equal(sample.error,0)
  assert.ok(sample.travel>9)
 }
 assert.deepEqual(errors,[])
 report.passed=true
}finally{
 writeFileSync('reports/'+(process.env.OUT||'endurance')+'.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
