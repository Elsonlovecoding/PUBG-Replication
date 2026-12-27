(async()=>{
 const root=document.getElementById("kestrel"),pack=root.querySelector("script[type='application/octet-stream']")
 try{
   const decode=__DECODER__
   const bytes=decode(pack.textContent.trim(),Number(pack.dataset.size),pack.dataset.digits)
   const raw=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   const script=document.createElement("script")
   script.textContent=await new Response(raw).text()
   pack.remove();root.appendChild(script);script.remove()
 }catch(err){
   document.getElementById('phase').textContent="This browser could not unpack the game. Open the standalone edition in a WebGL 2 browser."
   console.error(err)
 }
})()
