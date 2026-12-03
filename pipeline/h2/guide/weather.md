# Weather: one state per scene, wind on everything, storms (2026-11-24)

Before this pass weather was a set of separate objects (`precip`, `downpour`, `lightning`, `fog_bank`, `wind_ripple`, motes …): nobody leaned
into a gale, nothing blew about, painted trees never moved, thunder was not tied to lightning and nothing kept the rain going across the
cuts of a scene. Now ONE field drives all of it:

```json
"weather": { "kind": "storm", "wind": { "dir": "right", "speed": 18 }, "strikes": [ { "t": 2.2, "hit": { "x": 1108, "y": 470, "fire": true } } ] }
```

- **No motion level.** A shot without `stage.weather` (or the carried `weather_carry`) and without a `whirlwind` draws exactly as before —
  the wrapped `precip` / motion-3 secondary motion / crowd hook return the old result untouched (all regress sets identical).
- Engine: `channel/h2/src/stage/99x_weather.js` (state, precipitation, air, lightning, debris, whirlwind, mount hooks `weather` /
  `weather_fire` / `weather_senses`, joints hook `weather`, `H2Stage.WX`) + `channel/h2/src/rig/99x_weather.js` (props `umbrella_inv`,
  `paper_sheet`). One line each in `10_crowds_objects.js` (crowd hook `C._wx`) and `99w_stealth.js` (sight × `S._wxSight`, hearing ×
  `S._wxHear`). Gate `pipeline/h2/weather-check.mjs` (h2-merge runs it), continuity `carryWeather` in `pipeline/h2/carry.mjs`, sounds in
  `pipeline/h2/foley.mjs` (FOLEY_V 17, kit groups `wx-*`). Regress set `wx_check`; demos `episodes/H2-E018_teacher_zombie/h2/_demo/weather_storm.json`
  (day storm + night storm), `weather_day.json` (rain ramp + fire doused, fog, dry gale), `weather_blizzard.json` (blizzard + night snow),
  `weather_whirlwind.json` (whirlwind + sandstorm wall), the door banging in `weather_storm.json` (WX_door_bang), `weather_gate.json` (every gate code on purpose).
- **Owner rules kept:** never a depth fade of the figures (the haze is ONE layer over the plate + one uniform veil over everything), the
  camera never shakes or rolls for wind (the figures move, the camera stays still), never gory.

## `stage.weather` — the state

`"weather": "rain"` or an object:

| key | meaning |
|---|---|
| `kind` | `clear` · `drizzle` · `rain` · `storm` · `snow` · `blizzard` · `hail` · `sandstorm` · `fog` — each with its own intensity, wind, darkening (grade) and visibility (haze). `clear` + a `wind` = a dry gale. |
| `intensity` | 0–1 (the kind's own by default: drizzle 0.3, rain 0.62, storm 1, snow 0.55, blizzard 1, hail 0.75, sandstorm 0.9) |
| `wind` | m/s, or `{ dir: "right" \| "left" \| ±1 \| deg (0 = toward +x), speed, gust }`. Default speeds: drizzle 3, rain 6, storm 17, snow 3, blizzard 19, hail 9, sandstorm 18, fog 1. Beaufort-ish: < 5 calm, 8 breeze, 14 strong, 20 gale. |
| `wind.gust` | amp 0–1 (default ≈ 0.35, harsh kinds 0.5) or `{ amp, every }` (s, 5.5) or explicit `[[t, k]]` — gusts swell over 0.8 s and die over ≈ 1.2 s; they rock the figures, sway the trees harder, flip umbrellas, press on pushables, carry the gust foley. |
| `ramp` | `[[t, v]]` or `[[t, v, w]]` — v × the intensity, w × the wind (w defaults to v). The ONLY way the weather changes inside a scene: `[[0, 0.35], [3, 1]]` = the rain sets in. |
| `indoor` | true (or `plates_meta[plate].indoor`): nothing falls, no wind on the cast, the rain / wind heard muffled, flashes dimmer. `window: [[x0,y0,x1,y1]…]` shows the rain / snow only through those boxes. `roof: true` = the rain drumming on a roof above. |
| `cover` | `[[x0,y0,x1,y1]…]` dry boxes (an awning, a bus shelter): no wind on a figure inside, no splashes, no snow prints, a fire there is not doused. |
| `ground` | `[x0,y0,x1,y1]` the splash / mist / snow-print zone (default `plates_meta.walk`). |
| `sway` | `[{ poly, base? \| pivot?, kind?: "tree" \| "grass" \| "bush", amp? }]` regions of the PLATE that bend in the wind (+ `plates_meta[plate].sway`, the normal place — measure them once like occluders). |
| `strikes` | `[{ t, dist? (km), x?, to?: [x, y], from?, hit?: { x, y, split?, fire?, branch?, burn?, ground? }, flash? }]` — see Storms. |
| `lightning` | `{ every?, seed? }` auto strikes (a `storm` has them unless `strikes` is written or `lightning: false`). |
| `debris` | n \| false \| `{ n, kinds: ["leaf","paper","can","branch","sheet","tumbleweed"] }` (auto from the wind: none below 7 m/s, up to 14; at most ONE roof sheet). |
| `settle` | 0–1 \| `{ from, rate }` snow lying (snow kinds: 0.35 + 0.01·i per s); footprints press into it where the cast walks. |
| `front` | `{ at, dur, from }` (sandstorm): the wall rolls across in `dur` s; the intensity follows it. |
| `douse: false`, `slow: false`, `grade: false`, `haze`, `night`, `change: "<reason>"` (a deliberate change at a cut — the gate's JUMP), `seed` | |

A plate that is SUNNY and DRY in its painting cannot carry a storm: paint a matching light variant first (`node pipeline/run.mjs h2-light`,
plates.json `base` — the same camera, another light) — the gate's PLATE code. The grade darkens the plate (and its occluder cut-outs, so
they match); the haze is one layer over the plate, thicker toward the horizon (it is the place that fades, never a figure); the veil over
everything is uniform. On a night plate (name `night` / `_dark` / `dusk`, or a dark `tint`) the haze, spray and streaks take the dark.

## What the state draws (nothing to write)

- **Precipitation in perspective:** every drop / flake / hailstone has a depth — far ones fall behind the figures and land on their own
  foot line (a splash ring there), near ones are bigger and fall past the lens over the figures. The slant comes from the wind NOW (rain
  `atan(wind / 9 m/s)`, hail / 22, snow / 1.2 — a blizzard flies sideways as streaks, gentle snow drifts as dots). Rain shafts drift with the
  wind; spray mist rolls along the ground in heavy rain; hail bounces twice and is gone; sand streams along the ground in streaks.
- The rain is a `precip` object to the rest of the engine: the water pass (motion 43) sees it — splash crowns at footfalls, drips off the
  figures, rings on puddles. The boats' `sea` follows the wind (< 5 calm, < 11 chop, < 18 swell, else storm) unless written.
- **Wind on the cast** (every actor out in it; `wind: false` on an actor = none): leans INTO a headwind (up to 13°), a little back in a
  tailwind; a gust rocks the body downwind about its feet (the dead more: they never brace); in a harsh wind into the face (hail, sand,
  blizzard, storm) a forearm comes up across the face (the free hand; `shield: false` = never). Hair / coat hems / scarf ends / a hanging
  bag stream downwind and flutter (the motion-3 secondary motion — figures with something that swings, motion ≥ 3). A walk INTO the wind
  ≥ 8 m/s goes slower (a `go` with no `dur`, not in a fight shot; `slow: false` = never). Nobody lying, sitting, riding or fighting is
  pushed about (fights keep their contacts: reach-check is unchanged).
- **The dead in a crowd** lean and rock in the gusts (crowd `wind: false` = none).
- **Debris** blows across on its own foot lines from the upwind edge: leaves, paper, cans rolling, branches, ONE roof sheet in a gale,
  tumbleweed in a sandstorm — skipping on the ground (the hops shrink to a tumble), spinning; far ones behind the figures, near ones over.
- **Things knocked by the wind:** pushables (`cone`, `bin`, `crowd_barrier`, `road_barrier`, `street_sign`, `stall`, `camp_tent`,
  `glass_pane`, `shop_shelf`, `cart`, any object with `pushable`) get the crowd-push pass's `press` keys from upwind in every gust over
  15 m/s — light ones wobble and tip, heavy ones only rock (`wind: false` on the object = none).
- **Loose doors / shutters:** `wind: "bang"` on a `hinge` (a measured plate door too) swings it open in every gust over 12 m/s and slams it back
  (a shake + `wx-bang`); `wind: "rattle"` on a rolldoor / shutter rattles it. The plan's own `open` / `shake` keys are kept underneath.
- **The plate's trees / grass** in a `sway` region bend downwind and rock with the gusts (trees slow, bushes faster, grass quick and small):
  a cut-out of the plate itself, skewed about its base, over a blurred copy so no hard double edge shows. Off while the motion-28 WebGL
  parallax redraws the plate (the cut-out would not register) — use a still camera on swaying plates, or accept them still.
- **Small fires** (small-fire pass): the smoke / sparks / steam drift downwind (their `wind`); rain ≥ 0.45 on an open campfire smokes it
  down and puts it out (`smoke` after 2.5 / i s, `out` after 7 / i s) with hissing — `rain: false` / `shelter: true` on the fire, `douse:
  false` on the weather = never. carry.mjs carries the dying fire into the next shot (sf_carry).
- **Stealth** (stealth pass): rain / hail / wind mask noises (hearing × 1 − 0.5·rain − 0.35·wind), haze / rain / snow shorten sight
  (fog / blizzard / sand to a quarter) — the hero can sneak closer in a storm.

## Storms: lightning and thunder

- `strikes: [{ t, dist }]` — a flash in the sky (the top of the frame whitens, the whole frame a little; at night more), lighting the figures
  from above (the motion-29 rim / lit head at motion ≥ 29). Thunder follows after `dist × 2.94` s: under 1.2 km a CRACK and roll, beyond a
  far roll. Thunder still on its way at the cut is heard in the next shot of the scene (carry.mjs `thunder_carry`).
- `to: [x, y]` or `hit: { x, y }` — a VISIBLE bolt (the motion-30 lightning drawing: 3 white-out frames, a re-strike, sparks) at that
  point. `hit` = it strikes something: `split` (default on: the white-hot split cooling down the trunk), a branch drops to `ground` and
  lies (`branch: false` = none), `fire: true` lights an F17 fire there (in rain it burns `burn` s, default 5, then dies).
- A `storm` makes its own strikes every ≈ 7.5 s (1–6 km away) unless `strikes` is written or `lightning: false`.
- A hand-written `lightning` object still draws (old shots), but has no thunder and lights nobody: the gate's THUNDER code.

## Whirlwind / dust devil — OBJ `whirlwind`

```json
{ "type": "whirlwind", "path": [[0, 200, 860], [9, 1750, 900]], "size": 1.3, "strength": 0.9 }
```
- `x, y` | `path: [[t, x, y]…]` | `to` + `at` / `until`; `size` (m, the radius at the ground, 1.4), `h` (px, ≈ 4.4 figure heights),
  `strength` (0–1, 0.8), `color`, `lift: [debris kinds]` (what orbits in it), `throws: false` (no effect on the cast), `lift_people: true`.
- A funnel of dust widening upward into a cap, swirl bands climbing it, a dust skirt on the ground, debris orbiting; sorted with the
  figures at its foot line. Works with or without a weather state.
- In its path: the living are knocked off their feet and dragged a step (`down` + `rise`); the dead (or `lift_people`) within its core are
  lifted, spun and flung (`blast_air` arc → `blast_back`, the dead stay down); pushables topple away from it. A figure whose own steps fall
  inside the knock-down is reported (validate `weather:` lines).

## Indoor plates and cut-aways (motion 54)

- On an indoor plate (`plates_meta.indoor` / `weather.indoor`) the figures are never wet from the weather's rain (no drips, no foot
  splashes); `stage.wet` still wets them by hand.
- A cut-away (a jet / house seen with its near wall removed, the sky round it) gets `dry`: one polygon or a list (`stage.weather.dry` or
  `plates_meta[plate].dry`, the hull outline in plate px) — the rain falls round it and never inside, with no ground splashes in the sky.
  Measured: `aft_cutaway_*` (H2-E041) `[[-300,30],[1500,30],[1650,58],[1770,105],[1930,212],[1930,672],[1695,812],[1540,900],[1410,958],
  [1000,985],[-300,1002]]`. A carried storm (`weather_carry`) on such a plate needs nothing else.

## Sandstorm wall, snow, fog

- `"kind": "sandstorm", "front": { "at": 1, "dur": 5 }` — a towering billowing wall rolls in from upwind; behind it dense dust, then the
  sand haze stays. Grains stream along the ground, tumbleweed / paper skip.
- Snow lies (`settle`): a pale sheet over the ground (feathered, never a hard edge), deepening with `rate`; footprints dent it where the
  cast walks; carry.mjs carries how deep it is into the next shot.
- `fog`: the plate fades toward the horizon, the figures stay crisp (owner rule); the dead are hard to see AND see less (stealth).

## Umbrellas, maps, things torn away — step `blown`

- `{ "t": 3.4, "blown": { "what": "map" | "paper" | "umbrella", "how": "tear" | "flip" } }` — `tear`: the thing leaves the hand and tumbles
  away downwind (object `__wx_fly`); `flip` (umbrella): the canopy turns inside out (prop `umbrella_inv`, a torn panel flapping).
- An open `umbrella` in a wind ≥ 16 m/s flips by itself at the first big gust (`keep: true` on the prop = never).
- Props: `umbrella_inv` (`color` as the umbrella), `paper_sheet` (`map: true` = red route lines) — hold one up with a pose of your choice.

## Across cuts: one weather per scene

- h2-merge (carry.mjs `carryWeather`, every episode — `carry: 1` not needed) writes `stage.weather_carry` into every later stage shot of the
  same scene that writes no weather of its own: the kind, the intensity / wind the previous weather shot ENDED on (after its ramp), the snow
  lying so far, lightning on / off. So write the weather ONCE, on the first shot of the scene; write it again only to change it — with a
  `ramp` that starts at the carried values (the gate prints them), or after a time skip in the line, or with `change: "<reason>"`.
- `weather: false` on a shot = clear from here on in the scene (no carry).

## Gate — `node pipeline/h2/weather-check.mjs <ep dir> [--part N | --file … | --demo …] [--report]`

| code | |
|---|---|
| `JUMP` | the weather changes between two shots of one scene (kind, or intensity / wind by more than a third) with no ramp, no time skip, no `change` |
| `INDOOR` | rain / snow / hail / sand over a plate whose prompt reads as an interior, not marked `indoor` |
| `THUNDER` | a hand-written `lightning` object (no thunder, lights nobody) — write `weather.strikes` |
| `STILL` | ≥ 12 m/s and nothing reacts (no figure out in it, no debris, no sway region, nothing falling) |
| `PLATE` | a wet / snowy / dusty / foggy state on a plate painted sunny and dry |
| `WARN` | the engine's notes (a whirlwind knock-down inside a figure's own steps, a broken field) |
| `SWAY` | (note only, `--report`) ≥ 14 m/s on a plate with trees / grass and no `sway` region measured |

## Sounds (auto foley, FOLEY_V 17)

From `H2Stage.WX.events(S)`: a rain bed by intensity (`wx-rain-light` / `wx-rain` / `wx-rain-heavy`; `wx-rain-roof` under a roof,
`wx-rain-muffled` indoors), a wind bed by speed (`wx-wind-breeze` / `-strong` / `-gale`, `-muffled` indoors), `wx-blizzard`, `wx-sand`,
`wx-hail` (+ `wx-hail-metal` on a car / roof / yard plate or `metal: true`), a gust swell (`wx-gust`) before each gust over 10 m/s, thunder
(`wx-thunder-near` / `-far`) after each flash, `wx-tree-split`, debris skipping (`wx-debris-clatter` / `-soft`, one each 1.5 s at most),
coats / tarps flapping (`wx-flap`), `wx-umbrella`, rain hissing on a fire (`wx-fire-hiss`), `wx-whirl`. A planned rain / wind / storm SFX in
the shot covers the matching beds (foley-lib `weatherClass`).

## Weak spots (honest)

- The plate is painted with ONE weather: a storm needs a stormy plate variant — the engine darkens / hazes it but cannot repaint a sunny sky.
- Plate sway needs measured regions (`sway`) and a still camera (it switches off under the WebGL parallax); a big skew can show the blurred
  patch at the leeward edge.
- Hair streams only on styles that swing (ponytails, long hair, braids) and coats / scarves / bags — short hair and bare figures only lean.
- Crowd members lean and rock but do not shield their faces, and their hair does not stream.
- The whirlwind is a translucent cone (no 3-D volume); things lifted are drawn orbiters, not the scene's own objects (except figures).
- A sandstorm wall is a flat band with billows; snow lying is a pale sheet over the whole ground zone (it also whitens walls low in frame).
