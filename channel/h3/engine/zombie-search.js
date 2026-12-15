// One finite investigation per arrival. Absolute time keeps the gesture identical
// after a seek. The feet and root stay under the normal idle / collision solver.
const ease = u => {
  const x = Math.max(0, Math.min(1, u));
  return x*x*(3-2*x);
};

export function searchCue(start, seed, gate, yaw) {
  const phase = Math.sin(seed * 17.3 + start * 2.1);
  const cue = { start, end:start + 3.65 + .4*phase, side:phase < 0 ? -1 : 1 };
  if (gate) {
    const angle = Math.atan2(gate.door.cx-gate.point[0],gate.door.cz-gate.point[1])-yaw;
    cue.doorYaw = Math.max(-.92,Math.min(.92,Math.atan2(Math.sin(angle),Math.cos(angle))));
  }
  return cue;
}

export function interruptSearch(cues, t) {
  const cue = cues?.at(-1);
  if (!cue || t >= cue.end) return;
  if (t <= cue.start) cues.pop();
  else cue.cut = t;
}

// Check the ground, cock an ear, sweep to the other side, then settle.
// The chest follows the head by a fraction of a beat.
function sweep(u) {
  return ease((u-.12)/.17) - 1.93*ease((u-.39)/.25) + .93*ease((u-.74)/.22);
}

export function searchAt(cues, t) {
  const cue = cues?.findLast(c => c.start <= t);
  if (!cue || t >= cue.end || (cue.cut != null && t >= cue.cut + .18)) return null;
  const u = (t-cue.start)/(cue.end-cue.start);
  const fade = cue.cut == null ? 1 : 1-ease((t-cue.cut)/.18);
  const weight = ease(u/.1) * (1-ease((u-.8)/.2)) * fade;
  const side = cue.side * weight;
  if (cue.doorYaw != null) {
    // Listen at the leaf first. Keep the feet planted and let the shoulders
    // follow the head, with a shorter glance than the sweep at the source.
    const ear = sweep(u);
    return { weight, yaw:.68*cue.doorYaw*weight + .14*side*ear,
      chest:.32*cue.doorYaw*weight*ease(u/.16), tilt:.21*side*ear,
      launch:0, pitch:weight*(.09-.09*ear) };
  }
  return { weight, yaw:.74 * side * sweep(u), chest:.31 * side * sweep(u-.044),
    tilt:.16 * side * sweep(u+.045), launch:0,
    pitch:weight * (.42 * (1-ease((u-.08)/.18)) - .06 * ease((u-.43)/.18)) };
}

// A new bearing takes over while the last search pose fades away.
export function withSearch(gaze, search) {
  if (!gaze || !search) return gaze ?? search;
  const k = 1-gaze.weight;
  return { ...gaze, weight:gaze.weight + k*search.weight, yaw:gaze.yaw + k*search.yaw,
    chest:(gaze.chest ?? 0) + k*search.chest, tilt:(gaze.tilt ?? 0) + k*search.tilt,
    pitch:k*search.pitch, launch:gaze.launch ?? 0 };
}
