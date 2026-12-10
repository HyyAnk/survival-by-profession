// S3 compiler — the set: a place's zones / marks / doors (pipeline/h3/compile/layout.mjs) → an H3 world.json built from the
// engine prefabs (walls with door openings, floor, ceilings, furniture at the marks, lamps by the hour) + where every mark is.
//
// Zones are laid out in the layout's order along +x, centred on z = 0, sharing a wall with the next zone. Inside a zone the back
// wall is −z, the front +z (the side the calm camera films from: `from` 0 in the camera kit, the cutaway takes the front wall out).
// The set is a stand-in for a real interior kit: plain boxes in the H3 toon look, sized from the layout — good enough for blocking
// and calm coverage; a room that needs its look (painted textures, period props) is hand-dressed later (compile report).

const T = 0.2; // wall thickness
const DOOR_W = { open: 2.4, hinged: 1.2, roller: 3.2, double: 3.0, bars: 1.2, door: 1.2, shutter: 3.2, double_door: 3.0, stair: 2.0 };
const r3 = (n) => Math.round(n * 1000) / 1000;
const HEIGHT = { hall: 3.6, room: 3.0, corridor: 3.2, yard: 0, street: 0 };
const DEFAULT_SIZE = { hall: [12, 9], room: [7, 6], corridor: [12, 3.4], yard: [20, 16], street: [30, 14] };

/** Build the set. Returns { world, zones: Map id → box, mark(id) → { x, z, wall, stand: [x, z], face }, gaps: [] }. */
export function buildSet(layout, { name, hour = 12, fortify = [], seed = 1 } = {}) {
  const gaps = [];
  const zonesIn = layout?.zones?.length ? layout.zones : [{ id: "room", kind: "room", size: [10, 8], name: "stand-in room" }];
  if (!layout?.zones?.length) gaps.push({ kind: "place", what: `${name}: no layout data — a 10 × 8 m stand-in room` });
  // 1. zone boxes along +x
  const total = zonesIn.reduce((s, z) => s + (z.size?.[0] ?? DEFAULT_SIZE[z.kind]?.[0] ?? 8) + T, T);
  let x = -total / 2 + T;
  const zones = new Map();
  for (const z of zonesIn) {
    const [w, d] = z.size || DEFAULT_SIZE[z.kind] || [8, 6];
    const h = z.height ?? HEIGHT[z.kind] ?? 3.0;
    zones.set(z.id, { id: z.id, kind: z.kind || "room", state: z.state || null, name: z.name || z.id, x0: x, x1: x + w, z0: -d / 2, z1: d / 2, h, outdoor: h === 0 });
    x += w + T;
  }
  const zoneList = [...zones.values()];
  const zoneAt = (id) => zones.get(id) || zoneList[0];

  // 2. marks → points
  const marks = new Map();
  const sideCount = new Map();
  const onWall = new Map(); // zone:wall → [[centre along the wall, half width]]
  for (const m of layout?.marks || []) {
    const Z = zoneAt(m.zone);
    if (!zones.has(m.zone)) gaps.push({ kind: "layout", what: `mark ${m.id}: zone "${m.zone}" not in the layout — put in ${Z.id}` });
    const cx = (Z.x0 + Z.x1) / 2, cz = (Z.z0 + Z.z1) / 2;
    let px, pz, wall = m.side || null;
    if (Array.isArray(m.at)) { px = cx + m.at[0]; pz = cz + m.at[1]; }
    else if (wall) {
      const k = `${Z.id}:${wall}`;
      const n = sideCount.get(k) || 0;
      sideCount.set(k, n + 1);
      const off = [0, -2.2, 2.2, -4.4, 4.4][n % 5];
      if (wall === "back") { px = cx + off; pz = Z.z0; } else if (wall === "front") { px = cx + off; pz = Z.z1; }
      else if (wall === "left") { px = Z.x0; pz = cz + off * 0.5; } else { px = Z.x1; pz = cz + off * 0.5; }
    } else {
      const n = marks.size;
      px = cx + ((n % 3) - 1) * 2.2; pz = cz + (Math.floor(n / 3) % 2 ? 1.2 : -1.2);
    }
    px = Math.min(Z.x1, Math.max(Z.x0, px)); pz = Math.min(Z.z1, Math.max(Z.z0, pz));
    // the wall it stands against (for door kinds and things on a wall), from `side` or the nearest wall
    if (!wall && /door|shutter|cell|screen_wall|lockers|stair|window|bench/.test(m.kind || "") && m.kind !== "doorway") {
      // never the front wall: the camera films from that side and cuts it away (what waits behind it would show); a bench
      // stands along the back wall (holding_bench runs along x)
      const dd = [["back", pz - Z.z0], ...(m.kind === "bench" ? [] : [["left", px - Z.x0], ["right", Z.x1 - px]])].sort((a, b) => a[1] - b[1]);
      wall = dd[0][0];
    }
    if (wall === "back") pz = Z.z0; else if (wall === "front") pz = Z.z1; else if (wall === "left") px = Z.x0; else if (wall === "right") px = Z.x1;
    // two things on one wall never overlap (openings would cut the same wall twice): slide along it
    if (wall) {
      const key = `${Z.id}:${wall}`, along = wall === "back" || wall === "front";
      const half = (DOOR_W[m.kind] ?? 1.6) / 2 + 0.3;
      const lo = (along ? Z.x0 : Z.z0) + half, hi = (along ? Z.x1 : Z.z1) - half;
      const taken = onWall.get(key) || [];
      let c = Math.min(hi, Math.max(lo, along ? px : pz));
      const hit = (v) => taken.some(([o, h]) => Math.abs(v - o) < h + half);
      for (let k = 1; hit(c) && k < 12; k++) {
        const step = Math.ceil(k / 2) * 0.8 * (k % 2 ? 1 : -1);
        const v = Math.min(hi, Math.max(lo, (along ? px : pz) + step));
        if (!hit(v)) { c = v; break; }
      }
      taken.push([c, half]); onWall.set(key, taken);
      if (along) px = c; else pz = c;
    }
    // where a person stands "at" it: in front of it, toward the zone centre
    const inward = { back: [0, 1], front: [0, -1], left: [1, 0], right: [-1, 0] }[wall] || null;
    const standOff = { desk: 1.0, bench: 0.9, chair: 0.7, screen_wall: 1.6, lockers: 1.1, cell: 1.0, door: 1.1, double_door: 1.3, shutter: 1.3, stair: 1.2 }[m.kind] ?? 0;
    let stand = inward ? [px + inward[0] * standOff, pz + inward[1] * standOff] : [px, pz + (standOff ? standOff : 0)];
    if (!inward && m.kind === "desk") stand = [px, pz + 1.0];
    const face = inward ? Math.atan2(-inward[0], -inward[1]) : (m.kind === "desk" ? Math.PI : 0); // yaw that faces the thing
    marks.set(m.id, { id: m.id, kind: m.kind || "point", zone: Z.id, x: px, z: pz, wall, stand: stand.map(r3), face: r3(face), name: m.name || m.id.replace(/_/g, " ") });
  }

  // 3. openings: doors between zones (shared wall), door marks on a wall
  const openings = []; // { zone, wall, c (coordinate along the wall), w, kind, id }
  const zoneIdx = new Map(zoneList.map((z, i) => [z.id, i]));
  for (const d of layout?.doors || []) {
    const [a, b] = d.between || [];
    const ia = zoneIdx.get(a), ib = zoneIdx.get(b);
    if (ia != null && ib != null && Math.abs(ia - ib) === 1) {
      const L = zoneList[Math.min(ia, ib)];
      const R = zoneList[Math.max(ia, ib)];
      const zc = (Math.max(L.z0, R.z0) + Math.min(L.z1, R.z1)) / 2;
      openings.push({ zone: L.id, wall: "right", c: zc, w: Math.min(DOOR_W[d.kind] ?? 1.2, Math.min(L.z1 - L.z0, R.z1 - R.z0) - 0.4), kind: d.kind || "open", id: d.id, inner: true });
    } else if (!marks.has(d.id)) {
      const Z = zoneAt(ia != null ? a : b);
      openings.push({ zone: Z.id, wall: "back", c: (Z.x0 + Z.x1) / 2, w: DOOR_W[d.kind] ?? 1.2, kind: d.kind || "hinged", id: d.id });
      gaps.push({ kind: "layout", what: `door ${d.id}: no mark says where it is — put in the back wall of ${Z.id}` });
    }
  }
  for (const m of marks.values()) {
    if (!/^(door|double_door|shutter|stair)$/.test(m.kind) || !m.wall) continue;
    const door = (layout?.doors || []).find((d) => d.id === m.id);
    const kind = door?.kind || { shutter: "roller", double_door: "double", stair: "open" }[m.kind] || "hinged";
    const c = m.wall === "back" || m.wall === "front" ? m.x : m.z;
    openings.push({ zone: m.zone, wall: m.wall, c, w: DOOR_W[kind] ?? DOOR_W[m.kind] ?? 1.2, kind, id: m.id, stair: m.kind === "stair" });
  }

  // 4. prefabs
  const prefabs = [];
  const minX = zoneList[0].x0 - T, maxX = zoneList[zoneList.length - 1].x1 + T;
  const minZ = Math.min(...zoneList.map((z) => z.z0)) - T, maxZ = Math.max(...zoneList.map((z) => z.z1)) + T;
  prefabs.push({ id: "floor", type: "floor_plane", pos: [r3((minX + maxX) / 2), 0, r3((minZ + maxZ) / 2)], size: [r3(maxX - minX + 2), r3(maxZ - minZ + 2)], tex: "floorConcrete", repeat: [Math.ceil((maxX - minX) / 3), Math.ceil((maxZ - minZ) / 3)] });
  // the ground round the set: a camera filming a room from outside (cutaway, docs/h3-architecture.md) sees floor, not a void
  const GM = 40;
  prefabs.push({ id: "ground_out", type: "floor_plane", pos: [r3((minX + maxX) / 2), -0.03, r3((minZ + maxZ) / 2)], size: [r3(maxX - minX + 2 * GM), r3(maxZ - minZ + 2 * GM)], color: "#2a3033" });
  const wallSeg = (id, axis, fixed, a0, a1, h, y0 = 0, extra = {}) => {
    if (a1 - a0 < 0.05 || h < 0.05) return;
    const len = a1 - a0, mid = (a0 + a1) / 2;
    const pos = axis === "x" ? [r3(mid), r3(y0 + h / 2), r3(fixed)] : [r3(fixed), r3(y0 + h / 2), r3(mid)];
    const size = axis === "x" ? [r3(len), r3(h), T] : [T, r3(h), r3(len)];
    prefabs.push({ id, type: "wall_box", pos, size, tex: "wallCorridor", repeat: [Math.max(1, Math.round(len / 3)), 1], collider: "solid", ...extra });
  };
  // a wall along `axis` from a0 to a1 at `fixed`, cut by openings (centre c, width w): segments + lintels
  const wallWithGaps = (id, axis, fixed, a0, a1, h, gapsOn) => {
    const cuts = gapsOn.map((o) => [Math.max(a0, o.c - o.w / 2), Math.min(a1, o.c + o.w / 2), o]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
    let cur = a0, k = 0;
    for (const [p, q, o] of cuts) {
      wallSeg(`${id}_${k++}`, axis, fixed, cur, p, h);
      const dh = o.kind === "double" ? 2.6 : o.kind === "roller" ? 2.9 : 2.3;
      wallSeg(`${id}_${k++}`, axis, fixed, p, q, h - dh, dh); // lintel
      cur = q;
    }
    wallSeg(`${id}_${k}`, axis, fixed, cur, a1, h);
  };
  const rooms = {};
  zoneList.forEach((Z, i) => {
    rooms[Z.id] = { box: [[r3(Z.x0), 0, r3(Z.z0)], [r3(Z.x1), r3(Z.h || 6), r3(Z.z1)]] };
    if (Z.outdoor) return;
    const on = (wall) => openings.filter((o) => o.zone === Z.id && o.wall === wall);
    wallWithGaps(`${Z.id}_back`, "x", Z.z0 - T / 2, Z.x0, Z.x1, Z.h, on("back")); // butt joints: the side walls take the corners
    wallWithGaps(`${Z.id}_front`, "x", Z.z1 + T / 2, Z.x0, Z.x1, Z.h, on("front"));
    if (i === 0) wallWithGaps(`${Z.id}_left`, "z", Z.x0 - T / 2, Z.z0 - T, Z.z1 + T, Z.h, on("left"));
    const next = zoneList[i + 1];
    if (next && !next.outdoor) {
      const zz0 = Math.min(Z.z0, next.z0) - T, zz1 = Math.max(Z.z1, next.z1) + T;
      wallWithGaps(`${Z.id}_right`, "z", Z.x1 + T / 2, zz0, zz1, Math.max(Z.h, next.h), [...on("right"), ...openings.filter((o) => o.zone === next.id && o.wall === "left")]);
    } else wallWithGaps(`${Z.id}_right`, "z", Z.x1 + T / 2, Z.z0 - T, Z.z1 + T, Z.h, on("right"));
    prefabs.push({ id: `${Z.id}_ceiling`, type: "ceiling_plane", pos: [r3((Z.x0 + Z.x1) / 2), r3(Z.h), r3((Z.z0 + Z.z1) / 2)], size: [r3(Z.x1 - Z.x0), r3(Z.z1 - Z.z0)], color: "#4f5a5e" });
    const nStrips = Math.max(1, Math.round((Z.x1 - Z.x0) / 5));
    for (let s = 0; s < nStrips; s++) prefabs.push({ type: "fluorescent_strip", pos: [r3(Z.x0 + (s + 0.5) * (Z.x1 - Z.x0) / nStrips), r3(Z.h - 0.06), r3((Z.z0 + Z.z1) / 2)] });
  });
  // what stands in the openings (dark doorway backing so a gap never shows the void)
  for (const o of openings) {
    const Z = zones.get(o.zone);
    const horiz = o.wall === "back" || o.wall === "front";
    const fixed = { back: Z.z0 - T, front: Z.z1 + T, left: Z.x0 - T, right: Z.x1 + T }[o.wall];
    const out = { back: -1, front: 1, left: -1, right: 1 }[o.wall];
    if (o.kind === "roller") {
      prefabs.push({ id: o.id, type: "roller_shutter", pos: horiz ? [r3(o.c), 1.45, r3(fixed + out * 0.02)] : [r3(fixed + out * 0.02), 1.45, r3(o.c)], size: horiz ? [r3(o.w), 2.9, 0.14] : [0.14, 2.9, r3(o.w)], color: "#78858a" });
    } else if (o.kind === "double" && o.wall === "back") {
      prefabs.push({ id: o.id, type: "gym_double_doors", pos: [r3(o.c), 0, r3(Z.z0 - T / 2)] });
    } else if (o.inner) {
      // a doorway between two zones of the set: you see the next room through it
    } else {
      // a dark hall beyond the doorway (open doors, stairs, doors the layout does not animate)
      const backing = { type: "wall_box", cut: "keep", color: o.stair ? "#0d1114" : "#151b1f" };
      const depth = 1.6;
      if (horiz) prefabs.push({ id: `${o.id}_beyond`, ...backing, pos: [r3(o.c), 1.25, r3(fixed + out * (depth / 2 + 0.05))], size: [r3(o.w + 0.4), 2.5, depth] });
      else prefabs.push({ id: `${o.id}_beyond`, ...backing, pos: [r3(fixed + out * (depth / 2 + 0.05)), 1.25, r3(o.c)], size: [depth, 2.5, r3(o.w + 0.4)] });
      if (o.kind === "double" || o.kind === "hinged" || o.kind === "bars") gaps.push({ kind: "item", what: `${o.id}: a ${o.kind} door in the ${o.wall} wall is an open doorway (no prefab for that side / kind)` });
    }
  }
  // furniture and things on walls at the marks
  for (const m of marks.values()) {
    const Z = zones.get(m.zone);
    const along = m.wall === "back" || m.wall === "front";
    const into = { back: 1, front: -1, left: 1, right: -1 }[m.wall] || 0;
    if (m.kind === "desk") prefabs.push({ id: m.id, type: "booking_desk", pos: [r3(m.x), 0, r3(m.z)], tex: "woodPanel" });
    else if (m.kind === "bench") prefabs.push({ id: m.id, type: "holding_bench", pos: [r3(m.x), 0, r3(m.wall === "front" ? m.z - 0.45 : m.wall === "back" ? m.z + 0.45 : m.z)], tex: "woodPanel" });
    else if (m.kind === "chair") prefabs.push({ id: m.id, type: "chair", pos: [r3(m.x), 0, r3(m.z)], yaw: m.face });
    else if (m.kind === "cell") {
      // a steel cell door 25 mm proud of the wall + a dark hatch (no z-fighting: ≥ 10 mm layers)
      const pz = m.z + into * 0.0375, hz = m.z + into * 0.06;
      if (along) {
        prefabs.push({ id: m.id, type: "wall_box", cut: "mount", pos: [r3(m.x), 1.06, r3(pz)], size: [1.0, 2.1, 0.025], tex: "steelDoor" });
        prefabs.push({ id: `${m.id}_hatch`, type: "wall_box", cut: "mount", pos: [r3(m.x), 1.35, r3(hz)], size: [0.42, 0.22, 0.02], color: "#0b0d0f" });
      }
    } else if (m.kind === "lockers") {
      for (let k = -3; k <= 3; k++) prefabs.push({ type: "wall_box", cut: "keep", pos: along ? [r3(m.x + k * 0.5), 0.95, r3(m.z + into * 0.36)] : [r3(m.x + into * 0.36), 0.95, r3(m.z + k * 0.5)], size: [0.48, 1.9, 0.48], color: k % 2 ? "#76828a" : "#7c878d", cast: true });
    } else if (m.kind === "screen_wall") {
      const rotY = { back: 0, front: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[m.wall] || 0;
      const wallSpan = along ? Z.x1 - Z.x0 : Z.z1 - Z.z0;
      const w = Math.min(4.6, Math.max(2.4, wallSpan * 0.52));
      const c = along
        ? Math.min(Z.x1 - w * 0.5 - 0.25, Math.max(Z.x0 + w * 0.5 + 0.25, m.x))
        : Math.min(Z.z1 - w * 0.5 - 0.25, Math.max(Z.z0 + w * 0.5 + 0.25, m.z));
      prefabs.push({
        id: m.id,
        type: "screen_wall",
        cut: "mount",
        pos: along ? [r3(c), 1.68, r3(m.z + into * 0.02)] : [r3(m.x + into * 0.02), 1.68, r3(c)],
        rotY: r3(rotY),
        width: r3(w),
        height: 1.85,
        cols: 5,
        rows: 3,
      });
    } else if (!/^(point|zone|doorway|door|double_door|shutter|stair)$/.test(m.kind)) gaps.push({ kind: "item", what: `mark ${m.id}: kind "${m.kind}" has no prefab — a bare floor point` });
  }
  // fortifications standing that day (stand-ins: boxes where the item has no prefab)
  for (const f of fortify) {
    const m = marks.get(f.at);
    const Z = zones.get(f.zone) || (m && zones.get(m.zone));
    if (!m && !Z) { gaps.push({ kind: "layout", what: `fortify "${f.what}": no mark / zone to put it at` }); continue; }
    const at = m ? [m.x, m.z] : [(Z.x0 + Z.x1) / 2, (Z.z0 + Z.z1) / 2];
    if (/locker|barrier|crate|sofa|table|desk|plank|board/i.test(f.what)) {
      for (let k = -2; k <= 2; k++) prefabs.push({ type: "wall_box", cut: "keep", pos: [r3(at[0] + k * 0.52), 0.95, r3(at[1] + 0.45)], size: [0.48, 1.9, 0.48], color: "#6f7a80", cast: true });
    }
    gaps.push({ kind: "item", what: `fortify "${f.what}" (day ${f.day}${f.broken_day ? `–${f.broken_day}` : ""}): ${/locker|barrier|crate/i.test(f.what) ? "box stand-ins" : "not drawn"}${f.item ? ` (wants item ${f.item})` : ""}` });
  }

  // 5. light by the hour of the Situation Bar
  const night = hour >= 19.5 || hour < 6.5;
  const lights = [
    { type: "hemisphere", sky: night ? "#a9c4c8" : "#dfe9ee", ground: night ? "#343f44" : "#59605f", intensity: night ? 0.8 : 1.15 },
    { id: "keyDir", type: "directional", color: night ? "#e8f2f2" : "#fff6e8", intensity: night ? 0.9 : 1.3, pos: [r3(minX * 0.2), 9, r3(maxZ + 4)], target: [0, 0, 0], castShadow: true, shadowSize: 2048, bounds: [r3(minX - 1), r3(maxX + 1), r3(maxZ + 1), r3(minZ - 1)], far: 40 },
    ...zoneList.filter((z) => !z.outdoor).map((Z) => ({ type: "point", color: night ? "#dff0ee" : "#fff4e0", intensity: 1.4, distance: Math.max(8, (Z.x1 - Z.x0) * 0.9), decay: 1.5, pos: [r3((Z.x0 + Z.x1) / 2), r3(Z.h - 0.3), r3((Z.z0 + Z.z1) / 2)] })),
  ];
  const world = {
    name,
    background: night ? "#11181c" : "#28323a",
    fog: { color: night ? "#11181c" : "#28323a", density: 0.01 },
    wallCap: "#12161a",
    textures: {
      wallCorridor: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
      floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 3, repeatY: 3 },
      woodPanel: { file: "common/wood_panel.jpg", repeatX: 1, repeatY: 1 },
      steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
    },
    rooms,
    lights,
    prefabs,
  };
  return { world, zones, marks, openings, gaps, bounds: { minX, maxX, minZ, maxZ } };
}
