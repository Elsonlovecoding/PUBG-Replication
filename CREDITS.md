# PUBG Replication · Credits

## Map and world

The creator supplied `map.webp`, the 1,008 × 1,008 overhead illustration used in this build. Its contents and place names are associated with Erangel and PUBG. The artwork is included for this project and retains the rights of its respective owners. This is an unofficial exploration project.

The game bundles that chart for both map views. Coast contours, waterways, routes, location anchors and likely building symbols are interpreted from it. The height field, metric layouts, interiors, roads, foliage, lighting and scenery are generated locally. The KS-27 transport, cabin, stencils, ram-air canopy, harness, navigation overlays and animation controller were built for the project. Web Audio synthesizes the engines, wind, water, footsteps and cloth sounds. The 27 vehicle types, flight instruments, control tower, street equipment, gardens, animated displays, water and lighting effects use locally authored geometry, drawing code and shaders. The stereo sound field uses synthetic layers, camera direction, the terrain height grid and the animated footfall phase. The optional gameplay film records that same synthesis offline.

## Explorer

[Mint’s Realistic Male Character](https://mint.gg/free-3d-models/realistic-male-character) is the [CC0](https://creativecommons.org/publicdomain/zero/1.0/) source of the human mesh and albedo. This project uses a rigged derivative with joint weights, clothing masks and footwear. It adapts the mesh in `assets/body.glb`, repacks its attributes and texture into `assets/explorer.json`, and adds a folded collar, shirt detailing, belt, jeans, wetness response, pack and original joint animation at runtime. The human model is separate from any commercial game character.

## Surface imagery

[Poly Haven](https://polyhaven.com/license) publishes its asset files under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The build embeds resized or processed WebP derivatives. No downloads occur during play.

| Material | Source | Artist credits |
| --- | --- | --- |
| Sky hemisphere | [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal, Jarod Guest |
| Rock relief and albedo | [Rock Face](https://polyhaven.com/a/rock_face) | Dario Barresi, Greg Zaal |
| Grass | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni |
| Turf | [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni |
| Sand | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel |
| Road | [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Jenelle van Heerden, Sergej Majboroda |
| Broken pavement | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| Weathered render | [Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006) | Dario Barresi, Charlotte Baglioni |
| Timber | [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva, Rico Cilliers |
| Roofing | [Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles) | Rob Tuytel |
| Bark | [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) | James Ray Cock, Jenelle van Heerden |
| Small branches | [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |
| Foliage | [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel, Rico Cilliers |
| Grass sprays | [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rob Tuytel, Rico Cilliers |

The runtime builds its own plant silhouettes, tree structures and placement. The sky is a tone-mapped upper hemisphere with an analytical horizon, directional sun and animated atmosphere. The stone texture combines source albedo and occlusion.

## Software

[Three.js](https://threejs.org/) r180 is included under the [MIT license](assets/THREE-LICENSE.txt). Both game builds carry its notice. Development dependencies and exact versions are recorded in `package-lock.json`.

The [launch page](docs/index.html) uses frames from this game and its map view. The guide’s comparison uses an earlier project build at matching camera poses. The original capture used [Mediabunny](https://mediabunny.dev/) and browser encoders. The 30-second gameplay trailer combines these recordings and the game’s own stereo effects with an original instrumental score generated with OpenAI Sound. The download of the game works without the trailer.

[Visual research notes](REFERENCES.md) identify the references for environment, scale and movement. The reference articles and third-party game screenshots are external to the game. The supplied map is the sole imported Erangel artwork.
