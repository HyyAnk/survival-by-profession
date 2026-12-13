// Stage-only detail. A recipe describes clusters in metres on a support. Allocation runs
// in the support's frame, independently of camera visibility and without changing the pool.
import { dispatchDetail } from "./interior-dispatch.mjs";

const mm = x => Math.round(x * 1000) / 1000;
const margin = 0.015;
const maxHeight = 0.22;

function toWorld(desk, x, y, z) {
  // Keep half-millimetre part centres exact so the headset pads meet their sliders.
  return [mm(desk.x + desk.c * x + desk.s * z), desk.top + y, mm(desk.z - desk.s * x + desk.c * z)];
}

// Project an oriented footprint onto this desk. Conservative for oblique obstacles.
function project(desk, p, w, d, yaw = 0) {
  const x = p[0] - desk.x, z = p[2] - desk.z;
  const c = Math.abs(Math.cos(yaw - desk.yaw)), s = Math.abs(Math.sin(yaw - desk.yaw));
  return { x: x * desk.c - z * desk.s, z: x * desk.s + z * desk.c, w: c * w + s * d, d: s * w + c * d };
}

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + margin && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + margin;
}

function deskInRoom(sp, world, rooms) {
  if (sp.type !== "kit_item" || sp.item !== "furniture" || sp.params?.variant !== "desk" ||
      sp.params.state === "broken" || !sp.id || !sp.pos || sp.size?.length !== 3) return null;
  const [x, y, z] = sp.pos, [w, h, d] = sp.size, yaw = sp.rotY ?? 0;
  if (![x, y, z, w, h, d, yaw].every(Number.isFinite) || Math.min(w, h, d) <= 0) return null;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const hw = (Math.abs(c) * w + Math.abs(s) * d) / 2, hd = (Math.abs(c) * d + Math.abs(s) * w) / 2;
  const room = rooms.find(id => {
    const [lo, hi] = world.rooms[id].box;
    return x - hw >= lo[0] && x + hw <= hi[0] && z - hd >= lo[2] && z + hd <= hi[2] &&
      y >= lo[1] && y + h + maxHeight <= hi[1];
  });
  if (!room) return null;
  return { id: sp.id, room, x, z, w, d, top: y + h, yaw, c, s, variant: "desk", occupied: [] };
}

function reservePart(desk, part) {
  if (!part?.p || !part.s || (part.n && part.n !== "y")) return;
  const half = part.k === "box" ? part.s[1] / 2 : 0;
  if (part.p[1] + half < desk.top - 0.005 || part.p[1] - half > desk.top + maxHeight) return;
  desk.occupied.push(project(desk, part.p, part.s[0], part.s.at(-1), part.r));
}

function reserve(desk, sp) {
  if (sp.type === "dressing") {
    for (const part of sp.parts || []) reservePart(desk, part);
    return;
  }
  if (!sp.pos || sp.id === desk.id || sp.size?.length === 2) return;
  const [w, h, d] = sp.size || [0.32, 0.32, 0.32];
  const bottom = sp.pos[1] - (sp.type === "wall_box" ? h / 2 : 0);
  if (bottom > desk.top + maxHeight || bottom + h < desk.top - 0.005) return;
  const footprint = project(desk, sp.pos, w, d, sp.rotY);
  if (!overlaps(footprint, { w: desk.w, d: desk.d, x: 0, z: 0 })) return;
  if (sp.item === "workstation" && Math.abs(bottom - desk.top) <= 0.01) desk.variant = sp.params?.variant;
  desk.occupied.push(footprint);
}

function stageCluster(desk, cluster, id) {
  const { x, z, w, h, d } = cluster;
  const parts = cluster.parts.map((part, i) => {
    const [dx, dy, dz] = part.p;
    return { ...part, id: `${id}_${i}`, p: toWorld(desk, x + dx, dy, z + dz), r: mm(desk.yaw + (part.r ?? 0)) };
  });
  return { id, type: "dressing", cut: "keep", pos: toWorld(desk, x, h / 2, z), size: [w, h, d], parts };
}

function boardPrints(prefabs, rooms) {
  const boards = [];
  for (const sp of prefabs) {
    if (sp.type !== "dressing" || !sp.on || sp.cut !== "mount") continue;
    for (const part of sp.parts || []) {
      if (part.k !== "decal" || !["map", "roster"].includes(part.t)) continue;
      const room = rooms.find(key => part.id === `pk_${key}_${part.t}_1`);
      if (room) boards.push({ room, id: part.id, kind: part.t, part });
    }
  }
  return boards;
}

export function addInteriorDetail({ world, rooms, seed, reservedTops, removed, additions, near }) {
  const desks = world.prefabs.map(sp => deskInRoom(sp, world, rooms)).filter(Boolean);
  const prefabs = [...world.prefabs, ...additions];
  const ids = new Set(prefabs.map(sp => sp.id));
  for (const desk of desks) {
    for (const sp of prefabs) reserve(desk, sp);
    for (const top of reservedTops) {
      if (top.kit) reserve(desk, top.kit);
      if (top.part) reservePart(desk, top.part);
    }
  }
  function place(desk, cluster) {
    const id = `interior_${desk.id}_${cluster.id}`;
    // Only a different support size can select a fallback slot. Occupation by a
    // story prop suppresses a cluster at its fixed position until that space clears.
    if (Math.abs(cluster.x) + cluster.w / 2 > desk.w / 2 - margin ||
        Math.abs(cluster.z) + cluster.d / 2 > desk.d / 2 - margin || cluster.h > maxHeight) return false;
    if (removed.has(id) || ids.has(id) || desk.occupied.some(other => overlaps(cluster, other))) return true;
    desk.occupied.push(cluster);
    ids.add(id);
    const at = toWorld(desk, cluster.x, cluster.h / 2, cluster.z);
    if (cluster.tier !== "near" || near(at)) world.prefabs.push(stageCluster(desk, cluster, id));
    return true;
  }
  // Only touch the compiler's copied wall parts. Their mounts, cutaway behavior and patina survive.
  const boards = boardPrints(world.prefabs, rooms);
  const print = (board, kind) => { board.part.t = kind; };
  dispatchDetail({ desks, boards, place, print, seed });
}
