import { clamp, smooth01 } from "./motion.js";

export function validateDescent(p) {
  const { exit = 0, open, land, height, ground = 0, shape = "wing", drift = [0, 0], release } = p;
  if (![exit, open, land, height, ground].every(Number.isFinite) || exit < 0 || open < exit + 0.9 ||
      land < open + 2.1 || height <= ground || !["wing", "round"].includes(shape) ||
      !Array.isArray(drift) || drift.length !== 2 || !drift.every(Number.isFinite) ||
      (p.wind != null && (!Array.isArray(p.wind) || p.wind.length !== 2 || !p.wind.every(Number.isFinite))) ||
      (release != null && (!Number.isFinite(release) || release < land + 0.2)))
    throw new Error("[H3 descent] Check exit, open, land, release, height, ground, drift and shape");
}

// Integral of a smooth velocity ramp. Normalize once to meet the authored landing even in a short review shot.
function travel(p, t) {
  const start = p.exit ?? 0, u = Math.max(0, t - start);
  const a = Math.min(1, p.open - start), v = Math.min(u, a);
  const dt = Math.max(0, t - p.open), q = Math.min(dt, 1);
  return 0.5 * v * v / a + (u - v) - 0.8 * (q ** 3 - 0.5 * q ** 4 + dt - q);
}
export function descentAt(p, t) {
  const ground = p.ground ?? 0, exit = p.exit ?? 0;
  const u = clamp((t - exit) / (p.land - exit), 0, 1);
  const frac = travel(p, Math.min(t, p.land)) / travel(p, p.land);
  return {
    y: p.height + (ground - p.height) * frac,
    drift: u * (2 - u),
    inflate: smooth01((t - p.open) / 0.89), collapse: smooth01((t - p.land) / 1.53),
  };
}
export function bindDescent(track, hz) {
  const p = track.spec.parachute;
  if (!p) return;
  validateDescent(p);
  const [x, z] = p.drift ?? [0, 0];
  const heights = new Float64Array(Math.min(track.N, Math.floor(p.land * hz) + 1));
  for (let j = 0; j < track.N; j++) {
    const t = j / hz, a = descentAt(p, t);
    if (j < heights.length) heights[j] = a.y;
    track.rx[j] += x * a.drift;
    track.rz[j] += z * a.drift;
  }
  return heights;
}

// A stage can edit the generated segments, add actions, or continue walking after release.
export function descentMotion(p, start = {}) {
  validateDescent(p);
  const { exit = 0, open, land, ground = 0, landing = "land" } = p;
  if (!["land", "hard_land", "water_land"].includes(landing)) throw new Error("[H3 descent] Unknown landing");
  const release = p.release ?? land + (landing === "hard_land" ? 1.62 : 1.18);
  const segs = [
    ...(exit ? [{ t0: 0, clip: "idle_alert" }] : []),
    { t0: exit, clip: "chute_exit", fade: 0.1 }, { t0: exit + 0.81, clip: "chute_fall", fade: 0.17 },
    { t0: open, clip: "chute_open", fade: 0.14 }, { t0: open + 1.1, clip: "chute_hang", fade: 0.22 },
    { t0: land - 0.91, clip: "chute_flare", fade: 0.23 },
    { t0: land, clip: "chute_" + landing, y: ground, fade: 0.08 },
  ];
  if (landing === "water_land") segs.push({ t0: land + 0.2, clip: "swim_entry", water: ground, fade: 0.48 },
    { t0: land + 1.28, clip: "swim_tread", water: ground, fade: 0.34 });
  else segs.push({ t0: release, clip: "chute_release", fade: 0.16 }, { t0: release + 1.24, clip: "idle_alert", fade: 0.22 });
  return { start: { ...start, y: p.height }, parachute: { ...p, release }, segs };
}
