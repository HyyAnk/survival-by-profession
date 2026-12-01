# Owner review notes + early engine passes (moved out of the core H2_SHOT_GUIDE.md §7, 2026-12-01)

## Owner review notes (H2-E002-1, 2026-10-18) — check these before every render

- **Continuity of a running event**: a crowd / chase spread over several shots runs on ONE clock — each shot starts
  where the previous one ended (positions, how far the crowd got, the room's state: knocked chairs, dropped props).
  Never reset a scene to an earlier state in the next shot. The threat stays where the story put it.
- **Signature items are situational**: a costume item tied to an activity (a rope coil, a breathing set, a backpack)
  is a cast VARIANT worn only in the scenes where the character does that activity (`rae@rope`), not all the time.
- **Props must read at a glance**: drawn clean and big enough — keys with a round bow, shaft and teeth (brass);
  padlocks with a thick shackle, body and keyhole; glassware as ONE connected outline (bowl, stem, foot). Check props at
  close-up size (a test frame with figures at `s` ≈ 9) whenever a new prop is drawn.
- **Steel doors are opaque**: the `doors` object is glass (translucent); lift/steel doors are drawn as opaque panels.

> Moved to modules: `guide/vehicles.md`, `guide/cast-items.md`, `guide/animals-farm-site.md` (see "Modules" at the top).

- **Engine pass 2 (H2-E010, after review):** zombie crowd `behavior: "still"` (arms hanging, slumped, head low — the dead that
  stopped hearing; a phase into it lowers the arms over `blend` s, default 1.2) and actor pose `z_still`; poses `sing` (the near
  hand holds a mic at the mouth — `prop: { type: "mic_gold" }`, no `rot`), `sing_out` (arms flung wide, head back),
  `carry_back` + `ride_back` (piggyback: the rider `attach`es to the carrier with dx ≈ dy ≈ −0.11…−0.2 × the figure's px height,
  `z` just behind the carrier); actor `sweat: 0..1` (field or step: a drop at the temple, over the hair); prop `honey_jar`
  (amber, gold lid — `jar` stays the red jam jar); `fire { gas: true }` (blue gas-hob / camp-stove flame); `glow` / `ringwaves`
  with `follow: <actor>` + `from: "head" | "hand" (hand 0|1) | "feet"` + `dx` / `dy` ride on that actor (a phone glowing in a moving
  hand); `hinge { door, insidePlate: "<plate id>" }` fills the opening with another plate of the same camera (a variant painted
  with the gate open) instead of the flat `inside` colour — build and preview copy that plate.

**Engine pass (H2-E012, 2026-10-24 — police officer, prison):**
- **Zombie crowds lying and rising**: crowd `behavior: "lie"` (every member lying on its side in the grass / on a street, a faint
  breathing sway — the starved dead that go still) and a phase `{ at, behavior: "rise", spread?: s (1.4), blend?: s (1.6) }` (each
  member sits up and gets to its feet, lie → sit → stand, starting within `spread` s of the phase, one after another). After a
  `rise` a later phase can `move`. Actors keep `lie_side`/`lie_back` → `sit_floor` → `z_stand` steps.
> Moved to modules: `guide/vehicles.md`, `guide/cast-items.md`, `guide/trains.md` (see "Modules" at the top).

- **Props — upright by default** (new rig list `PROP_UPRIGHT`: screen-up without cast `carry`; `upright: false` opts out):
  `signal_lamp` (tall lamp box hanging from its top handle, the big lens on the front face; `light: "white"|"red"|"green"|"off"`
  = lens colour + a soft halo and a forward beam of that colour, `beam: false` = halo only; point it with pose `point` / held at
  the chest in `bar_drive` / `push` it stays a lamp — add a `glow` that follows the hand in the dark), `flare` (red railway hand
  flare: burning red-orange head + sparks that FLICKER on the figure's clock when held; a free `prop` object shows it at rest —
  lying on the ground = `rot: 90` / `-90`; always add a red `glow { follow, from: "hand", color: "#ff4a2a", flicker: true }`),
  `track_maps` (a fat sheaf of yellowed folded track maps held by its top edge), `crisps` (crinkly packet held by the crimp,
  `color` default yellow), `bottle_water` (clear plastic water bottle, blue cap, plain label band, `level` 0..1 — `bottle` stays the
  old solid pale-blue bottle), `trolley` (see below).
> Moved to modules: `guide/trains.md`, `guide/animals-farm-site.md`, `guide/vehicles.md`, `guide/cast-items.md` (see "Modules" at the top).

**Engine pass (H2-E014, 2026-10-25 — surgeon, hospital: rig items):**
- **Hand index** (all items, all views): hand / arm 0 is drawn to screen-LEFT in front and back views — with `face: 1` hand 0 = the
  figure's RIGHT hand in front view and its LEFT hand in back view (`face: -1` mirrors both). Side view draws both arms as one line (no near /
  far): hand 1 stays the default prop hand.
> Moved to modules: `guide/cast-items.md`, `guide/vehicles.md`, `guide/set-pieces.md` (see "Modules" at the top).

- **Rain sheet** — `precip` (`kind: "rain"`) adds `sheet: true` = a wind-driven downpour that turns the scene grey: dense long streaks
  (n 900, angle 20°, speed 2100), soft gust curtains sweeping across, splashes on the ground band `ground: [y0, y1]` (default the
  bottom 18 % of `area`) and a grey wash (`wash` 0..1, default 0.5, `washColor`); `front: true` to fall over the actors. Any precip:
  `stop: t` (+ `fade` s, default 3) = it thins and has stopped by t (with `grow` for the start: "the rain comes down like a curtain").
> Moved to modules: `guide/cast-items.md` (see "Modules" at the top).

**Plate detail for deep zooms (owner 2026-10-25, H2-E013 review: "a zoom into a wide plate looks soft — redraw the zoomed part").**
After the parts are final: `node pipeline/h2/plate-detail.mjs <ep dir> [--min-zoom 1.5] [--only plate,…] [--dry]`. It finds every
region a shot's camera shows at zoom ≥ 1.5 (from / to / keys / follow), crops it from the plate, has the image API (Muse first →
imgstudio) redraw it "same framing, nothing moved, more detail", aligns the redraw onto the plate (ORB + ECC, edge-match ≥ 0.22 else
skipped) and composes a bigger plate file (1920 × the deepest zoom px wide, ≤ 4800) with the redraws feathered in. The stage still
draws a plate at 1920×1080 stage px, so ground lines, spots, doors and occluders stay valid. Originals stay in `h2/plates_src/`
(compose always starts from them: `--compose-only` re-pastes), crops/redraws/regions in `h2/detail/` (`compose.json` = the line match
per region, lowest first — look at the lowest few side by side). Re-run it after a camera change; then h2-merge + build.

**Dropping through a hatch / climbing out (owner 2026-10-25, "the climb looks cut off, like a sudden fade").** Never end a climb with a
short `sink` + `hide` (reads as a fade): lower the figure with `go: { to: [x, y + body height], gait: "slide", dur: ≥ 1 s, ease:
"in"|"inOut" }` behind the occluder in front of the opening (the plate's hatch lip / the bus body: give the actor a `z` below it), and
`hide` only after the go has finished. Keep the figure's size fixed while it drops (`s` on the actor, or the occluder hides it at the
size it had) — a ground line that rescales with y makes it grow as it falls.

> Moved to modules: `guide/trains.md` (see "Modules" at the top).

**Engine pass (H2-E015, 2026-10-28 — owner: "0:00–1:11 too sparse, needs more detail and precision"):**
- **Vehicles look real**: `van` now has a darker lower panel (`"shade"` = the body colour darkened), wheel arches, sliding-door rail,
  handles, bumpers, mirror and tail light; `armoured` (the black armoured SUV) is a tall boxy SUV with roof rails, chrome window line,
  door seams + handles, mirror, side step, headlight and tail light, and **`door: [[t, 0..1]]`** swings the DRIVER's door toward the
  camera, showing the empty cab (seat, wheel) behind it. VEH `extra` entries accept the colour `"shade"`.
- **See-through gates**: `hinge { door, seeThrough: true }` moves only the painted ironwork (the plate's `<plate>__iron.png`, cut
  with `python pipeline/h2/iron.py h2/plates/<plate>.jpg --rect x0,y0,x1,y1 [--lo 55 --hi 105]`) and leaves no flat opening, so a
  crowd pressed on the far side shows between the bulging bars; pair it with the shot's `fgOff: ["bars"]`. build.mjs / preview.mjs
  copy the `__iron.png` next to the plate.
- **Staging lessons from the restage**: a beat must be the picture — a crowd "pressing on the bars" needs the gate closed in that plate
  (lawn_gates_dusk was drawn for it) and the gate bulging with it; men who "study faces" need room in front of the crowd, a camera
  close enough (zoom ≥ 1.6) and something that tells them apart (head torches lit); a car "with its horn blaring" = small blinking
  indicators + horn ring waves, not big ground glows; "climbing over a tram" = 8–10 climbers on the roof jumping down on the near side.

> Moved to modules: `guide/aircraft.md`, `guide/set-pieces.md`, `guide/cast-items.md`, `guide/fights-combat.md`, `guide/archery.md`, `guide/tanks-rail.md` (see "Modules" at the top).

### Crowd behaviors (phases or the crowd's own `behavior`; parameters on the phase, or on the crowd for its base behavior)
- `slump` — sitting on the floor against a wall, head dropped, eyes down, arms hanging (Day 23 "switched off").
- `sit_down` `{ at, spread? (4), blend? (1.4), order?: left | right | random }` — standing → slumped, one by one.
- `sit_up` `{ at, spread? (0.15), blend? (0.32), face?, order? }` — from `lie` or `slump` / `sit_down`: all snap upright, arms up.
- `rise` after `slump` / `sit_down` / `sit_up`: sit → stand (spread 1.4, blend 1.3), then any later phase (`move` …).
- `pour_edge` `{ at, edge: x | [x, y], from?: [x, y], speed? (400), gap? (0.3), dur?, lanes? (50), drop? (520), clip?: true | false,
  tumble? (120) }` — a line of sprinting dead (arms out) runs to the edge and goes over with a little tumble; members recycle, keep
  n ≥ (run + fall) ÷ gap. As the crowd's own `behavior` the line is already full at t 0 (`start`, default −60 s, is when it began;
  `dur` counts from there); as a phase it starts at `at` (negative = began in an earlier shot). `clip: true` cuts them away below the edge line (an edge seen from the track: they drop BEHIND it); `false` =
  side-on, they fall in the open. ≤ 30 members per crowd: 2 crowds (near + far, small `scale`) for "hundreds".

> Moved to modules: `guide/set-pieces.md`, `guide/cast-items.md`, `guide/cars.md` (see "Modules" at the top).

(The "Engine pass (H2-E026 fixes)" notes moved to `guide/set-pieces.md` on 2026-11-09 — the core keeps no engine-pass sections.)

