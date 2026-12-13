// A director supplies causes and possible witnesses. Resolve the performance
// against the original blocking, independently of the current camera or playback.
const round = n => +n.toFixed(3);

// Sustained pressure is already supplied by the crowd. A duration in the
// narration must not add an instantaneous recoil, sound and startled look.
export function isDoorImpact(text) {
  if (/\b(booms?|bows?|bangs?|shudder|shake)\b/i.test(text)) return true;
  return /\bpush on\b/i.test(text) &&
    !/\b(all (?:night|day)|for (?:\w+ )?(?:hours|minutes)|until (?:dawn|morning))\b/i.test(text);
}
export function resolveAttention(scene, events, position, latency = {}) {
  const ids = new Set(), available = new Map(), decisions = [];
  for (const e of [...events].sort((a,b) => a.time - b.time)) {
    if (!e.id || ids.has(e.id) || !(e.time >= 0 && e.time < scene.duration) ||
        !Number.isFinite(e.radius) || e.radius <= 0 || new Set(e.witnesses).size !== e.witnesses.length)
      throw new Error("Invalid or duplicate event " + e.id);
    ids.add(e.id);
    const target = typeof e.source === "string" ? position(e.source, e.time) : e.source;
    if (target?.length !== 3 || !target.every(Number.isFinite)) throw new Error("Bad source " + e.id);
    for (const actor of e.witnesses) {
      const person = scene.actors[actor];
      if (!person?.motion) throw new Error("Unknown witness " + actor);
      const [x,,z,yaw] = position(actor, e.time, true);
      const dx = target[0] - x, dz = target[2] - z, distance = Math.hypot(dx, dz);
      const clip = person.motion.segs.findLast(s => s.t0 <= e.time)?.clip;
      const bound = scene.contacts?.some(c => (c.by === actor || c.on === actor) && c.t0 <= e.time && e.time < c.t1);
      const busy = bound || /cower|duck|pin|ground|pulled|hold_off|cover_crouch/.test(clip);
      const delay = (latency[actor] ?? .2) + distance * .014 + (busy ? .09 : 0);
      const t0 = round(e.time + delay);
      const reason = distance > e.radius ? "outside" : t0 < (available.get(actor) ?? 0) ? "recovering" :
        scene.speech?.some(s => s.actor === actor && s.t0 <= t0 && t0 < s.t1) ? "speaking" :
        t0 + .35 > scene.duration ? "too late" : null;
      const record = { event: e.id, actor, distance: round(distance), clip };
      if (reason) { decisions.push({ ...record, reason }); continue; }
      const mode = busy ? "glance" : e.kind;
      const span = { glance: .88, shock: 1.17, listen: 2.85, follow: 1.83 }[mode];
      if (!span) throw new Error("Unknown reaction " + mode);
      const t1 = Math.min(scene.duration, round(t0 + span));
      const side = dx * Math.cos(yaw) - dz * Math.sin(yaw) >= 0 ? "left" : "right";
      decisions.push({ ...record, mode, t0, t1, side, target: typeof e.source === "string" ?
        { actor: e.source, point: "head" } : target });
      available.set(actor, t1);
    }
  }
  return decisions;
}

// Replace a time window without erasing either flank of a sustained expression or look.
export function replaceWindow(track, cue) {
  const { t0, t1 } = cue;
  if (!(t0 < t1)) throw new Error("Empty performance window");
  const out = [];
  for (const old of track) {
    if (old.t1 <= t0 || old.t0 >= t1) out.push(old);
    else {
      if (old.t0 < t0) out.push({ ...old, t1: t0 });
      if (old.t1 > t1) out.push({ ...old, t0: t1 });
    }
  }
  return [...out, cue].sort((a,b) => a.t0 - b.t0);
}

export function beat(m, clip, t0, t1, weight, event) {
  (m.add ??= []).push({ clip, t0, t1, rate: 1 / (t1 - t0), fade: .04, fadeOut: .08, weight, event });
}

export function applyAttention(actors, decisions) {
  for (const d of decisions) {
    if (d.reason) continue;
    const { actor, mode, t0, t1, event, target, side } = d;
    const person = actors[actor], m = person.motion;
    const busy = mode === "glance", shock = mode === "shock";
    m.look = replaceWindow(m.look ?? [], { event, target, t0, t1, fade: .17, weight: busy ? .52 : .93 });
    const weight = busy ? .19 : actor === "you" ? .64 : mode === "follow" ? .75 : 1;
    beat(m, shock ? "catch_breath" : "listen_" + side, t0, t1, weight, event);
    if (!busy && !actor.startsWith("dead")) {
      const expr = shock ? "panic" : mode === "listen" ? "surprised" : "focused";
      person.exprTracks = replaceWindow(person.exprTracks ?? [], { t0, t1: round(t0 + (t1 - t0) * .61), expr });
    }
  }
}

// Only actual door cues in the set can trigger an automatic reaction. Keep
// authored looks, dialogue, blocking and foreground action intact.
export function stageDoorReactions(scene, world, living, posAt) {
  const events = [];
  for (const door of world.prefabs ?? []) {
    if (!door.id || door.pos?.length !== 3) continue;
    const cues = [door.booms, door.swing?.rattle].filter(Array.isArray).flat();
    for (const time of new Set(cues)) {
      if (!Number.isFinite(time) || time < 0 || time >= scene.duration) continue;
      const witnesses = living.filter(id => {
        const a = scene.actors[id], m = a?.motion;
        if (!m || a.showAt > time || (a.hideAt != null && a.hideAt <= time) || !posAt(id, time)) return false;
        const clip = m.segs.findLast(s => s.t0 <= time)?.clip;
        return /^idle(?:_|$)/.test(clip) && !m.ride?.length;
      });
      events.push({ id: "door-" + door.id + "-" + time, time, kind: "listen", radius: 11, witnesses, source: door.pos });
    }
  }
  if (!events.length) return;
  const latency = Object.fromEntries(living.map((id, i) => [id, .14 + (i % 6) * .055]));
  const decisions = resolveAttention(scene, events, (id, time) => {
    const [x, z] = posAt(id, time), m = scene.actors[id].motion;
    return [x, 1.45, z, m.segs.findLast(s => s.t0 <= time && s.yaw != null)?.yaw ?? m.start?.yaw ?? 0];
  }, latency);
  const reactions = decisions.filter(({ actor, t0, t1, reason }) => {
    if (reason) return false;
    const a = scene.actors[actor], m = a.motion;
    const overlaps = s => s.t0 < t1 && (s.t1 ?? Infinity) > t0;
    return !((a.hideAt != null && a.hideAt < t1) || m.segs.some(s => s.t0 > t0 && s.t0 < t1) ||
      [a.eyes, m.look, m.reach, m.add, m.aim].some(track => track?.some(overlaps)) ||
      m.upper?.some(s => s.clip && overlaps(s)) || m.layers?.length ||
      scene.speech?.some(s => s.actor === actor && overlaps(s)) ||
      a.exprTracks?.some(s => s.kind !== "blink_or" && overlaps(s)));
  });
  applyAttention(scene.actors, reactions);
  // Eyes arrive before the slower head turn. The actor's left is texture right.
  for (const { actor, event, side, t0, t1 } of reactions) {
    const eyes = scene.actors[actor].eyes ??= [];
    eyes.push({ event, t0, t1: Math.min(t1, round(t0 + .48)), x: side === "left" ? .76 : -.76, y: 0 });
    eyes.sort((a, b) => a.t0 - b.t0);
  }
}
