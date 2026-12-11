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
import path from "node:path";
import { hash32 } from "../../../channel/atlas/kit/kit.mjs";

export const PLAN_VERSION = 1;
const WALL_T = 0.22; // compile/set.mjs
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

// ---------- programs (one per building type; add a type = add an entry) ----------
// row "front" = along the facade (lobby centred on the entrance), "back" = across the corridor, "rear" = behind a
// back-row room (`behind`). w = nominal width along the corridor (m); the rows are stretched to the shell.
// marks: [id, kind, u, v, extra] with u, v = 0..1 across the room (u along x, v from the room's corridor side).
const PROGRAMS = {
  police_station: {
    front: { depth: [9.5, 11] },
    corridor: { width: [3.4, 3.8] },
    back: { depth: [11, 13] },
    rooms: [
      { id: "lobby", row: "front", w: 14, kind: "lobby", name: "public lobby", words: ["lobby", "front desk", "reception", "foyer", "front counter", "front office"],
        marks: [["front_desk", "desk", 0.5, 0.42, { name: "front desk counter" }], ["lobby_bench", "bench", 0.16, 0.82]] },
      { id: "duty_office", row: "front", side: 1, w: 8, kind: "office", name: "duty office", words: ["duty office", "sergeant's office", "duty sergeant"] },
      { id: "kit_store", row: "front", side: 1, w: 6, kind: "storage", name: "kit store", words: ["kit store", "armoury", "armory", "evidence", "property store"] },
      { id: "canteen", row: "front", side: 1, w: 10, kind: "kitchen", name: "canteen", words: ["canteen", "kitchen", "mess", "break room"] },
      { id: "briefing", row: "front", side: -1, w: 11, kind: "office", name: "briefing room", words: ["briefing", "parade room", "briefing room"] },
      { id: "cid_office", row: "front", side: -1, w: 10, kind: "office", name: "CID office", words: ["cid", "squad room", "detectives", "open plan office", "office"] },
      { id: "interview", row: "front", side: -1, w: 6, kind: "office", name: "interview room", words: ["interview", "interrogation"] },
      { id: "corridor", row: "spine", kind: "corridor", name: "main corridor", words: ["corridor", "hallway", "main corridor", "hall"],
        marks: [] },
      { id: "gym", row: "back", w: 16, kind: "hall", name: "gym hall", furnish: false, words: ["gym", "gymnasium", "training hall"], door: { id: "gym_doors", kind: "double", at: 0.84, state: "closed" } },
      { id: "stair", row: "back", w: 6, kind: "stair_core", name: "stair core", furnish: false, words: ["stair", "stairs", "stairwell", "staircase"], door: { id: "stair_door", at: 0.5, state: "open" },
        marks: [["main_stair", "stair", 0.5, 0.3, { facing: 0 }]] },
      { id: "lockers", row: "back", w: 9, kind: "locker_room", name: "locker room", words: ["locker", "lockers", "changing room", "locker room"], door: { id: "locker_door", at: 0.14, state: "open" },
        marks: [["locker_bench", "bench", 0.55, 0.55]] },
      { id: "control", row: "back", w: 11, kind: "control", name: "control room", words: ["control room", "control", "dispatch", "radio room", "comms"], door: { id: "control_door", at: 0.12, state: "open" },
        marks: [["screen_wall", "screen_wall", 0.62, 0.0], ["radio_desk", "workstation", 0.6, 0.32]] },
      { id: "custody", row: "back", w: 13, kind: "custody", name: "custody suite", words: ["custody", "custody suite", "booking", "charge room", "van dock"], door: { id: "custody_door", kind: "hinged", at: 0.2, state: "closed" },
        marks: [["booking_desk", "desk", 0.52, 0.5, { name: "booking desk" }], ["bench", "bench", 0.12, 0.84]] },
      { id: "cells", row: "back", w: 12, kind: "cells", name: "cell corridor", words: ["cell", "cells", "cell block", "cell corridor", "holding"], noCorridor: true,
        marks: [["cell_1", "cell", 0.2, 1, { wall: "front" }], ["cell_2", "cell", 0.4, 1, { wall: "front" }], ["cell_3", "cell", 0.6, 1, { wall: "front" }], ["cell_4", "cell", 0.8, 1, { wall: "front" }], ["cell_hatches", "point", 0.5, 0.62]] },
      { id: "sally_port", row: "rear", behind: "custody", d: 9, kind: "garage", name: "van dock", words: ["sally port", "van dock", "vehicle bay", "garage", "van bay"] },
    ],
    links: [
      { id: "cell_gate", between: ["custody", "cells"], kind: "hinged", state: "open" },
      { id: "dock_shutter", between: ["custody", "sally_port"], kind: "roller", state: "ajar" },
      { id: "yard_gate", between: ["sally_port", "outside"], kind: "roller", state: "closed", wall: "front" },
    ],
    entrance: { id: "front_doors", room: "lobby", kind: "double", state: "closed", glass: true },
    inner: { id: "lobby_doors", room: "lobby", kind: "double", state: "open", glass: true },
    window: { every: 3.4, w: 1.8, h: 1.35 },
  },
};
export const PLAN_CATEGORIES = Object.keys(PROGRAMS);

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
export function shellFrom(cityAnchor, layoutJson) {
  if (!cityAnchor?.threshold || !layoutJson) return null;
  const idx = cityAnchor.omit?.mass?.[0];
  const mass = idx != null ? layoutJson.mass?.[idx] : (layoutJson.mass || []).find((m) => m.lot === cityAnchor.lot);
  if (!mass?.poly?.length) return null;
  // same algebra as set.mjs (door on the lobby's back wall, out = 180°) and director.js cityToSceneXZ
  const yaw = ((180 - cityAnchor.facingDeg) * Math.PI) / 180;
  const door = [0, 0, 0]; // plan walls stand centred on the room edges (set.mjs `zone.plan`)
  const c = Math.cos(-yaw), s = Math.sin(-yaw);
  const o = [cityAnchor.threshold[0] - (door[0] * c + door[2] * s), cityAnchor.threshold[2] - (-door[0] * s + door[2] * c)];
  const C = Math.cos(yaw), S = Math.sin(yaw);
  const poly = mass.poly.map(([x, z]) => { const dx = x - o[0], dz = z - o[1]; return [r2(dx * C + dz * S), r2(-dx * S + dz * C)]; });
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

// ---------- 1. make a plan ----------
export function makePlan({ category, shell = null, seed = 1, site = null }) {
  const P = PROGRAMS[category];
  if (!P) return null;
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
    doors.push({ id: dd.id || `${r.id}_door`, between: [r.id, corridor.id], kind: dd.kind || "hinged", state: dd.state || "closed", at, ...(dd.glass != null ? { glass: dd.glass } : {}) });
  }
  for (const l of P.links || []) doors.push({ ...l });
  doors.push({ id: P.entrance.id, between: [P.entrance.room, "outside"], kind: P.entrance.kind, state: P.entrance.state, glass: P.entrance.glass, wall: "back", at: 0 });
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
    floors: [{ level: 0, rooms: out.map((r) => ({ id: r.id, kind: r.kind, name: r.name, row: r.row, rect: r.rect, words: r.words, ...(r.furnish === false ? { furnish: false } : {}), marks: r.marks || [] })) }],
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
export function loadOrMakePlan({ file, category, shell, seed, site }) {
  const sig = shellSig(category, shell);
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  if (old && old.signature === sig) return { plan: old.plan, reused: true, file };
  const plan = makePlan({ category, shell, seed, site });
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
  const rooms = plan.floors[0].rooms;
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
    if (d) { at = { room: room.id, door: d.id, x: d.at }; room = rooms.find((q) => q.row === "spine"); }
  }
  return { room, at, score: ranked[0].s };
}

// ---------- 3. the scene's layout (compile/set.mjs format) ----------
export function planLayout(plan, { place = "", bar = "", look = "", reach = 9 } = {}) {
  const rooms = plan.floors[0].rooms;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const hit = matchRoom(plan, { place, bar, look });
  if (!hit) return null;
  const focus = hit.room;
  if (focus.row === "spine" && !hit.at) hit.at = { room: null, door: null, x: 0 }; // "the corridor": its middle
  const keep = new Set([focus.id]);
  const nb = (id) => plan.doors.filter((d) => d.between.includes(id)).map((d) => d.between.find((b) => b !== id)).filter((b) => byId.has(b));
  if (!hit.at) for (const n of nb(focus.id)) keep.add(n);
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
    if (ina && inb) doors.push({ id: d.id, between: [a, b], kind: d.kind, state: d.state, at: d.at, ...(d.wall ? { wall: d.wall } : {}), ...(d.glass != null ? { glass: d.glass } : {}) });
    else {
      // a room left out of this scene: its door stays shut in the wall of the room that is in
      const host = ina ? a : b, gone = ina ? b : a;
      const side = sideToward(byId.get(host), byId.get(gone));
      if (side) doors.push({ id: d.id, between: [host, `plan:${gone}`], kind: d.kind, state: "closed", wall: side, at: d.at ?? null, ghost: true });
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
  for (const w of plan.windows) if (keep.has(w.room)) marks.push({ id: w.id, kind: "window", zone: w.room, wall: "back", pos: [w.x, 0.5], width: w.w, height: w.h });
  // a corridor scene at a door: stand marks by it ("stair_foot" by the stair door, …)
  const corridor = rooms.find((r) => r.row === "spine");
  if (keep.has(corridor.id)) {
    for (const d of plan.doors) {
      if (!d.between.includes(corridor.id)) continue;
      const other = d.between.find((b) => b !== corridor.id);
      const R2 = byId.get(other);
      if (!R2 || !keep.has(other)) continue;
      const z = R2.row === "front" ? corridor.rect[1] + 1.1 : corridor.rect[3] - 1.1;
      marks.push({ id: `${other === "stair" ? "stair" : other}_foot`, kind: "point", zone: corridor.id, pos: [d.at, r2(z)] });
    }
  }
  return {
    category: plan.category,
    outdoor: false,
    plan: true,
    synthetic: false,
    focus: focus.id,
    behind: hit.at?.room || null, // "the gym doors": what is behind the door (the dead come from there)
    focusDoor: hit.at?.door || null, // … and that door: the scene's subject, it stays in the picture with its wall
    focusAt: hit.at ? [hit.at.x, r2((corridor.rect[1] + corridor.rect[3]) / 2)] : null,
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
    planBox: [Math.min(...rooms.map((r) => r.rect[0])), Math.min(...rooms.map((r) => r.rect[1])), Math.max(...rooms.map((r) => r.rect[2])), Math.max(...rooms.map((r) => r.rect[3]))],
  };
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
