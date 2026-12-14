/**
 * H3 cutaway — film a room from OUTSIDE it (2026-12-09, opt-in: a camera shot without `cut` / `lens` renders as before).
 *
 * A 3-D room is a closed box: a camera inside it is pinned against a wall and needs a very wide lens. A film set solves
 * that with "wild walls" (the wall in front of the camera is taken out) and no roof. This module does the same from data:
 *
 *   world.json   "rooms":  { "hall": { "box": [[x0, y0, z0], [x1, y1, z1]], "level": 0 } }   the room's CLEAR inside
 *                "levels": [ { "id": 0, "y": [0, 3.66] }, { "id": 1, "y": [3.66, 7.2] } ]     storeys (optional)
 *                prefab    "cut": "wall" | "mount" | "keep" | "backdrop"   override of its class
 *                          "on": "<prefab id>"                hangs on that prefab: hidden with it, and only with it
 *                          "level": n                         override of its storey
 *   scene.json   camera shot  "cut": { "room": "hall" | ["hall", "corridor"],
 *                                      "hide": ["id", …], "keep": ["id", …],
 *                                      "lift": n | false,        hide every storey above n (default: automatic)
 *                                      "share": 0.12,            how much of the room a wall must hide to go
 *                                      "shadows": true }         the hidden things still cast their shadows (default: no)
 *                             "lens": "wide" | "normal" | "long" | "tele" | <mm>   (an explicit `fov` wins)
 *                             "subjects": ["you", …]          who the shot is about (the CAM_BLOCKED gate)
 *
 * Rule, in three steps:
 *  1. Structure (walls, ceilings, doors) goes when it HIDES A REAL SHARE OF THE ROOM from the camera: sight lines run
 *     from the camera to points filling the room's air, and a prefab that cuts 12 % of them or more is hidden. So the
 *     wall in front goes, a corner view takes two walls, a camera above takes the ceiling — and a side wall seen
 *     edge-on, a post or a pillar in the foreground stays (it hides a sliver). Things inside the room never go.
 *  2. With the camera above the room, every storey above the room's is lifted off whole (walls, floors, furniture).
 *  3. What belongs to a wall that went goes with it: the other pieces of the same wall plane around the room (a
 *     lintel, the strip over a window), the doors standing in it, the things hanging on it (clock, lamp, pipe).
 * Furniture stays; painted backdrops go whenever the camera is outside. The hidden set is fixed for the whole shot
 * (union over the camera's move): nothing appears or vanishes inside a take. The lamps of hidden things still shine,
 * so the room's light does not change with the cut; hidden things cast no shadow (a shadow without its wall reads as a
 * mistake) unless the shot asks for it with `shadows: true` (a sun-lit place whose roof must keep the room dark).
 *
 * Pure data + arithmetic (no three.js import): the director and the node gate (pipeline/h3/cam-gate.mjs) share it,
 * so the gate sees exactly the walls the picture shows.
 */

import { createSetExtensions } from "./cutaway-extension.js";
import { resolveFilmLook } from "./film-look.js";

// ---------------------------------------------------------------------------------------------------------------
// Lens presets. three.js `fov` is VERTICAL; a 16:9 frame cut from full frame is 20.25 mm high.
// The stages made before this pass sit at 50–54° (≈ 20 mm): the price of a camera pinned inside the room.
export const LENS_MM = { wide: 24, normal: 35, long: 50, tele: 85 };
const SENSOR_HALF_H = 10.125;

export function lensFov(lens) {
  const mm = typeof lens === "number" ? lens : LENS_MM[lens];
  if (!(mm > 0)) return null;
  return (2 * Math.atan(SENSOR_HALF_H / mm) * 180) / Math.PI;
}

/** The shot's vertical field of view: explicit `fov`, else its `lens`, else the scene default. */
export function shotFov(shot, defaultFov) {
  if (shot?.fov != null) return shot.fov;
  if (shot?.lens != null) return lensFov(shot.lens) ?? defaultFov;
  return defaultFov;
}

// ---------------------------------------------------------------------------------------------------------------
// Prefab classes and boxes, read from world.json alone.
const CLASS_BY_TYPE = {
  wall_box: "wall", ceiling_plane: "wall", roller_shutter: "wall", hinged_door: "wall", gym_double_doors: "wall",
  cell_door: "wall", storm_backdrop: "backdrop",
  corkboard: "mount", wall_clock: "mount", cctv_dome: "mount", fire_alarm: "mount", conduit_pipe: "mount",
  fluorescent_strip: "mount", corridor_lamp: "mount", hatch_claw: "mount", screen_wall: "mount", display_screen: "mount",
  window_frame: "mount",
  aircraft_cabin: "keep", galley_cart: "keep",
};
const DOOR_TYPES = new Set(["hinged_door", "gym_double_doors", "cell_door", "roller_shutter"]);

/**
 * "wall" = structure, cut by the rule · "mount" = hangs on a wall or ceiling, goes with it · "keep" = never cut by the
 * rule · "backdrop" = a painted view behind a door or window, made for a camera INSIDE: gone in every shot from outside.
 */
export function cutClass(sp) {
  if (sp?.cut === "wall" || sp?.cut === "mount" || sp?.cut === "keep" || sp?.cut === "backdrop") return sp.cut;
  if (sp?.type === "kit_item") {
    if (sp.item === "utility_panel" && /^(breaker_box|keypad|cctv)$/.test(sp.params?.variant || "")) return "mount";
    if (sp.item === "workstation" && sp.params?.variant === "tv" && (sp.pos?.[1] ?? 0) > 0.8) return "mount";
    return "keep";
  }
  return CLASS_BY_TYPE[sp?.type] || "keep";
}

const box = (cx, cy, cz, sx, sy, sz) => ({
  min: [cx - sx / 2, cy - sy / 2, cz - sz / 2],
  max: [cx + sx / 2, cy + sy / 2, cz + sz / 2],
});

const rotAABB = (cx, cy, cz, sx, sy, sz, rotY = 0) => {
  const c = Math.abs(Math.cos(rotY)), sn = Math.abs(Math.sin(rotY));
  return box(cx, cy, cz, c * sx + sn * sz, sy, sn * sx + c * sz);
};

/** Axis-aligned box of a prefab from its JSON (an estimate for the door / decor types; exact for boxes and planes). */
export function prefabBox(sp) {
  const p = sp.pos || sp.pivot || [0, 0, 0];
  const s = sp.size;
  switch (sp.type) {
    case "wall_box":
    case "conduit_pipe":
      return box(p[0], p[1], p[2], s[0], s[1], s[2]);
    case "roller_shutter": {
      const alongX = s[0] >= s[2];
      return rotAABB(p[0], p[1]+.03, p[2], s[0]+(alongX ? .2 : .04), s[1]+.06, s[2]+(alongX ? .04 : .2), sp.rotY || 0);
    }
    case "floor_plane":
    case "ceiling_plane":
    case "wet_puddle":
      return box(p[0], p[1], p[2], s[0], 0.02, s[1]);
    case "water":
    case "water_surface": {
      const lev = sp.level ?? sp.y ?? p[1] ?? 0.4;
      const d = sp.depth ?? 0.6;
      return box(p[0], lev - d * 0.5, p[2], s?.[0] ?? sp.width ?? 8, d, s?.[1] ?? sp.length ?? 8);
    }
    case "stairs":
    case "stair_flight": {
      const from = sp.from || p;
      let ux = 0, uz = -1;
      if (typeof sp.dir === "number") { ux = Math.sin(sp.dir); uz = Math.cos(sp.dir); }
      else if (Array.isArray(sp.dir)) {
        const dx = sp.dir[0] ?? 0, dz = sp.dir.length >= 3 ? sp.dir[2] : (sp.dir[1] ?? -1);
        const dl = Math.hypot(dx, dz) || 1;
        ux = dx / dl; uz = dz / dl;
      } else if (sp.rotY != null) {
        ux = Math.sin(sp.rotY); uz = Math.cos(sp.rotY);
      }
      const run = sp.run ?? 3.2;
      const rise = sp.rise ?? 2.4;
      const w = sp.width ?? 1.4;
      const to = sp.to || [from[0] + ux * run, from[1] + rise, from[2] + uz * run];
      return {
        min: [Math.min(from[0], to[0]) - w * 0.55, Math.min(from[1], to[1]) - 0.1, Math.min(from[2], to[2]) - w * 0.55],
        max: [Math.max(from[0], to[0]) + w * 0.55, Math.max(from[1], to[1]) + 1.0, Math.max(from[2], to[2]) + w * 0.55],
      };
    }
    case "ladder": {
      const at = sp.at || p;
      const base = sp.base ?? at[1] ?? 0;
      const top = sp.top ?? (base + (sp.height ?? 3.2));
      const w = sp.width ?? 0.48;
      return { min: [at[0] - w, base, at[2] - 0.35], max: [at[0] + w, top + 0.9, at[2] + 0.35] };
    }
    case "rubber_mat":
      return box(p[0], 0.009, p[2], s[0], 0.018, s[1]);
    case "aircraft_cabin": {
      const lay = sp.layout || "narrowbody";
      const rows = sp.rows ?? (lay === "widebody" ? 6 : lay === "bizjet" ? 4 : 8);
      const pitch = sp.pitch ?? (lay === "bizjet" ? 1.15 : 0.86);
      const cabW = lay === "widebody" ? 5.6 : lay === "bizjet" ? 2.45 : 3.9;
      const totL = rows * pitch + 0.8 + (sp.galley !== false ? 1.65 : 0) + (sp.cockpit !== false ? 2.45 : 0);
      return rotAABB(p[0], p[1] + 1.2, p[2] + (totL - (rows * pitch + 0.8)) * 0.5, cabW, 2.5, totL, sp.yaw || 0);
    }
    case "galley_cart":
      return rotAABB(p[0], p[1] + 0.5, p[2], 0.36, 1.0, 0.84, sp.yaw || 0);
    case "storm_backdrop":
      return box(p[0], p[1], p[2], 0.02, s[1], s[0]);
    case "hinged_door": {
      const w = sp.width ?? 1.15, h = sp.height ?? 2.24, a = sp.alignX ?? (sp.hinge === "right" ? -1 : 1);
      if (sp.pos || sp.rotY != null || sp.wall) {
        const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
        const rot = sp.rotY ?? WALL_ROTY[sp.wall] ?? 0;
        return rotAABB(p[0], p[1] + h * 0.5, p[2], w + 0.24, h + 0.12, w * 0.9 + 0.24, rot);
      }
      // the frame (in the wall, along z) + the leaf swinging about the pivot (along x when shut)
      return { min: [p[0] - w, p[1], Math.min(p[2], p[2] + a * w) - 0.12], max: [p[0] + w, p[1] + h + 0.12, Math.max(p[2], p[2] + a * w) + 0.12] };
    }
    case "gym_double_doors":
      if (sp.rotY) return rotAABB(p[0], p[1] + 1.6, p[2], 3.2, 3.2, sp.openInterior ? 0.5 : 1.6, sp.rotY);
      return { min: [p[0] - 1.6, p[1], p[2] - (sp.openInterior ? 0.35 : 1.4)], max: [p[0] + 1.6, p[1] + 3.2, p[2] + 0.25] };
    case "cell_door": {
      if (sp.rotY != null || sp.wall != null) {
        const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
        const rot = sp.rotY ?? WALL_ROTY[sp.wall] ?? 0;
        return rotAABB(p[0], p[1] + 1.4, p[2], 2.3, 2.8, sp.openInterior ? 0.45 : 2.45, rot);
      }
      const dir = sp.dir ?? 1;
      const back = sp.hinged && !sp.openInterior ? 2.25 : 0.2; // the dark cell behind a hinged door is part of the prefab
      const z0 = dir < 0 ? p[2] - 0.2 : p[2] - back, z1 = dir < 0 ? p[2] + back : p[2] + 0.2;
      return { min: [p[0] - 1.15, p[1], z0], max: [p[0] + 1.15, p[1] + 2.8, z1] };
    }
    case "window_frame": {
      const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
      const rot = sp.rotY ?? WALL_ROTY[sp.wall] ?? 0;
      return rotAABB(p[0], p[1], p[2], sp.width ?? 1.6, sp.height ?? 1.25, sp.depth ?? 0.28, rot);
    }
    case "booking_desk":
      return box(p[0], p[1] + 0.6, p[2], 3.4, 1.2, 1.2);
    case "holding_bench":
      return box(p[0], p[1] + 0.45, p[2], 2.4, 0.9, 0.6);
    case "trash_bin":
      return box(p[0], 0.28, p[2], 0.4, 0.56, 0.4);
    case "fluorescent_strip":
      return box(p[0], p[1], p[2], s?.[0] ?? 1.45, 0.07, s?.[1] ?? 0.34);
    case "corkboard":
      return box(p[0], p[1], p[2], 0.2, 1.0, 1.4);
    case "screen_wall": {
      const w = sp.width ?? 4.6, h = sp.height ?? 1.9;
      const alongZ = Math.abs(Math.sin(sp.rotY || 0)) > 0.7;
      return box(p[0], p[1], p[2], alongZ ? 0.14 : w, h, alongZ ? w : 0.14);
    }
    case "display_screen": {
      const w = s?.[0] ?? 1.2, h = s?.[1] ?? 0.72;
      const alongZ = Math.abs(Math.sin(sp.rotY || 0)) > 0.7;
      return box(p[0], p[1], p[2], alongZ ? 0.12 : w, h, alongZ ? w : 0.12);
    }
    case "kit_item": {
      const sc = sp.scale ?? 1;
      const w = (s?.[0] ?? 0.8) * sc, h = (s?.[1] ?? 1.0) * sc, d = (s?.[2] ?? 0.6) * sc;
      const rot = sp.rotY ?? (sp.yaw != null ? (sp.deg ? (sp.yaw * Math.PI) / 180 : sp.yaw) : 0);
      return rotAABB(p[0], p[1] + h * 0.5, p[2], w, h, d, rot);
    }
    default:
      return s && s.length === 3 ? box(p[0], p[1], p[2], s[0], s[1], s[2]) : box(p[0], p[1], p[2], 0.3, 0.3, 0.3);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Storeys and rooms
export function prefabLevel(world, sp, bx = prefabBox(sp)) {
  if (Number.isFinite(sp.level)) return sp.level;
  const levels = world.levels;
  if (!Array.isArray(levels) || !levels.length) return 0;
  let y = (bx.min[1] + bx.max[1]) / 2;
  if (sp.type === "ceiling_plane") y -= 0.02; // a ceiling belongs to the storey below it, a floor to the one above
  else if (sp.type === "floor_plane") y += 0.02;
  for (const lv of levels) if (y >= lv.y[0] && y < lv.y[1]) return lv.id;
  return y < levels[0].y[0] ? levels[0].id : levels[levels.length - 1].id;
}

export function roomBox(room) {
  const b = room?.box;
  if (!Array.isArray(b) || b.length !== 2) return null;
  return {
    min: [Math.min(b[0][0], b[1][0]), Math.min(b[0][1], b[1][1]), Math.min(b[0][2], b[1][2])],
    max: [Math.max(b[0][0], b[1][0]), Math.max(b[0][1], b[1][1]), Math.max(b[0][2], b[1][2])],
  };
}

function roomLevel(world, room, rb) {
  if (Number.isFinite(room.level)) return room.level;
  const y = (rb.min[1] + rb.max[1]) / 2;
  for (const lv of world.levels || []) if (y >= lv.y[0] && y < lv.y[1]) return lv.id;
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Geometry
/** Segment a -> b against a box: the parameter range inside it, or null. */
function segBox(a, b, bx) {
  let enter = 0, exit = 1;
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) {
      if (a[k] <= bx.min[k] || a[k] >= bx.max[k]) return null;
      continue;
    }
    let s0 = (bx.min[k] - a[k]) / d, s1 = (bx.max[k] - a[k]) / d;
    if (s0 > s1) { const t = s0; s0 = s1; s1 = t; }
    if (s0 > enter) enter = s0;
    if (s1 < exit) exit = s1;
    if (enter >= exit) return null;
  }
  return { enter, exit };
}

/** Is the segment a -> b cut by the box? (the sight-line test of the cut rule and of the gate) */
export function segmentHitsBox(a, b, bx) {
  return segBox(a, b, bx) != null;
}

const grow = (b, d) => ({ min: [b.min[0] - d, b.min[1] - d, b.min[2] - d], max: [b.max[0] + d, b.max[1] + d, b.max[2] + d] });
const boxInBox = (a, b) => [0, 1, 2].every((k) => a.min[k] >= b.min[k] - 1e-6 && a.max[k] <= b.max[k] + 1e-6);
const boxesMeet = (a, b) => [0, 1, 2].every((k) => a.min[k] <= b.max[k] && a.max[k] >= b.min[k]);
/** Gap between two boxes (0 when they touch or overlap). */
const boxGap = (a, b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, a.min[k] - b.max[k], b.min[k] - a.max[k])));
const pointBoxDist = (p, b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b.min[k] - p[k], p[k] - b.max[k])));

/** The thin axis of a slab-like box (a wall, a ceiling), or -1 for a block. */
function thinAxis(b) {
  const s = [0, 1, 2].map((k) => b.max[k] - b.min[k]);
  const k = s.indexOf(Math.min(...s));
  return s[k] <= 0.45 && s.every((v, i) => i === k || v > s[k] * 1.5) ? k : -1;
}

/** Points filling a box — a room's air: what the camera wants to see. */
function fillPoints(b, inset, step) {
  const ax = [0, 1, 2].map((k) => {
    const pad = Math.min(inset, (b.max[k] - b.min[k]) * 0.25);
    const lo = b.min[k] + pad, hi = b.max[k] - pad;
    const n = Math.max(3, Math.min(24, Math.ceil((hi - lo) / step) + 1));
    return Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  });
  const pts = [];
  for (const x of ax[0]) for (const y of ax[1]) for (const z of ax[2]) pts.push([x, y, z]);
  return pts;
}

function samplePoints(bx) {
  const n = [0, 1, 2].map((k) => {
    const len = bx.max[k] - bx.min[k];
    return len <= 0.5 ? 1 : Math.min(48, Math.ceil(len / 0.45) + 1);
  });
  const at = (k, i) => (n[k] === 1 ? (bx.min[k] + bx.max[k]) / 2 : bx.min[k] + ((bx.max[k] - bx.min[k]) * i) / (n[k] - 1));
  const pts = [];
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let l = 0; l < n[2]; l++) pts.push([at(0, i), at(1, j), at(2, l)]);
  return pts;
}

/** Camera positions the hidden set is fixed over: the ends and the middle of the move. */
export function shotCamSamples(shot) {
  const a = shot.pos0, b = shot.pos1 || shot.pos0;
  return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b];
}

const MIN_SHARE = 0.12; // a wall goes when it hides this share of the room from the camera (a sliver or a post stays)
const MOUNT_DEPTH = 0.35; // a thing within this of a wall / ceiling hangs on it
const DOOR_DEPTH = 0.7; // a door within this of a wall stands in it

/**
 * The prefabs a camera shot hides. Returns { hidden: Set<prefab index>, share: Map<index, 0..1>, errors: [] }
 * (`share` = how much of the filmed room each piece of structure hides from the camera). No `cut` = an empty set.
 */
export function resolveCut(world, shot, camSamples = null) {
  const hidden = new Set();
  const share = new Map();
  const errors = [];
  const cut = shot?.cut;
  const prefabs = world.prefabs || [];
  if (!cut) return { hidden, share, errors };

  const byId = new Map();
  prefabs.forEach((sp, i) => sp.id && byId.set(sp.id, i));
  const boxes = prefabs.map((sp) => prefabBox(sp));
  const cls = prefabs.map((sp) => (sp.on ? "on" : cutClass(sp)));
  const cams = camSamples?.length ? camSamples : shotCamSamples(shot); // a kit shot (camera-kit.js) brings its own

  const roomIds = cut.room == null ? [] : Array.isArray(cut.room) ? cut.room : [cut.room];
  const rooms = [];
  for (const id of roomIds) {
    const room = world.rooms?.[id];
    const rb = roomBox(room);
    if (!rb) errors.push(`cut.room "${id}" is not a room of world.json (rooms: ${Object.keys(world.rooms || {}).join(", ") || "none"})`);
    else rooms.push({ id, rb, level: roomLevel(world, room, rb) });
  }
  // inside a filmed room = part of the picture, never cut
  const interior = (i) => rooms.some((r) => boxInBox(boxes[i], r.rb));

  for (const r of rooms) {
    // 1) structure that hides a real share of this room from the camera
    const air = fillPoints(r.rb, 0.3, 1.0);
    for (let i = 0; i < prefabs.length; i++) {
      if (cls[i] !== "wall" || interior(i)) continue;
      let worst = 0;
      for (const c of cams) {
        if (boxInBox({ min: c, max: c }, r.rb)) continue; // the camera is inside the room: its walls are the picture
        let n = 0;
        for (const q of air) if (segBox(c, q, boxes[i])) n++;
        worst = Math.max(worst, n / air.length);
      }
      if (worst > (share.get(i) || 0)) share.set(i, worst);
      if (worst >= (cut.share ?? MIN_SHARE)) hidden.add(i);
    }

    // 2) camera above the room: every storey above it is lifted off whole (walls, floors, furniture)
    const lift = cut.lift === false ? null : Number.isFinite(cut.lift) ? cut.lift : cams.every((c) => c[1] > r.rb.max[1]) ? r.level : null;
    if (lift != null) prefabs.forEach((sp, i) => prefabLevel(world, sp, boxes[i]) > lift && hidden.add(i));
    // … and the room's own ceiling goes too, even when the camera sees past its edge (a ceiling plane has no upper
    // face: from above it is not drawn, and its lamps would hang in the air)
    if (cut.lift !== false && cams.every((c) => c[1] > r.rb.max[1])) {
      prefabs.forEach((sp, i) => {
        if (cls[i] === "wall" && thinAxis(boxes[i]) === 1 && boxes[i].min[1] >= r.rb.max[1] - 0.3 && boxesMeet(boxes[i], grow(r.rb, 0.5))) hidden.add(i);
      });
    }
  }
  if (!rooms.length && Number.isFinite(cut.lift)) prefabs.forEach((sp, i) => prefabLevel(world, sp, boxes[i]) > cut.lift && hidden.add(i));

  for (const id of cut.hide || []) {
    if (byId.has(id)) hidden.add(byId.get(id));
    else errors.push(`cut.hide "${id}" is not a prefab id of world.json`);
  }

  // Do this before propagation so a protected opening keeps its dressing.
  const anchors=new Set(cut.anchors ?? []);
  for(const id of anchors) {
    if(!byId.has(id)) errors.push("Unknown story anchor "+id);
    else hidden.delete(byId.get(id));
  }
  // 3) what belongs to a wall that went: the other pieces of the same wall plane around the room (a lintel, the strip
  //    over a window), the doors standing in it, the things hanging on it. Repeated until nothing changes.
  const nearRoom = (i) => !rooms.length || rooms.some((r) => boxesMeet(boxes[i], grow(r.rb, 0.5)));
  const isDoor = (i) => DOOR_TYPES.has(prefabs[i].type);
  for (let pass = 0, changed = true; changed && pass < 8; pass++) {
    changed = false;
    const gone = [...hidden].filter((i) => cls[i] === "wall" && !isDoor(i));
    const kept = prefabs.map((_, i) => i).filter((i) => cls[i] === "wall" && !hidden.has(i) && !isDoor(i));
    if (!gone.length) break;
    for (let i = 0; i < prefabs.length; i++) {
      if (anchors.has(prefabs[i].id) || hidden.has(i) || cls[i] === "keep" || cls[i] === "on" || cls[i] === "backdrop") continue;
      let goes = false;
      if (cls[i] === "wall" && !isDoor(i)) {
        if (interior(i)) continue;
        const k = thinAxis(boxes[i]);
        goes = k >= 0 && nearRoom(i) && gone.some((h) => thinAxis(boxes[h]) === k && boxGap(boxes[i], boxes[h]) <= 0.06
          && boxes[i].min[k] <= boxes[h].max[k] + 0.05 && boxes[i].max[k] >= boxes[h].min[k] - 0.05);
      } else if (isDoor(i)) {
        // a door stands in the wall its box touches (its box may reach far behind the wall: the dark cell of a cell door)
        let dGone = Infinity, dKept = Infinity;
        for (const h of gone) dGone = Math.min(dGone, boxGap(boxes[i], boxes[h]));
        for (const h of kept) dKept = Math.min(dKept, boxGap(boxes[i], boxes[h]));
        goes = dGone <= DOOR_DEPTH && dGone <= dKept;
      } else {
        const depth = MOUNT_DEPTH;
        const pts = samplePoints(boxes[i]);
        let on = 0;
        for (const p of pts) {
          let dGone = Infinity, dKept = Infinity;
          for (const h of gone) dGone = Math.min(dGone, pointBoxDist(p, boxes[h]));
          for (const h of kept) dKept = Math.min(dKept, pointBoxDist(p, boxes[h]));
          if (dGone <= depth && dGone <= dKept) on++;
        }
        goes = on * 2 > pts.length;
      }
      if (goes) { hidden.add(i); changed = true; }
    }
  }

  // a camera outside the filmed rooms sees the back of every painted view: backdrops go
  if (rooms.length && cams.some((c) => !rooms.some((r) => boxInBox({ min: c, max: c }, r.rb)))) {
    prefabs.forEach((sp, i) => cls[i] === "backdrop" && hidden.add(i));
  }

  // a thing hung `on` a prefab shares its fate
  prefabs.forEach((sp, i) => {
    if (!sp.on) return;
    if (!byId.has(sp.on)) errors.push(`prefab ${sp.id || `#${i}`}: on "${sp.on}" is not a prefab id`);
    else if (hidden.has(byId.get(sp.on))) hidden.add(i);
  });
  for (const id of new Set([...(cut.keep ?? []),...anchors])) {
    if (byId.has(id)) hidden.delete(byId.get(id));
    else errors.push(`cut.keep "${id}" is not a prefab id of world.json`);
  }
  return { hidden, share, errors };
}

// ---------------------------------------------------------------------------------------------------------------
// Camera of a shot at t, as the director computes it (without drift / shake) — for the gate.
const clamp01 = (x) => Math.min(1, Math.max(0, x));
function curve(kind, k) {
  k = clamp01(k);
  if (kind === "linear") return k;
  if (kind === "easeOut") return 1 - Math.pow(1 - k, 3);
  return k * k * (3 - 2 * k);
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export function shotCamAt(shot, t, defaultFov = 52) {
  const k = curve(shot.ease ?? "smoothstep", (t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  return { pos: mix(shot.pos0, shot.pos1, k), look: mix(shot.look0, shot.look1, k), fov: shotFov(shot, defaultFov) };
}

// ---------------------------------------------------------------------------------------------------------------
// Browser side: hide / show the built objects of a prefab.
// A hidden mesh is skipped in every CAMERA pass (colour, ink normals, AO, hero mask): `onBeforeRender` empties its draw
// range, `onAfterRender` puts it back. The shadow pass calls neither, so with `keepShadow` the mesh still casts; without
// it `castShadow` is switched off while it is hidden. `visible` is left alone — lights inside a prefab keep shining, and
// the passes that toggle `visible` are not upset.
const HIDDEN = Symbol("h3CutHidden");

function hideMesh(o, keepShadow) {
  if (o[HIDDEN]) return;
  const st = { before: o.onBeforeRender, after: o.onAfterRender, cast: o.castShadow, start: 0, count: Infinity, on: false };
  o[HIDDEN] = st;
  if (!keepShadow) o.castShadow = false;
  o.onBeforeRender = function (renderer, scene, camera, geometry) {
    st.start = geometry.drawRange.start;
    st.count = geometry.drawRange.count;
    st.on = true;
    geometry.setDrawRange(0, 0);
  };
  o.onAfterRender = function (renderer, scene, camera, geometry) {
    if (st.on) geometry.setDrawRange(st.start, st.count);
    st.on = false;
  };
}

function showMesh(o) {
  const st = o[HIDDEN];
  if (!st) return;
  o.onBeforeRender = st.before;
  o.onAfterRender = st.after;
  o.castShadow = st.cast;
  delete o[HIDDEN];
}

export function setCutHidden(objects, hide, keepShadow = false) {
  for (const root of objects || []) {
    root.traverse((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
      if (hide) hideMesh(o, keepShadow);
      else showMesh(o);
    });
  }
}

/**
 * The director's side of it: `cutter.apply(shotIndex)` hides that shot's set (and shows what the last shot hid).
 * `instances[i].objects` = what prefab i put into the scene (buildWorldPrefabs records it).
 */
export function createCutter(world, camShots, instances, camsOf = null) {
  const film = resolveFilmLook(world);
  const extend = film && !film.outdoor && world.look?.extendSet !== false
    ? createSetExtensions(world, instances, prefabBox) : null;
  const extensions = [];
  const sets = camShots.map((shot, index) => {
    const cams = camsOf?.(shot);
    const res = resolveCut(world, shot, cams);
    for (const e of res.errors) console.warn(`[H3 CUT] ${e}`);
    const room = shot.cut?.room;
    const id = Array.isArray(room) ? (room.length === 1 ? room[0] : null) : room;
    if (extend && id != null && shot.cut.extendSet !== false && !res.errors.length) {
      extensions[index] = extend(roomBox(world.rooms[id]), cams ?? shotCamSamples(shot), res.hidden, id);
    }
    return res.hidden;
  });
  let visible = [];
  let current = new Set(), currentShadow = true;
  return {
    sets,
    get extendedFloor() { return visible.some(mesh => mesh.name === "cutaway:floor_plane"); },
    apply(shotIndex) {
      const next = sets[shotIndex] || new Set();
      const keepShadow = camShots[shotIndex]?.cut?.shadows; // Explicit false also opens the set to sunlight.
      if (next === current && keepShadow === currentShadow) return;
      for (const mesh of visible) mesh.visible = false;
      visible = extensions[shotIndex] ?? [];
      for (const mesh of visible) mesh.visible = true;
      for (const i of current) if (!next.has(i) || keepShadow !== currentShadow) setCutHidden(instances[i]?.objects, false);
      for (const i of next) if (!current.has(i) || keepShadow !== currentShadow) setCutHidden(instances[i]?.objects, true, keepShadow ?? instances[i]?.sunBlocker);
      current = next;
      currentShadow = keepShadow;
    },
  };
}
