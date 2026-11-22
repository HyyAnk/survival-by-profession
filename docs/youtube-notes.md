# YouTube description and titles

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

## YouTube description (SEO; every episode, before the render notes)

Write `episodes/<ep>/youtube.json` from the locked script (Claude writes it; the script may provide it later):
`titles` (3 options, ≤100 chars, main keyword first — "POV: You're a <Job> When the <World> Begins"),
`opening` (≤150 chars — the only text shown above "more"; keyword + hook), `summary` (2–3 short paragraphs with
the natural keywords: world, job, survival story), `learn` (3–5 real facts the episode teaches), `question`
(comment bait from the open question), `next`, `sources` (the real facts used), `disclaimer`, `hashtags`
(exactly 3, shown above the title), `tags` (≤500 chars total), `shorts_tags` (#shorts first).
The pipeline assembles it: `node pipeline/render.mjs E### --notes-only` → `renders/E###_youtube.md` (chapters
inserted with the real times starting 0:00, limits checked: description ≤5000 and no `<` `>`, opening ≤150,
tags ≤500, titles ≤100) and `node pipeline/shorts.mjs E### --notes-only` → `E###_shorts.md` (per Short: title,
the part's hook line, "Part N of M", pointer to the full video, shorts hashtags; set Related video on upload).
Neither `--notes-only` re-renders anything. Never put the episode code in titles or descriptions.
**Short description (owner 2026-10-19, tested on upload):** the description is only opening → ⏱️ Chapters → question →
🔔 subscribe line + ▶️ `next` → disclaimer → hashtags (3 + world tags). `summary`, `learn` and `sources` stay in
youtube.json as notes but are NOT printed (`render.mjs`); keep `opening`, `question` and `next` tight — they are the whole text.
**Sequels (2026-11-11, docs/series-sequel.md):** a line ⏮️ after `next` links the previous part — youtube.json `previous`
("Part 1: <title> <url>") or, without it, the previous episode's publish.json video url; the chapters start "0:00 Previously" and
Part 1's chapter begins where the recap ends.
**Main title formula (owner 2026-10-19)** — `channel.config.json → youtube.title_templates`, applied by `lib/common.mjs
seriesTitle()` as title #1 in `_youtube.md` and in every Short's "Full story" line (youtube.json titles stay as alternatives):
H1 Ep. 1 "<Job> in <World>: How can you survive! - Ep.1" (changed 2026-10-19 from "…: 30 Days Trapped - How can you survive!") · H1 Ep. 2 "<Job> in <World>: Outbreak! - Ep.2" (was "…: 31-60 Days - Outbreak!") ·
H2 Ep. 1 "<World>: 30 Days Trapped as a <Job>" · H2 Ep. 2 "<World>: Day 31 - 60, <Job> Breaks Out".
World hashtags (owner 2026-10-18) come from `channel.config.json → youtube.world_tags.<W##>`: `video_desc` is appended after
the 3 youtube.json hashtags in the main description (W01: #zombie #zombiesurvival #zombieoutbreak), `short_title` after every
Short title (W01: #zombie #survival), `short_desc` to every Short description (W01: #zombie). Add a block for each new world.
