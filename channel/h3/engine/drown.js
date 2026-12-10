// Drowning: the water around it (owner 2026-12-10, "chết đuối", docs/h3-death-kinds.md; the bodies are clips/drown.js laid
// out by motion-track.js `drown` contacts → track.drowns). Cartoon, soft: white droplets, flat rings spreading on the
// surface, bubbles rising from under it.
//   going in from the side: a crown of droplets + two rings; every slap of a hand on the water (the struggle's `splash`
//   events): a few droplets off that hand + a ring; going under: droplets + rings, then bubbles from the head while it is
//   under (the living ~3 s, thinning out; the dead ~1.2 s); coming up to float: one slow ring.
// A pure function of t: every droplet, ring and bubble is a closed form of its own start time; the head / hands are sampled
// from the track at mount (10 Hz) and read back by time.
import * as THREE from "../vendor/three.module.js";
import { evalTrack, worldJoints } from "./motion-track.js";
import { hash01 } from "./motion.js";

const G = 9.81, HZ = 10;

/** createDrowns(scene, tracks, excludeFromOutline) -> { apply(t) } | null (nobody drowns: nothing is built) */
export function createDrowns(scene, tracks, excludeFromOutline = []) {
  const drops = [], rings = [], bubbles = [];
  for (const [id, track] of tracks) {
    if (!track.drowns || !track.drowns.length) continue;
    for (const d of track.drowns) {
      const seed = [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) + d.t * 13.1;
      const h = (k) => hash01(seed + k * 3.77);
      // the head and the hands, sampled from the track
      const t0 = d.t - 0.2, t1 = (d.t3 ?? d.t2 + d.ud + 3) + 3.5, n = Math.ceil((t1 - t0) * HZ) + 1, S = [];
      for (let i = 0; i < n; i++) {
        const J = worldJoints(track, evalTrack(track, t0 + i / HZ, { noReach: true, noBite: true }));
        S.push([J.headP.clone(), J.haLP.clone(), J.haRP.clone()]);
      }
      const at = (tq, k) => {
        const f = Math.min(n - 1, Math.max(0, (tq - t0) * HZ)), i = Math.floor(f), j = Math.min(n - 1, i + 1);
        return S[i][k].clone().lerp(S[j][k], f - i);
      };
      const L = d.level;
      const burst = (te, o, cnt, up, out, sz, k0) => {
        for (let i = 0; i < cnt; i++) {
          const a = h(k0 + i) * Math.PI * 2, s = out * (0.5 + 0.5 * h(k0 + 40 + i));
          drops.push({ te, o: new THREE.Vector3(o.x, L + 0.02, o.z), v: new THREE.Vector3(Math.sin(a) * s, up * (0.6 + 0.4 * h(k0 + 80 + i)), Math.cos(a) * s), r: sz * (0.6 + 0.5 * h(k0 + 120 + i)), L });
        }
      };
      const ring = (te, o, size, life = 1.4) => rings.push({ te, x: o.x, z: o.z, L, size, life });
      // going in
      if (d.fell) {
        const o = at(d.t + 0.15, 0);
        burst(d.t + 0.12, o, 26, 3.6, 1.8, 0.05, 100);
        ring(d.t + 0.12, o, 1.3);
        ring(d.t + 0.35, o, 0.9);
      }
      // the slaps: u 0.25 (the left hand comes down) and 0.75 (the right) of every round of the struggle
      let k = 300;
      for (let r0 = d.t; r0 < d.t2 - 0.05; r0 += d.cd) {
        for (const [u, hand] of [[0.25, 1], [0.75, 2]]) {
          const te = r0 + u * d.cd;
          if (te >= d.t2) continue;
          const o = at(te, hand);
          burst(te, o, 7, 2.0, 1.0, 0.035, k);
          ring(te, o, 0.55, 1.0);
          k += 20;
        }
        const o = at(r0 + 0.45 * d.cd, 0);
        ring(r0 + 0.45 * d.cd, o, 0.7, 1.2); // (the head going under and up)
      }
      // going under
      const tu = d.t2 + 0.3 * d.ud, ou = at(tu, 0);
      burst(tu, ou, 10, 1.8, 0.9, 0.04, 900);
      ring(tu, ou, 1.0);
      ring(tu + 0.3, ou, 0.7);
      // bubbles from the head while it is under
      const B = d.zombie ? 1.2 : 3.2, nb = d.zombie ? 14 : 40;
      for (let i = 0; i < nb; i++) {
        const u = Math.pow(h(1200 + i), 1.6), tb = d.t2 + 0.45 * d.ud + u * B; // (thick at first, thinning out)
        const o = at(tb, 0);
        if (o.y > L - 0.15) continue;
        bubbles.push({ te: tb, o, vy: 0.55 + 0.3 * h(1300 + i), r: 0.02 + 0.03 * h(1400 + i), ph: h(1500 + i) * 6.28, L });
      }
      // coming up to float
      if (d.t3 != null && !d.zombie) {
        const o = at(d.t3 + 1.8, 0);
        ring(d.t3 + 1.6, o, 1.1, 2.2);
      }
    }
  }
  if (!drops.length && !rings.length && !bubbles.length) return null;

  // (instances start as nothing: an InstancedMesh's are the identity — a 1 m ball at the origin — until set)
  const M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const instanced = (n, color, opacity) => {
    if (!n) return null;
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), n);
    for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO);
    m.frustumCulled = false;
    scene.add(m);
    excludeFromOutline.push(m);
    return m;
  };
  const dropMesh = instanced(drops.length, 0xeaf6f8, 0.85), bubMesh = instanced(bubbles.length, 0xdff3f6, 0.6);
  const ringGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  for (const r of rings) {
    r.mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xd8eef2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    r.mesh.position.set(r.x, r.L + 0.015, r.z);
    r.mesh.visible = false;
    r.mesh.renderOrder = 4;
    scene.add(r.mesh);
    excludeFromOutline.push(r.mesh);
  }
  return {
    apply(t) {
      if (dropMesh) drops.forEach((d, i) => {
        const u = t - d.te;
        let on = u >= 0 && u < 1.4;
        if (on) {
          p.copy(d.o).addScaledVector(d.v, u);
          p.y -= 0.5 * G * u * u;
          on = p.y > d.L - 0.03;
        }
        dropMesh.setMatrixAt(i, on ? M.compose(p, q, sc.setScalar(d.r)) : ZERO);
      });
      if (dropMesh) dropMesh.instanceMatrix.needsUpdate = true;
      if (bubMesh) bubbles.forEach((b, i) => {
        const u = t - b.te;
        let on = u >= 0;
        if (on) {
          p.set(b.o.x + 0.04 * Math.sin(u * 7 + b.ph), b.o.y + b.vy * u, b.o.z + 0.04 * Math.cos(u * 6 + b.ph));
          on = p.y < b.L - 0.01;
        }
        bubMesh.setMatrixAt(i, on ? M.compose(p, q, sc.setScalar(b.r)) : ZERO);
      });
      if (bubMesh) bubMesh.instanceMatrix.needsUpdate = true;
      for (const r of rings) {
        const u = (t - r.te) / r.life;
        r.mesh.visible = u >= 0 && u < 1;
        if (!r.mesh.visible) continue;
        r.mesh.scale.setScalar(r.size * (0.15 + 0.85 * Math.pow(u, 0.6)));
        r.mesh.material.opacity = 0.6 * (1 - u) * (1 - u);
      }
    },
  };
}
