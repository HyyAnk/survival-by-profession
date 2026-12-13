// Bake short reactions against the existing steering grid. A direct neighbour
// can pass one weaker sway along the row, never an unbounded cascade.
export function crowdReactions(members, states, grid, cell, key, blocked) {
  const cues = members.map(() => []);
  const active = new Array(members.length);
  const pending = [];
  function ripple(source, t, radius, kind) {
    const s = states[source];
    const cx = Math.floor(s.x/cell), cz = Math.floor(s.z/cell);
    for (let x = cx-1; x <= cx+1; x++) for (let z = cz-1; z <= cz+1; z++) {
      const ids = grid.get(key(x,z));
      if (!ids) continue;
      for (const i of ids) {
        const m = members[i], other = states[i], last = cues[i].at(-1);
        if (i === source || m.living || m.moundIdx >= 0 || other.moundRole !== "none" ||
            (last && t < last.t + .76) || Math.abs(other.y-s.y) > .36) continue;
        const distance = Math.hypot(other.x-s.x, other.z-s.z);
        if (distance > radius || blocked(s,other)) continue;
        if (kind === "step" && (other.vx*(s.x-other.x) + other.vz*(s.z-other.z) < .025 ||
            (last?.source === source && last.kind === "step"))) continue;
        const side = (other.x-s.x)*Math.cos(other.yaw) - (other.z-s.z)*Math.sin(other.yaw);
        const cue = { kind, source, t: t + .025 + .093*m.seed, side: Math.abs(side) < .05 ? m.sidePref : Math.sign(side) };
        cues[i].push(cue);
        if (kind === "stumble") pending.push({ i, t: cue.t + .12 });
      }
    }
  }
  function sample(i,t) {
    const c = cues[i].findLast(c => c.t <= t);
    if (!c || t >= c.t + .54) return null;
    const u = (t-c.t)/.54;
    return { kind: c.kind, side: c.side, weight: Math.sin(Math.PI*u)**2 };
  }
  function bake(t) {
    for (let i=0; i<states.length; i++) {
      const s = states[i], start = s.killAt ?? s.fallAt;
      if (start == null || t < start || members[i].moundIdx >= 0 || t < members[i].t0 ||
          t >= (members[i].promoteAt ?? Infinity)) continue;
      if (t-start < .22) ripple(i,t,.88,"stumble");
      else if (t-start >= .42) ripple(i,t,.60,"step");
    }
    for (let j=pending.length-1; j>=0; j--) {
      if (pending[j].t > t) continue;
      ripple(pending[j].i,t,.77,"sway");
      pending.splice(j,1);
    }
    for (let i=0; i<states.length; i++) active[i] = sample(i,t);
  }
  return { bake, sample, active };
}

export function crowdGesture(pose, cue) {
  if (!cue) return pose;
  const k = cue.weight * (cue.kind === "sway" ? .45 : 1);
  pose.upChestRot[2] -= cue.side * .19*k;
  pose.headRot[1] += cue.side * .23*k;
  if (cue.kind === "step") {
    const leg = cue.side > 0 ? "L" : "R";
    pose["hip"+leg][0] -= .51*k;
    pose["knee"+leg] += .68*k;
  } else {
    pose.spineRot[0] += .21*k;
    pose[cue.side > 0 ? "shL" : "shR"][2] += cue.side*.35*k;
  }
  return pose;
}
