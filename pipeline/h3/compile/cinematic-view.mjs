// Evaluate the same posed skeleton, camera projection and set geometry as the H3 gate.
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, rootAt, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { cameraAt } from "../../../channel/h3/engine/camera-kit.js";
import { prefabBox, segmentHitsBox } from "../../../channel/h3/engine/cutaway.js";
import { project } from "../projection.mjs";

export function posedTracks(scene, cast, world) {
  return compileSceneTracks(
    structuredClone(scene),
    Object.entries(cast.actors),
    (_, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg),
    null,
    world,
  );
}

function visibleBox(p) {
  if (p.state === "open" || p.open === 1) return false;
  return (
    ["solid", "surface"].includes(p.collider) ||
    /^(wall_box|hinged_door|roller_shutter|gym_double_doors|cell_door|desk|counter|booking_desk)$/.test(p.type)
  );
}

export function cinematicView(scene, cast, world) {
  const tracks = posedTracks(scene, cast, world);
  const boxes = (world.prefabs ?? []).filter(visibleBox).map(prefabBox).filter(Boolean);
  const cache = new Map();
  function pose(id, t) {
    const tr = tracks.get(id),
      a = scene.actors[id];
    if (!tr || !a || t < a.showAt || (a.hideAt != null && t >= a.hideAt)) return null;
    const key = id + "|" + t;
    if (!cache.has(key)) {
      const j = worldJoints(tr, evalTrack(tr, t));
      const { x, y, z, yaw } = rootAt(tr, t);
      const { x: hx, y: hy, z: hz } = j.headP;
      cache.set(key, {
        x,
        y,
        z,
        yaw,
        hx,
        hy,
        hz,
        head: [hx, hy, hz],
        chest: j.chestP.clone().lerp(j.neckP, 0.5).toArray(),
        L: j.haLP.toArray(),
        R: j.haRP.toArray(),
        radius: tr.dims.headR * tr.dims.scale,
      });
    }
    return cache.get(key);
  }
  const vehicles = new Map((scene.vehicles ?? []).map(v => [v.id, v]));
  const camera = (shot, t) => cameraAt(shot, t, pose, scene.camera.fov, vehicles);
  // A conservative sightline. Don't move a wall or another performer just to get a closer shot.
  function clear(cam, point, ids, t) {
    if (boxes.some((b) => segmentHitsBox(cam.pos, point, b))) return false;
    for (const id of tracks.keys()) {
      if (ids.includes(id)) continue;
      const other = pose(id, t);
      if (!other) continue;
      const { hx, hy, hz, radius: r } = other;
      if (segmentHitsBox(cam.pos, point, { min: [hx - r, other.y ?? 0, hz - r], max: [hx + r, hy + r, hz + r] }))
        return false;
    }
    return true;
  }
  function hands(shot, r) {
    const samples = [];
    for (const t of [shot.t0 + 0.015, r.contact - 0.18, r.contact, r.contact + 0.1, shot.t1 - 0.015]) {
      const cam = camera(shot, t);
      const points = [pose(r.actor, t)?.[r.fromHand], pose(r.to, t)?.[r.toHand]];
      if (!cam || !points.every(Boolean)) return null;
      const projected = points.map((p) => project(cam, p));
      if (
        projected.some(
          (p, i) => !p || Math.abs(p.x) > 0.87 || Math.abs(p.y) > 0.88 || !clear(cam, points[i], [r.actor, r.to], t),
        )
      )
        return null;
      samples.push({ t, x: projected[1].x - projected[0].x });
    }
    // Avoid looking straight along the line of the arms.
    const span = Math.abs(samples[2].x) / 2;
    return span >= 0.045 ? +span.toFixed(3) : null;
  }
  function readable(shot, id, role = "reaction") {
    for (let i = 0; i < 5; i++) {
      const t = shot.t0 + 0.01 + ((shot.t1 - shot.t0 - 0.02) * i) / 4;
      const p = pose(id, t),
        cam = p && camera(shot, t);
      const h = cam && project(cam, p.head);
      if (
        !h ||
        Math.abs(h.y) + h.ky * p.radius > 0.98 ||
        Math.abs(h.x) + h.kx * p.radius > 0.97 ||
        !clear(cam, p.head, [id], t)
      )
        return false;
      if (role === "follow") {
        const foot = project(cam, [p.x, p.y ?? 0, p.z]);
        if (!foot || Math.abs(foot.x) > 0.94 || Math.abs(foot.y) > 0.97) return false;
      } else if (role !== "pair" && (cam.pos[0] - p.hx) * Math.sin(p.yaw) + (cam.pos[2] - p.hz) * Math.cos(p.yaw) < 0)
        return false;
    }
    return true;
  }
  return { pose, camera, hands, readable };
}
