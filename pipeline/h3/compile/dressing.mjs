// H3 hero sets — set dressing (2026-12-11, docs/h3-hero-sets.md). The compiler's set (set.mjs) is the room: walls,
// doors, furniture by building type. This is the NEAR detail a camera at 1–5 m sees: skirting, switches, sockets,
// notices, grime at the wall foot, water marks, floor scuffs and stains, door mats, papers, desk clutter, litter.
//
// Three layers (the doc):
//   1. POOL  = the place's canon detail, generated ONCE from the place's seed (never from the camera) and SAVED:
//              channel/atlas/sets/<site>/<place>.json (real episodes, a place with an atlas site), else <ep>/h3/sets/.
//              Every candidate has a tier: "base" (always drawn) or "near" (drawn when a camera of the scene sees it
//              close). A later compile of the same place reads the saved pool, so the same paper lies on the same desk
//              in every scene and every episode. A changed layout (rooms) makes a new pool (the old one is kept as .vN).
//   2. STATE = the episode's changes to the place (<ep>/h3/sets/<key>.state.json: { remove: [ids], add: [prefabs],
//              timeline?: [{day, remove?, add?}], aging?: false, interiorDetail?: false }). Wear is applied to the stage's copies only —
//              the story's mess never writes into the canon pool.
//   3. CAMERA = which "near" candidates this scene draws: those inside a shot's frame within NEAR_M of its camera.
//              Only a FILTER on the canon pool — a thing two scenes both see is the same thing.
//
//   import { dressStage } from "./dressing.mjs";
//   const rep = dressStage({ world, views, avoid, key, siteDir, epSetsDir, seed });   // adds prefabs to world.prefabs
//
// Owner rules kept: no coplanar faces (decals ≥ 10 mm off, boxes sunk 4 mm into their wall), no text (papers carry
// grey bars), nothing in a doorway swing or on a mark where people stand.
import fs from "node:fs";
import { addComponent, installComponent } from "../venue/components.mjs";
import { venues, venueSignature } from "../venue/registry.mjs";
import path from "node:path";
import { hash32 } from "../../../channel/atlas/kit/kit.mjs";
import { ageDressing, dressingStateAt, surfaceState } from "./dressing-age.mjs";
import { addInteriorDetail } from "./interior-detail.mjs";

export const DRESSING_VERSION = 7;
const NEAR_M = 9; // a near candidate is drawn when a camera sees it within this
const LIFT = 0.012; // decal off its surface (owner: ≥ 10 mm)
const r3 = (x) => Math.round(x * 1000) / 1000;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const STRUCT = new Set(["wall_box", "floor_plane", "ceiling_plane", "fluorescent_strip", "corridor_lamp", "glow_orb", "dressing", "storm_backdrop"]);
const DOORS = new Set(["hinged_door", "gym_double_doors", "cell_door", "roller_shutter"]);

// ---------- what is already in the room (furniture footprints, wall mounts, desks) ----------
function footprints(prefabs) {
  const out = [];
  for (const sp of prefabs) {
    if (!sp?.pos || STRUCT.has(sp.type)) continue;
    let w = 0.8, d = 0.8, h = 1;
    if (Array.isArray(sp.size) && sp.size.length === 3) [w, h, d] = sp.size;
    else if (sp.type === "booking_desk") { w = sp.width ?? 4.6; d = sp.depth ?? 0.96; h = sp.height ?? 1.07; }
    else if (DOORS.has(sp.type)) { w = (sp.width ?? 1.2) + 0.4; d = 1.6; h = 2.3; }
    let y = sp.pos[1] ?? 0;
    if (!Array.isArray(sp.size) && !DOORS.has(sp.type) && y > 0.3) { w = 0.5; d = 0.3; h = 0.6; y -= 0.3; } // a clock, an alarm: centred
    const ry = sp.rotY ?? 0, c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    out.push({ id: sp.id, type: sp.type, x: sp.pos[0], z: sp.pos[2], y, hw: (c * w + s * d) / 2, hd: (s * w + c * d) / 2, h, door: DOORS.has(sp.type), sp });
  }
  return out;
}

function desks(prefabs) {
  const out = [];
  for (const sp of prefabs) {
    if (!sp?.pos) continue;
    if (sp.type === "booking_desk") out.push({ id: sp.id, x: sp.pos[0], z: sp.pos[2], w: sp.width ?? 4.6, d: (sp.depth ?? 0.96) - 0.2, top: sp.height ?? 1.07, ry: sp.rotY ?? 0 });
    else if (sp.type === "kit_item" && sp.item === "furniture" && /^(desk|table)$/.test(sp.params?.variant || "") && Array.isArray(sp.size)) {
      out.push({ id: sp.id, x: sp.pos[0], z: sp.pos[2], w: sp.size[0], d: sp.size[2], top: sp.size[1], ry: sp.rotY ?? 0 });
    }
  }
  return out;
}

// ---------- the walls of each room, as interior faces ----------
// side → the wall face's line, the interior normal, the axis the wall runs along
function roomFaces(world) {
  const walls = (world.prefabs || []).filter((p) => p.type === "wall_box" && Array.isArray(p.size) && p.pos);
  const faces = [];
  for (const [room, R] of Object.entries(world.rooms || {})) {
    const [[x0, y0, z0], [x1, y1, z1]] = R.box;
    const sides = [
      { side: "back", n: "+z", line: z0, along: "x", a0: x0, a1: x1 },
      { side: "front", n: "-z", line: z1, along: "x", a0: x0, a1: x1 },
      { side: "left", n: "+x", line: x0, along: "z", a0: z0, a1: z1 },
      { side: "right", n: "-x", line: x1, along: "z", a0: z0, a1: z1 },
    ];
    for (const S of sides) {
      for (const w of walls) {
        const alongX = w.size[0] >= w.size[2];
        if ((S.along === "x") !== alongX) continue;
        const bottom = w.pos[1] - w.size[1] / 2;
        if (bottom > 0.2 || w.size[1] < 1.2) continue; // lintels, low strips
        const half = (alongX ? w.size[2] : w.size[0]) / 2;
        const c = alongX ? w.pos[2] : w.pos[0];
        const face = S.n === "+z" || S.n === "+x" ? c + half : c - half;
        if (Math.abs(face - S.line) > 0.13) continue;
        const L = alongX ? w.size[0] : w.size[2], m = alongX ? w.pos[0] : w.pos[2];
        const s0 = Math.max(S.a0, m - L / 2), s1 = Math.min(S.a1, m + L / 2);
        if (s1 - s0 < 0.3) continue;
        // holes cut in the wall (wall_box.openings: x along the wall from its centre; z walls run -x → world z = pos.z - x)
        const holes = (w.openings || []).filter((o) => o.y < 0.2).map((o) => {
          const cc = alongX ? w.pos[0] + o.x : w.pos[2] - o.x;
          return [cc - o.w / 2, cc + o.w / 2];
        });
        faces.push({ room, wall: w.id, side: S.side, n: S.n, along: S.along, line: face, s0, s1, holes, top: Math.min(y1, w.pos[1] + w.size[1] / 2), corners: [S.a0, S.a1], wallSp: w });
      }
    }
  }
  // one face per room side: a side walled in pieces (a building-plan corridor: partitions + stretches between them)
  // is ONE face, so its dressing is the same whichever rooms the scene shows
  faces.sort((a, b) => (a.room + a.side).localeCompare(b.room + b.side) || a.s0 - b.s0);
  const merged = [];
  for (const F of faces) {
    const M = merged[merged.length - 1];
    if (M && M.room === F.room && M.side === F.side && Math.abs(M.line - F.line) < 0.05 && F.s0 - M.s1 < 0.3) {
      M.s1 = Math.max(M.s1, F.s1);
      M.holes.push(...F.holes);
      M.top = Math.min(M.top, F.top);
      M.pieces.push(F.wall);
    } else merged.push({ ...F, holes: [...F.holes], pieces: [F.wall] });
  }
  for (const F of merged) F.key = `${F.room}_${F.side}_${Math.round(F.s0 * 10)}`;
  return merged;
}

// the wall piece a point on a face stands in (a canon pool made in one scene, drawn in another: ids differ)
function wallAt(walls, p) {
  let best = null, bestM = -1;
  for (const w of walls) {
    if (p[1] < w.pos[1] - w.size[1] / 2 - 0.05 || p[1] > w.pos[1] + w.size[1] / 2 + 0.05) continue;
    const alongX = w.size[0] >= w.size[2];
    const [lA, tA] = alongX ? [0, 2] : [2, 0];
    if (Math.abs(p[tA] - w.pos[tA]) > w.size[tA] / 2 + 0.03) continue;
    const m = w.size[lA] / 2 - Math.abs(p[lA] - w.pos[lA]); // margin from the piece's ends
    if (m > bestM) { bestM = m; best = w; }
  }
  return bestM >= -0.02 ? best : null;
}

// split [s0, s1] by holes and by doors standing in that wall line
function spansOf(F, doorFoot) {
  const cuts = [...F.holes];
  for (const d of doorFoot) {
    const onLine = F.along === "x" ? Math.abs(d.z - F.line) < 0.45 : Math.abs(d.x - F.line) < 0.45;
    if (!onLine) continue;
    const c = F.along === "x" ? d.x : d.z, hw = F.along === "x" ? d.hw : d.hd;
    cuts.push([c - Math.max(0.5, hw - 0.2), c + Math.max(0.5, hw - 0.2)]);
  }
  cuts.sort((a, b) => a[0] - b[0]);
  const out = [];
  let a = F.s0;
  for (const [h0, h1] of cuts) {
    if (h1 <= a || h0 >= F.s1) continue;
    if (h0 - a > 0.25) out.push([a, h0, true]); // true: this span ends at an opening (a switch goes here)
    a = Math.max(a, h1);
  }
  if (F.s1 - a > 0.25) out.push([a, F.s1, false]);
  // which ends are door edges (not the room's corners)
  return out.map(([x0, x1]) => ({ x0, x1, doorAt0: cuts.some((c) => Math.abs(c[1] - x0) < 0.05), doorAt1: cuts.some((c) => Math.abs(c[0] - x1) < 0.05) }));
}

// a point on a wall face: u along, y up, off = distance off the face → world [x, y, z]
function onFace(F, u, y, off) {
  const sgn = F.n === "+z" || F.n === "+x" ? 1 : -1;
  return F.along === "x" ? [r3(u), r3(y), r3(F.line + sgn * off)] : [r3(F.line + sgn * off), r3(y), r3(u)];
}
// a box on a wall: w along, h up, depth off the wall (sunk 4 mm)
function wallBox(F, u, y, w, h, d, c, id) {
  const p = onFace(F, u, y, d / 2 - 0.004);
  const s = F.along === "x" ? [r3(w), r3(h), r3(d)] : [r3(d), r3(h), r3(w)];
  return { k: "box", id, p, s, c };
}

// is a wall span clear of furniture standing against it (at this height)?
function wallFree(F, u, halfW, y0, y1, feet) {
  for (const f of feet) {
    if (f.door) continue;
    const dWall = F.along === "x" ? Math.abs(f.z - F.line) - f.hd : Math.abs(f.x - F.line) - f.hw;
    if (dWall > 0.5) continue;
    const c = F.along === "x" ? f.x : f.z, hw = F.along === "x" ? f.hw : f.hd;
    if (Math.abs(c - u) > hw + halfW + 0.15) continue;
    const top = f.y + f.h;
    if (y0 < top + 0.1 && y1 > f.y - 0.05) return false;
  }
  return true;
}

// the top of the furniture standing against the wall under a span (0 = none)
function topUnder(F, u, halfW, feet) {
  let top = 0;
  for (const f of feet) {
    if (f.door) continue;
    const dWall = F.along === "x" ? Math.abs(f.z - F.line) - f.hd : Math.abs(f.x - F.line) - f.hw;
    if (dWall > 0.5) continue;
    const c = F.along === "x" ? f.x : f.z, hw = F.along === "x" ? f.hw : f.hd;
    if (Math.abs(c - u) > hw + halfW + 0.15) continue;
    top = Math.max(top, f.y + f.h);
  }
  return top;
}

function floorFree(x, z, r, feet, avoid, doors) {
  for (const f of feet) if (Math.abs(x - f.x) < f.hw + r && Math.abs(z - f.z) < f.hd + r) return false;
  for (const a of avoid) if (Math.hypot(x - a[0], z - a[1]) < (a[2] ?? 0.7) + r) return false;
  for (const d of doors) if (Math.hypot(x - d.x, z - d.z) < 1.5 + r) return false;
  return true;
}

// ---------- place-type kits (2026-12-11: police station first) ----------
const NRM = { "+z": [0, 1], "-z": [0, -1], "+x": [1, 0], "-x": [-1, 0] };
// a box standing off a wall face: centre `off` from the face
function faceBox(F, u, y, off, w, h, d, c, extra = {}) {
  const p = onFace(F, u, y, off);
  const s = F.along === "x" ? [r3(w), r3(h), r3(d)] : [r3(d), r3(h), r3(w)];
  return { k: "box", p, s, c, ...extra };
}
function faceDecal(F, u, y, off, w, h, t, v = 0, extra = {}) {
  return { k: "decal", t, v, n: F.n, p: onFace(F, u, y, off), s: [r3(w), r3(h)], ...extra };
}
function usedClash(used, wall, u0, u1, y0, y1) {
  return (used.get(wall) || []).some((q) => u0 < q[1] && u1 > q[0] && y0 < q[3] && y1 > q[2]);
}
function markUsed(used, wall, u0, u1, y0, y1) {
  (used.get(wall) || used.set(wall, []).get(wall)).push([u0, u1, y0, y1]);
}
// a free spot on the room's walls for something `w` wide between heights y0..y1 (furniture, doors, other kit pieces).
// The set's BACK wall is its show wall (the compiler builds the back / left walls and films toward them), so it is tried
// first, then the others in seeded order. `lift`: a wall piece may hang higher, over a cabinet / safe / vending machine
// under it (its bottom 0.15 m over the furniture, its top ≥ 0.3 m under the ceiling). Returns { F, u, dy }.
function findSpot(faces, w, y0, y1, feet, used, R, { floorDepth = 0, avoid = [], doors = [], lift = false, show = "back", corr = null } = {}) {
  const shuffled = [...faces].sort(() => R() - 0.5);
  // the show wall first (building plans: the wall across from the corridor the cameras look through); nothing that
  // stands on the floor goes against the corridor side (a camera cutting through that wall would have it in its face)
  const list = [...shuffled.filter((F) => F.side === show), ...shuffled.filter((F) => F.side !== show)]
    .filter((F) => !(floorDepth && corr && F.side === corr));
  for (const F of list) {
    for (const S of F.spans || []) {
      const len = S.x1 - S.x0;
      if (len < w + 0.3) continue;
      const mid = (S.x0 + S.x1) / 2, room = (len - w) / 2 - 0.15;
      const steps = Math.ceil(room / 0.3) * 2 + 1;
      for (const lifted of lift ? [false, true] : [false]) {
        for (let k = 0; k < steps; k++) {
          const du = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3;
          if (Math.abs(du) > room) continue;
          const u = mid + du;
          let dy = 0;
          if (lifted) {
            const top = topUnder(F, u, w / 2, feet);
            if (!(top > 0)) continue;
            dy = Math.max(0, top + 0.15 - y0);
            if (!dy || y1 + dy > Math.min(F.top - 0.3, 2.65)) continue; // no higher than a person would pin it
          }
          const a = y0 + dy, b = y1 + dy;
          if (!wallFree(F, u, w / 2, a, b, feet) || usedClash(used, F.wall, u - w / 2 - 0.1, u + w / 2 + 0.1, a, b)) continue;
          if (floorDepth) {
            const c = onFace(F, u, 0, floorDepth / 2 + 0.02);
            const hw = F.along === "x" ? w / 2 : floorDepth / 2, hd = F.along === "x" ? floorDepth / 2 : w / 2;
            if (feet.some((f) => Math.abs(c[0] - f.x) < f.hw + hw + 0.05 && Math.abs(c[2] - f.z) < f.hd + hd + 0.05)) continue;
            if (avoid.some((q) => Math.abs(q[0] - c[0]) < hw + (q[2] ?? 0.6) && Math.abs(q[1] - c[2]) < hd + (q[2] ?? 0.6))) continue;
            if (doors.some((d) => Math.hypot(d.x - c[0], d.z - c[2]) < 1.3 + Math.max(hw, hd))) continue;
          }
          markUsed(used, F.wall, u - w / 2, u + w / 2, a, b);
          return { F, u, dy };
        }
      }
    }
  }
  return null;
}

function roleOfRoom(room) {
  const t = room.toLowerCase();
  if (/cell|cage|holding/.test(t)) return "cells";
  if (/control|dispatch|comms|monitor|radio/.test(t)) return "control";
  if (/corridor|hall|passage/.test(t)) return "corridor";
  if (/locker|changing/.test(t)) return "lockers";
  if (/evidence|storage|archive|property|store/.test(t)) return "storage";
  return "lobby";
}

const palette = Object.freeze({ skirt: "#33383a", plate: "#dedbd2", vent: "#9aa3a5", conduit: "#7d8689" });
function kitItem(item, pos, size, params = {}, rotY = 0) {
  return { type: "kit_item", item, params, pos, rotY, size };
}
function ceilingSpot(room, u = 0.5, v = 0.5, drop = 0.02) {
  const [[x, , z], [x1, h, z1]] = room.box;
  return [r3(x + u * (x1 - x)), r3(h - drop), r3(z + v * (z1 - z))];
}
export const dressingApi = Object.freeze({
  component:addComponent,
  faceBox, faceDecal, wallBox, onFace, roleOfRoom, rng, hash32, palette, kitItem, floorFree, ceilingSpot,
  roomFaces, wallFree, topUnder, findSpot, markUsed, usedClash, footprints, r3, LIFT, NRM,
});

// ---------- 1. the pool: every candidate of the place, from its seed alone ----------
export function makePool(world, { seed = 1, avoid = [] } = {}) {
  const prefabs = world.prefabs || [];
  const feet = footprints(prefabs);
  const doorFeet = feet.filter((f) => f.door);
  const faces = roomFaces(world);
  const pool = [];
  const add = (c) => pool.push(c);
  const pal = palette;
  for (const F of faces) F.spans = spansOf(F, doorFeet);
  const used = new Map(); // wall id → [u0, u1, y0, y1] taken by a kit piece
  venues.resolve(world)?.dress(dressingApi, { world, faces, feet, doorFeet, used, seed, add, avoid });
  const componentRooms = new Set([...(world.components || []).map(c=>c.room), ...pool.filter(c=>c.component).map(c=>c.room)]);
  for (const c of pool) if (c.component) feet.push(...footprints(c.component.prefabs));

  for (const F of faces) {
    const R = rng(hash32(`${seed}:${F.key}`));
    const spans = F.spans;
    spans.forEach((S, si) => {
      const len = S.x1 - S.x0, mid = (S.x0 + S.x1) / 2, tag = `${F.key}_${si}`;
      // skirting — every wall, base tier
      // The two skirting runs meet at a corner. Keep the original pilot pool byte-stable.
      let x0 = S.x0, x1 = S.x1;
      const trim = (world.venueId || componentRooms.has(F.room)) && F.along === "x";
      if (trim) {
        for (const side of faces) {
          if (side.room !== F.room || side.along !== "z") continue;
          // Match the actual side strip after wallBox rounds its centre to millimetres.
          if (side.side === "left") x0 = Math.max(x0, r3(side.line + 0.007) + 0.011);
          if (side.side === "right") x1 = Math.min(x1, r3(side.line - 0.007) - 0.011);
        }
      }
      const centre = (x0+x1)/2;
      if (x1 > x0) {
        const part = wallBox(F, centre, 0.05, x1-x0, 0.1, 0.022, pal.skirt);
        // Preserve half-millimetre centres for odd widths so the butt joint stays flush.
        if (trim) { part.p[0] = centre; part.s[0] = x1-x0; }
        add({ id: `sk_${tag}`, tier: "base", room: F.room, wall: F.wall, at: onFace(F, centre, 0.05, 0), part });
      }
      // grime at the wall foot: 1–2 strips
      for (let g = 0; g < (len > 4 ? 2 : 1); g++) {
        const gl = Math.min(len - 0.2, 1.4 + R() * 2.2), gu = S.x0 + 0.1 + gl / 2 + R() * Math.max(0, len - 0.2 - gl);
        add({ id: `gr_${tag}_${g}`, tier: g ? "near" : "base", room: F.room, wall: F.wall, at: onFace(F, gu, 0.35, 0),
          part: { k: "decal", t: "grime", v: Math.floor(R() * 4), n: F.n, p: onFace(F, gu, 0.1 + 0.3, LIFT), s: [r3(gl), 0.6], o: 0.55 + R() * 0.3 } });
      }
      // a light switch beside each doorway edge (1.1 m), a conduit up to the ceiling from the first one
      for (const [edge, flag] of [[S.x0 + 0.22, S.doorAt0], [S.x1 - 0.22, S.doorAt1]]) {
        if (!flag || len < 0.6) continue;
        add({ id: `sw_${tag}_${edge > mid ? 1 : 0}`, tier: "base", room: F.room, wall: F.wall, at: onFace(F, edge, 1.1, 0),
          part: wallBox(F, edge, 1.1, 0.085, 0.125, 0.022, pal.plate) });
        if (R() < 0.6) add({ id: `cd_${tag}_${edge > mid ? 1 : 0}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, edge, 2.1, 0),
          part: wallBox(F, edge, (1.2 + F.top) / 2 - 0.02, 0.028, F.top - 1.2 - 0.04, 0.026, pal.conduit) });
      }
      // sockets every ~3 m at 0.32 m
      for (let u = S.x0 + 0.9 + R() * 0.6; u < S.x1 - 0.5; u += 2.6 + R() * 1.4) {
        add({ id: `so_${tag}_${Math.round(u * 10)}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, u, 0.32, 0),
          part: wallBox(F, u, 0.32, 0.085, 0.085, 0.02, pal.plate), need: [0.1, 0.2, 0.45] });
      }
      // notices / a poster at eye height, one per ~3.5 m
      if (len >= 1.6) {
        const n = Math.max(1, Math.floor(len / 2.4));
        for (let i = 0; i < n; i++) {
          const u = S.x0 + (len * (i + 0.5)) / n + (R() - 0.5) * 0.6;
          const kind = R() < 0.3 ? "poster" : "notice";
          const w = kind === "poster" ? 0.5 : 0.24, h = kind === "poster" ? 0.7 : 0.33, y = 1.45 + R() * 0.2;
          if (usedClash(used, F.wall, u - w / 2 - 0.35, u + w / 2 + 0.35, y - h / 2 - 0.1, y + h / 2 + 0.1)) continue;
          add({ id: `no_${tag}_${i}`, tier: i === 0 ? "base" : "near", room: F.room, wall: F.wall, at: onFace(F, u, y, 0),
            part: { k: "decal", t: kind, v: Math.floor(R() * 4), n: F.n, p: onFace(F, u, y, LIFT), s: [w, h], r: r3((R() - 0.5) * 0.06) },
            need: [w / 2 + 0.05, y - h / 2 - 0.05, y + h / 2 + 0.05] });
          // a second sheet pinned beside it
          if (kind === "notice" && R() < 0.55) {
            const u2 = u + (R() < 0.5 ? -1 : 1) * 0.29, y2 = y + (R() - 0.5) * 0.12;
            add({ id: `no_${tag}_${i}b`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, u2, y2, 0),
              part: { k: "decal", t: "notice", v: Math.floor(R() * 4), n: F.n, p: onFace(F, u2, y2, LIFT + 0.002), s: [0.22, 0.31], r: r3((R() - 0.5) * 0.08) },
              need: [0.14, y2 - 0.2, y2 + 0.2] });
          }
        }
      }
      // hand smudges beside doorways (1.0–1.5 m) and rub marks along the wall
      for (const [edge, flag] of [[S.x0 + 0.3, S.doorAt0], [S.x1 - 0.3, S.doorAt1]]) {
        if (!flag || len < 0.7) continue;
        add({ id: `sm_${tag}_${edge > mid ? 1 : 0}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, edge, 1.25, 0),
          part: { k: "decal", t: "smudge", v: Math.floor(R() * 4), n: F.n, p: onFace(F, edge, 1.25, LIFT), s: [0.45, 0.55], o: 0.8 } });
      }
      for (let u = S.x0 + 0.8 + R() * 1.5; u < S.x1 - 0.6; u += 2.5 + R() * 2.5) {
        if (R() < 0.5) continue;
        const y = 0.9 + R() * 0.5;
        add({ id: `rb_${tag}_${Math.round(u * 10)}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, u, y, 0),
          part: { k: "decal", t: "smudge", v: Math.floor(R() * 4), n: F.n, p: onFace(F, u, y, LIFT), s: [r3(0.7 + R() * 0.8), 0.4], o: 0.6 } });
      }
      // a plaster crack from the ceiling or a corner
      if (R() < 0.4 && len > 1.2) {
        const u = S.x0 + 0.4 + R() * (len - 0.8), h = 0.6 + R() * 0.7;
        add({ id: `ck_${tag}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, u, F.top - h / 2, 0),
          part: { k: "decal", t: "crack", v: Math.floor(R() * 4), n: F.n, p: onFace(F, u, F.top - h / 2 - 0.02, LIFT), s: [r3(h * 0.5), r3(h)] } });
      }
      // a water mark from the ceiling, now and then
      if (R() < 0.45 && len > 1.5) {
        const u = S.x0 + 0.5 + R() * (len - 1);
        add({ id: `dr_${tag}`, tier: "near", room: F.room, wall: F.wall, at: onFace(F, u, F.top - 0.6, 0),
          part: { k: "decal", t: "drip", v: Math.floor(R() * 4), n: F.n, p: onFace(F, u, F.top - 0.65, LIFT), s: [0.8, 1.3], o: 0.7 } });
      }
    });
  }

  // floors: scuffs, stains, door mats, papers, litter
  const allDoors = doorFeet.map((d) => ({ x: d.x, z: d.z }));
  for (const [room, Rm] of Object.entries(world.rooms || {})) {
    const [[x0, , z0], [x1, , z1]] = Rm.box;
    const R = rng(hash32(`${seed}:${room}:floor`));
    const area = (x1 - x0) * (z1 - z0);
    const rx = () => x0 + 0.4 + R() * (x1 - x0 - 0.8), rz = () => z0 + 0.4 + R() * (z1 - z0 - 0.8);
    const nScuff = Math.round(area / 5);
    for (let i = 0; i < nScuff; i++) {
      const x = rx(), z = rz(), s = 0.6 + R() * 0.8;
      add({ id: `fs_${room}_${i}`, tier: i < 3 ? "base" : "near", room, at: [r3(x), 0, r3(z)],
        part: { k: "decal", t: "scuff", v: Math.floor(R() * 4), n: "y", p: [r3(x), LIFT, r3(z)], s: [r3(s), r3(s)], r: r3(R() * 6.28), o: 0.45 + R() * 0.35 } });
    }
    for (let i = 0; i < Math.max(1, Math.round(area / 30)); i++) {
      const x = rx(), z = rz(), s = 0.5 + R() * 0.9;
      add({ id: `st_${room}_${i}`, tier: "base", room, at: [r3(x), 0, r3(z)],
        part: { k: "decal", t: "stain", v: Math.floor(R() * 4), n: "y", p: [r3(x), LIFT + 0.001, r3(z)], s: [r3(s), r3(s * (0.7 + R() * 0.5))], r: r3(R() * 6.28), o: 0.6 + R() * 0.3 } });
    }
    // a mat inside each door of this room
    for (const d of doorFeet) {
      if (d.x < x0 - 0.6 || d.x > x1 + 0.6 || d.z < z0 - 0.6 || d.z > z1 + 0.6) continue;
      const cx = Math.min(x1 - 0.5, Math.max(x0 + 0.5, d.x)), cz = Math.min(z1 - 0.4, Math.max(z0 + 0.4, d.z));
      const along = Math.abs(d.z - z0) < 0.6 || Math.abs(d.z - z1) < 0.6;
      add({ id: `mt_${room}_${d.id}`, tier: "base", room, at: [r3(cx), 0, r3(cz)],
        part: { k: "decal", t: "mat", v: 0, n: "y", p: [r3(cx), LIFT + 0.002, r3(cz)], s: [1.1, 0.7], r: along ? 0 : r3(Math.PI / 2), o: 1 } });
    }
    // papers on the floor, in small drifts near the walls
    for (let i = 0; i < Math.round(area / 14); i++) {
      const wallSide = Math.floor(R() * 4);
      const x = wallSide === 1 ? x0 + 0.35 + R() * 0.5 : wallSide === 3 ? x1 - 0.35 - R() * 0.5 : rx();
      const z = wallSide === 0 ? z0 + 0.35 + R() * 0.5 : wallSide === 2 ? z1 - 0.35 - R() * 0.5 : rz();
      for (let j = 0; j < 1 + Math.floor(R() * 3); j++) {
        const px = x + (R() - 0.5) * 0.5, pz = z + (R() - 0.5) * 0.5;
        add({ id: `pp_${room}_${i}_${j}`, tier: "near", room, at: [r3(px), 0, r3(pz)], floor: 0.2,
          part: { k: "decal", t: "paper", v: Math.floor(R() * 4), n: "y", p: [r3(px), r3(LIFT + 0.003 + j * 0.002), r3(pz)], s: [0.21, 0.297], r: r3(R() * 6.28), o: 1 } });
      }
    }
    // litter: a can, a bottle, a cardboard box by the walls
    const LITTER = [["food_can", "can"], ["bottle", "water"], ["crate", "cardboard"], ["food_can", "can_tall"], ["paperwork", "clipboard"]];
    for (let i = 0; i < Math.round(area / 18); i++) {
      const [item, variant] = LITTER[Math.floor(R() * LITTER.length)];
      const wallSide = Math.floor(R() * 4);
      const x = wallSide === 1 ? x0 + 0.3 : wallSide === 3 ? x1 - 0.3 : rx();
      const z = wallSide === 0 ? z0 + 0.3 : wallSide === 2 ? z1 - 0.3 : rz();
      add({ id: `lt_${room}_${i}`, tier: "near", room, at: [r3(x), 0, r3(z)], floor: 0.3,
        kit: { type: "kit_item", item, params: { variant, seed: hash32(`${seed}:${room}:lt${i}`) & 0xffff }, pos: [r3(x), 0, r3(z)], rotY: r3(R() * 6.28), collider: false } });
    }
  }

  // desk tops: papers, a clipboard, a radio / phone, a bottle
  const only = world.onlyRoom && world.rooms?.[world.onlyRoom]?.box;
  for (const D of desks(prefabs)) {
    if (only && (D.x < only[0][0] || D.x > only[1][0] || D.z < only[0][2] || D.z > only[1][2])) continue;
    const R = rng(hash32(`${seed}:${D.id}:top`));
    const c = Math.cos(D.ry), s = Math.sin(D.ry);
    const at = (lx, lz) => [r3(D.x + lx * c + lz * s), r3(D.z - lx * s + lz * c)];
    const n = Math.max(2, Math.round(D.w / 0.9));
    for (let i = 0; i < n; i++) {
      const lx = -D.w / 2 + 0.25 + R() * (D.w - 0.5), lz = (R() - 0.5) * (D.d - 0.3);
      const [x, z] = at(lx, lz);
      const roll = R();
      if (roll < 0.5) {
        for (let j = 0; j < 1 + Math.floor(R() * 3); j++) {
          add({ id: `dp_${D.id}_${i}_${j}`, tier: "near", room: world.onlyRoom || null, at: [x, D.top, z], top: 0.15,
            part: { k: "decal", t: "paper", v: Math.floor(R() * 4), n: "y", p: [r3(x + (R() - 0.5) * 0.06), r3(D.top + LIFT + j * 0.002), r3(z + (R() - 0.5) * 0.06)], s: [0.21, 0.297], r: r3(D.ry + (R() - 0.5) * 0.5), o: 1 } });
        }
      } else {
        const KIT = [["paperwork", "clipboard"], ["radio", "walkie"], ["phone", "phone"], ["bottle", "water"], ["paperwork", "notebook"], ["keys", "key_ring"]];
        const [item, variant] = KIT[Math.floor(R() * KIT.length)];
        add({ id: `dk_${D.id}_${i}`, tier: "near", room: world.onlyRoom || null, at: [x, D.top, z], top: 0.12,
          kit: { type: "kit_item", item, params: { variant, seed: hash32(`${seed}:${D.id}:${i}`) & 0xffff }, pos: [x, r3(D.top + 0.004), z], rotY: r3(D.ry + (R() - 0.5) * 1.2), collider: false } });
      }
    }
  }
  return pool;
}

// ---------- 3. the camera filter ----------
function seenNear(p, views) {
  let best = Infinity;
  for (const v of views) {
    const f = [v.look[0] - v.pos[0], v.look[1] - v.pos[1], v.look[2] - v.pos[2]];
    const fl = Math.hypot(...f) || 1;
    f[0] /= fl; f[1] /= fl; f[2] /= fl;
    const r = [f[2], 0, -f[0]], rl = Math.hypot(r[0], r[2]) || 1; // right = f × up (y up), sign irrelevant (abs below)
    r[0] /= rl; r[2] /= rl;
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const d = [p[0] - v.pos[0], p[1] - v.pos[1], p[2] - v.pos[2]];
    const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    if (z < 0.3) continue;
    const tv = Math.tan(((v.fov || 50) * Math.PI) / 360) * 1.08;
    const x = (d[0] * r[0] + d[2] * r[2]) / z, y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z;
    if (Math.abs(x) > tv * (16 / 9) || Math.abs(y) > tv) continue;
    best = Math.min(best, z);
  }
  return best;
}

// ---------- 2. persistence: the canon file + the episode state ----------
function signature(world) {
  return Object.entries(world.rooms || {}).map(([k, R]) => `${k}:${R.box.flat().map((v) => v.toFixed(1)).join(",")}`).sort().join("|");
}

// one room of a building plan: its box and the faces it is dressed on (doors / holes included)
function roomSig(world) {
  const f = roomFaces(world).map((F) => `${F.side}:${F.line.toFixed(1)}:${F.s0.toFixed(1)}-${F.s1.toFixed(1)}:${F.holes.map((h) => `${Math.round(h[0] + h[1])}w${Math.round((h[1] - h[0]) * 2)}`).sort().join("/")}`); // hole centre / width to 0.5 m (float noise)
  return `${signature(world)}#${f.join("|")}`;
}

export function loadOrMakePool(world, { file, seed, avoid, sig: sig0 = null, fresh = false }) {
  const components = world.components?.filter(c => !world.onlyRoom || c.room === world.onlyRoom);
  const sig = (sig0 || signature(world)) + venueSignature(venues.resolve(world)) +
    (components?.length ? "|components-1:" + JSON.stringify([seed,components]) : "");
  const old = !fresh && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  if (old && old.signature === sig && old.version === DRESSING_VERSION) return { pool: old.pool, reused: true, file };
  const pool = makePool(world, { seed, avoid });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (old) {
    let n = 1;
    while (fs.existsSync(file.replace(/\.json$/, `.v${n}.json`))) n++;
    fs.renameSync(file, file.replace(/\.json$/, `.v${n}.json`));
  }
  fs.writeFileSync(file, JSON.stringify({ version: DRESSING_VERSION, made: new Date().toISOString().slice(0, 16), seed, signature: sig, approved: false, pool }, null, 1));
  return { pool, reused: false, file, replaced: !!old };
}

// Reject cached and newly sampled detail equally, including kit props and large floor decals.
function overOpening(candidate, openings) {
  const crosses = (pos, size, pad = 0) => {
    if (!pos || pos[1] > 0.5) return false;
    const dx = (size?.[0] ?? 0) / 2 + pad, dz = (size?.[2] ?? size?.[1] ?? 0) / 2 + pad;
    return openings.some(({ rect:[a,b,c,d] }) => pos[0]+dx > a && pos[0]-dx < c && pos[2]+dz > b && pos[2]-dz < d);
  };
  return crosses(candidate.at, null, candidate.floor ?? 0) ||
    [candidate.part, ...(candidate.parts || []), ...(candidate.colliders || [])].some(p => p && crosses(p.p, p.s)) ||
    [candidate.kit, ...(candidate.kits || [])].some(k => k && crosses(k.pos, k.size, 0.15));
}

/** Dress one compiled stage: adds `dressing` / `kit_item` prefabs to world.prefabs. Returns a short report. */
//   roomFile(room) → path: a building-plan stage keeps one canon pool PER ROOM (the corridor is dressed the same in
//   every scene that shows it); without it, one pool per place (`file`).
export function dressStage({ world, views = [], avoid = [], file, stateFile = null, seed = 1, roomFile = null,
  disaster = null, zones = null, aging = true, fresh = false, venuePatch = null }) {
  if (!world?.rooms || (world.outdoor && !world.venueId)) return { skipped: "outdoor or no rooms" };
  const raw = stateFile && fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : {};
  const episodeState = dressingStateAt(raw, disaster?.day ?? 0);
  const patch = venuePatch && dressingStateAt(venuePatch, disaster?.day ?? 0);
  const state = patch ? { ...patch, ...episodeState,
    remove:[...(patch.remove || []), ...(episodeState.remove || [])],
    add:[...(patch.add || []).filter(p => !episodeState.remove?.includes(p.id) && !episodeState.add?.some(q=>q.id===p.id)), ...(episodeState.add || [])],
  } : episodeState;
  if (state.interiorDetail !== undefined && typeof state.interiorDetail !== "boolean") {
    throw new Error("dressing state.interiorDetail must be boolean");
  }
  let pool = [], reused = true, replaced = false;
  if (roomFile) {
    for (const [room, Rm] of Object.entries(world.rooms)) {
      const view = { ...world, rooms: { [room]: Rm }, onlyRoom: room };
      const got = loadOrMakePool(view, { file: roomFile(room), seed, avoid, sig: roomSig(view), fresh });
      pool.push(...got.pool);
      reused &&= got.reused;
      replaced ||= !!got.replaced;
    }
  } else ({ pool, reused, replaced } = loadOrMakePool(world, { file, seed, avoid, fresh }));
  const walls = (world.prefabs || []).filter((p) => p.type === "wall_box" && Array.isArray(p.size) && p.pos && p.pos[1] - p.size[1] / 2 <= 0.2 && p.size[1] >= 1.2);
  const wallById = new Map(walls.map((w) => [w.id, w]));
  const holds = (w, p) => w && wallAt([w], p) === w;
  if (!world.outdoor) world.surfaceState = surfaceState(zones, seed, disaster, aging && state.aging !== false);
  const wear = aging && state.aging !== false && disaster?.day > 0 && disaster.decay > 0
    ? ageDressing(world.prefabs, { disaster, zones, seed }) : null;
  const removed = new Set(state.remove || []);
  const feet = footprints(world.prefabs || []);
  const doors = feet.filter((f) => f.door).map((d) => ({ x: d.x, z: d.z }));
  const ids = new Set((world.prefabs || []).map((p) => p.id));
  const byWall = new Map(), byRoom = new Map(), kits = [];
  const reservedTops = [];
  let base = 0, near = 0, skipped = 0;
  const openings = world.storey?.voids.filter(v => v.floor) || [];
  for (let c of pool) {
    if (removed.has(c.id)) continue;
    if (c.component) { installComponent(world,c.component); base++; continue; }
    if (openings.length && overOpening(c, openings)) { skipped++; continue; }
    // the wall piece this candidate is on NOW (pool ids come from the scene that made the pool)
    if (c.wall || c.kitWall) {
      const id0 = c.wall || c.kitWall;
      const w = holds(wallById.get(id0), c.at) ? wallById.get(id0) : wallAt(walls, c.at);
      if (!w) { skipped++; continue; }
      if (w.id !== id0) c = { ...c, ...(c.wall ? { wall: w.id } : {}), ...(c.kitWall ? { kitWall: w.id } : {}) };
    }
    // Reserve even off-camera v7 clutter. Changing lenses must never move an adjacent cluster.
    const blockedTop = c.top != null && feet.some(f => f.y > 0.3 && Math.abs(c.at[0] - f.x) < f.hw + c.top && Math.abs(c.at[2] - f.z) < f.hd + c.top);
    if (c.top != null && !blockedTop) reservedTops.push(c);
    if (c.tier === "near") {
      const dz = seenNear(c.at, views);
      if (!(dz <= NEAR_M)) continue;
    }
    // what stands here NOW (this scene's furniture, marks, doors) wins over the canon pool
    if (c.need && c.wall) {
      const F = { along: null };
      const w = (world.prefabs || []).find((p) => p.id === c.wall);
      if (w) {
        F.along = w.size[0] >= w.size[2] ? "x" : "z";
        F.line = F.along === "x" ? c.at[2] : c.at[0];
        const u = F.along === "x" ? c.at[0] : c.at[2];
        if (!wallFree(F, u, c.need[0], c.need[1], c.need[2], feet)) {
          // a sheet over a cabinet / safe: pin it above the furniture when the wall has room, else leave it out
          const top = topUnder(F, u, c.need[0], feet), h = c.need[2] - c.need[1];
          const y1 = top + 0.15 + h;
          if (c.part?.k !== "decal" || !(top > 0) || y1 > (w.size[1] + w.pos[1] - w.size[1] / 2) - 0.25 || !wallFree(F, u, c.need[0], top + 0.15, y1, feet)) { skipped++; continue; }
          const dy = top + 0.15 - c.need[1];
          c = { ...c, at: [c.at[0], r3(c.at[1] + dy), c.at[2]], part: { ...c.part, p: [c.part.p[0], r3(c.part.p[1] + dy), c.part.p[2]] } };
        }
      }
    }
    if (c.floor != null && !floorFree(c.at[0], c.at[2], c.floor, feet, avoid, doors)) { skipped++; continue; }
    // a desk-top thing clear of what already stands on the desk (a PC, a monitor)
    if (blockedTop) { skipped++; continue; }
    if (c.wall && !ids.has(c.wall)) { skipped++; continue; }
    if (c.kitWall && !ids.has(c.kitWall)) { skipped++; continue; }
    // a floor kit piece (a shelf unit): its footprint clear of this scene's furniture, marks, walk paths, doors
    if (c.group === "floor" && c.colliders?.length) {
      const { p, s: sz } = c.colliders[0], hw = sz[0] / 2, hd = sz[2] / 2;
      const clash = feet.some((f) => !f.door && Math.abs(p[0] - f.x) < f.hw + hw + 0.03 && Math.abs(p[2] - f.z) < f.hd + hd + 0.03)
        || avoid.some((a) => Math.abs(a[0] - p[0]) < hw + (a[2] ?? 0.6) && Math.abs(a[1] - p[2]) < hd + (a[2] ?? 0.6))
        || doors.some((d) => Math.hypot(d.x - p[0], d.z - p[2]) < 1.3 + Math.max(hw, hd));
      if (clash) { skipped++; continue; }
    }
    if (c.kits && c.kits.some((k) => !floorFree(k.pos[0], k.pos[2], 0.28, feet, avoid, doors))) { skipped++; continue; }
    c.tier === "near" ? near++ : base++;
    const parts = c.parts ? c.parts.map((q, i) => ({ ...q, id: `${c.id}_${i}` })) : c.part ? [{ ...c.part, id: c.id }] : [];
    if (c.kit) kits.push({ id: `dress_${c.id}`, ...c.kit, cut: "keep" });
    for (const [i, k] of (c.kits || []).entries()) kits.push({ id: `dress_${c.id}_${i}`, ...k, cut: "keep" });
    if (!parts.length) continue;
    wear?.apply(parts, c.room);
    const key = c.wall && c.group !== "floor" ? c.wall : null;
    const bucket = key ? byWall : byRoom, k = key || c.room || "tops";
    const g = bucket.get(k) || bucket.set(k, { parts: [], colliders: [] }).get(k);
    g.parts.push(...parts);
    if (c.colliders) g.colliders.push(...c.colliders);
  }
  for (const [wall, g] of byWall) {
    const w = world.prefabs.find((p) => p.id === wall);
    world.prefabs.push({ id: `dress_${wall}`, type: "dressing", on: wall, cut: "mount", pos: w.pos, size: [0.05, 0.05, 0.05], parts: g.parts });
  }
  for (const [room, g] of byRoom) {
    const R = world.rooms[room];
    const pos = R ? [r3((R.box[0][0] + R.box[1][0]) / 2), 0, r3((R.box[0][2] + R.box[1][2]) / 2)] : [0, 0, 0];
    world.prefabs.push({ id: `dress_floor_${room}`, type: "dressing", cut: "keep", pos, size: [0.05, 0.05, 0.05], parts: g.parts, ...(g.colliders.length ? { colliders: g.colliders } : {}) });
  }
  for (const k of kits) world.prefabs.push(k);
  const detailRoles = venues.resolve(world)?.detailRoles;
  if (state.interiorDetail !== false && detailRoles?.length) {
    const rooms = Object.keys(world.rooms).filter(room => detailRoles.includes(roleOfRoom(room)));
    if (rooms.length) addInteriorDetail({ world, rooms, seed, reservedTops, removed, additions: state.add || [],
      near: p => seenNear(p, views) <= NEAR_M });
  }
  for (const a of state.add || []) world.prefabs.push(a);
  return { pool: pool.length, base, near, skipped, kits: kits.length, reused, replaced: !!replaced, ...(roomFile ? { rooms: Object.keys(world.rooms).length } : {}),
    ...(wear ? { aging: wear.report } : {}), state: (state.remove?.length || 0) + (state.add?.length || 0) };
}
