// Heads smashed in (owner 2026-12-10, "đập nát đầu", docs/h3-death-kinds.md; first look "too flat, unreal" → owner: "chỉ nên
// lõm 1 chút và có vết nứt ở chỗ bị đập"): a sledgehammer, a stomp, a bat, a falling brick leave a small DENT where the blow
// lands and dark CRACKS running out of it over the skull; the rest of the head keeps its shape, the body stays whole.
// Cartoon, never gory: no blood, no pieces — a dent, cracks and a puff of dust (fx-scene.js).
//
// How: track.heads = [{ t, dent, dir: [x, y, z] (world, the way the blow goes), dur, at }] (motion-track.js). At mount the
// side the blow comes from (−dir) is taken into the skull's frame in the pose at t; every mesh fixed on the skull (the head,
// its outline, caps, a beard) gets its own geometry copy whose vertices near that point are pushed in toward the centre (a
// smooth dimple, angular radius ~0.5 rad, depth `dent` × head radius), lerped rest → dented by the splat ease of t. The face
// patch turns toward the camera every frame, so its dent is laid on in its own onBeforeRender. The cracks are ribbons on
// the dented skull, revealed outward from the centre by t. Pure in t (positions are rest + e(t) · delta, never accumulated).
// `drop: "brick" | "rock"` (a `smash` contact): the thing falls straight onto the head from `dropH` metres up, bounces off it
// to the side and comes to rest on the ground — a closed-form path, drawn here.
import * as THREE from "../vendor/three.module.js";
import { evalTrack, applyTrackResult } from "./motion-track.js";
import { clamp } from "./motion.js";

const G = 9.81;
const A0 = 0.5; // (the dent's angular radius, rad)

function rng(seed) {
  let s = (Math.floor(seed * 9301 + 49297) % 233280 + 233280) % 233280;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}
/** the dent's profile at angle a from its centre, azimuth ph round it: 1 at the centre, 0 from A0 out (a little uneven) */
function prof(a, ph, wob) {
  if (a >= A0) return 0;
  const x = a / A0, f = (1 - x * x) * (1 - x * x);
  return f * (1 + 0.18 * Math.sin(3 * ph + wob) * x);
}

/** createHeadSmash(scene, figures, tracks, toonGrad) -> { apply(t) } | null (no head is smashed: nothing is built) */
export function createHeadSmash(scene, figures, tracks, toonGrad = null) {
  const list = [], drops = [];
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  for (const [id, track] of tracks) {
    const fig = figures.get(id);
    if (!fig || !fig.head || !track.heads || !track.heads.length) continue;
    const h = [...track.heads].sort((a, b) => a.t - b.t)[0];
    // the skull = the parent of the face patch (rig3 makeFace)
    let face = null;
    fig.head.traverse((o) => { if (!face && o.isMesh && o.renderOrder === 2 && o.onBeforeRender && o.material === fig.faceMat) face = o; });
    const skull = face ? face.parent : fig.head.children.find((c) => c.children.some((m) => m.isMesh)) || fig.head;
    // the pose at t: the side the blow comes from, in the skull's frame
    applyTrackResult(fig, evalTrack(track, h.t));
    fig.root.updateMatrixWorld(true);
    const sW = skull.getWorldScale(new THREE.Vector3()).x || 1;
    const c = new THREE.Vector3(...h.dir).normalize().negate().applyQuaternion(skull.getWorldQuaternion(_q).invert()).normalize();
    const u = new THREE.Vector3().crossVectors(c, Math.abs(c.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
    const w = new THREE.Vector3().crossVectors(c, u);
    const rand = rng((h.t * 131 + id.length * 17 + id.charCodeAt(id.length - 1)) % 1000);
    const wob = rand() * 6.28;
    // the head's radius: the biggest plain sphere on the skull
    let R0 = 0;
    for (const m of skull.children) if (m.isMesh && m !== face && m.geometry.type === "SphereGeometry" && m.material.side !== THREE.BackSide) { m.geometry.computeBoundingSphere(); R0 = Math.max(R0, m.geometry.boundingSphere.radius); }
    if (!R0) R0 = 0.215;
    const D = (h.dent ?? 0.14) * R0;
    const angPh = (p) => { const n = _v.copy(p).normalize(); const a = Math.acos(clamp(n.dot(c), -1, 1)); const ph = Math.atan2(n.dot(w), n.dot(u)); return [a, ph]; };
    // every mesh fixed on the skull: a copy of its geometry, dented
    const meshes = [];
    skull.traverse((m) => {
      if (!m.isMesh || m === face) return;
      for (let o = m.parent; o && o !== skull; o = o.parent) if (Object.prototype.hasOwnProperty.call(o, "updateMatrix")) return; // (what hangs: hair, veils)
      m.updateWorldMatrix(true, false);
      const M = new THREE.Matrix4().copy(skull.matrixWorld).invert().multiply(m.matrixWorld), Mi = M.clone().invert();
      const geo = m.geometry.clone(), pos = geo.attributes.position;
      if (!pos) return;
      const rest = pos.array.slice(), fin = pos.array.slice(), p = new THREE.Vector3();
      const hit = new Uint8Array(pos.count);
      let any = false;
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(M);
        const [a, ph] = angPh(p), f = prof(a, ph, wob);
        if (f <= 0) continue;
        p.addScaledVector(p.clone().normalize(), -D * f).applyMatrix4(Mi);
        fin[i * 3] = p.x; fin[i * 3 + 1] = p.y; fin[i * 3 + 2] = p.z;
        hit[i] = 1; any = true;
      }
      if (!any) return;
      const nrm = geo.attributes.normal, nRest = nrm ? nrm.array.slice() : null;
      let nFin = null;
      if (nrm) {
        // the dented normals (only inside the dent; seam twins averaged, so the sphere's seam never shows)
        const g2 = geo.clone();
        g2.attributes.position.array.set(fin);
        g2.computeVertexNormals();
        const nn = g2.attributes.normal.array, key = new Map();
        for (let i = 0; i < pos.count; i++) {
          if (!hit[i]) continue;
          const k = `${fin[i * 3].toFixed(4)},${fin[i * 3 + 1].toFixed(4)},${fin[i * 3 + 2].toFixed(4)}`;
          (key.get(k) || key.set(k, []).get(k)).push(i);
        }
        nFin = nRest.slice();
        for (const ids of key.values()) {
          const s = new THREE.Vector3();
          for (const i of ids) s.add(_v.set(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]));
          s.normalize();
          for (const i of ids) { nFin[i * 3] = s.x; nFin[i * 3 + 1] = s.y; nFin[i * 3 + 2] = s.z; }
        }
        g2.dispose();
      }
      m.geometry = geo;
      meshes.push({ geo, rest, fin, nRest, nFin, e: -1 });
    });
    // the face patch: dented in its own frame each frame (it turns toward the camera)
    let faceRig = null;
    if (face) {
      const geo = face.geometry.clone(), rest = geo.attributes.position.array.slice();
      face.geometry = geo;
      faceRig = { geo, rest, e: 0 };
      const before = face.onBeforeRender;
      const cf = new THREE.Vector3(), uf = new THREE.Vector3(), wf = new THREE.Vector3(), qi = new THREE.Quaternion(), p = new THREE.Vector3();
      let last = -1;
      face.onBeforeRender = function (...args) {
        before.apply(this, args);
        const e = faceRig.e;
        if (e <= 0 && last <= 0) return;
        qi.copy(this.quaternion).invert();
        cf.copy(c).applyQuaternion(qi); uf.copy(u).applyQuaternion(qi); wf.copy(w).applyQuaternion(qi);
        const pos = geo.attributes.position, arr = pos.array;
        for (let i = 0; i < pos.count; i++) {
          p.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
          const n = _v.copy(p).normalize(), a = Math.acos(clamp(n.dot(cf), -1, 1)), f = e > 0 ? prof(a, Math.atan2(n.dot(wf), n.dot(uf)), wob) : 0;
          p.addScaledVector(n, -D * f * e);
          arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
        }
        pos.needsUpdate = true;
        last = e;
      };
    }
    // the cracks: dark ribbons on the dented skull, from the centre out (radial ones with a side branch, a broken ring)
    const at = (a, ph, lift = 0.011) => {
      const n = new THREE.Vector3().copy(c).multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a) * Math.cos(ph)).addScaledVector(w, Math.sin(a) * Math.sin(ph));
      return n.multiplyScalar(R0 - D * prof(a, ph, wob) + lift * R0 / 0.215);
    };
    const paths = []; // [{ pts: [Vector3], w0, w1, d0 }] d0 = the distance from the centre where it starts
    const nRad = 5 + Math.floor(rand() * 3), ph0 = rand() * 6.28;
    for (let k = 0; k < nRad; k++) {
      let ph = ph0 + (k * 2 * Math.PI) / nRad + (rand() - 0.5) * 0.5, a = 0.04 + rand() * 0.04;
      const len = 0.4 + rand() * 0.32, steps = 6, pts = [at(a, ph)], ang = [[a, ph]];
      for (let s = 1; s <= steps; s++) { a += len / steps; ph += (rand() - 0.5) * 0.5; pts.push(at(a, ph)); ang.push([a, ph]); }
      paths.push({ pts, w0: 0.016, w1: 0.004, d0: 0 });
      if (rand() < 0.7) {
        const s0 = 2 + Math.floor(rand() * 2);
        let [ba, bp] = ang[s0];
        const turn = (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.3), bp2 = [at(ba, bp)];
        for (let s = 1; s <= 3; s++) { ba += len / steps * 0.8; bp += turn / 3 + (rand() - 0.5) * 0.2; bp2.push(at(ba, bp)); }
        paths.push({ pts: bp2, w0: 0.008, w1: 0.003, d0: ba - 0.3 });
      }
    }
    for (let k = 0; k < 2; k++) {
      const a = A0 * (0.55 + 0.25 * k), p0 = rand() * 6.28, span = 1.2 + rand() * 1.2, pts = [];
      for (let s = 0; s <= 8; s++) pts.push(at(a + (rand() - 0.5) * 0.05, p0 + (span * s) / 8));
      paths.push({ pts, w0: 0.008, w1: 0.005, d0: a });
    }
    const segs = [];
    for (const P of paths) {
      const n = P.pts.length;
      for (let s = 0; s < n - 1; s++) {
        const A = P.pts[s], B = P.pts[s + 1], ta = s / (n - 1), tb = (s + 1) / (n - 1);
        const T = B.clone().sub(A), wa = (P.w0 + (P.w1 - P.w0) * ta) * R0 / 0.215, wb = (P.w0 + (P.w1 - P.w0) * tb) * R0 / 0.215;
        const SA = T.clone().cross(A).normalize().multiplyScalar(wa / 2), SB = T.clone().cross(B).normalize().multiplyScalar(wb / 2);
        const d = P.d0 + (A.clone().normalize().angleTo(c));
        segs.push({ d, v: [A.clone().add(SA), A.clone().sub(SA), B.clone().add(SB), A.clone().sub(SA), B.clone().sub(SB), B.clone().add(SB)] });
      }
    }
    segs.sort((x, y) => x.d - y.d);
    const arr = new Float32Array(segs.length * 18);
    segs.forEach((sg, i) => sg.v.forEach((v, j) => { arr[i * 18 + j * 3] = v.x; arr[i * 18 + j * 3 + 1] = v.y; arr[i * 18 + j * 3 + 2] = v.z; }));
    const cg = new THREE.BufferGeometry();
    cg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    cg.setDrawRange(0, 0);
    const crack = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: fig.isZombie ? 0x23261f : 0x3a2c26, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    crack.name = "headsmash_cracks";
    crack.renderOrder = 3;
    crack.visible = false;
    skull.add(crack);
    list.push({ h, meshes, faceRig, crack, nSeg: segs.length, segD: segs.map((x) => x.d) });
    if (h.drop && h.at) {
      const geo = h.drop === "rock" ? new THREE.DodecahedronGeometry(0.11, 0) : new THREE.BoxGeometry(0.22, 0.065, 0.105);
      const col = h.drop === "rock" ? 0x7a756c : 0x9a4e38;
      const mesh = new THREE.Mesh(geo, toonGrad ? new THREE.MeshToonMaterial({ color: col, gradientMap: toonGrad }) : new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      // (it hits the top of the head at t; off it: 1.3 m/s to the side, 1.8 m/s up; to the ground; then it lies)
      const top = h.at[1] + R0 * sW, H = h.dropH ?? 3, tf = Math.sqrt((2 * H) / G), a = (h.t * 7.3) % (Math.PI * 2);
      const vx = Math.cos(a) * 1.3, vz = Math.sin(a) * 1.3, vy = 1.8, rest = h.drop === "rock" ? 0.09 : 0.033;
      const tb = (vy + Math.sqrt(vy * vy + 2 * G * (top - rest))) / G; // (from the head to the ground)
      drops.push({ mesh, t: h.t, t0: h.t - tf, top, H, vx, vy, vz, tb, rest, x: h.at[0], z: h.at[2] });
    }
  }
  if (!list.length) return null;
  const e3 = new THREE.Euler();
  return {
    apply(t) {
      for (const s of list) {
        const u = clamp((t - s.h.t) / Math.max(0.01, s.h.dur ?? 0.06), 0, 1);
        const e = u <= 0 ? 0 : 1 - Math.pow(1 - u, 3);
        for (const m of s.meshes) {
          if (m.e === e) continue;
          m.e = e;
          const pa = m.geo.attributes.position.array;
          for (let i = 0; i < pa.length; i++) pa[i] = m.rest[i] + (m.fin[i] - m.rest[i]) * e;
          m.geo.attributes.position.needsUpdate = true;
          if (m.nFin) {
            const na = m.geo.attributes.normal.array;
            for (let i = 0; i < na.length; i++) na[i] = m.nRest[i] + (m.nFin[i] - m.nRest[i]) * e;
            m.geo.attributes.normal.needsUpdate = true;
          }
          m.geo.computeBoundingSphere();
        }
        if (s.faceRig) s.faceRig.e = e;
        // the cracks run out from the centre over 0.15 s
        const r = t < s.h.t ? -1 : clamp((t - s.h.t) / 0.15, 0, 1) * 1.6;
        let n = 0;
        while (n < s.nSeg && s.segD[n] <= r) n++;
        s.crack.visible = n > 0;
        s.crack.geometry.setDrawRange(0, n * 6);
      }
      for (const d of drops) {
        d.mesh.visible = t >= d.t0;
        if (!d.mesh.visible) continue;
        if (t < d.t) {
          const u = t - d.t0;
          d.mesh.position.set(d.x, d.top + d.H - 0.5 * G * u * u, d.z);
          d.mesh.rotation.set(u * 2.1, 0.4, u * 1.3);
        } else {
          const u = Math.min(t - d.t, d.tb);
          d.mesh.position.set(d.x + d.vx * u, Math.max(d.rest, d.top + d.vy * u - 0.5 * G * u * u), d.z + d.vz * u);
          const spin = Math.min(t - d.t, d.tb) * 9;
          d.mesh.rotation.copy(t - d.t >= d.tb ? e3.set(0, 0.4 + d.tb * 3, 0) : e3.set(spin, 0.4, spin * 0.6));
        }
      }
    },
  };
}
