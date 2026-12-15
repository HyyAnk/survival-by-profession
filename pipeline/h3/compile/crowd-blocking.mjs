import { cameraAt } from "../../../channel/h3/engine/camera-kit.js";
import { project } from "../projection.mjs";

// Leave a lane at an authored threshold. Explicit marks, actors with blocking and other rooms win.
function entrance(world, id) {
  return world.prefabs.find(
    (p) => p.id === id && p.pos && Math.abs(p.pos[1]) < 0.1 && ["gym_double_doors", "hinged_door"].includes(p.type),
  );
}
export function clearCrowdLane(lines, specs, people, set, solids) {
  const doors = new Set(
    lines
      .filter((l) => l.direction?.crowd?.door && specs.some((s) => s.living && s.who === l.direction.crowd.group))
      .map((l) => l.direction.crowd.door),
  );
  for (const id of doors) {
    const d = entrance(set.world, id);
    if (!d || d.state === "locked") continue;
    const [cx, , cz] = d.pos,
      nx = Math.sin(d.rotY ?? 0),
      nz = Math.cos(d.rotY ?? 0);
    for (const p of people) {
      if (p.how !== "auto" || p.zombie || !p.char) continue;
      const [x, z] = p.pos,
        side = (x - cx) * nz - (z - cz) * nx;
      const zone = [...set.zones.values()].find((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
      if (!zone || cx < zone.x0 - 0.35 || cx > zone.x1 + 0.35 || cz < zone.z0 - 0.35 || cz > zone.z1 + 0.35) continue;
      const clearance = (d.width ?? 1.1) / 2 + 0.65;
      if (Math.abs(side) >= clearance) continue;
      for (const sign of [Math.sign(side) || 1, -(Math.sign(side) || 1)]) {
        const shift = sign * clearance - side,
          px = x + shift * nz,
          pz = z - shift * nx;
        if (px < zone.x0 + 0.5 || px > zone.x1 - 0.5 || pz < zone.z0 + 0.5 || pz > zone.z1 - 0.5) continue;
        if (people.some((q) => q !== p && Math.hypot(q.pos[0] - px, q.pos[1] - pz) < 0.85)) continue;
        if (solids.some((b) => Math.abs(b.cx - px) < b.hx + 0.45 && Math.abs(b.cz - pz) < b.hz + 0.45)) continue;
        p.pos = [+px.toFixed(3), +pz.toFixed(3)];
        break;
      }
    }
  }
}
export function crowdAngle(cue, world, centre, base) {
  const door = cue.door && entrance(world, cue.door);
  if (!door) return base;
  return Math.round((Math.atan2(centre[0] - door.pos[0], centre[1] - door.pos[2]) * 180) / Math.PI - 39);
}

// Camera repairs can reverse the side of the doorway. Centre the visible span again after repairs.
export function frameCrowdDoors(shots, world, position) {
  const at = (id, t) => {
    const p = position(id, t);
    return p && { x: p[0], z: p[1], hx: p[0], hy: 1.5, hz: p[1] };
  };
  for (const shot of shots) {
    if (!shot.crowdDoor || !shot.frame?.on) continue;
    const d = entrance(world, shot.crowdDoor);
    if (!d) continue;
    const cam = cameraAt(shot, shot.t0, at);
    const hit = cam && project(cam, [d.pos[0], 1, d.pos[2]]);
    if (hit) shot.frame.shift = [+Math.max(-0.39, Math.min(0.39, -hit.x * 0.45)).toFixed(3), 0];
  }
}
