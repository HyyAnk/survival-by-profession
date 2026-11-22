# H3 — Muse trailer Short

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

- **H3 — Muse trailer Short (standard step since 2026-10-26, owner-approved on H2-E014):** ONE ~60 s 9:16 trailer per long video
  that sells it (not a script method: it reuses the episode's cast, plates and voice lines). **`node pipeline/run.mjs trailer <EP>`**
  runs everything and resumes: no plan → `init` (text-free cast refs + skeleton) and STOP (3) → Claude writes
  `episodes/<ep>/trailer/trailer.json` (clips: keyframe prompt + motion + plate/cast; edit: shots with `from`/`dur`/`rate`/`punch`,
  code-set text cards — counters, lines, cards, title, end —, voice ids, music pieces, SFX on every cut, flashes; youtube: hook,
  series line, **6 covers** A–F) → keys (Muse image 9:16) → clips (Muse video, `first_frame`, STYLE LOCK) — a refusal STOPs (4):
  soften the prompt, or crop an H2 plate/still to `keys/<id>.jpg` + `key_source`, or `dropped` → strips `trailer/_review/` + QA gate
  STOP (5): look at every strip (drift into detailed faces after ~3 s, Muse-written labels/signs), set each shot's `from`/`dur`, then
  `node pipeline/h3/trailer.mjs qa <EP> --pass <ids>` → build (ffmpeg picture + premixed −14 LUFS sound + HyperFrames type layer
  in `trailer/video/`) + check → render (waits for a free GPU, 4 workers) → `renders/<EP>_trailer.mp4` → 6 thumbnails: each its own
  poster art (owner 2026-10-26: never frames cut from the video) — `youtube.covers[].art` scene + `cast` + `plate`, drawn straight on
  imgstudio (owner OK: Muse refuses threat-in-action covers and its 3 tries cost ~13 min), long-video thumbnail rules
  (`lib/thumb-rules.mjs`: hero big and terrified, threat in action, job light), look at every art and redraw with `--only X --force`;
  red TRAILER label + series line + hook in code (`short_cover.py`) `renders/trailer/<EP>_trailer_cover_{A..F}.jpg` + preview → notes
  `renders/<EP>_trailer.md` (title `<Job> in <World> · Official Trailer: <Hook>` + world Short tags, short description, set Related
  video on upload). Hooks: threat on YOU, 2–5 words, six moments; never spoil the mystery answer. Muse never draws text. Music
  fallback: `node pipeline/audio-lib.mjs suno --only <id>` (Suno V6 via Kie AI, key `ref & docs/.secrets/KieAI-APIkey.txt`).

## Archived from CLAUDE.md on 2026-11-06 (owner: trailers not used)

- **H3 — Muse trailer Short** (standard step since 2026-10-26): one ~60 s 9:16 trailer per long video that sells it,
  `node pipeline/run.mjs trailer <EP>` (resumes; STOPs 3/4/5; 6 covers on imgstudio; notes `renders/<EP>_trailer.md`). The whole
  procedure, hooks and lessons: `docs/h3-trailer.md` — read it before any trailer work.
