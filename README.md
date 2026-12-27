# PUBG Replication

Fly above an 8 × 8 km island, jump from the cargo plane and steer your canopy into town. Take a coupe down wet streets, launch a speedboat from the pier or fly a helicopter under the evening sky.

**[Download game and trailer (ZIP)](https://github.com/Elsonlovecoding/PUBG-Replication/archive/refs/heads/main.zip)** · [Download the 30-second trailer](https://github.com/Elsonlovecoding/PUBG-Replication/raw/refs/heads/main/docs/trailer.mp4) · [Controls and locations](GUIDE.md)

[![A cargo plane over sunlit clouds in the game](docs/flight.webp)](https://github.com/Elsonlovecoding/PUBG-Replication/raw/refs/heads/main/docs/trailer.mp4)

## Play

1. Download and extract the ZIP above.
2. Open the `docs` folder and double-click `index.html`.
3. Choose **Play now** or **Watch trailer**.

The game works offline in a recent browser with WebGL 2 and graphics acceleration. For the game alone, right-click [the standalone HTML file](https://github.com/Elsonlovecoding/PUBG-Replication/raw/refs/heads/main/docs/game.html) and choose **Save Link As**. Keep the `.html` extension and open the saved file in your browser. GitHub’s raw file view displays the source code.

| Try this | Keyboard | Touch |
| --- | --- | --- |
| Jump, then open the parachute | F, then F | Jump, then Deploy |
| Move or steer | W A S D | Arrows |
| Teleport | M, pick a spot, confirm | Tap the minimap, pick a spot, confirm |
| Pick one of 27 vehicle types | B | Fleet |
| Switch between first and third person | V | View |
| Mute or unmute | U | Pause → Controls |
| See all controls | H | Pause → Controls |

The game starts in daylight. Press **T** for golden hour, wet roads or blue hour. Press **O** to look down from the aircraft and **I** to hide the instruments.

| Parachuting over farmland | Driving after rain | Crossing the bay |
| --- | --- | --- |
| ![Parachute](docs/canopy.webp) | ![Red coupe](docs/turn.webp) | ![Helicopter](docs/bay.webp) |

## Develop

Use Node.js 22.12 or newer. The playable build and film are already in `docs/`. To rebuild the game or run the tests, use the following commands from the repository root.

```sh
npm ci
npm run build
npm test
```

For a quick local preview, run `node tools/preview.js` and open the loopback address it prints. This uses the included game and works before installing dependencies. `npm test` builds missing test files automatically.

The build updates `docs/game.html` and writes `dist/PUBG Replication.html` for standalone use. The launch page works under a project subpath. To host it with GitHub Pages, choose **Deploy from a branch → main → /docs** in **Settings → Pages**.

Run `npm run check-site` with Chrome installed to verify the launch page, download, video and game in a muted test session. See the [developer guide](GUIDE.md#source-and-reproduction) for the simulation and browser checks.

## About this project

This is an unofficial, single-player fan project for exploration. It has no combat, multiplayer or connection to official game services. KRAFTON does not sponsor or endorse this project.

The overview uses the supplied Erangel map. Terrain heights, building shapes, interiors, flight and vehicle handling are approximations. The trailer uses the game's renderer and scripted in-game cameras with the HUD hidden. Its soundtrack combines the in-game effects with an original instrumental score.

[Asset and audio credits](CREDITS.md) · [Visual references](REFERENCES.md)
