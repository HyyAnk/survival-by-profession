// VEHICLE_THROUGH — does a road vehicle drive through anything? (owner 2026-12-11, on the H3-E903 / E990 test render:
// "Ô tô đi xuyên qua các vật thể khác, các vật thể/người/zombie 3d không thể tự do đi xuyên qua nhau thế được.")
// Straight from the pure motion functions (no browser), every frame of a stage:
//   each road vehicle's body (a lower body box + a cabin box, or one box for a bus / truck / tank, from the model's
//   geometry) against
//     (a) actors      every body sphere of every rig D figure (motion-track) — riders of that vehicle, people getting in /
//                     out, the dead at its windows / on its bonnet, and a scripted hit (a `fall` contact from it) excepted
//     (b) crowd       every crowd member standing (crowd-sim) — the moment a member is hit / crushed excepted
//     (c) things      world prefabs (walls, kit items, dressing: built headless, one box per piece) and the World Atlas
//                     city round the stage (buildings, parked cars, lamps, trees, benches… within reach of the path)
//     (d) vehicles    every other vehicle (oriented boxes) — a scripted shove (`shoves`) excepted at its contact
//   A body LYING in the road (a corpse is ground, owner 2026-12-09) under a vehicle is "over", not "through": fine when
//   the vehicle bumps there (a run-over), else listed as advice.
//   node pipeline/h3/vehicle-check.mjs <stage dir | episode dir> [--fps 30] [--json out.json] [--no-city] [--all]
// Exported: vehicleCheck(stageDir, opts) -> { hits, errors, warnings } (validate.mjs runs it when a stage has vehicles).
import { layoutFile } from "../atlas/current/catalogue.mjs";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const KIT = path.join(ROOT, "channel", "atlas", "kit");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const THRU = 0.12;      // depth (m) from which a hit is breakage (VEHICLE_THROUGH)
const GRAZE = 0.04;     // shallower than this = a touch, not listed
const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

// ---------------------------------------------------------------------------------------------------------------------
// geometry
const rotW = (x, z, yaw) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)]; // local -> world (three.js about +Y)
const toLocal = (dx, dz, yaw) => [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];

/** Overlap depth of two oriented rectangles {cx, cz, hx, hz, yaw} (separating axes) — 0 = apart. */
export function obbDepth(A, B) {
  let min = Infinity;
  const corners = (R) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => { const [x, z] = rotW(i * R.hx, k * R.hz, R.yaw); return [R.cx + x, R.cz + z]; });
  const ca = corners(A), cb = corners(B);
  for (const R of [A, B]) {
    for (const ax of [[Math.cos(R.yaw), -Math.sin(R.yaw)], [Math.sin(R.yaw), Math.cos(R.yaw)]]) {
      const pa = ca.map(([x, z]) => x * ax[0] + z * ax[1]), pb = cb.map(([x, z]) => x * ax[0] + z * ax[1]);
      const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
      if (o <= 0) return 0;
      if (o < min) min = o;
    }
  }
  return min;
}

/** A sphere against an axis-aligned box in the vehicle's frame: how deep it is in (0 = out). */
function sphereBoxDepth(p, r, b) {
  const q = [Math.max(b.x0, Math.min(b.x1, p[0])), Math.max(b.y0, Math.min(b.y1, p[1])), Math.max(b.z0, Math.min(b.z1, p[2]))];
  const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (d > 1e-9) return Math.max(0, r - d);
  return r + Math.min(p[0] - b.x0, b.x1 - p[0], p[1] - b.y0, b.y1 - p[1], p[2] - b.z0, b.z1 - p[2]);
}

/** The vehicle's body as boxes in its own frame (+z = forward, +x = its left, y up from the ground under it). */
export function vehicleParts(spec, geo, box) {
  const id = spec.model?.id || spec.type || "car";
  const front = box.halfL, back = box.back, hw = box.halfW, H = box.H;
  const clear = Math.min(0.26, (geo?.wheelR ?? 0.33) * 0.55);
  if (id === "motorbike" || id === "bicycle") return [{ name: "bike", x0: -hw * 0.75, x1: hw * 0.75, y0: 0.08, y1: Math.min(H, 0.95), z0: -back, z1: front }];
  const roof = geo?.roof;
  const len = front + back;
  const boxy = !roof || /^(bus|truck|military|van|emergency|work_machine)$/.test(id) || (roof.zMax - roof.zMin) > 0.55 * len;
  if (boxy) return [{ name: "body", x0: -hw, x1: hw, y0: clear, y1: H, z0: -back, z1: front }];
  const cargo = geo?.cargo;
  const belt = Math.min(H, Math.max(0.72, cargo ? cargo.yFloor + 0.05 : 0.6 * H));
  const parts = [{ name: "body", x0: -hw, x1: hw, y0: clear, y1: belt, z0: -back, z1: front }];
  // the cabin: the roof's run plus the slope of the screens front and back
  const cz0 = Math.max(-back, roof.zMin - 0.85), cz1 = Math.min(front, roof.zMax + 0.7), cw = Math.min(hw, roof.halfW + 0.1);
  parts.push({ name: "cabin", x0: -cw, x1: cw, y0: belt, y1: roof.y + 0.04, z0: cz0, z1: cz1 });
  if (cargo && !cargo.hasRoof) {
    // the bed's walls (a rider inside the bed is that vehicle's own rider)
    const wy = cargo.railY ?? cargo.yFloor + 0.5, t = 0.12;
    parts.push({ name: "bed_l", x0: hw - t, x1: hw, y0: belt, y1: wy, z0: cargo.zBack ?? cargo.zMin, z1: cargo.zMax });
    parts.push({ name: "bed_r", x0: -hw, x1: -hw + t, y0: belt, y1: wy, z0: cargo.zBack ?? cargo.zMin, z1: cargo.zMax });
  }
  return parts;
}

// ---------------------------------------------------------------------------------------------------------------------
// static things: world prefabs (built headless) and the city round the stage
function stubCanvas() {
  if (!globalThis.__vcFetch) {
    // the item kit loads its files with fetch(): read file:// URLs from disk
    const f0 = globalThis.fetch;
    globalThis.__vcFetch = true;
    globalThis.fetch = async (u, o) => {
      const s = String(u);
      if (!s.startsWith("file:")) return f0(u, o);
      const buf = fs.readFileSync(new URL(s));
      return { ok: true, status: 200, json: async () => JSON.parse(buf.toString("utf8")), text: async () => buf.toString("utf8"), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
    };
  }
  if (globalThis.document) return;
  const ctx = new Proxy({}, { get: (o, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : typeof k === "string" && /^(canvas)$/.test(k) ? null : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx }) };
}

const SKIP_PREFAB = /^(floor_plane|ceiling_plane|dressing_floor|fluorescent_strip|lamp|wall_clock|fire_alarm|light|decal|rug|sky|water|sign)/;

async function prefabThings(world, log) {
  const out = [];
  const prefabs = (world.prefabs || []).filter((p) => p && !SKIP_PREFAB.test(p.type || ""));
  if (!prefabs.length) return out;
  stubCanvas();
  let THREE = null, built = null;
  try {
    THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);
    const { createPrefabContext, buildWorldPrefabs } = await imp("prefabs.js");
    const { createWorldColliders } = await imp("colliders.js");
    const scene = new THREE.Scene();
    const ctx = createPrefabContext(scene, {}, null, createWorldColliders(), []);
    if (prefabs.some((p) => p.type === "kit_item" || p.type === "dressing")) {
      const itemsApi = await imp("items.js");
      ctx.itemsApi = itemsApi;
      ctx.itemKit = await itemsApi.loadItemKit(pathToFileURL(KIT).href + "/");
    }
    const warn0 = console.warn, info0 = console.info;
    console.warn = () => {}; console.info = () => {};
    try {
      built = [];
      for (const sp of prefabs) {
        try { built.push([sp, buildWorldPrefabs(ctx, [sp]).built[0]]); } catch { built.push([sp, null]); }
      }
    } finally { console.warn = warn0; console.info = info0; }
  } catch (e) {
    log?.(`  (prefabs not built headless: ${e.message.split("\n")[0]} — boxes from the specs)`);
  }
  const box3 = THREE ? new THREE.Box3() : null;
  const push = (id, sp, b) => {
    if (!b || !Number.isFinite(b.min.x) || b.max.y < 0.14 || b.min.y > 4.2) return;
    const hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2;
    if (hx < 0.03 || hz < 0.03) return;
    out.push({ id, pid: sp.id, kind: sp.type, cx: (b.min.x + b.max.x) / 2, cz: (b.min.z + b.max.z) / 2, hx, hz, yaw: 0, y0: b.min.y, y1: b.max.y, src: "prefab" });
  };
  // one box per piece: a group that spans more than a few metres is split into its children (a dressing pool, a counter run)
  const walk = (id, o, depth, sp) => {
    o.updateWorldMatrix(true, true);
    box3.makeEmpty().setFromObject(o, true);
    if (box3.isEmpty()) return;
    const span = Math.max(box3.max.x - box3.min.x, box3.max.z - box3.min.z);
    if (!o.isMesh && o.children?.length > 1 && span > 3.2 && depth < 4) { o.children.forEach((c, i) => walk(`${id}/${c.name || i}`, c, depth + 1, sp)); return; }
    if (o.isLight || o.isCamera) return;
    push(id, sp, box3.clone());
  };
  for (const [sp, inst] of built || prefabs.map((sp) => [sp, null])) {
    if (sp.type === "wall_box" && Array.isArray(sp.pos) && Array.isArray(sp.size)) {
      // a wall: its solid parts round its openings (a gate cut for a vehicle is a gap)
      const alongX = sp.size[0] >= sp.size[2], L = alongX ? sp.size[0] : sp.size[2], H = sp.size[1], Dp = alongX ? sp.size[2] : sp.size[0], yb = sp.pos[1] - H / 2;
      const part = (k, c, len, y0, h) => {
        if (len <= 0.02 || h <= 0.02) return;
        const cx = alongX ? sp.pos[0] + c : sp.pos[0], cz = alongX ? sp.pos[2] : sp.pos[2] - c;
        out.push({ id: k ? `${sp.id || "wall"}:${k}` : sp.id || "wall", pid: sp.id, kind: "wall_box", cx, cz, hx: (alongX ? len : Dp) / 2, hz: (alongX ? Dp : len) / 2, yaw: 0, y0: yb + y0, y1: yb + y0 + h, src: "prefab" });
      };
      const ops = [...(sp.openings || [])].sort((a, b) => a.x - b.x);
      if (!ops.length) part("", 0, L, 0, H);
      let left = -L / 2;
      ops.forEach((o, i) => {
        const a = o.x - o.w / 2, b = o.x + o.w / 2;
        part(`p${i}`, (left + a) / 2, a - left, 0, H);
        part(`s${i}`, o.x, o.w, 0, o.y || 0);
        part(`o${i}`, o.x, o.w, (o.y || 0) + (o.h ?? H), H - (o.y || 0) - (o.h ?? H));
        left = b;
      });
      if (ops.length) part("pE", (left + L / 2) / 2, L / 2 - left, 0, H);
      continue;
    }
    if (inst?.objects?.length && box3) {
      for (const o of inst.objects) {
        if (o.isLight || o.isCamera) continue;
        walk(sp.id || sp.type, o, 0, sp);
      }
    } else if (Array.isArray(sp.pos) && Array.isArray(sp.size) && sp.size.length >= 3) {
      const base = sp.type === "wall_box" ? sp.pos[1] - sp.size[1] / 2 : sp.pos[1];
      const yaw = sp.rotY ?? 0;
      out.push({ id: sp.id || sp.type, pid: sp.id, kind: sp.type, cx: sp.pos[0], cz: sp.pos[2], hx: sp.size[0] / 2, hz: sp.size[2] / 2, yaw, y0: base, y1: base + sp.size[1], src: "prefab" });
    }
  }
  // a prefab's piece may move (a door that swings, a thing picked up) — those are left to the prefab's own gates
  return out.filter((b) => b.y1 - b.y0 > 0.1);
}

const PIECE_SKIP = new Set(["crossing", "marking", "manhole", "drain", "kerb", "curb"]);

async function cityThings(world, corridor, log) {
  const C = world.city;
  if (!C?.layout) return [];
  const file = layoutFile(C.layout);
  if (!fs.existsSync(file)) { log?.(`  (city layout ${C.layout} not built here — city not checked)`); return []; }
  const layout = readJson(file);
  const [ox, oz] = C.origin || [0, 0], cy = C.yaw || 0;
  const toScene = (lx, lz) => rotW(lx - ox, lz - oz, cy);
  const { buildModel } = await import(pathToFileURL(path.join(KIT, "kit.mjs")).href);
  const LIB = {};
  const load = async (m) => {
    if (m in LIB) return LIB[m];
    const f = path.join(KIT, "models", `${m}.mjs`);
    LIB[m] = fs.existsSync(f) ? await import(pathToFileURL(f).href).catch(() => null) : null;
    return LIB[m];
  };
  const clear = (C.clear || []).map(([x, z, r]) => [x, z, r]);
  const omit = new Set(C.omit?.places || []), omitMass = new Set(C.omit?.mass || []), omitLots = new Set(C.omit?.lots || []), omitNear = C.omit?.near || [];
  const nearOmit = (x, z) => omitNear.some(([ax, az, r]) => Math.hypot(x - ax, z - az) < r);
  const near = (x, z, pad) => corridor.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + pad);
  const out = [];
  let i = -1;
  for (const pl of layout.place || []) {
    i++;
    if (omit.has(i) || (!pl.prop && pl.lot && omitLots.has(pl.lot)) || (!pl.prop && nearOmit(pl.at[0], pl.at[1]))) continue;
    const [sx, sz] = toScene(pl.at[0], pl.at[1]);
    if (!near(sx, sz, pl.prop ? 8 : 60)) continue;
    if (pl.prop && clear.some(([x, z, r]) => Math.hypot(sx - x, sz - z) < r)) continue;
    if (pl.prop && PIECE_SKIP.has(pl.p?.piece)) continue;
    const mod = await load(pl.m);
    if (!mod) continue;
    let r;
    try { r = buildModel(mod, { ...(mod.meta?.defaults || {}), ...pl.p }, 2, LIB); } catch { continue; }
    const th = ((pl.rot || 0) * Math.PI) / 180;
    const boxes = pl.prop || !r.colliders?.length ? (r.bbox ? [{ center: [(r.bbox.min[0] + r.bbox.max[0]) / 2, (r.bbox.min[1] + r.bbox.max[1]) / 2, (r.bbox.min[2] + r.bbox.max[2]) / 2], size: [r.bbox.max[0] - r.bbox.min[0], r.bbox.max[1] - r.bbox.min[1], r.bbox.max[2] - r.bbox.min[2]] }] : []) : r.colliders;
    for (const b of boxes) {
      let [hx, hz] = [b.size[0] / 2, b.size[2] / 2];
      if (pl.p?.piece === "tree") { hx = Math.min(hx, 0.22); hz = Math.min(hz, 0.22); } // a tree: its trunk (the crown is above a car)
      if (pl.p?.piece === "lamp") { hx = Math.min(hx, 0.16); hz = Math.min(hz, 0.16); }
      const [wx, wz] = rotW(b.center[0], b.center[2], th);
      const [cx, cz] = toScene(pl.at[0] + wx, pl.at[1] + wz);
      const y0 = b.center[1] - b.size[1] / 2;
      out.push({ id: `${pl.m}${pl.p?.piece ? ":" + pl.p.piece : ""}#${i}`, kind: pl.p?.piece || pl.m, cx, cz, hx, hz, yaw: th + ((b.rotY || 0) * Math.PI) / 180 + cy, y0, y1: y0 + b.size[1], src: "city" });
    }
  }
  for (const [mi, ms] of (layout.mass || []).entries()) {
    if (!ms.poly?.length || omitMass.has(mi) || (ms.lot && omitLots.has(ms.lot))) continue;
    if (omitNear.length && nearOmit(ms.poly.reduce((a, p) => a + p[0], 0) / ms.poly.length, ms.poly.reduce((a, p) => a + p[1], 0) / ms.poly.length)) continue;
    const pts = ms.poly.map(([x, z]) => toScene(x, z));
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    if (!near(cx, cz, 60)) continue;
    // its oriented box: the first edge sets the axes
    const e = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], el = Math.hypot(...e) || 1, ux = [e[0] / el, e[1] / el];
    const yaw = Math.atan2(-ux[1], ux[0]);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of pts) { const [lx, lz] = toLocal(p[0] - cx, p[1] - cz, yaw); x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); }
    const [ox2, oz2] = rotW((x0 + x1) / 2, (z0 + z1) / 2, yaw);
    out.push({ id: `mass:${ms.kind}#${mi}`, kind: "building", cx: cx + ox2, cz: cz + oz2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw, y0: 0, y1: ms.h || 6, src: "city" });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
/** Check one stage folder (scene.json + cast.json + world.json). */
export async function vehicleCheck(stageDir, opts = {}) {
  const scene = readJson(path.join(stageDir, "scene.json"));
  const world = fs.existsSync(path.join(stageDir, "world.json")) ? readJson(path.join(stageDir, "world.json")) : {};
  const cast = readJson(path.join(stageDir, "cast.json"));
  return { ...(await checkVehicleStage({ scene, cast, world, ...opts })), stage: path.basename(stageDir) };
}

/** The same check on a stage in memory (compile/vehicle-clear.mjs): the specs are cloned, never changed. */
export async function checkVehicleStage({ scene: scene0, cast: cast0, world: world0 = {}, fps = 30, city = true, log = null, things: thingsIn = null }) {
  const scene = structuredClone(scene0), cast = structuredClone(cast0), world = structuredClone(world0 || {});
  const res = { hits: [], errors: [], warnings: [], checked: 0 };
  const vehAll = (scene.vehicles || []).filter((v) => v && v.path?.length);
  if (!vehAll.length) return res;
  await imp("clips/index.js");
  const MV = await imp("motion-vehicle.js");
  const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
  if (vehAll.some((v) => v.model)) {
    await prepareVehicles(scene, pathToFileURL(KIT).href + "/");
    MV.attachWatercraftEnv(scene, world);
    (await imp("motion-aircraft.js")).attachAircraftEnv(scene, world);
  }
  const { compileSceneTracks, evalTrack, worldJoints, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
  const warn0 = console.warn; console.warn = () => {};
  let tracks;
  try { tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world); } finally { console.warn = warn0; }
  const road = vehAll.filter((v) => !MV.IS_WATERCRAFT(v) && !MV.IS_AIRCRAFT(v) && !MV.IS_RAIL(v));
  if (!road.length) return res;
  const D = scene.duration;
  const V = road.map((spec) => {
    const box = MV.vehicleBox(spec), geo = vehicleGeo(spec);
    return { spec, id: spec.id, box, parts: vehicleParts(spec, geo, box), reach: Math.hypot(Math.max(box.halfL, box.back), box.halfW) + 0.6 };
  });

  // --- exceptions: who may be inside / against which vehicle, when
  const allow = new Map(); // `${veh}|${actor}` -> [{ t0, t1, only?: Set(spheres skipped) }]
  const addAllow = (veh, actor, t0, t1, skip = null) => {
    const k = `${veh}|${actor}`;
    (allow.get(k) || allow.set(k, []).get(k)).push({ t0, t1, skip });
  };
  const ARMS = new Set(["handL", "handR", "elbowL", "elbowR", "forearmL", "forearmR", "head"]);
  for (const [id, a] of Object.entries(scene.actors || {})) {
    const m = a.motion || {};
    const alights = [].concat(m.alight || []).filter(Boolean).sort((a, b) => a.t - b.t);
    for (const r of [].concat(m.ride || [])) if (r?.vehicle) addAllow(r.vehicle, id, (r.t0 ?? 0) - 0.3, (r.t1 ?? D) + 0.3);
    let lastVeh = null;
    for (const b of [].concat(m.board || []).filter(Boolean).sort((a, b) => a.t - b.t)) {
      const veh = b.vehicle || lastVeh;
      if (!veh) continue;
      const how = b.how || "";
      if (/^(slap|reach_in|claw|bang|window|drag_out|grab|pound|smash)/.test(how)) { addAllow(veh, id, b.t - 0.2, (b.t1 ?? b.t + 6) + (how === "drag_out" ? 3 : 0.4), ARMS); continue; }
      if (how === "haul") { addAllow(veh, id, b.t - 0.3, b.t + 3); continue; }
      if (/^(bonnet|hood|cling)/.test(how)) { addAllow(veh, id, b.t - 0.3, (b.off ?? b.t1 ?? D) + 1.2); continue; }
      // got in / on: it rides until it gets out (its next alight, which may not name the vehicle)
      lastVeh = veh;
      const al = alights.find((a) => a.t > b.t && (!a.vehicle || a.vehicle === veh));
      addAllow(veh, id, b.t - 0.3, al ? al.t + (al.how === "dragged" ? 4 : 3.2) : D + 1);
    }
    for (const al of alights) if (al.vehicle) addAllow(al.vehicle, id, al.t - 0.3, al.t + (al.how === "dragged" ? 4 : 3.2));
  }
  for (const c of scene.contacts || []) {
    if (c?.hitBy && c.actor && typeof c.t === "number") addAllow(c.hitBy, c.actor, c.t - 0.12, c.t + 0.75);
    if (c?.from?.vehicle && c.actor) {
      // a scripted hit: when the vehicle reaches the body (the contact's own t, or the hits recorded on the track)
      // (its hit: the one whose push comes from just behind the vehicle's front — motion-track's `from` for a vehicle)
      const vs = road.find((x) => x.id === c.from.vehicle);
      const hits = vs ? (tracks.get(c.actor)?.hits || []).filter((h) => { if (!h.from) return false; const q = MV.vehicleAt(vs, h.t); return Math.hypot(h.from[0] - (q.x - Math.sin(q.yaw) * 3), h.from[1] - (q.z - Math.cos(q.yaw) * 3)) < 2.2; }).map((h) => h.t) : [];
      const tHit = typeof c.t === "number" ? c.t : hits.length ? Math.min(...hits) : null;
      if (tHit != null) addAllow(c.from.vehicle, c.actor, tHit - 0.12, tHit + (c.crush ? 0.45 : 0.75));
      else addAllow(c.from.vehicle, c.actor, 0, D); // (resolved inside the engine: trust it)
    }
  }
  const allowed = (veh, actor, t, sphere) => (allow.get(`${veh}|${actor}`) || []).some((w) => t >= w.t0 && t <= w.t1 && (!w.skip || w.skip.has(sphere)));

  // --- static things round the vehicles' paths
  const corridor = [];
  for (const v of V) for (let t = 0; t <= D; t += 0.5) { const p = MV.vehicleAt(v.spec, t); corridor.push([p.x, p.z, v.reach + 1]); }
  let things = thingsIn ? thingsIn : await prefabThings(world, log);
  if (!thingsIn && city && world.city) things = things.concat(await cityThings(world, corridor, log));
  res.allThings = things;
  things = things.filter((b) => corridor.some(([x, z, r]) => Math.hypot(b.cx - x, b.cz - z) < r + Math.hypot(b.hx, b.hz) + 1));

  // --- the crowd
  let crowd = null;
  if (scene.crowds?.length) {
    const { compileCrowds } = await imp("crowd-sim.js");
    const pos = (id, tt) => (tracks.get(id) ? rootAt(tracks.get(id), tt) : null);
    crowd = compileCrowds({ sceneSpec: scene, world, cast, actorPosFn: pos, rootOf: pos, tracks });
  }
  const crowdHitAt = new Map(); // `${veh}|${idx}` -> t
  for (const h of crowd?.vehicleHits || []) crowdHitAt.set(`${h.vehicle}|${h.idx}`, h.t);

  // --- shoves: the rammer and its target touch on purpose
  const shoveWin = [];
  for (const v of V) for (const s of MV.vehicleShoves(v.spec)) if (s.kind === "target") shoveWin.push({ a: v.id, t0: s.t0 - 0.15, t1: s.t0 + s.dur + 0.35 });
  for (const v of V) for (const sh of [].concat(v.spec.shoves || [])) {
    const tg = typeof sh?.target === "string" ? sh.target : sh?.target?.id;
    for (const s of MV.vehicleShoves(V.find((x) => x.id === tg)?.spec || {})) if (s.kind === "target") shoveWin.push({ pair: [v.id, tg], t0: s.t0 - 0.15, t1: s.t0 + s.dur + 0.35 });
  }
  const shoving = (a, b, t) => shoveWin.some((w) => w.pair && ((w.pair[0] === a && w.pair[1] === b) || (w.pair[0] === b && w.pair[1] === a)) && t >= w.t0 && t <= w.t1);

  // --- per frame
  const spans = new Map(); // key -> { veh, thing, kind, t0, t1, depth, at, part, over }
  const note = (key, info, t, depth, part) => {
    let s = spans.get(key);
    if (s && t - s.t1 > 2.5 / fps) { res.hits.push(s); s = null; }
    if (!s) { s = { ...info, t0: t, t1: t, depth: 0, at: t, part, speed0: Math.abs(MV.vehicleAt(V.find((x) => x.id === info.veh).spec, t)?.speed || 0) }; spans.set(key, s); }
    s.t1 = t;
    if (depth > s.depth) { s.depth = depth; s.at = t; s.part = part; }
  };
  const SPH = [["pelvisP", "pelvisR", "pelvis"], ["chestP", "chestR", "chest"], ["headP", "headR", "head"], ["elLP", "limbR", "elbowL"], ["elRP", "limbR", "elbowR"],
    ["haLP", "handR", "handL"], ["haRP", "handR", "handR"], ["knLP", "limbR", "kneeL"], ["knRP", "limbR", "kneeR"], ["anLP", "ankleH", "ankleL"], ["anRP", "ankleH", "ankleR"]];
  const frames = Math.round(D * fps);
  const stillIn = new Set();
  const bumpsOf = (v) => MV.vehicleBumps(v.spec);
  for (let f = 0; f <= frames; f++) {
    const t = f / fps;
    const P = V.map((v) => ({ v, p: MV.vehicleAt(v.spec, t) }));
    const toV = ({ v, p }, x, y, z) => { const [lx, lz] = toLocal(x - p.x, z - p.z, p.yaw); return [lx, y - (p.y || 0), lz]; };
    for (const vp of P) {
      const { v, p } = vp;
      if (!p) continue;
      // (a) actors
      for (const [id, tr] of tracks) {
        const sp = scene.actors?.[id] || {};
        if ((sp.showAt != null && t < sp.showAt) || (sp.hideAt != null && t >= sp.hideAt)) continue;
        const r0 = rootAt(tr, t);
        if (Math.hypot(r0.x - p.x, r0.z - p.z) > v.reach + 1.6) continue;
        let J;
        try { J = worldJoints(tr, evalTrack(tr, t)); } catch { continue; }
        const Dm = tr.dims, sc = Dm.scale ?? 1;
        let worst = 0, part = "", sph = "", low = true;
        for (const [jk, rk, name] of SPH) {
          const c = J[jk]; if (!c) continue;
          if (c.y > 0.55) low = false;
          if (allowed(v.id, id, t, name)) continue;
          const loc = toV(vp, c.x, c.y, c.z), r = (Dm[rk] ?? 0.08) * sc;
          for (const b of v.parts) { const d = sphereBoxDepth(loc, r, b); if (d > worst) { worst = d; part = b.name; sph = name; } }
        }
        if (worst > GRAZE && (scene.actors?.[id]?.motion?.ride ? [].concat(scene.actors[id].motion.ride) : []).some((r) => r?.vehicle === v.id && r.t1 != null && t > r.t1)) {
          // still in its seat after its ride ended (an alight that did not happen): seated, not through
          const rd = [].concat(scene.actors[id].motion.ride).find((r) => r?.vehicle === v.id);
          const sp = MV.vehiclePoint(v.spec, rd.seat || "seat_driver", t);
          if (sp && J.pelvisP && Math.hypot(J.pelvisP.x - sp.x, J.pelvisP.z - sp.z) < 0.45) {
            if (!stillIn.has(id)) { stillIn.add(id); res.warnings.push(`[VEHICLE_STILL_SEATED] ${id} is still in ${v.id}'s ${rd.seat || "seat"} after its ride ends (${rd.t1} s): its alight did not happen`); }
            worst = 0;
          }
        }
        if (worst > GRAZE) note(`${v.id}|a|${id}`, { veh: v.id, thing: id, kind: "actor", over: low, zombie: !!(cast.actors?.[id]?.zombie ?? (Array.isArray(cast.actors) ? cast.actors.find((a) => a.id === id)?.zombie : false)), root: [r0.x, r0.z], vp: [p.x, p.z, p.yaw] }, t, worst, `${part}·${sph}`);
      }
      // (b) crowd
      if (crowd) {
        for (let i = 0; i < crowd.count; i++) {
          const m = crowd.evalMember(i, t);
          if (!m.visible || Math.hypot(m.x - p.x, m.z - p.z) > v.reach + 0.5) continue;
          const hitT = crowdHitAt.get(`${v.id}|${i}`);
          if (hitT != null && t >= hitT - 0.12 && t <= hitT + 0.6) continue;
          const down = m.killAge >= 0.5 || m.fallAge >= 0.5;
          const h = 1.72 * (crowd.members[i].height || 1);
          const pts = down ? [[0.15, 0.2]] : [[0.4, 0.23], [0.95, 0.23], [1.45, 0.2]];
          let worst = 0, part = "";
          for (const [yy, r] of pts) {
            const loc = toV(vp, m.x, (m.y || 0) + (down ? yy : yy * h / 1.72), m.z);
            for (const b of v.parts) { const d = sphereBoxDepth(loc, r, b); if (d > worst) { worst = d; part = b.name; } }
          }
          if (worst > GRAZE) note(`${v.id}|c|${i}`, { veh: v.id, thing: `${crowd.members[i].crowdSpec?.id || "crowd"}#${i}`, kind: "crowd", over: down }, t, worst, part);
        }
      }
      // (c) things
      const VB = { cx: p.x + Math.sin(p.yaw) * (v.box.halfL - v.box.back) / 2, cz: p.z + Math.cos(p.yaw) * (v.box.halfL - v.box.back) / 2, hx: v.box.halfW, hz: (v.box.halfL + v.box.back) / 2, yaw: p.yaw };
      const vy0 = (p.y || 0) + Math.min(...v.parts.map((b) => b.y0)), vy1 = (p.y || 0) + Math.max(...v.parts.map((b) => b.y1));
      for (const b of things) {
        if (Math.hypot(b.cx - VB.cx, b.cz - VB.cz) > v.reach + Math.hypot(b.hx, b.hz)) continue;
        if (b.y1 <= vy0 + 0.02 || b.y0 >= vy1) continue;
        const d = obbDepth(VB, b);
        if (d > GRAZE) note(`${v.id}|s|${b.id}`, { veh: v.id, thing: b.id, pid: b.pid, src: b.src, kind: b.src === "city" ? `city ${b.kind}` : b.kind, over: false }, t, d, "body");
      }
    }
    // (d) vehicle pairs
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const A = P[i], B = P[j];
      if (!A.p || !B.p || Math.hypot(A.p.x - B.p.x, A.p.z - B.p.z) > A.v.reach + B.v.reach) continue;
      const ob = ({ v, p }) => ({ cx: p.x + Math.sin(p.yaw) * (v.box.halfL - v.box.back) / 2, cz: p.z + Math.cos(p.yaw) * (v.box.halfL - v.box.back) / 2, hx: v.box.halfW, hz: (v.box.halfL + v.box.back) / 2, yaw: p.yaw });
      const ya0 = (A.p.y || 0), ya1 = ya0 + A.v.box.H, yb0 = (B.p.y || 0), yb1 = yb0 + B.v.box.H;
      if (ya1 <= yb0 || yb1 <= ya0) continue;
      const d = obbDepth(ob(A), ob(B));
      if (d <= GRAZE) continue;
      if (shoving(A.v.id, B.v.id, t) && d < 0.15) continue;
      note(`${A.v.id}|v|${B.v.id}`, { veh: A.v.id, thing: B.v.id, kind: "vehicle", over: false }, t, d, "body");
    }
    res.checked++;
  }
  for (const s of spans.values()) res.hits.push(s);
  // a body lying in the road: a run-over when the vehicle bumps there
  for (const h of res.hits) {
    if (!h.over) continue;
    const v = V.find((x) => x.id === h.veh);
    h.bumped = bumpsOf(v).some((b) => b.t >= h.t0 - 0.5 && b.t <= h.t1 + 0.5);
  }
  res.hits = res.hits.filter((h) => h.depth > GRAZE).sort((a, b) => a.t0 - b.t0);
  for (const h of res.hits) {
    const what = `${h.veh} × ${h.kind} ${h.thing}`;
    const line = `${what} ${h.t0.toFixed(2)}–${h.t1.toFixed(2)} s, ${(h.depth * 100).toFixed(0)} cm deep at ${h.at.toFixed(2)} s (${h.part})`;
    if (h.over) { if (!h.bumped) res.warnings.push(`[VEHICLE_OVER] ${line} — a body lying in the road: no wheel bump (run it over with crush, or keep the wheels off it)`); }
    else if (h.depth >= THRU && h.t1 - h.t0 >= 1 / fps - 1e-6) res.errors.push(`[VEHICLE_THROUGH] ${line}`);
    else res.warnings.push(`[VEHICLE_GRAZE] ${line}`);
  }
  res.things = things.length;
  return res;
}

// ---------------------------------------------------------------------------------------------------------------------
function stageDirsOf(dir) {
  if (fs.existsSync(path.join(dir, "scene.json"))) return [{ dir, start: 0 }];
  const sd = path.join(dir, "h3", "stages");
  if (!fs.existsSync(sd)) return [];
  const man = path.join(dir, "h3", "p01", "h3_episode.json");
  const starts = new Map();
  if (fs.existsSync(man)) for (const p of readJson(man).places || []) starts.set(p.id, p.start ?? 0);
  return fs.readdirSync(sd).filter((n) => fs.existsSync(path.join(sd, n, "scene.json"))).sort().map((n) => ({ dir: path.join(sd, n), start: starts.get(n) ?? null }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
  const dirs = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && ["--fps", "--json"].includes(args[i - 1])));
  if (!dirs.length) { console.error("Usage: node pipeline/h3/vehicle-check.mjs <stage or episode dir…> [--fps 30] [--json out] [--no-city] [--all]"); process.exit(1); }
  const out = [];
  let errs = 0;
  for (const d of dirs) {
    for (const { dir, start } of stageDirsOf(path.resolve(d))) {
      const r = await vehicleCheck(dir, { fps: Number(opt("--fps", 30)), city: !args.includes("--no-city"), log: (m) => console.log(m) });
      const where = start != null && start > 0 ? ` (video +${start.toFixed(2)} s)` : "";
      const tag = `${path.basename(path.dirname(path.dirname(path.dirname(dir)))) === "episodes" ? path.basename(dir) : path.relative(path.join(ROOT, "episodes"), dir)}`;
      if (!r.checked) continue;
      console.log(`[VEHICLE CHECK] ${tag}${where}: ${r.errors.length} through, ${r.warnings.length} advice · ${r.things} things near the paths`);
      const vt = (t) => (start != null ? `${mmss(start + t)}` : mmss(t));
      for (const h of r.hits) {
        if (h.over && h.bumped) continue;
        if (!args.includes("--all") && h.depth < THRU && !h.over) continue;
        const lvl = h.over ? "over " : h.depth >= THRU ? "THRU " : "graze";
        console.log(`  ${lvl} ${vt(h.t0)}–${vt(h.t1)}  ${h.veh} × ${h.kind} ${h.thing}  ${(h.depth * 100).toFixed(0)} cm @ ${h.at.toFixed(2)} s (${h.part})`);
      }
      errs += r.errors.length;
      out.push({ stage: tag, start, ...r });
    }
  }
  if (opt("--json")) fs.writeFileSync(opt("--json"), JSON.stringify(out, null, 1));
  process.exit(errs ? 2 : 0);
}
