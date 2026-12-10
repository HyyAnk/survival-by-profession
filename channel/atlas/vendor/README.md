# Vendored libraries (World Atlas, W6 ground)

ES modules that run unchanged in node and in the browser (the H3 build copies this folder next to the kit).
Downloaded from the npm registry on 2026-12-09 with the owner's OK; licences in `LICENSES/`.

| file | package | licence | used for |
|---|---|---|---|
| `simplex-noise.js` | simplex-noise 4.0.3 (`dist/esm`) | MIT | terrain detail (hills, slopes, sea floor) |
| `earcut.js` | earcut 3.2.4 (`src`) | ISC | triangulating lots, water and ground polygons (with holes) |
| `polygon-clipping.js` | polygon-clipping 0.15.7 (UMD build wrapped as ESM; bundles splaytree 3.1.2 MIT, tslib Apache-2.0) | MIT | cutting sea / lake / river polygons to a layout box |

Terrain method after Red Blob Games' mapgen4 (Apache-2.0; ideas only, no code copied): elevation from distance to the
coast and to the mountains, rivers carved with a level that only falls downstream.
To update one: `npm pack <pkg>@<ver>`, copy the same file, keep the header line, re-run `node pipeline/atlas/terrain-build.mjs`.
