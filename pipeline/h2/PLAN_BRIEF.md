# H2 — planner brief (standard; the episode's h2/plan_brief.md adds only its facts)

Standard since 2026-11-09 (token budget, owner OK). The planner of one or two parts reads THIS file + the episode's
`h2/plan_brief.md` (story facts only: cast/prop continuity by day, plate flaws and measured spots, the beats the owner cares about).
Rules live in CLAUDE.md (already loaded in your context) and the guide — the episode brief never repeats them.

## Read (token budget)
1. CLAUDE.md is already loaded — its framing / motion rules apply; do not re-read it. A part with a fight, a kill or a mass kill: read
   `docs/fight-rules.md` (the owner fight / kill / combat-level rules, moved out of CLAUDE.md 2026-12-01) before planning it.
2. `pipeline/h2/H2_SHOT_GUIDE.md` ONLY: §2 shot format (the actors / objects fields you use), §3 Rules, §4 Workflow, §5 Occluders,
   screens and paper. Skip §6+ and every "Engine pass" section.
3. An engine name your part uses: `node pipeline/h2/guide-find.mjs <name> [<name> …]` prints the paragraphs that document it + file:line
   of the other sections (`--topic "words"` finds a section heading); `pipeline/h2/ENGINE_INDEX.md` only to browse what exists. Never a
   whole module, never grep / sed through the big modules.
4. The episode's `h2/plan_brief.md` + `node pipeline/h2/part-pack.mjs <ep> --part N` (scenes, % CAST, % STAGE, clauses, video times,
   plates, cast/variants; `--plate <id>` = coordinates). Sounds: `node pipeline/sfx-find.mjs <words>`.
   Never read rig.js / stage.js; never dump shots / plates / cast JSON.

## Work
Write only your `h2/parts/pNN.json` (+ `h2/fights/<shot>.fight.json`, `h2/inserts.d/pNN.json` for your shots).
`node pipeline/h2/part-gates.mjs <ep> --part N` (ALL the gates below in one call, only problems printed; `--only <name>` to re-run one
while fixing — never call the gates one by one: token pass 2026-12-01) → `node pipeline/h2/preview.mjs <ep> --file h2/parts/pNN.json --tag pNN`
once — it draws the build (fused Master Takes as one clip tagged `take k/n`, carried shots opening on the last frame before; `--raw` = as written) (contact sheet first, single frames only where a shot looks wrong) → fix → stop.
**Gate lean (owner 2026-12-08, `docs/gate-lean.md`): at most TWO part-gates runs per part.** Only ✗ BLOCK rows must be fixed (validate
errors, pop-check, carry, cross-check, pose-pops, kit gates, fight-read FLIP / JITTER, crashes): run 1 with `--fix` (breakage fixers:
unpop · unthrough · unjig · unjump), hand-fix the rest in ONE batch, run 2 to confirm, stop. The `advice` block (threat, director,
fight-read SLOW/SKATE/OVERLAP/RUSH, action-detail IDLE/DENSITY, tempo, level, variety, reach, tired) is NOT a fail and never a loop — the
rules below are how you WRITE the part; fix an advice row only where the preview shows a viewer would notice it, with a motivated move,
never a filler `brace` / `struggle` to clear the row (blind A/B 2026-12-08: such fixes bought ~5–10 % and sometimes made the shot worse).
What the advice gates watch: every part with the dead on screen:
`threat-check.mjs` (§3 rule 11, `guide/threat-staging.md`). Fight parts: `fight-tempo.mjs`,
`fight-variety.mjs`, `fight-level.mjs`, `action-detail.mjs` and `reach-check.mjs`; a part with a fight or a
mass kill meets `guide/action-detail.md` (owner 2026-11-19: contact on screen, no idle figures, natural heaps, four mass-kill phases). Every
winded / hurt / sick beat: the rest the line says + a breath (`guide/everyday-acting.md` "Tired, winded, hurt (motion 23)"; never hands_on_knees
by default) — `tired-check.mjs` (advice). Long output `| tail -n 40`.
**Fights read (owner 2026-11-23)** — `fight-read` (FLIP / JITTER block, the rest advice): one facing per beat (`back: true` to back off, never
gait walk_back across the screen), each fighter on its own spot (no two living figures inside each other), in reach before a blow (no
slides), no round through an ally, no JITTER: a figure waiting for the charge writes ONE `brace` step (steady ready stance) — never gos
back and forth, an aim rocking or looks flipping side to side to look busy (`guide/everyday-acting.md` "Brace").
**One place = one take (owner 2026-11-23), Act while narrating (2026-11-27) & Lookahead pre-roll (2026-11-28)** — H2_SHOT_GUIDE §3 rules 1–2: animation runs **simultaneously while narration speaks** (start motion immediately at `t = 0–0.25 s`, chain moves/switches/blows seamlessly, never pause or freeze waiting for a line/clause to finish); **look ahead 1–2 shots** for upcoming vehicles, cranes, heavy machinery, reinforcements, or big physical setups and pre-roll their approach/setup smoothly in the preceding shot(s) so they arrive on cue instead of popping into frame (`POP_VEHICLE`); break long talk-only stretches (≥ 15–20 s) with animated `tactical_card` motion graphics or visual cutaways; shots of one scene on one plate play as ONE continuous take
(h2-merge's carry.mjs: the camera glides from the last frame, people carry over). Plan them as a take: each shot starts where the one
before ends (same people, spots, `ground`, props, the dead still down), newcomers enter from off-frame / a door, framing changes are camera
moves; `node pipeline/h2/carry.mjs <ep> --check --parts N` → 0 POP / POP_VEHICLE / JUMP / STATE.
**Nobody pops (unpop pass 2026-12-01, H2-E040: 483 POPIN + 65 VANISH)** — required (BLOCK) gate: `pop-check` (POPIN / VANISH)
clean in part-gates. Never `hidden` + `show` / `hide` inside the picture: the dead out of a crowd = actor `enter: { from: "crowd" }` (into it:
`exit: { into: "crowd" }`), else out of a painted-open door / from behind a cut-out / running in from off-frame (`guide/everyday-acting.md`
"Entrances and exits"). Fixers (dry run, then `--write`): `node pipeline/h2/unpop.mjs <ep> --parts N` (POPIN / VANISH),
`unjig.mjs` (JITTER) — all run by `part-gates --fix` (run 1 of the two above). Never `--fix-all` / `--strict` unless the owner asks.
**Engine gaps (2026-12-03):** the episode's `h2/engine_gaps.md` (pre-plan scan, `GAP_SCAN_BRIEF.md`) lists what was added for it — use it.
A gap the scan missed never stops the part: stage the closest honest stand-in, put `"gap": "<what is missing>"` on the shot, name it in
your report; never edit the engine yourself. The gaps are filled in ONE batched opt-in pass after the wave, then only those shots redone.
**Direction (owner 2026-11-22: the tools only make the video better when the plan uses them)** — `guide/director.md`: the moment
someone hears / sees the threat = a `notice` step; a line that says how someone feels = `feel` on THAT person (fear / grief / relief /
tense / anger / shock); the part's peak kill or the mass kill = one `stage.slowmo` (one or two per part); a fire- or lamp-lit scene
gets air (`motes` ash / dust / moths); no shot ≥ 6 s where nothing moves. `director-check.mjs <ep> --part N` clean (or `dirOk` +
`dirWhy` on a shot where the code does not fit).
**Scene kits (2026-11-29)** — when a scene's lines ask for one, use the kit (open only its guide; director-check DARK / LOOT / DAYS / TRAP):
the dark, a torch / flashlight, the power gone, stairs or a hold "in the dark" → `guide/darkness.md` (`stage.dark` + the light that cuts it);
looting, filling bags, splitting / counting supplies → `guide/scavenge.md` (`stash` + `rummage` / `unpack` / `count_items`); days going by at
one place ("For two days …", "every night you …") → `guide/timelapse.md` (one still `stage.timelapse` shot); a tripwire, cans on a wire,
stakes, a pit, a lure → `guide/traps.md` (`trap` + `set_trap`). Name the kit's module in your report's "Read" line.
**Reading small writing (engine pass G, 2026-11-30)** — when the voice reads a page / logbook / label / gauge / phone that is small in the
plate, keep the camera on the scene (never push past ≈ ×2.5 just to read: the plate goes blocky) and pop a `loupe` out of it
(`guide/writing-text.md` "Loupe": a sharp redrawn page, page turns, lines writing on); text-fit's SMALL / PUSH lines print it ready.
**Sound** — footfalls, body falls, blows (+ the swing's whoosh), rounds and door open / shut are AUTO FOLEY (`guide/foley.md`: the
engine's events, frame-exact, by the plate's surface and the weapon) — never cue them by hand. Plan `sfx` only for what the engine
cannot hear: voices of the dead (snarls, groans), screams, engines, alarms, fire, glass, impacts on things, the scene bed, stings. A
planned cue of the same kind near an event replaces its foley (a special gun sound, a heavy door); `foley: false` on a shot = none.
Each SURVIVAL RULE card: `diagram_art.rule_<shot id>`; the last part: top-level `portrait`.

## Report (≤ 250 words)
Shots planned, gate results, weak spots (shot id · mm:ss · why), new SFX (with `desc`), engine / cast / plate gaps.
