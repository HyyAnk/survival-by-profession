// H3 — a thing carried by TWO (wave 4, roadmap row 35, 2026-12-10): a stretcher, a crate, a beam. Its two grips follow two
// pairs of hands (or one hand each); pure in t, plain node (no DOM). The director draws it (`createPairProps`, at the end).
//
//   scene.pairProps: [{ id, type: "stretcher" | "crate" | "beam", size: [length, width, height] (m), color,
//     by: [{ actor, grip: "hands" | "handL" | "handR", at: [x, y, z] }, { … }],   at = that grip's point on the thing,
//                                                                                  in its own frame (x along its length)
//     t0, t1,          the carry: before t0 / after t1 it stays as it was at t0 / t1 (`floor: true` = set on the floor)
//     floor: true }]
// The thing's long axis runs from grip 0 to grip 1 (it may tilt when one end is higher), its up is the world's up made
// square to that axis. The two grips are a fixed distance apart: if the bearers stand further apart / closer than that,
// the thing takes the middle and each grip misses its hands by half the difference — `gaps` (m) says by how much.
// `showAt` / `hideAt` (s, optional) as on actors. Drawn by the director through `createPairProps` (end of this file).
import * as THREE from "../vendor/three.module.js";
import { evalTrack, worldJoints } from "./motion-track.js";

const V3 = THREE.Vector3;
const Q4 = THREE.Quaternion;
const DEFAULTS = {
  stretcher: { size: [2.1, 0.56, 0.12], color: "#4f6a4a" },
  crate: { size: [0.62, 0.48, 0.42], color: "#7a5a36" },
  beam: { size: [3.2, 0.14, 0.14], color: "#8a6a44" },
};

const gripPoint = (J, g) => (g === "handL" ? J.haLP.clone() : g === "handR" ? J.haRP.clone() : J.haLP.clone().lerp(J.haRP, 0.5));

/**
 * The thing at t: { pos, quat (world), corners: [8 V3] (its box), gaps: [g0, g1] (m), held } — `jointsOf(actor, t)` = that
 * actor's world joints as drawn (worldJoints of the final evalTrack).
 */
export function pairPropAt(spec, t, jointsOf) {
  const d = DEFAULTS[spec.type] || DEFAULTS.crate;
  const size = spec.size || d.size;
  const tt = spec.t0 != null && t < spec.t0 ? spec.t0 : spec.t1 != null && t > spec.t1 ? spec.t1 : t;
  const held = tt === t;
  const [b0, b1] = spec.by || [];
  if (!b0 || !b1) return null;
  const J0 = jointsOf(b0.actor, tt), J1 = jointsOf(b1.actor, tt);
  if (!J0 || !J1) return null;
  const p0 = gripPoint(J0, b0.grip), p1 = gripPoint(J1, b1.grip);
  const a0 = new V3(...(b0.at || [-size[0] / 2, 0, 0])), a1 = new V3(...(b1.at || [size[0] / 2, 0, 0]));
  // the frame: x from grip 0 to grip 1, y = up made square to it, z = x × y
  const x = p1.clone().sub(p0);
  const span = x.length();
  x.normalize();
  const y = new V3(0, 1, 0).addScaledVector(x, -x.y).normalize();
  const z = new V3().crossVectors(x, y);
  // (the grips' own line in the thing's frame may not run along its x: turn it so it does)
  const la = a1.clone().sub(a0);
  const local = new Q4().setFromUnitVectors(new V3(1, 0, 0), la.clone().normalize());
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  const quat = new Q4().setFromRotationMatrix(m).multiply(local.invert());
  const midW = p0.clone().lerp(p1, 0.5);
  const midL = a0.clone().lerp(a1, 0.5).applyQuaternion(quat);
  const pos = midW.sub(midL);
  if (!held && spec.floor) pos.y += -Math.min(...boxCorners(size).map((c) => c.applyQuaternion(quat).y + pos.y));
  const miss = Math.abs(span - la.length()) / 2;
  const corners = boxCorners(size).map((c) => c.applyQuaternion(quat).add(pos));
  return { pos, quat, corners, gaps: [miss, miss], held, span };
}
function boxCorners(size) {
  const [l, w, h] = size;
  const out = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(new V3((sx * l) / 2, (sy * h) / 2, (sz * w) / 2));
  return out;
}

/** The model (a THREE.Group, origin at its centre, x along its length). `T` = the THREE module the caller renders with. */
export function buildPairProp(T, spec) {
  const d = DEFAULTS[spec.type] || DEFAULTS.crate;
  const [l, w, h] = spec.size || d.size;
  const g = new T.Group();
  const mat = (c, r = 0.85) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  if (spec.type === "stretcher") {
    // two poles (the handles stick out 0.25 m at each end), a canvas bed between them, two cross bars
    const poleM = mat("#9a9a94", 0.5);
    for (const s of [-1, 1]) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, l, 10), poleM);
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 0, (s * w) / 2);
      g.add(pole);
    }
    const bed = new T.Mesh(new T.BoxGeometry(l - 0.5, 0.012, w - 0.02), mat(spec.color || d.color));
    bed.position.y = -0.005;
    g.add(bed);
    for (const s of [-1, 1]) {
      const bar = new T.Mesh(new T.BoxGeometry(0.03, 0.03, w), poleM);
      bar.position.set((s * (l - 0.5)) / 2, -0.01, 0);
      g.add(bar);
    }
  } else {
    // a crate or a beam: one solid box (a crate gets its lid edge as a darker band)
    const box = new T.Mesh(new T.BoxGeometry(l, h, w), mat(spec.color || d.color));
    g.add(box);
    if (spec.type === "crate") {
      const lid = new T.Mesh(new T.BoxGeometry(l + 0.012, 0.03, w + 0.012), mat("#4e3a24"));
      lid.position.y = h / 2 - 0.05;
      g.add(lid);
    }
  }
  g.userData.pairProp = spec.id;
  return g;
}

/**
 * The director's side (director.js, 2026-12-10): every `scene.pairProps` entry built once into `scene` (shadows on, inked
 * like any prop) and placed from its bearers' hands as drawn — `worldJoints(evalTrack(track, t))`, the same joints the
 * motion checks and pair strips read. A spec whose bearer has no motion track is skipped (warned once). Null when the
 * scene has none: nothing is built. -> { apply(t), groups }
 */
export function createPairProps(T, scene, specs, tracks) {
  if (!specs?.length) return null;
  const jointsOf = (id, tt) => {
    const tr = tracks.get(id);
    return tr ? worldJoints(tr, evalTrack(tr, tt)) : null;
  };
  const items = [];
  for (const spec of specs) {
    if (!(spec.by || []).every((b) => tracks.has(b.actor))) {
      if (typeof console !== "undefined") console.warn(`[H3 pairProps] "${spec.id}": a bearer has no motion track — not drawn`);
      continue;
    }
    const group = buildPairProp(T, spec);
    group.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    scene.add(group);
    items.push({ spec, group });
  }
  return {
    groups: items.map((it) => it.group),
    apply(t) {
      for (const { spec, group } of items) {
        const p = pairPropAt(spec, t, jointsOf);
        group.visible = !!p && (spec.showAt == null || t >= spec.showAt) && (spec.hideAt == null || t < spec.hideAt);
        if (!p) continue;
        group.position.copy(p.pos);
        group.quaternion.copy(p.quat);
      }
    },
  };
}
