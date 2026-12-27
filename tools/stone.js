// Optional offline material bake. Input files are the 1K JPEG maps of
// Dario Barresi and Greg Zaal's CC0 "Rock Face" from Poly Haven.
import sharp from 'sharp'
const [albedo,ao]=await Promise.all(['diff','ao'].map(async name=>{
  return sharp('scratch/rock_'+name+'.jpg').resize(1024,1024).extractChannel(0).raw().toBuffer()
}))
for(let i=0;i<albedo.length;i++){
  albedo[i]=Math.round(Math.min(255,Math.max(0,127.5+(albedo[i]-97)*1.89+(ao[i]-247)*1.18)))
}
await sharp(albedo,{raw:{width:1024,height:1024,channels:1}}).webp({quality:81}).toFile('assets/crag.webp')
