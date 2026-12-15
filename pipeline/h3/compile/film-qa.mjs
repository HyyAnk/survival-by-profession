import { camGate } from "../cam-gate.mjs";
import { filmView, shotChecks } from "./film-view.mjs";
import { simulateCrowds } from "./crowd-audit.mjs";

function adjustable(shot, scene, lines) {
  return (
    !scene.hand &&
    !scene.look &&
    !shot.locked &&
    !shot.move &&
    !shot.pos0 &&
    !shot.look &&
    !shot.emphasis &&
    !shot.beat &&
    !shot.crowdDoor &&
    !shot.frame?.vehicle &&
    (shot.frame?.on || shot.frame?.two) &&
    shot.subjects?.length &&
    (!scene.todo ||
      (Array.isArray(scene.todo) &&
        !scene.todo.some((t) => t.done_by || (t.kind === "fight" && t.t0 < shot.t1 && t.t1 > shot.t0)))) &&
    !lines.some(
      (l) =>
        l.a < shot.t1 &&
        l.b > shot.t0 &&
        (l.direction?.camera === "hold" || l.spatialPlan || l.tags?.includes("FIGHT")),
    )
  );
}

function preservesGate(before, after, index) {
  if (after.errors.length || after.warnings.some((w) => !before.warnings.includes(w))) return false;
  const prev = before.report[index]?.framing,
    next = after.report[index]?.framing;
  return (
    !!prev &&
    !!next &&
    next.cropped <= prev.cropped &&
    Object.entries(prev.visibility).every(([id, v]) => next.visibility[id] >= v)
  );
}

function propose(shot, checks, view) {
  const yaw = shot.frame.two ? "swing" : "from";
  const options = [];
  if (checks.some((c) => c.code === "LISTENERS") && shot.frame.on && Number.isFinite(shot.frame.height)) {
    for (const lift of [0.6, 1.2]) {
      const h = +(shot.frame.height + lift).toFixed(2);
      if (h <= 3.2) options.push(["height", h]);
    }
  }
  for (const delta of [-15, 15, -30, 30, -45, 45]) options.push([yaw, (shot.frame[yaw] ?? 0) + delta]);
  for (const [key, value] of options) {
    const frame = { ...shot.frame, [key]: value };
    const candidate = { ...shot, frame };
    if (!view.preservesAxis(shot, candidate)) continue;
    const result = checks.map((c) => view.measure(candidate, c));
    if (result.every((r, i) => r.ok && r.share >= checks[i].share)) return { candidate, result, key };
  }
}

export async function auditFilm({ scene, cast, world, lines, records, performances, gate, validate = camGate }) {
  const groups = shotChecks(scene, lines, records, performances);
  const checks = [],
    repairs = [];
  const qa = { checks, repairs };
  if (!groups.some((g) => g.length)) return { gate, qa };
  const sim = scene.crowds?.length ? simulateCrowds(scene, cast, world) : null;
  const view = filmView(scene, cast, world, sim);
  let attempts = 0;
  for (const [idx, group] of groups.entries()) {
    if (!group.length) continue;
    const shot = scene.camera.shots[idx];
    let result = group.map((c) => view.measure(shot, c));
    if (result.some((c) => !c.ok) && attempts < 3 && adjustable(shot, scene, lines)) {
      attempts++;
      const choice = propose(shot, result, view);
      if (choice) {
        const { candidate, key } = choice;
        const shots = scene.camera.shots.slice();
        shots[idx] = candidate;
        const next = await validate({ scene: { ...scene, camera: { ...scene.camera, shots } }, cast, world });
        if (preservesGate(gate, next, idx)) {
          repairs.push({
            shot: idx,
            t: shot.t0,
            key,
            before: shot.frame[key] ?? 0,
            after: candidate.frame[key],
            resolved: result.filter((r) => !r.ok),
          });
          scene.camera.shots[idx] = candidate;
          gate = next;
          result = choice.result;
        }
      }
    }
    checks.push(...result);
  }
  return { gate, qa, sim };
}

// Use existing stage findings as the source of truth. Kept stages are not fresh evidence.
export function finishFilmQA(stage, qa, gate, gap) {
  if (qa.accessories) {
    const {errors,review} = qa.accessories;
    for (const issue of [...errors.map(what => ({what})),...review])
      gap(stage,{kind:"film-qa",priority:"production",scene:stage.scene,...issue});
  }
  for (const c of qa.checks.filter((r) => !r.ok)) {
    const reason =
      c.code === "LISTENERS"
        ? c.visible + "/" + c.expected + " visible turns (" + c.turned + " measured)"
        : c.actor + " visible in " + c.visible + "/" + c.samples + " samples";
    gap(stage, {
      kind: "film-qa",
      priority: "production",
      line: c.line,
      scene: stage.scene,
      what: c.line + " · " + c.code + " · shot " + c.shot + " · " + c.t0 + "s · " + reason,
    });
  }
  qa.warnings = gate.warnings.filter((w) =>
    /^\[(SPEAKER_|CAM_(FRAME|BLOCKED|FAR_LOW|LEAP|RHYTHM|SCALE|EDGE|VISIBILITY|REPEAT|AXIS))/.test(w),
  );
  qa.unfinished = stage.todo.filter((t) => !t.done_by).length;
  qa.status = gate.errors.length || qa.wardrobe?.conflicts.length || qa.accessories?.errors.length
    ? "blocked"
    : stage.gaps.length || qa.warnings.length || qa.unfinished
      ? "review"
      : "pass";
  return qa;
}

export function filmSummary(stages, sourceCount, gaps = []) {
  const summary = { sourceCount, checked: 0, pass: 0, review: 0, blocked: 0, repairs: 0 };
  for (const stage of stages) {
    if (!stage.filmQA || stage.kept) continue;
    summary.checked++;
    summary[stage.filmQA.status]++;
    summary.repairs += stage.filmQA.repairs.length;
  }
  summary.unchecked = sourceCount - summary.checked;
  summary.gaps = gaps.length;
  summary.status = summary.blocked
    ? "blocked"
    : summary.review || summary.gaps
      ? "review"
      : summary.unchecked || !summary.checked
        ? "partial"
        : "pass";
  return summary;
}

export function qualityLines(summary, stages) {
  const { status, checked, sourceCount, repairs, review, blocked, unchecked, gaps } = summary;
  const rows = [
    "",
    "## Automated Film QA",
    "",
    `${status} · ${checked}/${sourceCount} checked · repairs ${repairs} · review ${review} · blocked ${blocked} · unchecked ${unchecked} · gaps ${gaps}`,
    "",
  ];
  for (const s of stages) {
    const q = s.filmQA;
    if (!q || s.kept) {
      rows.push(`- ${s.id} · not rechecked`);
      continue;
    }
    rows.push(
      `- ${s.id} · ${q.status} · visibility checks ${q.checks.length} · gaps ${s.gaps.length} · unfinished ${q.unfinished}`,
    );
    if (q.colour) rows.push(`  - Wardrobe colour · hero ${q.colour.hero} · ${q.colour.changed} actors and ${q.colour.members} crowd members toned`);
    if (q.accessories) {
      const {actors,hats,status,errors,review} = q.accessories;
      rows.push(`  - Occupational accessories · ${status} · actors ${actors} · loose hats ${hats}`);
      for (const message of [...errors,...review.map(r => r.what)]) rows.push("    - "+message);
    }
    if (q.wardrobe) {
      const { frames, views, changed, conflicts, unchecked } = q.wardrobe;
      rows.push(`  - Crowd wardrobe · ${frames} frames · ${views} groups in view · ${changed} changed · ${conflicts.length} conflicts · ${unchecked} unchecked`);
      for (const c of conflicts) rows.push(`  - [CROWD_WARDROBE] shot ${c.shot} · ${c.t}s · one garment cut`);
    }
    for (const r of q.repairs) {
      rows.push(`  - shot ${r.shot} · ${r.t}s · ${r.key} ${r.before} → ${r.after}`);
      for (const c of r.resolved)
        rows.push(`    - ${c.line} · before · ${c.visible}/${c.expected ?? c.samples} visible`);
    }
    for (const w of q.warnings) rows.push("  - " + w);
    for (const c of q.checks) {
      const turns = c.turned == null ? "" : ` · ${c.turned} turned`;
      rows.push(
        `  - ${c.line} · shot ${c.shot} · ${c.t0}–${c.t1}s · ${c.code}${turns} · ${c.visible}/${c.expected ?? c.samples} visible · ${c.ok ? "pass" : "review"}`,
      );
    }
  }
  return rows;
}
