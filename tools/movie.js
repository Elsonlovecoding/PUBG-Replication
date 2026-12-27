import {appendFileSync,mkdirSync,statSync,writeFileSync,renameSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const set=process.env.SET||'movie'
const base='scratch/'+set
mkdirSync(base,{recursive:true})
const output=process.env.OUTPUT||'dist/Island flight.mp4'
const width=+(process.env.W||1920),height=+(process.env.H||1080)
const fps=+(process.env.FPS||60),bitrate=+(process.env.RATE||21800000)
const pick=process.argv.slice(2)
const pack=await build({entryPoints:['tools/camera-track.js'],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',minify:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>{errors.push(e.message.slice(0,360));console.error(errors.at(-1))})
 p.on('console',m=>{
  if(m.type()==='error'){errors.push(m.text().slice(0,740));console.error(errors.at(-1))}
  if(m.text().startsWith('Edit'))console.log(m.text())
 })
 await p.goto(pathToFileURL('dist/PUBG Replication.html').href+'?test',{timeout:120000})
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:120000})
 console.log('Game ready')
 const tmp=base+'/master.mp4'
 writeFileSync(tmp,'')
 await p.exposeFunction('sendFrame',(name,body)=>writeFileSync(base+'/'+name+'.jpg',Buffer.from(body,'base64')))
 await p.exposeFunction('sendMovie',body=>appendFileSync(tmp,Buffer.from(body,'base64')))
 await p.addScriptTag({content:pack.outputFiles[0].text})
 const data=await p.evaluate(opts=>window.film(opts),{fps,bitrate,pick})
 writeFileSync(base+'/edits.json',JSON.stringify(data,null,2)+'\n')
 assert.deepEqual(errors,[])
 assert.ok(data.frames>0&&data.width===width&&data.height===height&&data.fps===fps)
 assert.ok(statSync(tmp).size===data.bytes&&data.bytes>8000)
 assert.ok(data.audio.rms>.002&&data.audio.peak<1)
 renameSync(tmp,output)
 console.log(output,data.seconds+'s',data.bytes,'bytes',data.audio.rms.toFixed(4),'RMS')
}finally{
 await browser.close()
}
