// BVH motion capture -> clips of the H3 motion core.
// Reads the moves listed in channel/h3/mocap/import.json, retargets each to the rig's 16 joints and writes
// channel/h3/engine/clips/mocap.js (generated — do not edit by hand; dense clips, see motion.js "dense").
//   node pipeline/h3/mocap-import.mjs                      import everything in the manifest
//   node pipeline/h3/mocap-import.mjs --inspect <file.bvh> [step s]   skeleton, length, pelvis height, foot contacts over time
//   node pipeline/h3/mocap-import.mjs --brief <files…>                one line per file (length, travel, pelvis height curve)
//
// Retarget = by direction, not by copying angles: limbs take the DIRECTIONS of the source bones (so different
// proportions and rest poses do not matter), the torso and head take the source joints' rotation away from their
// upright rest pose, the pelvis its height in leg lengths. One-shots keep their travel as root motion; a gait is cut
// to one cycle (left foot down -> left foot down), made to loop, and gets its stride.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const THREE = await import(pathToFileURL(path.join(ENGINE, "..", "vendor", "three.module.js")).href);
const { ankleForPitch } = await import(pathToFileURL(path.join(ENGINE, "motion-ik.js")).href);
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const MOCAP_DIR = path.join(ROOT, "channel", "h3", "mocap");
const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------------------------------------------------------------------------
// BVH
// ---------------------------------------------------------------------------
export function parseBVH(text) {
  const [head, motion] = text.split(/\bMOTION\b/);
  const tok = head.split(/\s+/).filter(Boolean);
  const joints = [];
  const stack = [];
  let chanCount = 0;
  for (let i = 0; i < tok.length; i++) {
    const t = tok[i];
    if (t === "ROOT" || t === "JOINT") {
      joints.push({ name: tok[++i], parent: stack.length ? stack[stack.length - 1] : -1, offset: [0, 0, 0], channels: [], chan0: 0 });
      stack.push(joints.length - 1);
    } else if (t === "End") {
      i++; // "Site"
      stack.push(-2);
    } else if (t === "OFFSET") {
      const o = [Number(tok[i + 1]), Number(tok[i + 2]), Number(tok[i + 3])];
      i += 3;
      const top = stack[stack.length - 1];
      if (top >= 0) joints[top].offset = o;
      else joints[stack[stack.length - 2]].end = o;
    } else if (t === "CHANNELS") {
      const n = Number(tok[++i]);
      const j = joints[stack[stack.length - 1]];
      j.chan0 = chanCount;
      for (let k = 0; k < n; k++) j.channels.push(tok[++i]);
      chanCount += n;
    } else if (t === "}") stack.pop();
  }
  const m = motion.trim().split(/\r?\n/);
  const frames = Number(m[0].split(/[:\s]+/).filter(Boolean).pop());
  const frameTime = Number(m[1].split(/[:\s]+/).filter(Boolean).pop());
  const data = [];
  for (let i = 2; i < m.length && data.length < frames; i++) {
    const row = m[i].trim();
    if (row) data.push(Float64Array.from(row.split(/\s+/).map(Number)));
  }
  // do the position channels of the joints below the root REPLACE the offset or add to it?
  let rep = 0, add = 0;
  for (const j of joints) {
    if (j.parent < 0 || !j.channels.includes("Xposition")) continue;
    const p = ["Xposition", "Yposition", "Zposition"].map((c) => data[0][j.chan0 + j.channels.indexOf(c)]);
    const dOff = Math.hypot(p[0] - j.offset[0], p[1] - j.offset[1], p[2] - j.offset[2]);
    if (dOff < Math.hypot(...p)) rep++;
    else add++;
  }
  return { joints, frames: data.length, frameTime, data, byName: Object.fromEntries(joints.map((j, i) => [j.name, i])), posReplaces: rep >= add };
}

const AXES = { X: new V3(1, 0, 0), Y: new V3(0, 1, 0), Z: new V3(0, 0, 1) };
/** World position + rotation of every joint for one frame (row = null: the rest pose). */
export function fkBVH(bvh, row) {
  const out = new Array(bvh.joints.length);
  bvh.joints.forEach((j, i) => {
    const t = new V3(...j.offset);
    const q = new Q4();
    if (row) {
      const p = [null, null, null];
      j.channels.forEach((c, k) => {
        const v = row[j.chan0 + k];
        if (c.endsWith("position")) p["XYZ".indexOf(c[0])] = v;
        else q.multiply(new Q4().setFromAxisAngle(AXES[c[0]], v * DEG));
      });
      if (p[0] != null) {
        if (j.parent < 0 || bvh.posReplaces) t.set(p[0], p[1], p[2]);
        else t.add(new V3(p[0], p[1], p[2]));
      }
    }
    if (j.parent < 0) out[i] = { p: t, q };
    else {
      const P = out[j.parent];
      out[i] = { p: t.applyQuaternion(P.q).add(P.p), q: P.q.clone().multiply(q) };
    }
  });
  return out;
}

// source skeletons: which joint plays which part
const MAPS = [
  { // CMU (cgspeed BVH conversion)
    test: "LeftUpLeg", hips: "Hips", low: "Spine", chest: "Spine1", neck: "Neck1", head: "Head",
    shL: "LeftArm", elL: "LeftForeArm", haL: "LeftHand", shR: "RightArm", elR: "RightForeArm", haR: "RightHand",
    hipL: "LeftUpLeg", knL: "LeftLeg", anL: "LeftFoot", toL: "LeftToeBase", hipR: "RightUpLeg", knR: "RightLeg", anR: "RightFoot", toR: "RightToeBase",
  },
  { // Bandai Namco Research motion dataset (bones along their own x axis, no upright rest pose)
    test: "UpperLeg_L", hips: "Hips", low: "Spine", chest: "Chest", neck: "Neck", head: "Head",
    shL: "UpperArm_L", elL: "LowerArm_L", haL: "Hand_L", shR: "UpperArm_R", elR: "LowerArm_R", haR: "Hand_R",
    hipL: "UpperLeg_L", knL: "LowerLeg_L", anL: "Foot_L", toL: "Toes_L", hipR: "UpperLeg_R", knR: "LowerLeg_R", anR: "Foot_R", toR: "Toes_R",
  },
];

const basis = (x, y, z) => new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const perp = (v, axis) => v.clone().addScaledVector(axis, -v.dot(axis));
/** An orientation from "up" (kept) and "left" (made square to it): +x = left, +y = up, +z = front. */
function frameQ(up, left) {
  const y = up.clone().normalize();
  const x = perp(left, y).normalize();
  const z = new V3().crossVectors(x, y).normalize();
  return basis(x, y, z);
}
const median = (list) => {
  const a = list.slice().sort((p, q) => p - q);
  return a.length ? a[Math.floor(a.length / 2)] : 0;
};

/**
 * Everything the retarget needs from a file: the mapped joints per frame as POSITIONS in rig units over the floor
 * (the rest pose of the file is not trusted: some skeletons have none that stands upright), the torso frames built
 * from them, and the head's turn against its own average.
 */
export function loadSource(file) {
  const bvh = parseBVH(fs.readFileSync(file, "utf8"));
  const map = MAPS.find((m) => bvh.byName[m.test] != null);
  if (!map) throw new Error(`[H3 MOCAP] unknown skeleton in ${file}`);
  const id = Object.fromEntries(Object.entries(map).filter(([k]) => k !== "test").map(([k, name]) => [k, bvh.byName[name]]));
  const len = (i) => Math.hypot(...bvh.joints[i].offset);
  const s = 0.88 / (len(id.knL) + len(id.anL)); // source units -> rig units (leg = 0.88)
  const frames = [];
  for (let f = 0; f < bvh.frames; f++) {
    const W = fkBVH(bvh, bvh.data[f]);
    const fr = {};
    for (const [k, i] of Object.entries(id)) fr[k] = { p: W[i].p.clone().multiplyScalar(s), q: W[i].q };
    frames.push(fr);
  }
  // the floor: where the lowest toes rest (the toe joint sits about 2 cm over it)
  const lows = frames.map((fr) => Math.min(fr.toL.p.y, fr.toR.p.y)).sort((a, b) => a - b);
  const floor = lows[Math.floor(lows.length * 0.03)] - 0.02;
  for (const fr of frames) for (const k in fr) fr[k].p.y -= floor;
  // torso frames from the positions
  for (const fr of frames) {
    const hipLine = fr.hipL.p.clone().sub(fr.hipR.p);
    const shLine = fr.shL.p.clone().sub(fr.shR.p);
    fr.pelvisQ = frameQ(fr.low.p.clone().sub(fr.hips.p).lengthSq() > 1e-8 ? fr.low.p.clone().sub(fr.hips.p) : fr.chest.p.clone().sub(fr.hips.p), hipLine);
    fr.lowQ = frameQ(fr.chest.p.clone().sub(fr.low.p), hipLine.clone().normalize().add(shLine.clone().normalize()));
    const upChest = fr.neck.p.clone().sub(fr.chest.p);
    fr.chestQ = frameQ(upChest.lengthSq() > 1e-6 ? upChest : fr.head.p.clone().sub(fr.chest.p), shLine);
  }
  // a flat standing foot: how high its ankle is and how far its toe points down (frames with a still, low toe)
  const flatY = [], flatPitch = [];
  for (let f = 1; f + 1 < frames.length; f++) {
    for (const sd of ["L", "R"]) {
      const to = frames[f]["to" + sd].p, an = frames[f]["an" + sd].p;
      const sp = frames[f + 1]["an" + sd].p.distanceTo(frames[f - 1]["an" + sd].p) / (2 * bvh.frameTime);
      if (to.y < 0.05 && sp < 0.15 && an.y > to.y) {
        flatY.push(an.y);
        flatPitch.push(Math.asin(clamp((an.y - to.y) / an.distanceTo(to), -1, 1)));
      }
    }
  }
  const ankleH = flatY.length > 5 ? Math.max(0.034, median(flatY)) : 0.09;
  const restFootPitch = flatPitch.length > 5 ? median(flatPitch) : 0.35;
  // the head: its turn on the chest, measured against the average of the clip (taken as "looking ahead")
  const rel = frames.map((fr) => fr.chest.q.clone().invert().multiply(fr.head.q));
  const mean = rel[0].clone();
  for (let it = 0; it < 3; it++) {
    const acc = [0, 0, 0, 0];
    for (const q of rel) {
      const sgn = q.dot(mean) < 0 ? -1 : 1;
      acc[0] += q.x * sgn; acc[1] += q.y * sgn; acc[2] += q.z * sgn; acc[3] += q.w * sgn;
    }
    mean.set(...acc).normalize();
  }
  frames.forEach((fr, f) => {
    // the same turn, carried over to the chest frame built from the positions
    const d = fr.head.q.clone().multiply(fr.chest.q.clone().multiply(mean).invert());
    fr.headLocal = fr.chestQ.clone().invert().multiply(d).multiply(fr.chestQ);
  });
  return { file, bvh, frames, dt: bvh.frameTime, ankleH, restFootPitch, skeleton: map === MAPS[0] ? "cmu" : "bandai", scale: s };
}

// ---------------------------------------------------------------------------
// Retarget one frame
// ---------------------------------------------------------------------------
function limb(parentQ, a, b, c, fallbacks, sign) {
  // a -> b -> c (shoulder, elbow, wrist / hip, knee, ankle). sign = -1: the hinge is negative (elbow), +1: positive (knee)
  const u = b.clone().sub(a).normalize();
  const v = c.clone().sub(b).normalize();
  const bend = Math.acos(clamp(u.dot(v), -1, 1));
  // the upper bone's own +z: toward the fold for an arm, away from it for a leg
  let zb = perp(v, u);
  if (sign > 0) zb.negate();
  const w = smoothstep(0.12, 0.42, bend);
  // a straight limb has no fold to read: its +z then comes from the body (the first hint that is not along the bone)
  // (the second hint takes over smoothly as the bone lines up with the first)
  const along = Math.abs(u.dot(fallbacks[0]));
  const k = smoothstep(0.75, 0.97, along);
  let zf = perp(fallbacks[0].clone().multiplyScalar(1 - k).addScaledVector(fallbacks[1], k), u);
  if (zf.lengthSq() < 1e-6) zf = zb.lengthSq() > 1e-8 ? zb.clone() : new V3(0, 0, 1);
  zf.normalize();
  if (zb.lengthSq() < 1e-8) zb = zf.clone();
  else zb.normalize();
  const z = zf.clone().lerp(zb, w);
  if (z.lengthSq() < 1e-8) z.copy(zb);
  z.normalize();
  const y = u.clone().negate();
  const x = new V3().crossVectors(y, z).normalize();
  z.crossVectors(x, y).normalize();
  const q = basis(x, y, z);
  return { local: parentQ.clone().invert().multiply(q), world: q, hinge: sign * bend };
}

function retargetFrame(src, fr) {
  const Qp = fr.pelvisQ, Ql = fr.lowQ, Qc = fr.chestQ;
  // standing, the rig's shorter ankle is taken off the height; lying, the body keeps its thickness
  // the pelvis = the middle of the two hip joints (the source's root joint sits higher than its hip joints)
  const mid = fr.hipL.p.clone().add(fr.hipR.p).multiplyScalar(0.5);
  const hipsY = mid.y - (src.ankleH - 0.034) * smoothstep(0.3, 0.7, mid.y);
  const out = {
    hipsP: new V3(mid.x, hipsY, mid.z), pelvisQ: Qp.clone(),
    lowSpineRot: Qp.clone().invert().multiply(Ql), upChestRot: Ql.clone().invert().multiply(Qc), headRot: fr.headLocal.clone(),
  };
  const fwdC = AXES.Z.clone().applyQuaternion(Qc), upC = AXES.Y.clone().applyQuaternion(Qc);
  for (const s of ["L", "R"]) {
    const arm = limb(Qc, fr["sh" + s].p, fr["el" + s].p, fr["ha" + s].p, [fwdC, upC], -1);
    out["sh" + s] = arm.local;
    out["el" + s] = arm.hinge;
    const foot = fr["to" + s].p.clone().sub(fr["an" + s].p).normalize();
    const leg = limb(Qp, fr["hip" + s].p, fr["kn" + s].p, fr["an" + s].p, [foot, AXES.Z.clone().applyQuaternion(Qp)], 1);
    out["hip" + s] = leg.local;
    out["knee" + s] = leg.hinge;
    const pitch = Math.asin(clamp(-foot.y, -1, 1)) - src.restFootPitch;
    out["ankle" + s] = ankleForPitch(leg.world.clone().multiply(new Q4().setFromAxisAngle(AXES.X, leg.hinge)), pitch);
    out["an" + s + "P"] = fr["an" + s].p.clone();
  }
  return out;
}

// ---------------------------------------------------------------------------
// Signals over a range of frames
// ---------------------------------------------------------------------------
function boxSmooth(arr, half) {
  const n = arr.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = -half; k <= half; k++) sum += arr[clamp(i + k, 0, n - 1)];
    out[i] = sum / (2 * half + 1);
  }
  return out;
}

/** Per frame: is the foot standing still on the ground? */
function footContacts(src, f0, f1) {
  const n = f1 - f0 + 1;
  const res = { L: new Uint8Array(n), R: new Uint8Array(n) };
  const win = Math.max(1, Math.round(0.04 / src.dt));
  for (const s of ["L", "R"]) {
    for (let i = 0; i < n; i++) {
      const a = src.frames[clamp(f0 + i - win, 0, src.frames.length - 1)]["an" + s].p;
      const b = src.frames[clamp(f0 + i + win, 0, src.frames.length - 1)]["an" + s].p;
      const p = src.frames[f0 + i]["an" + s].p;
      const speed = Math.hypot(b.x - a.x, b.z - a.z) / (2 * win * src.dt);
      res[s][i] = p.y < src.ankleH + 0.025 && speed < (src.standSpeed ?? 0.15) ? 1 : 0;
    }
  }
  return res;
}
function intervals(flags, minLen) {
  const out = [];
  let a = -1;
  for (let i = 0; i <= flags.length; i++) {
    const on = i < flags.length && flags[i];
    if (on && a < 0) a = i;
    if (!on && a >= 0) {
      if (i - a >= minLen) out.push([a, i - 1]);
      a = -1;
    }
  }
  return out;
}
const yawOf = (q) => {
  const f = AXES.Z.clone().applyQuaternion(q);
  return Math.atan2(f.x, f.z);
};
const ryQ = (a) => new Q4().setFromAxisAngle(AXES.Y, a);

// ---------------------------------------------------------------------------
// Build a clip
// ---------------------------------------------------------------------------
const R4 = (v) => Math.round(v * 1e4) / 1e4;
const ROTS = ["pelvisRot", "lowSpineRot", "upChestRot", "headRot", "shL", "shR", "hipL", "hipR"];
const NUMS = ["elL", "elR", "kneeL", "kneeR", "ankleL", "ankleR", "groundK"];

function emptyChannels() {
  const ch = { pelvisPos: [] };
  for (const k of ROTS) ch[k] = [];
  for (const k of NUMS) ch[k] = [];
  return ch;
}
function pushSample(ch, T, pelvisPos, pelvisQ) {
  ch.pelvisPos.push(R4(pelvisPos.x), R4(pelvisPos.y), R4(pelvisPos.z));
  const put = (key, q) => ch[key].push(R4(q.x), R4(q.y), R4(q.z), R4(q.w));
  put("pelvisRot", pelvisQ);
  for (const k of ROTS.slice(1)) put(k, T[k === "pelvisRot" ? "pelvisQ" : k]);
  for (const k of NUMS.slice(0, 6)) ch[k].push(R4(T[k]));
  ch.groundK.push(R4(1 - smoothstep(0.3, 0.46, pelvisPos.y)));
}
/** Sample the retargeted source at a fractional frame. */
function sampleT(src, cache, f) {
  const i0 = Math.floor(f), i1 = Math.min(src.frames.length - 1, i0 + 1), k = f - i0;
  const get = (i) => cache[i] || (cache[i] = retargetFrame(src, src.frames[i]));
  const A = get(i0), B = get(i1);
  if (k < 1e-6) return A;
  const o = {};
  for (const key in A) {
    const a = A[key], b = B[key];
    o[key] = typeof a === "number" ? a + (b - a) * k : a.isQuaternion ? a.clone().slerp(b, k) : a.clone().lerp(b, k);
  }
  return o;
}

/** A one-shot: frames [f0, f1] with its travel as root motion. */
function buildOneShot(src, e) {
  const f0 = e.frames ? e.frames[0] : 0;
  const f1 = e.frames ? Math.min(e.frames[1], src.frames.length - 1) : src.frames.length - 1;
  const dur = (f1 - f0) * src.dt;
  const n = Math.max(2, Math.round(dur * (e.rate ?? 30)) + 1);
  const cache = {};
  // root: the smoothed path of the hips and their smoothed heading, measured from the first frame
  const N = f1 - f0 + 1;
  const hx = new Float64Array(N), hz = new Float64Array(N), hy = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const fr = src.frames[f0 + i];
    hx[i] = fr.hips.p.x;
    hz[i] = fr.hips.p.z;
    const yw = yawOf(fr.pelvisQ);
    hy[i] = i === 0 ? yw : hy[i - 1] + wrapPi(yw - hy[i - 1]);
  }
  const half = Math.round((e.rootSmooth ?? 0.3) / src.dt);
  const rx = boxSmooth(boxSmooth(hx, half), half), rz = boxSmooth(boxSmooth(hz, half), half);
  // the root's heading:
  //   default            the smoothed heading of the hips
  //   rootYaw: false     one fixed heading: the hips' at the first frame, or `facing: "travel"` = where the move travels furthest
  //   lieStart: "supine" a move that starts lying on the back: the root looks from the head toward the feet at first (the
  //                      engine's own lying pose), and turns to the standing heading as the hips come up
  let ryw;
  let strike = null;
  if (e.lieStart) {
    const a = src.frames[f0];
    const yawStart = Math.atan2(-(a.head.p.x - a.hips.p.x), -(a.head.p.z - a.hips.p.z)) + (e.lieStart === "prone" ? Math.PI : 0);
    const yawEnd = yawStart + wrapPi(hy[N - 1] - yawStart);
    ryw = new Float64Array(N);
    let up = 0;
    for (let i = 0; i < N; i++) {
      up = Math.max(up, smoothstep(0.4, 0.85, src.frames[f0 + i].hips.p.y));
      ryw[i] = yawStart + (yawEnd - yawStart) * up;
    }
    ryw = boxSmooth(ryw, Math.round(0.2 / src.dt));
  } else if (e.rootYaw === false) {
    let face = hy[0];
    if (e.facing === "travel") {
      let far = 0;
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(hx[i] - hx[0], hz[i] - hz[0]);
        if (d > far) {
          far = d;
          face = Math.atan2(hx[i] - hx[0], hz[i] - hz[0]);
        }
      }
    } else if (e.facing === "strike") {
      // where the fastest hand or foot is when it is fastest: the blow goes there
      let top = 0;
      for (let i = 1; i < N; i++) {
        for (const k of ["haL", "haR", "anL", "anR"]) {
          const a = src.frames[f0 + i][k].p, b = src.frames[f0 + i - 1][k].p, hp = src.frames[f0 + i].hips.p;
          const sp = a.distanceTo(b) / src.dt;
          const out = Math.hypot(a.x - hp.x, a.z - hp.z);
          if (sp > top && out > 0.25) {
            top = sp;
            face = Math.atan2(a.x - hp.x, a.z - hp.z);
            strike = { limb: (k.startsWith("ha") ? "hand" : "foot") + k[2], f: i };
          }
        }
      }
      // the blow LANDS when that limb is furthest out along that direction, shortly after its top speed
      if (strike) {
        const dirX = Math.sin(face), dirZ = Math.cos(face);
        const key = (strike.limb.startsWith("hand") ? "ha" : "an") + strike.limb.slice(-1);
        let far = -1e9;
        for (let i = strike.f; i < Math.min(N, strike.f + Math.round(0.3 / src.dt)); i++) {
          const a = src.frames[f0 + i][key].p, hp = src.frames[f0 + i].hips.p;
          const d = (a.x - hp.x) * dirX + (a.z - hp.z) * dirZ;
          if (d > far) {
            far = d;
            strike.u = i / (N - 1);
          }
        }
      }
    } else if (typeof e.facing === "number") face = e.facing;
    ryw = new Float64Array(N).fill(face);
  } else ryw = boxSmooth(boxSmooth(hy, Math.round(0.45 / src.dt)), Math.round(0.45 / src.dt));
  const yaw0 = ryw[0];
  const c0 = Math.cos(-yaw0), s0 = Math.sin(-yaw0);
  const ch = emptyChannels();
  const root = [];
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1);
    const f = f0 + u * (f1 - f0);
    const i = clamp(Math.round(f - f0), 0, N - 1);
    const T = sampleT(src, cache, f);
    const yawR = ryw[i] - yaw0;
    const inv = ryQ(-(ryw[i]));
    // pelvis relative to the root, in the root's frame
    const d = new V3(T.hipsP.x - rx[i], 0, T.hipsP.z - rz[i]).applyQuaternion(inv);
    pushSample(ch, T, new V3(d.x, T.hipsP.y, d.z), inv.clone().multiply(T.pelvisQ));
    const dx = rx[i] - rx[0], dz = rz[i] - rz[0];
    if (k % 3 === 0 || k === n - 1) root.push({ u: R4(u), x: R4(dx * c0 + dz * s0), z: R4(-dx * s0 + dz * c0), yaw: R4(yawR) });
  }
  const fc = footContacts(src, f0, f1);
  const contacts = {};
  for (const s of ["L", "R"]) contacts[s] = intervals(fc[s], Math.round(0.12 / src.dt)).map(([a, b]) => [R4(a / (N - 1)), R4(b / (N - 1))]);
  const out = { name: e.name, label: e.label, kind: "oneshot", dur: R4(dur / (e.speed ?? 1)), root, contacts, dense: { n, channels: ch }, expr: e.expr ?? null, hands: e.hands ?? null, source: e.source };
  if (e.previewFrom) out.previewFrom = e.previewFrom;
  if (strike && strike.u != null) {
    out.strike = { u: R4(strike.u), limb: strike.limb };
    out.events = [{ u: R4(strike.u), name: "strike" }];
  }
  return out;
}

/** A gait: one cycle (left foot down -> left foot down) made to loop, travel taken out, with its stride. */
function buildCycle(src, e) {
  const fa = e.frames ? e.frames[0] : 0;
  const fb = e.frames ? Math.min(e.frames[1], src.frames.length - 1) : src.frames.length - 1;
  const fc = footContacts(src, fa, fb);
  // left touch-downs: the starts of the left foot's stands (short flickers of the contact test are joined first)
  const join = (flags) => {
    const out = Uint8Array.from(flags);
    const gap = Math.round(0.1 / src.dt);
    let last = -1;
    for (let i = 0; i < out.length; i++) {
      if (!out[i]) continue;
      if (last >= 0 && i - last > 1 && i - last <= gap) for (let k = last + 1; k < i; k++) out[k] = 1;
      last = i;
    }
    return out;
  };
  const stands = { L: intervals(join(fc.L), Math.round(0.1 / src.dt)), R: intervals(join(fc.R), Math.round(0.1 / src.dt)) };
  const downs = stands.L.map((iv) => fa + iv[0]).filter((f) => f > fa + 2);
  const rightDowns = stands.R.map((iv) => fa + iv[0]);
  if (downs.length < 2) throw new Error(`[H3 MOCAP] ${e.name}: no full step cycle found in frames ${fa}–${fb}`);
  // the pair of left touch-downs whose poses match best: one cycle = a right touch-down in between, a plausible length
  const cache = {};
  const get = (i) => cache[i] || (cache[i] = retargetFrame(src, src.frames[i]));
  const [minDur, maxDur] = e.cycleDur || [0.7, 2.4];
  let best = null;
  for (let a = 0; a < downs.length; a++) {
    for (let b = a + 1; b < downs.length; b++) {
      const d = (downs[b] - downs[a]) * src.dt;
      if (d < minDur || d > maxDur) continue;
      if (rightDowns.filter((f) => f > downs[a] && f < downs[b]).length !== (e.cycles ?? 1)) continue;
      const A = get(downs[a]), B = get(downs[b]);
      let err = Math.abs(A.hipsP.y - B.hipsP.y) * 4 + Math.abs(A.kneeL - B.kneeL) + Math.abs(A.kneeR - B.kneeR);
      for (const k of ["hipL", "hipR", "shL", "shR", "lowSpineRot", "upChestRot"]) err += 2 * Math.acos(Math.min(1, Math.abs(A[k].dot(B[k]))));
      if (!best || err < best.err) best = { f0: downs[a], f1: downs[b], err };
    }
  }
  if (!best) throw new Error(`[H3 MOCAP] ${e.name}: no step cycle of ${minDur}–${maxDur} s in frames ${fa}–${fb} (left touch-downs at ${downs.join(", ")})`);
  const { f0, f1 } = best;
  const P0 = src.frames[f0].hips.p, P1 = src.frames[f1].hips.p;
  const heading = Math.atan2(P1.x - P0.x, P1.z - P0.z);
  const stride = Math.hypot(P1.x - P0.x, P1.z - P0.z);
  const dur = (f1 - f0) * src.dt;
  const n = e.samples ?? 40;
  // a backward gait travels against its facing: the root looks the other way
  const inv = ryQ(-(heading + (e.backward ? Math.PI : 0)));
  const T0 = sampleT(src, cache, f0), T1 = sampleT(src, cache, f1);
  const ch = emptyChannels();
  const seam = (u) => u; // the end-to-start difference is spread over the whole cycle
  for (let k = 0; k <= n; k++) {
    // (one sample more than the cycle keeps: the pose at u = 1, to measure what is left of the seam — see below)
    const u = k / n;
    const T = sampleT(src, cache, f0 + u * (f1 - f0));
    // close the loop: take out u * (end - start) on every channel
    const C = {};
    for (const key in T) {
      const a = T0[key], b = T1[key], v = T[key];
      if (typeof v === "number") C[key] = v - (b - a) * seam(u);
      else if (v.isQuaternion) C[key] = v.clone().multiply(new Q4().slerp(b.clone().invert().multiply(a), seam(u)));
      else C[key] = v.clone();
    }
    // pelvis relative to a root that travels the stride at even speed along the heading
    const along = new V3(Math.sin(heading), 0, Math.cos(heading));
    const rel = new V3(T.hipsP.x - P0.x, 0, T.hipsP.z - P0.z).addScaledVector(along, -stride * u).applyQuaternion(inv);
    const y = T.hipsP.y - (T1.hipsP.y - T0.hipsP.y) * u;
    pushSample(ch, C, new V3(rel.x, y, rel.z), inv.clone().multiply(C.pelvisQ));
  }
  // whatever is still left between the pose at u = 1 and the pose at u = 0 (the pelvis against the travelling root, a
  // channel that is worked out from others) is spread over the cycle too: the loop closes exactly on every channel
  for (const key in ch) {
    const arr = ch[key];
    const w = arr.length / (n + 1);
    if (w === 4) {
      const q0 = new Q4(arr[0], arr[1], arr[2], arr[3]), q1 = new Q4(arr[n * 4], arr[n * 4 + 1], arr[n * 4 + 2], arr[n * 4 + 3]);
      const fix = q1.clone().invert().multiply(q0);
      for (let k = 1; k < n; k++) {
        const q = new Q4(arr[k * 4], arr[k * 4 + 1], arr[k * 4 + 2], arr[k * 4 + 3]).multiply(new Q4().slerp(fix, k / n));
        arr[k * 4] = R4(q.x); arr[k * 4 + 1] = R4(q.y); arr[k * 4 + 2] = R4(q.z); arr[k * 4 + 3] = R4(q.w);
      }
    } else {
      for (let c = 0; c < w; c++) {
        const left = arr[n * w + c] - arr[c];
        for (let k = 1; k < n; k++) arr[k * w + c] = R4(arr[k * w + c] - (left * k) / n);
      }
    }
    arr.length = n * w;
  }
  // `smooth: passes` — a source cycle with a jerk in it (a head flick, a lurch) that would repeat every step:
  // every channel is smoothed round the loop (1-2-1, `passes` times)
  for (let pass = 0; pass < (e.smooth ?? 0); pass++) {
    for (const key in ch) {
      const arr = ch[key], w = arr.length / n, src0 = arr.slice();
      for (let k = 0; k < n; k++) {
        const a = ((k + n - 1) % n) * w, b2 = k * w, c = ((k + 1) % n) * w;
        if (w === 4) {
          // (neighbours on the same side of the sphere as the sample itself)
          const sgn = (o) => (src0[o] * src0[b2] + src0[o + 1] * src0[b2 + 1] + src0[o + 2] * src0[b2 + 2] + src0[o + 3] * src0[b2 + 3] < 0 ? -1 : 1);
          const sa = sgn(a), sc = sgn(c);
          const q = [0, 1, 2, 3].map((i) => 0.25 * sa * src0[a + i] + 0.5 * src0[b2 + i] + 0.25 * sc * src0[c + i]);
          const len = Math.hypot(...q) || 1;
          for (let i = 0; i < 4; i++) arr[b2 + i] = R4(q[i] / len);
        } else for (let i = 0; i < w; i++) arr[b2 + i] = R4(0.25 * src0[a + i] + 0.5 * src0[b2 + i] + 0.25 * src0[c + i]);
      }
    }
  }
  const N = f1 - f0;
  const cyc = footContacts(src, f0, f1);
  const contacts = {};
  for (const s of ["L", "R"]) contacts[s] = intervals(cyc[s].subarray(0, N), Math.round(0.08 / src.dt)).map(([a, b]) => [R4(a / N), R4((b + 1) / N)]);
  return {
    name: e.name, label: e.label, kind: "cycle", dur: R4(dur / (e.cycles ?? 1) / (e.speed ?? 1) * (e.cycles ?? 1)), stride: R4(stride), backward: !!e.backward,
    contacts, events: [{ u: 0, name: "step_L" }], dense: { n, channels: ch }, expr: e.expr ?? null, hands: e.hands ?? null, source: e.source,
    _picked: { f0, f1, err: R4(best.err), speed: R4(stride / dur) },
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
function inspect(file) {
  const src = loadSource(file);
  console.log(`${path.basename(file)}: skeleton ${src.skeleton}, ${src.frames.length} frames, ${(src.frames.length * src.dt).toFixed(2)} s at ${(1 / src.dt).toFixed(0)} fps, scale ${src.scale.toFixed(4)}, ankle ${src.ankleH.toFixed(3)}, flat-foot pitch ${src.restFootPitch.toFixed(2)}`);
  {
    // sanity: does the body's own front agree with where it travels? (a mirrored source would say no)
    let dot = 0;
    for (let f = 10; f < src.frames.length; f += 10) {
      const a = src.frames[f - 10].hips.p, b = src.frames[f].hips.p;
      const fw = AXES.Z.clone().applyQuaternion(src.frames[f].pelvisQ);
      dot += (b.x - a.x) * fw.x + (b.z - a.z) * fw.z;
    }
    console.log(`  front · travel = ${dot.toFixed(2)} m (positive: it moves the way it faces)`);
  }
  const fc = footContacts(src, 0, src.frames.length - 1);
  const step = Math.max(1, Math.round((Number(args[2]) || 0.25) / src.dt));
  const P0 = src.frames[0].hips.p;
  for (let f = 0; f < src.frames.length; f += step) {
    const fr = src.frames[f];
    console.log(`  f${String(f).padStart(5)} ${(f * src.dt).toFixed(2).padStart(6)}s  pelvis y ${fr.hips.p.y.toFixed(2)}  travelled ${Math.hypot(fr.hips.p.x - P0.x, fr.hips.p.z - P0.z).toFixed(2)} m  heading ${(yawOf(fr.pelvisQ) / DEG).toFixed(0).padStart(4)}°  feet ${fc.L[f] ? "L" : "-"}${fc.R[f] ? "R" : "-"}  head y ${fr.head.p.y.toFixed(2)}`);
  }
}

/** One line per file: length, travel, and the pelvis height every half second (in tenths of the standing height). */
function brief(file) {
  const src = loadSource(file);
  const step = Math.max(1, Math.round(0.5 / src.dt));
  const P0 = src.frames[0].hips.p, P1 = src.frames[src.frames.length - 1].hips.p;
  let h = "";
  for (let f = 0; f < src.frames.length; f += step) h += Math.min(9, Math.round(src.frames[f].hips.p.y * 10)).toString();
  if (process.argv.includes("--limbs")) {
    // fastest wrist / ankle per half second in m/s (strikes show as peaks), one digit each
    const line = (keys) => {
      let o = "";
      for (let f = 0; f < src.frames.length; f += step) {
        let top = 0;
        for (let g = Math.max(1, f); g < Math.min(src.frames.length, f + step); g++) for (const k of keys) top = Math.max(top, src.frames[g][k].p.distanceTo(src.frames[g - 1][k].p) / src.dt);
        o += Math.min(9, Math.round(top)).toString();
      }
      return o;
    };
    console.log(`${"".padEnd(34)} hands ${line(["haL", "haR"])}
${"".padEnd(34)} feet  ${line(["anL", "anR"])}`);
  }
  console.log(`${path.basename(file).padEnd(34)} ${src.skeleton.padEnd(6)} ${String(src.frames.length).padStart(5)} f ${(src.frames.length * src.dt).toFixed(1).padStart(5)} s @${(1 / src.dt).toFixed(0)}  end-to-end ${Math.hypot(P1.x - P0.x, P1.z - P0.z).toFixed(1)} m  pelvis/0.5s ${h}`);
}

const args = process.argv.slice(2);
if (args[0] === "--inspect") inspect(path.resolve(args[1]));
else if (args[0] === "--brief") for (const f of args.slice(1).filter((a) => !a.startsWith("--"))) brief(path.resolve(f));
else {
  const manifest = JSON.parse(fs.readFileSync(path.join(MOCAP_DIR, "import.json"), "utf8"));
  const clips = [];
  const sources = new Map();
  for (const e of manifest.clips) {
    const file = path.join(MOCAP_DIR, "raw", e.source);
    if (!sources.has(file)) sources.set(file, loadSource(file));
    const src = sources.get(file);
    const clip = e.kind === "cycle" ? buildCycle(src, e) : buildOneShot(src, e);
    const info = clip._picked ? ` · cycle f${clip._picked.f0}–f${clip._picked.f1}, seam ${clip._picked.err}, ${clip._picked.speed} m/s` : "";
    delete clip._picked;
    clips.push(clip);
    for (const also of e.also || []) clips.push({ ...clip, ...also });
    console.log(`  ${clip.name.padEnd(22)} ${clip.kind.padEnd(8)} ${String(clip.dur).padStart(5)} s  ${clip.dense.n} samples${clip.stride ? ` · stride ${clip.stride} m` : ""}${info}  <- ${e.source}`);
  }
  const out = path.join(ENGINE, "clips", "mocap.js");
  const body = clips.map((c) => "  " + JSON.stringify(c)).join(",\n");
  fs.writeFileSync(out, `// GENERATED by pipeline/h3/mocap-import.mjs from channel/h3/mocap/import.json — do not edit by hand.\n// Motion capture retargeted to the rig (dense clips: evenly spaced samples, rotations as quaternions).\n// Sources and licences: channel/h3/mocap/SOURCES.md\nexport const MOCAP_CLIPS = [\n${body},\n];\n`, "utf8");
  console.log(`[H3 MOCAP] wrote ${out} (${clips.length} clips, ${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}
