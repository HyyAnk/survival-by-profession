# Brief: build one City Kit model

You are building ONE 3D building model for the World Atlas of the channel "Survival by Profession" (H3, three.js).
A model is a small code file that draws a building with a fixed kit of primitives. Work in
`F:\1a Cursor Project\Survival by Profession`.

**Read first (all short):**
1. `docs/world-atlas-models.md` — the rules (frame, scale, kit API, gate, look).
2. `channel/atlas/kit/models/shopfront_walkup.mjs` — the approved sample; copy its structure.
3. Look at `channel/atlas/kit/preview/shopfront_walkup.png` — the level of detail and the look to match.
The API table and the palette slots are in §5 of the rules; read `kit.mjs` only if a call behaves unexpectedly (and say so
in the report).

**Your model:** `<ID>` — or, if none was given: run `node pipeline/atlas/model-check.mjs --board` and take the first
`free` id with the lowest `pri`. What it must be is the `for` text of that id in `channel/atlas/kit/wanted.json`.

**Steps:**
1. Create `channel/atlas/kit/models/<ID>.mjs` with `status: 'wip'` and your name in `author` (this claims it; if the file
   exists, stop and pick another id).
2. Write `meta` (parameters with ranges, ≥ 3 samples that show the range) and `build(k, p)`.
3. `node pipeline/atlas/model-check.mjs <ID>` until `OK`.
4. `node pipeline/atlas/model-preview.mjs <ID>` → open `channel/atlas/kit/preview/<ID>.png` and judge it against §7 of the
   rules: does it read at a glance, is the door right against the 1.83 m figure, do all six city colours work, does the far
   LOD keep the silhouette — and above all the VARIETY ROWS: sixteen seeds must look like sixteen different buildings of one
   street, not one template (owner rule, stated twice): several whole styles, rooflines that step up and down, a written name
   on about one in five. A generic building that passes the numbers but still looks like one recipe is not done. Fix and render again (two or three rounds are normal).
5. `node pipeline/atlas/model-preview.mjs --street` → look at `channel/atlas/kit/preview/street_BEL.png`: your model among
   all the others. If it is not picked up there, say so in the report (the street mix lists the ids it uses).
6. Set `status: 'review'`.

**What the owner rejected three times (2026-12-09) — design against it from the first line:**
1. *Every building is a box.* Break the box: L and U plans, a lower wing, set-back upper floors, a tower or turret
   (`k.cyl` + a cone), a chamfered or rounded corner, a recessed entrance, a porch, a courtyard gap, things that stick up
   past the roofline.
2. *Heights are all alike.* Use the whole range the type allows and make the seed move it: different floor heights, a
   taller element, a one-storey part beside a tall one.
3. *Facades are bare — no life.* Fire escapes, external stairs, flower boxes, window air units, roof plant, aerials and
   dishes, blank billboards and hoardings (never letters), bins, crates, benches, canopies, loading docks, lamps on the wall.
4. *Boxy cars and trees.* Round and soft things are built from `k.limb`, `k.ball`, `k.profile`; vehicles, trees, lamps,
   benches come from `k.place('street_kit', at, { piece: 'car' | 'tree' | … })` — never your own box version.
5. *One recipe repeated.* Several whole styles per model, not one composition with shuffled trim; a written name on about
   one building in five at most.

**Hard limits:** edit only your own model file. Never edit `kit.mjs`, `palette.json`, `wanted.json`, other models, the atlas
or the H3 engine — if the kit lacks something you need, say so in the report instead of working around it. No text or
logos in the model. No commit, no push.

**Report (short):** model id · the full path of the preview sheet · triangles near / mid / far · what each parameter
changes · weak spots you see · anything you needed from the kit and did not have.
