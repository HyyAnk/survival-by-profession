# Writing, signs and text in a scene (2026-11-23)

Text a character WRITES or HOLDS UP: marker on a whiteboard or a fridge door, chalk on a blackboard or a door, paint / spray on a
wall or a road, pen in a notebook, a finger in the dust of a window, a cardboard sign held up and turned to the camera. Owner rules
still hold: legible (never an empty box), English, short; never text on clothing; never the episode code.

Engine: `channel/h2/src/stage/99l_writing.js` (OBJ `writing`, OBJ `sign`, `word.quad`) + `channel/h2/src/rig/99c_writing.js` (poses).
New types and keys only — **no motion level**: every older shot draws the same. Regress set `wr_check` (demos
`episodes/H2-E018_teacher_zombie/h2/_demo/write_demo.json` — fridge note, sign + road paint, notebook insert, far board — and
`episodes/H2-E035_chef_zombie/h2/_demo/write_demo.json` — chalk board, strike, erase + rewrite).

Which object:

| the line says | use |
|---|---|
| someone writes / paints / chalks / scratches words on something in the plate | `writing` with `writer` |
| words already there on a board / wall / door (a list, a warning) | `writing` with `done: true` (no writer) |
| a close insert of a page being written (the pen alone in frame) | `writing` + `front: true` + `pen: true` (+ a dark `shape` desk) |
| someone holds a sign / card up, turns it round, raises it | `sign` |
| one big painted word revealed left → right (roof, road) | `word` (+ `quad` for perspective) or `wall_paint` |
| a phone / monitor / TV / tablet | `phone_ui` / `screen` / `tablet_ui` (core guide §5) — not this module |
| the voice READS small writing in the scene (a logbook in a lap, a label, a gauge, a phone across the room) | `loupe` (below) — never push the camera past ≈ ×2.5 to read it |

## OBJ `writing`

```json
{ "type": "writing", "id": "menu", "surface": "blackboard", "text": "NO GAS\nTONIGHT",
  "quad": [[1345, 398], [1615, 398], [1615, 522], [1345, 522]], "writer": "you", "write": [0.6, 4.4],
  "marks": [{ "kind": "strike", "word": "GAS", "at": 5.0 }, { "kind": "underline", "line": 1, "at": 5.8 }] }
```

**The letters** are a single-stroke hand font drawn by the engine (block capitals; lower case = small capitals; digits;
`. , ! ? ' " - : ; / + = ( ) # % * ° $ & → ← ↑ ↓ × ✓`). No font file: the same in validate, preview, render and on any render PC
(the old `H2Hand` = the local Segoe Print only, falls back to a plain cursive on a machine without it). Every stroke is drawn in
order with the pen on the surface; a per-letter wobble / slant makes it read hand-made. Unknown characters leave a gap.

**The surface** — where the words lie, in stage px:
- `quad: [tl, tr, br, bl]` — the four corners of the writing area ON the painted surface (a board face, a door panel, a page lying on a
  desk, a wall, the road). The words follow its perspective (a homography: a board on a side wall, a page on a desk seen from above,
  paint on the road all foreshorten correctly). Measure it like a `screen` quad (`plates_meta.screens`, `pipeline/h2/plate_zoom.py`).
- or `x, y, w, h, rot?, flat?` — a rectangle about its centre; `flat: 0..0.9` lays it down (the far edge shrinks, the height
  foreshortens: 0.5 ≈ a page on a desk from a standing eye).
- `surface` presets (tool, ink, alignment, backing): `whiteboard` (marker, dark ink, top-left) · `blackboard` (chalk) · `paper` /
  `notebook` (pen, a cream sheet with ruled lines, notebook adds the red margin; both draw the sheet + a shadow) · `card` /
  `cardboard` (marker on a white / brown card, centred) · `wall` (brush, red paint, centred) · `door` (chalk) · `window` (finger in
  the dust) · `ground` (white paint). Any preset key can be overridden: `tool`, `ink`, `align` (left / center / right), `valign`
  (top / middle / bottom), `bg` (fill the quad: a sheet, a card; none = the plate's own surface), `ruled`, `margin`, `shadow`.
- A surface that is a plate OCCLUDER (a fridge door, a desk top, a car body cut in `h2/fg/`) is found by itself: the writing sorts just
  in front of that occluder (behind people standing in front of it). `z: <feet y>` sorts it by hand; `front: true` = over everything.

**Layout**: `text` with `\n` for new lines; long lines wrap by word to the surface width. `size` (letter height, px on the
surface) or nothing = the biggest size that fits (`maxSize` caps it); `lead` (1.55 line height), `pad` (0.08 of the smaller side),
`slant` (deg), `jitter` (0 = machine-neat, 1 = default hand), `width` (stroke × letter height), `alpha`.

**Legibility** (owner rule): letters under 16 px ON SCREEN (letter height × camera zoom) are flagged by validate (`writing / sign:`
warning). Fewer words, a bigger surface, or a closer camera — a written line the story needs is read in a medium / close shot.

**Tools** — `tool`: `pen`, `pencil`, `marker`, `chalk` (grainy stroke + falling dust), `brush` (thick, paint drips under down-strokes),
`spray` (soft edge + overspray, drips), `finger` (wide pale stroke, no tool drawn), `scratch` (thin light line with a dark lip: a nail,
a knife point). Default ink by tool / surface; `ink: "#hex"` sets it. `drips: false` = no drips.

**Timing**: `write: [t0, t1]` = the words are written over that span (the strokes share it by length; pen lifts between strokes,
longer between words and lines). Or `write: t0` / `at` + `cps` (letters per second; pen 7, marker / chalk 6, spray 4, brush 3) or
`dur`. `done: true` (or `write: false`) = already written at the cut. The object appears at its `at` (default 0) like every object.

**The writer** — `writer: "<actor key>"` (+ `hand`: 1 default / 0):
- the writer's hand holds the tool on the stroke every frame (the engine adds `grip: { obj }` steps over each writing / mark / erase
  window, 0.3 s before it, released 0.12 s after; windows < 0.7 s apart keep the grip). The tool is drawn by the object between the tip
  and the hand; the prop in that hand (a `marker` / `chalk` prop before and after) is hidden while the object's tool is in use and
  comes back after.
- **side steps** (`follow`, default on): along a text wider than the arm, the writer takes short steps to stay ≈ 22 units behind the
  tip (`reachOff`), aimed at where the tip will be; an erase is followed the same way. Not where the plan has its own `go` in that
  window. `follow: false` = stand still (a short note within reach).
- **step aside** (`reveal`, default on): when the writing is done and the writer's body stands over the words, a short walk to the
  side so the words read (`reveal: false` = none).
- place the writer within reach: feet beside the surface, the writing area between the shoulder and ≈ 25 units (arm) in front of
  it, and not higher than ≈ 100 units above the feet (a hand straight up). A board above that height needs a stool / a ladder pose.
  The side the writer stands on sets the tool's lean (`side` overrides: 1 = writer to the right of the words).
- poses (any level): `write_board` (arm up at a board), `write_wall` (square to a wall, arm forward), `write_desk` (bent over a
  desk / counter / bonnet), `write_sit_desk` (seated at a desk), `write_low` (crouched: low on a door, the floor). The hand is placed
  by the grip; the pose gives the body.
- no writer: no tool is drawn (never a floating pen) — except `pen: true` for an insert (the pen alone over a page, sized to the
  letters; `s` sets the tool's scale in px per unit).

**Marks** — `marks: [{ kind, line? | word? (+ n) | box?, at, dur?, ink?, width? }]`, drawn in the same tool after the words (`at`
default: 0.4 s after the writing, 0.8 s apart; `at: "done"` = already there):
`underline` (`double: true`), `strike` (a line through), `scribble` (crossed out hard), `cross` (an X over it), `circle`, `box`, `tick`
(after it), `arrow` (to the word from its left; or `from` / `to` as [x, y] fractions of the surface). `word` matches a written word
(case and punctuation ignored, `n` = which one), `line` = a line index (after wrapping), neither = the whole text.

**Erase** — `erase: { at, dur? (1.2), tool?: "duster" | "cloth", ghost? (chalk 0.1, else 0.04), row?, dir?: "right" | "left" }`:
up-and-down wipes along the words remove them (marks too), leaving a faint ghost; a duster / cloth in the writer's hand, chalk dust.
To write again after an erase, add a second `writing` on the same surface with a later `write` (the same `writer` is fine: the hand
goes straight from the duster to the new tool).

`point` names for other objects: `tip` (the tool's tip), anything else = the grip.

## OBJ `sign` — a card held in both hands

```json
{ "type": "sign", "holder": "you", "text": "3 OF US\nINSIDE", "w": 32, "h": 21, "hold": "chest",
  "turn": [[0, "back"], [1.2, "front"]], "raise": [[3.2, "high"]], "sway": 1.5 }
```
- `holder` = the actor; the engine sets that actor's `hands` (both hands on the card's lower edge) from `at`, drawn between the hands
  every frame and sorted just in front of the holder. Stage space: the words NEVER read backwards whichever way the holder faces.
- `w`, `h` (figure units, 30 × 20 ≈ 50 × 35 cm), `color` (cardboard `#c9a46e`), `ink`, `back` (the plain back's colour), `tool`
  (marker), `size` / `align` / `pad` as `writing`; the words are the same hand font, fitted to the card.
- `hold`: `chest` · `high` (over the head) · `face` (in front of the face) · `low` (hanging from the top edge at the waist).
  `raise: [[t, hold], …]` moves between them (≈ 0.4 s). Poses `hold_sign` / `hold_sign_high` match (the hands are set anyway).
- `turn: [[t, "front" | "back"], …]` (or a number = back until then, then front) — the card turns about its upright in 0.4 s: a
  stranger shows its blank back, then turns the words to the camera.
- `until` = put away (the hands go back to the pose). The rig prop `placard` (one fist, static) stays for a sign carried along.

## `word.quad` — the one-line word in perspective

`word { text, quad: [tl, tr, br, bl], color, font?: "hand", at, dur }` lays the old one-line `word` on a surface in perspective (a
roof, the road: each letter on the quad, revealed left → right — the `wall_paint` layout). Without `quad` the word draws as before.

## Loupe — the zoom bubble (engine pass G, 2026-11-30)

Owner (H2-E037 41:19): "zooming into the logbook is so blurry it can't be read — show a bubble that zooms out of the book, really a
redrawn page so the detail is sharp." A camera pushed ×6 on a 140 px book only enlarges the plate's pixels (blocky); the bubble REDRAWS
the thing big, in vector, in its own svg over the camera, so it stays sharp at any camera zoom. Engine `99z_g_loupe.js` (no motion level,
opt-in by name). Keep the camera on the scene (wide / full, ≤ ×2.5) and let the bubble carry the words.

`{ type: "loupe", id?, from: [x, y], at, until?, on?, content: { … }, x?, y?, w?, h? | r?, shape?, space?, pop?, out?, tail?, ring?, tilt? }`
- `from` — the thing in the scene (stage px: the page, the phone, the label); followed through the camera every frame; a ring circles it.
- `x, y` (the bubble's CENTRE), `w, h` (or `r` for `shape: "round"`) are **FRAME px** (1920 × 1080) — the bubble's size on screen never
  changes with the camera. Omitted: page 640 × 420, logbook 900 × 470, label 560 × 220, object 600 × 420, placed on the upper side of the
  frame away from `from`. `space: "stage"` = x / y / w / h in stage px, moved and scaled with the camera (rare: a bubble pinned to a wall).
- `shape`: `"rounded"` (default, a lens with a glint), `"round"` (a magnifier), `"card"` (a flat insert card, tilted −1.5°).
- `tail`: `"cone"` (default: two ink lines from the ring to the bubble — a detail callout), `"wedge"` (a comic tail; good with `card`),
  `false`. `ring`: stage px radius round `from` (24), `false` = none.
- `pop` (0.35 s: it scales out of `from` with a small overshoot), `out` (0.3 s: back into `from` before `until`).
- Letters are fitted big (never a wrapped line) and must stay ≥ 16 px — validate warns; text-fit checks CROP / LATE like a paper.

Content kinds (all in the channel's single-stroke hand font of OBJ `writing`, so they match the scene's writing):
- `page` — `{ kind: "page", title?, lines: [] | text, hand?: "adult" | "child" | "print" | "marker", ruled? (true), margin? (true), paper?,
  ink?, size?, valign?, write?: [t0, t1] | step? (s per line, from the pop), done?, marks? (OBJ writing marks) }` — a notebook / logbook
  page; a title is underlined. Without `write` / `step` it is already written (she reads an old page); with them it writes on with the voice.
- `logbook` — `{ kind: "logbook", left: { text, hand?, write? }, right: { … }, spreads?: [{ left, right }, …], flip?: [t, …], flipDur? (0.6),
  hand?, cover?, desk?, size? }` — the open book drawn flat (the `logbook_open` look: cover, two ruled pages, spine, page edges); each
  `flip` time turns the right page over the spine to the next spread (one letter size on every page of every spread).
- `label` — `{ kind: "label", text, hand? ("print"), bg? ("#f2c230"), ink?, border? }` — a tag / warning plate / sticker (may wrap).
- `object` — `{ kind: "object", box: [x0, y0, x1, y1], objects: [{ type, … }], bg? }` — any engine object (a `screen`, `phone_ui`,
  `fuel_gauge`, a `writing` …) redrawn at bubble scale: the stage region `box` fills the bubble. Write the same object in the scene too.

Planner JSON (H2-E037 p10, Sol reading the logbook on control_dawn; the camera stays wide):
```json
{ "type": "loupe", "id": "log", "from": [790, 846], "x": 525, "y": 262, "w": 840, "h": 410, "at": 0.8, "until": 8.6, "ring": 40,
  "content": { "kind": "logbook", "hand": "child",
    "left": { "text": "DAY 15\n21:00, S O L.\n22:00, OFF." }, "right": { "text": "DAY 16\n21:00, S O L.\n22:00, OFF." },
    "spreads": [{ "left": { "text": "DAY 17\n21:00, S O L.\n22:00, OFF." }, "right": { "text": "DAY 18\n21:00, S O L.\n22:00, OFF." } }],
    "flip": [4.6] } }
{ "type": "loupe", "id": "pg", "from": [820, 845], "shape": "round", "r": 235, "x": 455, "y": 290, "at": 0.6, "until": 6.6,
  "content": { "kind": "page", "hand": "child", "title": "DAY 16", "lines": ["21:00, S O L.", "22:00, OFF."], "step": 0.8 } }
{ "type": "loupe", "id": "tag", "from": [1400, 620], "shape": "card", "tail": "wedge", "x": 560, "y": 260, "w": 620, "h": 240,
  "at": 3.1, "until": 5.8, "content": { "kind": "label", "text": "MAIN 3 — DO NOT CLOSE" } }
```
Rules: one bubble at a time; it never covers a face (validate: "covers <who>'s face", "its tail crosses <who>'s face"); the words are
written before the voice ends (text-fit LATE); in a Master Take it is clamped to its own shot like the other text objects (the content's
`flip` / `write` times move with it). Demo `episodes/H2-E037_electrician_zombie/h2/_engine_G/g_demo.json` (+ `g_gen.mjs`).
Foley: "loupe-pop" at the pop, "paper-flip" per page turn, "loupe-write" while lines write on, "loupe-out" (guide/foley.md).

**Stacked pages in a take (pass G2).** In a fused Master Take a `logbook_open` is clamped to its own shot (`until`), and since pass G its
page writing follows that window (before, the pages of every shot of a take drew at once: Day 0–3 over Day 15–17). fuse-takes also hands a
static `paper` / `writing` / `sign` over at the boundary when the next shot writes OTHER words at the same place (± 40 px): the earlier one
ends there, the next starts there, no pop cut (before: a paper with new words was dropped as a duplicate).

**Fist in a loupe (H2-E045 pass H, 2026-12-07, no motion level).** OBJ **`fist`** `{ x, y, size? (px across the knuckles, 40), rot?,
side?: -1, of?: "<actor key>" | skin?: "living" | "dead" | "#hex", hold?: { kind: "strip", color, len?, w?, tilt? } | { prop, scale? (8),
dx?, dy?, rot?, …prop args }, open?: t | [t0, t1] | true, tremble?: deg, arm?: false, at?, until? }`: a big code-drawn hand, knuckles up,
the curled fingers toward the camera, closed round the held thing (drawn between the palm and the fingers). The skin is the owner's head
colour, read at draw time (a dead boy's grey-green, the living white; it follows a `turn`). `open` uncurls the fingers and swings the
thumb out over 0.5 s (or over `[t0, t1]`). Put it in a loupe's `object` content (stage px, scale it to the box):
`"content": { "kind": "object", "box": [-24, -20, 24, 20], "bg": "#3a3f47", "objects": [{ "type": "fist", "of": "elias", "x": 2, "y": -4,
"size": 30, "rot": -12, "hold": { "kind": "strip", "color": "#6a2c8a" }, "tremble": 1.2 }] }`. Code `channel/h2/src/stage/99zz_e045h_items.js`.

## Checks

- `node pipeline/h2/validate.mjs <ep> --file h2/parts/pNN.json` — `writing / sign:` warnings (letters under 16 px on screen, an
  unknown writer / holder).
- preview the writing shots and look: the hand on the tool, the words not hidden by the writer at the end, readable size.
- `node pipeline/h2/text-fit.mjs <ep> --part N` — besides CROP / LATE / SQUEEZE, two PROPOSALS (info, never a fail): `SMALL` (letters
  under 16 px on screen) and `PUSH` (the camera past ×2.5 on writing) print a ready `loupe` line to paste; the validate warning
  "under 16 px" names the same fix ("use a loupe from [x, y]: {…}").

## H2-E043 pass A — the paint stick (2026-12-04)
`"tool": "paint_stick"` — a solid paint marker: a thick (0.15 × letter height) white (`#f4f3ee`) stroke, slow (3.5 letters / s), drawn at the tip
as a white crayon in a grey wrapper. White crosses on doors: `"text": "X"` on a `surface: "door"` quad. The held prop is `paint_stick`.


## H2-E044 pass B — architectural plans (`arch_plan` / `sketch`) & `blueprint_roll` (2026-12-06, opt-in)
Module `channel/h2/src/stage/99zw_e044b_1arch.js`.
- **OBJ `arch_plan` (or `sketch` with any of `quad`, `preset`, `writer`, `highlight`, `surface`, `sheet`, `done`, `draw`):**
  `{ "type": "arch_plan" | "sketch", "id"?, "quad"?: [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] (TL, TR, BR, BL on a painted wall / blackboard / floor / sketchbook; else axis-aligned `x, y, w, h`), "preset": "station_section" | "valley_section" | "rink_plan" | "infill_arch" | "rink_roof_load" | "contours" | "reservoir_door" (alias `art`), "surface"?: "chalk_wall" | "blackboard" | "paper" | "sketchbook" | "brick", "sheet"?: bool (force opaque paper/slate backing), "draw"?: [t0, t1] (progressive stroke-by-stroke reveal; default `[0, 1.4]`), "done"?: true (100 % drawn from `t = 0`), "writer"?: "<actor>" (auto-grips active drawing tip with chalk / pencil stick, steps along wall, hides duplicate held prop during draw window), "gripPt"?: [u, v] (unit `[0..1]` spot after draw finishes), "highlight"?: [[t, "<region>" | [u0, v0, u1, v1], dur?], ...], "color"?, "accent"?, "z"? }`.
  - **7 E044 architectural `preset`s:**
    - `"station_section"` — Hollow Cross Underground long section (**west on left, east on right**): street -> ticket hall -> 30 deg wooden escalator shaft -> concourse -> Line 1 -> Line 2 -> Line 3 (`-26 m` Shelter, `1942` blast doors, `2x FAN SHAFTS`) -> Line 4 (`-34 m` flooded sump). Regions: `"escalator"`, `"shelter"`, `"fan_shafts"`, `"sump"`.
    - `"valley_section"` — Halden Valley cross-section (**NORTH ON LEFT, SOUTH ON RIGHT**): Kell Hill (`+84 m`) -> Kellside bowl -> low ridge -> Hollow Park -> **Hollow Cross (`-4 m`, lowest hollow)** + dashed buried **Hollow Brook culvert** + `-26 m` shelter -> gentle rise -> River; red downhill arrows & X dead-cluster marks converging on Hollow Cross. Regions: `"kell_hill"`, `"kellside"`, `"hollow_cross"`, `"brook"`.
    - `"rink_plan"` — Kellside Municipal Ice Rink plan on school blackboard: smashed west glass doors (`"doors"`), `60 x 30 m` ice pad + dashed roof-sag contours + centre scoreboard/horn (`"horn"`), south spectators' gallery (`+3.5 m`, `"gallery"`) + stair + glass control booth + horn wire, east burnt warehouse steel I-beams (`"beams"`).
    - `"infill_arch"` — Curved masonry tunnel arch with load-transfer arrows into side piers + dashed chalk doorway opening in non-structural brick infill (`"opening"`, `"arch"`).
    - `"rink_roof_load"` — Wide-span bowed steel Pratt truss (`30 m` clear, no columns) under wet-snow load arrows (`180 kg/m2`), `40 -> 60 cm` mid-span sag callout (`"sag"`), dashed V-fold hinge (`"hinge"`).
    - `"contours"` — Kell Hill topographic contour rings (`+40..+85 m`), clock tower, covered reservoir vault (`"reservoir"`), Kellside bowl (`"bowl"`).
    - `"reservoir_door"` — Kell Hill summit earth-covered brick vault + south access door with lever handle (`"door"`), `1908` bronze plaque (`"plaque"`), hillside & clock tower below.
  - Exposes `point("tip" | "grip" | "<region>")` in stage coordinates.
  `{ "type": "arch_plan", "id": "val", "preset": "valley_section", "surface": "chalk_wall", "quad": [[560, 250], [1390, 265], [1400, 650], [550, 640]], "draw": [0.2, 3.6], "writer": "you", "highlight": [[3.8, "hollow_cross", 2.0], [4.6, "kell_hill", 1.8]] }`
- **OBJ `blueprint_roll`:**
  `{ "type": "blueprint_roll", "id"?, "x", "y", "w"? (164), "h"? (102), "s"? (1), "rot"? (0), "flat"? (0.52), "unroll"?: [t0, t1] | [[t, v], ...] | 0..1, "passGap"?: { "from": [x0, y0], "to": [x1, y1], "at"? (0.2), "dur"? (1.1), "clip"?: [cx0, cy0, cx1, cy1] }, "color"? ("#1c4476"), "ink"? ("#e8f3fc"), "art"?: "shelter_1942" | "tubes_infill" | "fan_shafts", "title"?, "smoke"?: bool, "by"?: "<actor>", "hand"?: "R" | "L", "front"?: bool, "layer"?, "z"? }` — rolled cyanotype blueprint cylinder (with end spiral) that slides end-first through a narrow chained blast-door gap (`passGap` clips behind door frame) or unrolls flat on the floor/bench (`unroll`) showing crisp white architectural linework + optional singed draft `smoke` wisps.
  `{ "type": "blueprint_roll", "id": "bp1", "x": 960, "y": 790, "w": 230, "h": 132, "art": "tubes_infill", "unroll": [0.4, 2.2], "by": "aldous_penhale" }`
