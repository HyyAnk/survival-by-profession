# H2 — fight / mass-kill choreography brief (standard since 2026-11-19)

One agent per [FIGHT] scene and per mass kill (owner 2026-11-13), waves of 4–5. The agent reads THIS file + the episode's scene table
(`h2/fight_brief.md`: id · part · scene · shot range · what must read — story facts only, never a copy of these rules).
The bar: `pipeline/h2/guide/action-detail.md` (owner 2026-11-19: "mass kills and fights must be more detailed and exact").

## Read (token budget)
1. `docs/fight-rules.md` (whole — the owner kill / fight / combat-level rules, moved out of CLAUDE.md 2026-12-01); CLAUDE.md is loaded (framing).
2. `pipeline/h2/guide/action-detail.md` (the bar, whole — it is short), `pipeline/h2/H2_SHOT_GUIDE.md` §2–§5, `node pipeline/h2/guide-find.mjs <name>` for each engine name
   → only the sections you use: `guide/fight-levels.md` (your hero's level row), `guide/fight-matrix.md`, `guide/fight-variety.md`,
   `guide/fights-combat.md`, `guide/ground-fights.md`, `guide/threat-staging.md`; a mass kill also the "Motion 18 A / B" sections and
   the module of its set piece (animals-farm-site.md, set-pieces.md, vehicles.md …).
3. Data: `node pipeline/h2/part-pack.mjs <ep> --part N --from <first> --to <last>` and `--plate <id>`. Never read rig.js / stage.js;
   never dump shots / plates / cast JSON. Sounds: `node pipeline/sfx-find.mjs <words>`.

## Work
1. **Blocking map first** (written into the handoff): every attacker's start, path, hit point and resting place; the hero's spots,
   moves and hands / weapon / ammo state; allies; cover; exits. Bodies stay where they fell in every later shot.
2. **Mass kill = four phases** (build-up ≥ 2 shots · contact ≥ 3 · peak ≥ 1 · aftermath ≥ 1, action-detail.md §2): the contact beats
   close enough to read one hit at a time, then the wave in a wide; the dead react (`react`), die by the cause with varied falls,
   end in natural heaps. If the scene's shot range has too few shots for the phases, split shots at the narrator's clauses
   (same ids + `_1/_2`, as the cut step does) and say so in the report.
3. **Fight**: open WIDE/full so the space and every attacker read; the dead come at a RUN; first blow ≤ 0.8 s after the threat
   shows; beats at the level's density; every kill's contact on screen; nobody idle > 0.8 s; cut in only for a key blow, a rescue, a prop. "Not idle" is never a fidget
   loop: a figure waiting for the charge writes ONE `brace` step (steady ready stance, counts as ready for the gates) — no helper that
   steps back and forth / rocks the aim / flips the look every 0.6 s (fight-read JITTER; owner 2026-11-24, H2-E018 13:40).
   - **Act while narrating, lookahead pre-roll, real-time pacing & STILL camera (owner 2026-11-27/28, H2-E040):** animation runs **simultaneously while narration speaks** — start action immediately (`t = 0–0.25 s`), chain moves/weapon swaps/blows fluidly with zero dead pauses waiting for a line to finish; **live zombies snap and charge immediately on any sound/sight** (never frozen statues); **look ahead 1–2 shots** to pre-roll approaching vehicles, cranes, reinforcements, or heavy setups so nothing pops into frame on the cue line (`POP_VEHICLE`); trim verbose local fight narration (`% CUT` in local `source/script_final.md`, Drive read-only) rather than stretching action into slow-motion; keep routine fight shots real-time (`0` `slowmo` outside the part's 1–2 peak moments), `run >= 220 px/s`, `walk >= 120 px/s`, `0` cut diffs, STILL camera (no `handheld`, no blow shake — owner 2026-11-23).
   - **Cinematic Speed-Ramp & Surprise Blitz rule (owner 2026-12-05, `guide/camera-depth.md`):** on the part's 1–2 climax/rescue/stunt shots (never consecutive shots), use asymmetric `stage.slowmo` presets (`curve: "blitz"` or `startFast: true` when bursting in unexpectedly at full speed from Frame 0 with `ease: "none"` / `"expoOut"` — NEVER spoil a shock rescue with a slow pre-roll or `expoIn` hesitation!; `"whip"` for on-screen rush-in melee kills; `"dash"` for long gap-closers; `"impact"` for point-blank breaches; `"launch"` for vehicle ramp jumps), and merge blow-by-blow stunt lines with `% CUT` + `pause_after` so a 2–4 s jump or rescue blasts straight into bullet-time in ONE shot.
   - **Strict `Armed allies fight` (`nofight` discipline, owner 2026-11-21)**: every armed ally who stays in the scene fights in every shot it is in (blows / aimed rounds / reload / shove) unless it flees (gate code `ARMED`); NEVER use `nofight` to bypass `ARMED` unless literally unable to fight (wounded, driving/piloting, carrying someone, unarmed, explicit stealth hold-fire) — never "surprised" or "watching".
   - **Melee mix & friendly fire (owner 2026-11-20/22)**: mix free hand/feet (shoves, kicks, elbows, knees) with weapons, and CQB / fire-on-the-move with guns; when allies fire near the hero, the hero visibly ducks/dives out of the line of fire; unarmed protected allies actively evade, never freeze.
4. Write ONLY `h2/parts/_fight_<ID>.json` = `{ "part": N, "shots": [ …every shot id of your range… ] }` (+ a generator
   `h2/fights/<ID>_gen.mjs` — the generator BUILDS the blocking; once `part-gates --fix` has written the fragment (step 5) the JSON is
   the source and the generator is never re-run, see step 5; + `h2/fights/<shot>.fight.json` for fight-gen;
   + `h2/inserts.d/<ID>.json`; + `diagram_art` for a RULE card in the range). Stages at the episode's motion level.
   **The generator imports `pipeline/h2/fight-kit.mjs` — never re-write its helpers** (token pass 2026-12-01; the header comment of
   `fight-kit.mjs` is its whole manual, read only that):
   ```js
   import { fightKit, r, r2, cam, run, walk, sneak, shamble, sprint, headKill, gunfire, lying } from "../../../../pipeline/h2/fight-kit.mjs";
   const K = fightKit(import.meta.url, { id: "<ID>", stage: { motion: <level>, framing: "full" } });
   const { DUR, ST, shots, S, settle, at, here, fc } = K;          // S(id, stage, sfx, top) · settle(sh) → ST · at/here/fc(key)
   const Z = K.roster({ d1: { who, x, y, face }, … });              // Z(k, steps, o) · Z.KEYS · Z.DOWN / Z.GONE · Z.down(k, style) · Z.alive()
   …  K.write({ part: N, note, scenes });  K.endState(["you", …Z.KEYS]);
   ```
   Write in the generator only what is this scene's: cast factories, loadouts, plate constants, the dead, crowds, the shots.
   While you are still blocking the fight (before step 5's `--fix`), change the generator with **Edit** (small diffs) and re-run it —
   never re-Write the whole 30–70 KB file after the first draft.
5. Gates in ONE call: `node pipeline/h2/part-gates.mjs <ep> --file h2/parts/_fight_<ID>.json` (runs `validate` (0 errors) · `fight-tempo` ·
   `fight-level` · `fight-variety` · `reach-check` · `threat-check` · **`action-detail`** · **`fight-read` · `carry` · `pop-check`** (these three
   read your fragment over the part files, as join-parts will splice it — token pass 4) · director + the kit gates, only problems printed;
   `--only <name>` to re-run one while fixing; never call them one by one).
   **Gate lean (owner 2026-12-08, `docs/gate-lean.md`): at most TWO gate runs per fragment.** Only BLOCK rows (✗: validate errors, pop-check,
   carry, cross-check, pose-pops, kit gates, fight-read FLIP / JITTER, crashes) must be fixed: run 1 with `--fix` (breakage fixers only:
   unpop · unthrough · unjig · unjump), hand-fix what is left in ONE batch, run 2 to confirm — then stop. The `advice` block (IDLE, SLOW,
   SKATE, OVERLAP, tempo, reach, threat, variety, level, director) is NOT a fail and never a loop: blind A/B tests showed fixing it buys
   ~5–10 % at ≈ 25 % of the tokens, and the auto-fixers made shots worse (a 0.2 s snap step into the dead, a combat brace on a calm line).
   Fix an advice row only if the preview shows a viewer would notice it (a blow that visibly misses, a hero frozen while the dead charge),
   with a motivated move — never a filler `brace` / `struggle` added just to clear the row. Never `--fix-all` / `--strict` unless the owner asks.
   **One way only — generator first, then the JSON (2026-12-03):** get the blocking right in `<ID>_gen.mjs` first; `--fix` then writes
   `_fight_<ID>.json`, and from that moment every change is an **Edit on the JSON** (find the shot with `shot-inspect.mjs … --file`) —
   re-running the generator would wipe every fix, so `fight-kit` REFUSES it (exit 3: the fragment no longer matches the sha it wrote in
   `h2/fights/<ID>.gen_sha`). Only a real re-block (a different fight, not a gate row) goes back to the generator:
   `node h2/fights/<ID>_gen.mjs --reblock`, then `part-gates … --fix` once more. In the handoff, say "JSON edited after --fix" so nobody re-runs the generator later.
   **Required (unpop pass 2026-12-01, H2-E040: 483 POPIN):** `pop-check` (POPIN / VANISH) and `carry` clean already on the
   fragment, and again with `part-gates --part N` once it is in `pNN.json`. Read a shot with `node pipeline/h2/shot-inspect.mjs <ep> <ids>
   --file h2/parts/_fight_<ID>.json`. Nobody appears / vanishes inside the picture: the dead "bursting out of the crowd"
   = actor `enter: { from: "crowd" }`, out of a door / from behind a cut-out / running in from off-frame — never `hidden` + `show` in view.
   Fixers (dry run first, then `--write`): `node pipeline/h2/unpop.mjs <ep> --parts N` (POPIN / VANISH), `unjig.mjs` (JITTER).
6. Preview `node pipeline/h2/preview.mjs <ep> --file h2/parts/_fight_<ID>.json --tag <id> --shots <≤ 4 ids> --at 0.15,0.4,0.65,0.9`
   — it draws the build (fused Master Takes as one clip tagged `take k/n`, carried shots opening on the last frame before; `--raw` = as written) (contact sheet first; full frames for a doubtful blow, a contact beat, a heap). LOOK as a viewer — who hits whom, does it land, are
   weapons held the right way round, does an ally's weapon pass through the hero, is anyone cut by the frame edge — fix what reads wrong in
   ONE batch, preview once more, then hand off (no third round).
7. Handoff `h2/fights/<ID>.handoff.md` = blocking map + the end state (who lies where, positions, poses, hands, weapons, ammo / fuel,
   doors, fire, animals) for the next planner and the next fight.
8. **Engine gaps (2026-12-03):** a move the engine cannot draw never stops the fight: stage the closest honest stand-in, put
   `"gap": "<what is missing>"` on the shot, list it in the handoff; never edit the engine yourself (one batched opt-in pass fills the
   gaps after the wave — `GAP_SCAN_BRIEF.md`; `node pipeline/h2/engine-gaps.mjs <ep>` lists them).

## Report (≤ 200 words)
Shots, kills per fighter (= % CAST), the four phases (shot ids) for a mass kill, gate results, weak spots (shot id · mm:ss), script
lines you would trim or change.
