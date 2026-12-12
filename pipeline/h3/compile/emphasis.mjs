// Only the director may request a close-up. A beat is permission, never a quota.
export const CLOSE_SHARE = .10;
export function planEmphasis(shots, duration) {
  let remaining = duration * CLOSE_SHARE;
  let lastEnd = -Infinity;
  return shots.map(s => {
    if (s.frame?.vehicle || !s.frame) return s;
    const {move, ...calm} = s;
    const time = s.t1-s.t0;
    const eligible = s.intent === "reaction" && s.beat?.trim() && s.subjects.length === 1;
    if (!eligible || time > 2.5 || time < .75 || time > remaining || s.t0-lastEnd < 3)
      return calm;
    remaining -= time;
    lastEnd = s.t1;
    return {...calm, emphasis:"face"};
  });
}

// Authored inserts have a physical subject (e.g. a hatch) instead of an actor's face.
export function checkInserts(shots, duration) {
  let used = 0, end = -Infinity;
  for (const s of shots) {
    if (!s.emphasis) continue;
    const time = s.t1-s.t0;
    if (!s.beat?.trim() || !(time > 0 && time <= 2.5) || s.t0-end < 3)
      throw new Error("A short, separated insert needs a beat at " + s.t0);
    used += time;
    end = s.t1;
  }
  if (used > duration*CLOSE_SHARE+1e-6) throw new Error("Close-ups exceed the scene budget");
  return used;
}
