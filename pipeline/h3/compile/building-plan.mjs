// H3 building plans (docs/h3-hero-sets.md "Building plans", pilot 2026-12-11).
//
// A place the story goes INTO is one real building, not a stand-in room set per scene:
//   1. SHELL   = the atlas building: its footprint polygon (city layout `mass`) and its entrance anchor, turned into
//                the plan frame (facade inside face on z = 0, the street on -z, the entrance door at x = 0).
//   2. PROGRAM = the rooms a building of that type has (police station: lobby, offices, a corridor spine, custody
//                suite + cells + van dock, gym, lockers, stairs, control room …), packed inside the shell from a seed.
//   3. CANON   = the plan is saved once per atlas site (channel/atlas/sets/<site>/_plan.json for real episodes,
//                <ep>/h3/sets/<site>__plan.json for tests) and every later scene / episode / sequel reuses it.
//   4. SCENE   = planLayout(): the room the scene's place names + its door neighbours (+ the corridor), in plan
//                coordinates — so the corridor is in the same spot in every scene — as an ordinary H3 layout
//                (zones / doors / marks) for compile/set.mjs. Rooms left out keep a closed door in the corridor wall.
//
//   import { loadOrMakePlan, planLayout, PLAN_CATEGORIES } from "./building-plan.mjs";

import fs from "node:fs";
import { spatial, spatialPlan } from "../venue/site-plan.mjs";
import { siteLayout } from "../venue/site-stage.mjs";
import { storeyPlan, usesStoreys } from "../venue/storeys.mjs";
import path from "node:path";
import { venues, venueSignature } from "../venue/registry.mjs";

export const PLAN_VERSION = 1;
const r2 = (v) => Math.round(v * 100) / 100;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PLAN_CATEGORIES = venues.categories;

// ---------- shell: the footprint in the plan frame ----------
function inPoly(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** The atlas building as the plan frame sees it: footprint polygon + the city transform (set.mjs `cityRef`). */
export function shellFrom(cityAnchor, layoutJson, program = null) {
  if (!cityAnchor?.threshold || !layoutJson) return null;
  const idx = cityAnchor.omit?.mass?.[0];
  const lot = program?.site && layoutJson.lots?.find(l => l.id === cityAnchor.lot);
  if (program?.site && !lot) return null;
  const mass = lot || (idx != null ? layoutJson.mass?.[idx] : (layoutJson.mass || []).find((m) => m.lot === cityAnchor.lot));
  if (!mass?.poly?.length) return null;
  // same algebra as set.mjs (door on the lobby's back wall, out = 180°) and director.js cityToSceneXZ
  const yaw = ((180 - cityAnchor.facingDeg) * Math.PI) / 180;
  const door = [0, 0, 0]; // plan walls stand centred on the room edges (set.mjs `zone.plan`)
  const c = Math.cos(-yaw), s = Math.sin(-yaw);
  const o = [cityAnchor.threshold[0] - (door[0] * c + door[2] * s), cityAnchor.threshold[2] - (-door[0] * s + door[2] * c)];
  const C = Math.cos(yaw), S = Math.sin(yaw);
  const poly = mass.poly.map(([x, z]) => { const dx = x - o[0], dz = z - o[1]; return [r2(dx * C + dz * S), r2(-dx * S + dz * C)]; });
  if (lot) return { poly, lot:lot.id, mass:null, door, source:layoutJson.blocks ? "W5" : "atlas" };
  return { poly, height: mass.h || 12, floors: Math.max(1, Math.round((mass.h || 4) / 3.6)), mass: idx ?? null, lot: cityAnchor.lot || mass.lot || null, door };
}

// the facade line z = 1 inside the shell: how far it runs each way from the entrance
function facadeReach(poly, z = 1) {
  if (!poly) return [-60, 60];
  let lo = 0, hi = 0;
  while (lo > -300 && inPoly(poly, lo - 1, z)) lo -= 1;
  while (hi < 300 && inPoly(poly, hi + 1, z)) hi += 1;
  return [lo, hi];
}

function doorSize(spec) {
  return {
    ...(spec.width != null ? { width: spec.width } : {}),
    ...(spec.height != null ? { height: spec.height } : {}),
  };
}

// ---------- 1. make a plan ----------
export function makePlan({ category, shell = null, seed = 1, site = null, venueId = null }) {
  const venue = venues.resolve({ category, site, venueId });
  const P = venue?.program;
  if (!P) return null;
  if (spatial(P)) return spatialPlan(P, { category, shell, site, venueId:venue.meta.id, seed });
  if (usesStoreys(P)) return storeyPlan(P, { category, shell, site, venueId: venue.meta.id, seed });
  const R = rng(seed);
  const pick = ([a, b]) => a + R() * (b - a);
  const vary = (w) => w * (0.92 + R() * 0.16);
  const Df = r2(pick(P.front.depth)), Wc = r2(pick(P.corridor.width)), Db = r2(pick(P.back.depth));
  const rooms = P.rooms.map((r) => ({ ...r, wv: r.w ? vary(r.w) : 0 }));
  const lobby = rooms.find((r) => r.row === "front" && !r.side);
  const backRow = rooms.filter((r) => r.row === "back");
  const sumBack = backRow.reduce((s, r) => s + r.wv, 0);
  // half length of the corridor: the back row decides; the shell may cut it (keep 1 m of wall at each end)
  const [lo, hi] = facadeReach(shell?.poly);
  let X = sumBack / 2;
  X = Math.min(X, -lo - 1, hi - 1);
  if (X < lobby.wv / 2 + 4) X = lobby.wv / 2 + 4; // a shell too small still gets a building (reported below)
  const out = [];
  const z0f = 0, z1f = Df, z0c = Df, z1c = Df + Wc, z0b = z1c, z1b = z1c + Db;
  // front row: lobby on the entrance, the others outward on their side, stretched to fill [lobby edge, ±X]
  out.push({ ...lobby, rect: [r2(-lobby.wv / 2), z0f, r2(lobby.wv / 2), z1f] });
  for (const side of [1, -1]) {
    const list = rooms.filter((r) => r.row === "front" && r.side === side);
    const span = X - lobby.wv / 2, sum = list.reduce((s, r) => s + r.wv, 0);
    let u = lobby.wv / 2;
    for (const r of list) {
      const w = (r.wv * span) / sum;
      const a = side > 0 ? u : -(u + w), b = side > 0 ? u + w : -u;
      out.push({ ...r, rect: [r2(a), z0f, r2(b), z1f] });
      u += w;
    }
  }
  out.push({ ...rooms.find((r) => r.row === "spine"), rect: [r2(-X), z0c, r2(X), z1c] });
  let u = -X;
  for (const r of backRow) {
    const w = (r.wv * 2 * X) / sumBack;
    out.push({ ...r, rect: [r2(u), z0b, r2(u + w), z1b] });
    u += w;
  }
  for (const r of rooms.filter((x) => x.row === "rear")) {
    const host = out.find((x) => x.id === r.behind);
    if (host) out.push({ ...r, rect: [host.rect[0], z1b, host.rect[2], r2(z1b + vary(r.d || 8))] });
  }
  // doors: every room on the corridor gets one (at = a fraction along its corridor wall), then the program links
  const doors = [];
  const corridor = out.find((r) => r.row === "spine");
  for (const r of out) {
    if (r.row === "spine" || r.row === "rear" || r.noCorridor) continue;
    const dd = r.id === lobby.id ? P.inner : r.door || {};
    const f = dd.at ?? 0.5;
    const at = r2(r.rect[0] + Math.max(1.0, Math.min(r.rect[2] - r.rect[0] - 1.0, (r.rect[2] - r.rect[0]) * f)));
    doors.push({ id: dd.id || `${r.id}_door`, between: [r.id, corridor.id], kind: dd.kind || "hinged", state: dd.state || "closed", at, ...doorSize(dd), ...(dd.glass != null ? { glass: dd.glass } : {}) });
  }
  for (const l of P.links || []) doors.push({ ...l });
  doors.push({ id: P.entrance.id, between: [P.entrance.room, "outside"], kind: P.entrance.kind, state: P.entrance.state, glass: P.entrance.glass, wall: "back", at: 0, ...doorSize(P.entrance) });
  // windows: facade rooms, one every P.window.every m, clear of the entrance
  const windows = [];
  for (const r of out.filter((x) => x.row === "front")) {
    const len = r.rect[2] - r.rect[0], n = Math.max(1, Math.floor(len / P.window.every));
    for (let i = 0; i < n; i++) {
      const x = r2(r.rect[0] + (len * (i + 0.5)) / n);
      if (Math.abs(x) < 2.4) continue;
      windows.push({ id: `win_${r.id}_${i}`, room: r.id, x, w: P.window.w, h: P.window.h });
    }
  }
  // the plan inside the shell?
  const notes = [];
  if (shell?.poly) {
    const zMax = Math.max(...out.map((r) => r.rect[3]));
    for (const [x, z] of [[-X, 0.5], [X, 0.5], [-X, zMax], [X, zMax]]) if (!inPoly(shell.poly, x, z)) notes.push(`plan corner [${r2(x)}, ${r2(z)}] is outside the building footprint`);
  }
  return {
    category,
    site,
    ...(venueSignature(venue) ? { venueId: venue.meta.id } : {}),
    floors: [{ level: 0, rooms: out.map((r) => ({ id: r.id, kind: r.kind, name: r.name, row: r.row, rect: r.rect, words: r.words, ...(r.components ? { components:r.components } : {}), ...(r.furnish === false ? { furnish: false } : {}), marks: r.marks || [] })) }],
    doors,
    windows,
    size: [r2(2 * X), r2(Math.max(...out.map((r) => r.rect[3])))],
    shell: shell ? { mass: shell.mass, lot: shell.lot, floors: shell.floors, height: shell.height, poly: shell.poly } : null,
    notes,
  };
}

function shellSig(category, shell) {
  return `${category}|${PLAN_VERSION}|${shell ? `${shell.lot}:${shell.mass}:${shell.poly.map((p) => p.map((v) => Math.round(v)).join(",")).join(";")}` : "none"}`;
}

/** The canon plan of a site: reuse the saved one, else make it (an old one is kept as .vN.json). */
export function loadOrMakePlan({ file, category, shell, seed, site, venueId = null }) {
  const venue = venues.resolve({ category, site, venueId });
  if (!venue) return null;
  const components = venue.program.rooms.filter(r => r.components?.length).map(r => [r.id,r.components]);
  const sig = shellSig(category, shell) + venueSignature(venue) +
    (components.length ? "|components-1:" + JSON.stringify(components) : "") +
    (spatial(venue.program) ? "|site-1:" + JSON.stringify([site,seed,shell,venue.program]) :
      usesStoreys(venue.program) ? "|storeys-1:" + JSON.stringify([site, seed, shell?.height, shell?.floors, shell?.poly]) : "");
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  if (old && old.signature === sig) return { plan: old.plan, reused: true, file };
  const plan = makePlan({ category, shell, seed, site, venueId });
  if (!plan) return null;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (old) {
    let n = 1;
    while (fs.existsSync(file.replace(/\.json$/, `.v${n}.json`))) n++;
    fs.renameSync(file, file.replace(/\.json$/, `.v${n}.json`));
  }
  fs.writeFileSync(file, JSON.stringify({ version: PLAN_VERSION, made: new Date().toISOString().slice(0, 16), seed, signature: sig, approved: false, plan }, null, 1));
  return { plan, reused: false, file, replaced: !!old };
}

// ---------- 2. which room a scene's place is ----------
const norm = (s) => ` ${String(s || "").toLowerCase().replace(/[^a-z0-9']+/g, " ").trim()} `;
export function matchRoom(plan, { place = "", bar = "", look = "" } = {}) {
  const rooms = plan.floors.flatMap(f => f.rooms);
  const score = (txt, wgt) => {
    const t = norm(txt);
    return rooms.map((r) => ({ r, s: Math.max(0, ...r.words.map((w) => (t.includes(norm(w)) ? wgt * (1 + norm(w).length / 40) : 0))) }));
  };
  const tot = new Map(rooms.map((r) => [r.id, 0]));
  for (const [txt, wgt] of [[place, 3], [bar, 2], [look, 1]]) for (const { r, s } of score(txt, wgt)) tot.set(r.id, tot.get(r.id) + s);
  const ranked = rooms.map((r) => ({ r, s: tot.get(r.id) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  if (!ranked.length) return null;
  let room = ranked[0].r, at = null;
  // "the gym doors" / "outside the control room": the scene is in the corridor at that room's door
  if (/\b(doors?|outside)\b/.test(norm(place)) && room.row !== "spine") {
    const d = plan.doors.find((x) => x.between.includes(room.id) && x.between.some((b) => rooms.find((q) => q.id === b)?.row === "spine"));
    if (d) { at = { room: room.id, door: d.id, x: d.at }; room = rooms.find((q) => q.row === "spine" && d.between.includes(q.id)); }
  }
  return { room, at, score: ranked[0].s };
}

// ---------- 3. the scene's layout (compile/set.mjs format) ----------
export function planLayout(plan, { place = "", bar = "", look = "", reach = 9, roomId = null } = {}) {
  const hit = roomId ? { room: plan.floors.flatMap(f => f.rooms).find(r => r.id === roomId), at: null }
    : matchRoom(plan, { place, bar, look });
  if (!hit?.room) return null;
  const focus = hit.room;
  const floor = plan.floors.find(f => f.rooms.includes(focus));
  const rooms = floor.rooms;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const stacked = plan.storeyHeight != null;
  if (stacked && focus.row === "spine" && !hit.at)
    hit.at = { room: null, door: null, x: (focus.rect[0]+focus.rect[2])/2 };
  if (focus.row === "spine" && !hit.at) hit.at = { room: null, door: null, x: 0 }; // "the corridor": its middle
  const keep = new Set([focus.id]);
  const nb = (id) => plan.doors.filter((d) => d.between.includes(id)).map((d) => d.between.find((b) => b !== id)).filter((b) => byId.has(b));
  if (stacked || !hit.at) for (const n of nb(focus.id)) keep.add(n);
  else {
    // in the corridor at a door: the room behind it + the rooms whose corridor door is within `reach`
    if (hit.at.room) keep.add(hit.at.room);
    // … and the room across the corridor from that door: the camera stands in it to film the door through the cut wall
    const across = rooms.find((r) => r.row !== byId.get(hit.at.room || "")?.row && (r.row === "front" || r.row === "back") && r.rect[0] < hit.at.x && r.rect[2] > hit.at.x);
    if (across) keep.add(across.id);
    for (const d of plan.doors) {
      const other = d.between.find((b) => b !== focus.id);
      // only rooms whose door stands open (a shut door shows nothing behind it)
      if (d.between.includes(focus.id) && byId.has(other) && d.state !== "closed" && Math.abs(d.at - hit.at.x) <= reach) keep.add(other);
    }
  }
  const zones = [...keep].map((id) => byId.get(id)).map((r) => ({
    id: r.id,
    kind: r.kind,
    ...(r.components ? { components:r.components } : {}),
    ...(stacked ? { h: plan.storeyHeight - 0.15, outdoor: !!r.outdoor } : {}),
    name: r.name,
    w: r2(r.rect[2] - r.rect[0]),
    d: r2(r.rect[3] - r.rect[1]),
    at: [r2((r.rect[0] + r.rect[2]) / 2), r2((r.rect[1] + r.rect[3]) / 2)],
    corridorSide: r.row === "front" ? "front" : r.row === "back" ? "back" : null,
    openSide: "none", // a real building: every wall stands (the camera's cutaway hides what is in its way)
    plan: true,
    ...(r.furnish === false ? { furnish: false } : {}),
  }));
  const doors = [];
  for (const d of plan.doors) {
    const [a, b] = d.between;
    const ina = keep.has(a), inb = keep.has(b) || b === "outside";
    if (!ina && !keep.has(b)) continue;
    if (ina && inb) doors.push({ id: d.id, between: [a, b], kind: d.kind, state: d.state, at: d.at, ...doorSize(d), ...(d.wall ? { wall: d.wall } : {}), ...(d.glass != null ? { glass: d.glass } : {}) });
    else {
      // a room left out of this scene: its door stays shut in the wall of the room that is in
      const host = ina ? a : b, gone = ina ? b : a;
      const side = sideToward(byId.get(host), byId.get(gone));
      if (side) doors.push({ id: d.id, between: [host, `plan:${gone}`], kind: d.kind, state: "closed", wall: side, at: d.at ?? null, ...doorSize(d), ghost: true });
    }
  }
  const marks = [];
  for (const id of keep) {
    const r = byId.get(id);
    const [x0, z0, x1, z1] = r.rect;
    const corridorSide = r.row === "front" ? "front" : "back"; // v = 0 on the corridor side
    for (const [mid, kind, u, v, extra = {}] of r.marks || []) {
      const x = x0 + (x1 - x0) * u;
      let z = corridorSide === "back" ? z0 + (z1 - z0) * v : z1 - (z1 - z0) * v;
      const m = { id: mid, kind, zone: r.id, pos: [r2(x), r2(z)], ...(extra.name ? { name: extra.name } : {}), ...(extra.wall ? { wall: extra.wall } : {}), ...(extra.facing != null ? { facing: extra.facing } : {}) };
      if (kind === "screen_wall") m.pos = [r2(x), r2(z0 + 1)];
      marks.push(m);
    }
  }
  for (const w of plan.windows) if (keep.has(w.room)) marks.push({ id: w.id, kind: "window", zone: w.room, wall: w.wall || "back", pos: w.wall ? windowPoint(byId.get(w.room), w) : [w.x, 0.5], width: w.w, height: w.h });
  // a corridor scene at a door: stand marks by it ("stair_foot" by the stair door, …)
  const corridor = focus.row === "spine" ? focus : rooms.find((r) => r.row === "spine");
  if (corridor && keep.has(corridor.id)) {
    for (const d of plan.doors) {
      if (!d.between.includes(corridor.id)) continue;
      const other = d.between.find((b) => b !== corridor.id);
      const R2 = byId.get(other);
      if (!R2 || !keep.has(other)) continue;
      const z = R2.row === "front" ? corridor.rect[1] + 1.1 : corridor.rect[3] - 1.1;
      let pos = [d.at, r2(z)];
      if (stacked) {
        const [x0,z0,x1,z1] = corridor.rect;
        const wall = sideToward(corridor, R2);
        pos = d.axis === "z" ? [r2(wall === "right" ? x1-0.8 : x0+0.8),d.at]
          : [d.at,r2(wall === "front" ? z1-0.8 : z0+0.8)];
      }
      marks.push({ id: `${other === "stair" ? "stair" : other}_foot`, kind: "point", zone: corridor.id, pos });
    }
  }
  return {
    category: plan.category,
    ...(plan.venueId ? { venueId: plan.venueId } : {}),
    outdoor: !!focus.outdoor,
    ...siteLayout(plan,floor,focus),
    ...(stacked ? { storey: {
      level: floor.level, elevation: floor.elevation, height: plan.storeyHeight,
      rooms, connections: plan.verticalLinks.filter(l => l.between.some(id => byId.has(id))),
      continuesAbove: plan.verticalLinks.filter(l => l.kind === "stairs").map(l => l.between[0]),
    } } : {}),
    plan: true,
    synthetic: false,
    focus: focus.id,
    behind: hit.at?.room || null, // "the gym doors": what is behind the door (the dead come from there)
    focusDoor: hit.at?.door || null, // … and that door: the scene's subject, it stays in the picture with its wall
    focusAt: hit.at ? (focus.axis === "z"
      ? [r2((focus.rect[0]+focus.rect[2])/2), hit.at.door ? hit.at.x : r2((focus.rect[1]+focus.rect[3])/2)]
      : [hit.at.x, r2((corridor.rect[1] + corridor.rect[3]) / 2)]) : null,
    // where the cameras stand round the action (compile-scene adds it to every `from`): at a door off the corridor, on
    // the corridor's side of that door — never inside the room behind it, looking out through the wall with the door;
    // a room scene: from its corridor side too, looking at the room's show wall (where its dressing goes)
    camFrom: (byId.get(hit.at?.room || focus.id)?.row === "back") ? 180 : 0,
    zones,
    doors,
    marks,
    // the city sits round the plan, not round whichever door this scene happens to show
    cityRef: { pos: [0, 0, 0], wall: "back" },
    // the whole ground floor: set.mjs lays a slab under / over it, so a camera looking past a cut wall into a room this
    // scene leaves out sees floor and ceiling, not the city's lawn and the sky
    planBox: floor.planBox || [Math.min(...rooms.map((r) => r.rect[0])), Math.min(...rooms.map((r) => r.rect[1])), Math.max(...rooms.map((r) => r.rect[2])), Math.max(...rooms.map((r) => r.rect[3]))],
  };
}

function windowPoint(room, w) {
  const [a,b,c,d] = room.rect;
  if (w.wall === "left" || w.wall === "right") return [w.wall === "left" ? a+0.5 : c-0.5,w.at];
  return [w.at,w.wall === "front" ? d-0.5 : b+0.5];
}

// the wall side of `host` that faces `other` (rooms of one plan touch on a shared line)
function sideToward(host, other) {
  if (!host || !other) return null;
  const [a0, b0, a1, b1] = host.rect, [c0, d0, c1, d1] = other.rect;
  const eps = 0.05;
  if (Math.abs(b1 - d0) < eps) return "front";
  if (Math.abs(b0 - d1) < eps) return "back";
  if (Math.abs(a1 - c0) < eps) return "right";
  if (Math.abs(a0 - c1) < eps) return "left";
  return null;
}
