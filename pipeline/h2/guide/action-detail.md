# Action detail — fights and mass kills (owner standard 2026-11-19)

Owner after H2-E038: "Các cảnh mass kill và chiến đấu nên được làm chi tiết hơn để chính xác hơn, hiện tại tôi thấy đang làm khá sơ sài."
What was sparse in E038 (renders/H2-E038_final.mp4): the stampede cut from the dead running (15:35) to rows of identical flat bodies
(15:49) — the hits were never seen; the grain store sink was a few holes and a uniform crowd (22:36–23:03); the fog-jetty fight held
figures still and fogged one shot out (20:10). This module is the bar every [FIGHT] and every mass kill must meet from now on.
Gate: `node pipeline/h2/action-detail.mjs <ep dir> --part N | --file h2/parts/_fight_<ID>.json` — clean, or each kept line explained.
Engine kit: motion 18 (h2-init writes it) — "Motion 18 A" (trample contact, herd gallop, body heaps: animals-farm-site.md,
ground-fights.md) and "Motion 18 B" (crowd reactions, sink / swallow, crowd clumping: set-pieces.md, fights-combat.md).
Fight / mass-kill choreography agents get `pipeline/h2/FIGHT_BRIEF.md` + the episode's table of scenes.

## 1. Every action scene is choreographed, not illustrated
- **Blocking map first** (in the handoff): where every attacker starts, its path, where it is hit, where its body ends; the hero's
  spots and moves; allies; cover; the exits. Bodies stay where they fell in every later shot; positions carry across cuts.
- **The line's words are the minimum, not the plan.** Narration says "they came over the fence and the herd went through them":
  the picture shows the fence giving, the first ones over, the herd's front, five or six readable hits, the wave sweeping, the heaps.
- **Continuous action** (owner 2026-11-11): one action runs across several angles, cut on movement; never a
  30-s held frame paced by the voice — trim / re-voice the local script if narration paces a fight (owner 2026-11-13).

## 2. Mass kills: four phases (gate PHASES)
| phase | shots | what must read |
|---|---|---|
| **build-up** | ≥ 2 | the threat coming (the herd / the drain / the fire / the train) AND the dead in its path, the hero placed doing his JOB action (ringing, pumping, steering, opening the valve); the dead react (motion 18 B `react`) — heads turn, some freeze, some scramble |
| **contact** | ≥ 3 | the first hits CLOSE ENOUGH to read one by one (victims ≥ 8 % of the frame height; a medium / full shot is allowed here — these are the "marked key beats" of §3 rule 9), then a wide where the wave sweeps on; each hit = a specific cause on a specific body (trample hit, swallowed, caught by the flame front) |
| **peak** | ≥ 1 | the most kills per second, wide, in layers (near victims, the sweeping front, the far crowd still coming / fleeing), the hero inside the frame still doing his action |
| **aftermath** | ≥ 1 | natural heaps (motion 18 A heaps: piled, tangled, varied — never a grid), dust / smoke / grain settling, a straggler finished or crawling, the hero's breath and the allies' reaction |

Numbers: ≥ 70 % of the scene's kills have their contact moment on screen (gate OFFSCREEN); no single death style > 40 % (SAMEDEATH);
the hero readable (≥ 4 % of the frame height) in at least one contact shot (HERO). The owner LIKES wides — keep them; the contact
beats are where the medium shots go.

## 3. Fights: density, contact, reaction
- **Density by level** (gate DENSITY; `docs/fight-rules.md` "Combat levels"): an action beat (blow, round, kill, dodge, roll, grab, a step under
  threat) at least every 0.6 s ELITE · 0.8 s SKILLED · 1.1 s ORDINARY; never a gap > 1.5 s inside a fight shot.
  **Stealth is exempt (E041 gate pass, 2026-12-02):** a low run that is ≥ 40 % stealth draws no DENSITY — the stealth kit's stage
  markers (`stage.stealth` / `aware` / `noises` / `pov_mask`, an actor's / crowd's `aware`: the whole shot), a stealth-kit step
  (`sneak_to`, `hide { spot }`, `peek`, `play_dead`, `hold_breath`, `near_miss` …, ≈ its `dur`), or a living figure's `go` at gait
  `sneak` / `creep` / `st_creep` / `st_lowrun` over the run (not `crawl`: a hurt crawl is no stealth). The scene rate leaves out shots that are ≥ 50 %
  stealth. A sneak past the dead with no such gait / marker still trips it — mark it (`stage.stealth`, guide/stealth.md).
- **Every kill shows its contact** (OFFSCREEN): the blow / round / burst lands on screen on a readable body — not a cut from the
  approach to the corpse. A kill in a far wide needs a nearer shot of it or of the one just before it.
  **Bodies stay where they fell (E041 gate pass):** the cross-cut count ("opens on N bodies … the scene drew only K kills") also
  remembers each PLACE — a plate and its `base` chain in `h2/plates.json` (same camera, another light / state): bodies an earlier
  scene left there (a mass kill's heap, a later scene back at the wreck) are no new off-screen kills when the story comes back.
- **Nobody idle** (IDLE): a figure under threat never holds still > 0.8 s — the dead lunge, stumble, climb, reach; the hero
  dodges, resets, scans, reloads; allies work (pole, gun, a door). `bang` at a door is the one deliberate static.
- **Armed allies fight** (ARMED, owner 2026-11-21): every supporting character who carries a weapon — in hand, slung or on its
  loadout — and stays in a fight scene FIGHTS: blows at its combat level, aimed gunfire at a visible dead one (`gunfire.target`),
  a reload / dry click, a butt stroke or a shove when empty; the only exception is an ally who FLEES (runs off, leaves the frame).
  Never an armed ally standing guard, watching, or holding an aim with no round. An unarmed ally may hide / carry / open doors.
  Skip it only with `nofight: "<reason>"` on the actor (wounded, driving, carrying a child …) — a real reason, said in the report.
  A motion-22 `muzzle_shove` step counts as a blow (2026-11-23, H2-E018 v13), like strikes, combos and the motion-26 steps.
- **Reactions on both sides**: hit reactions vary (fight-variety), the next dead one is already coming, allies flinch and shout.
- **Fog, smoke, night, dark plates** (FOG): the fighters must read — thin the fog / smoke over them (`smokeClear`, fog density by
  region) or move the fight; never a fight shot where the figures vanish.

## 4. Checklist for the choreography agent (also the reviewer's check E)
1. Blocking map written; % CAST counts exact; every attacker accounted for (alive, fled, dead + where it lies).
2. Gates clean: validate · fight-tempo · fight-variety · fight-level · reach-check · threat-check · **action-detail**.
3. Contact sheet looked at: every kill readable, no idle figure, no grid of bodies, the hero readable at the key beats.
4. Handoff = end state for the next scene (bodies, positions, props, fire, doors, animals).
