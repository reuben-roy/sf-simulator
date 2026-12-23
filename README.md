# Meanwhile, SF

A single-player 3D life simulation in San Francisco. The 42 playable people share a city, a calendar and a network of friends, employers, customers and family.

## Start playing

On a Mac, double-click **Play Meanwhile SF.command**. It opens [the game in your browser](http://127.0.0.1:4173/) using the included web build and Node.js. Leave its Terminal window open while playing. If you already have the local game running, the launcher reuses it. The address works only on this computer.

For offline play, open **index.html** from the extracted release or **dist/index.html** in this workspace. Use a modern browser with WebGL 2 and hardware acceleration. If 3D is unavailable, you can keep playing on the map. There is no account or backend. Each browser and address has separate saves. Use **Menu → Download** and **Import a save** to move between them.

**A first morning with Bea** — You're a sign painter with $26. On the Panhandle trail, tap the marker over Pilar to approach her. When you're close, tap **Talk to Pilar** or press **E**. Ask about dry storage, then choose **See Pilar’s side**. Does the grocer give up space she needs for a delivery or pay for a waterproof bin? Check Bea's bag in that timeline. Your original morning is still in the menu.

**A different morning with Imani** — A club owner needs a way to split payments between bands. Walk over to Celeste, build a demo, then follow her side of the deal. What happens to the founders’ cash if she offers a deposit? Try the soundcheck instead by returning to Imani's earlier decision in the Journal.

**Sightseeing** — From City, take Muni to Crissy Field for the Golden Gate Bridge, Twin Peaks for the skyline, or the Ferry Building for the clock tower. Tap the camera for zoom, rotation and a shortcut back to your starting spot. Optional traffic and footsteps are under **Menu → Street sounds**.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys, Shift to run, or click the ground | Drag the stick or tap the ground |
| Look around the street | Drag to orbit, use Q or F to turn, scroll to zoom | Drag the view, use the zoom and turn buttons |
| Interact | E or click the nearby action | Tap the action |
| Return to the last stop | R or the location button | Tap the location button |
| Plan a trip | City or the minimap | City or the map icon |
| Back | Escape | Close or back button |

In City, **Guide me on foot in 3D** draws a route on the rotating minimap. Follow the orange line and use the Visit action at the destination. The distance badge gives straight-line distance. The map also offers immediate trips by foot, Muni or ride hail. Time, fare and effort are charged when you complete a trip. Roaming freely around a block does not advance the clock. The last place you entered is your base for actions and future travel until you enter another one.

Explore street kiosks, rest on benches, read neighborhood listings and approach named residents. Background pedestrians and traffic add movement. Use **Today → Look around** for the illustrated interior and its local actions. **Back to street** closes the drawer.

## Living here

- **Today** shows your location, pending choices, shifts, local activities, meals and rest. A short shift pays for time worked. Practice raises future earnings.
- **Phone** tracks conversations and introductions. Spend time together to earn trust. Work schedules affect replies. Some people can help find a paid opportunity or a room.
- **Plans** lists shifts, invitations, events and rent. Check arrivals before committing to travel. Most events have a time window.
- **Bag** holds personal items, keepsakes, skills and your current goal. Try the action on the item you start with.
- **Journal** remembers what happened. Some entries let you follow someone else from that moment. The new timeline keeps shared history up to the crossing.

The game has 126 authored personal scenes, three per resident. The opening stories unfold through the first week and can be completed later. Daily activities, jobs, friendships, weekly invitations and rent continue after the chapters. Some activities and dialogue repeat. People, money, venues, schedules and travel assumptions are fictionalized.

## Saves and privacy

Actions autosave to this browser when storage is available. Use **Menu → Download** beside a life before moving the HTML file, clearing site data, changing browsers or playing on another device. Import a downloaded JSON file from Menu. Imports create separate saves. The most recent confirmed stop is restored, including the time, inventory and choices. Camera position and unfinished street walks are temporary. Each timeline accepts up to 15,000 moves. A storage warning means you should download a copy before leaving.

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
- `npm run release` runs the checks and cast playthrough, then uses Python 3 to package and verify the source, web build, Mac launcher and offline game.

The browser tests use installed Chrome by default. Set `PW_CHANNEL=chromium` after installing Playwright Chromium with `npx playwright install chromium`. The HTTP test also accepts `PW_CHANNEL=webkit` after `npx playwright install webkit`. Touch emulation uses a desktop browser. Performance on physical phones varies.

See [Map sources](MAP-SOURCES.md) for geographic coverage, data vintages, attribution and import tools. [Artwork](assets/ART-DIRECTION.md) records the illustration prompts. Software licenses are under Menu → About the city.
