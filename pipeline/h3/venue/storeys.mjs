import { dimensions, packFloor } from "./floor-packing.mjs";

export function usesStoreys(program) {
  return Boolean(program?.shape || program?.storeyHeight || program?.lift || program?.floors ||
    program?.rooms.some(r => r.floor != null || r.wing || ["atrium", "mezzanine", "yard", "lift_core"].includes(r.kind) ||
      (r.kind === "hall" && !r.row)));
}

function shared(a, b) {
  const [x,z,X,Z] = a.rect, [u,v,U,V] = b.rect;
  if ((x === U || X === u) && Math.min(Z,V) - Math.max(z,v) >= 1.4)
    return { axis: "z", at: (Math.min(Z,V) + Math.max(z,v)) / 2 };
  if ((z === V || Z === v) && Math.min(X,U) - Math.max(x,u) >= 1.4)
    return { axis: "x", at: (Math.min(X,U) + Math.max(x,u)) / 2 };
  return null;
}

function connectFloor(floor, program) {
  const rooms = floor.rooms, corridor = rooms.find(r => r.row === "spine");
  const doors = [];
  function link(a, b, spec = {}) {
    const edge = shared(a,b);
    if (!edge) throw new Error("Non-adjacent rooms " + a.id + " / " + b.id);
    const id = spec.id ?? a.id + "_door";
    const opening = a.row === "spine" && b.row === "spine";
    doors.push({ id, between: [a.id, b.id], kind: spec.kind || (opening ? "double" : "hinged"),
      state: spec.state || (opening ? "open" : "closed"), ...edge, ...spec });
  }
  for (const room of rooms) {
    if (room === corridor || room.outdoor) continue;
    const peer = rooms.find(other => other !== room && other.row === "spine" && shared(room, other))
      || rooms.find(other => other.row === "span" && other.rect[2] === room.rect[0] && shared(room, other));
    if (!peer) throw new Error("No shared corridor or hall edge for " + room.id);
    link(room, peer, room.door);
  }
  if (floor.level === 0) {
    const lobby = rooms.find(r => r.id === program.entrance?.room) || rooms.find(r => r.row === "front" && r.rect[0] < 0 && r.rect[2] > 0);
    if (!lobby || lobby.rect[1] !== 0 || lobby.rect[0] > -0.85 || lobby.rect[2] < 0.85)
      throw new Error("Ground entrance needs a front room centered at x=0");
    doors.push({ id: "entrance", kind: "double", state: "closed", ...program.entrance,
      between: [lobby.id, "outside"], wall: "back", at: 0 });
    const yard = rooms.find(r => r.outdoor);
    if (yard) {
      const candidates = rooms.filter(r => !r.outdoor && shared(yard, r));
      const access = candidates.find(r => r.row === "spine") || candidates.find(r => !r.core) || candidates[0];
      if (!access) throw new Error("A yard needs an adjacent rear room or wing");
      link(yard, access, { id: yard.id + "_access", ...yard.door });
      doors.push({ id: yard.id + "_gate", kind: "roller", state: "open", width: 3.6,
        between: [yard.id, "outside"], wall: "front", at: 0 });
    }
  }
  return doors;
}

function windowsFor(floor, program) {
  const windows = [];
  for (const room of floor.rooms.filter(r => r.row === "front")) {
    const [x, , X] = room.rect;
    const w = program.window?.w ?? 1.6;
    const n = Math.max(1, Math.floor((X-x)/(program.window?.every || 3.6)));
    for (let i = 0; i < n; i++) {
      const at = x + (X-x) * (i+0.5)/n;
      if (X-x < w+0.5 || (!floor.level && Math.abs(at) < w/2 + 1.6)) continue;
      windows.push({ room: room.id, id: room.id+"_window_"+i, x: at, w, h: program.window?.h ?? 1.35 });
    }
  }
  return windows;
}

function betweenLevels(floors, storey) {
  const links = [];
  for (const floor of floors.slice(1)) {
    const below = floors[floor.level-1].rooms;
    for (const r of floor.rooms) {
      if (!r.core && !r.atrium) continue;
      const from = below.find(q => r.core ? q.core === r.core : q.id === r.atrium || q.atrium === r.atrium);
      if (!from || !from.rect.every((v,i) => v === r.rect[i]))
        throw new Error("Missing or misaligned lower landing for " + r.id);
      links.push({ id: from.id + "_up", kind: r.kind === "lift_core" ? "lift" : "stairs", between: [from.id,r.id], rise: storey });
    }
  }
  return links;
}

export function storeyPlan(program, { category, shell = null, site = null, venueId = null }) {
  const ids = new Set();
  for (const r of program.rooms) {
    if (!/^[a-zA-Z0-9_-]+$/.test(r.id) || ids.has(r.id) || !Number.isInteger(r.floor ?? 0) || (r.floor ?? 0) < 0 ||
        (r.w != null && (!Number.isFinite(r.w) || r.w <= 0))) throw new Error("Invalid room " + r.id);
    if ((r.floor ?? 0) && ["stair_core", "lift_core", "yard"].includes(r.kind)) throw new Error("Declare cores and yard on level zero");
    if (r.kind === "atrium" && r.span != null && (!Number.isInteger(r.span) || r.span < 2))
      throw new Error("Atrium span must cover at least two floors");
    ids.add(r.id);
  }
  if (program.rooms.filter(r => r.kind === "atrium").length > 1) throw new Error("Only one atrium per building");
  if (program.rooms.filter(r => r.kind === "yard").length > 1) throw new Error("Only one rear yard per building");
  if (program.floors != null && (!Number.isInteger(program.floors) || program.floors < 1)) throw new Error("Invalid storey count");
  const levels = Math.max(program.floors ?? 1, ...program.rooms.map(r => (r.floor ?? 0) + (r.kind === "atrium" ? r.span ?? 2 : 1)));
  if (!Number.isInteger(levels) || levels < 1 || levels > 128) throw new Error("Invalid storey count");
  const d = dimensions(program, shell, levels);
  const floors = Array.from({ length: levels }, (_, level) => packFloor(program, d, level));
  const rooms = floors.flatMap(f => f.rooms);
  if (new Set(rooms.map(r => r.id)).size !== rooms.length || [...ids].some(id => !rooms.some(r => r.id === id)))
    throw new Error("Duplicate or missing generated room id");
  const doors = floors.flatMap(f => connectFloor(f, program));
  for (const link of program.links || []) {
    const [a,b] = link.between.map(id => rooms.find(r => r.id === id));
    if (!a || (link.between[1] !== "outside" && (!b || a.floor !== b.floor || !shared(a,b))))
      throw new Error("Invalid horizontal link " + link.id);
    const index = doors.findIndex(other => link.between.every(id => other.between.includes(id)));
    if (index >= 0) doors[index] = { ...doors[index], ...link };
    else doors.push({ state: "closed", kind: "hinged", ...(b ? shared(a,b) : {}), ...link });
  }
  if (new Set(doors.map(x => x.id)).size !== doors.length) throw new Error("Duplicate door id");
  const size = [Math.max(...rooms.map(r => r.rect[2])) - Math.min(...rooms.map(r => r.rect[0])), Math.max(...rooms.map(r => r.rect[3]))];
  return { category, site, ...(venueId ? { venueId } : {}), floors, doors, windows: floors.flatMap(f => windowsFor(f, program)),
    verticalLinks: betweenLevels(floors, d.storey), storeyHeight: d.storey, shell, size, notes: [] };
}
