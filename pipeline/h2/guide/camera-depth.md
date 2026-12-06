# Camera depth, light and air: parallax, slow motion (motion 28), light on the figures, motes, suspense (motion 29)

Owner 2026-11-21: "make the videos more gripping". Two camera tools: the painted plate gets real depth when the camera moves
(parallax), and a key beat can play in slow motion. Engine: `channel/h2/stage.js` blocks `PLX28` and `SLOWMO28` (next to pass R).
Demo: `episodes/H2-E038_farmer_zombie/h2/_demo/m28_gen.mjs` → `m28_demo.json` (regress set `m28_check`).

## Plate parallax (motion 28, automatic; upgraded 2026-11-27)

**Never on a climb, stairs, or painted bars/railings** (owner 2026-11-25 / 2026-11-27): a ladder / tower / wall / rope climb is one still WIDE shot with `stage.parallax: false` (guide/climbing.md). As of **2026-11-27**, `PLX28` automatically turns parallax OFF on warp-prone plates/shots unless explicitly forced (`stage.parallax: true` or `plates_meta[plate].parallax: true`):
- **Stairs / multi-tier plates:** any ground in `plates_meta.grounds` / `stage.grounds` with `steps > 0` or an id matching `stair` / `flight` / `tier<n>` / `catwalk`.
- **Painted bars, railings, cages, grates, mesh, ladders:** any painted obstacle in `obstacles` with `kind` in `fence_chain | fence_bars | gate | barrier | ladder` (or `see_through`), OR any active `fg` cut-out whose `id` matches `bar(s)` / `grate` / `grille` / `rail(ing/s)` / `cage` / `mesh` / `fence_bars` / `gate_mesh`. (For a hero barred-gate shot that genuinely wants parallax, paint the plate WITHOUT bars and draw the bars as an engine SVG object so they glide cleanly as a rigid plane.)
- **Climb / cross shots:** any actor with a `climb` / `cross` step or a `climb*` gait/cycle.

A camera move over a flat plate slides the whole picture like a photo. With a depth map the plate is redrawn every frame: near
things sweep past, far things lag behind — on a truck / pan AND on a push-in (the floor near the lens spreads faster than the back
wall). Nothing to write in the shot.

**Set-up per episode (once, after plates_meta has `ground` + `walk` for each plate):**
`node pipeline/h2/plate-depth.mjs <ep dir> [--only id,id] [--force]` → `h2/plates/<id>__kmap.png` + `h2/plates/depth.json` (plates with `plates_meta[id].parallax: false` are skipped unless `--force`).
Depth Anything V2 (Base, on the CPU — no GPU lock), ≈ 5 s a plate; the model (≈ 390 MB) downloads once. The map is fitted to the
measured ground (figure height at the two foot lines) — the report gives the fit (`rmse` in px; > 18 % of a figure = "loose fit":
look at the plate). A plate re-painted / re-extended later is redone on the next run (its image signature changed).
Look at the maps: `node pipeline/h2/plate-depth.mjs <ep dir> --sheet` → `h2/grids/depth_sheet.jpg` (plate | map; bright = near).

**When it runs:** cast / stage motion ≥ 28, the plate has a map, `plates_meta[plate].parallax !== false`, the plate/shot passes the
stairs/bars/climb guard above, the **clamped** camera actually moves (`from → to`, `frame`, `keys`; not `follow`; a camera pinned
past the plate edge stays flat), no `look` / `flash`, and every object of the shot is a free one: `gunfire`, `bullet_hit`, `vehicle`,
`tractor`, `bike`, `precip`, `prop`, `smoke`, `sparks`, `embers`, `path_fire`, `bonfire`, `fire`, `glow`, `fog_bank`, `ringwaves`,
`motes`, `under_door`, `explosion`, `splash`, `flies`. Any other object (a door, a screen, a plate twin, a hole …) is drawn to match
a painted feature → the shot stays flat (exact). `stage.parallax: true` forces it on.
A `fire` and a `glow` without `follow` move with the plate pixel under their (x, y) — the depth is read from the same map (fix 2026-11-22),
so a lamp glow on a window / a fire on a roof stays on it; put that (x, y) ON the painted lamp / roof / car, not beside it.

**How it moves:** the FOCUS plane (k = 0) anchors on the foreground living humans (70th percentile of their perspective height, floored
against tiny distant silhouettes so far hordes never pull focus away and double near walls; override with `focus: y`).
A thing at depth k (clamped to [-0.9, 1.6], matching the shader) moves −gain·k·Δ more than the focus plane on a pan of Δ px, and
spreads by gain·k·(zoom − 1) about the frame centre on a push-in (clamped to ±70 px like the shader).
- **Actors / crowds / sortable objects** use their own ground scale `(x, y, ground)` (and live `sNow`/`rideS` for actors), so figures on decks/hills/stairs never slide off their ground plane.
- **`fg` plate cut-outs** sample their median depth directly from `__kmap.png` over interior points of `f.poly` (cached once per shot, fix 2026-11-27), so near walls/columns stay locked to the WebGL plate instead of doubling even when `f.z` is a sort-order override like `1081` or `2000`.
- **Gain defaults:** `0.45` outdoors, `0.28` indoors (`plates_meta[plate].indoor === true`); auto-caps when painted margin round the view is tight (floor `min(gain, 0.2)`).

**Controls:**
- `plates_meta[plate].parallax`: `false` (off for every shot on this plate) · `true` (bypass plate-geometry auto-off) · number (plate default gain) · `{ gain?, focus?: y, force? }`.
- `stage.parallax`: `false` = off · `true` = force on (overrides plate off / auto-off / non-free objects) · number = gain · `{ gain?, focus?: y, force? }` (overrides plate settings field-by-field).
- Diagnostics: `S._plxInfo` (`{ on, reason, gain?, sF? }`) and `H2Stage.PLX28.want(S)`.

**Plan for it:** the slow drifts (≈ 45 % of shots) now read as depth — prefer a small truck (40–140 px) or a push-in
(≤ 1.16) across a plate with a near foreground (fences, tables, posts, bales). A static camera has no parallax.

**Limits:** thin near things against sky (poles, wires) bend slightly on a big move; a moving camera over a plate edge with no
margin squeezes a strip at that edge (the gain cap keeps it small) — prefer `__ext` plates; front-layer effects tied to a far /
near actor (a muzzle flash of a far shooter) do not shift with it (k of the main actors ≈ 0, so theirs are right); a back-layer
crowd (`layer: "back"`) is not shifted. Browser only (WebGL): validate / reach-check / regress see the flat stage.

## Slow motion & Speed-Ramp combat curves (any motion level, opt-in)

`stage.slowmo: { at, curve?: "whip" | "dash" | "blitz" | "impact" | "launch", startFast? (false), dur? (0.6), rate? (0.3), ease? (0.15), burst? (1), burstDur? (0.5), burstIn? (0.07), brake?, snap? (1), snapDur? (0.3), snapIn? (0.08), outEase?, push? (0.05), pull?, look? (true), lines?, sfx? (true) }` or a list of two (apart).

- `at` / `dur` are ALWAYS on the STAGE clock (the one every step is written in): the slow-motion plateau begins at exact stage second `at` and spans `[at, at + dur]` at `rate` × speed. Walks, sprints, vehicle jumps, rounds, falls, crowds, camera keys — everything warps together as one piece (`stage.time.ramp`).
- **Asymmetric Speed-Ramp curves (`curve` presets, 2026-12-05 — "rush in fast → hard brake → bullet-time → whip release"):**
  Instead of gently easing `1× → 0.3× → 1×`, combat & stunt peaks hit hardest with a fast pre-impact **burst** (`2.3–3.0×`), a steep **2–3 frame brake** (`0.05–0.08 s`) locking into deep slow motion (`0.16–0.25×`), and an energetic **whip-snap** (`1.65–1.90×`) releasing out of the hit (recovering part of the slow-motion time budget so the shot stays taut):
  - **`"blitz"`** *(Surprise ambush / shock rescue entrance — **MAX SPEED FROM FRAME 0**)*: `startFast: true`, `burst: 2.8`, `brake: 0.06`, `rate: 0.22`, `dur: 0.48`, `snap: 1.85`, `snapDur: 0.38`, `push: 0.085`, `pull: 0.025`, `lines: true`. Speed is ALREADY `2.8×` on Frame 0 (zero `1× → burst` ramp-up!). **Rule for surprise rescues / ambushes (owner 2026-12-05):** NEVER show a slow roll-in / `expoIn` pre-roll before a surprise rescue! Keep the hero/vehicle off-screen until the cut (optional 0.4 s J-cut engine/footstep sound at the tail of the prior shot), then burst across the frame edge at **full linear / `expoOut` velocity under `"blitz"` (or `startFast: true` on `"launch"` / `"whip"`)** so the entire entrance → impact/apex happens in `0.35–0.50 s` screen time before slamming into bullet-time.
  - **`"whip"`** *(On-screen melee rush-in → kill)*: `burst: 2.4`, `burstDur: 0.52`, `brake: 0.07`, `rate: 0.22`, `dur: 0.42`, `snap: 1.65`, `snapDur: 0.30`, `push: 0.075`, `pull: 0.02`, `lines: true`. Pair with `go: { gait: "sprint", ease: "lunge" }` into the strike at `at` (add `startFast: true` when vaulting/lunging from Frame 0).
  - **`"dash"`** *(Flash-step / long gap-closer)*: `burst: 3.0`, `burstDur: 0.56`, `brake: 0.05`, `rate: 0.16`, `dur: 0.30`, `snap: 1.80`, `snapDur: 0.30`, `push: 0.085`, `pull: 0.025`, `lines: true`.
  - **`"impact"`** *(Standing / point-blank breach or heavy blow)*: `burst: 1.55`, `burstDur: 0.24`, `brake: 0.05`, `rate: 0.18`, `dur: 0.34`, `snap: 1.75`, `snapDur: 0.32`, `push: 0.07`, `pull: 0.01`, `lines: false`.
  - **`"launch"`** *(Vehicle ramp jump / ram / airborne stunt)*: `burst: 2.5`, `burstDur: 0.65`, `brake: 0.08`, `rate: 0.25`, `dur: 0.72`, `snap: 1.85`, `snapDur: 0.45`, `push: 0.08`, `pull: 0.025`, `lines: true` (combine with `startFast: true, burst: 3.0` + `moves[].ease: "none"` when bursting in at 60 mph from the frame edge so there is zero approach hesitation).
  - Any explicit field overrides its `curve` default; omitting `curve` / `burst` / `snap` / `brake` keeps the classic symmetric `ease` ramp.
- **Combat & vehicle movement eases (`EASE` on `go.ease`, `vehicle.moves[].ease`, `cam.ease`):** `"expoIn"` (coil then rocket into a ramp/breach), `"expoOut"` (fast skid/pan biting to a sharp stop), `"whip"` (quartic S-snap), and `"lunge"` ($C^1$ combat dash covering ~79 % of distance in the first 35 % of time with planted-foot stride sync).
- **Script pacing rule for stunt / rescue peaks:** if a physical 2–4 s jump, breach, or rescue kill is narrated across 6–10 blow-by-blow sentences (forcing vehicles/fighters to crawl across cuts), merge the excess lines with `% CUT · <old line>` in local `source/script_final.md`, re-voice the tightened 2–4 lines (`pause_after: 0.6–1.5` gives the speed-ramp room to breathe), and stage one decisive continuous arc.
- The shot keeps its length (the voice). The stage clock ends `lag` s early (`validate` warns on steps written after `dur - lag`).
- Look: subtle camera slingshot pull-back (`pull`) during the burst, crisp zoom-in (`push`), knee contrast snap at the brake, peripheral ink/highlight speed streaks (`lines: true`, keeping a clear 540 px central zone), and soft vignette — never camera shake or roll.
- Sound: `h2-merge` re-times the shot's SFX `at` from the stage clock to the shot clock (`clock: "shot"` keeps it) and adds `whoosh-short` (on `burst > 1.25`), `slowmo-whoosh-in`, and `slowmo-release` (`sfx: false` = none).
- Use it 3–5 times a video, on the ONE frame that matters: the mass kill's peak, the near-death, the vehicle jump across the gap, the round/blow that saves someone. Not on every kill; never two shots in a row. A shot that already has `stage.time` ignores it.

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
H2-E045 pass E (motion ≥ 55): the crowd members' stroke rim is a thin edge on the light's side only (line + 1.2, shifted 0.9, × 0.8
opacity; was line + 3.4 shifted 1.6) — in a packed seated crowd the fat copies read as pale see-through second legs behind every figure
(H2-E045 look2 25:44).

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

## Motion 31: cinema audio only (the visual half is removed)

Motion 31 now changes only the sound: J-cut / L-cut ambience across scene cuts (`guide/foley.md` "Spatial audio & cinema cuts").

- **Atmospheric depth tint — REMOVED (owner 2026-11-23: "bỏ tính năng làm mờ xa/gần"):** the trial's `stage.atmos` faded far actors and
  crowd members toward the plate's air colour. The engine no longer tints, fades, desaturates or blurs any figure, crowd member or object for
  being far or near, at any motion level (old episodes too). A written `stage.atmos` / `atmos: false` still validates and is ignored. Never
  plan it; depth reads from the plate, the figure's scale and the motion-28 parallax.
- **Handheld micro-drift — REMOVED (owner 2026-11-23):** the trial's auto camera breathe + tiny roll on combat / tense / run shots made the
  fights look wrong to the owner ("camera rung và nghiêng trong chiến đấu ... không hợp lý, bỏ"). The engine no longer drifts or tilts a
  shot by itself and ignores any written `cam.handheld` (H2-E040's parts still carry it). Never plan it; camera grammar stays §4 of the
  core guide (still camera on blows; `fx.shake` only for collapses / big world events; `cam.roll` only for a tilting cab).

## Light check, partial occlusion `sink` (engine passes 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2 (2026-10-21):**
- **Light check**: `node pipeline/run.mjs h2-light <ID> --scenes` before writing plates.json (the lights each place needs);
  `h2-merge` reports plate light vs scene time shot by shot. A line that moves the time itself ("At dusk…", "Last night…")
  sets `stage.light: "dusk"|"night"|…`.

**Engine pass 5 (2026-10-21):**
- **Partial occlusion — `sink`**: an actor (field or step) or a crowd takes `sink: depth` (0..1 of a person's height hidden
  from the feet up) or `{ depth, edge: "straight"|"grass"|"leaves"|"crowd"|"water", to?, at?, dur? }` (`to` sinks / rises over
  time: crouching down into the maize, wading out of a pond). The cut follows the figure. Use it only where something in
  the picture explains it (stalks, bushes, a pond, a packed crowd in front) — on open ground it reads as cut-off legs.
  Occluders still do the solid things (counters, cars); `z` on an actor still forces it in front of / behind an occluder.
