# Street plan brief — one city per agent (World Atlas v2; a change to a frozen plan = a new atlas version)

The owner judged the Bellhaven trial ("roads first, then the plan") good. You do the same for ONE other city:
write its street plan, run the generator, look at the sheets, tune, and stop when the city reads like a real city's map.

## Hard limits
- Create/edit ONLY `channel/atlas/streets/<CITY>.json` (your city). Never edit `pipeline/atlas/streets.mjs`,
  `streets-city.mjs`, `lib.mjs`, `channel/atlas/atlas.json`, `BEL.json` or another city's plan. Need a generator feature? Put it
  in your report; work around it meanwhile.
- No git commits. No other files except your plan and the generated outputs.
- At most ~7 generator runs. Each takes 1–3 min (other agents run at the same time); run it in the foreground with a 600 s timeout.
- Look at `build/maps/<CITY>_streets_city.png` after each run (Read it); `_core` / `_street` only at the end (or once when tuning a district).

## Run
```
node pipeline/atlas/streets-city.mjs <CITY>           # → channel/atlas/build/maps/<CITY>_streets_{city,core,street}.png + build/streets/<CITY>.json
```
It prints the metrics table (per district) and the sheet paths. `| tail -n 20` keeps the output short.

## Read first
- `channel/atlas/streets/BEL.json` — the worked example (a peninsula: `"domain": "Bellhaven Peninsula"`).
- `channel/atlas/build/maps/BEL_streets_city.png` — what "good" looked like to the owner (one look is enough).
- Your city in `channel/atlas/atlas.json`: `cities[]` (theme, summary, districts with zone + polygon, metro), `landmarks` /
  `reserves` with `city: <CITY>`, `roads` / `rail` / `features` near it, `terrain` (sea, rivers, lakes, marsh, forest, mountains).
  Use `node -e` to print just what you need — never dump the whole file.

## The plan file (all coordinates world km, x east, y south)
```jsonc
{
  "city": "IRV", "status": "trial …", "seed": 7,
  "domain": { "poly": [[x, y], …] },      // MAINLAND city: the urban footprint you draw (districts + ~0.8–1.5 km, following
                                           // terrain). Water inside it (sea, lakes, rivers) is masked out automatically;
                                           // keep marsh, mountains, national parks and big forests OUT of the polygon.
  "drive": { "inset": 0.06, "name": "…" }, // edge road along the footprint (on the mainland only its dry runs are kept)
  "outer": { "hood_km": 3.2, "hood_names": ["…"], "code": "OUT", "name": "Outer neighbourhoods", "zone": "residential",
             "pattern": "grid", "angle": 18, "along": 0.2, "across": 0.15, "noise": 30, "wiggle": 26,
             "art": 1.3, "deadends": 0.45, "run": 0.6 },
  "districts": { "<CODE>": { "pattern": "grid", "angle": 0, "along": 0.2, "across": 0.085, "noise": 2, "art": 0.6,
                             "deadends": 0, "run": 4 }, … },
  "roads": [ { "id": "IRV-X1", "name": "…", "class": "freeway" | "arterial", "continues": "R1", "line": [[x, y], …] } ],
  "rail": [ { "id": "RL2", "line": [[x, y], …] } ],
  "obstacle_min_km": 0.25,
  "sheets": { "core": [x0, y0, x1, y1], "core_title": "…", "street": [x0, y0, x1, y1], "street_title": "…" },
  "parks_every_km": 1.7,
  "piers": [ { "district": "<CODE>", "every": 0.3, "length": 0.42, "width": 0.1 } ],
  "lot_max_km2": { "downtown": 0.02, "commercial": 0.03, "residential_dense": 0.025, "residential": 0.035, "industrial": 0.08, "port": 0.08 }
}
```
District parameters (every district of your city should get its own entry):
- `pattern`: `grid` (uses `angle`, degrees clockwise on the map = direction of the LONG side of a block), `radial` (streets
  fan out from `centre`; rings around it) or `rings` (ring roads round `centre`). Radial/rings need `centre`, `min_radius`
  (no tiny circles inside it, ≥ 0.5), `radius` (beyond it the pattern fades into the `angle` grid), `mix` (0–0.4 grid share).
  Put a radial hub OFF-shore or at a harbour edge, never a perfect dartboard in the middle of land.
- `along` / `across`: block length / width in km (downtown 0.2 × 0.08; old town 0.085 × 0.07; suburbs 0.2 × 0.15; industry 0.35 × 0.25).
- `noise`: large-scale bend in degrees (grids 1–7, old towns 24–30, suburbs 25–35). `wiggle`: short-scale curviness (suburbs 10–30, 0 for grids).
- `art`: arterial spacing km (0.6 core … 1.3 outskirts). `run`: typical local street length before it ends in a T (grids 1.3–5,
  old town 0.3–0.4, suburbs 0.45–0.7). `deadends`: share of cul-de-sacs (grids 0–0.05, suburbs 0.3–0.5).
Roads: continue the atlas roads that reach your city through it (copy their polylines, then extend inside), at most 1–2
freeways; keep them off named landmark rectangles (`at` ± `size`/2). Rail: copy the atlas rail lines in your area.
The outer land (inside the footprint but outside the districts) is split into named neighbourhoods automatically; give
`hood_names` (about 6–14 names that suit your city) so they do not repeat Bellhaven's.

## What good looks like (the owner's earlier complaints, keep them fixed)
- Every district reads differently; the city's theme shows (mining town, port, valley town…).
- No perfect concentric circles, no combs/fans of bent streets, no floating street bits, no freeway through a landmark.
- Metrics (printed per district): grids φ ≥ 0.8; an organic old core entropy H ≥ 3.1; suburbs dead-end share 0.15–0.3.
  For reference, Chicago's entropy ≈ 2.47 (grid), Rome's ≈ 3.55 (organic), maximum 3.58.
- Core services (navy) not crowded into one corner; labels readable.

## Report (under 250 words)
The plan file path; one line per district (pattern and why, from the theme); the metrics rows; the three sheet paths;
remaining defects you could not fix with the plan alone; generator feature requests.
