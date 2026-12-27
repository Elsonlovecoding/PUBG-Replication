# PUBG Replication · Player and developer guide

Open **[docs/game.html](docs/game.html)** in a recent browser with WebGL 2 and graphics acceleration. All of the game data is embedded, so a server, account and internet connection are unnecessary. The smaller conversation edition uses the same map, collision and simulation with reduced textures and a lighter player mesh.

This is a single-player exploration game built around the supplied [map.webp](assets/map.webp). The overview uses that image as its base layer. The 3D environment interprets the features visible on the chart. It has estimated elevations and individual building models made for this project.

Open [the launch page](docs/index.html) in a browser to view the [30-second trailer](docs/trailer.mp4), switch between four in-game views or check the touch and keyboard controls.

## Start with the view from the plane

- Let the transport fly north and press **O**. Drag up or down to tilt toward the fields and bridges, then roll the wheel to adjust distance. Around 20 seconds into the route you reach the southern edge of the mainland.
- Press **T** once for golden hour. Press it again for the wet roads after rain, again for blue hour and once more for daylight. **I** hides or restores the instruments when the map is closed.
- For the most detail, use **G** until **Ultra** appears. Auto adjusts the resolution and detail for sustained changes in frame time. **H** shows the active setting.
- Press **E** to take over the aircraft. Switch to **V** for the view from the cockpit. Press **F** at altitude to jump. **R** then **Y** restarts the original passenger flight.
- Sound starts on the first interaction. **U** mutes it or turns it back on. Pausing or leaving the view fades the audio. You can change the sound preference while paused. The standalone game remembers your sound setting when local storage is available.
- For a stereo example, teleport to a beach and look along the shore. Turn the camera around to hear the surf move to the other side. Wind follows travel direction, and the step rhythm follows your character’s feet.

## Go straight to a location

1. Click the **upper-right minimap** or press **M**. The plane or parachute keeps moving while the map is open.
2. Click a location. The confirmation shows the area, surface, distance and altitude or swimming state. On larger displays it includes a close view. Use the mouse wheel or pinch to zoom up to 42×. Choose **Streets** for the buildings you can actually visit or **Original** for the uploaded map.
3. Choose **Teleport** or press **Enter** or **Y**. **Cancel**, **Esc** or **N** dismisses the choice without moving. **M** closes the map. **Mark** sets a waypoint for flying there yourself.

The destination accounts for roof height, bridge decks and water. If you pick a wall, tree, wire or blocked spot it looks for clear footing nearby. The target and, for shifts of one metre or more, a distance note indicate that adjustment before you confirm. Choose open sea to swim. For one example, zoom in on the bridge east of Ferry Pier and select the center of the deck.

## First flight

1. Click the view for keyboard focus and sound. Drag to look around. Press **V** to see the inside of the cargo hold.
2. Press **M** for the chart. Right-click near the route to mark it and close the chart with **M**. The plane keeps moving.
3. Press **F** to jump. Face your marker and hold **W** for distance or **Shift** for a steep dive. Press **F** again to open early. If you wait, the safety system deploys near 250 m above ground, with extra clearance for fast approaches to rising terrain.
4. Turn the open canopy with **A / D**. **W** increases glide speed and **S** brakes. Steer before reaching the ground. The last few metres trigger an automatic flare.
5. Walk into town, find the stairwell at the back of a building, climb up or head for a bridge. Deep water starts swimming automatically. Shallows lead back to walking.

For a short first flight, jump over Sosnovka Island a few seconds after launch and let the canopy open automatically. The full transport route lasts about 77 seconds, starting at 1,500 m above sea level at 90 m/s. The aircraft releases the passenger at the end of the run if you stay aboard.

## Take a vehicle

Press **B** to open the vehicle browser. Select **Land**, **Water** or **Air**, then choose a model and drag its preview to rotate it. **Show on map** finds the vehicle. The primary button takes you to its controls. **Bring here** is available when there is a suitable clear space nearby. **Fly from here** starts above the current location. Press **B** or **Esc** to go back.

The world contains 278 usable vehicles. 178 start along streets and 100 have dedicated positions around 41 named areas. You can also walk or swim to a parked vehicle, press **E** to board and **E** to leave. The vehicle stays at the stopping point when you leave it. Restarting the flight resets the fleet.

| Type | Models | Controls |
| --- | --- | --- |
| Land | Sedan, sports coupe, hatchback, 4×4, pickup, van, ambulance, bus, 6×6 truck, tractor, buggy, ATV, three-wheeler, motorcycle, sidecar, scooter, mountain bike, amphibious 8×8 | **W / S** accelerate, brake or reverse, **A / D** steer, **Shift** boost, **Space** brake, **L** lights |
| Water | Jet ski, inflatable rescue boat, speedboat and cabin cruiser | **W / S** throttle, **A / D** steer, **Shift** boost, **Space** brake |
| Air | Helicopter, motor glider, propeller plane, seaplane and cargo aircraft | **W / S** power, **A / D** turn, **Space** climb, **C** descend |

Try the amphibious carrier on a gently sloping beach or take a speedboat from Ferry Pier. In first person the marine instruments show the depth ahead. For a runway departure, choose the cargo aircraft under **Air** and hold **W + Space** until it lifts off. On low approaches an exit request can trigger landing assistance. A jump at altitude uses the normal parachute controls.

## Controls

| Action | Input |
| --- | --- |
| Leave plane or deploy parachute | **F** or the contextual prompt |
| Take the controls, enter or leave a vehicle | **E** |
| Vehicle browser | **B**, then **← / →** for groups and **↑ / ↓** for models |
| High camera above plane or vehicle | **O**, drag to adjust tilt |
| Change lighting, hide interface or switch headlights | **T**, **I**, **L** with the map closed and diagnostics off |
| Move, steer in freefall or swim | **W A S D** |
| Turn, accelerate or brake a parachute | **A / D**, **W**, **S** |
| Sprint or dive | Hold **Shift** |
| Walk slowly | Hold **Q** |
| Jump or toggle crouch | **Space** or **C** |
| Look | Drag the view or use arrow keys. Click for mouse capture in supported standalone browsers |
| Look independently and return | Hold **Alt** while looking |
| Switch between first and third person | **V** |
| Follow camera distance | Mouse wheel |
| Map | **M** or the minimap |
| Change both map layers | With the map open, press **I** or select **Streets** or **Original** in the lower toolbar |
| Select a destination | Click or tap the map. **Enter / Y** confirms. **Esc / N** cancels |
| Add or remove a waypoint | Select **Mark / Unmark** or press **P** at the confirmation. Right-click or **Shift**-click for a shortcut. **Delete** clears it |
| Choose the existing waypoint | Press **T** with the map open, then confirm |
| Navigate the map | Drag or use arrows to pan. Wheel, pinch or **− / +** zooms. **Space** centers on you. With no choice open, **Enter** marks the center |
| Pause, resume or release the pointer | **Esc**. Click Resume or press **Enter** after losing focus |
| Controls and settings | **H** |
| Quality | **G** cycles Low, Medium, High, Ultra and Auto |
| Sound, sensitivity and fullscreen | **U**, **[ / ]**, **X** where supported |
| Restart the flight | **R** followed by **Y** or **Enter**. **N** cancels |

On touch screens use the on-screen arrows and action buttons. Drag on clear space to look, tap the minimap for the chart, and tap the pause icon for controls. Audio starts with an interaction when the browser permits it.

## Finding your way

The square extends from −4,000 to +4,000 metres in X and Z. X increases to the east, Z to the south and Y upward. Both maps have north at the top. A1 is the northwest corner. The 64 one-kilometre cells include 31.24 km² above sea level and 32.76 km² of water in the generated model. Land reaches 288 m. The terrain survey generated by `npm run survey` lists all 33 districts, structure counts and bridge spans.

At **School** in E4, enter the main block and turn either way at the classroom corridor. A staircase at the far end leads to the next storey and the roof. Walk across the courtyard for the empty pool. Take the steps up the low board, jump into the basin, then climb out on either side. The gym is behind the main hall. Explore the wards and ambulance bay at **Hospital** in B4 or the domed chapel northwest of the center of **Pochinki** in D4.

Try the apartment blocks near School, the port cranes at Georgopol, the radio summit around Stalber and the cooling towers of Mylta Power. At Sosnovka, follow the taxiway markings to the control tower and climb its 112 steps for a view across the runway. Walk through both portals at Shelter or climb a lighthouse stair at Ferry Pier. At the entrance turn right, then hold **Q** to slow down on the spiral.

For rapid inspection, **F3** enables optional diagnostics. Some keyboards require **Fn** with the function key. Turn diagnostics off with the same key. These shortcuts are active only while the overlay is enabled.

| Key | Destination or tool |
| --- | --- |
| **0 / 1 / 2** | Ferry Pier lighthouse, Pochinki doorway, Georgopol |
| **3 / 4 / 5** | Stalber, East Bridge, Sosnovka runway |
| **6 / 7 / 8 / 9** | Open water, Container Port, forest, sector corner drop |
| **T** | Open confirmation for an existing marker from the 3D view |
| **J** | Start a new descent above the current position |
| **B / L** | Cycle tile boundaries and detail levels, or toggle nearby collision volumes |
| **P / N / Z** | Simulate low redraw rate, spin the camera or travel rapidly |

## Relating the image to the world

The copy of the 1,008 × 1,008 chart lives in `assets/map.webp`. Seven interior grid lines on each axis run from pixel 122 to 884 at intervals of 127 pixels. The origin is the center of pixel 503. The conversion to metres is `(pixel − 503) × 1000 / 127`. This preserves the scale of the kilometre grid and respects the slight crop at the image edges. The overview, minimap, route, player and destination picker share that conversion. The original artwork stays on screen at all zoom levels by default. The optional Streets layer draws the world’s generated roads, vegetation and building footprints. Changing layers preserves the current scale, center, marker and selection.

Run `npm run registration` to generate the interactive building comparison in `reports/placement.html`. It opens at School and works offline. Select an outline for dimensions, storeys and the source of its position. For detected symbols the white dot marks the center in the supplied chart. Dashed outlines indicate estimated lots. Choose **Chart only** to hide all outlines without moving the map. **Inspect unmatched marks** cycles through all 39 marks without their own building.

The generated `reports/registration.json` compares the generated world to that single chart. It describes image alignment only. The source cannot establish which bright marks denote single buildings or multiple structures, especially under text. It also cannot establish true roof heights, interiors or facade materials.

- Five coastline loops contain 1,056 vertices. The road survey uses annotated waypoints and image-guided paths. The 112 road and bridge lines total 112.04 km, including ten crossings.
- Of 1,341 likely building symbols, 1,302 guide individual primary buildings. Another 66 buildings form landmark groups and 398 fill gaps with estimated layouts for a total of 1,766. Of the 39 symbols without their own model, 30 fall within one source pixel of another building or landmark. Nine are farther away.
- Ground heights, field boundaries, trees, structure families, stories, stairways, street furniture and industrial details are estimated. Some lots move to clear roads, slopes or other footprints. The world is deterministic between visits.
- `tools/import_map.py` combines the chart with annotations in `tools/layout.json` to produce `assets/region.json`. It measures building marks against the chart lines before applying clearance adjustments to the driving paths. The prepared data ships with the project. To repeat the optional import, use a separate Python environment, install `tools/requirements.txt`, then run `python tools/import_map.py` from this directory. The import replaces the prepared region file. After editing the road layout, run `npm run bays` to check departure routes and prepare `assets/parking.json`, then repeat the build, registration and movement checks.

## Engineering notes

- A 2,049 × 2,049 survey at 3.90625 m spacing drives terrain geometry, physics, navigation, roads and vegetation. Heights between samples follow the rendered triangle split.
- A web worker builds the initial survey and a complete coarse mesh. Each of the 1,024 sectors is 250 m square. The streamer prioritizes the player, predicted descent, camera direction, visible area and screen scale. Sectors have 8, 16, 32 or 64 subdivisions per edge. Shared samples, edge skirts, bounded buffer pools and rejection of superseded requests keep the overview available during swaps. If the worker is unavailable the same generator runs incrementally on the main thread.
- Buildings and infrastructure use separate, distance-based batches with a shared material. Their detailed surfaces and collision shapes come from metric layouts. The 24 m spatial index remains available at all quality settings. Nearby vegetation uses instanced trunks, foliage, individual curved grass blades and ground clutter. Far trees use cached silhouettes.
- Three.js and WebGL 2 use a logarithmic depth buffer. The renderer combines a daylight hemisphere, directional sun shadows, distance haze and moving volumetric clouds. The terrain uses locally blended materials, field markings and a detailed ground contact mask. Reflections come from a moving environment probe, planar views and depth-based sampling. The final pass applies exposure, ambient occlusion, known light sources, highlight bloom and tone mapping according to quality level.
- Water uses seven wave components, shallow-water color, refraction, reflections, caustics and foam. A hull samples the surface at several points to follow wave pitch and roll. Wake trails, rotor downwash, tire marks and wet-road spray respond to motion.
- Vehicle physics run on the same fixed step as the character. They include slope and tire grip, steering, braking, collision, takeoff, banking and flare. The driver pose follows the controls. The cockpit displays, mirrors, landing gear and flight surfaces update while moving. At the edge of the world, aircraft steer back toward the interior.
- A 60 Hz simulation advances in bounded fixed steps with interpolated rendering. It includes drag, forward prediction, inflation, line tension poses, bank, flare, swept contacts, ground movement, stepping, low ceilings and swimming. The 1.80 m explorer uses a skinned mesh, joint animation and foot placement. First person uses a separate eye position, hides the head and retains visible limbs. Third person uses an obstruction-aware camera arm.
- The aircraft, parachute, pilot chute, straps and hardware are generated from local geometry. The Web Audio graph synthesizes changing engine harmonics, rotor pulses, tire noise, wind, cloth, footsteps and water. Browser restrictions on sound, fullscreen or pointer lock leave core controls available.

## Source and reproduction

The source archive includes all production build inputs and the full website. Node 22.12 or newer is needed for development. Run `npm ci` followed by `npm run build` from this directory. Both builds are written to `dist/`. The full game is also written to `docs/game.html` for static hosting. The full-quality document runs directly from disk. The compact build is a fragment for the conversation player.

| Command | Purpose |
| --- | --- |
| `npm test` | Build missing editions, then run simulation, collision, streaming, controls, navigation and release checks |
| `npm run survey` | Measure the generated island, write `reports/world.json` and a diagnostic map |
| `npm run registration` | Check island and building placement and generate the offline comparison |
| `npm run check-placements` | Check the comparison, image, layers, controls, 33 districts and 39 unmatched marks |
| `npm run routes` | Use the walking controller for 224 traversals of 112 paths in both directions |
| `npm run motorways` | Drive the sedan, bus, truck and motorcycle along every road in both directions |
| `npm run landings` | 50,000 seeded final approaches with overlap and mobility checks |
| `node tools/landings.js 250000 extended` | Repeat the extended landing sweep, which includes the first 50,000 cases |
| `npm run teleports` | Resolve 36,000 locations, including obstructed places and sector edges |
| `npm run navigation` | Confirm map selection, desktop and emulated touch travel, zoom and cancellation |
| `npm run check-site` | Verify the launch page, silent video tests, exact download, mobile layout and production game startup |
| `npm run qa` | Exercise controls, map, mobile emulation, restarts and fallbacks |
| `npm run vehicles` | Use the menu and controls for all 27 vehicle types, views, lighting and touch input |
| `npm run check-audio` | Check 32 stereo signals, mute, pause and the direction of surf in an offline audio context |
| `npm run check-gestures` | Check first input, pause, mute, unmute and resume against the standalone release. The test replaces the browser’s audio device with an offline buffer |
| `npm run check-compact` | Test the compact game inside a sandboxed iframe using screen and keyboard controls |
| `npm run motion` | Time twelve Ultra scenes and check repeatable wet and evening road views |
| `npm run endurance` | Measure ten longer flight, driving and boating samples |
| `npm run stress` | Check both diagonals, rapid relocation, regeneration, memory and context restoration |
| `npm run flight` | Time an unaccelerated deployment and several ground scenes |
| `npm run precision` | Mark a five-storey roof and fly to it with mouse and keyboard events in real time |
| `npm run pilot-latency` | Check sensitivity to held steering keys using the same apartment roof and paired simulation seeds |
| `npm run gallery` | Render 44 repeatable in-game inspection views and assemble the contact sheet |
| `npm run album` | Optional comparison tool for development checkouts with earlier captures in `scratch/before/` or `reports/lighting.html` |
| `npm run movie` | Render the 60-second flight film to `dist/Island flight.mp4` with the game's own stereo sound in an offline context |
| `npm run check-movie` | Check the local export against its shot list, sample 54 frames and decode all stereo audio into memory without playback |
| `npm run verify` | Build and run the complete core sequence |
| `python3 tools/package_release.py` | After building, generate a player ZIP with the launch page and trailer and a separate source ZIP in `dist/` |
| `npm run report` | For development checkouts with historical benchmarks and the comparison album, check the saved results and rebuild `VERIFICATION.md`. Update `reports/tests.txt` with `npm test > reports/tests.txt` to include a fresh test count |
| `python3 tools/package_release.py` | Package game sources, website, credits and trailer as a ZIP |

The browser scripts use a muted, headless installation of Chrome through Playwright. Recording the optional movie requires Chromium with H.264 and AAC encoding support. The film uses the normal renderer with a fixed playback clock, so the output frame rate describes the recording. See the real-time benchmarks for game performance. The standalone test query `?test` exposes application state to the local test harness and disconnects the sound graph from the speakers. The gesture test uses an offline audio context in the ordinary launch path without that query. The full production game needs no test software. The optional `tools/preview.js` serves only the full build on a temporary loopback port for development tools that require an HTTP origin. `tools/views.js` can capture inspection views from a local build. Prepared assets ship in `assets/`. Optional conversion scripts can regenerate the packed rig from `body.glb`, the sky from the original 4K Radiance file named `scratch/clouds.hdr`, or the stone map from the original 1K `scratch/rock_diff.jpg` and `scratch/rock_ao.jpg`. Raw HDR and stone scans are excluded from the archive.

## Scope and limits

This unofficial adaptation uses the uploaded map as its geographic reference. The KS-27 transport, civilian explorer, interface and 3D assets have their own designs. Higher precision would require additional user-supplied material such as an elevation grid, building coordinates with footprints and floor plans, architectural models, the desired aircraft model or a rigged character. A fan photograph can help assess appearance from one angle and cannot provide all of this data.

The four lighting presets are selected manually. Buildings use recurring designs and representative interiors with fixed furnishings. Wind, cloth, water, the atmosphere, vehicle handling and body movement use real-time approximations. Small decorative pieces may have simplified collision. Rapid travel can reveal a change in detail. The fleet is for a single player. Other parked vehicles stay in place. There is no multiplayer, combat, traffic simulation or objective system. Browser and graphics hardware affect performance and control availability. The player and vehicle positions reset on a fresh load.

See the [asset credits](CREDITS.md) and [reference review](REFERENCES.md).
