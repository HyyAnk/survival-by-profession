# Locks pass (2026-11-24, no motion level)

Doors, gates and shutters in zombie stories are locked, chained, bolted, barred — and then unlocked in a panic, cut, shot off, pried, kicked
in. Before this pass a door had NO lock state: a padlock was a prop, a chain was painted or a one-off set piece (`chain_gate`, E016), and a
"locked" door was just a door nobody opened. This pass gives every measured door (plates_meta `doors`, H2_SHOT_GUIDE "Doors that move")
a lock with hardware drawn on it, a limit it opens to, the steps that work it and the sounds.

| The line | Build it with |
|---|---|
| "The gate is chained", "a padlock on the hasp", "the bolt is shot", "a bar across the doors" | the door object's `lock` (or `doors[name].lock` in plates_meta for every shot on that plate) |
| "You rattle the door — locked", "It won't budge" | step `try_door` (rattles against the lock, never opens it) |
| "The dead push, the chain goes tight, arms through the gap" | `lock.strain` windows (+ `lock.arms`: the barricade pass's `gap_arms` in the gap the lock allows) |
| "You fumble the keys", "the wrong key", "the keys drop" | step `unlock` with `fumble` / `drop` |
| "You wrap the chain and snap the padlock" | step `chain_up` |
| "Slide the bolt", "drop the bar in its brackets", "lift the bar off" | steps `slide_bolt`, `bar_door` (`off: true`) |
| "Bolt cutters", "shoot the lock off", "pry the hasp", "kick it in", "shoulder it" | steps `cut_lock`, `shoot_lock`, `pry`, `kick_in`, `shoulder_door` |
| "He picks the lock", "punch in the code" (wrong first) | steps `pick_lock`, `keypad` (`wrong: n`) |

Engine: `channel/h2/src/stage/99v_locks.js` (mount hooks `locks`, wraps the draw of OBJ `hinge` / `slidedoor` / `rolldoor`,
`H2Stage.LOCKS`). No rig module (poses are built for the lock's height; props `key_ring`, `bolt_cutters`, `crowbar` / `halligan`, `pistol`
exist). Reuses: the restraints pass's chain (`H2Stage.RST.CHAIN` look, `RST.chainD` for the door chain's span — a chained gate and a
chained prisoner are the same chain; this branch merges claude/engine-restraints), the barricade pass's `gap_arms` (arms through the gap), E034's `keypad` object (the legible keypad), `gunfire` + `bullet_hit`
(the round at the padlock). **Everything is opt-in at any motion level: a door without a lock draws exactly as before.**

## The lock

```json
{ "type": "hinge", "door": "gate_l", "open": 0, "insidePlate": "island_gate_open_day",
  "lock": { "kind": "chain_padlock", "with": "gate_r", "state": "locked", "at": [0, 0.68], "size": 2.8,
            "strain": [[0.6, 6.2]], "arms": { "n": 3 } } }
```

- `kind` — `padlock_hasp` (hasp strap on the leaf over a staple on the jamb, a padlock through it) · `chain_padlock` (a chain wrapped round
  the two free edges of a double gate — `with` — or round one edge and the post, a padlock at the bottom) · `bolt` (a barrel bolt on the
  leaf sliding into its keeper on the jamb) · `deadbolt` (a key cylinder; the slot turns when it is worked) · `door_chain` (a door security
  chain from a plate on the frame to a knob in its track) · `crossbar` (a bar in U-brackets across the door, or across both leaves with
  `with`) · `zip_handles` (a zip tie / `by: "rope"` / `by: "belt"` round the two handles of a double door — `with` needed) · `keypad`
  (E034's steel keypad on the wall beside the door + a maglock bar with a red / green LED).
- `state` — `locked` (default) | `unlocked` | `broken`. A shot that does not write it starts where the previous shot of the same place
  ended (`stage.lock_carry`, written by `carry.mjs` — below).
- `side` — `out` (default: the face the camera sees; the hardware is drawn) | `in` (the far side: not drawn on a solid door; drawn faded
  on a see-through gate with `see: true` / `seeThrough`). The lock still holds either way.
- `with` — the other leaf of a double door / gate (chain_padlock, zip_handles, crossbar): both leaves are held, both rattle.
- `len` (m) — the chain's / tie's slack: how far it lets the door open (chain_padlock 0.14, door_chain 0.10, zip 0.04). The other kinds have
  a fixed play of a few mm (the door only jolts). The chain hangs slack while the door is shut and goes taut as the door reaches that limit
  (measured by how far the door is into its play, not by screen distance).
- `at: [e, w]` — where the hardware sits on the leaf: `e` = fraction of the leaf's width from its FREE edge (negative = past it, on the jamb),
  `w` = fraction of its height down the free edge. Defaults per kind (padlock / bolt about the middle, door_chain at a third, crossbar the
  middle). **Put it at chest / hand height of the figures on that plate** (a 3.5 m painted gate needs `w` ≈ 0.68, not 0.5).
- `size` — cartoon scale of the hardware (2 = default: a padlock reads at figure scale). Match a painted lock with it.
- `strain: [[t0, t1, force?]]` — the dead (or a crowd) pushing / pulling: while LOCKED the door jolts to its limit and back (shake, rattle
  foley, the chain taut); if it is unlocked / broken while a strain is on (or a strain starts after), it BURSTS open to `burst` (0.9).
  The door object may carry `strain` too.
- `arms: { n, faces?, actors?, side?, at?, until? }` — from the first strain, the dead's arms through the gap (OBJ `gap_arms`, shape slit,
  on this door / both leaves). Arms show only where the gap is visible: a leaf swinging toward / away from the camera opens a thin slit.
- `changes: [[t, state]]` — a state change nobody on screen makes (someone off-frame unbolts it).
- `painted` — the plate already shows this hardware (AI plates often paint a chain + padlock):
  - `true`: behaviour only — nothing is drawn (fine while it stays locked and shut; the painted lock moves with the leaf texture);
  - `{ patch: [{ poly, from: [dx, dy] }] }`: the painted hardware is COVERED by the plate copied from an offset (a clean stretch of the same
    mesh / panel — keep the offset a whole number of mesh cells and along the posts so bars line up), each piece cut by the leaf it lies on
    and moved with it (the part between / beside the leaves stays put); the engine's hardware is drawn over it from the first frame, so it can
    be unlocked, cut, shot, dropped. Measure the polys with `plate_zoom.py` like a door. Example: H2-E018 island_gate_day
    (`_demo/locks_gen.mjs` `GATE_PATCH`: below the rail from 100 px up, above it from 40 px up, the rail strip from the side).
- `code` — keypad code (default "4071").

The door's `open` keys stay the planner's: the engine holds them at the lock's limit while it is locked (a jolt at the limit when the
written curve pushes past it — but write a `strain` for that, the gate flags OPEN otherwise), eases the door from its limit when it is
unlocked, and bursts it open on a breach. A locked door with hardware draws just above the plate's own cut-outs OF its leaf (the leaf / glass
occluders an episode cut for the dead behind it), so the hardware shows; frames and posts beside it keep their order. The walk-to spot of
every step stands IN FRONT of that depth.

## Steps (on the actor; `door` names the door — either leaf of a pair; one locked door in the shot = `door` may be left out)

The engine walks him to the lock first when he is not there (a walk over 2.6 s is warned: bring him closer), turns him to it, builds the
pose for the lock's height (standing / bent / crouched), takes the prop and gives the old one back after. The step's `t` = hands on the lock.

| Step | Fields | What it does |
|---|---|---|
| `try_door` | `dur` (0.9) | hand on the handle, yanks: a locked door rattles at its limit (no burst); an unlocked one does nothing — write `open` |
| `unlock` / `lock` | `key` ("key_ring" / "key" / "key_card"), `fumble` (wrong keys: n × 0.62 s, hands shaking), `drop` (the keys fall at the first try, he stoops for them: +1.05 s), `dur` (0.75) | key ring in hand, key in, turn: the padlock pops open on its staple / the chain slips off the gate into a heap at its foot (chain_padlock), the deadbolt's slot turns. `lock` on a chain_padlock = `chain_up` |
| `slide_bolt` | `to` ("locked" / "unlocked", default the other), `dur` (0.35) | hand on the knob, the bar slides into / out of its keeper |
| `chain_up` | `dur` (2.2) | both hands wrapping the chain round the edges loop by loop (the free end runs to his hand), the padlock snaps: locked |
| `bar_door` | `off` (lift it off), `lean` (false: the lifted bar is not leant by the wall), `dur` (0.9) | the bar carried in both hands into its brackets (it leans by the wall before / after) |
| `keypad` | `code`, `wrong` (n wrong codes first: red LED blinking, reject beep) | finger on each key in turn (keys light, digits on the screen), green tick, maglock clicks: unlocked. **For a legible code cut to an insert**: a `keypad` object `w: 520, hud: true` with the same `code` / `keys` |
| `pick_lock` | `dur` (3.0) | crouched at the lock, two picks in the keyhole jiggling: unlocked (keyed kinds only) |
| `cut_lock` | `dur` (1.0) | bolt cutters (open, then squeezed) along the forearms with the jaws at the chain / shackle / tie: snap, the lock / chain / tie falls (broken) |
| `shoot_lock` | `gun` (pistol when he holds none), `dist` (70 figure units), `keep` | aims, one round at the padlock (`gunfire` + a metal `bullet_hit`: sparks), ricochet; the padlock / chain drops (broken). The door does not open by itself |
| `pry` | `tool` ("crowbar" / "halligan" / "pry_bar"; the one in hand), `heaves` (3), `dur` (1.6), `ajar` (0.06) | tool tip on the hasp / jamb, heaves (the door jolts each), the hasp tears off with splinters, the door pops ajar |
| `kick_in` / `shoulder_door` | `kicks` / `hits` (2), `every` (0.85), `open` (0.85) | each kick / shoulder slams the door (bang + shake); the last one breaks the jamb (dry splinter burst — never more) and the door bursts open. Use on a door that opens AWAY from him |

(`shoulder` was already a step — helping someone walk, motion 29 — so the door one is `shoulder_door`.) Breach steps break any kind
except: cutters do not cut a deadbolt / bolt / keypad / crossbar, a round does not open a keypad / crossbar, a key does not open a bolt /
crossbar / zip / door_chain — the gate flags them (STEP).

## Sound (engine events, `pipeline/h2/foley.mjs`, FOLEY_V 13)
`H2Stage.LOCKS.events(S)`: key jingle (`lk-jingle`), key turn (`lk-turn`), wrong key (`lk-fumble`), keys dropping (`lk-keys-drop`),
bolt (`lk-bolt`), padlock snap / open (`lk-snap` / `lk-unsnap`), chain wrap (`chain-rattle`), a locked door rattling (`lk-rattle`) or a
chained gate (`lk-gate-rattle`) — one per strain jolt, ≥ 0.42 s apart —, the round's ricochet (`lk-ricochet`), cutters (`chain-cut`), a
jamb splintering (`lk-splinter`), a crowbar (`lk-pry`), picks (`lk-pick`), keypad beeps / ok / reject / maglock (`lk-beep` / `lk-ok` /
`lk-bad` / `lk-maglock`), a bar dropped home (`lk-bar`), the lock / chain falling (`lk-fall` / `chain-release`), kicks (`door-slam`,
`door-slam-metal`). Kit: `node pipeline/foley-kit.mjs --only lk-`. Never cue these by hand.

## Continuity and the gate
- `carry.mjs` (h2-merge, cast.json `carry: 1`): the state each locked door ended a shot in is written into the next shots of the same plate
  and scene as `stage.lock_carry` (`_auto`; re-made every merge). A shot's own `lock.state` wins.
- `node pipeline/h2/lock-check.mjs <ep dir> [--part N | --file … | --demo …]` (h2-merge runs it; `h2/lock_check.json`):
  OPEN (written open past the lock while locked, no strain / unlock / breach) · STATE (the door starts a shot in another state than it
  ended the last one of the place) · KIND (the hardware changes between shots) · THRU (an actor walks through a locked doorway) · GAP (a
  hand-written gap_arms slit on a locked door wider than the lock lets it open) · STEP (a step that does not fit the lock) · WARN (engine
  warnings, also in validate). Demo catalog shots carry `cut` so they do not count as one place.

## Limits (2026-11-24)
- Roll shutters: `padlock_hasp` (rail to a floor staple) and `bolt` (a drop bolt) only; `painted.patch` is not supported on them; no demo
  plate in H2-E018 has a shutter (checked in code, not in a preview).
- Vehicle doors: not covered (no measured vehicle doors; a car's central locking is a later pass).
- A door that swings toward / away from the camera shows its chain gap as a thin slit: the arms through it barely read — stage the
  strain on a door seen more side-on, or show the arms in a reverse shot.
- `side: "in"` hardware on a solid door is never drawn, even when the door is open far enough to see its far face.
- The hardware is drawn in the door's own group: it takes the door's night tint, but not motion-29 rim lights.

## Demos (engine check)
`episodes/H2-E018_teacher_zombie/h2/_demo/locks_gen.mjs` → `locks_gate.json` (a chained double gate with the painted chain patched out:
try + unlock with a wrong key and dropped keys under pressure, a strain by three dead, bolt cutters, a round), `locks_doors.json` (a door
chain holding the dead with arms through the gap, a bar dropped into brackets, a painted padlock (behaviour only), a deadbolt kicked in,
a padlock picked, a keypad with one wrong code, a hasp pried off), `locks_more.json` (double fire doors zip-tied then cut while the dead push
— they burst —, the same doors barred, a bolt shot home, a sliding yard gate chained to its post by hand while the dead come). Previews
`node pipeline/h2/preview.mjs episodes/H2-E018_teacher_zombie --file h2/_demo/locks_<name>.json --tag locks_<name>`; gate
`node pipeline/h2/lock-check.mjs episodes/H2-E018_teacher_zombie --demo episodes/H2-E018_teacher_zombie/h2/_demo/locks_<name>.json`.
Regress set `lk_check`.

## Hinged doors and gates — `hinge` box form (engine pass 2026-10-21)

(moved here verbatim from the core `H2_SHOT_GUIDE.md` on 2026-12-01.)

**Engine pass 2026-10-21 (after H2-E005) — use these instead of the old workarounds:**
- **Hinged doors and gates**: `{ type: "hinge", kind: "door"|"steel"|"field_gate"|"bars", x, y (hinge foot), w, h, side: 1|-1
  (which way the free edge lies), open: [[t, 0..1]] (0 shut → 1 swung ~85°), toward?: true (swings toward the camera),
  color?, shake?: [[t, dur, amp]], z? }` — sorted with the actors (people walk in front of / behind it). Two leaves = two
  objects. Over a gate painted shut, cut the painted one out of the shot's frame or cover it.
