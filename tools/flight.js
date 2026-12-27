// Browser timing is observed from requestAnimationFrame. No time acceleration or synthetic ticks.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl','--enable-precise-memory-info']})
const name=process.argv[2]||'flight'
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 const errors=[],network=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',req=>{if(req.url().startsWith('http'))network.push(req.url())})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 const started=performance.now()
 await page.context().setOffline(true)
 await page.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 await page.waitForFunction(()=>document.querySelector('#kestrel').dataset.ready==='true',null,{timeout:+process.env.START_LIMIT||20000})
 const ready=Math.round(performance.now()-started)
 const info=await page.evaluate(()=>{
  const {inspect,sim,stream,quality,renderer,input,districts,collision,effects}=ks
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const output={gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),browser:navigator.userAgent,worker:!!stream.worker}
  window.results={};window.states=[];let prev=0,old='',last=-1
  // Nonblocking hardware time samples belong to the frame where they started,
  // even if the user has changed phase before the driver returns the result.
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  output.timerQuery=!!timer
  window.gpuTimes={};window.invalidated=0
  let frame=0,assets=inspect.resources().mb
  if(timer){
   const pending=[],render=effects.render.bind(effects)
   effects.render=(...args)=>{
    if(frame++%4!==0)return render(...args)
    if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
     window.invalidated+=pending.length
     for(const [q] of pending)gl.deleteQuery(q)
     pending.length=0
    }
    while(pending.length&&gl.getQueryParameter(pending[0][0],gl.QUERY_RESULT_AVAILABLE)){
     const [q,k]=pending.shift(),ns=gl.getQueryParameter(q,gl.QUERY_RESULT)
     if(ns>0)(gpuTimes[k]??=[]).push(ns/1e6)
     gl.deleteQuery(q)
    }
    if(pending.length>=16)return render(...args)
    const query=gl.createQuery()
    pending.push([query,sampleName||sim.state])
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
    try{return render(...args)}finally{gl.endQuery(timer.TIME_ELAPSED_EXT)}
   }
  }
  window.sampleName=null
  const sample=t=>{
   let s=sim.state
   if(old!==s){
    states.push({s,at:+sim.time.toFixed(2),x:+sim.x.toFixed(2),y:+sim.y.toFixed(2),z:+sim.z.toFixed(2),agl:+sim.agl.toFixed(2),vy:+sim.vy.toFixed(2)})
    old=s
   }
   let label=sampleName||s
   const r=renderer.info.render,mem=renderer.info.memory
   if(t-last>750){assets=inspect.resources().mb;last=t}
   if(prev&&t>prev&&label!=='skip'){
    const a=results[label]??=[]
    a.push({dt:t-prev,calls:r.calls,triangles:r.triangles,stream:inspect.streamMs,terrain:stream.time,building:districts.time,physics:inspect.cost,assets,
      tiles:stream.counts.reduce((n,v)=>n+v,0),jobs:stream.wait.length+stream.busy+stream.done.length,
      geometries:mem.geometries,textures:mem.textures,heapMiB:(performance.memory?.usedJSHeapSize||0)/1048576,
      q:quality.mode(),w:renderer.domElement.width,h:renderer.domElement.height})
   }
   prev=t;requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  return output
 })
 console.log('First frame confirmed (ms)',ready,info.gpu)
 await page.waitForTimeout(3500)
 await page.keyboard.press('f')
 await page.waitForFunction(()=>ks.sim.onFoot,null,{timeout:125000})
 await page.waitForTimeout(700)
 await page.keyboard.down('w');await page.keyboard.down('Shift')
 await page.waitForTimeout(6000)
 await page.keyboard.up('Shift');await page.keyboard.up('w')
 const states=await page.evaluate(()=>window.states.slice())
 console.log(states)
 assert.deepEqual(states.map(r=>r.s),['AIRPLANE','EXITING_AIRPLANE','FREEFALL','PARACHUTE_OPENING','PARACHUTING','LANDING','ON_FOOT'])
 for(const [label,x,z,yaw,q] of [['city high',-476,-48,.05,2],['bridge high',1386,1354,0,2],['forest high',-300,-2000,1.36,2],['city low',-476,-48,.05,0],['city medium',-476,-48,.05,1],['city ultra',-476,-48,.05,3]]){
  await page.evaluate(([x,z,y,q])=>{window.sampleName='skip';ks.quality.set(q);ks.inspect.place(x,z,y)},[x,z,yaw,q])
  await page.waitForTimeout(1700)
  await page.keyboard.down('w');await page.keyboard.down('Shift')
  await page.evaluate(label=>window.sampleName=label,label)
  await page.waitForTimeout(4200)
  await page.keyboard.up('Shift');await page.keyboard.up('w')
 }
 const {results,gpuTimes,invalidated}=await page.evaluate(()=>({results,gpuTimes,invalidated}))
 const metrics={}
 for(const [key,frames] of Object.entries(results)){
  const nums=k=>frames.map(f=>f[k]).sort((a,b)=>a-b)
  const avg=k=>+(nums(k).reduce((n,v)=>n+v,0)/frames.length).toFixed(3)
  const p=(k,n=.95)=>+nums(k)[Math.ceil(frames.length*n)-1].toFixed(3)
  const gpu=(gpuTimes[key]||[]).sort((a,b)=>a-b)
  const ms=pr=>gpu.length?+gpu[Math.ceil(gpu.length*pr)-1].toFixed(3):null
  metrics[key]={gpuSamples:gpu.length,gpuMedianMs:ms(.5),gpuP95Ms:ms(.95),frames:frames.length,modes:[...new Set(frames.map(f=>f.q+' '+f.w+'×'+f.h))],meanFps:+(1000/avg('dt')).toFixed(1),meanMs:avg('dt'),medianMs:p('dt',.5),p95Ms:p('dt'),p99Ms:p('dt',.99),maxMs:p('dt',1),
   meanCalls:avg('calls'),meanTris:avg('triangles'),meanTiles:avg('tiles'),meanStreamMs:avg('stream'),p95StreamMs:p('stream'),meanPhysicsMs:avg('physics'),maxPending:p('jobs',1),heapHighMiB:p('heapMiB',1),
   peakEstimatedAssetsMiB:p('assets',1),meanTerrainMs:avg('terrain'),meanBuildingMs:avg('building'),maxStreamMs:p('stream',1),
   peakGeos:p('geometries',1),peakTextures:p('textures',1)}
 }
 const report={info,ready,states,metrics,disjointSamples:invalidated,network,errors}
 writeFileSync('reports/'+name+'.json',JSON.stringify(report,null,2)+'\n')
 console.table(Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,[v.meanFps,v.p95Ms,Math.round(v.meanCalls),Math.round(v.meanTris),v.p95StreamMs,v.gpuMedianMs,v.gpuP95Ms]])))
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
}finally{await browser.close()}
