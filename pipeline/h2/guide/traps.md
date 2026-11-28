# Trap kit — set, wait, trigger (2026-11-29, no motion level)

Traps the engine works out by itself: you place the trap and plan the walks; the engine finds who walks through it and when, and plays
the result — the cans ring and the dead one trips and gets up, the dead are stopped at the stakes and pound on them, the pit cover gives
way and the dead one drops out of sight. Engine `channel/h2/src/stage/99zg_traps.js`; foley automatic (`H2Stage.TRAPS.events`).
Opt-in: a shot without a `trap` object draws exactly as before. (The older hand-timed `tripwire` / `noise_trap` objects of set-pieces.md
still work; use this kit for new shots.)

## OBJ `trap`

```json
{ "type": "trap", "id": "w1", "kind": "wire", "from": [1150, 850], "to": [1185, 995], "owner": "y" }
```

| kind | keys | what happens |
|---|---|---|
| `wire` | `from`, `to` (two FLOOR points — the line across the path), `alarm`: `"cans"` (default) · `"bells"` · `false`, `trip` (true) | a thin wire at ankle height with cans / bells hanging on it. Someone walking through it: the wire jolts, the cans swing and ring (sound rings, foley). A dead one trips: falls forward, gets up 1.5 s later and goes on to where it was going |
| `stakes` | `from`, `to` (floor points), `h` (m, 1.1), `face` (±1: the side the points face — default toward the first dead one) | a row of sharpened stakes lashed to a bar. A dead one walking into it stops short of the points and pounds on it (`z_bang`), the stakes shake; it stays held there |
| `pit` | `x`, `y` (the centre on the floor), `w` (m, 1.6), `cover` (true: planks + leaves), `stuck` (false) | a dark hole (its cover until it breaks). The first dead one over it: the cover gives way, it drops below the near rim (the floor in front is cut from the plate and hides it) and is gone; `stuck: true` = it sticks half in, arms reaching |
| `lure` | `x`, `y`, `what`: `"radio"` · `"clock"` · `"chimes"`, `sound` (t \| `[[t0, t1]]`, default: from when it is set to the end), `every` (s, 0.9), `r` (m, 14) | the thing making the noise, with sound rings on each beat. In a stealth shot (an `aware` dead one, `stage.aware`, `stage.stealth`) every beat is a noise the aware dead hear and come to |

Common keys: `owner` (an actor key that never sets it off), `victims`: `"dead"` (default) · `"all"` (the living fall too), `trip: [t…]`
(wire / lure: set off at these times as well — a crowd, something off screen), `hits: [t…]` (stakes: shaken), `break: t` (pit),
`at`, `until`.

## Steps

- **`set_trap: "<id>" | { trap, dur? (2.2) }`** — the actor walks to the trap (when more than 0.6 m away), kneels, its hand works at the
  anchor (the wire's `from`, the stakes' `from`, the pit's near rim, the lure); the trap appears as it is set (the wire pays out from
  `from` to `to`, the stakes go in one by one, the cover is laid, the lure switches on at the end). A trap set in the shot cannot be set
  off before it is done.
- **`step_over`** (cast-items, existing) — a careful high step: a wire stepped over stays quiet.

## How the engine decides

- It samples every actor's FINAL path (after the stealth simulation and every other pass) every 0.05 s: crossing the wire / stakes
  line inside its ends, or stepping onto the pit's oval.
- Only the dead react (unless `victims: "all"`); a living actor walking through a wire / into a pit / through the stakes is a validate
  warning (`trap:`) — give it a `step_over`, a path round it, or make it the owner.
- A held / fallen dead one's later walks are dropped (a tripped one's come back after it is up).
- Noise reaches the stealth simulation only in a shot that already has aware dead (a wire's alarm 12 m, without cans 4 m; a lure `r`).
  Without `aware`, plan the dead's walks to the trap yourself — the kit never changes who walks where.
- Crowds do not set traps off by themselves: write `trip: [t…]` for a crowd running into a wire.

## Planning

- Set the trap on screen once (`set_trap`) — the payoff shot later in the scene shows it waiting, then working.
- Lines across the walk: a wire from the far floor to the near floor (a slant into the depth) reads best; keep the ends on the floor
  the walk uses (`plates_meta.walk`).
- Every trap kill is still a head blow (owner rule): stakes HOLD, a pit takes the dead out of the scene, a wire only buys time.
- Foley is automatic: rope tie (setting), cans ring, stakes rattle, cover crash + the drop. A lure's own sound (radio static, an alarm
  clock) goes in the shot's `sfx`.

Demo: `episodes/H2-E030_unemployed_zombie/h2/_demo/traps_demo.json` (plate `kitchen_day`: `tr_wire` set + trip, `tr_stakes` two dead
held, `tr_pit_lure` a covered pit on the way to a radio).
