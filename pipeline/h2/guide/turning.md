# Turning — a living character becomes one of the dead inside one shot (motion 53, 2026-12-02)

Owner 2026-12-02: a bitten / dying person turns ON SCREEN, and it must read as THE SAME PERSON — never a hidden `<id>@dead` actor unhidden
on the same spot (the old H2-E037 sh_s1_007_2 swap = a pop). Engine `channel/h2/src/stage/99zk_turn53.js` (`H2Stage.TURN53`). **Gate:
`h2/cast.json → motion ≥ 53` (h2-init writes it) or the shot's `stage.motion: 53`** — below it the keys are ignored (validate: `turn (motion
53)`). Cartoon, never gory (docs/fight-rules.md): no blood, no red, no wound — the head turns the world's dead colour, the eyes go blank,
the hands claw, the body moves like the dead.

Step keys: Step `turn` · actor key `turned`. (Not the gunfire field `turn: false` of close-quarters.md — the shooter facing its target —
nor a head / body turn of the camera-facing passes: the STEP `turn` on an actor is this pass.)

## Step `turn`

`{ t, turn: "slow" | "fast" | "wake" | { style, dur?, fall?, fill?, bite?, drop? } }` on a LIVING actor (a cast member, a generic person).
`t` = the moment the turn starts; the engine writes the beat as ordinary steps (down / rise / pose / expr / jolt / tremble / head / snap /
drop), so write your own steps only AFTER the turn's end (below) — a shamble / run `go`, a lunge, a grip, its blows.

| style | length | what the viewer sees | swap (eyes open) | end |
|---|---|---|---|---|
| `slow` | 5.0 s (4.1 s when it is already down at `t`) | collapses (`fall`: back / fold / fwd, default back) — convulsions on the floor that grow — a still beat, eyes shut — the head turns the dead colour (0.8 s) — the eyes snap open + one twitch — it gets up (the rise of its fall) into `z_stand` — a first lurch | t + 3.4 (+ 2.5 lying) | t + 5.0 |
| `fast` | 1.8 s | a bite in a fight: a gasp, a standing convulse (tremble + jolts), whatever it holds drops (`drop: false` keeps it), the head snaps back, eyes shut — colour (0.4 s) — zombie eyes, `z_stand`, it lurches forward with a teeth snap at once | t + 1.3 | t + 1.8 |
| `wake` | 2.6 s | a body on the floor: one hand twitches, the other, the colour turns fast, the eyes open — a STIFF sit-up (legs straight, arms out) — up — lurch | t + 0.8 | t + 2.6 |

- `dur` scales the whole beat (e.g. `fast` at 1.4 s in a tight fight, `slow` at 7 s for a held moment).
- `wake` needs a body lying: its own `down` before `t` (the planner's `down: { style, dur: 0 }` at t 0 is kept, made `alive` so its eyes
  can open); with none, the engine lays it down from t 0 (validate warns). A body killed earlier in the SAME shot can wake too (its `down`).
- `bite: true | { hand: 0 | 1, color? }` — a small dark-brown bite mark (patch + two tooth arcs, never red) appears on that forearm at `t`;
  `turned: { bite }` keeps it in the later shots.
- `drop: false | true | { to: [x, y], rot? }` (`fast` / `slow`) — the held weapon falls; a drop object lands it clear of the bodies (a
  pistol drawn over a fallen leg reads wrong).
- Death (motion ≥ 53, every killed body): eyes closed, the arms on the floor (an arm over the head laid along the body), the legs out
  straight from the hip (joints hook `corpse53`) — no raised knee, no foot in the air. The kill reacts as on any dead one (jolt at the hit, the fall ≈ 0.2 s later + hit-stop, 0.9 s crumple): shoot / strike ≥ 1 s
  before the cut so the fall finishes on screen, and spread two falls (≥ 1 body length apart).
- A cast with red on the arm (`wrist_tape` red…) reads as blood on a bitten arm — turn someone else or recolour it in the variant.
- `fill: "#rrggbb"` — the dead head colour; default = the cast's `<id>@dead` variant's head fill, else the world's `head_fills` picked by
  the id (the same colour in every shot; `turned` uses the same rule, so the next shot matches).
- Identity is kept: hair, headwear, the garment, accessories never change — only the head colour, the eyes / mouth (zombie), the clawed
  hands and the way it moves.

## Actor key `turned`

`turned: true | { bite }` — the actor starts the shot already turned (the shots AFTER the turn): the same actor key and look, the dead
colour, zombie eyes, `z_stand` by default, shamble gait, no idle / flinch — a full dead actor for every pass (blows, kills, crowds' gates).
Keep the SAME key across the shots (carry / fuse-takes follow the key). `carry.mjs` writes it for you on a same-plate run-on (note
`TURNED`); a later live shot that shows the person living again is a `STATE` note (memory / recap looks are exempt).

## Blocking and fight rules

- After the swap the turned one is a threat: threat-check counts it, the dead charge at a run (fight-read SLOW reads its goes after the
  swap) — give it its first `go` / lunge right at the turn's end, and the hero a reaction (aim, back off, the kill) within ~0.4 s.
- Before the swap it is a living fighter: an armed ally keeps fighting until the bite (`turn` fast at the bite's contact), its blows are a
  fighter's; the bitten one's weapon drops by itself.
- Blows AT it after the swap in the same shot are kept as written (the dead-only auto picks — kick knockdowns, space kicks — skip it): write
  the killing blow plainly (`strike { target, pose, weight: "kill", pt: "head" }`) or a head shot (`gunfire { target, pt: "head", kill }`).
- The biter: a dead actor `grip { actor, at: "shoulders" }` + `snap` at the bite, `grip: null` before it is shot / struck — the bitten
  one's `turn` starts at or just after the grip.
- Sounds come by themselves (foley.mjs): a choking cry at the bite / convulsions (by voice), the first growl of a waking body, the first
  snarl at the rise / the lurch; the collapse and the rise thud like any fall / footfall.

## Seated fast turn + a wake that stays down (motion 54)

Both from ONE `turn` step — no hand-timed `pose` / `down` steps at the engine's own times (H2-E041 sh_s1_075, sh_s2_055, sh_s1_003_1 did that).

- **`turn: "fast"` on a SEATED figure** (the held pose at `t` sits: `sit_chair`, `sit_belt_grip`, `sleep_seat`, `brace_seat` …, also
  `{ base, view }`): it turns where it sits — tremble + the four jolts in the seat (no `stagger`, it never stands), the held prop drops, the
  head snaps back, eyes shut, colour 0.4 s, zombie eyes + teeth snap at `t + 1.3`. A slumped / asleep / braced seat sits UP into
  `sit_chair` at the swap (blend 0.3; a seat seen front / back keeps its view); `sit_chair` / `sit_belt_grip` stay as they are.
  `turn: { style: "fast", pose: "<pose>" | null }` picks the dead sitting pose (null = keep the held one); `seated: false` = the old
  standing convulse (it stands up), `seated: true` forces the seated one. Get it out of the seat with your own later steps (`pose:
  "stand"` + a `go`, a lunge at the neighbour).
- **`turn: { style: "wake", stay: true }`**: the body on the floor wakes — two hand twitches, the colour (fast), the eyes open (`t + 0.8`),
  one twitch — and STAYS DOWN (end `t + 1.3`): grabs from the floor (`freeArm` / `grip`), a `look`, then a later `rise` step (`{ t, rise:
  { dur: 1.3 }, pose: "z_stand" }` — a lie-back body rises through the stiff sit-up) or the next shot's carry. `stay` is automatic when
  the actor has its own `rise` step after the turn (`stay: false` = the old wake-and-rise).

```json
{ "who": "fenn@bitten", "key": "fenn", "x": 451, "y": 700, "face": -1, "pose": "sleep_seat", "expr": "eyes_closed", "idle": false,
  "do": [ { "t": 0.2, "turn": "fast" }, { "t": 2.7, "look": [1, 0.1] } ] }
{ "who": "man_from_seat_64a", "key": "z64", "x": 1057, "y": 703, "face": 1, "pose": "lie_back", "offWalk": true, "idle": false,
  "do": [ { "t": 0, "down": { "style": "back", "dur": 0 } }, { "t": 0.45, "turn": { "style": "wake", "stay": true } },
          { "t": 1.9, "look": [-1, -0.4] }, { "t": 2.7, "freeArm": 1, "grip": { "actor": "nurse", "at": "hand1", "hand": 1 } } ] }
```
Demo `episodes/H2-E041B_Bdemo/h2/_demo/b_demo.json` (BV_fast_seat, BV_wake_stay). Below motion 54 both run the motion-53 way.

## Recipes

```json
{ "who": "lowe", "key": "lowe", "x": 1000, "y": 900, "face": -1, "pose": "clutch_arm",
  "do": [ { "t": 0.4, "turn": { "style": "slow", "bite": true } }, { "t": 5.5, "go": { "to": [800, 902], "gait": "shamble", "dur": 1.3 } } ] }
```
A bite in a fight (TN_fight): the dead one grips the ally at 0.8 s (`snap`), she shoots it point-blank at 1.2 s, `turn: { style: "fast",
bite: true, drop: { to: [940, 918] } }` at 1.4 s (swap 2.7, end 3.2); the hero (stopped ~280 px away) keeps acting every ≤ 0.4 s (brace,
aim, lower, aim, brace); at 3.0 she charges him (`face`, `go` run 0.55 s), he kills her with a butt strike at 3.68.
The next shot: `{ "who": "cruz", "key": "cruz", "turned": { "bite": { "hand": 0 } }, "do": [ { "t": 0, "go": { … "gait": "run" } } ] }`.

Demo `episodes/H2-E041A_enginedemo/h2/_demo/turn_demo.json` (TN_slow, TN_fast, TN_wake, TN_fight, TN_after; plate `base_yard_day`):
`node pipeline/h2/preview.mjs <E041A dir> --file h2/_demo/turn_demo.json --tag turn53`.

## Not built

Crowd members turning (use an actor), a turn while riding / tied, a SLOW turn in a seat (it collapses out of the seat), the reverse (a
dead one coming back to life).
