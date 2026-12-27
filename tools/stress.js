import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl','--enable-precise-memory-info']})
const errors=[],warnings=[],report={errors,warnings}
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280));if(m.type()==='warning')warnings.push(m.text().slice(0,210))})
 await p.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:+process.env.START_LIMIT||20000})
 const at=async(body)=>p.evaluate('(async()=>{const {sim:s,input:i,inspect:d,world:w,hud:h,quality:q,boom:b,collision:collision,stream:m,renderer:r,actor:a,wing,plane,scene,sound,districts:blocks}=ks;const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));'+body+'})()')
 report.gpu=await at(`const gl=r.getContext()
  const name=gl.getExtension('WEBGL_debug_renderer_info')
  return {name:name&&gl.getParameter(name.UNMASKED_RENDERER_WEBGL),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),samples:gl.getParameter(gl.SAMPLES)}`)
 await at(`q.set(2);d.place(-476,-48);i.focused=true`)
 await p.waitForTimeout(2100)
 const ledger=async()=>at(`
   const resident=m.chunks.filter(o=>o.s>8)
    
   let bad=0
   for(let c of m.chunks){
    const pool=m.pools[c.s],off=pool.stride*c.slot
    if(pool.array[off]!==c.x-125||pool.array[off+2]!==c.z-125)bad++
   }
   return {bad,assetsMiB:d.resources().mb,geo:r.info.memory.geometries,tex:r.info.memory.textures,programs:r.info.programs.length,heap:performance.memory.usedJSHeapSize/1048576,objects:scene.children.length,queue:m.wait.length+m.busy+m.done.length,
      resident:resident.length,levels:[64,32,16,8].map(l=>m.chunks.filter(a=>a.s===l).length),buildingJobs:blocks.jobs.length,installed:m.readies,discarded:m.stale}
 `)
 const signature=async()=>at(`
  const id=Math.floor((-48+4000)/250)*32+Math.floor((-476+4000)/250)
  const c=m.chunks[id],pool=m.pools[c.s],offset=pool.stride*c.slot
  return [c.s,...pool.array.slice(offset,offset+pool.stride)]
 `)
 report.start=await ledger()
 const first=await signature()
 assert.equal(first[0],64)
 await p.screenshot({path:'scratch/stress-before.png'})
 report.traverse=await at(`
  const elapsed=[],work=[],gaps=[],slots=new Int32Array(8192)
  let prev=0,peakWaiting=0,peakJobs=0,peakGraphics=0,peakGeos=0,peakSlots=0,stops=0,allVisible=0,mismatch=0,regressed=0
  const visit=async(x,z,yaw,height)=>{
   d.place(x,z,yaw,height)
   const time=await next()
   if(prev)elapsed.push(time-prev)
   prev=time;work.push(d.streamMs);stops++
   let count=0
   for(let v of m.chunks){
    const pool=m.pools[v.s],offset=pool.stride*v.slot
    if(pool.array[offset]!==v.x-125||pool.array[offset+2]!==v.z-125||!v.collision)mismatch++
    const slot=1024*Math.log2(v.s/8)+v.slot
    if(slots[slot]===stops)mismatch++
    slots[slot]=stops
    if(v.visible)count++
   }
   let drawn=0
   for(const pool of Object.values(m.pools)){
    for(const page of pool.pages)if(page.mesh.visible){
      drawn+=page.geom.drawRange.count/pool.order.length
      // Verify both ends of every submitted tile index sequence, even
      // when a frustum change and a page swap happen in the same frame.
      for(let idx=0;idx<page.last;idx++){
       const start=pool.order.length*idx,v=page.prev[idx],a=page.buffer.array
       if(a[start]!==v*page.n+pool.order[0]||a[start+pool.order.length-1]!==v*page.n+pool.order.at(-1))mismatch++
      }
    }
   }
   if(count!==drawn)gaps.push([stops,count,drawn])
   allVisible+=drawn
   peakWaiting=Math.max(peakWaiting,m.wait.length)
   peakJobs=Math.max(peakJobs,m.busy+m.done.length)
   peakSlots=Math.max(peakSlots,m.chunks.filter(c=>c.s>8).length)
   peakGeos=Math.max(peakGeos,r.info.memory.geometries)
   peakGraphics=Math.max(peakGraphics,scene.children.length)
  }
  for(let direction of [1,-1]){
   for(let j=0;j<=248;j++){
    const v=3999.95*(j/124-1)
    await visit(v,direction*v,(j%83>40?3.14:0)+j*.016,48+88*Math.sin(j*.13)**2)
   }
  }
  const points=[[-476,-48],[7,2879],[1386,1354],[-1972,-1311],[-300,-2000],[-2181,-1844],[1635,-2761],[3150,410],[-476,-48],[-3000,3700]]
  for(let j=0;j<100;j++)await visit(...points[j%points.length],j*1.162,23)
  const stat=a=>{a.sort((a,b)=>a-b);return {mean:a.reduce((n,x)=>n+x,0)/a.length,max:a.at(-1),p95:a[Math.floor(a.length*.95)]}}
  return {stops,work:stat(work),frames:stat(elapsed),allVisible,gaps,mismatch,peakJobs,peakWaiting,peakSlots,peakGeos,peakGraphics}
 `)
 console.log('flight across both diagonals',report.traverse)
 assert.equal(report.traverse.gaps.length,0);assert.equal(report.traverse.mismatch,0)
 assert.ok(report.traverse.peakJobs<28)
 await at('d.place(-476,-48,0)')
 await p.waitForTimeout(2500)
 report.return=await ledger()
 await p.screenshot({path:'scratch/stress-after.png'})
 assert.deepEqual(await signature(),first)
 assert.equal(report.return.queue,0);assert.equal(report.return.bad,0)
 assert.ok(report.return.discarded>0)
 console.log('return',report.return)
 // Exercise high velocity flight and diagnostic switches through the actual bindings.
 await p.keyboard.press('F3');await p.keyboard.press('9')
 await p.keyboard.press('n');await p.keyboard.press('z')
 await p.waitForTimeout(1200)
 await p.keyboard.press('z');await p.keyboard.press('n');await p.keyboard.press('F3')
 await at(`d.place(-500,0,0,514);s.vx=0;s.vz=0;s.vy=-67;i.keys.add('ShiftLeft');i.keys.add('KeyS');s.pitch=-1.14`)
 await p.waitForTimeout(900);await p.screenshot({path:'scratch/stress-drop.png'})
 await p.mouse.move(48,470);await p.mouse.down();await p.mouse.move(1174,484,{steps:4});await p.mouse.up()
 await p.waitForFunction(()=>ks.sim.chute,null,{timeout:14000})
 await p.waitForFunction(()=>ks.sim.open===1)
 await p.screenshot({path:'scratch/stress-glide.png'})
 report.boundary=await at(`return {x:s.x,z:s.z,y:s.y,agl:s.agl,heading:s.yaw,near:m.chunks.filter(v=>Math.hypot(v.x-s.x,v.z-s.z)<180).map(v=>v.s)}`)
 assert.ok(report.boundary.near.length===4&&report.boundary.near.every(n=>n===64))
 await at('i.clear();d.place(-476,-48,0)')
 const cdp=await p.context().newCDPSession(p)
 report.roundTrips=[]
 for(let j=0;j<4;j++){
  await at(`for(const [x,z] of [[-476,-48],[1386,1354],[-300,-2000],[-3300,3000],[-2181,-1844],[3150,410],[-476,-48]]){
    d.place(x,z,0)
    for(let i=0;i<21;i++)await next()
  }`)
  await p.waitForTimeout(1810)
  await cdp.send('HeapProfiler.collectGarbage')
  const state=await ledger()
  report.roundTrips.push(state)
  console.log('round trip',j+1,state.geo,state.tex,Math.round(state.heap),'MiB')
  assert.equal(state.queue,0);assert.equal(state.bad,0)
 }
 const last=report.roundTrips.at(-1),start=report.roundTrips[0]
 assert.ok(last.heap<start.heap+13&&last.tex<=start.tex+1&&last.geo<start.geo+8&&last.programs<=start.programs+1)
 const glLoss=await at('const e=r.getContext().getExtension("WEBGL_lose_context");if(e){e.loseContext();window.testLoss=e;return true}return false')
 if(glLoss){
   await p.waitForFunction(()=>ks.input.paused&&ks.renderer.getContext().isContextLost())
   await p.waitForTimeout(350);await p.evaluate(()=>window.testLoss.restoreContext())
   await p.waitForFunction(()=>!ks.renderer.getContext().isContextLost()&&document.querySelector('#loading').hidden,null,{timeout:14000})
   await p.keyboard.press('Enter')
   await p.waitForTimeout(1000)
   await p.screenshot({path:'scratch/stress-recover.png'})
   report.recovered=await at('return !i.frozen&&r.info.render.calls>4')
   assert.ok(report.recovered)
 }
 assert.deepEqual(errors,[])
 report.passed=true
} catch(e){report.failure=e.stack?.slice(0,1500);console.error(report.failure);process.exitCode=1}
finally{console.log('errors',errors.slice(0,2));writeFileSync('reports/stress.json',JSON.stringify(report,null,2)+'\n');await browser.close()}
