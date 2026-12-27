// Run immediately after precision.js. Each frame is from the real-time flight.
// Only scale and pack screenshots, without moving objects or adding overlays.
import sharp from 'sharp'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report=JSON.parse(readFileSync('reports/precision.json','utf8'))
assert.ok(report.passed)
const keys=['marked','aircraft','dive','glide','landed','walk']
const width=1024,height=576,gap=4
const panels=await Promise.all(keys.map(async(name,i)=>({
 input:await sharp('scratch/guide-'+name+'.png').resize(width,height).png().toBuffer(),
 left:i%2*(width+gap),top:Math.floor(i/2)*(height+gap)
})))
await sharp({create:{width:width*2+gap,height:height*3+gap*2,channels:3,background:'#141719'}})
 .composite(panels).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('reports/rooftop.jpg')
