# H2 shot guide — puppet animation on empty plates

H2 = the channel's stick-figure cast (style v4.1) animated in code over AI-painted EMPTY backgrounds,
in the manner of `ref & docs/references video 2`: hard cuts every ~3–7 s, characters that walk, turn,
blink and talk, props that pop in, a slow camera. Everything else (situation bars, chapter cards, status
cards, FILE NOTE, lesson strips, scorecard, the case-file ending, SFX placement, music cues, mix) is the
H1 builder, unchanged. A shot is H2 when it carries `stage`; status/scorecard/fileclosed shots keep their
H1 layouts.

Files: engine `channel/h2/rig.js` + `channel/h2/stage.js`; cast `episodes/<ep>/h2/cast.json` (approved —
never restyle a character in a shot); plates `episodes/<ep>/h2/plates/<id>.jpg` + coordinates
`episodes/<ep>/h2/plates_meta.json`; world zombies `channel/h2/worlds/W01.json`.

## Modules

The core (this file) covers coordinates, the shot format, the rules, the workflow and occluders / screens / paper. Every other topic
lives in a module under `pipeline/h2/guide/`: the table of modules and what each covers is `pipeline/h2/GUIDE_MODULES.md`; every engine
name → its module is `pipeline/h2/ENGINE_INDEX.md`. Read only what your part needs. New engine passes go into the matching module (or a
new one, added to GUIDE_MODULES.md and to `pipeline/h2/engine-index.mjs`), never appended here; re-run `node pipeline/h2/engine-index.mjs`.

## 1. Coordinates

Every plate is drawn on a 1920×1080 stage (the plate image covers it). `x, y` = stage pixels; for a figure,
`y` is where its FEET touch the ground. Figure size is automatic from the plate's ground line
(`plates_meta.json → ground: [[y1, px1], [y2, px2]]` = figure height in px at two foot heights) — never
set `s` by hand unless the plate has no usable ground (a close-up), then `s` = height_px / 100.
Each plate's meta also lists `walk` (the walkable band `[x0, y0, x1, y1]`) and named `spots`
(`"door": [x, y]`, `"counter": [x, y]` …). Use the spots; keep feet inside `walk`.

## 2. shot.stage

```json
"stage": {
  "plate": "pool_hall",
  "cam": { "from": [960, 600, 1.15], "to": [1000, 620, 1.22], "ease": "inOut" },
  "tint": { "color": "#06142a", "alpha": 0.3 },
  "actors": [
    { "who": "you", "x": 300, "y": 980, "face": 1, "expr": "worried",
      "do": [ { "t": 0.4, "go": { "to": [900, 980], "gait": "sneak" } },
              { "t": 4.2, "pose": "crouch", "expr": "scared", "look": [-1, -0.5] } ] }
  ],
  "crowd": [ { "kind": "zombie", "mix": "pool", "n": 3, "area": [1200, 760, 1700, 860], "face": -1, "behavior": "idle" } ],
  "objects": [ { "type": "label", "text": "20 m", "x": 1300, "y": 900, "at": 1.0 } ],
  "fx": { "shake": [[2.1, 0.4, 6]], "flash": [[2.1, 0.15, "#ffffff"]] }
}
```

- `cam`: `[x, y, zoom]` = the stage point at the frame centre. Zoom 1.0 shows the whole plate; ≤ 2.2 keeps it
  sharp. `follow: "you", fy: 760, z: 1.5` tracks an actor. Camera grammar = SHOT_GUIDE §4 (≈40 % still:
  `from` = `to`; ≈45 % slow drift ≤ 6 % zoom; accents ≤ 15 %: a push to 1.6–2.0 on a face/threat, `shake`).
- `tint`: night / fear grade over the plate only (figures stay crisp). Night plates already dark: alpha ≤ 0.25.
- times (`t`, `at`, `until`, `on`) are seconds from the START OF THE SHOT. The shot length is the narration
  of its line(s) (`start`/`end` in shots.json) — keep every action inside it.

### actors
`who`: a cast id or `id@variant` (`"you@headtorch"`, `"triage_nurse@turned"`, `"ben@cut_hand"`), or a W01
zombie variant (`"z_cap"`); `key` names a second copy (two zombies of one variant). Fields: `x, y` start,
`face` 1 (right) / -1 (left), `expr`, `prop` (`"phone"` or `{type, hand: 0|1, rot, scale}`), `hidden`,
`hands` (IK targets in the figure's own units — figure 100 tall, feet at 0, facing right; e.g. a handlebar
`[[8,-56],[9.5,-56]]`), `z` (draw order; default = feet y).
`do` = steps in time order; each changes only what it names, the rest persists:
- `pose`: `stand stand_front stand_back alert point raise_hand hands_on_head hold_phone carry_front
  reach_forward push pull crouch kneel sit_chair sit_floor hug_knees lie_back lie_side cower arms_crossed
  hands_to_face write_board throw_wind throw_release slap_down ride ride_foot_down` · zombies `z_stand z_back
  z_front z_crouch_over z_bang`. Changes blend over 0.25 s. Everyday acting (hands_on_hips, think_chin, look_far,
  kneel_tend, sit_type, sleep_curl …, cycles beckon / type / pant / nod / sob / scrub / fidget) → `guide/everyday-acting.md`.
- **Natural motion** (`h2/cast.json → motion: 7`, set by `h2-init` for every new episode; 7 = the ground-fight kit's automatic parts): limbs keep their length through a
  blend, the body leads / arms trail / head last, big changes get a small anticipation + follow-through, living people held
  still breathe, shift and glance, and gesture with the free hand while they `say`; feet step (no skating), turns pass the
  front view, walks speed up / slow down, eyes follow the talker / the threat, faces blink and jerk on a scare, lone dead sway
  and twitch, hanging hair / coat hems / scarf ends / backpacks swing with the body; moves up / down
  the screen walk front / back view, still poses ease into a walk, heads turn back to a talker behind, people flinch at bangs,
  walks follow mood / load, feet sit on stairs (on the treads when the ground has `steps`) / slopes, talking mouths follow
  the voice's shapes, snappy hand / foot moves and jumps smear (`go.depth: false`, `flinch: false`, step `smear: false` = off). Nothing to write for it — give slow,
  big changes a real `blend` (0.5–0.9 s) and let the engine act; `flow: false` on a step / `idle: false` on an actor = off.
- `go: { to:[x,y], gait, dur | speed, arc, ease, face }` — gaits `walk run sneak shamble sprint`
  (speeds ≈ 95 / 330 / 55 / 60 / 420 px/s). Facing turns automatically. `arc` = jump height (vault a counter).
- `cycle: { name: "wave"|"climb"|"paddle", rate, x }` — a loop in place (`climb` x = ladder offset).
- `expr`: `neutral alert scared terrified worried sad crying happy relieved determined tired sleeping
  shout talk`; `look: [dx, dy]` gaze (−2.5…2.5; + = forward, − = back; dy − = up).
- `say: seconds` — mouth follows the real narration (quoted dialogue only: Zoe's text, "Back doors",
  the nurse, the instructor, the note). `tremble: 0..1` shaking (fear, cold, the key at the lock).
- `prop`, `hands` (set / `null`), `face`, `hide` / `show`, `fade: seconds` (fade out).

### crowd
`{ kind: "zombie"|"human", mix: "street"|"pool" (zombie variant pool), n, area: [x0,y0,x1,y1] (feet),
face: 1 | -1 | [tx, ty] (look at a point → profiles at the sides, backs in front), view: "side"|"back"|"auto",
behavior: "idle" | "still" (H2-E010: arms hanging, slumped — the dead that stopped hearing; a phase into it lowers the arms over `blend` s) | "bang" | "crouch" | "move" (with go: {to, dur, at, spread, gait}), stagger, freeze:
[[t0,t1]] (their clock stops: silence), jerk: [t] (heads snap to a sound), seed, who: [ids…] (fixed list) }`.
Humans: `pose` (`stand`, `mix`, `sit_floor`, `lie_back` …), `expr`, `panic: true`. Keep crowds ≤ 30 figures.
Walking in through a door / tunnel mouth (phase `enter`) and restless waiting (`restless`) → `guide/everyday-acting.md`; trailing a
moving object (`follow`, `trail`) → `guide/robots.md`.

### objects (stage space unless `front: true` = drawn above the actors)
`ringwaves {x,y,scale,notes:[cycle,on]}` sound rings (motion 10: `notes: [[t0, t1], …]` = time windows) · `glow {x,y,r,color,alpha,pulse,flicker,follow}` ·
`label {text,x,y,size,font:"mono"|"hand",at}` short English tag ("1 m", "39.5°C", "20 m") — rare, only a
fact the eye needs · `route {points,at,dur}` dashed path · `measure {x,y1,y2,text,at}` · `tally {x,y,n,at,step}` ·
`prop {prop,x,y,scale,rot,go:{to,at,dur,arc,spin}}` a free object (cool bag on the steps, a thrown kickboard) ·
`bike {x,y,with:"you",dx,face}` the e-bike (with = rolls along with that actor) · `phone_ui {from,text|photo,x,y,w,at,front:true}`
the phone held up to camera with Zoe's message / photo · `doors {x,y,w,h,open:[[t,0..1],…]}` sliding glass ·
`crack {x,y,w,h,at,dur}` glass cracking · `word {text,x,y,size,color,font,at,dur,skew,quad}` paint / whiteboard
writing revealed left→right (someone writing by hand on a surface, a held sign: `writing` / `sign`, guide/writing-text.md) · `splash {x,y,at}` · `footprints {points}` · `beam {follow,len,angle}` head-torch
beam · `bubble {x,y,w,h,at,items:[{prop,dx,dy,at}]}` thought bubble with props (memories, plans) ·
`shape {d,fill,stroke,w}` any SVG path (a locked door bar, a rope). All take `at` / `until` / `on`.

**Effects and set pieces (engine 2026-10-17, H2-E001)** — use these instead of hand-drawn `shape` stand-ins:
- `fire {x, y (base), w, h, n?, grow?, die?:[t,dur], glow?}` — animated flames (two layers, ember bed). Painted fire
  on a plate stays; add `fire` where the fire is NEW or must grow/spread in the shot.
- `smoke {x, y, w, h (rise), n?, period?, drift? (px sideways over the rise), color?, alpha?, thick?}` — rising puffs.
- `water {from:[x,y], to:[x,y], arc?, w?, grow?, splash?}` — a jet (a hose, a burst pipe). NOT for pouring from a container or a tap.
- **Pours (owner 2026-10-26: "the jug never tips but water comes out; the stream misses")** — always `pour`:
  `pour { actor, into: <index of a prop object> | to: [x, y], at, until, tilt?, rise?, color?, core?, w? }` — the actor's HELD
  container (jug, teapot, bottle_water, steel_bottle, mug) tips forward over `rise` (0.55 s); past ~70 % of the tilt the stream
  leaves the SPOUT, falls on a gravity curve, thins and lands in the receiver's mouth (rings, droplets); at `until` it tips back,
  the stream breaks off and a drip follows. `into` = a free `prop` (mug, bottle_water) — its mouth is known; anything else:
  `to` = the mouth point. Put the receiver on a real surface (counter, table, floor) a little ahead of and below the spout, and
  raise the pouring hand so the spout is above the mouth (`hands: [null, [x, y]]`). Tea: `color "#a8651f", core "#d9a05a"`.
  A fixed source (a tap, a pipe, a tarp edge): `pour { from: [x, y], into | to }` — the stream falls STRAIGHT down; the receiver
  must be under it (validate warns). A tank or wall with no painted tap gets `tap { x, y (spout mouth), face, s?, color?, open?:
  [[t, 0..1]] }` (brass, cross handle). Both draw in front of the plate's cut-outs. Containers: `jug` (handle at the hand, lip
  forward), `teapot` (new), `mug`; held `bottle_water` stays upright.
- **Lights going out** (owner 2026-10-26: never black shapes / a dark tint): draw the SAME view with every light off as a `base`
  variant plate, then `plate_fade { plate, at, dur, dir: "right"|"left"|"down"|"up", feather?, beats? (district by district),
  to? (0..1, how far), region?: [[x,y],…] (only there, soft edge), out?: t | { at, dur?, beats? } }` — the lights-off twin fades in over the
  lit plate in one direction; the shot's cut-outs fade too. dur 0 = already out. `out` = power back on: the twin pulls back the way it came. Fast `dur` (0.3–0.5) = a power cut. The same tool removes a
  painted object someone picks up: a twin plate without it + a small `region` fade at the pick-up beat (H2-E014: the rice sacks).
- `rope {from:[x,y] | {actor, hand}, to:… , sag?, w?, color?, throw?:{at,dur,arc}, sway?:{amp,period},
  load?:{prop, scale, from:t0, to:t1, swing?}}` — a thrown / hanging rope; `load` carries a prop along it
  (the bag, the jerrycan). Ropes and water draw ABOVE occluders by default (`front: false` to put them behind).
- **Doors that move = the plate's painted door (owner 2026-10-21).** Never a guessed box: measure the painted door ONCE per
  plate into `plates_meta[plate].doors[name]` and name it in the shot — `rolldoor { door, open, shake, layer: "actors", z }`
  or `hinge { door, open, shake }`. The engine cuts the moving door out of the plate (its own slats / leaf, lines, colour and
  light, night/dawn variants included) and moves it along the measured perspective. Measure with
  `python pipeline/h2/plate_zoom.py h2/plates/<plate>.jpg x0,y0,x1,y1 out.png --step 10 [--quad x,y,…]` (stage coordinates,
  the quad drawn over the painting to check it); every light variant of the place gets the same `doors`.
  - roll shutter: `{ kind: "roll", quad: [tl,tr,br,bl] (top = where the painted curtain's bottom strip — rail + handle —
    starts, bottom = the floor), rail: u (that strip's height / the quad's), src: { quad: the painted slats above, slats: n,
    cycle?: 1 } }` — `open` 1 = as painted, 0 = shut to the floor (old values keep their meaning).
    A shutter painted rolled UP shows no slats: add `src.plate: "<twin painted SHUT>"` (pixel-locked `base` twin) and the
    slats + the bottom rail (from the twin's floor) come from it; put a `plate_fade` to that twin in the shot (dur 0.05, once
    it is shut) so build/preview ship it. Example: H2-E019 sh_s1_003 (mouth_open_day / mouth_shut_day, a rear-view code car
    cut by the slam: body behind the curtain once past the plane, bumper in front).
  - hinged leaf (door, gate, lorry ramp, hatch): `{ kind: "leaf", quad: closed corners, hinge: "left"|"right"|"top"|"bottom",
    open: the corners swung 90° (hinge corners repeat), painted: "closed"|"open", inside?: colour of the opening behind a
    painted-closed door, patch?: { poly, from: [dx, dy] } (plate copied from an offset over a painted-open leaf once it
    moves — pick an offset along the ground's lines), tex?: { u: [a,b], v: [c,d] } (only the clean part of the painted leaf,
    e.g. where a painted barrier crosses it), z? }` — `open` 0 = closed, 1 = 90°. The free edge runs on the ellipse through
    the closed and open corners, so a ramp, a door into the room or a gate toward the camera all keep the plate's angle.
  - `validate.mjs` warns on any `rolldoor` / `hinge` without `door`. The old box forms (`quad` / `x,y,w,h`) stay only for
    plates with no painted door at all.
  - Measuring a door does NOT open it: every shot that opens it needs the object, e.g. `{ "type": "hinge", "door": "cabin",
    "open": [["20%", 0], ["30%", 1]] }` (H2-E025 sh_s7_028_1 had only the door SFX). A door painted on an object that is itself
    a plate occluder (a cabin / building in `fg` with all four door corners inside its polygon) is lifted above that occluder
    together with its dark opening (engine 2026-11-03; before, the occluder's painted closed door covered the moving one).
- `tint` may change in the shot: `tint: {color, alpha, to:{alpha, color?, at, dur}}` (lights off / on).
- Gaits: `go: {to, gait: "climb"}` (side-on ladder), `"climb_back"` (face-on ladder, seen from behind),
  `"crawl"` (hands and knees under smoke), `"slide"` (down a pole). Poses `crawl`, `pole_slide`, `climb_hold`.
  On ladders and poles the feet leave the floor: give the actor a fixed `s` (plates_meta notes) and `offWalk: true`.
- Expression `eyes_closed` (no "z z"). Props (`prop` in hand, or a free `prop` object): `air_set` (breathing set),
  `jerrycan` (water, blue), `fuel_can` (red), `tin`, `pot`, `camp_stove`, `shopping_bag`, `bottle`, `bucket`,
  `hose_roll`. Body item `air_pack` = a breathing set worn on the back (add it with a variant or a one-shot `who`
  variant). Cast variant `nell@no_backpack` once she has shrugged the backpack off indoors.

**Carrying props (H2-E002, owner 2026-10-18).** With `cast.json → "carry": true` a held prop keeps screen-up
(a tray stays level, a bucket hangs straight) and some set the holding arm: `tray` is held flat at shoulder height,
`plates` / `napkin_bottle` on the palm at waist height, `bottle_case` in front with both hands. Upright props:
`tray plates napkin_bottle bottle_case wine_glass bottle ticket padlock radio bucket bucket_full pot jerrycan fuel_can
shopping_bag cool_bag paint_tin satchel`. Props have real sizes (a bucket ≈ knee-high when it hangs). A prop that is
put down must reappear as a free `prop` object where it was put; never let a held prop just vanish.

**Sound beds.** A looped id (`amb-*`, panic crowds) in a shot's `sfx` runs to the END OF THE SCENE unless the cue has
`dur` — cue a bed once, give it a `dur`, and switch the scene bed with `scenes[n].ambience_until`; `scenes[n].ambience_from: "<shot id>"` starts the scene bed
with that shot (a quiet opener before a loud hit). The build drops a
repeat of the same bed while it still plays (anomaly). The scene ambience must fit the place and the moment (a busy
restaurant only while the diners are there; a quiet room after).

**Now vs. not-now (owner 2026-10-18, H2-E002-1).** A line that comments, explains a general fact, remembers, imagines
or speculates ("People think a waiter just carries plates", "It's the staff's test code, learned by every new starter",
"you have walked this floor ten thousand times") must NEVER be staged like the live story — the viewer reads it as
"happening now" and the plot gets confused. Give it `stage.look: "memory"` (sepia, washed, vignette, cream edge) or
show it through the live action itself (the character doing exactly that now). A memory shot may use a past state of a
place (the busy dining room) — the live story never does.

**No explanatory thought bubbles.** A `bubble` that only illustrates the narration (a tray and glasses for "a waiter
never walks past a guest") reads as fake. Show it in-world (an action, a written ticket / order pad / note in the scene,
a phone screen) or as a memory shot. Bubbles only for a character truly picturing something specific, rarely.

> Moved to modules: `guide/animals-farm-site.md` (see `pipeline/h2/GUIDE_MODULES.md`).

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Vehicles**: `{ type: "vehicle", id, kind: "car"|"van"|"pickup"|"recovery"|"lorry"|"livestock"|"plough", x, y (wheels on the
  ground), s?, face?, color?, cabColor?, glass? (0..1), moves: [{ at, dur, to: [x, y], ease? }] (reversing = moving against
  `face`), run: [[t0,t1]] (shake + exhaust), lights: [[t0,t1]], beacon: [[t0,t1]] (flashing roof light: recovery, plough),
  ramp: [[t, 0..1]] (livestock: 1 = rear ramp down on the ground, 0 = shut), z? }`. Riders: actors with `ride: <id>` and
  `seat` — car `driver`/`passenger`, van `driver`, pickup `driver`/`bed`/`bed2`, recovery `driver`/`bed`, lorry/livestock
  `driver`, plough `driver`/`back`/`back2`; they are drawn inside, seen through the window. When a vehicle painted on the plate
  must move, frame the shot so the painted one is out of view (or cover it with a `shape` in the ground colour) and use a
  code vehicle instead.
- **Hinged doors and gates**: `{ type: "hinge", kind: "door"|"steel"|"field_gate"|"bars", x, y (hinge foot), w, h, side: 1|-1
  (which way the free edge lies), open: [[t, 0..1]] (0 shut → 1 swung ~85°), toward?: true (swings toward the camera),
  color?, shake?: [[t, dur, amp]], z? }` — sorted with the actors (people walk in front of / behind it). Two leaves = two
  objects. Over a gate painted shut, cut the painted one out of the shot's frame or cover it.
- **Turning a held prop over time**: step `propTo: { rot, dur, ease }` (degrees, + = clockwise in the figure's facing frame;
  works on upright props too: a crook swung forward at an ankle ≈ `rot: 90`). `prop: {type, rot}` on a later step now
  re-aims the same prop instead of being ignored.
- **Pose mixer**: `pose: { legs: "kneel", arms: "reach_forward", lean?, ht?, bob?, sway?, view? }` (or `base: "…"` + one
  part) — the legs/body height of one pose with the arms of another. New poses `kick` (near leg swung high forward) and
  `hook_low` (both arms low forward: a crook hook, a jab).
- **Moving with a cycle**: `go: { to, gait, cycle: "climb"|"wave"|"paddle"|"crawl"|…, rate?, cx? }` runs that cycle while
  moving (phase from the distance, or `rate` cycles per second; `cx` = the ladder offset for `climb`). Animals: `go: { gait:
  "climb" }` (or `cycle: "climb"`) scrambles up a ladder; pose `dangle` = carried / lowered on a strap (use `offWalk` + a rope).
- **Crowds always depth-sort** with the actors, objects and occluders by their feet y (a herd you walk inside, a crowd behind
  a gate). A crowd that must stay behind everything (a far view through a window) takes `layer: "back"`.

**Engine pass 2 (2026-10-21):**
- **Strides are calibrated**: each gait's stride is measured from its own leg swing and scales with the figure's size, so the
  planted foot stays put for big and small (far) figures alike. Default speeds are unchanged (stage px/s): give a far,
  small walker its own `speed` or `dur` so it does not race.
- **Torch beam from the hand**: `beam { follow, from?: "hand"|"head", hand?, aim?: [x, y] | angle?, len?, spread? }` — comes
  from the hand when the actor holds a `torch` (from the head for a head torch); `aim` points it at a stage point.
- **Crowds turn their heads**: crowd `look: [{ at, to: "up"|"down"|"camera"|[x, y], dur?, spread? }]` — "every face turns up
  to the glass" (`up`: they lean back and look up), "turns toward your voice" (`[x, y]`: they face it and tilt to it), one
  after another over `spread` seconds. Works on animal crowds too (necks rise / turn).
- **Actor head tilt**: step `head: deg` (− = looking up, + = down).
- **Talking without a quoted line**: `expr: "talk"` or a step `chat: seconds` moves the mouth in a speech rhythm (reported
  speech, someone explaining off-mic); `say` stays for quoted lines (lip-sync to the voice).
- **No blinking**: actor `blink: false` (or a step `blink: false|true`) — a stare.
- **Light check**: `node pipeline/run.mjs h2-light <ID> --scenes` before writing plates.json (the lights each place needs);
  `h2-merge` reports plate light vs scene time shot by shot. A line that moves the time itself ("At dusk…", "Last night…")
  sets `stage.light: "dusk"|"night"|…`.

**Engine pass 3 (2026-10-21):**
- **Several ground lines**: `plates_meta.<plate>.grounds` (or a one-off `stage.grounds`) = `[{ id, area: [x0,y0,x1,y1] |
  poly: [[x,y]…], ground: [[y, px], [y, px]] }]` — a raised cow standing, a stair, a deck on the water, a rooftop. Feet inside
  an area take its size; an actor (or crowd) with `ground: "<id>"` uses that line anywhere; a step `ground: "<id>" | null`
  switches it (climbed up / stepped down). Parlour plates have `stalls` (the raised standing, s 3.1).
  A STAIR flight: an entry with `line: [[x,y],[x,y]]` (bottom nosing → top nosing) and `steps: n` (count the treads on the
  plate) — at motion 6 the feet stand on the treads (without `steps`: on the slope line).
- **Size never jumps**: during a `go` the size blends from the take-off size to the landing size (an `arc` no longer shrinks the
  figure); `go.ground` names the line at the landing.
- **Resize over time**: step `resize: { scale: k | s: px-per-unit, dur, ease }` (× the plate size, or an absolute size now).
- **Jumping / dropping down**: `go: { to, gait: "jump", dur?, arc?, ground? }` — an airborne tuck along an arc (default arc
  ≈ 45 figure units), then a short landing crouch (`land: false` to skip) before the next pose. Poses `jump_air`, `land`.
- **Props**: `hay_bale` (both hands, in front), `food_tray` (canteen tray, both hands), `blanket` (folded, both hands),
  `key_ring`, `chain` (hanging, with a padlock), `hose_nozzle`; body item `blanket` (wrapped over the shoulders: cast
  variants `you@blanket`, `esme@blanket`); `prop: { type, hand: "mouth" }` holds a prop in the teeth (a torch while climbing —
  a `beam` follows it from the mouth).
- **Coloured pours**: `water { …, color, core }` — grain `#d9b75e`/`#f4e2a6`, diesel `#c8322a`/`#f08a6a`, milk `#f4f2ec`.
- **Rope styles**: `rope { style: "chain" }` (steel links: a chained gate, a chain across doors) and `style: "hose"` (a black
  rubber hose from a tank tap to a hand).

**Engine pass 4 (2026-10-21):**
- **Anonymous people as actors**: `who: "generic"` (+ `seed`, + `key` when there are several) or `who: "g<seed>"` (the same
  person as generic crowd member <seed>) is a full actor — `do` steps, props, `say`/`chat`, poses. Generic actors (only
  they) take `dress: { hair, headwear, body, face, height }` to look like someone specific: the grandfather in a memory
  (grey `flat_cap`, white `beard`, brown coat), a passer-by in a red coat. Never use `dress` to restyle the approved cast.
- **Crowds change behaviour in a shot**: `phases: [{ at, behavior, go?, face?, pose?, panic?, expr? }]` after the crowd's own
  `behavior`/`go` — each phase picks up where the crowd was (a move stops where they got to when the next phase starts);
  `go.at` is relative to the phase. `go.away: [x, y]` (+ `dist`) scatters every member away from a point (a flock bolting, a
  crowd fleeing a bite) instead of toward `go.to`. Works for zombie, human and animal crowds; `look`, `jerk`, `freeze` still
  apply on top. A crowd that finished a move keeps facing the way it went.

**Engine pass 5 (2026-10-21):**
- **Partial occlusion — `sink`**: an actor (field or step) or a crowd takes `sink: depth` (0..1 of a person's height hidden
  from the feet up) or `{ depth, edge: "straight"|"grass"|"leaves"|"crowd"|"water", to?, at?, dur? }` (`to` sinks / rises over
  time: crouching down into the maize, wading out of a pond). The cut follows the figure. Use it only where something in
  the picture explains it (stalks, bushes, a pond, a packed crowd in front) — on open ground it reads as cut-off legs.
  Occluders still do the solid things (counters, cars); `z` on an actor still forces it in front of / behind an occluder.
- **Phone signal**: `phone_ui { signal: 0..4 | [[t, n], …], notice: { text, at, until? } }` — the bars change on their beat;
  at 0 they grey out and the line under the contact reads "No service"; `notice` puts a grey pill across the chat ("Call
  failed", "Message not sent").
- **Flashes of other plates in one shot**: `stage.flash: [{ at, dur, plate, cam?: { from: [x,y,z], to: [x,y,z] }, look?:
  "memory" }]` — quick cut-ins of other places inside one narration line ("the hooter, the stair, the sale ring, the
  parlour"), plate only (no figures), ≥ 1 s each (no FLASH CUT), the stage underneath carries on.
- **Moving shapes**: `shape { d, …, keys: [[t, { x?, y?, rot?, scale?, alpha? }], …], origin?, ease? }` — a plank swung onto a
  window, a board sliding, a sign falling.
- **Mouths on beards**: a bearded face now opens a small skin-coloured patch round the mouth when it talks or gapes, so the
  mouth reads on the beard (no change for faces without a beard).

> Moved to modules: `guide/boats.md` (see `pipeline/h2/GUIDE_MODULES.md`).

**Precipitation (H2-E005).** `{ type: "precip", kind: "hail"|"rain"|"snow", n?, area?: [x0,y0,x1,y1], speed?, angle?, size?,
color?, alpha?, grow? (s to full density), front: true }` — falling hailstones / rain streaks / snowflakes over the stage
(`front: true` to fall in front of the actors). Pair hail with `fx.shake` on impacts and the hail sound.

> Moved to modules: `guide/animals-farm-site.md`, `guide/fights-combat.md` (see `pipeline/h2/GUIDE_MODULES.md`).

## 3. Rules

1. **One idea per shot, staged so a viewer gets it in one second — and ACT WHILE NARRATING (owner 2026-11-27, H2-E040)** — who, where, what changes. Show the ACTION of the line continuously **while the voice is speaking** (never pause/freeze waiting for a line or clause to finish before starting the next move, weapon draw, or blow; chain compound actions seamlessly across beats and cuts).
2. **Continuity — ONE PLACE = ONE TAKE (owner 2026-11-23, H2-E018 2:38: "same place, the story goes on, but it keeps jumping to a
   new shot and zooming in")**: a plate is ONE painted camera angle, so a cut between two shots on the same plate can only re-zoom the
   same picture = a jump cut. With `cast.json → carry: 1` (h2-init writes it) h2-merge runs `pipeline/h2/carry.mjs`: consecutive shots
   of one scene on one plate become one continuous take — the next shot opens on the exact frame the previous one ended on and the
   camera GLIDES into its own framing (push-in / pull-back / pan, `stage.carry.glide` ≈ 0.6–1.4 s), every figure starts where it stood,
   facing the same way, in the pose it had (a short walk / turn / pose blend brings it to your planned start), a body still falling keeps
   falling, and anyone visible at the end of the previous shot whom you left out stays where they were. So PLAN THE PLACE AS A TAKE:
   - each shot starts where the one before ends — same people, same spots (same `ground`), same props in hand, the dead still down;
   - nobody appears out of nothing: a newcomer enters from off-frame / through a door, or is already in the shot before;
   - the people in the room stay in the room: a medium / close shot that leaves someone out must frame AWAY from where they stand;
   - framing changes are camera MOVES (wide → push in on the beat → ease back), never a new set-up of the same picture;
   - a real cut in one place only with a reason: another plate of the place (another angle), a time skip in the line ("At noon…",
     "Later…" — detected), or `"cut": "<reason>"` on the shot in the part file.
   A boundary that breaks these stays a hard cut and is reported: `node pipeline/h2/carry.mjs <ep> --check --parts N` (read-only,
   reads the part files) → POP (appears from nothing), JUMP (more than a step away at the seam / changes ground / a left-out figure
   fills the new framing), STATE (knocked down → standing: give it a rise), plus notes PROP (holds something else: `stow` / `draw` /
   `swap`), DEAD_IDLE (a live dead one kept standing: give it its move). Report after h2-merge: `h2/carry_report.json`.
   Characters keep their cast look; story variants (`@headtorch`, `@cut_hand`, `@engaged`) only in the parts listed in cast.json.
3. **Scale & ground**: feet on the plate's ground line inside `walk`; nobody floats or stands in a wall. In a
   close-up, zoom the camera — do not blow the figure up past the plate.
4. **Faces read**: in a crowd scene the protagonist is nearest the camera or clearly separated; the threat
   is visible in the same frame when the line is about danger.
5. **Content limits**: no gore, no bites shown, nobody killed on screen (a zombie lunges → cut away); death
   by absence; no children in danger. "Goes down under her" = the nurse is knocked out of frame, cut.
6. **Text on screen** only via `label` / `word` / `writing` / `sign` / `phone_ui`, English, short. Never the episode code.
7. **Sound**: list SFX the action makes on the shot (`sfx`), e.g. a slam on `doors` closing, `glass-break` on
   `crack`. Ambience per scene (`scenes[n].ambience`). Music only on a few `music_cues`.
8. Calm camera, accents only on the hits (SHOT_GUIDE §4). Never two accents in a row.
9. **Framing (owner 2026-11-01, H2-E020 review — "too many close shots, the people fill the frame, I can't see the
   setting"; make it cinematic).** Measure by the biggest figure's height on screen (feet → head top, as a share of
   the 1080 frame height; `validate.mjs` prints it per shot and per part):
   - **wide / establishing ≤ 25 %** — the place reads first: every new place and every scene opens here (or pulls
     back to here within the first 2 s), and big events (crowds, the mass kill, vehicles, weather) live here. ≈ 30–50 %
     of a part's shots (owner 2026-11-09: "I like many wide shots, 40–50 % is fine" — never cut wides just to lower the share).
   - **full / medium-wide 25–45 %** — the default: whole body, feet on the floor, the room around them, the props and
     the threat in the same frame. ≈ 30–50 %.
   - **medium 45–60 %** — dialogue, quoted lines, a prop in the hands, reactions. ≈ 15 %.
   - **close > 60 %** — ONLY a key beat: a reveal, a confession, a face at the twist, a hand on a key/lever. Mark it
     `stage.framing: "close"` (validate warns on any unmarked one), at most ≈ 10–12 % of a part's shots, never two in a
     row, and better reached by a slow push-in from a wider frame than started cold.
   - Composition: figures on the thirds, not dead centre; headroom above heads (the head never touches the top edge);
     use the plate's depth (figures mid-ground, an occluder or furniture in the foreground) instead of bigger figures;
     move figures back along the ground line (smaller `s` from the plate's measured ground) rather than zooming in;
     an object close-up (key, phone, note) is fine as an insert — it is not a figure close-up.
   - Deep zooms (≥ 1.6) are for objects/inserts and the key beats; a scene of people talking sits at zoom 1.0–1.35.
   - **Tools (2026-11-01, H2-E023).** `node pipeline/h2/framing.mjs <ep dir> [--file h2/parts/pNN.json] [--list]` runs the
     engine at five moments of each shot and reports the bands by screen time, per part, plus composition breaks (head cut
     or < 4 % headroom, feet cut at the ankles, a new place not opened wide, two closes in a row); `h2-merge` prints its
     summary. `--fix [--dry]` rewrites `stage.cam` in the part files (old copies in `h2/parts/_preframe/`): pulls back toward
     the band (new place / breather after 3 medium+ shots ≤ 25 %, others compressed, never above 45 %), fixes headroom and
     ankle cuts, keeps `framing: "close"` shots, accent pushes and readable screens/papers, and NEVER reveals a figure the old
     frame kept out (an actor waiting off frame, one that walked out, a vehicle's start/end) — its report names the shots a
     close plate still holds back.
   - **Close plates → painted margin.** When zoom 1.0 of a plate is already too close (the dojo: a figure at 55 % of the frame),
     `node pipeline/h2/plate-extend.mjs <ep dir> --only a,b` has the image API paint the world around the plate (the original
     sits pixel-exact in the middle) → `h2/plates/<id>__ext.jpg` + `plates_meta[id].ext = [left, top, right, bottom]` (fractions
     of the plate). The camera may then go below zoom 1 on that plate (to 1 / (1 + left + right)); coordinates, occluders,
     doors and spots stay as measured, tint covers the margin. Not under rain/snow without an `area` or a `plate_fade` (they
     are drawn for 1920 × 1080). Look at every `__ext.jpg` (a wall opened onto the street, a second copy of the room, a seam)
     and redraw with `--only <id> --force`. Twins are painted with their base's extension as a reference. NB merge_meta.cjs
     style re-generation of plates_meta.json must keep `ext`.
     Since 2026-11-09 (owner: seams, doubled doors, "a room inside a room", H2-E018 5:20 / 5:30 / 6:20): the painter draws the
     middle up to ~20 % bigger than the canvas had it; the fit searches scale 0.70–1.10, bends the painting onto the plate's lines
     (smooth dense flow) and feathers 7 % INSIDE the plate's edge, so the plate is pixel-exact except that band. Each side is
     checked (`agree` < 0.6 → that side is cut: no margin there, the camera stops at the plate's edge on that side). Default
     `--m 0.35` (lands near 0.2 a side), up to `--tries 3` paintings per plate, the best kept; `--paste-only` re-fits a kept
     painting (its m in `h2/extend/<id>__painted.json`).
   - **`cam.frame` for new plans:** `"cam": { "frame": "you" | ["you", "ines"], "size": "wide" | "full" | "medium" | "close"
     | 0..1, "place": "left" | "right" | "centre", "drift": 0.03 }` — the engine works out x, y, zoom from where the subjects
     stand at t = 0 (thirds: the subject looks into the open side; feet at 82–86 % of the frame for wide/full, 10 % headroom for
     medium/close). Prefer it to hand-typed zooms; `from`/`to`/`keys` still work.
10. **Detailed motion — every future episode, where the line needs it (owner 2026-11-02, after the E023 big-hall pass).**
   The detailed movement kits built so far are channel tools, not one-episode tricks: plan with them whenever a line shows an
   action, and add a new pose / step to the engine (with a demo) when the story needs one the kits lack. Nobody stands stiff
   through a line — someone moves, turns, reacts.
   - **Fights**: one `strike` / `combo` step per blow (wind-up, hit-stop, recoil are automatic), martial-arts mocap poses
     (guard, jab/cross/hook/uppercut, front/round/side/back kicks, knee clinch, sweep, blocks, bow, horse stance, `shuffle` /
     `bounce` guard cycles), joint locks (`arm_lock`), `grip`, breakfalls, `hit.getup` + `rise` for body blows, head blows
     kill; weapons (staff, crowbar, guns with aim poses, `reload`, knife); `reach-check.mjs` on every fight part.
     **Fights are FAST and continuous (owner 2026-11-02, H2-E023):** the narration says 1–2 short lines ("All four are down
     in seconds") and the line's `pause_after` (1.5–2.6 s) gives the shot room; the stage is ONE dense sequence — attackers
     already close or rushing in, a blow every ≈ 0.6–0.9 s, the hero turning / stepping between targets, the partner taking
     one, `cam.keys` pushes on the big hits, SFX on every contact. Never stretch blows to fit a long sentence; never stage
     one blow per narrated line.
   - **Small acting**: `expr` changes on the beat (scared → determined, `kiai`, `shout`), `look` turns to the sound,
     `tremble`, `hands_on_head`, `cower`, `hands_to_face`, `point`, `raise_hand`, hand signals (`sig_fist`, `sig_flat`), kneel
     to check someone, `hand_on_shoulder_walk`, carries, pours that tip the container, phones used (`phone_ui`).
   - **Crowds that live**: seated audiences (human crowd `pose: "sit_chair"` on each tier with its own `grounds` line, faces on
     the action), crowd `look` (heads turn), `jerk`, `freeze`, `phases` (sit → stand → panic run to the exit, `panic: true`),
     crowd `kill` waves for mass kills, zombie `bang` / `still` / `lie` → `rise`.
   - **Bodies in space**: walk / run / sneak / sprint / `low_crawl` / jumps (`arc`), climbs that slide behind occluders, doors
     measured in `plates_meta.doors` that actually open, vehicles with riders.
   Check the previews for motion, not only for the picture: if a shot's line is an action and nothing moves, restage it.
11. **The hero never strolls beside the dead (owner 2026-11-16, H2-E035 13:59 / 16:29 / 18:22).** Live dead within ≈ 5 m = he
   fights, flees or is hidden by something IN the plate; a herd within ≈ 20 m = he sneaks, hides or runs; dead the line puts far
   away ("behind you", "far below") are staged far or without him; "pour / surge / charge / stream" = the dead RUN; he reacts
   within 0.5 s of being seen. `stage.nearOk: "<why>"` only where the script wants the closeness (stand still in the dark). Gate
   `node pipeline/h2/threat-check.mjs <ep dir> --part N` clean — `guide/threat-staging.md`.

## 4. Workflow for one part (agents)

1. Read: this guide (the core), `pipeline/h2/ENGINE_INDEX.md`, the modules your brief names (`pipeline/h2/guide/`), `pipeline/SHOT_GUIDE.md` §4 (camera tiers).
   Your part's data in ONE call: `node pipeline/h2/part-pack.mjs <ep dir> --part N [--from <id> --to <id>]` — scenes with their
   % CAST lines, every shot (id, video time, dur, layout, tags, day card, the clause to draw), the plates meant for the part
   (light, twin, subject, spot / ground / door / occluder names, `measured`), the cast ids and variants valid in the part, the
   crowd mixes. `--plate id,id` = coordinates of the plates you stage on. Do not dump shots.json / plates_meta.json /
   cast.json / plates.json / timeline.json with `node -e`, `cat` or `sed` (they were ~10 % of all planning tokens).
   Look at the plates you will use (`episodes/<ep>/h2/plates/<id>.jpg`, coordinate grids in `h2/grids/`,
   `h2/grids2/`, or make one: `python pipeline/h2/plate_grid.py <ep>/h2/plates <out dir> id,id`).
2. Write `episodes/<ep>/h2/parts/pNN.json` (NN = part, two digits):
   `{ "part": N, "shots": [ { "id", "stage", "sfx"? , "fx"? } ], "scenes": { "<scene n>": { "location", "ambience", "ambience_vol"? } },
     "music_cues": [ { "from": "<line id>", "to": "<line id>", "mood" } ], "facts": { "<line id>": "short real fact" } }`.
   Every `layout: "full"` shot of the part gets a `stage`; `card` / `scorecard` / `fileclosed` shots keep
   their H1 layout (leave them out). Timings: prefer `"40%"` strings (they scale when the voice is re-timed);
   seconds only for short physical beats (a 0.3 s slam).
3. `node pipeline/h2/validate.mjs <ep dir> --file h2/parts/pNN.json` → fix every ERROR and warning. Shots with a `strike` /
   `combo` also run reach-check (a blow out of reach = a warning to fix). ERROR on a drawn `NaN` and on a `region` that is not a
   polygon `[[x, y], …]` (never a box); `nan-scan.mjs <ep dir> [--file …]` is the same NaN check alone (`run.mjs build` runs it).
4. `node pipeline/h2/preview.mjs <ep dir> --file h2/parts/pNN.json --tag pNN` → look at
   `h2/preview/pNN/snaps/contact-sheet.jpg` (and single frames there). Check: figures stand on the floor at a
   believable size, nobody inside a wall/desk, faces readable, the action of the line is visible, no two shots
   in a row look the same. Fix what is broken, then STOP and report: the picky visual pass is done by a FRESH review
   agent with `pipeline/h2/REVIEW_BRIEF.md` (one per 1–2 parts, after the planners; 2026-11-04 — a small context per
   look and an eye without the planner's assumptions). Use `--shots id,id` to re-check a few.
   Token budget (2026-11-04): every image and every output line stays in your context until you finish — open the contact
   sheet first and a single frame only for a shot that looks wrong there; re-preview only the shots you changed; validate
   prints only problems (`--verbose` adds the per-shot lines); pipe any other long output through `| tail -n 40`; look names
   up in `pipeline/h2/ENGINE_INDEX.md` and read only the modules you need — never `channel/h2/rig.js` / `stage.js`.
5. SFX names: search the channel library — `node pipeline/sfx-find.mjs door slam metal` (`--amb` ambience beds, `--bgm`
   music by mood); never print the whole `library.json` (~2,600 items).
   A new sound = `{ "name": "new-id", "at": 1.2, "desc": "what it sounds like (ElevenLabs prompt)" }`.
   Ambience ids start with `amb-`. Music moods: tension, suspense, curious, somber, warm, hopeful, calm,
   climax, ending — 1–2 short cues per part at most, on the emotional peak.
6. Never edit shared files (rig.js, stage.js, cast.json, plates_meta.json, shots.json, other parts). If a plate's
   scale/walk is wrong, compensate with `scale` on the actor/crowd and REPORT the correction.
7. Engine passes only (not planners): before the first edit to rig.js / stage.js take a regression baseline —
   `node pipeline/h2/regress.mjs baseline --set <name>` (~600 shots of recent episodes + their `_demo` shots, rendered in node, no
   browser, ~15 s) — and after every change `node pipeline/h2/regress.mjs compare --set <name>`: every old frame must be identical
   (exit 1 + the first differing characters of each changed frame otherwise). `--engine <dir>` renders a backup copy of the engine.

## 5. Occluders, screens and paper (2026-10-17, owner feedback on the first render)

**Occluders (masks) — never fake them with drawn shapes again.** A figure goes BEHIND furniture, cars, counters,
glass, reeds… through a piece of the plate itself: `episodes/<ep>/h2/fg/<plate>.json` =
`{ "fg": [ { "id": "desk", "poly": [[x,y], …], "z": 770, "alpha"?: 0.4, "tint"?: "#9fc4d6", "tintAlpha"?: 0.18 } ] }`.
The polygon is cut out of the plate image and drawn over every actor / crowd member whose feet y < `z` (they stand
behind it); feet y > `z` = in front. Rules: hug the object tightly (a loose polygon also hides people in the aisle
next to it); only solid things with a clear front edge (counter, desk front, car body, bus side, bed, railing panel,
boat hull, foreground reeds/plants, door frames); `z` = the object's front base line on the floor; glass = `alpha`
0.35–0.5 (+ a faint `tint`) so people behind it read as "behind glass". A shot can drop one with
`stage.fgOff: ["desk"]` or add a one-off with `stage.fg: [...]`. Check with preview: nobody's feet vanish where
they should not. Open railings (stairs, decks, landings; H2-E036): never one polygon round the railing (it hides people
behind the gaps) — measure handrails / posts / stringers into `h2/rails/<name>.json` and build them with
`python pipeline/h2/rail-fg.py <ep dir> h2/rails/<name>.json --plates <plate>[,twins]` (one fg polygon per group, gaps open).

**Phone screens are always detailed** (owner 2026-10-26) — never a phone built from `shape`s. `phone_ui` apps: `app: "weather"`
{ place, loaded (s, "Loading radar…" before), move: [from, to], moveEnd, days, day, headline, detail, updated, signal, notice } = a
rain radar (map with river, island, streets, the hospital pin "You", a storm cell crossing, timeline, forecast card); `app:
"alarm"` { alarm, label, setAt (the switch flips on), rings, others } = the clock app. The held `phone` prop has a lit screen.
**Screens.** `phone_ui` is a real messaging app now: `{ from, time, avatarHair, messages: [ { from: "them"|"me",
text | photo: "<insert id>", time, at, typing? } ] }` — older messages with `at: 0, typing: false` give context;
new ones appear on their beat with a typing indicator, the chat scrolls. `screen { quad: [tl, tr, bl], insert |
lines: [...] | ui: "vitals", at, step, flicker, glow }` puts a picture / text / monitor UI onto any monitor, TV,
tablet or window in the plate (quad = three corners in stage px). `paper { x, y, w, h, rot, title, lines, notebook,
at, step, ink, front }` = a note / notebook page whose handwriting writes on line by line (notes, lists, the camp
rule, the pharmacist's notebook). Use them wherever the line is ABOUT something written or shown — never an empty
grey box.

**Inserts** (illustrations shown inside the animation: a phone photo, a TV picture, a page in a bubble):
add `{ "inserts": { "<id>": { "kind": "photo"|"diagram", "aspect": "3:4"|"4:3"|"16:9", "prompt": "…" } } }` to
`episodes/<ep>/h2/inserts.d/pNN.json` and run `node pipeline/h2/inserts.mjs <ep dir>` (image API, ≈ 1 min).
No text in the picture — put text in `lines` / `paper`.

**No FILE NOTE** (owner 2026-10-17, H1-E001-1 review, both methods): no case-file pages, no fact tabs, no `facts` in
part files — the job knowledge lives in the narration and the stage action. Never draw fact labels in a shot.

**Script system v5** (H2-E001 on, owner 2026-10-17): every `@ RULE` card carries a big illustration (left half of the
card): `diagram_art: { "rule_<rule shot id>": "objects only — the thing the rule is about, no people, no text" }` in the
part file, drawn after h2-merge by `node pipeline/diagram-art.mjs <ep>` (h2-merge and the build flag a card without
one). Ep. 1's open case file has a loud CASE OPEN stamp and the narrator's "Case still open." (tts adds it). The v5 card shots need no stage and are drawn by the builder: `layout: "rule"` (`@ RULE` card),
`card` (`@ STATUS`), the day card (any shot with `day_card` — the first ~1.3 s of the scene are covered, so start the
stage action after it), `scorecard` + `fileclosed` (Ep. 2) and `fileopen` (Ep. 1's open case file). Ep. 1's last part
still gets the top-level `portrait` stage: it becomes the photo on the open case file.

**Engine pass (H2-E008, 2026-10-22):**
- **Haul truck** `{ type: "vehicle", kind: "haul", id, x, y (wheels on the ground — or the lake bottom: wheels may stand in
  water), s?, face?, moves, run, lights, flash: [[t0, t1, rate?]] }`: a two-storey mine haul truck (900 × 470 rig units: a
  person = 100), yellow, tipper body over the rear wheels, canopy over the cab, the cab up on the front deck reached by a steep
  steel ladder from the front bumper (ladder foot at rig [432, 0], top [392, -300] — climbers use these × s), deck rail. `flash`
  = the blast code on its roof work lights (three short, one long, repeating; `rate` 2 = twice as fast) with a big halo that
  reads even when the truck is tiny (far shots: s 0.03–0.08). Seats `cab` (standing at the wheel behind the windscreen) and
  `deck` / `deck2` (the open front walkway left / right of the cab: drawn IN FRONT of the body). Any `vehicle` takes `water: <stage y>`:
  everything below that y is cut away (wheels standing in a lake). Moss is never painted on a plate: always this object. **Helicopter** `kind: "heli"` (small, no wheels; `y` = its belly
  in the sky; `moves` to fly it; the rotor spins while `run` or always when no `run`).
- **The blast code on any light**: `glow` objects take `code: true | rate` → the glow follows the three-short-one-long pattern
  from its `at` (a phone flashed back from the roof, the truck's lights when the truck itself is off screen).
- **Props** (rig.js): `megaphone`, `fire_extinguisher`, `bar_stool` (both swung like clubs along the forearm), `rifle`, `candle`
  (upright; add a small warm `glow` that follows the hand for its light), `jug`, the five pictogram cards `card_water`,
  `card_danger`, `card_quiet`, `card_come`, `card_no` (held up upright: white card, thick black pictogram, no letters), and
  `hard_hat_lamp` (Oduya's orange helmet with its lamp: carried by the brim, or a FREE prop lying on the floor; add a `glow`/
  `beam` for the lamp). Body item `drawing_tube` (a long cardboard tube slung on the back). W01 crowd mix `quarry` (the dusty
  dead of the quarry: overalls grey/orange, hard hats, opening-party dress and grey suit, plain street dead).

**Engine pass (H2-E007, 2026-10-22):**
- **Ambulance** `{ type: "vehicle", kind: "ambulance", id, x, y (wheels on the ground), s?, face?, moves, run, lights,
  beacon: [[t0, t1]] (the two roof beacons flash blue), rear: [[t, 0..1]] (the back doors at the left end: 0 = shut, 1 = wide
  open, dark empty body), z? }`: a white box ambulance (320 × 176 rig units: a person = 100; ≈ 6.5 m long, 2.8 m tall — size it
  from the plate's ground line), cab to the right, a red side band (as the painted Kiln Lane ambulances). Seats `driver` (behind the windscreen) and `back`.
  A silent roll = `moves` with no `run`; driving = `moves` + `run`; turning round = `face`.
- **Headwear** `mortarboard` (graduates: black square board + skull cap) and `bonnet` (the dean's soft velvet bonnet). **Body**
  `chest_lamp` (a small red bike lamp clipped to the chest with a red glow; `color`).
- **Props** (rig.js): upright (CARRY) `roses` (a bunch of yellow roses in a paper cone), `kit_bag` (big orange paramedic bag),
  `tablecloth` (white cloth hanging from the hand — waved), `oil_bottle`, `iv_bag` (a fluid bag with its line), `crate` (in both
  hands); along the forearm `mic_stand` (the base forward — jabbed); FREE floor props `stretcher` (wheeled trolley stretcher: a
  lying figure goes on top, feet line ≈ the mattress) and `carry_chair` (tracked evacuation chair, handles at the back = left;
  a sitting figure on it; move chair and rider with the same `moves`).
- **Crowds**: generic_humans entries may carry a 3rd "extra fields" object (graduation gowns = `["jacket", "#1b1b1b",
  { "length": "coat" }]`). W01 mixes `campus` (the dead in black graduation gowns, mortarboards, library staff with lanyards),
  `hospital` (nurses in blue scrubs `zh_nurse`, a porter in white `zh_porter`, a patient in a dressing gown `zh_patient`) and
  `crew` (ambulance crews in green uniforms `zk_crew`).

## 6. Motion layer, marks and code diagrams (2026-10-17, both methods)

H2 stage shots take the same `motion` and `marks` lists as H1 (pipeline/SHOT_GUIDE.md §8; part files may give `at`/`dur`
as "40%" of the shot like stage times): shake on slams, sound-wave `rings` on screams/alarms/engines, `puffs` from vents,
`glow`/`tint`, and marks (box, circle, ✓/✗, label with leader, arrow, tag, counter, popup supply card, gauge, countdown).
Image marks ride the stage camera; screen marks stay put. No full-frame diagram pages over a shot (owner
2026-10-17: `diagrams` stays empty, as in SHOT_GUIDE §8). `transition` is H1-only (H2 plates
change state with `base` plates + the stage's own fades).

## 7. Owner review notes (H2-E002-1, 2026-10-18) — check these before every render

Moved to `pipeline/h2/guide/owner-review-notes.md` (2026-12-01).
