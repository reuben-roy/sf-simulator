# San Francisco basemap

Map data from the City and County of San Francisco, accessed December 22, 2026. Each of the five source datasets lists the [Open Data Commons Public Domain Dedication and License 1.0](https://opendatacommons.org/licenses/pddl/1-0/). The [DataSF catalog](https://data.sf.gov/data.json) also lists the license for each resource. No tile server, map credentials, geolocation permission or network connection is needed to play.

| DataSF layer | Source features read | Use in the game |
| --- | ---: | --- |
| [Streets – Active and Retired](https://data.sf.gov/d/3psu-pn9h) | 16,378 active segments | Public street, pedestrian, park and freeway centerlines. Classes 1–3 get heavier line weights. |
| [SF Shoreline and Islands](https://data.sf.gov/d/txuc-3kzm) | 1 multipart polygon | Mainland to the southern county line, Alcatraz, Treasure Island, Yerba Buena and nearby shoreline features. |
| [Recreation and Parks Properties](https://data.sf.gov/d/gtr9-ntp6) | 255 properties | In-city parks, plazas, gardens and other recreation properties. |
| [Analysis Neighborhoods](https://data.sf.gov/d/j2bu-swwd) | 41 neighborhoods | The Presidio boundary supplements city-managed parkland. |
| [Water Bodies](https://data.sf.gov/d/xgse-mjer) | 32 features | Lakes, reservoirs and lagoons, including Lake Merced. |

## How to refresh

With uv available, run `uv run --no-project --python 3.13 tools/import_map.py` from the project root. This downloads the public GeoJSON, checks the license metadata and landmark coverage, then writes `src/geography.json`. The versioned import dependencies are declared in that script. Upstream edits can change the counts and checksum on refresh. The game uses the bundled JSON during builds, so refreshing is optional.

Coordinates are WGS84 longitude followed by latitude, rounded to five decimals. Each road segment is simplified before merging contiguous segments by name and class group, keeping intersections for routing. Private, paper and pseudo-streets are omitted. Polygon layers are clipped to the local area, dissolved where appropriate, then reduced to exterior rings for drawing. Smaller offshore features and distant islands are omitted. Historic data can miss waterfront changes. The Presidio tint identifies the area as a whole, including its developed sections.

The bundled snapshot contains 4,781 paths (2,274 distinct street labels), 5 land rings, 281 park rings and 32 inland water rings. It occupies 1,268,927 bytes. Its SHA-256 is `06f662e412afe54ea075efe6b564220cbf2a3fd66f7bc92b26a8eb4184f9d19d`.

## Addresses, food and fuel

The December 23, 2026 directory uses the city's [Enterprise Addressing System](https://data.sf.gov/d/3mea-di5p) and [Registered Business Locations](https://data.sf.gov/d/g8m3-pdis). The importer checks the public domain dedication on both datasets. It keeps 224,300 address points on 2,072 named streets. The road network above has additional labels without numbered addresses.

The permit and location filters selected 3,488 food listings and 75 fuel stations. Businesses are grouped by address and fitted to accessible nearby facades, stalls or forecourts. Several businesses can share an entrance. Real-world occupancy, hours, services, accessibility and prices can differ. The game invents menus, dialogue, signs, room layouts and prices.

To rebuild the snapshot and game placements, run these commands in order after building the basemap and installing dependencies. Updated registrations may change the coverage totals.

```sh
uv run --script tools/import_directory.py
npx tsx tools/plan-fuel.ts
npx tsx tools/plan-food.ts
npm run test:directory
npm run test:drive
```

## In-game journeys

The route preview projects the origin and destination onto the nearest street segments in the main connected network, adds short access legs, and uses Dijkstra's algorithm with distance weights. Junctions within the same four-decimal coordinate cell share a vertex. Trips shorter than 50 meters and points more than a kilometer from the network use a direct segment. Route estimates share a simplified two-way street network across modes. They omit transit schedules, vehicle restrictions, grades and current closures. Locations of fictional people and businesses are illustrative. Use a real travel planner for navigation.

The orange guide in the 3D street view checks its route separately. It excludes freeway and ramp segments omitted from the street renderer, checks the shoreline, building footprints and landmarks, and looks for short detours around nearby parked cars, the coffee cart and the featured encounter as you walk. The preview fares and time estimates still use the original transport network so previous saved trips can replay. The distance badge shows straight-line distance.

Run `npx tsx --test tests/routes.test.ts` after installing the game dependencies. The tests check closed polygons, key street names, an east-west crossing, access to every game location from Civic Center, and off-network behavior.

## 3D buildings

On December 22, 2026 the city’s [Building Footprints](https://data.sf.gov/d/ynuv-fyni) and [Tall Building Inventory](https://data.sf.gov/d/5kya-mfst) feeds both listed [PDDL 1.0](https://opendatacommons.org/licenses/pddl/1-0/). The federal catalog also records the [footprint license and methodology](https://catalog.data.gov/dataset/building-footprints-05482) and [tower license and coverage](https://catalog.data.gov/dataset/tall-building-inventory).

The 177,023 source footprints derive from a 2010 city model. Their extruded heights use the median LiDAR height above ground, rounded to meters with a two-meter floor. For taller buildings the importer substitutes 178 inventory polygons and converts recorded height in feet to meters. These include Salesforce Tower (326 m) and the Transamerica Pyramid (260 m). The city inventory includes two [uncompleted Oceanwide Center towers](https://www.sfchronicle.com/realestate/article/notorious-stalled-downtown-towers-auctioned-21297260.php), which are excluded. A tower replaces earlier geometry where it overlaps more than 40 percent of an older footprint.

The result is a historical approximation of building mass. Small outbuildings under six square meters, interior holes, roof detail and individual façades are omitted. Recent construction can be missing. Multipart footprints can produce several shapes. The importer keeps only shapes whose rounded center falls on the bundled San Francisco land mask.

Run `uv run --no-project --python 3.13 tools/import_buildings.py` after the basemap is available. The importer downloads the public data into a temporary directory and verifies coverage, ring validity and orientation. Use `--cache` with an empty directory to keep raw pages for repeat processing. To refresh published data use a fresh directory.

Each row of `src/buildings.json` is an array of integer meters, starting with height, center X and center Z. The remaining values are pairs of X and Z offsets from that center, counterclockwise in the X-Z plane, without a repeated final vertex. X is `(longitude + 122.42) × 87,900` and Z is `(37.77 − latitude) × 111,000`. Rows are sorted by 256-meter cell, then descending height.

The snapshot has 172,192 valid rings with 1,368,616 vertices in 9,749,578 bytes. Three.js triangulation of all roofs produced 1,024,232 triangles and matched each exterior polygon's area. Its SHA-256 is `acc56a8ff011fa8cd84c3e6c02531ea089c1971bc97bc64ab7aa31a6edb7c249`.

## Hills and water

Terrain Tiles was accessed on December 22, 2026 from [the Registry of Open Data on AWS](https://registry.opendata.aws/terrain-tiles/). United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data courtesy of the U.S. National Oceanic and Atmospheric Administration. For the provider list, see [Mapzen terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

The project samples the Terrarium RGB elevation tiles at zoom 12 onto a local 601 × 601 grid with 32-meter spacing. Stored values are half meters. Ocean depths are clipped at two meters below sea level. The renderer interpolates between samples and adds small offsets for paving and sidewalks. This is an approximation of local grades. Run `uv run --no-project --python 3.13 tools/import_terrain.py` to refresh the snapshot.

## Street view

The 3D renderer builds nearby blocks from city footprints, places windows and street furniture procedurally and uses simplified masses at distance. Traffic, parked vehicles, pedestrians and breakaway signs participate in street collisions. The generator excludes street and park trees that overlap the road surface. Local streets are drawn as two-way, approximate-width corridors. Some freeway ramps, tunnels and elevated roads are omitted. Views of large public spaces use selected pedestrian entrances near the map pin. These maps approximate the city for gameplay.

Eight landmarks use original low-poly geometry. Reference dimensions and placements include [Golden Gate Bridge facts](https://www.goldengate.org/exhibits/facts-and-figures-about-the-bridge/), [western Bay Bridge spans](https://www.opacengineers.com/features/SFO-WBCseismic), the [Ferry Building](https://legacy.seaonc.org/structure/ferry-building/), [Sutro Tower](https://legacy.seaonc.org/structure/sutro-tower/) and the city building inventory. The Transamerica Pyramid, Salesforce Tower, Coit Tower and City Hall have distinct models as well.
