# Special episodes (H2-SP##) — format support

First: H2-SP01 "Machine from the Future" (Drive README 2026-11-19, locked 2026-11-19). A one-off "boss" episode outside the
production system; its rules apply to that file only. Every other episode keeps the normal one-video format.

## What the pipeline does with `special: true` (parser pass 2026-11-19)

- **Id**: `H2-SP01` (ingest accepts `H2-SP\d{2,3}` only when the frontmatter says `special: true`); folder
  `episodes/H2-SP01_machine_zombie/`; `run.mjs <step> H2-SP01` works like any id.
- **Parts**: as many as the frontmatter `parts` list (SP01: 12). Rules 1–N, rule N in Part N. Day 30 cliff = end of the last
  part whose `act` is Trapped (SP01: Part 6). `days` is whatever span the script names ("1-60"). Scorecard = segment N+1 (13),
  coda N+2. Chapters / Shorts already follow the part count.
- **New bars + tags** (`pipeline/lib/script.mjs`):
  - `> MEMORY · DAY 0 · HH:MM · PLACE` + `[MEMORY]` lines → bar `memory: true`, `memory_day`; no `day`, no day card, does not move
    the day count. A bar with `TIME UNKNOWN` gets `hide: true`: no Situation Bar on screen (the opening flash).
  - `> PROLOGUE · 2051 · PLACE` + `[PROLOGUE]` lines → bar `prologue: true`; no day, no day card.
  - Both are read aloud (tags stripped). The flags ride into `timeline.json` (tts.py) and `shots.json → scenes[k].flashback`
    ("memory" | "prologue") + `bar_hidden` (plan.mjs). `build.mjs` skips the Situation Bar of a hidden bar.
  - After them, the first `> DAY 1` bar still gets its day card (it is the first real day).
- **@ STATUS**: labels must come from `status_fields` (SP01: Power, Skin, Ammo, Food (Sara), Water (Sara)); a field may be
  missing on early cards; Food and Water always there. The status card draws every row (the 5-row design is still to be
  chosen by the owner from mockups).
- **mass_kill**: a list; `type` zombie | drone | robot.
- **No `scores`** → `episode.json → roles.text_scorecard`: the scorecard shows the SCORECARD lines typed onto the panel as they
  are read — no axes, no stamp (`overlays.scorecard({ rows: [], stamp: null, lines })`).
- **Combat level**: `"SPECIAL (beyond ELITE)"` → `SPECIAL` (ingest, h2-init; `caps` carried into cast.json combat). The
  engine's SPECIAL numbers (combat-tiers, fight-level, fight-gen) come with the SP01 engine pass.

## SP01 owner decisions (2026-11-19)

- Fight narration: trim the LOCAL copy (`source/script_final.md`) to 1–2 short lines per fight before the voice; Drive untouched.
- Machine HUD: sparse, only on lines that name a number / warning / log, plus a boot overlay in the Prologue.
- GP-Altron, the drone "mother" voice and the Fort Ashby radio: a separate TTS voice (test clips for the owner first).
- STATUS card: owner picked mockup B (2026-11-19): left = the UNIT NINE diagnostic drawing (bare shell white, the dead arm grey, from the card's Skin), right = Power (bar, leaking), Ammo, Food (Sara), Water (Sara).
- GP-Altron voice: owner picked A = Kokoro bf_isabella as the Chatterbox reference + fx "ai" (2026-11-19). Drone "mother" = af_bella + fx speaker, Fort Ashby radio = am_onyx + fx radio (test defaults, not yet confirmed).
- Detailed engine + scenes for this episode (owner: "phần đặc biệt cần làm chi tiết engine và các cảnh").

## SP01 build progress

- 2026-11-19 step A: parser + ingest. Step B1: the 18 [FIGHT] passages trimmed in the local copy (130 → 84 lines, ≈ 8,960 words;
  Drive original `source/script_drive_original.md`, the edit list `source/fightcut.json`); `h2-init` done.
- 2026-11-19 engine pass A (rig.js "H2-SP01 engine pass A"): body `machine_shell`, `machine_face`, `limp_arm`, prop `laser_blade`
  (fight-matrix family sword, one-handed), level SPECIAL (combat-tiers, stage LEVELS, fight-gen / fight-level / fight-tempo). Docs:
  guide/cast-items.md "H2-SP01 machine items", guide/fight-levels.md. Demo + contact sheets in `episodes/H2-SP01_machine_zombie/h2/_demo/`.
  Regress: e029_pre, m2_e029, m3–m11, m14, m15, e036_B, e038_B all identical.
- 2026-11-19 engine pass B (rig.js + stage.js "H2-SP01 engine pass B"): the white security robots — BODY `security_robot` (eye strip on /
  alert / off / flicker / scan, head `turn`, burnt / pocks / torn / missing), poses `robot_*`, gaits `robot_walk` / `march` / `robot_run` / `low_run`,
  strike `cut` (waist / head / chest / eye / arm, kills read from the blade or the bullet), falls `robot_stiff` / `robot_slump` / `robot_legs`,
  the robot's own blows (`robot_swing`, `miss: true`) and grips, objects `robot_fx`, `robot_bay`, `robot_wreck` / `robot_wrecks`; reach-check measures a
  blade through a robot. Docs: guide/robots.md "H2-SP01 security robots". Demo + sheets `h2/_demo/sp01_B_*`.
- 2026-11-19 engine pass C (stage.js + rig.js "H2-SP01 engine pass C"): the white drones — `drone { model: "sp01" }` (white saucer, four
  ducted rotors, the pale-blue light ring turning, sweep cone + hold, wander "like gulls", speaker + talk, armed: a black gun under the
  belly aiming and firing AT targets — over a living head / `hit` / `disarm` / glass points —, shot down spinning + smoking to a wreck, cut in
  two by the blade, burning + tumble, wrecks, tiny belly text), objects `drone_belly` (the legible UNIT 0114 insert), `drone_swarm` (n members
  following a leader path / a decoy, rise over the hills, pour `into` an opening, haze), `drone_wrecks` (the ~60 scattered, burnt / burning /
  smoking); hero gunfire / blade strikes at a drone id (strike `pose: "auto"` → new poses `sword_cut_over` / `sword_cut_rise`); the strike
  `cleave` (one stroke, 2–3 dead, each its own fall; robots cut) + gates (fight-level COUNT / FAST, fight-tempo kill time + drone fire for
  SITDUCK, reach-check per victim with the whole blade + blade vs drone, validate) + fight-gen beat `cleave`. Docs: guide/robots.md "H2-SP01
  drones and the swarm", guide/fights-combat.md "Cleave", guide/fight-levels.md. Demo + sheets `h2/_demo/sp01_C_*`. Regress: e029_pre,
  m2_e029, m3–m11, m14, m15, e036_B, e038_B all identical.
- 2026-11-19 engine pass D (stage.js "H2-SP01 engine pass D", one hook in `renderShot`; lightcheck skips the glitch looks): looks
  `glitch` (the opening flash: tear bands, RGB split, frozen frames / stutter on the stage clock, `glitch.lost` = static → line → dot →
  black), `memory_glitch` (the machine's cold memories, not sepia), `prologue` (colder, darker, dust / ash motes), `grey` (power-save
  vision, drain + blink), `stage.fadeBlack` keys; heat sight reads robots / Nine's shell / sp01 drones / wrecks as cold machines
  (`thermal: "machine"`); GP-Altron's white ring = app `altron` on `screen` / `tablet_ui` (power, white / dark field, typed text, talk pulse,
  spin, crack → dark, phases) + object `altron_kiosk` (pay / atm / post / doorbell); the Day-30 archive = `cams` + `archive` (▶ PLAYBACK,
  DAY + clock, `rate` races the timestamp, timeline bar; staging recipe in the guide); object `time_ring` (front / three / side / yaw / pov,
  table, hum, `blaze` → pure white). Docs: guide/set-pieces.md "H2-SP01 looks, screens and the time ring (engine pass D)". Demo + sheets
  `h2/_demo/sp01_D_*`. Regress: e029_pre, m2_e029, m3–m11, m14, m15, e036_B, e038_B all identical.
- 2026-11-19 engine pass E (stage.js + rig.js "H2-SP01 engine pass E"): the set pieces on the REAL SP01 plates — objects `phone_ring` (floor
  phones / façade windows / street-by-street wave), `beam_fall` (lands across the arm, `lift` + `roll` to dig him out), `dust_plume` (the flag),
  `mouth_blast` (breath in, fire out of both tunnel mouths), `live_line` + `water_surge` + crowd kill `shock` + `dead_sea` (the flooded yard),
  `charge_cable` (rib port, flow, surge back, unplug), `searchlight`, `machine_hit` (automatic on rounds into Nine: sparks + white chips),
  `frost_seep`, `arm_laser`, `sheet_cover`, `stretcher_carry`, `seat_coat` (the decoy coat), `notebook_page` (pencil drawing + her line),
  `painted_sun`; drone_swarm `into.hole` / `behind` (the swarm vanishes INTO the painted mouth); rig keys machine_face `eye` / `power`,
  machine_shell `power` / `darkAt`, arm_scar `stitches` keys; props `usb_drive`, `sample_bag`, `suture`, `photo_print`. Docs:
  guide/set-pieces.md "H2-SP01 set pieces (engine pass E)" (fields + a recipe per beat 1–7). Demo `h2/_demo/sp01_E_gen.mjs` (40 shots),
  sheets `h2/_demo/sp01_E_sheet1…14.jpg`. Regress: e029_pre, m2_e029, m3–m11, m14, m15, e036_B, e038_B all identical.
- 2026-11-20 engine pass v13 (stage.js + rig.js "H2-SP01 engine pass v13", for the re-locked v13 script): `pov_arms` (first-person forearms:
  the dead face filling the frame with the hand on its throat / slipping to the collar, the torn left forearm sparking, the blade out and
  in), security_robot `shield: "mirror"` (cut in two by a waist cut) + arm_laser `pulses` / `bounce` / `burn` / `spit` / `to.pt "shield"` (the
  reflected laser burning out the emitter), poses `laser_aim_l` / `laser_aim_l_hit` / `robot_shield_brace`, `shutter_drop` (any measured roll
  doors, "all"), `floor_charge`, cctv `grey` / `line` / `archive` (one full-frame camera "CAM 03 · LOBBY · DAY 0 20:31:07", racing clock),
  `valve_amp` + `speaker_cabinet` (+ rope points) + charge_cable `audio` (the lead in his port), machine_shell `warm` / `shell_warm`. Docs:
  guide/set-pieces.md "H2-SP01 v13", guide/robots.md "H2-SP01 v13", guide/cast-items.md (warm). Demo `h2/_demo/sp01_v13_gen.mjs`, sheets
  `h2/_demo/sp01_v13_sheet*.jpg`.
- Still to build (engine pass F+): the drone "mother" voice (TTS, voice side). Built in pass E (see above): the charging cable, the
  Day-30 blast door, the round frosted freezer door, the set pieces. Was: the drone "mother" voice (TTS, voice side), the charging cable to the rib port, the Day-30 blast door
  that slams on the arm (archive scene), the round frosted freezer door, set pieces (91 phones ringing, east-wing collapse by winch, tunnel
  tanker fire, flooded-substation live line + surge, soldiers' rounds sparking on the shell, the white sheet).
  Also: the 5-field STATUS card (owner picks from mockups), the GP-Altron TTS voice (test clips first), cast design → owner approval.

## Several voices in one line (tts_chatterbox.py, 2026-11-19)

`voice/direction.json`: `"voices": { "gp_altron": { "reference": "channel/voice_samples/<file>", "exaggeration": 0.35, "cfg_weight": 0.55,
"fx": "ai" } }` and per line `"parts": [{ "say": "A white ring turns on it, and a calm voice says," }, { "say": "Good afternoon, Sara.",
"voice": "gp_altron", "gap": 0.18 }]` (no `voice` = the narrator). fx presets `ai` (synthetic chorus/echo), `speaker` (a small
loudspeaker), `radio` (a field radio band), or any ffmpeg `-af` string. Lines without `parts` keep their cache keys (nothing re-voiced).
The owner picks the voices from `episodes/H2-SP01_machine_zombie/voice/tests/` (make_voice_tests.py + make_voice_tests_fx.mjs).

## Machine HUD (overlays.machineHud, build.mjs, 2026-11-19)

A shot's `stage.hud` = Nine's readout over the picture (owner: sparse — only on lines that name a number / a warning / a log, ~20–30
in the episode; a boot screen in the Prologue): `{ power?: n | [from, to], head?: "UNIT 09", warn?: [text], log?: [text], count?: { label,
value: n | [from, to] }, scan?: true, boot?: true | { lines, dur }, side?: "left", at?, dur? }`. Pale-blue corner brackets + a panel
top-right (the Situation Bar keeps top-left); numbers count, lines type in, warnings blink red. SFX it asks for: `hud-blip`,
`hud-warning`, `hud-boot` (falls back to keycard-beep / click-soft / riser). Test pages: `episodes/H2-SP01_machine_zombie/mockups/hud_test.mjs`.
Examples: Day 1 `{ power: [71, 64], warn: ["SKIN TORN · LEFT FOREARM"], log: ["LANDED: 00:00:01 AGO", "DATE: DAY 1 (+24:00:00 MISSING)"] }`;
Day 19 `{ head: "UNIT 09 · HEAT SCAN", count: { label: "HEAT SIGNATURES", value: [400, 2000] }, scan: true }`; Prologue `{ boot: true }`;
Day 30 `{ log: ["EMERGENCY REPAIR CYCLE: 24:00:00"] }`; Day 43 `{ power: 52, warn: ["CELL CASING PIERCED · LEAK 3%/DAY"] }`.

**White damage check (v13, 2026-11-20; opt-in, a plain `stage.hud` above looks exactly as before).** Any of these fields switches to
`machineHudWhite` (overlays.mjs): `theme: "white"` (clean white lines + text, soft cyan glow, dark blurred scrims behind the panel and the
body so it reads on bright and dark plates; the display opens from a line across the sight; the panel moves to the side away from the
body) · `weapons: [{ name, state }]` (list under the head; READY / OK / ONLINE = white-cyan ◆, anything else = red ◇, blinking) ·
`body: { red: [parts], grey: [parts], hot: part, spin: true | deg/s (30), a0: -30, crack: true, side: "left", change: [{ parts, to:
"grey" | "red" | "ok", at?: s (default 45 % of the HUD) }], call: { part, lines } | false }` = Nine's stick figure as a 3D wire outline
turning on a turntable (real yaw projection, a pure function of the angle driven by a GSAP proxy tween's onUpdate — seek-safe; ROT
readout), parts `head face_r neck chest (power cell) upper_l fore_l upper_r fore_r legs` (+ torso); red parts are found one after
another while a scan beam sweeps, the hot one glows and pulses, `change` turns parts red → grey (dashed, a dying flicker), `call` = a
labelled leader line to the part · `degraded: true` (slow stuttering open, flicker, broken ghost rows, dashed outline, two brackets
missing, one sideways tear). Rows type faster on a short HUD so the last is done ≥ 0.6 s before the fade.

**`@ HUD` card flow:** script `@ HUD · LABEL: value · …` → parser card `{ type: "hud", items }` → plan.mjs: a picture shot with
`hud_card` → tts.py: 2.8 s silent hold → build.mjs: `stage.hud = { ...hudFromCard(card, earlier cards), ...planner's stage.hud }`
(the planner's fields win) → machineHud. `overlays.hudFromCard`: LASER BLADE / LASER GUN / … → `weapons`; POWER: n% → gauge (≤ 30 %
red); POWER CELL → chest red + hot (+ `MAX n%` → `degraded`); CHEST PLATE: CRACKED → chest + `crack`; LEFT/RIGHT FOREARM: <damage> →
fore_l/_r red + hot; LEFT/RIGHT ARM: OFFLINE|DEAD|NO SIGNAL → the arm red then `change` → grey (other values → upper arm red); FACE:
RIGHT SIDE … → face_r; SKIN: <places> → red there; LEAK / damage words → red warnings; LOG and the rest → log lines; `theme: "white"`,
head "UNIT 09 · DAMAGE CHECK". The episode's earlier `@ HUD` cards carry forward: grey stays grey, red stays red, faulty weapons stay
listed. SP01 result: Day 1 blade READY / gun FAULT, fore_l hot + upper_l red, 71 %; Day 25 arm red → grey (LEFT ARM · OFFLINE), 55 %;
Day 43 chest hot (POWER CELL · BREACHED) + face_r, arm grey, 52 %; Day 51 degraded, chest hot + crack, face_r, arm grey, 25 % red.
Test: `node episodes/H2-SP01_machine_zombie/mockups/hud_card_test.mjs [--dur 2.8] [--at 0.4,1.0,…]` → `mockups/hud_card/*.png` + `sheet.png`
(the 4 real cards over SP01 plates; seek with `tl.seek(t, false)` so the onUpdate draw runs).

