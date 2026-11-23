# Camera depth, light and air: parallax, slow motion (motion 28), light on the figures, motes, suspense (motion 29)

Owner 2026-11-21: "make the videos more gripping". Two camera tools: the painted plate gets real depth when the camera moves
(parallax), and a key beat can play in slow motion. Engine: `channel/h2/stage.js` blocks `PLX28` and `SLOWMO28` (next to pass R).
Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m28_gen.mjs` → `m28_demo.json` (regress set `m28_check`).

## Plate parallax (motion 28, automatic)

A camera move over a flat plate slides the whole picture like a photo. With a depth map the plate is redrawn every frame: near
things sweep past, far things lag behind — on a truck / pan AND on a push-in (the floor near the lens spreads faster than the back
wall). Nothing to write in the shot.

**Set-up per episode (once, after plates_meta has `ground` + `walk` for each plate):**
`node pipeline/h2/plate-depth.mjs <ep dir> [--only id,id] [--force]` → `h2/plates/<id>__kmap.png` + `h2/plates/depth.json`.
Depth Anything V2 (Base, on the CPU — no GPU lock), ≈ 5 s a plate; the model (≈ 390 MB) downloads once. The map is fitted to the
measured ground (figure height at the two foot lines) — the report gives the fit (`rmse` in px; > 18 % of a figure = "loose fit":
look at the plate). A plate re-painted / re-extended later is redone on the next run (its image signature changed).
Look at the maps: `node pipeline/h2/plate-depth.mjs <ep dir> --sheet` → `h2/grids/depth_sheet.jpg` (plate | map; bright = near).

**When it runs:** cast / stage motion ≥ 28, the plate has a map, the camera moves (`from → to`, `frame`, `keys`; not `follow`),
no `look` / `flash`, and every object of the shot is a free one: `gunfire`, `bullet_hit`, `vehicle`, `tractor`, `bike`, `precip`,
`prop`, `smoke`, `sparks`, `embers`, `path_fire`, `bonfire`, `fire`, `glow`, `fog_bank`, `ringwaves`, `motes`, `under_door`,
`explosion`, `splash`, `flies`. Any other object (a door, a screen,
a plate twin, a hole …) is drawn to match a painted feature → the shot stays flat (exact). `stage.parallax: true` forces it on.
A `fire` and a `glow` without `follow` move with the plate pixel under their (x, y) — the depth is read from the same map (fix 2026-11-22),
so a lamp glow on a window / a fire on a roof stays on it; put that (x, y) ON the painted lamp / roof / car, not beside it.

**How it moves:** the FOCUS plane (k = 0) is the actors' feet (median start y) — the people the shot is about never slide.
A thing at depth k (its figure height ÷ the focus height − 1) moves −gain·k·Δ more than the focus plane on a pan of Δ px, and
spreads by gain·k·(zoom − 1) about the frame centre on a push-in. Occluders, actors, crowd members and vehicles move by the same
rule at their foot line. Gain 0.45 by default; it drops by itself (floor 0.2) when the move leaves too little painted margin round
the view (no smeared edge).

`stage.parallax`: `false` = off · `true` = on with any objects · a number = the gain · `{ gain?, focus?: y }`.

**Plan for it:** the slow drifts (≈ 45 % of shots) now read as depth — prefer a small truck (40–140 px) or a push-in
(≤ 1.16) across a plate with a near foreground (fences, tables, posts, bales). A static camera has no parallax.

**Limits:** thin near things against sky (poles, wires) bend slightly on a big move; a moving camera over a plate edge with no
margin squeezes a strip at that edge (the gain cap keeps it small) — prefer `__ext` plates; front-layer effects tied to a far /
near actor (a muzzle flash of a far shooter) do not shift with it (k of the main actors ≈ 0, so theirs are right); a back-layer
crowd (`layer: "back"`) is not shifted. Browser only (WebGL): validate / reach-check / regress see the flat stage.

## Slow motion (any motion level, opt-in)

`stage.slowmo: { at, dur? (0.6), rate? (0.3), ease? (0.15), push? (0.05), look? (true), sfx? (true) }` or a list of two (apart).

- `at` / `dur` are on the STAGE clock (the one every step is written in): the shot ramps down over `ease` s, plays the `dur` s of
  action at `rate` × speed, ramps back. Walks, rounds, falls, crowds, camera keys — everything slows as one piece (pass R's warp).
- The shot keeps its length (the voice). The stage clock ends `dur × (1/rate − 1) + ease × (1 − rate)` s early (0.6 s at 0.3 ≈
  1.5 s): leave that quiet tail in the plan — validate warns on steps written after the clock's end.
- Look: the camera leans in (`push` × zoom), contrast up, colour down, a soft dark vignette — eased with the ramp (`look: false` = none).
- Sound: h2-merge re-times the shot's SFX `at` from the stage clock to the shot clock (`clock: "shot"` on a cue keeps it) and adds
  `slowmo-whoosh-in` / `slowmo-release` (generated once by `audio-lib fill`; `sfx: false` on the window = none).
- Use it 3–5 times a video, on the ONE frame that matters: the mass kill's peak, the near-death, the jump across the gap, the
  round that saves someone. Not on every kill; never two shots in a row. A shot that already has `stage.time` (cold open / recap
  copy) ignores it.

## Light on the figures (motion 29, automatic)

Every figure near a light gets a rim on the side facing it, its head washed by the light on that side, and its floor shadow thrown
away from the light. An ACTOR's rim is a filter on its whole silhouette — body line, clothes, hair, headwear, head — an inner lit edge
in the light's colour toward white plus a soft near-white spill just outside the outline, so it reads on bright, fire-lit plates
too; two lights near it = two rims of their own colours. Crowd members (and an actor under another filter: thermal, darkness) get
the lighter stroke rim along the body line. Nothing to write: the engine finds the lights of the shot —
`glow` objects (reach = max(300, r × 9)), `bonfire` (flickering, follows `lit`), `explosion` (a flash that dies in ≈ 0.4 s), `gunfire`
(each round's muzzle flash lights the faces near the shooter for ≈ 0.1 s), burning actors, a `fire_torch` in a hand.
`stage.lights: [{ x, y | follow: "<key>", from?: "head" | "hand" | "chest", color? ("#ffc98a"), reach? (px, 420), k? (0–1.5, 1),
flicker?, on?: [[t0, t1]], keys?: [[t, k]] }]` adds lights the plate paints (a window, a car's headlights, a lamp with no `glow`) —
place them on the painted source. `stage.lights: false` = no light at all; `{ auto: false, list: [...] }` = only the list.
Limits: beyond two lights the rest only add strength; crowd members' stroke rim is hidden where clothes cover the body line; the
cost grows with very big crowds near a light.
Fix 2026-11-22 (H2-E018 jetty fight: stick limbs turned white under constant gunfire): the inner rim is capped at 0.34 × the figure's
line width and the spill at 0.45 × (an edge, never the whole limb), and a muzzle flash on a DAY plate lights figures at 0.3 × (day =
`stage.light: "day"`, or no `stage.light` and a plate id without night / dusk / dawn / dark / evening). regress m29_check rebased.

## Air: motes (motion 29)

`{ type: "motes", kind: "dust" | "ash" | "paper" | "moths" | "pollen" | "leaves", area?: [x0, y0, x1, y1] | light?: { x, y, r } |
glow?: "<glow id>", n?, wind? (px/s), size?, color?, at?, until?, on? }` — drawn in front, seek-safe, free for parallax.
- `dust`: specks with a soft bloom drifting slowly; with `light` / `glow` they only show inside the light (brightest at its middle).
- `ash`: flakes falling and turning (light ones ink-edged, dark ones pale-edged: they read on any wall) · `paper`: sheets falling
  like a leaf — swinging side to side, tilting into the swing, dropping faster at the bottom of each swing, flipping unevenly (sized
  to the people at their height; `size` scales) · `leaves`: autumn leaves the same way · `moths`: specks circling a lamp (`glow` / `light`)
  erratically · `pollen`: white fluff rising.
- Automatic: every warm lamp `glow` (r ≥ 30, light colour) gets ≈ 30 dust motes turning in the cone below it; `stage.motes: false` = none.
Give still shots (≈ 40 %) air where the place has it: dust in a lamp, ash after a fire, paper in a looted office, leaves outside.

## Suspense: notice, under_door (motion 29)

- The focus pull (`stage.focus`) was removed (owner 2026-11-22): validate flags it, the engine ignores it.
- **`notice`** — step `{ t, notice: "<actor key>" | [x, y] | "<object id>" | { of, feel? ("shock"), then? ("fear" | null), sting?
  (true) } }`: the moment someone sees the threat — if it is behind, the head turns back over the shoulder (motion 28 turn), the
  startle take (`feel: shock`) then the feeling `then` from 1.3 s; h2-merge adds a `suspense-sting` SFX on it (generated once).
- **`under_door`** — `{ type: "under_door", id?, door: "<plates_meta door id>" | line: [[x0, y], [x1, y]], color? ("#ffd9a0"), h?,
  flicker?, at?, until?, steps: [{ at, dur? (2.4), dir? (1 = left → right), stop? (0–1: where they stop and stand) }] }` — a strip of
  light leaking under a painted door (its measured bottom edge) and two feet shadows stepping across it (or stopping right there).
  Sorted at the door's foot line, so a moving camera keeps its parallax (the strip moves with the painted door).
- Recipe for the slow dread: a still or creeping camera (`cam` from → to, zoom +4–8 % over the shot), a feeling on the hero
  (`feel: "tense"`), the thing seen before the hero sees it (the dead one small in the back), `notice`, then the cut.


## Slow motion and the gates (2026-11-22, H2-E018 v12 E6)

The gates judge a slow-motion shot on its STAGE clock (the one the steps are written in): reach-check renders each contact / round at
the shot time where the mounted clock reaches it (and skips what comes after the clock's end), action-detail samples the shot every
0.1 STAGE s (a slowed crowd is not IDLE, kills / beats line up), fight-tempo / fight-level end the shot where the stage clock ends
(`pipeline/h2/slowmo.mjs stageEnd`). So a slow window inside a fight is fine when the contacts are real.

## Motion 31: atmospheric depth tint (`H2_M31`)

Gated by `cast.motion >= 31` or `stage.motion >= 31`; `stage.atmos` also works opt-in at any motion level.

- **Atmospheric depth tint (`stage.atmos`):** far actors and crowd members — how far = DEPTH in the plate (2026-11-23): the figure's ground
  scale ÷ the plate's near foot line (`ground`'s bigger size), none at ≥ 0.7, full at ≤ 0.2 — so a wide shot keeps its foreground cast crisp
  (by screen height every figure of a wide shot is small and was tinted, even the near ones; a stage that writes `near` / `far` px or a plate
  with no `ground` keeps the old screen-height rule, 230 px → 50 px) — soften progressively toward the plate's ambient air colour through 3 shared `<feColorMatrix>` filters (alpha stays 1 — zero
  ghosting, never overwrites `thermal` or M29 `rf29_*` rim lights; near figures stay crisp black). Air colour is picked from any
  `fog_bank`, `stage.tint`, fire/smoke, or plate light (cool mist by day, muted violet at dusk, deep slate at night).
  Overrides: `stage.atmos: false` (off), `"#hex"` (colour), number (max strength 0–0.72), or `{ color?, strength?, near?, far? }`.
- **Handheld micro-drift — REMOVED (owner 2026-11-23):** the trial's auto camera breathe + tiny roll on combat / tense / run shots made the
  fights look wrong to the owner ("camera rung và nghiêng trong chiến đấu ... không hợp lý, bỏ"). The engine no longer drifts or tilts a
  shot by itself and ignores any written `cam.handheld` (H2-E040's parts still carry it). Never plan it; camera grammar stays §4 of the
  core guide (still camera on blows; `fx.shake` only for collapses / big world events; `cam.roll` only for a tilting cab).
