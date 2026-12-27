import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Kit,Scenery} from '../src/geometry.js'
import {Tracks} from '../src/tracks.js'
import {architecture} from '../src/architecture.js'
import {Footprints} from '../src/footprints.js'
import {plot} from '../src/plots.js'
import {at,orient} from '../src/math.js'
import {types,roster} from '../src/vehicles.js'
import {buildRide} from '../src/rolling-stock.js'
import {buildWorld} from '../src/world.js'

test('window lamp gains and every material vertex stay finite across all building levels',()=>{
 const w=buildWorld()
 assert.ok(w.shrubs>8000)
 const hues=new Set()
 let indexCount=0
 for(const b of w.buildings)for(const level of [0,1,2]){
  const k=new Scenery()
  architecture(k,b,level)
  const size=k.xyz.length/3
  assert.equal(k.nor.length,size*3)
  assert.equal(k.paint.length,size*4)
  assert.ok(k.xyz.every(Number.isFinite)&&k.nor.every(Number.isFinite)&&k.paint.every(Number.isFinite),b.kind+' '+b.id)
  assert.ok(k.idx.length&&k.idx.every(n=>n>=0&&n<size))
  for(let i=3;i<k.paint.length;i+=4){
   if(k.paint[i]===30)hues.add(k.paint[i-1])
  }
  indexCount+=k.idx.length
 }
 console.log('All building meshes, near + medium + far',indexCount/3,'triangles',hues.size,'window levels')
 assert.ok(hues.size>=63)
})
test('front paths and lawns remain aligned to angled houses when the atlas moves',()=>{
 const c=new Footprints({})
 const b={...orient(-32.3,21.22,.743),w:12,d:10,seed:7737,door:1.3,kind:'house'}
 const place=(x,z)=>{
  c.center.set(x,z);c.pixels.fill(0)
  plot(c.lots,c.texture.image.width,x,z,b)
  for(const d of [5.7,6.3,7.1,9.7]){
   const p=at(b,0,d)
   assert.ok(c.pavement(...p))
   assert.ok(!c.lawn(...p))
  }
  assert.ok(c.lawn(...at(b,-3.9,7.5)))
  assert.ok(!c.pavement(...at(b,4.2,7.5)))
  const [u,v]=at(b,.67,8)
  const k=(Math.floor((v-z)*4+384)*768+Math.floor((u-x)*4+384))*4
  return [...c.lots.subarray(k-8,k+8)]
 }
 assert.deepEqual(place(-32,16),place(-16,32))
 c.texture.dispose()
})
test('tire ribbons respect every axle, expire, wrap and never bridge a teleport',()=>{
 const scene=new T.Scene(),light={shared:{noiseTex:{value:null}},sky:2}
 const t=new Tracks(scene,light),collision={terrain:()=>13,at:()=>null}
 const run=spec=>{
  t.reset()
  const v={spec,y:13,yaw:Math.PI*.5,z:8,x:40,speed:16,pitch:0,turn:.1,track:'asphalt'}
  const s={vehicle:v,collision,time:2}
  const m={wheels:buildRide(spec).body.wheels}
  const view={live:new Map([[v,{m}]])}
  const step=(dx=.54)=>{v.x+=dx;s.time+=1/30;t.update(s,view)}
  step();step();step()
  assert.ok(t.count>0&&t.mesh.visible,spec.id)
  const start=t.count
  step(280)
  assert.equal(t.count,start)
  if(spec===types.suv){
   for(let k=0;k<1704;k++)step()
   assert.ok(t.count>1500&&t.next<t.count)
   assert.equal(t.geometry.drawRange.count,t.count*6)
  }
  for(const a of [t.p,t.ink,t.uv])assert.ok(a.array.every(Number.isFinite))
  s.vehicle=null;s.time+=8;t.update(s,view)
  assert.equal(t.mesh.visible,false)
  s.time=0;t.update(s,view)
  assert.equal(t.count,0)
 }
 for(const d of roster)if(!d.air&&!d.boat)run(d)
 t.mesh.material.dispose();t.geometry.dispose()
})

test('closed scenery uses outward faces and open roofs remain visible from below',()=>{
 const k=new Scenery()
 k.box(0,0,0,3,2,4,0xc3c8cc)
 assert.equal(k.idx.length,36)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3()
 for(let i=0;i<36;i+=3){
  a.fromArray(k.xyz,k.idx[i]*3)
  b.fromArray(k.xyz,k.idx[i+1]*3)
  c.fromArray(k.xyz,k.idx[i+2]*3)
  normal.crossVectors(b.sub(a),c.sub(a))
  assert.ok(a.dot(normal)>0)
 }
 const face=fixture=>{
  fixture.quad([0,0,0],[1,0,0],[1,1,0],[0,1,0],0xffff00)
  return fixture.idx
 }
 const sheet=face(new Scenery()),single=face(new Kit())
 assert.deepEqual(single,[0,1,2,0,2,3])
 assert.deepEqual(sheet,[...single,0,2,1,0,3,2])
 const tower=new Scenery()
 tower.tube([0,0,0],[0,4,0],4.3,4.9,0x334455,4,8,false)
 assert.equal(tower.idx.length,96)
})
