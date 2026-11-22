# Living gunmen — guards, raiders, soldiers who shoot back (motion 34)

Owner 2026-11-22: "kẻ thù là người sống có súng". h2/cast.json `motion: 34` (written by `h2-init`) or a shot's `stage.motion: 34`.
Engine: `channel/h2/src/stage/99c_motion_34_gunmen.js` (a mount pre hook, before the motion-21 loadout pass and aimGunfire);
fight-gen: `gunmen` + the beats below. Below 34 every built shot draws as rendered.

## The rules it stages

- **The hero is never shot dead by a gunman.** Rounds fired at him MISS on purpose — past the head (the tracer flies on), into the floor at
  his feet (a ground kick), or into the cover he crouches behind (sparks on its top edge). An ally is hit only when the plan says so,
  and then wounded (`hit: "wound"`), never killed by a stray.
- **Nobody is a sitting duck** (owner rules SITDUCK / dodge): the one shot at reacts as the first round cracks past — runs / rolls to
  cover, ducks (`duck_slip`), or cowers lower behind the cover he is in. fight-gen warns on `react: "none"` in the open.
- **Firing from cover** = pop up (a kneeling aim over the cover: `aim_kneel`; a pistol: `kneel`), fire, back down.
- **A gunman shot by the hero / team**: `down` (the last round in the chest, he falls, eyes shut — cartoon, no blood, like every kill),
  `wound` (arm / leg / side: he clutches it; a hit arm drops the gun), `disarm` (the round strikes the gun: sparks, the gun falls, he
  clutches his hand), `miss`. Earlier rounds of a burst miss (high / feet); the last one does it. After it he is out of the fight
  (fight-gen errors on a later beat of his, except `surrender`).
- **Surrender**: he throws the gun down (unless it is already on the floor) and raises his hands, scared.

## Engine fields (any gunfire at motion 34)

`{ type: "gunfire", actor, shots | bursts, target: "<living actor>", miss?, wound?, disarm?, cover?, coverKind?, missKind? }`
- `miss: true` (every round, modes high → feet → high → cover in turn; cover only when a plate occluder lies between, else feet) · `n`
  (the first n rounds miss, the rest hit as written) · `"high" | "feet" | "cover"` (all rounds) · `[mode | null …]` per round.
- `cover: [x, y]` = the cover's hit point (else the top edge of the plate's `fg` occluder in front of the target); `coverKind`
  (bullet_hit kind, "metal") · `missKind` ("ground").
- `wound: true | "arm" | "leg" | "side"` — the hits are light (no kill), he clutches the wound (`clutch_arm` / `clutch_knee` /
  `clutch_side`), scared; a hit arm drops what it holds (step `drop`). `pt` defaults to the wound (shoulder / knee / chest).
- `disarm: true` — the hitting round strikes the gun hand: metal sparks, `drop`, `clutch_arm`.
- Missing rounds are listed in `_missAt` (reach-check skips them); impacts arrive with the round (5200 px/s).

## fight-gen

```json
"hero":   { "who": "you", "at": [430, 905], "face": 1, "hands": "pistol", "cover": [700, 878] },
"team":   [{ "who": "cass", "at": [300, 960], "hands": { "1": { "type": "shotgun" } }, "cover": [630, 884] }],
"gunmen": [{ "id": "g1", "who": "drover", "at": [1420, 905], "face": -1, "gun": "carbine" },
           { "id": "g2", "who": "grain_man", "at": [1250, 720], "face": -1, "gun": "pistol", "cover": [1290, 700] }],
"beats": [
  { "t": 0.4, "by": "g1", "kind": "enemy_fire", "target": "you" },            // misses; you run to your cover
  { "t": 2.0, "by": "g1", "kind": "enemy_fire", "target": "you", "rounds": 3 }, // into the trough; you cower
  { "t": 3.0, "by": "you", "kind": "fire_at", "target": "g1", "result": "wound", "at": "arm" },
  { "t": 4.9, "by": "cass", "kind": "fire_at", "target": "g2", "result": "disarm", "rounds": 1 },
  { "t": 5.9, "by": "g2", "kind": "surrender" }
]
```
- `gunmen[]` `{ id, who (a living cast character), at, face?, gun? ("pistol" | "carbine" | "shotgun" … | a prop), cover? (he starts
  crouched there), pose?, expr? }`. The hero / team take `cover` too (where they run when fired on in the open).
- `enemy_fire { by, target? (hero), rounds? (pistol 2 · rifle 3 · shotgun 1), gap?, miss?, hit?: "wound", at?, react?: "cover" |
  "duck" | "none", to? (the cover to run to), how?: "run" | "roll", cover?, coverKind? }`.
- `take_cover { by, to, how?: "run" | "roll", pose?: "crouch" | "kneel", toward? }` · `reload { by, dur? (1.4) }` (crouched in cover) ·
  `surrender { by }` · `move { by, to }` (leaves the cover) · `fire_at { by, target: <gunman>, rounds?, result?: "down" | "wound" |
  "disarm" | "miss", at?, pt? }`.
- SFX: the shots (`pistol-shot-*`, `rifle-shot`, `shotgun-blast*`), `bullet-whiz-ear`, `bullet-ricochet`, `bullet-graze-grunt`,
  `gun-knocked-from-hand`, `rifle-reload`, a body drop.
- Demo + regress: `episodes/H2-E038_farmer_zombie/h2/_demo/m34_gunfight.fight.json` → `m34_demo.json`, set `m34_check`.

## Limits

No grenades thrown by gunmen yet (the hero's `throw_grenade` exists, motion 22); a gunman does not chase into melee — stage a close fight
with the unarmed / melee kit (guide/fights-combat.md); vehicles' gunners use `apc` / `gunfire` with `miss` the same way.
