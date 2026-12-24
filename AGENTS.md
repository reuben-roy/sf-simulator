# Meanwhile, SF verification

Use `npm ci` and `npm run build` on Node 22.12 or newer. Browser tests use Chrome by default. For Playwright Chromium, run `npx playwright install chromium` and set `PW_CHANNEL=chromium`.

| Player-visible behavior | Where it is checked |
| --- | --- |
| Normal driving on dry and wet roads recovers grip after a turn. The handbrake still slides. | `tests/handling.test.ts` and `npm run test:driving` |
| A supported floor can remain standing. Losing support, landing on its side or hitting a neighbouring roof can make it fail. | `tests/structure.test.ts` and `tests/collapse.test.ts` |
| The same impact works on the current building and its neighbours, including after the rubble has settled. | `tests/restrike.test.ts` and `npm run test:destruction -- posts restrike saved` |
| Vale can switch weapons with the number keys or touch. Glass breaks locally and stays broken on reload. | `tests/loadout.test.ts`, `tests/curtain-wall.test.ts` and `npm run test:crossfire` |
| A hole through one or more storeys shows the same surface Vale lands on and grapples to. | `tests/open-bays.test.ts` |
| Breakaway points players at a reachable stunt. Touch controls stay clear of the aim and the opening instructions. | `tests/breakaway.test.ts` and `npm run test:aftermath -- --mobile` |
| Aftermath carries damage across districts and residents. Ordinary saves and their street graph stay separate. | `tests/after-city.test.ts`, `npm run test:aftermath` and `npm run test:destruction -- stream` |
| The main game loads physics on demand. The worker uses local ground patches. | `tools/check-physics-imports.mjs` in both builds and `tests/physics-imports.test.mjs` |

`npm run release` runs the unit tests and the main browser journeys and packages the game. [DESTRUCTION.md](DESTRUCTION.md) explains how to capture and inspect a collapse and measure the same case without video encoding.
