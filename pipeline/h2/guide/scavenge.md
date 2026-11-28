# Scavenge kit — rummage, pack, unpack, count (2026-11-28, no motion level)

Lục tủ / kệ / thùng, vơ đồ vội khi zombie tới, bày đồ ra bàn đếm. Shelves, crates and bags hold REAL things that thin out as a hand
takes them one by one; the hand travels to each thing (a crouch for the bottom shelf or a crate, a bend for a table, an arm up for the
top shelf), the figure side-steps along a long shelf, things go into the backpack / a bag / onto a table in a row, junk is flung aside,
things are knocked off in a hurry. Engine `channel/h2/src/stage/99ze_scavenge.js`; foley automatic (`H2Stage.SCAV.events`). Opt-in: a
shot without a `stash` object and these steps draws exactly as before.

## OBJ `stash` — where the things are

```json
{ "type": "stash", "id": "cr", "kind": "crate", "x": 1180, "y": 1000, "items": ["can*3", "tin*2", "bottle", "pills", "battery*2"], "mix": true }
```

| key | meaning |
|---|---|
| `id` | the name the steps use |
| `x, y` | the FLOOR point it stands on (sets the scale: things are drawn at their real size in metres) |
| `kind` | `painted` (default: things on surfaces painted in the plate) · drawn by the kit: `shelf` (metal shelving, 4 boards) · `table` (folding table) · `crate` · `box` (cardboard, flaps open) · `duffel` (open bag lying) · `kind: "backpack"` (a pack standing on the floor, flap back) |
| `shelves` | painted mode: `[[x0, y, x1], …]` each shelf's / table top's FRONT edge in plate px — things stand on it, filled left → right, then the next line |
| `items` | `["can*6", "bottle*2", "med_kit", …]` — kinds: `can`, `tin`, `bottle`, `jug`, `jar`, `box`, `med_kit`, `pills`, `battery`, `rice_bag`, `ammo_box`, `rope`, `torch`, `radio`, `matches`, `noodles`, `cloth`, `tool` |
| `mix` | shuffle the order · `seed` another arrangement |
| `w` | width in metres (drawn kinds) · `color` its colour |
| `layer` | drawn floor kinds sort with the figures by `y` (a figure in front hides it); `"back"` = always behind |

Every thing is one solid colour + a band, a bold outline, no text (H2 look rule). Things in a duffel or backpack stash are hidden until a
hand takes them out; a crate / box shows their tops over the rim; a bag swells a little with each thing put in.

**Painted shelves / cupboards**: paint the plate with the shelves EMPTY (or a `base` variant of the plate with them bare) where the scene
takes things — the kit draws the things the story needs; never lay drawn things over painted ones. A cupboard / fridge that opens = the
measured `hinge` door of the plate (`plates_meta.doors`) + a `stash` on its inside shelves.

## Steps

**`rummage { stash, take?, into?, pace?, toss?, spill?, hand?, dur?, walk? }`** — the hand takes things one by one:
- `take`: n (2) | `["med_kit", "can*2"]` (those kinds) | `"all"`
- `into`: `"back"` (default: over the shoulder into the backpack) · `"<stash id>"` — a bag / crate / box: in through its mouth; a table /
  painted surface: laid in a row · `"hand"` (the last thing stays in the hand)
- `pace`: calm (≈ 1 s a thing, the default) or rush (≈ 0.55 s, runs between spots)
- `toss: n` — junk pulled out first and flung aside over the shoulder (it lands with a small bounce and lies there)
- `spill: n` — a neighbour knocked off the shelf while grabbing (falls to the floor in front)
- `dur` — fit all the takes into this time · `walk: false` — never side-step (things out of reach stay out of reach)
- `hand` — 0 | 1 (default: the free one)

**`unpack { from?, to, items?, pace?, dur? }`** — out of the backpack (`from: "back"`, default; `items` = what comes out) or out of a bag
stash (`from: "<id>"`), laid on the `to` surface one by one in a row: the counting / sharing scene.

**`count_items { stash, n?, each? (0.4 s) }`** — the hand moves along the row of what lies there now, a small dip over each thing (add the
line's `say` / `chat` for the voice).

The figure faces the stash, side-steps (walk / run) to stand beside each thing, never inside a crate; a held prop keeps its hand (the
other one reaches). Side view is the reference: a figure seen from the front / back keeps its pose (no reach).

## Planning

- Vơ đồ vội under threat = a rush pace + toss / spill, started on the line that brings the threat in (act while narrating), a
  run out right after the last take. Calm stocktaking = `unpack` + `count_items`.
- The things are small: a wide shot reads the action (the crouch, the arm, the bag swelling); a full shot (figure 25–45 %) reads the
  things. Never a close-up only to show a can.
- Stand the actor on the stash's side it reaches from; a bag to pack into within ≈ 1 m of where it stands.
- One stash per piece of furniture; carry.mjs carries the actors, not the stash state — the next shot of the same place writes the
  stash with what is left.
- validate prints `scav:` warnings (no such stash, no room on a shelf / table, nothing to take).
- Foley is automatic: a pick (metal / plastic), into a bag (cloth), laid on a table, landing (can clatter / plastic / glass).

Demo: `episodes/H2-E030_unemployed_zombie/h2/_demo/scavenge_demo.json` (plate `shop_day`: `sc_crate_rush`, `sc_shelf_bag`,
`sc_unpack_count`).
