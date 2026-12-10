// Gait cycles, authored in FOOT SPACE and baked to keyed poses.
// A gait is described by where each ankle is relative to the body through one cycle (stance: the foot stands
// still on the ground while the body travels over it — exactly `stride` per cycle; swing: an arc forward), plus
// how the pelvis, spine and arms move with it. `bakeGait` solves the legs for 24 phases and returns an ordinary
// keyed cycle clip, so the generic sampler plays it like any other clip.
// Phase 0 = the LEFT foot touches down; the right foot follows at `phaseR` (0.5 = even).
import * as THREE from "../../vendor/three.module.js";
import { lerp, frac, smoothstep } from "../motion.js";
import { dimsForRig, solveLeg, ankleForPitch } from "../motion-ik.js";

const D = dimsForRig(null); // clips are authored on the reference skeleton (rig v2 proportions)
const TAU = Math.PI * 2;
const V3 = THREE.Vector3;
const _e = new THREE.Euler();
const X_AXIS = new V3(1, 0, 0);

function footAt(G, S, pf, side, F) {
  const beta = G.duty;
  const dirn = S < 0 ? -1 : 1;
  const hs = F.heelStrike ?? G.heelStrike ?? 0.25; // toe-up angle at touch-down
  const to = F.toeOff ?? G.toeOff ?? 0.55; // toe-down angle when the foot leaves
  const sho = G.heelOff ?? 0.66; // share of the stance after which the heel lifts
  const half = (S * beta) / 2;
  const bias = G.zBias ?? 0;
  // the ankle of a foot that stands on its toe (heel up by tau): higher and further along the travel
  const offZ = (tau) => (D.footFwd * (1 - Math.cos(tau)) + D.ankleH * Math.sin(tau)) * dirn;
  const offY = (tau) => D.ankleH * Math.cos(tau) + D.footFwd * Math.sin(tau);
  const yHs = D.ankleH * Math.cos(hs) + D.footBack * Math.sin(hs);
  let z, y, pitch;
  if (pf < beta) {
    const s = pf / beta;
    z = half * (1 - 2 * s) + bias;
    y = D.ankleH;
    pitch = 0;
    if (s < 0.12 && hs > 0) {
      const tau = hs * (1 - s / 0.12);
      pitch = -tau;
      y = D.ankleH * Math.cos(tau) + D.footBack * Math.sin(tau);
    }
    if (s > sho) {
      const tau = to * smoothstep(sho, 1, s);
      pitch = tau;
      y = offY(tau);
      z += offZ(tau);
    }
  } else {
    const u = (pf - beta) / (1 - beta);
    const z0 = -half + bias + offZ(to);
    const z1 = half + bias;
    const m = -S * (1 - beta); // the stance speed, so the foot leaves and lands without a jerk
    const u2 = u * u, u3 = u2 * u;
    z = (2 * u3 - 3 * u2 + 1) * z0 + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * z1 + (u3 - u2) * m;
    const hump = Math.sin(Math.PI * Math.pow(u, F.humpSkew ?? G.humpSkew ?? 0.85));
    y = D.ankleH + (F.stepH ?? G.stepH) * hump + (offY(to) - D.ankleH) * (1 - smoothstep(0, 0.4, u)) + (yHs - D.ankleH) * smoothstep(0.6, 1, u);
    pitch = lerp(to, -hs, smoothstep(0.1, 0.9, u)) + (F.swingPitch ?? G.swingPitch ?? 0) * Math.sin(Math.PI * u);
  }
  return { x: side * (F.stepW ?? G.stepW), y, z, pitch };
}

function gaitPose(G, S, ph) {
  const beta = G.duty;
  const pr = G.phaseR ?? 0.5;
  const dirn = G.travel ? (G.travel[1] < -1e-6 ? -1 : 1) : S < 0 ? -1 : 1;
  const feet = { L: footAt(G, S, frac(ph), 1, G.L || {}), R: footAt(G, S, frac(ph - pr), -1, G.R || {}) };
  // `travel: [x, z]` (unit, body frame: x = its left, z = its front) — a gait that travels that way while the body faces
  // ahead (a strafe, a diagonal, a step back): the foot's place along the travel is laid along that direction
  if (G.travel) {
    for (const f of [feet.L, feet.R]) {
      const a = f.z;
      f.x += a * G.travel[0];
      f.z = a * G.travel[1];
    }
  }
  const c1 = Math.cos(TAU * ph);
  const side = Math.sin(TAU * (ph + 0.25 - beta / 2)); // +1 at the middle of the left stance, -1 at the right
  const bobC = Math.cos(2 * TAU * (ph - beta / 2)); // +1 at mid-stance of either foot
  const yaw = -G.pelvisYaw * c1 * dirn;
  const roll = G.pelvisRoll * side;
  const pitch = G.lean * 0.45 + (G.pitchBob ?? 0) * bobC;
  const pelvisRot = [pitch, yaw, roll];
  const Qp = new THREE.Quaternion().setFromEuler(_e.set(pitch, yaw, roll, "XYZ"));
  let py = G.pelvisH + G.bob * bobC + (G.lurch ?? 0) * side;
  const px = G.sway * side;
  const pz = G.pelvisZ ?? 0;
  // the pelvis never rides higher than the legs can reach
  const maxR = 2 * D.legLen * 0.985;
  for (const s of ["L", "R"]) {
    const h = new V3((s === "L" ? 1 : -1) * D.hipX, 0, 0).applyQuaternion(Qp);
    const f = feet[s];
    const r = Math.hypot(f.x - (px + h.x), f.z - (pz + h.z));
    py = Math.min(py, f.y + Math.sqrt(Math.max(0, maxR * maxR - r * r)) - h.y);
  }
  const pose = { pelvisPos: [px, py, pz], pelvisRot };
  const inv = Qp.clone().invert();
  for (const s of ["L", "R"]) {
    const sg = s === "L" ? 1 : -1;
    const hip = new V3(sg * D.hipX, 0, 0).applyQuaternion(Qp).add(new V3(px, py, pz));
    const f = feet[s];
    const kneeYaw = yaw * 0.5 + sg * ((G[s] || {}).toeOut ?? G.toeOut ?? 0.1);
    const sol = solveLeg(hip, new V3(f.x, f.y, f.z), new V3(Math.sin(kneeYaw), 0, Math.cos(kneeYaw)), D.legLen);
    _e.setFromQuaternion(inv.clone().multiply(sol.q), "XYZ");
    pose["hip" + s] = [_e.x, _e.y, _e.z];
    pose["knee" + s] = sol.knee;
    pose["ankle" + s] = ankleForPitch(sol.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, sol.knee)), f.pitch);
  }
  // spine counters the pelvis, the head stays on the travel line, the arms swing against the legs
  const twist = (G.chestYaw + G.pelvisYaw) * 0.5 * c1 * dirn;
  pose.lowSpineRot = [G.lean * 0.3, twist, -roll * 0.55];
  pose.upChestRot = [G.lean * 0.25, twist, -roll * 0.35];
  pose.headRot = [-G.lean * 0.85 + (G.headPitch ?? 0), -G.chestYaw * c1 * dirn * 0.9, -roll * 0.1];
  const a = Math.cos(TAU * (ph - (G.armLag ?? 0.04))) * dirn;
  const out = G.armOut ?? 0.1;
  const tw = G.armTwist ?? 0;
  pose.shL = [(G.armBias ?? 0) + G.armSwing * a, -tw, out];
  pose.shR = [(G.armBias ?? 0) - G.armSwing * a, tw, -out];
  // elbows: a smooth bulge while the arm is in front (no kink)
  const fl = (v) => 0.5 * (v + Math.sqrt(v * v + 0.04));
  pose.elL = -(G.elbow + (G.elbowSwing ?? 0) * fl(-a));
  pose.elR = -(G.elbow + (G.elbowSwing ?? 0) * fl(a));
  if (G.upper) Object.assign(pose, G.upper(ph, { c1, side, a, roll, twist, lean: G.lean, bobC }));
  return pose;
}

/** Bake a gait description into a keyed cycle clip spec. */
export function bakeGait(G) {
  const N = G.keys ?? 24;
  const S = G.stride * (G.backward && !G.travel ? -1 : 1);
  const keys = [];
  for (let i = 0; i < N; i++) keys.push({ u: i / N, pose: gaitPose(G, S, i / N) });
  const pr = G.phaseR ?? 0.5;
  // flat-foot window inside the stance: after the heel strike has rolled down, before the heel lifts
  const a = 0.14 * G.duty;
  const b = ((G.heelOff ?? 0.66) - 0.03) * G.duty;
  return {
    name: G.name, kind: "cycle", dur: G.period, stride: G.stride, backward: !!G.backward, keys,
    contacts: { L: [[a, b]], R: [[a + pr, b + pr]] },
    events: [{ u: 0, name: "step_L" }, { u: pr, name: "step_R" }],
    expr: G.expr ?? null, hands: G.hands ?? null, label: G.label,
  };
}
