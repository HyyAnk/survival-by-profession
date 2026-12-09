// H3 motion core, part 1: pose channels, the clip format, the generic sampler, blending and layer masks.
// Pure math (THREE quaternions only, no DOM, no scene graph): runs in the browser and in plain node.
// Everything is a pure function of its arguments — no hidden state, no Math.random.
//
// Authoring space = the rig's pose state (Euler XYZ per joint, hinge angles as numbers — the same keys as
// rig.js neutralPoseState, plus wrists and the weapon frame). Inside a clip, channels are interpolated one by one
// (like f-curves); BETWEEN clips and layers poses are blended as quaternions (shortest arc).
import * as THREE from "../vendor/three.module.js";

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const frac = (x) => x - Math.floor(x);
export const smooth01 = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
export const smoothstep = (a, b, x) => smooth01((x - a) / (b - a));
/** Deterministic hash in [0, 1). */
export const hash01 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------------------
// Channels
// ---------------------------------------------------------------------------
/** Joint rotations (Euler XYZ, rad). wpnRot = the weapon / hand frame in chest space. */
export const ROT_KEYS = ["pelvisRot", "lowSpineRot", "upChestRot", "headRot", "shL", "shR", "hipL", "hipR", "wristL", "wristR", "wpnRot"];
/** Positions (rig units, metres at height 1). wpnPos = weapon frame origin in chest space. */
export const POS_KEYS = ["pelvisPos", "wpnPos"];
/**
 * Numbers. Hinges: elL / elR (negative = flex), kneeL / kneeR (positive = flex), ankleL / ankleR (positive = toe down).
 * wpnK = how much the right arm follows the weapon frame (0 = keyed arm, 1 = hand IK on the weapon),
 * suppK = how much the left hand holds the weapon, groundK = 0 the feet carry the body / 1 the body rests on the ground.
 */
export const NUM_KEYS = ["elL", "elR", "kneeL", "kneeR", "ankleL", "ankleR", "wpnK", "suppK", "groundK", "shadowScale"];

const LAYOUT = [];
let _off = 0;
for (const k of POS_KEYS) LAYOUT.push({ key: k, n: 3, off: _off, kind: "pos" }), (_off += 3);
for (const k of ROT_KEYS) LAYOUT.push({ key: k, n: 3, off: _off, kind: "rot" }), (_off += 3);
for (const k of NUM_KEYS) LAYOUT.push({ key: k, n: 1, off: _off, kind: "num" }), (_off += 1);
export const FLAT_N = _off;
const SLOT = Object.fromEntries(LAYOUT.map((l) => [l.key, l]));

/** The rest pose in authoring space (standing, arms down). */
export function restPose() {
  return {
    pelvisPos: [0, 0.88, 0], wpnPos: [-0.12, 0.02, 0.3],
    pelvisRot: [0, 0, 0], lowSpineRot: [0, 0, 0], upChestRot: [0, 0, 0], headRot: [0, 0, 0],
    shL: [0, 0, 0], shR: [0, 0, 0], hipL: [0, 0, 0], hipR: [0, 0, 0], wristL: [0, 0, 0], wristR: [0, 0, 0], wpnRot: [0, 0, 0],
    elL: 0, elR: 0, kneeL: 0, kneeR: 0, ankleL: 0, ankleR: 0, wpnK: 0, suppK: 0, groundK: 0, shadowScale: 1,
  };
}
const REST_FLAT = flatFromPose(restPose());

function flatFromPose(pose, into = new Float64Array(FLAT_N)) {
  for (const l of LAYOUT) {
    const v = pose[l.key];
    if (v == null) continue;
    if (l.n === 1) into[l.off] = v;
    else for (let i = 0; i < 3; i++) into[l.off + i] = v[i];
  }
  return into;
}

// ---------------------------------------------------------------------------
// QPose: the pose every blend, layer and corrector works on
// ---------------------------------------------------------------------------
const _e = new THREE.Euler();
export function qposeFromFlat(f) {
  const P = { pos: {}, q: {}, n: {} };
  for (const l of LAYOUT) {
    if (l.kind === "pos") P.pos[l.key] = new THREE.Vector3(f[l.off], f[l.off + 1], f[l.off + 2]);
    else if (l.kind === "rot") P.q[l.key] = new THREE.Quaternion().setFromEuler(_e.set(f[l.off], f[l.off + 1], f[l.off + 2], "XYZ"));
    else P.n[l.key] = f[l.off];
  }
  return P;
}
export const qposeFromPose = (pose) => qposeFromFlat(flatFromPose(pose, REST_FLAT.slice()));
export const restQPose = () => qposeFromFlat(REST_FLAT);
export function cloneQPose(P) {
  const o = { pos: {}, q: {}, n: { ...P.n } };
  for (const k of POS_KEYS) o.pos[k] = P.pos[k].clone();
  for (const k of ROT_KEYS) o.q[k] = P.q[k].clone();
  return o;
}

/**
 * Layer masks: channel -> share (missing = 0). `null` = the whole body.
 * lower = locomotion (pelvis + legs), upper = aim / carry / bandage / claw (spine share + chest + head + arms + weapon).
 */
const ARM_L = { shL: 1, elL: 1, wristL: 1 };
const ARM_R = { shR: 1, elR: 1, wristR: 1 };
const WPN = { wpnPos: 1, wpnRot: 1, wpnK: 1, suppK: 1 };
export const MASKS = {
  full: null,
  lower: { pelvisPos: 1, pelvisRot: 1, hipL: 1, hipR: 1, kneeL: 1, kneeR: 1, ankleL: 1, ankleR: 1, lowSpineRot: 0.5, groundK: 1, shadowScale: 1 },
  upper: { lowSpineRot: 0.5, upChestRot: 1, headRot: 1, ...ARM_L, ...ARM_R, ...WPN },
  arms: { ...ARM_L, ...ARM_R, ...WPN },
  armL: { ...ARM_L, suppK: 1 },
  armR: { ...ARM_R, wpnPos: 1, wpnRot: 1, wpnK: 1 },
  head: { headRot: 1 },
  torso: { lowSpineRot: 1, upChestRot: 1, headRot: 1 },
};
export const maskOf = (m) => (m == null || m === "full" ? null : typeof m === "string" ? MASKS[m] ?? null : m);

/** Shortest-arc blend of two poses: A -> B by w (per channel w * mask share). Returns a new pose. */
export function blendQPose(A, B, w, mask = null) {
  if (w <= 0) return A;
  if (w >= 1 && !mask) return B;
  const o = { pos: {}, q: {}, n: {} };
  const share = (k) => (mask ? w * (mask[k] ?? 0) : w);
  for (const k of POS_KEYS) {
    const s = share(k);
    o.pos[k] = s <= 0 ? A.pos[k] : A.pos[k].clone().lerp(B.pos[k], s);
  }
  for (const k of ROT_KEYS) {
    const s = share(k);
    o.q[k] = s <= 0 ? A.q[k] : A.q[k].clone().slerp(B.q[k], s);
  }
  for (const k of NUM_KEYS) {
    const s = share(k);
    o.n[k] = s <= 0 ? A.n[k] : lerp(A.n[k], B.n[k], s);
  }
  return o;
}

const _qI = new THREE.Quaternion();
const _qT = new THREE.Quaternion();
/**
 * Additive layer: D is a pose authored as an offset from the rest pose (rotations = local offsets, positions and
 * numbers = differences to rest). Adds w * D onto P (a new pose).
 */
export function addQPose(P, D, w = 1, mask = null) {
  if (w === 0) return P;
  const o = { pos: {}, q: {}, n: {} };
  const share = (k) => (mask ? w * (mask[k] ?? 0) : w);
  for (const k of POS_KEYS) {
    const s = share(k);
    const r = SLOT[k].off;
    o.pos[k] = s === 0 ? P.pos[k] : P.pos[k].clone().set(
      P.pos[k].x + (D.pos[k].x - REST_FLAT[r]) * s, P.pos[k].y + (D.pos[k].y - REST_FLAT[r + 1]) * s, P.pos[k].z + (D.pos[k].z - REST_FLAT[r + 2]) * s);
  }
  for (const k of ROT_KEYS) {
    const s = share(k);
    o.q[k] = s === 0 ? P.q[k] : P.q[k].clone().multiply(_qT.copy(_qI).slerp(D.q[k], s));
  }
  for (const k of NUM_KEYS) {
    const s = share(k);
    o.n[k] = s === 0 ? P.n[k] : P.n[k] + (D.n[k] - REST_FLAT[SLOT[k].off]) * s;
  }
  return o;
}

// ---------------------------------------------------------------------------
// Clips
// ---------------------------------------------------------------------------
const EASES = {
  linear: (s) => s,
  inOut: (s) => s * s * (3 - 2 * s),
  in: (s) => s * s * s,
  out: (s) => 1 - (1 - s) ** 3,
  back: (s) => 1 + 2.70158 * (s - 1) ** 3 + 1.70158 * (s - 1) ** 2,
  hold: () => 0,
};

/**
 * Compile a clip spec (data) into per-channel key lists.
 *
 *   {
 *     name, kind: "cycle" | "oneshot" | "pose" | "additive",
 *     dur,                 seconds: nominal length (one-shot) / loop length (pose, additive) / period at nominal speed (cycle)
 *     loop,                pose clips loop by default, one-shots hold their last key
 *     stride,              cycle: metres of travel per cycle at height 1 (phase = distance / stride — the feet never skate)
 *     backward,            cycle: travels against its facing (backpedal)
 *     mask,                default layer mask when used as an upper / partial layer ("upper", "arms", …)
 *     base,                pose every channel starts from (default: the rest pose)
 *     keys: [{ u, ease, pose: { channel: value, … } }],
 *                          u = 0..1 over the clip; a key lists only the channels it sets (channels are keyed
 *                          independently, so offsetting a key in u gives overlap). ease = how the channel ARRIVES at this
 *                          key: "spline" (default, smooth through), "linear", "inOut", "in", "out", "back" (overshoot), "hold"
 *     contacts: { L: [[u0, u1], …], R: […] },    flat-foot intervals: the foot is pinned to the ground there
 *     root: [{ u, z, x, yaw, ease }],            one-shot root motion in the actor's frame (z = forward, x = its left)
 *     events: [{ u, name }],                     named moments for foley / fx (shot, hit_ground, unholster, …)
 *     expr: [[u, "name"], …],                    face expression from u on
 *     hands: "shape" | { L, R } | [[u, shape], …]  hand shapes (rig D)
 *   }
 */
export function defineClip(spec) {
  const cyclic = spec.kind === "cycle" || (spec.loop ?? (spec.kind === "pose" || spec.kind === "additive"));
  const base = flatFromPose(spec.base || {}, REST_FLAT.slice());
  const keys = (spec.keys || []).slice().sort((a, b) => a.u - b.u);
  const chans = new Array(FLAT_N);
  for (const l of LAYOUT) {
    const own = keys.filter((k) => k.pose && k.pose[l.key] != null);
    for (let i = 0; i < l.n; i++) {
      const c = l.off + i;
      if (!own.length) {
        chans[c] = null;
        continue;
      }
      const us = own.map((k) => k.u);
      const vs = own.map((k) => (l.n === 1 ? k.pose[l.key] : k.pose[l.key][i]));
      const es = own.map((k) => k.ease || "spline");
      const n = us.length;
      // tangents (value per u): finite difference through the neighbours; zero where an eased segment starts or ends
      const ms = new Array(n).fill(0);
      for (let j = 0; j < n; j++) {
        const eNext = es[(j + 1) % n];
        const eased = es[j] !== "spline" || (j + 1 < n || cyclic ? eNext !== "spline" : false);
        if (eased || n < 2) continue;
        let j0 = j - 1, j1 = j + 1, u0, u1;
        if (cyclic) {
          u0 = j0 < 0 ? us[n - 1] - 1 : us[j0];
          u1 = j1 >= n ? us[0] + 1 : us[j1];
          j0 = (j0 + n) % n;
          j1 %= n;
        } else {
          j0 = Math.max(0, j0);
          j1 = Math.min(n - 1, j1);
          u0 = us[j0];
          u1 = us[j1];
        }
        ms[j] = u1 > u0 ? (vs[j1] - vs[j0]) / (u1 - u0) : 0;
      }
      chans[c] = { us, vs, es, ms, n };
    }
  }
  const norm = (list) => (list || []).map((iv) => [iv[0], iv[1]]);
  // dense data (baked motion: mocap, simulations): n evenly spaced samples per channel, rotations as quaternions
  //   dense: { n, channels: { pelvisPos: [x, y, z, …], pelvisRot: [x, y, z, w, …], kneeL: [v, …], … } }
  // u = i / (n - 1) (a cycle: i / n, wrapping). A dense channel replaces keys of the same channel.
  let dense = null;
  if (spec.dense) {
    const n = spec.dense.n;
    dense = { n, nums: [], quats: {} };
    for (const [key, data] of Object.entries(spec.dense.channels)) {
      const l = SLOT[key];
      if (!l) continue;
      if (l.kind === "rot") {
        // keep neighbouring samples on one hemisphere, so the short way round is a plain lerp
        const q = Float64Array.from(data);
        for (let i = 1; i < n; i++) {
          const a = (i - 1) * 4, b = i * 4;
          if (q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0) for (let k = 0; k < 4; k++) q[b + k] = -q[b + k];
        }
        dense.quats[key] = q;
      } else dense.nums.push({ off: l.off, w: l.n, data: Float64Array.from(data) });
    }
  }
  return {
    kind: "oneshot", dur: 1, stride: 0, ...spec, cyclic, base, chans, dense,
    contacts: { L: norm(spec.contacts?.L), R: norm(spec.contacts?.R) },
    root: (spec.root || []).slice().sort((a, b) => a.u - b.u),
    events: spec.events || [], expr: spec.expr || null, hands: spec.hands ?? null,
  };
}

function sampleChannel(ch, u, cyclic) {
  const { us, vs, es, ms, n } = ch;
  if (n === 1) return vs[0];
  let i1 = 0;
  while (i1 < n && us[i1] <= u) i1++;
  let i0 = i1 - 1;
  let u0, u1;
  if (i0 < 0 || i1 >= n) {
    if (!cyclic) return i0 < 0 ? vs[0] : vs[n - 1];
    i0 = n - 1;
    i1 = 0;
    u0 = us[i0] - (u < us[0] ? 1 : 0);
    u1 = us[0] + (u < us[0] ? 0 : 1);
  } else {
    u0 = us[i0];
    u1 = us[i1];
  }
  const span = u1 - u0;
  if (span <= 1e-9) return vs[i1];
  const s = (u - u0) / span;
  const ease = es[i1];
  if (ease !== "spline") return lerp(vs[i0], vs[i1], (EASES[ease] || EASES.inOut)(s));
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * vs[i0] + (s3 - 2 * s2 + s) * ms[i0] * span + (-2 * s3 + 3 * s2) * vs[i1] + (s3 - s2) * ms[i1] * span;
}

/** Sample a clip at u (0..1; cycles and looping clips wrap) -> flat channel values. */
export function sampleClipFlat(clip, u, out = new Float64Array(FLAT_N)) {
  const uu = clip.cyclic ? frac(u) : clamp(u, 0, 1);
  for (let c = 0; c < FLAT_N; c++) out[c] = clip.chans[c] ? sampleChannel(clip.chans[c], uu, clip.cyclic) : clip.base[c];
  if (clip.dense) {
    const { i0, i1, f } = denseAt(clip, uu);
    for (const ch of clip.dense.nums) for (let k = 0; k < ch.w; k++) out[ch.off + k] = lerp(ch.data[i0 * ch.w + k], ch.data[i1 * ch.w + k], f);
  }
  return out;
}
function denseAt(clip, uu) {
  const n = clip.dense.n;
  const x = clip.cyclic ? uu * n : uu * (n - 1);
  const i0 = Math.min(n - 1, Math.floor(x));
  return { i0, i1: clip.cyclic ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), f: x - Math.floor(x) };
}
/** Sample a clip at u -> pose (quaternions). */
export function sampleClip(clip, u) {
  const P = qposeFromFlat(sampleClipFlat(clip, u));
  if (clip.dense) {
    const { i0, i1, f } = denseAt(clip, clip.cyclic ? frac(u) : clamp(u, 0, 1));
    for (const key in clip.dense.quats) {
      const q = clip.dense.quats[key];
      const a = i0 * 4, b = i1 * 4;
      // on one hemisphere and close together (dense samples): a normalized lerp is the short arc
      const wrap = clip.cyclic && i1 < i0 && q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0 ? -1 : 1;
      P.q[key].set(lerp(q[a], q[b] * wrap, f), lerp(q[a + 1], q[b + 1] * wrap, f), lerp(q[a + 2], q[b + 2] * wrap, f), lerp(q[a + 3], q[b + 3] * wrap, f)).normalize();
    }
  }
  return P;
}

/** Is the foot ("L" | "R") flat on the ground at u? */
export function clipContact(clip, foot, u) {
  const list = clip.contacts[foot];
  if (!list.length) return 0;
  const uu = clip.cyclic ? frac(u) : clamp(u, 0, 1);
  for (const [a, b] of list) {
    if (uu >= a && uu <= b) return 1;
    if (clip.cyclic && ((b > 1 && uu <= b - 1) || (a < 0 && uu >= a + 1))) return 1;
  }
  return 0;
}

/** One-shot root motion at u -> { x, z, yaw } in the actor's own frame at the clip's start. */
export function clipRoot(clip, u) {
  const r = clip.root;
  if (!r.length) return { x: 0, z: 0, yaw: 0 };
  const uu = clamp(u, 0, 1);
  let i1 = 0;
  while (i1 < r.length && r[i1].u <= uu) i1++;
  const b = r[Math.min(i1, r.length - 1)];
  const a = i1 === 0 ? { u: 0, x: 0, z: 0, yaw: 0 } : r[i1 - 1];
  if (i1 >= r.length || b.u - a.u < 1e-9) return { x: b.x ?? 0, z: b.z ?? 0, yaw: b.yaw ?? 0 };
  const s = (EASES[b.ease || "linear"] || EASES.linear)((uu - a.u) / (b.u - a.u));
  return { x: lerp(a.x ?? 0, b.x ?? 0, s), z: lerp(a.z ?? 0, b.z ?? 0, s), yaw: lerp(a.yaw ?? 0, b.yaw ?? 0, s) };
}

/** The value of a stepped tag list [[u, value], …] at u (expressions, hand shapes); a plain value passes through. */
export function clipTag(list, u) {
  if (!Array.isArray(list)) return list ?? null;
  let v = null;
  for (const [ku, kv] of list) if (u >= ku) v = kv;
  return v;
}

// ---------------------------------------------------------------------------
// Clip library
// ---------------------------------------------------------------------------
const LIB = new Map();
export function registerClips(specs) {
  for (const s of specs) LIB.set(s.name, s.chans ? s : defineClip(s));
}
export const getClip = (name) => LIB.get(name) || null;
export const clipNames = () => [...LIB.keys()];
