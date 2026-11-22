# Two-video stories (legacy, script system v5 of 2026-10-17)

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

## Script system v5 (Drive README 2026-10-17) — ids, two videos per story (LEGACY: two-video stories only)

Old scripts were deleted on Drive; the system restarts at **H2-E001 Firefighter × Zombie**. A story id carries its
method (`H1-E###` / `H2-E###`); each story = **two videos**: `<ID>-1_script_final.md` (Ep. 1 "Trapped", Day 0–30,
ends on the Day 30 cliff, no scorecard) and `<ID>-2_script_final.md` (Ep. 2 "Breakout", Day 31–60, `> SCORECARD`
TRAPPED/BREAKOUT/TOGETHER + "The <job> file closed."). Drive: `02_Episodes/<H1|H2>/<ID>_job_world/`. Local folder per
video: `episodes/H2-E001-1_firefighter_zombie/`; commands take the video id (`node pipeline/run.mjs status H2-E001-1`).
Body: no `##` segments — each `### Part N` is segment N (line ids `s<N>_<nnn>`), `> SCORECARD` opens segment 6;
`@ STATUS` = Food + Water; `@ RULE · N · text` = "SURVIVAL RULE N" card (Ep. 1 rules 1–5, Ep. 2 rules 6–10); the first
bar of each day has `new_day` (day card); tags add `[JOB:*]` `[SURVIVAL]`; `heroine` fills the `loved_one` slot.
Owner decisions (2026-10-17): Ep. 1 ends on an OPEN case file ("CASE OPEN · DAY 30", "Ep. 2 · Breakout", loud stamp +
"Case still open."); NO FILE NOTE in either method (the earlier "one page per part" was dropped after the H1-E001-1 review —
step 3a applies to H2 too); Shorts = native 9:16 render.
**H2 look rule (Writing Rules 5.9, Drive README re-issued 2026-10-17 — supersedes the "white 9 on the helmet" idea):** draw
each figure ONLY from the items in its script `look`, at most three, each one solid colour (helmet or hair · one main
garment · one signature item); never text, numbers, logos, badges, unit codes, reflective stripes, patterns or small
details on clothing — story text goes on a background or prop. Ingest warns on a look that breaks it. Rig items:
`jacket` (length jacket|coat; also cardigans), `backpack`, `hand_can`, facewear `beard`, plain `fire_helmet` (shield/badge
only if explicitly set — never for H2 v5). Hair not in the look = no hair. H2-E001 was re-locked 2026-10-17 as a new
story (Harrow Road station, Nell, Ines, the man with the fuel cans = Walt in Ep. 2); the first cast is in `_v1/`. Built (2026-10-17): day card (`voice.day_card_s`, plan `day_card`), SURVIVAL RULE card (`layout: "rule"`
with `card`), scorecard rows TRAPPED/BREAKOUT/TOGETHER, Ep. 1 open case file (timeline `ending` entry → shot
`sh_end_fileopen`, `layout: "fileopen"`, portrait from the last part's `portrait` stage), and Ep. 2 inheritance: `h2-init` on Ep. 2 copies Ep. 1's designed characters
(matched by key/name/`aliases` — give Ep. 1's "figure in the yellow helmet" `aliases: ["Ade"]`) and all its plates
(`reuse`, plus plates_meta and fg); re-run it after Ep. 1's cast/plates change. Still to build: H2 engine items for
H2-E001, native 9:16 shorts.

## Also moved on 2026-11-06

- **Reusing a story first built as two videos** (H2-E003, 2026-10-20): copy Ep. 1's `h2/` cast/plates/plates_meta/fg/
  parts p01–p05, `voice/` (lines + voice.json + direction.json: unchanged lines stay cached, only changed/new lines are
  voiced) and `images/diagrams/`; build `shots.json` with Ep. 1's shots for Parts 1–5 + the new cut for 6–10 and
  `cut_rules.locked: true`, then `run.mjs cut` (part 1–5 shot ids then match the old part files).
