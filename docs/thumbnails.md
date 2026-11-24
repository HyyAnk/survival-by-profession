# Thumbnails

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

## Thumbnails ("tạo thumbnail E###", and part of every finished episode)

**Writing Rules v6 A6 (2026-11-22; system updated 2026-11-24 on H2-E018, owner: "the thumbnails follow the old script — redo them"):**
the picture carries only the red hook label and the white headline `YOU'RE A/AN <JOB>` (the full job: "YOU'RE A CHEMISTRY TEACHER").
Every hook is 2–4 words, ≤ 20 characters, in capitals. Brainstorm ≥ 6 hooks (`thumbnail.json → hooks_brainstorm`), keep the best 3–4
(`hooks`), and spread them over the six variants (`scenes[k].hook`, or round-robin from `hooks` when a scene has none). Scenes come from
the LOCKED script's current version (a re-locked script = a new set: copy the old one to `renders/thumbnails/v<N>_<why>/` first).
Name the hero by his LOOK in the prompt ("the hero: orange hair, goggles, teal coat"), never only by the job word — "a chemistry teacher"
made the model add a stereotype old scientist in glasses and a white coat who did the hero's action; list exactly who is in the picture
(`cast` + "the ONLY living people are …"), and ask for bare walls (painted posters came back with words). ingest warns on a hook that
breaks v6; `thumbnail.mjs` warns too.

`node pipeline/run.mjs thumbnail E###` → `renders/thumbnails/E###_thumb_{A,B,C}.jpg` (1280×720) + `_preview.jpg`
(full size + phone-feed size). Channel formula: the protagonist BIG, terrified, in danger from the world's own
threat; a red label = the hook; a big white outlined headline = "YOU'RE A <JOB>!". The ARRANGEMENT varies (owner:
one fixed layout bores the channel): 6 layouts in `thumb_compose.py` (left, left_under, right, right_under, top,
bottom — "_under" = tilted sticker label under the headline), the 3 variants always use 3 different text sides,
rotating with the episode number, plus seeded jitter of label size, tilts and headline size. Each layout has its own
art composition (`thumbnail.mjs` LAYOUT_ART) so the image leaves the calm area where the text goes; a scene may
force one with `"layout": "top"`. Check the preview: text must not cover the face or the threat.
Close framing (owner 2026-10-24): hero head+shoulders ≈ half the frame height, 2–4 big threat heads/hands within arm's reach, rim-lit
— behind the close ones the threat comes as a huge disaster, a dense horde to the horizon (`thumbnail.mjs` BIG). The threat is always in ACTION (owner 2026-10-25): lunging, sprinting, clawing, arms out to grab the hero, piling over each other, the horde surging — never standing or waiting. NO CONTACT (owner 2026-11-05): the threat lunges and claws at the hero but never grips or touches him (no hands on his shoulders/arms/clothes) — a clear gap, the instant before the grab (`lib/thumb-rules.mjs` BIG); write scene prompts the same way. The hero
stands out in a way that fits the JOB (`HERO_LIGHT`; owner 2026-10-24): stage spotlight only for singers/stars/actors, fire glow for a
firefighter, torch + siren for police/guards, vehicle searchlight for pilots/captains…; `thumbnail.json → hero_light` overrides.
The red label may break into two balanced lines ("DEAD CROWD / WANTS YOU!") when that lets it be bigger beside the figures, but its
letters stay ≤ 60 % of the headline's so it never competes with the title (`thumb_compose.py`; same size → one line). An episode may ask for more than 3 variants:
`thumbnail.json → "variants": 6` (up to 20, A–T: a second set beside the first, owner 2026-11-14). Keep earlier sets: copy renders/thumbnails + images/thumb_bg_* to renders/thumbnails/v<N>_<hook>/ before re-lettering. The prompt word "ninja" makes the image model draw a hood: say "NO MASK, NO HOOD, bare round white head" in every scene.
A scene may override the hero's mood and framing (owner 2026-11-04, H2-E023: "a bare-handed fight, fierce and confident,
punching or kicking"): `face` (replaces the default terrified face text) and `full_body: true` (whole body mid-strike instead of
waist up); top-level `hero_face` sets it for every scene. To keep an art the owner liked and change one thing ("old B, but more zombies"), give the scene `"base": "images/<old art>.jpg"`:
it goes in as a same-shot reference and the prompt says what to add.
Keep-clear placement (owner 2026-10-19, H1 + H2; owner 2026-10-25: CLAUDE marks the boxes itself — no outside vision model):
for every new art `thumbnail.mjs` writes `images/thumb_bg_<X>_grid.jpg` (the art with a 0–1000 grid) and STOPs (exit 5) before
lettering it; Claude opens each grid and writes `images/thumb_bg_<X>.protect.json` = `{ art: "<hash the STOP prints>", items:
[{ label, box_2d: [ymin, xmin, ymax, xmax] }] }` (0–1000; labels protagonist_face/body, character_face/body, one threat_face per
visible head, threat_hands, threat_body, threat_crowd, key_object), then re-runs the command without `--force`. `thumb_compose.py`
then searches headline size (≥ 80 px), line breaks and
position, and the hook label's size/spot next to it, for the least coverage (the layout is only a preference; dark pad behind the
text only). The log prints coverage per variant ("covers face 0%, protagonist 0%, threat 1%"); a "!" line (face > 2 % or threat
> 12 %) means the art has no room — redraw it (`--only X --force`). `images/thumb_<X>_keepclear.jpg` shows the boxes.
No world name, no episode code. Text comes from the script frontmatter
`thumbnail: { hook, headline, scene | scenes }` (hook in second person — "Everyone wants you", never "the doctor";
2–5 words); ingest warns when it is missing or breaks those rules. If the script lacks it, write
`episodes/<ep>/thumbnail.json` with the same fields and get the owner's OK. Lettering is set in code
(`thumb_compose.py`, Arial Black), never by the image model. Always SIX variants A–F per episode (owner 2026-10-25, H1 + H2; was three): if the script gives fewer than 6 `scenes`, write the
missing ones in `thumbnail.json` — six different danger moments/angles (the threat swarming him · a close call at a
door/window · a wide shot of the danger closing in · the job's signature move · the twist moment · a face-to-face with the
threat), each on a different text side/layout.
