// Offline first-visit checks. Chrome has no audio output and the game cannot
// construct a live audio context. Use the actual MP4 controls with a silent sink.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync,statSync,createReadStream} from 'node:fs'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {GAME_TITLE} from '../src/title.js'

for(const dir of ['reports','scratch/site-check'])mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-audio-output','--enable-webgl']})
const report={screens:[],checks:[],errors:[],external:[],passed:false}
const check=t=>{report.checks.push(t);console.log('✓ '+t)}
// Serve only the checked-in site, with the same project prefix as GitHub Pages.
// Loopback permits real download attributes and byte ranges on the movie.
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mp4':'video/mp4','.webp':'image/webp'}
const srv=createServer((req,res)=>{
 const path=/^\/PUBG-Replication\/([a-z]+\.(?:html|css|js|webp|mp4))?$/.exec(req.url)
 if(!path||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return}
 const f='docs/'+(path[1]||'index.html')
 const stat=statSync(f,{throwIfNoEntry:false})
 if(!stat?.isFile()){res.writeHead(404).end();return}
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),stat.size-1):stat.size-1
 if(start>end){res.writeHead(416).end();return}
 res.setHeader('Content-Type',mime[extname(f)])
 res.setHeader('Accept-Ranges','bytes')
 if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size)
 res.writeHead(range?206:200,{'Content-Length':end-start+1})
 if(req.method==='HEAD'){res.end();return}
 const file=createReadStream(f,{start,end})
 res.on('close',()=>file.destroy())
 file.pipe(res)
})
await new Promise((resolve,reject)=>srv.once('error',reject).listen(0,'127.0.0.1',resolve))
const home='http://127.0.0.1:'+srv.address().port+'/PUBG-Replication/'
const get=async(width,height,mobile=false,theme='light',reduce=true,local=false)=>{
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,colorScheme:theme,
   acceptDownloads:true,reducedMotion:reduce?'reduce':'no-preference'})
 p.on('pageerror',err=>report.errors.push(err.message))
 await p.route(/^https?:/,req=>{
  const url=req.request().url()
  if(!local&&url.startsWith(home))return req.continue()
  report.external.push(url)
  return req.abort()
 })
 if(local)await p.context().setOffline(true)
 await p.addInitScript(()=>{
  for(const key of ['AudioContext','webkitAudioContext'])Object.defineProperty(window,key,{value:undefined})
  document.addEventListener('play',e=>{e.target.muted=true;e.target.volume=0},true)
 })
 await p.goto(local?pathToFileURL('docs/index.html').href:home)
 await p.waitForFunction(()=>document.querySelector('.scene img')?.naturalWidth===1920)
 assert.equal(await p.title(),GAME_TITLE)
 assert.equal(await p.locator('h1').textContent(),GAME_TITLE)
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),theme)
 assert.ok(await p.locator('video').evaluate(v=>v.paused&&!v.autoplay&&!v.currentTime))
 return p
}
async function geometry(p){
 const result=await p.evaluate(()=>{
  const rect=el=>el.getBoundingClientRect()
  const main=rect(document.querySelector('.start')),secondary=rect(document.querySelector('.watch'))
  const parts=[...document.querySelectorAll('header,.intro,.stills button,.buttons a,figure,.manual,footer')]
  const clipped=parts.filter(e=>e.clientWidth>0&&(rect(e).left<-.2||rect(e).right>innerWidth+.2||e.scrollWidth>e.clientWidth+2)).map(e=>e.className)
  return {width:innerWidth,height:innerHeight,scroll:document.body.scrollWidth,clipped,
    reachable:Math.min(main.height,secondary.height)>=44&&main.right<secondary.left}
 })
 assert.deepEqual(result.clipped,[],JSON.stringify(result))
 assert.equal(result.scroll,result.width)
 assert.ok(result.reachable)
 report.screens.push([result.width,result.height])
}
async function playFilm(p){
 await p.locator('video').evaluate(v=>{v.defaultMuted=true;v.muted=true;v.volume=0})
 await p.locator('#watch').click()
 await p.waitForFunction(()=>document.querySelector('video').currentTime>.075)
 const meta=await p.locator('video').evaluate(v=>[v.duration,v.videoWidth,v.videoHeight,v.muted,v.volume])
 assert.deepEqual(meta,[30,1920,1080,true,0])
 await p.locator('video').evaluate(v=>v.currentTime=29.36)
 await p.waitForFunction(()=>document.querySelector('video').currentTime>29.4)
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('video').paused)
 assert.equal(await p.evaluate(()=>document.activeElement.id),'watch')
 await p.locator('#watch').click()
 await p.locator('#close').click()
 await p.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('video').paused)
}
try{
 const p=await get(1440,900,false,'light',false)
 await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished)))
 await geometry(p)
 await p.screenshot({path:'scratch/site-check/home.png'})
 await p.mouse.wheel(0,612)
 await p.waitForFunction(()=>window.scrollY>150&&document.querySelector('#controls').classList.contains('reveal'))
 await p.mouse.wheel(0,-1500)
 await p.waitForFunction(()=>scrollY===0)
 await p.locator('.stills button').nth(0).focus()
 for(let i=1;i<=4;i++){
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.locator('.scene img').nth(i%4).getAttribute('class'),'selected')
  assert.equal(await p.locator('.stills button[aria-pressed=true]').count(),1)
 }
 await p.locator('#mode').click()
 await p.reload()
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),'dark')
 await p.locator('.guide').click()
 await p.waitForFunction(()=>window.scrollY>80)
 await p.getByRole('button',{name:'Touch',exact:true}).click()
 assert.ok(await p.locator('#touch').isVisible())
 await p.keyboard.press('ArrowLeft')
 assert.ok(await p.locator('#keys').isVisible())
 check('Theme, reload, real keyboard focus, gallery, scroll and controls')
 await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 await playFilm(p)
 check('Silent on load, 30-second trailer playback, seeking, Escape, focus return and close')
 const dlPromise=p.waitForEvent('download',{timeout:7500})
 await p.locator('.get').click()
 const dl=await dlPromise
 assert.equal(dl.suggestedFilename(),GAME_TITLE+'.html')
 assert.ok(readFileSync(await dl.path()).equals(readFileSync('docs/game.html')))
 check('Download matches the full standalone game byte for byte')
 await p.locator('.start').click()
 await p.waitForURL('**/game.html')
 await p.waitForSelector('#kestrel[data-ready=true]',{timeout:60000})
 assert.equal(await p.title(),GAME_TITLE)
 assert.equal(await p.locator('#kestrel').getAttribute('aria-label'),GAME_TITLE)
 assert.equal(await p.locator('#loading span').textContent(),GAME_TITLE)
 assert.equal(await p.evaluate(()=>typeof window.ks),'undefined')
 await p.keyboard.press('u')
 await p.reload()
 await p.waitForSelector('#kestrel[data-ready=true]',{timeout:60000})
 assert.equal(await p.evaluate(()=>localStorage.getItem('pubg-replication.muted')),'1')
 await p.keyboard.press('u')
 assert.equal(await p.evaluate(()=>localStorage.getItem('pubg-replication.muted')),'0')
 await p.keyboard.press('m')
 await p.waitForTimeout(300)
 await p.mouse.click(695,430)
 await p.getByRole('button',{name:'Teleport',exact:true}).waitFor()
 await p.keyboard.press('r')
 await p.locator('#destination').waitFor({state:'hidden'})
 await p.keyboard.press('n')
 await p.getByRole('button',{name:'Cancel',exact:true}).click()
 await p.keyboard.press('m')
 await p.keyboard.press('f')
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='Freefall')
 check('Production launch, game title, mute memory, canceled restart, map and freefall')
 await p.close()
 const local=await get(1100,740,false,'dark',true,true)
 assert.ok(await local.locator('.get').isHidden())
 await playFilm(local)
 await local.locator('.start').click()
 await local.waitForSelector('#kestrel[data-ready=true]',{timeout:60000})
 assert.equal(await local.title(),GAME_TITLE)
 await local.close()
 check('The unpacked site opens the trailer and game with no network')
 for(const [w,h] of [[320,568],[375,667],[390,844],[768,1024],[844,390],[1024,620],[1280,720],[1920,900],[600,390],[480,310],[390,320]]){
  const touch=w<1000
  const t=await get(w,h,touch,'dark')
  await geometry(t)
  if(touch){
   assert.ok(await t.locator('#touch').isVisible())
   await t.locator('.stills button').nth(2).tap()
   assert.ok(await t.locator('.scene img.selected[src="turn.webp"]').count())
   if(w===390){
    await playFilm(t)
    await t.locator('.start').tap()
    await t.waitForSelector('#kestrel[data-ready=true]',{timeout:60000})
    // Both tall and short phones exercise the actual visible center of the chart.
    await t.touchscreen.tap(w-60,95)
    await t.waitForTimeout(320)
    await t.touchscreen.tap(w/2,h/2-9)
    await t.getByRole('button',{name:'Teleport',exact:true}).tap()
    await t.locator('#destination').waitFor({state:'hidden'})
    await t.waitForFunction(()=>/^(On foot|Swimming)$/i.test(document.querySelector('#status').textContent),null,{timeout:4000})
   }
  }
  await t.close()
 }
 check('Touch playback and travel, reduced motion, phone, landscape, tablet and desktop layouts')
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[])
 report.passed=true
}finally{
 srv.close()
 writeFileSync('reports/site.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
