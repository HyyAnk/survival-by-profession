import { VERBS, NEGATED } from "./lexicon.mjs";

export function checkActionClock(lines, entries) {
  const expected = lines.filter((l) => l.kind === "action");
  const timed = entries.filter((l) => l.kind === "action");
  if (!expected.length && !timed.length) return;
  const source = lines.filter((l) => ["bar", "card", "narration", "action"].includes(l.kind));
  const clock = entries.filter((l) => ["bar", "card", "narration", "action"].includes(l.kind));
  if (
    source.length !== clock.length ||
    source.some((l, i) => {
      const t = clock[i];
      return (
        l.id !== t.id ||
        l.kind !== t.kind ||
        !Number.isFinite(t.start) ||
        (l.kind === "action" &&
          (!Number.isFinite(t.end) ||
            Math.abs(t.end - t.start - l.seconds) > 0.0011 ||
            t.start < (clock[i - 1]?.end ?? 0) ||
            t.end > (clock[i + 1]?.start ?? Infinity)))
      );
    })
  )
    throw new Error("Action clock changed or missing. Run voice again before compiling.");
}

export function namedHero(text, front) {
  if (front.narration_mode !== "third_person") return false;
  return (
    String(text ?? "")
      .trim()
      .split(/[^\p{L}'’-]/u)[0]
      .toLowerCase() === front.protagonist.name.trim().split(/\s+/)[0].toLowerCase()
  );
}

export function directReaction(line, tracks) {
  const d = line.direction;
  if (!d?.react || !tracks.has(d.actor) || !tracks.has(d.react)) return;
  const look = tracks.get(d.react).look;
  const active = look.find((c) => c.t0 < line.b && c.t1 > line.a);
  if (active?.target?.actor === d.actor) {
    active.t1 = Math.max(active.t1, line.b);
    return;
  }
  if (active) return;
  look.push({ t0: line.a, t1: line.b, target: { actor: d.actor, point: "head" }, weight: 0.8 });
}

// The existing set solver knows walls and fixtures. If neither side fits at its
// nominal distance, use a three-quarter view and let the lens solver move closer.
export function performanceAngle(target, time, people, tracks, position, faceFrom) {
  const actor = people.get(target);
  const yaw =
    tracks
      .get(target)
      .segs.filter((s) => s.t0 <= time && Number.isFinite(s.yaw))
      .sort((a, b) => b.t0 - a.t0)[0]?.yaw ?? actor.yaw;
  const origin = position(target, time);
  const others = [...people.keys()]
    .filter((id) => id !== target)
    .map((id) => ({ id, p: position(id, time) }))
    .filter((o) => o.p && origin)
    .map(({ id, p }) => ({ id, dx: p[0] - origin[0], dz: p[1] - origin[1] }))
    .sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz));
  const preferred = faceFrom([target], time, { id: target, yaw, prey: others[0]?.id });
  const choices = [
    preferred,
    ...[50, -50, 65, -65, 30, -30].map((angle) => Math.round((yaw * 180) / Math.PI) + angle),
  ].filter(Number.isFinite);
  return (
    choices.find((angle) => {
      const a = (angle * Math.PI) / 180;
      return others.every(({ dx, dz }) => {
        const depth = dx * Math.sin(a) + dz * Math.cos(a);
        return depth <= 0 || depth > 6 || Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) > 0.6;
      });
    }) ?? choices[0]
  );
}

function purpose(l) {
  if (l.direction?.intent) return l.direction.intent;
  if (l.dialogue) return l.manner || "dialogue";
  const cue = l.tags?.find((t) => /^(HOOK|CHOICE|DANGER|FIGHT|BEAT|REVEAL|CLIFF|RESCUE|TWIST|JOB:)/.test(t));
  if (cue) return cue;
  if (l.kind === "action") return "action";
  return "context";
}

function checkPerformance(l, scene, issue) {
  const { actor, react, focus, detail, sound } = l.direction;
  const motion = scene.actors[actor]?.motion;
  if (!motion) issue("Actor absent from stage: " + actor);
  else {
    const tracks = [...motion.segs, ...(motion.upper ?? []), ...(motion.actions ?? []), ...(motion.reach ?? [])];
    const acting = tracks.some(
      (t) => t.t0 >= l.a && t.t0 < l.b && (t.to || t.target || (t.clip && !/^(?:idle|talk)/.test(t.clip))),
    );
    if (!acting && !l.direction.spatial && !l.direction.performance && !l.direction.crowd) issue("Review visual performance: " + l.text);
  }
  const reactionTime = l.spatialPlan?.contact ?? l.spatialPlan?.arrive ?? (l.a + l.b) / 2;
  if (
    react &&
    !scene.actors[react]?.motion.look?.some(
      (c) => c.target?.actor === actor && c.t0 <= reactionTime && c.t1 >= reactionTime,
    )
  )
    issue("Check reaction from " + react + " to " + actor);
  const target = focus ?? actor;
  if (!scene.camera.shots.some((s) => s.t0 < l.b && s.t1 > l.a && s.subjects?.includes(target)))
    issue("Check camera coverage for " + target);
  if (detail) issue("Check visible detail: " + detail, "story");
  if (sound) issue("Check sound: " + sound, "production", "sound");
}

// Report intent separately from what the generated tracks and shot list actually contain.
export function directionPlan(lines, scene, stage, gap) {
  const reading = new Map((stage.brief?.reading ?? []).map((b) => [b.line, b]));
  const beats = lines.map((l) => {
    const plan = reading.get(l.id);
    const d = l.direction;
    const issue = (what, priority = "production", kind = "direction") =>
      gap(stage, {
        kind,
        what: l.id + " · " + what,
        priority,
        scene: stage.scene,
        line: l.id,
      });
    if (d) checkPerformance(l, scene, issue);
    const candidate =
      !d?.spatial && !l.dialogue && !NEGATED.test(l.text) && VERBS.find((v) => v.re.test(l.text.toLowerCase()));
    if (!d && !l.subject && candidate && /^(he|she|they)\b/i.test(l.text))
      issue("Resolve subject before assigning movement: " + l.text);
    return {
      line: l.id,
      t0: l.a,
      t1: l.b,
      kind: l.dialogue ? "dialogue" : l.kind,
      source: d ? "authored" : "inferred",
      actor: l.subject,
      focus: d?.focus ?? l.subject,
      ...(d?.camera ? { camera: d.camera } : {}),
      role: plan?.role,
      ...(l.spatialPlan ? { cue: l.spatialPlan.give ? "hand_over" : "walk" } : {}),
      intent: purpose(l),
      ...(l.dialogue ? { speaker: l.speaker, react: l.to } : {}),
      ...(d ? { visual: d.visual, react: d.react ?? d.spatial?.to, detail: d.detail, sound: d.sound } : {}),
      ...(candidate ? { cue: candidate.move || candidate.full || candidate.upper?.[0] || candidate.survival } : {}),
      shots: scene.camera.shots.flatMap((s, i) => (s.t0 < l.b && s.t1 > l.a ? [i] : [])),
    };
  });
  return { intent: stage.brief?.direction?.intent ?? null, beats };
}
