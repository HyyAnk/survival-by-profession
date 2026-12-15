import * as THREE from "../vendor/three.module.js";
import { mergeGeometries } from "../vendor/addons/utils/BufferGeometryUtils.js";
import { createGear } from "./rig.js";
import { APOSE, skinGeometry, skinAssetGeometry, garmentHems } from "./skinmesh.js";
import { rigAsset, rigAssetMeshes, HAND_SHAPE_ASSETS, CLAW_SHAPE_ASSETS } from "./assets.js";
import { buildHair3, buildVeil3, filmHairCap } from "./hair3.js";
import { characterBuild, fitBuild } from "./character-build.js";
import { fittedShoe } from "./shoe-skin.js";
import { SHOE } from "./foot-contact.js";
import { cuffRotation, shoulderGirdle } from "./arm-joints.js";
import { humanHands } from "./human-hand.js";
import { fingerSkin } from "./finger-pose.js";
import { clothingTrack } from "./wardrobe-state.js";
import { HEADWEAR } from "./wardrobe-accessories.js";
import { chefHatGeometry } from "./chef-hat.js";
import { tailor } from "./wardrobe-trim.js";
import { outfitLook } from "./wardrobe.js";
import { drawZombieMouth, mouthIndex } from "./zombie-mouth.js";
import { ZOMBIE_SKINS } from "./zombie-looks.js";
import { createPortrait } from "./portrait-detail.js";
import { filmExpression } from "./character-expression.js";
import { createContactShadow } from "./contact-shadow.js";
import { cinematicMaterial, classicMaterial } from "./character-material.js";

/**
 * Rig v3 — THE H3 figure (variant D, owner 2026-12-10: the old rig v2 figure and the look-test variants A / B / C were
 * removed; a cast's `rig` is ignored, every figure is D).
 *
 * Same skeleton, joint names and returned fields as rig.js, so anim.js / solveArmIK /
 * colliders / director run unchanged. What is new:
 *   - limbs, spine and garments are SKINNED lofts (one continuous tube per limb, smooth
 *     elbows / knees, garments follow the spine and the hips) — no rigid segments
 *   - the face slides over the head toward the camera, so it reads from 3/4 views
 *   - hair / helmets are shaped caps with a real hairline, not sphere halves
 *   - the dead get their own build: neck thrust forward, tilted head, dropped shoulder,
 *     three-prong claw hands, torn garment, blank white eyes (anchor W01_creature)
 */

// Skeleton (identical to rig.js)
const PELVIS_Y = 0.88;
const L1_SPINE = 0.26;
const CHEST_H = 0.28;
const HEAD_UP = 0.22;
const SH_X = 0.15;
const SH_Y = 0.22;
const HIP_X = 0.095;
const L1_ARM = 0.28;
const L2_ARM = 0.26;
const LEG = 0.44;
const SOLE = -0.034;

// Bind-pose heights in root space
const Y_CHEST = PELVIS_Y + L1_SPINE;
const Y_SHOULDER = Y_CHEST + SH_Y;
const Y_NECK = Y_CHEST + CHEST_H;
const Y_HEAD = Y_NECK + HEAD_UP;
const Y_ELBOW = Y_SHOULDER - L1_ARM;
const Y_WRIST = Y_ELBOW - L2_ARM;

const B = { pelvis: 0, lowSpine: 1, chest: 2, neck: 3, shL: 4, elL: 5, shR: 6, elR: 7, hipL: 8, kneeL: 9, hipR: 10, kneeR: 11 };

export const RIG3_VARIANTS = {
  // D — "stylized 3D, just enough" (owner reference 2026-12-08): the stick figure with volume, soft lit
  // surfaces + rim light instead of flat ink + hull outline, light fists, a drawn face with brows and
  // mouth shapes, the dead with glowing eyes, a cracked stained head and fingered claws
  d: {
    label: "D",
    headR: 0.215, hull: 0, legK: 0.9,
    arm: [0.047, 0.042, 0.037], leg: [0.058, 0.05, 0.043], spine: 0.05,
    body: true, bulkX: 1.1, bulkZ: 1.22,
    ink: 0x1a1c20, zInk: 0x3f4247, zSkin: 0x8a9c7c, skin: 0xdcdad5, lit: true, shade: "soft", face: "rich", stains: true, sdf: true,
    hand: 0.058, handKind: "fist", shoe: [0.056, 0.05, 0.108],
  },
};

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const GEO = new Map();
const MAT = new Map();
const FACES = new Map();
const cached = (map, key, make) => {
  if (!map.has(key)) map.set(key, make());
  return map.get(key);
};

// ---------------------------------------------------------------------------
// Geometry builder: grids of points, optional skin weights
// ---------------------------------------------------------------------------
function builder(skinned, colorFn = null) {
  const pos = [];
  const si = [];
  const sw = [];
  const col = [];
  const idx = [];
  const api = {
    grid(rows, weightFn) {
      const base = pos.length / 3;
      const n = rows[0].length;
      for (const row of rows) {
        for (const p of row) {
          pos.push(p[0], p[1], p[2]);
          if (colorFn) col.push(...colorFn(p[0], p[1], p[2]));
          if (skinned) {
            const inf = weightFn(p[0], p[1], p[2])
              .filter((e) => e[1] > 1e-4)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4);
            const sum = inf.reduce((s, e) => s + e[1], 0) || 1;
            for (let k = 0; k < 4; k++) {
              si.push(inf[k] ? inf[k][0] : 0);
              sw.push(inf[k] ? inf[k][1] / sum : 0);
            }
          }
        }
      }
      for (let r = 0; r < rows.length - 1; r++) {
        for (let s = 0; s < n; s++) {
          const a = base + r * n + s;
          const b = base + r * n + ((s + 1) % n);
          idx.push(a, a + n, b, b, a + n, b + n);
        }
      }
      return api;
    },
    // rings: [{ y, rx, rz, cx, cz }] top → bottom; closed with a pinched ring at both ends
    loft(rings, segs, weightFn, jag = null) {
      const row = (R, dy) =>
        Array.from({ length: segs }, (_, s) => {
          const a = (s / segs) * Math.PI * 2;
          return [(R.cx || 0) + R.rx * Math.sin(a), R.y + (dy ? dy(s) : 0), (R.cz || 0) + R.rz * Math.cos(a)];
        });
      const first = rings[0];
      const last = rings[rings.length - 1];
      const rows = [row({ ...first, rx: 0.0004, rz: 0.0004 })];
      rings.forEach((R, i) => rows.push(row(R, jag && i === rings.length - 1 ? jag : null)));
      if (!jag) rows.push(row({ ...last, rx: 0.0004, rz: 0.0004 }));
      return api.grid(rows, weightFn);
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      if (skinned) {
        g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
        g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
      }
      if (colorFn) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
  return api;
}

// knots [[y, rx, rz], …] top → bottom → dense rings through a smooth curve
function profile(knots, sx = 1, sz = 1, step = 0.016) {
  const pts = knots.map((k) => new THREE.Vector3(k[1] * sx, k[0], k[2] * sz));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const n = Math.max(6, Math.round(Math.abs(knots[0][0] - knots[knots.length - 1][0]) / step));
  return curve.getPoints(n).map((p) => ({ y: p.y, rx: Math.max(0.002, p.x), rz: Math.max(0.002, p.z) }));
}

function limbRings(cx, yTop, yJoint, yEnd, r0, r1, r2, step = 0.013) {
  const rings = [];
  for (const a of [70, 45, 20]) {
    rings.push({ y: yTop + r0 * Math.sin(a * DEG), rx: r0 * Math.cos(a * DEG), rz: r0 * Math.cos(a * DEG), cx });
  }
  const n = Math.ceil((yTop - yEnd) / step);
  for (let i = 0; i <= n; i++) {
    const y = lerp(yTop, yEnd, i / n);
    const r = y >= yJoint ? lerp(r1, r0, (y - yJoint) / (yTop - yJoint)) : lerp(r2, r1, (y - yEnd) / (yJoint - yEnd));
    rings.push({ y, rx: r, rz: r, cx });
  }
  for (const a of [20, 45, 70]) {
    rings.push({ y: yEnd - r2 * Math.sin(a * DEG), rx: r2 * Math.cos(a * DEG), rz: r2 * Math.cos(a * DEG), cx });
  }
  return rings;
}

const wLimb = (iU, iL, yJ, b) => (x, y) => {
  const w = smooth(yJ + b, yJ - b, y);
  return [[iU, 1 - w], [iL, w]];
};
const wSpine = (x, y) => {
  const wLow = smooth(PELVIS_Y - 0.04, PELVIS_Y + 0.05, y);
  const wUp = smooth(Y_CHEST - 0.09, Y_CHEST + 0.08, y);
  const wNeck = smooth(Y_NECK - 0.05, Y_NECK + 0.05, y);
  return [[B.pelvis, 1 - wLow], [B.lowSpine, wLow * (1 - wUp)], [B.chest, wUp * (1 - wNeck)], [B.neck, wNeck]];
};
// torso + hem: below the hips the cloth follows the thighs (so a stride does not poke through)
const wTorso = (x, y) => {
  const inf = wSpine(x, y);
  if (y >= PELVIS_Y - 0.02) return inf;
  const k = smooth(PELVIS_Y - 0.02, PELVIS_Y - 0.3, y) * 0.72;
  const wl = smooth(-0.05, 0.05, x);
  return [...inf.map((e) => [e[0], e[1] * (1 - k)]), [B.hipL, k * wl], [B.hipR, k * (1 - wl)]];
};

// Garment profiles, [y, half-width, half-depth], top → bottom
const TEE = [
  [1.452, 0.046, 0.046], [1.42, 0.08, 0.056], [1.386, 0.15, 0.06], [1.345, 0.166, 0.066],
  [1.28, 0.15, 0.074], [1.16, 0.116, 0.072], [1.02, 0.102, 0.068], [0.9, 0.104, 0.07], [0.8, 0.11, 0.074],
];
const COAT = [
  [1.462, 0.052, 0.052], [1.425, 0.088, 0.064], [1.386, 0.158, 0.07], [1.345, 0.176, 0.078],
  [1.28, 0.16, 0.086], [1.15, 0.128, 0.084], [1.0, 0.118, 0.082], [0.86, 0.124, 0.088], [0.7, 0.134, 0.096], [0.6, 0.14, 0.1],
];
const VEST = [
  [1.418, 0.07, 0.07], [1.38, 0.118, 0.088], [1.3, 0.134, 0.098], [1.15, 0.124, 0.094], [1.02, 0.114, 0.088], [0.96, 0.108, 0.082],
];
const BODY = [
  [1.448, 0.04, 0.04], [1.415, 0.07, 0.05], [1.38, 0.136, 0.055], [1.34, 0.15, 0.06], [1.27, 0.136, 0.066],
  [1.15, 0.1, 0.062], [1.03, 0.088, 0.058], [0.93, 0.098, 0.06], [0.86, 0.11, 0.064], [0.8, 0.094, 0.056], [0.77, 0.05, 0.036],
];

function inkGeometry(vk, V) {
  return cached(GEO, `ink_${vk}`, () => {
    const b = builder(true);
    const headBottom = Y_HEAD - V.headR * 0.8;
    if (V.body) {
      b.loft(profile(BODY, V.bulkX, V.bulkZ), 20, wTorso);
      b.loft(limbRings(0, headBottom, Y_NECK, Y_SHOULDER, V.spine, V.spine, V.spine), 10, wSpine);
    } else {
      b.loft(limbRings(0, headBottom, Y_CHEST, PELVIS_Y, V.spine, V.spine, V.spine), 10, wSpine);
    }
    b.loft(limbRings(SH_X, Y_SHOULDER, Y_ELBOW, Y_WRIST, ...V.arm), 10, wLimb(B.shL, B.elL, Y_ELBOW, 0.05));
    b.loft(limbRings(-SH_X, Y_SHOULDER, Y_ELBOW, Y_WRIST, ...V.arm), 10, wLimb(B.shR, B.elR, Y_ELBOW, 0.05));
    const yK = PELVIS_Y - LEG * V.legK;
    const yA = PELVIS_Y - 2 * LEG * V.legK + 0.004;
    b.loft(limbRings(HIP_X, PELVIS_Y, yK, yA, ...V.leg), 10, wLimb(B.hipL, B.kneeL, yK, 0.06));
    b.loft(limbRings(-HIP_X, PELVIS_Y, yK, yA, ...V.leg), 10, wLimb(B.hipR, B.kneeR, yK, 0.06));
    return b.build();
  });
}

function sleeveRings(cx, r, yCuff, flare) {
  const rings = [];
  for (const a of [70, 45, 20]) {
    rings.push({ y: Y_SHOULDER + r * Math.sin(a * DEG), rx: r * Math.cos(a * DEG), rz: r * Math.cos(a * DEG), cx });
  }
  const n = Math.ceil((Y_SHOULDER - yCuff) / 0.014);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    rings.push({ y: lerp(Y_SHOULDER, yCuff, t), rx: r + flare * t, rz: r + flare * t, cx });
  }
  return rings;
}

const HOODIE = [
  [1.47, 0.058, 0.058], [1.43, 0.092, 0.068], [1.388, 0.16, 0.072], [1.345, 0.176, 0.08],
  [1.28, 0.158, 0.088], [1.15, 0.126, 0.084], [1.0, 0.116, 0.08], [0.9, 0.122, 0.084], [0.865, 0.124, 0.085], [0.85, 0.116, 0.08],
];
const BRIEFS = [[0.96, 0.1, 0.066], [0.9, 0.114, 0.07], [0.84, 0.118, 0.07], [0.79, 0.1, 0.06], [0.765, 0.05, 0.036]];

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
// dirt on the dead's clothes: soft brown blotches as vertex colours (dust, never blood)
const stainFn = (x, y, z) => {
  const k = smooth(0.5, 0.74, noise3(x * 10 + 3, y * 10, z * 10 + 7)) * 0.7;
  return [lerp(1, 0.56, k), lerp(1, 0.47, k), lerp(1, 0.4, k)];
};

/** kind: tee | coat | vest | trousers | hoodie | briefs; ragged = the dead's torn version */
function garmentGeometry(vk, V, kind, ragged) {
  return cached(GEO, `gar_${vk}_${kind}_${ragged ? 1 : 0}`, () => {
    const b = builder(true, V.stains && ragged ? stainFn : null);
    const hemJag = ragged ? (s) => (s % 2 ? -0.03 - 0.075 * hash(s * 3.7 + kind.length) : 0.012 * hash(s * 1.3)) : null;
    const cuffJag = ragged ? (s) => (s % 2 ? -0.02 - 0.04 * hash(s * 5.3 + 2) : 0) : null;
    const rS = V.arm[0] + 0.014;
    if (kind === "tee") {
      b.loft(profile(TEE, V.bulkX, V.bulkZ), 22, wTorso, hemJag);
      const w = (side) => wLimb(side > 0 ? B.shL : B.shR, side > 0 ? B.elL : B.elR, Y_ELBOW, 0.05);
      if (!ragged) b.loft(sleeveRings(SH_X, rS, Y_SHOULDER - 0.135, 0.006), 10, w(1));
      b.loft(sleeveRings(-SH_X, rS, Y_SHOULDER - 0.135, 0.006), 10, w(-1), cuffJag);
    } else if (kind === "coat") {
      b.loft(profile(COAT, V.bulkX, V.bulkZ), 22, wTorso, hemJag);
      const rC = V.arm[0] + 0.02;
      b.loft(sleeveRings(SH_X, rC, ragged ? Y_ELBOW + 0.06 : Y_WRIST + 0.035, -0.006), 10, wLimb(B.shL, B.elL, Y_ELBOW, 0.05), cuffJag);
      b.loft(sleeveRings(-SH_X, rC, Y_WRIST + 0.035, -0.006), 10, wLimb(B.shR, B.elR, Y_ELBOW, 0.05));
    } else if (kind === "hoodie") {
      b.loft(profile(HOODIE, V.bulkX, V.bulkZ), 22, wTorso);
      const rC = V.arm[0] + 0.018;
      b.loft(sleeveRings(SH_X, rC, Y_WRIST + 0.02, -0.004), 10, wLimb(B.shL, B.elL, Y_ELBOW, 0.05));
      b.loft(sleeveRings(-SH_X, rC, Y_WRIST + 0.02, -0.004), 10, wLimb(B.shR, B.elR, Y_ELBOW, 0.05));
    } else if (kind === "briefs") {
      b.loft(profile(BRIEFS, V.bulkX, V.bulkZ), 20, wTorso);
    } else if (kind === "vest") {
      b.loft(profile(VEST, V.bulkX, V.bulkZ), 22, wSpine);
    } else if (kind === "trousers") {
      const r = [V.leg[0] + 0.014, V.leg[1] + 0.012, V.leg[2] + 0.012];
      const yK = PELVIS_Y - LEG * V.legK;
      const yA = PELVIS_Y - 2 * LEG * V.legK + 0.085;
      b.loft(limbRings(HIP_X, PELVIS_Y + 0.02, yK, yA, ...r), 10, wLimb(B.hipL, B.kneeL, yK, 0.06));
      b.loft(limbRings(-HIP_X, PELVIS_Y + 0.02, yK, yA, ...r), 10, wLimb(B.hipR, B.kneeR, yK, 0.06), cuffJag);
    }
    return b.build();
  });
}

// ---------------------------------------------------------------------------
// Face: drawn big, on a patch that slides over the head toward the camera
// ---------------------------------------------------------------------------
const FACE_HALF = 0.31 * Math.PI;

const _camLocal = new THREE.Vector3();
function makeFace(skull, headR, faceMat) {
  const geo = cached(GEO, `face_${headR}`, () =>
    new THREE.SphereGeometry(headR * 1.018, 24, 18, Math.PI / 2 - FACE_HALF, FACE_HALF * 2, Math.PI / 2 - FACE_HALF, FACE_HALF * 2)
  );
  const face = new THREE.Mesh(geo, faceMat);
  face.castShadow = false;
  face.renderOrder = 2;
  // slide the features toward the camera (half the angle, capped), back to centre once the camera is behind
  face.onBeforeRender = function (renderer, scene, camera) {
    _camLocal.setFromMatrixPosition(camera.matrixWorld);
    skull.worldToLocal(_camLocal);
    const len = _camLocal.length() || 1;
    const yaw = Math.atan2(_camLocal.x, _camLocal.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(_camLocal.y / len, -1, 1));
    const back = 1 - smooth(1.75, 2.6, Math.abs(yaw));
    this.rotation.set(
      -THREE.MathUtils.clamp(pitch * 0.45, -0.42, 0.42) * back,
      THREE.MathUtils.clamp(yaw * 0.5, -0.8, 0.8) * back,
      0,
      "YXZ"
    );
    this.updateMatrix();
    this.matrixWorld.multiplyMatrices(skull.matrixWorld, this.matrix);
  };
  skull.add(face);
  // Accessories on the same spherical patch must follow the camera correction
  // even when drawn before the transparent features.
  return face.onBeforeRender;
}

// ---------------------------------------------------------------------------
// Hair / headwear: caps with a shaped lower edge. phi 0 = front (+Z), ±π = back
// ---------------------------------------------------------------------------
function capGeometry(key, R, { r = 1.07, theta, bump = null, segs = 48, rings = 12 }) {
  return cached(GEO, `cap_${key}_${R}`, () => {
    const rows = [];
    for (let k = 0; k <= rings + 1; k++) {
      const row = [];
      for (let s = 0; s < segs; s++) {
        const phi = (s / segs) * Math.PI * 2;
        const pf = phi > Math.PI ? phi - Math.PI * 2 : phi;
        const tMax = theta(pf, s) * DEG;
        const th = tMax * Math.min(1, k / rings);
        // last row = the same edge pulled in to the scalp: gives the cap a visible thickness
        const rad = k > rings ? R * 0.99 : R * r * (1 + (bump ? bump(pf, th) : 0));
        row.push([rad * Math.sin(th) * Math.sin(phi), rad * Math.cos(th), rad * Math.sin(th) * Math.cos(phi)]);
      }
      rows.push(row);
    }
    return builder(false).grid(rows).build();
  });
}

const front = (pf) => Math.abs(pf) / Math.PI; // 0 front · 0.5 side · 1 back
const HAIR = {
  crop: { r: 1.07, theta: (pf) => 44 + 42 * smooth(0.12, 0.5, front(pf)) + 18 * smooth(0.5, 0.95, front(pf)) },
  swept_crop: {
    r: 1.075,
    theta: (pf) => 42 + 44 * smooth(0.12, 0.5, front(pf)) + 18 * smooth(0.5, 0.95, front(pf)) + 17 * Math.exp(-(((pf - 0.55) / 0.42) ** 2)),
    bump: (pf, th) => 0.085 * Math.exp(-(((pf - 0.25) / 0.75) ** 2)) * Math.exp(-(((th - 0.6) / 0.42) ** 2)),
  },
  curly_bun: {
    r: 1.09,
    theta: (pf) => 50 + 48 * smooth(0.1, 0.5, front(pf)) + 18 * smooth(0.5, 0.95, front(pf)) + 3.5 * Math.cos(10 * pf),
    bump: (pf, th) => 0.018 * Math.cos(9 * pf) * Math.sin(6 * th),
  },
  bob: { r: 1.1, theta: (pf) => 50 + 62 * smooth(0.1, 0.42, front(pf)) + 12 * smooth(0.5, 0.95, front(pf)) },
  // (ponytail, braid, long and the other hatless styles: hair3.js)
  // the living's untidy hair: a full mop with an uneven fringe and a few locks standing off it
  shaggy: {
    r: 1.1,
    theta: (pf, s) => 50 + 44 * smooth(0.12, 0.5, front(pf)) + 16 * smooth(0.5, 0.95, front(pf)) + 13 * (hash(Math.floor(s / 2) * 2.3 + 1.7) - 0.5),
    bump: (pf, th) => 0.045 * Math.cos(6 * pf + 0.7) * Math.sin(4 * th) + 0.025 * Math.cos(13 * pf) * Math.sin(8 * th),
  },
  messy_zombie: {
    r: 1.06,
    theta: (pf, s) => 46 + 30 * smooth(0.15, 0.55, front(pf)) + 12 * smooth(0.55, 1, front(pf)) + 15 * (hash(Math.floor(s / 2) * 1.9) - 0.5),
    bump: (pf, th) => 0.03 * Math.cos(7 * pf + 1.3) * Math.sin(5 * th),
  },
};
const HELMET = { r: 1.17, theta: (pf) => 60 + 40 * smooth(0.2, 0.42, front(pf)) + 8 * smooth(0.5, 1, front(pf)) };

function zombieTufts(R, mat) {
  const tuft = cached(GEO, `tuft_${R}`, () => new THREE.ConeGeometry(R * 0.17, R * 0.5, 6));
  return [[18, 0.3], [30, 2.2], [26, -1.4], [40, -2.7], [12, 3.6]].map(([th, phi], i) => {
    const t = new THREE.Mesh(tuft, mat);
    const d = new THREE.Vector3(Math.sin(th * DEG) * Math.sin(phi), Math.cos(th * DEG), Math.sin(th * DEG) * Math.cos(phi));
    t.position.copy(d).multiplyScalar(R * 1.16);
    d.x += (hash(i * 4.1) - 0.5) * 0.7;
    d.z += (hash(i * 7.7) - 0.5) * 0.7;
    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    t.castShadow = true;
    return t;
  });
}

// The five rigid tufts share the shell material. Batch them once, before crowd instancing.
function filmCap(name, R, mat) {
  return cached(GEO, `hair_${name}_${R}`, () => {
    const shell = capGeometry(`film_${name}`, R, filmHairCap(HAIR[name], name));
    if (name !== "messy_zombie") return shell;
    const locks = zombieTufts(R, mat).map(mesh => {
      mesh.updateMatrix();
      return mesh.geometry.clone().deleteAttribute("uv").applyMatrix4(mesh.matrix);
    });
    return mergeGeometries([shell, ...locks]);
  });
}

// `hangOn(pivot, follow, gravity, away)` (createFigure3) = a group under the skull for what HANGS from the head (the
// lengths of long hair, a tail, a plait, a veil's fall, the drape of a hijab): it stays with the upper chest by
// `follow` when the head nods or turns, and leans to the real "down" by `gravity`.
function addHeadwear(skull, cfg, R, toon, hangOn, cinematic) {
  if (cfg.hijab) {
    // hijab: the head covered but for the face, the cloth falling round the neck onto the shoulders and chest
    const mat = toon(cfg.hijab, { side: THREE.DoubleSide });
    const wrap = new THREE.Mesh(capGeometry("hijab", R, { r: 1.07, theta: (pf) => 50 + 104 * smooth(0.08, 0.34, front(pf)) }), mat);
    wrap.castShadow = true;
    const drape = new THREE.Mesh(cached(GEO, `hijabdrape_${R}`, () => new THREE.CylinderGeometry(R * 0.84, R * 0.76, R * 0.6, 28, 1, true)), mat);
    drape.castShadow = true;
    // (the drape lies on the shoulders: it stays with them when the head turns)
    const lie = hangOn(new THREE.Vector3(0, 0, 0), 0.85, 0);
    drape.position.y = -R * 0.98;
    lie.add(drape);
    skull.add(wrap);
    return;
  }
  if (cfg.veil) {
    // veil: one shell over the crown, falling to the shoulders at the sides and the shoulder blades behind, soft
    // folds toward the hem; what hangs bends with gravity (hair3.js)
    buildVeil3(skull, cfg.veil, R, toon, hangOn);
    return;
  }
  if (cfg.hat) {
    // hats with a brim (cast `hat: "#hex"`, `hatKind`): "straw" = a round crown and a wide brim (default),
    // "flat" = a flat cap with a short peak, "beret" = a soft disc worn to one side
    const mat = toon(cfg.hat, { side: THREE.DoubleSide });
    const kind = cfg.hatKind || "straw";
    if (kind === "beret") {
      const band = new THREE.Mesh(capGeometry("beretband", R, { r: 1.125, theta: (pf) => 50 + 12 * smooth(0.2, 0.6, front(pf)) }), mat);
      const disc = new THREE.Mesh(cached(GEO, `beret_${R}`, () => new THREE.SphereGeometry(R, 24, 14)), mat);
      disc.scale.set(1.12, 0.36, 1.12);
      disc.position.set(R * 0.16, R * 0.9, -R * 0.06);
      disc.rotation.z = -0.3;
      band.castShadow = true;
      disc.castShadow = true;
      skull.add(band, disc);
    } else if (kind === "flat") {
      const crown = new THREE.Mesh(capGeometry("flatcap", R, { r: 1.2, theta: (pf) => 56 + 20 * smooth(0.12, 0.5, front(pf)) + 14 * smooth(0.5, 1, front(pf)) }), mat);
      crown.scale.set(1.04, 0.9, 1.1);
      crown.position.z = R * 0.05;
      crown.castShadow = true;
      const peak = new THREE.Mesh(cached(GEO, `flatpeak_${R}`, () => new THREE.SphereGeometry(R * 0.8, 24, 8, 0, Math.PI, 0, 1.3)), mat);
      peak.scale.set(0.95, 0.16, 0.8);
      peak.position.set(0, R * 0.5, R * 0.72);
      peak.rotation.x = 0.34;
      peak.castShadow = true;
      skull.add(crown, peak);
    } else {
      const crown = new THREE.Mesh(capGeometry("strawcrown", R, { r: 1.135, theta: () => 62 }), mat);
      crown.castShadow = true;
      const brim = new THREE.Mesh(cached(GEO, `strawbrim_${R}`, () => new THREE.CylinderGeometry(R * 0.98, R * 1.72, R * 0.14, 40, 1, true)), mat);
      brim.position.y = R * 1.135 * Math.cos(62 * DEG) - R * 0.05;
      brim.castShadow = true;
      skull.add(crown, brim);
    }
    // (no return: the hair shows below a hat)
  }
  if (cfg.chefHat) {
    const crown = new THREE.Mesh(cached(GEO, `chefHat_${R}`, () => chefHatGeometry(R)), toon(cfg.chefHat));
    crown.castShadow = true;
    skull.add(crown);
    return;
  }
  if (cfg.beanie) {
    // beanie: pulled down over the ears and the nape; `bobble: "#hex"` = a bobble on top
    const mat = toon(cfg.beanie);
    const edge = (pf) => 58 + 30 * smooth(0.12, 0.45, front(pf)) + 10 * smooth(0.5, 0.95, front(pf));
    const hat = new THREE.Mesh(capGeometry("beanie", R, { r: 1.085, theta: edge }), mat);
    hat.scale.y = 1.05;
    hat.castShadow = true;
    skull.add(hat);
    // Paired paint marks follow the back of the cap, including its tilt and scale.
    if (cfg.capThumbprints) {
      const paint = toon(cfg.capThumbprints);
      for (const side of [-1, 1]) {
        const mark = new THREE.Mesh(cached(GEO, `thumbprint_${R}`, () =>
          new THREE.SphereGeometry(R * 0.16, 16, 10)), paint);
        const normal = new THREE.Vector3(side * 0.25, 0.34 + side * 0.035, -1).normalize();
        mark.position.copy(normal).multiplyScalar(R * 1.08);
        mark.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        mark.scale.set(0.86, 1.08, 0.19);
        hat.add(mark);
      }
    }
    if (cfg.bobble) {
      const ball = new THREE.Mesh(cached(GEO, `bobble_${R}`, () => new THREE.SphereGeometry(R * 0.2, 14, 10)), toon(cfg.bobble));
      ball.position.set(0, R * 1.26, 0);
      ball.castShadow = true;
      skull.add(ball);
    }
    return;
  }
  if (cfg.peakedCap) {
    // uniform cap: a close band, a flat crown wider than the band and tipped back a little, a short dark peak
    const mat = toon(cfg.peakedCap);
    const band = new THREE.Mesh(capGeometry("pcapband", R, { r: 1.075, theta: (pf) => 58 + 16 * smooth(0.12, 0.5, front(pf)) + 12 * smooth(0.5, 1, front(pf)) }), mat);
    band.castShadow = true;
    const crown = new THREE.Mesh(cached(GEO, `pcapcrown_${R}`, () => new THREE.CylinderGeometry(R * 1.2, R * 0.96, R * 0.24, 28)), mat);
    crown.position.set(0, R * 0.98, -R * 0.03);
    crown.rotation.x = -0.14;
    crown.castShadow = true;
    const peakMat = toon(new THREE.Color(cfg.peakedCap).multiplyScalar(0.45).getHex(), { side: THREE.DoubleSide });
    const peak = new THREE.Mesh(cached(GEO, `pcappeak_${R}`, () => new THREE.SphereGeometry(R * 0.8, 24, 8, 0, Math.PI, 0, 1.3)), peakMat);
    peak.scale.set(1, 0.18, 1.02);
    peak.position.set(0, R * 0.52, R * 0.62);
    peak.rotation.x = 0.3;
    peak.castShadow = true;
    skull.add(band, crown, peak);
    return;
  }
  if (cfg.hardhat) {
    // hard hat: a shell that sits level above the ears, a brim all round, a little longer at the front
    const mat = toon(cfg.hardhat);
    const edge = 64 * DEG;
    const shell = new THREE.Mesh(capGeometry("hardhat", R, { r: 1.15, theta: () => 64 }), mat);
    shell.castShadow = true;
    const brim = new THREE.Mesh(cached(GEO, `hardbrim_${R}`, () => new THREE.TorusGeometry(R * 1.15 * Math.sin(edge), R * 0.1, 8, 40)), mat);
    brim.rotation.x = Math.PI / 2;
    brim.scale.set(1, 1.12, 0.3); // the torus' own axes: x across, y front-back (after the turn), z = its thickness
    brim.position.set(0, R * 1.15 * Math.cos(edge), R * 0.07);
    brim.castShadow = true;
    skull.add(shell, brim);
    return;
  }
  if (cfg.helmet) {
    const dome = new THREE.Mesh(capGeometry("helmet", R, HELMET), toon(cfg.helmet));
    dome.castShadow = true;
    skull.add(dome);
    if (cfg.goggles) {
      // goggles pushed up on the helmet: a strap round it, two lenses above the brow (cast `goggles: "#hex"`)
      const gm = toon(cfg.goggles);
      const at = 57 * DEG;
      const strap = new THREE.Mesh(cached(GEO, `gstrap_${R}`, () => new THREE.TorusGeometry(R * 1.19 * Math.sin(at), R * 0.036, 6, 40)), gm);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = R * 1.19 * Math.cos(at);
      skull.add(strap);
      // … flipped up: a mount on the brow of the helmet, two short tubes pointing up and forward
      const up = new THREE.Vector3(0, Math.cos(34 * DEG), Math.sin(34 * DEG));
      const mount = new THREE.Mesh(cached(GEO, `nvmount_${R}`, () => new THREE.BoxGeometry(R * 0.36, R * 0.13, R * 0.16)), gm);
      mount.position.set(0, R * 1.2 * Math.cos(50 * DEG), R * 1.2 * Math.sin(50 * DEG));
      mount.rotation.x = -0.5;
      mount.castShadow = true;
      skull.add(mount);
      for (const sx of [-1, 1]) {
        const tube = new THREE.Mesh(cached(GEO, `nvtube_${R}`, () => new THREE.CylinderGeometry(R * 0.115, R * 0.1, R * 0.38, 14)), gm);
        tube.position.set(sx * R * 0.13, R * 1.2 * Math.cos(50 * DEG), R * 1.2 * Math.sin(50 * DEG)).addScaledVector(up, R * 0.2);
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
        tube.castShadow = true;
        skull.add(tube);
      }
    }
    if (cfg.visor === false) return; // a combat helmet: no riot visor
    // clear visor: the face stays readable behind it
    const visor = new THREE.Mesh(
      cached(GEO, `visor_${R}`, () => new THREE.SphereGeometry(R * 1.2, 24, 10, Math.PI / 2 - 1.02, 2.04, 56 * DEG, 58 * DEG)),
      cached(MAT, "visor", () => new THREE.MeshBasicMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.2, depthWrite: false }))
    );
    visor.renderOrder = 3;
    skull.add(visor);
    return;
  }
  // thick shells with lengths that bend, tails and plaits that drape (hair3.js); the older caps below
  const hairMaterial = (hex, options) => toon(hex, options, "hair");
  if (buildHair3(skull, cfg, R, hairMaterial, hangOn, cinematic)) return;
  const style = HAIR[cfg.hair];
  if (!style) return;
  const mat = hairMaterial(cfg.hairColor || "#1c1c1e");
  const cap = new THREE.Mesh(cinematic ? filmCap(cfg.hair, R, mat) : capGeometry(cfg.hair, R, style), mat);
  cap.castShadow = true;
  skull.add(cap);
  if (cfg.hair === "curly_bun") {
    const bun = new THREE.Mesh(cached(GEO, `bun_${R}`, () => new THREE.SphereGeometry(R * 0.42, 16, 12)), mat);
    bun.position.set(0, R * 1.2 * Math.cos(34 * DEG), -R * 1.2 * Math.sin(34 * DEG));
    bun.castShadow = true;
    skull.add(bun);
  }
  if (cfg.hair === "shaggy") {
    const lock = cached(GEO, `lock_${R}`, () => new THREE.ConeGeometry(R * 0.2, R * 0.46, 7));
    [[50, 0.3], [54, -0.45], [58, 1.05], [60, -1.2], [56, 1.9], [58, -2.1], [52, 2.8], [50, -2.9], [30, 0.9], [34, -1.7]].forEach(([th, phi], i) => {
      const t = new THREE.Mesh(lock, mat);
      const d = new THREE.Vector3(Math.sin(th * DEG) * Math.sin(phi), Math.cos(th * DEG), Math.sin(th * DEG) * Math.cos(phi));
      t.position.copy(d).multiplyScalar(R * 1.06);
      // the locks lie along the head, their tips falling over the fringe, the ears and the nape: a tousled mop,
      // not spikes
      d.x += (hash(i * 3.3 + 1) - 0.5) * 0.7;
      d.z += (hash(i * 5.9 + 2) - 0.5) * 0.7;
      d.y -= 1.15;
      t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      t.castShadow = true;
      skull.add(t);
    });
  }
  if (cfg.hair === "messy_zombie" && !cinematic) skull.add(...zombieTufts(R, mat));
  return cap;
}

// ---------------------------------------------------------------------------
// Small rigid parts
// ---------------------------------------------------------------------------
const _up = new THREE.Vector3(0, 1, 0);
const _restQ = new THREE.Quaternion();
const _down = new THREE.Vector3(0, -1, 0);
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3(); // (skirt helpers: the thigh direction)
const _q1 = new THREE.Quaternion();
function segment(p0, p1, r, mat) {
  const d = new THREE.Vector3().subVectors(p1, p0);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 5, 10), mat);
  m.position.copy(p0).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.clone().normalize());
  m.castShadow = true;
  return m;
}

function makeHand(V, mat, side, isZombie) {
  const dirX = side === "L" ? 1 : -1;
  if (V.handKind === "fist") return isZombie ? makeClawFingered(mat, dirX) : makeFist(V, mat, dirX);
  const g = new THREE.Group();
  const r = V.hand;
  if (isZombie) {
    // three-prong claw, as the 2D dead
    const fr = Math.max(0.009, V.arm[2] * 0.42);
    for (let i = -1; i <= 1; i++) {
      const d = new THREE.Vector3(i * 0.5, -1, -0.3 - (i === 0 ? 0.12 : 0)).normalize();
      g.add(segment(new THREE.Vector3(0, -0.004, 0), d.multiplyScalar(0.085 + (i === 0 ? 0.012 : 0)), fr, mat));
    }
    return g;
  }
  const palm = new THREE.Mesh(cached(GEO, `palm_${r}`, () => new THREE.SphereGeometry(r, 14, 10)), mat);
  if (V.handKind === "mitt") {
    palm.scale.set(0.8, 1.22, 0.62);
    palm.position.set(0, -r * 0.72, 0.004);
    const thumb = new THREE.Mesh(cached(GEO, `thumb_${r}`, () => new THREE.SphereGeometry(r * 0.4, 10, 8)), mat);
    thumb.scale.set(1, 1.35, 1);
    thumb.position.set(-dirX * r * 0.55, -r * 0.55, r * 0.5);
    thumb.rotation.z = dirX * 0.5;
    thumb.castShadow = true;
    g.add(thumb);
  } else {
    palm.position.set(0, -r * 0.5, 0);
  }
  palm.castShadow = true;
  g.add(palm);
  return g;
}

function makeShoe(V, mat) {
  const [sx, sy, sz] = V.shoe;
  const m = new THREE.Mesh(cached(GEO, "shoe_unit", () => new THREE.SphereGeometry(1, 16, 12)), mat);
  m.scale.set(sx, sy, sz);
  m.position.set(0, SOLE + sy * 0.86, sz * 0.46);
  m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------------------
// Variant D parts: soft lit material, drawn face with brows + mouth shapes, the dead's head,
// fists / fingered claws, cap, hood, backpack
// ---------------------------------------------------------------------------

const RICH = {
  //            brow [outer, inner] (px above the eye line)  lid  eyes       mouth
  calm: { brow: [66, 66], eyes: "normal", mouth: "flat" },
  focused: { brow: [72, 44], lid: true, eyes: "normal", mouth: "flat" },
  grim: { brow: [70, 42], lid: true, eyes: "normal", mouth: "frown" },
  shout: { brow: [74, 40], lid: true, eyes: "normal", mouth: "shout" },
  panic: { brow: [76, 98], eyes: "wide", mouth: "o" },
  surprised: { brow: [94, 94], eyes: "wide", mouth: "o" },
  sad: { brow: [58, 86], eyes: "normal", mouth: "frown", tear: true },
  happy: { brow: [80, 78], eyes: "happy", mouth: "smile" },
  blink: { brow: [66, 66], eyes: "closed", mouth: "flat" },
  dead_closed: { brow: [58, 66], eyes: "closed", mouth: "flat" },
};
const Z_MOUTH = { dead_snarl: 46, bite_open: 100, bite: 72, bite_snap: 24, dead_blind: 82 };

/** → { map, glow } — glow (emissive) only for the dead.
 *  talk 0–3 (speech.js, owner 2026-12-10 dialogue pass): the mouth opens that far while the brows, lids and eyes stay the
 *  expression's — talking never flips the whole face. 0 = the expression's own mouth. The living only. */
function richFace(expr, isZombie, glasses = null, talk = 0, cinematic = false, dynamic = null, mouth = null) {
  // glasses (cast `glasses: "#hex"`): drawn ON the face, so they slide with the features — a 3-D frame would
  // stay put on the head while the eyes move toward the camera. The dead keep theirs, knocked askew.
  const silent = isZombie || (cinematic && expr === "dead_closed");
  const tk = silent ? 0 : Math.max(0, Math.min(3, Math.round(talk || 0)));
  const film = dynamic?.paint ?? (cinematic && filmExpression(expr, isZombie, tk));
  const draw = (key, make) => dynamic ? make() : cached(FACES, key, make);
  const jaw = cinematic && isZombie ? mouthIndex(mouth) : null;
  return draw(`rich_${jaw === null ? "" : "jaw" + jaw + "_"}${film ? "film_" : ""}${isZombie ? "z" : "h"}_${expr}${glasses ? `_g${glasses}` : ""}${tk ? `_t${tk}` : ""}`, () => {
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      return c;
    };
    const c = dynamic?.map?.image ?? mk();
    const ctx = c.getContext("2d");
    if (dynamic?.map) ctx.clearRect(0, 0, 512, 512);
    const g = isZombie ? mk() : null;
    const gtx = g ? g.getContext("2d") : null;
    if (gtx) {
      gtx.fillStyle = "#000";
      gtx.fillRect(0, 0, 512, 512);
    }
    const INK = "#101114";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const EX = 74;
    const EY = 270;
    const stroke = (x0, y0, x1, y1, w, color = INK, cx = null, cy = null) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      if (cx == null) ctx.lineTo(x1, y1);
      else ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    };
    const ell = (t, x, y, rx, ry, fill, w = 0, color = INK) => {
      t.beginPath();
      t.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      t.fillStyle = fill;
      t.fill();
      if (w) {
        t.strokeStyle = color;
        t.lineWidth = w;
        t.stroke();
      }
    };
    // erase what lies above the slanted lid line (outer → inner), on both canvases
    const lidCut = (t, cx, side, yOuter, yInner) => {
      t.save();
      t.globalCompositeOperation = t === ctx ? "destination-out" : "source-over";
      t.fillStyle = "#000";
      t.beginPath();
      t.moveTo(cx + side * 60, yOuter);
      t.lineTo(cx - side * 60, yInner);
      t.lineTo(cx - side * 60, 0);
      t.lineTo(cx + side * 60, 0);
      t.closePath();
      t.fill();
      t.restore();
    };

    if (isZombie) {
      const closed = expr === "dead_closed" || expr === "dead_blind";
      for (const side of [-1, 1]) {
        const cx = 256 + side * (EX + 4);
        const cy = EY + (side < 0 ? -2 : 6);
        const rx = side < 0 ? 33 : 28;
        const ry = (side < 0 ? 27 : 23) * (film?.eyeScale ?? 1);
        const outer = cy - (film?.lid ? ry * film.lid[0] : ry + 6);
        const inner = cy - ry * (film?.lid?.[1] ?? 0.25);
        // sunken socket
        const sock = ctx.createRadialGradient(cx, cy, 8, cx, cy, 70);
        sock.addColorStop(0, "rgba(22,19,17,0.62)");
        sock.addColorStop(1, "rgba(22,19,17,0)");
        ctx.fillStyle = sock;
        ctx.fillRect(cx - 72, cy - 72, 144, 144);
        if (closed) {
          stroke(cx - 26, cy + 4, cx + 26, cy + 4, 11, "#1b1816", cx, cy + 14);
        } else {
          ell(ctx, cx, cy, rx, ry, "#f6efc6", 7, "#1b1816");
          lidCut(ctx, cx, side, outer, inner);
          const halo = gtx.createRadialGradient(cx, cy, 6, cx, cy, 64);
          halo.addColorStop(0, "#8a7634");
          halo.addColorStop(1, "#000000");
          gtx.fillStyle = halo;
          gtx.fillRect(cx - 66, cy - 66, 132, 132);
          ell(gtx, cx, cy, rx - 3, ry - 3, "#fff1b4");
          lidCut(gtx, cx, side, outer, inner);
        }
        // heavy brow ridge
        const [b0, b1] = film?.brow ?? [ry + 22, ry * 0.25 + 12];
        stroke(cx + side * 46, cy - b0, cx - side * 44, cy - b1, 24, "#2a2623");
      }
      if (jaw !== null) {
        drawZombieMouth(ctx, jaw, film?.jawWidth ?? 60, closed ? 38 : film?.jawHeight ?? Z_MOUTH[expr] ?? 42);
      } else {
        // down (eyes closed): the toothed mouth stays, a little slack — never a round "o" (owner 2026-12-08)
        const h = closed ? 38 : film?.jawHeight ?? Z_MOUTH[expr] ?? 42;
        const w = film?.jawWidth ?? 60;
        const top = 358;
        ctx.beginPath();
        ctx.moveTo(256 - w, top + 6);
        ctx.quadraticCurveTo(256, top - 12, 256 + w, top + 6);
        ctx.quadraticCurveTo(256 + w + 6, top + h * 0.7, 256 + w * 0.7, top + h);
        ctx.quadraticCurveTo(256, top + h + 10, 256 - w * 0.7, top + h);
        ctx.quadraticCurveTo(256 - w - 6, top + h * 0.7, 256 - w, top + 6);
        ctx.closePath();
        ctx.fillStyle = "#1e0f0e";
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#e9e3cf";
        const th = Math.min(22, h * 0.48);
        for (let i = 0; i < 6; i++) {
          const x = 256 - w + 8 + i * ((w * 2 - 16) / 6);
          const tw = (w * 2 - 16) / 6;
          ctx.beginPath();
          ctx.moveTo(x, top - 14);
          ctx.lineTo(x + tw, top - 14);
          ctx.lineTo(x + tw * 0.5, top + th * (0.75 + 0.5 * hash(i * 2.3)));
          ctx.closePath();
          ctx.fill();
        }
        for (let i = 0; i < 5; i++) {
          const tw = (w * 1.5) / 5;
          const x = 256 - w * 0.75 + i * tw;
          ctx.beginPath();
          ctx.moveTo(x, top + h + 14);
          ctx.lineTo(x + tw, top + h + 14);
          ctx.lineTo(x + tw * 0.5, top + h - th * (0.7 + 0.5 * hash(i * 3.1 + 5)));
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = "#1a1614";
        ctx.lineWidth = 8;
        ctx.stroke();
      }
    } else {
      const E = RICH[expr] || RICH.calm;
      for (const side of [-1, 1]) {
        const cx = 256 + side * EX;
        if (film) {
          film.drawEye({ ctx, side, cx, cy: EY, stroke, ell, lidCut, ink: INK });
        } else if (E.eyes === "closed") {
          stroke(cx - 26, EY + 2, cx + 26, EY + 2, 12, INK, cx, EY + 14);
        } else if (E.eyes === "happy") {
          stroke(cx - 28, EY + 10, cx + 28, EY + 10, 13, INK, cx, EY - 26);
        } else if (E.eyes === "wide") {
          ell(ctx, cx, EY - 4, 31, 40, "#fbfaf6", 8);
          ell(ctx, cx, EY - 2, 15, 18, INK);
          ell(ctx, cx + 6, EY - 10, 5, 5, "#ffffff");
        } else {
          ell(ctx, cx, EY, 25, 37, INK);
          ell(ctx, cx + 8, EY - 15, 7, 8, "#ffffff");
          if (E.lid) lidCut(ctx, cx, side, EY - E.brow[0] + 26, EY - E.brow[1] + 26);
        }
        if (!film) stroke(cx + side * 44, EY - E.brow[0], cx - side * 40, EY - E.brow[1], 23);
        if (E.tear && side > 0 && !dynamic) {
          ctx.beginPath();
          ctx.moveTo(cx + 22, EY + 44);
          ctx.quadraticCurveTo(cx + 40, EY + 78, cx + 22, EY + 84);
          ctx.quadraticCurveTo(cx + 4, EY + 78, cx + 22, EY + 44);
          ctx.fillStyle = "#bfe1f2";
          ctx.fill();
        }
      }
      const MY = 384;
      if (film) {
        film.drawMouth({ ctx, cy: MY, stroke, ell, ink: INK });
      } else if (tk) {
        // a talking mouth, three openings; the expression gives it its colour: a shout opens wider, a smile is wider and
        // flatter, a frown pulls the corners down
        const sc = E.mouth === "shout" ? 1.3 : 1;
        const hw = [0, 22, 30, 34][tk] * sc * (E.mouth === "smile" ? 1.15 : 1);
        const hh = [0, 11, 24, 36][tk] * sc * (E.mouth === "smile" ? 0.8 : 1);
        const corner = E.mouth === "frown" ? 8 : E.mouth === "smile" ? -6 : 0;
        const top = MY - hh * 0.35;
        const lips = () => {
          ctx.beginPath();
          ctx.moveTo(256 - hw, top + corner);
          ctx.quadraticCurveTo(256, top - hh * 0.35, 256 + hw, top + corner);
          ctx.quadraticCurveTo(256 + hw * 0.95, top + hh, 256, top + hh);
          ctx.quadraticCurveTo(256 - hw * 0.95, top + hh, 256 - hw, top + corner);
          ctx.closePath();
        };
        lips();
        ctx.fillStyle = "#3a1614";
        ctx.fill();
        if (tk >= 2) {
          // teeth and tongue clipped INSIDE the lips (no outline of their own)
          ctx.save();
          lips();
          ctx.clip();
          ctx.fillStyle = "#fbfaf6";
          ctx.fillRect(256 - hw - 4, top - hh, hw * 2 + 8, hh * (tk === 3 ? 1.3 : 1.22));   // upper teeth: a band under the top lip
          ctx.beginPath();
          ctx.ellipse(256, top + hh * 0.92, hw * 0.6, hh * 0.3, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#b3564e";
          ctx.fill();
          ctx.restore();
        }
        lips();   // one outline round the whole mouth (the tongue's path must not be the one stroked)
        ctx.strokeStyle = INK;
        ctx.lineWidth = tk === 1 ? 7 : 8;
        ctx.stroke();
      } else if (E.mouth === "flat") stroke(230, MY, 282, MY, 12);
      else if (E.mouth === "frown") stroke(222, MY + 10, 290, MY + 10, 13, INK, 256, MY - 14);
      else if (E.mouth === "o") ell(ctx, 256, MY + 4, 17, 21, "#2a1414", 7);
      else {
        const big = E.mouth === "shout";
        ctx.beginPath();
        if (big) {
          ctx.moveTo(208, MY - 6);
          ctx.quadraticCurveTo(256, MY - 62, 304, MY - 6);
          ctx.quadraticCurveTo(316, MY + 34, 296, MY + 50);
          ctx.quadraticCurveTo(256, MY + 60, 216, MY + 50);
          ctx.quadraticCurveTo(196, MY + 34, 208, MY - 6);
        } else {
          ctx.moveTo(210, MY - 14);
          ctx.lineTo(302, MY - 14);
          ctx.quadraticCurveTo(300, MY + 40, 256, MY + 42);
          ctx.quadraticCurveTo(212, MY + 40, 210, MY - 14);
        }
        ctx.closePath();
        ctx.fillStyle = "#3a1614";
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#fbfaf6";
        if (big) {
          ctx.beginPath();
          ctx.moveTo(200, MY - 2);
          ctx.quadraticCurveTo(256, MY - 60, 312, MY - 2);
          ctx.quadraticCurveTo(256, MY - 30, 200, MY - 2);
          ctx.fill();
          ell(ctx, 256, MY + 62, 30, 14, "#8f3f3a");
        } else {
          ctx.fillRect(196, MY - 40, 120, 40);
          ell(ctx, 256, MY + 50, 36, 18, "#b3564e");
        }
        ctx.restore();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8;
        ctx.stroke();
      }
    }
    if (glasses) {
      ctx.save();
      if (isZombie) {
        ctx.translate(256, EY);
        ctx.rotate(0.11);
        ctx.translate(-256, -EY + 10);
      }
      ctx.strokeStyle = glasses;
      ctx.lineWidth = 9;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(256 + side * EX, EY - 2, 52, 50, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      stroke(256 - EX + 52, EY - 8, 256 + EX - 52, EY - 8, 9, glasses, 256, EY - 22);
      stroke(256 - EX - 52, EY - 10, 14, EY - 30, 9, glasses);
      stroke(256 + EX + 52, EY - 10, 498, EY - 30, 9, glasses);
      ctx.restore();
    }
    const tex = (cv) => {
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    if (dynamic?.map) {
      dynamic.map.needsUpdate = true;
      return dynamic;
    }
    return { map: tex(c), glow: g ? tex(g) : null };
  });
}

// the dead's head: grey, blotched with grime, a few hairline cracks (equirect map; the face is at u = 0.25)
/** a sphere whose texture u closes in on 0.5 near both poles: on a plain sphere the pole triangles span all of u in a few
 *  pixels, each picks its own mip level and a head map shows a star at the crown (2026-12-10). The pole caps of the head
 *  maps are plain colour, so the squeeze is never seen. */
function poleSafeSphere(R, ws, hs) {
  const g = new THREE.SphereGeometry(R, ws, hs), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i), p = Math.min(v, 1 - v), f = THREE.MathUtils.smoothstep(p, 0, 0.14);
    uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * f);
  }
  return g;
}
function zombieHeadTexture(seed, tone) {
  return cached(FACES, `zhead_${seed}_${tone}`, () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = tone; // grey-green, the channel's zombie skin
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 15; i++) {
      const x = hash(seed * 13 + i * 1.7) * 1024;
      // blotches stay clear of the poles (rows near 0 / 512 squeeze into a star at the crown and under the jaw)
      const y = 130 + hash(seed * 7 + i * 3.3) * 250;
      const r = Math.min(26 + hash(seed + i * 5.9) * 74, y - 70, 442 - y);
      const brown = hash(seed * 3 + i) > 0.45;
      for (const dx of [-1024, 0, 1024]) {
        const gr = ctx.createRadialGradient(x + dx, y, 2, x + dx, y, r);
        gr.addColorStop(0, brown ? "rgba(92,70,54,0.5)" : "rgba(50,62,50,0.5)");
        gr.addColorStop(1, brown ? "rgba(96,74,58,0)" : "rgba(54,66,54,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
    ctx.strokeStyle = "rgba(46,42,38,0.85)";
    ctx.lineCap = "round";
    for (let k = 0; k < 7; k++) {
      let x = hash(seed * 5 + k * 9.1) * 1024;
      let y = 110 + hash(seed * 11 + k * 2.7) * 150;
      let a = Math.PI / 2 + (hash(seed + k * 4.3) - 0.5) * 1.6;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 9; s++) {
        a += (hash(seed * 17 + k * 31 + s) - 0.5) * 1.3;
        x += Math.cos(a) * 16;
        y += Math.sin(a) * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
}

function makeFist(V, mat, dirX) {
  const g = new THREE.Group();
  const r = V.hand;
  const fist = new THREE.Mesh(cached(GEO, `palm_${r}`, () => new THREE.SphereGeometry(r, 14, 10)), mat);
  fist.scale.set(0.9, 1.0, 0.86);
  fist.position.set(0, -r * 0.5, 0.006);
  fist.castShadow = true;
  const thumb = new THREE.Mesh(cached(GEO, `thumb_${r}`, () => new THREE.SphereGeometry(r * 0.4, 10, 8)), mat);
  thumb.scale.set(1, 1.3, 1.1);
  thumb.position.set(-dirX * r * 0.5, -r * 0.42, r * 0.6);
  thumb.castShadow = true;
  g.add(fist, thumb);
  return g;
}

export function makeClawFingered(mat, dirX) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(cached(GEO, "z_palm_d", () => new THREE.SphereGeometry(0.042, 12, 8)), mat);
  palm.scale.set(1, 1.15, 0.6);
  palm.position.set(0, -0.036, 0);
  palm.castShadow = true;
  g.add(palm);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  // pronated: the palm faces BACK when the arm hangs, so it faces DOWN and the claws curl down when the arm
  // reaches forward (curling forward read as palm up, "holding a tray" — owner 2026-12-08)
  [-1.5, -0.5, 0.5, 1.5].forEach((i) => {
    const base = v(i * 0.021, -0.066, -0.004);
    const mid = base.clone().add(v(i * 0.011, -0.052, -0.02));
    const tip = mid.clone().add(v(i * 0.004, -0.036, -0.034));
    g.add(segment(base, mid, 0.0125, mat), segment(mid, tip, 0.0105, mat));
  });
  const tb = v(-dirX * 0.036, -0.03, -0.006);
  g.add(segment(tb, tb.clone().add(v(-dirX * 0.03, -0.036, -0.02)), 0.012, mat));
  return g;
}

function addCap(skull, R, mat) {
  const dome = new THREE.Mesh(
    capGeometry("cap", R, { r: 1.085, theta: (pf) => 55 + 22 * smooth(0.12, 0.5, front(pf)) + 16 * smooth(0.5, 1, front(pf)) }),
    mat
  );
  dome.scale.y = 1.06;
  dome.castShadow = true;
  // visor: the front half of a shallow dish, tipped down so its top shows from the front
  const brimMat = mat.clone();
  brimMat.side = THREE.DoubleSide;
  brimMat.onBeforeCompile = mat.onBeforeCompile;
  brimMat.customProgramCacheKey = mat.customProgramCacheKey;
  const brim = new THREE.Mesh(cached(GEO, `brim2_${R}`, () => new THREE.SphereGeometry(R * 0.82, 24, 8, 0, Math.PI, 0, 1.35)), brimMat);
  brim.scale.set(1, 0.2, 1.25);
  brim.position.set(0, R * 0.5, R * 0.6);
  brim.rotation.x = 0.2;
  brim.castShadow = true;
  skull.add(dome, brim);
}

function addBackpack(upperChest, V, mat) {
  const rr = (w, h, r) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return s;
  };
  const box = (w, h, d, r) => {
    const geo = new THREE.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 3 });
    geo.translate(0, 0, -d / 2);
    return geo;
  };
  const back = 0.088 * V.bulkZ;
  const pack = new THREE.Mesh(cached(GEO, "pack", () => box(0.2, 0.26, 0.075, 0.04)), mat);
  pack.position.set(0, 0.03, -(back + 0.05));
  pack.castShadow = true;
  const pocket = new THREE.Mesh(cached(GEO, "pack_pocket", () => box(0.13, 0.1, 0.03, 0.025)), mat);
  pocket.position.set(0, -0.035, -(back + 0.118));
  pocket.castShadow = true;
  upperChest.add(pack, pocket);
  const strap = cached(GEO, "pack_strap", () => new THREE.TorusGeometry(0.1, 0.015, 6, 16, Math.PI));
  for (const sx of [1, -1]) {
    const s = new THREE.Mesh(strap, mat);
    s.rotation.y = Math.PI / 2;
    s.scale.set(1.3, 1.75, 1.6);
    s.position.set(sx * 0.098, 0.1, -0.012);
    s.castShadow = true;
    upperChest.add(s);
  }
}

function addHood(upperChest, V, mat) {
  const hood = new THREE.Mesh(cached(GEO, "shoe_unit", () => new THREE.SphereGeometry(1, 16, 12)), mat);
  hood.scale.set(0.125 * V.bulkX, 0.07, 0.088);
  hood.position.set(0, CHEST_H - 0.04, -0.07 * V.bulkZ);
  hood.rotation.x = 0.5;
  hood.castShadow = true;
  const collar = new THREE.Mesh(cached(GEO, "hood_collar", () => new THREE.TorusGeometry(0.074, 0.03, 8, 20)), mat);
  collar.rotation.x = Math.PI / 2 - 0.16;
  collar.position.set(0, CHEST_H - 0.012, 0.004);
  collar.castShadow = true;
  upperChest.add(hood, collar);
}

// ---------------------------------------------------------------------------
// createFigure3 — same contract as rig.js createFigure
// ---------------------------------------------------------------------------
function dressHead(skull, cfg, R, toon, hangOn, cinematic) {
  if (!cfg.cap) return addHeadwear(skull, cfg, R, toon, hangOn, cinematic);
  const mat = toon(cfg.cap);
  const model = rigAssetMeshes("cap", () => mat);
  if (model) skull.add(model);
  else addCap(skull, R, mat);
}

// Reuse the worn model and bind scale, including when the wearer has left the set.
export function createLooseHat(look, cinematic) {
  const hat = new THREE.Group();
  const V = RIG3_VARIANTS.d;
  // Tumbling exposes the lining. Keep the worn material and its shader intact.
  const material = cinematic ? cinematicMaterial : classicMaterial;
  dressHead(hat, look, V.headR, hex => material(hex,{side:THREE.DoubleSide}), null, cinematic);
  hat.scale.setScalar(figureScale(look.height ?? 1, V));
  return hat;
}

function figureScale(height, V) {
  const restHeight = Y_HEAD + V.headR * (V.hull || 1) - 2 * LEG * (1 - V.legK);
  return height * 1.834 / restHeight;
}

export function createFigure3(cfg, shared) {
  cfg = outfitLook(cfg);
  const vk = "d";   // the only variant (A / B / C and rig v2 removed 2026-12-10)
  const V = RIG3_VARIANTS[vk];
  const isZombie = !!cfg.zombie;
  const clothes = clothingTrack(cfg);
  const ragged = isZombie && cfg.clothingDamage == null && !cfg.wardrobeEvents?.length;
  const tone = isZombie && shared.cinematic && Number.isInteger(cfg.zTone) ? ZOMBIE_SKINS[cfg.zTone] : null;
  const flesh = tone ?? V.zSkin;
  const height = cfg.height ?? 1.0;
  const grad = shared.toonGrad;

  const soft = V.shade === "soft";
  const cinematic = shared.cinematic === true;
  const softMat = cinematic ? cinematicMaterial : classicMaterial;
  const materialKey = cinematic ? vk + "_cinematic" : vk;
  const toon = soft
    ? softMat
    : (hex, extra = {}) => new THREE.MeshToonMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.14, gradientMap: grad, ...extra });
  // a skirt that hangs free of the legs: robe, dress, and the sculpted coat of the living (the field-made coat —
  // the dead's, or when the model is missing — is a tongue between the legs)
  const freeSkirt = cfg.robe ? "robe" : cfg.dress ? "dress" : cfg.coat && vk === "d" && !ragged && rigAsset("coat") ? "coat" : null;
  // … the legs inside it are drawn a little deeper than they are (softMat `sink`)
  const sink = freeSkirt && V.sdf ? { sink: [garmentHems(V)[freeSkirt] - 0.05, garmentHems(V)[freeSkirt] + 0.01, 0.1] } : {};
  const inkMat = cached(MAT, `ink_${materialKey}_${soft && isZombie ? "z" : "h"}_${cfg.body ?? ""}${sink.sink ? `_sink${sink.sink[0]}` : ""}`, () =>
    soft
      ? softMat(cfg.body ?? (isZombie ? V.zInk : V.ink), { roughness: 0.62, ...sink }, "body")
      : V.lit
        ? new THREE.MeshToonMaterial({ color: V.ink, emissive: V.ink, emissiveIntensity: 0.3, gradientMap: grad })
        : new THREE.MeshBasicMaterial({ color: V.ink })
  );
  // variant D: living hands are light like the head
  // the dead: face and hands are the channel's grey-green flesh (owner 2026-12-09), the body stays dark grey
  const skinMat = soft && !isZombie
    ? cached(MAT, `skin_${materialKey}`, () => softMat(V.skin, { roughness: 0.42 }, "skin"))
    : soft && V.zSkin
      ? cached(MAT, `zskin_${materialKey}_${flesh}`, () => softMat(flesh, { roughness: 0.7 }, "undead"))
      : inkMat;

  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const root = new THREE.Group();
  // the contact shadow (contact-shadow.js, owner 2026-12-11: the old round blob disc read as a cheap ring): soft
  // darkening shaped by the feet / body near the ground; its figure is filled in once the joints exist (below)
  const shadowFig = {};
  const shadow = createContactShadow(shadowFig);
  root.add(shadow);

  // skeleton
  const legLen = LEG * V.legK;
  const stance = group(root, 0, -2 * (LEG - legLen), 0); // shorter legs: the body rides lower, poses stay as authored
  const pelvis = group(stance, 0, PELVIS_Y, 0);
  const lowerSpine = group(pelvis);
  const upperChest = group(lowerSpine, 0, L1_SPINE, 0);
  const neckBase = group(upperChest, 0, CHEST_H, 0); // static posture joint (the dead thrust the neck forward)
  const neck = group(neckBase);
  const head = group(neck, 0, HEAD_UP, 0);
  const chestAnchor = new THREE.Object3D();
  chestAnchor.position.set(0, 0.08, 0);
  upperChest.add(chestAnchor);

  const shoulderL = group(upperChest, SH_X, SH_Y, 0);
  const elbowL = group(shoulderL, 0, -L1_ARM, 0);
  const handL = group(elbowL, 0, -L2_ARM, 0);
  const shoulderR = group(upperChest, -SH_X, SH_Y, 0);
  const elbowR = group(shoulderR, 0, -L1_ARM, 0);
  const handR = group(elbowR, 0, -L2_ARM, 0);
  const hipL = group(pelvis, HIP_X, 0, 0);
  const kneeL = group(hipL, 0, -legLen, 0);
  const ankleL = group(kneeL, 0, -legLen, 0);
  const hipR = group(pelvis, -HIP_X, 0, 0);
  const kneeR = group(hipR, 0, -legLen, 0);
  const ankleR = group(kneeR, 0, -legLen, 0);

  // bind the skinned meshes in the rest pose (root still at identity)
  root.updateMatrixWorld(true);
  // half-rotation helpers (bones 12–15, used by the one-piece skins): each follows its joint half-way, so the
  // skin of a shoulder / hip turns in two steps and keeps its volume when the limb swings far
  const halfJoint = (parent, joint, rotate = null) => {
    const h = new THREE.Object3D();
    parent.add(h);
    h.updateMatrix = function () {
      this.position.copy(joint.position);
      if (rotate) rotate(joint.quaternion, this.quaternion, this.position);
      else this.quaternion.slerpQuaternions(_restQ, joint.quaternion, 0.5);
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.matrixWorldNeedsUpdate = true;
    };
    return h;
  };
  // At an inverted joint the shortest half-turn changes sides. Fade
  // toward the parent there, independently of seek order.
  const bisector = (q, out) => out.slerpQuaternions(_restQ, q, 0.5 * smooth(0, 0.23, Math.abs(q.w)));
  const bones = [
    pelvis, lowerSpine, upperChest, neckBase, shoulderL, elbowL, shoulderR, elbowR, hipL, kneeL, hipR, kneeR,
    halfJoint(upperChest, shoulderL, shoulderGirdle(APOSE.shZ)), halfJoint(upperChest, shoulderR, shoulderGirdle(-APOSE.shZ)),
    halfJoint(pelvis, hipL, bisector), halfJoint(pelvis, hipR, bisector),
  ];
  const skeleton = new THREE.Skeleton(bones);
  // skirt helpers (bones 16–23, used by a garment's `_skirt` share — skinmesh.js skirtWeights): for each leg a
  // front and a back panel. The front one goes with the thigh only as far as it points forward, the back one
  // only as far as it points back (and with a thigh raised high, so a seated figure's skirt lies under it);
  // each has a lower bone below the knee that hangs straight down in the pelvis' frame unless the shin pushes
  // it the panel's own way. Cloth has no twist: every bone is the shortest turn from "down".
  const skirtDir = (v, front, lower) => {
    const f = smooth(-0.15, 0.15, v.z); // 0 = the limb points back, 1 = forward
    const hang = -Math.sqrt(Math.max(0.02, 1 - v.x * v.x));
    let z;
    let y;
    if (front) {
      z = v.z * f;
      y = hang + (v.y - hang) * f;
    } else {
      const lift = lower ? 0 : 0.85 * smooth(0.45, 0.95, v.z);
      z = v.z * (1 - f) + Math.max(0, v.z) * lift;
      y = lift > 0 ? -Math.sqrt(Math.max(0.02, 1 - v.x * v.x - z * z)) : v.y + (hang - v.y) * f;
    }
    // a lower bone hangs at least a little below level — except the BACK one while the shin swings back
    // (heel kicked up behind, a running stride): there the cloth lies on the calf and is carried with it,
    // drooping only slightly, instead of standing off as a wedge the calf pokes out of
    if (lower) y = Math.min(y, front ? -0.35 : -0.35 + 0.47 * (1 - f));
    return v.set(v.x, y, z).normalize();
  };
  const skirtBones = (hip, knee) => {
    const out = [];
    for (const front of [true, false]) {
      const up = new THREE.Object3D();
      const low = new THREE.Object3D();
      pelvis.add(up);
      up.add(low);
      low.position.set(0, -legLen, 0);
      up.updateMatrix = function () {
        this.position.copy(hip.position);
        this.quaternion.setFromUnitVectors(_down, skirtDir(_v1.copy(_down).applyQuaternion(hip.quaternion), front, false));
        this.matrix.compose(this.position, this.quaternion, this.scale);
        this.matrixWorldNeedsUpdate = true;
      };
      low.updateMatrix = function () {
        _q1.multiplyQuaternions(hip.quaternion, knee.quaternion);
        skirtDir(_v1.copy(_down).applyQuaternion(_q1), front, true);
        if (!front) {
          // a thigh raised forward (seated, squatting): the back panel lies under it — its lower part goes on the same
          // way past the knee instead of dropping from the knee to the floor as a curtain between the shins
          _v2.copy(_down).applyQuaternion(hip.quaternion);
          const lap = smooth(0.45, 0.95, _v2.z);
          if (lap > 0) _v1.lerp(skirtDir(_v2, false, false), lap).normalize();
        }
        _q1.setFromUnitVectors(_down, _v1);
        this.quaternion.copy(up.quaternion).invert().multiply(_q1);
        this.matrix.compose(this.position, this.quaternion, this.scale);
        this.matrixWorldNeedsUpdate = true;
      };
      out.push(up, low);
    }
    return out;
  };
  const skinned = (geo, mat) => {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.castShadow = true;
    m.frustumCulled = false;
    stance.add(m);
    m.bind(skeleton, stance.matrixWorld.clone());
    return m;
  };
  // one-piece skins (skinmesh.js): authored in an A-pose, so they get a skeleton captured in that pose
  let skinnedA = null;
  if (V.sdf) {
    shoulderL.rotation.z = APOSE.shZ;
    shoulderR.rotation.z = -APOSE.shZ;
    hipL.rotation.z = APOSE.hipZ;
    hipR.rotation.z = -APOSE.hipZ;
    const skirtHelpers = [...skirtBones(hipL, kneeL), ...skirtBones(hipR, kneeR)];
    const armHelpers = [
      halfJoint(shoulderL, elbowL), halfJoint(shoulderR, elbowR),
      halfJoint(elbowL, handL, cuffRotation), halfJoint(elbowR, handR, cuffRotation),
    ];
    const kneeHelpers = [halfJoint(hipL, kneeL), halfJoint(hipR, kneeR)];
    // The neck skin starts the turn at the collar. Keep the skull and
    // gaze on their authored chain, including the zombie's forward lean.
    const spineHelpers = [
      halfJoint(pelvis, lowerSpine, bisector), halfJoint(lowerSpine, upperChest, bisector),
      halfJoint(neck, head, (q, out, pivot) => {
        pivot.set(0, 0, 0);
        out.slerpQuaternions(_restQ, q, 0.32 * smooth(0, 0.3, Math.abs(q.w)));
      }),
    ];
    root.updateMatrixWorld(true);
    const skeletonA = new THREE.Skeleton([...bones, ...skirtHelpers, ...armHelpers, ...kneeHelpers, ...spineHelpers]);
    const bindA = stance.matrixWorld.clone();
    for (const j of [shoulderL, shoulderR, hipL, hipR]) j.rotation.z = 0;
    root.updateMatrixWorld(true);
    // garments with bend folds (skinmesh.js BEND_TARGETS: elbowL, elbowR, kneeL, kneeR): a watcher under the root
    // reads the four joints on every frame and sets the fold weights — nothing at a straight limb, full at a
    // deep bend
    const bendMeshes = [];
    const bendOf = (joint) => smooth(0.25, 1.7, 2 * Math.acos(Math.min(1, Math.abs(joint.quaternion.w))));
    // (shoulders: how far the arm is lifted from hanging; hips: how far the thigh swings forward; waist: how far
    // the lower spine bends forward)
    const _bv = new THREE.Vector3();
    const lift = (joint) => Math.acos(Math.max(-1, Math.min(1, -_bv.set(0, -1, 0).applyQuaternion(joint.quaternion).y)));
    const flex = (joint) => {
      _bv.set(0, -1, 0).applyQuaternion(joint.quaternion);
      return Math.atan2(_bv.z, -_bv.y);
    };
    const bow = () => {
      _bv.set(0, 1, 0).applyQuaternion(lowerSpine.quaternion);
      return Math.atan2(_bv.z, _bv.y);
    };
    const watcher = new THREE.Object3D();
    root.add(watcher);
    // (skirt kick: how far the shin points back, seen from the pelvis — a heel kicked up, a running stride)
    const _kq = new THREE.Quaternion();
    const kick = (hip, knee) => smooth(-0.1, -0.75, _bv.set(0, -1, 0).applyQuaternion(_kq.multiplyQuaternions(hip.quaternion, knee.quaternion)).z);
    watcher.updateMatrix = function () {
      if (!bendMeshes.length) return;
      const k = [
        bendOf(elbowL), bendOf(elbowR), bendOf(kneeL), bendOf(kneeR),
        smooth(0.9, 2.3, lift(shoulderL)), smooth(0.9, 2.3, lift(shoulderR)),
        smooth(0.4, 1.5, flex(hipL)), smooth(0.4, 1.5, flex(hipR)),
        smooth(0.25, 1.0, bow()),
        kick(hipL, kneeL), kick(hipR, kneeR),
      ];
      for (const m of bendMeshes) for (let i = 0; i < k.length && i < m.morphTargetInfluences.length; i++) m.morphTargetInfluences[i] = k[i];
    };
    skinnedA = (geo, mat) => {
      const m = new THREE.SkinnedMesh(geo, mat);
      m.castShadow = true;
      m.frustumCulled = false;
      stance.add(m);
      m.bind(skeletonA, bindA);
      if (geo.morphAttributes.position && m.morphTargetInfluences) bendMeshes.push(m);
      return m;
    };
    // the body is cut away under the clothes it wears (no poke-through at the armpit / hip)
    const longTop = cfg.sleeves === "long" && (!ragged || !cfg.overalls);
    const top = cfg.hoodie ? "hoodie" : cfg.robe ? "robe" : cfg.coat ? "coat" : cfg.jacket ? "jacket" : cfg.suit ? "suit" : cfg.dress ? "dress" : cfg.shirt || cfg.overalls ? (longTop ? "shirtlong" : "tee") : null;
    const cover = { top, legs: !!(cfg.trousers || cfg.overalls) };
    skinnedA(skinGeometry(vk, V, "body", ragged, cover, cfg.crowdMesh ? { h: 0.018 } : null), inkMat);
  } else {
    skinned(inkGeometry(vk, V), inkMat);
  }

  // collarbones + hips: a yoke instead of a straight hanger bar
  if (!V.body) {
    for (const sx of [1, -1]) {
      upperChest.add(segment(new THREE.Vector3(0, CHEST_H - 0.035, 0), new THREE.Vector3(sx * SH_X, SH_Y, 0), V.arm[0] * 0.98, inkMat));
      pelvis.add(segment(new THREE.Vector3(0, 0.035, 0), new THREE.Vector3(sx * HIP_X, 0, 0), V.leg[0] * 0.98, inkMat));
    }
  }

  // garments — one solid colour each (rule 5.9)
  if (V.sdf) {
    // double-sided: where cloth folds over itself at a joint, its inside is drawn instead of a see-through hole
    const cloth = (hex, torn) => toon(hex, { side: THREE.DoubleSide, ...(V.stains && torn ? { vertexColors: true } : {}) });
    // `sleeves: "long"` (one-piece overalls for the living only): the shirt reaches the wrist, and overalls become ONE piece from the
    // collar to the ankles (a coverall) instead of a tee + trousers in one colour
    const long = cfg.sleeves === "long" && (!ragged || !cfg.overalls);
    const onePiece = long && cfg.overalls;
    const tee = onePiece ? null : cfg.shirt || cfg.overalls;
    const legs = onePiece ? null : cfg.trousers || cfg.overalls;
    const shirtKind = long ? "shirtlong" : "tee";
    const legDepth = !freeSkirt && cfg.outfit && !ragged ? { sink: [0.845, 0.875, 0.09] } : sink;
    // A garment sculpted in Blender on top of the field-made one (cloth folds, hems and cuffs, the hoodie's hood
    // fused on): ONE skinned surface with the same weights as the body, its crease shading baked in. Only rig D
    // and only clean clothes — the dead keep the engine's torn ones. Not loaded = the field-made garment.
    // (a GLB of several parts: the part named like the asset is the garment, `others(part)` colours the rest —
    // the shirt front of a suit)
    const dressed = (part, geo, mat) => skinnedA(geo, tailor(mat, cfg, part, clothes, garmentHems(V)[part]));
    const sculpted = (asset, hex, torn, others = null, more = {}) => {
      // Crowd drivers use the lighter field cut. Keep the suit's separate shirt front.
      const parts = vk === "d" && !torn && (!cfg.crowdMesh || asset === "suit") && rigAsset(asset);
      if (!parts) return false;
      const main = parts[asset] ? asset : Object.keys(parts)[0];
      for (const [part, geo] of Object.entries(parts)) {
        if (part !== main && !others) continue;
        const geometry = skinAssetGeometry(vk, V, part === main ? asset : `${asset}_${part}`, geo, cinematic);
        dressed(asset, geometry, toon(part === main ? hex : others(part), { side: THREE.DoubleSide, vertexColors: !!geo.attributes.color, ...more }));
      }
      return true;
    };
    // an outer garment hides the shirt under it: the shirt is not drawn at all (two surfaces at the same distance
    // from the body would flicker); a suit shows its own shirt front in the V of its lapels
    const outer = !!(cfg.hoodie || cfg.coat || cfg.jacket || cfg.robe || cfg.suit);
    const garment = (kind, options) => skinGeometry(vk, V, kind, ragged, null, { cinematic, tear: cfg.zTear, h: cfg.crowdMesh ? 0.018 : undefined, ...options });
    if (onePiece && !sculpted("coverall", cfg.overalls, false)) dressed("coverall", garment("coverall"), cloth(cfg.overalls, false));
    // (under a free skirt the legs and trousers are whole: the skirt's own bones keep the cloth round them)
    if (legs && !sculpted("trousers", legs, ragged, null, legDepth)) dressed("trousers", garment("trousers"), toon(legs, { side: THREE.DoubleSide, ...(V.stains && ragged ? { vertexColors: true } : {}), ...legDepth }));
    if (tee && !outer && !sculpted(shirtKind, tee, ragged)) dressed(shirtKind, garment(shirtKind), cloth(tee, ragged));
    if (cfg.hoodie && ragged) {
      // the dead: the engine's own hoodie with its hood lump, the hem torn, stained
      skinnedA(garment("hoodie"), cloth(cfg.hoodie, true));
    } else if (cfg.hoodie && !sculpted("hoodie", cfg.hoodie, false)) {
      // fallback: the field-made hoodie + the sculpted hood and collar, rigid on the upper chest (the skin then
      // leaves its own hood lump out)
      const hoodMat = cloth(cfg.hoodie, false);
      const hood = rigAssetMeshes("hood", () => hoodMat);
      dressed("hoodie", garment("hoodie", { hood: !hood }), hoodMat);
      if (hood) upperChest.add(hood);
    }
    // coat = to mid-thigh · jacket = the same cut at the hip · robe = down to the ankles (cassock, greatcoat)
    // suit = a jacket with lapels and a shirt front (cast `shirt` colours the front; no shirt is drawn under it)
    for (const kind of ["coat", "jacket", "robe", "dress", "suit"]) {
      if (cfg[kind] && !sculpted(kind, cfg[kind], ragged, kind === "suit" ? (part) => (part === "front" ? cfg.shirt || "#ecece6" : cfg.suit) : null)) dressed(kind, garment(kind), cloth(cfg[kind], ragged));
    }
    if (cfg.vest) skinnedA(garment("vest"), cloth(cfg.vest, ragged));
    if (cfg.backpack) {
      // sculpted pack (Blender): body in the pack colour, flap and straps a shade darker
      const strapMat = toon(new THREE.Color(cfg.backpack).multiplyScalar(0.62).getHex());
      const packMat = toon(cfg.backpack);
      // cast `pack: "cube" | "tank" | "tube"` = another thing on the back (delivery box, fuel tank, drawing tube)
      const packName = (cfg.pack && rigAsset(`pack_${cfg.pack}`) && `pack_${cfg.pack}`) || "backpack";
      const parts = rigAsset(packName);
      if (parts) {
        for (const [part, geo] of Object.entries(parts)) {
          if (part === "strap" && vk === "d") {
            // the straps are authored ON the garment's surface in the skin's own space (unlike the pack, which is
            // upper-chest local) and skinned with the cloth under them; only their back end stays rigid with the
            // pack (`_rigid`) — a raised arm lifts them instead of cutting through them
            const m = skinnedA(skinAssetGeometry(vk, V, `${packName}_strap`, geo), strapMat);
            clothes.watch("backpack",m);
            m.castShadow = true;
          } else {
            const m = new THREE.Mesh(geo, part === "pack" ? packMat : strapMat);
            m.castShadow = true;
            upperChest.add(clothes.watch("backpack",m));
          }
        }
      } else {
        const start = upperChest.children.length;
        addBackpack(upperChest, V, packMat);
        for (const m of upperChest.children.slice(start)) clothes.watch("backpack",m);
      }
    }
    // scarf (sculpted): wrapped round the neck, one end hanging on the chest — skinned like a garment, so the
    // end moves with the chest it lies on
    // … and the other cloth worn over a garment, the same way: lanyard (band + a plain badge), side towel at the
    // hip, stole over both shoulders, apron. On the dead they are the same pieces, dulled.
    const worn = (asset, hexFor) => {
      const parts = vk === "d" && rigAsset(asset);
      if (!parts) return;
      for (const [part, geo] of Object.entries(parts)) {
        const hex = ragged ? new THREE.Color(hexFor(part)).multiplyScalar(0.7).getHex() : hexFor(part);
        const layer = skinnedA(skinAssetGeometry(vk, V, `${asset}_${part}`, geo), toon(hex, { side: THREE.DoubleSide, vertexColors: !!geo.attributes.color }));
        clothes.watch(asset === "scarf_hoodie" ? "scarf" : asset, layer);
      }
    };
    if (cfg.scarf) worn(cfg.hoodie && rigAsset("scarf_hoodie") ? "scarf_hoodie" : "scarf", () => cfg.scarf);
    if (cfg.lanyard) worn("lanyard", (part) => (part === "badge" ? cfg.badge || "#f2f2ee" : cfg.lanyard));
    if (cfg.towel) worn("towel", () => cfg.towel);
    if (cfg.stole) worn("stole", () => cfg.stole);
    if (cfg.apron) worn("apron", () => cfg.apron);
    if (cfg.collar) {
      // clerical collar: a band inside the stand collar of a robe or coat, showing in its V and along its top
      const band = new THREE.Mesh(cached(GEO, "clerical", () => new THREE.CylinderGeometry(0.0575, 0.0575, 0.064, 28, 1, true)), toon(cfg.collar, { side: THREE.DoubleSide }));
      band.position.set(0, 1.424 - Y_CHEST, -0.006);
      upperChest.add(band);
    }
  } else {
  if (cfg.overalls) {
    const m = toon(cfg.overalls);
    skinned(garmentGeometry(vk, V, "tee", ragged), m);
    skinned(garmentGeometry(vk, V, "trousers", ragged), m);
  }
  if (cfg.trousers) {
    const m = toon(cfg.trousers, V.stains && ragged ? { vertexColors: true } : {});
    skinned(garmentGeometry(vk, V, "trousers", ragged), m);
    skinned(garmentGeometry(vk, V, "briefs", false), toon(cfg.trousers));
  }
  if (cfg.shirt) skinned(garmentGeometry(vk, V, "tee", ragged), toon(cfg.shirt, V.stains && ragged ? { vertexColors: true } : {}));
  if (cfg.hoodie) {
    const m = toon(cfg.hoodie);
    skinned(garmentGeometry(vk, V, "hoodie", false), m);
    addHood(upperChest, V, m);
  }
  if (cfg.backpack) addBackpack(upperChest, V, toon(cfg.backpack));
  // (variants A–C have one coat shape: a jacket or robe is drawn as that coat)
  const coatHex = cfg.coat || cfg.robe || cfg.jacket || cfg.dress || cfg.suit;
  if (coatHex) skinned(garmentGeometry(vk, V, "coat", ragged), toon(coatHex));
  if (cfg.vest) skinned(garmentGeometry(vk, V, "vest", false), toon(cfg.vest));
  }
  // (a tie shows on a shirt or in the V of a suit; under a closed coat, jacket, robe or hoodie it is hidden)
  if (cfg.tie && !(V.sdf && (cfg.hoodie || cfg.coat || cfg.jacket || cfg.robe))) {
    const tieGeo = cached(GEO, "tie", () => {
      const s = new THREE.Shape();
      s.moveTo(-0.014, 0);
      s.lineTo(0.014, 0);
      s.lineTo(0.02, -0.03);
      s.lineTo(0.03, -0.17);
      s.lineTo(0, -0.21);
      s.lineTo(-0.03, -0.17);
      s.lineTo(-0.02, -0.03);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
    });
    const tie = new THREE.Mesh(tieGeo, toon(cfg.tie));
    // A shirt described in look has the same chest surface as a uniform shirt.
    const fitted = cfg.outfit || (cinematic && cfg.shirt && !cfg.suit);
    tie.position.set(0, 1.39 - Y_CHEST, fitted ? (cfg.suit ? 0.111 : 0.102) : V.sdf ? 0.072 + (cfg.suit ? 0.006 : 0) : 0.06 * V.bulkZ + 0.008);
    tie.rotation.x = V.sdf ? -0.2 : -0.14;
    tie.castShadow = true;
    upperChest.add(clothes.watch("tie",tie));
  }

  // head
  const R = V.headR;
  const skull = group(head);
  // what hangs from the head (addHeadwear): a group that undoes `follow` of the head's own turn against the upper
  // chest, then leans by `gravity` (at most ~50 degrees) toward the real down — a pure function of the pose
  const hangOn = (pivot, follow, gravity = 0, away = null) => {
    const outward = away ? pivot.clone().normalize() : null;
    const limit = away ? Math.min(away.dot(outward), -0.2) : 0; // never further into the head than at rest
    const local = new THREE.Quaternion();
    const h = new THREE.Object3D();
    h.position.copy(pivot);
    skull.add(h);
    const q = new THREE.Quaternion();
    const ws = new THREE.Quaternion();
    const pull = new THREE.Quaternion();
    const d = new THREE.Vector3();
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3();
    h.updateMatrix = function () {
      q.copy(neckBase.quaternion).multiply(neck.quaternion).multiply(head.quaternion).multiply(skull.quaternion).invert();
      this.quaternion.identity().slerp(q, follow);
      if (gravity > 0) {
        skull.matrixWorld.decompose(p, ws, sc);
        q.copy(ws).multiply(this.quaternion);
        d.copy(_down).applyQuaternion(q);
        const ang = d.angleTo(_down);
        if (ang > 1e-4) {
          _q1.setFromUnitVectors(d, _down);
          let k = gravity * Math.min(1, 0.9 / ang);
          for (let step = 0; step < 5; step++) {
            pull.identity().slerp(_q1, k);
            local.copy(ws).invert().multiply(pull).multiply(q);
            if (!away || d.copy(away).applyQuaternion(local).dot(outward) >= limit) break;
            k *= 0.55;
            if (step === 4) local.copy(this.quaternion);
          }
          this.quaternion.copy(local);
        }
      }
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.matrixWorldNeedsUpdate = true;
    };
    return h;
  };
  const headColor = isZombie ? 0xa7b59c : 0xf7f5ef;
  const zSeed = cinematic && Number.isInteger(cfg.zCrack) && cfg.zCrack >= 0 && cfg.zCrack < 6
    ? cfg.zCrack : Math.floor(hash((cfg.height ?? 1) * 57.3 + (cfg.seed ?? 0)) * 4);
  const headSphere = new THREE.Mesh(
    cached(GEO, `head_${R}`, () => poleSafeSphere(R, 40, 28)),
    soft
      ? softMat(isZombie ? 0xffffff : V.skin, isZombie ? { map: zombieHeadTexture(zSeed, tone ?? "#9cab8e"), roughness: 0.78 } : { roughness: 0.42 }, isZombie ? "undead" : "skin")
      : new THREE.MeshToonMaterial({ color: headColor, emissive: headColor, emissiveIntensity: 0.24, gradientMap: grad })
  );
  headSphere.castShadow = true;
  skull.add(headSphere);
  if (V.hull) {
    skull.add(
      new THREE.Mesh(
        cached(GEO, `hull_${R}_${V.hull}`, () => new THREE.SphereGeometry(R * V.hull, 32, 22)),
        cached(MAT, "hull", () => new THREE.MeshBasicMaterial({ color: 0x0b0d10, side: THREE.BackSide }))
      )
    );
  }
  const expr0 = cfg.expr || (isZombie ? "dead_snarl" : "calm");
  const rich = V.face === "rich";
  let layer, visemeNow, pending = false;
  const mouth = mouthIndex(cfg.zMouth, shared.actorId);
  const staticFace = (expr, level) => richFace(expr, isZombie, clothes.glasses, level, cinematic, null, mouth);
  const portrait = cinematic && !isZombie && createPortrait(staticFace,
    (expr, level, dynamic) => richFace(expr, false, clothes.glasses, level, true, dynamic));
  const faceFor = (expr, level = 0, detail) => portrait
    ? portrait(expr, level, layer, visemeNow, detail) : staticFace(expr, level);
  const initialFace = rich && faceFor(expr0);
  const beardHex = cfg.beard ? cfg.beardColor || (typeof cfg.beard === "string" ? cfg.beard : "#2a2422") : null;
  const faceMat = rich
    ? new THREE.MeshLambertMaterial({
        map: initialFace.map,
        transparent: true,
        depthWrite: false,
        emissive: isZombie ? 0xffffff : 0x000000,
        emissiveMap: initialFace.glow,
        emissiveIntensity: 2.8,
      })
    : null;
  const alignFace = makeFace(skull, R, faceMat);
  if (beardHex && V.sdf) {
    // short jaw beard (cast `beard: "#hex"`; side characters only — the protagonist never has one): a shell round
    // the jaw from ear to ear, under the mouth
    const jaw = new THREE.Mesh(cached(GEO, `jawbeard_${R}`, () => new THREE.SphereGeometry(R * 1.03, 28, 10, Math.PI / 2 - 1.12, 2.24, 0.725 * Math.PI, 0.2 * Math.PI)), toon(beardHex));
    jaw.castShadow = true;
    skull.add(jaw);
  }
  const hat = HEADWEAR.find(k => cfg[k]);
  const headStart = skull.children.length;
  const hairCap = dressHead(skull, cfg, R, toon, hangOn, cinematic);
  if (hat && clothes.loses(hat)) {
    for (const m of skull.children.slice(headStart)) clothes.watch(hat,m);
    const start = skull.children.length;
    // Legacy hand-authored casts may omit hair. An explicit null means bald.
    if (cfg.hair !== null) addHeadwear(skull,{...cfg,hair:cfg.hair ?? "crop",[hat]:null},R,toon,hangOn,cinematic);
    for (const m of skull.children.slice(start)) clothes.watch(hat,m,true);
  }

  // hands + feet
  // sculpted hands (Blender): a fist for the living, a long-fingered claw for the dead; the LEFT hand is
  // authored, the right one is its mirror
  const handMat = () =>
    cached(MAT, `hand_${materialKey}_${isZombie ? flesh : "h"}`, () => {
      if (soft && !isZombie) return softMat(V.skin, { roughness: 0.42, vertexColors: true }, "skin");
      if (soft && cinematic) return softMat(flesh, { vertexColors: true }, "undead");
      const m = skinMat.clone();
      m.vertexColors = true;
      return m;
    });
  // per side: the base hand ("fist" for the living, "claw" for the dead) + whichever other shapes are loaded
  const HAND_BASE = isZombie ? "claw" : "fist";
  const handShapes = { L: null, R: null };
  const groupedHands = shared.groupedHands && !isZombie && V.sdf;
  const hand = (side) => {
    // a part with baked crease shading (the gaps between the fingers) gets the same material with vertex colours on
    const mat = (part, hasColor) => (hasColor ? handMat() : skinMat);
    const g = !groupedHands && V.sdf ? rigAssetMeshes(HAND_BASE, mat) : null;
    if (!g && !groupedHands) return makeHand(V, skinMat, side, isZombie);
    if (g && side === "R") g.scale.x = -1;
    // the other hand shapes hang on the same joint; setHands() shows one of them
    const shapes = groupedHands ? humanHands(side, skinMat) : { [HAND_BASE]: g };
    const all = new THREE.Group();
    shapes[HAND_BASE].visible = true;
    all.add(...Object.values(shapes));
    for (const [shape, asset] of Object.entries(isZombie ? CLAW_SHAPE_ASSETS : HAND_SHAPE_ASSETS)) {
      if (shapes[shape]) continue;
      const m = rigAssetMeshes(asset, mat);
      if (!m) continue;
      if (side === "R") m.scale.x = -1;
      m.visible = false;
      shapes[shape] = m;
      all.add(m);
    }
    handShapes[side] = shapes;
    return all;
  };
  handL.add(hand("L"));
  handR.add(hand("R"));
  const shoeMat = cfg.shoes ? (soft ? softMat(cfg.shoes, { roughness: 0.55 }, "leather") : toon(cfg.shoes)) : inkMat;
  const soleMat = soft ? softMat(new THREE.Color(cfg.shoes ?? V.ink).multiplyScalar(0.4).getHex(), { roughness: 0.8 }, "body") : shoeMat;

  // gear (rig.js createGear): shield on handL, pistol in handR, holster on the pelvis
  let shieldGroup = null;
  let pistolGroup = null;
  let pistolSlide = null;
  let muzzleNode = null;
  let holsterAnchor = null;
  if (cfg.shield || cfg.pistol) {
    const donor = createGear({ shield: cfg.shield, pistol: cfg.pistol }, shared);
    if (donor.shieldGroup) {
      shieldGroup = donor.shieldGroup;
      handL.add(shieldGroup);
    }
    if (donor.pistolGroup) {
      pistolGroup = donor.pistolGroup;
      pistolSlide = donor.pistolSlide;
      muzzleNode = donor.muzzleNode;
      holsterAnchor = donor.holsterAnchor;
      handR.add(pistolGroup);
      pelvis.add(holsterAnchor);
    }
  }

  // the dead: own build (set AFTER the bind, so the skin follows)
  if (isZombie) {
    const side = hash((cfg.height ?? 1) * 91.7 + (cfg.coat ? 3 : 1)) > 0.5 ? 1 : -1;
    neckBase.rotation.x = 0.38;
    skull.rotation.z = side * 0.16;
    (side > 0 ? shoulderL : shoulderR).position.y -= 0.035;
  }

  // Hand shapes — one name for both hands, or { L, R }; nothing = the cast's own `hands`.
  //   the living: fist (default) | open | flat | spread | point | thumb | two | grip | pinch | trigger | cup | grab
  //   the dead:   claw (default) | reach | limp — a body that is down (dead_closed) goes limp by itself
  // The shield hand stays a fist, the hand with the drawn pistol takes the trigger shape; a shape that is not
  // loaded falls back to the base hand.
  let exprNow = cfg.expr || (isZombie ? "dead_snarl" : "calm");
  let talkNow = 0;   // mouth opening 0–3 while speaking (setTalk, speech.js)
  const build = cinematic && (!isZombie || cfg.turned) && (shared.actorId || cfg.build) ? characterBuild(cfg, shared.actorId) : null;
  const relaxed = build && fitBuild(build, stance, upperChest, [
    { shoulderJoint: shoulderL, elbow: elbowL, thigh: hipL, knee: kneeL, ankle: ankleL },
    { shoulderJoint: shoulderR, elbow: elbowR, thigh: hipR, knee: kneeR, ankle: ankleR },
  ]);
  const parts = V.sdf && rigAsset("shoe");
  for (const ankle of [ankleL, ankleR]) {
    ankle.add(parts ? fittedShoe(parts, ankle, shoeMat, soleMat, cfg.crowdMesh) : makeShoe(V, shoeMat));
  }
  let handsWant;
  const shownHands = { L: HAND_BASE, R: HAND_BASE };
  // `settle` (motion core): { L, R } = size of the shown shape (1 = full). A hand shape is a model of its own, so a
  // change of shape cannot be blended — the new shape comes in slightly small and settles over a few frames instead.
  const showHand = (side, want, settle) => {
    const shapes = handShapes[side];
    if (!shapes) return;
    let asked = (typeof want === "string" ? want : want[side]) || HAND_BASE;
    if (isZombie && (asked === "spread" || asked === "flat")) asked = "reach";
    if (side === "L" && shieldGroup && shieldGroup.visible) asked = HAND_BASE;
    if (side === "R" && pistolGroup && pistolGroup.visible && pistolGroup.parent === handR) asked = "trigger";
    const show = Object.hasOwn(shapes, asked) ? asked : HAND_BASE;
    if (groupedHands && show === "link") fingerSkin(shapes.link, side);
    if (shownHands[side] !== show) shapes[shownHands[side]].visible = false;
    shownHands[side] = show;
    const node = shapes[show];
    node.visible = true;
    if (groupedHands)
      for (const mesh of node.children) if (mesh.morphTargetInfluences?.length) mesh.morphTargetInfluences[0] = 0;
    if (settle || node.userData.settled) {
      const k = (settle && settle[side]) || 1;
      node.scale.set(side === "R" ? -k : k, k, k);
      node.userData.settled = k !== 1;
    }
  };
  const setHands = (want, settle = null) => {
    handsWant = want;
    const w = want ?? cfg.hands ?? (isZombie ? null : relaxed) ?? (isZombie && exprNow === "dead_closed" ? "limp" : HAND_BASE);
    showHand("L", w, settle);
    showHand("R", w, settle);
  };
  const getHands = () => ({ ...shownHands });
  const setHandSide = (side, shape, settle = null) => {
    const other = side === "L" ? "R" : "L";
    const previous = typeof handsWant === "string" ? handsWant : handsWant?.[other];
    handsWant = { [other]: previous ?? shownHands[other], [side]: shape };
    showHand(side, handsWant, settle);
  };
  // the pistol sits in the trigger hand: grip through the three closed fingers, trigger guard at the index
  const pistolGrip = pistolGroup && handShapes.R && handShapes.R.trigger ? [0.012, -0.071, 0.06] : null;
  if (pistolGrip && pistolGroup.parent === handR) pistolGroup.position.set(pistolGrip[0], pistolGrip[1], pistolGrip[2]);
  setHands();
  // wrists: pose keys wristL / wristR = [x, y, z] (rad) on the hand joint — y turns the palm about the forearm,
  // z bends the hand toward its palm / its back, x tilts it toward the thumb / the little finger
  const setWrists = (l, r) => {
    handL.rotation.set(l ? l[0] : 0, l ? l[1] : 0, l ? l[2] : 0);
    handR.rotation.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0);
  };

  root.scale.setScalar(figureScale(height, V));
  const shoeZ = (V.shoe || [0, 0, 0.108])[2];
  Object.assign(shadowFig, {
    root, pelvis, upperChest, head, shoulderL, elbowL, handL, shoulderR, elbowR, handR,
    hipL, kneeL, ankleL, hipR, kneeR, ankleR,
    footSpan: parts ? [-SHOE.footBack, SHOE.footFwd] : [shoeZ * 0.46 - shoeZ, shoeZ * 0.46 + shoeZ],
  });

  return {
    root, shadow, pelvis, lowerSpine, upperChest, torso: upperChest, chestAnchor, neck, head, faceMat, alignFace, isZombie,
    shoulderL, elbowL, handL, shoulderR, elbowR, handR,
    hipL, kneeL, ankleL, hipR, kneeR, ankleR,
    shieldGroup, pistolGroup, pistolSlide, holsterAnchor, muzzleNode,
    mountMeta: {
      // Rig D sleeve thickness mirrors the long cuffs in skinmesh.js.
      wristRadius: V.arm[2] + (cfg.hoodie && !isZombie ? 0.008
        : cfg.jacket || cfg.coat || cfg.suit || cfg.robe || cfg.sleeves === "long" ? 0.02 : 0),
      hasBackpack: !!cfg.backpack,
      packKind: cfg.pack || (cfg.backpack ? "backpack" : null),
      coat: !!(cfg.coat || cfg.robe),
      jacket: !!(cfg.jacket || cfg.hoodie || cfg.vest || cfg.suit),
    },
    build,
    rig: `v3${vk}`,
    // Pooled figures change owners. Only the rigid, single-mesh crowd cuts can be swapped.
    setCrowdHair({ hair, hairColor }) {
      if (!cinematic || !hairCap || !["crop", "bob", "messy_zombie"].includes(hair)) return;
      hairCap.geometry = filmCap(hair, R, hairCap.material);
      hairCap.material.color.set(hairColor);
    },
    setHands,
    getHands,
    get requestedHands() { return handsWant; },
    handShape: (side, shape) => handShapes[side]?.[shape],
    setHandSide,
    setWrists,
    pistolGrip,
    setLife(state) {
      this.setExpr(exprNow, { ...layer, acting: state.acting, blink: state.blink, gazeX: state.gazeX, gazeY: state.gazeY });
    },
    setExpr(expr, controls) {
      layer = controls;
      if (expr !== exprNow) {
        exprNow = expr;
        // Only the dead select a different default hand from the expression.
        if (!groupedHands) setHands(handsWant);
      }
      if (!pending) this.finishPortrait("full");
    },
    applyWardrobe(t) {
      if (clothes.apply(t)) {
        if (portrait) portrait.invalidate();
        this.finishPortrait("full");
      }
    },
    beginPortrait() { pending = !!portrait; },
    get portraitPending() { return pending; },
    get speaking() { return !!(visemeNow || talkNow); },
    finishPortrait(detail) {
      pending = false;
      if (detail === "hidden") return;
      const f = faceFor(exprNow, talkNow, detail);
      const tex = f.map;
      if (faceMat.map !== tex) {
        if (f && f.glow) faceMat.emissiveMap = f.glow;
        faceMat.map = tex;
        faceMat.needsUpdate = true;
      }
    },
    /** mouth opening 0–3 while speaking (speech.js): the face keeps the expression's brows, lids and eyes and only the
     *  mouth moves (the drawn face of variant D, the ink face of the others); the dead ignore it. The director calls it
     *  after the expression on every frame of an actor that speaks in the scene. */
    setTalk(level, viseme = null) {
      const k = isZombie ? 0 : Math.max(0, Math.min(3, Math.round(level || 0)));
      const next = cinematic && !isZombie ? viseme : null;
      if (k === talkNow && next === (visemeNow ?? null)) return;
      visemeNow = next;
      talkNow = k;
      this.setExpr(exprNow, layer);
    },
    turnFace(expr, pale) {
      pending = false;
      if (expr) return richFace(expr, true, clothes.glasses, 0, cinematic, null, mouth);
      return faceFor(cinematic && pale && exprNow !== "dead_closed" ? "infected" : exprNow, talkNow);
    },
    get exprNow() { return exprNow; },
  };
}
export { richFace }; // (turn.js, 2026-12-10: the dead face on a living figure that turns on screen)
