# H2-E046 Pass — Riot Police, Water Cannon, Canal Lock & Set-Pieces (opt-in)

Modules: `channel/h2/src/rig/99zza_e046_riot.js` · `channel/h2/src/stage/99zza_e046_riot.js` (2026-12-07, 100% **opt-in**, no motion level bump). Shots and cast without these keys render byte-identically to before.

---

## 1. Rig Props & Poses

### `riot_shield` `{ scorch, crack }`
- `scorch?: true | "#hex" | { color }` — adds a diagonal petrol-bomb soot scorch and amber heat-char edge clipped strictly to the shield face (also works with `lying: true`).
- `crack?: true | number | [t0, t1]` — rim-to-rim jagged fracture + bright polycarbonate glint across the scorched zone. `true` draws it static from `t = 0`; a timestamp `t0` or `[t0, t1]` animates crack propagation with an impact flash.

### `PROPS.windlass` `{ color?, sleeve?, lying? }`
- L-shaped canal lock crank iron (wooden handle sleeve, 90° forged throw, tapered square spindle socket). `lying: true` lays it flat on a wall/ground; held automatically by Step `crank_paddle`.

### `PROPS.evidence_bag` `{ inside?, tag? }`
- Opt-in clear forensic zip-lock bag enhancement when `inside` is set (`"machete"`, `"knife"`, `"pistol"`, or generic metal blade silhouette) plus an optional red/custom evidence tag (`tag: "#c8322a"` or `true`, default `#c8322a`). Omitting `inside` preserves the existing brown evidence bag untouched.

### Poses & Cycles
- `POSE.lock_sit` — sitting astride a projecting canal lock balance beam (lean forward, hands braced near the beam).
- `POSE.crank_paddle` — upright two-hand grip on a windlass handle.
- `CYCLE.crank_paddle` — continuous two-hand cranking orbit around the canal lock paddle spindle.

---

## 2. 3-D Police Vehicles (`water_cannon` & `riot_van { mesh: true }`)

### `vehicle` `kind: "water_cannon"`
- 3-D Motion-24 white armoured police water cannon with protective cab windshield grille, rear water tank sight-glass gauge, roof monitor turret, high-pressure water jet, optional front crowd-barrier plough (`ram_barrier`), and crowd/climber sweeping.
- Options:
  - `pan?: deg | [[t, deg]]`, `elev?: deg | [[t, deg]]` (or `aim: [pan, elev]`) — turret traverse and elevation.
  - `jet?: true | [t0, t1] | [[t0, t1], ...]` — active high-pressure white stream + dynamic projectile arc + impact spray cone and splash foam (`jet_speed`, `jet_grav`, `jet_dur`). Emits `spray-ext` foley.
  - `tankLevel?: 0..1 | [[t, v]]`, `gauge?: false` — sight-glass water level readout on the side tank.
  - `ram_barrier?: true` — angled steel crowd-barrier plough with warning chevrons across the front bumper.
  - `grille?: false` — set `false` to omit the cab windshield mesh grille (on by default).
  - `plow_crowd?: true | { radius?, style?, dur?, from? }` — knocks down crowd members along the vehicle's swept bumper path.
  - `water_sweep?: true | { radius?, crowdRadius?, crowd? }` — sweeps bonnet/roof `climbers` off adjacent vehicles (`splash-body`) and knocks down crowd members hit by the jet arc.
  - `tip?: { at, dur?, dir?, to?, push?, done? }` — 3-D rollover onto its side (`cabin-crash` + `dust-rumble`).
- Seats: `"driver"`, `"pass"`, `"roof"`, `"bonnet"`.

### `vehicle` `kind: "riot_van"` (`mesh: true`)
- Legacy 2-D `riot_van` without `mesh: true` is **100% untouched**.
- Pass `mesh: true` to promote to the 3-D Motion-24 white armoured police riot van with blue roof beacons, optional `ram_barrier: true`, `grille` (`false` to omit), `door`/`doors`, `plow_crowd`, `tip` (3-D rollover onto its side), and `cage`:
  - `cage?: true | { count?, color? }` — steel rear mesh partition + shadowed inmate/dead silhouettes pressing against the mesh.
- Seats: `"driver"`, `"pass"`, `"back"`, `"roof"`, `"bonnet"`.

### Vehicle `climbers` & `"bonnet"` Seat
- Add `climbers: [{ actor?, who?, at, zone: "bonnet" | "roof", dx?, dy?, dz?, swept_at? }]` on any 3-D vehicle (`water_cannon`, `riot_van`, `van`, `car`, `suv`, `pickup`, `truck`, `bus`).
- Dead (or named actors) scramble onto the hood (`"bonnet"`) or `"roof"` at `at` and are blasted/tumbled off cleanly at `swept_at` (or automatically when a `water_cannon` with `water_sweep` crosses them).

---

## 3. Free `prop` `stand: true`
- On `OBJ.prop`, `stand: true` (or `{ base?, lean? }`) keeps props such as `riot_shield`, `windlass`, `splitting_axe`, `riot_baton`, or `jerrycan` standing upright/leaning on the floor at `(x, y)` (depth-sorted) instead of `lying: true`.

---

## 4. `OBJ.canal_lock`, `beam.crush` & Step `crank_paddle`

### `OBJ.canal_lock`
- Stone canal lock chamber: `{ id, type: "canal_lock", x, y, w?, h?, farW?, water: y | [[t, y]], gates?: { near, far }, beam?: { swing, crush?, side?, len?, seat? }, paddle?, paddlePos?, boat?, boats? }`.
- Syncs any linked `boat` (`boat.lock: id` or `lock.boat / boats`) to `canal_lock.water(t)` seamlessly across lock rises/drops.
- Mitre `gates` (`near`, `far`) accept `0..1` or keyframe arrays; projecting balance `beam` supports sitting (`beam.seat` / `lock_sit`) and pushing/swinging (`beam.swing`).
- `beam.crush`: `{ actor, t, hand?: 0|1, freeAt?, dur? }` — swings the beam onto the masonry stop, locks the actor's hand via `HOOKS.onJoints` at `t` until `freeAt`, triggers `hurt`, and emits `e40-gate-slam` + `hurt-m`.

### Step `crank_paddle`
- Actor step `{ t, crank_paddle: lockId | { lock?, dur?, rate?, turns?, paddleTo?, hand?, pose? } }` equips `PROPS.windlass`, drives `CYCLE.crank_paddle`, pins the cranking hand to the lock's paddle spindle orbit (`HOOKS.onJoints`), animates `canal_lock.paddle`, and emits `e40-ratchet` + `e40-river-roar` foley.

---

## 5. Translucent Murky Water (`floodwater { murk: true }` / `OBJ.water_murk`)
- Drawn **over** submerged vehicles and actors (`over: true` depth): layered brown murky fill (`alpha`), subtle animated surface ripples, submerged hull glint, and passing boat shadow (`boat: id` or `shadow: [[t, x0, x1]]` / `shadowAlpha`, `shadowH`).
- Use either `{ type: "floodwater", murk: true, area: ... }` or `{ type: "water_murk", ... }`.

---

## 6. Overturned Bus (`bus { overturned: true }`) & Step `fall_through { roof: true }`

### `bus` `{ overturned: true }`
- Places an `overturned: true` `bus` already lying on its side at `t = 0` with clean exposed `"roof"`, `"roof2"`, `"roof3"` seating spots along the upper side flange and `"climb"` / `"climb2"` spots for scaling dead (non-`overturned` buses remain untouched).

### Step `fall_through { roof: true }`
- Actor step `{ t, fall_through: { roof: true, depth?, dur?, dx?, pose?, land?, hole?, hide?, cut?, hurt? } }` consumes `fall_through` cleanly (without triggering `glass_burst`), renders a dark jagged plywood breach (`wood_break`) with flying splinters at floor level, drops the figure through to `y + depth`, and emits `cp-creak` + `cp-crash-wood` + `fall-wood` foley.
