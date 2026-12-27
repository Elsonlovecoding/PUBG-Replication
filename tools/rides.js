// Re-render real game scenes under repeatable lighting and fixed camera poses.
// This tool freezes input integration and exposure settles through normal rendering.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const file=process.env.BUILD||'dist/PUBG Replication.html'
const out=process.env.SET||'rides'
const width=+(process.env.W||1280),height=+(process.env.H||720)
const quality=+(process.env.LEVEL??3),clock=+(process.env.SUN||17.17)
import {roster} from '../src/vehicles.js'
const selected=process.argv.slice(2)
const keys=selected.length?selected:roster.map(d=>d.id)
const view=process.env.LENS||'profile'
const elapsed=+(process.env.SECONDS_IN||0)
const hidden=!!process.env.CLEAN,sky=+(process.env.SKY||0)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const folder='scratch/'+out
mkdirSync(folder,{recursive:true})
const errors=[],warnings=[],frames={}
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,2700));console.error(errors.at(-1))}else if(m.type()==='warning')warnings.push(m.text().slice(0,380))})
 const dest=pathToFileURL(file);dest.search='?test'
 const start=Date.now()
 await p.goto(dest.href,{timeout:120000})
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:150000})
 console.log('Ready',Date.now()-start,'ms')
 await p.evaluate(q=>{
  ks.quality.set(q[0]);for(let i=0;i<q[1];i++)ks.api.sky()
  window.integrate=ks.sim.tick.bind(ks.sim)
  ks.sim.tick=()=>{}
 },[quality,sky])
 for(let key of keys){
   await p.evaluate(([key,view,elapsed,hidden,clock])=>{
    const {fleet:f,sim:s,inspect,world,boom,input}=ks
    input.restart();input.debug=false;input.focused=true;input.clean=hidden
    const [id,camera]=key.split('-')
    view=camera||view
    const v=f.nearest(id,s,true)
    if(['flight','bank','aero','deck','right'].includes(view)&&v.spec.air)f.take(v,{x:-816,y:644,z:1597,yaw:-.41,pitch:.027,roll:view==='deck'?0:.18,airborne:true,swimming:false})
    else if(['hover','surf','lift'].includes(view)&&v.spec.rotor)f.take(v,{x:-317,y:view==='surf'?1.6:3.1,z:1124,yaw:3.591,pitch:0,roll:0,airborne:true,swimming:false})
    else f.take(v)
    s.time=clock-elapsed
    for(let i=0;i<60*elapsed;i++){
     const skid=view==='slide'&&i>60*elapsed-49
     integrate({forward:skid?0:1,sprint:true,brake:skid,right:skid||(view==='arc'||view==='turn')&&i>60*elapsed-95?1:0,lift:v.spec.air?1:0})
     if(view==='slide'||view==='trail'){
      ks.vehicleView.update(s,ks.camera,s.x,s.y,s.z,ks.quality.level)
      ks.tracks.update(s,ks.vehicleView)
     }
     ks.effects.env.keel?.sample(s)
     ks.plume?.update(s,s.x,s.y,s.z,ks.quality.level)
    }
    s.save()
    if(view==='arc'){s.yaw-=.273;s.pitch=-.694;boom.zoom=1.466}
    if(view==='slide'||view==='trail'){s.yaw+=2.48;s.pitch=-.489;boom.zoom=1.327}
    if(view==='profile'){s.yaw-=2.36;s.pitch=-.315;boom.zoom=.855}
    if(view==='gear'){s.yaw+=1.039;s.pitch=.061;boom.zoom=.704}
    if(view==='turn'){s.yaw-=.512;s.pitch=-.281;boom.zoom=.774}
    if(view==='side'){s.yaw+=1.571;s.pitch=-.09;boom.zoom=.719}
    if(['eye','deck','bank','right'].includes(view))s.first=true
    if(view==='right')s.yaw+=.783
    if(view==='bank')v.roll=.496
    if(view==='flight'){s.yaw+=.33;s.pitch=-.25;boom.zoom=1.09}
    if(hidden)ks.hud.noticeTime=0
    if(view==='back'){s.yaw+=.466;s.pitch=-.327}
    if(view==='hover'||view==='surf'){s.yaw+=.791;s.pitch=view==='surf'?-.182:-.496;boom.zoom=1.086}
    if(view==='top'||view==='lift')boom.overhead=true
    if(view==='aero'){s.yaw+=.546;s.pitch=-.367}
   },[key,view,elapsed,hidden,clock])
   await p.evaluate(async()=>{
    const next=()=>new Promise(r=>requestAnimationFrame(r))
    const start=performance.now()
    let stable=0
    for(let i=0;i<125&&stable<4;i++){
      await next()
      if(ks.stream.wait.length+ks.stream.busy+ks.stream.done.length+ks.districts.jobs.length===0&&i>14&&performance.now()-start>420)stable++
      else stable=0
    }
   })
   const snap=await p.screenshot({path:folder+'/'+key+'.png',timeout:90000})
   frames[key]=await p.evaluate(()=>{const {sim:s,stream:m,inspect:d,renderer:r,camera:c}=ks
    return {state:s.state,pos:c.position.toArray(),view:c.quaternion.toArray(),calls:r.info.render.calls,tris:r.info.render.triangles,jobs:m.wait.length+m.busy+m.done.length,bulbs:ks.light.shared.bulbCount?.value||0,assets:d.resources().mb,passes:ks.effects?.stats||null}
   })
   if(process.env.SMALL)await sharp(snap).resize(+process.env.SMALL).jpeg({quality:91}).toFile(folder+'/'+key+'.jpg')
   const f=frames[key];console.log(key,f.state,f.pos.map(x=>x.toFixed(1)).join(','),f.calls,f.tris,f.jobs,f.passes?.mirror)
   if(errors.length)break
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(folder+'/frames.json',JSON.stringify({width,height,quality,clock,sky,errors,warnings,frames},null,2))
 await browser.close()
}
