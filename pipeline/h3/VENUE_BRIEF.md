# Brief: build ONE venue set (one subagent = one unit)

You build ONE place of the H3 world of the channel "Survival by Profession" (three.js, zombie world) as a FILM SET:
a building, shop or site where a 20–28 min survival story can be filmed room by room. Work in
`F:\1a Cursor Project\Survival by Profession`. You build only the unit you were given. You never build a second one:
the next unit gets a new agent.

**Read first (short):**
1. `docs/h3-venue-sets.md`: the program, the film-set standard (§4), who edits what (§5).
2. `docs/h3-hero-sets.md`, the sections "Building plans" and "Place-type kit: police station": how a plan, a room and
   its dressing work.
3. `pipeline/h3/compile/venues/police_station.mjs`: the v2 Pilot claim. Copy its module structure. The frozen v1 regression sample is `_police_station_v1.mjs`.
4. `.agents/rules/claude_feedback_part*.md`: the owner's look rules (variety, no z-fighting, bodies never through walls,
   no logos…).
5. Your unit: `node pipeline/h3/venue-board.mjs --unit <ID>`. This gives the sites, floors, the must-have rooms and the
   set pieces.

Read the engine sources only when a call behaves unexpectedly, and say so in the report.

**Steps:**
1. **Claim.** Create `pipeline/h3/compile/venues/<ID>.mjs` with `meta.status: "wip"` and `meta.author: "<your name>"`
   BEFORE any other work. If the file exists, stop unless the owner explicitly assigned this unit back with notes and the
   existing status is `changes`. In that case retain the source, update author and status to `wip`, and address the notes.
2. **Research.** Write `meta.research`: the rooms a real one of this type has, with real sizes, the zones (public / staff
   / secure), the circulation, the exits, and what each room holds. Write 10–30 lines, specific to the trade.
3. **Program.**
   - Every `must` room plus the rest the research found, each with rich `words` (6–12 phrases a script writer might use,
     US and UK variants).
   - Doors (kind, state, real sizes), windows on the outside walls, the entrance at the atlas anchor.
4. **Dress (`dress(api, ctx)`).**
   - Every room as the real working place: furniture, trade equipment, fixtures, consumables, clutter, wear. Follow the
     density and variety targets of §4.2.
   - Use the `api` parts. A prop that only this venue needs is drawn with the dressing parts in your file.
   - A reusable item (a weapon or a carried thing that stories will use in other places) goes into the report as a
     need. Never edit `items.json` or the kit.
5. **States and marks.** Write `states` (clean, abandoned, looted, barricaded, overrun) and `marks`: every survival spot
   of §4.4, each with an id and a one-line description.
6. **Check.** Run `node pipeline/h3/venue-check.mjs <ID>` (add `--state looted` and the others once the clean state is
   good).
   - Gates print only problems.
   - Look at the plan sheet and the contact sheets. Use a separate look agent for 3+ images when you have one.
   - Judge them against §4: does each room read at a glance as what it is, are the sizes right against the 1.83 m
     figure, is no wall left empty, do repeated rooms differ, can the camera see out of the building anywhere?
7. **Fix, at most TWICE** after the first check (owner rule). Then stop, even if it is not perfect.
8. **Hand in.** Set `meta.status: "review"` even when checks fail. Report every failure. Approval requires a fresh passing check. Report, short:
   - the unit id;
   - the full paths of the plan sheet and of the contact sheets;
   - the gate output (problems only);
   - every weak spot left: room · snapshot time · cause · suggested fix;
   - what you needed from the platform or the kit and could not do (needs).

**Never:**
- edit a file other than your unit file and your test episode `episodes/_venue_<ID>/`;
- edit shared generator / engine files (platform passes do that);
- write canon plans (`channel/atlas/sets/`);
- edit `atlas.json`, `items.json`, `venue_sets.json`, `.agents/`;
- run more than one `venue-check` at a time;
- start a full episode build or a render.
