# Hand to hand — people vs people, empty hands vs the dead (motion 35)

Owner 2026-11-22: "engine chiến đấu tay không người vs zombie, người vs người". h2/cast.json `motion: 35` (written by `h2-init`) or a
shot's `stage.motion: 35`. Engine: `channel/h2/src/stage/99d_motion_35_hand.js` (mount pre hook `m35_hand`); fight-gen `opponents` +
beats `attack` / `slam`. The poses are the martial-arts kit (guide/fights-combat.md "Martial arts kit": guard, jab, cross, hook, uppercut,
elbow, palm, knee, front / round / side / push kicks, sweep, blocks, parry, hit reactions). Below 35 every built shot draws as rendered.

## People vs people

- **Both sides strike.** A blow at a living one may be answered: strike `defend: "block" | "parry" | "slip" | "duck" | "hit"` —
  `block` = the forearm takes it (`block_high` / `_mid` / `_low` by the blow's height), a light jolt back, no damage; `parry` = the lead
  hand knocks it off line, the blow misses and the attacker is thrown off balance (a counter's opening); `slip` = the head slips aside
  (`duck_slip`), `duck` = under it (`crouch`) — the blow passes. The defender then returns to the pose he held before the exchange.
- **The exchange is placed in TIME order** across the fighters (the engine's own step-in worked fighter by fighter, so the second fighter
  stepped toward where the first had stood and went through him): each empty-hand blow puts its striking limb (fist / foot / knee /
  elbow by the blow) ≈ 9 units short of the head's (chest's) centre, slides in (never closer than 18 units to his feet) or back (≤ 24),
  the knees fit its height, the pushes of the blows that land move the one hit. The strike is then held (`step: false`).
- **Results:** a hit (`hit_head` / `hit_gut`, pushed back a step), a knock-down (`hit.getup`: sits down hard, gets up), a **knockout**
  `ko: true` (heavy, driven back, falls and lies with eyes closed — no dust puff: that is for the dead). Nobody living is killed by bare
  hands.

## Empty hands vs the dead

W01 rule: only a blow to the HEAD kills; fists on the body only knock back. Empty-handed:
- **Space makers**: `front_kick` / `push_kick` / `shove` / `sweep` knock it down (`hit.getup`), boots on a head on the floor (`stomp`,
  fight matrix `pose: "auto"` with empty hands = kicks / stomp).
- **Step `slam: { target, into: [x, y] | "<spot>", kill?, ko?, style?, kind? }`** — the empty-hand kill: grab the neck with both hands and
  drive the head into something hard (a wall, a door frame, a car door, a table edge). t = the impact. Both end on absolute spots by the
  surface (its back at the surface, he an arm's length off it), so it works from wherever they stood — from the wrong side it reads as a
  grab and a sling round into it. A dust burst on the surface; the dead one slides down it and stays slumped against it (`rest.against`).
  On the living it is a knockout (default `ko`).
- Combat level: bare tier (guide/fight-levels.md) — ORDINARY 4 dead per shot at most, 1.2 s apart; a slam is a big, slow move.

## fight-gen

```json
"hero": { "who": "you", "at": [820, 905], "face": 1, "hands": {}, "pose": "guard" },
"opponents": [{ "id": "o1", "who": "drover", "at": [1010, 905], "face": -1 }],
"beats": [
  { "t": 0.5, "by": "o1", "kind": "attack", "target": "you", "blow": "jab", "defend": "block" },
  { "t": 1.0, "by": "o1", "kind": "attack", "target": "you", "blow": "cross", "defend": "slip" },
  { "t": 1.45, "by": "you", "kind": "attack", "target": "o1", "blow": "hook" },
  { "t": 2.5, "by": "you", "kind": "attack", "target": "o1", "blow": "front_kick", "result": "down", "getup": 0.5 },
  { "t": 5.6, "by": "you", "kind": "attack", "target": "o1", "blow": "uppercut", "result": "ko" }
]
// empty hands vs the dead: { "t": 2.4, "by": "you", "kind": "slam", "target": "d2", "into": [1895, 720] }
```
- `opponents[]` `{ id, who (a living cast character), at, face?, pose? ("guard"), prop?, expr? }`. `hands: {}` = an empty-handed hero.
- `attack { by, target, blow: jab | cross | hook | uppercut | elbow | palm | lunge | knee (the clinch) | front_kick | roundhouse |
  side_kick | push_kick | sweep | shove, defend?, result?: "hit" | "down" | "ko", getup?, pt?, wind?, tempo? }` — either way (an
  opponent at the hero / team, the hero / team at an opponent).
- `slam { by, target (a dead one — taken from a lane like a blow — or an opponent), into, kill?, ko?, style? }`.
- SFX: `punch-body-thud`, `kick-body`, `punch-block-forearm`, `punch-whoosh-miss`, `head-slam-wall`, a body drop.
- Timing: a knocked-down one sits `getup` s and needs ≈ 1.1 s to rise — its next attack after that.
- Demo + regress: `episodes/H2-E038_farmer_zombie/h2/_demo/m35_brawl.fight.json` + `m35_bare.fight.json` → `m35_demo.json`, set `m35_check`.

## Limits

No throws / hip tosses of a person, no chokes or locks yet; a slam needs a real hard surface in the plate (measure its x, the head height);
weapons in hand use the fight matrix (guide/fight-matrix.md, motion 33 aims named blows).
