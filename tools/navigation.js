// Verify the public map workflow through actual browser events. Read positions
// through the local query solely to measure registration and travel errors.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const report={tests:[],trips:[],errors:[],network:[],passed:false}
const ok=msg=>{report.tests.push(msg);console.log('✓',msg)}
const pixel=x=>(x-503)*1000/127
const here=(p,x,z)=>Math.hypot(p.x-x,p.z-z)
const check=(v,msg)=>assert.ok(v,msg)
mkdirSync('reports',{recursive:true});mkdirSync('scratch',{recursive:true})
async function open(touch,width,height){
 const p=await chrome.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,480))})
 p.on('request',r=>{if(r.url().startsWith('http'))report.network.push(r.url())})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 await p.waitForFunction(()=>window.ks?.root?.dataset.ready==='true')
 const key=k=>p.keyboard.press(k)
 const tap=touch?(...pt)=>p.touchscreen.tap(...pt):(...pt)=>p.mouse.click(...pt)
 const click=label=>p.getByRole('button',{name:label,exact:true}).click({timeout:2200})
 const map=on=>p.waitForFunction(on?()=>ks.input.map&&ks.hud.amount===1:()=>!ks.input.map&&ks.hud.amount===0,null,{timeout:2500})
 const card=on=>p.locator('#destination').waitFor({state:on?'visible':'hidden',timeout:2400})
 const pos=()=>p.evaluate(()=>{
  const {sim:s,hud:h,input:i}=ks
  return {x:s.x,z:s.z,y:s.y,first:s.first,state:s.state,wp:s.waypoint,open:i.map,paused:i.paused,choice:h.map.choice,zoom:h.map.zoom,lock:i.locked}
 })
 const dest=(x,z)=>p.evaluate(([x,z])=>ks.hud.map.point(x,z),[pixel(x),pixel(z)])
 const shot=name=>p.screenshot({path:'scratch/nav-'+name+'.png'})
 const mini=async()=>{
  const xy=await p.evaluate(()=>{
   const h=ks.hud,w=h.width
   const b=h.hits.find(b=>b.x>w/2&&b.w>=90&&b.h>90)
   return b&&[b.x+b.w*.5,b.y+b.h*.5,b.y,b.w]
  })
  check(xy&&xy[0]>width*.6&&xy[2]<height*.22,'Top right minimap unreachable')
  await tap(xy[0],xy[1]);await map(true)
 }
 async function choose(x,z){
  await tap(...await dest(x,z));await card(true)
  const a=await pos()
  check(a.choice&&here(a.choice,pixel(x),pixel(z))<22,'selected point does not match clicked chart')
  return a.choice
 }
 async function travel(expected,how='click'){
  const from=await pos(),d=from.choice
  check(!!d,'no pending trip')
  if(how==='key')await key('Enter')
  else await click('Teleport')
  await map(false);await card(false)
  const to=await pos()
  check(!to.paused&&!to.choice&&!to.lock&&to.first===from.first,'view changed or stale selection')
  check(here(to,d.x,d.z)<.4&&Math.abs(to.y-d.y)<.29,'missed destination '+JSON.stringify([to,d]))
  if(expected)assert.equal(to.state,expected)
  report.trips.push({from:from.state,to:to.state,view:to.first?'first':'third',screen:[width,height],click:d.requested,site:d.place||d.where,surface:d.where,x:to.x,y:to.y,z:to.z,snapM:d.offset,arrivalErrorM:here(to,d.x,d.z)})
 }
 return {p,key,tap,click,map,card,pos,dest,shot,mini,choose,travel}
}
try{
 {
  const {p,key,tap,click,map,card,pos,dest,shot,mini,choose,travel}=await open(false,1280,720)
  await mini();await shot('start')
  const streets=()=>p.evaluate(()=>ks.hud.map.atlas.streets)
  check(!(await streets()),'Default layer is not the source chart')
  const match=await p.evaluate(()=>ks.hud.map.atlas.source.src)
  assert.equal(match.split(',')[1],readFileSync('assets/map.webp').toString('base64'))
  ok('Unchanged uploaded artwork and clickable upper-right minimap')
  for(let i=-4;i<=4;i++){
   const [x,z]=await dest(503+i*127,503+i*127)
   const result=await p.evaluate(pt=>ks.hud.map.coords(...pt),[x,z])
   check(result.every(v=>Math.abs(v-1000*i)<1e-5),'bad grid')
  }
  const selected=await choose(445,496);assert.equal((await pos()).state,'AIRPLANE')
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await card(false);check((await pos()).paused,'blur did not pause the flight')
  await key('Enter');await card(true)
  assert.deepEqual((await pos()).choice,selected)
  await key('r');await card(false);await key('n');await card(true)
  assert.deepEqual((await pos()).choice,selected)
  assert.equal((await pos()).state,'AIRPLANE')
  ok('Pending destination and confirmation survive focus loss and a canceled restart')
  await shot('pick');await click('Cancel');await card(false);check((await pos()).open,'Cancel closed map')
  await choose(444,499);await key('Escape');await card(false)
  await choose(447,498);await click('Mark');await card(false);const pin=(await pos()).wp
  check(pin&&here({x:pin[0],z:pin[1]},pixel(447),pixel(498))<14,'waypoint precision')
  await tap(...await dest(462,498));await card(true)
  await p.getByRole('button',{name:'Unmark',exact:true}).waitFor()
  await key('=')
  await p.getByRole('button',{name:'Mark',exact:true}).waitFor()
  await key('-')
  await p.getByRole('button',{name:'Unmark',exact:true}).waitFor()
  await click('Cancel');await card(false)
  ok('The Mark and Unmark actions follow the visible waypoint radius during zoom')
  await choose(447,498);await click('Unmark');await card(false);assert.equal((await pos()).wp,null)
  const a=(await dest(446,488)).map(Math.round)
  await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+57,a[1]+97,{steps:7});await p.mouse.up()
  assert.equal((await pos()).choice,null)
  await p.mouse.move(...a)
  const fixed=await p.evaluate(xy=>ks.hud.map.coords(...xy),a)
  for(let i=0;i<5;i++){await p.mouse.wheel(0,-230);await p.waitForTimeout(91)}
  const b=await p.evaluate(pt=>ks.hud.map.point(...pt),fixed)
  check(Math.hypot(b[0]-a[0],b[1]-a[1])<1.7,'point moved on anchored zoom')
  check(!(await streets()),'Deep zoom unexpectedly changed the layer')
  await key('i')
  check(await streets(),'Layer shortcut failed')
  await shot('streets')
  const unchanged=await p.evaluate(pt=>ks.hud.map.point(...pt),fixed)
  assert.deepEqual(unchanged,b)
  await tap(677,697)
  check(!(await streets()),'Original button failed')
  ok('Source artwork at deep zoom, street overlay shortcut, aligned layer switch and restore')
  await choose(445,496);await shot('point')
  await key('m');await map(false);await card(false)
  check((await pos()).state==='AIRPLANE','unexpected teleport')
  ok('All primary grid lines, pan, pointer zoom, mark, unmark, cancel and closing without travel')
  await key('m');await map(true);await choose(445,496);await travel('ON_FOOT');await shot('arrived')
  const walk=await pos()
  await p.keyboard.down('w');await p.waitForTimeout(380);await p.keyboard.up('w')
  const next=await pos();check(here(next,walk.x,walk.z)>.18,'could not move after teleport')
  await key('v')
  await mini();await choose(679,682);await travel('ON_FOOT','key');await shot('deck')
  check(Math.abs((await pos()).y-11)<.05,'missed bridge deck')
  await mini();await choose(116,824);await travel('SWIMMING');await shot('ocean')
  await mini();await choose(517,402);await travel('ON_FOOT')
  await mini();await choose(961,21);await travel('ON_FOOT')
  await mini();const tower=await choose(900,519);await travel('ON_FOOT')
  check(tower.where==='Tower platform'&&tower.y>115,'Tower deck missed')
  await shot('tower')
  ok('Airplane to Pochinki, walking, first-person bridge, ocean swim, School, Spawn Island and Mylta Power')
  await key('r');await key('y');await key('f');await p.waitForFunction(()=>ks.sim.state==='FREEFALL')
  await key('m');await map(true);await choose(711,151);await travel('ON_FOOT')
  await key('r');await key('y');await key('f');await key('f')
  await p.waitForFunction(()=>ks.sim.state==='PARACHUTING')
  await mini();await choose(560,799);await travel('ON_FOOT')
  ok('Confirmed travel from freefall and canopy flight')
  await p.close()
 }
 for(const [w,h] of [[390,695],[320,330],[736,460],[1024,640]]){
  const {p,tap,shot,mini,pos,choose,card,click,travel}=await open(true,w,h)
  await shot('mini-'+w);await mini();await shot('map-'+w)
  for(const [x,z] of [[87,117],[798,804],[492,519]]){
   await choose(x,z)
   const box=await p.locator('#destination').boundingBox()
   check(box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,'controls out of bounds')
   if(x===492){await shot('pick-'+w);await click('Mark');await card(false);check((await pos()).wp,'no waypoint')}
   else {await click('Cancel');await card(false)}
  }
  // Use actual touch events, including a two-finger gesture. A pinch must
  // never leave an accidental destination or start a trip when a finger lifts.
  const session=await p.context().newCDPSession(p)
  const gesture=(type,r,offset=0)=>session.send('Input.dispatchTouchEvent',{type,
    touchPoints:r?[1,-1].map((dir,id)=>({x:w/2+r*dir+offset,y:h/2-9,id})):[]})
  await gesture('touchStart',31)
  for(let i=1;i<=5;i++)await gesture('touchMove',31+10*i,2*i)
  await gesture('touchEnd',0)
  await p.waitForFunction(()=>ks.hud.map.zoom>2.42,null,{timeout:2000})
  check(!(await pos()).choice,'Pinch left a tap')
  await session.detach()
  const layer=await p.evaluate(()=>{
   const b=ks.hud.hits.at(-3)
   return [b.x+b.w/2,b.y+b.h/2]
  })
  await tap(...layer)
  check(await p.evaluate(()=>ks.hud.map.atlas.streets&&!ks.hud.map.choice),'Touch layer switch failed')
  await choose(444,496);await travel('ON_FOOT');await shot('ground-'+w)
  await mini();await choose(823,880);await travel('SWIMMING')
  ok('Touch selection, pinch zoom, layers, cancel, marker and travel at '+w+' × '+h)
  await p.close()
 }
 assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[])
 report.passed=true
} catch(error){report.failure=String(error.stack).slice(0,1000);console.error(report.failure);process.exitCode=1}
finally{writeFileSync('reports/navigation.json',JSON.stringify(report,null,2)+'\n');await chrome.close()}
