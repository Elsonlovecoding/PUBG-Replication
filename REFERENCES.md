# PUBG Replication · Visual research

## Which elements come from the supplied image

The [supplied map](assets/map.webp) is the geographic reference for this version. The two map views draw from it, with navigational information layered over the base. The grid, relative scale, town locations, coast, waterways, major routes and small, bright structure symbols guide the world generator. Measurements from `npm run registration` quantify alignment with those pixels. A plan view has no metric heights or complete floor plans.

## Reference photography and game imagery

The [Erangel Classic announcement](https://pubg.com/en/news/7282), [official gallery](https://pubg.com/en/game-info/maps/erangel) and [earlier art direction interview](https://www.greenmangaming.com/intel-feature/playerunknowns-battlegrounds/interview-pubg-art-director-tae-seok-jang/) provided context for the region and era. The lighting target is a clear day with broken clouds and long sight lines. The [Season 4 notes](https://store.steampowered.com/news/posts/?appids=578080&enddate=1563395651) and [developer feature](https://www.youtube.com/watch?v=_01jUAAq93Y) provide additional background on differences across versions.

- The [Pochinki community article and aerial views](https://game.udn.com/game/story/10449/2851344) informed the review of urban scale, pitched roofs and street proportions.
- [Community base photographs](https://pubg.wiki.gg/wiki/Erangel/Sosnovka_Military_Base) and [aerial images of several locations](https://dailyspin.id/design/5-lokasi-drop-terbaik-di-map-erangel-pubg-mobile-2021/) helped assess the visual separation between roads, apartment blocks, military infrastructure and open ground.
- [PC Gamer’s illustrated review of the environment update](https://www.pcgamer.com/pubgs-erangel-remake-will-hit-test-servers-soon/) provided a comparison for the industrial landscape and weathering.

These references span several releases including mobile. They inform broad visual decisions. The positions used by the simulator derive from the user’s chart and the authored world data. No models, textures or screenshots were taken from the articles.

## School and the surrounding landmarks

The [2018 aerial view at AppMedia](https://appmedia.jp/pubg/1897215) shows the separation between the school grounds, apartment blocks and nearby roads. It is a mobile guide, useful for orientation. [GamesRadar’s ground-level photograph](https://www.gamesradar.com/pubg-erangel-map-guide/) and a [2018 PC guide with interior views](https://www.gamersky.com/handbook/201804/1039611.shtml) give additional context for the windows, classrooms and athletic facilities. The [Prypiat comparison on Steam Community](https://steamcommunity.com/sharedfiles/filedetails/?id=1172992512) helped identify architectural features of a drained indoor swimming pool.

The uploaded image supplies two bright groups at School. I built an original campus there with a courtyard, a classroom block with two wings, a separate pool hall and gym, a gatehouse, a basketball court and a brick and iron perimeter. The ground plan, room arrangement, furnishings, swim lanes, diving board, signs, lighting and dimensions are estimates. Open the map and teleport to School to explore the campus.

The [official Classic announcement gallery](https://pubg.com/en/news/7282) and [community views of Georgopol](https://pubg.fandom.com/wiki/Erangel/Georgopol) helped check silhouettes around town and at the waterfront. A [community aerial view of the hospital](https://in.pinterest.com/pin/krankenhaus-pubg-wallpaper-4k--641129696990661709/) was useful for the general scale of the compound. The chapel with its broken side wall, the four ward blocks, parked ambulances, cranes and container yards use local geometry. The image sources do not provide surveyed building positions or complete reconstruction data.

## Review checklist

1. Aerial composition. Organize the land into recognizable fields, wooded hills and dense inhabited clusters. Keep long views out to sea.
2. Elevation and scale. Allow several kilometers between silhouettes. Give the highest hill a visible crown and a radio landmark.
3. Countryside. Use strips of fallow soil, mown ochre fields and grass margins with irregular borders.
4. Coast. Face some village fronts toward a collection of piers. Place structures above the wet strip.
5. Residential streets. Mix narrow rooflines, muted plaster and older, larger brick buildings. Set foundations into the slope.
6. Rural construction. Use overhanging tile roofs, inset window frames and low boundary walls as seen in [village photography](https://wikimapia.org/7735537/Belin).
7. Industrial waterfront. Group working sheds behind a hard apron. Use faded container colors and tall cranes.
8. Air station. Read as open ground first, with low barracks, curved hangars and a thin tower.
9. Road surfaces. Keep asphalt rough and faded at edges, cut gravel paths into margins and vary the steelwork rhythm over water.
10. Woods. Leave clearings, isolated trees, mixed species and young growth at the canopy edge.
11. Materials. Distinguish rough brown parent rock, dry grass, dark understory and gravel. Include detail at eye height.
12. Water. Fade deep blue into green over shelves. Separate dark wet sand from dry shell-colored sand.
13. Daylight. Light from above and to one side. Cool open shadows and short soft contact shading. Avoid black indoors.
14. Haze. Reduce contrast progressively, preserving the ridge line. Blend the far sea and haze together.
15. Sky. Blue zenith, cool horizon, broken, lit cumulus banks with shadowed undersides.
16. Flight. [Aerial camera examples](https://www.pcgamer.com/this-interactive-map-makes-it-easy-to-remember-where-the-damn-plane-went-in-battlegrounds/) suggest keeping the airframe silhouette legible against a moving landscape.
17. Freefall. [Skydiving reference](https://gameluster.com/player-unknowns-battlegrounds-early-access-review/) for spread limbs, change in pitch and readable dive attitude.
18. Canopy. Flare the fabric from a packed center, load the lines before the body swings upright. Separate grips and risers.
19. Eye height. Door jambs, sills and the horizon should read at standing height.
20. Third person. Offset the sight line past one shoulder. Keep the ground just ahead visible.
21. Human proportions. About 7.5 heads high, narrow neck and hips. Use a civilian pack, muted shell, boots and articulated limbs.
22. Compass. Float bearings at the top and emphasize a single heading. Keep secondary labels smaller.
23. Maps. Consistent north-up contours and shorelines at both scales. One high-contrast route and one waypoint.
24. Air instruments. Separate vertical speed, AGL and forward velocity. Keep the center unobstructed.
25. Ground frame. Check close grass against the sky, roof pitch, power lines, road wear and depth into distant woods.

The [launch page](docs/index.html) includes in-game screenshots. Run `npm run gallery` with Chrome installed to generate the full set of 44 review images locally.
