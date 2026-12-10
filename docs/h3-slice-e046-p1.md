# H3 vertical slice — E046 Part 1, scenes 1–2 (2026-12-10)

Goal: rebuild 0:00–2:53 of an H2 episode that is already voiced and rendered (H2-E046 riot police) in the H3 three.js
engine, DATA ONLY (no engine edits), to find what H3 still lacks before a real episode. Owner picked the scope (scenes 1–2).

## What was built

| Folder | Place | Video time | Built by |
|---|---|---|---|
| `episodes/H3-SLICE-E046_sc1` | custody suite (+ cell corridor) | 0:00–1:38.5 | 0–72.25 s = the 2026-12-08 test (old `eval*` actions) + 26 s new |
| `episodes/H3-SLICE-E046_sc2` | gym-doors corridor + gym | 1:38.5–2:43.8 | new, 28 actors on the motion core, 13 shots |
| `episodes/H3-SLICE-E046_sc2b` | locker room | 2:43.8–2:52.8 | new, 2 shots |
| `episodes/H3-SLICE-E046_p1/H3-SLICE-E046_p1_sc1-2.mp4` | the three renders joined (ffmpeg concat, −14 LUFS) | 2:52.9 | — |

Audio: the real narration cut per folder from `H2-E046…/voice/narration.wav`; SFX = the H2 segment-1 premix stem cut to the
same windows (0–72.25 s keeps the hand-made fx of the 12-08 test). The sc2 stage was written by a generator script
(scratchpad `gen_sc2.mjs`, not kept in the repo — episode folders hold data only).

## Numbers

| | sc1 (+26 s) + sc2b (9 s) | sc2 (65 s) | total |
|---|---|---|---|
| Authoring tokens (agents) | 214 k | 300 k | **≈ 514 k for ≈ 100 s of new footage ≈ 5 k tokens / s** |
| Agent wall time | 13 min | 33 min | |
| Validate/build rounds | 6 + 1 | ≈ 7 (+ 3 snapshot rounds) | |
| Build | ≈ 20 s | 73 s (28 motion tracks) | |
| Render (4 workers, GPU) | 316 s for 98.5 s · 38 s for 9 s | 287 s for 65 s | ≈ 3.7× as three renders; **2.1× as one multi-place render** → a 45-min episode ≈ 1.6 h |

At this authoring rate a 45-minute episode would cost ≈ 14 M tokens by hand: H3 needs a planner / generator layer
before a full episode.

## Gaps found (with local time in the folder)

**Assembly / pipeline**
1. ~~One `world.json` per folder: a 3-place stretch = 3 folders, 3 builds, 3 renders, ffmpeg join; the join drifted 0.1 s (frame
   rounding of sc1) and loudness was normalised twice.~~ **DONE 2026-12-10**: `pipeline/h3/episode.mjs` + `h3_episode.json`
   (docs/h3-architecture.md "Multi-place episodes"). The slice as one composition: build 77 s, render **362 s for 172.8 s (2.1×,
   vs 641 s / 3.7× as three renders)**, no drift (172.80 s), −14.2 LUFS, one narration track; frames away from the joins match the
   old renders (PSNR 41–46 dB). Output `episodes/H3-SLICE-E046_p1/renders/H3-SLICE-E046_p1_multi.mp4`.
2. The 12-08 test no longer validated (`CAM_IN_WALL`, sc1 shot 2): stages are not re-checked when a gate is added. Fixed with `cut.hide`.
3. No foley: reused the H2 premix (works only for H2 rebuilds; event timing approximate). F9 still open.

**Acting moves / props that do not exist (approximated)**
4. Reload + magazine prop + locked slide (sc1 79.45, sc2 44.1) — pistol lowered, hand to chest.
5. Shield block / shield push / shield vs door collision (sc2 15.3–36.3); two-hand aim lifts the shield in front of the face.
6. Shoulder charge (sc2 19.7) — jog + hands on the back.
7. Baton (sc2 42.0) — black pipe + bat swing.
8. Sit / kneel while keeping shield + pistol (sc1, by the constable).
9. Hand tremble, magazine in the hand (sc2b) — arm sped up 6×, a phone back as the magazine.
10. Pick up / hand over / put a prop (sc2 54–62): the custody sergeant = 3 swapped figures, the chain pops from hand to handles;
    no "wrap the chain" move; no holster.
11. Zip-ties / bound hands (sc2 5.4).
12. Stairs are not ground: feet slide ≈ 200 mm per frame (sc2 54.3).

**Engine systems**
13. ~~Crowd: 20 full figures stand in for sixty (sc2).~~ **DONE 2026-12-10**: `channel/h3/engine/crowd-sim.js` + `crowd.js` (`scene.crowds[]`, opt-in: deterministic 10 Hz bake, anti-overlap + tangential slip, LOD0 pooled `rig3` + LOD1 11-draw-call `InstancedMesh` with per-instance charring shader, door pressure/burst, `fireAreas` flee + mass burn with 0 bone anchors; test `episodes/_h3_crowd_test/`).
14. Doors: `gym_double_doors` cannot hold a gap and has a dark box behind; door glass is painted (no see-through window);
    no crowd → door push link; no bolt-break effect (sc2 5.4–13.6).
15. Old `eval*` look-at can only target an actor, not a point; moving an actor to the motion core pops its turn at the switch (sc1 72.25, 89.5).
16. The overlap separator ignores hidden figures; `motion-check` still counts swapped copies as overlaps.

**Dialogue / story layer**
17. ~~No lip-sync: mouths faked by flipping the face every 0.1 s (brows jump). Speakers end up tiny or cut by the frame edge.~~
    **Done 2026-12-10** (docs/h3-architecture.md "Dialogue"): `scene.speech` + `engine/speech.js` (mouth layer from the voice,
    turn to the listener), `pipeline/h3/speech.mjs`, cam-gate `SPEAKER_CUT / SMALL / BACK / HIDDEN`; sc1 + sc2 carry speech now.
    Still open in the slice's own shots: Pruitt is filmed side-on behind the desk (72.25–77.65) and Rhona's "Push!" from behind
    (sc2 23.72) — SPEAKER_BACK advice; the constable's head is tipped back before he speaks (his clip, not the pass).
18. No memory look (sc1 81.3) — a calm wide of the present instead.
19. Small props, helmets and hair hide the eyes: faces carry little emotion in wides. **Open**: the riot visor hides the hero's
    mouth too (sc1 78.5) — needs a face that shows under / through the visor, and an eyes-hidden check.

## How the picture reads (h2-look on the joined video)

A viewer follows "the dead wake in a police station, the officer shoots them, they hold the gym doors", but about a third of
the beats need the narration. Worst moments:
1. **2:38.5–2:42.5** — the chain never reads on the handles and the doors stay open with the dead in the gap (the scene's payoff).
2. **2:06–2:08.4** — a long black rod (Kit's barrel, Kit off-frame) seems to come out of Rhona's head.
3. **1:12–1:29** — ≈ 17 s of near-static tiny wides: the sergeant's shout, the reload and the gym boom are invisible.
Also: 0:54.5 and 1:31 heads cut by the frame edge; 0:11.3 no rain / van dock; 1:03.5 a dark radial smear on the shield window
that could read as blood; 1:49.5 the doors do not visibly bow; 2:46 a second helmet on the bench while You still wears one.

## Suggested order (from these findings)

1. **Multi-place assembly** (gap 1) — small, unblocks every longer test.
2. **Police / fight acting kit** in one engine pass: reload + magazine, prop pick-up / hand-over / put, stairs as ground,
   sit / kneel armed, shield block + push, baton (gaps 4–12) — they recur in most stories.
3. ~~**Dialogue**: mouth from the voice timeline + a framing gate (speaker big enough, face in frame, not cut by the edge) (gaps 17, 19).~~
   Done 2026-12-10 (gap 17; gap 19's visor / eyes half still open).
4. **Crowd + doors** (gaps 13–14).
5. **Planner / generator layer** before any full episode (≈ 5 k tokens per second of footage by hand).
6. Foley port (F9) for new (non-rebuild) episodes; memory look.
