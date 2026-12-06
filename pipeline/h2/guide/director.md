# Direction gate (2026-11-22)

Owner 2026-11-22: the engine got feelings (`feel`), slow motion, `notice`, light on the figures and air (motion 28 / 29), but no part
file used them (E038: feel 0 · notice 0 · slowmo 0 · motes 0 over 410 shots). The tools only make the video more gripping when the
plan uses them where the narration asks. `node pipeline/h2/director-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json]` reads
each part against its clauses and prints, per beat, the shot · video time · clause and the fix. Exit 1 while any code is open.

| code | flags | fix |
|---|---|---|
| NOTICE | someone hears / sees / spots / turns to the threat ("you hear it", "behind you", "she sees it") with a dead one in the shot or named, no fight in the shot, no `notice` in the last 6 s | `{ t, notice: "<threat key>" \| [x, y] }` on the one who sees it — the head turns back, the startle, then `then` (fear); h2-merge adds the sting |
| FEEL | the clause says how someone ON STAGE feels — fear (afraid, shaking, panics …), grief (crying, grave, lost him …), relief (breathes out, made it …), tense (holds a breath, don't move, listens, creeps …), anger, shock (stares, stunned, realises …) — on a shot with no fight and no `feel` on anybody | `feel: "<name>"` on THAT person (the clause's first named person; "you" = the hero): actor field, or a step at the clause; change it when the feeling changes |
| SLOWMO | a part with no slow motion at all, on its biggest kill moment (≥ 3 kills in one shot) or the mass kill (frontmatter `mass_kill.day`) | `stage.slowmo: { at, dur: 0.6 }` at the peak contact — one or two per part, never on every kill |
| STILL | a shot ≥ 6 s with a still camera and nothing moving: no step that moves a body, no moving crowd, object or air | a slow drift (cam from → to, zoom + 4–8 %), small acting with a purpose, `motes`, or two shots |
| MOTES | a scene lit by fire or a night lamp (bonfire / fire / torch / `stage.lights`) with no air anywhere (a warm `glow` with r ≥ 30 has its own dust: not flagged) | `{ type: "motes", kind: "ash", area }` by a fire; `dust` / `moths` with `light` in a lamp |
| TALK | (owner 2026-11-28, E040 18:20) ≥ 18 s of one scene on one plate where people only talk: no fight, nobody walks or works, no visual aid (`briefing`, `tactical_card`, paper, screen, phone, sign, writing), no insert layout and no cutaway plate | OBJ `briefing` showing what they talk about (guide/briefing.md: bars / trend / compare / progress / radar / route / checklist), a cutaway to the thing on another plate, or real action while they talk |

| DARK | (2026-11-29) a scene whose lines say it is dark inside a place (stairs, a hold, a basement, a corridor … "in the dark"), the power is gone, or a torch / flashlight is on — and no shot of the scene has `stage.dark` (or a `plate_fade` lights-out) | `stage.dark { k, pools }` + the light that cuts it: a carried torch / headtorch, `light_beam`, lamps, fire — `guide/darkness.md` |
| LOOT | (2026-11-29) a scene whose lines take / pack / split / count things ("fill two bags", "split the tins", "loot", "rummage") and no `stash` in it | OBJ `stash` with the things + `rummage` / `unpack` / `count_items` — `guide/scavenge.md` |
| DAYS | (2026-11-29) a scene whose lines let days pass at one place ("For two days, …" opening the line, "days pass", "every night you …", "Day 12. 13.") and no `stage.timelapse` shot | one still time-lapse shot (`days`, `plates: { day, night }`, `tally`) + the cast's `routine` / `night` — `guide/timelapse.md` |
| TRAP | (2026-11-29) a scene whose lines set or spring a trap (a tripwire, cans on a wire, stakes, a pit, "lure the dead"; not a quoted line, not "trap" as a verb) and no `trap` (nor an older `tripwire` / `noise_trap`) | OBJ `trap` (wire / stakes / pit / lure) + `set_trap` — `guide/traps.md` |

The four kit codes are flagged once per scene, on the first shot whose line asks for the kit; one shot of the scene using the kit answers it.

Reading writing (engine pass G, 2026-11-30, no code here — text-fit SMALL / PUSH propose it): when the voice reads a page, a logbook, a label,
a gauge or a phone that is small in the plate, keep the camera on the scene (≤ ≈ ×2.5) and pop a `loupe` out of the thing
(`guide/writing-text.md` "Loupe") — a camera pushed ×6 onto a plate reads blocky, the bubble is redrawn sharp.

Not flagged: memory and recap shots, a person who is only talked about (absent from the stage), dialogue lines for NOTICE, a word
about animals ("frightened cattle").

A code that does not fit a beat (the clause is a flashback told in the present, the hero already knows the dead are there, the slow
motion would break a fast run): `dirOk: ["NOTICE"]` (or `true`) on the shot in the part file, with `dirWhy: "<reason>"`. The reviewer
(REVIEW_BRIEF check G) judges the startle, the feeling in the body and the slow-motion contact in the frames.

The gate reads the part files only (no engine run, < 1 s); `run.mjs h2-merge` prints its summary.

## DARK: a dark doorway with the power on (H2-E045 pass C, 2026-12-06)
"below, in the dark, something is eating" over an open door into an unlit stairwell is not the darkness kit: the DARK cue is skipped when the
shot opens a door object (hinge / slidedoor / rolldoor / door / hatch / trapdoor) and the words are the place-in-the-dark kind (never a torch,
the power out, pitch black), or when a scene shot says so: `stage.dark_ok: "<why>"` (e.g. "the stairwell behind the open ward door").
Other gate false flags fixed the same day: injury-check POP / ITEM / GONE skip `look: "memory"` shots (they neither check nor set the scene's
continuity); fight-read SKATE skips the re-anchored feet of a `rise` (lying → sitting keeps the hip); tired-check reads a composite pose
`{ base, arms, legs }` (`arms: "clutch_arm"` counts as clutching); reach-check measures a hand-0 blow with the prop2's own length.
