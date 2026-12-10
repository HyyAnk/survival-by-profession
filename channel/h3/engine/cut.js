// Cut in half at the waist (owner 2026-12-10, "cắt đôi", docs/h3-death-kinds.md): a machete swung flat, a wire across the
// road, a steel door, a sheet of glass. Cartoon, never gory: no blood, no insides — the body parts like a doll's at the
// waist, each half closed by a plain cap in the colour of its clothes, a puff of dust.
//   the LOWER half (the hips and both legs) is copied out of the figure as it stands at the cut (sever.js copyLimb) and
//   becomes a rigid piece: it carries on a little with the body's own speed, stands a beat, then topples over stiffly (on
//   with the way it was going, or away from the blow) and lies there.
//   the UPPER half is the figure itself: from the cut on its pelvis bone is scaled to nothing (the hips' skin and the legs
//   collapse into the waist) and the spine scaled back up, so the trunk stays as it is; motion-track.js drops it to the
//   ground (`z_cut_drop` / `cut_drop`) — the dead crawl on by the arms (only a head blow kills them), the living die of it.
// track.cuts = [{ t, from: [x, z] | null, vel: [vx, vz] }] (motion-track.js `cut` contacts / attacks with `cut: true`).
// A pure function of t: the piece's matrix and the bone scales are set from t every frame (restored before the cut).
import * as THREE from "../vendor/three.module.js";
import { evalTrack, applyTrackResult } from "./motion-track.js";
import { hash01, clamp } from "./motion.js";
import { copyLimb } from "./sever.js";

const TINY = 1e-3;

/** the waist's section in the pose now: its half-widths along the spine's x / z (the trunk's own skin only — not an arm that
 *  hangs at the waist) and, for each side of the cut, the material of the OUTERMOST layer there (the shirt / the trousers,
 *  not the skin under them) */
function section(fig, pieceBones, W, nW, xW, zW, band) {
  const trunk = new Set([fig.pelvis, fig.lowerSpine, fig.upperChest, fig.hipL, fig.hipR]);
  const acc = { lo: { rx: 0, rz: 0, best: null, bestR: -1 }, up: { rx: 0, rz: 0, best: null, bestR: -1 } };
  const v = new THREE.Vector3(), d = new THREE.Vector3();
  fig.root.traverse((m) => {
    if (!m.isSkinnedMesh || !m.visible) return;
    const pos = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    if (!pos || !si || !sw) return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const mine = m.skeleton.bones.map((b) => pieceBones.has(b)), body = m.skeleton.bones.map((b) => trunk.has(b));
    const per = { lo: [0, 0], up: [0, 0] };
    for (let i = 0; i < pos.count; i++) {
      let w = 0, wt = 0;
      for (let k = 0; k < 4; k++) {
        const b = si.getComponent(i, k), x = sw.getComponent(i, k);
        if (mine[b]) w += x;
        if (body[b]) wt += x;
      }
      if (wt < 0.6) continue;
      v.fromBufferAttribute(pos, i);
      m.applyBoneTransform(i, v).applyMatrix4(m.matrixWorld);
      d.copy(v).sub(W);
      if (Math.abs(d.dot(nW)) > band) continue;
      const side = w > 0.5 ? "lo" : "up", a = acc[side], x = Math.abs(d.dot(xW)), z = Math.abs(d.dot(zW));
      a.rx = Math.max(a.rx, x);
      a.rz = Math.max(a.rz, z);
      per[side][0] += Math.hypot(x, z);
      per[side][1]++;
    }
    // (a layer painted by a texture — the skin of the dead — is no cap colour: without its map it is white)
    for (const side of ["lo", "up"]) {
      const [sr, n] = per[side];
      if (n >= 6 && !mat.map && sr / n > acc[side].bestR) { acc[side].bestR = sr / n; acc[side].best = mat; }
    }
  });
  return acc;
}

/** createCuts(scene, figures, tracks, excludeFromOutline) -> { apply(t) } | null (no body is cut: nothing is built) */
export function createCuts(scene, figures, tracks, excludeFromOutline = []) {
  const list = [];
  const puffGeo = new THREE.SphereGeometry(1, 10, 8), ball = new THREE.SphereGeometry(1, 20, 12);
  for (const [id, track] of tracks) {
    const fig = figures.get(id);
    if (!fig || !fig.pelvis || !fig.lowerSpine || !track.cuts || !track.cuts.length) continue;
    const ev = [...track.cuts].sort((a, b) => a.t - b.t)[0];
    const sc = (track.dims && track.dims.scale) ?? 1;
    // the figure as it stands at the cut
    applyTrackResult(fig, evalTrack(track, ev.t));
    fig.root.updateMatrixWorld(true);
    const pelvis = fig.pelvis, spine = fig.lowerSpine;
    const W = new THREE.Vector3().setFromMatrixPosition(spine.matrixWorld);
    const qS = spine.getWorldQuaternion(new THREE.Quaternion());
    const nW = new THREE.Vector3(0, 1, 0).applyQuaternion(qS), xW = new THREE.Vector3(1, 0, 0).applyQuaternion(qS), zW = new THREE.Vector3(0, 0, 1).applyQuaternion(qS);
    // the pivot it topples about: the ground under its feet
    const aL = new THREE.Vector3().setFromMatrixPosition(fig.ankleL.matrixWorld), aR = new THREE.Vector3().setFromMatrixPosition(fig.ankleR.matrixWorld);
    const ground = fig.root.getWorldPosition(new THREE.Vector3()).y;
    const c0 = aL.clone().lerp(aR, 0.5).setY(ground);
    const pieceBones = new Set(), keep = new Set();
    spine.traverse((o) => keep.add(o));
    pelvis.traverse((o) => { if (!keep.has(o)) pieceBones.add(o); });
    const S = section(fig, pieceBones, W, nW, xW, zW, 0.05 * sc);
    const { group, mat } = copyLimb(fig, pelvis, c0, spine);
    // the caps: a flat ellipsoid across the waist, in the clothes' colour on each side
    const rx = Math.max(S.lo.rx, S.up.rx, 0.1 * sc), rz = Math.max(S.lo.rz, S.up.rz, 0.07 * sc), ry = Math.min(rx, rz) * 0.32;
    // (the cap wears the layer's own material — same shading as the cloth — without its stains / map)
    const capMat = (m0) => {
      if (!m0) return new THREE.MeshStandardMaterial({ color: (mat && mat.color) || 0x777777, roughness: 0.85 });
      const m = m0.clone();
      m.vertexColors = false;
      if ("map" in m) m.map = null;
      m.side = THREE.FrontSide;
      m.needsUpdate = true;
      return m;
    };
    // (both caps in the trunk's outermost layer at the cut — a coat over a tee: the coat — one doll's section)
    const outer = S.lo.bestR >= S.up.bestR ? S.lo.best || S.up.best : S.up.best || S.lo.best;
    const lowCap = new THREE.Mesh(ball, capMat(outer));
    lowCap.position.copy(W).sub(c0);
    lowCap.quaternion.copy(qS);
    lowCap.scale.set(rx * 0.97, ry, rz * 0.97);
    lowCap.castShadow = true;
    group.add(lowCap);
    const sS = spine.getWorldScale(new THREE.Vector3()).x || 1;
    const upCap = new THREE.Mesh(ball, capMat(outer));
    upCap.scale.set((rx * 0.97) / sS, ry / sS, (rz * 0.97) / sS);
    upCap.castShadow = true;
    upCap.visible = false;
    spine.add(upCap);
    group.visible = false;
    group.matrixAutoUpdate = false;
    scene.add(group);
    // the topple (closed form): which way, how far it carries on, how far over
    const seed = [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) + ev.t * 17.3;
    const vel = new THREE.Vector3(ev.vel ? ev.vel[0] : 0, 0, ev.vel ? ev.vel[1] : 0);
    let dir = null;
    if (vel.length() > 0.3) dir = vel.clone().normalize();
    else if (ev.from) dir = new THREE.Vector3(W.x - ev.from[0], 0, W.z - ev.from[1]);
    if (!dir || dir.length() < 1e-4) { const a = hash01(seed) * Math.PI * 2; dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); }
    dir.normalize();
    // (on the move the legs go over to one side of the way it ran: never straight onto the upper half that drops ahead)
    const moving = vel.length() > 0.3, side = hash01(seed + 3.1) < 0.5 ? -1 : 1;
    const jit = moving ? side * (0.55 + 0.35 * hash01(seed + 4.2)) : (hash01(seed + 3.1) - 0.5) * 0.5;
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), jit);
    const axis = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    const h = Math.max(0.2, W.y - ground), thMax = Math.PI / 2 - Math.asin(clamp(ry * 1.6 / h, 0, 0.9)) + (vel.length() > 0.3 ? 0.05 : 0);
    const hold = 0.1 + 0.08 * hash01(seed + 5.3), T = 0.5 + 0.1 * hash01(seed + 7.7);
    const Td = 0.45, carry = vel.clone().setY(0).multiplyScalar(0.55);
    // the puff of dust at the waist
    const puffs = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0x9fa39e, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      const a = hash01(seed + 10 + i) * Math.PI * 2;
      m.userData.v = new THREE.Vector3(Math.sin(a) * 0.6, 0.15 + 0.35 * hash01(seed + 20 + i), Math.cos(a) * 0.6);
      scene.add(m);
      excludeFromOutline.push(m);
      puffs.push(m);
    }
    list.push({ id, fig, ev, pelvis, spine, group, upCap, c0, W, dir, axis, thMax, hold, T, Td, carry, puffs, r: rx, s0: pelvis.scale.clone(), s1: spine.scale.clone() });
  }
  if (!list.length) return null;

  const q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), Tm = new THREE.Matrix4();
  return {
    pieces: list,
    apply(t) {
      for (const s of list) {
        const tau = t - s.ev.t, on = tau >= 0;
        if (on) {
          s.pelvis.scale.setScalar(TINY);
          s.spine.scale.set(s.s1.x / TINY, s.s1.y / TINY, s.s1.z / TINY);
        } else {
          s.pelvis.scale.copy(s.s0);
          s.spine.scale.copy(s.s1);
        }
        s.upCap.visible = on;
        s.group.visible = on;
        for (let i = 0; i < s.puffs.length; i++) {
          const m = s.puffs[i], k = tau / 0.55;
          m.visible = on && k < 1;
          if (!m.visible) continue;
          m.position.copy(s.W).addScaledVector(m.userData.v, tau * (1 - 0.5 * k));
          m.scale.setScalar(s.r * (0.3 + 0.8 * k) * (0.8 + 0.08 * i));
          m.material.opacity = 0.42 * (1 - k) * (1 - k);
        }
        if (!on) continue;
        // it carries on with the body's speed, slowing to a stop; stands a beat; topples (gravity: ~u²), a small bounce
        const ud = Math.min(tau, s.Td), slide = ud - (ud * ud) / (2 * s.Td);
        p.copy(s.c0).addScaledVector(s.carry, slide);
        const u = tau - s.hold;
        let th = 0;
        if (u > 0 && u < s.T) th = s.thMax * (u / s.T) * (u / s.T);
        else if (u >= s.T) th = s.thMax - 0.07 * Math.sin(Math.PI * clamp((u - s.T) / 0.22, 0, 1));
        q.setFromAxisAngle(s.axis, th);
        M.compose(p, q, one);
        s.group.matrix.copy(M);
        s.group.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
