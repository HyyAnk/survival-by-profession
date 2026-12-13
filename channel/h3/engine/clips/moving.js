// Wave 5 getting around — jump + land, vault, climb ladder / fence, stairs, crawl, balance, swim / wade.
// Hand-keyed for this rig (head 45 cm across on a short body). The moves where hands and feet go ON things (rungs, a rail,
// a wall top, the ground of a crawl) are written as TARGETS in the clip's start frame (+ the clip's root motion) and baked
// with the rig's own two-bone IK into ordinary keyed poses (`bakeIK`, like gait.js does for gaits); in a scene the engine
// then holds those hands / feet on the world spots (clip `grips` -> reaches, engine/motion-terrain.js).
// Figure space: +z = the front, +x = the figure's LEFT, y up; reference skeleton (rig v2 proportions).
import * as THREE from "../../vendor/three.module.js";
import { bakeGait } from "./gait.js";
import { HUMAN_STAND as HS } from "./human.js";
import { mirrorClip } from "./falls.js";
import { qposeFromPose, smooth01, lerp, clamp, frac, clipRoot } from "../motion.js";
import { dimsForRig, fkPose, solveLeg, solveArm, ankleForPitch } from "../motion-ik.js";

const V3 = THREE.Vector3;
const Q4 = THREE.Quaternion;
const D = dimsForRig(null);
const _e = new THREE.Euler();
const eul = (q) => {
  _e.setFromQuaternion(q, "XYZ");
  return [_e.x, _e.y, _e.z];
};
const rxq = (a) => new Q4().setFromAxisAngle(new V3(1, 0, 0), a);
const sm = (u, a, b) => smooth01((u - a) / (b - a));
const arc = (u, a, b) => (u <= a || u >= b ? 0 : Math.sin((Math.PI * (u - a)) / (b - a)));
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** 1 inside [a, b], easing in / out over e on either side (poles, toe angles: never a switch from one frame to the next) */
const win = (u, a, b, e = 0.04) => sm(u, a - e, a + e) * (1 - sm(u, b - e, b + e));
const addv = (a, b) => a.map((v, i) => v + b[i]);
const AH = D.ankleH;

// ---------------------------------------------------------------------------
// Bake: targets -> keyed pose channels
// ---------------------------------------------------------------------------
/**
 * One pose from a target description (figure space):
 *   { pose: { pelvisPos, pelvisRot, lowSpineRot, upChestRot, headRot, wrist…, … },
 *     feet:  { L: { p: [x, y, z], pitch, ankle, pole, rel }, R },   ankle target; `rel` = relative to the hip
 *     hands: { L: { p, pole, rel }, R } }                            wrist target;  `rel` = relative to the shoulder
 */
function solvePose(S) {
  const pose = { ...S.pose };
  const P = qposeFromPose(pose);
  const F = fkPose(P, D);
  for (const s of ["L", "R"]) {
    const sg = s === "L" ? 1 : -1;
    const ft = S.feet && S.feet[s];
    if (ft) {
      const hip = F["hip" + s + "P"];
      const tgt = new V3(...ft.p);
      if (ft.rel) tgt.add(hip);
      const pole = new V3(...(ft.pole || [0.15 * sg, 0, 1])).normalize();
      const sol = solveLeg(hip, tgt, pole, D.legLen);
      pose["hip" + s] = eul(F.pelvisQ.clone().invert().multiply(sol.q));
      pose["knee" + s] = sol.knee;
      pose["ankle" + s] = ft.ankle ?? ankleForPitch(sol.q.clone().multiply(rxq(sol.knee)), ft.pitch ?? 0);
    }
    const hd = S.hands && S.hands[s];
    if (hd) {
      const sh = F["sh" + s + "P"];
      const tgt = new V3(...hd.p);
      if (hd.rel) tgt.add(sh);
      const pole = new V3(...(hd.pole || [0.6 * sg, -0.7, -0.3])).normalize();
      const sol = solveArm(sh, tgt, pole, D.arm1, D.arm2);
      pose["sh" + s] = eul(F.chestQ.clone().invert().multiply(sol.q));
      pose["el" + s] = sol.elbow;
    }
  }
  return pose;
}

/** Keep Euler channels continuous from key to key (no 2 pi wraps for the per-channel splines). */
function unwrapKeys(keys) {
  const last = {};
  for (const k of keys) {
    for (const [ch, v] of Object.entries(k.pose)) {
      if (!Array.isArray(v) || ch.endsWith("Pos")) continue;
      const p = last[ch];
      if (p) {
        // the same rotation has two XYZ triples: (x, y, z) and (x + pi, pi - y, z + pi) — take the one nearest the key before
        const near = (t) => t.map((a, i) => a + 2 * Math.PI * Math.round((p[i] - a) / (2 * Math.PI)));
        const A = near(v), B = near([v[0] + Math.PI, Math.PI - v[1], v[2] + Math.PI]);
        const dist = (t) => t.reduce((m, a, i) => m + Math.abs(a - p[i]), 0);
        k.pose[ch] = dist(B) < dist(A) ? B : A;
      }
      last[ch] = k.pose[ch];
    }
  }
  return keys;
}

/** A clip from a sampler: `sample(u)` -> target description (above); n keys (a cycle wraps, a one-shot ends on u = 1). */
function bakeIK({ n = 24, sample, ...clip }) {
  const cyc = clip.kind === "cycle";
  const keys = [];
  for (let i = 0; i < (cyc ? n : n + 1); i++) {
    const u = i / n;
    keys.push({ u, pose: solvePose(sample(u)) });
  }
  return { ...clip, keys: unwrapKeys(keys) };
}

/**
 * Where a hand / foot is: held at spots (`holds`: [{ a, b, p }] in the clip frame), carried from one to the next in an
 * arc (`lift` up, `back` toward -z, or through a `via` point — all of the next hold).
 */
function limb(holds, u) {
  if (u <= holds[0].b) return holds[0].p.slice();
  for (let i = 0; i < holds.length; i++) {
    const H = holds[i];
    if (u >= H.a && u <= H.b) return H.p.slice();
    const N = holds[i + 1];
    if (N && u > H.b && u < N.a) {
      const s = smooth01((u - H.b) / (N.a - H.b));
      const raw = (u - H.b) / (N.a - H.b);
      let p;
      if (N.via) p = H.p.map((v, k) => (1 - s) * (1 - s) * v + 2 * s * (1 - s) * N.via[k] + s * s * N.p[k]);
      else p = mix(H.p, N.p, s);
      const up = Math.sin(Math.PI * raw);
      p[1] += (N.lift ?? 0) * up;
      p[2] -= (N.back ?? 0) * up;
      return p;
    }
  }
  return holds[holds.length - 1].p.slice();
}

/** A smooth path through keyed values [[u, [..]], …] (Catmull-Rom; flat before the first / after the last key). */
function path(keys, u) {
  if (u <= keys[0][0]) return keys[0][1].slice();
  const n = keys.length;
  if (u >= keys[n - 1][0]) return keys[n - 1][1].slice();
  let i = 0;
  while (i + 1 < n && keys[i + 1][0] < u) i++;
  const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(n - 1, i + 2)][1];
  const s = (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  const s2 = s * s, s3 = s2 * s;
  return p1.map((v, k) => 0.5 * (2 * v + (-p0[k] + p2[k]) * s + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * s2 + (-p0[k] + 3 * v - 3 * p2[k] + p3[k]) * s3));
}

/** The same root-height curve as engine/motion-terrain.js (`rootY` key: share of the height change). */
function curveAt(list, u) {
  if (u <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [u1, k1] = list[i], [u0, k0] = list[i - 1];
    if (u <= u1) return lerp(k0, k1, smooth01((u - u0) / Math.max(1e-6, u1 - u0)));
  }
  return list[list.length - 1][1];
}

// clip frame -> figure space: minus the root at u (z / x from the root keys, y = H x the height curve)
const toFig = (p, r) => [p[0] - r.x, p[1] - r.y, p[2] - r.z];
const rootAtU = (root, u, rootY, H) => {
  const r = clipRoot({ root }, u);
  return { x: r.x, z: r.z, y: rootY ? curveAt(rootY, u) * H : 0 };
};

// the stance, measured once (figure space): where its feet and hands are
const SF = (() => {
  const F = fkPose(qposeFromPose(HS), D);
  const a = (v) => [v.x, v.y, v.z];
  return { anL: [F.anLP.x, AH, F.anLP.z], anR: [F.anRP.x, AH, F.anRP.z], haL: a(F.haLP), haR: a(F.haRP) };
})();
const STAND_T = { pelvisPos: HS.pelvisPos, pelvisRot: HS.pelvisRot, lowSpineRot: HS.lowSpineRot, upChestRot: HS.upChestRot, headRot: HS.headRot };
const BOTH = { L: [[0, 1]], R: [[0, 1]] };

// ---------------------------------------------------------------------------
// LADDER: on, climb (a cycle that rises), off at the top onto a floor
// ---------------------------------------------------------------------------
// The rung plane is LZ ahead of the root; rungs every 0.3 (figure units) from the ground under the climber. Per cycle the
// body rises two rungs (C): each foot and each hand moves up two rungs once, held still on its rung the rest of the time.
// Order: right foot, left hand, left foot, right hand. In a scene the root rises with the cycle's own clock
// (motion-terrain.js) and the hands / feet are held on the rungs; `ladder: { at, base, gap, top }` on the segment.
const LZ = 0.42, C = 0.6, GAP = 0.3;
const ladY = (u, a, b, low) => {
  const d = b - a, v = frac(u - a);
  return low - C * v + C * smooth01(Math.min(1, v / d));
};
const ladDz = (u, a, b, back) => {
  const d = b - a, v = frac(u - a);
  return v < d ? -back * Math.sin((Math.PI * v) / d) : 0;
};
const HAND_LOW = 1.13; // the wrist when a hand leaves its rung (rung + 0.02)
function climbS(u) {
  const w = Math.sin(2 * Math.PI * u);
  return {
    pose: {
      pelvisPos: [0.02 * w, 0.78 + 0.01 * Math.cos(4 * Math.PI * u), -0.12], pelvisRot: [0.14, 0.04 * w, 0.03 * w], // (hips well back: the big head clears the rungs)
      lowSpineRot: [0.05, -0.03 * w, 0], upChestRot: [0.04, -0.05 * w, 0], headRot: [-0.3, 0.03 * w, 0], wristL: [0.3, 0, 0], wristR: [0.3, 0, 0],
    },
    feet: {
      R: { p: [-0.11, ladY(u, 0, 0.3, AH), LZ - 0.07 + ladDz(u, 0, 0.3, 0.12)], pitch: 0.15 * arc(frac(u), 0, 0.3), pole: [-0.3, 0, 1] },
      L: { p: [0.11, ladY(u, 0.5, 0.8, AH), LZ - 0.07 + ladDz(u, 0.5, 0.8, 0.12)], pitch: 0.15 * arc(frac(u), 0.5, 0.8), pole: [0.3, 0, 1] },
    },
    hands: {
      // hands by the rails (x 0.235), elbows out; a reaching hand swings out sideways and up past the head, never across it
      L: { p: [0.235 - 0.6 * ladDz(u, 0.15, 0.4, 0.1), ladY(u, 0.15, 0.4, HAND_LOW), LZ - 0.03 + ladDz(u, 0.15, 0.4, 0.04)], pole: [1, -0.25, -0.1] },
      R: { p: [-0.235 + 0.6 * ladDz(u, 0.65, 0.9, 0.1), ladY(u, 0.65, 0.9, HAND_LOW), LZ - 0.03 + ladDz(u, 0.65, 0.9, 0.04)], pole: [-1, -0.25, -0.1] },
    },
  };
}
const climbLadder = bakeIK({
  name: "climb_ladder", label: "Leo thang (chu kỳ đi lên)", kind: "cycle", dur: 1.5, stride: 1, n: 24,
  climb: { rise: C, top: 5 }, ladderZ: LZ, contacts: { L: [], R: [] }, expr: "focused", hands: "grip",
  events: [{ u: 0.3, name: "rung_R" }, { u: 0.8, name: "rung_L" }],
  grips: [
    { limb: "footR", u: [0.3, 1.0], on: "rung" },
    { limb: "footL", u: [0.8, 1.5], on: "rung" },
    { limb: "handL", u: [0.4, 1.15], on: "rung", lean: 0 },
    { limb: "handR", u: [0.9, 1.65], on: "rung", lean: 0 },
  ],
  sample: climbS,
});

// onto the ladder from the stance: one step in, the hands on rungs 4 and 5, the left foot onto rung 1 (= the climb at u 0)
const ON_RZ = 0.18;
const ON_ROOT = [{ u: 0.08, z: 0 }, { u: 0.6, z: ON_RZ, ease: "inOut" }];
function onS(u) {
  const r = rootAtU(ON_ROOT, u);
  const E = climbS(0);
  const inClip = (p) => [p[0], p[1], p[2] + ON_RZ];
  const k = sm(u, 0.05, 0.95);
  const pose = {};
  for (const ch of ["pelvisRot", "lowSpineRot", "upChestRot", "headRot"]) pose[ch] = mix(STAND_T[ch], E.pose[ch], k);
  pose.pelvisPos = toFig(mix(HS.pelvisPos, inClip(E.pose.pelvisPos), k), r);
  pose.wristL = mix([0, 0, 0], E.pose.wristL, sm(u, 0.3, 0.6));
  pose.wristR = mix([0, 0, 0], E.pose.wristR, sm(u, 0.2, 0.45));
  const fR = limb([{ a: 0, b: 0.2, p: SF.anR }, { a: 0.48, b: 1, p: inClip(E.feet.R.p), lift: 0.06 }], u);
  const fL = limb([{ a: 0, b: 0.56, p: SF.anL }, { a: 0.9, b: 1, p: inClip(E.feet.L.p), lift: 0.08, back: 0.1 }], u);
  const hR = limb([{ a: 0, b: 0.06, p: SF.haR }, { a: 0.36, b: 1, p: inClip(E.hands.R.p), back: 0.06 }], u);
  const hL = limb([{ a: 0, b: 0.2, p: SF.haL }, { a: 0.52, b: 1, p: inClip(E.hands.L.p), back: 0.06 }], u);
  return {
    pose,
    feet: { L: { p: toFig(fL, r), pole: [0.3, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.3, 0, 1] } },
    hands: { L: { p: toFig(hL, r), pole: [1, -0.25, -0.1] }, R: { p: toFig(hR, r), pole: [-1, -0.25, -0.1] } },
  };
}
const ladderOn = bakeIK({
  name: "ladder_on", label: "Lên thang (tay bám, chân lên bậc 1)", kind: "oneshot", dur: 1.3, n: 26, root: ON_ROOT,
  ladderZ: LZ + ON_RZ, contacts: { L: [[0, 0.56]], R: [[0, 0.2], [0.48, 1]] }, expr: "focused",
  hands: [[0, "open"], [0.32, { L: "open", R: "grip" }], [0.5, "grip"]],
  grips: [{ limb: "handR", u: [0.36, 1], on: "rung", lean: 0 }, { limb: "handL", u: [0.52, 1], on: "rung", lean: 0 }, { limb: "footL", u: [0.9, 1], on: "rung" }],
  events: [{ u: 0.36, name: "grab" }, { u: 0.9, name: "rung_L" }],
  sample: onS,
});

// off at the top: two more steps up the rungs, the hands go onto the floor, a foot onto it, the body over the edge, the
// other foot, up. The floor is FIVE rungs over the rung the right foot stands on when the clip starts (`climb.top`):
// toY = ladder.top. The root rises with the lower foot (nothing of the body is ever under the root).
const OFF_H = 5 * GAP;
const OFF_ROOT = [{ u: 0.55, z: 0 }, { u: 0.95, z: LZ + 0.5, ease: "inOut" }]; // (ends ~0.3 in from the lip)
const OFF_Y = [[0.02, 0], [0.18, 0.2], [0.25, 0.2], [0.41, 0.4], [0.47, 0.4], [0.63, 0.6], [0.64, 0.6], [0.8, 0.8], [0.81, 0.8], [0.95, 1]];
function offS(u) {
  const r = rootAtU(OFF_ROOT, u, OFF_Y, OFF_H);
  const E = climbS(0);
  const fin = (p) => [p[0], p[1] + OFF_H, p[2] + LZ + 0.5]; // the stance on the floor at the end
  const floorZ = LZ + 0.22;
  const fR = limb([
    { a: 0, b: 0.02, p: E.feet.R.p },
    { a: 0.18, b: 0.47, p: [-0.11, 2 * GAP + AH, LZ - 0.07], back: 0.1 },
    { a: 0.63, b: 0.81, p: [-0.11, 4 * GAP + AH, LZ - 0.07], back: 0.1 },
    { a: 0.95, b: 1, p: fin(SF.anR), via: [-0.12, OFF_H + 0.2, LZ - 0.02] },
  ], u);
  const fL = limb([
    { a: 0, b: 0.25, p: E.feet.L.p },
    { a: 0.41, b: 0.64, p: [0.11, 3 * GAP + AH, LZ - 0.07], back: 0.1 },
    { a: 0.8, b: 1, p: [0.11, OFF_H + AH, LZ + 0.36], via: [0.13, OFF_H + 0.24, LZ - 0.02] },
  ], u);
  const hL = limb([
    { a: 0, b: 0.12, p: E.hands.L.p },
    { a: 0.28, b: 0.72, p: [0.24, OFF_H + D.handR, floorZ], lift: 0.12 },
    { a: 0.98, b: 1, p: fin(SF.haL) },
  ], u);
  const hR = limb([
    { a: 0, b: 0.33, p: E.hands.R.p },
    { a: 0.48, b: 0.74, p: [-0.24, OFF_H + D.handR, floorZ], lift: 0.12 },
    { a: 0.99, b: 1, p: fin(SF.haR) },
  ], u);
  // the hips follow the feet up, then go forward over the edge (the torso bends over the floor), then up to stand
  const pel = path([
    [0, E.pose.pelvisPos], [0.18, [0.02, 1.0, -0.06]], [0.41, [-0.02, 1.32, -0.05]], [0.63, [0.02, 1.56, 0.05]],
    [0.74, [0, 1.74, 0.26]], [0.86, [0, 1.98, 0.52]], [1, fin(HS.pelvisPos)],
  ], u);
  const bend = path([[0, [0]], [0.3, [0.15]], [0.6, [0.42]], [0.74, [0.64]], [0.9, [0.28]], [1, [0]]], u)[0];
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [lerp(0.14, HS.pelvisRot[0], sm(u, 0.85, 1)) + bend * 0.45, 0, 0],
    lowSpineRot: [0.05 + bend * 0.35, 0, 0], upChestRot: [0.04 + bend * 0.25, 0, 0], headRot: [-0.3 - bend * 0.55 + 0.25 * sm(u, 0.85, 1), 0, 0],
    wristL: [0.3 * (1 - sm(u, 0.85, 1)), 0, 0], wristR: [0.3 * (1 - sm(u, 0.85, 1)), 0, 0],
  };
  return {
    pose,
    feet: { L: { p: toFig(fL, r), pole: [0.3, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.3, 0, 1] } },
    hands: { L: { p: toFig(hL, r), pole: [0.8, -0.3, -0.3] }, R: { p: toFig(hR, r), pole: [-0.8, -0.3, -0.3] } },
  };
}
const ladderOff = bakeIK({
  name: "ladder_off", label: "Lên tới đỉnh thang → bước lên sàn", kind: "oneshot", dur: 2.6, n: 52, root: OFF_ROOT, rootY: OFF_Y,
  ladderZ: LZ, contacts: { L: [[0.84, 1]], R: [[0.97, 1]] }, expr: [[0, "focused"], [0.8, "grim"]],
  hands: [[0, "grip"], [0.2, { L: "flat", R: "grip" }], [0.4, "flat"], [0.9, "open"]],
  grips: [
    { limb: "footR", u: [0.18, 0.47], on: "rung" }, { limb: "footR", u: [0.63, 0.81], on: "rung" },
    { limb: "footL", u: [0, 0.25], on: "rung" }, { limb: "footL", u: [0.41, 0.64], on: "rung" },
    { limb: "handL", u: [0, 0.12], on: "rung", lean: 0 }, { limb: "handR", u: [0, 0.33], on: "rung", lean: 0 },
    { limb: "handL", u: [0.28, 0.68], on: "ledge", hand: "flat" }, { limb: "handR", u: [0.48, 0.70], on: "ledge", hand: "flat" },
  ],
  events: [{ u: 0.18, name: "rung_R" }, { u: 0.41, name: "rung_L" }, { u: 0.8, name: "step_L" }, { u: 0.95, name: "step_R" }],
  sample: offS,
});

// --- LADDER DOWN: climb down a vertical ladder (step back from top floor onto rungs, descend 2 rungs/cycle, step off onto ground)
const climbLadderDown = bakeIK({
  name: "climb_ladder_down", label: "Leo thang xuống (chu kỳ đi xuống)", kind: "cycle", dur: 1.6, stride: 1, n: 24,
  climb: { rise: -C, dir: -1, top: 5 }, ladderZ: LZ, contacts: { L: [], R: [] }, expr: "focused", hands: "grip",
  events: [{ u: 0.2, name: "rung_L" }, { u: 0.7, name: "rung_R" }],
  grips: [
    { limb: "footR", u: [0, 0.7], on: "rung" },
    { limb: "footL", u: [0.5, 1.2], on: "rung" },
    { limb: "handL", u: [0.85, 1.6], on: "rung", lean: 0 },
    { limb: "handR", u: [0.35, 1.1], on: "rung", lean: 0 },
  ],
  sample: (u) => {
    const S = climbS(1 - u);
    // look slightly downward at the rungs while descending (kept consistent across start/end of cycle)
    S.pose.headRot = [0.16, S.pose.headRot[1], S.pose.headRot[2]];
    return S;
  },
});

const DOWN_ON_ROOT = OFF_ROOT.slice().reverse().map((k) => ({ ...k, u: +(1 - k.u).toFixed(4), z: +(k.z - (LZ + 0.5)).toFixed(4) }));
const DOWN_ON_Y = OFF_Y.slice().reverse().map(([u, y]) => [+(1 - u).toFixed(4), +(1 - y).toFixed(4)]);
const ladderDownOn = bakeIK({
  name: "ladder_down_on", label: "Xuống thang từ mép sàn (bám mép, bước xuống bậc)", kind: "oneshot", dur: 2.5, n: 50,
  root: DOWN_ON_ROOT, rootY: DOWN_ON_Y, climbDownOn: true,
  ladderZ: -0.5, contacts: { L: [[0, 0.16]], R: [[0, 0.03]] }, expr: [[0, "focused"], [0.25, "grim"], [0.8, "focused"]],
  hands: [[0, "open"], [0.22, "flat"], [0.65, { L: "grip", R: "flat" }], [0.88, "grip"]],
  grips: [
    { limb: "handR", u: [0.30, 0.48], on: "ledge", hand: "flat" }, { limb: "handL", u: [0.32, 0.58], on: "ledge", hand: "flat" },
    { limb: "handR", u: [0.67, 1], on: "rung", lean: 0 }, { limb: "handL", u: [0.88, 1], on: "rung", lean: 0 },
    { limb: "footL", u: [0.36, 0.59], on: "rung" }, { limb: "footL", u: [0.75, 1], on: "rung" },
    { limb: "footR", u: [0.19, 0.37], on: "rung" }, { limb: "footR", u: [0.53, 0.82], on: "rung" },
  ],
  events: [{ u: 0.2, name: "step_L" }, { u: 0.37, name: "rung_R" }, { u: 0.59, name: "rung_L" }, { u: 0.82, name: "rung_R" }],
  sample: (u) => {
    const v = 1 - u;
    const S = offS(v);
    const r0 = rootAtU(OFF_ROOT, v, OFF_Y, OFF_H);
    const rNew = rootAtU(DOWN_ON_ROOT, u, DOWN_ON_Y, -OFF_H);
    // keep world positions exact relative to the upper floor origin -> shift back to starting root
    const dx = r0.x - (rNew.x + 0), dy = r0.y - (rNew.y + OFF_H), dz = r0.z - (rNew.z + LZ + 0.5);
    S.pose.pelvisPos = [S.pose.pelvisPos[0] + dx, S.pose.pelvisPos[1] + dy, S.pose.pelvisPos[2] + dz];
    S.pose.headRot = [lerp(S.pose.headRot[0], 0.16, sm(u, 0.7, 1)), S.pose.headRot[1], S.pose.headRot[2]];
    return S;
  },
});

const DOWN_OFF_ROOT = [{ u: 0.4, z: 0 }, { u: 0.92, z: -ON_RZ, ease: "inOut" }];
const ladderDownOff = bakeIK({
  name: "ladder_down_off", label: "Bước xuống khỏi chân thang ra mặt đất", kind: "oneshot", dur: 1.3, n: 26,
  root: DOWN_OFF_ROOT, climbDownOff: true,
  ladderZ: LZ, contacts: { L: [[0.44, 1]], R: [[0, 0.52], [0.8, 1]] }, expr: "focused",
  hands: [[0, "grip"], [0.5, { L: "open", R: "grip" }], [0.7, "open"]],
  grips: [{ limb: "handL", u: [0, 0.48], on: "rung", lean: 0 }, { limb: "handR", u: [0, 0.64], on: "rung", lean: 0 }, { limb: "footL", u: [0, 0.1], on: "rung" }],
  events: [{ u: 0.44, name: "step_L" }, { u: 0.8, name: "step_R" }],
  sample: (u) => {
    const v = 1 - u;
    const S = onS(v);
    const r0 = rootAtU(ON_ROOT, v);
    const rNew = rootAtU(DOWN_OFF_ROOT, u);
    const dz = r0.z - (rNew.z + ON_RZ);
    S.pose.pelvisPos = [S.pose.pelvisPos[0], S.pose.pelvisPos[1], S.pose.pelvisPos[2] + dz];
    S.pose.headRot = [lerp(0.16, S.pose.headRot[0], sm(u, 0.1, 0.6)), S.pose.headRot[1], S.pose.headRot[2]];
    return S;
  },
});

// ---------------------------------------------------------------------------
// FENCE: up a chain-link / wooden fence (1.8), sit astride the top rail, both legs over, drop down the other side
// ---------------------------------------------------------------------------
// The fence plane is `planeZ` ahead of the root (`at` on the segment), its top rail `topY` (`top` on the segment, metres).
const FZ = 0.38, FTOP = 1.8;
const fEnd = (p) => [p[0], p[1], p[2] + FZ + 0.5];
const F_PEL = [
    // (the big head stays a head's width behind the fence until it is over the top rail)
    [0, HS.pelvisPos], [0.12, [0, 0.84, -0.04]], [0.2, [0, 0.8, -0.06]], [0.32, [-0.02, 1.08, -0.04]], [0.46, [0.02, 1.48, 0.02]],
    [0.58, [0, 1.82, 0.26]], [0.68, [0.03, 1.88, FZ]], [0.73, [0, 1.87, FZ + 0.06]],
    // hang-drop: off the rail forward, lowered on straight arms (hands on the rail behind the hips, shoulders kept above
    // them), let go with the feet ~0.5 over the ground
    [0.77, [0, 1.74, FZ + 0.3]], [0.82, [0, 1.56, FZ + 0.4]], [0.86, [0, 1.42, FZ + 0.42]], [0.925, fEnd([0, 0.6, -0.04])], [0.96, fEnd([0, 0.66, 0])], [1, fEnd(HS.pelvisPos)],
];
const F_ROOT = [{ u: 0.74, z: 0 }, { u: 0.93, z: FZ + 0.5, ease: "inOut" }];
function fenceS(u) {
  const r = rootAtU(F_ROOT, u);
  const near = FZ - 0.07, far = FZ + 0.07, rail = FTOP + 0.02;
  const end = (p) => [p[0], p[1], p[2] + FZ + 0.5];
  const fR = limb([
    { a: 0, b: 0.16, p: SF.anR },
    { a: 0.27, b: 0.44, p: [-0.12, 0.5, near], back: 0.08 },
    { a: 0.54, b: 0.56, p: [-0.12, 1.3, near], back: 0.1 },
    { a: 0.68, b: 0.76, p: [-0.12, 1.22, far], via: [-0.32, 2.12, FZ] },
    { a: 0.82, b: 0.85, p: [-0.12, 0.86, far], back: -0.06 }, // (a toe down the far side of the mesh while the hands lower the body)
    { a: 0.92, b: 1, p: end(SF.anR) },
  ], u);
  const fL = limb([
    { a: 0, b: 0.06, p: SF.anL },
    { a: 0.12, b: 0.3, p: [0.11, AH, 0.12] },
    { a: 0.42, b: 0.66, p: [0.12, 1.05, near], back: 0.1 },
    { a: 0.75, b: 0.77, p: [0.12, 1.18, far], via: [0.32, 2.12, FZ] },
    { a: 0.85, b: 0.86, p: [0.12, 0.72, far + 0.06] },
    { a: 0.925, b: 1, p: end(SF.anL) },
  ], u);
  // (a hand reaches the top rail only once a foot stands on the mesh: first both hands on the mesh at head height)
  const pelAt = (v) => path(F_PEL, v), pel = pelAt(u);
  const hR0 = limb([{ a: 0, b: 0.02, p: SF.haR }, { a: 0.1, b: 0.3, p: [-0.3, 1.45, FZ - 0.03] }, { a: 0.36, b: 0.86, p: [-0.3, rail, FZ + 0.02], back: 0.06 }, { a: 1, b: 1, p: end(SF.haR) }], u);
  const hL0 = limb([{ a: 0, b: 0.04, p: SF.haL }, { a: 0.12, b: 0.4, p: [0.3, 1.5, FZ - 0.03] }, { a: 0.46, b: 0.865, p: [0.3, rail, FZ + 0.02], back: 0.06 }, { a: 1, b: 1, p: end(SF.haL) }], u);
  // let go: the hands fall WITH the body (held relative to the hips), then come down to the sides
  const fallHand = (h0, sg, b) => {
    if (u <= b) return h0;
    const p0 = pelAt(b), off0 = [h0[0] - p0[0], h0[1] - p0[1], h0[2] - p0[2]];
    const st = SF[sg > 0 ? "haL" : "haR"], out = 1 - sm(u, 0.96, 1);
    const off1 = [st[0] - HS.pelvisPos[0] + 0.1 * sg * out, st[1] - HS.pelvisPos[1] + 0.06 * out, st[2] - HS.pelvisPos[2] + 0.12 * out];
    return addv(pel, mix(off0, off1, sm(u, b + 0.005, 0.96)));
  };
  const hR = fallHand(hR0, -1, 0.86), hL = fallHand(hL0, 1, 0.865);
  // the torso leans in to the fence going up, over the top rail at the top, upright astride it, curled at the landing
  const lean = path([[0, [0]], [0.15, [0.03]], [0.38, [0.06]], [0.5, [0.25]], [0.58, [0.42]], [0.66, [0.15]], [0.74, [0.08]], [0.84, [-0.04]], [0.925, [0.45]], [1, [0]]], u)[0];
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [HS.pelvisRot[0] + lean * 0.5, 0, 0], lowSpineRot: [0.04 + lean * 0.3, 0, 0], upChestRot: [0.03 + lean * 0.25, 0, 0],
    headRot: [-0.25 - lean * 0.4 + 0.2 * sm(u, 0.9, 1), 0, 0], wristL: [0.4 * arc(u, 0.1, 0.85), 0, 0], wristR: [0.4 * arc(u, 0.1, 0.85), 0, 0],
  };
  const kneeOut = (sg) => [sg * 0.55, 0.1, 1];
  return {
    pose,
    feet: {
      L: { p: toFig(fL, r), pole: mix([0.3, 0, 1], kneeOut(1), win(u, 0.6, 0.84, 0.05)), pitch: 0.2 * win(u, 0.1, 0.86) },
      R: { p: toFig(fR, r), pole: mix([-0.3, 0, 1], kneeOut(-1), win(u, 0.5, 0.84, 0.05)), pitch: 0.2 * win(u, 0.1, 0.86) },
    },
    hands: { L: { p: toFig(hL, r), pole: mix(mix([0.9, -0.3, -0.2], [0.6, -0.3, -1], sm(u, 0.66, 0.76)), [1, 0.2, 0], sm(u, 0.86, 0.9)) }, R: { p: toFig(hR, r), pole: mix(mix([-0.9, -0.3, -0.2], [-0.6, -0.3, -1], sm(u, 0.66, 0.76)), [-1, 0.2, 0], sm(u, 0.86, 0.9)) } },
  };
}
const climbFence = bakeIK({
  name: "climb_fence", label: "Trèo rào (lên, vắt qua, tay bám hạ người rồi buông)", kind: "oneshot", dur: 3.4, n: 68, root: F_ROOT, planeZ: FZ, topY: FTOP,
  contacts: { L: [[0, 0.06], [0.12, 0.3], [0.925, 1]], R: [[0, 0.16], [0.92, 1]] }, expr: [[0, "focused"], [0.5, "grim"], [0.82, "shout"], [0.92, "focused"]],
  hands: [[0, "open"], [0.1, "grip"], [0.885, "spread"], [0.97, "open"]],
  grips: [
    { limb: "handR", u: [0.1, 0.3], on: "face", d: -0.03 }, { limb: "handL", u: [0.12, 0.4], on: "face", d: -0.03 },
    { limb: "handR", u: [0.36, 0.86], on: "top", lean: 0, fadeOut: 0.28 }, { limb: "handL", u: [0.46, 0.865], on: "top", lean: 0, fadeOut: 0.28 },
    { limb: "footR", u: [0.27, 0.44], on: "face", d: -0.07 }, { limb: "footR", u: [0.54, 0.56], on: "face", d: -0.07 },
    { limb: "footL", u: [0.42, 0.66], on: "face", d: -0.07 }, { limb: "footR", u: [0.68, 0.76], on: "face", d: 0.07 }, { limb: "footL", u: [0.75, 0.77], on: "face", d: 0.07 }, { limb: "footR", u: [0.82, 0.85], on: "face", d: 0.07 },
  ],
  events: [{ u: 0.12, name: "grab" }, { u: 0.27, name: "fence_R" }, { u: 0.42, name: "fence_L" }, { u: 0.86, name: "let_go" }, { u: 0.92, name: "land" }],
  sample: fenceS,
});

// ---------------------------------------------------------------------------
// VAULT: a low wall / a car bonnet (0.9 high, its near face `planeZ` ahead): both hands on the top, the legs swing over
// to the right side, land on the far side, on (from a jog: put the wall ~0.75 ahead of where it starts)
// ---------------------------------------------------------------------------
const VZ = 0.75, VTOP = 0.9;
const V_ROOT = [{ u: 0, z: 0 }, { u: 0.25, z: 0.55 }, { u: 0.6, z: 1.3 }, { u: 1, z: 1.85, ease: "out" }];
function vaultS(u) {
  const r = rootAtU(V_ROOT, u);
  const end = (p) => [p[0], p[1], p[2] + 1.85];
  const top = VTOP + 0.02, hz = VZ + 0.1;
  const fL = limb([
    { a: 0, b: 0.02, p: [0.08, 0.14, -0.2] },
    { a: 0.1, b: 0.25, p: [0.08, AH, 0.45], lift: 0.05 },
    { a: 0.45, b: 0.45, p: [-0.46, 1.1, 0.98], via: [-0.4, 1.0, 0.4] },
    { a: 0.8, b: 1, p: end(SF.anL), via: [-0.05, 0.4, 1.5] },
  ], u);
  const fR = limb([
    { a: 0, b: 0.08, p: [-0.08, AH, -0.05] },
    { a: 0.42, b: 0.42, p: [-0.64, 1.1, 1.02], via: [-0.3, 1.02, 0.35] },
    { a: 0.62, b: 1, p: end([-0.09, AH, -0.32]), via: [-0.35, 0.55, 1.35] },
  ], u);
  // support phase: both hands planted on the top while the hips swing past them on the right; the right hand lets the legs
  // through (off at 0.46), the left (trailing) hand pushes off only as the right foot lands (0.62)
  const hL = limb([{ a: 0, b: 0.04, p: [0.2, 0.85, 0.05] }, { a: 0.2, b: 0.62, p: [0.13, top, hz] }, { a: 0.84, b: 0.86, p: end([0.4, 0.85, 0.05]), via: [0.5, 1.2, 1.2] }, { a: 1, b: 1, p: end(SF.haL) }], u);
  const hR = limb([{ a: 0, b: 0.04, p: [-0.2, 0.95, 0.2] }, { a: 0.21, b: 0.46, p: [-0.13, top, hz] }, { a: 0.66, b: 0.68, p: [-0.44, 1.05, 1.42], via: [-0.36, 1.2, 1.05] }, { a: 1, b: 1, p: end(SF.haR) }], u);
  const pel = path([
    [0, [0, 0.82, 0]], [0.12, [0, 0.8, 0.3]], [0.25, [0, 0.88, 0.52]], [0.36, [-0.12, 1.0, 0.72]], [0.46, [-0.26, 1.0, 0.92]],
    [0.55, [-0.14, 0.92, 1.12]], [0.66, [0, 0.74, 1.42]], [0.8, [0, 0.8, 1.62]], [1, end(HS.pelvisPos)],
  ], u);
  const side = path([[0, [0]], [0.22, [0.15]], [0.42, [1]], [0.55, [0.6]], [0.7, [0]], [1, [0]]], u)[0];
  const lean = path([[0, [0]], [0.2, [0.15]], [0.32, [0.45]], [0.44, [0.2]], [0.55, [-0.3]], [0.66, [-0.1]], [0.8, [0]], [1, [0]]], u)[0]; // over the hands, then back off them
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [0.2 * (1 - sm(u, 0.7, 1)) + 0.15 * side + 0.45 * lean, 0.35 * side, -0.75 * side],
    lowSpineRot: [0.12 + 0.15 * side + 0.3 * lean, -0.15 * side, 0.45 * side], upChestRot: [0.1 + 0.1 * side + 0.15 * lean, -0.1 * side, 0.3 * side],
    headRot: [0.2 * side - 0.05, -0.2 * side, -0.1 * side], wristL: [0.5 * arc(u, 0.15, 0.7), 0, 0], wristR: [0.5 * arc(u, 0.15, 0.52), 0, 0],
  };
  return {
    pose,
    feet: {
      L: { p: toFig(fL, r), pole: mix([0.2, 0, 1], [-0.3, 1, 0.2], win(u, 0.2, 0.7, 0.1)), pitch: 0.4 * win(u, 0.25, 0.78) },
      R: { p: toFig(fR, r), pole: mix([-0.2, 0, 1], [-0.3, 0.6, 0.7], win(u, 0.1, 0.6, 0.06)), pitch: 0.4 * win(u, 0.08, 0.6) },
    },
    hands: { L: { p: toFig(hL, r), pole: [1, -0.1, -0.3] }, R: { p: toFig(hR, r), pole: [-1, -0.1, -0.3] } },
  };
}
const vault = bakeIK({
  name: "vault", label: "Vượt tường thấp / nắp ca-pô (chống hai tay, chân vung sang phải)", kind: "oneshot", dur: 1.1, n: 44, root: V_ROOT,
  planeZ: VZ, topY: VTOP, previewFrom: "jog",
  contacts: { L: [[0.1, 0.25], [0.8, 1]], R: [[0, 0.08], [0.62, 1]] }, expr: [[0, "focused"], [0.3, "grim"], [0.75, "focused"]],
  hands: [[0, "open"], [0.16, "flat"], [0.55, { L: "flat", R: "spread" }], [0.8, "open"]],
  grips: [{ limb: "handL", u: [0.2, 0.62], on: "top", d: 0.1, hand: "flat", lean: 0 }, { limb: "handR", u: [0.21, 0.46], on: "top", d: 0.1, hand: "flat", lean: 0 }],
  events: [{ u: 0.1, name: "step_L" }, { u: 0.2, name: "hands_on" }, { u: 0.62, name: "land" }, { u: 0.8, name: "step_L" }],
  sample: vaultS,
});

const SWAP_LIMB = { handL: "handR", handR: "handL", footL: "footR", footR: "footL" };
function mirrorMovingClip(c, name, label) {
  const m = mirrorClip(c, name, label);
  if (c.grips) m.grips = c.grips.map((g) => ({ ...g, limb: SWAP_LIMB[g.limb] || g.limb }));
  if (Array.isArray(c.hands)) m.hands = c.hands.map(([u, h]) => [u, h && typeof h === "object" ? { ...(h.L ? { R: h.L } : {}), ...(h.R ? { L: h.R } : {}) } : h]);
  return m;
}
const vaultLeft = mirrorMovingClip(vault, "vault_left", "Vượt tường thấp / nắp ca-pô (chống hai tay, chân vung sang trái)");

// ---------------------------------------------------------------------------
// MANTLE & HIGH WALL CLIMB: solid walls / ledges / roofs without rungs
// ---------------------------------------------------------------------------
// mantle (~1.25 m chest-high wall/crate): plant both palms flat on top, hop/press up, step right foot onto ledge, stand
const MH = 1.25, MZ = 0.48;
const M_ROOT = [{ u: 0.15, z: 0 }, { u: 0.52, z: 0.32 }, { u: 0.86, z: MZ + 0.55, ease: "out" }, { u: 1, z: MZ + 0.62 }];
const M_Y = [[0.22, 0], [0.56, 1]];
function mantleS(u) {
  const r = rootAtU(M_ROOT, u, M_Y, MH);
  const fin = (p) => [p[0], p[1] + MH, p[2] + MZ + 0.62];
  const topZ = MZ + 0.24;
  const fR = limb([
    { a: 0, b: 0.2, p: SF.anR },
    { a: 0.54, b: 0.72, p: [-0.14, MH + AH, MZ + 0.36], via: [-0.22, MH + 0.28, MZ - 0.04] },
    { a: 0.9, b: 1, p: fin(SF.anR) },
  ], u);
  const fL = limb([
    { a: 0, b: 0.24, p: SF.anL },
    { a: 0.78, b: 1, p: fin(SF.anL), via: [0.14, MH + 0.22, MZ + 0.02] },
  ], u);
  const hL = limb([
    { a: 0, b: 0.02, p: SF.haL },
    { a: 0.18, b: 0.54, p: [0.22, MH + D.handR, topZ], lift: 0.1 },
    { a: 0.96, b: 1, p: fin(SF.haL) },
  ], u);
  const hR = limb([
    { a: 0, b: 0.02, p: SF.haR },
    { a: 0.18, b: 0.50, p: [-0.22, MH + D.handR, topZ], lift: 0.1 },
    { a: 0.96, b: 1, p: fin(SF.haR) },
  ], u);
  const pel = path([
    [0, HS.pelvisPos], [0.18, [0, 0.72, 0.04]], [0.36, [0, 1.15, 0.16]], [0.56, [0, MH + 0.56, MZ + 0.24]],
    [0.74, [0, MH + 0.68, MZ + 0.48]], [1, fin(HS.pelvisPos)],
  ], u);
  const lean = path([[0, [0]], [0.2, [0.3]], [0.48, [0.55]], [0.7, [0.38]], [1, [0]]], u)[0];
  return {
    pose: {
      pelvisPos: toFig(pel, r), pelvisRot: [HS.pelvisRot[0] + lean * 0.55, 0, 0],
      lowSpineRot: [0.05 + lean * 0.35, 0, 0], upChestRot: [0.04 + lean * 0.25, 0, 0],
      headRot: [-0.15 - lean * 0.45, 0, 0], wristL: [-0.5 * arc(u, 0.15, 0.65), 0, 0], wristR: [-0.5 * arc(u, 0.15, 0.55), 0, 0],
    },
    feet: { L: { p: toFig(fL, r), pole: [0.22, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.28, 0.2, 1] } },
    hands: { L: { p: toFig(hL, r), pole: [0.85, -0.25, -0.3] }, R: { p: toFig(hR, r), pole: [-0.85, -0.25, -0.3] } },
  };
}
const mantle = bakeIK({
  name: "mantle", label: "Chống tay trèo lên gờ / tường ngang ngực", kind: "oneshot", dur: 1.55, n: 36,
  root: M_ROOT, rootY: M_Y, planeZ: MZ, topY: MH,
  contacts: { L: [[0, 0.24], [0.78, 1]], R: [[0, 0.2], [0.54, 1]] }, expr: [[0, "focused"], [0.25, "grim"], [0.75, "focused"]],
  hands: [[0, "open"], [0.16, "flat"], [0.68, "open"]],
  grips: [
    { limb: "handL", u: [0.18, 0.54], on: "top", d: 0.22, hand: "flat", lean: 0.25 },
    { limb: "handR", u: [0.18, 0.50], on: "top", d: 0.22, hand: "flat", lean: 0.25 },
  ],
  events: [{ u: 0.18, name: "hands_on" }, { u: 0.54, name: "step_R" }, { u: 0.78, name: "step_L" }],
  sample: mantleS,
});

// wall_climb (~1.95 m solid wall): hop/reach to catch top lip, brace feet on vertical face, haul chest over, step up on top
const WH = 1.95, WZ = 0.42;
const W_ROOT = [{ u: 0.45, z: 0 }, { u: 0.85, z: WZ + 0.55, ease: "inOut" }, { u: 1, z: WZ + 0.62 }];
const W_Y = [[0.24, 0], [0.42, 0.36], [0.54, 0.52], [0.74, 0.54], [0.88, 1]];
function wallClimbS(u) {
  const r = rootAtU(W_ROOT, u, W_Y, WH);
  const fin = (p) => [p[0], p[1] + WH, p[2] + WZ + 0.62];
  const face = WZ - 0.06, topZ = WZ + 0.14;
  const fR = limb([
    { a: 0, b: 0.14, p: SF.anR },
    { a: 0.28, b: 0.44, p: [-0.12, 0.72, face], back: 0.08 },
    { a: 0.52, b: 0.64, p: [-0.14, 1.32, face], back: 0.1 },
    { a: 0.74, b: 0.84, p: [-0.16, WH + AH, WZ + 0.34], via: [-0.24, WH + 0.26, WZ - 0.04] },
    { a: 0.94, b: 1, p: fin(SF.anR) },
  ], u);
  const fL = limb([
    { a: 0, b: 0.12, p: SF.anL },
    { a: 0.36, b: 0.52, p: [0.12, 1.05, face], back: 0.08 },
    { a: 0.86, b: 1, p: fin(SF.anL), via: [0.16, WH + 0.24, WZ - 0.02] },
  ], u);
  const hL = limb([
    { a: 0, b: 0.02, p: SF.haL },
    { a: 0.20, b: 0.62, p: [0.24, WH + D.handR, topZ], back: 0.08 },
    { a: 0.97, b: 1, p: fin(SF.haL) },
  ], u);
  const hR = limb([
    { a: 0, b: 0.02, p: SF.haR },
    { a: 0.20, b: 0.60, p: [-0.24, WH + D.handR, topZ], back: 0.08 },
    { a: 0.97, b: 1, p: fin(SF.haR) },
  ], u);
  const pel = path([
    [0, HS.pelvisPos], [0.12, [0, 0.68, -0.02]], [0.24, [0, 1.18, -0.06]], [0.42, [0, 1.56, -0.04]],
    [0.58, [0, WH + 0.18, 0.12]], [0.72, [0, WH + 0.58, WZ + 0.24]], [0.85, [0, WH + 0.74, WZ + 0.5]], [1, fin(HS.pelvisPos)],
  ], u);
  const lean = path([[0, [0]], [0.14, [0.15]], [0.32, [0.2]], [0.56, [0.58]], [0.74, [0.45]], [1, [0]]], u)[0];
  return {
    pose: {
      pelvisPos: toFig(pel, r), pelvisRot: [HS.pelvisRot[0] + lean * 0.5, 0, 0],
      lowSpineRot: [0.05 + lean * 0.35, 0, 0], upChestRot: [0.04 + lean * 0.25, 0, 0],
      headRot: [-0.28 - lean * 0.4 + 0.25 * sm(u, 0.8, 1), 0, 0],
      wristL: [-0.45 * arc(u, 0.18, 0.74), 0, 0], wristR: [-0.45 * arc(u, 0.18, 0.68), 0, 0],
    },
    feet: { L: { p: toFig(fL, r), pole: [0.25, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.25, 0.1, 1] } },
    hands: { L: { p: toFig(hL, r), pole: [0.9, -0.25, -0.25] }, R: { p: toFig(hR, r), pole: [-0.9, -0.25, -0.25] } },
  };
}
const wallClimb = bakeIK({
  name: "wall_climb", label: "Leo tường cao (nhảy bám mép, đạp tường kéo người lên)", kind: "oneshot", dur: 2.35, n: 48,
  root: W_ROOT, rootY: W_Y, planeZ: WZ, topY: WH,
  contacts: { L: [[0, 0.12], [0.86, 1]], R: [[0, 0.14], [0.74, 0.84], [0.94, 1]] }, expr: [[0, "focused"], [0.2, "shout"], [0.55, "grim"], [0.86, "focused"]],
  hands: [[0, "open"], [0.16, "grab"], [0.48, "flat"], [0.76, "open"]],
  grips: [
    { limb: "handL", u: [0.20, 0.62], on: "top", d: 0.12, hand: "flat", lean: 0.3 },
    { limb: "handR", u: [0.20, 0.60], on: "top", d: 0.12, hand: "flat", lean: 0.3 },
    { limb: "footR", u: [0.28, 0.44], on: "face", d: -0.06 },
    { limb: "footL", u: [0.36, 0.52], on: "face", d: -0.06 },
    { limb: "footR", u: [0.52, 0.64], on: "face", d: -0.06 },
  ],
  events: [{ u: 0.14, name: "leap" }, { u: 0.2, name: "grab" }, { u: 0.28, name: "wall_R" }, { u: 0.74, name: "step_R" }],
  sample: wallClimbS,
});

// ---------------------------------------------------------------------------
// ROPE CLIMB: hand-over-hand climb up & controlled descent down a vertical rope
// ---------------------------------------------------------------------------
const ROPE_Z = 0.36, ROPE_C = 0.56, ROPE_H0 = 1.00;
function climbRopeS(u) {
  const w = Math.sin(2 * Math.PI * u);
  return {
    pose: {
      pelvisPos: [0.015 * w, 0.78 + 0.02 * Math.cos(4 * Math.PI * u), -0.08],
      pelvisRot: [0.1, 0.04 * w, 0.03 * w],
      lowSpineRot: [0.06, -0.04 * w, 0], upChestRot: [0.06, -0.06 * w, 0],
      headRot: [-0.34, 0.03 * w, 0], wristL: [0.2, 0, -0.2], wristR: [0.2, 0, 0.2],
    },
    feet: {
      L: { p: [0.05, ladY(u, 0.5, 0.8, AH + 0.12), ROPE_Z - 0.04 + ladDz(u, 0.5, 0.8, 0.08)], pole: [0.45, 0, 1] },
      R: { p: [-0.05, ladY(u, 0, 0.3, AH + 0.12), ROPE_Z - 0.04 + ladDz(u, 0, 0.3, 0.08)], pole: [-0.45, 0, 1] },
    },
    hands: {
      L: { p: [0.02, ladY(u, 0.15, 0.42, ROPE_H0), ROPE_Z + ladDz(u, 0.15, 0.42, 0.05)], pole: [0.7, -0.3, -0.3] },
      R: { p: [-0.02, ladY(u, 0.65, 0.92, ROPE_H0 + ROPE_C * 0.5), ROPE_Z + ladDz(u, 0.65, 0.92, 0.05)], pole: [-0.7, -0.3, -0.3] },
    },
  };
}
const climbRope = bakeIK({
  name: "climb_rope", label: "Leo dây thừng lên (tay kéo luân phiên, chân kẹp dây)", kind: "cycle", dur: 1.45, stride: 1, n: 24,
  climb: { rise: ROPE_C, rope: true, top: 5 }, ladderZ: ROPE_Z, contacts: { L: [], R: [] }, expr: "grim", hands: "grip",
  events: [{ u: 0.15, name: "grab_L" }, { u: 0.65, name: "grab_R" }],
  grips: [
    { limb: "handL", u: [0.42, 1.15], on: "rope", lean: 0 },
    { limb: "handR", u: [0.92, 1.65], on: "rope", lean: 0 },
  ],
  sample: climbRopeS,
});
const climbRopeDown = bakeIK({
  name: "climb_rope_down", label: "Tụt / leo xuống theo dây thừng", kind: "cycle", dur: 1.4, stride: 1, n: 24,
  climb: { rise: -ROPE_C, dir: -1, rope: true, top: 5 }, ladderZ: ROPE_Z, contacts: { L: [], R: [] }, expr: "focused", hands: "grip",
  events: [{ u: 0.2, name: "grab_L" }, { u: 0.7, name: "grab_R" }],
  grips: [
    { limb: "handL", u: [0.85, 1.58], on: "rope", lean: 0 },
    { limb: "handR", u: [0.35, 1.08], on: "rope", lean: 0 },
  ],
  sample: (u) => {
    const S = climbRopeS(1 - u);
    S.pose.headRot = [0.12, S.pose.headRot[1], S.pose.headRot[2]];
    return S;
  },
});
const ROPE_ON_Z = 0.14;
const ROPE_ON_ROOT = [{ u: 0.1, z: 0 }, { u: 0.65, z: ROPE_ON_Z, ease: "inOut" }];
const ropeOn = bakeIK({
  name: "rope_on", label: "Nắm dây thừng, kẹp chân bắt đầu leo", kind: "oneshot", dur: 1.15, n: 24,
  root: ROPE_ON_ROOT, ladderZ: ROPE_Z + ROPE_ON_Z, rope: true, contacts: { L: [[0, 0.45]], R: [[0, 0.25]] },
  expr: "focused", hands: [[0, "open"], [0.32, "grip"]],
  grips: [{ limb: "handR", u: [0.35, 1], on: "rope", lean: 0 }, { limb: "handL", u: [0.5, 1], on: "rope", lean: 0 }],
  events: [{ u: 0.35, name: "grab" }],
  sample: (u) => {
    const r = rootAtU(ROPE_ON_ROOT, u), E = climbRopeS(0), inC = (p) => [p[0], p[1], p[2] + ROPE_ON_Z], k = sm(u, 0.05, 0.95);
    const pose = {};
    for (const ch of ["pelvisRot", "lowSpineRot", "upChestRot", "headRot"]) pose[ch] = mix(STAND_T[ch], E.pose[ch], k);
    pose.pelvisPos = toFig(mix(HS.pelvisPos, inC(E.pose.pelvisPos), k), r);
    pose.wristL = mix([0, 0, 0], E.pose.wristL, sm(u, 0.3, 0.6));
    pose.wristR = mix([0, 0, 0], E.pose.wristR, sm(u, 0.2, 0.45));
    const fR = limb([{ a: 0, b: 0.25, p: SF.anR }, { a: 0.72, b: 1, p: inC(E.feet.R.p), lift: 0.08 }], u);
    const fL = limb([{ a: 0, b: 0.45, p: SF.anL }, { a: 0.9, b: 1, p: inC(E.feet.L.p), lift: 0.08 }], u);
    const hR = limb([{ a: 0, b: 0.06, p: SF.haR }, { a: 0.35, b: 1, p: inC(E.hands.R.p), back: 0.05 }], u);
    const hL = limb([{ a: 0, b: 0.2, p: SF.haL }, { a: 0.5, b: 1, p: inC(E.hands.L.p), back: 0.05 }], u);
    return { pose, feet: { L: { p: toFig(fL, r), pole: [0.45, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.45, 0, 1] } }, hands: { L: { p: toFig(hL, r), pole: [0.7, -0.3, -0.3] }, R: { p: toFig(hR, r), pole: [-0.7, -0.3, -0.3] } } };
  },
});
const ROPE_OFF_ROOT = [{ u: 0.5, z: 0 }, { u: 0.95, z: ROPE_Z + 0.5, ease: "inOut" }];
const ROPE_OFF_Y = [[0.05, 0], [0.45, 0.55], [0.78, 1]];
const ropeOff = bakeIK({
  name: "rope_off", label: "Lên tới đầu dây → trèo lên gờ / mái", kind: "oneshot", dur: 1.9, n: 38,
  root: ROPE_OFF_ROOT, rootY: ROPE_OFF_Y, ladderZ: ROPE_Z, rope: true, contacts: { L: [[0.82, 1]], R: [[0.94, 1]] },
  expr: [[0, "grim"], [0.8, "focused"]], hands: [[0, "grip"], [0.45, "flat"], [0.9, "open"]],
  grips: [{ limb: "handL", u: [0, 0.3], on: "rope", lean: 0 }, { limb: "handR", u: [0.42, 0.7], on: "ledge", hand: "flat" }, { limb: "handL", u: [0.44, 0.7], on: "ledge", hand: "flat" }],
  events: [{ u: 0.78, name: "step_L" }, { u: 0.94, name: "step_R" }],
  sample: (u) => {
    const H = 1.2, r = rootAtU(ROPE_OFF_ROOT, u, ROPE_OFF_Y, H), E = climbRopeS(0), fin = (p) => [p[0], p[1] + H, p[2] + ROPE_Z + 0.5];
    const fR = limb([{ a: 0, b: 0.25, p: E.feet.R.p }, { a: 0.94, b: 1, p: fin(SF.anR), via: [-0.14, H + 0.22, ROPE_Z] }], u);
    const fL = limb([{ a: 0, b: 0.35, p: E.feet.L.p }, { a: 0.78, b: 1, p: fin(SF.anL), via: [0.14, H + 0.24, ROPE_Z] }], u);
    const hL = limb([{ a: 0, b: 0.28, p: E.hands.L.p }, { a: 0.44, b: 0.7, p: [0.22, H + D.handR, ROPE_Z + 0.2], lift: 0.1 }, { a: 0.98, b: 1, p: fin(SF.haL) }], u);
    const hR = limb([{ a: 0, b: 0.24, p: E.hands.R.p }, { a: 0.42, b: 0.7, p: [-0.22, H + D.handR, ROPE_Z + 0.2], lift: 0.1 }, { a: 0.98, b: 1, p: fin(SF.haR) }], u);
    const pel = path([[0, E.pose.pelvisPos], [0.42, [0, H + 0.08, 0.06]], [0.68, [0, H + 0.58, ROPE_Z + 0.26]], [1, fin(HS.pelvisPos)]], u);
    const bend = path([[0, [0.1]], [0.55, [0.55]], [0.82, [0.25]], [1, [0]]], u)[0];
    return {
      pose: { pelvisPos: toFig(pel, r), pelvisRot: [0.1 + bend * 0.45, 0, 0], lowSpineRot: [0.06 + bend * 0.35, 0, 0], upChestRot: [0.05 + bend * 0.2, 0, 0], headRot: [-0.3 - bend * 0.35 + 0.3 * sm(u, 0.8, 1), 0, 0], wristL: [0, 0, 0], wristR: [0, 0, 0] },
      feet: { L: { p: toFig(fL, r), pole: [0.3, 0, 1] }, R: { p: toFig(fR, r), pole: [-0.3, 0, 1] } },
      hands: { L: { p: toFig(hL, r), pole: [0.8, -0.3, -0.3] }, R: { p: toFig(hR, r), pole: [-0.8, -0.3, -0.3] } },
    };
  },
});
const ROPE_DOWN_OFF_ROOT = [{ u: 0.35, z: 0 }, { u: 0.9, z: -ROPE_ON_Z, ease: "inOut" }];
const ropeDownOff = bakeIK({
  name: "rope_down_off", label: "Buông dây thừng tiếp đất ở chân dây", kind: "oneshot", dur: 1.15, n: 24,
  root: ROPE_DOWN_OFF_ROOT, ladderZ: ROPE_Z, rope: true, climbDownOff: true, contacts: { L: [[0.55, 1]], R: [[0.75, 1]] },
  expr: "focused", hands: [[0, "grip"], [0.55, "open"]],
  grips: [{ limb: "handR", u: [0, 0.5], on: "rope", lean: 0 }, { limb: "handL", u: [0, 0.45], on: "rope", lean: 0 }],
  events: [{ u: 0.55, name: "land" }],
  sample: (u) => {
    const v = 1 - u, r0 = rootAtU(ROPE_ON_ROOT, v), rNew = rootAtU(ROPE_DOWN_OFF_ROOT, u), E = climbRopeS(0), inC = (p) => [p[0], p[1], p[2] + ROPE_ON_Z], k = sm(u, 0.05, 0.95);
    const dz = r0.z - (rNew.z + ROPE_ON_Z);
    const pose = {};
    for (const ch of ["pelvisRot", "lowSpineRot", "upChestRot", "headRot"]) pose[ch] = mix(E.pose[ch], STAND_T[ch], k);
    pose.pelvisPos = toFig(mix(inC(E.pose.pelvisPos), HS.pelvisPos, k), r0);
    pose.pelvisPos[2] += dz;
    pose.wristL = mix(E.pose.wristL, [0, 0, 0], sm(u, 0.4, 0.7));
    pose.wristR = mix(E.pose.wristR, [0, 0, 0], sm(u, 0.4, 0.7));
    const fR = limb([{ a: 0, b: 0.2, p: inC(E.feet.R.p) }, { a: 0.75, b: 1, p: SF.anR, lift: 0.08 }], u);
    const fL = limb([{ a: 0, b: 0.1, p: inC(E.feet.L.p) }, { a: 0.55, b: 1, p: SF.anL, lift: 0.08 }], u);
    const hR = limb([{ a: 0, b: 0.5, p: inC(E.hands.R.p) }, { a: 0.94, b: 1, p: SF.haR, back: 0.05 }], u);
    const hL = limb([{ a: 0, b: 0.45, p: inC(E.hands.L.p) }, { a: 0.94, b: 1, p: SF.haL, back: 0.05 }], u);
    return { pose, feet: { L: { p: toFig(fL, r0), pole: [0.45, 0, 1] }, R: { p: toFig(fR, r0), pole: [-0.45, 0, 1] } }, hands: { L: { p: toFig(hL, r0), pole: [0.7, -0.3, -0.3] }, R: { p: toFig(hR, r0), pole: [-0.7, -0.3, -0.3] } } };
  },
});

// ---------------------------------------------------------------------------
// JUMPS
// ---------------------------------------------------------------------------
// across a gap, from a run: takeoff on the left foot, a split leap, land on the right foot, the left one comes through,
// stop. `to` scales the leap (the landing spot); the flight is 0.5 s whatever the distance.
const JA_ROOT = [{ u: 0, z: 0 }, { u: 0.14, z: 0.45 }, { u: 0.6, z: 2.2 }, { u: 1, z: 2.62, ease: "out" }];
function jumpAcrossS(u) {
  const r = rootAtU(JA_ROOT, u);
  const fL = limb([
    { a: 0, b: 0.13, p: [0.08, AH, 0.22] },
    { a: 0.42, b: 0.42, p: [0.09, 0.62, 1.05], via: [0.09, 0.5, 0.05] },
    { a: 0.78, b: 1, p: [0.09, AH, 2.66], via: [0.09, 0.3, 2.3] },
  ], u);
  const fR = limb([
    { a: 0, b: 0, p: [-0.08, 0.3, -0.3] },
    { a: 0.3, b: 0.3, p: [-0.09, 0.62, 1.42], via: [-0.09, 0.45, 0.75] },
    { a: 0.6, b: 1, p: [-0.09, AH, 2.32], via: [-0.09, 0.5, 1.95] },
  ], u);
  const pel = path([[0, [0, 0.8, 0]], [0.07, [0, 0.82, 0.19]], [0.14, [0, 0.86, 0.39]], [0.38, [0, 1.12, 1.35]], [0.6, [0, 0.77, 2.15]], [0.72, [0, 0.64, 2.42]], [1, [0, HS.pelvisPos[1], 2.62]]], u);
  const air = arc(u, 0.1, 0.66);
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [0.25 - 0.1 * air + 0.2 * arc(u, 0.6, 0.95), 0, 0], lowSpineRot: [0.1 + 0.15 * arc(u, 0.6, 0.9), 0, 0],
    upChestRot: [0.08, 0, 0], headRot: [-0.15 + 0.15 * air, 0, 0],
    // arms: swing forward-up through the leap (the right arm with the left takeoff), out for balance at the landing
    // (arms reach forward-up and wide through the flight, elbows soft: the fists never come near the face)
    shL: path([[0, [0.6, 0, 0.15]], [0.14, [-0.9, 0, 0.3]], [0.4, [-1.75, 0, 0.55]], [0.62, [-0.9, 0, 0.75]], [0.78, [-0.4, 0, 0.5]], [1, HS.shL]], u),
    shR: path([[0, [-0.7, 0, -0.15]], [0.14, [-1.5, 0, -0.3]], [0.4, [-1.85, 0, -0.55]], [0.62, [-0.8, 0, -0.8]], [0.78, [-0.3, 0, -0.5]], [1, HS.shR]], u),
    elL: path([[0, [-1.2]], [0.16, [-0.55]], [0.55, [-0.45]], [1, [HS.elL]]], u)[0], elR: path([[0, [-1.2]], [0.16, [-0.55]], [0.55, [-0.45]], [1, [HS.elR]]], u)[0],
  };
  return {
    pose,
    feet: {
      L: { p: toFig(fL, r), pitch: 0.35 * win(u, 0.17, 0.76), pole: [0.15, 0, 1] },
      R: { p: toFig(fR, r), pitch: 0.3 * (1 - sm(u, 0.54, 0.6)), pole: [-0.15, 0, 1] },
    },
  };
}
const jumpAcross = bakeIK({
  name: "jump_across", label: "Chạy nhảy qua khe hở → tiếp đất, dừng", kind: "oneshot", dur: 1.0, n: 40, root: JA_ROOT, previewFrom: "run",
  contacts: { L: [[0, 0.13], [0.78, 1]], R: [[0.6, 1]] }, expr: [[0, "focused"], [0.15, "shout"], [0.62, "grim"], [0.85, "focused"]], hands: "fist",
  events: [{ u: 0.14, name: "leap" }, { u: 0.6, name: "land" }, { u: 0.78, name: "step_L" }],
  sample: jumpAcrossS,
});

// down from a ledge (toY = the ground below; any height ~0.6–2.5 m reads, the fall is the clip's ~0.25 s): a step-off — the
// right foot steps out over the edge, the weight goes after it, the left foot leaves the ledge, both land, a short absorb, up.
// (the edge ~0.25 ahead of where it starts)
const JD_H = 1.0;
const JD_ROOT = [{ u: 0.1, z: 0 }, { u: 0.57, z: 0.55, ease: "out" }, { u: 1, z: 0.62, ease: "inOut" }];
const JD_Y = [[0.36, 0], [0.44, 0.15], [0.5, 0.45], [0.57, 1]];
function jumpDownS(u) {
  const r = rootAtU(JD_ROOT, u, JD_Y, -JD_H);
  const lowZ = 0.62;
  const fR = limb([
    { a: 0, b: 0.12, p: SF.anR },
    { a: 0.33, b: 0.36, p: [SF.anR[0], 0.06, 0.42], lift: 0.08 },
    { a: 0.56, b: 1, p: [SF.anR[0], -JD_H + AH, lowZ + SF.anR[2]], via: [-0.1, -0.2, 0.55] },
  ], u);
  const fL = limb([{ a: 0, b: 0.36, p: SF.anL }, { a: 0.58, b: 1, p: [SF.anL[0], -JD_H + AH, lowZ + SF.anL[2]], via: [0.1, -0.15, 0.4] }], u);
  const pel = path([
    [0, HS.pelvisPos], [0.2, [0, 0.84, 0.06]], [0.34, [0, 0.8, 0.28]], [0.46, [0, 0.57, 0.46]], [0.57, [0, -JD_H + 0.76, 0.58]],
    [0.68, [0, -JD_H + 0.58, 0.61]], [0.84, [0, -JD_H + 0.76, 0.62]], [1, [0, -JD_H + HS.pelvisPos[1], 0.62]],
  ], u);
  const crouch = path([[0, [0]], [0.3, [0.12]], [0.46, [0.05]], [0.68, [0.42]], [0.84, [0.18]], [1, [0]]], u)[0];
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [0.03 + crouch * 0.5, 0, 0], lowSpineRot: [0.04 + crouch * 0.35, 0, 0], upChestRot: [0.03 + crouch * 0.2, 0, 0],
    headRot: [-0.05 - crouch * 0.4 - 0.15 * arc(u, 0.1, 0.5), 0, 0],
    // arms a little out for balance, no wind-up
    shL: path([[0, HS.shL], [0.3, [-0.3, 0, 0.45]], [0.5, [-0.6, 0, 0.7]], [0.66, [-0.7, 0, 0.5]], [0.85, [-0.3, 0, 0.3]], [1, HS.shL]], u),
    shR: path([[0, HS.shR], [0.3, [-0.3, 0, -0.45]], [0.5, [-0.6, 0, -0.7]], [0.66, [-0.7, 0, -0.5]], [0.85, [-0.3, 0, -0.3]], [1, HS.shR]], u),
    elL: -0.3 - 0.2 * arc(u, 0.25, 0.85), elR: -0.3 - 0.2 * arc(u, 0.25, 0.85),
  };
  return { pose, feet: { L: { p: toFig(fL, r), pitch: 0.3 * win(u, 0.4, 0.55, 0.03) }, R: { p: toFig(fR, r), pitch: -0.15 * win(u, 0.15, 0.5, 0.05) } } };
}
const jumpDown = bakeIK({
  name: "jump_down", label: "Bước khỏi chỗ cao, rơi xuống → tiếp đất bằng chân", kind: "oneshot", dur: 1.3, n: 52, root: JD_ROOT, rootY: JD_Y,
  contacts: { L: [[0, 0.36], [0.58, 1]], R: [[0, 0.12], [0.56, 1]] }, expr: [[0, "focused"], [0.4, "grim"], [0.9, "focused"]], hands: "spread",
  events: [{ u: 0.2, name: "step_R" }, { u: 0.36, name: "leap" }, { u: 0.56, name: "land" }],
  sample: jumpDownS,
});

// up onto something (a box, a ledge ~0.5–0.9 high: toY = its top; its front ~0.45 ahead): crouch, arms swing up, the knees
// tuck over the edge, land on top in a crouch, stand. Without `toY` it is a jump in place that lands where it took off.
const JU_H = 0.7;
const JU_ROOT = [{ u: 0.34, z: 0 }, { u: 0.55, z: 0.72, ease: "inOut" }, { u: 1, z: 0.78 }];
const JU_Y = [[0.34, 0], [0.55, 1]];
function jumpUpS(u) {
  const r = rootAtU(JU_ROOT, u, JU_Y, JU_H);
  const up = (p, dz) => [p[0], p[1] + JU_H, p[2] + dz];
  // the knees tuck up to the hips at the peak (u 0.46), the feet well over the block's edge (front 0.45, top JU_H)
  const fL = limb([{ a: 0, b: 0.36, p: SF.anL }, { a: 0.46, b: 0.46, p: [0.1, JU_H + 0.34, 0.6], via: [0.1, 0.78, 0.18] }, { a: 0.55, b: 1, p: up(SF.anL, 0.75) }], u);
  const fR = limb([{ a: 0, b: 0.36, p: SF.anR }, { a: 0.46, b: 0.46, p: [-0.1, JU_H + 0.32, 0.56], via: [-0.1, 0.76, 0.15] }, { a: 0.55, b: 1, p: up(SF.anR, 0.75) }], u);
  const pel = path([
    [0, HS.pelvisPos], [0.3, [0, 0.58, -0.02]], [0.36, [0, 0.82, 0.07]], [0.4, [0, 1.12, 0.2]], [0.46, [0, JU_H + 0.8, 0.42]], [0.55, [0, JU_H + 0.66, 0.74]],
    [0.66, [0, JU_H + 0.52, 0.78]], [0.85, [0, JU_H + 0.78, 0.78]], [1, up(HS.pelvisPos, 0.78)],
  ], u);
  const crouch = path([[0, [0]], [0.3, [0.55]], [0.4, [0.05]], [0.48, [0.3]], [0.66, [0.55]], [0.85, [0.2]], [1, [0]]], u)[0];
  const pose = {
    pelvisPos: toFig(pel, r), pelvisRot: [0.03 + crouch * 0.5, 0, 0], lowSpineRot: [0.04 + crouch * 0.3, 0, 0], upChestRot: [0.03 + crouch * 0.2, 0, 0],
    headRot: [-0.1 - crouch * 0.35, 0, 0],
    shL: path([[0, HS.shL], [0.3, [0.9, 0, 0.15]], [0.42, [-1.95, 0, 0.3]], [0.5, [-1.8, 0, 0.5]], [0.62, [-1.0, 0, 0.4]], [1, HS.shL]], u),
    shR: path([[0, HS.shR], [0.3, [0.9, 0, -0.15]], [0.42, [-1.95, 0, -0.3]], [0.5, [-1.8, 0, -0.5]], [0.62, [-1.0, 0, -0.4]], [1, HS.shR]], u),
    elL: -0.35 - 0.3 * arc(u, 0.25, 0.7), elR: -0.35 - 0.3 * arc(u, 0.25, 0.7),
  };
  const kp = [0, -0.2, 1]; // knees forward
  return { pose, feet: { L: { p: toFig(fL, r), pitch: 0.38 * win(u, 0.365, 0.52, 0.045), pole: [0.15, -0.2, 1] }, R: { p: toFig(fR, r), pitch: 0.38 * win(u, 0.365, 0.52, 0.045), pole: [-0.15, -0.2, 1] } } };
}
const jumpUp = bakeIK({
  name: "jump_up", label: "Nhảy lên bục / gờ (co gối qua mép, tiếp đất trên cao)", kind: "oneshot", dur: 1.2, n: 48, root: JU_ROOT, rootY: JU_Y,
  contacts: { L: [[0, 0.36], [0.55, 1]], R: [[0, 0.36], [0.55, 1]] }, expr: [[0, "focused"], [0.32, "grim"], [0.6, "focused"]], hands: "fist",
  events: [{ u: 0.36, name: "leap" }, { u: 0.55, name: "land" }],
  sample: jumpUpS,
});

// a landing on both feet from a jump or a drop (the body comes in from the air: put it after `fall_air` / a hop): the knees
// take it deep, the arms forward for balance, up again. (`land_feet` of the fall system puts a hand down too: a harder drop.)
// (baked with the feet held flat on their spots from the impact: nothing lifts during the absorb)
const LAND_K = [
  [0, { pelvisPos: [0, 0.84, 0], pelvisRot: [0.05, 0, 0], lowSpineRot: [0.04, 0, 0], upChestRot: [0.03, 0, 0], headRot: [-0.05, 0, 0], shL: [-1.4, 0, 0.5], elL: [-0.4], shR: [-1.4, 0, -0.5], elR: [-0.4] }],
  [0.06, { pelvisPos: [0, 0.8, 0.03], pelvisRot: [0.12, 0, 0], lowSpineRot: [0.08, 0, 0], upChestRot: [0.05, 0, 0], headRot: [-0.12, 0, 0], shL: [-1.3, 0, 0.45], elL: [-0.35], shR: [-1.3, 0, -0.45], elR: [-0.35] }],
  [0.28, { pelvisPos: [0, 0.54, 0.06], pelvisRot: [0.45, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.45, 0, 0], shL: [-1.1, 0, 0.35], elL: [-0.3], shR: [-1.15, 0, -0.35], elR: [-0.3] }],
  [0.62, { pelvisPos: [0, 0.76, 0.03], pelvisRot: [0.15, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.08, 0, 0], headRot: [-0.15, 0, 0], shL: [-0.4, 0, 0.25], elL: [-0.4], shR: [-0.4, 0, -0.25], elR: [-0.4] }],
  [1, { pelvisPos: HS.pelvisPos, pelvisRot: HS.pelvisRot, lowSpineRot: HS.lowSpineRot, upChestRot: HS.upChestRot, headRot: HS.headRot, shL: HS.shL, elL: [HS.elL], shR: HS.shR, elR: [HS.elR] }],
];
function landS(u) {
  const pose = {};
  for (const ch of Object.keys(LAND_K[0][1])) {
    const v = path(LAND_K.map(([k, P]) => [k, P[ch]]), u);
    pose[ch] = ch.startsWith("el") ? v[0] : v;
  }
  const air = 1 - sm(u, 0, 0.04); // the feet come in from the air toes-down, flat from the impact on
  return {
    pose,
    feet: {
      L: { p: [SF.anL[0], AH + 0.05 * air, SF.anL[2]], pitch: 0.35 * air, pole: [0.15, 0, 1] },
      R: { p: [SF.anR[0], AH + 0.05 * air, SF.anR[2]], pitch: 0.35 * air, pole: [-0.15, 0, 1] },
    },
  };
}
const land = bakeIK({
  name: "land", label: "Tiếp đất bằng hai chân (gối chùng sâu, đứng lên)", kind: "oneshot", dur: 0.75, n: 30,
  contacts: { L: [[0.03, 1]], R: [[0.03, 1]] }, events: [{ u: 0.03, name: "land" }], expr: [[0, "grim"], [0.6, "focused"]], hands: "spread",
  sample: landS,
});

// ---------------------------------------------------------------------------
// STAIRS (gaits whose feet the engine puts on the treads: segment `stairs: { rise, run, steps }`, motion-terrain.js)
// ---------------------------------------------------------------------------
// up: a lean into the flight, the knee lifts the foot over the nosing, the eyes on the steps, a hand ready by the rail
const stairsUp = bakeGait({
  name: "stairs_up", label: "Lên cầu thang", period: 1.12, stride: 0.56, duty: 0.62, stepH: 0.11, humpSkew: 0.6, stepW: 0.085, toeOut: 0.08,
  pelvisH: 0.82, bob: 0.012, sway: 0.024, pelvisYaw: 0.07, pelvisRoll: 0.03, lean: 0.22, chestYaw: 0.06, headPitch: 0.18,
  armBias: -0.06, armSwing: 0.26, elbow: 0.45, elbowSwing: 0.2, armOut: 0.12, heelStrike: 0.05, toeOff: 0.4, heelOff: 0.72,
});
// down: upright, a little back, short careful steps, the eyes down at the next tread
const stairsDown = bakeGait({
  name: "stairs_down", label: "Xuống cầu thang", period: 0.98, stride: 0.56, duty: 0.6, stepH: 0.06, humpSkew: 0.4, stepW: 0.09, toeOut: 0.1,
  pelvisH: 0.84, bob: 0.01, sway: 0.026, pelvisYaw: 0.06, pelvisRoll: 0.035, lean: -0.1, chestYaw: 0.05, headPitch: 0.2,
  armBias: 0.0, armSwing: 0.18, elbow: 0.38, elbowSwing: 0.15, armOut: 0.16, heelStrike: -0.08, toeOff: 0.3, heelOff: 0.78, swingPitch: 0.25,
});
// zombie on stairs (owner 2026-12-10: zombies can walk stairs up/down, NEVER climb ladders): hunched lurch, arms reaching out
const zStairsUp = {
  ...bakeGait({
    name: "z_stairs_up", label: "Zombie bước lên cầu thang bộ", period: 1.12, stride: 0.56, duty: 0.64, stepH: 0.11, humpSkew: 0.6, stepW: 0.1, toeOut: 0.14,
    pelvisH: 0.8, bob: 0.016, sway: 0.038, pelvisYaw: 0.08, pelvisRoll: 0.05, lean: 0.32, chestYaw: 0.08, headPitch: 0.08,
    heelStrike: 0.05, toeOff: 0.4, heelOff: 0.72, expr: "dead_snarl", hands: "claw",
    upper: (ph) => {
      const s = Math.sin(2 * Math.PI * ph);
      return {
        shL: [-1.05 + 0.12 * s, 0.06, 0.18], elL: -0.45 + 0.08 * s,
        shR: [-1.12 - 0.12 * s, -0.06, -0.18], elR: -0.42 - 0.08 * s,
        headRot: [-0.08, 0.06 * s, 0.08 * Math.cos(2 * Math.PI * ph)],
      };
    },
  }),
  family: "zombie",
};
const zStairsDown = {
  ...bakeGait({
    name: "z_stairs_down", label: "Zombie bước xuống cầu thang bộ", period: 0.98, stride: 0.56, duty: 0.62, stepH: 0.06, humpSkew: 0.4, stepW: 0.105, toeOut: 0.15,
    pelvisH: 0.82, bob: 0.014, sway: 0.04, pelvisYaw: 0.07, pelvisRoll: 0.05, lean: 0.04, chestYaw: 0.07, headPitch: 0.22,
    heelStrike: -0.06, toeOff: 0.3, heelOff: 0.78, swingPitch: 0.22, expr: "dead_snarl", hands: "claw",
    upper: (ph) => {
      const s = Math.sin(2 * Math.PI * ph);
      return {
        shL: [-0.92 + 0.14 * s, 0.05, 0.2], elL: -0.5 + 0.08 * s,
        shR: [-0.98 - 0.14 * s, -0.05, -0.2], elR: -0.46 - 0.08 * s,
        headRot: [0.1, 0.06 * s, 0.07 * Math.cos(2 * Math.PI * ph)],
      };
    },
  }),
  family: "zombie",
};

// ---------------------------------------------------------------------------
// CRAWL (the living: careful, the head up looking where it goes)
// ---------------------------------------------------------------------------
// on hands and knees: a diagonal walk (left hand + right knee, then right hand + left knee), the knees and shins on the
// ground, the hands held on the ground by the engine (grips). Pace `crawl` (34 % of the walk).
const HK = { S: 0.5, d: 0.32, kneeR0: D.limbR, handY: D.handR };
const hkZ = (u, a, c, d = HK.d) => {
  const v = frac(u - a), h = (HK.S * (1 - d)) / 2;
  return c - h + HK.S * smooth01(Math.min(1, v / d)) - HK.S * v;
};
const hkUp = (u, a, d = HK.d) => {
  const v = frac(u - a);
  return v < d ? Math.sin((Math.PI * v) / d) : 0;
};
function crawlHKS(u) {
  const w = Math.sin(2 * Math.PI * u);
  const pose = {
    pelvisPos: [0.012 * w, 0.47, 0], pelvisRot: [1.28, 0.05 * w, 0.03 * w], lowSpineRot: [0.06, -0.04 * w, 0], upChestRot: [0.02, -0.05 * w, 0],
    headRot: [-1.12, 0.06 * w, 0], wristL: [-1.0, 0, 0], wristR: [-1.0, 0, 0],
  };
  const P = qposeFromPose(pose);
  const F = fkPose(P, D);
  // knees: on the ground under the hips, stepping like feet (left knee lifts at 0.6, right at 0.1); the shin lies back.
  // The hips ride as high as the higher of the two knees needs (a thigh keeps its length: the other knee may hover a little).
  const L = D.legLen;
  const knees = {};
  for (const [s, a, sg] of [["L", 0.5, 1], ["R", 0.0, -1]]) knees[s] = new V3(sg * 0.1, HK.kneeR0 + 0.07 * hkUp(u, a + 0.1), hkZ(u, a + 0.1, 0.04));
  let lift = -Infinity;
  for (const s of ["L", "R"]) {
    const hip = F["hip" + s + "P"], k = knees[s];
    const need = k.y + Math.sqrt(Math.max(0, L * L - (k.x - hip.x) ** 2 - (k.z - hip.z) ** 2));
    lift = Math.max(lift, need - hip.y);
  }
  pose.pelvisPos = [pose.pelvisPos[0], pose.pelvisPos[1] + lift, pose.pelvisPos[2]];
  const F2 = fkPose(qposeFromPose(pose), D);
  const legs = {};
  for (const [s, a] of [["L", 0.5], ["R", 0.0]]) {
    const hip = F2["hip" + s + "P"];
    const knee = hip.clone().add(knees[s].clone().sub(hip).setLength(L));
    const ankle = knee.clone().add(new V3(0, 0.045 + 0.05 * hkUp(u, a + 0.1), -L));
    legs[s] = { p: [ankle.x, ankle.y, ankle.z], pole: [0, -1, 0.15], ankle: 1.25 };
  }
  // hands: planted a little ahead of the shoulders, leave just behind them (left hand lifts at 0, right at 0.5)
  const shL = F2.shLP, shR = F2.shRP;
  const hands = {
    L: { p: [shL.x + 0.03, HK.handY + 0.06 * hkUp(u, 0), hkZ(u, 0, shL.z + 0.14)], pole: [0.4, 0.2, -1] },
    R: { p: [shR.x - 0.03, HK.handY + 0.06 * hkUp(u, 0.5), hkZ(u, 0.5, shR.z + 0.14)], pole: [-0.4, 0.2, -1] },
  };
  return { pose, feet: legs, hands };
}
const crawlHK = bakeIK({
  name: "crawl_hands_knees", label: "Bò bằng tay và gối (người sống, ngẩng đầu)", kind: "cycle", dur: 1.15, stride: HK.S, n: 24,
  contacts: { L: [], R: [] }, expr: "focused", hands: "flat",
  grips: [{ limb: "handL", u: [HK.d, 1], on: "ground", hand: "flat" }, { limb: "handR", u: [0.5 + HK.d, 1.5], on: "ground", hand: "flat" }],
  events: [{ u: 0, name: "hand_L" }, { u: 0.5, name: "hand_R" }],
  sample: crawlHKS,
});

// on the belly (army crawl): flat on the ground, propped on the forearms, the head up; a forearm reaches and pulls while the
// knee of the other side is drawn up to the side and pushes. Pace `crawl_belly` (22 % of the walk).
const BELLY = {
  pelvisPos: [0, 0.11, 0], pelvisRot: [1.52, 0, 0], lowSpineRot: [-0.22, 0, 0], upChestRot: [-0.3, 0, 0], headRot: [-0.55, 0, 0],
  hipL: [0.0, 0, 0.12], kneeL: 0.15, ankleL: 1.1, hipR: [0.0, 0, -0.12], kneeR: 0.15, ankleR: 1.1, groundK: 1, shadowScale: 1.5,
  wristL: [-0.3, 0, 0], wristR: [-0.3, 0, 0],
};
const BS = 0.45, Bd = 0.35;
function crawlBellyS(u) {
  const w = Math.sin(2 * Math.PI * u);
  const pose = {
    ...BELLY, pelvisPos: [0.02 * w, 0.11, 0], pelvisRot: [1.52, 0.06 * w, 0.05 * w], upChestRot: [-0.3, -0.08 * w, 0], headRot: [-0.55, 0.08 * w, 0],
  };
  // the knee of the side opposite the pulling arm: drawn up and out (frog leg), then it pushes back straight
  const draw = (a) => {
    const v = frac(u - a);
    return v < 0.45 ? smooth01(v / 0.45) : 1 - smooth01((v - 0.45) / 0.4);
  };
  const kL = draw(0.5), kR = draw(0.0);
  // (IK: the knee is drawn up along the ground, out to the side — never down into it)
  const leg = (sg, k) => ({ p: [sg * (0.2 + 0.24 * k), AH + 0.01 * k, -0.86 + 0.34 * k], pole: [sg, 0.25, 0.2], ankle: 1.1 - 0.3 * k });
  const feet = { L: leg(1, kL), R: leg(-1, kR) };
  const P = qposeFromPose(pose);
  const F = fkPose(P, D);
  const hz = (a, c) => {
    const v = frac(u - a), h = (BS * (1 - Bd)) / 2;
    return c - h + BS * smooth01(Math.min(1, v / Bd)) - BS * v;
  };
  const lift = (a) => {
    const v = frac(u - a);
    return v < Bd ? Math.sin((Math.PI * v) / Bd) : 0;
  };
  const hands = {
    L: { p: [F.shLP.x + 0.06, D.handR + 0.05 * lift(0), hz(0, F.shLP.z + 0.38)], pole: [0.6, -0.6, -0.1] },
    R: { p: [F.shRP.x - 0.06, D.handR + 0.05 * lift(0.5), hz(0.5, F.shRP.z + 0.38)], pole: [-0.6, -0.6, -0.1] },
  };
  return { pose, feet, hands };
}
const crawlBelly = bakeIK({
  name: "crawl_belly", label: "Bò trườn sấp (chống cẳng tay, ngẩng đầu)", kind: "cycle", dur: 1.6, stride: BS, n: 24,
  contacts: { L: [], R: [] }, expr: "focused", hands: "flat",
  grips: [{ limb: "handL", u: [Bd, 1], on: "ground", hand: "flat" }, { limb: "handR", u: [0.5 + Bd, 1.5], on: "ground", hand: "flat" }],
  events: [{ u: 0, name: "pull_L" }, { u: 0.5, name: "pull_R" }],
  sample: crawlBellyS,
});

// ---------------------------------------------------------------------------
// BALANCE on an edge / a beam (segment `y` = its height): feet one in front of the other, arms out, small wobbles
// ---------------------------------------------------------------------------
const balanceWalk = bakeGait({
  name: "balance_walk", label: "Đi thăng bằng trên gờ / xà (dang tay)", period: 1.45, stride: 0.56, duty: 0.7, stepH: 0.05, humpSkew: 0.7, stepW: 0.022, toeOut: 0.16,
  pelvisH: 0.83, bob: 0.008, sway: 0.03, pelvisYaw: 0.05, pelvisRoll: 0.04, lean: 0.05, chestYaw: 0.04, headPitch: 0.32,
  armBias: 0, armSwing: 0, elbow: 0.15, armOut: 0, heelStrike: 0.12, toeOff: 0.35, heelOff: 0.72, expr: "focused", hands: "spread",
  // the arms out wide and see-sawing against the body's roll; the torso corrects (two waves that do not repeat each step)
  upper: (ph) => {
    const a = 0.09 * Math.sin(2 * Math.PI * ph + 0.4) + 0.05 * Math.sin(4 * Math.PI * ph + 1.3);
    return {
      lowSpineRot: [0.03, 0, a * 0.6], upChestRot: [0.03, 0.03 * Math.sin(2 * Math.PI * ph), a],
      shL: [-0.12, 0.1, 1.32 - a * 2.2], shR: [-0.12, -0.1, -1.32 - a * 2.2], elL: -0.22, elR: -0.22,
    };
  },
});

// ---------------------------------------------------------------------------
// WATER: wading (thigh / waist deep: slow, high knees, arms up out of it) and swimming at the surface (breaststroke, the
// head up — the root rides under the water line: segment `water: <y of the water line>`)
// ---------------------------------------------------------------------------
const wade = bakeGait({
  name: "wade", label: "Lội nước (sâu tới đùi / eo)", period: 1.5, stride: 0.9, duty: 0.62, stepH: 0.2, humpSkew: 0.5, stepW: 0.1, toeOut: 0.12, swingPitch: 0.25,
  pelvisH: 0.82, bob: 0.018, sway: 0.035, pelvisYaw: 0.14, pelvisRoll: 0.04, lean: 0.16, chestYaw: 0.1, headPitch: 0.06,
  armBias: 0, armSwing: 0.12, elbow: 0, heelStrike: 0.05, toeOff: 0.45, heelOff: 0.7, expr: "grim", hands: "open",
  upper: (ph, { a }) => ({
    shL: [-0.65 + 0.12 * a, 0, 0.55], elL: -1.45, shR: [-0.65 - 0.12 * a, 0, -0.55], elR: -1.45, wristL: [0, 0, 0.3], wristR: [0, 0, -0.3],
  }),
});

const SWIM = {
  pelvisPos: [0, 0.3, -0.05], pelvisRot: [1.3, 0, 0], lowSpineRot: [-0.16, 0, 0], upChestRot: [-0.2, 0, 0], headRot: [-0.85, 0, 0],
  hipL: [0.05, 0, 0.06], kneeL: 0.1, ankleL: 1.2, hipR: [0.05, 0, -0.06], kneeR: 0.1, ankleR: 1.2, wristL: [0, 0, 0], wristR: [0, 0, 0],
};
function swimS(u) {
  // the pull lifts the head and the chest a little; the kick drives the body on
  const pull = arc(u, 0.0, 0.45);
  const pose = {
    ...SWIM, pelvisPos: [0, 0.3 + 0.025 * pull, -0.05], upChestRot: [-0.2 - 0.12 * pull, 0, 0], headRot: [-0.85 + 0.08 * pull, 0, 0],
  };
  // legs: straight behind -> knees drawn up and apart (0.4–0.58) -> kick out and round, together (0.58–0.75)
  const draw = sm(u, 0.38, 0.58) * (1 - sm(u, 0.6, 0.74));
  const out = arc(u, 0.55, 0.78);
  for (const [s, sg] of [["L", 1], ["R", -1]]) {
    pose["hip" + s] = [0.05 - 1.15 * draw, sg * 0.25 * draw, sg * (0.06 + 0.45 * draw + 0.35 * out)];
    pose["knee" + s] = 0.1 + 1.7 * draw + 0.4 * out * (1 - draw);
    pose["ankle" + s] = 1.2 - 1.3 * draw;
  }
  const P = qposeFromPose(pose);
  const F = fkPose(P, D);
  // arms, relative to the shoulders (figure axes): forward together (glide) -> out wide and round (pull) -> in under the chin -> forward
  const hand = (sg) => path([
    [0, [sg * 0.05, -0.06, 0.5]], [0.18, [sg * 0.42, -0.1, 0.3]], [0.34, [sg * 0.3, -0.2, 0.05]], [0.46, [sg * 0.06, -0.12, 0.12]],
    [0.62, [sg * 0.05, -0.06, 0.5]], [1, [sg * 0.05, -0.06, 0.5]],
  ], u);
  return {
    pose,
    hands: { L: { p: hand(1), rel: true, pole: [0.5, 0.6, -0.5] }, R: { p: hand(-1), rel: true, pole: [-0.5, 0.6, -0.5] } },
  };
}
const swim = bakeIK({
  name: "swim", label: "Bơi ếch trên mặt nước (ngẩng đầu)", kind: "cycle", dur: 1.5, stride: 0.95, n: 30, floatY: 0.33,
  contacts: { L: [], R: [] }, expr: "grim", hands: "flat",
  events: [{ u: 0.05, name: "stroke" }, { u: 0.6, name: "kick" }],
  sample: swimS,
});

export const MOVING_CLIPS = [
  jumpAcross, jumpUp, jumpDown, land, vault, vaultLeft, mantle, wallClimb,
  ladderOn, climbLadder, ladderOff, ladderDownOn, climbLadderDown, ladderDownOff,
  ropeOn, climbRope, climbRopeDown, ropeOff, ropeDownOff,
  climbFence, stairsUp, stairsDown, zStairsUp, zStairsDown, crawlHK, crawlBelly, balanceWalk, wade, swim,
];
/** Numbers a stage needs to put the props where the clips expect them (figure units x the actor's dims.scale). */
export const MOVING_PROPS = {
  ladder: { z: LZ, onZ: LZ + ON_RZ, gap: GAP, offRungs: 5 },
  rope: { z: ROPE_Z, onZ: ROPE_Z + ROPE_ON_Z },
  fence: { z: FZ, top: FTOP },
  vault: { z: VZ, top: VTOP, depth: 0.25 },
  mantle: { z: MZ, top: MH },
  wallClimb: { z: WZ, top: WH },
  jumpUp: { front: 0.45, height: JU_H },
  swim: { floatY: 0.33 },
};
