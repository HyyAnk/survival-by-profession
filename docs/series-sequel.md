# Sequel episodes ("Previously" opening) — the model for every series part 2, 3 …

> **H3 (every new story since 2026-12-10): read `docs/series-sequel-h3.md`.** This file is the H2 build record; its §3–§5 (card, look, sound, chapters) are reused by the H3 version.

Owner-approved 2026-11-11 on H2-E033 (Commando part 2, sequel of H2-E032). Storyboard: https://claude.ai/artifact/SbzALo2poBa5japmj2wLiu
Read this before ingesting, planning or building any script whose frontmatter has `series: { id, name, part, prev, offset }`.

## 1. What the script carries

- Frontmatter `series: { id: S01, name: "Commando", part: 2, prev: H2-E032, offset: 60 }` and `days: "<offset>-<offset+60>"` ("60-120").
- At the top of Part 1, before the first Situation Bar of the new story:
  ```
  > PREVIOUSLY
  % CAST · … (who appears in the recap pictures)
  Previously. [RECAP]
  <one picture of the previous episode per line> [RECAP]     (3–5 lines)
  <the last line lands where the new story starts> [RECAP]
  > DAY 60 · 05:40 · THE ISLAND GATE
  <the [HOOK] line> …
  ```
- Ingest (`pipeline/lib/script.mjs`) knows `[RECAP]` and the `> PREVIOUSLY` bar (`recap: true`, no day, no day card), takes the
  Part 1 `[HOOK]` as the first line after the recap, checks `days` against `series.offset`, and warns on recap lines outside the
  PREVIOUSLY scene / a sequel without a recap. `episode.json → story.series` carries the frontmatter block.

## 2. Cast and plates (h2-init)

`node pipeline/run.mjs h2-init <ID>` on a sequel inherits the previous episode's approved cast (matched by key / name / aliases,
`inherited_from`), keeps this script's `combat` level and `arc`, and also copies the previous episode's other designed people with
`from_prev: true` (they are needed by the recap shots: mercenaries, a body at the gate …). Only new characters need the owner's
approval. Women's hair is registered under the FIRST episode of the series (`hair_registry.json`): same woman = same style.
Plates are NOT all inherited: the recap takes only the plates of the shots it re-stages (recap-import, below).

## 3. The opening, beat by beat (≈ 20 s)

| beat | time | picture | sound |
|---|---|---|---|
| R0 file reopened | 0–3 s | The EXACT last frame of the previous episode: the closed case file with FILE CLOSED. Lamp hums and flickers twice, slow push-in. 1.25 s: a first stamp BAR slams diagonally (top-left → bottom-right) over FILE CLOSED; 1.65 s: the second (top-right → bottom-left) → an X. The cover flips open (the reverse of the closing card), dust puff, the portrait + polaroids inside; "PREVIOUSLY" typed on the tab as the voice says "Previously." | lamp buzz, two stamp hits (the ending card's stamp SFX), paper flap, a low sub boom on the open, a short sting from the previous episode's music |
| polaroid dive | ≈ 3 s | camera dives into the first polaroid: the still fills the frame, the white border slides out, the picture starts to move | whoosh |
| recap pictures | 3–17 s | 1–3 re-staged shots per [RECAP] line, each ≥ 1.3 s (no picture < 1 s), look `recap`, a small caption "DAY N · PLACE" (the previous episode's day and place). Cuts on light: a flare whites out, a muzzle flash, a silence beat before the last line | the previous episode's SFX, low-passed ~3 kHz + reverb, ≥ 13 dB under the voice; `pause_after` 0.6–0.8 s between recap lines |
| back to now | 17–20 s | the last recap shot is on the SAME plate as the new story's first scene: the recap grade wipes off left → right with no cut, the letterbox opens to 16:9, then one full-band hit (H2-E033: the gate slams) + the Situation Bar | a riser into the hit; the hit is the first full-bandwidth sound, then the scene's ambience |

The two stamp bars are real rubber stamps, never drawn marker strokes: the same ink and wear as `channel/style/ending/<W##>/stamp.png`
(deep red ink multiplied into the paper, darker rim, worn pale blobs, white specks, scratch lines along the bar, one end lighter), each
slammed like the ending card's stamp (blur → sharp, ink specks, a small frame shake). Owner rejected a "REOPENED" stamp (2026-11-11).

## 4. Look "recap" (not "memory")

`look: "recap"` = the previous episode: saturation ≈ 45 %, cool shadows / amber highlights, film grain, light gate weave, vignette,
2.39 letterbox, a one-frame flicker on each cut, caption bottom-left ("DAY 7 · THE SPIRE ROOF") and a red PREVIOUSLY tag
top-right, both IBM Plex Mono (R0 closes the letterbox and types the tag, so the recap shots inherit both). `look: "memory"` (sepia with a paper edge) stays
for memories inside the story — keep the two apart so the viewer reads "last episode" vs "remembered".

## 5. Building it (engine pass R, 2026-11-11 — field reference: `pipeline/h2/guide/set-pieces.md` "Sequel opening")

1. **Plan Part 1's recap** in `h2/parts/p01.json`: the "Previously." shot `{ "id": "sh_s1_002", "layout": "series_open" }`; each [RECAP]
   line 1–3 pictures with ids `<line shot>_1`, `_2` … and `src: "<prev ID>:<shot id>"`, `window: [t0, t1]` (seconds of the source shot),
   `speed` or `ramp: [[t, speed], …]` (default: the window fitted to the shot), `caption` ("DAY N · PLACE" of the previous episode),
   `share` (relative length of the pictures of one line), `override` (deep-merged onto the copied stage, e.g. a calmer `cam`), `hold`
   (the still before it moves; 0.25 s after the card by default). Pick sources by reading the previous episode's `shots.json` (narration
   per shot) and its stills in `images/`; prefer the wide, readable shot of each beat, then a closer action shot.
2. **`node pipeline/h2/recap-import.mjs <ID>`** (re-runnable; `--dry`, `--add-cast`, `--file`): splits the recap lines' shots in
   shots.json, copies each source stage (re-timed with `stage.time`, `look: "recap"`, caption, `say` → `chat`), its SFX inside the window
   (re-timed, `recap: true`), and inherits the plates those stages use (plates.json `reuse` + plates_meta + fg + jpg / __ext / __iron),
   the inserts they show, and reports characters / variants missing from this cast. Then `h2-merge` as usual.
3. **The first story shot** (same plate as the last recap shot) takes `stage.transition: "recap_wipe"` and starts where the last recap
   shot ends (plate, camera, people), so the grade wipes off with no visible cut; its first sound hit is the first full-band sound.
4. **Stamp bars** once per world: `python pipeline/stamp-x.py --world W##` → `channel/style/ending/<W##>/stamp_x1.png`, `stamp_x2.png`
   (`--check <last frame> --out <jpg>` composites them for a look).
5. **`run.mjs stills`** also writes `images/<series_open id>__dive.jpg` (the first recap shot's first frame, graded, without letterbox /
   caption / tag) — the polaroid the card dives into. `run.mjs build` draws the card (`layout: "series_open"`, pipeline/lib/sequel.mjs +
   overlays.mjs `seriesOpenCard`), the recap look, the wipe, the recap sound (low-pass + reverb), the sub boom, the riser and the music
   sting. `preview.mjs --file` draws `series_open` shots too (a demo can point `dive_still` at a still).
- R0's first frame is checked against the previous render: the frame before its master fade (`edit.end_fade_s`); the build fades in from
  black onto that same frame.
- Chapters: "Previously" at 0:00, then "Day N · <Part 1 title>" at the end of the recap (render.mjs). The Part 1 Short starts after the
  recap (lib/short-units.mjs). The YouTube description links the previous part: youtube.json `previous` ("Part 1: <title> <url>"), else the
  previous episode's publish.json video url (render.mjs warns when neither exists).
