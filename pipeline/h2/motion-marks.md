# H2 motion and marks

Use seconds from the start of the shot for `at`. Coordinates range from 0 to 1. Set `sfx: false` to mute a cue.

| Field | Items |
|---|---|
| `motion` | `shake {at, dur, amp}` (slam, bolt, impact; sfx impact-low) · `rings {x, y, at, count, dur, r, repeat, color}` (sound waves from a source: a scream, a turbine, a radio) · `puffs {x, y, dx, dy, at, dur, rate, size}` (steam/smoke from a valve or exhaust; sfx pipe-spray) · `flicker {at, dur}` (lights stutter; sfx lamp-flicker) · `glow {x, y, r, color, at, dur, pulse}` (alarm lamp, torch) · `tint {color: red\|sepia\|night\|warm, at, pulse}` (alarm, memory, dusk) · `flash {at}` |
| `marks` | image: `box {x, y, w, h, color, label}` · `circle {x, y, r}` · `check` / `cross {x, y}` · `label {x, y, text, tx, ty}` (leader line) · `arrow {path: [[x,y],…]}` (where a crowd moves). screen: `tag {text, pos}` (place/object name) · `counter {icon, from, to, pos}` (threat count) · `popup {label, icon, value, from, segs: {on, was, total}}` (supply change over the picture) · `gauge {label, from, to}` (fuel-style E/F dial — only for fuel tanks) · `battery {label, count, from, to}` (battery outlines draining, % and FLAT) · `meter {label, from, to, threshold, jitter}` (audio level bar green→red + GATE OPEN lamp: anything measuring SOUND) · `chat {pos, live, viewers:{from,to}, messages:[{user,text,at,hi}]}` (live-stream chat panel) · `countdown {from, to, label}` |

**Timer scenes (owner 2026-10-19):** a countdown that spans several shots is ONE continuous clock, never a per-shot
`countdown` mark: `shots.json → timers: [{ id, label, keys: [{ line, at?, value (seconds left) }], hold?, on? }]` (build.mjs →
lib/motion.mjs `timerBar`, default since owner 2026-10-19: a SLIM progress bar near the bottom, fixed 5-minute milestones, fill
interpolated between the story's own anchors — "set for fifteen minutes", "at twelve minutes", "at fifteen" — with NO jumping
digits; red glow + "LAST MINUTE" under 60 s, "ON" at 0, hides under full-frame cards. `style: "clock"` = the big mm:ss card). Keep chat/panels off its
top-right corner. **Direction marks:** an `arrow` must match where the figures in the picture move; people fleeing away
read best drawn from BEHIND (no faces) — if a redraw cannot make the direction clear, drop the arrow.
