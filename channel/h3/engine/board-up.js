// Wave 7 board-up & moving colliders (2026-12-11, docs/h3-wave7-survival-plan.md §3 SA4):
//   - board_up prefab: horizontal boards + nails appear at their nail times on an opening, matching
//     fx-break.js `addBoards` geometry (len = w + 0.3, bh = 0.16, bt = 0.03, y/tilt/side) so fx-break
//     can tear the exact same boards down later; pure function of t (seek-safe, seeded deterministic).
//   - Hero-set state helpers: persist boarded openings & tipped furniture across later scenes of a place
//     via <ep>/h3/sets/<site>__<place>.state.json (`{ remove, add, boardedOpenings }`).
//   - Moving colliders & `tipped_furniture` prefab: time-keyed / tipping rigid furniture whose world
//     collider (AABB / OBB in ctx.colliders) updates seek-safely on `update(t)` so a tipped cabinet
//     blocks a doorway from the moment it tips.
import * as THREE from "../vendor/three.module.js";

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function smooth01(x) {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str ?? "board_up");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 1;
}

function makeRnd(seed) {
  let s = (typeof seed === "number" ? (seed >>> 0) : hashSeed(seed)) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function lerpR(rnd, a, b) {
  return a + (b - a) * rnd();
}

function sideSign(foot, nrm, from) {
  if (!from) return 1;
  const fx = from[0] - foot.x;
  const fz = (from.length >= 3 ? from[2] : from[1]) - foot.z;
  return fx * nrm.x + fz * nrm.z >= 0 ? -1 : 1;
}

function resolveColorRgb(col, fallback = [0.45, 0.32, 0.2]) {
  if (Array.isArray(col) && col.length >= 3) return col;
  if (typeof col === "number") {
    return [((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255];
  }
  if (typeof col === "string") {
    const n = parseInt(col.replace("#", ""), 16);
    if (!Number.isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  return fallback;
}

function makeMat(ctx, colorInt, opts = {}) {
  if (ctx?.toonMat) return ctx.toonMat({ color: colorInt, ...opts });
  return new THREE.MeshStandardMaterial({ color: colorInt, roughness: 0.85, ...opts });
}

function normalizeNailTimes(rawNails, nB, boardAtT, idx) {
  if (Array.isArray(rawNails) && rawNails.length) {
    if (Array.isArray(rawNails[0])) {
      return (rawNails[idx] || [boardAtT, boardAtT + 0.3]).slice().sort((a, b) => a - b);
    }
    if (rawNails.length === nB) return [rawNails[idx]];
    const per = Math.max(1, Math.ceil(rawNails.length / nB));
    const slice = rawNails.slice(idx * per, (idx + 1) * per);
    if (slice.length) return slice.slice().sort((a, b) => a - b);
  }
  return boardAtT <= 0 ? [0, 0] : [boardAtT, +(boardAtT + 0.32).toFixed(3)];
}

/**
 * Resolve deterministic board & nail placement matching `fx-break.js` `addBoards` geometry:
 *   len = w + 0.3, bh = boardH ?? 0.16, bt = 0.03, offset = 0.06 + bt / 2 along `out`.
 * Supports both:
 *   - `boards: [{ atT, y?, tilt?, nails?: [t, ...], side?, color?, breakAt? }]`
 *   - flat `{ at: [x, y, z] | [x, z], w, h, yaw, n, times, nails, color, side, ground, boardH }`
 */
export function resolveBoardUpLayout(sp) {
  const w = sp.w ?? 1.1;
  const h = sp.h ?? 2.0;
  const yawDeg = sp.yaw ?? (sp.rotY != null ? sp.rotY / DEG : 0);
  const yaw = sp.rotY ?? yawDeg * DEG;
  const ground = sp.ground ?? 0;
  const rawAt = sp.at || sp.pos || [0, ground, 0];
  const at = rawAt.length >= 3 ? [rawAt[0], rawAt[1], rawAt[2]] : [rawAt[0], ground, rawAt[1]];
  const foot = new THREE.Vector3(at[0], at[1], at[2]);
  const nrm = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const defaultSign = sp.side ?? sideSign(foot, nrm, sp.from);
  const len = w + 0.3;
  const bh = sp.boardH ?? 0.16;
  const bt = 0.03;
  const baseCol = resolveColorRgb(sp.color);
  const hasExplicit = Array.isArray(sp.boards) && sp.boards.length > 0;
  const nB = hasExplicit ? sp.boards.length : Math.max(1, sp.n ?? (Array.isArray(sp.times) ? sp.times.length : 3));
  const seed = sp.seed ?? `${sp.id || "board_up"}:${at[0].toFixed(2)}:${at[2].toFixed(2)}:${w.toFixed(2)}`;
  const rnd = makeRnd(seed);

  const boards = [];
  for (let i = 0; i < nB; i++) {
    const defY = at[1] + h * (0.22 + (0.62 * (i + 0.5)) / nB) + lerpR(rnd, -0.05, 0.05);
    const defTilt = lerpR(rnd, -0.14, 0.14);
    const shade = lerpR(rnd, 0.85, 1.15);
    const b = hasExplicit ? sp.boards[i] || {} : {};
    const y = b.y ?? defY;
    const tilt = b.tilt ?? defTilt;
    const sign = b.side ?? defaultSign;
    const out = nrm.clone().multiplyScalar(sign);
    const atT = b.atT ?? b.t ?? (Array.isArray(sp.times) ? sp.times[Math.min(i, sp.times.length - 1)] : (sp.t ?? 0) + i * 0.03);
    const breakAt = b.breakAt ?? (Array.isArray(sp.hits) ? sp.hits[i] ?? null : null);
    const nails = Array.isArray(b.nails) && b.nails.length
      ? b.nails.slice().sort((a, c) => a - c)
      : normalizeNailTimes(sp.nails, nB, atT, i);
    const colRgb = b.color ? resolveColorRgb(b.color) : baseCol.map((v) => clamp(v * shade, 0, 1));

    const center = foot.clone().setY(y).addScaledVector(out, 0.06 + bt / 2);
    const nailLocalXs = nails.length === 1
      ? [0]
      : nails.map((_, ni) => -w * 0.42 + ((w * 0.84) * ni) / (nails.length - 1));
    const nailSpecs = nails.map((nt, ni) => ({
      t: nt,
      lx: nailLocalXs[ni],
      ly: (ni % 2 ? 1 : -1) * 0.012,
      lz: sign * (bt / 2),
      dirSign: sign,
    }));

    boards.push({
      index: i,
      atT,
      breakAt,
      y,
      tilt,
      side: sign,
      len,
      bh,
      bt,
      center: center.toArray(),
      colorRgb: colRgb,
      nails: nailSpecs,
    });
  }

  return { at, w, h, yaw, yawDeg, len, bh, bt, defaultSign, boards };
}

/**
 * Compute world-space tight OBB (aligned to `yaw`) & AABB for a local box `[min..max]` transformed by `(pos, quat)`.
 */
export function computeTransformedBBox(localMin, localMax, pos, quat, yaw = 0) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const p = new THREE.Vector3();
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let lMinX = Infinity, lMaxX = -Infinity;
  let lMinZ = Infinity, lMaxZ = -Infinity;

  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        p.set(
          ix ? localMax[0] : localMin[0],
          iy ? localMax[1] : localMin[1],
          iz ? localMax[2] : localMin[2]
        ).applyQuaternion(quat).add(pos);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;

        // Rotate into yaw-aligned horizontal axes (inverse of city/colliders yaw convention)
        const dx = p.x - pos.x;
        const dz = p.z - pos.z;
        const lx = dx * cy - dz * sy;
        const lz = dx * sy + dz * cy;
        if (lx < lMinX) lMinX = lx;
        if (lx > lMaxX) lMaxX = lx;
        if (lz < lMinZ) lMinZ = lz;
        if (lz > lMaxZ) lMaxZ = lz;
      }
    }
  }

  const lcx = (lMinX + lMaxX) * 0.5;
  const lcz = (lMinZ + lMaxZ) * 0.5;
  const cx = pos.x + lcx * cy + lcz * sy;
  const cz = pos.z - lcx * sy + lcz * cy;
  const cyMid = (minY + maxY) * 0.5;
  return {
    aabbCenter: [(minX + maxX) * 0.5, cyMid, (minZ + maxZ) * 0.5],
    aabbSize: [maxX - minX, maxY - minY, maxZ - minZ],
    obbCenter: [cx, cyMid, cz],
    obbHalf: [(lMaxX - lMinX) * 0.5, (maxY - minY) * 0.5, (lMaxZ - lMinZ) * 0.5],
    yaw,
  };
}

function evalKeyedTransform(keys, t, basePos, baseRot) {
  const sorted = keys.slice().sort((a, b) => a.t - b.t);
  const p0 = sorted[0];
  if (t <= p0.t) {
    return {
      pos: p0.pos ? [...p0.pos] : [...basePos],
      rot: [p0.rotX ?? baseRot[0], p0.rotY ?? baseRot[1], p0.rotZ ?? baseRot[2]],
    };
  }
  const pn = sorted[sorted.length - 1];
  if (t >= pn.t) {
    return {
      pos: pn.pos ? [...pn.pos] : [...basePos],
      rot: [pn.rotX ?? baseRot[0], pn.rotY ?? baseRot[1], pn.rotZ ?? baseRot[2]],
    };
  }
  let lo = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].t && t <= sorted[i + 1].t) {
      lo = i;
      break;
    }
  }
  const a = sorted[lo];
  const b = sorted[lo + 1];
  const raw = (t - a.t) / Math.max(1e-5, b.t - a.t);
  const k = b.ease === "linear" ? raw : smooth01(raw);
  const ap = a.pos || basePos;
  const bp = b.pos || ap;
  const ar = [a.rotX ?? baseRot[0], a.rotY ?? baseRot[1], a.rotZ ?? baseRot[2]];
  const br = [b.rotX ?? ar[0], b.rotY ?? ar[1], b.rotZ ?? ar[2]];
  return {
    pos: [ap[0] + (bp[0] - ap[0]) * k, ap[1] + (bp[1] - ap[1]) * k, ap[2] + (bp[2] - ap[2]) * k],
    rot: [ar[0] + (br[0] - ar[0]) * k, ar[1] + (br[1] - ar[1]) * k, ar[2] + (br[2] - ar[2]) * k],
  };
}

function evalPathTransform(path, t, basePos, baseRotY) {
  const sorted = path.slice().sort((a, b) => a[0] - b[0]);
  const n = sorted.length;
  if (t <= sorted[0][0]) {
    const s = sorted[0];
    return { pos: [s[1] ?? basePos[0], s[2] ?? basePos[1], s[3] ?? basePos[2]], rot: [s[5] ?? 0, s[4] ?? baseRotY, s[6] ?? 0] };
  }
  if (t >= sorted[n - 1][0]) {
    const s = sorted[n - 1];
    return { pos: [s[1] ?? basePos[0], s[2] ?? basePos[1], s[3] ?? basePos[2]], rot: [s[5] ?? 0, s[4] ?? baseRotY, s[6] ?? 0] };
  }
  let lo = 0;
  while (lo + 1 < n && sorted[lo + 1][0] <= t) lo++;
  const a = sorted[lo];
  const b = sorted[lo + 1];
  const k = (t - a[0]) / Math.max(1e-5, b[0] - a[0]);
  let dy = (b[4] ?? baseRotY) - (a[4] ?? baseRotY);
  dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
  return {
    pos: [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k],
    rot: [(a[5] ?? 0) + ((b[5] ?? 0) - (a[5] ?? 0)) * k, (a[4] ?? baseRotY) + dy * k, (a[6] ?? 0) + ((b[6] ?? 0) - (a[6] ?? 0)) * k],
  };
}

/**
 * Evaluate a seek-safe furniture transform (static pos/rotY + optional `tip`, `keys`, or `path`) at time `t`.
 * When `tip` is present, pivots cleanly around the bottom edge toward `tip.dir` so the furniture never dips
 * below the floor while falling onto its side.
 */
export function evalTransformSchedule(sp, t, localMin, localMax) {
  const basePos = sp.pos || [0, 0, 0];
  const baseRotY = sp.rotY ?? (sp.yaw != null ? (sp.deg === false ? sp.yaw : sp.yaw * DEG) : 0);

  if (Array.isArray(sp.keys) && sp.keys.length) {
    const tr = evalKeyedTransform(sp.keys, t, basePos, [sp.rotX ?? 0, baseRotY, sp.rotZ ?? 0]);
    const pos = new THREE.Vector3(...tr.pos);
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tr.rot[0], tr.rot[1], tr.rot[2], "YXZ"));
    return { pos, quat, yaw: tr.rot[1] };
  }

  if (Array.isArray(sp.path) && sp.path.length) {
    const tr = evalPathTransform(sp.path, t, basePos, baseRotY);
    const pos = new THREE.Vector3(...tr.pos);
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tr.rot[0], tr.rot[1], tr.rot[2], "YXZ"));
    return { pos, quat, yaw: tr.rot[1] };
  }

  const pos = new THREE.Vector3(...basePos);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(UP, baseRotY);
  if (!sp.tip) {
    return { pos, quat: qYaw, yaw: baseRotY };
  }

  const tip = sp.tip;
  const t0 = tip.t0 ?? 0;
  const t1 = Math.max(t0 + 0.05, tip.t1 ?? t0 + 0.65);
  // Ease in faster (gravity acceleration toward impact)
  const raw = clamp((t - t0) / (t1 - t0), 0, 1);
  const k = tip.ease === "linear" ? raw : raw * raw * (2 - raw);
  const angle = (tip.angle ?? Math.PI / 2) * k;

  // Determine local edge to pivot around
  let side = typeof tip.dir === "string" ? tip.dir : "+z";
  if (Array.isArray(tip.dir)) {
    const dx = tip.dir[0];
    const dz = tip.dir.length >= 3 ? tip.dir[2] : tip.dir[1];
    const cosY = Math.cos(baseRotY);
    const sinY = Math.sin(baseRotY);
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;
    side = Math.abs(lx) > Math.abs(lz) ? (lx >= 0 ? "+x" : "-x") : (lz >= 0 ? "+z" : "-z");
  }
  if (side === "fwd") side = "+z";
  else if (side === "back") side = "-z";
  else if (side === "left") side = "+x";
  else if (side === "right") side = "-x";

  const pivotLocal = new THREE.Vector3(
    side === "+x" ? localMax[0] : side === "-x" ? localMin[0] : 0,
    localMin[1],
    side === "+z" ? localMax[2] : side === "-z" ? localMin[2] : 0
  );
  const axisLocal = side === "+z" || side === "-z" ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const signedAngle = side === "+z" || side === "+x" ? (side === "+x" ? -angle : angle) : (side === "-z" ? -angle : angle);
  const qTipLocal = new THREE.Quaternion().setFromAxisAngle(axisLocal, signedAngle);
  const quat = qYaw.clone().multiply(qTipLocal);

  // Keep bottom pivot edge anchored on floor while rotating origin
  const rotatedPivotOffset = pivotLocal.clone().applyQuaternion(qTipLocal);
  const deltaLocal = pivotLocal.clone().sub(rotatedPivotOffset).applyQuaternion(qYaw);
  pos.add(deltaLocal);

  if (Array.isArray(tip.slide)) {
    const sk = smooth01(raw);
    pos.x += (tip.slide[0] ?? 0) * sk;
    pos.z += (tip.slide[1] ?? 0) * sk;
  }

  return { pos, quat, yaw: baseRotY };
}

/**
 * Attach a seek-safe moving collider to `worldColliders` (`colliders.js`) from a schedule spec.
 * Updates `colliders.setObb` or `colliders.setBox` cleanly on every `update(t)`.
 */
export function createMovingCollider(colliders, id, spec) {
  const localMin = spec.localMin || [-(spec.size?.[0] ?? 0.5) * 0.5, 0, -(spec.size?.[2] ?? 0.5) * 0.5];
  const localMax = spec.localMax || [(spec.size?.[0] ?? 0.5) * 0.5, spec.size?.[1] ?? 1.0, (spec.size?.[2] ?? 0.5) * 0.5];
  const kind = spec.colliderKind || "solid";

  function update(t, overrideTransform = null) {
    if (!colliders || spec.collider === false) return null;
    if ((spec.showAt != null && t < spec.showAt) || (spec.hideAt != null && t >= spec.hideAt)) {
      colliders.map?.delete(id);
      return null;
    }
    const tr = overrideTransform || evalTransformSchedule(spec, t, localMin, localMax);
    const box = computeTransformedBBox(localMin, localMax, tr.pos, tr.quat, tr.yaw);
    if (kind === "surface") {
      colliders.setBox(id, box.aabbCenter, box.aabbSize, "surface");
    } else if (Math.abs(box.yaw) > 0.01) {
      colliders.setObb(id, box.obbCenter, box.obbHalf, box.yaw);
    } else {
      colliders.setBox(id, box.aabbCenter, box.aabbSize, "solid");
    }
    return box;
  }

  return { id, update };
}

/**
 * Pure helper: convert a `board_up` prefab descriptor into an `addBoards`-compatible `fx-break` spec,
 * matching exact positions, sizes, tilts and side.
 */
export function toFxBreakBoardsSpec(sp) {
  const layout = resolveBoardUpLayout(sp);
  return {
    kind: "boards",
    at: layout.at,
    w: layout.w,
    h: layout.h,
    yaw: layout.yawDeg,
    n: layout.boards.length,
    side: layout.defaultSign,
    color: sp.color || [0.45, 0.32, 0.2],
  };
}

/**
 * Pure helper for hero-set state persistence (`<ep>/h3/sets/<site>__<place>.state.json`):
 * converts a `board_up` spec (or runtime prefab) into a settled state prefab (`atT = 0`, nails at `0`)
 * so later scenes at the same place keep the boarded opening automatically when `dressStage` loads state.
 */
export function boardedOpeningStatePrefab(sp, { id = null, settledAt = Infinity } = {}) {
  const layout = resolveBoardUpLayout(sp);
  const kept = layout.boards.filter((b) => b.atT <= settledAt && (b.breakAt == null || b.breakAt > settledAt));
  if (!kept.length) return null;
  return {
    id: id || sp.id || `board_up_${Math.round(layout.at[0] * 10)}_${Math.round(layout.at[2] * 10)}`,
    type: "board_up",
    at: layout.at,
    w: layout.w,
    h: layout.h,
    yaw: layout.yawDeg,
    side: layout.defaultSign,
    color: sp.color || [0.45, 0.32, 0.2],
    boardH: layout.bh,
    cut: sp.cut || "keep",
    ...(sp.on ? { on: sp.on } : {}),
    boards: kept.map((b) => ({
      atT: 0,
      y: +b.y.toFixed(4),
      tilt: +b.tilt.toFixed(4),
      side: b.side,
      nails: b.nails.map(() => 0),
    })),
  };
}

/**
 * Pure helper: extract settled `board_up` prefabs from a scene's `world.prefabs` at `atTime` (e.g. scene duration).
 */
export function extractBoardedOpenings(prefabs = [], atTime = Infinity) {
  const out = [];
  for (const sp of prefabs) {
    if (!sp || sp.type !== "board_up") continue;
    const settled = boardedOpeningStatePrefab(sp, { settledAt: atTime });
    if (settled) out.push(settled);
  }
  return out;
}

/**
 * Pure helper: merge newly boarded openings into a hero-set episode state JSON object
 * (`{ remove: [...], add: [...], boardedOpenings: [...] }`) without mutating inputs.
 */
export function mergeBoardedOpeningsState(state = {}, openings = []) {
  const add = Array.isArray(state.add) ? state.add.slice() : [];
  const boardedOpenings = Array.isArray(state.boardedOpenings) ? state.boardedOpenings.slice() : [];
  for (const raw of openings) {
    if (!raw) continue;
    const prefab = raw.type === "board_up" && Array.isArray(raw.boards) && raw.boards.every((b) => b.atT === 0)
      ? raw
      : boardedOpeningStatePrefab(raw);
    if (!prefab) continue;
    const idxAdd = add.findIndex((p) => p && p.id === prefab.id);
    if (idxAdd >= 0) add[idxAdd] = prefab;
    else add.push(prefab);

    const summary = {
      id: prefab.id,
      at: prefab.at,
      w: prefab.w,
      h: prefab.h,
      yaw: prefab.yaw,
      side: prefab.side,
      n: prefab.boards.length,
    };
    const idxMeta = boardedOpenings.findIndex((o) => o && o.id === prefab.id);
    if (idxMeta >= 0) boardedOpenings[idxMeta] = summary;
    else boardedOpenings.push(summary);
  }
  return {
    remove: Array.isArray(state.remove) ? state.remove.slice() : [],
    ...state,
    add,
    boardedOpenings,
  };
}

/**
 * Pure helper: persist a tipped/pushed furniture piece into hero-set state at `atTime` so it stays
 * lying across the doorway in later scenes of the same place.
 */
export function tippedFurnitureStatePrefab(sp, { id = null, atTime = Infinity } = {}) {
  const size = sp.size || [0.47, 1.3, 0.62];
  const localMin = [-size[0] * 0.5, 0, -size[2] * 0.5];
  const localMax = [size[0] * 0.5, size[1], size[2] * 0.5];
  const tr = evalTransformSchedule(sp, atTime, localMin, localMax);
  const e = new THREE.Euler().setFromQuaternion(tr.quat, "YXZ");
  return {
    ...sp,
    id: id || sp.id || `tipped_${Math.round(tr.pos.x * 10)}_${Math.round(tr.pos.z * 10)}`,
    type: "tipped_furniture",
    tip: undefined,
    keys: [
      {
        t: 0,
        pos: [+tr.pos.x.toFixed(4), +tr.pos.y.toFixed(4), +tr.pos.z.toFixed(4)],
        rotX: +e.x.toFixed(4),
        rotY: +e.y.toFixed(4),
        rotZ: +e.z.toFixed(4),
      },
    ],
  };
}

export const BOARD_UP_PREFABS = {
  board_up(ctx, sp) {
    const layout = resolveBoardUpLayout(sp);
    const root = new THREE.Group();
    root.name = sp.id || "board_up";
    ctx.scene.add(root);

    const Qyaw = new THREE.Quaternion().setFromAxisAngle(UP, layout.yaw);
    const nailMat = makeMat(ctx, 0x2b3036);
    const nailGeo = new THREE.CylinderGeometry(0.005, 0.004, 0.022, 6);
    const headGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.004, 8);
    nailGeo.rotateX(Math.PI / 2);
    headGeo.rotateX(Math.PI / 2);

    const boardEntries = [];
    const nailEntries = [];

    for (const b of layout.boards) {
      const col = new THREE.Color(b.colorRgb[0], b.colorRgb[1], b.colorRgb[2]);
      const mat = makeMat(ctx, col.getHex());
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.len, b.bh, b.bt), mat);
      const Qb = Qyaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, b.tilt));
      mesh.position.set(...b.center);
      mesh.quaternion.copy(Qb);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = b.atT <= 0;
      root.add(mesh);

      const boardNails = [];
      for (const ns of b.nails) {
        const ng = new THREE.Group();
        const shaft = new THREE.Mesh(nailGeo, nailMat);
        const head = new THREE.Mesh(headGeo, nailMat);
        shaft.position.z = -ns.dirSign * 0.008;
        head.position.z = ns.dirSign * 0.003;
        ng.add(shaft, head);
        ng.position.set(ns.lx, ns.ly, ns.lz);
        ng.visible = ns.t <= 0;
        mesh.add(ng);
        const nEntry = { group: ng, spec: ns };
        boardNails.push(nEntry);
        nailEntries.push(nEntry);
      }

      boardEntries.push({ mesh, spec: b, nails: boardNails });
    }

    const cid = sp.id || `board_up_${Math.round(layout.at[0] * 10)}_${Math.round(layout.at[2] * 10)}`;
    const colThick = Math.max(0.14, layout.bt + 0.12);
    const colPos = [
      layout.at[0] + Math.sin(layout.yaw) * layout.defaultSign * (0.06 + layout.bt * 0.5),
      layout.at[1] + layout.h * 0.5,
      layout.at[2] + Math.cos(layout.yaw) * layout.defaultSign * (0.06 + layout.bt * 0.5),
    ];

    function activeCountAt(t) {
      let n = 0;
      for (const be of boardEntries) {
        const on = t >= be.spec.atT && (be.spec.breakAt == null || t < be.spec.breakAt);
        if (on) n++;
      }
      return n;
    }

    function update(t) {
      let active = 0;
      for (const be of boardEntries) {
        const on = t >= be.spec.atT && (be.spec.breakAt == null || t < be.spec.breakAt);
        be.mesh.visible = on;
        if (on) active++;
        for (const ne of be.nails) {
          const nailOn = on && t >= ne.spec.t;
          ne.group.visible = nailOn;
          if (nailOn) {
            const drive = clamp((t - ne.spec.t) / 0.06, 0, 1);
            const proud = (1 - drive) * 0.014 + 0.003;
            ne.group.position.z = ne.spec.dirSign * (be.spec.bt * 0.5 + proud);
          }
        }
      }
      if (ctx.colliders && sp.collider !== false) {
        if (active > 0) {
          if (Math.abs(layout.yaw) > 0.01) {
            ctx.colliders.setObb(cid, colPos, [layout.len * 0.5, layout.h * 0.5, colThick * 0.5], layout.yaw);
          } else {
            ctx.colliders.setBox(cid, colPos, [layout.len, layout.h, colThick], "solid");
          }
        } else {
          ctx.colliders.map?.delete(cid);
        }
      }
    }

    update(0);
    return {
      group: root,
      layout,
      boards: boardEntries,
      nails: nailEntries,
      activeAt: activeCountAt,
      toFxBreakSpec: () => toFxBreakBoardsSpec(sp),
      toStatePrefab: (opts) => boardedOpeningStatePrefab(sp, opts),
      update,
    };
  },

  tipped_furniture(ctx, sp) {
    let group;
    let item = null;
    let localMin = [-(sp.size?.[0] ?? 0.47) * 0.5, 0, -(sp.size?.[2] ?? 0.62) * 0.5];
    let localMax = [(sp.size?.[0] ?? 0.47) * 0.5, sp.size?.[1] ?? 1.3, (sp.size?.[2] ?? 0.62) * 0.5];

    if (ctx.itemsApi && ctx.itemKit && (sp.item || sp.variant)) {
      const itemId = sp.item || "furniture";
      const params = sp.params || (sp.variant ? { variant: sp.variant, state: sp.state || "new" } : {});
      item = ctx.itemsApi.makeItem(ctx.itemKit, itemId, {
        params,
        pose: sp.pose || {},
        lod: sp.lod ?? 0,
        toonGrad: ctx.toonGrad,
      });
      group = item.group;
      const b = item.result?.bbox || item.result?.r?.bbox;
      if (b) {
        localMin = [...b.min];
        localMax = [...b.max];
      }
    } else {
      group = new THREE.Group();
      const [w, h, d] = sp.size || [0.47, 1.3, 0.62];
      const mat = makeMat(ctx, sp.color ?? 0x5c6468);
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      box.position.y = h * 0.5;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);
      localMin = [-w * 0.5, 0, -d * 0.5];
      localMax = [w * 0.5, h, d * 0.5];
    }

    const scale = sp.scale ?? 1;
    if (scale !== 1) {
      group.scale.setScalar(scale);
      localMin = localMin.map((v) => v * scale);
      localMax = localMax.map((v) => v * scale);
    }
    group.name = sp.id || "tipped_furniture";
    ctx.scene.add(group);

    const cid = sp.id || `tipped_furniture_${Math.round((sp.pos?.[0] ?? 0) * 10)}_${Math.round((sp.pos?.[2] ?? 0) * 10)}`;
    const movingCollider = createMovingCollider(ctx.colliders, cid, { ...sp, localMin, localMax });

    function update(t) {
      const tr = evalTransformSchedule(sp, t, localMin, localMax);
      group.position.copy(tr.pos);
      group.quaternion.copy(tr.quat);
      if (item && sp.joints && ctx.itemsApi) {
        ctx.itemsApi.evalItemJoints(item, sp.joints, t);
      }
      movingCollider.update(t, tr);
    }

    update(0);
    return {
      group,
      item,
      collider: movingCollider,
      toStatePrefab: (opts) => tippedFurnitureStatePrefab({ ...sp, size: [localMax[0] - localMin[0], localMax[1] - localMin[1], localMax[2] - localMin[2]] }, opts),
      update,
    };
  },
};
