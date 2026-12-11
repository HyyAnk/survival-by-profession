# Item models — weapons, carried things, fixtures, vehicles (City Kit v2, 2026-12-09)

The City Kit (`docs/world-atlas-models.md`) builds the cities. Kit **v2** adds what the episodes need in the hand and on
the road: **items** — a model that is held, carried, pushed, opened or driven. They are code models written with the same
kit, checked by the same gate and judged on a preview sheet, so several agents (Claude Code, Antigravity) can build them in
parallel. Read the City Kit rules §3–§6 once (frame, API, palette, gate); this page says only what is different.

Sample to copy: `channel/atlas/kit/models/flashlight.mjs` — sheet `channel/atlas/kit/preview/flashlight.png`.
What to build: `channel/atlas/kit/items.json` (57 models, wave 1 = 24). Why these: `docs/model-wanted-props-vehicles-weapons.md`
(usage counted in 15 H2 episodes). Brief for an agent: `pipeline/atlas/ITEM_BRIEF.md`.

**H3 loader:** an item in a hand — `engine/items.js` (W7: cast `items`, attach by `grip_*`, lights at `light` points);
a vehicle placed in a scene with its joints on the timeline, riders on its `seat_*` anchors, hands on its steering wheel —
wave 6a (`engine/vehicle-geo.js`, `engine/motion-vehicle.js`, `docs/h3-architecture.md` "Wave 6a"). Still not done: live
pictures at `screen` / `page` points, colliders, placed props other than vehicles.

## 1. Files

| File | What | Who edits |
|---|---|---|
| `channel/atlas/kit/items.json` | the catalog: every item id, group, wave, variants with real sizes, required anchors / joints, states, what must read | atlas owner session only |
| `channel/atlas/kit/kit.mjs` | kit v2: `k.joint`, `k.grip`, `k.point`, item groups, budgets, `MIN_PART` | atlas owner session only |
| `channel/atlas/kit/palette.json` | v2: item slots (`items.clear`, `items.emissive`) | atlas owner session only |
| `channel/atlas/kit/models/<id>.mjs` | one item family per file (same folder as the buildings) | the agent that claimed it |
| `channel/atlas/kit/preview/<id>.png` | its sheet (generated; `item-preview.js` draws it) | generated |

**Kho 3D** (the owner's review dashboard): `Mo Kho 3D.bat` → http://localhost:4321 (`pipeline/atlas/item-gallery.mjs`): every
catalog entry with a live thumbnail and status, filters by status / group / wave, an orbit viewer with variant / state /
parameter / seed / LOD switches, joint sliders and a "play every joint" button, the 1.83 m figure, the anchors, the catalog
size check, a gate button, a sheet button, and **Duyệt** (sets `approved`) / **Trả về sửa** (sets `changes` + a note in
`channel/atlas/kit/review_notes.json`, which the next agent fixes first). It polls the models folder, so it follows the
agents live. Statuses: `wip` → `review` → `approved`, or `changes` → (fixed) → `review`.

```
node pipeline/atlas/model-check.mjs --board --items      # what is free / wip / review / approved (pri = wave)
node pipeline/atlas/model-check.mjs <id>                 # the gate: prints only problems
node pipeline/atlas/model-check.mjs <id> --stress=100    # random variants × states × seeds
node pipeline/atlas/model-preview.mjs <id>               # → channel/atlas/kit/preview/<id>.png
```

## 2. Frame, origin, scale

Metres, **Y up**, a figure is 1.83 m (head 0.43 m). Three kinds of origin (the catalog's `held` says which):

| Kind | Origin | Facing |
|---|---|---|
| **held** (`held: true`: weapons, torch, bottle, phone …) | the **main grip** = `grip_r` (or the catalog's `origin`, e.g. `grip_l` for the riot shield) sits at `[0, 0, 0]` | **+Z = where it points**: muzzle, blade tip, beam, bottle top when tipped. **+Y** = the item's top at rest; a cutting edge or striking face looks **+Y** |
| **ground** (crates, furniture, doors, ladders, vehicles) | centre of the footprint, on the ground (y = 0) | the front (the side a person uses, a vehicle's nose, a door's outside) faces **+Z**; +X is right seen from the front |
| **waterline** (boats: a `waterline` anchor) | centre on the water surface; the hull may go under y = 0 | bow at +Z |

Sizes in `items.json` are `[x, y, z]` of the whole thing at rest (first state, joints at rest). The gate allows ±25 % per
axis. Use real measurements: a pistol is 19 cm, a door 1.1 × 2.3 m, a sedan 4.6 m. A size that is wrong in the catalog
gets fixed in the catalog by the owner session, never by drawing a wrong object.

## 3. Kit v2 calls

| Call | What |
|---|---|
| `k.grip(name, pos, axis, palm)` | where a hand closes. `axis` = the handle's direction from the little-finger side to the thumb side; `palm` = from the handle toward the palm (right hand on a forward-pointing tool: `[1, 0, 0]`). Every `grip_*` anchor MUST use `k.grip` |
| `k.point(name, pos, dir, extra)` | a named point with a direction: `muzzle`, `eject`, `tip`, `strike`, `spout`, `light` (`{ kind: 'light', cone: deg }`), `flame`, `screen` / `page` (`{ kind: 'screen', size: [w, h], up: [x, y, z] }`), `seat_*`, `enter_*` … |
| `k.joint(name, { pivot, axis, kind, min, max, rest, empty }, () => { … })` | a moving part: everything drawn inside the callback moves with it. `kind`: `hinge` (degrees about `axis` through `pivot`), `slide` (metres along `axis`), `spin` (no end: wheels, rotors, drums). A joint opened inside another one's callback rides on it (a wheel spins inside its steer joint; a bolt pulls inside its lift). `empty: true` = the catalog asks for this joint but this variant does not move anything |
| `k.anchor(name, pos, facing)` | still works (yaw-only points, ground items) |

Parameters every item has: `variant: { list: [...] }` (every variant of the catalog), `state: { list: [...] }` (every state of
the catalog; `defaults.state` = the first one), `seed`. Add your own (`on`, `fill`, `level`, `length`, `optic` …) as the
catalog's `params` suggests. `build(k, p)` dispatches by `p.variant`; a family shares parts (one barrel builder for all
shotguns).

**Joint rules.** Call every `k.joint` at every LOD, outside any `if (k.lod …)` (the gate compares the joints of the three
levels); the parts inside may have any `lod`. Pivot = the real hinge line (a door's hinge edge, a lid's back edge, a
trigger's pin), so the part turns about the right place — check the "moving parts" row of the sheet.

### Names (use exactly these; the engine will look them up)

| Thing | Anchors / points | Joints (range at rest → far end) |
|---|---|---|
| guns | `grip_r` (firing hand = origin), `grip_l` (support hand on the fore-end), `muzzle` (dir +Z), `eject` (dir out of the port), `sight` (eye line), `shoulder` (butt plate), `sling_front` / `sling_back`, `mount_back` / `mount_chest` / `mount_belt` (stowed points, dir + axis, up = outward normal away from body), `mag_well`, `light` | `trigger` hinge 0 → 15°, `slide` / `charging` / `fore_end` / `bolt_pull` slide, `mag` slide (down out of the well, −0.15 m), `break` hinge 0 → 40°, `stock` slide 0 → 0.1, `cylinder` hinge 0 → 90° |
| melee / tools | `grip_r` (rear hand, knob end = origin), `grip_l` (front hand), `grip_carry` (balance-point / patrol carry grip, e.g. horizontal riot shield or mid-shaft carry), `mount_back` / `mount_chest` / `mount_belt` (stowed points), `strike` (where a blow lands, dir = the blow), `tip`, `back` | rarely: `jaw`, `jaws`, `loop` |
| containers | `grip_r` (handle / body), `spout` (dir out), `top`, `mouth`, `lift_l` / `lift_r` (two-hand lift) | `lid` hinge 0 → 110°, `cap` hinge / slide, `handle` hinge −80 → 80° |
| screens / paper | `screen` / `page` with `size` and `up` | `lid` 0 → 115° (laptop), `cover` 0 → 180° (notebook) |
| fixtures | `front` / `back` (where a person stands, 0.9 m out), `push`, `sit`, `lie`, `use`, `cover_front` / `cover_back`, `climb_*`, `rung_0 … rung_n` | door `leaf` 0 → 100° (opening away from `front` when `swing: 'in'`), `drawer_*` slide, `door_l/r` hinge |
| vehicles | `seat_driver`, `seat_front`, `seat_rear_l/r`, `enter_fl/fr/rl/rr` (where a person stands to get in), `light_head_l/r`, `light_tail_l/r`, `light_roof`, `exhaust`, `cargo` / `bed` / `trunk` | `door_fl/fr/rl/rr` hinge 0 → 70°, `hood` 0 → 60°, `trunk` 0 → 80°, `tailgate` 0 → 90°, `steer_fl/fr` hinge ±35° about Y with `wheel_fl/fr` spin INSIDE it, `wheel_rl/rr` spin, `steering_wheel` hinge ±450° |

## 4. States, variants, seeds

- **Variants** are the catalog's kinds (pump / double barrel / sawn-off). Each is a real, different object — not a recolour.
- **States** change the look of the same object: `worn` (scuffs to bare metal, faded colour), `rusty`, `dirty`, `dented`,
  `chipped` (a notch out of an edge), `cracked` / `scorched` (shield), `broken` (snapped / torn / leaf off), `open` /
  `empty` / `full`, `on` / `off` (emissive slots), and for vehicles `wrecked` (crumpled nose, broken glass, flat tyre),
  `burnt` (soot body, no glass, no tyres), `abandoned` (a door ajar, dust), `overturned` (bus). Sizes are checked in the
  rest state only.
- **Seed** picks colours and small dress (body colour, a strap, a sticker-free label band) — never the variant.

## 5. Levels of detail and budgets

| LOD | Used when | Item rule of thumb |
|---|---|---|
| 0 | close-up: a hand, a face behind a sight, a door handle | every part that reads in a close-up: trigger guard, rails, rivets as raised dots, knurled grip rings, tyre tread blocks |
| 1 | a full figure in the frame | the parts that read at 1/4 of the frame: stock, magazine, mirrors, handles |
| 2 | wide shot | silhouette only, same length / height (≥ 70 % of the near model's longest side) |

Triangle budgets (near / mid / far): **weapon 3 000 / 700 / 80 · item 1 600 / 400 / 60 · fixture 2 500 / 600 / 60 ·
vehicle 9 000 / 2 000 / 160 · vehicle_large 18 000 / 4 000 / 300**. Thinnest part: 2 mm (weapon, item), 6 mm (fixture,
vehicle), 1 cm (vehicle_large). The lod-2 parts are the same at every level (only `seg` / `detail` may change) — as in the
City Kit.

## 6. Look (owner rules that apply to items)

- **One solid colour per part**, from palette slots only. **Never text, numbers, logos, badges, unit codes, brand marks,
  warning stripes** — on a police car, an ambulance, a gun, a can. A label is a plain band of one colour. Readable text on
  phones, screens, notes and maps comes from the engine at the `screen` / `page` points (owner rule: always readable).
- **Round things are round** (`k.limb`, `k.ball`, `k.profile`): barrels, handles, wheels, bottles, cans, bags, hoses.
  A bag or a sack is soft (squashed balls, profiles), never a box with a handle.
- **Readable silhouette first**: a shotgun must read as a shotgun at LOD2, a carbine as a modern rifle, an axe as an axe.
  Real proportions beat detail.
- **No gore** (no blood on blades, no bodies in wrecks), no children in danger, nothing that breaks the channel limits.
- Clear parts (`glass_clear`, `glass_bottle`, liquids) render see-through; emissive parts (`screen_on`, `lamp_glow`,
  `light_red` / `light_blue` / `light_amber`, `flame`, `tail`) glow. A lit lamp = the emissive slot on the lens + a `light`
  point; the engine adds the beam.
- No coplanar faces (owner H3 rule, 8 mm): a part laid on another stands proud or is butted.

New item slots (palette v2): `gun_metal gun_black blade brass wood_stock wood_light rubber leather canvas olive tan rope fabric
plastic_red plastic_blue plastic_yellow plastic_orange plastic_green plastic_white plastic_black cardboard paper rust soot
glass_clear glass_bottle liquid_water liquid_fuel liquid_dark screen_on screen_off lens light_red light_blue light_amber flame`
— plus every City Kit slot (`metal`, `metal_dark`, `chrome`, `tire`, `car_1 … car_11`, `glass`, `glass_dark`, `wood`, …).

## 7. The gate (`model-check`) for items

Everything of City Kit §6 rules 1–3, 6, 9 (meta, determinism, slots, coplanar faces, anchors at every LOD), plus:

1. `meta.group` = the catalog's group; `meta.kit: 2`; `params.variant.list` ⊇ the catalog's variants; `params.state.list`
   ⊇ its states; `defaults.state` = its first state.
2. Every variant × every state builds without errors at the three LODs, inside the budget, nothing thinner than `MIN_PART`.
3. The rest-state size of each variant is within ±25 % of `items.json` on every axis.
4. Held items: the origin anchor (`grip_r`, or `origin`) is at `[0, 0, 0]`. Ground items: nothing below −3 cm, centred on the
   origin. Boats: anything below the waterline is fine.
5. Every anchor of the catalog (+ `anchors_by_variant`) exists; every `grip_*` is a `k.grip`.
6. Every joint of the catalog for that variant exists with the right `kind`; every joint moves at least one part (or is
   `empty: true`); joints are identical at the three LODs.
7. The far model keeps ≥ 70 % of the near model's longest side.

## 8. The sheet (what a person judges)

`model-preview <id>` draws: the hero at LOD0 + the item against the 1.83 m figure (held at hand height, or standing beside
it) · every variant · every state · every joint at its far end · the three LODs · the anchors (grips magenta with the handle
axis and a short green palm arrow, points blue with their direction) from both sides. Judge:
- Does it read at a glance as THAT object — and each variant as a different one?
- Is it the right size against the figure (a pistol in a hand, a door taller than the head, a car's roof at chest height)?
- Does each joint turn about the right place and stop at a believable angle? Does nothing fly apart?
- Are the grips where a hand would be, the muzzle / tip / spout exactly at the end, the seats where a body fits?
- Is LOD2 still the same silhouette? Do states look like the same object, worn or broken?

## 9. How to build one

Exactly City Kit §8 with the item catalog: claim a free id of the lowest wave (`--board --items`) by creating
`models/<id>.mjs` with `status: 'wip'` and your `author`; read its entry in `items.json` (variants, sizes, anchors, joints,
states, `must_read`); write `meta` + `build`; `model-check <id>` until OK, then `--stress=100`; `model-preview <id>` and
LOOK (2–3 rounds are normal); set `status: 'review'` and report. The owner sets `approved`. One agent = one model file; never
edit the kit, the palette, `items.json` or another model — ask for a missing slot, primitive or catalog fix in the report.
