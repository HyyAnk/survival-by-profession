# H2 — review & fix pass for one part (fresh agent, after its planner)

Standard step since 2026-11-04 (token budget + a fresh eye): the planner writes `h2/parts/pNN.json`, validates it, previews it once
and fixes what is broken; then a NEW agent with this brief does the picky visual pass. The reviewer starts with a small context
(no planning history), so every look at a frame is cheaper, and it judges the pictures without the planner's assumptions.
The episode's plan brief may add story-specific checks; this file is the standard.

## Read first (only these)
1. `pipeline/h2/H2_SHOT_GUIDE.md` §3 Rules, §5 Occluders/screens/paper, the owner review notes `pipeline/h2/guide/owner-review-notes.md` (top part, before the
   engine-pass sections; skip §2 unless a field is unclear); an engine name you need to change: `node pipeline/h2/guide-find.mjs <name>`.
2. `node pipeline/h2/part-pack.mjs <ep dir> --part N` — scenes with their % CAST lines, every shot's words and start time, the plates
   and the cast of the part. `--plate <id>` for the coordinates of a plate you move someone on.
3. Your part file `h2/parts/pNN.json` and the episode's `h2/plan_brief.md` (its story-specific sections only).

## Look
`node pipeline/h2/preview.mjs <ep dir> --file h2/parts/pNN.json --tag rNN --shots <≤ 4 ids>` — it draws the build (fused Master Takes as one clip tagged `take k/n`, carried shots opening on the last frame before; `--raw` = as written) (several agents preview at once: ≤ 4
shots per call, never two previews at the same time from one agent). Open the contact sheet of every batch. Open a single frame at
full size (`h2/preview/rNN/snaps/frame-*.png`) when the check depends on small detail: hands on a prop or a body, feet near an
occluder edge, a pour or rope source, text on a phone / screen / paper, a door edge, faces behind glass. A frame you have already
judged and did not change: do not open it again. After a fix, preview only the shots you changed.

## Gate lean (owner 2026-12-08, `docs/gate-lean.md`) — you are the VIEWER, not a gate runner
Blind A/B tests (E045) showed the gate loops bought ~5–10 % for ≈ 25 % of the tokens, while the wins of the shipped cut came from a
reviewer's eye (allies fighting on the line, a prop that makes "locked" read, a map card over a frozen talk shot) and the misses no gate
saw: a pitchfork held backwards, an ally's weapon through the hero, the hero idle while the dead flood in, a door too small to read, a
person cut by the frame edge, "head in his hands" never drawn. So: the gate names in A–G below are ADVICE (part-gates prints them under
`advice`, not a fail) — the checks themselves are what you look for in the pictures. Fix what a viewer would notice, with a motivated
move; never add a filler `brace` / `struggle` just to clear a row. part-gates at most TWICE (see "Fix, then report").

## Check every shot (a picky film editor)
**A. Objects** — the right prop for the line, readable, real size, held as a person holds it (`carry`); picked up from somewhere
visible, put down where it stays (a free `prop` from then on); nothing appears or vanishes without a cut or an action; pours, ropes,
smoke, glows and sound rings start at the REAL source in the plate and land in something; moving doors are the plate's painted
door (`rolldoor` / `hinge` `door`); screens, phones and paper legible, never an empty box; arrows / marks point at the right thing.
Writing the voice reads is SHARP: a camera pushed past ≈ ×2.5 on a page / logbook / label → a `loupe` instead (text-fit SMALL / PUSH
print the line; `guide/writing-text.md` "Loupe"), the bubble off every face.
**B. Bodies** — nobody inside a wall, counter, car or another figure; feet on the floor line, believable scale next to doors and
seats (`measured`); seated figures at the measured hip x; contacts touch (hands on the target); paths go around furniture; facing
matches where they go or look; small acting on every figure (breathing, head turns, glances, hands) — never a static figure for 5 s.
**C. Story** — the action of the line (the clause) is visible in the first second: who, where, what changes; the % CAST line is
respected (counts, present / voice only / gone); commentary lines are memory shots, not live staging; no two consecutive shots look
the same; positions and props continue between neighbour shots in one place; crowds are alive (lurch, sway, turn heads, panic in
phases) and parted around the people who matter; the hero never strolls or stands in the open beside live dead, hides behind
something the plate really has, the dead run when the line says pour / surge / charge, he reacts at once —
`node pipeline/h2/threat-check.mjs <ep dir> --part N` clean (`guide/threat-staging.md`; `stage.nearOk` only where the script wants it).
A winded / hurt / sick body rests the way the line says (a wall, a desk, the tool in hand, throwing up, sliding down, holding the
hurt arm / side / knee, lying gasping), breathes (`breath` / `tired`, `calm` after a fight, `fog` in the cold) and never repeats its last
rest pose — `node pipeline/h2/tired-check.mjs <ep dir> --part N` clean (`guide/everyday-acting.md` "Tired, winded, hurt (motion 23)").
**D. Framing and camera** — bands by figure height: wide ≤ 25 %, full 25–45 %, medium 45–60 %, close > 60 % only on marked key beats ≤ 12 % of
shots; up to ≈ 50 % of a part's shots WIDE is fine (owner 2026-11-09 likes many wides — don't push in to lower it, only where a figure is too small to read);
a new place opens wide; calm camera (SHOT_GUIDE §4), no shake on blows. One place = one take + Lookahead pre-roll (owner 2026-11-23/28, §3 rule 2):
`node pipeline/h2/carry.mjs <ep dir> --check --parts N` → 0 POP / POP_VEHICLE / JUMP / STATE (verify heavy vehicles/cranes/containers enter smoothly 1–2 shots ahead, and long talk stretches ≥ 15–20 s use `tactical_card` motion graphics or visual cutaways; fixes: `pipeline/h2/CARRY_BRIEF.md`); fights:
`node pipeline/h2/fight-read.mjs <ep dir> --check --part N` (FLIP / JITTER block, the rest advice; `pipeline/h2/FIGHT_READ_BRIEF.md`). Required (BLOCK, unpop pass 2026-12-01):
`pop-check` POPIN / VANISH clean — fixers `node pipeline/h2/unpop.mjs <ep dir> --parts N [--write]` (crowd hand-off
`enter` / `exit`, doorway, cut-out, run in / out of frame), `unjig.mjs`; what unpop lists is a hand fix (`guide/everyday-acting.md`
"Entrances and exits").
**E. Fights and guns** (if any; read `docs/fight-rules.md` first — the owner fight rules, moved out of CLAUDE.md 2026-12-01) — validate runs reach-check: fix every "out of reach" line; body blows knock down (`hit.getup` →
`rise`), only head blows kill; rounds go AT a visible zombie and drop it (`gunfire` `target`); fights fast and dense. The bar is `guide/action-detail.md`
(owner 2026-11-19): every kill's contact on screen, nobody idle > 0.8 s, varied deaths, heaps never a grid, a mass kill in four phases —
`node pipeline/h2/action-detail.mjs <ep dir> --part N` clean. Also check: no weak/abusive `nofight` excuses on armed allies (`ARMED`), hero visibly dodges out of allies' line of fire, real-time fight speeds (no slow-mo/treadmill bloat), STILL fight camera (no `handheld` or blow shake), and no lens-crossing extra hiding a key beat (`quad4` on perspective screens).
**F. Sound** — the scene bed fits the place and the moment; a loop is cued once (or is the scene bed); one-shots land on the visible
action, ≤ 3 at once; ids from `node pipeline/sfx-find.mjs <words>`; a new sound = `{ name, at, desc }`. Footfalls, falls, blows, rounds
and doors are auto foley (`guide/foley.md`): delete hand cues that only repeat them (`footsteps-*`, `punch-*`, `body-fall-*`, plain
gunshots) unless they are a deliberate special sound; a plate whose surface reads wrong in `node pipeline/h2/foley.mjs <ep> --report`
is reported (plates_meta `surface` is a shared file).
**G. Direction** — `node pipeline/h2/director-check.mjs <ep dir> --part N` clean (`guide/director.md`): `notice` where someone sees /
hears the threat, `feel` on the person the line says feels it, one slow-motion peak per part, air in fire / lamp light, nothing frozen
for 6 s. Judge each one in the frames: the startle reads, the feeling shows in the body, the slow motion lands on the contact.
Scene kits (DARK / LOOT / DAYS / TRAP): the dark scene shows its light cutting the dark (the face lit, every contact lit), the looting
shows the hand taking each thing, the days-pass shot reads the days (light + tally + chores), the trap is set on screen and then springs.
**H. What no gate sees (the 2026-12-08 A/B misses)** — weapons and tools held the right way round (prongs / blade / muzzle toward the
target); no ally weapon passing through the hero or another living figure; the hero never idle while the dead charge; the thing the
line names (a push bar, a handle, a chain, a map) big enough to read; nobody the line is about cut by the frame edge or the top of the
frame; the gesture the line names actually drawn ("head in his hands", "wraps the pots"); a clump of overlapping figures nobody can read.

## Fix, then report
**Gates — at most TWO runs (gate lean, owner 2026-12-08):** `node pipeline/h2/part-gates.mjs <ep dir> --part N --fix` once (every gate,
breakage fixers unpop / unthrough / unjig / unjump only), hand-fix the ✗ BLOCK rows left in ONE batch, run part-gates once more to confirm,
stop. Read the `advice` block as a list of places to LOOK, not a list to clear. Never `--fix-all` / `--strict` unless the owner asks.
Edit only `h2/parts/pNN.json` (and `h2/inserts.d/pNN.json` for its inserts). Never shared files (rig.js, stage.js, cast.json,
plates*, fg/, shots.json, other parts). part-gates must end with validate at 0 errors and no ✗ BLOCK gate;
list the advice rows you looked at and left (shot id · why it reads fine). If the engine cannot do something, stage the closest honest picture, put `"gap": "<what is missing>"`
on the shot and report it — never stop for it (engine gaps are filled in one batched opt-in pass: `pipeline/h2/GAP_SCAN_BRIEF.md`).
Report (short): shots changed (id + what was wrong → what you did); weak spots left, each with its shot id AND its video time
mm:ss (the part pack prints it) and why; engine gaps; contact-sheet paths.
