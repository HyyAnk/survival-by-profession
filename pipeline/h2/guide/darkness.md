# Darkness + light beams (2026-11-28, no motion level)

A dark place where only what a light falls on can be seen: the torch sweeps a basement and finds the dead one standing still, a
ceiling tube stutters on, a muzzle flash shows the corridor for one frame. Engine `channel/h2/src/stage/99zd_dark.js`; gate
`pipeline/h2/dark-check.mjs` (run by h2-merge). Opt-in per shot through `stage.dark`: a shot without it draws exactly as before.

How it works: a darkness layer is drawn over the whole stage (plate, figures, objects), and every light cuts a soft hole in it.
Figures outside every light are dark silhouettes (`k` 0.9 leaves a trace of them); inside a beam they are fully drawn, and the
motion-29 rim light lights their side facing the beam.

## `stage.dark`

```json
"dark": { "k": 0.9, "pools": [{ "x": 900, "y": 300, "r": 8, "stutter": { "at": 1.0, "dur": 1.6 } }] }
```

| key | meaning |
|---|---|
| `k` | how dark outside every light, 0–1 (0.9; 1 = black). `dark: true` = 0.9, `dark: 0.8` = k 0.8 |
| `keys` | `[[t, k]]` the darkness over time (× k): the power cut (`[[0, 0.3], [2, 1]]`), dawn |
| `color` | the dark's colour (`#02050b`) |
| `plate` | a painted dark twin (a `base` variant of the plate) shown outside the lights instead of the flat colour |
| `region` | `[[x, y], …]` dark only inside this outline (the cellar seen through a door from a lit room) |
| `auto` | `true`: every light the motion-29 pass knows opens a pool — `glow`, `bonfire`, fire, `explosion`, the muzzle flash of `gunfire` (+ a short burst down the line of fire that shows the target), burning actors, a `fire_torch` in hand, the generator, bin-fire and torch-flash objects, `stage.lights` |
| `pool` | a found light's hole = its reach × pool (0.7) |
| `pools` | lamps: `[{ x, y \| follow, from?, r? (m, 2.5), k?, color?, on?, at?, until?, keys?, flicker?, stutter?, fail?, hang?, floor?, spread? }]` |
| `beams` | `true`: every carrier lights its torch (below); `false` = none |
| `haze` | the beam seen in the air (0.16) |
| `soft` | the edge of every light, px (12) |
| `above` | `["<object id>"]` kept OVER the darkness (a screen, a sign that glows). Screen-fixed (`hud`) objects, `phone_ui`, `tablet_ui`, `screen`, `briefing`, `tactical_card` and the torch-flash signal are kept over it already |
| `hero` | `"ok"`: the hero may stay unlit (a reveal shot) — silences dark-check HERO |

**A lamp written well above the walk area** (a ceiling tube, a hanging bulb — or `hang: true`) throws its light DOWN: a soft cone from
the fixture to the floor (`floor` = y of the floor, default the middle of `plates_meta.walk`; `spread` deg, 90) and a pool on the floor.
A lamp at the walk level is a round pool of `r` metres.

**Switching**: `stutter: t | { at, dur (1.2) }` = a tube blinking on (random blinks, more and more often, then on); `fail: t | { at, dur (1) }`
= a bulb / battery dying (blinks, then off); `flicker: true` = a live flame / a bad contact; `keys: [[t, k]]` = a dimmer; `on: [[t0, t1]]`.

## Carriers (automatic)

In a dark shot every actor who carries a light gets a beam by itself:
- prop `torch` (the big flashlight) in either hand at any step → a beam from the lens along the forearm (8 m, 26°);
- prop `phone` with `torch: true` → a wide short beam (4 m, 40°);
- headwear `headtorch` → a beam from the forehead where the head faces (7 m, 22°); seen from the front / back = a round splash.

The carrier is lit too (a small spill pool round the lens). Actor `beam: false` = its torch stays off; `beam: { … }` = that torch's keys
(the beam keys below), e.g. `"beam": { "aim": [[0, [700, 930]], [3.2, [1450, 860]]], "fail": { "at": 5, "dur": 1.2 } }`.

## OBJ `light_beam`

```json
{ "type": "light_beam", "follow": "y", "from": "hand", "aim": [[0, [700, 930]], [2.0, [900, 930]], [3.2, [1450, 860]]] }
```

`follow` + `from` (`hand` | `hand0` | `head`), or a fixed `x, y` + `dir` (deg, 0 = +x: a car's headlight, a searchlight on a wall);
`aim: [x, y] | [[t, [x, y]], …]` the beam turns to it — **the carrier's arm points the torch there** (side view; `arm: false` keeps the
written pose); `angle` (deg, full width, 26), `m` (length in metres, 8) or `len` (px), `k`, `color` (`#fff2d2`), `flicker`, `keys`,
`stutter`, `fail`, `clip: [[x, y], …]` (the beam stops at a wall: only inside this outline), `at`, `until`, `on`.

The old drawn-cone object `beam` (10_crowds_objects.js) still draws as before outside dark shots; inside a dark shot it becomes a real
`light_beam` (same follow / aim / len / spread) and its flat cone is switched off.

## Planning a dark scene

- **The reveal**: the dead one stands still in the dark (`z_stand`), the beam's `aim` keys sweep across the room and reach it, the
  hero's `notice` / shock on that beat, the dead one charges right after (zombies react at once: owner 2026-11-28). The sweep is
  the suspense — 1.5–3 s, never a snap.
- **Every contact must be seen** (owner rule): a blow, a bite, a kill lands inside a beam, a pool, or on a muzzle flash (dark-check UNSEEN).
- **The hero's face**: keep the hero in a spill / pool / lamp for most of the shot (dark-check HERO), except a short reveal.
- **Power on / off**: the generator's lever (`switch`) at t → the room's `pools` with `stutter: { at: t + 0.3 }` (on) or `fail: t + 0.2`
  (off), and `dark.keys` if the whole room changes. `plate_fade` to a lights-off twin plate still works for a lit plate going dark; use
  `dark` when the dark itself is the scene.
- **Stealth**: a dark shot is dark for the dead too (`stage.stealth.dark` defaults to 0.7 × `dark.k`): they see less far.
- Parallax still runs; the darkness follows the plate's own coordinates (a small slide at the far edges of a deep plate is invisible
  under the soft light edge).
- Calm camera: a still wide frame lets the beam do the moving.

## Gate

`node pipeline/h2/dark-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--verbose]` (h2-merge runs it, list in `h2/dark_check.json`):
NOLIGHT (nothing lights the shot), UNSEEN (a blow in the dark), HERO (the hero unlit > 70 % of the shot), PLATE (missing twin plate),
WARN (the engine's own). Validate prints `dark:` warnings from the mount.

Demo: `episodes/H2-E030_unemployed_zombie/h2/_demo/dark_demo.json` (plate `basement_dark`: `dark_sweep` torch reveal, `dark_tube` a
ceiling tube stuttering on, `dark_headtorch`, `dark_muzzle` rounds lighting the corridor).

## Torch beam from the hand, the blast code on a glow (engine passes 2026-10-21/22)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2 (2026-10-21):**
- **Torch beam from the hand**: `beam { follow, from?: "hand"|"head", hand?, aim?: [x, y] | angle?, len?, spread? }` — comes
  from the hand when the actor holds a `torch` (from the head for a head torch); `aim` points it at a stage point.

**Engine pass (H2-E008, 2026-10-22):**
- **The blast code on any light**: `glow` objects take `code: true | rate` → the glow follows the three-short-one-long pattern
  from its `at` (a phone flashed back from the roof, the truck's lights when the truck itself is off screen).
