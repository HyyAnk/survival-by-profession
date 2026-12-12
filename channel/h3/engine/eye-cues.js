// Local eye direction in portrait space. Positive x is right on the face
// texture, positive y looks down. Cues are sampled absolutely, even on a seek.
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);

export function eyeTrack(keys = [], id = "actor") {
  let end = 0;
  for (const k of keys) {
    if (![k.t0,k.t1,k.x,k.y].every(Number.isFinite) || k.t0 < end || k.t1 <= k.t0 ||
        Math.max(Math.abs(k.x), Math.abs(k.y)) > 1 ||
        (k.blink != null && (!Number.isFinite(k.blink) || k.blink < 0 || k.blink > 1)))
      throw new Error("Invalid or overlapping eye cue for " + id);
    end = k.t1;
  }
  return (state, t) => {
    const key = keys.find(k => k.t0 <= t && t < k.t1);
    if (!key) return;
    const k = smooth((t-key.t0)/.085) * smooth((key.t1-t)/.16);
    state.gazeX += (key.x*13-state.gazeX)*k;
    state.gazeY += (key.y*9-state.gazeY)*k;
    // A scripted blink has a fast closure and a slower release.
    const blink = key.blink ?? 0;
    state.blink += (blink-state.blink)*k;
  };
}
