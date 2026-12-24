# Meanwhile, SF

**[Play Meanwhile, SF in your browser](https://sf-simulator.explosion.fun/)**

A single-player 3D life simulation in San Francisco. The 42 playable people share a city, a calendar and a network of friends, employers, customers and family.

![Imani drives south on the Embarcadero after rain, passing palm trees and the Bay Bridge](assets/scene-sunbreak.webp)

| Yusuf on Powell Street | Noa on Lupine Avenue |
| --- | --- |
| ![A first-person view from Yusuf’s car, looking down Powell Street](assets/scene-powell.webp) | ![A lit reading room seen through a window in the rain](assets/scene-lupine.webp) |

## Start playing

**Play offline.** Download a standalone HTML checkpoint from [GitHub Releases](https://github.com/reuben-roy/sf-simulator/releases) and open the downloaded file in a browser with hardware acceleration and WebGL 2. It contains the city, characters, models, music and game code. Play offline with no account. A map mode is available if 3D is unavailable.

**From source**, use the [build steps](#build-test-and-package) below. Once built, the Mac launcher **Play Meanwhile SF.command** opens the local browser game. Leave its Terminal window open. The local links below work on the computer running that server.

**Start on Powell Street.** In a fresh game, you're Yusuf. You’ve just finished a drop-off. A $48 fare to the airport would cover the rental, but you promised Denise you’d open the chess hall. Take the fare or follow your own plans. Use **Menu → Choose another life** to switch residents.

**Drive with Imani.** Open [Sunbreak on the Embarcadero](https://sf-simulator.explosion.fun/?scene=sunbreak) or choose **Menu → Drive the Embarcadero after rain**. Accelerate with **W**. Watch the tires displace water in the low spots, then press **Space** to brake. Use **C** for the cockpit. The chase view lowers at speed and follows the car through a turn. Your device’s reduced motion setting disables the speed zoom and motion blur.

**Try a walk as Noa.** Open [Lupine Avenue](https://sf-simulator.explosion.fun/?scene=windows), or download the window walk checkpoint. Step to the right with **D** to see past the window frame. Press **C** to see Noa and the bike, **H** to hide the controls and **P** to take a picture. Ten furnished sets appear behind nearby windows. The interiors, characters and stories are fictional. Private residences have restricted entry.

**Find a meal with Denise.** Open [Harkness Avenue](https://sf-simulator.explosion.fun/?scene=harkness) and walk toward The Daily Plate. Use **E** at the entrance, order at the counter and see how much time and money the meal costs.

**A first morning with Bea** — You're a sign painter with $26. On the Panhandle trail, tap the marker over Pilar to approach her. When you're close, tap **Talk to Pilar** or press **E**. Ask about dry storage, then choose **See Pilar’s side**. Does the grocer give up space she needs for a delivery or pay for a waterproof bin? Check Bea's bag in that timeline. Your original morning is still in the menu.

**A different morning with Imani** — A club owner needs a way to split payments between bands. Walk over to Celeste, build a demo, then follow her side of the deal. What happens to the founders’ cash if she offers a deposit? Try the soundcheck instead by returning to Imani's earlier decision in the Journal.

**Sightseeing** — From the map, take Muni to Crissy Field for the Golden Gate Bridge, Twin Peaks for the skyline, or the Ferry Building for the clock tower. Tap the camera for zoom, rotation and a shortcut back to your starting spot. Optional traffic and footsteps are under **Menu → Street sounds**.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys, Shift to run, or click the ground | Drag the stick or tap the ground |
| Look around | Drag to orbit, scroll to zoom, C to change camera | Drag the view or tap the camera |
| Interact | E, Enter at an entrance | Tap the action |
| Drive or park | F | Drive or Get out |
| Cycle or dismount | B | Bike or Dismount |
| Drive | W to accelerate, S to brake or reverse, A and D to steer, Space to brake, Shift for the handbrake | Use the driving controls |
| Plan a trip | M or the minimap, G for directions during a ride | Tap Map or Directions |
| See the controls | I or ? | Tap the question mark |
| Change light or sound | T for weather and light, K for sound, J for car radio | Use the weather, speaker and radio buttons |
| Hide HUD or take a photo | H to hide or show controls, P to save a PNG | Tap the camera |
| Back | Escape | Close or back button |

## Getting around

Open **Map** from the main toolbar or press **M**. Search by street, address, business or neighborhood. Use the arrow keys and Enter to pick a result, choose **Restaurants** or **Gas stations**, or tap anywhere on the map to drop a pin. Set a route for a trip under your own control, or choose **Quick travel**. The map opens on your current street position.

At a restaurant or fuel station, park and approach the entrance, stall or pump. Use **E** when the prompt appears. Some merchants share a storefront. Prices, hours and menu items are part of the simulation. If an address has no enterable building, the destination is the street nearby.

Press **T** to cycle through local daylight, fog, rain, golden hour, rainy night and Sunbreak. Sunbreak has wet traction and wet pavement after the rain clears. Lighting previews leave the in-game clock alone.

Brake before sharp turns. A hard hit can push a parked car, knock a sign down or injure a pedestrian. The receipt shows the amount you paid and any balance. Unpaid collision costs stay with the driver in **Plans**, separate from rent. You can review the event in **Journal**. All charges are fictional.

## Living here

- **Today** shows your location, pending choices, shifts, local activities, meals and rest. A short shift pays for time worked. Practice raises future earnings.
- **Phone** tracks conversations and introductions. Spend time together to earn trust. Work schedules affect replies. Some people can help find a paid opportunity or a room.
- **Plans** lists shifts, invitations, events and rent. Check arrivals before committing to travel. Most events have a time window.
- **Bag** holds personal items, keepsakes, skills and your current goal. Try the action on the item you start with.
- **Journal** remembers what happened. Some entries let you follow someone else from that moment. The new timeline keeps shared history up to the crossing.

The game has 126 authored personal scenes, three per resident. The opening stories unfold through the first week and can be completed later. Daily activities, jobs, friendships, weekly invitations and rent continue after the chapters. Some activities and dialogue repeat. People, money, venues, schedules and travel assumptions are fictionalized.

## Saves and privacy

Actions autosave to this browser when storage is available. Use **Menu → Download** beside a life before moving the HTML file, clearing site data, changing browsers or playing on another device. Import a downloaded JSON file from Menu. Imports create separate saves. Each browser and origin has its own saves. Street saves include your position, travel mode and parked vehicle. Inventory, choices and costs replay with the timeline. Each timeline accepts up to 15,000 moves. A storage warning means you should download a copy before leaving.

## Publish the browser build

Run `npm run build:site` for a clean static site in `dist/cloudflare`. The Cloudflare project serves only the game files on `sf-simulator.explosion.fun`. Run the dry run first, then deploy the same directory and check the public game.

```sh
npx --yes --package cf@1.4.0 -- cf deploy dist/cloudflare --dry-run
npx --yes --package cf@1.4.0 -- cf deploy dist/cloudflare
npm run test:sunbreak -- --live
```

## Build, test and package

Use Node.js 22.12 or newer, npm and Chrome. The packaged data and illustrations suffice for a clean build. The local server listens on the loopback interface and serves only game files from `dist/web`.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). The server picks up new builds when you refresh. To host on a static HTTPS origin, serve the contents of `dist/web` together and keep `city.bin` as binary data. The standalone `dist/index.html` embeds the artwork, fonts, code, data and licenses in one file.

- `npm run check` builds both versions and runs the simulation, movement, geometry, save, offline UI, WebGL and HTTP tests.
- `npm run test:browser` plays Imani and Bea on a temporary loopback origin. It checks the visible first action, clock and inventory after reload, and reports transfer size and time to the street.
- `npm run test:cast` plays each of the 42 openings, alternating desktop and touch layouts. It checks that walking to a character leads to that person's conversation and a playable decision.
- `npm run test:routes` runs the longer robot walk from every home to the available destinations, plus a trip from every stop to a nearby public place. It checks cars, kiosks and featured encounters in the starting area and permanent obstacles throughout. It also tests the eight kiosk approaches separately.
- `npm run test:sunbreak` drives, brakes, switches cameras and checks a saved street position in wide and narrow layouts. To check the offline version, run `npm run test:sunbreak -- dist/index.html`.
- `npm run test:windows` compares the original facade with the furnished view, moves along it, reloads and checks offline and touch play.
- `npm run test:map`, `npm run test:business` and `npm run test:incidents` cover address search, restaurant and fuel stops, and collision costs.
- `npm run test:directory` checks routes to every listed business. `npm run test:drive` checks the citywide drive set and traffic.
- `npm run release` runs the checks and cast playthrough, then uses Python 3 to package and verify the source, web build, Mac launcher and offline game.

The browser tests use installed Chrome by default. Set `PW_CHANNEL=chromium` after installing Playwright Chromium with `npx playwright install chromium`. The HTTP test also accepts `PW_CHANNEL=webkit` after `npx playwright install webkit`. Touch emulation uses a desktop browser. Performance on physical phones varies.

To preserve a local standalone edition, build first and run `node tools/checkpoint.mjs 11-example 29 "A morning on Powell"` with an unused edition name. This writes a new file in `checkpoints/` and a copy alongside the web build. Local saves and checkpoint files stay outside the Git history. See [room production](tools/homes/README.md) to regenerate the optional art assets.

See [Map sources](MAP-SOURCES.md) for geographic coverage, data vintages, attribution and import tools. [Artwork](assets/ART-DIRECTION.md) records the illustration prompts. Software licenses are under Menu → About the city.
