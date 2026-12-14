// Limbs that come off (a heavy round, ballistics.js -> track.severs). Cartoon, never gory: the limb comes off like a
// doll's — no blood, no wound, a ball at the joint, a puff of dust — flies away from the round, tumbles, lies still.
//
// How: the figure itself is not rebuilt. At mount, for every sever event, the figure is posed at the moment of the hit
// and the limb is COPIED out of it as a rigid piece (the skinned triangles that belong to the limb's bones, baked in
// that pose, + the rigid meshes that hang on those bones: hand, shoe, …). From the hit on, the limb's root bone on the
// body is scaled to nothing (skin, sleeve, hand collapse into the joint, a ball closes it) and the piece is shown,
// moved by a closed-form throw (ballistic arc, one bounce, a short slide; a tumble that ends with the piece lying
// flat). A pure function of time: no state between frames, the only chance is a hash of the actor and the time.
import * as THREE from "../vendor/three.module.js";
import { evalTrack, applyTrackResult } from "./motion-track.js";
import { hash01, clamp } from "./motion.js";

// part -> cut -> [the bone that is cut off (with all below it), the joint at the far end of the piece]
const CUTS = {
  armL: { elbow: ["elbowL", "handL"], shoulder: ["shoulderL", "handL"] },
  armR: { elbow: ["elbowR", "handR"], shoulder: ["shoulderR", "handR"] },
  legL: { knee: ["kneeL", "ankleL"], hip: ["hipL", "ankleL"] },
  legR: { knee: ["kneeR", "ankleR"], hip: ["hipR", "ankleR"] },
  head: { neck: ["head", null] },
};
const G = 9.81;
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _sq = new THREE.Matrix4(), _sS = new THREE.Matrix4(), _sT = new THREE.Matrix4();

function shown(o, stop) {
  for (let p = o; p && p !== stop; p = p.parent) if (!p.visible) return false;
  return true;
}

/** The limb under `bone`, copied out of the figure as it stands now, around the point `c0` (world). `skip` (cut.js): a
 *  bone under `bone` whose own subtree stays on the body (a body cut at the waist: the pelvis and the legs, not the spine). */
export function copyLimb(fig, bone, c0, skip = null) {
  const group = new THREE.Group();
  const under = new Set(), left = new Set();
  if (skip) skip.traverse((o) => left.add(o));
  bone.traverse((o) => { if (!left.has(o)) under.add(o); });
  let mat = null;
  fig.root.traverse((m) => {
    if (!m.isSkinnedMesh || !shown(m, fig.root.parent)) return;
    const geo = m.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    if (!pos || !si || !sw) return;
    const mine = m.skeleton.bones.map((b) => under.has(b));
    if (!mine.some(Boolean)) return;
    const N = pos.count, inPiece = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (mine[si.getComponent(i, k)]) w += sw.getComponent(i, k);
      inPiece[i] = w > 0.5 ? 1 : 0;
    }
    const index = geo.index, tris = index ? index.count / 3 : N / 3;
    const at = (t, k) => (index ? index.getX(t * 3 + k) : t * 3 + k);
    const remap = new Map(), P = [], UV = [], COL = [], I = [];
    const uv = geo.attributes.uv, col = geo.attributes.color;
    const take = (i) => {
      let j = remap.get(i);
      if (j != null) return j;
      j = P.length / 3;
      remap.set(i, j);
      _v.fromBufferAttribute(pos, i);
      m.applyBoneTransform(i, _v).applyMatrix4(m.matrixWorld);
      P.push(_v.x - c0.x, _v.y - c0.y, _v.z - c0.z);
      if (uv) UV.push(uv.getX(i), uv.getY(i));
      if (col) for (let k = 0; k < col.itemSize; k++) COL.push(col.getComponent(i, k));
      return j;
    };
    for (let t = 0; t < tris; t++) {
      const a = at(t, 0), b = at(t, 1), c = at(t, 2);
      if (inPiece[a] && inPiece[b] && inPiece[c]) I.push(take(a), take(b), take(c));
    }
    if (!I.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(COL, col.itemSize));
    g.setIndex(I);
    g.computeVertexNormals();
    const material = Array.isArray(m.material) ? m.material[0] : m.material;
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = true;
    group.add(mesh);
    mat ??= material;
  });
  // what hangs on the limb's bones as a mesh of its own (hand, shoe, a thing it holds)
  bone.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !under.has(o) || !shown(o, bone.parent)) return;
    const mesh = new THREE.Mesh(o.geometry, o.material);
    mesh.castShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(_m.makeTranslation(-c0.x, -c0.y, -c0.z)).multiply(o.matrixWorld);
    group.add(mesh);
    mat ??= Array.isArray(o.material) ? o.material[0] : o.material;
  });
  return { group, mat };
}

/**
 * createSevers(scene, figures, tracks, excludeFromOutline) -> { apply(t) } | null (no track has a sever: nothing is built)
 */
export function createSevers(scene, figures, tracks, excludeFromOutline = [], contacts = []) {
  const list = [];
  for (const [id, track] of tracks) {
    const fig = figures.get(id);
    if (!fig || !track.severs || !track.severs.length) continue;
    const seen = new Set();
    for (const ev of [...track.severs].sort((a, b) => a.t - b.t)) {
      const cut = (CUTS[ev.part] || {})[ev.at] || Object.values(CUTS[ev.part] || {})[0];
      const bone = cut && fig[cut[0]];
      if (!bone || seen.has(ev.part)) continue;
      seen.add(ev.part);
      const contact = contacts.find(c => c.on === id && Math.abs(c.impactT - ev.t) < .001);
      list.push({ id, fig, track, ev, bone, contact, end: cut[1] ? fig[cut[1]] : null });
    }
  }
  if (!list.length) return null;

  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (const s of list) {
    const { fig, track, ev, bone, end } = s;
    const D = track.dims, sc = D.scale ?? 1;
    // the figure as it stands when the round lands
    applyTrackResult(fig, evalTrack(track, ev.t));
    fig.root.updateMatrixWorld(true);
    const joint = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
    const far = end ? new THREE.Vector3().setFromMatrixPosition(end.matrixWorld) : joint.clone().add(new THREE.Vector3(0, 2 * (D.headR ?? 0.1) * sc, 0).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion())));
    const c0 = joint.clone().lerp(far, 0.5);
    const r = (ev.part === "head" ? D.headR ?? 0.1 : D.limbR ?? 0.045) * sc;
    const { group, mat } = copyLimb(fig, bone, c0);
    // (the head is made of meshes of its own, in the colour of the skin: the ball on the neck takes the body's)
    let bodyMat = null;
    if (ev.part === "head") fig.root.traverse((m) => {
      if (m.isSkinnedMesh && !bodyMat) bodyMat = Array.isArray(m.material) ? m.material[0] : m.material;
    });
    const capMat = bodyMat || mat || new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    // a ball closes the piece at the joint, and one closes the body there (a doll's joint)
    const ball = new THREE.SphereGeometry(1, 12, 10);
    if (ev.part !== "head") {
      const cap = new THREE.Mesh(ball, capMat);
      cap.position.copy(joint).sub(c0);
      cap.scale.setScalar(r * 0.92);
      cap.castShadow = true;
      group.add(cap);
    }
    const stump = new THREE.Mesh(ball, capMat);
    stump.position.copy(bone.position);
    // (the head's joint is its middle: the ball sits where the head met the neck)
    if (ev.part === "head") stump.position.y -= (r * 0.85) / (bone.parent.matrixWorld.getMaxScaleOnAxis() || 1);
    // (the neck is as thick as a limb, not as the head)
    stump.scale.setScalar(((ev.part === "head" ? (D.limbR ?? 0.045) * sc : r) * 0.95) / (bone.parent.matrixWorld.getMaxScaleOnAxis() || 1));
    stump.castShadow = true;
    stump.visible = false;
    bone.parent.add(stump);
    group.visible = false;
    group.matrixAutoUpdate = false;
    scene.add(group);
    // --- the throw (closed form)
    const seed = [...String(s.id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) * 1.37 + ev.t * 17.3 + ev.part.length;
    const h = (k) => hash01(seed + k * 5.71);
    let ax = 0, az = 0;
    if (ev.from) {
      ax = joint.x - ev.from[0];
      az = joint.z - ev.from[1];
    }
    let len = Math.hypot(ax, az);
    if (len < 1e-4) {
      const a = h(1) * Math.PI * 2;
      ax = Math.sin(a);
      az = Math.cos(a);
      len = 1;
    }
    // (`burst`: blown apart in an explosion's core — every part, spread wide, thrown hard and high)
    const bu = !!ev.burst;
    const jit = (h(2) - 0.5) * (bu ? 2.6 : 0.9), ca = Math.cos(jit), sa = Math.sin(jit);
    const dir = new THREE.Vector3((ax * ca + az * sa) / len, 0, (-ax * sa + az * ca) / len);
    // (`squash`, squash.js: pressed out from under what crushed it — a low skid along the ground, not a flight)
    const sq = !!ev.squash;
    const vh = sq ? 1.0 + 0.9 * h(3) : bu ? 3.4 + 2.6 * h(3) : 2.4 + 1.6 * h(3), vy = sq ? 0.5 + 0.4 * h(4) : bu ? 3.8 + 2.4 * h(4) + (ev.part === "head" ? 1.2 : 0) : 2.6 + 1.2 * h(4), hr = r + 0.01, y0 = sq ? hr : Math.max(c0.y, hr); // (squash: it starts on the ground, out from under)
    const t1 = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - hr))) / G;
    const vyb = -(vy - G * t1) * 0.32, vhb = vh * 0.5, t2 = (2 * vyb) / G, v3 = vhb * 0.5, t3 = 0.3;
    // the tumble: about the level axis across its flight, top first, ending with the piece lying flat
    const n = new THREE.Vector3(dir.z, 0, -dir.x);
    const L0 = far.clone().sub(joint).normalize();
    const pa = L0.dot(dir), py = L0.y;
    const om = sq ? 3 + 2 * h(5) : bu ? 11 + 6 * h(5) : 8 + 5 * h(5), te = t1 + t2 + 0.15, natural = om * (t1 + 0.45 * t2);
    const flat = Math.hypot(pa, py) < 0.05 ? natural : Math.atan2(py, pa);
    const thEnd = flat + Math.PI * Math.round((natural - flat) / Math.PI);
    const pw = Math.max(1, (om * te) / Math.max(0.5, thEnd));
    // the puff of dust where it comes off
    // (squash: no puff — a sphere of dust reads as a ball next to a flat body; the fall's dust ring / the collapse's dust
    //  are drawn by fx-scene.js)
    const puffs = [];
    // (`swallow`: taken in by a machine's rollers, machine.js — the piece is gone, only the stump is left; no puff)
    // A linked impact already emits surface flecks. A second cloud here
    // would cover the performer and hang in space after the pose changes.
    for (let i = 0; i < (sq || ev.swallow || s.contact ? 0 : 5); i++) {
      const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xe6eae8, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      const a = h(10 + i) * Math.PI * 2;
      m.userData.v = new THREE.Vector3(Math.sin(a) * 0.5 + dir.x * 0.5, 0.25 + 0.5 * h(20 + i), Math.cos(a) * 0.5 + dir.z * 0.5);
      scene.add(m);
      excludeFromOutline.push(m);
      puffs.push(m);
    }
    Object.assign(s, { group, stump, joint, c0, y0, hr, dir, vh, vy, t1, vyb, vhb, t2, v3, t3, n, thEnd, pw, te, puffs, r, scale0: bone.scale.clone() });
  }

  const q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    // the pieces (read by fx-scene.js: a burning body's limbs burn and char too): { id, ev, group, stump }
    pieces: list,
    apply(t) {
      for (const s of list) {
        const tau = t - s.ev.t, on = tau >= 0;
        if (on) s.bone.scale.setScalar(1e-4);
        else s.bone.scale.copy(s.scale0);
        s.stump.visible = on;
        s.group.visible = on && !s.ev.swallow;
        for (let i = 0; i < s.puffs.length; i++) {
          const m = s.puffs[i], k = tau / 0.5;
          m.visible = on && k < 1;
          if (!m.visible) continue;
          m.position.copy(s.joint).addScaledVector(m.userData.v, tau * (1 - 0.5 * k));
          m.scale.setScalar(s.r * (1.1 + 2.6 * k) * (0.8 + 0.08 * i));
          m.material.opacity = 0.7 * (1 - k) * (1 - k);
        }
        if (!on || s.ev.swallow) continue;
        let d, y;
        if (tau <= s.t1) {
          d = s.vh * tau;
          y = s.y0 + s.vy * tau - 0.5 * G * tau * tau;
        } else if (tau <= s.t1 + s.t2) {
          const u = tau - s.t1;
          d = s.vh * s.t1 + s.vhb * u;
          y = s.hr + s.vyb * u - 0.5 * G * u * u;
        } else {
          const u = Math.min(tau - s.t1 - s.t2, s.t3);
          d = s.vh * s.t1 + s.vhb * s.t2 + s.v3 * u - (0.5 * s.v3 * u * u) / s.t3;
          y = s.hr;
        }
        p.set(s.c0.x + s.dir.x * d, y, s.c0.z + s.dir.z * d);
        const th = s.thEnd * (1 - Math.pow(1 - clamp(tau / s.te, 0, 1), s.pw));
        q.setFromAxisAngle(s.n, th);
        if (s.ev.squash) {
          // (pressed flat like the body: along the world's up, toward the ground — T · S(world) · R)
          const k = 1 - (1 - (s.ev.k ?? 0.18)) * clamp(tau / 0.12, 0, 1), w = 1 + 0.2 * (1 - k);
          p.y -= s.hr * (1 - k);
          _sq.makeRotationFromQuaternion(q).premultiply(_sS.makeScale(w, k, w)).premultiply(_sT.makeTranslation(p.x, p.y, p.z));
          s.group.matrix.copy(_sq);
        } else s.group.matrix.compose(p, q, one);
        s.group.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
