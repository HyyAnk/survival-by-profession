import { resolveAtlasSite, enrichLayout } from "./templates.mjs";

const r3 = (x) => Math.round(x * 1000) / 1000;
const WALL_H = 3.2;
const WALL_T = 0.22;
const EDGE_EPS = 0.06;

const WALL_ROTY = {
  back: 0,
  front: Math.PI,
  left: Math.PI * 0.5,
  right: -Math.PI * 0.5,
};

const seededRand = (seed) => {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

function hourLighting(hour = 12, outdoor = false, category = "") {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 20 || h < 5) {
    return {
      preset: outdoor ? "outdoorNight" : "interiorNight",
      hour: r3(h),
      exposure: outdoor ? 0.92 : 0.85,
      bg: outdoor ? "#0c131c" : "#0b0e12",
      fog: outdoor ? ["#0d1520", 14, 48] : undefined,
      ambient: outdoor ? 0.42 : 0.34,
    };
  }
  if (h < 7 || h >= 17) {
    return {
      preset: outdoor ? "overcastDusk" : "interiorDusk",
      hour: r3(h),
      exposure: outdoor ? 1.0 : 0.94,
      bg: outdoor ? "#3a4554" : "#181d22",
      ambient: outdoor ? 0.58 : 0.44,
    };
  }
  if (category === "roof" || outdoor) {
    return {
      preset: "overcastDay",
      hour: r3(h),
      exposure: 1.06,
      bg: "#7f92a3",
      ambient: 0.72,
    };
  }
  return {
    preset: "fluorescent",
    hour: r3(h),
    exposure: 1.0,
    bg: "#171c22",
    ambient: 0.54,
  };
}

function rectsOverlap(a, b, pad = 0.05) {
  return !(a.x1 - pad <= b.x0 || a.x0 + pad >= b.x1 || a.z1 - pad <= b.z0 || a.z0 + pad >= b.z1);
}

/**
 * Pack layout zones in 2D space so adjacent rooms connected by doors touch cleanly on shared walls.
 */
function placeZones2D(rawZones, doors = []) {
  if (!rawZones.length) return new Map();
  const placed = new Map();

  const makeBox = (z, cx, cz) => {
    const [w, d] = z.size || [z.w || 9, z.d || 7];
    return {
      id: z.id,
      kind: z.kind || "room",
      outdoor: !!z.outdoor,
      state: z.state || "ok",
      name: z.name || z.id,
      tex: z.tex || null,
      openSide: z.openSide || (z.outdoor ? null : "front"),
      w,
      d,
      h: z.h || WALL_H,
      cx: r3(cx),
      cz: r3(cz),
      y0: z.y0 || 0,
      x0: r3(cx - w * 0.5),
      x1: r3(cx + w * 0.5),
      z0: r3(cz - d * 0.5),
      z1: r3(cz + d * 0.5),
    };
  };

  // Explicit coordinates first (templates supply clean 2D [cx, cz])
  const unplaced = [];
  for (const z of rawZones) {
    if (Array.isArray(z.at) && z.at.length >= 2) {
      placed.set(z.id, makeBox(z, z.at[0], z.at[1]));
    } else {
      unplaced.push(z);
    }
  }

  if (unplaced.length) {
    const adj = new Map(rawZones.map((z) => [z.id, []]));
    for (const dr of doors) {
      const [a, b] = dr.between || dr.zones || [];
      if (adj.has(a) && adj.has(b) && a !== b) {
        if (!adj.get(a).includes(b)) adj.get(a).push(b);
        if (!adj.get(b).includes(a)) adj.get(b).push(a);
      }
    }

    if (!placed.size) {
      const z0 = unplaced.shift();
      placed.set(z0.id, makeBox(z0, 0, 0));
    }

    const fits = (box) => {
      for (const other of placed.values()) {
        if (rectsOverlap(box, other, 0.08)) return false;
      }
      return true;
    };

    let guard = 0;
    while (unplaced.length && guard++ < 64) {
      let pickedIdx = -1;
      let candidateBox = null;
      for (let i = 0; i < unplaced.length; i++) {
        const z = unplaced[i];
        const [w, d] = z.size || [z.w || 9, z.d || 7];
        const neighbors = (adj.get(z.id) || []).filter((n) => placed.has(n));
        if (!neighbors.length) continue;
        const anchor = placed.get(neighbors[0]);
        const tries = [
          [anchor.x1 + w * 0.5, anchor.cz],
          [anchor.cx, anchor.z0 - d * 0.5],
          [anchor.x0 - w * 0.5, anchor.cz],
          [anchor.cx, anchor.z1 + d * 0.5],
        ];
        for (const [cx, cz] of tries) {
          const box = makeBox(z, cx, cz);
          if (fits(box)) { candidateBox = box; pickedIdx = i; break; }
        }
        if (candidateBox) break;
      }
      if (!candidateBox) {
        const z = unplaced.shift();
        const [w] = z.size || [z.w || 9, z.d || 7];
        const maxX = Math.max(...[...placed.values()].map((b) => b.x1));
        placed.set(z.id, makeBox(z, maxX + w * 0.5, 0));
      } else {
        const z = unplaced.splice(pickedIdx, 1)[0];
        placed.set(z.id, candidateBox);
      }
    }
  }

  return placed;
}

function addWallOpening(wallSpec, worldPos, width = 1.2, height = 2.32) {
  if (!wallSpec) return;
  const alongX = wallSpec.size[0] >= wallSpec.size[2];
  const offset = alongX ? worldPos[0] - wallSpec.pos[0] : wallSpec.pos[2] - worldPos[2];
  wallSpec.openings ||= [];
  if (wallSpec.openings.some((o) => Math.abs(o.x - offset) < Math.min(o.w, width) * 0.5)) return;
  wallSpec.openings.push({ x: r3(offset), y: 0, w: r3(width), h: r3(height) });
}

function makeDoorPrefab(id, d, zoneBox, wallSide, pos, openInterior = true) {
  const rotY = WALL_ROTY[wallSide] ?? 0;
  const state = d.state || "closed";
  const glass = d.glass ?? (d.kind === "double" || d.kind === "hinged");

  if (d.kind === "double") {
    return {
      id,
      type: "gym_double_doors",
      pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
      rotY: r3(rotY),
      width: 2.4,
      state,
      openInterior,
      hideSilhouettes: d.between ? d.between.every((z) => z !== "outside") : true,
      alarm: state === "locked" && d.between?.includes("outside"),
    };
  }
  if (d.kind === "roller") {
    const alongZ = wallSide === "left" || wallSide === "right";
    return {
      id,
      type: "roller_shutter",
      pos: [r3(pos[0]), r3(pos[1] + 1.35), r3(pos[2])],
      size: alongZ ? [0.22, 2.7, 2.4] : [2.4, 2.7, 0.22],
      open: state === "open" ? 1 : state === "ajar" ? 0.45 : 0,
    };
  }
  if (d.kind === "bars") {
    return {
      id,
      type: "cell_door",
      pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
      dir: wallSide === "front" ? -1 : 1,
      hinged: true,
      state,
    };
  }
  if (d.kind === "open") return null;

  return {
    id,
    type: "hinged_door",
    pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
    rotY: r3(rotY),
    wall: wallSide,
    width: d.width ?? 1.15,
    height: d.height ?? 2.24,
    glass: !!glass,
    state,
    hinge: d.hinge || "left",
    swing: d.swing || "in",
    openInterior,
  };
}

/**
 * Emit rich outdoor environment prefabs (streets, sidewalks, buildings, rooftops, parks, docks/water).
 */
function buildOutdoorSet({ prefabs, marks, category, zones, atlasSite, seed = 1 }) {
  const pal = atlasSite.palette;
  const rand = seededRand(seed + 137);
  const allZ = [...zones.values()];
  const minX = Math.min(...allZ.map((z) => z.x0));
  const maxX = Math.max(...allZ.map((z) => z.x1));
  const minZ = Math.min(...allZ.map((z) => z.z0));
  const maxZ = Math.max(...allZ.map((z) => z.z1));
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const W = Math.max(14, maxX - minX);
  const D = Math.max(12, maxZ - minZ);

  const addStaticBox = (id, pos, size, color, extra = {}) => {
    prefabs.push({
      id,
      type: "wall_box",
      cut: "keep",
      pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
      size: [r3(size[0]), r3(size[1]), r3(size[2])],
      color,
      ...extra,
    });
  };

  if (category === "roof") {
    prefabs.push({ id: "roof_deck_floor", type: "floor_plane", pos: [r3(cx), 0, r3(cz)], size: [r3(W), r3(D)], tex: "concreteFloor", color: pal.roofFlat });
    const pH = 1.05, pT = 0.28;
    addStaticBox("roof_parapet_back", [cx, pH * 0.5 + 0.02, minZ - pT * 0.5], [W, pH, pT], pal.concrete);
    addStaticBox("roof_parapet_front", [cx, pH * 0.5 + 0.02, maxZ + pT * 0.5], [W, pH, pT], pal.concrete);
    addStaticBox("roof_parapet_left", [minX - pT * 0.5, pH * 0.5 + 0.02, cz], [pT, pH, D + pT * 2], pal.concrete);
    addStaticBox("roof_parapet_right", [maxX + pT * 0.5, pH * 0.5 + 0.02, cz], [pT, pH, D + pT * 2], pal.concrete);

    const bx = minX + 2.4, bz = minZ + 1.6;
    addStaticBox("roof_bulkhead", [bx, 1.45, bz], [3.2, 2.84, 2.8], pal.wallB, {
      openings: [{ x: 0.6, y: 0, w: 1.15, h: 2.24 }],
    });
    addStaticBox("roof_bulkhead_cap", [bx, 2.95, bz], [3.4, 0.14, 3.0], pal.trim);

    const hx = maxX - 2.4, hz = minZ + 2.2;
    addStaticBox("roof_hvac_1", [hx, 0.62, hz], [2.2, 1.2, 1.4], pal.stone);
    addStaticBox("roof_hvac_1_top", [hx, 1.28, hz], [1.9, 0.10, 1.1], pal.trim);
    addStaticBox("roof_hvac_2", [hx - 3.0, 0.48, hz - 0.2], [1.5, 0.92, 1.2], pal.wallC);
    return;
  }

  if (category === "dock_water") {
    const waterMark = [...marks.values()].find((m) => m.kind === "water");
    const wz = waterMark ? waterMark.z : minZ + D * 0.22;
    const wLen = waterMark?.size?.[1] || D * 0.44;
    const wW = waterMark?.size?.[0] || W;
    const quayZ0 = wz + wLen * 0.5;
    const quayD = Math.max(5.5, maxZ - quayZ0);
    prefabs.push({ id: "quay_deck", type: "floor_plane", pos: [r3(cx), 0, r3(quayZ0 + quayD * 0.5)], size: [r3(W), r3(quayD)], tex: "concreteFloor", color: pal.concrete });
    addStaticBox("quay_wall", [cx, -0.58, quayZ0 - 0.16], [W, 1.2, 0.32], pal.stone);
    for (let bx = minX + 1.8; bx <= maxX - 1.5; bx += 4.2) {
      addStaticBox(`bollard_${Math.round(bx)}`, [bx, 0.28, quayZ0 + 0.35], [0.24, 0.52, 0.24], pal.trim);
    }
    if (!waterMark) {
      prefabs.push({ id: "canal_basin", type: "water", pos: [r3(cx), 0, r3(wz)], size: [r3(wW), r3(wLen)], level: -0.22, depth: 1.35, color: pal.water, rim: false });
    }
    return;
  }

  const roadW = Math.min(8.2, Math.max(5.6, (atlasSite.nearestRoad?.widthM || 8.0) * 0.72));
  const roadZ = cz + D * 0.08;
  const swDepth = Math.max(2.6, roadZ - roadW * 0.5 - minZ);

  if (category === "park") {
    prefabs.push({ id: "park_lawn", type: "floor_plane", pos: [r3(cx), 0, r3(cz)], size: [r3(W + 6), r3(D + 4)], color: pal.grass });
    addStaticBox("park_walk_main", [cx, 0.025, roadZ], [W + 4, 0.02, 2.4], pal.sidewalk);
    const spurZ0 = minZ + 1.2, spurZ1 = roadZ - 1.24;
    if (spurZ1 - spurZ0 > 0.6) {
      addStaticBox("park_walk_spur", [cx - 2.0, 0.025, (spurZ0 + spurZ1) * 0.5], [2.2, 0.02, spurZ1 - spurZ0], pal.sidewalk);
    }
    prefabs.push({ id: "park_pond", type: "water", pos: [r3(cx + 3.2), 0, r3(minZ + D * 0.28)], size: [5.4, 3.6], level: -0.05, depth: 0.75, color: pal.water, rim: true, rimColor: pal.stone });
    for (let i = 0; i < 6; i++) {
      const tx = minX + 1.8 + i * ((W - 3.0) / 5.2) + (rand() - 0.5) * 1.1;
      const tz = minZ + 1.5 + (i % 2 === 0 ? 0.8 : D - 2.4) + (rand() - 0.5) * 1.0;
      const trunkH = 2.1 + rand() * 0.9;
      addStaticBox(`tree_trunk_${i}`, [tx, trunkH * 0.5 + 0.02, tz], [0.28, trunkH, 0.28], pal.trunk);
      addStaticBox(`tree_canopy_${i}`, [tx, trunkH + 0.85, tz], [1.9 + rand() * 0.9, 1.6 + rand() * 0.6, 1.8 + rand() * 0.8], i % 2 ? pal.leafA : pal.leafB);
    }
    addStaticBox("park_bench_1", [cx - 1.5, 0.26, roadZ - 1.5], [1.8, 0.48, 0.55], pal.trim);
    return;
  }

  const roadColor = category === "yard" ? pal.concrete : pal.asphalt;
  prefabs.push({ id: "street_asphalt", type: "floor_plane", pos: [r3(cx), 0, r3(cz)], size: [r3(W + 8), r3(D + 4)], color: roadColor });

  if (category === "street") {
    const swZc = roadZ - roadW * 0.5 - swDepth * 0.5;
    addStaticBox("sidewalk_north", [cx, 0.08, swZc], [W + 8, 0.13, swDepth], pal.sidewalk);
    const swSouthZc = roadZ + roadW * 0.5 + 1.2;
    addStaticBox("sidewalk_south", [cx, 0.08, swSouthZc], [W + 8, 0.13, 2.4], pal.sidewalk);

    for (let lx = minX - 2; lx <= maxX + 2; lx += 3.2) {
      addStaticBox(`lane_dash_${Math.round(lx)}`, [lx, 0.024, roadZ], [1.5, 0.016, 0.14], 0xe6e0cf);
    }

    const facadeZ = swZc - swDepth * 0.5 - 1.4;
    let fx = minX - 3.5;
    let bIdx = 0;
    const wallPalette = [pal.wallA, pal.wallB, pal.wallC];
    while (fx < maxX + 3.5) {
      const bw = 5.2 + Math.floor(rand() * 2) * 1.4;
      const bh = 5.8 + (bIdx % 3) * 1.6;
      const bColor = wallPalette[bIdx % wallPalette.length];
      const bx = fx + bw * 0.5;
      addStaticBox(`facade_blk_${bIdx}`, [bx, bh * 0.5 + 0.02, facadeZ], [bw - 0.12, bh, 2.6], bColor);
      addStaticBox(`facade_awning_${bIdx}`, [bx, 2.85, facadeZ + 1.70], [bw - 0.6, 0.22, 0.72], bIdx % 2 ? pal.awning : pal.accent);
      addStaticBox(`facade_win_${bIdx}`, [bx, 1.45, facadeZ + 1.35], [bw * 0.65, 1.75, 0.06], pal.glass);
      fx += bw;
      bIdx++;
    }

    for (let sx = minX - 1; sx <= maxX + 1; sx += 7.0) {
      const lx = sx, lz = swZc + swDepth * 0.5 - 0.35;
      addStaticBox(`lamp_pole_${Math.round(lx)}`, [lx, 2.06, lz], [0.14, 4.08, 0.14], pal.trim);
      addStaticBox(`lamp_arm_${Math.round(lx)}`, [lx, 4.16, lz + 0.45], [0.10, 0.08, 0.92], pal.trim);
      prefabs.push({ id: `lamp_glow_${Math.round(lx)}`, type: "glow_orb", pos: [r3(lx), 4.02, r3(lz + 0.85)], color: 0xffe4a0 });
    }

    for (let tx = minX + 1.5, tIdx = 0; tx <= maxX - 1.5; tx += 9.5, tIdx++) {
      const tz = swZc + 0.2;
      addStaticBox(`st_trunk_${tIdx}`, [tx, 1.15, tz], [0.22, 2.0, 0.22], pal.trunk);
      addStaticBox(`st_leaf_${tIdx}`, [tx, 2.90, tz], [1.65, 1.45, 1.65], tIdx % 2 ? pal.leafA : pal.leafB);
    }
    addStaticBox("parked_sedan_body", [cx + 4.4, 0.48, roadZ - roadW * 0.3], [3.9, 0.68, 1.65], pal.cars[seed % pal.cars.length]);
    addStaticBox("parked_sedan_cabin", [cx + 4.2, 1.08, roadZ - roadW * 0.3], [2.05, 0.48, 1.46], pal.glass);
  } else {
    const yH = 2.2;
    addStaticBox("yard_wall_back", [cx, yH * 0.5 + 0.02, minZ - 0.14], [W, yH, 0.24], pal.wallB, {
      openings: [{ x: 0, y: 0, w: 3.4, h: 2.1 }],
    });
    addStaticBox("yard_wall_left", [minX - 0.14, yH * 0.5 + 0.02, cz], [0.24, yH, D], pal.wallB);
    addStaticBox("yard_wall_right", [maxX + 0.14, yH * 0.5 + 0.02, cz], [0.24, yH, D], pal.wallB);
    addStaticBox("yard_dumpster", [minX + 1.8, 0.68, minZ + 1.4], [2.1, 1.3, 1.2], 0x355346);
    addStaticBox("yard_crate_1", [cx - 2.6, 0.52, minZ + 2.2], [1.3, 1.0, 1.1], pal.stone);
    if (category === "parking") {
      for (let sx = minX + 2.5; sx <= maxX - 2.5; sx += 3.0) {
        addStaticBox(`bay_line_${Math.round(sx)}`, [sx, 0.024, minZ + 2.6], [0.1, 0.016, 4.4], 0xe6e0cf);
      }
      addStaticBox("parked_car_body", [maxX - 3.0, 0.48, minZ + 2.6], [1.7, 0.68, 3.8], pal.cars[(seed + 1) % pal.cars.length]);
      addStaticBox("parked_car_cab", [maxX - 3.0, 1.08, minZ + 2.7], [1.48, 0.48, 2.0], pal.glass);
    }
  }
}

/**
 * Compile an H3 set layout into 3D world geometry, Atlas hooks, interactive doors, and motion marks.
 */
export function buildSet(layout0, { name = "H3 Set", hour = 12, fortify = [], seed = 1, site = null, place = "", look = "", bar = "", homeCity = null } = {}) {
  const atlasSite = resolveAtlasSite({ site, homeCity, place, look, bar });
  const L = enrichLayout(layout0, { place, look, bar, atlasSite });
  const gaps = [...(L.gaps || []).map((g) => (typeof g === "string" ? g : g.what))];
  const zones = placeZones2D(L.zones || [], L.doors || []);
  const prefabs = [];
  const wallsByZone = new Map();
  const marks = new Map();
  const openings = [];
  const pal = atlasSite.palette;

  const registerWall = (zid, side, spec) => {
    if (!wallsByZone.has(zid)) wallsByZone.set(zid, {});
    wallsByZone.get(zid)[side] = spec;
  };

  // 1) Detect shared touching edges across the 2D zone graph so each partition emits once (zero Z-fighting)
  const sharedPairs = [];
  const zList = [...zones.values()];
  for (let i = 0; i < zList.length; i++) {
    for (let j = i + 1; j < zList.length; j++) {
      const A = zList[i], B = zList[j];
      if (A.outdoor && B.outdoor) continue;
      if (Math.abs(A.x1 - B.x0) < EDGE_EPS && Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0) > 0.6) {
        sharedPairs.push({ A, B, sideA: "right", sideB: "left", axis: "z", coord: A.x1, span0: Math.max(A.z0, B.z0), span1: Math.min(A.z1, B.z1) });
      } else if (Math.abs(B.x1 - A.x0) < EDGE_EPS && Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0) > 0.6) {
        sharedPairs.push({ A: B, B: A, sideA: "right", sideB: "left", axis: "z", coord: B.x1, span0: Math.max(A.z0, B.z0), span1: Math.min(A.z1, B.z1) });
      } else if (Math.abs(A.z1 - B.z0) < EDGE_EPS && Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) > 0.6) {
        sharedPairs.push({ A, B, sideA: "front", sideB: "back", axis: "x", coord: A.z1, span0: Math.max(A.x0, B.x0), span1: Math.min(A.x1, B.x1) });
      } else if (Math.abs(B.z1 - A.z0) < EDGE_EPS && Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) > 0.6) {
        sharedPairs.push({ A: B, B: A, sideA: "front", sideB: "back", axis: "x", coord: B.z1, span0: Math.max(A.x0, B.x0), span1: Math.min(A.x1, B.x1) });
      }
    }
  }

  const hasSharedWall = (zid, side) => sharedPairs.some((p) => (p.A.id === zid && p.sideA === side) || (p.B.id === zid && p.sideB === side));

  for (const p of sharedPairs) {
    const mid = (p.span0 + p.span1) * 0.5;
    const len = p.span1 - p.span0;
    const spec = p.axis === "z"
      ? { id: `part_${p.A.id}_${p.B.id}`, type: "wall_box", pos: [r3(p.coord), r3(WALL_H * 0.5 + 0.015), r3(mid)], size: [WALL_T, WALL_H, r3(len)], tex: "plaster" }
      : { id: `part_${p.A.id}_${p.B.id}`, type: "wall_box", pos: [r3(mid), r3(WALL_H * 0.5 + 0.015), r3(p.coord)], size: [r3(len), WALL_H, WALL_T], tex: "plaster" };
    prefabs.push(spec);
    registerWall(p.A.id, p.sideA, spec);
    registerWall(p.B.id, p.sideB, spec);
  }

  const indoorZones = zList.filter((z) => !z.outdoor);
  for (const Z of indoorZones) {
    const fTex = Z.tex || (Z.kind === "office" || Z.kind === "classroom" || Z.kind === "residential" ? "woodFloor" : Z.kind === "corridor" || Z.kind === "ward" ? "linoleum" : "concreteFloor");
    prefabs.push({ id: `floor_${Z.id}`, type: "floor_plane", pos: [Z.cx, 0, Z.cz], size: [Z.w, Z.d], tex: fTex });
    prefabs.push({ id: `ceil_${Z.id}`, type: "ceiling_plane", pos: [Z.cx, r3(WALL_H + 0.03), Z.cz], size: [Z.w, Z.d], tex: "plaster" });

    const lx = Z.w >= 11 ? [Z.cx - Z.w * 0.25, Z.cx + Z.w * 0.25] : [Z.cx];
    for (let k = 0; k < lx.length; k++) {
      prefabs.push({
        id: `lamp_${Z.id}_${k}`,
        type: Z.kind === "corridor" ? "corridor_lamp" : "fluorescent_strip",
        pos: [r3(lx[k]), r3(WALL_H - 0.02), Z.cz],
      });
    }

    const wallSpecs = [
      ["back", Z.cx, Z.z0 - WALL_T * 0.5, Z.w, WALL_T],
      ["front", Z.cx, Z.z1 + WALL_T * 0.5, Z.w, WALL_T],
      ["left", Z.x0 - WALL_T * 0.5, Z.cz, WALL_T, Z.d],
      ["right", Z.x1 + WALL_T * 0.5, Z.cz, WALL_T, Z.d],
    ];
    for (const [side, wx, wz, sw, sd] of wallSpecs) {
      if (hasSharedWall(Z.id, side)) continue;
      if (Z.openSide === side) continue;
      const spec = {
        id: `wall_${Z.id}_${side}`,
        type: "wall_box",
        pos: [r3(wx), r3(WALL_H * 0.5 + 0.015), r3(wz)],
        size: [r3(sw), WALL_H, r3(sd)],
        tex: Z.kind === "cells" || Z.kind === "garage" ? "concreteWall" : "plaster",
        color: side === "back" ? pal.wallA : undefined,
      };
      prefabs.push(spec);
      registerWall(Z.id, side, spec);
    }
  }

  if (zList.some((z) => z.outdoor) || L.outdoor) {
    buildOutdoorSet({ prefabs, marks, category: L.category, zones, atlasSite, seed });
  }

  // 2) Place doors across shared walls AND any exterior wall (back/front/left/right)
  for (const d of L.doors || []) {
    const [a, b] = d.between || [d.zone, "outside"];
    const za = zones.get(a);
    const zb = zones.get(b);
    let pos = null;
    let wallSide = d.wall || "back";
    let hostZone = za || zb || zList[0];
    let targetWall = null;

    const pair = za && zb && sharedPairs.find((p) => (p.A.id === a && p.B.id === b) || (p.A.id === b && p.B.id === a));
    if (pair) {
      hostZone = pair.A;
      wallSide = pair.sideA;
      const mid = (pair.span0 + pair.span1) * 0.5;
      pos = pair.axis === "z" ? [pair.coord, hostZone.y0, mid] : [mid, hostZone.y0, pair.coord];
      targetWall = wallsByZone.get(hostZone.id)?.[wallSide];
    } else if (hostZone) {
      const mDoor = (L.marks || []).find((m) => m.id === d.id);
      wallSide = mDoor?.side || d.wall || "back";
      targetWall = wallsByZone.get(hostZone.id)?.[wallSide];
      const halfT = WALL_T * 0.5;
      if (wallSide === "back") pos = [hostZone.cx, hostZone.y0, hostZone.z0 - (hostZone.outdoor ? 0 : halfT)];
      else if (wallSide === "front") pos = [hostZone.cx, hostZone.y0, hostZone.z1 + halfT];
      else if (wallSide === "left") pos = [hostZone.x0 - halfT, hostZone.y0, hostZone.cz];
      else pos = [hostZone.x1 + halfT, hostZone.y0, hostZone.cz];
    }

    if (!pos || !hostZone) continue;

    const cutW = d.kind === "double" || d.kind === "roller" ? 2.42 : 1.18;
    const cutH = d.kind === "double" || d.kind === "roller" ? 2.52 : 2.30;
    addWallOpening(targetWall, pos, cutW, cutH);

    const doorPrefab = makeDoorPrefab(d.id, d, hostZone, wallSide, pos, true);
    if (doorPrefab) prefabs.push(doorPrefab);

    if (Array.isArray(fortify) && fortify.some((f) => f === d.id || f?.mark === d.id || f?.at === d.id)) {
      const alongZ = wallSide === "left" || wallSide === "right";
      prefabs.push({
        id: `fortify_${d.id}`,
        type: "wall_box",
        cut: "keep",
        pos: [r3(pos[0] + (wallSide === "left" ? 0.22 : wallSide === "right" ? -0.22 : 0)), 1.05, r3(pos[2] + (wallSide === "back" ? 0.22 : wallSide === "front" ? -0.22 : 0))],
        size: alongZ ? [0.14, 0.26, r3(cutW + 0.1)] : [r3(cutW + 0.1), 0.26, 0.14],
        color: pal.trunk,
      });
    }

    const inOff = wallSide === "back" ? [0, 0.9] : wallSide === "front" ? [0, -0.9] : wallSide === "left" ? [0.9, 0] : [-0.9, 0];
    openings.push({ id: d.id, kind: d.kind, zone: hostZone.id, wall: wallSide, pos: pos.map(r3), width: cutW, state: d.state || "closed" });
    marks.set(d.id, {
      id: d.id,
      kind: d.kind === "double" ? "double_door" : d.kind === "roller" ? "shutter" : "door",
      zone: hostZone.id,
      wall: wallSide,
      x: r3(pos[0]),
      y: r3(pos[1]),
      z: r3(pos[2]),
      stand: [r3(pos[0] + inOff[0]), r3(pos[2] + inOff[1])],
      facing: WALL_ROTY[wallSide] ?? 0,
    });
  }

  // 3) Place marks + furniture + stairs + ladders + water prefabs
  const pointCursorByZone = new Map();
  for (const m of L.marks || []) {
    if (marks.has(m.id)) continue;
    const Z = zones.get(m.zone) || zList[0];
    if (!Z) continue;
    let mx, mz;
    if (Array.isArray(m.pos) && m.pos.length >= 2) {
      mx = m.pos[0];
      mz = m.pos[m.pos.length >= 3 ? 2 : 1];
    } else if (Array.isArray(m.at) && m.at.length >= 2) {
      mx = Z.cx + m.at[0];
      mz = Z.cz + m.at[1];
    } else {
      const idx = pointCursorByZone.get(Z.id) || 0;
      pointCursorByZone.set(Z.id, idx + 1);
      const col = (idx % 3) - 1;
      const row = Math.floor(idx / 3);
      mx = Z.cx + col * Math.min(2.2, Z.w * 0.24);
      mz = m.kind === "cell" || m.kind === "screen_wall" || m.kind === "lockers"
        ? Z.z0 + 1.05
        : Z.cz + (row - 0.5) * Math.min(1.6, Z.d * 0.22);
    }

    const facing = m.facing ?? (mz < Z.cz ? 0 : Math.PI);
    if (m.kind === "stair") {
      const dirX = Math.sin(facing);
      const dirZ = Math.cos(facing);
      prefabs.push({
        id: `${m.id}_stairs`,
        type: "stairs",
        from: [r3(mx), 0, r3(mz)],
        dir: [r3(dirX), r3(dirZ)],
        steps: 10,
        run: 2.8,
        rise: 2.0,
        width: 1.35,
        style: Z.outdoor || L.outdoor ? "steel" : "concrete",
      });
    } else if (m.kind === "ladder") {
      prefabs.push({
        id: `${m.id}_ladder`,
        type: "ladder",
        at: [r3(mx), 0, r3(mz)],
        base: L.category === "dock_water" ? -1.1 : 0,
        top: L.category === "dock_water" ? 0.05 : 3.2,
        gap: 0.30,
        rotY: r3(facing),
      });
    } else if (m.kind === "rope") {
      prefabs.push({
        id: `${m.id}_rope`,
        type: "rope",
        at: [r3(mx), 0, r3(mz)],
        base: 0,
        top: m.top ?? 3.6,
      });
    } else if (m.kind === "ramp") {
      const dirX = Math.sin(facing), dirZ = Math.cos(facing);
      prefabs.push({
        id: `${m.id}_ramp`,
        type: "ramp",
        from: [r3(mx), 0, r3(mz)],
        dir: [r3(dirX), r3(dirZ)],
        run: m.run ?? 4.0,
        rise: m.rise ?? 1.2,
        width: m.width ?? 1.6,
      });
    } else if (m.kind === "water") {
      prefabs.push({
        id: m.id,
        type: "water",
        pos: [r3(mx), 0, r3(mz)],
        size: m.size || [Math.min(Z.w * 0.9, 10), Math.min(Z.d * 0.45, 5)],
        level: m.level ?? -0.22,
        depth: m.depth ?? 1.25,
        color: pal.water,
        rim: L.category !== "dock_water",
      });
    } else if (m.kind === "desk" || m.kind === "cover") {
      prefabs.push({ id: `${m.id}_desk`, type: "booking_desk", pos: [r3(mx), 0, r3(mz)] });
    } else if (m.kind === "bench") {
      prefabs.push({ id: `${m.id}_bench`, type: "holding_bench", pos: [r3(mx), 0, r3(mz)] });
    } else if (m.kind === "chair") {
      prefabs.push({ id: `${m.id}_chair`, type: "chair", pos: [r3(mx), 0, r3(mz)], yaw: r3(facing) });
    } else if (m.kind === "cell") {
      prefabs.push({ id: `${m.id}_cell`, type: "cell_door", pos: [r3(mx), 0, r3(Z.z0 + 0.1)], dir: 1, hinged: true });
    } else if (m.kind === "screen_wall") {
      prefabs.push({ id: `${m.id}_screens`, type: "screen_wall", pos: [r3(mx), 1.55, r3(Z.z0 + 0.14)], width: Math.min(4.4, Z.w * 0.55), height: 1.75 });
    } else if (m.kind === "lockers") {
      prefabs.push({ id: `${m.id}_locker`, type: "wall_box", cut: "keep", pos: [r3(mx), 0.96, r3(Z.z0 + 0.36)], size: [1.8, 1.9, 0.54], color: 0x4c5860 });
    } else if (m.kind === "window") {
      const backW = wallsByZone.get(Z.id)?.back;
      addWallOpening(backW, [mx, 0, Z.z0], 1.6, 1.25);
      if (backW?.openings?.length) backW.openings[backW.openings.length - 1].y = 1.0;
    }

    const standOff = m.kind === "stair" || m.kind === "ladder" ? -0.8 : m.kind === "desk" || m.kind === "cover" ? 0.95 : 0;
    marks.set(m.id, {
      id: m.id,
      kind: m.kind,
      zone: Z.id,
      x: r3(mx),
      y: 0,
      z: r3(mz),
      stand: [r3(mx), r3(mz + standOff)],
      facing,
    });
  }

  for (const Z of zList) {
    if (!marks.has(Z.id)) {
      marks.set(Z.id, { id: Z.id, kind: "zone", zone: Z.id, x: Z.cx, y: Z.y0, z: Z.cz, stand: [Z.cx, Z.cz], facing: Math.PI });
    }
  }

  if (!L.outdoor && indoorZones.length) {
    const firstZ = indoorZones[0];
    if (!prefabs.some((p) => p.type === "wall_clock")) {
      prefabs.push({ id: "set_clock", type: "wall_clock", pos: [r3(firstZ.cx - firstZ.w * 0.3), 2.45, r3(firstZ.z0 + 0.06)] });
    }
    if (!prefabs.some((p) => p.type === "fire_alarm")) {
      prefabs.push({ id: "set_alarm", type: "fire_alarm", pos: [r3(firstZ.x0 + 0.65), 1.5, r3(firstZ.z0 + 0.08)] });
    }
    if (!prefabs.some((p) => p.type === "trash_bin")) {
      prefabs.push({ id: "set_bin", type: "trash_bin", pos: [r3(firstZ.x1 - 0.55), 0, r3(firstZ.z0 + 0.55)] });
    }
  }

  const allX0 = Math.min(...zList.map((z) => z.x0));
  const allX1 = Math.max(...zList.map((z) => z.x1));
  const allZ0 = Math.min(...zList.map((z) => z.z0));
  const allZ1 = Math.max(...zList.map((z) => z.z1));

  const world = {
    name,
    category: L.category,
    outdoor: !!L.outdoor,
    levels: [{ id: 0, y: [-0.2, WALL_H + 0.6] }],
    rooms: Object.fromEntries(zList.map((z) => [
      z.id,
      { level: 0, box: [[z.x0, z.y0, z.z0], [z.x1, z.y0 + z.h, z.z1]] },
    ])),
    lighting: hourLighting(hour, !!L.outdoor, L.category),
    prefabs,
  };

  if (atlasSite.cityLayout && L.outdoor && L.category !== "roof") {
    world.city = {
      layout: atlasSite.cityLayout.layout,
      origin: atlasSite.cityLayout.origin,
      clear: Math.round(Math.max(allX1 - allX0, allZ1 - allZ0) * 0.7 + 10),
    };
  }

  return {
    world,
    zones,
    marks,
    openings,
    gaps,
    atlas: atlasSite,
    bounds: {
      x0: r3(allX0),
      x1: r3(allX1),
      z0: r3(allZ0),
      z1: r3(allZ1),
      minX: r3(allX0),
      maxX: r3(allX1),
      minZ: r3(allZ0),
      maxZ: r3(allZ1),
    },
  };
}
