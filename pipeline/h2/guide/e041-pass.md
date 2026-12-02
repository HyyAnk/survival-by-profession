# H2-E041 engine pass — motion 54 (2026-12-02)

An index only: the gaps the H2-E041 planners / reviewers found, and where each fix is documented. Everything that changes a drawing needs
motion ≥ 54 (`h2/cast.json → motion: 54` or `stage.motion: 54`); fuse-takes reads the cast motion; the gate fixes are always on.
Summary: `docs/h2-engine-passes.md` "Motion 54".

| Item | Syntax | Guide |
|---|---|---|
| Seated front / back view (depth legs, lap belt hidden from behind), actor / step / crowd `view` on people | `pose: { base, view: "back" }`, actor `view`, crowd `view` | `everyday-acting.md` "Seated front / back view …" |
| `nod` and other cycles keep a front / back view; no mouth line on a back head; a pose at t 0 starts in it, `blend: 0` = none | — | same |
| Turn in the seat; a wake that stays down | `turn: "fast"` on a seated figure; `turn: { style: "wake", stay: true }` | `turning.md` "Seated fast turn + a wake that stays down" |
| Inhaler prop + use | prop `inhaler`, step `puff`, poses `inhaler_hold` / `inhaler_hold0` | `cast-items.md` "H2-E041 pass C" |
| Walkie-talkie talk | step `radio_talk`, poses `radio_talk` / `radio_talk0` / `radio_listen` | same |
| Standing brace | pose `brace` (a pose-less `brace` step on a standing figure) | same |
| Child on the hip | `lift: { target, carry: "hip" }`, `set_down` | same |
| Support let-go crash (ungated), `down` under support, collar haul, sit-up keeps the hip, `rise { to }`, poses while down, raw `{ legs, arms }` | `drag: { target, alive: true, at: "collar", end }`, `rise: "kneel"` | `injuries.md` §8 "Bodies on the floor" |
| Fuselage window strips on any jet plate | `{ type: "window_rows", rows: "plate", out: {…} }` | `aircraft.md` "Plates, doors, cut-outs (motion 54 …)" |
| Door `inside` colour; crowd `s`; haul a figure in through an opening | door object `inside`; OBJ `cutout { poly, inside, within, pass }` + `haul` | same |
| No rain / wet figures inside a cut-away | plate indoor, `dry` polygon (`stage.weather.dry` / `plates_meta[plate].dry`) | `weather.md` "Indoor plates and cut-aways" |
| Pole fighter keeps facing, keeps reach, aims at the knocked-back spot | `pin` / `struggle` / `fend` / kicks with a long two-hand weapon | `fight-matrix.md` "Pole fighters (motion 54)" |
| Evac chute `slide_down: { slide }` gets no motion-23 wall-slide poses | — | `aircraft.md` (OBJ `evac_slide`) |
| Fuse-takes: walks stay walks, absolute times follow the take, lying-alive keeps `rise`, `support` once | — | `docs/h2-engine-passes.md` "Master Take" |
| Gate false flags: push-check, framing headroom, tired-check / validate, pose-pops, fight-tempo, DENSITY, OFFSCREEN, injury-check | — | `crowd-push.md`, `action-detail.md`, `fight-levels.md`, `ground-fights.md`, `injuries.md`, `everyday-acting.md` |

Not built: a body moved by `attach` (a drag) is still aimed at its planned spot by a pole; a blow from behind recoils toward the striker;
`inhaler-puff` / `radio-key` events are not wired into foley.mjs; the cabin cutaway carts beside the aisle still flag push-check CROSS
(sh_s5_002_1, 011).
