# Fight rules (owner rules for every [FIGHT], rescue kill and mass kill)

Moved VERBATIM out of CLAUDE.md on 2026-12-01 (token pass: every agent loaded these ~12 KB on every turn, also the many agents that never
touch a fight). **Binding** for every agent that plans, reviews, choreographs, fixes or engine-changes a fight / kill / mass kill: read this
file first. The one-paragraph summary stays in CLAUDE.md.

**Gate lean (owner 2026-12-08, `docs/gate-lean.md`):** the rules below stay binding as WRITING rules, but the gates named with them
(fight-read SLOW / SKATE / OVERLAP / RUSH / FIRE, fight-tempo, fight-variety, fight-level, action-detail, reach-check, threat-check) are
ADVICE in `part-gates` — "clean" below means "no row a viewer would notice", not a loop until the gate is green. Only fight-read FLIP /
JITTER, pop-check, carry and validate errors block.

**Fights must read (owner 2026-11-23, H2-E018: "the fights look chaotic, figures move erratically"):** motion 44 (h2-init writes 44) —
short steps keep the facing, `walk_back` sideways = backing off (`guide/everyday-acting.md` "Motion 44"); every fight part:
`node pipeline/h2/fight-read.mjs <ep> --part N` clean (FLIP / SKATE / RUSH / OVERLAP / FIRE / JITTER; `--check` reads the part files without a merge),
fix brief `pipeline/h2/FIGHT_READ_BRIEF.md`. h2-merge runs it on the whole episode (≈ 1 min; `! fight-read:` lines, list in
`h2/fight_read.json`) — fix every line before `build`.

**Kills on screen (Drive README 2026-10-29, from H2-E021):** every video has ≥ 2 rescue kills (he puts down one or two of the
dead to save someone) and, from H2-E022 / H1-E007, one job-based mass kill (frontmatter `mass_kill: { day, how, cost }`, metadata
only — build it as a big set piece, it is not a `[FIGHT]`). Cartoon, never gory: a dry dust puff, the body drops and lies still
with closed eyes. H2 combat kit (engine pass 2026-10-30): guns `carbine`/`marksman`/`shotgun`/`pistol` with aim poses (support
hand on the handguard), `reload` cycle, butt strokes, knife poses, `down` step, crowd `kill` waves, `gunfire` (flash, smoke, brass,
tracers, recoil), `bullet_hit`, fireman's carry (`on` + `draped`), `low_crawl`, hand signals, `apc` with a heavy machine gun,
`army_truck` — `pipeline/h2/guide/fights-combat.md` "Combat"; test shots `episodes/H2-E021_soldier_zombie/h2/_demo/combat_demo.json`.
Every blow is ONE `strike` step on the attacker (t = contact; `hit` alone for bullets) — the engine adds wind-up hold, a 2–3-frame
swing, hit-stop (2/3/5 frames), the victim's instant recoil + fall, impact and a short flash — NO camera shake on blows (owner
2026-10-31: shake is for collapses / big world events; `cam: true` only for a rare hero blow) (2026-10-30, timing from
the ngquegod animation notes; test `h2/_demo/strike_demo.json`). Old hand-built beats still render the same.
Martial arts kit (2026-10-31): ~30 poses from CMU motion capture (guard, jab, cross, hook, uppercut, front/round/side/back kicks,
knee clinch, sweep, blocks, hit reactions, salute/bow/horse stance, `shuffle`/`bounce` cycles), step `combo`, `hit.pose`/`push`,
kick smear — `guide/fights-combat.md` "Martial arts kit"; catalog + fights `h2/_demo/martial_demo.json`; new poses via
`pipeline/h2/mocap_pose.py` (mocap = reference for key poses, never played back).
**Fights are relentless (owner 2026-11-06, H2-E029):** never a held guard waiting, never idle > 0.4 s under threat, the first blow
as soon as the line brings the dead in, blows chained 0.45–0.65 s (strikes `tempo: "fierce"`, fight-gen's default), the dead charge
at a run, under fire the hero dodges / rolls into cover and fires back, motion and positions carry across cuts — ACTIVELY rewrite the
choreography, not only follow the plan. "Relentless" never means fidgeting (owner 2026-11-24, H2-E018 13:40): a figure waiting for
the charge holds a steady ready stance — step `brace` (counts as ready for the gates) — never short gos back and forth, an aim rocking or
the head snapping side to side (fight-read JITTER; `pipeline/h2/unjig.mjs` converts them; `guide/everyday-acting.md` "Brace"). Gate: `node pipeline/h2/fight-tempo.mjs <ep dir> [--part N | --file <fragment>]` clean
(START/GAP/WAIT/SITDUCK/LATE). Brief template `episodes/H2-E029_assassin_zombie/h2/refight_brief.md`.
Fight rule (owner 2026-10-31): body blows only knock the dead down — `hit.getup` (driven back, sits down hard, eyes open, step `rise` climbs back up; never lies flat like a kill);
only head blows kill. Crowbar poses `bar_*`; fight demo generator `h2/_demo/fight_demo_gen.mjs` (`guide/fights-combat.md` "Knocked down").
Fights at the floor (owner 2026-11-07: the dead lying / crawling / coming up through the floor, blows aimed down for every weapon,
knife + pistol): `guide/ground-fights.md` — blows land ON the head, never stand on the body, a body on the floor is hit down and goes
flat, coming up is an `emerge` climb (never a pop-in); fight-gen beats `stab_down` / `chop_down` / `stomp` / `shoot_down`, dead `state`.
Same module (engine pass 2026-11-07 b): the hero knocked down and fighting from the floor (`knocked` → `stab_up` / `kick_off` → `roll` →
`getup`), grabbed from behind (`grabbed` → `elbow_back` / `headbutt_back` / `stab_back` / `duck_out`), the dead out of a hole in the wall /
a vent (`wall_out`, dead `state: "wall"`), a crowd swarming the hero (`behavior: "swarm"`, `shove`), crawling along the depth (motion 7).
The blow for the weapon in hand and the head's height (stairs, crouch, floor): strike `pose: "auto"` / fight-gen `hit` —
`guide/fight-matrix.md`; after any blow-pose / weapon / placement change run `node pipeline/h2/fight-matrix.mjs <stage dir>`.
**Fight variety (owner 2026-11-07, motion 8):** a fight never repeats one blow or one fall — the engine varies written blows by kind
at the same height (keeping their contact), the kill's fall follows the blow (crumple / knees / spin / thrown …), each wind-up and
follow-through its own length, some half steps back, about one kill in four set up by a body blow — `guide/fight-variety.md`. Gate:
`node pipeline/h2/fight-variety.mjs <ep dir> --part N` clean (REPEAT / TOP / RUN / FALLS); `vary: false` / `finisher: false` keep a
strike as written.
**Combat levels (owner 2026-11-08, motion 10):** every hero fights at its job's level — ELITE (soldier, assassin, bodyguard…: fierce
snap, ≤ 16 dead per shot with a hand weapon, kills ≥ 0.45 s apart, the whole kit), SKILLED (firefighter, police, hunter…: firm blows, 1 kill in 3 set up,
≤ 10 dead, ≥ 0.7 s, the job's tool, no combos / two weapons), ORDINARY (every civilian job: rough wide blows that carry the body on, 1
kill in 2 set up — half of them a MISS —, a back-off after each blow, ≤ 6 dead with a hand weapon met 1–2 at a time, ≥ 1.2 s, never surrounded, the early
rounds at a dead one miss). Script frontmatter `combat: { level, score, rubric, edge, weak, main_weapon, gun_level?, arc? }` (prompt for
the script agent: `docs/script-agent-combat-level-prompt.md`) → ingest → `h2-init` → `cast.json characters.<id>.combat`; `arc` days →
`h2-merge` writes `stage.combat`. Plan fights at the level's numbers (fight-gen reads the level and warns); gate
`node pipeline/h2/fight-level.mjs <ep dir> --part N` clean (COUNT / FAST / KIT / SURROUND) — `guide/fight-levels.md`.
**Dead per shot by WEAPON (owner 2026-11-09):** max dead and kill spacing = level × weapon tier (`pipeline/h2/combat-tiers.mjs`):
bare/improvised 12/7/4 · hand weapon 16/10/6 · pistol/bow 20/12/8 · long gun 30/20/12 · mounted MG no limit/no limit/40 (ELITE/SKILLED/
ORDINARY); gun kills follow faster (long gun 0.3/0.45/0.8 s). Table: `guide/fight-levels.md`; script agent: `docs/script-agent-combat-level-prompt.md`.
**Action detail (owner 2026-11-19, after H2-E038: "mass kills and fights too sparse"):** every [FIGHT] / mass kill meets `pipeline/h2/guide/action-detail.md`
(blocking map, every kill's contact on screen, nobody idle, natural heaps, mass kill = build-up / contact / peak / aftermath); choreography agents get
`pipeline/h2/FIGHT_BRIEF.md` + the episode's scene table; gate `node pipeline/h2/action-detail.mjs <ep dir> --part N | --file …` clean. Engine kit motion 18.
**Armed allies fight (owner 2026-11-21, every video):** a supporting character with a weapon (in hand, slung, on its loadout) who stays in a fight
scene joins it in every shot — blows, aimed rounds, reload, shove — never stands watching; only an ally who flees is exempt. Gate: action-detail code
ARMED (`nofight: "<reason>"` on the actor only for a real reason: wounded, driving, carrying a child).
- **Strict `nofight` discipline (owner 2026-11-21):** NEVER use `nofight` as a shortcut to pass `action-detail` `ARMED` — only for a literal physical inability (wounded, driving/piloting, carrying someone, unarmed, or an explicit script hold-fire stealth beat), never "surprised" or "watching".
- **Continuous fights, one agent per fight, local script trim (owner 2026-11-13), Act while narrating (owner 2026-11-27, H2-E040), Reactive zombies, Multi-voice dialogue, Briefing motion/cutaways & Lookahead pre-roll (owner 2026-11-28, H2-E040):** every `[FIGHT]` scene and mass kill gets its own dedicated choreography agent (`h2/parts/_fight_<ID>.json`, `h2/fights/<ID>_gen.mjs`, `<ID>.handoff.md`); actions run **simultaneously while narration speaks** ("vừa kể vừa thực hiện"), planners **look ahead 1–2 shots (`k+1`, `k+2`) to pre-roll heavy vehicles/machines (`POP_VEHICLE` in `carry.mjs`), arrivals, and prop prep** before their cue line, and **live zombies immediately react and charge on any sound or sight**; rapid multi-speaker dialogue uses **distinct character voices** (`direction.json` `voices`/`parts`) + synced speaker mouths/facing and **trims repetitive `"he/she/X said"` tags**; long talk-only stretches (≥ 15–20 s) MUST be broken up with **animated motion-graphic diagrams/callouts (`tactical_card`, charts, maps) or visual cutaways**; trim/merge verbose lines in local `source/script_final.md` (`% CUT`, Drive stays read-only) + re-voice affected lines so blows play relentless in real time (`run >= 220 px/s`, `walk >= 120 px/s`, `0` cut diffs).
- **Melee martial-arts mix & friendly fire (owner 2026-11-20/22):** melee fights mix free hand and feet (shoves, kicks, elbows, knees) with the weapon, and unarmed or close-in gun windows use martial arts / CQB (butt stroke, muzzle shove, point-blank shot, fire on the move); unarmed protected allies actively evade or fight back, never freeze; when allies fire near the hero, the hero visibly ducks/dives out of the line of fire; never mask a bite/kill behind an extra crossing the lens (cut right before contact; perspective screens use `quad4`); never stroll or stand in the open beside live dead (`threat-check.mjs` clean).
Every fight part: `node pipeline/h2/reach-check.mjs <ep dir> --file h2/parts/pNN.json` (owner 2026-10-31: no blow may land from out of
reach; attacker and target on the same ground line).

A new weapon / prop type that fights: `node pipeline/h2/weapon-check.mjs` (one list: rig `H2.WEAP_RE` + `pipeline/h2/weapon-kinds.mjs`). fight-tempo also flags STALL (3+ blows in a row on one dead one without the kill; 4+ at ORDINARY, whose GAP limit is + 0.6 s); allies' fire at the dead is not SITDUCK.
