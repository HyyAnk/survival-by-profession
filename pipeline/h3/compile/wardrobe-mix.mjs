import { garmentCut, withGarmentCut, outfitLook } from "../../../channel/h3/engine/wardrobe.js";
import { crowdWardrobe } from "../../../channel/h3/engine/crowd-wardrobe.js";
import { FILM_VARIANTS, CROWD_VARIANTS } from "../../../channel/h3/engine/crowd-instanced.js";
import { resolveFilmLook } from "../../../channel/h3/engine/film-look.js";
import { wardrobeProjection } from "./film-view.mjs";
import { simulateCrowds } from "./crowd-audit.mjs";

// Solve once for the whole take. A later entrance must not change an earlier costume.
function alternatives(cut) {
  if (cut === "shirt") return ["shirtlong", "jacket", "hoodie"];
  if (cut === "shirtlong") return ["shirt", "jacket", "hoodie"];
  if (cut === "dress" || cut === "robe") return [cut === "dress" ? "robe" : "dress", "coat"];
  return ["jacket", "coat", "shirtlong", "hoodie"].filter(c => c !== cut);
}

function mixed(rows) {
  return rows.some(r => r.cut !== rows[0].cut);
}

// Only touch a repeated cut. Reject changes that would break any other already diverse view.
function balanceCuts(groups) {
  const views = new Map();
  for (const group of groups) for (const row of group.rows) {
    if (!views.has(row)) views.set(row, []);
    views.get(row).push(group.rows);
  }
  for (const { rows } of groups) {
    if (mixed(rows)) continue;
    for (const row of rows) {
      if (row.fixed) continue;
      const cut = alternatives(row.cut).find(candidate =>
        views.get(row).every(other => other.some(r => r !== row && r.cut !== candidate)));
      if (cut) {
        row.cut = cut;
        break;
      }
    }
  }
  return groups.filter(g => !mixed(g.rows));
}

function participants(people, cast, scene, sim, world) {
  const rows = new Map();
  for (const p of people) {
    if (!cast.actors[p.id]) continue;
    const cut = garmentCut(outfitLook(cast.actors[p.id]));
    rows.set(p.id, {
      cut, group: p.groupNoun, fixed: !!(p.handoffPalette || p.promotedFrom),
      apply(next) { cast.actors[p.id] = withGarmentCut(cast.actors[p.id], next); },
    });
  }
  if (!sim) return rows;
  const film = !!resolveFilmLook(world);
  const { identities } = crowdWardrobe(sim.members, film ? FILM_VARIANTS : CROWD_VARIANTS, film);
  const specs = new Map(scene.crowds.map(c => [c.id, c]));
  for (const m of sim.members) {
    const spec = specs.get(m.crowdId);
    const cut = garmentCut(outfitLook(identities[m.idx].look));
    rows.set(m.idx, {
      cut, group: m.crowdId, fixed: !!(m.promoteActor || m.actorLook || spec.members?.[m.localIdx]?.outfit || m.wardrobeCut),
      apply(next) { (spec.wardrobeCuts ??= {})[m.localIdx] = next; },
    });
  }
  return rows;
}

function collectViews(scene, rows, view, report) {
  const groups = new Map();
  function record(ids, shot, t) {
    if (ids.length < 2) return;
    const key = JSON.stringify(ids);
    if (!groups.has(key)) groups.set(key, { rows: ids.map(id => rows.get(id)), shot, t });
  }
  for (const [i, shot] of scene.camera.shots.entries()) {
    const visibleIds = view(shot);
    for (let frame = Math.ceil(shot.t0 * 30); frame / 30 < shot.t1; frame++) {
      const t = frame / 30;
      const projected = visibleIds(t);
      if (!projected) { report.unchecked++; continue; }
      const ids = projected.map(h => h.id).filter(id => rows.has(id)).sort((a, b) => String(a).localeCompare(String(b), "en"));
      if (ids.length < 2) continue;
      report.frames++;
      record(ids, i, t);
      const byGroup = new Map();
      for (const id of ids) {
        const group = rows.get(id).group;
        if (!group) continue;
        if (!byGroup.has(group)) byGroup.set(group, []);
        byGroup.get(group).push(id);
      }
      for (const subset of byGroup.values()) record(subset, i, t);
    }
  }
  return [...groups.values()];
}

function wardrobeViews({ scene, cast, world, people, sim }) {
  const extras = people.filter(p => !p.protagonist && !p.char && p.id !== "you" && p.id !== world.hero?.actor);
  const count = (scene.crowds ?? []).reduce((n, c) => n + (c.members?.length ?? c.count ?? 0), extras.length);
  if (count < 2) return;
  if (!sim && scene.crowds?.length) sim = simulateCrowds(scene, cast, world);
  const rows = participants(extras, cast, scene, sim, world);
  const report = { frames: 0, unchecked: 0, changed: 0, extras: extras.map(({ id, groupNoun }) => ({ id, groupNoun })) };
  const groups = collectViews(scene, rows, wardrobeProjection(scene, cast, world, sim), report);
  return { rows, groups, report };
}

export function planWardrobe(input) {
  const views = wardrobeViews(input);
  if (!views) return;
  const { rows, groups, report } = views;
  const original = new Map([...rows].map(([id, r]) => [id, r.cut]));
  const conflicts = balanceCuts(groups);
  for (const [id, row] of rows) if (original.get(id) !== row.cut) {
    row.apply(row.cut);
    report.changed++;
  }
  report.views = groups.length;
  report.conflicts = conflicts.map(({ shot, t }) => ({ shot, t: +t.toFixed(3) }));
  return report;
}

// Packaging may follow a camera edit or a directed Part. Check the actual inputs again.
export function wardrobeErrors(scene, cast, world) {
  const people = scene.compiled?.filmQA?.wardrobe?.extras ?? [];
  if (!Array.isArray(people) || people.some(p => typeof p?.id !== "string"))
    return ["[CROWD_WARDROBE] Invalid extra identities. Recompile the scene."];
  const views = wardrobeViews({ scene, cast, world, people });
  if (!views) return [];
  const failed = views.groups.find(g => !mixed(g.rows));
  if (failed) return [`[CROWD_WARDROBE] shot ${failed.shot} at ${failed.t.toFixed(3)}s needs two garment cuts. Recompile or revise the locked looks.`];
  if (views.report.unchecked) return [`[CROWD_WARDROBE] No camera for ${views.report.unchecked} frames. Check the shot targets.`];
  return [];
}
