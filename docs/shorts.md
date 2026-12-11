# Shorts

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

**H2 only (owner 2026-12-11): H3 never makes vertical 9:16 Shorts or trailers** — an H3 story is ONE long 16:9 video; every Shorts
tool STOPs on an H3 episode (`docs/h3-architecture.md` "One 16:9 video"). This file is for finished H2 episodes only.

## When the user says "tạo short E###" / "make shorts for E###"

The long video must be rendered first (`renders/E###_final.mp4`; if missing, say so and offer to render).
Run `node pipeline/run.mjs shorts E###` (`--parts 2,3` for some, `--force` to redo). One 9:16 short per
script part: the part's shots cut from the final render, the 16:9 frame full-width in the middle over a
blurred copy, header "PART N" + yellow series line, burned-in captions in the lower third (chunks of ≤5 words / 24 chars timed from each narration line, no full stop at the end; lead-ins "File note", "For the record", "The limit", "<Job>'s rule N", "First/New problem" shown alone in pale yellow without the colon; `shorts.caption_*` in channel.config), a two-line header (series name in yellow / part title in white, split at the "·" of `short_title`), closing card (owner 2026-10-25) "NEXT" above a big
yellow "PART N+1" with an arrow that shoots in (speed streaks) and nudges forward while three chevrons light up in turn — never
"Part N tomorrow" (card or description; `shorts.next_label`/`next_part`, art `pipeline/short_arrow.py`) (the last
part points to the full video). Output `renders/shorts/E###_partNN.mp4` + `renders/E###_shorts.md`
(Short title, owner 2026-10-19: `<Job> in <World> · Part P · Day N: <Cover Hook> #zombie #survival` — P runs 1–10 over the whole story (Ep. 2 = Part 6–10; same number on the Short's header, cover label, description "Part P of 10" and end card, `lib/common.mjs → storyParts`; Ep. 1 Part 5 ends on "NEXT · PART 6"), N = the day the part opens on (its first Situation Bar), hook = `youtube.json → short_covers[].text` in Title Case; no hook → `· Part P · Day N` alone, with a warning; the script's `short_title` only gives the series name). Warn about any part over 180 s (Shorts limit). Template
settings live in `channel.config.json → shorts`.
**Shorts only on request (owner 2026-10-25):** cut Shorts only for an episode the owner names. Every Short ≤ 180 s: a part that does not
fit after the automatic silent-card cuts and ≤ ×1.05 speed-up is planned in `youtube.json → short_plan` (`lib/short-units.mjs`):
`split: { "<part>": ["<shot id that opens the 2nd Short>"] }` at a scene break, `skip: ["<shot id>", …]` for slow/explanatory shots
(never the hook, a cliff, a [JOB:*] fact or a line the next one needs), `titles: { "<Short n>": "…" }`. With a split the Shorts are
numbered 1…N in story order (header, file `_partNN`, `short_covers[].part`, end card). Check lengths first with
`node pipeline/shorts.mjs E### --notes-only` (writes only `_shorts.md`).

**Shorts covers** (run first by `run.mjs shorts`; alone: `node pipeline/short-covers.mjs E###`): one 1080×1920 cover per
part from the part's most dramatic EXISTING shot (no new images): full-bleed 9:16 crop, red "PART N" label + yellow
series line on top, big white 2–4-word hook in the lower third → `renders/shorts/covers/E###_partNN_cover.jpg` +
`E###_covers_preview.jpg` + `covers.json`. Before running, look at the part's shots and write
`youtube.json → short_covers: [{ part, shot, x (crop centre 0–1), zoom?, text }]` — pick a shot with the threat and a
face, centre the crop on them, keep the text a hook ("They don't knock"), not the part title. Parts without an entry
get an automatic pick. YouTube on PC shows the cover as a centred 2:3 crop, so all lettering stays inside y 230–1690
(`short_cover.py` SAFE_TOP/SAFE_BOT); check both rows of the preview (phone 9:16 / PC 2:3) and that no face is
cut or covered. Upload the jpg when the channel has "Upload thumbnail" for Shorts (YPP channels, desktop Studio);
otherwise pick the frame time listed in `E###_shorts.md` in the YouTube app.
