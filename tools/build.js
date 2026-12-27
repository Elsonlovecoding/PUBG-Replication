import {compact} from './compact.js'
import {GAME_TITLE} from '../src/title.js'
import {build} from 'esbuild'
import {packWords,unpackWords} from '../src/packing.js'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {gunzipSync} from 'node:zlib'
import {gzipAsync} from '@gfx/zopfli'
import {digits,toText,fromText} from '../src/base85.js'
async function inline(js){
 const input=Buffer.from(js)
 // Spend extra time finding gzip block boundaries for the conversation edition.
 const bytes=Buffer.from(await gzipAsync(input,{numiterations:7}))
 if(!gunzipSync(bytes).equals(input))throw Error('Preview bytecode did not round trip')
 const text=toText(bytes)
 if(!bytes.equals(fromText(text,bytes.length,digits)))throw Error('Inline game packing failed')
 const loader=read('src/unpack.js').replace('__DECODER__',()=>fromText.toString())
 return '<script type="application/octet-stream" data-size="'+bytes.length+'" data-digits="'+digits+'">'+text+'</script>\n<script>'+loader+'</script>'
}
const read=f=>readFileSync(f,'utf8')
const bundle=async(entry,define={})=>(await build({entryPoints:[entry],define,bundle:true,minify:true,format:'iife',target:'es2022',legalComments:'none',write:false})).outputFiles[0].text
for(const path of ['dist','docs','reports','scratch'])mkdirSync(path,{recursive:true})
const worker=await bundle("src/worker.js",{__WORKER_CONTEXT__:'true'})
if(worker.includes('Pochinki'))throw Error('Duplicated region in the worker bundle')
const full=JSON.parse(read('assets/explorer.json'))
function packRig(rig){
for(let [name,stride] of [['index',1],['TEXCOORD_0',2]]){
 const bytes=Buffer.from(rig[name],'base64')
 const words=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
 const packed=packWords(words,stride)
 if(!bytes.equals(Buffer.from(unpackWords(packed,stride,words.length).buffer)))throw Error('Mesh encoding changed the model')
 rig[name]=[Buffer.from(packed).toString('base64'),stride,words.length]
}
return rig
}
const head='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><link rel="icon" href="data:,"><title>'+GAME_TITLE+'</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#28383e}body #kestrel{height:100%;min-height:0;max-height:none;aspect-ratio:auto}</style><body>'
const credit='<!--\n'+read('assets/THREE-LICENSE.txt')+'\n-->'
const frame=read('src/frame.html').trim().replaceAll('__GAME_TITLE__',GAME_TITLE)
const shell=frame.slice(0,-6)+'\n<style>'+read('src/style.css')+'</style>\n'+credit+'\n'
for(const small of process.env.QUICK?[false]:[false,true]){
 const rig=packRig(small?await compact(full):{...full})
 const images={}
 const chart='data:image/webp;base64,'+readFileSync('assets/map.webp').toString('base64')
 for(const name of ['grass','turf','salt','planks','roof','sand','cracks','asphalt','sky','leaves','bark','crag']){
  let buf=readFileSync('assets/'+(name==='sky'?'daylight':name)+'.webp')
  if(small){
   let image=sharp(buf).resize(name==='sky'?1856:name==='bark'?128:name==='leaves'?319:273)
   const scalar={bark:0,crag:0,cracks:0,asphalt:1,turf:1,sand:0,salt:0,roof:0}[name]
   if(scalar!==undefined)image=image.extractChannel(scalar)
   buf=await image.webp({quality:name==='sky'?78:65,effort:6,alphaQuality:66}).toBuffer()
  }
  images[name]='data:image/webp;base64,'+buf.toString('base64')
 }
 const js=await bundle('src/main.js',{__CHART__:JSON.stringify(chart),__IMAGES__:JSON.stringify(images),__WORKER__:JSON.stringify(worker),__SPECIALIST__:JSON.stringify(rig),__EMBED__:String(small)})
 const script='<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>'
 const code=small?await inline(js):script
 const html=small?shell+code+'\n</div>':head+shell+code+'\n</div></body></html>'
 const path=small?'dist/pubg-replication.html':'dist/'+GAME_TITLE+'.html'
 writeFileSync(path,html)
 if(!small)writeFileSync('docs/game.html',html)
 console.log(path,Buffer.byteLength(html),'bytes',Math.round(js.length/1024),'KiB JS')
 if(small){
  if(Buffer.byteLength(html)>999999)throw Error('Inline limit exceeded')
  if(process.argv[2])writeFileSync(process.argv[2],html)
 }
}
