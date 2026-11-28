# Briefing motion graphics (OBJ `briefing`, 2026-11-28)

Owner rule (2026-11-28, H2-E040 18:20): a long stretch where people only talk — a plan, a briefing, an argument, radio talk — never
runs 30–60 s of faces. Break it with a motion graphic of WHAT they say, a cutaway to it, or real action while they talk. The gate is
`director-check.mjs` code **TALK**: ≥ 18 s of one scene on one plate with no fight, nobody moving, no visual aid and no cutaway plate.

`briefing` is the generic kit. E040's `tactical_card` keeps its E040 wording for that episode only — never use it in a new plan.
Every word and number comes from your JSON; nothing is written in the engine. Opt-in by type: no motion level, older shots unchanged.

## Common keys

```json
{ "type": "briefing", "mode": "bars", "title": "AMMO LEFT · BY POST", "at": 0.3, "until": 9.5,
  "x": 1072, "y": 70, "w": 640, "scale": 1.2, "accent": "#ffcf48", "anim": 2.4, "footer": "TWO POSTS RUN DRY BEFORE DAWN" }
```

- `at` / `until`: shot seconds; fades in 0.35 s (slides up), out 0.3 s before `until`. `anim`: the build time (bars grow, a line draws…).
- Position is on the SCREEN (1920 × 1080, `hud` by default: it does not move with the camera; `hud: false` puts it in the plate).
  Default: upper right, 40 px from the edge. `scale` 1.2 by default (drawn 640 wide → 768 px on screen); keep the hero and the
  action in the other half of the frame (frame the shot so the card covers sky / wall, never a face or a blow).
- `accent` / tones: `"bad"` (red), `"good"` (green), `"warn"` (amber), `"info"` (blue) or a `#hex`.
- Text: English, short (≤ 28 characters a line), the numbers the narration says. Put it up BEFORE the voice says the thing and
  keep it ≥ 3 s (text-fit standard: written before the voice ends).

## Modes

| mode | keys | what moves |
|---|---|---|
| `bars` | `bars: [{ label, value, color?, note? }]`, `max?`, `unit?`, `mark?: { value, label }` | bars grow one after another, the number counts up; `mark` = a red dashed limit (the breach line, the fuel a trip needs) |
| `trend` | `points: [v, …]` or `[[label, v], …]`, `labels?`, `unit?`, `limit?: { value, label }`, `from?`, `to?` | the line draws left → right with a dot at its head and the live value; past the limit it turns red |
| `compare` | `left` / `right`: `{ title, lines: [..], tone }`, `rightAt?` (0.6 s), `pick?: "left" \| "right"`, `pickAt?` | the left option comes in, then the right; the picked one glows, the other dims |
| `progress` | `headline`, `sub?`, `from?` (0.1), `value` (0..1), `ticks?`, `labels?: [start, end]` | a bar fills from → value (nights held, people out, fuel) |
| `radar` | `center`, `groups: [{ n, label, color?, dir: "in" \| "out" \| "orbit", at? }]` (≤ 4) | pulse rings from the centre; dots converge (a siren draws the dead in), leave, or circle; a legend per group |
| `route` | `nodes: [{ id, label, at: [u, v] }]` (0..1 in the map), `path: [id, …]`, `blocked?: [[a, b]]`, `hazards?: [{ at, label }]` | the route draws leg by leg with a marker at its head; a blocked leg turns red and is crossed out; hazards blink |
| `checklist` | `items: [{ text, state: "done" \| "fail" \| "todo", at? }]` | items come in one by one, then tick / cross / stay open |

## Use

- One card per idea; a 40 s briefing gets two or three cards over its shots (the plan → the risk → the choice), not one card for 40 s.
- Same scene, same plate: the card can run across shots of one take; write it on each shot with the same keys and an `at` < 0 on
  the later ones so it does not re-animate (or put it on the first shot only and cut to a cutaway after it).
- The people still act while it is up (a pointing hand, a look at the map, a nod) — the card is not a reason to freeze them.
- Demo: `episodes/H2-E039_arms-dealer_zombie/h2/_demo/briefing_demo.json` (one shot per mode).
