// Expand one audible event to ordinary H3 look tracks, before camera selection.
// The director chooses who can hear it. Busy characters keep their primary task.
const responses = {
  alert: { delay: 0.16, duration: 3.95, weight: 0.95, fade: 0.22 },
  turn: { delay: 0.32, duration: 3.8, weight: 0.9, fade: 0.32 },
  glance: { delay: 0.46, duration: 1.05, weight: 0.65, fade: 0.2 },
};

export function soundReactions(actors, event, end) {
  const { id, time, target, listeners } = event;
  if (!id || !Number.isFinite(time) || time < 0 || !(time < end) ||
      !Array.isArray(target) || target.length !== 3 || !target.every(Number.isFinite))
    throw new Error("Invalid sound event " + id);
  const changes = [];
  for (const [actor, mode] of Object.entries(listeners)) {
    const motion = actors[actor]?.motion;
    if (!motion) throw new Error("Unknown listener " + actor);
    if (mode === "busy") continue;
    if (!Object.hasOwn(responses, mode)) throw new Error("Unknown response " + mode);
    const { delay, duration, weight, fade } = responses[mode];
    const t0 = +(time + delay).toFixed(3), t1 = Math.min(end, +(t0 + duration).toFixed(3));
    const look = (motion.look || []).filter(k => k.event !== id);
    if (t1 - t0 < fade * 2 || look.some(k => k.t0 < t1 && t0 < k.t1))
      throw new Error("Look conflict for " + actor + " at " + t0.toFixed(3) + "s");
    changes.push({ actor, look, cue: { event: id, t0, t1, target, weight, fade } });
  }
  for (const { actor, look, cue } of changes)
    actors[actor].motion.look = [...look, cue].sort((a, b) => a.t0 - b.t0);
  return changes.map(({ actor, cue }) => ({ actor, ...cue }));
}
