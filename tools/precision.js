// One wall-clock flight using only keyboard and mouse controls. All page
// evaluation reads state. No location, time or gameplay variables are set.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {flyToRoof} from './approach.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
mkdirSync('reports',{recursive:true})
mkdirSync('scratch',{recursive:true})
const errors=[],network=[],states=[],actions={},out={errors,network,states,actions}
const round=n=>+n.toFixed(3)
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,520))})
 await p.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:+process.env.START_LIMIT||18000})
 const shot=n=>p.screenshot({path:'scratch/guide-'+n+'.png'})
 const read=()=>p.evaluate(()=>{
  const {sim:s}=ks
  return {x:s.x,y:s.y,z:s.z,yaw:s.yaw,pitch:s.pitch,agl:s.agl,heading:s.heading,open:s.open,speed:s.speed,turnRate:s.turnRate,grounded:s.grounded,first:s.first,state:s.state,time:s.time}
 })
 const sample=s=>{
  if(s.state!==states.at(-1)?.state){
   states.push({state:s.state,time:round(s.time),position:[s.x,s.y,s.z].map(round)})
   console.log(states.at(-1))
  }
 }
 let held=[]
 const steer=async keys=>{
   for(const key of held)if(!keys.includes(key))await p.keyboard.up(key)
   for(const key of keys)if(!held.includes(key)){
    await p.keyboard.down(key);actions[key]=1+(actions[key]||0)
   }
   held=keys
 }
 const roof=await p.evaluate(()=>{
  const b=ks.world.buildings.find(b=>b.kind==='flats'&&b.floors===5&&b.chartX===541&&b.chartZ===406)
  return {x:b.x,y:b.y+b.fh*b.floors,z:b.z,width:b.w,depth:b.d,floors:b.floors}
 })
 out.roof=roof
 const cursor=()=>p.evaluate(([x,z])=>ks.hud.map.point(x,z),[roof.x,roof.z])
 sample(await read())
 await p.waitForTimeout(1250)
 await p.keyboard.press('m')
 await p.waitForFunction(()=>ks.hud.amount===1)
 for(let i=0;i<5;i++){
  await p.mouse.move(...await cursor())
  await p.mouse.wheel(0,-249)
  await p.waitForTimeout(173)
 }
 await p.mouse.click(...await cursor(),{button:'right'})
 const marker=await p.evaluate(()=>ks.sim.waypoint)
 out.marker=marker
 out.markerErrorM=round(Math.hypot(roof.x-marker[0],roof.z-marker[1]))
 assert.ok(out.markerErrorM<1.5)
 await shot('marked')
 await p.keyboard.press('m')
 await p.waitForFunction(()=>ks.sim.time>=7,null,{timeout:15000})
 await p.keyboard.press('v');await p.waitForTimeout(950);await shot('cabin')
 await p.keyboard.press('v')
 await p.waitForFunction(()=>ks.sim.time>=42.2,null,{timeout:52000})
 await shot('aircraft')
 await p.waitForFunction(()=>ks.sim.time>=44)
 await p.keyboard.press('f')
 const target=[marker[0],roof.y,marker[1]]
 const captured=new Set()
 let lastRead=0,terminal=[]
 const intervals=[],finalIntervals=[]
 const start=performance.now()
 for(;;){
   const s=await read()
   sample(s)
   const height=s.y-roof.y
   if(lastRead){
    intervals.push(s.time-lastRead)
    if(height<=25&&s.state==='PARACHUTING')finalIntervals.push(s.time-lastRead)
   }
   lastRead=s.time
   if(s.state==='ON_FOOT'||s.state==='SWIMMING')break
   const command=flyToRoof({...s,target})
   if(height<25&&s.state==='PARACHUTING'&&(!terminal.length||terminal.at(-1).keys!==command.join('+'))){
     terminal.push({time:round(s.time),height:round(height),speed:round(s.speed),distance:round(Math.hypot(s.x-target[0],s.z-target[2])),keys:command.join('+')})
   }
   await steer(command)
   // Frame capture can stall Playwright while the simulation keeps moving.
   // Leave the last 70 m entirely for steering and measuring the touchdown.
   const label=s.state==='FREEFALL'&&s.agl<880?'dive':s.state==='PARACHUTING'&&height<100&&height>70?'glide':null
   if(label&&!captured.has(label)){captured.add(label);await shot(label)}
   if(performance.now()-start>120000)throw Error('Approach timeout')
   await p.waitForTimeout(height<35?34:83)
 }
 function gaps(a){
  const ordered=a.toSorted((a,b)=>a-b)
  return {count:a.length,median:round(ordered[Math.floor(ordered.length/2)]||0),p95:round(ordered[Math.ceil(ordered.length*.95)-1]||0),max:round(ordered.at(-1)||0)}
 }
 out.pilotUpdateGapsSec={all:gaps(intervals),last25m:gaps(finalIntervals)}
 out.finalCommands=terminal
 await steer([])
 await p.waitForTimeout(410)
 const landed=await read()
 await shot('landed')
 out.landing=[landed.x,landed.y,landed.z].map(round)
 out.metersFromPin=round(Math.hypot(marker[0]-landed.x,marker[1]-landed.z))
 out.metersFromCenter=round(Math.hypot(roof.x-landed.x,roof.z-landed.z))
 console.log('Distance to pin',out.metersFromPin,'m, elevation',landed.y)
 assert.deepEqual(states.map(x=>x.state),['AIRPLANE','EXITING_AIRPLANE','FREEFALL','PARACHUTE_OPENING','PARACHUTING','LANDING','ON_FOOT'])
 assert.ok(landed.grounded&&Math.abs(landed.y-roof.y)<.012&&out.metersFromPin<3)
 await steer(['ArrowUp']);await p.waitForTimeout(942);await steer([])
 await p.keyboard.press('v')
 await p.waitForTimeout(630)
 await shot('roof')
 await steer(['q','d']);await p.waitForTimeout(1140);await steer([])
 await p.waitForTimeout(320)
 const end=await read()
 out.roofWalkM=round(Math.hypot(landed.x-end.x,landed.z-end.z))
 assert.ok(end.grounded&&end.first&&out.roofWalkM>1.5&&Math.abs(roof.y-end.y)<.04)
 await shot('walk')
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 out.passed=true
} catch(e){out.failure=e.stack?.slice(0,900);console.error(e);process.exitCode=1}
finally{await browser.close();writeFileSync('reports/precision.json',JSON.stringify(out,null,2)+'\n')}
