// Explicit plans for irregular campuses, below-grade spaces and vessel decks.
import { encloses } from "./lot-geometry.mjs";
import { storeyPlan } from "./storeys.mjs";
import { vesselSpec } from "../../../channel/h3/engine/venue-vessel.js";

export function spatial(program) {
  return !!(program.site || program.vessel || program.underground || program.rooms.some(r => r.floor < 0));
}

function rectangle(rect, id) {
  if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) ||
      rect[2]-rect[0] < 1.5 || rect[3]-rect[1] < 1.5) throw new Error("Invalid rectangle for " + id);
  return rect;
}
const contains = ([a,b,c,d], [x,z,X,Z]) => a <= x && b <= z && c >= X && d >= Z;
const overlaps = ([a,b,c,d], [x,z,X,Z]) => a < X && b < Z && c > x && d > z;
const bounds = rooms => [Math.min(...rooms.map(r => r.rect[0])), Math.min(...rooms.map(r => r.rect[1])),
  Math.max(...rooms.map(r => r.rect[2])), Math.max(...rooms.map(r => r.rect[3]))];

function buildingsOf(site) {
  const buildings = new Map();
  for (const b of site?.buildings || []) {
    if (!b.id || buildings.has(b.id)) throw new Error("Missing or duplicate building " + b.id);
    rectangle(b.rect,b.id);
    for (const other of buildings.values()) if (overlaps(other.rect,b.rect)) throw new Error("Overlapping buildings " + b.id);
    buildings.set(b.id,b);
  }
  return buildings;
}

function prepareRooms(program, buildings) {
  const rooms = new Map();
  for (const source of program.rooms) {
    const { id, kind, building } = source;
    const floor = source.floor ?? 0;
    const outdoor = source.outdoor ?? ["grounds","deck","yard"].includes(kind);
    if (!/^[a-zA-Z0-9_-]+$/.test(id) || rooms.has(id) || !Number.isInteger(floor) || Math.abs(floor) > 128)
      throw new Error("Invalid or duplicate room " + id);
    const rect = rectangle(source.rect,id);
    if (building && (!buildings.has(building) || !contains(buildings.get(building).rect,rect)))
      throw new Error("Room outside its building " + id);
    if (buildings.size && !outdoor && !building) throw new Error("Missing building for " + id);
    if (floor < 0 && (outdoor || source.marks?.some(m => m[1] === "window")))
      throw new Error("Below-grade rooms must be enclosed " + id);
    for (const r of rooms.values()) if (r.floor === floor && overlaps(r.rect,rect))
      throw new Error("Overlapping rooms " + id + " / " + r.id);
    const name = source.name || id.replaceAll("_"," ");
    rooms.set(id, { row:"front", words:[name], marks:[], name, ...source, floor, outdoor,
      ...(outdoor || /^(stair_core|lift_core|tunnel|cabin)$/.test(kind) ? { furnish:false } : {}) });
  }
  if (!rooms.size) throw new Error("A spatial plan needs rooms");
  for (const id of buildings.keys()) if (![...rooms.values()].some(r => r.building === id))
    throw new Error("Empty building " + id);
  return rooms;
}

function door(spec, rooms) {
  if (!Array.isArray(spec.between) || spec.between.length !== 2 || spec.between[0] === spec.between[1] ||
      (spec.wall && !["left","right","front","back"].includes(spec.wall))) throw new Error("Invalid endpoints for " + spec.id);
  const [a,b] = spec.between;
  const A = rooms.get(a), B = rooms.get(b);
  if (!A || (b !== "outside" && !B) || (B && A.floor !== B.floor)) throw new Error("Invalid door " + spec.id);
  const [x,z,X,Z] = A.rect;
  let axis = ["left","right"].includes(spec.wall) ? "z" : "x";
  let range = axis === "x" ? [x,X] : [z,Z];
  if (B) {
    const [u,v,U,V] = B.rect;
    if (x === U || X === u) { axis = "z"; range = [Math.max(z,v), Math.min(Z,V)]; }
    else if (z === V || Z === v) { axis = "x"; range = [Math.max(x,u), Math.min(X,U)]; }
    else throw new Error("Non-adjacent rooms for " + spec.id);
  } else if (A.floor < 0) throw new Error("Underground exit needs a surface landing");
  const at = spec.at ?? (range[0]+range[1])/2;
  const margin = (spec.width ?? (spec.kind === "double" ? 2.4 : 1.15))/2;
  if (!Number.isFinite(margin) || margin <= 0 || !Number.isFinite(at) || at-margin < range[0] || at+margin > range[1]) throw new Error("Door exceeds wall " + spec.id);
  return { state:A.outdoor && !B ? "open" : "closed", kind:A.outdoor && !B ? "passage" : "hinged", ...(!B ? {wall:"back"} : {}), ...spec, axis, at };
}

function connections(program, rooms, height) {
  const links = (program.verticalLinks || []).map(link => {
    if (!Array.isArray(link.between) || link.between.length !== 2) throw new Error("Invalid vertical endpoints " + link.id);
    const [a,b] = link.between.map(id => rooms.get(id));
    const kind = link.kind ?? "stairs";
    const core = kind === "stairs" ? "stair_core" : "lift_core";
    if (!a || !b || !["stairs","lift"].includes(kind) || a.kind !== core || b.kind !== core ||
        a.floor+1 !== b.floor || a.rect.some((n,i) => n !== b.rect[i])) throw new Error("Misaligned core " + link.id);
    return { ...link, kind, rise:height };
  });
  const doors = (program.links || []).map(d => door(d,rooms));
  const all = [...doors,...links];
  if (new Set(all.map(d=>d.id)).size !== all.length || all.some(d=>!d.id)) throw new Error("Invalid link ids");
  const seen = new Set(["outside"]);
  for (const id of seen) for (const link of all) if (link.between.includes(id)) link.between.forEach(next=>seen.add(next));
  for (const id of rooms.keys()) if (!seen.has(id)) throw new Error("No entrance route to " + id);
  return { doors, verticalLinks:links };
}

export function spatialPlan(program, context) {
  const vessel = program.vessel && vesselSpec(program.vessel);
  const shell = vessel && !program.site ? null : context.shell;
  if (vessel && !program.site && !program.rooms.some(r => r.rect))
    return { ...storeyPlan(program,{ ...context, shell }), vessel };
  const buildings = buildingsOf(program.site);
  const rooms = prepareRooms(program,buildings);
  if (program.underground && ![...rooms.values()].some(r=>r.floor<0)) throw new Error("No below-grade room provided");
  if (shell?.poly) for (const entry of [...buildings.values(),...rooms.values()]) {
    if (!encloses(shell.poly,entry.rect)) throw new Error("Outside atlas lot " + entry.id);
  }
  if (vessel?.building && !buildings.has(vessel.building)) throw new Error("Unknown vessel building");
  if (vessel && program.site && !vessel.building) throw new Error("A site needs a vessel building id");
  const height = program.storeyHeight ?? 3.6;
  if (!Number.isFinite(height) || height < 2.6) throw new Error("Invalid storey height");
  const levels = [...new Set([...rooms.values()].map(r=>r.floor))].sort((a,b)=>a-b);
  const floors = levels.map(level => {
    const group = [...rooms.values()].filter(r=>r.floor === level);
    return { level, elevation:level*height, rooms:group, planBox:bounds(group) };
  });
  const [x,z,X,Z] = bounds([...rooms.values()]);
  const windowIds = new Set();
  const windows = (program.windows || []).map(w => {
    if (windowIds.has(w.id)) throw new Error("Duplicate window " + w.id);
    windowIds.add(w.id);
    const r = rooms.get(w.room);
    if (!r || r.floor < 0 || !w.id || !Number.isFinite(w.at)) throw new Error("Invalid window " + w.id);
    const win = { wall:"back", w:1.5, h:1.1, ...w, x:w.at };
    const axis = ["left","right"].includes(win.wall) ? 1 : 0;
    if (!["left","right","front","back"].includes(win.wall) || !Number.isFinite(win.w) || !Number.isFinite(win.h) ||
        win.w <= 0 || win.h <= 0 || win.h+1 > height || win.at-win.w/2 < r.rect[axis]+0.35 ||
        win.at+win.w/2 > r.rect[axis+2]-0.35) throw new Error("Window exceeds wall " + w.id);
    return win;
  });
  return { category:context.category, site:context.site, ...(context.venueId ? {venueId:context.venueId} : {}),
    ...connections(program,rooms,height), storeyHeight:height, floors, windows, shell, size:[X-x,Z-z], notes:[],
    ...(program.site ? { campus:{ buildings:[...buildings.values()], lot:shell?.lot } } : {}),
    ...(vessel ? { vessel } : {}) };
}
