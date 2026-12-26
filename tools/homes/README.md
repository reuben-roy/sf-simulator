# Residential window sets

The game ships with ten furnished rooms under `art/inside-*`. A normal browser build needs only the checked-in files. These are fictional rooms reused throughout the city. None of the interiors describe the occupants of a real address.

The room models use metres. In Blender +X runs across the front, +Y runs back into the building and +Z is up. The floor extends 1.2 m toward the street to cover projecting bays. The mesh includes fixed furniture, fixtures and decor. The original pieces in `interiors.py` sit alongside simplified versions of the game's existing [Poly Haven props](../../assets/furnishings.json).

## Rebuild a room

The release was baked with Blender 5.2, xatlas 0.0.11 and Cycles. Install the xatlas wheel for Blender's embedded Python version. The commands below use Python 3.13 and assume Blender is on PATH.

```sh
npm ci
export HOME_ATLAS_PYTHON="$PWD/.test-output/home-python"
uv pip install --python 3.13 --target "$HOME_ATLAS_PYTHON" --only-binary :all: --no-deps xatlas==0.0.11
blender --background --factory-startup --python-exit-code 1 --python tools/homes/bake.py -- 0 1408 16
node tools/homes/pack.mjs 0
npx playwright install chromium
node tools/homes/preview.mjs 0
```

The last three arguments to the bake select the set, square lightmap resolution and sample count. By default Cycles uses the CPU. Set `CYCLES_DEVICE=METAL` on a compatible Mac for GPU baking. The preview is written to `.test-output/homes/inside-00-preview.png`. Pass several indices to pack or preview, or omit the indices for all ten sets.

## Rebuild the shared window texture

After repacking any room, run `node tools/homes/depth.mjs` with Chrome installed. It renders the ten furnished meshes into `art/home-depth.webp`. Both builds include that file automatically. The façade shader projects the room walls and floor behind the glass as the viewpoint moves. Nearby detailed rooms use the same furniture layout.

## What ships

Each gzip-compressed mesh starts with two unsigned little-endian 32-bit counts for vertices and indices. Signed 16-bit positions at 4,096 units per metre are followed by unsigned 16-bit UV pairs and unsigned 16-bit triangle indices. Each room has a single WebP atlas baked with direct and indirect diffuse lighting and emissive surfaces. Street-facing glass, curtains, depth and reflections are calculated while the game runs.

Run `npm run build` and `npm run test:windows` to check the street view, including the fallback while files load, the offline HTML and the saved walk. The isolated preview deliberately omits the glass and exterior walls.
