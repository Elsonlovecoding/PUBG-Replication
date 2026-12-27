// Exercise the offline chart comparison as a user would. No app state is set.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const r=JSON.parse(readFileSync('reports/registration.json','utf8'))
const w=JSON.parse(readFileSync('reports/world.json','utf8'))
const errors=[],external=[],out={errors,external,viewports:[]}
mkdirSync('scratch',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:760},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL('reports/placement.html').href)
 const label=id=>p.locator('#'+id).innerText()
 const click=id=>p.locator('#'+id).click()
 const district=s=>p.locator('#place').selectOption(s)
 const shot=name=>p.screenshot({path:'scratch/inspection-'+name+'.png'})
 const checkLayout=async()=>{
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
  const v=await p.evaluate(()=>{
   const rect=sel=>document.querySelector(sel).getBoundingClientRect()
   return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
    controls:[...document.querySelectorAll('nav button')].every(b=>{
     const a=b.getBoundingClientRect()
     return a.left>=rect('canvas').left&&a.right<=innerWidth&&a.bottom<rect('#status').top
    }),scaleClear:rect('#coordinate').right<rect('#status').left}
  })
  out.viewports.push(v)
  assert.equal(v.overflow,0)
  assert.ok(v.controls&&v.scaleClear)
 }
 await p.locator('#chosen').getByText('School main hall').waitFor({timeout:6000})
 await checkLayout()
 assert.match(await label('facts'),/46.0 × 20.0 m.*3 storeys/)
 assert.match(await label('source'),/E4.*CHART MARK/i)
 out.counts=(await p.locator('#layers strong').allInnerTexts()).map(k=>Number(k.replaceAll(',','')))
 assert.deepEqual(out.counts,[r.placementsOffsetM.count,w.buildings.byOrigin.landmark,w.buildings.byOrigin.inferred,r.candidateCentersWithoutOwnBuilding])
 const embedded=await p.evaluate(()=>map.src.split(',')[1])
 assert.ok(readFileSync('assets/map.webp').equals(Buffer.from(embedded,'base64')))
 out.sourceMatches=true
 await shot('school')
 const a=await label('coordinate')
 const map=p.locator('#map')
 // Sample the canvas only. A pointer over the toolbar changes the button tint.
 const pixels=()=>map.evaluate(e=>e.toDataURL())
 const first=await pixels()
 await click('reveal')
 assert.equal(await label('reveal'),'Show overlays')
 assert.equal(await label('coordinate'),a)
 assert.ok(first!==await pixels())
 await click('reveal')
 assert.ok(first===await pixels())
 out.overlayRoundTrip=true
 const box=await map.boundingBox(),u=box.x+box.width/2,v=box.y+box.height/2,scale=Math.min(box.width,box.height)/472
 await p.mouse.click(u+(78.74-110)*scale,v+(-773.23+796)*scale)
 assert.equal(await label('chosen'),'Indoor pool')
 await click('layer0')
 assert.equal(await label('chosen'),'Select an outline')
 await click('layer0')
 await p.mouse.click(u+12.05*scale,v-45.96*scale)
 assert.equal(await label('chosen'),'Gymnasium')
 assert.match(await label('source'),/LANDMARK GROUP/i)
 await click('zoomIn')
 assert.notEqual(await label('coordinate'),a)
 await click('zoomOut')
 assert.equal(await label('coordinate'),a)
 await p.mouse.move(u,v)
 await p.mouse.wheel(0,-200)
 await p.waitForFunction(v=>document.getElementById('coordinate').innerText!==v,a)
 await p.mouse.down()
 await p.mouse.move(u+90,v-60,{steps:5})
 await p.mouse.up()
 assert.equal(await p.locator('#place').inputValue(),'')
 await p.keyboard.press('ArrowLeft')
 await click('home')
 assert.match(await label('coordinate'),/1\.0×/)
 await shot('all')
 const locations=(await p.locator('#place option').allInnerTexts()).slice(1)
 for(const title of locations){
  await district(title)
  assert.match(await label('coordinate'),/^[A-H][1-8].*[0-9]+\.[0-9]×$/)
 }
 out.districts=locations.length
 assert.deepEqual(locations,w.districts.map(d=>d.name).sort())
 await district('Pochinki')
 await shot('town')
 await click('layer3')
 const marks=new Set()
 for(let i=1;i<=r.candidateCentersWithoutOwnBuilding;i++){
  await click('next')
  assert.equal(await label('chosen'),'Unmatched mark')
  marks.add(await label('facts'))
  assert.ok((await label('next')).endsWith(i+' of '+r.candidateCentersWithoutOwnBuilding))
 }
 out.unmatched=marks.size
 assert.equal(marks.size,r.candidateCentersWithoutOwnBuilding)
 await click('next')
 assert.equal(await label('facts'),[...marks][0])
 await shot('mark')
 await district('School')
 for(const [width,height] of [[1024,640],[772,505],[736,460],[390,760],[320,640]]){
  await p.setViewportSize({width,height})
  await checkLayout()
  if(width===390)await shot('phone')
  await click('reveal')
  await checkLayout()
  await click('reveal')
  await click('next')
  assert.equal(await label('chosen'),'Unmatched mark')
  await district('School')
  assert.equal(await label('chosen'),'School main hall')
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(external,[])
 out.passed=true
 console.log('Inspected',out.districts,'districts and',out.unmatched,'unmatched marks on the embedded source image.')
}catch(e){out.failure=e.stack?.slice(0,800);console.error(e);process.exitCode=1}
finally{await browser.close();writeFileSync('reports/placement-check.json',JSON.stringify(out,null,2)+'\n')}
