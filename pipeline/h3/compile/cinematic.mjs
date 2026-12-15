// V3 refines compiled coverage. The audio clock, stage blocking and authored cameras stay intact.
import { insert, receiver } from "./cinematic-detail.mjs";
import { CLOSE_SHARE } from "./emphasis.mjs";
import { cinematicView } from "./cinematic-view.mjs";

const round = (n) => +n.toFixed(3);
const overlaps = (s, a, b) => s.t0 < b && s.t1 > a;
const eligible = (s) =>
  s?.frame && !s.frame.vehicle && !s.pos0 && !s.move && !s.beat && !s.emphasis && !s.look && !s.locked;
const length = (s) => s.t1 - s.t0;

function windowFor(scene, shots, base, r) {
  if (!eligible(base) || !base.frame.two || ![r.actor, r.to].every((id) => base.subjects.includes(id)))
    return "Keep existing camera";
  const t0 = round(r.contact - 0.52),
    t1 = round(r.contact + 0.36);
  const next = shots[shots.indexOf(base) + 1];
  const bridge =
    base.t1 - t1 < 0.8 &&
    eligible(next) &&
    next.t0 === base.t1 &&
    next.frame.on === r.to &&
    next.intent === "reaction" &&
    next.t1 - t1 >= 0.8 &&
    next.follow === "still";
  if (t0 < r.arrive || t1 > r.t1 || t0 - base.t0 < 0.8 || t1 > base.t1 || (base.t1 - t1 < 0.8 && !bridge))
    return "Insufficient time around contact";
  if (scene.speech?.some((s) => overlaps(s, t0, t1))) return "Keep speaker on screen";
  const accents = shots.filter((s) => s.emphasis);
  if (accents.some((s) => overlaps(s, t0 - 3, t1 + 3))) return "Preserve spacing between accents";
  if (accents.reduce((sum, s) => sum + length(s), 0) + t1 - t0 > scene.duration * CLOSE_SHARE + 1e-6)
    return "Close-up budget reserved";
  return { t0, t1, bridge: !!bridge };
}

function transfer(scene, shots, view, r, lines) {
  const index = shots.findIndex((s) => s.t0 <= r.contact && r.contact < s.t1);
  const base = shots[index],
    window = windowFor(scene, shots, base, r);
  if (typeof window === "string") return { status: "held", reason: window };
  const detail = insert(view, base, r, window);
  if (!detail) return { status: "held", reason: "No clear view of both hands" };
  if (window.bridge) {
    const next = shots[index + 1];
    if (
      lines.some((l) => l.direction?.camera === "hold" && overlaps(next, l.a, l.b)) ||
      scene.speech?.some((s) => overlaps(s, window.t1, next.t1) && s.actor !== r.to)
    )
      return { status: "held", reason: "Preserve the next reaction or speaker" };
    shots.splice(index, 2, { ...base, t1: window.t0 }, detail.shot, { ...next, t0: window.t1 });
    return { status: "planned", contact: r.contact, handSpan: detail.span, reaction: r.to };
  }
  const nextAction = lines.some((l) => l.direction && l.id !== r.line && l.a >= r.t1 && l.a < base.t1);
  const reaction = !nextAction && receiver(view, scene, base, r, detail);
  shots.splice(index, 1, { ...base, t1: window.t0 }, detail.shot, reaction || { ...base, t0: window.t1 });
  return { status: "planned", contact: r.contact, handSpan: detail.span, reaction: reaction ? r.to : null };
}

function single(view, shot, line) {
  const d = line.direction;
  const id = d.focus ?? d.actor,
    walking = d.camera === "follow" || (!d.camera && shot?.intent === "travel");
  if (!eligible(shot) || shot.subjects.length !== 1 || shot.subjects[0] !== id || length(shot) < 0.5)
    return { status: "held", reason: "Preserve group or protected shot" };
  const role = walking ? "follow" : "reaction";
  for (const delta of [0, -25, 25, -50, 50, -75, 75]) {
    const frame = { ...shot.frame, from: (shot.frame.from ?? 0) + delta };
    if (walking) {
      frame.size = Math.max(2.7, frame.size);
      delete frame.shift;
    } else if (d.camera === "reaction") {
      frame.size = 1.55;
      frame.shift = [0, -0.48];
    }
    const candidate = { ...shot, frame, follow: walking ? "pan" : "still" };
    if (!view.readable(candidate, id, role)) {
      candidate.lens = walking ? 24 : 35;
      if (!view.readable(candidate, id, role)) continue;
    }
    Object.assign(shot, candidate, { cinematic: { line: line.id, role, focus: id } });
    return { status: "planned", focus: id };
  }
  return { status: "held", reason: "No clear view of " + id };
}

// A two-shot can stay on its side of the axis and still see past a bystander.
function pair(view, shot) {
  const clear = (s) => s.subjects.every((id) => view.readable(s, id, "pair"));
  if (clear(shot)) return null;
  for (const swing of [0, 18, -18, 32, -32])
    for (const lens of [shot.lens, 35, 28]) {
      const candidate = { ...shot, lens, frame: { ...shot.frame, swing } };
      if (!clear(candidate)) continue;
      Object.assign(shot, candidate);
      return { status: "planned", pair: shot.subjects };
    }
  return { status: "held", reason: "Check the two-shot for an obstruction" };
}

export function directCinematic(scene, cast, world, lines) {
  const shots = scene.camera.shots,
    records = [];
  let view;
  const handled = new Set();
  for (const line of lines) {
    const d = line.direction;
    if ((!d && !line.dialogue) || d?.camera === "hold" || (d?.spatial && !line.spatialPlan)) continue;
    if (scene.look === "memory") {
      if (d?.camera)
        records.push({ line: line.id, request: d.camera, status: "held", reason: "Preserve memory sequence" });
      continue;
    }
    const r = line.spatialPlan;
    const shot = shots.find((s) => s.t0 <= line.a && line.a < s.t1);
    if (shot && lines.some((l) => l.direction?.camera === "hold" && overlaps(shot, l.a, l.b))) {
      if (d?.camera)
        records.push({ line: line.id, request: d.camera, status: "held", reason: "Preserve requested hold" });
      continue;
    }
    if (!r?.give && !d?.camera && eligible(shot) && shot.frame.two && !handled.has(shot) && !shot.cinematic) {
      handled.add(shot);
      if (lines.some((l) => l.spatialPlan?.give && overlaps(shot, l.a, l.b))) continue;
      view ??= cinematicView(scene, cast, world);
      const result = pair(view, shot);
      if (result) {
        if (result.pair) shot.cinematic = { line: line.id, role: "pair" };
        records.push({ line: line.id, request: "auto", ...result });
      }
      continue;
    }
    if (
      !d ||
      (!r?.give &&
        !d.camera &&
        (!shot || shot.subjects.length !== 1 || shot.intent === "geography" || shot.cinematic))
    )
      continue;
    view ??= cinematicView(scene, cast, world);
    const result = r?.give ? transfer(scene, shots, view, r, lines) : single(view, shot, line);
    records.push({ line: line.id, request: d.camera ?? "auto", ...result });
  }
  const times = new Map(lines.map((l) => [l.id, l.a]));
  return records.map((r) => ({ ...r, time: r.contact ?? times.get(r.line) }));
}

// Use the final indices after all subdivisions and the compiler's camera repairs.
export function reviewCinematic(scene, stage, report, gap) {
  const shots = scene.camera.shots;
  for (const r of stage.cinematic) {
    r.shots = shots.flatMap((s, i) => (s.cinematic?.line === r.line ? [i] : []));
    if (r.status === "held") {
      const beat = shots.findIndex((s) => s.t0 <= r.time && r.time < s.t1);
      if (beat >= 0) r.shots = [beat];
    }
    if (r.status === "planned") {
      const missed = r.shots.some((i) => {
        const shot = shots[i],
          f = report.find((row) => row.shot === i)?.framing;
        if (shot.emphasis === "detail") return !(shot.t0 <= r.contact && r.contact < shot.t1);
        return !f || f.cropped > 0.2 || (r.pair ?? [shot.cinematic.focus]).some((id) => !(f.visibility[id] >= 0.8));
      });
      if (missed || !r.shots.length) {
        r.status = "review";
        r.reason = "Review subject visibility after camera corrections";
      }
    }
    if (r.status === "review" || (r.status === "held" && r.request !== "auto"))
      gap(stage, {
        kind: "camera",
        priority: "production",
        scene: stage.scene,
        line: r.line,
        what: r.line + " · " + r.reason,
      });
  }
}
