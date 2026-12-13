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

export function zombieImpact(pose, hit, age, lx, lz, seed) {
  if (age <= 0 || age >= .56 || hit.strength === 0) return;
  const variation = Math.sin(seed + hit.t * 13.7);
  const strength = (hit.strength ?? 1) * (1 + .08 * variation);
  const lead = hit.region === "head";
  const shoulder = hit.region === "shoulder" || hit.region === "arm";
  const twist = hit.side ?? 0;
  const torso = pulse(age - (lead ? .022 : 0), .048 + .006 * variation) * strength;
  const head = pulse(age - (lead ? 0 : .042), .038) * strength;
  const hips = pulse(age - .027, .065) * strength;
  const q = pose.q;
  pose.pos.pelvisPos.x += lx * .022 * hips;
  pose.pos.pelvisPos.z += lz * .022 * hips;
  turn(q.pelvisRot, lz * .05 * hips, twist * .055 * hips, -lx * .05 * hips);
  turn(q.lowSpineRot, lz * .12 * hips, twist * .08 * hips, -lx * .09 * hips);
  turn(q.upChestRot, lz * .23 * torso, twist * .23 * torso, -lx * .2 * torso);
  const tilt = lead ? .25 : -.19;
  turn(q.headRot, lz * tilt * head, -.13 * twist * head, -lx * tilt * head);
  for (const side of ["L", "R"]) {
    const local = shoulder && hit.contactSide === side;
    const arm = pulse(age - (local ? 0 : .039), local ? .033 : .065) * strength;
    turn(q["sh"+side], lz * arm * (local ? .36 : .14), 0, (side === "L" ? 1 : -1) * arm * (local ? .27 : .12));
  }
}
