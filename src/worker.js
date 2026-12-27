import {buildWorld,survey} from './world.js'
import {patch,overview} from './mesh.js'
let heights
self.onmessage=({data})=>{
 if(data.start){
  const it=survey()
  let r=it.next()
  while(!r.done){if(r.value>.01)self.postMessage({progress:r.value});r=it.next()}
  let w=r.value
  heights=w.grid.slice()
  w.coarse=overview(w.grid)
  const buffers=[w.grid.buffer,w.cover.buffer,w.masks.buffer,w.tint.buffer,w.clear.buffer,w.coarse.arr.buffer,w.coarse.bounds.buffer]
  if(ArrayBuffer.isView(w.trees))buffers.push(w.trees.buffer)
  self.postMessage({w},buffers)
 }else{
  const packets=data.map(([id,s])=>({id,s,...patch(heights,id,s)}))
  self.postMessage({packets},packets.map(p=>p.arr.buffer))
 }
}
