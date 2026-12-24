# Aftershock

At [Breakwater Yard](https://sf-simulator.explosion.fun/?scene=breakaway&start=yard), press **G**, hold **R** for about 1½ seconds and tap **V** to see the whole fall. At [23rd Street](https://sf-simulator.explosion.fun/?scene=breakaway&start=23rd), break a wall, wait for the dust to clear and aim at an exposed post or a detached floor.

Breakwater Yard and its test crossing are fictional. The city uses the same damage model on the buildings, landmark spans and street fixtures registered in Breakaway. Small scenery, distant backdrop meshes and individual furnishings can be decorative. Geometry, materials, loads and travel times are approximations for the game.

## Why the direction changes

1. A streamed building has a footprint and a simple collision shape. Its first hit builds the local grid in [lattice.ts](src/structures/lattice.ts). Occupied areas set each floor’s weight. [support.ts](src/structures/support.ts) transfers the load down through surviving connections and checks the capacity of the remaining columns.
2. A small hole can be stable. As more connections fail, an overloaded member buckles and the load shifts onto its neighbours. If the weight falls outside the remaining support polygon, the offset creates an overturning moment. The solver passes the moving section to Jolt. It can catch a roof, fall through a floor, or tip in a different direction after another hit.
3. [bearings.ts](src/structures/bearings.ts) checks whether exposed posts can still hold what came to rest on them. [pile.ts](src/structures/pile.ts) wakes resting material when a support below it moves, even across parcel boundaries. A small, slow movement at the centre of a large section can still mean substantial travel at the roof.
4. [fold.ts](src/structures/fold.ts) tears away the impacted part of a hollow frame first. A broad landing crushes more of the frame. Pieces inherit linear and rotational motion. Broken bays retain their game mass in less space. A hollow frame that slowly rolls onto its side can also crumple under sustained load. [breach.ts](src/structures/breach.ts) stores damage in a piece’s own coordinates. Repeated direct hits on that spot can open it further, even after the piece has rotated or gone to sleep.

Vehicle, fuel and tank effects have their own triggers. Load-bearing frames use local capacity and connections. Timber, masonry, concrete, steel and sheet metal have different weights, failure thresholds and breakup behaviour.

## What the browser simulates

The [physics client](src/structures/client.ts) keeps one batch in flight and recycles the pose buffer. It runs the WebAssembly engine in a module worker when available and can fall back to the same solver on the main thread. Quiet streets stop requesting steps. The structural data stays independent of the drawing distance.

The [worker world](src/structures/world.ts) adjusts the fracture budget as step cost changes. A distant impact gets fewer new bodies. Settled pieces share collision shapes until disturbed. Continuous motion uses simplified shapes such as oriented boxes and cylinders. Aim tests on large fragments also check the torn surface, so a gap in the wall can expose the next target. Fine dust, loose chips and sparks are visual effects. The small fragments do not each block a road. Run `node tools/prepare-fractures.mjs` to regenerate the split patterns.

### Engine choice

`npm run test:engines` drops 192 moving boxes onto a floor for 360 steps at 60 Hz in three fresh Node processes per engine. These were the local results on an Apple M1 Max with Node 22.23.1.

| Engine | Median init | Median step | 95th percentile step | Compatibility module, gzip | Median process RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Jolt](https://github.com/jrouwe/JoltPhysics.js) | 62 ms | 0.41 ms | 1.41 ms | 920,266 B | 89 MB |
| [Rapier](https://github.com/dimforge/rapier.js) | 54 ms | 0.73 ms | 1.28 ms | 1,644,109 B | 254 MB |

Jolt ships in the game for the smaller transfer, lower process memory and faster median step in this workload. Rapier started faster and had a lower 95th percentile step. It stays in the development comparison. Process RSS includes Node and its runtime. Test the actual game separately for browser frame times.

## Where the damage goes

The [ledger](src/structures/ledger.ts) indexes sites and debris by district and saves changed records to IndexedDB per edition, including contact damage, surviving supports, positions and velocities. Pieces can resume motion after reload. Keep the browser’s site data to keep the world. If storage is unavailable, play can continue in memory.

**Escape → Visit Aftermath as a resident** opens a shared damaged city. [The city model](src/structures/city.ts) projects obstructions onto streets and entrances. Drivers encounter debris, a response crew approaches a nearby incident, walkers detour and the map shows closures. A blocked workplace, business or home changes what a resident can do there. Ordinary saves stay isolated. **Escape → Reset stunt run → Reset and play** clears the damaged world for all Aftermath residents in this edition.

## Reproduce and measure

```sh
npm ci
npx playwright install chromium
export PW_CHANNEL=chromium
npm run build
npm test
npm run test:destruction -- --repeat=2
npm run test:destruction -- --film
npm run test:destruction -- --phone partial cascade multiple stream saved
npm run test:aftermath
```

The [browser harness](tests/destruction.mjs) uses the production physics worker and a separate camera for repeatable views. Use `CAPTURE` to choose a fresh output directory. Each run writes per-frame samples and reports, including timing spikes, JavaScript heap samples in Chromium, body counts, material, height and displacement. The default output is under `.test-output/destruction`. Recording can affect timing. Keep the filmed run separate and look at the footage for hovering, early disappearance, repeated geometry and visible contact points. Phone mode uses desktop device emulation.

| Cases | What to check |
| --- | --- |
| `explore partial` | Quiet city and a damaged building that stays up |
| `left right progressive symmetric` | Opposing tips, partial upper-floor failure and a central collapse |
| `cascade multiple` | A neighbouring failure and several towers in motion |
| `bridge overpass street materials` | Broken links, deck release, street fixtures and different construction materials |
| `stream` | Leaving the district and returning during the same collapse |
| `legacy posts restrike saved` | Load an old pile, aim at exposed posts, hit a stationary section repeatedly, then do it again after saving and reloading |

To isolate a case, run `npm run test:destruction -- --profile stream`. Inspect the CPU profile in Chromium DevTools. For the end-to-end test using normal controls, `npm run test:aftermath` switches modes mid-collapse, checks the recovered state, visits as multiple residents and verifies reset isolation. It accepts a standalone HTML path or `--live`.

### The 23rd Street regression

[The fixture](tests/fixtures/23rd.json) reconstructs a partly collapsed building from a Mission parcel. The original player save was unavailable. In the old build, four direct hits at about 15.7 m moved a large stationary section less than 8 cm without breaking it. The collision code only applied an impulse. The posts still supported the upper floors after the targeting layer had dropped them.

The regression checks what the player can see and hit as well as the state in the worker. It covers a stable control, an overloaded older save that must fail without another hit, a second hit after reload and the distance to the actual surface under the sight.
