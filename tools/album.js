// Self-contained guide. Every picture is drawn by a real offline game build.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {roster} from '../src/vehicles.js'
import {atlas,gridName} from '../src/plan.js'
import assert from 'node:assert/strict'

const output='reports/lighting.html'
const read=file=>readFileSync(file,'utf8')
const map='data:image/webp;base64,'+readFileSync('assets/map.webp').toString('base64')
const numbers=JSON.parse(read('reports/world.json')).vehicles
const guide={groups:{},baseline:{}}
if(!existsSync('scratch/before/frames.json')&&existsSync(output)){
 const marker='<script type="application/json" id="data">'
 const str=read(output)
 const start=str.indexOf(marker)+marker.length
 guide.baseline=JSON.parse(str.slice(start,str.indexOf('</script>',start))).baseline
}

const cache=new Map()
const file=key=>'scratch/'+key+'.png'
async function encode(key,thumb=false){
 const image=sharp(file(key))
 if(thumb)image.resize(224,126)
 return 'data:image/jpeg;base64,'+(await image.jpeg({quality:thumb?78:89,chromaSubsampling:thumb?'4:2:0':'4:4:4'}).toBuffer()).toString('base64')
}
async function capture(key){
 const [folder,name]=key.split('/')
 const meta=JSON.parse(read('scratch/'+folder+'/frames.json'))
 assert.equal(meta.errors.length,0);assert.equal(meta.width,1280);assert.equal(meta.height,720)
 assert.equal(meta.quality,3)
 const pose=meta.frames[name]
 assert.ok(pose,key)
 const [x,,z]=pose.pos
 return {src:await encode(key),x:Math.round(x),z:Math.round(z),g:gridName(x,z),
   u:+(100*atlas(x)/1008).toFixed(3),v:+(100*atlas(z)/1008).toFixed(3),pos:pose.pos,view:pose.view}
}
const frame=key=>{
 if(!cache.has(key))cache.set(key,capture(key))
 return cache.get(key)
}
const pair=async (a,b)=>{
 for(const field of ['pos','view']){
  const error=Math.hypot(...a[field].map((n,i)=>n-b[field][i]))
  assert.ok(error<.001,'Unmatched cameras at '+[a.x,a.z]+' '+field+' '+error)
 }
}
async function add(category,name,caption,files,before){
 const frames=await Promise.all(files.map(frame))
 const thumb=await encode(files[0],true)
 if(before){
   guide.baseline[before]??=await frame(before)
   await pair(guide.baseline[before],frames[0])
 }else if(frames.length===4)for(const f of frames.slice(1))await pair(f,frames[0])
 ;(guide.groups[category]??=[]).push({name,caption,thumb,frames,before})
}

const journey=[
 ['daytrip/mainland','Approaching the mainland','Press O above the coast to look straight down. Drag to rotate around the plane.'],
 ['sunset/toward','Evening flight','Press T once from daylight. Turn the camera toward the sun as the aircraft crosses the water.'],
 ['daytrip/town','Over Pochinki','From the southern fields, follow the road north to the roofs in the town center.'],
 ['daytrip/northbank','The river crossing','Stay aboard until the plane reaches the river north of School.'],
 ['driving/transport-deck','On the flight deck','Press E aboard the transport to take the controls, then V to look out over the nose.'],
 ['daytrip/valley','Above the strait','Look west from the south coast to see the bridge linking the mainland to Sosnovka.'],
 ['daytrip/baler','Harvest rows','Walk into the wheat south of town. The tractor lines continue through the fields to the hedges.'],
 ['daytrip/shop','The neighborhood market','Follow the shop signs on the side streets of Pochinki.'],
 ['daytrip/suburban','At the crossroads','Follow the paved road past the gardens and the edge of town.'],
 ['raindrops/coupe-slide','A wet corner','Switch to After rain with T. Brake through a turn to see the tires trace the car’s path.'],
 ['daytrip/school','School courtyard','Enter the central block. The corridors lead to classrooms, stairs and a roof overlooking the courtyard.'],
 ['daytrip/classroom','At the blackboard','Use V to look between the rows of desks from first person.'],
 ['daytrip/gym','Afternoon practice','Look for the gymnasium behind the main building.'],
 ['sunset/lowSun','The northern river','From the ridge, follow both riverbanks toward the western port.'],
 ['sunset/pierhead','Last light at Ferry Pier','Open the vehicle menu with B and choose a boat, or walk to the docks and press E.'],
 ['harbor/launch-eye','At the helm','The depth plot follows the seabed ahead of the boat as the bow rises and falls.'],
 ['harbor/heli-hover','Over the water','Use Space to lift the helicopter above the coastline. C brings it back down.'],
 ['streetlights/control','Sosnovka control tower','Climb the interior stairs to the observation deck above the airstrip.'],
 ['streetlights/gates','The evening runway','At blue hour, use the runway lights to line up for a landing.'],
 ['sunset/ferry','Homeward','Press I to hide the flight instruments on screen. Press it again to bring them back.']
]
for(const [key,name,caption] of journey)await add('Island',name,caption,[key])

for(const [name,title,text] of [
 ['flight','First flight','Compare the horizon, low clouds and color of the aircraft skin before jumping.'],
 ['mainland','Fields from above','Follow the shadow of the clouds across the headlands.'],
 ['beach','At the waterline','Watch the reflection on the waves and wet sand as the sun moves lower.'],
 ['village','Town after dark','Streetlights, lit windows and the last light on the hills come into view at blue hour.'],
 ['route','Pochinki streets','After rain, sky reflections appear in the wheel tracks and shallow puddles.'],
 ['descent','Final approach','Use the lights down both edges of the runway to judge distance at dusk.'],
 ['summit','Stalber ridge','Compare the light on the near slope and the haze over the cooling towers.']
])await add('Lighting',title,text,[0,1,2,3].map(s=>'time'+s+'/'+name))

const variants={coupe:'leaving/coupe',bus:'busline/bus-back',pickup:'leaving/pickup',quad:'leaving/quad',
 rickshaw:'leaving/rickshaw',sidecar:'leaving/sidecar',scooter:'leaving/scooter',cycle:'leaving/cycle',
 buggy:'leaving/buggy',truck:'leaving/truck',bike:'raindrops/bike-turn',jetski:'harbor/jetski-arc',rib:'harbor/rib-side',
 launch:'harbor/launch-arc',cabin:'harbor/cabin-turn',heli:'driving/heli-flight',glider:'driving/glider-flight',
 transport:'driving/transport-aero'}
const interiors={sedan:'raindrops/sedan-eye',suv:'raindrops/suv-eye',launch:'harbor/launch-eye',cabin:'harbor/cabin-eye',coupe:'driving/coupe-eye',heli:'harbor/heli-deck'}
for(const d of roster){
 const out=variants[d.id]||'autos/'+d.id
 const inside=interiors[d.id]||'cabins/'+d.id+(d.air?'-deck':'-eye')
 const tip=d.rotor?'Use Space to lift off and C to descend.':d.air?'Use W to accelerate and Space to climb.':d.boat?'Steer with A and D. Release the throttle near shore.':d.amphibious?'Drive from a gentle beach directly into the sea.':d.id==='cycle'?'Use W to pedal and Shift to sprint.':'Press B to select one or walk up and press E.'
 const count=numbers.models[d.name]
 assert.ok(count>0)
 await add('Vehicles',d.name,d.group+'  ·  '+count+' on the island  ·  '+tip,[out,inside])
}

const compare=[
 ['flight','Above the island','Clouds now pass between the plane and the island. Look for the openings around the coast.'],
 ['overhead','Sosnovka from above','Compare the runway, the treetops and the shallow strip of water along the beaches.'],
 ['bank','Crossing the strait','Watch the changes to the metal fuselage, reflections and haze over the water.'],
 ['fields','Farms and field boundaries','Follow the hedgerows and tractor tracks from the aircraft.'],
 ['flyover','The central valley','The roads, fields and tree cover continue to the far bank of the river.'],
 ['wash','Shore break','Compare the edge of the foam and the reflections left on the wet sand.'],
 ['pier','Below the pier','Look at the timber reflections and the water around the swimmer.'],
 ['school','School entrance','Compare the brickwork, windows and the shadows under the roofline.'],
 ['classroom','Light in the classroom','Inspect the contact shadows under the desks and the light falling on the wall.'],
 ['village','The rooftops of Pochinki','Garden paths, hedges and side streets connect the houses.'],
 ['city','At street level','Compare the balconies, facade details, ground cover and shadows around the character.'],
 ['summit','On the ridge','Compare near and distant trees and look for the far skyline.'],
 ['forest','Below the canopy','Look at the broken shadows between the trees, the bark and the grass.'],
 ['port','Georgopol docks','Inspect the building facades, road surface and shipping containers.']
]
for(const [key,title,text] of compare){
 const old=['bank','fields','flyover','overhead'].includes(key)?'planeBefore/':'before/'
 await add('Before & after',title,text,['matched/'+key],old+key)
}
const html=read('tools/field-guide.html').replace('__CHART__',()=>map)
 .replace('__DATA__',()=>JSON.stringify(guide).replaceAll('<','\\u003c'))
writeFileSync(output,html)
console.log(output,Buffer.byteLength(html),'bytes')
for(const [label,scenes] of Object.entries(guide.groups))console.log(label,scenes.length)
