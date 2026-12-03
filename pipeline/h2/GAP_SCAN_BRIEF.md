# Engine gap scan — before any part is planned (owner 2026-12-03)

The owner wants new engine features whenever an episode needs them (no engine freeze). What cost time and tokens was finding the gaps
LATE: planners / reviewers met them after the parts were written (H2-E041 `review_notes.md`: no living→dead turn, the dead could not
climb a seat …), then an engine pass, then re-plan, re-review and look-fix rounds. This scan finds them up front so ONE batched engine
pass lands before planning.

**When:** after `run.mjs voice` (part-pack refuses an estimated timeline), plates may still be in progress. Agent type `h2-engine`,
READ-ONLY for this task: write only `h2/engine_gaps.md`; never touch the engine, parts, plates or cast.

**Read (and only this — token budget):**
- the locked script `episodes/<ep>/source/*_script_final.md` (and `<ID>_layout.md` if there is one), skimming for staging;
- `node pipeline/h2/part-pack.mjs <ep> --part N` for each part (scenes, `% CAST`, `% STAGE`, the clauses) — pipe through `| tail -n 200`
  if long; never dump shots.json;
- to check whether the engine can already do something: `node pipeline/h2/guide-find.mjs <name>` and `grep -i <word> pipeline/h2/ENGINE_INDEX.md`
  (40 KB index); never read rig.js / stage.js / whole guide modules;
- `pipeline/h2/H2_BACKLOG.md` and the last episode's `h2/review_notes.md` for gaps already known but still open.

**What counts as a gap:** an action, transformation, prop, vehicle, animal, set piece, crowd behaviour, environment (water, fire, weather,
dark, height) or camera move that a scene needs and the engine has no name for — or has, but not in the way this scene needs (say
how). Not a gap: anything a planner can stage from existing steps, poses and objects; a weak spot of taste.

**Write `h2/engine_gaps.md`** — one checklist line per gap, most-used first (engine-gaps.mjs reads `- [ ]` / `- [x]`):

```
# <ID> · engine gaps (scan <date>)
- [ ] P3 · Day 11 cabin · sh_s3_020–sh_s3_031 · need: a living passenger turns IN the seat (stays seated) · closest: `turn` (standing only) · proposal: `turn { seated: true }` opt-in · size S
- [ ] P7 · mass kill · need: … · closest: … · proposal: … · size M
## Uncertain (check with the owner / main session)
- …
```

Every proposal is OPT-IN (a new field, step, object or kit the shot must name): it never changes how existing shots draw, so regress
stays identical and parts already planned are untouched. A change of an existing default is not a proposal here — list it under
"Uncertain" (it would need a new motion level and only applies to later episodes).

**Then (main session):** one `h2-engine` agent on a worktree builds every open item (docs/engine-architecture.md: src modules,
`99*` file, motion-level reserve only if needed, guide module + `engine-index.mjs`, regress identical + `h2-smoke`), merge,
`run.mjs h2-after-merge`, tick the items `- [x]`, and only then start the planners.

**During planning** (PLAN / FIGHT / REVIEW briefs): a gap the scan missed never stops a part — stage the closest honest stand-in, put
`"gap": "<what is missing>"` on the shot and go on. `part-gates` and `h2-merge` list the marked shots; `node pipeline/h2/engine-gaps.mjs
<ep>` groups them. When the planning wave is done, ONE more batched engine pass fills them, and only the marked shots are redone (drop
`gap` once the shot uses the new feature). `h2-merge` warns while any `gap` is left — fill them before render.
