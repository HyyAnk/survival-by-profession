# Time-lapse — days pass in one shot (2026-11-28, no motion level)

"Day 12, 13, 14…": one locked-off shot where the light runs through the day again and again, a patch of sun slides over the floor, a
chalk tally on the wall gains a mark every dawn, and the cast run the same chores each day in fast motion and sleep each night. Engine
`channel/h2/src/stage/99zf_timelapse.js`. Opt-in: `stage.timelapse`; a shot without it draws exactly as before.

```json
"timelapse": { "days": [12, 15], "start": "dawn", "plates": { "day": "kitchen_day", "night": "kitchen_night" },
  "sun": { "poly": [[660, 880], [960, 880], [1020, 960], [600, 960]], "shift": [520, 0] },
  "tally": { "x": 1235, "y": 400, "h": 40, "start": 11 } }
```

| key | meaning |
|---|---|
| `days` | `[from, to]` (the days the shot covers, both counted) or a count (3) |
| `start` | where the clock is at t = 0: `dawn` (default) · `day` · `dusk` · `night` |
| `plates` | `{ day, night, dusk?, dawn? }` — light variants of the shot's plate: the SAME camera (a `base` variant in plates.json, `h2-plates`). They cross-fade (night at the bottom, the day over it; dusk / dawn when given). The occluder cut-outs fade with them |
| (no plates) | a colour cycle over the one plate: blue night, orange dusk / dawn |
| `dusk` | how orange the sunset / sunrise gets (0.3) |
| `sun` | `{ poly, shift: [dx, dy], color?, k? (0.35), soft? }` — a patch of sunlight from a window (its outline at mid-morning): it slides by `shift` over the day, brightest at noon, gone at night |
| `tally` | `{ x, y (top of the first mark), h? (px, 36), gap? (px, 11), start? (marks already there), color? }` — chalk marks in fives (four strokes, the fifth across); each dawn inside the shot draws one more |

Actors in the shot take two keys:
- `routine: [{ spot | to: [x, y], pose?, cycle?: { name, rate? }, prop?, face?, expr? }, …]` — the day's chores in order, the same every day,
  spread from full light to dusk; a quick walk between them (`fast`, 0.3 s).
- `night: { spot | to, pose? ("lie_side"), face? }` — where the figure sleeps; up again at first light.

## Planning

- **One shot per stretch of days** (≈ 2–3 s a day; under 1.2 s a day reads as flicker — validate warns). The line says the days pass
  ("Day twelve. Thirteen. Fourteen.") — the tally and the light carry it, the narration does not need to explain.
- **Still camera** (a locked-off time-lapse): `cam.from` = `cam.to`. carry.mjs cuts into and out of a time-lapse shot (time jumps), and
  fuse-takes never fuses it.
- **Variants must match**: the day and night plates are the same room — a door open in one and shut in the other pops every day. Paint them
  as `base` variants (same camera, other light) and look at both before choosing them.
- **Chores tell the job**: 2–4 routine stops (reinforce the door, cook, keep watch, write in the log), poses from the catalog; a prop per
  stop (`prop`) reads better than a pose alone. The figure sleeps at the same spot every night.
- The tally sits on a plain patch of wall, near the action, never over a window or a door.
- Music, not foley, under a time-lapse (a `music_cues` entry); the step foley still plays.

Demo: `episodes/H2-E030_unemployed_zombie/h2/_demo/timelapse_demo.json` (`tl_kitchen_days`: days 12–15 in 9 s, kitchen day / night).
