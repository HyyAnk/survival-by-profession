import { Euler, Quaternion } from "../vendor/three.module.js";

// Pose layer only. Travel, planted feet and the staged fall stay on the track.
function pulse(age, rise) {
  if (age <= 0 || age >= .48) return 0;
  if (age < rise) return Math.sin(age / rise * Math.PI / 2);
  const dt = age - rise;
  return Math.exp(-9 * dt) * Math.cos(12 * dt) * Math.min(1, (.48 - age) / .1);
}

function turn(q, x, y, z) {
  q.multiply(new Quaternion().setFromEuler(new Euler(x, y, z)));
}

// Capture the incoming gait, before a fall or stagger replaces it. The previous
// pulse yields over two frames when another contact interrupts it.
export function prepareImpacts(hits, segs) {
  const beats = hits.filter(h => h.region && h.strength !== 0).sort((a,b) => a.t - b.t);
  if (!beats.length) return hits;
  const prepared = new Map();
  for (const [i, hit] of beats.entries()) {
    const before = segs.findLast(s => s.t0 < hit.t - 1e-6) ?? segs[0];
    const name = before?.clip?.name ?? "";
    const mode = /crawl|prone|ground|dead_still/.test(name) ? "low"
      : /stagger|fall|knock|limp|trip/.test(name) ? "unstable"
      : /chase|run|sprint/.test(name) ? "moving" : "standing";
    const stagger = segs.some(s => s.clip?.name === "z_stagger_back" && Math.abs(s.t0 - hit.t) < .001);
    const simultaneous = beats.filter(b => Math.abs(b.t - hit.t) < .001).length;
    const next = beats.find(b => b.t > hit.t + .001);
    prepared.set(hit, { ...hit, mode, stagger, simultaneous, next: next?.t, phase: i });
  }
  return hits.map(h => prepared.get(h) ?? h);
}

export function zombieImpact(pose, hit, age, lx, lz, seed) {
  if (age <= 0 || age >= .56 || hit.strength === 0) return;
  const variation = Math.sin(seed + hit.t * 13.7 + (hit.phase ?? 0) * 2.4);
  const fade = hit.next == null ? 1 : Math.min(1, Math.max(0, 1 - (hit.t + age - hit.next) / .064));
  if (!fade) return;
  const low = hit.mode === "low";
  const moving = hit.mode === "moving";
  const gain = low ? .42 : hit.mode === "unstable" ? .69 : moving ? .9 : 1;
  const strength = (hit.strength ?? 1) * (1 + .11 * variation) * gain * fade / (hit.simultaneous ?? 1);
  const lead = hit.region === "head";
  const shoulder = hit.region === "shoulder" || hit.region === "arm";
  const twist = hit.side ?? 0;
  const torso = pulse(age - (lead ? .022 : 0), (moving ? .06 : .048) + .006 * variation) * strength;
  const head = pulse(age - (lead ? 0 : moving ? .056 : .042), .038) * strength;
  const hips = low ? 0 : pulse(age - (moving ? .045 : .027), .065) * strength;
  const q = pose.q;
  pose.pos.pelvisPos.x += lx * .022 * hips;
  pose.pos.pelvisPos.z += lz * .022 * hips;
  turn(q.pelvisRot, lz * .05 * hips, twist * .055 * hips, -lx * .05 * hips);
  turn(q.lowSpineRot, lz * .12 * hips, twist * .08 * hips, -lx * .09 * hips);
  turn(q.upChestRot, lz * .23 * torso, twist * .23 * torso, -lx * .2 * torso);
  const tilt = lead ? .25 : -.19;
  turn(q.headRot, lz * tilt * head, -.13 * twist * head, -lx * tilt * head);
  for (const side of ["L", "R"]) {
    if (low) continue; // a crawling performer's arms carry its weight
    const local = shoulder && hit.contactSide === side;
    const handed = side === "L" ? 1 : -1;
    const arm = pulse(age - (local ? 0 : .052 + .01 * variation * handed), local ? .033 : .065) * strength;
    const settle = hit.stagger ? Math.max(0, pulse(age - .036, .084)) * fade / hit.simultaneous : 0;
    turn(q["sh"+side], lz * arm * (local ? .32 : .055) + settle * (local ? .28 : .51),
      .08 * arm * handed, handed * (arm * (local ? .23 : .055) - .13 * settle));
  }
}
