// A director supplies causes and possible witnesses. Resolve the performance
// against the original blocking, independently of the current camera or playback.
const round = n => +n.toFixed(3);
const latency = { you: .11, pruitt: .21, constable: .17, officer1: .27, officer2: .34, officer3: .4, dead2: .33, dead3: .62 };
export function resolveAttention(scene, events, position) {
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
      if (!person || !Object.hasOwn(latency, actor)) throw new Error("Unknown witness " + actor);
      const [x,,z,yaw] = position(actor, e.time, true);
      const dx = target[0] - x, dz = target[2] - z, distance = Math.hypot(dx, dz);
      const clip = person.motion.segs.findLast(s => s.t0 <= e.time)?.clip;
      const bound = scene.contacts.some(c => (c.by === actor || c.on === actor) && c.t0 <= e.time && e.time < c.t1);
      const busy = bound || /cower|duck|pin|ground|pulled|hold_off|cover_crouch/.test(clip);
      const delay = latency[actor] + distance * .014 + (busy ? .09 : 0);
      const t0 = round(e.time + delay);
      const reason = distance > e.radius ? "outside" : t0 < (available.get(actor) ?? 0) ? "recovering" :
        scene.speech.some(s => s.actor === actor && s.t0 <= t0 && t0 < s.t1) ? "speaking" :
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
      person.exprTracks = replaceWindow(person.exprTracks, { t0, t1: round(t0 + (t1 - t0) * .61), expr });
    }
  }
}
