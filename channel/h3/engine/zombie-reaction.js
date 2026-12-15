// Z13. The cue owns the gaze. Only the existing route owns the destination.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const limit = (a, max) => Math.max(-max, Math.min(max, a));
const ease = x => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

export function reactionDuration(angle) {
  return .48 + .22 * Math.abs(wrap(angle));
}

export function reactionCue(start, end, from, yaw, heading) {
  const turn = wrap(heading - from);
  const pivot = start + Math.min(.27, (end - start) * .46);
  const steps = Math.abs(turn) < .32 ? 0 : Math.abs(turn) > 1.95 ? 4 : 2;
  return { start, end, from, yaw, turn, pivot, steps };
}

export function reactionHeading(cue, t) {
  return cue.from + cue.turn * ease((t - cue.pivot) / (cue.end - cue.pivot));
}

// A stance foot holds through the other foot's arc. A reversal takes two pairs.
export function pivotFoot(cue, t, side) {
  if (!cue.steps || t <= cue.pivot || t >= cue.end) return { lift: 0, offset: 0 };
  const u = (t - cue.pivot) / (cue.end - cue.pivot);
  // Step forward around the planted shoe. The idle stance trails on the right.
  const lead = (cue.turn > 0) === (side === "R");
  const step = Math.min(cue.steps - (lead ? 2 : 1), 2 * Math.floor(u * cue.steps / 2) + (lead ? 0 : 1));
  const f = ease(u * cue.steps - step);
  const a = step < 2 ? 0 : ease((step - .5) / cue.steps);
  const b = step >= cue.steps - 2 ? 1 : ease((step + 1.5) / cue.steps);
  return { lift: 4 * f * (1 - f), offset: cue.turn * (a + (b - a) * f - ease(u)) };
}

export function reactionAt(cue, t, yaw) {
  if (!cue || t < cue.start || t >= cue.end + .35) return null;
  const age = t - cue.start;
  const rise = ease(age / Math.min(.18, (cue.end - cue.start) * .55));
  const weight = rise * (1 - ease((t - cue.end) / .35));
  // Unwrap relative to the initial heading. A source directly behind must
  // never flip sides as the body starts turning across +/- pi.
  const expected = reactionHeading(cue, t);
  const angle = wrap(cue.yaw - cue.from) - (expected - cue.from) - wrap(yaw - expected);
  const chest = limit(angle * .45, .55) * ease((age - .105) / .21) * weight;
  const launch = Math.sin(Math.PI * ease((t - cue.end + .1) / .45));
  const tilt = .095 * weight * (1 - ease((t - cue.pivot) / .24));
  return { weight, yaw: limit(angle - chest, .78) * weight, chest, launch,
    tilt: tilt * (wrap(cue.yaw - cue.from) < 0 ? -1 : 1) };
}
