import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {exhaustUniforms,positionExhaust} from '../src/heat.js'
import {reflectedView,waterTiles} from '../src/optics.js'
import {WaterVisibility} from '../src/glints.js'
import {floatHull} from '../src/buoyancy.js'
import {types} from '../src/vehicles.js'
import {waveGrid,spectrum} from '../src/waves.js'
import {weather,vapor} from '../src/clouds.js'
import {bubbles} from '../src/foam.js'
import {Keel} from '../src/keel.js'
import {afterWater} from '../src/daylight.js'
import {setSky,skies} from '../src/conditions.js'
import {digits,fromText,toText} from '../src/base85.js'

test('the reflection camera mirrors the actual eye and clips only the submerged half-space',()=>{
 const src=new T.PerspectiveCamera(67,16/9,.07,45000)
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 for(const h of [.19,1.7,52,156]){
  src.position.set(14,h,3)
  src.lookAt(0,0,-59);src.updateMatrixWorld()
  assert.ok(reflectedView(src,mirror,matrix))
  assert.ok(mirror.position.distanceTo(new T.Vector3(14,-h,3))<1e-7)
  const project=y=>new T.Vector3(0,y,-59).applyMatrix4(matrix)
  assert.ok(Math.abs(project(0).z+1)<1e-6)
  assert.ok(project(1).z>-1&&project(-1).z< -1)
  const product=new T.Matrix4().multiplyMatrices(mirror.projectionMatrix,mirror.projectionMatrixInverse)
  assert.ok(product.elements.every((x,i)=>Math.abs(x-+(i%5===0))<1e-6))
 }
})

test('the water visibility index includes tiny inlets and both sides of terrain seams',()=>{
 const field=new Float32Array(2049*2049).fill(6)
 assert.equal(waterTiles(field).length,0)
 field[16*2049+16]=.24
 field[field.length-1]=-.1
 const tiles=waterTiles(field)
 assert.equal(tiles.length,10)
 assert.ok(tiles.includes(3968.75))
 const geo=waveGrid()
 geo.computeBoundingSphere()
 assert.ok(geo.boundingSphere.radius>15000)
 assert.ok(geo.index.array.every(n=>n<geo.attributes.position.count))
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
 assert.equal(spectrum.length,7)
 assert.ok(spectrum.every(([period,amplitude])=>amplitude>0&&amplitude/period<.02))
 geo.dispose()
})

test('weather, foam and the volume texture are deterministic and non-uniform',()=>{
 for(const build of [weather,vapor,bubbles]){
  const a=build(),b=build(),data=a.image.data
  assert.deepEqual(data,b.image.data)
  assert.ok(data.length>=65536&&data.some(n=>n<44)&&data.some(n=>n>175),build.name)
  assert.equal(a.wrapS,T.RepeatWrapping)
  assert.equal(a.wrapT,T.RepeatWrapping)
  a.dispose();b.dispose()
 }
})

test('the boat wake curves, ages and resets on abrupt relocation',()=>{
 const u={},keel=new Keel(u)
 const v={spec:{width:2,length:6},speed:18,yaw:0,x:0,z:0,swimming:true}
 const sim={time:0,x:0,z:0,vehicle:v}
 for(let j=0;j<900;j++){
  sim.time=j/60
  v.yaw+=.0063
  sim.x=v.x+=Math.sin(v.yaw)*.3
  sim.z=v.z-=Math.cos(v.yaw)*.3
  keel.sample(sim)
 }
 assert.ok(keel.samples.length>35&&keel.samples.length<=175)
 assert.ok(keel.samples.at(-1).t>sim.time-7)
 assert.ok(keel.geometry.drawRange.count<=keel.geometry.index.count)
 assert.ok(keel.vertices.array.every(Number.isFinite)&&keel.data.array.every(Number.isFinite))
 sim.x=v.x=2067;sim.z=v.z=-1392
 keel.sample(sim)
 assert.equal(keel.samples.length,1)
 sim.time+=9;sim.vehicle=null;keel.sample(sim)
 assert.equal(u.washExtent.value.w,0)
 keel.dispose()
})

test('sun, ground projection and shared shader state agree in all four atmospheres',()=>{
 const ambient=new T.HemisphereLight()
 const sun=new T.DirectionalLight()
 const light={ambient,sun,renderer:{shadowMap:{needsUpdate:false}},shared:{sun:{value:new T.Vector3()},skyMood:{value:new T.Vector3()}},
   up:new T.Vector3(),right:new T.Vector3(.43,0,.69).normalize()}
 for(let i=0;i<skies.length;i++){
  setSky(light,i)
  const ray=light.shared.sun.value
  assert.ok(Math.abs(ray.length()-1)<1e-6&&ray.y>0)
  assert.ok(Math.abs(light.up.dot(ray))<1e-6)
  assert.ok(Math.abs(light.right.dot(ray))<1e-6)
  assert.equal(light.shared.skyMood.value.toArray().reduce((a,b)=>a+b),i?1:0)
  assert.equal(sun.intensity,skies[i].lux)
  assert.ok(light.renderer.shadowMap.needsUpdate)
 }
 setSky(light,0)
 assert.equal(light.sky,0)
})

test('compact binary packing handles every tail length and is safe inside script text',()=>{
 assert.equal(new Set(digits).size,85)
 assert.ok(!/[<>&"'\\/]/.test(digits))
 for(let n=0;n<=1024;n++){
  const bytes=Uint8Array.from({length:n},(_,i)=>(n*47+i*53)%256)
  assert.deepEqual(fromText(toText(bytes),n,digits),bytes)
 }
 assert.throws(()=>fromText('x',5,digits))
})

test('the playable preview fits the upload limit and its script decodes losslessly',()=>{
 const src=readFileSync('dist/pubg-replication.html','utf8')
 const match=src.match(/data-size="(\d+)" data-digits="([^"]+)">([^<]+)<\/script>/)
 assert.ok(match)
 const decoded=fromText(match[3],+match[1],match[2])
 const js=gunzipSync(decoded).toString()
 assert.ok(Buffer.byteLength(src)<1000000)
 assert.ok(js.includes('data:image/webp;base64,'+readFileSync('assets/map.webp').toString('base64')))
 assert.ok(!js.includes('window.ks='))
})

test('exhaust follows all four outlets through a bank and switches off with distance',()=>{
 const camera=new T.PerspectiveCamera(60,1.6,.1,41000)
 camera.position.set(523,461,1462);camera.lookAt(481,430,1408);camera.updateMatrixWorld()
 const carrier=new T.Group(),group=new T.Group(),u=exhaustUniforms()
 carrier.add(group);carrier.rotation.set(.14,1.37,-.36,'YXZ')
 carrier.position.set(485,440,1420);group.rotation.y=-Math.PI/2
 const props=[-11.45,-5.82,5.82,11.45].map(x=>({position:new T.Vector3(x,2,-6)}))
 const plane={group,props}
 assert.equal(positionExhaust(u,camera,plane,.83),.83)
 const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,group.matrixWorld)
 for(let i=0;i<4;i++){
  const target=props[i].position.clone().add(new T.Vector3(0,0,7.622)).applyMatrix4(m)
  assert.ok(u.outlet.value[i].distanceTo(target)<1e-6)
 }
 const {x,y,z}=u.exhaustAxis.value
 assert.ok(Math.abs(Math.hypot(x,y,z)-1)<1e-7)
 carrier.position.y-=190
 assert.equal(positionExhaust(u,camera,plane,.9),0)
 assert.equal(u.exhaustAxis.value.w,0)
 assert.equal(positionExhaust(u,camera,null,1),0)
})

test('rotor wash trails a low helicopter, weakens at height, and ends on landing or exit',()=>{
 const u={},k=new Keel(u)
 const v={spec:{rotor:true},airborne:true,y:2,x:1,z:6,speed:0,yaw:Math.PI*.5}
 const s={time:1,vehicle:v}
 const p=u.rotor.value
 k.sample(s)
 assert.ok(p.x===1&&p.y===6&&p.w>.9&&p.z>4)
 const width=p.z
 v.speed=13;v.y=9
 k.sample(s)
 assert.ok(p.x<1&&Math.abs(p.y-6)<.0001&&p.z>width&&p.w<.61&&p.w>.28)
 v.y=18;k.sample(s);assert.equal(p.w,0)
 v.y=1;v.airborne=false;k.sample(s);assert.equal(p.w,0)
 v.airborne=true;k.sample(s);assert.ok(p.w>0)
 s.vehicle=null;k.sample(s);assert.equal(p.w,0)
 k.dispose()
})

test('translucent glass moves after sea rendering and stays visible to planar and box reflections',()=>{
 const o=new T.Mesh()
 o.layers.enable(2)
 afterWater(o);assert.equal(o.layers.mask,5)
 o.material.transparent=true
 afterWater(o);assert.equal(o.layers.mask,5)
 o.material.depthWrite=false
 afterWater(o);afterWater(o)
 assert.equal(o.layers.mask,14)
 const wake=new T.Mesh(o.geometry,o.material)
 wake.layers.set(1);afterWater(wake);assert.equal(wake.layers.mask,2)
 o.geometry.dispose();o.material.dispose()
})

// Compare the exact filtered height to a direct integration of the shader's
// wavelengths across the waterplane in both principal directions.
test('buoyancy follows the seven sea phases and the real heading of each hull',()=>{
 const x=-1317,z=1601,time=389.114
 for(const id of ['jetski','rib','launch','cabin','float','carrier']){
  const spec=types[id]
  for(const yaw of [0,.725,1.5707963,-2.81]){
   const v={spec,yaw,speed:0},c=Math.sin(yaw),s=-Math.cos(yaw)
   const result=floatHull(v,time,x,z,24),n=32
   let reference=0
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const u=((i+.5)/n-.5)*spec.length*.812,w=((j+.5)/n-.5)*spec.width*.784
    const a=x+u*c-w*s,b=z+u*s+w*c
    for(const [length,amp,angle,seed] of spectrum){
     const r=x=>Number(x.toFixed(6)),k=Math.PI*2/length,omega=r(Math.sqrt(9.81*k))
     const response=1/Math.sqrt(1+(omega/(5.22+4.93/spec.length))**4)
     reference+=response*amp*Math.sin(a*r(k*Math.cos(angle))+b*r(k*Math.sin(angle))-time*omega+seed)/(n*n)
    }
   }
   assert.ok(Math.abs(result.rise-reference)<.00021,id)
   const before={...result}
   const h=.001
   function sample(a,b){return floatHull(v,time,x+a*h,z+b*h,24).rise}
   assert.ok(Math.abs(before.pitch-(sample(c,s)-sample(-c,-s))/(2*h))<1e-6)
   assert.ok(Math.abs(before.roll+(sample(-s,c)-sample(s,-c))/(2*h))<1e-6)
   assert.deepEqual(floatHull(v,time,x,z,-1),{rise:0,pitch:0,roll:0})
  }
 }
})

test('an occluded water pass is skipped only after a completed query in a stable view',()=>{
 const camera=new T.PerspectiveCamera(58,1.5,1,4000),sea={}
 let available=false,answer=false,open=false,deleted=0
 const gl={ANY_SAMPLES_PASSED:1,QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,isContextLost:()=>false,
  createQuery:()=>({}),deleteQuery:()=>deleted++,
  beginQuery(){assert.equal(open,false);open=true},
  endQuery(){assert.ok(open);open=false},
  getQueryParameter(q,k){
   assert.ok(!open&&q)
   if(k===2)return available
   assert.equal(k,3);assert.ok(available)
   return answer
  }}
 const w=new WaterVisibility({getContext:()=>gl},sea)
 function draw(near=true){
  const hidden=w.test(camera,near)
  sea.onBeforeRender();sea.onAfterRender()
  assert.ok(!open)
  return hidden
 }
 assert.ok(!draw())
 assert.ok(!draw())
 available=true
 assert.ok(draw())
 assert.ok(!draw(false),'shoreline is never suppressed')
 assert.ok(draw())
 camera.position.x+=9;assert.ok(!draw(),'teleport')
 assert.ok(draw())
 camera.rotateY(.74);assert.ok(!draw(),'corner')
 assert.ok(draw())
 camera.fov=77;assert.ok(!draw(),'new lens')
 assert.ok(draw())
 answer=true;assert.ok(!draw(),'water visible again')
 w.reset()
 assert.ok(!draw(),'restoration should forget old queries')
 w.dispose()
 assert.equal(deleted,1)
})
