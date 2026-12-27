// Rebuild the human-readable record from the local release checks.
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>readFileSync(name,'utf8')
const metric=name=>JSON.parse(read('reports/'+name+'.json'))
const w=metric('world'),z=metric('registration'),photo=metric('guide')
const check=metric('placement-check'),n=metric('navigation'),travel=metric('teleports')
const h=metric('landings'),full=metric('extended'),r=metric('routes'),roads=metric('motorways')
const c=metric('compact'),m=metric('motion'),e=metric('endurance'),v=metric('vehicles')
const f=metric('flight'),s=metric('stress'),b=metric('browser'),p=metric('precision')
const info=metric('runtime'),latency=metric('pilot-latency'),a=metric('audio'),film=metric('movie')
const fmt=x=>x.toLocaleString('en-US')
const dec=(x,d=1)=>x==null?'—':x.toFixed(d)
const exact=(x,d=2)=>x.toFixed(d)
const before=metric('earlier-motion'),gesture=metric('gestures')
const earlierFps=label=>exact(before.tests.find(t=>t.label===label).fps)
const text=read('reports/tests.txt')
const tests=Number(/\btests (\d+)/.exec(text)?.[1]),pass=Number(/\bpass (\d+)/.exec(text)?.[1])
assert.ok(tests>=88&&pass===tests&&/\bfail 0\b/.test(text))
for(const audit of [check,n,b,s,e,p,gesture])assert.ok(audit.passed)
for(const audit of [check,n,c,b,s,p,v,e,m,f,a,photo,gesture]){
 for(const k of ['errors','requests','network','external'])if(audit[k])assert.equal(audit[k].length,0)
}
assert.ok(check.sourceMatches)
assert.equal(c.size,statSync('dist/pubg-replication.html').size)
assert.ok(c.size<1000000&&c.states.includes('Gliding')&&c.states.includes('On foot'))
assert.equal(v.models.length,w.vehicles.types)
assert.ok(v.models.every(d=>d.rendered&&d.finite&&!d.glError))
assert.equal(travel.failures,0)
assert.equal(full.attempts,250000)
for(const x of [h,full])for(const k of ['under','overlap','locked','nonfinite'])assert.equal(x[k],0)
assert.equal(r.runs,r.finish)
assert.equal(roads.blocks.length,0)
assert.ok(roads.trials.every(t=>t.passed===t.drives&&t.drives===r.runs))
assert.ok(!s.traverse.gaps.length&&!s.traverse.mismatch&&s.recovered)
assert.ok(!a.liveOutput&&a.levels.paused.rms<.000002&&a.levels.muted.rms<.000002)
assert.ok(a.levels.on.rms>.012&&a.levels.unmuted.rms>.012&&a.levels.resumed.rms>.012)
assert.ok(film.frames===3600&&film.video.packetCount===film.frames&&film.checks.frames===54&&film.audio.packetCount>2500)
assert.equal(photo.groups.Vehicles,v.models.length)
assert.ok(!gesture.liveOutput&&gesture.contexts===1&&gesture.before[0]===0)
assert.ok(gesture.earlyUnmute===0&&gesture.rms.resume>0&&gesture.rms.unmuteDuringPause===0)
assert.ok(a.channels===2&&a.shore.right.east>a.shore.left.east&&a.shore.left.west>a.shore.right.west)
assert.ok(film.audio.channels===2&&film.audio.decoded.sideRms>.001&&film.audio.decoded.perShot.length===18)
assert.ok(film.audio.decoded.perShot.every(pair=>pair.every(n=>n>0)))
const pairs=photo.groups['Before & after']
const [entrance,cruise]=[f.states.find(t=>t.s==='EXITING_AIRPLANE'),f.states.find(t=>t.s==='ON_FOOT')]
const totals=roads.trials.reduce((t,v)=>[t[0]+v.drives,t[1]+v.km],[0,0])
const t=w.vehicles
const typical=['AIRPLANE','FREEFALL','PARACHUTE_OPENING','PARACHUTING','ON_FOOT','city low','city medium','city high','city ultra','bridge high','forest high']
const labels=['Transport','Freefall','Inflation','Glide','On foot','Town','Town','Town','Town','Bridge','Woods']
const rows=typical.map((k,i)=>{
 const x=f.metrics[k]
 const mode=x.modes.map(y=>y.replace('  ·  ',' ')).join(', ')
 return '| '+[labels[i],mode,x.frames,dec(x.meanFps),dec(x.p95Ms),Math.round(x.meanCalls),fmt(Math.round(x.meanTris)),Math.round(x.meanTiles),dec(x.p95StreamMs,2),dec(x.peakEstimatedAssetsMiB)].join(' | ')+' |'
}).join('\n')
const fpsRange=ts=>[Math.min(...ts.map(i=>i.fps)),Math.max(...ts.map(i=>i.fps))].map(t=>dec(t)).join('–')
const peak=k=>Math.max(...Object.values(f.metrics).map(x=>x[k]))
const gpu=(/Renderer: (.*?),/.exec(f.info.gpu)?.[1]||f.info.gpu)
const stream=s.traverse
const bench=m.tests.map(x=>'| '+[x.label,dec(x.ms/1000,2),x.frames,dec(x.fps),dec(x.p95),dec(x.worst),x.over50].join(' | ')+' |').join('\n')
const set=Object.values(a.segments)
const levels=set.flatMap(i=>[i.dBFS,i.right.dBFS])
const quiet=Math.min(...levels),loud=Math.max(...levels)
const ratio=(a,b)=>exact(20*Math.log10(a/b),1)
const output=`# PUBG Replication · Verification

This report covers the local, offline build. Full benchmark captures stay in the local reports directory. To regenerate the game use \`npm ci\` and \`npm run build\`. See the [reproduction commands](GUIDE.md#source-and-reproduction).

[Explore the field guide](reports/lighting.html) · [Inspect buildings against the supplied image](reports/placement.html) · [See the original map and confirmation panel](reports/map.png) · [Review the rooftop flight](reports/rooftop.jpg)

## Playable build

The [standalone game](dist/PUBG%20Replication.html) is ${fmt(statSync('dist/PUBG Replication.html').size)} bytes. The conversation edition is ${fmt(c.size)} bytes. It uses the same simulation, map, buildings and collision geometry with smaller textures and a simplified character mesh.

- The [${tests} automated tests](reports/tests.txt) passed. The [desktop and touch browser checks](reports/browser.json) exercised launch, camera drag and zoom, freefall, deployment, landing, map, pause, movement, graphics settings, focus changes, restart, teardown and fallbacks. Chrome ran headlessly with network and sound output disabled.
- The [compact build](reports/compact.json) ran inside an iframe with scripts enabled and an opaque origin. The test used the keyboard, pointer, image samples and screen-reader status. It switched to the cargo hold and overhead view, changed the sky, jumped, deployed the canopy, opened the map, cancelled one selection, confirmed another, walked, lifted off by helicopter, restarted and took over the cargo plane. This test disabled the live audio API. The full game has a separate sound check.
- The [real-time flight](reports/flight.json) began at 1,500 m. The test pressed F at ${exact(entrance.at)} s. The canopy opened automatically, and the player reached the on-foot state at ${exact(cruise.at)} s. The route was continuous with no teleport.
- The [precision flight](reports/precision.json) used simulated keyboard and mouse events in real time. It marked a ${p.roof.floors}-storey apartment building, landed ${exact(p.metersFromPin,3)} m from the marker and walked ${exact(p.roofWalkM)} m on the roof. The longest gap between control samples within the final 25 m was ${fmt(Math.round(p.pilotUpdateGapsSec.last25m.max*1000))} ms.
- A separate [timing experiment](reports/pilot-latency.json) used ${latency.attemptsPerCase} paired seeds. All three regular steering schedules landed within 3 m on all trials. Artificially holding controls for 38 or 90 additional simulation ticks brought that count to ${latency.cases[3].withinTarget} and ${latency.cases[4].withinTarget} respectively. These trials measure sensitivity to late input.

## World and map

The [survey](reports/world.json) covers an 8,000 × 8,000 m square. It measures ${exact(w.surface.landKm2,4)} km² above sea level and ${exact(w.surface.waterKm2,4)} km² of water. The highest sample is ${exact(w.surface.elevationsM[1],3)} m. The game keeps a ${fmt(w.grid.samplesPerAxis)} × ${fmt(w.grid.samplesPerAxis)} height grid, with ${w.grid.spacingM} m between samples. The [navigation run](reports/navigation.json) tested both layers, grid intersections, right-click pins, pinch zoom, travel during deployment, swimming and four touch layouts. Both maps display the [uploaded artwork](assets/map.webp).

The [registration check](reports/registration.json) measures the relationship between the chart and this game's geometry. One pixel represents about ${dec(z.metersPerPixel,2)} m. A conservative land and water test agreed with the sign of terrain height for ${z.colorCheck.agreementPct}% of ${fmt(z.colorCheck.attempts)} samples. This excludes the border and ambiguous colors. The percentage only measures that classification.

- ${fmt(z.placementsOffsetM.count)} of ${fmt(z.candidates)} likely building marks have individual buildings. ${fmt(z.coincident)} share the precise detected center. The mean and largest shifts were ${z.placementsOffsetM.mean} m and ${z.placementsOffsetM.max} m.
- Of the ${z.candidateCentersWithoutOwnBuilding} marks without their own building, ${z.withinOnePixel} are inside or within a pixel of another footprint or landmark. The [comparison tool](reports/placement-check.json) checked all ${check.districts.length||w.districts.length} districts. It opens at School. Choose **Chart only** to isolate the artwork or **Inspect unmatched marks** to review the remaining positions.
- ${w.buildings.byOrigin.landmark} authored landmark buildings and ${w.buildings.byOrigin.inferred} inferred buildings bring the count to **${fmt(w.buildings.total)} primary structures** including ruins. The survey also counts ${fmt(w.vegetation.trees)} trees, ${w.fields} fields, ${fmt(w.props.byType.hay)} hay rolls, ${fmt(w.vegetation.plantedShrubs)} garden shrubs and ${fmt(w.vegetation.fieldHedges)} hedgerow plants.
- The [${fmt(travel.total)} destination checks](reports/teleports.json) covered every primary structure, obstacles, vehicle roofs, tile edges, bridges and water. ${fmt(travel.shifted)} targets moved for clearance, up to ${exact(travel.maxShiftM,3)} m. The test found no failed resolutions, invalid positions or unstable arrivals. The sample deliberately overweights obstacles.
- The [extended landing sweep](reports/extended.json) simulated ${fmt(full.attempts)} short final approaches, including the [first ${fmt(h.attempts)}](reports/landings.json). It counted ${fmt(full.transitions.LANDING)} land and ${fmt(full.transitions.SWIMMING)} swimming transitions. No non-finite positions, overlaps, locked cases or below-surface arrivals were detected in that sample.

### Exploring on foot

The entry tests traversed ${fmt(w.buildings.total)} building entrances, ${fmt(w.buildings.internalFlights)} internal stair flights, ${w.buildings.externalFlights} external stair flights and ${w.buildings.balconies} balcony thresholds. Dedicated cases exercised the control tower and four lighthouse spirals, Shelter, the hospital, both container ports, jetties, roofs, water, slopes, fences and stairs. The [walking route sweep](reports/routes.json) traversed all ${r.paths} road and bridge paths both ways. ${r.finish} of ${r.runs} traversals reached the other end.

To repeat the [School tour](reports/school.jpg), open the map with M and zoom in on School in E4. Select **Streets** and teleport to the courtyard between the wings. Follow a corridor to the stairs and climb to the roof. Return through the courtyard for the empty pool and the gym behind the school.

## Vehicles and water

[Vehicle controls](reports/vehicles.json) were exercised using the in-game selector for all ${t.types} models. The world has ${t.categories.Land} land types including the amphibious carrier, ${t.categories.Water} boats and personal watercraft, and ${t.categories.Air} aircraft. The ${t.parked} initial vehicles include ${t.street} along streets and ${t.reserved} at dedicated sites. Deterministic tests also cover leaving, reboarding, land and water transitions, landing, takeoff, gear retraction, parachute exits, reseating after fast travel and a fleet reset.

The [road controller](reports/motorways.json) traversed each of the ${roads.polylines} paths in both directions in a sedan, motorcycle, 6×6 and island bus. All ${totals[0]} traversals finished with no obstructions reported across approximately ${fmt(Math.round(totals[1]))} km of routes, including ${z.bridges} crossings. This is a centerline test. It does not cover every possible off-road path.

The rendering tests check the mirror camera, submerged clipping, water visibility, hull motion, propeller wash and glass layering. Hull pitch and roll are tested against the same seven wave components used by the shader. The [motion report](reports/motion.json) replays wet and dusk street camera turns twice. The [endurance run](reports/endurance.json) measures ${e.runs.length} passes across boats, the wet-road coupe, helicopter and transport views for a range of ${fpsRange(e.runs)} FPS.

## Sound and visual evidence

- The [sound check](reports/audio.json) used a stereo 48 kHz offline audio context and measured ${set.length} segments covering the plane, wind, canopy opening, steps, swimming and every vehicle type. Signal levels ranged from ${quiet} to ${loud} dBFS RMS. After the gain fades, mute and pause measured ${a.levels.muted.rms} and ${a.levels.paused.rms} RMS. Unmute and resume returned nonzero signals. The test kept the listener at the southern beach and turned the camera 180°. The right channel was ${ratio(a.shore.right.east,a.shore.left.east)} dB louder looking east. Looking west, the left channel was ${ratio(a.shore.left.west,a.shore.right.west)} dB louder.
- The [input check](reports/gestures.json) loaded the ordinary standalone file and replaced the browser audio constructor with an offline buffer before startup. It confirmed that no context was created before a gesture. One gesture enabled the mix. Keyboard mute, the pause screen and help all reduced the mix to zero. Unmuting while paused produced zero output until play resumed. No samples were sent to speakers. The checks verify the signal and controls. Device routing, perceived loudness and fidelity were not judged by listening.
- The [field guide](reports/lighting.html) contains ${photo.photos} unique captures. ${pairs} comparison pairs match camera positions to within a millimetre, with the same orientation and 1,280 × 720 viewport. The guide also shows four lighting conditions, an exterior and a first-person view for each vehicle, and map locations. The [layout check](reports/guide.json) decodes all images and exercises navigation and comparison controls at ${photo.layouts.length} viewport sizes.
- The [44-view contact sheet](reports/review.jpg) and field guide use scripted camera positions and the real in-game renderer. The optional film uses the same renderer at a manually stepped clock. The [file check](reports/movie.json) counted ${fmt(film.frames)} encoded H.264 frames at ${film.width} × ${film.height}, ${film.fps} FPS and a stereo AAC track. It compared ${film.checks.frames} decoded frames with the source captures while paused. A separate decode read all ${fmt(film.audio.decoded.samplesPerChannel)} samples per channel, including AAC padding, into memory. Each of the ${film.audio.decoded.perShot.length} shots had a signal in both channels. The highest absolute sample was ${exact(film.audio.decoded.peak,3)} of 1. The movie is distributed separately from the source archive.

## Performance

The real-time tests used [Chrome ${info.engine}](reports/runtime.json) with WebGL 2 on ${gpu} through ANGLE Metal. The standalone [flight sample](reports/flight.json) used a 1,280 × 720 viewport and reported a first frame after ${exact(f.ready/1000,3)} s. Auto can change quality during a flight. The additional comparison locations use fixed presets. The results describe individual runs on this computer with audio output disabled. The frame timings were collected before the stereo sound update using the same renderer. Background work, browser power limits and the conversation host can affect the result.

| Scene | Mode and buffer | Frames | Mean FPS | Frame p95 ms | Draws | Triangles | Tiles | Stream p95 ms | Peak MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${rows}

The [second run](reports/motion.json) uses Ultra at ${m.host.resolution.join(' × ')}. It changes location, camera, lighting or vehicle before each sample. The frame times use requestAnimationFrame intervals.

| View | Seconds | Frames | Mean FPS | Frame p95 ms | Worst ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
${bench}

An [earlier run before the last rendering changes](reports/earlier-motion.json) measured ${earlierFps('wet street')} FPS on the wet street and ${earlierFps('dusk town lights')} FPS in the dusk town at the same resolution. The workload on this computer can vary, so the two runs cannot isolate the effect of individual optimizations.

The original desktop targets were 60 FPS with a 30 FPS fallback, approximately 2 ms per frame for streaming, fewer than 200 draws, 300,000 to 1,000,000 triangles and about 128 MiB of graphics resources. Draws, triangles and visible tiles are means. Render totals include shadow, reflection and post-processing work. Memory figures estimate geometry buffers, textures, the shadow map and render targets. The largest estimate in the flight table was ${dec(peak('peakEstimatedAssetsMiB'))} MiB. Complex views can exceed the initial triangle and memory budgets. The estimate excludes browser and driver overhead.

### Streaming and recovery

The game streams ${fmt(w.grid.sectors)} sectors, ${w.grid.sectorM} m per side. A worker assembles meshes with 8, 16, 32 or 64 subdivisions per side. A coarse island stays visible throughout. Priority includes the camera view, player position, predicted descent and image scale. Stale work is discarded. A time-sliced fallback handles workers being unavailable.

The [rapid traversal](reports/stress.json) sampled ${stream.stops} positions across both diagonals and ${fmt(stream.allVisible)} visible-sector checks. It found ${stream.gaps.length} gaps and ${stream.mismatch} mismatches. Main-thread streaming cost averaged ${exact(stream.work.mean)} ms with a 95th percentile of ${exact(stream.work.p95)} ms and a maximum of ${exact(stream.work.max)} ms during these jumps. The test repeated ${s.roundTrips.length} long round trips, drained queued work, and verified recovery from WebGL context loss. At the end of the last round trip it recorded ${s.roundTrips.at(-1).geo} geometries, ${s.roundTrips.at(-1).tex} textures and ${s.roundTrips.at(-1).programs} shader programs. The browser test also restarted the flight twelve times.

## Limits

The supplied chart defines the plan view. Elevations, individual 3D models, interiors and road widths are estimates. Higher placement fidelity would require a matching elevation grid, surveyed footprints, floor plans or additional user-supplied models. See the [visual references](REFERENCES.md) and [credits](CREDITS.md). The game has four manually selected skies, representative interiors, simplified collision on decorative objects and approximate flight and water physics. Rapid relocation may briefly reveal changes in detail. It is a single-player exploration simulator without combat, AI traffic or multiplayer.`
assert.ok(!/(?:undefined|NaN)/.test(output))
writeFileSync('VERIFICATION.md',output+'\n')
console.log('Verified',tests,'tests,',fmt(full.attempts),'landings,',v.models.length,'models,',photo.photos,'captures')
