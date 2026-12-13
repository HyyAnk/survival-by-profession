import { dressingApi } from "../compile/dressing.mjs";
import { compileCrowds, extractObstacles, WALL_REACH_DEAD, AGENT_RADIUS, CROWD_SIM_HZ } from "../../../channel/h3/engine/crowd-sim.js";

function inside(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a,b] = poly[j], [c,d] = poly[i];
    if (Math.abs((x-a)*(d-b) - (z-b)*(c-a)) < 1e-5 &&
        x >= Math.min(a,c) && x <= Math.max(a,c) && z >= Math.min(b,d) && z <= Math.max(b,d)) return true;
    if ((b > z) !== (d > z) && x < a + (c-a)*(z-b)/(d-b)) hit = !hit;
  }
  return hit;
}

export function planIssues(plan) {
  const issues = [], seen = new Set(["outside"]);
  const links = [...plan.doors, ...(plan.verticalLinks || [])];
  for (const d of plan.doors) {
    const double = d.kind === "double";
    if ((d.width ?? d.w ?? (double ? 2.4 : 1.15)) < (double ? 1.6 : 0.85) || (d.height ?? d.h ?? 2.24) < 2)
      issues.push("VENUE_DOOR_SIZE " + d.id);
  }
  for (const node of seen) for (const d of links)
    if (d.between?.includes(node)) for (const dest of d.between) seen.add(dest);
  for (const { rooms } of plan.floors) for (const [i, room] of rooms.entries()) {
    const [a,b,c,d] = room.rect;
    if (!seen.has(room.id)) issues.push("VENUE_UNREACHABLE " + room.id);
    if (new Set(room.words || []).size < 4) issues.push("VENUE_WORDS " + room.id);
    if (plan.shell?.poly && [[a,b],[a,d],[c,b],[c,d],[(a+c)/2,b],[(a+c)/2,d],[a,(b+d)/2],[c,(b+d)/2]]
      .some(([x,z]) => !inside(plan.shell.poly, x, z))) issues.push("VENUE_OUTSIDE_SHELL " + room.id);
    for (const other of rooms.slice(i+1)) {
      const [x,y,z,w] = other.rect;
      if (Math.min(z,c) > Math.max(x,a) + 0.001 && Math.min(d,w) > Math.max(y,b) + 0.001)
        issues.push("VENUE_OVERLAP " + room.id + " / " + other.id);
    }
  }
  return issues;
}

function bareLength(face, parts) {
  const axis = face.along === "x" ? 0 : 2;
  const spans = [...face.holes];
  for (const part of parts) {
    if (!part.p || !part.s || Math.abs(part.p[2-axis] - face.line) > 0.65) continue;
    if (Math.abs(part.p[1] - 1.55) > part.s[1]/2 + 0.3) continue;
    const u = part.p[axis], w = (part.s[axis] ?? part.s[0]) / 2;
    spans.push([u-w,u+w]);
  }
  let start = face.s0, longest = 0;
  for (const [left,right] of spans.sort((a,b) => a[0]-b[0])) {
    if (right < start || left > face.s1) continue;
    longest = Math.max(longest, left-start);
    start = Math.max(start,right);
  }
  return Math.max(longest,face.s1-start);
}

function coplanar(a,b) {
  const overlaps = a.p.map((x,i) => (a.s[i] + b.s[i])/2 - Math.abs(x - b.p[i]));
  return overlaps.every(v => v > 0.0001) && a.p.some((x,i) =>
    [-1,1].some(sign => Math.abs(x - b.p[i] + sign*(a.s[i]-b.s[i])/2) < 0.008));
}

export function dressingIssues(world, room) {
  const issues = [], [a,b,c,d] = room.rect;
  const local = p => p && p[0] >= a && p[0] <= c && p[2] >= b && p[2] <= d;
  const groups = world.prefabs.filter(p => p.type === "dressing");
  const parts = groups.flatMap(g => g.parts || []).filter(p => local(p.p));
  const feet = dressingApi.footprints(world.prefabs);
  const objects = feet.filter(p => !p.door && local(p.sp.pos));
  const pieces = objects.length + parts.length;
  if (room.furnish !== false) {
    const target = Math.max(room.kind === "hall" ? 60 : 30, Math.ceil((c-a)*(d-b)*0.2));
    if (pieces < target) issues.push("VENUE_DENSITY " + room.id + " " + pieces + "/" + target);
    const wallObjects = objects.map(o => ({ p: [o.x,o.y+o.h/2,o.z], s: [2*o.hw,o.h,2*o.hd] }));
    for (const f of dressingApi.roomFaces(world).filter(f => f.room === room.id)) {
      const gap = bareLength(f, [...wallObjects,...parts]);
      if (gap > 3) issues.push("VENUE_EMPTY_WALL " + room.id + " " + f.side + " " + gap.toFixed(2) + "m");
    }
  }
  for (const g of groups) for (const {p,s} of g.colliders || []) if (local(p))
    objects.push({ id: g.id, x:p[0], z:p[2], hw:s[0]/2, hd:s[2]/2, y:p[1]-s[1]/2, h:s[1] });
  for (const o of objects) {
    if (!o.sp?.on && o.y < 1.8) for (const door of feet.filter(f => f.door)) {
      if (Math.abs(o.x-door.x) < o.hw + Math.max(0.45,door.hw) && Math.abs(o.z-door.z) < o.hd + Math.max(0.45,door.hd))
        issues.push("VENUE_BLOCKED_DOOR " + room.id + " " + door.id + " / " + o.id);
    }
    if (o.sp?.type === "kit_item" && o.sp.pos[1] > 0.035 && !o.sp.on && !o.sp.wall &&
        !objects.some(q => q !== o && Math.abs(q.y + q.h - o.sp.pos[1]) < 0.08 &&
          Math.abs(o.x-q.x) <= q.hw && Math.abs(o.z-q.z) <= q.hd) &&
        Math.min(o.x-a,c-o.x,o.z-b,d-o.z) > Math.max(o.hw,o.hd) + 0.15)
      issues.push("VENUE_FLOAT " + room.id + " " + o.id);
  }
  const boxes = parts.filter(p => p.k === "box" && (p.o ?? 1) === 1);
  for (const [i,box] of boxes.entries()) {
    const other = boxes.slice(i+1).find(q => coplanar(box,q));
    if (other) issues.push("COPLANAR_ZFIGHT " + room.id + " " + box.id + " / " + other.id);
  }
  return issues;
}

export function crowdIssues(world, room) {
  const [a,b,c,d] = room.rect, duration = 4;
  const crowd = { id: "probe", count: 40, kind: "dead", seed: 1211, pace: "z_chase",
    spawn: { box: [a+0.72,b+0.72,c-0.72,d-0.72] }, target: [(a+c)/2,d+1] };
  const sim = compileCrowds({ sceneSpec: { duration, crowds: [crowd] }, world });
  const walls = extractObstacles(world).solids.filter(s => s.wall);
  for (let frame = 0; frame <= duration * CROWD_SIM_HZ; frame++) for (let i = 0; i < sim.count; i++) {
    const { x,z } = sim.evalMember(i,frame/CROWD_SIM_HZ);
    for (const w of walls) {
      const along = w.maxX-w.minX >= w.maxZ-w.minZ;
      const onFace = along ? x > w.minX && x < w.maxX : z > w.minZ && z < w.maxZ;
      const pad = AGENT_RADIUS + (onFace ? WALL_REACH_DEAD : 0) - 0.001;
      if (x > w.minX-pad && x < w.maxX+pad && z > w.minZ-pad && z < w.maxZ+pad)
        return ["CROWD_WALL " + room.id + " " + w.id + " agent " + i + " at " + frame/CROWD_SIM_HZ + "s"];
    }
  }
  return [];
}
