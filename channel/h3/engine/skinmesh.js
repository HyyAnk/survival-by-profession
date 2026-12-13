import * as THREE from "../vendor/three.module.js";

/**
 * One-piece skins for rig v3 variant D (owner 2026-12-08: "the hip and arm joints show too much —
 * the limbs look patched onto the body").
 *
 * The body and every garment are ONE continuous surface each: trunk, arms and legs are smooth-blended
 * distance fields (fillets at the shoulder, armpit, hip and crotch), meshed once with surface nets and
 * skinned by a single weight function of position — so a garment and the body under it always move
 * together and no joint is a separate part.
 *
 * The meshes are authored in an A-POSE (arms out, legs a little apart: limbs hanging straight down would
 * fuse with the trunk). rig3.js binds them with a skeleton captured in that same pose.
 */
export const APOSE = { shZ: 0.8, hipZ: 0.06 };

// skeleton constants (identical to rig.js / rig3.js)
const PELVIS_Y = 0.88;
const Y_CHEST = 1.14;
const Y_SHOULDER = 1.36;
const Y_NECK = 1.42;
const SH_X = 0.15;
const HIP_X = 0.095;
const L1_ARM = 0.28;
const L2_ARM = 0.26;
const LEG = 0.44;
// 12–15 = half-rotation helper joints (rig3.js): they turn half as far as the shoulder / hip, so the skin
// around the joint turns in two steps instead of collapsing when a limb swings far (arm overhead, high knee)
const B = { pelvis: 0, lowSpine: 1, chest: 2, neck: 3, shL: 4, elL: 5, shR: 6, elR: 7, hipL: 8, kneeL: 9, hipR: 10, kneeR: 11, halfShL: 12, halfShR: 13, halfHipL: 14, halfHipR: 15,
  // skirt helpers (rig3.js `skirtBones`): per leg a front and a back panel, each an upper + a lower bone
  skFUL: 16, skFLL: 17, skBUL: 18, skBLL: 19, skFUR: 20, skFLR: 21, skBUR: 22, skBLR: 23,
  halfElL: 24, halfElR: 25, cuffL: 26, cuffR: 27, halfKneeL: 28, halfKneeR: 29,
  halfWaist: 30, halfChest: 31, upperNeck: 32 };

// Exchange equal shares from the two sides of each bend for the
// bisector. This keeps the angular progression and limits waist pinching.
function spineWeights(x, y, z, share) {
  const low = smooth(PELVIS_Y - 0.04, PELVIS_Y + 0.05, y);
  const up = smooth(Y_CHEST - 0.09, Y_CHEST + 0.08, y);
  const neck = smooth(Y_NECK - 0.05, Y_NECK + 0.05, y);
  const waist = 0.84 * Math.min(low, 1 - low);
  const chest = 0.84 * Math.min(up, 1 - up);
  // Keep the outer collar and the back of the hood on the torso.
  const turn = neck * smooth(Y_NECK - 0.025, Y_NECK + 0.04, y)
    * (1 - smooth(0.052, 0.093, Math.hypot(x, z)));
  return [
    [B.pelvis, share * (1 - low - waist)], [B.halfWaist, share * 2 * waist],
    [B.lowSpine, share * (low - up - waist - chest)], [B.halfChest, share * 2 * chest],
    [B.chest, share * (up - neck - chest)], [B.neck, share * (neck - turn)],
    [B.upperNeck, share * turn],
  ];
}

// Route the centre ring through a half-angle bone. A direct upper/lower
// blend collapses its radius to cos(bend/2) at the centre of a folded arm.
function armWeights(side, along, share) {
  const upper = 1 - smooth(L1_ARM - 0.062, L1_ARM, along);
  const lower = smooth(L1_ARM, L1_ARM + 0.062, along);
  // Distribute the cuff bend over the sleeve, including its recessed end.
  const cuff = smooth(L1_ARM + L2_ARM - 0.115, L1_ARM + L2_ARM - 0.015, along);
  return [
    [side > 0 ? B.shL : B.shR, share * upper],
    [side > 0 ? B.halfElL : B.halfElR, share * (1 - upper - lower)],
    [side > 0 ? B.elL : B.elR, share * (lower - cuff)],
    [side > 0 ? B.cuffL : B.cuffR, share * cuff],
  ];
}

// Carry the kneecap on the bend bisector. The inner fold is narrower so
// the back of the calf can tuck against the thigh without a second ridge.
function legWeights(side, fromKnee, z, share) {
  const span = 0.045 + 0.04 * smooth(-0.04, 0.04, z);
  const thigh = 1 - smooth(-span, 0, fromKnee);
  const shin = smooth(0, span, fromKnee);
  const centre = 1 - thigh - shin;
  // Retain a little compression in a squat, rather than a rigid ball.
  const give = 0.08 * centre;
  return [
    [side > 0 ? B.hipL : B.hipR, share * (thigh + give)],
    [side > 0 ? B.halfKneeL : B.halfKneeR, share * (centre - 2 * give)],
    [side > 0 ? B.kneeL : B.kneeR, share * (shin + give)],
  ];
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lerp = (a, b, t) => a + (b - a) * t;
function noise3(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const f = (a) => a * a * (3 - 2 * a);
  const u = f(x - xi);
  const v = f(y - yi);
  const w = f(z - zi);
  const h = (i, j, k) => hash((xi + i) * 1.31 + (yi + j) * 17.7 + (zi + k) * 5.13);
  const a = lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v);
  const b = lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v);
  return lerp(a, b, w);
}

// distance primitives
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
// tapered capsule along a unit direction in the XY plane
const cap = (px, py, pz, ax, ay, dx, dy, len, ra, rb) => {
  const t = (px - ax) * dx + (py - ay) * dy;
  const tc = t < 0 ? 0 : t > len ? len : t;
  const qx = px - (ax + dx * tc);
  const qy = py - (ay + dy * tc);
  return Math.sqrt(qx * qx + qy * qy + pz * pz) - (ra + ((rb - ra) * tc) / len);
};
const ell = (px, py, pz, cy, rx, ry, rz, cz = 0) => {
  const x = px / rx;
  const y = (py - cy) / ry;
  const z = (pz - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const x2 = px / (rx * rx);
  const y2 = (py - cy) / (ry * ry);
  const z2 = (pz - cz) / (rz * rz);
  const k1 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};

/** The body as distance fields in the A-pose, for one variant's proportions. */
function bodyDef(V) {
  const bx = V.bulkX;
  const bz = V.bulkZ;
  const sT = Math.sin(APOSE.shZ);
  const cT = Math.cos(APOSE.shZ);
  const sH = Math.sin(APOSE.hipZ);
  const cH = Math.cos(APOSE.hipZ);
  const legLen = LEG * V.legK;
  const [a0, a1, a2] = V.arm;
  const [l0, l1, l2] = V.leg;

  const trunk = (x, y, z) =>
    smin(smin(ell(x, y, z, 1.27, 0.14 * bx, 0.14, 0.069 * bz), ell(x, y, z, 1.05, 0.092 * bx, 0.17, 0.059 * bz), 0.07), ell(x, y, z, 0.885, 0.113 * bx, 0.1, 0.066 * bz), 0.07);
  const neck = (x, y, z) => cap(x, y, z, 0, 1.33, 0, 1, 0.19, V.spine, V.spine);
  const arm = (side, x, y, z, upperOnly = false) => {
    const dx = side * sT;
    const dy = -cT;
    const sx = side * SH_X;
    const up = cap(x, y, z, sx, Y_SHOULDER, dx, dy, L1_ARM, a0, a1);
    if (upperOnly) return up;
    return smin(up, cap(x, y, z, sx + dx * L1_ARM, Y_SHOULDER + dy * L1_ARM, dx, dy, L2_ARM, a1, a2), 0.012);
  };
  const leg = (side, x, y, z) => {
    const dx = side * sH;
    const dy = -cH;
    const hx = side * HIP_X;
    return smin(cap(x, y, z, hx, PELVIS_Y, dx, dy, legLen, l0, l1), cap(x, y, z, hx + dx * legLen, PELVIS_Y + dy * legLen, dx, dy, legLen, l1, l2), 0.012);
  };
  const armAlong = (side, x, y) => (x - side * SH_X) * side * sT + (y - Y_SHOULDER) * -cT;
  const armPerp = (side, x, y) => (x - side * SH_X) * cT + (y - Y_SHOULDER) * side * sT;
  const legAlong = (side, x, y) => (x - side * HIP_X) * side * sH + (y - PELVIS_Y) * -cH;
  const ankleY = PELVIS_Y - 2 * legLen * cH;

  // one weight function for body AND garments: region by nearest part (soft), bones by position along it
  const TAU = 0.03;
  const weights = (x, y, z) => {
    const sTr = Math.min(trunk(x, y, z), neck(x, y, z));
    const sAL = arm(1, x, y, z);
    const sAR = arm(-1, x, y, z);
    const sLL = leg(1, x, y, z);
    const sLR = leg(-1, x, y, z);
    const m = Math.min(sTr, sAL, sAR, sLL, sLR);
    let rT = Math.exp(-(sTr - m) / TAU);
    let rAL = Math.exp(-(sAL - m) / TAU);
    let rAR = Math.exp(-(sAR - m) / TAU);
    let rLL = Math.exp(-(sLL - m) / TAU);
    let rLR = Math.exp(-(sLR - m) / TAU);
    const sum = rT + rAL + rAR + rLL + rLR;
    rT /= sum; rAL /= sum; rAR /= sum; rLL /= sum; rLR /= sum;
    // where the trunk and a limb share a vertex, part of it goes to that joint's half-rotation helper:
    // 50/50 becomes ¼ trunk · ½ helper · ¼ limb
    const half = (r) => (rT + r > 1e-6 ? (2 * rT * r) / (rT + r) : 0);
    let hAL = half(rAL);
    let hAR = half(rAR);
    let hLL = half(rLL);
    let hLR = half(rLR);
    rAL -= hAL / 2; rAR -= hAR / 2; rLL -= hLL / 2; rLR -= hLR / 2;
    rT = Math.max(0, rT - (hAL + hAR + hLL + hLR) / 2);
    // The outside of the waistband sits over the rounded top of the thigh.
    // Let the hip bisector carry it, keeping the seam under the shirt.
    const seat = 0.63 * smooth(PELVIS_Y - 0.096, PELVIS_Y + 0.065, y);
    hLL += seat * rLL; hLR += seat * rLR;
    rLL *= 1 - seat; rLR *= 1 - seat;
    // Where the top of the sleeve meets the collar, let the clavicle carry
    // the inner edge. Otherwise the upper arm rolls it down into the chest.
    if (y > 1.33) {
      const cap = 0.48 * smooth(1.33, 1.385, y) * (1 - smooth(0.11, 0.18, Math.abs(x)));
      hAL += cap * rAL; hAR += cap * rAR;
      rAL *= 1 - cap; rAR *= 1 - cap;
    }
    return [
      ...spineWeights(x, y, z, rT),
      ...armWeights(1, armAlong(1, x, y), rAL), ...armWeights(-1, armAlong(-1, x, y), rAR),
      ...legWeights(1, legAlong(1, x, y) - legLen, z, rLL), ...legWeights(-1, legAlong(-1, x, y) - legLen, z, rLR),
      [B.halfShL, hAL], [B.halfShR, hAR], [B.halfHipL, hLL], [B.halfHipR, hLR],
    ];
  };

  // A long skirt (robe, dress, the sculpted coat) hangs round the legs as cloth, not as two trouser legs. It is
  // skinned to eight helper bones (rig3.js `skirtBones`) instead of the legs themselves: per leg a FRONT panel
  // that goes with the leg only when it swings forward and a BACK panel that goes with it only when it swings
  // back, each with a lower bone below the knee that hangs down unless the shin pushes it. Across the body the
  // two legs blend between their inner faces (the cloth spans from one to the other as a tent), on the flanks
  // front and back blend. So a raised knee lifts the front of the skirt and the cloth falls from the knee, and
  // the legs stay inside it — they are drawn again.
  const skirtWeights = (x, y, z) => {
    const wL = smooth(-0.035, 0.035, x);
    // front / back by the DIRECTION from the leg's axis, not by z: the two faces of a hem's rolled lip lie on one
    // ray from that axis and so get the same weights (by z the inner face slid out through the outer one)
    const rx = Math.max(Math.abs(x) - (HIP_X + (PELVIS_Y - y) * Math.tan(APOSE.hipZ)), 0);
    const wF = smooth(-0.5, 0.5, z / Math.max(1e-4, Math.hypot(rx, z)));
    const pel = smooth(PELVIS_Y - 0.12, PELVIS_Y + 0.02, y);
    const kL = smooth(legLen - 0.06, legLen + 0.06, legAlong(1, x, y));
    const kR = smooth(legLen - 0.06, legLen + 0.06, legAlong(-1, x, y));
    const rest = 1 - pel;
    return [
      [B.pelvis, pel],
      [B.skFUL, rest * wL * wF * (1 - kL)], [B.skFLL, rest * wL * wF * kL],
      [B.skBUL, rest * wL * (1 - wF) * (1 - kL)], [B.skBLL, rest * wL * (1 - wF) * kL],
      [B.skFUR, rest * (1 - wL) * wF * (1 - kR)], [B.skFLR, rest * (1 - wL) * wF * kR],
      [B.skBUR, rest * (1 - wL) * (1 - wF) * (1 - kR)], [B.skBLR, rest * (1 - wL) * (1 - wF) * kR],
    ];
  };

  return { trunk, neck, arm, leg, armAlong, armPerp, legAlong, ankleY, legLen, weights, skirtWeights, bx, bz };
}

/**
 * Surface nets: one vertex per surface cell (the mean of its edge crossings), one quad per sign-changing
 * grid edge. Normals come from the field's gradient, so the surface shades as smoothly as the field is.
 */
function surfaceNets(sdf, lo, hi, h, weightFn, colorFn) {
  // the grid is mirrored about x = 0 (a sample ON the centre plane, equal counts each side): a left/right
  // symmetric field then gives an exactly mirrored mesh
  const halfX = Math.ceil(Math.max(Math.abs(lo[0]), Math.abs(hi[0])) / h) * h;
  lo = [-halfX, lo[1], lo[2]];
  hi = [halfX, hi[1], hi[2]];
  const nx = Math.round((hi[0] - lo[0]) / h) + 1;
  const ny = Math.ceil((hi[1] - lo[1]) / h) + 1;
  const nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const f = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[at(i, j, k)] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);

  const cell = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cat = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k);
  const pos = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = f[at(i + C[c][0], j + C[c][1], k + C[c][2])];
          if (v[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (let e = 0; e < 12; e++) {
          const a = E[e][0];
          const b = E[e][1];
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]);
          sx += C[a][0] + (C[b][0] - C[a][0]) * t;
          sy += C[a][1] + (C[b][1] - C[a][1]) * t;
          sz += C[a][2] + (C[b][2] - C[a][2]) * t;
          n++;
        }
        cell[cat(i, j, k)] = pos.length / 3;
        pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
      }
    }
  }

  const eps = h * 0.5;
  const grad = (x, y, z) => {
    const gx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
    const gy = sdf(x, y + eps, z) - sdf(x, y - eps, z);
    const gz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
    const l = Math.hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l];
  };
  const nrm = new Float32Array(pos.length);
  for (let p = 0; p < pos.length; p += 3) {
    const g = grad(pos[p], pos[p + 1], pos[p + 2]);
    nrm[p] = g[0];
    nrm[p + 1] = g[1];
    nrm[p + 2] = g[2];
  }

  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const s = f[at(i, j, k)] < 0;
        if (s !== f[at(i + 1, j, k)] < 0) quad(cell[cat(i, j - 1, k - 1)], cell[cat(i, j, k - 1)], cell[cat(i, j, k)], cell[cat(i, j - 1, k)], !s);
        if (s !== f[at(i, j + 1, k)] < 0) quad(cell[cat(i - 1, j, k - 1)], cell[cat(i - 1, j, k)], cell[cat(i, j, k)], cell[cat(i, j, k - 1)], !s);
        if (s !== f[at(i, j, k + 1)] < 0) quad(cell[cat(i - 1, j - 1, k)], cell[cat(i, j - 1, k)], cell[cat(i, j, k)], cell[cat(i - 1, j, k)], !s);
      }
    }
  }

  const count = pos.length / 3;
  const si = new Uint16Array(count * 4);
  const sw = new Float32Array(count * 4);
  const col = colorFn ? new Float32Array(count * 3) : null;
  for (let p = 0; p < count; p++) {
    const x = pos[p * 3];
    const y = pos[p * 3 + 1];
    const z = pos[p * 3 + 2];
    const inf = weightFn(x, y, z).filter((e) => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = inf.reduce((s, e) => s + e[1], 0) || 1;
    for (let q = 0; q < inf.length; q++) {
      si[p * 4 + q] = inf[q][0];
      sw[p * 4 + q] = inf[q][1] / sum;
    }
    if (col) col.set(colorFn(x, y, z), p * 3);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// dirt on the dead's clothes: soft blotches as vertex colours (dust, never blood)
const stainFn = (x, y, z) => {
  const k = smooth(0.5, 0.74, noise3(x * 10 + 3, y * 10, z * 10 + 7)) * 0.7;
  return [lerp(1, 0.56, k), lerp(1, 0.47, k), lerp(1, 0.4, k)];
};

const CACHE = new Map();
const DEFS = new Map();

// Folds that come with a bend (the baked folds of a garment never change): morph targets on a garment, each a few
// ridges of gathered cloth where that bend gathers it, with the matching change of the normals —
//   elbowL / elbowR   the front of the elbow            kneeL / kneeR   the back of the knee
//   shoulderL / -R    the top of the shoulder (arm up)  hipL / hipR     the front of the hip (thigh forward)
//   waist             across the belly (bending forward)
// rig3.js sets their weights from the joints on every frame, so cloth bunches as a joint folds and lies smooth
// again when it opens.
//   skirtKickL / -R   a free skirt below the knee (the shin swung back): pleats down its flanks, so the cloth
//                     that spans from the hanging front to the back carried on the calf falls in folds from the
//                     knee instead of one flat sheet
export const BEND_TARGETS = ["elbowL", "elbowR", "kneeL", "kneeR", "shoulderL", "shoulderR", "hipL", "hipR", "waist", "skirtKickL", "skirtKickR"];
function areaNormals(pos, index, count) {
  const n = new Float32Array(count * 3);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3;
    const b = index[i + 1] * 3;
    const c = index[i + 2] * 3;
    const ux = pos[b] - pos[a];
    const uy = pos[b + 1] - pos[a + 1];
    const uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a];
    const vy = pos[c + 1] - pos[a + 1];
    const vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += nx;
      n[k + 1] += ny;
      n[k + 2] += nz;
    }
  }
  for (let k = 0; k < n.length; k += 3) {
    const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    n[k] /= l;
    n[k + 1] /= l;
    n[k + 2] /= l;
  }
  return n;
}
// A rounded lip and a softer hollow, sampled in metres in the A-pose. Unlike a repeating
// wave this leaves broad flat areas where the fabric is stretched rather than gathered.
function gather(d, width) {
  return smooth(width, 0, Math.abs(d)) - 0.42 * smooth(width * 1.3, 0, Math.abs(d + width));
}

// Pull the near seam up with the arm. The tension line crosses the chest and fades before
// the opposite flank. Keep the hem and the rigid yoke attached to their original weights.
function shoulderDrape(side, x, y, z) {
  const across = side * x;
  const weight = smooth(-0.11, 0.09, across) * smooth(0.20, 0.12, across)
    * smooth(0.86, 1.08, y) * smooth(1.36, 1.22, y);
  const line = y - 1.11 - 0.72 * across - 1.8 * across * across;
  const fold = gather(line, 0.037) + 0.5 * gather(line - 0.084 + 0.24 * across, 0.03);
  return [0.006 * weight * smooth(0.01, 0.065, Math.abs(z)) * fold, -0.009 * weight];
}

function addBendFolds(g, D, skirt = null, cinematic = false) {
  if (!g.index || !g.attributes.normal) return g;
  const P = new Float32Array(g.attributes.position.count * 3);
  const N = new Float32Array(P.length);
  const count = g.attributes.position.count;
  for (let p = 0; p < count; p++) {
    P[p * 3] = g.attributes.position.getX(p);
    P[p * 3 + 1] = g.attributes.position.getY(p);
    P[p * 3 + 2] = g.attributes.position.getZ(p);
    N[p * 3] = g.attributes.normal.getX(p);
    N[p * 3 + 1] = g.attributes.normal.getY(p);
    N[p * 3 + 2] = g.attributes.normal.getZ(p);
  }
  const index = g.index.array;
  const base = areaNormals(P, index, count);
  const sH = Math.sin(APOSE.hipZ);
  const cH = Math.cos(APOSE.hipZ);
  const dPos = [];
  const dNor = [];
  let any = false;
  for (const [limb, side] of [["arm", 1], ["arm", -1], ["leg", 1], ["leg", -1], ["shoulder", 1], ["shoulder", -1], ["hip", 1], ["hip", -1], ["waist", 0], ["kick", 1], ["kick", -1]]) {
    const d = new Float32Array(count * 3);
    const moved = new Float32Array(P);
    let hit = false;
    for (let p = 0; p < count; p++) {
      const x = P[p * 3];
      const y = P[p * 3 + 1];
      const z = P[p * 3 + 2];
      let h = 0;
      let sag = 0;
      const free = skirt ? 1 - Math.min(1, Math.max(0, skirt.getX(p))) : 1;
      if (limb === "kick") {
        const k = skirt ? Math.min(1, Math.max(0, skirt.getX(p))) : 0;
        if (k < 0.05) continue;
        const t = D.legAlong(side, x, y) - D.legLen; // below the knee
        if (t < -0.03) continue;
        const own = side > 0 ? smooth(-0.035, 0.035, x) : 1 - smooth(-0.035, 0.035, x);
        const psi = Math.atan2(z, side * ((x - side * HIP_X) * cH + (y - PELVIS_Y) * side * sH)); // 0 = outer flank
        const flank = smooth(0.97, 0.55, Math.abs(Math.sin(psi)));
        // pleats down the flank, deepening toward the hem, and the hem itself sagging there (moved down in the
        // rest pose; skinned half to the hanging front and half to the lifted back, it drops into a curve
        // instead of running straight from the knee to the heel)
        const w = k * own * flank;
        h = 0.022 * w * smooth(-0.03, 0.2, t) * Math.cos(psi * 5);
        // (the sag only where the cloth is shared between the two panels — skirtWeights' front / back blend —
        // a vertex of the hanging front alone would drop below the hem)
        const wF = smooth(-0.5, 0.5, Math.sin(psi));
        const mix = 4 * wF * (1 - wF);
        sag = 0.05 * k * own * mix * mix * smooth(0.08, 0.32, t);
      } else if (limb === "shoulder") {
        // arm raised: the cloth on top of the shoulder rides up into ridges across it
        const along = D.armAlong(side, x, y) - 0.035;
        if (cinematic && y > 0.86 && y < 1.36 && Math.abs(x) < 0.2) [h, sag] = shoulderDrape(side, x, y, z);
        if (Math.abs(along) > 0.1 && !sag) continue;
        const up = side * D.armPerp(side, x, y);
        const r = Math.hypot(D.armPerp(side, x, y), z);
        const w = smooth(0.095, 0.03, Math.abs(along)) * smooth(0.15, 0.75, up / Math.max(r, 1e-4)) * smooth(0.115, 0.085, r);
        h += cinematic ? 0.006 * w * gather(along + 0.32 * z, 0.032) : 0.0045 * w * Math.cos((Math.PI * 2 * along) / 0.036);
      } else if (limb === "hip") {
        // thigh forward: ridges across the fold of the hip, in front
        const along = D.legAlong(side, x, y) - 0.05;
        if (Math.abs(along) > 0.12) continue;
        const r = Math.hypot((x - side * HIP_X) * cH + (y - PELVIS_Y) * side * sH, z);
        const w = smooth(0.11, 0.03, Math.abs(along)) * smooth(-0.1, 0.6, z / Math.max(r, 1e-4)) * smooth(0.12, 0.09, r) * free;
        const line = along + 0.25 * side * (x - side * HIP_X);
        h = cinematic ? 0.007 * w * gather(line, 0.04) : 0.0065 * w * Math.cos((Math.PI * 2 * line) / 0.042);
      } else if (limb === "waist") {
        // bending forward: a few soft rolls across the belly
        const dy = y - 1.0;
        if (Math.abs(dy) > 0.11 || z <= 0 || Math.abs(x) > 0.16) continue;
        const w = smooth(0.1, 0.03, Math.abs(dy)) * smooth(0.35, 0.8, z / Math.max(Math.hypot(x, z), 1e-4)) * smooth(0.16, 0.11, Math.abs(x));
        if (cinematic) {
          const line = dy + 0.016 - 1.7 * x * x;
          h = 0.007 * w * (gather(line, 0.036) + 0.68 * gather(line - 0.059 + 0.18 * x, 0.03));
          sag = 0.006 * w;
        } else h = 0.006 * w * Math.cos((Math.PI * 2 * dy) / 0.045);
      } else if (limb === "arm") {
        const along = D.armAlong(side, x, y) - L1_ARM;
        if (Math.abs(along) > 0.09) continue;
        const r = Math.hypot(D.armPerp(side, x, y), z);
        const w = smooth(0.088, 0.02, Math.abs(along)) * smooth(-0.15, 0.65, z / Math.max(r, 1e-4)) * smooth(0.098, 0.078, r);
        h = cinematic ? 0.007 * w * gather(along + 0.35 * side * D.armPerp(side, x, y), 0.033)
          : 0.0065 * w * Math.cos((Math.PI * 2 * along) / 0.042);
      } else {
        const along = D.legAlong(side, x, y) - D.legLen;
        if (Math.abs(along) > 0.11) continue;
        const r = Math.hypot((x - side * HIP_X) * cH + (y - PELVIS_Y) * side * sH, z);
        const w = smooth(0.105, 0.03, Math.abs(along)) * smooth(-0.15, 0.65, -z / Math.max(r, 1e-4)) * smooth(0.092, 0.074, r) * free;
        h = cinematic ? 0.006 * w * gather(along - 0.25 * (side * x - HIP_X), 0.04)
          : 0.0045 * w * Math.cos((Math.PI * 2 * along) / 0.055);
      }
      if (Math.abs(h) < 2e-5 && Math.abs(sag) < 2e-5) continue;
      hit = true;
      for (let c = 0; c < 3; c++) {
        // (the skirt's pleats push sideways only: on the underside of its rolled hem the normal points down)
        const offset = N[p * 3 + c] * h;
        d[p * 3 + c] = c === 1 ? (limb === "kick" ? -sag : offset - sag) : offset;
        moved[p * 3 + c] += d[p * 3 + c];
      }
    }
    const dn = new Float32Array(count * 3);
    if (hit) {
      any = true;
      const after = areaNormals(moved, index, count);
      for (let k = 0; k < dn.length; k++) dn[k] = after[k] - base[k];
    }
    dPos.push(new THREE.BufferAttribute(d, 3));
    dNor.push(new THREE.BufferAttribute(dn, 3));
  }
  if (!any) return g;
  g.morphAttributes.position = dPos;
  g.morphAttributes.normal = dNor;
  g.morphTargetsRelative = true;
  return g;
}

/** where each top ends (rig height of its hem), for one variant */
export function garmentHems(V) {
  const ankleY = PELVIS_Y - 2 * LEG * V.legK * Math.cos(APOSE.hipZ);
  return { hoodie: 0.84, coat: 0.62, tee: 0.855, jacket: 0.79, robe: ankleY + 0.13, dress: ankleY + 0.29, suit: 0.79, shirtlong: 0.855, coverall: 0.855 };
}

/**
 * kind: body | hoodie | tee | shirtlong | coat | jacket | suit | robe | dress | coverall | vest | trousers. ragged = the dead's
 * torn version (uneven hem and cuffs, one sleeve gone, stains as vertex colours).
 * jacket = the coat cut at the hip, robe = the coat down to the ankles (always one tube around both legs),
 * shirtlong = the tee with sleeves to the wrist, coverall = long-sleeved top and trouser legs as ONE surface,
 * dress = short sleeves, no collar, a skirt to mid-calf (one tube around both legs like the robe),
 * suit = the jacket without the stand collar (Blender models its lapels and the shirt front).
 */
export function skinGeometry(vk, V, kind, ragged = false, cover = null, opts = null) {
  // opts.hood === false: the hoodie without its hood lump and collar ring (the sculpted hood.glb replaces them)
  // opts.h: grid step (default 12.5 mm) — the Blender base export asks for a finer mesh
  // opts.sculpt: the base of a garment that Blender sculpts (tee, coat, trousers — never drawn as it is): every
  // opening is hollowed behind a thin rim (sleeve mouths, hem, trouser cuffs), the coat's skirt wraps both
  // thighs and the coat gets a stand collar. Too fine for the run-time grid, so only the fine export asks for it.
  const bareHood = !!(opts && opts.hood === false);
  const sculpt = !!(opts && opts.sculpt);
  const cinematic = opts?.cinematic === true && !sculpt && kind !== "body";
  // opts.under "robe" | "dress": trousers worn under that long skirt — only what shows below its hem is made
  const under = (opts && opts.under) || null;
  const H = (opts && opts.h) || 0.0125;
  const fitted = cinematic && ragged && Number.isInteger(opts.tear) && opts.tear >= 0 && opts.tear < 6;
  const tear = fitted ? opts.tear : 0;
  const key = `${vk}_${kind}_${ragged ? 1 : 0}_${fitted ? tear : "base"}_${cover ? `${cover.top || ""}+${cover.legs ? "legs" : ""}${cover.skirt ? "+skirt" : ""}` : ""}${bareHood ? "_nohood" : ""}${sculpt ? "_sculpt" : ""}${under ? `_under${under}` : ""}${H !== 0.0125 ? `_h${H}` : ""}${cinematic ? "_film" : ""}`;
  if (CACHE.has(key)) return CACHE.get(key);
  if (!DEFS.has(vk)) DEFS.set(vk, bodyDef(V));
  const D = DEFS.get(vk);
  const { trunk, neck, arm, leg, armAlong } = D;
  // a sleeve = the arm cut at a length along it (its own solid, so the cut never touches the trunk)
  // clean (not torn) edges are rounded, so a hem or cuff reads as a rolled edge instead of a chipped cut
  // (a sculpt base is cut almost square: its rim must stay thicker than a grid cell, Blender rolls the lip)
  const edge = (a, b) => (ragged ? Math.max(a, b) : smax(a, b, sculpt ? 0.005 : 0.014));
  const sleeve = (side, x, y, z, len, upperOnly) => edge(arm(side, x, y, z, upperOnly), armAlong(side, x, y) - len);
  const skirt = (x, y, z) => ell(x, y, z, 0.78, 0.112 * D.bx, 0.16, 0.064 * D.bz);
  const pelvis = (x, y, z) => ell(x, y, z, 0.885, 0.113 * D.bx, 0.1, 0.066 * D.bz);
  const HEM = garmentHems(V);
  const WAIST = 0.975;
  const cuffBase = (x) => D.ankleY + 0.085 + (ragged ? (x < 0 ? 0.16 : 0.05) : 0);
  // an opening of a sculpt base: g = the finished garment, inner = the same cloth before it was cut (negative
  // inside), back = negative from the opening's plane to the depth of the hollow. A rim WALL thick stays.
  const WALL = 0.01;
  const mouth = (g, inner, back) => smax(g, -Math.max(inner + WALL, back), 0.006);
  // stand collar of a sculpt base: a band that leans out around the neck, open in a V at the front
  const standCollar = (x, y, z) => {
    const rho = Math.hypot(x, z + 0.006);
    const u = Math.min(1, Math.max(0, ((rho - 0.066) * 0.022 + (y - 1.385) * 0.058) / (0.022 * 0.022 + 0.058 * 0.058)));
    const band = Math.hypot(rho - (0.066 + 0.022 * u), y - (1.385 + 0.058 * u)) - 0.0075;
    const vee = Math.max(Math.abs(x) - (0.008 + 0.5 * (y - 1.375)), -z);
    return smax(band, -vee, 0.012);
  };
  // a long skirt as one tube around both legs (a stadium section that follows the legs of the A-pose); it
  // narrows into the waist above the hip, so the garment flares from the waist and no shelf shows
  const tanHip = Math.tan(APOSE.hipZ);
  const skirtTube = (x, y, z) => {
    const up = smooth(0.86, 1.06, y);
    const hx = (HIP_X + (PELVIS_Y - y) * tanHip) * (1 - up);
    return Math.max(Math.hypot(Math.max(Math.abs(x) - hx, 0), z) - (V.leg[0] + 0.007 - 0.03 * up), y - 1.1);
  };
  // torn edges: saw teeth of uneven depth around the body / limb (0..1), only on the dead's clothes
  const teeth = (ang, n, seed) => {
    if (!ragged) return 0;
    seed += tear * 1.618;
    const u = (ang / (Math.PI * 2) + 0.5) * n + seed;
    const i = Math.floor(u);
    const depth = [1, 0.48, 0.66, 0.9, 0.38, 0.73][tear];
    return depth * (0.25 + 0.75 * hash(i * 3.7 + seed)) * (1 - Math.abs(2 * (u - i) - 1));
  };
  // the dead's hoodie: the left sleeve torn off below the elbow, the right one in rags above the wrist
  const tornSleeve = (side, x, y, z) => (side > 0 ? L1_ARM + 0.07 : L1_ARM + L2_ARM - 0.1) - (side > 0 ? 0.08 : 0.07) * teeth(Math.atan2(z, D.armPerp(side, x, y)), side > 0 ? 5 : 6, side > 0 ? 3.3 : 1.9);
  let sdf;
  let lo = [-0.74, -0.04, -0.2];
  let hi = [0.74, 1.56, 0.2];

  if (kind === "body") {
    // The body is NOT drawn where clothes cover it (owner 2026-12-08: a raised arm showed the body through
    // the armpit): everything more than 2 cm inside a garment's edge is cut away, so only the neck, bare
    // arms and ankles remain and nothing can poke through a fold.
    const IN = 0.03;
    const top = cover && cover.top;
    const hidTop = (x, y, z) => {
      if (!top) return 1;
      let t = trunk(x, y, z);
      if (top !== "hoodie") t = smin(t, skirt(x, y, z), 0.05);
      // cover.skirt: the legs gone as far as a free skirt reaches. No longer asked for — rig3.js draws the legs
      // inside a skirt again (the skirt has its own bones now, and a foot without its leg showed in the hem)
      if (cover.skirt) t = smin(t, skirtTube(x, y, z), 0.05);
      let sl;
      if (top === "tee" || top === "dress") {
        const r = Math.max(arm(-1, x, y, z, true), armAlong(-1, x, y) - (ragged ? 0.09 : 0.12));
        sl = ragged ? r : Math.min(r, Math.max(arm(1, x, y, z, true), armAlong(1, x, y) - 0.12));
      } else {
        // long sleeves: the whole arm is hidden (the hand's own wrist closes the cuff) — a forearm stump left
        // past the cuff showed as slivers at the wrist. (The dead's torn hoodie: hidden as far as the rags reach.)
        sl = ragged && top === "hoodie"
          ? Math.min(Math.max(arm(1, x, y, z), armAlong(1, x, y) - (L1_ARM + 0.07 - 0.08 - 0.03)), Math.max(arm(-1, x, y, z), armAlong(-1, x, y) - (L1_ARM + L2_ARM - 0.1 - 0.07 - 0.03)))
          : Math.min(arm(1, x, y, z), arm(-1, x, y, z));
      }
      return Math.max(smin(t, sl, 0.06), HEM[top] + IN - y) - 0.01;
    };
    const hidLegs = (x, y, z) => {
      if (!(cover && cover.legs)) return 1;
      const l = smin(leg(1, x, y, z), leg(-1, x, y, z), 0.035);
      return Math.max(smin(pelvis(x, y, z), l, 0.05), y - (WAIST - IN), cuffBase(x) + IN - y) - 0.01;
    };
    sdf = (x, y, z) => {
      const t = smin(trunk(x, y, z), neck(x, y, z), 0.04);
      const end = armAlong(x > 0 ? 1 : -1, x, y) - L1_ARM - L2_ARM;
      // Narrow the forearm gradually to the hand's base radius, then tuck
      // only the distal cap inside the palm, without moving the grip pivot.
      const taper = 0.008 * smooth(-0.095, 0, end) + 0.008 * smooth(0, 0.021, end);
      const a = Math.min(arm(1, x, y, z), arm(-1, x, y, z)) + taper;
      // The rounded shin ends inside the boot. Its full 43 mm radius would
      // poke through the 34 mm sole and the sides of the flexing upper.
      const inset = 0.023 * (1 - smooth(D.ankleY, D.ankleY + 0.08, y));
      const l = smin(leg(1, x, y, z), leg(-1, x, y, z), 0.03) + inset;
      const body = smin(smin(t, a, 0.055), l, 0.05);
      return Math.max(body, -hidTop(x, y, z), -hidLegs(x, y, z));
    };
  } else if (kind === "hoodie" || kind === "coat" || kind === "jacket" || kind === "suit" || kind === "robe" || kind === "dress") {
    const off = 0.02;
    const hem = HEM[kind];
    const cuff = L1_ARM + L2_ARM - 0.02;
    const coatLike = kind !== "hoodie";
    // the robe is always one tube around both legs; coat and jacket only as sculpt bases (at run time their
    // field-made fallback keeps the old tongue between the legs)
    const wrap = kind === "robe" || kind === "dress" || (sculpt && coatLike) || fitted;
    const short = kind === "dress"; // short sleeves, no collar
    const tanH = Math.tan(APOSE.hipZ);
    sdf = (x, y, z) => {
      let t = trunk(x, y, z);
      if (coatLike) t = smin(t, ell(x, y, z, 0.74, 0.118 * D.bx, 0.2, 0.074 * D.bz), 0.06);
      if (wrap) {
        // the skirt as one tube around both thighs (a stadium section that follows the legs of the A-pose), so
        // the legs come out of its hem instead of out of its sides
        // (it narrows into the waist above the hip, so the coat flares from the waist and no shelf shows)
        const up = smooth(0.86, 1.06, y);
        const hx = (HIP_X + (PELVIS_Y - y) * tanH) * (1 - up);
        t = smin(t, Math.max(Math.hypot(Math.max(Math.abs(x) - hx, 0), z) - (V.leg[0] + 0.007 - 0.03 * up), y - 1.1), 0.07);
      }
      if (kind === "hoodie") t = smin(t, ell(x, y, z, 0.8, 0.118 * D.bx, 0.14, 0.07 * D.bz), 0.05);
      // the hoodie sleeve gathers into a cuff over its last centimetres, so the hand does not hang out of a wide tube
      const gather = kind === "hoodie" && !ragged ? 0.012 * smooth(cuff - 0.085, cuff - 0.03, armAlong(x > 0 ? 1 : -1, x, y)) : 0;
      const arms = short
        ? Math.min(sleeve(1, x, y, z, 0.15, true), sleeve(-1, x, y, z, 0.15, true))
        : ragged && kind === "hoodie"
          ? Math.min(sleeve(1, x, y, z, tornSleeve(1, x, y, z)), sleeve(-1, x, y, z, tornSleeve(-1, x, y, z)))
          : Math.min(sleeve(1, x, y, z, cuff), sleeve(-1, x, y, z, cuff));
      let s = smin(t, arms, 0.06) - (off - gather);
      if (kind === "hoodie" && !bareHood) {
        // the hood lies on the upper back, its rim rings the neck — part of the same surface
        s = smin(s, ell(x, y, z, 1.375, 0.12, 0.062, 0.075, -0.085), 0.045);
        const q = Math.hypot(Math.hypot(x, z - 0.004) - 0.07, y - 1.418);
        s = smin(s, q - 0.03, 0.025);
      }
      const cut = edge(s, hem - 0.1 * teeth(Math.atan2(x, z), 11, 4.1) - y);
      if (!sculpt || !coatLike) return cut;
      let g = mouth(cut, s, y - (hem + 0.03));
      for (const side of [1, -1]) {
        g = short ? mouth(g, arm(side, x, y, z, true) - off, 0.15 + off - 0.022 - armAlong(side, x, y)) : mouth(g, arm(side, x, y, z) - off, cuff + off - 0.02 - armAlong(side, x, y));
      }
      return short || kind === "suit" ? g : smin(g, standCollar(x, y, z), 0.018);
    };
    lo = [-0.74, hem - 0.14, -0.22];
  } else if (kind === "tee" || kind === "shirtlong") {
    const off = 0.02;
    // Long sleeves retain the wrist seal. Only the hem is torn.
    const long = kind === "shirtlong";
    const cuff = L1_ARM + L2_ARM - 0.02;
    sdf = (x, y, z) => {
      // the dead: left sleeve torn off at the shoulder, right sleeve and hem uneven
      const sl = long ? sleeve(1, x, y, z, cuff, false) : sleeve(1, x, y, z, ragged ? 0.02 + 0.05 * teeth(Math.atan2(z, D.armPerp(1, x, y)), 5, 0.7) : 0.15, true);
      const sr = long ? sleeve(-1, x, y, z, cuff, false) : sleeve(-1, x, y, z, ragged ? 0.12 + 0.07 * teeth(Math.atan2(z, D.armPerp(-1, x, y)), 6, 2.2) : 0.15, true);
      // below the hips the shirt hangs as a tube (without it the hem would wrap under the body like a leotard)
      const t = smin(trunk(x, y, z), skirt(x, y, z), 0.05);
      const draped = fitted ? smin(t, skirtTube(x, y, z), 0.055) : t;
      const s = smin(draped, Math.min(sl, sr), 0.06) - off;
      const g = edge(s, HEM.tee - 0.12 * teeth(Math.atan2(x, z), 9, 1.3) - y);
      if (!sculpt) return g;
      let m = mouth(g, s, y - (HEM.tee + 0.024));
      for (const side of [1, -1]) {
        m = long ? mouth(m, arm(side, x, y, z) - off, cuff + off - 0.02 - armAlong(side, x, y)) : mouth(m, arm(side, x, y, z, true) - off, 0.15 + off - 0.022 - armAlong(side, x, y));
      }
      return m;
    };
    lo = [long ? -0.74 : -0.42, 0.62, -0.22];
    hi = [long ? 0.74 : 0.42, 1.56, 0.2];
  } else if (kind === "coverall") {
    // one piece from the collar to the ankles: the long-sleeved top and the trouser legs as ONE surface, no hem
    // between them (the dead never wear it: rig3.js gives them the torn tee + trousers)
    const off = 0.02;
    const cuff = L1_ARM + L2_ARM - 0.02;
    sdf = (x, y, z) => {
      const top = smin(trunk(x, y, z), Math.min(sleeve(1, x, y, z, cuff), sleeve(-1, x, y, z, cuff)), 0.06) - off;
      const l = smin(leg(1, x, y, z), leg(-1, x, y, z), 0.035);
      const s = smin(top, smin(pelvis(x, y, z), l, 0.05) - 0.016, 0.05);
      const cuffY = cuffBase(x);
      const g = edge(s, cuffY - y);
      if (!sculpt) return g;
      let m = mouth(g, s, y - (cuffY + 0.016));
      for (const side of [1, -1]) m = mouth(m, arm(side, x, y, z) - off, cuff + off - 0.02 - armAlong(side, x, y));
      return smin(m, standCollar(x, y, z), 0.018);
    };
    lo = [-0.74, -0.04, -0.22];
  } else if (kind === "vest") {
    sdf = (x, y, z) => {
      const s = trunk(x, y, z) - 0.034;
      const holes = -(Math.min(arm(1, x, y, z), arm(-1, x, y, z)) - 0.04);
      // the dead: its lower edge torn into teeth
      return Math.max(s, 0.96 + 0.07 * teeth(Math.atan2(x, z), 8, 2.7) - y, y - 1.4, holes);
    };
    lo = [-0.3, 0.9, -0.22];
    hi = [0.3, 1.46, 0.22];
  } else if (kind === "trousers") {
    const off = 0.013;
    sdf = (x, y, z) => {
      const l = smin(leg(1, x, y, z), leg(-1, x, y, z), 0.035);
      const s = smin(pelvis(x, y, z), l, 0.05) - off;
      const cuffY = cuffBase(x) - 0.08 * teeth(Math.atan2(z, x - Math.sign(x) * HIP_X), 6, 5.5);
      // the waist runs well up under the shirt / hoodie hem, so no gap opens at the hip when a leg swings
      const g = edge(edge(s, y - (under ? HEM[under] + 0.045 : WAIST)), cuffY - y);
      return sculpt ? mouth(g, s, y - (cuffY + 0.016)) : g;
    };
    lo = [-0.3, -0.04, -0.2];
    hi = [0.3, 1.02, 0.2];
  } else {
    throw new Error(`skinGeometry: unknown kind "${kind}"`);
  }

  const geo = surfaceNets(sdf, lo, hi, H, D.weights, ragged && kind !== "body" ? stainFn : null);
  if (cinematic || (kind !== "body" && kind !== "vest" && !sculpt)) addBendFolds(geo, D, null, cinematic);
  CACHE.set(key, geo);
  return geo;
}

/**
 * Skin a garment that was sculpted in Blender on top of a one-piece skin (hoodie.glb): the same weight
 * function as the body and the field-made garments, read at every vertex — so it moves with them exactly.
 * Attribute `_rigid` (0..1, optional): that share of a vertex follows the upper chest only (the hood and its
 * collar lie on the back as one piece instead of twisting with the neck).
 * Attribute `_skirt` (0..1, optional): that share of a vertex is skinned as a long skirt (bodyDef skirtWeights).
 */
const SKINNED_ASSETS = new Map();
const BEND_GARMENTS = new Set(["hoodie", "tee", "shirtlong", "coat", "jacket", "suit", "robe", "dress", "coverall", "trousers"]);
export function skinAssetGeometry(vk, V, name, source, cinematic = false) {
  const key = `${vk}_${name}${cinematic && BEND_GARMENTS.has(name) ? "_film" : ""}`;
  if (SKINNED_ASSETS.has(key)) return SKINNED_ASSETS.get(key);
  if (!DEFS.has(vk)) DEFS.set(vk, bodyDef(V));
  const D = DEFS.get(vk);
  const g = source.clone();
  const pos = g.attributes.position;
  const rigid = g.attributes._rigid || null;
  const skirt = g.attributes._skirt || null;
  const si = new Uint16Array(pos.count * 4);
  const sw = new Float32Array(pos.count * 4);
  const NB = Object.keys(B).length;
  const dense = new Float32Array(pos.count * NB);
  for (let p = 0; p < pos.count; p++) {
    const r = rigid ? Math.min(1, Math.max(0, rigid.getX(p))) : 0;
    let inf = D.weights(pos.getX(p), pos.getY(p), pos.getZ(p));
    const k = skirt ? Math.min(1, Math.max(0, skirt.getX(p))) : 0;
    if (k > 0) {
      const sum = new Map(inf.map((e) => [e[0], e[1] * (1 - k)]));
      for (const [bone, w] of D.skirtWeights(pos.getX(p), pos.getY(p), pos.getZ(p))) sum.set(bone, (sum.get(bone) || 0) + w * k);
      inf = [...sum];
    }
    if (r > 0) inf = inf.map((e) => [e[0], e[1] * (1 - r) + (e[0] === B.chest ? r : 0)]);
    for (const [bone, w] of inf) dense[p * NB + bone] += w;
  }
  // a strap is a narrow band that crosses the shoulder, where the weights under it change within a few
  // centimetres — read vertex by vertex it kinked there when the arm came forward. Its weights are evened out
  // along the band (each vertex toward the mean of its neighbours, a few rounds), so it bends as one strip.
  if (/_strap$/.test(name) && g.index) {
    const nb = Array.from({ length: pos.count }, () => new Set());
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      for (const [u, v] of [[ix[i], ix[i + 1]], [ix[i + 1], ix[i + 2]], [ix[i + 2], ix[i]]]) {
        nb[u].add(v);
        nb[v].add(u);
      }
    }
    const next = new Float32Array(dense.length);
    for (let round = 0; round < 14; round++) {
      for (let p = 0; p < pos.count; p++) {
        const n = nb[p].size;
        for (let c = 0; c < NB; c++) {
          let m = 0;
          for (const o of nb[p]) m += dense[o * NB + c];
          next[p * NB + c] = n ? 0.4 * dense[p * NB + c] + (0.6 * m) / n : dense[p * NB + c];
        }
      }
      dense.set(next);
    }
  }
  for (let p = 0; p < pos.count; p++) {
    const inf = [];
    for (let c = 0; c < NB; c++) if (dense[p * NB + c] > 1e-4) inf.push([c, dense[p * NB + c]]);
    inf.sort((x, y) => y[1] - x[1]);
    inf.length = Math.min(inf.length, 4);
    const sum = inf.reduce((t, e) => t + e[1], 0) || 1;
    for (let q = 0; q < inf.length; q++) {
      si[p * 4 + q] = inf[q][0];
      sw[p * 4 + q] = inf[q][1] / sum;
    }
  }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  if (BEND_GARMENTS.has(name)) addBendFolds(g, D, skirt, cinematic);
  if (rigid) g.deleteAttribute("_rigid");
  if (skirt) g.deleteAttribute("_skirt");
  SKINNED_ASSETS.set(key, g);
  return g;
}
