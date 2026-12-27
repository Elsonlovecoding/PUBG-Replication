// The conversation artifact exposes no development state. Exercise it
// through actual controls and its screen-reader status, in a sandbox.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {pathToFileURL} from 'node:url'
const html=readFileSync('dist/pubg-replication.html','utf8')
const report={size:Buffer.byteLength(html),errors:[],states:[],requests:[],checks:[]}
assert.ok(report.size<1e6)
mkdirSync('scratch/compact',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
try{
 const p=await browser.newPage({viewport:{width:1152,height:720},deviceScaleFactor:1})
 await p.context().setOffline(true)
 await p.addInitScript(()=>{
  // Keep the page silent even if the host does not supply a sink selector.
  Object.defineProperty(window,'AudioContext',{value:undefined})
  Object.defineProperty(window,'webkitAudioContext',{value:undefined})
  window.openai={widgetState:{privateContent:{muted:true}},setWidgetState:s=>{window.openai.widgetState=s}}
 })
 p.on('pageerror',e=>report.errors.push(e.message.slice(0,296)))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,296))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))report.requests.push(r.url())})
 // A real parent document gives sandboxed frame navigations a site even
 // on Chromium builds which cannot create a nested site under about:blank.
 writeFileSync('scratch/compact/host.html','<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#151618}iframe{display:block;border:none;width:100%;height:100dvh}</style><iframe sandbox="allow-scripts"></iframe>')
 await p.goto(pathToFileURL('scratch/compact/host.html').href)
 const start=performance.now()
 await p.locator('iframe').evaluate((el,doc)=>{el.srcdoc=doc},'<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>'+html)
 const ui=p.frameLocator('iframe'),surface=ui.locator('#helm'),root=ui.locator('#kestrel')
 await ui.locator('#kestrel[data-ready="true"]').waitFor({timeout:130000})
 report.readyMs=Math.round(performance.now()-start)
 console.log('Size',await root.boundingBox(),'ready',report.readyMs)
 const key=async k=>{await p.keyboard.press(k);await p.waitForTimeout(108)}
 const mode=async name=>{
  await ui.locator('#status').filter({hasText:name}).waitFor({state:'attached',timeout:7100})
  report.states.push(await ui.locator('#status').textContent())
 }
 const frame=async name=>{
  await p.waitForTimeout(523)
  const bytes=await p.screenshot({path:'scratch/compact/'+name+'.png',timeout:12500})
  const props=await sharp(bytes).stats()
  assert.ok(props.channels[0].stdev>12,'Flat frame '+name)
  return (await sharp(bytes).resize(64,36).removeAlpha().raw().toBuffer())
 }
 const diff=(a,b)=>a.reduce((s,n,i)=>s+Math.abs(n-b[i]),0)/a.length
 const first=await frame('flight')
 const size=await surface.boundingBox()
 await surface.click({position:{x:size.width*.26,y:size.height*.47}})
 await key('v')
 const inside=await frame('hold');assert.ok(diff(first,inside)>18)
 await key('v');await key('o')
 const top=await frame('top');assert.ok(diff(first,top)>13)
 report.checks.push('First scene, hold and overhead view')
 await key('t');await key('i')
 await frame('golden')
 const saved=await root.evaluate(()=>window.openai?.widgetState.privateContent)
 assert.equal(saved.sky,1);assert.equal(saved.muted,true)
 await key('i');await key('o')
 await key('f');await mode('Freefall')
 await key('f');await mode('Gliding')
 await frame('chute')
 report.checks.push('Daylight change, clean view, manual exit and glide')
 await key('m')
 await ui.locator('#kestrel.map').waitFor({timeout:3200})
 await frame('map')
 await surface.click({position:{x:size.width*.51,y:size.height*.52}})
 await ui.locator('#destination').waitFor({state:'visible',timeout:2100})
 await frame('confirmation')
 await key('n')
 await ui.locator('#destination').waitFor({state:'hidden',timeout:2100})
 await surface.click({position:{x:size.width*.51,y:size.height*.52}})
 await ui.locator('#destination button[value="travel"]').click({timeout:2400})
 await mode('On foot')
 await p.keyboard.down('w');await p.waitForTimeout(710);await p.keyboard.up('w')
 await frame('walk')
 report.checks.push('Map, cancel, confirm teleport and walk')
 await key('b')
 await ui.locator('#fleet').waitFor({state:'visible',timeout:3100})
 await ui.locator('#fleet nav button').filter({hasText:'Air'}).click()
 await frame('fleet')
 await ui.locator('#fleet .drive').click()
 await mode('Piloting')
 await p.keyboard.down('Space');await p.waitForTimeout(870);await p.keyboard.up('Space')
 await frame('helicopter')
 await key('r');await key('y');await mode('In flight')
 await key('e');await mode('Piloting')
 await frame('pilot')
 report.checks.push('Fleet, takeoff, restart and take control of the transport')
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[])
 console.log(report)
}finally{
 writeFileSync('reports/compact.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
