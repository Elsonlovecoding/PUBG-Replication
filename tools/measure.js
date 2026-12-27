// Sample retained GPU-side input arrays. Browser and driver overhead is deliberately excluded.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1000))})
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('dist/PUBG Replication.html')+'?test')
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:120000})
 for(const [key,n] of [['flight',0],['apartments',1],['forest',8],['runway',5],['port',7]]){
  if(n)await p.evaluate(n=>ks.inspect.key('Digit'+n),n)
  await p.waitForTimeout(1800)
  const r=await p.evaluate(()=>{
   const {scene,light,renderer,actor,sim:s,collision}=ks
   let all=new Set(),tex=new Map(),v=0,m=0,parts={}
   let mb=bytes=>+(bytes/1048576).toFixed(3)
   function add(a,k){
    if(a?.buffer&&!all.has(a.buffer)){
     all.add(a.buffer);v+=a.buffer.byteLength;parts[k]=(parts[k]||0)+a.buffer.byteLength
    }
   }
   for(let [name,u] of Object.entries(light.shared))if(u.value?.isTexture)tex.set(u.value,name)
   scene.traverse(o=>{
    if(!o.geometry)return
    const k=o.name||Object.keys(o.geometry.attributes).join(',')
    for(let a of Object.values(o.geometry.attributes))add(a.array,k)
    add(o.geometry.index?.array,k);add(o.instanceMatrix?.array,k);add(o.instanceColor?.array,k)
    if(o.material?.map&&!tex.has(o.material.map))tex.set(o.material.map,'map'+tex.size)
   })
   let textures={}
   for(const [image,name] of tex){
    if(!image.image||image.isRenderTargetTexture)continue
    let bytes=image.image.width*image.image.height*(image.format===1028?1:image.format===1030?2:4)*(image.generateMipmaps?4/3:1)
    m+=bytes;textures[name]=mb(bytes)
   }
   let shadow=light.sun.shadow.mapSize.x**2*8,targets=light.targetsBytes||0
   let p=actor.mesh.position.clone(),verts=actor.mesh.geometry.attributes.position
   let low=1e8,high=-1e8,left=10,right=10
   for(let i=0;i<verts.count;i++){
    actor.mesh.getVertexPosition(i,p)
    low=Math.min(low,p.y);high=Math.max(high,p.y)
    if(p.x<0)right=Math.min(right,p.y)
    else left=Math.min(left,p.y)
   }
   return {buffers:mb(v),textures:mb(m),shadow:mb(shadow),targets:mb(targets),estimate:mb(v+m+shadow+targets),detail:[Object.fromEntries(Object.entries(parts).map(([k,b])=>[k,mb(b)])),textures],skin:[low,high,left,right,actor.root.position.y-s.y].map(v=>+v.toFixed(4)),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  })
  if(n===1)console.log(r.detail)
  delete r.detail;console.log(key,r)
 }
}finally{await browser.close()}
