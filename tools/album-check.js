import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
const errors=[],summary={errors,layouts:[],groups:{},photos:0}
mkdirSync('scratch/field-guide',{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 await p.context().setOffline(true)
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Network request')})
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,245))})
 await p.goto(pathToFileURL('reports/lighting.html').href)
 const fresh=()=>p.waitForFunction(()=>document.querySelector('#new').naturalWidth===1280)
 const snap=async key=>{await fresh();await p.screenshot({path:'scratch/field-guide/'+key+'.png'})}
 await fresh()
 const counts=await p.evaluate(async()=>{
  const records=JSON.parse(document.querySelector('#data').textContent)
  const totals={},seen=new Set()
  for(const [key,entries] of Object.entries(records.groups)){
   totals[key]=entries.length
   for(const page of entries){
    for(const img of [...page.frames,...(page.before?[records.baseline[page.before]]:[])]){
     if(!img.g.match(/^[A-H][1-8]$/)||img.u<0||img.u>100||img.v<0||img.v>100)throw Error('Invalid position on '+page.name)
     if(seen.has(img.src))continue
     const photo=new Image()
     photo.src=img.src
     await photo.decode()
     if(photo.naturalWidth!==1280||photo.naturalHeight!==720)throw Error(page.name)
     seen.add(img.src)
    }
   }
  }
  return {totals,photos:seen.size}
 })
 summary.groups=counts.totals;summary.photos=counts.photos
 assert.equal(counts.totals.Vehicles,27)
 await snap('island')
 await p.keyboard.press('m')
 assert.ok(await p.locator('dialog').isVisible())
 await snap('map')
 await p.keyboard.press('Escape')
 await p.keyboard.press('ArrowRight')
 assert.equal(await p.locator('h1').textContent(),'Evening flight')
 const tab=name=>p.getByRole('button',{name,exact:true}).click()
 await tab('Lighting')
 for(const sky of ['Daylight','Golden hour','After rain','Blue hour']){
  assert.equal(await p.locator('#light [aria-pressed=true]').textContent(),sky)
  await p.keyboard.press('t')
 }
 await tab('Blue hour')
 await p.locator('#photos button').last().click()
 await snap('light')
 await tab('Vehicles')
 await p.keyboard.press('v')
 assert.equal(await p.locator('#light [aria-pressed=true]').textContent(),'First person')
 await p.locator('#photos button').last().click()
 assert.equal(await p.locator('h1').textContent(),'Cargo aircraft')
 await snap('vehicles')
 await tab('Before & after')
 await snap('slider')
 const slider=p.locator('#compare')
 const r=await slider.boundingBox()
 await p.mouse.move(r.x+r.width*.36,r.y+r.height*.6)
 await p.mouse.down()
 await p.mouse.move(r.x+r.width*.68,r.y+r.height*.6,{steps:7})
 await p.mouse.up()
 assert.equal(await slider.getAttribute('aria-valuenow'),'68')
 await slider.press('Home')
 assert.equal(await slider.getAttribute('aria-valuenow'),'0')
 await slider.press('End')
 assert.equal(await slider.getAttribute('aria-valuenow'),'100')
 for(const [width,height] of [[1440,900],[1152,710],[768,940],[393,852],[320,640],[844,390]]){
  await p.setViewportSize({width,height})
  await tab('Lighting')
  await tab('Golden hour')
  const layout=await p.evaluate(()=>{
   const z=id=>document.querySelector(id).getBoundingClientRect()
   const button=z('#light'),view=z('#view')
   return {viewport:innerWidth,docWidth:document.documentElement.scrollWidth,
    x:button.x,w:button.width,viewer:[view.width,view.height],navBottom:z('nav').bottom}
  })
  summary.layouts.push(layout)
  assert.ok(layout.docWidth<=width&&layout.x>=0&&layout.x+layout.w<=width)
  assert.ok(Math.abs(layout.viewer[0]/layout.viewer[1]-16/9)<.005)
  await snap('w'+width)
  await tab('Before & after')
  await tab('Island')
  await tab('Vehicles')
  const fits=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
  assert.ok(fits)
 }
 assert.deepEqual(errors,[])
 writeFileSync('reports/guide.json',JSON.stringify(summary,null,2)+'\n')
 console.log(counts,summary.layouts.length,'sizes and all controls OK')
}finally{
 await browser.close()
}
