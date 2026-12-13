// Sample surface crossings once. The same event list supports scrubbing, skips and reverse playback.
import * as T from "../vendor/three.module.js";
import { evalTrack, worldJoints } from "./motion-track.js";
import { hash01 } from "./motion.js";
import { swimWear } from "./swim-wear.js";

function waterEvents(track) {
  const events = [];
  for (const s of track.segs) {
    if (!s.clip?.aquatic || !Number.isFinite(s.water)) continue;
    let last = null;
    const y = s.water;
    for (let i = 0; i < (Math.min(track.duration, s.t1) - s.t0) * 15; i++) {
      const t = s.t0 + i / 15;
      const j = worldJoints(track, evalTrack(track, t));
      for (const key of ["haLP", "haRP", "anLP", "anRP"]) {
        const q = j[key];
        if (last && last[key].y > y && q.y <= y) {
          const k = (last[key].y - y) / (last[key].y - q.y);
          events.push({ t: t - (1 - k) / 15, p: last[key].clone().lerp(q, k), y });
        }
      }
      if (!(i % 4) && j.headP.y < y - 0.2) events.push({ t, p: j.headP, y, bubble: true });
      if (!(i % 9) && Math.abs(j.neckP.y - y) < 0.29)
        events.push({ t, p: j.neckP, y, wake: true });
      last = j;
    }
  }
  return events;
}

export function createSwimFx(scene, tracks, figures, noInk, cast) {
  const sources = [], wear = [];
  for (const [id, track] of tracks) {
    if (cast?.has(id)) {
      const wet = swimWear(figures.get(id), cast.get(id), track);
      if (wet) wear.push(wet);
    }
    const events = waterEvents(track);
    if (events.length) sources.push({ id, events });
  }
  if (!sources.length) return wear.length ? t => wear.forEach(update => update(t)) : null;
  const m = new T.Object3D();
  function pool(geometry, count) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({
      color: 0xd3fbff, transparent: true, opacity: 0.66, depthWrite: false, side: T.DoubleSide,
    }), count * sources.length);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.renderOrder = 16;
    scene.add(mesh);
    noInk.push(mesh);
    return mesh;
  }
  const rings = pool(new T.RingGeometry(0.952, 1, 32).rotateX(-Math.PI / 2), 32);
  const drops = pool(new T.IcosahedronGeometry(1, 0), 192);
  function put(mesh, x, y, z, radius) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    m.position.set(x, y, z);
    m.scale.setScalar(radius);
    m.updateMatrix();
    mesh.setMatrixAt(mesh.count++, m.matrix);
  }
  return t => {
    for (const update of wear) update(t);
    rings.count = drops.count = 0;
    for (const { id, events } of sources) {
      if (!figures.get(id).root.visible) continue;
      for (const e of events) {
        const a = t - e.t;
        if (a < 0 || a > 1.15) continue;
        const { p, y } = e;
        if (!e.bubble) put(rings, p.x, y + 0.015, p.z, 0.08 + 0.49 * a);
        if (e.wake) continue;
        for (let i = 0; i < 6; i++) {
          const angle = 6.28 * hash01(i + e.t), speed = hash01(i + 35 + e.t);
          const h = e.bubble ? p.y + a * (0.58 + speed) : y + a * (0.87 + speed - 4.905 * a);
          if (e.bubble ? h >= y : h < y) continue;
          const r = e.bubble ? 0.09 : a * 0.65;
          put(drops, p.x + r * Math.cos(angle), h, p.z + r * Math.sin(angle), 0.011 + 0.017 * speed);
        }
      }
    }
    rings.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true;
  };
}
