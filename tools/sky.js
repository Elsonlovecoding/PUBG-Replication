// Radiance to a sky-only runtime texture. Source and author are in CREDITS.md.
import {FloatType} from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import fs from 'node:fs'
import sharp from 'sharp'
const file=fs.readFileSync('scratch/clouds.hdr')
const {width:w,height:h,data}=new HDRLoader().setDataType(FloatType).parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
const pixels=w*h/2
let max=0,at=0,l=0
for(let i=0;i<pixels;i++){
 let v=data[i*4+1];l+=Math.log(1+v)
 if(max<v){max=v;at=i}
}
const Y=Math.exp(l/pixels)-1
console.log(w,h,max,at%w/w,Math.floor(at/w)/(h/2),Y)
let out=Buffer.alloc(pixels*3)
for(let i=0;i<pixels;i++)for(let j=0;j<3;j++){
 let c=data[i*4+j]/Y*.36
 const film=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)
 out[i*3+j]=Math.min(255,255*film**.51)
}
const sky=sharp(out,{raw:{width:w,height:h/2,channels:3}})
await sky.clone().webp({quality:96}).toFile('assets/daylight.webp')
await sky.resize(1280).png().toFile('scratch/noon.png')
