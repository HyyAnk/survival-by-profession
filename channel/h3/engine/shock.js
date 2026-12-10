// Electric arcs on a body (owner 2026-12-10, "điện giật", docs/h3-death-kinds.md): while the current runs (track.shocks,
// motion-track.js `shock` contacts) jagged blue-white arcs jump from where it goes in (the wire, the rail) to the nearest
// hand / foot and crawl over the body — head to hand, chest to foot … — redrawn 20 times a second, each flickering on and
// off. A bright core + a soft wide glow (the bloom makes them shine). The sparks at the wire, the blue flash light, the
// scorch and the smoke are fx-scene.js. A pure function of t (the pattern hangs on floor(t × 20) and the pose at t).
import * as THREE from "../vendor/three.module.js";

const HZ = 20, SEGS = 7;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BODY = ["head", "upperChest", "pelvis", "handL", "handR", "ankleL", "ankleR", "elbowL", "elbowR", "kneeL", "kneeR"];

/** createShocks(scene, figures, tracks) -> { apply(t) } | null */
export function createShocks(scene, figures, tracks) {
  const list = [];
  for (const [id, tr] of tracks) if (figures.get(id) && tr.shocks && tr.shocks.length) for (const ev of tr.shocks) list.push({ id, fig: figures.get(id), ev, n: ev.high ? 8 : 4 });
  if (!list.length) return null;
  const max = list.reduce((a, s) => a + s.n * SEGS, 0);
  const geo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
  const core = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8f6ff, toneMapped: false }), max);
  const glow = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x4aa8ff, toneMapped: false, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }), max);
  for (const m of [core, glow]) { m.frustumCulled = false; m.count = 0; m.renderOrder = 30; m.castShadow = false; scene.add(m); }
  const wp = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), P = [], up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), side = new THREE.Vector3(), side2 = new THREE.Vector3();
  for (let i = 0; i <= SEGS; i++) P.push(new THREE.Vector3());
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mid = new THREE.Vector3();
  return {
    apply(t) {
      let k = 0;
      for (const s of list) {
        const { ev, fig } = s;
        if (t < ev.t || t > ev.t + ev.dur + 0.06) continue;
        fig.root.updateMatrixWorld(true);
        const tick = Math.floor(t * HZ), seed = tick * 7.13 + ev.t * 3.1 + s.id.length * 1.7;
        // (it dies away in the last 0.3 s: fewer and thinner)
        const fade = Math.min(1, (ev.t + ev.dur + 0.06 - t) / 0.3), R = (ev.high ? 0.011 : 0.007) * (0.5 + 0.5 * fade);
        for (let a = 0; a < s.n; a++) {
          if (hash(seed + a * 13.3) > 0.35 + 0.6 * fade) continue; // (each arc flickers on and off)
          // arc 0: from where the current goes in to the nearest hand / foot; the rest: over the body
          if (a === 0) {
            A.fromArray(ev.at);
            let best = Infinity;
            for (const n of ["handL", "handR", "ankleL", "ankleR"]) {
              wp(fig[n], mid);
              const dd = mid.distanceToSquared(A);
              if (dd < best) { best = dd; B.copy(mid); }
            }
          } else {
            const i = Math.floor(hash(seed + a * 5.1) * BODY.length), j = (i + 1 + Math.floor(hash(seed + a * 9.7) * (BODY.length - 1))) % BODY.length;
            wp(fig[BODY[i]], A);
            wp(fig[BODY[j]], B);
          }
          const len = A.distanceTo(B);
          if (len < 0.05) continue;
          d.subVectors(B, A).normalize();
          side.crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
          side2.crossVectors(d, side);
          for (let i = 0; i <= SEGS; i++) {
            const u = i / SEGS, w = Math.sin(Math.PI * u) * len * 0.16;
            P[i].lerpVectors(A, B, u);
            if (i > 0 && i < SEGS) P[i].addScaledVector(side, (hash(seed + a * 31 + i * 3.3) - 0.5) * 2 * w).addScaledVector(side2, (hash(seed + a * 47 + i * 7.9) - 0.5) * 2 * w);
          }
          for (let i = 0; i < SEGS; i++) {
            const l = P[i].distanceTo(P[i + 1]);
            mid.addVectors(P[i], P[i + 1]).multiplyScalar(0.5);
            q.setFromUnitVectors(up, d.subVectors(P[i + 1], P[i]).normalize());
            core.setMatrixAt(k, m4.compose(mid, q, sc.set(R, l, R)));
            glow.setMatrixAt(k, m4.compose(mid, q, sc.set(R * 4, l, R * 4)));
            k++;
          }
        }
      }
      core.count = glow.count = k;
      core.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
    },
  };
}
