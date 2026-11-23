# Shot planning guide

How to fill `cast.json` and `shots.json` for an episode. This is the creative step of the
pipeline; everything before and after it is automatic. Read the episode's
`source/script_final.md` first, then plan part by part and merge each piece with
`node pipeline/plan-merge.mjs <E###> <part.json>` (format in that file's header).

The edit language copies the reference video (`ref & docs/reference video`, "30 days trapped on
the 30th floor"): stick figures in richly painted places, one picture per sentence or two, hard
cuts, **a calm camera that moves only to make a point** (§4), the same few places seen again and again, and clean
full-screen data cards between the pictures. Average shot ≈ 4.5 s; the cutter already did the
timing — you decide what each frame shows and how the camera looks at it.

## 0. Script system v5 (H1 · one video `H1-E###` from 2026-10-19; before: two videos `H1-E###-1/-2`)

**One video per story (Drive README 2026-10-19, current):** one file `<ID>_script_final.md`, 10 `### Part N` = segments 1–10
(line ids `s1_…` … `s10_…`), Act 1 Trapped = Parts 1–5 (Day 0–30), Act 2 Breakout = Parts 6–10 (Day 31–60). Part 5 ends on the
Day 30 twist + cliff with NO stamp, no case-open card and no scorecard; Part 6 carries straight on (no re-introduction). Rule N
sits in Part N (1–10). `> SCORECARD` after Part 10 is segment 11 (`episode.json → roles.scorecard`; layout `scorecard`), then
"The <job> file closed." → the closed case-file card. 10 Shorts, one per part. There is no `sh_end_fileopen` and no Ep. 2
inheritance. A story first built as two videos keeps its pictures: plan the merged video by carrying each old shot whose
`lines` match over with `reuse: "_v1/images/<old id>.jpg"` (H1-E003: `plan_parts/reuse_act1.mjs`) and point cast `sheet` at the
old episode (`"episode:H1-E003-1/jade"`). The rest of this section (written for the two-video format) still applies per part;
read "Ep. 1" as Parts 1–5 and "Ep. 2" as Parts 6–10.

A two-video v5 story (older) is **two videos** (Ep. 1 "Trapped" Day 0–30, Ep. 2 "Breakout" Day 31–60), each 5 `### Part N` = segments
1–5 (no Cold open / Day 1 / … / Year 1 phases). What changes for the plan:

- **Moment (light) comes from the scene, not the segment**: the prompt gets "Day N of the outbreak, HH:MM — <light for
  that hour>" from the Situation Bar. Add `scenes[k].mood` (one short clause: "worn, a week trapped, everything
  rationed", "storm light, rain hammering the wing") when the scene needs more than the clock. Segment 6 (Ep. 2
  scorecard) keeps the channel scorecard mood.
- **Cast**: frontmatter `look` describes clothes; translate it to headwear + 1–2 accessories (§1) and get the owner's OK
  for the cast once per story. **Ep. 2 never redesigns Ep. 1's people**: its cast skeleton takes their `look` and points
  `sheet` at Ep. 1's approved sheet (`"sheet": "episode:H1-E001-1/kira"`, filled by `run.mjs voice`/`plan.mjs`, or
  `run.mjs h1-inherit <Ep. 2>` after Ep. 1's cast changes). Matching is by key, name or Ep. 1 `aliases`. Give non-human
  "extras" (a plane, a truck) `role: "extra"` and a `look` like any prop-character.
- **Places**: `building_map` names the story's places — they become the scenes' `location` sentences and the anchor
  plates (§2). In Ep. 2 a place first seen in Ep. 1 takes an Ep. 1 picture as its location ref:
  `refs_extra: ["H1-E001-1/sh_s5_014"]`.
- **Cards** (automatic, silent): the first bar of each day = a full-screen day card; `@ STATUS` = Food + Water case-file
  page (icons for "Food" and "Water" in `shots.json → icons`); `@ RULE · N` = "SURVIVAL RULE N" card (`layout: "rule"`,
  fill its `icon`). Ep. 1 rules 1–5, Ep. 2 rules 6–10.
- **FILE NOTE = one per part**, on the part's `[JOB:*]` line: `shots.json → facts { "<line id>": "<≤32-char fact>" }`.
  The build warns when a part has none. Use the real job fact the line states ("APU = A SMALL JET ENGINE IN THE TAIL").
- **Ep. 1 ending = the open case file** (shot `sh_end_fileopen`, `layout: "fileopen"`, silent after the Day 30 cliff):
  give it a `prompt` + `cast: ["you"]` — the protagonist's file photo as he is on Day 30 (worn, calm-scared, plain
  background, framed as an ID photo, 3:4). It is drawn like the scorecard portrait.
- **Ep. 2 ending**: Part 5's last line → ~1 s breath → `> SCORECARD` (segment 6, portrait = the protagonist on Day 60)
  → "The <job> file closed." → the closed case-file card. `mystery.open_question` is not read or shown (YouTube only).
- **Content**: teenagers count as children — never in the same frame as the threat.
- Sentences are short (7–12 words), so most shots are one sentence; join two only when they show one moment.

## 1. Cast (`cast.json`)

Characters are **bare stick figures** (channel style v4.1, owner 2026-10-17, matched to the reference video): a plain
round white head (≈ 1/5 of the figure height) with two black oval dot eyes and no eyebrows/mouth, ONE thin black line
for the body, long thin stick arms and legs, small round dot hands — and **no clothes on the body**. Characters are
drawn with bold pure-black lines so they pop; backgrounds use thin colored lines. So a `look` is about **what sits on
the head and 1–2 small accessories**, never an outfit:

- `look`: one sentence: hair or headwear shape + color on the round head, then one or two small signature accessories
  that are always visible (the reference hero = a mustard beanie + a grey scarf; the neighbour = white hair + red round
  glasses; a firefighter = black helmet + red radio on a strap + yellow arm band). Never coats, shirts, uniforms, trousers.
- `wardrobe_by_segment`: only accessory changes ("5": "plus a grey knitted scarf").
- **Shot prompts never describe clothes either**: name people by their headwear/accessory ("the firefighter in his
  black helmet", "Mira with her green scarf"), and keep them small to medium in the frame unless the shot is `close`.
- Creatures come from the channel design sheet (`W01_creature` = stick zombies with grey-green
  round heads); never redefine them.
- Recurring extras from the script's `extras` list get `role: "extra"` + `look` and their own sheet.
- Never give the protagonist children, pregnancy or a wedding ring (Writing Rules).

## 2. Scenes (`shots.json → scenes`)

Every Situation Bar opens a scene. Give it:
- `location`: one sentence naming the place and its 3–5 fixed props/colors (injected into every shot
  of the scene).
- `ambience`: the room tone that loops under the **whole** scene (`amb-hospital`, `amb-wind`,
  `amb-night-crickets`, `amb-camp-day`, `amb-storeroom`…, or a new `amb-…` name with a `desc` in a
  shot's sfx so `audio-lib.mjs fill` makes it). Every scene should have one — ambience, voice and
  SFX carry the sound of this channel; music is rare (§6).

**Anchor places.** Pick 2–4 places the story keeps returning to (the reference: the living room,
the bathroom, the peephole hallway, the rooftop opposite). Draw each one once from a fixed camera
(the *plate*), then show time passing in that same frame with `base` variants (§4).

## 3. Shots (`shots.json → shots[]`)

| field | what to write |
|---|---|
| `prompt` | The single frame, 20–60 words: who, doing what, where in the frame, pose/expression, light. No style words — the channel prefix adds them. |
| `cast` | Ids visible in the frame, most important first. Max 3 (the fallback model keeps only the first 2). |
| `shot_type` | `wide` `medium` `two` `close` `detail` `over` `thought` `low` `top` `silhouette` `peephole` |
| `camera` | `still` · `push_in` (default) · `pull_out` · `pan_left` · `pan_right` · `tilt_up` · `tilt_down` · `punch` — see the three tiers in §4 |
| `focus` | Reframe inside the picture: `{ "x": 0.62, "y": 0.35, "zoom": 1.8 }` (x, y = 0..1 point to zoom toward). Add `"start": 1.0` for a slow push from the full frame into that point during the shot. |
| `fx` | Focus effect on the subject (the point is `focus.x/y`): `{ "vignette": 0.85 }` = a spotlight vignette that closes in on the subject. Use on the episode's first shot (the protagonist intro), on part [HOOK] frames that introduce a character, and on 2–4 fear beats per episode — never more, it loses its punch. Pair it with a slow `focus` push (`start: 1.0`, zoom ≈ 1.3). |
| `image` | Reuse another shot's picture instead of drawing a new one: `"image": "sh_s2_041"` + a `focus`. This is how one stairwell picture becomes "wide: the stairs" then "close: the zombies climbing". |
| `base` | Draw this shot as the **same camera, a later moment** of another shot (`"base": "sh_s3_002"`): same room and angle, new poses/objects/time of day. |
| `clause` | (set by the cutter, read-only) A long sentence cut where the narrator breathes: `sh_s2_011_1`, `_2`, `_3` each carry the words they play under ("swing it sideways across the aisle,"). Draw **that clause**, not the whole sentence — the pieces are successive actions, not A/B angles of one moment. |
| `reuse` | Re-locked script only: copy a frame of the previous cut instead of drawing it (`"reuse": "_v1/images/sh_s2_012.jpg"`) when it still shows exactly this moment; keep its old `prompt`/`cast`/`shot_type`. Remove the field to draw the shot again. |
| `bubble` | `true` when the frame contains a thought bubble (plans, memories). Pictures only. |
| `layout` | `full` (default) · `peephole` (circular door-viewer / binocular POV) · `split2`/`split3` + `panels` · `inset` + `inset:{prompt,cast}` · `rule` (automatic on `[RULE]` lines) · `card` (automatic on `@ STATUS` lines) · scorecard (automatic). |
| `icon` | For `layout: "rule"`: what the rule card's icon shows ("a hand cupped behind an ear, turned away"). |
| `sfx` | Library names or `{"name","at","vol","desc"}`; new names are generated by `audio-lib.mjs fill` from `desc`. |
| `location` | Per-shot override of the scene location (cutaway, exterior, memory elsewhere); `""` = none. |
| `refs_extra` | Earlier shot ids passed as a location reference (looser than `base`); another episode's picture as `"H1-E001-1/sh_s5_014"`. |
| `time` | v5: clock for this shot ("23:30") when its line jumps ahead of the scene's Situation Bar ("That night…", "At dawn…"); the light follows it. |

## 4. Camera grammar — calm by default, strong only where it counts

Owner, 2026-10-17: the constant zoom and the same picture shown twice in a row were tiring. Motion is
now **emphasis**: most frames are held or drift slowly, so the few strong moves (punch, push into a
face or a threat, vignette) land. Pick the camera for what the line should make the viewer **feel**:

| tier | cameras | use for | share |
|---|---|---|---|
| **still** | `still` (barely breathes, 1.2 %) | calm, dialogue, information, inventory, tender or sad beats, the moment after a shock, dense pictures the eye needs time to read | ≈ 35–40 % |
| **drift** | `push_in` / `pull_out` (4 %), `pan_left` / `pan_right` / `tilt_up` / `tilt_down` (gentle) | ordinary story beats, travel, routine, wide establishing shots | ≈ 45 % |
| **accent** | `punch`, `focus` with `start: 1.0` (slow push into the subject, zoom ≥ 1.25), `fx` vignette | `[DANGER]` `[TWIST]` `[RESCUE]` hits, a part's `[HOOK]` / `[CLIFF]` frame, fear on a face, the mystery reveal | ≤ 15 % |

| feeling | framing |
|---|---|
| **danger / threat** — how big, how close, how many | `wide` (the threat in the environment), `low` looking up at it, `top` for a horde or a crowd |
| **fear / emotion** | `close` on the round head: dot eyes wide, eyebrow lines up, body pulled back |
| **scale / plan / logistics** | `top` (map-like: a building cut-away, a street crossing, the camp from above) — `still` |
| **discovery / suspense** | `over` the shoulder, `peephole`, a slow `focus` push into the detail (accent) |
| **routine / time passing** | the anchor plate again (`base`), `still` or a gentle `pan` |
| **memory / plan** | `thought` bubble — `still` |

Rules:
1. **Wide first, then closer.** A new place opens wide (it shows where the danger is), then cuts in —
   with a **new drawing** (a closer angle), not a zoom into the wide.
2. **Never the same picture twice in a row.** (H2: two shots on ONE plate are one continuous take — the camera moves, it never re-cuts the same
   picture: H2_SHOT_GUIDE §3 rule 2 "One place = one take", owner 2026-11-23.) No `image` reframe of the shot just before, and no clause
   piece that only zooms into the previous piece. If the second half of a sentence has no new thing to
   show, keep the sentence whole (`cut_rules.whole: ["<line id>"]`) and let one picture hold. Exception: at most 3 per
   episode, a `punch` into the previous frame on a `[DANGER]`/`[TWIST]`/`[CLIFF]` hit.
3. **Reframes are rare callbacks** (≤ 1 shot in 10): returning to a picture seen earlier (not the shot
   before) to point at one detail. Images are cheap — draw a new angle instead.
4. **Same frame, time passes.** Each anchor place gets several `base` variants across the story
   (barricade built, candles lit, morning light, more chalk marks) — usually `still`.
5. **Never two accents in a row**; after an accent, give the eye a `still` or a slow drift. Never the
   same `shot_type` three times in a row. `plan-merge.mjs` warns about repeats and back-to-back accents.

## 5. Rules that keep the channel consistent

1. **Every sentence is a picture.** Show the concrete noun or action the line names. Abstract lines
   become a visual metaphor or a cut-away diagram (top-down plan, cross-section).
2. **Danger lines** (`[DANGER]`, `[RESCUE]`, `[TWIST]`): `close` or `low`, an accent camera (`punch` or a
   push into the subject), one accent SFX. Cut on the hit; never show the impact itself.
3. **Content limits** (Writing Rules §2): no blood, wounds, bites shown, bodies, weapons used on
   people, or children in danger. Death = absence (the empty chair, the name left on the board).
4. **No text in images.** Bars, chapter cards, data cards, FILE NOTE tabs and LESSON strips are drawn
   by the composition. Signs, screens and papers stay wordless.
5. **Creatures appear only when the line mentions them** — say so explicitly in the prompt.
6. **Motif object** appears in its state shot each milestone, and in the ending.
7. **Loved one far away** → thought bubble or `split2`, not a teleport.
8. **Scorecard (segment 6)** — one prompt: the protagonist's Year-1 portrait, calm, holding the motif
   object, simple background (framed as a file photo).
9. **Every part opens on its `[HOOK]` with a strong picture** (it is the first frame of a Short) and
   ends on its `[CLIFF]` with the most suspenseful frame of the part.

## 6. Data cards, facts and sound

- `@ STATUS …` lines become full-screen status cards automatically: a page of the case file on the world's desk
  (polaroid = the last full-frame shot before the card, so make that shot a strong, readable picture; caption =
  the Situation Bar place), one ledger row per resource, the `counter` history and a red stamp with today's count.
  Give each row label an icon in `shots.json → icons`: ONE big simple object with thick black outlines, readable
  at 120 px (`{"Food": "an airline meal tray: foil-lidded meal box, bread roll, small cup", "On the tarmac":
  "the head and shoulders of a cartoon zombie, front view, round pale grey-green head, blank white eyes"}`).
- **The ending** (order since 2026-10-17: Life goes on → its open question → Scorecard → "The <job> file closed."). After the open question only a ~1 s breath without voice (`voice.mystery_hold_s`) — the scene ambience keeps playing, so plan the question shot as a slow `focus` push into the unsettling detail and give it a soft SFX/drone; a short `music_cues` bed on the mystery with `tail` ≈ 2 s carries into the scorecard. The scorecard follows (segment 6, one designed layout), then the closing line becomes the animated case-file card (portrait = the scorecard image, three polaroids, cover swings shut, red FILE CLOSED stamp on the word). Timing: `voice.mystery_hold_s`, `voice.ending_hold_s` (gap before the closing line, ≥ `edit.file_card_lead_s`), `voice.file_closed_tail_s`.
- `[RULE]` lines become rule cards ("DOCTOR'S RULE 1" + icon + the rule). Fill each one's `icon`.
  Scripts locked under Writing Rules v4 (from 2026-10-16) have no rule cards and no "File note:" /
  "The limit:" / "First problem:" labels: the narration is one continuous story.
- FILE NOTE tabs appear only for lines in `shots.json → facts` (`{ "<line id>": "5 TRIAGE LEVELS" }`):
  2–4 per episode, ≤ 32 characters, a concrete number from the script, on the line that states it.
  In v4 scripts the real facts are woven into the story ("Before a new plane may fly, it must prove…"):
  the tab is where the video still says "this is real", so put it on those lines.
- **Sound = voice + ambience + SFX — the voice always wins** (owner 2026-10-17). Every scene has an `ambience`; 1–2
  accents per danger beat; nothing under `[PAUSE]`. Put a loud hit (alarm, siren, horn, bell, crash, impact) at the START
  of its shot (`at: 0`): `node pipeline/sfx-leads.mjs <E###>` then gives that line a silent `lead` so the sound plays
  first and ends as the voice comes in (lock the cut, re-run `run.mjs voice`). The builder masters every SFX to a
  class loudness (loud −23 / normal −24 / soft −27 / ambience −33 LUFS, pipeline/lib/sfxmix.mjs), softens the highs,
  cuts loud cues before the next line and pulls anything that plays under the voice down to ≈ −30 LUFS. Describe new
  SFX as heard in the scene ("muffled through walls", "two blocks away"), never "harsh"/"piercing"/"deafening".
- **Music only where it earns it**: `shots.json → music_cues` = 3–6 short beds per episode, e.g. the
  cold-open hook, the twist + rescue, the loss, the ending:
  `[{ "from": "s4_020", "to": "s4_028", "mood": "climax" }]` (moods: `curious` `tension` `suspense`
  `somber` `warm` `hopeful` `calm` `climax` `ending`). Everything else plays without music.

## 7. Cut adjustments

The cutter groups sentences by time. If two sentences that need different pictures share a shot,
add the second line id to `cut_rules.new_shot_at`; to merge a short line into the previous shot use
`cut_rules.join_prev`; then re-run `node pipeline/plan.mjs <E###>`. Shot ids are the first line id,
so plans and images survive re-cutting and re-timing.

## 8. Locked plates, state changes and the motion layer (owner 2026-10-17, from the "100 days" reference)

The story lives INSIDE a few locked pictures. Each anchor place is drawn once (the plate); later shots of that place are
`base` variants that change only what the story changed — a pose, a light switched off, an object added, rain, fire.
`images.mjs` runs `plate_lock.py` on every `base` shot: it aligns the redraw to the plate's camera and keeps the redraw
WHOLE (raw in `images/_raw/`). Pasting only the changed regions onto the plate (`lock_opts.mode: "patch"`) left ghost
figures and cut limbs on thin stick-figure lines (owner 2026-10-17) — use it only for object-only changes with no people.
`lock: false` turns locking off. Two pictures of one plate cut together read as animation: plan **pose swaps** (the same frame, he flinches;
she turns) and **state changes** (lights on → off) as consecutive shots on one plate.

Motion and marks are code (lib/motion.mjs) — they cost no image and every one carries its own sound by default.
Plan pass A (before images): `transition`, shake / flicker / tint / flash, screen marks, diagrams.
Plan pass B (after images, looking at each picture with a coordinate grid): everything with x, y.

| field | items |
|---|---|
| `transition` | `{ "type": "dissolve" \| "flicker" \| "flash", "dur": 1.0, "from": "<shot id>"? }` — how this picture arrives over the previous one (or over `from`). Only between pictures with NOBODY in them (both `cast` empty): with people the build makes it a hard cut (a flicker becomes a light stutter on the new picture) — blended figures read as ghosts. dissolve = a state change on the same plate; flicker = power cut (old picture stutters, new one fades in); flash = a sudden start (engine fires). |
| `motion` | `shake {at, dur, amp}` (slam, bolt, impact; sfx impact-low) · `rings {x, y, at, count, dur, r, repeat, color}` (sound waves from a source: a scream, a turbine, a radio) · `puffs {x, y, dx, dy, at, dur, rate, size}` (steam/smoke from a valve or exhaust; sfx pipe-spray) · `flicker {at, dur}` (lights stutter; sfx lamp-flicker) · `glow {x, y, r, color, at, dur, pulse}` (alarm lamp, torch) · `tint {color: red\|sepia\|night\|warm, at, pulse}` (alarm, memory, dusk) · `flash {at}` |
| `marks` | image: `box {x, y, w, h, color, label}` · `circle {x, y, r}` · `check` / `cross {x, y}` · `label {x, y, text, tx, ty}` (leader line) · `arrow {path: [[x,y],…]}` (where a crowd moves). screen: `tag {text, pos}` (place/object name) · `counter {icon, from, to, pos}` (threat count) · `popup {label, icon, value, from, segs: {on, was, total}}` (supply change over the picture) · `gauge {label, from, to}` (fuel-style E/F dial — only for fuel tanks) · `battery {label, count, from, to}` (battery outlines draining, % and FLAT) · `meter {label, from, to, threshold, jitter}` (audio level bar green→red + GATE OPEN lamp: anything measuring SOUND) · `chat {pos, live, viewers:{from,to}, messages:[{user,text,at,hi}]}` (live-stream chat panel) · `countdown {from, to, label}` |

Every item: `at` = seconds from the shot start; `sfx: "<name>"` or `false`; `vol`. Coordinates 0..1 of the frame.
Icons (`icon`) are keys of `shots.json → icons` (drawn by images.mjs). Rules: marks point at things the line names; ≤ 2
marks per shot, ≤ 1 screen popup at a time; never cover a face; motion only when the line has that sound or action.
Typical: 1 shake per danger slam, rings on the scream/alarm/engine line, a counter when the narration counts the threat,
a popup when supplies change mid-scene (the full STATUS card still comes from `@ STATUS`), labels on an inventory line,
a tag the first time a place appears, a dissolve for every state change of a locked plate.

**Timer scenes (owner 2026-10-19):** a countdown that spans several shots is ONE continuous clock, never a per-shot
`countdown` mark: `shots.json → timers: [{ id, label, keys: [{ line, at?, value (seconds left) }], hold?, on? }]` (build.mjs →
lib/motion.mjs `timerBar`, default since owner 2026-10-19: a SLIM progress bar near the bottom, fixed 5-minute milestones, fill
interpolated between the story's own anchors — "set for fifteen minutes", "at twelve minutes", "at fifteen" — with NO jumping
digits; red glow + "LAST MINUTE" under 60 s, "ON" at 0, hides under full-frame cards. `style: "clock"` = the big mm:ss card). Keep chat/panels off its
top-right corner. **Direction marks:** an `arrow` must match where the figures in the picture move; people fleeing away
read best drawn from BEHIND (no faces) — if a redraw cannot make the direction clear, drop the arrow.

**Code diagrams on [JOB:*] lines**: `shots.json → diagrams { "<line id>": { title, els: [...] } }` (lib/diagram.mjs) — a
cream page that draws itself over every shot of the line; the FILE NOTE tab (`facts`) stays on top. Elements: text, rect
(grow), line (head), path, circle, icon, check/cross, chip, bar (from→to), gauge, chart (values, band, marker),
counter, mover (sun/moon/plane/dot along a path, `swap` at the end). Coordinates px of 1920×1080; keep the top-right
(FILE NOTE) and top-left (Situation Bar) corners clear; the title sits at the left under the bar. 4–8 elements, timed to
the narration (`at`), one idea per page: a cross-section, a before/after, a gauge, a chart with the event marked.
The build warns when a v5 part has no diagram on its [JOB:*] line.

**Owner decisions after the H1-E001-1 review (2026-10-17) — these override anything above:**
- NO full-frame case-file / diagram pages (`diagrams` stays empty): a page that hides a shot made it flash up for a frame
  when the page left. The [JOB:*] fact is the small corner card only: `facts["<line>"] = { title, detail: [one short
  line], sketch: "<diagram_art key>" }` (sketch = a medium-detail illustration from `diagram_art`). No "FILE NOTE" words.
- Every `@ RULE` card gets an illustration: `diagram_art["rule_<rule shot id>"] = "<what to draw>"` (medium detail, run
  `node pipeline/diagram-art.mjs <EP>`).
- Gauges / counters / charts: check the animation frame by frame (start value, mid-swing, end value) before render.
- Never a picture on screen < 1.0 s (the build flags FLASH CUT): join a short shot to its neighbour.
