# H2 — continuity pass "one place = one take" (fresh agent, 1–2 parts)

Owner 2026-11-23 (H2-E018 2:38): "the story goes on in the same place, but it keeps jumping to a new shot, zooming in, jumping to
the fight, jumping again while he saves the girl". A plate is ONE painted camera angle: a cut between two shots on the same plate can
only re-zoom the same picture = a jump cut. h2-merge now runs `pipeline/h2/carry.mjs` (cast.json `carry: 1`): consecutive shots of
one scene on one plate play as ONE take — the next shot opens on the previous shot's last frame, the camera glides into its own
framing, every figure starts where it stood (a short walk / turn / pose blend takes it to the planned start), bodies stay down, and
people left out of the next shot stay where they were. Where the PLAN breaks continuity the boundary stays a hard cut. Your job:
make those boundaries continuous by fixing the part file, so the place reads as one continuous scene.

## Read first (only these)
1. `pipeline/h2/H2_SHOT_GUIDE.md` §3 rule 2 "ONE PLACE = ONE TAKE" (and the rest of §3 if a rule is unclear).
2. `node pipeline/h2/carry.mjs <ep dir> --check --parts N` — every boundary of your part(s) that is still a cut, with the reason.
   Read-only (it reads the part files as they are on disk now); run it after each batch of fixes.
3. `node pipeline/h2/part-pack.mjs <ep dir> --part N --from <id> --to <id>` — the scene's % CAST line, the words of each shot,
   its start time; `--plate <id>` for coordinates. Then only the shots you touch in `h2/parts/pNN.json`.

## Fix each reported boundary (prev = the shot before, next = the reported shot)
- **POP** (someone is in the frame at the cut but not in prev): read the % CAST line and the words. If the person is in the place
  all along → add them to prev (and to the shots before it in the same take, back to the shot where they arrive or to the scene's
  first shot) standing / acting where they are at next's start — with small acting, never a frozen extra; a live dead one in prev
  must be doing its thing (shambling at the group, banging on the door…). If they ARRIVE in next → start them off-frame (outside
  the camera of prev's last frame) or behind a door that opens, and bring them in with a `go`.
- **JUMP** (more than a step away at the seam): first `node pipeline/h2/unjump.mjs <ep dir> --part N --write` (the mechanical ones:
  start spots, a pinned start reached by the previous shot's last walk, a left-out figure put back where it stood; it lists what is left
  and why). Then by hand: start them in next where prev leaves them (same x / y, same `ground`); a change of
  ground (onto a bridge deck, up a ladder, into a seat) happens INSIDE a shot (a `go` onto the deck, a `mount`, `ride` from a step),
  never across the cut. "left out of this shot, but standing in its framing" = a person you dropped from next stands inside next's
  medium / close framing: put them in next on purpose (acting, part of the composition) or move next's camera so the framing looks
  at what the line is about without them in front.
- **STATE** (knocked down in prev, standing in next): give next a `down` at t 0 (same style) and a `rise`, or let prev end with them
  already up.
- Notes, not cuts — fix them when you are in the shot anyway: **PROP** (holds something else after the cut: `stow` / `draw` / `swap`
  / `pick_up` inside a shot, or the same prop), **DEAD_IDLE** (a live dead one kept standing in next: give it its move in next).
- A boundary that SHOULD be a cut (a real time skip the words do not say, a deliberate shock cut on the same plate): put
  `"cut": "<reason>"` on the next shot in the part file — rare, and say why in your report.
- Never change shot ids, timing, narration, voice, plates or the cut. Keep every fight rule (relentless, reach, levels, variety —
  `docs/fight-rules.md`); a fight shot you change must stay clean on `node pipeline/h2/reach-check.mjs <ep> --file h2/parts/pNN.json`
  and `node pipeline/h2/fight-tempo.mjs <ep> --part N`.

## Check, then stop
- `node pipeline/h2/part-gates.mjs <ep> --part N` (ONE call: carry, validate, fight-read, pop-check and every gate the part
  needs; prints only problems) → carry 0 POP / JUMP / STATE (or a justified `cut`), no new errors elsewhere. While iterating on one
  boundary `--only carry` is enough; run the full call once at the end.
- Look at a shot as text first: `node pipeline/h2/shot-inspect.mjs <ep> <id,id>`; edit the part file with Edit (never `node -e` /
  `python << EOF` patches).
- Look: `node pipeline/h2/preview.mjs <ep> --file h2/parts/pNN.json --tag cNN --shots <≤ 4 ids> --at 0,0.1,0.5,0.97` on a few of the
  boundaries you fixed (the contact sheet: prev's last frame and next's first must be the same picture). Note: preview shows the
  PLANNED stages (no carry), so judge positions, not the camera glide.
- Do NOT run h2-merge / build / render (several agents work at once; the lead merges).
- Report: per part, the boundaries fixed (shot id + mm:ss), any left as `cut` and why, weak spots you saw.
