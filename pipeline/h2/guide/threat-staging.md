# Threat staging — the hero and the dead in one frame (owner 2026-11-16, H2-E035)

Owner review of H2-E035: "walking among the herd makes no sense" (13:59 the chef stood in an open corridor a few metres from
the dead pouring out of a burst glass screen, the line said he hid behind a concrete wall; 16:29 the chef and Ivy strolled down
the street between three herds streaming into the tower — the line was "Behind you, half the district's dead stream into the
tower"), and "the scene stalls, the dead are too slow" (18:22 "sixty more POUR out of the side streets": a 10-s shamble, the hero
standing still for 2.4 s, then walking). Not the script: the staging. Gate: `node pipeline/h2/threat-check.mjs <ep dir> [--part N |
--file …]` must be clean on every part (planners and reviewers run it with validate).

## The rules

1. **Live dead near the hero = a fight, a flight or a hiding place — never a stroll.** Within ≈ 5 m of a live dead one the hero
   fights it, runs from it, or is hidden (a plate cut-out over him, a door / glass / wall between them). A herd within ≈ 20 m and
   the hero walking or standing in the open = wrong, unless he sneaks / crouches past dead who are not looking (stealth) or is
   hard at work (bracing a door, carrying someone, climbing away).
2. **The hiding place must be in the picture.** "Behind the wall / the counter / the van" = the plate has that wall (a cut-out in
   `fg/<plate>.json` or `shot.stage.fg` that covers him), or he goes out of sight through a door. A named spot on a flat wall is not
   cover. No such thing in the plate → another plate / angle that has it, a twin plate painted with it, or a door to exit by.
3. **Far dead stay far.** A line about the dead somewhere else ("far below", "behind you, … stream into the tower", "across the
   river", "from the top of the ramp you see …") is staged either WITHOUT the hero (the dead and the place, his POV) or with the hero
   small at a real distance with something between (a hill, a river, a wall, a roof edge) and his body reading it (he looks back,
   crouches, hurries Ivy on). Never the hero in the same street as the herd.
4. **The dead are fast when the line says so.** pour / surge / charge / rush / stream / flood / swarm / stampede / burst / pound /
   chase / lunge → gait `run` (or a `pour` / lunge), short `dur` (1.5–3 s to cross the frame), staggered starts, several lanes; a
   herd that has seen the hero runs at him. A shamble is for dead who have NOT noticed anyone (wandering, standing, drifting).
5. **The hero reacts at once.** The moment the dead notice him (a turn, a moan, glass bursting) he acts within ≈ 0.5 s: grabs the
   companion (`grip`), backs off, runs (`gait: "run"`, a limping partner hauled at `support_walk` / carried), slams a door. Never
   frozen > 1.2 s while they close in — the hesitation reads as padding, not tension.
6. **Escapes are continuous across cuts** (feedback "action continuity"): the run that starts in one shot is still running in the
   next, the dead the same distance behind or closer; the door / shutter comes down with the first of them hitting it.
   A SURVIVAL RULE card between the herd's appearance and the escape is a pause in the voice, not in the action — the shots on
   each side of it pick the run up mid-stride.

## The gate (what threat-check measures)

The engine runs in node; every 0.1 s it takes the hero and every live dead one on screen (upright, not killed, not hidden), and
turns screen positions into metres (a figure = 1.75 m tall; depth from its drawn height).

| Code | Fires when | Not counted |
|---|---|---|
| NEAR | a live dead one ≤ 5 m (`--near`) from the hero for ≥ 0.5 s | fight shots (the hero strikes / fires / is struck / swarmed), the hero moving AWAY ≥ 0.8 m/s, the hero covered by an opaque cut-out, the dead behind a cut-out / a painted door (`plates_meta.doors`, by the figure's layer `z`) / pressing on glass (crowd `bang`), the hero sneaking or crouched while the dead stand or pass by |
| HERD | ≥ 5 live dead ≤ 20 m (`--herd`) for ≥ 1 s, hero in the open | the same + the hero sneaking / crouched, or hard at work (push / brace / carry / drag / haul / climb / run poses or gaits) |
| FROZEN | ≥ 3 dead within 15 m getting nearer and the hero has no step running (go / pose / grip / strike …) for > 1.2 s | fight shots |
| SLOW | the clause says the dead move fast (rule 4 verbs, with the dead as the subject) and every dead move in the shot is a shamble / walk | — |

Other levels do not count: the dead on another `ground` that is not a stair / ramp (under the river wall, a pit), the hero on a
high ground (ladder / truss / roof / gallery / catwalk / crane …), or two figures of the same drawn size > 2.2 m apart up the screen
(a cut-away's other floor).

**When close is the point** — rule "in the dark, stand still; let them pass", hiding in plain sight, a door held shut against them
— set `stage.nearOk: "<why>"` on that shot: NEAR / HERD / FROZEN are skipped and `--verbose` lists the reason. Use it only when
the script asks for that closeness; never to silence a stroll.
