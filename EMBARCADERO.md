# Embarcadero browser checkpoint

Open `checkpoints/17-embarcadero.html` in Chrome for offline play. For the multi-file build, run `npm start` after building and open `http://127.0.0.1:4173/?scene=sunbreak`. Start with a fresh browser profile to repeat the first drive. The numbered edition uses its own save space.

Imani starts in the red hatchback facing the Ferry Building. Accelerate with **W**, steer with **A** and **D**, brake with **Space**, change view with **C** and cycle weather with **T**. Press **H** to hide the HUD. The normal resident menu, walking, vehicles, directions and save system remain available.

## Visual review

The comparison uses four frames from the local Unreal checkpoint `7d38186` and real Chrome captures from this branch and `8f59007`. The local review file is `renders/embarcadero-2026-12-26/compare.html`. Its linked screenshots stay outside Git and the build. No Unreal assets ship with the browser.

| Unreal frame | Browser action | What to look for |
| --- | --- | --- |
| Drive-0001 | Chase, 7 m from spawn | The car sits lower in the view. Rails, lamp banners and palms lead toward the clock tower. |
| Drive-0057 | Drag the camera and drive to 35 m | Side angle on the wet road, new facades and shop canopies. The browser car holds its lane during the look. |
| Drive-0078 | Steer right after 15 m | The player makes contact with a real parked vehicle. The Unreal shot has more flying street debris. |
| Drive-0111 | Accelerate to 74 m | A pass at speed through mixed traffic. There is no staged streetcar encounter here. |

These are matched viewpoints and actions where possible. The road follows the browser map. The clock tower is about 1.1 km away at spawn, so it occupies much less of the image than it does in the Unreal block. Less haze in Sunbreak makes the clock readable on the horizon. The original chase car, crowd detail, foreground occlusion and traffic choreography remain different. The busiest stretch is the first 90 m. The test counts people in a street corridor, which does not establish 30 visible pedestrians in a shot.

## Scope and tradeoffs

- One roughly 398 m carriageway received the new street treatment. Eight infill buildings, canopies, palms, rails and collidable banner poles use the existing district, geometry and damage systems. The bay is less visible at the opening through the new storefronts.
- The browser already simulates individual wheels, wet grip, curb travel and damage. Keeping that model preserves handbrake slides and saves. Steering now reacts sooner and recentres faster at road speed. The chase view widens with speed, lifts for nearby traffic and keeps the existing accommodations for portrait mode, reduced motion, guided travel, tall vehicles and reverse.
- People near approaching traffic look or brace, then use the existing collision response. Distant poses update less often. Curbside models vary without changing their identity when a district is rebuilt.
- The initial street waits for outdoor textures, building footprints, tree positions, vehicles, the address book and the opening cast. The web build loads the northeastern tree cells first for nearby street starts and requests the rest after control. The full survey remains available for fallback and standalone play. The footprint pack preserves all 172,192 original records in order. The smaller file saves 615,770 compressed bytes. District construction still uses the worker with a time-sliced fallback.
- Coarse-pointer screens with a short edge of 600 CSS pixels or less use smaller canopy and vehicle textures on the web, a 1.12 automatic pixel ratio cap, 1024-pixel shadows, fewer occlusion samples, no multisampling and no driving shutter pass. Native resolution remains selectable. The offline build keeps its embedded full-resolution textures.

## Measurement method

Chrome 159.0.8154.113 on an Apple M1 Max, Metal via ANGLE, local HTTP and fresh browser contexts. The desktop viewport is 1440 × 810. The mobile preset emulates touch at 844 × 390 with device scale 3 on the **same Mac**. A physical phone, mobile thermals, WAN latency and GPU memory were unavailable. The 30 FPS phone target remains unverified. The bike game was a qualitative reference for scale and responsiveness. There was no controlled cross-game timing comparison.

The first ready street canvas marks time to control from navigation. Resource Timing counts completed, encoded response bodies visible to the main page, including the document. Headers and requests visible only to workers are excluded. The 85 m test uses real throttle input. The longer test opens the map, searches for **785 Broadway**, starts directions and engages the guide. It returns to **1 Lombard St** in the same tab, about 142 m from the original start. Each additional lap repeats the pair without reloading. Guided driving exercises streaming across the Financial District/South Beach, North Beach and Chinatown. The manual handling checks run separately.

Intervals are measured between street position updates after rendering, a proxy for frame delivery. Menus and route setup are excluded. Transition times take the largest of four adjacent frame intervals around a district change. The CSV includes each leg and five-second samples of Chrome's used JS heap in decimal MB. Samples fluctuate with garbage collection and exclude GPU resources. Small differences across runs and individual outliers do not establish a durable speedup or a memory leak.

## Results on the M1 Max

The [measurement rows](benchmarks/embarcadero.csv) include all three paired cold starts per profile and the continuous drives. `before` is the frozen browser revision `8f59007`. The `first-pass` route predates the last haze, HUD and survey fallback changes. `checkpoint` is the playable build at `db96dba`.

| 85 m test, medians of three runs | Time to control | Download at control | Game updates/s | p95 interval |
| --- | ---: | ---: | ---: | ---: |
| Desktop before | 1,424 ms | 13.24 MB | 60.23 | 17.7 ms |
| Desktop checkpoint | 1,435 ms | 12.12 MB | 60.15 | 17.7 ms |
| Phone layout before | 1,394 ms | 13.24 MB | 60.21 | 17.6 ms |
| Phone layout checkpoint | 1,371 ms | 10.81 MB | 60.17 | 17.8 ms |

Startup bytes fell by 8.4% on desktop and 18.4% in phone emulation. The local timing differences are small relative to the run-to-run variation. The phone canvas changed from 1114 × 514 to 945 × 436, about 28% fewer output pixels. Assets continue loading after control. The byte savings at control exceed the savings over a whole trip.

| Continuous drive | km | Updates/s | p95 / worst ms | Swaps | Swap p95 / worst ms | Peak / last JS MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before outbound | 1.53 | 60.00 | 18 / 32.9 | 33 | 31.5 / 32.9 | 473.2 / 468.6 |
| Before return | 1.43 | 59.92 | 18.1 / 193.4 | 30 | 33.2 / 193.4 | 669.7 / 341.0 |
| First pass outbound | 1.53 | 60.00 | 19.4 / 30.4 | 33 | 29.8 / 30.4 | 445.3 / 265.0 |
| First pass return | 1.43 | 60.00 | 17.8 / 39.1 | 30 | 32.6 / 39.1 | 508.0 / 310.4 |
| Trip 1 outbound | 1.53 | 60.00 | 17.8 / 32 | 33 | 30.2 / 32 | 422.8 / 254.2 |
| Trip 1 return | 1.43 | 59.98 | 17.8 / 70.5 | 30 | 33.2 / 36 | 576.3 / 292.1 |
| Trip 2 outbound | 1.44 | 60.00 | 17.7 / 31.5 | 32 | 31.3 / 31.5 | 472.1 / 377.6 |
| Trip 2 return | 1.43 | 60.00 | 17.6 / 32.7 | 29 | 31.5 / 32.7 | 520.6 / 322.1 |

The final two trips covered 5.84 km and 124 worker-built transitions in one tab. Updates averaged about 60/s throughout. The one interval over 50 ms lasted 70.5 ms away from a recorded transition. The baseline had a 193.4 ms transition outlier. The final build's worst transition interval was 36 ms, although the first return's transition p95 was unchanged. More runs would be needed to establish how often long stalls occur.

Cumulative page downloads reached 23.66 MB on the first leg and stayed there, compared with 24.27 MB for the original round trip. Peak sampled JS heap went from 576 MB on trip one to 521 MB on trip two. The last samples increased from 292 MB to 322 MB. This is enough to see substantial memory use, while longer sessions and physical phone profiling remain important before expanding the art pass.

## Reproduce locally

Use Node 22.12 or later and installed Chrome. The recorded environment used Node 22.23.1. Build the previous browser revision separately and keep its `dist/web` available as `WEB_ROOT` when collecting the baseline. The drivers in this revision work against either build. Give each run a separate output directory. Capture screenshots separately from timed drives.

```sh
npm ci
merge-ready -- npm run build
export PW_CHANNEL=chrome
CAPTURE=.test-output/waterfront node tools/waterfront-frames.mjs
CAPTURE=.test-output/waterfront node tools/waterfront-benchmark.mjs
CAPTURE=.test-output/waterfront node tools/waterfront-benchmark.mjs --mobile
CAPTURE=.test-output/waterfront LAPS=2 node tools/waterfront-benchmark.mjs --loop
```

To create the standalone checkpoint on a fresh checkout after building, run the following commands. The checkpoint tool refuses to overwrite a frozen edition.

```sh
node tools/checkpoint.mjs 17-embarcadero 2 "Embarcadero · After the rain"
node tests/sunbreak.mjs checkpoints/17-embarcadero.html
```

## Regression checks

- `npm test` covered handling, camera, traffic, street infill, survey round trips and the existing gameplay suites. The default run skips the exhaustive destination check. `npm run test:directory` exercised all 3,563 destinations. `npm run test:routes` covered 1,406 walking routes and 1,395 waterfront starts.
- `npm run test:cast` completed all 42 resident openings and first decisions using alternating desktop and touch contexts. `npm run test:browser` checked the main resident flows, including local response origins. Chrome exposes local blob responses for the district worker. The origin check accepts those and continues to fail on external origins and HTTP errors.
- `npm run test:driving`, `npm run test:incidents`, `npm run test:follow-camera` and `npm run test:resolution` covered turning, grip, handbrake, curb travel, parked-car displacement, signpost and pedestrian impacts, saved consequences, camera control and resizing.
- `npm run test:districts` checked the worker on the web and offline plus staged fallback with the worker and second tree region blocked. `npm run test:sunbreak` and the direct offline check exercised driving, cockpit, braking, weather, save reload and touch layout at 844, 667 and 568 pixels wide.
- `npm run test:crossfire`, `npm run test:aftermath -- --mobile` and `npm run test:destruction -- posts restrike saved stream` exercised weapon controls, persistent damage, district re-entry, debris and separation from normal saves.
