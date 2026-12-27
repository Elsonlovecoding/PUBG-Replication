import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {groups,roster} from '../src/vehicles.js'
import sharp from 'sharp'

const errors=[],requests=[],checks=[],models=[],layout=[]
const report={checks,models,layout,errors,requests}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const dir='scratch/driveQA'
mkdirSync(dir,{recursive:true})
const check=name=>{checks.push(name);console.log('✓',name)}
const snap=(page,id)=>page.screenshot({path:dir+'/'+id+'.png'})
const pause=(p,n=95)=>p.waitForTimeout(n)
const until=(p,test,arg)=>p.waitForFunction(test,arg,{timeout:15000})
async function launch(phone=false){
 const p=await browser.newPage({viewport:phone?{width:320,height:330}:{width:1136,height:639},isMobile:phone,hasTouch:phone,deviceScaleFactor:1})
 p.setDefaultTimeout(12000)
 await p.context().setOffline(true)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message.slice(0,510))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,615));console.error(errors.at(-1))}})
 await p.goto(pathToFileURL('dist/PUBG Replication.html').href+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:+process.env.START_LIMIT||130000})
 await p.evaluate(q=>ks.quality.set(q),phone?0:3)
 return p
}
async function checkFrame(p,name){
 const shot=await snap(p,name)
 const a=await sharp(shot).resize(270,152).removeAlpha().stats()
 assert.ok(a.channels.every(c=>c.stdev>9),'empty rendering in '+name)
 return a.channels.map(c=>Math.round(c.mean*10)/10)
}
async function inventory(p){
 const key=name=>p.keyboard.press(name)
 const active=()=>p.evaluate(()=>ks.sim.vehicle?.id||null)
 const has=async id=>{await until(p,id=>ks.sim.vehicle?.id===id&&ks.vehicleView.live.get(ks.sim.vehicle)?.active,id)}
 const menu=p.locator('#fleet')
 const select=async d=>{
  await menu.getByRole('button',{name:d.group,exact:true}).click()
  await menu.locator('.choices').getByRole('button',{name:d.name,exact:true}).click()
  assert.equal(await menu.locator('h3').textContent(),d.name)
 }
 const play=async d=>{
  await key('b');await select(d)
  await menu.locator('.drive').click();await has(d.id)
 }
 await key('o')
 assert.ok(await p.evaluate(()=>ks.boom.overhead))
 await key('o');await key('e');await has('transport')
 assert.ok(await p.evaluate(()=>ks.sim.agl>1100&&ks.sim.vehicle.airborne))
 await p.keyboard.down('Space');await p.keyboard.down('d')
 await until(p,()=>ks.sim.vy>2&&ks.sim.vehicle.roll>.1)
 await p.keyboard.up('Space');await p.keyboard.up('d')
 await key('v');await pause(p,340)
 assert.ok(await p.evaluate(()=>ks.sim.first))
 await checkFrame(p,'captain')
 await key('f');await until(p,()=>ks.sim.diving&&!!ks.fleet.outbound)
 await key('f');await until(p,()=>ks.sim.chute)
 await pause(p,435);await checkFrame(p,'escape')
 check('Pilot the outbound aircraft, climb, bank, see through the windscreen, jump and deploy')
 await key('r');await key('y');await key('b')
 const frozen=await p.evaluate(()=>ks.sim.time)
 await key('ArrowRight');await key('ArrowDown')
 assert.equal(await menu.locator('h3').textContent(),roster.find(v=>v.id==='rib').name)
 await pause(p,215)
 assert.equal(frozen,await p.evaluate(()=>ks.sim.time))
 const preview=menu.locator('canvas')
 const before=await preview.evaluate(el=>el.toDataURL().length)
 assert.ok(before>7500,'Preview has real pixels')
 const box=await preview.boundingBox()
 await p.mouse.move(box.x+box.width*.26,box.y+box.height*.5)
 await p.mouse.down();await p.mouse.move(box.x+box.width*.72,box.y+box.height*.33,{steps:6});await p.mouse.up()
 await pause(p,170)
 assert.notEqual(await preview.evaluate(el=>el.toDataURL().length),before)
 await checkFrame(p,'menu')
 await key('Escape');assert.equal(await active(),null)
 await key('b');await key('ArrowLeft');await key('Enter');await has('sedan')
 check('Vehicle browser freezes simulation, draws a rotatable model and supports arrows, Escape and Enter')
 await key('l');assert.ok(await p.evaluate(()=>ks.sim.vehicle.lights))
 await key('l');assert.ok(!await p.evaluate(()=>ks.sim.vehicle.lights))
 await key('e');assert.ok(await p.evaluate(()=>ks.sim.onFoot&&ks.fleet.beside()?.id==='sedan'))
 await key('f');await has('sedan');await key('o')
 assert.ok(await p.evaluate(()=>ks.boom.overhead))
 await key('o');await key('v');await pause(p,486);await checkFrame(p,'mirrors')
 assert.ok(await p.evaluate(()=>ks.sim.first&&ks.sim.vehicle))
 await key('v')
 check('Board by proximity, exit, toggle headlights, overhead and driver camera')
 await key('b');await select(roster.find(d=>d.id==='launch'));await menu.locator('.locate').click()
 await until(p,()=>ks.input.map&&ks.hud.amount===1)
 assert.equal(await active(),'sedan')
 assert.ok(await p.evaluate(()=>ks.hud.map.interest?.id==='launch'&&ks.hud.map.atlas.streets))
 await checkFrame(p,'location')
 await key('Escape')
 await until(p,()=>!ks.input.map)
 await key('m');await until(p,()=>ks.input.map&&ks.hud.amount===1)
 await p.evaluate(()=>{ks.hud.map.select(-317,1052)})
 await until(p,()=>!document.getElementById('destination').hidden)
 await key('Enter')
 await until(p,()=>ks.sim.onFoot&&!ks.sim.vehicle&&!ks.input.map)
 assert.ok(await p.evaluate(()=>Math.hypot(ks.sim.x+317,ks.sim.z-1052)<32))
 await key('b');await select(roster.find(d=>d.id==='buggy'))
 await menu.locator('.deliver').click()
 await has('buggy')
 assert.ok(await p.evaluate(()=>Math.hypot(ks.sim.x+317,ks.sim.z-1052)<98))
 check('Show a boat on the map without boarding, confirm travel out of a car and bring a buggy to the beach')
 await key('r');await key('y')
 for(const d of roster){
  await play(d)
  await p.keyboard.down('w')
  if(d.air)await p.keyboard.down('Space')
  await until(p,()=>ks.sim.vehicle?.speed>.48||ks.sim.vy>1)
  await p.keyboard.up('w')
  if(d.air)await p.keyboard.up('Space')
  await pause(p,86)
  const m=await p.evaluate(()=>{
   const {renderer:r,sim:s,vehicleView:view,actor,camera}=ks
   const v=s.vehicle,obj=view.live.get(v)
   const valid=mesh=>mesh.matrixWorld.elements.every(Number.isFinite)
   const good=Object.values(actor.b).filter(t=>t?.isObject3D).every(valid)
   return {id:v.id,mode:s.state,rendered:obj?.active&&obj.group.children.length>0,
    finite:valid(camera)&&valid(obj.group)&&good&&[s.x,s.y,s.z,v.speed,v.yaw].every(Number.isFinite),contacts:v.boxes.length,
    programs:r.info.programs.length,driverBones:Object.keys(actor.b).length,glError:r.getContext().getError()}
  })
  assert.equal(m.id,d.id);assert.ok(m.finite&&m.rendered&&m.driverBones>8,d.name+' driver')
  assert.equal(m.contacts,0);assert.equal(m.glError,0)
  models.push(m)
  if(['cycle','carrier','truck','ambulance','launch','float','heli'].includes(d.id))await checkFrame(p,d.id)
  await key('v');await pause(p,80)
  assert.ok(await p.evaluate(()=>ks.sim.first&&ks.camera.matrixWorld.elements.every(Number.isFinite)))
  await key('v')
 }
 assert.deepEqual(models.map(d=>d.id),roster.map(d=>d.id))
 check('Select and move every vehicle using the real menu and keys, verify driver skeletons and first person')
 await key('r');await key('y')
 assert.ok(await p.evaluate(()=>ks.sim.cabin&&ks.fleet.units.every(v=>v.boxes.length>0&&!v.used)))
 await p.evaluate(()=>{ks.inspect.place(-476,-48,.04);ks.sim.pitch=-.115})
 const frames=[]
 for(let i=0;i<4;i++){
  if(i)await key('t')
  await pause(p,460)
  assert.equal(await p.evaluate(()=>ks.light.sky),i)
  const color=await checkFrame(p,'light'+i)
  frames.push({name:await p.evaluate(()=>ks.api.skyName()),rgb:color})
  assert.equal(await p.evaluate(()=>ks.renderer.getContext().getError()),0)
 }
 assert.equal(new Set(frames.map(a=>a.rgb.join())).size,4)
 report.lighting=frames
 await key('t');await key('h');await pause(p);await snap(p,'controls')
 await key('h');await key('i')
 assert.ok(await p.evaluate(()=>ks.input.clean));await key('m')
 await until(p,()=>ks.input.map&&ks.hud.amount===1)
 await key('i');await key('m');await key('i')
 assert.equal(await p.evaluate(()=>ks.input.clean),false)
 check('Four distinct lighting conditions, clean viewport, map and street layer shortcuts')
}
async function touch(p){
 const menu=p.locator('#fleet')
 assert.ok(await p.evaluate(()=>ks.hud.touch))
 const session=await p.context().newCDPSession(p)
 const action=(type,points=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 // A tap under the primary action must only open the dialog.
 await p.touchscreen.tap(242,299);await pause(p,240)
 assert.ok(await p.evaluate(()=>ks.input.garage&&ks.sim.cabin),'unexpected teleport during opening tap')
 await action('touchStart',[[82,112]])
 for(let k=1;k<8;k++){await action('touchMove',[[82,112-k*12]]);await pause(p,29)}
 await action('touchEnd');await pause(p,268)
 assert.ok(await p.locator('#fleet .choices').evaluate(el=>el.scrollTop>25),'manual touch scrolling')
 await menu.locator('.dismiss').tap();await pause(p,122)
 await p.touchscreen.tap(79,299)
 await until(p,()=>ks.sim.vehicle?.id==='transport')
 await pause(p,172)
 await checkFrame(p,'phone-air')
 await p.touchscreen.tap(242,299);await pause(p,135)
 assert.ok(await p.evaluate(()=>ks.input.garage&&ks.sim.vehicle?.id==='transport'),'opening tap must not activate a menu control')
 const items=[roster.find(d=>d.id==='sidecar'),roster.find(d=>d.id==='cabin'),roster.find(d=>d.id==='prop')]
 for(const [width,height] of [[320,330],[390,844],[736,356],[932,430],[1040,620]]){
  await p.setViewportSize({width,height})
  await menu.waitFor({state:'visible'})
  for(const [id,group] of groups.entries()){
   await menu.getByRole('button',{name:group,exact:true}).tap()
   await menu.locator('.choices').getByRole('button',{name:items[id].name,exact:true}).tap()
   await pause(p,104)
   const shape=await menu.evaluate(el=>{
    const bounds=sel=>{
     const obj=el.querySelector(sel),r=obj.getBoundingClientRect()
     return [r.x,r.y,r.right,r.bottom,r.width,r.height].map(n=>Math.round(n))
    }
    return {panel:bounds('.garage'),preview:bounds('canvas'),go:bounds('.drive'),locate:bounds('.locate'),dismiss:bounds('.dismiss')}
   })
   layout.push({width,height,group,...shape})
   if(id===0||width===320)await snap(p,'touch-'+width+'-'+group)
   for(const [name,rect] of Object.entries(shape)){
    assert.ok(rect[0]>=-1&&rect[1]>=-1&&rect[2]<=width+1&&rect[3]<=height+1&&rect[4]>20&&rect[5]>17,width+' '+name+': '+rect)
   }
  }
 }
 await p.setViewportSize({width:390,height:844})
 await menu.getByRole('button',{name:'Land',exact:true}).tap()
 await menu.getByRole('button',{name:'Sports coupe',exact:true}).tap()
 await menu.locator('.drive').tap()
 await until(p,()=>ks.sim.vehicle?.id==='coupe')
 await pause(p,220)
 await action('touchStart',[[72,723],[166,813]])
 await until(p,()=>ks.sim.vehicle.speed>1&&ks.input.read().sprint)
 await action('touchEnd');await pause(p,75)
 assert.ok(await p.evaluate(()=>!ks.input.keys.size))
 await p.touchscreen.tap(360,813)
 assert.ok(await p.evaluate(()=>ks.sim.first))
 await p.touchscreen.tap(166,721)
 assert.ok(await p.evaluate(()=>ks.sim.vehicle.lights))
 await checkFrame(p,'touch-road')
 await p.touchscreen.tap(312,765)
 await until(p,()=>ks.sim.onFoot)
 check('Touch pilot, vehicle selection, five viewport sizes, simultaneous throttle/boost, view, lights and exit')
}
try{
 for(const mobile of [false,true]){
  if(process.env.PHONE_ONLY&&!mobile)continue
  const p=await launch(mobile)
  try{
   if(mobile)await touch(p)
   else await inventory(p)
  }catch(e){
   await snap(p,'failed')
   console.log(await p.evaluate(()=>({mode:ks.sim.state,vehicle:ks.sim.vehicle?.id,menu:ks.input.garage,key:document.activeElement?.className,paused:ks.input.paused,sky:ks.light.sky})))
   throw e
  }finally{await p.close()}
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 check('No network, JavaScript, shader or WebGL errors')
 if(!process.env.PHONE_ONLY)writeFileSync('reports/vehicles.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
