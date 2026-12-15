// Film already blends expressions, blinks and dialogue on seek. Author its tracks, never a second clock.
import { performers } from "../bridge/beats.mjs";
import { beat, replaceWindow } from "./attention.mjs";

const round = (n) => +n.toFixed(3);
const overlaps = (s, a, b) => s.t0 < b && (s.t1 ?? Infinity) > a;
const eyes = { down: [0, 0.95], left: [-0.85, 0], right: [0.85, 0], steady: [0, 0], blink: [0, 0] };

// Only replace compiler defaults. Preserve timed expressions from the scene (including a shout).
function expression(person, cue, t0, t1, line) {
  let changed = false;
  for (const slot of person.exprTracks ?? []) {
    if (slot.kind !== "blink_or" || !overlaps(slot, t0, t1)) continue;
    const start = Math.max(t0, slot.t0),
      end = Math.min(t1, slot.t1);
    const track = {
      kind: "blink_or",
      expr: cue.pose,
      intensity: cue.intensity ?? 1,
      t0: start,
      t1: end,
      fade: start === 0 ? 0 : round(Math.min(0.28, (end - start) * 0.4)),
      performance: line,
    };
    person.exprTracks = replaceWindow(person.exprTracks, track);
    const after = person.exprTracks.find((s) => s.t0 === end && s.performance && s.fade === 0);
    if (after) after.fade = round(Math.min(0.22, (after.t1 - after.t0) * 0.4));
    changed = true;
  }
  return changed;
}

function gaze(person, mode, t0, t1, line) {
  const end = round(Math.min(t1, t0 + (mode === "blink" ? 0.26 : 0.68)));
  if (end - t0 < 0.18 || person.eyes?.some((e) => overlaps(e, t0, end))) return false;
  const [x, y] = eyes[mode];
  (person.eyes ??= []).push({ t0, t1: end, x, y, ...(mode === "blink" ? { blink: 1 } : {}), event: line });
  person.eyes.sort((a, b) => a.t0 - b.t0);
  return true;
}

function gesture(scene, id, cue, start, end, line) {
  const m = scene.actors[id].motion;
  // Wait until both hands are released. Never layer a torso offset over a contact or a line reading.
  const t0 = round(
    Math.max(start, ...(m.reach ?? []).filter((s) => overlaps(s, start, end)).map((s) => s.t1 ?? end)),
  );
  const next = (m.upper ?? []).find((s) => s.clip && s.t0 > t0);
  const t1 = round(Math.min(end, t0 + 1.08, next?.t0 ?? Infinity));
  // A static one-arm carry follows the torso. Timed layers and competing gestures take priority.
  const busyLayer = m.layers?.some(
    (layer) =>
      !/^arm[LR]$/.test(layer.mask) ||
      layer.segs.some(
        (s, i) =>
          s.clip && !s.clip.startsWith("hold_") && s.t0 < t1 && (s.t1 ?? layer.segs[i + 1]?.t0 ?? Infinity) > t0,
      ),
  );
  if (
    t1 - t0 < 0.44 ||
    m.ride?.length ||
    busyLayer ||
    !/^idle/.test(m.segs.findLast((s) => s.t0 <= t0)?.clip) ||
    m.segs.some((s) => s.t0 > t0 && s.t0 < t1 && !/^idle/.test(s.clip)) ||
    [m.aim, m.add, m.actions].some((track) => track?.some((s) => overlaps(s, t0, t1))) ||
    m.upper?.some((s, i) => s.clip && s.t0 < t1 && (m.upper[i + 1]?.t0 ?? Infinity) > t0) ||
    scene.speech?.some((s) => s.actor === id && overlaps(s, t0, t1)) ||
    scene.contacts?.some(
      (s) => [s.by, s.on, s.actor].includes(id) && (s.t != null ? s.t >= t0 && s.t < t1 : overlaps(s, t0, t1)),
    )
  )
    return false;
  beat(m, cue.gesture, t0, t1, 0.6 * (cue.intensity ?? 1), line);
  m.add.sort((a, b) => a.t0 - b.t0);
  return true;
}

function apply(scene, line, d, living) {
  const { actor, role, cue } = d,
    person = scene.actors[actor];
  const trigger = line.spatialPlan?.contact ?? line.spatialPlan?.arrive ?? line.a;
  const onset = role === "reaction" ? trigger + 0.16 : line.a;
  const t0 = round(Math.max(person?.showAt ?? 0, onset));
  const t1 = Math.min(line.b, scene.duration, person?.hideAt ?? Infinity);
  const record = { line: line.id, actor, role, ...cue, t0, t1, status: "applied" };
  const skip = (reason) => ({ ...record, status: "blocked", reason });
  if (!living.has(actor) || !person?.motion) return skip("Actor absent or unavailable");
  if (line.direction.spatial && !line.spatialPlan) return skip("Spatial action was blocked");
  if (t1 - t0 < 0.12) return skip("Too little visible time");
  if (
    !person.exprTracks?.some((s) => s.kind === "blink_or" && overlaps(s, t0, t1)) ||
    !expression(person, cue, t0, cue.persist && cue.persist !== "clear" ? scene.duration : t1, line.id)
  )
    return skip("Existing expression owns the interval");
  const omitted = [];
  if (cue.gaze && !gaze(person, cue.gaze, t0, t1, line.id)) omitted.push("gaze");
  if (cue.gesture && !gesture(scene, actor, cue, t0, t1, line.id)) omitted.push("gesture");
  if (omitted.length)
    Object.assign(record, { status: "partial", reason: "No free window for " + omitted.join(", ") });
  return record;
}

export function directPerformance(scene, lines, livingIds, opening) {
  const living = new Set(livingIds),
    records = [];
  const original = new Map(Object.entries(scene.actors).map(([id, a]) => [id, a.exprTracks ?? []]));
  for (const state of opening) {
    const person = scene.actors[state.actor];
    if (person && living.has(state.actor)) expression(person, state, 0, scene.duration, state.line);
  }
  for (const line of lines)
    for (const d of performers(line.direction)) {
      const actor = scene.actors[d.actor];
      const result = apply(scene, line, d, living);
      records.push(result);
      if (result.status !== "blocked" && d.cue.persist === "clear") {
        for (const slot of original.get(d.actor))
          if (slot.kind === "blink_or" && slot.t1 > line.b)
            actor.exprTracks = replaceWindow(actor.exprTracks, { ...slot, t0: Math.max(slot.t0, line.b) });
      }
    }
  return records;
}
