import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
try{
 const p=await browser.newPage({viewport:{width:+process.env.W||1080,height:+process.env.H||640}})
 p.on('pageerror',e=>console.error('error',e))
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,2500))})
 const start=performance.now()
 await p.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 try{
  await p.waitForFunction(()=>document.getElementById('kestrel').dataset.ready==='true',null,{timeout:+process.env.START_LIMIT||45000})
 }catch(error){
  console.error('Loading stage',await p.locator('#phase').textContent({timeout:2000}))
  throw error
 }
 console.log('launch',performance.now()-start)
 const actions={
   plane:'',side:'s.yaw=1.63;s.pitch=-.15',front:'s.yaw=2.95;s.pitch=-.19',cabin:'s.first=true',aft:'s.first=true;s.yaw=3.65;s.pitch=-.31',
   fall:'s.action();run(14);s.pitch=-.74;',dive:'s.action();run(11,{sprint:true,forward:1});s.pitch=-.762;',
   opening:'s.action();run(30.25);',canopy:'s.action();run(39);s.pitch=-.309;',
   high:'s.action();run(38);s.pitch=.43;',landing:'s.action();run(59.35);s.pitch=-.163;',
   foot:'s.action();run(62);s.pitch=-.149;',fp:'s.action();run(62);s.first=true;s.pitch=-.16;',
   run:'s.action();run(62);s.pitch=-.14;input.keys.add("KeyW");input.keys.add("ShiftLeft");',
   face:'s.action();run(62);s.pitch=-.17;s.yaw+=Math.PI;',
   duck:'s.action();run(62);s.pitch=-.19;s.duck()',map:'input.toggleMap()',help:'input.help=true',
   city:'place(-476,-48,.16)',vista:'place(-465,31,-.236,31,-.473);s.first=true',
   bridge:'place(1386,1354,0,0,-.12)',coast:'place(-317,1060,3.94,12,-.263)',
   water:'place(1730,890,1.67,0,-.053)',farm:'place(-860,784,1.53,0,-.135)',forest:'place(-300,-2000,1.36)',
   air:'place(160,2457,1.57,0,-.16)',port:'place(-1972,-1311,.022,15,-.32)'
 }
 let names=process.argv.slice(2)
 if(!names.length)names=Object.keys(actions)
 for(let name of names){
  const act=actions[name]??(name.includes(':')?name.slice(name.indexOf(':')+1):'')
  name=name.split(':')[0]
  await p.evaluate(`(()=>{
   const {sim:s,boom,input,world,collision:c}=ks;
   input.restart();input.debug=false
   const run=(t,keys={})=>{for(let i=0;i<t*60;i++)s.tick(keys)}
   function place(x,z,yaw=0,h=0,pitch=-.12){
    let g=c.landing(x,z)
    Object.assign(s,{x,z,y:g+h,vx:0,vz:0,vy:0,state:'ON_FOOT',face:yaw,yaw,pitch,airtime:10,grounded:true})
    if(h){s.state='PARACHUTING';s.heading=yaw;s.open=1}
    if(!h&&g<.001)s.setSwimming()
    s.measure();s.save()
   }
   ${act}
  })()`)
  await p.waitForTimeout(+process.env.WAIT||840)
  console.log(name,await p.evaluate(()=>{const {sim:s,stream,renderer:r}=ks;return [s.state,[s.x,s.y,s.z].map(Math.round).join(','),r.info.render.calls,r.info.render.triangles,stream.counts.join(','),stream.time,stream.wait.length]}))
  await p.screenshot({path:'scratch/'+name+'.png'})
 }
}finally{await browser.close()}
