# Injuries — motion 47 (2026-11-24)

Scripts hurt the hero and the allies over the 60 days: a cut arm on Day 12, a bad knee from Day 31, cracked ribs after the Day-40
fight. Before this pass the engine had loose pieces (gait `limp` that always favours leg 0, `bandage_leg`, `arm_sling`, `limp_arm`,
the `clutch_*` poses, `tired { wound }`, the motion-29 `tend`) and nothing kept them consistent from shot to shot. Now ONE injury
state per character drives the dressing, the walk, the fight kit and the face in every shot, from the day it happens until it heals.
Cartoon, never gory: no blood, no wound drawn, no bite on the hero — a white dressing, a sling, a limp, a hand pressed to the spot.

On with cast / shot motion ≥ 47 (`h2-init` writes 47). Engine: `channel/h2/src/stage/99t_injury47.js` + `src/rig/99t_injury47.js`.
Demos `episodes/H2-E018_teacher_zombie/h2/_demo/injury47_{state,hurt,treat,fight,gate}.json` (generator `injury47_gen.mjs`),
regress set `m47_check`. Gate `node pipeline/h2/injury-check.mjs <ep dir> [--part N | --file …]` (h2-merge runs it).

## 1. The injury state

`h2/cast.json` — on the character (every shot of it) or on a story variant (`id@variant`, its `injury` replaces the base's):

```json
"you": { …, "injury": [
  { "at": "arm_l", "sev": "light", "from": 12, "heal": 20 },
  { "at": "leg_r", "sev": "bad",   "from": 31 },
  { "at": "side",  "sev": "bad",   "from": 40, "heal": 52, "item": "ribs" }
] }
```

| key | meaning |
|---|---|
| `at` | `leg_l` `leg_r` `arm_l` `arm_r` `hand_l` `hand_r` `shoulder` (= `shoulder_l`) `shoulder_r` `side` (ribs) `head` |
| `sev` | `light` (a graze, a sprain: a soft limp, a wrap; fades toward healed by `heal`) · `bad` (a deep cut, a broken bone: a full limp / a sling, whole until `heal`) |
| `from` / `heal` | story days (Situation Bar `DAY N`): on from `from`, gone on `heal`. Without `from` = always on |
| `item` | the dressing it shows: `wrap` `splint` `tq` (tourniquet) `mitt` `patch` `ribs` `head` `sling` (a list for several), `"none"` / `false` = none. Default by place and sev, below |
| `treated: false` | on, but no dressing yet (it gets one with a `treat` step) |

**Sides (index convention):** 0 = left / the support side, 1 = right / the prop hand. `leg_r` = leg 1, `arm_r` = arm 1 (the hand
that holds `prop`), `arm_l` = arm 0 (`prop2`). The rig's stick figures do not draw left and right differently in side view; the gate
checks that the dressing, the limp and the hands all use the SAME index in every shot. A bad `arm_r` pins the prop hand in its sling:
write the injury the script names, then move the weapon to hand 0 (`prop2`) — or keep hand 1 for the weapon and put a bad arm on
`arm_l` when the script does not say which arm (gate HAND).

**Default dressings** (`item` overrides): leg light `wrap` (white, on the shin) · leg bad `splint` (wrap + two sticks) · arm /
shoulder light `wrap` (forearm / upper arm) · arm / shoulder bad `wrap` + `sling` · hand `mitt` · side `ribs` (a band round the chest
— under a jacket it stays hidden, as in life: ribs read by the clutch and the breath) · head `head` (a band round the brow over the
hair, under any hat). A light injury below k 0.4 (healing) shows a `patch` instead of the wrap.

**Per shot:** the actor's `injury: [ … ]` replaces the state for that shot (`injury: false` = none); `stage.injury.<key>` likewise
for every actor of the shot; `stage.day` / actor `day` = the day the `from` / `heal` are read against. h2-merge writes every shot's
`stage.day` from its Situation Bar when a character has injuries (preview.mjs does the same for part files) — planners never write
the day by hand.

## 2. What the engine does with it (nothing to write)

- **Dressings** on the right limb from the first frame, drawn by the engine (never add `bandage_leg` / `arm_sling` / … by hand for
  an injury: the gate flags SIDE when one disagrees).
- **Bad leg:** every `go` with gait walk / run / sprint / sneak / jog becomes the limp, ON THAT LEG (the core limp favours leg 0; leg 1
  gets the legs swapped) — a fast go still skates: keep a hurt leg ≤ 0.8 figure heights / s (gate RUN). No kicks: a written kick /
  knee / sweep becomes a shove, a kick the variety engine or the matrix picks is turned back, no space-maker kicks (motion 14).
  A light leg keeps a soft limp inside the walk (half the limp, fading with the healing), a sprint becomes a run.
- **Bad arm / shoulder:** the arm is pinned in its sling in every pose (blows, aims, walks become one-handed: a long gun is held in
  the trigger hand alone — write pose `aim1_long` for the aim). No two-hand jobs (gate TWOHAND: pair_carry, lift / haul / drag, a
  ladder, a sledge or a splitting axe).
- **Side (ribs):** after every exertion (a fight's last blow, a run) the free hand goes to the ribs, the body bends toward them and the
  breath goes hard (`spent` when bad) for ≈ 2–3 s, with a wince.
- **Head:** a wince every ≈ 5–6 s (not on a blow).
- **Fight gates:** fight-level reads a hurt hero as a handicap — COUNT × 0.7 (bad) / 0.9 (light), FAST spacing × 1.3 / 1.12, HURT on a
  kick; fight-gen spaces the hero's kills the same way and turns `kick` / `sweep` / `kick_off` beats into shoves / push-offs.

## 3. Step `hurt` — the moment it happens

`{ t, hurt: "<at>" | { at, by?: graze|cut|fall|blast|crush|strain (graze), sev? (light; crush / blast: bad), dur? (1.2; fall /
crush / blast 1.8) } }` — from `t` the injury is ON for the rest of the shot (no dressing until a `treat`):
- a jolt back (stronger for a blast), the hurt face, a hard breath;
- the FREE hand clutches the spot (a hand holding a weapon keeps it: jolt + hunch only) and the body hunches toward it; a hurt arm is
  drawn in to the body;
- a leg (standing still): `clutch_knee`, or down on one knee (`kneel_hurt47`) for a fall / crush / blast / a bad leg, then back to the
  pose it had; moving: the go goes on as a limp from there (split the go at the hurt: one go before, one after);
- foley: a pained grunt (light) / a cry (bad, fall, blast).

Write it on the beat the line says it ("the blade opens his forearm", "her knee gives"), never before the contact on screen; a hurt from
a blow of the dead = the dead's strike / grab at the same t (cartoon: no bite on the hero ever shown).

## 4. Step `treat` — the dressing goes on

`{ t, treat: "<how>" | { how, at? (the untreated / first injury), dur?, by?: "<ally key>" } }`, how =

| how | self | the dressing at the end | default dur |
|---|---|---|---|
| `tourniquet` | a leg: sitting (`sit_treat47`), both hands pulling a strap high on the thigh; an arm: one hand + the teeth | `tq` | 2.2 |
| `splint` | sitting, both hands winding at the shin / the forearm held out | `splint` (hand: `mitt`) | 3.2 |
| `sling` | the good hand round the neck and the forearm | `wrap` + `sling` | 2.4 |
| `bandage` | the good hand circling round the spot (ONE hand when the other is the hurt arm; the hurt forearm held out in front) | wrap / mitt / ribs / head (light kind) | 3 |
| `stitch` | the needle hand arcing up from the spot, a wince on each pull | `patch` (side: ribs, head: head) | 3.6 |
| `pills` | the free hand to the mouth twice | — (keeps what is there) | 2 |
| `water` | a bottle (`prop2`) to the mouth, the head back | — | 2 |

`by: "<ally>"` = the ally tends it (motion 29 `tend`: walks in, both hands on the spot); the hurt one holds still. A standing figure
treats standing (`treat47_stand`), a leg treatment sits on the floor; a low pose (sitting, kneeling) stays low. The dressing appears
the moment the step ends (+ the walk-in time for an ally) and stays — later shots / days show it by the state (write the cast entry's
`item` when a treatment changed the default, e.g. a tourniquet kept on: `"item": "tq"`). Foley: cloth torn / a strap pulled, winces
on the pulls, pills shaken, a gulp.

## 5. The gate — `injury-check.mjs`

`node pipeline/h2/injury-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--report] [--json out]` — every shot of every hurt
character in story order (h2-merge runs it: `! injury-check:` lines, the list in `h2/injury_check.json`). Clean = the summary only.

**Supported walks (E041 gate pass, 2026-12-02):** RUN reads where a hurt one IS — after a `support: { target }` walk (the helper's
`go` moves both, everyday-acting.md "support") its next own `go` starts where the helper left it (the helper's position when the
`support` ends or at the go, whichever is first), not at its own last `x` / `y` (that read a hobble of a few px as a sprint across the
room).

| code | what | fix |
|---|---|---|
| SIDE | a hand-written dressing (`body_add` / cast body `bandage_leg`, `arm_sling`, `splint`, `limp_arm`, `bandage_arm`, `bandage_hand`, `ankle_wrap` …) or a go `leg` on another index than the injury | drop the hand-written item (the engine draws it) or fix the side |
| RUN | a bad leg moving > 0.8 figure heights / s; a light leg sprinting | more time for the go / a shorter way; run |
| TWOHAND | a bad arm in a two-hand job: pair_carry, lift / haul / drag, a ladder climb, a sledge / splitting axe, a long gun fired without `aim1_long` | give the job to an ally; `aim1_long`; a one-hand weapon |
| HAND | the hurt hand holds a prop (idx 1: `prop`, idx 0: `prop2`) | move it to the other hand |
| KICK | a kick / knee / sweep on a hurt leg | a hand / weapon blow |
| POP | an injury there from the first frame of a shot, not there at the end of the shot before in the same scene, no `hurt` | a `hurt` step where it happens, or move `from` |
| GONE | an injury that vanished inside one scene | heal between scenes (`heal` day) |
| ITEM | the dressing changed between two shots of one scene with no `treat` | a `treat` step, or the cast entry's `item` |
| LOW | injuries / hurt / treat below motion 47 | `stage.motion: 47` or cast.json motion 47 |

Validate also prints the engine's own warnings (`injury (motion 47): …`: an unknown place, a treat with no injury there, a kick at the
floor on a hurt leg).

## 6. Planning rules

- Put the script's injuries in cast.json FIRST (from the script's lines: the day it happens, how bad, the day it is "almost healed"),
  then plan: every shot of that character carries it by itself.
- The shot where it happens: `hurt` on the contact; the shot where it is dressed: `treat` (or an ally's); between scenes nothing.
- A bad leg moves slowly: plan its goes at a hobble (≤ 0.8 heights / s) and its fights without kicks, a little slower (fight-level).
- A bad arm: the weapon in the good hand; nobody carries a body / a crate with it; aim one-handed (`aim1_long`).
- The hero's protective look rule stays (H2 look rule): the dressings are white cloth / a brown strap / wooden sticks, never a
  stain, never a wound.

## 7. Engine names (for ENGINE_INDEX)

- Body item `inj47` (kinds wrap / splint / tq / mitt / patch / ribs / head / sling; `inj47_ribs` = the same item, drawn behind the
  body line) — added by the engine from the state, never written in cast.json `body`.
- Poses `kneel_hurt47` (down on one knee, bent over the hurt; leg 0 = the hurt one forward), `sit_treat47` (on the floor, the hurt
  leg 0 out straight, bent over it), `treat47_stand` (both forearms forward at the chest), `clutch_head47` (a hand on the head),
  `clutch_shoulder47` (a hand on the other shoulder), `pill47` (hand 0 at the mouth) — the engine swaps the legs for a leg-1 injury.
- Expression `wince47` (eyes screwed up, no tear); a hurt uses the existing `squint_hurt`.
- Stage: `H2Stage.INJ47` (`events(S)` for foley.mjs, `afterAuto`, `list`, `kinds`); `S._i47warn` (validate); rig `H2.INJ47`.

## 8. Bodies on the floor (motion 54)

H2-E041 engine pass, group D (2026-12-02). Gate: cast.json `motion` ≥ 54 or the shot's `stage.motion: 54`; below it every shot draws as
before. Code: `channel/h2/src/stage/99zo_e041D_bodies.js` (mount pre / post hook + joints hook `e041D_bodies`, `H2Stage.BODIES54`);
demo `episodes/H2-E041B_Ddemo/h2/_demo/groupD_demo.json`.

- **Sit up where the body lies.** A `down` that takes an alive lying body (an alive `down` lying flat, or the end of a floor `drag`) into a
  style that does not lie flat (`{ "down": { "style": "sit", "alive": true, "dur": 0.7 } }`) keeps the HIP where it lay: the body sits up
  in place, not 46 units off at its feet end (E041 sh_s5_047 "sits up far right of where the drag left his head"). Nothing to write.
- **Rise into a pose.** `{ "rise": "sit_floor" }` or `{ "rise": { "to": "kneel", "dur": 1.0 } }` gets up from where it lies INTO that pose
  (sit_floor, kneel, crouch, stand, any pose), through the stock rise keys lower than it, keeping the hip; the pose then holds. Also from a
  floor pose without a `down` (`sit_floor` → `rise: { to: "kneel" }`). A plain `rise: true` / `{ dur }` ends standing as before.
- **Poses while down (alive).** A `pose` step while the actor is down alive now acts: a LOW pose (sitting, kneeling, crouching, lying) moves
  the body into it from where it lies (dur ≈ 2 × `blend`, 0.4–1.1 s — the "second down to sit up" workaround is no longer needed); a
  standing pose lends only its ARMS to the body on the floor (`{ "t": 2.2, "pose": "point", "blend": 0.3 }` = points from the floor) until
  the next `down` / `rise` / low pose. A dead body (`down` not alive) ignores pose steps as before.
- **Down while supported.** A `down` on an actor under `support` (or on its helper) ends the support at that moment (an automatic
  `support: null`): the supported one falls from the lean on his arm where she stood; a helper going down lets go (she stands, or sinks
  with `weak`). Before, the down waited for the let-go. (A `down` inside a `support: null` let-go blend crashed the engine with "Maximum call
  stack size exceeded" at every level; fixed at every level.)
- **Haul a standing person by the collar.** `{ "drag": { "target": "you", "at": "collar", "alive": true, "to": [640, 796], "dur": 1.9 } }`
  on a STANDING target: the dragger steps behind it on the `to` side, grips the shoulders and walks backward to `to` (cycle `cqb_drag`);
  the target turns its back to him, stumbles backward with him (attached, reversed walk, leaning back), then takes its own pose again
  (its last `pose` step by then — write its next pose AFTER the haul ends: a pose step during the haul stops its legs; `end` =
  the dragger's pose after). Without `dur`: ≈ 0.6 heights / s. `lie: true` (or a lying / seated / kneeling target) = the floor drag of
  close-quarters.md as before.
- **Pose objects with raw legs / arms.** `{ "legs": [{ "ik": [36, -1], "bend": "up" }, …], "bob": 41, "arms": "point" }`,
  `{ "base": "sit_floor", "arms": [{ "a": 90, "e": 0 }, …] }`: the raw arrays are used (before, the mixer dropped them and drew the stand
  legs / the base arms). Actor `pose`, step `pose`, `go.pose`.
- Checked, nothing to change at motion ≥ 53: `flat_back` lies flat with straight legs (corpse settle, turning.md), run-over deaths vary and
  heap (99zl, H2-E041 pass B), a dead "back" fall lays a raised arm down along the body.
