// Living extras follow the scene clock. State is baked with the solver, never accumulated while seeking.
export function checkFlow(cr, doors, actors) {
  if (cr.behavior == null) return;
  if (cr.kind !== "living" || !Array.isArray(cr.behavior) || !cr.behavior.length)
    return "Expected living crowd behavior";
  let last = -1;
  for (const c of cr.behavior) {
    if (!c || !Number.isFinite(c.t) || c.t < 0 || c.t <= last) return "Crowd cues must be ordered";
    last = c.t;
    if (c.action === "hold") continue;
    if (c.action === "listen") {
      if (
        c.responders !== undefined &&
        (!Number.isSafeInteger(c.responders) || c.responders < 1 || c.responders > (cr.members?.length ?? cr.count))
      )
        return "Invalid listener count";
      if (!actors.has(c.actor)) return "Unknown crowd speaker";
    } else if (
      !["queue", "pass"].includes(c.action) ||
      !["gym_double_doors", "hinged_door"].includes(doors.get(c.door)?.type)
    )
      return "Unknown crowd action or door";
  }
}

function doorway(list, d) {
  const depth = (m) => (m.x0 - d.cx) * d.nx + (m.z0 - d.cz) * d.nz;
  const side = list.reduce((s, m) => s + Math.sign(depth(m)), 0) < 0 ? -1 : 1;
  const nx = d.nx * side,
    nz = d.nz * side;
  const ordered = [...list].sort(
    (a, b) => Math.hypot(a.x0 - d.cx, a.z0 - d.cz) - Math.hypot(b.x0 - d.cx, b.z0 - d.cz) || a.idx - b.idx,
  );
  const lanes = d.halfW >= 1 ? 2 : 1;
  // Share the front row without sending partners across each other's path.
  const lateral = (m) => (m.x0 - d.cx) * nz - (m.z0 - d.cz) * nx;
  if (lanes === 2)
    for (let i = 0; i + 1 < ordered.length; i += 2) {
      if (lateral(ordered[i]) > lateral(ordered[i + 1])) [ordered[i], ordered[i + 1]] = [ordered[i + 1], ordered[i]];
    }
  const ranks = new Map(ordered.map((m, i) => [m.idx, i]));
  const point = (along, across) => [d.cx + nx * along + nz * across, d.cz + nz * along - nx * across];
  return (m, s, t, c) => {
    const rank = ranks.get(m.idx),
      row = Math.floor(rank / lanes);
    const lane = lanes === 2 ? (rank % 2 ? 1 : -1) * 0.36 : 0;
    const distance = (s.x - d.cx) * nx + (s.z - d.cz) * nz;
    const open = (d.brokenAt != null && t >= d.brokenAt) || (d.openAt != null && t >= d.openAt);
    const elapsed = c.action === "pass" && open ? t - Math.max(c.t, d.openAt ?? d.brokenAt) : 0;
    // Leave the door swing clear. Each row advances only as the row ahead is released.
    const released = Math.max(0, Math.floor((elapsed + 0.54) / 0.72));
    if (row >= released) {
      const ahead = 1.65 + 0.84 * (row - released);
      return { target: point(ahead, lane + (m.react - 0.5) * 0.13), face: [d.cx, d.cz] };
    }
    if (distance > 0.48) return { target: point(0, lane) };
    // Clear the threshold before fanning out. Earlier rows continue farther down the hall.
    const spread = distance < -0.9 ? (rank % 2 ? 1 : -1) * Math.min(1.65, 0.2 + row * 0.24) : 0;
    return { target: point(-2.3 - (Math.ceil(list.length / lanes) - row) * 0.78, lane + spread) };
  };
}

export function prepareFlow(list, cues, doors, actorPosFn) {
  const queues = new Map();
  for (const c of cues)
    if (c.door && !queues.has(c.door) && doors.has(c.door)) queues.set(c.door, doorway(list, doors.get(c.door)));
  const listeners = new Map();
  return (m, s, t, states) => {
    const c = cues.findLast((c) => t >= c.t + 0.08 + 0.46 * m.react);
    if (!c) return {};
    if (c.action === "listen") {
      const a = actorPosFn?.(c.actor, t);
      if (!a) return {};
      if (c.responders) {
        if (!listeners.has(c)) {
          // Prefer a visible change in heading. Keep the same listeners as the speaker moves.
          const score = (p) => {
            const q = states[p.idx],
              dx = a.x - q.x,
              dz = a.z - q.z;
            const angle = Math.atan2(dx, dz) - q.yaw;
            return Math.hypot(dx, dz) + 6 * Math.cos(angle);
          };
          const order = list
            .filter((p) => p.t0 <= t && states[p.idx].killAt == null)
            .sort((p, q) => score(p) - score(q) || p.idx - q.idx);
          listeners.set(c, new Set(order.slice(0, c.responders).map((p) => p.idx)));
        }
        if (!listeners.get(c).has(m.idx)) return {};
      }
      return { face: [a.x, a.z] };
    }
    return queues.get(c.door)?.(m, s, t, c) ?? {};
  };
}
