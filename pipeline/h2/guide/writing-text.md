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

## Checks

- `node pipeline/h2/validate.mjs <ep> --file h2/parts/pNN.json` — `writing / sign:` warnings (letters under 16 px on screen, an
  unknown writer / holder).
- preview the writing shots and look: the hand on the tool, the words not hidden by the writer at the end, readable size.
