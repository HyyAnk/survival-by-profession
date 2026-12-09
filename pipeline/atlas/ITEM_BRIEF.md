# Brief: build one item model (weapon / carried thing / fixture / vehicle)

You are building ONE item family for the channel "Survival by Profession" (H3, three.js): a small code file that draws a
weapon, a carried object, a fixture or a vehicle with the City Kit v2 primitives, with its grips, named points, moving parts,
variants and states. Work in `F:\1a Cursor Project\Survival by Profession`.

**Read first (short):**
1. `docs/item-models.md` — the item rules (frame + origin, `k.grip` / `k.point` / `k.joint`, names, states, LOD, look, gate, sheet).
2. `docs/world-atlas-models.md` §5 only — the kit primitives (`k.box`, `k.limb`, `k.ball`, `k.profile`, `k.poly`, `k.panel` …).
3. `channel/atlas/kit/models/flashlight.mjs` — the sample item; copy its structure.
4. Your entry in `channel/atlas/kit/items.json` — variants with real sizes, required anchors and joints, states, `must_read`.

**Your model:** `<ID>` — or, if none was given: `node pipeline/atlas/model-check.mjs --board --items` and take, in this order:
a model with status `changes` (the owner sent it back — fix it, see below), else the first `free` id of the lowest wave (pri).

**A model sent back (`status: 'changes'`):** the owner's notes are in `channel/atlas/kit/review_notes.json` under its id (the
entries with `done: false`). Fix exactly what they say (plus anything the gate finds), set `status: 'review'` again, and in
`review_notes.json` set `done: true` on the notes you fixed — touch no other entry of that file.

**Steps:**
1. Create `channel/atlas/kit/models/<ID>.mjs` with `kit: 2`, the catalog's `group`, `status: 'wip'` and your name in `author`
   (this claims it; if the file exists, stop and pick another id).
2. `meta.params`: `variant: { list }` and `state: { list }` exactly as the catalog, `defaults.state` = its first state, plus
   any parameter the catalog's `params` names; ≥ 3 samples (one per main variant). Then `build(k, p)` — one builder per
   variant, shared helpers for shared parts. Mass first (lod 2), then mid, then the close-up detail (lod 0).
3. `node pipeline/atlas/model-check.mjs <ID>` until `OK`, then `--stress=100`.
4. `node pipeline/atlas/model-preview.mjs <ID>` → look at `channel/atlas/kit/preview/<ID>.png` and judge it against
   `docs/item-models.md` §8: reads at a glance as that object, right size against the 1.83 m figure, every variant a different
   object, joints turn about the right place, grips / muzzle / tip / spout / seats exactly placed, LOD2 keeps the silhouette.
   Fix and render again (two or three rounds are normal).
5. Set `status: 'review'`. The owner reviews it in the Kho 3D dashboard (`Mo Kho 3D.bat`, http://localhost:4321) and either
   approves it or sends it back with a note.

**What makes a model fail review (design against it from the first line):**
1. *A stick or a box where the eye expects a shape.* Barrels, handles, wheels, bottles, cans and bags are round
   (`k.limb`, `k.ball`, `k.profile`); a car body is a side profile with a glass cabin, never a stack of boxes.
2. *Wrong proportions.* Measure from the catalog size; a stock, a blade or a wheel arch at the wrong scale reads as a toy.
3. *Joints in the wrong place.* A door that swings about its middle, a slide that moves the whole gun, a wheel outside its
   steer joint.
4. *Text or markings.* No letters, numbers, logos, badges, stripes or unit codes anywhere — a label is a plain colour band.
5. *Variants that are only recolours.* A double-barrel is not a pump shotgun painted brown.

**Hard limits:** edit only your own model file (and the `done` flags of its own notes in `review_notes.json`). Never edit `kit.mjs`, `palette.json`, `items.json`, `wanted.json`, other
models, the atlas or the H3 engine — if the kit lacks a primitive / slot or the catalog looks wrong (a size, a missing
anchor), say so in the report instead of working around it. No text or logos in the model. No commit, no push.

**Report (short):** model id · the full path of the preview sheet · triangles near / mid / far (worst variant) · what each
parameter changes · weak spots you see · anything you needed from the kit or the catalog and did not have.
