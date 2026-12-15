import { fitSite } from "../venue/site-stage.mjs";
import { installProgramComponents } from "../venue/components.mjs";
import { fitStorey } from "../venue/storey-geometry.mjs";
import { resolveAtlasSite, enrichLayout } from "./templates.mjs";
import { resolveDisaster } from "../../../channel/h3/engine/city-disaster.js";
import { createSetPlacer, getItemCatalog, getItemSize, populateBuildingPrefabs, resolveFixtureRef, rotBox2D } from "./building-prefabs.mjs";

const r3 = (x) => Math.round(x * 1000) / 1000;
const DEFAULT_HEIGHT = 3.2;
const WALL_T = 0.22;
const EDGE_EPS = 0.06;

const WALL_ROTY = {
  back: 0,
  front: Math.PI,
  left: Math.PI * 0.5,
  right: -Math.PI * 0.5,
};

const OPPOSITE_SIDE = { back: "front", front: "back", left: "right", right: "left" };
const WALL_OUT_DEG = {
  back: 180,
  front: 0,
  left: 270,
  right: 90,
};

const normRad = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const DEFAULT_INDOOR_TEXTURES = {
  concreteFloor: { file: "common/floor_concrete.jpg", repeatX: 4, repeatY: 3 },
  woodFloor: { file: "common/wood_panel.jpg", repeatX: 4, repeatY: 3 },
  linoleum: { file: "common/floor_concrete.jpg", repeatX: 5, repeatY: 3 },
  plaster: { file: "common/wall_custody.jpg", repeatX: 2, repeatY: 1 },
  concreteWall: { file: "common/wall_corridor.jpg", repeatX: 2, repeatY: 1 },
  brickWall: { file: "common/brick_wall.jpg", repeatX: 2, repeatY: 1 },
  woodPanel: { file: "common/wood_panel.jpg", repeatX: 1, repeatY: 1 },
  steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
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

function inferSkyWeather(bar = "", sceneText = "", day = 0) {
  const txt = `${bar} ${sceneText}`.toLowerCase();
  if (/\b(storm|thunder|lightning|downpour|gale)\b/.test(txt)) return "storm";
  if (/\b(rain|raining|drizzle|wet pavement|puddles?)\b/.test(txt)) return "rain";
  if (/\b(blizzard|whiteout)\b/.test(txt)) return "blizzard";
  if (/\b(snow|snowing|sleet|frost)\b/.test(txt)) return "snow";
  if (/\b(fog|foggy|mist)\b/.test(txt)) return "fog";
  if (/\b(haze|smog|thick smoke)\b/.test(txt)) return "haze";
  if (/\b(overcast|grey sky|gray sky)\b/.test(txt)) return "overcast";
  if (/\b(clear sky|sunny|bright sun|stars)\b/.test(txt)) return "clear";
  return day > 0 ? "cloudy" : "clear";
}

function buildIndoorLights(hour, zList, blackout) {
  const h = ((hour % 24) + 24) % 24;
  const isNight = h >= 20 || h < 5;
  const x0 = Math.min(...zList.map((z) => z.x0)) - 2;
  const x1 = Math.max(...zList.map((z) => z.x1)) + 2;
  const z0 = Math.min(...zList.map((z) => z.z0)) - 2;
  const z1 = Math.max(...zList.map((z) => z.z1)) + 2;
  const cx = r3((x0 + x1) * 0.5);
  const cz = r3((z0 + z1) * 0.5);
  const halfX = Math.max(8, Math.ceil((x1 - x0) * 0.6));
  const halfZ = Math.max(8, Math.ceil((z1 - z0) * 0.6));

  const lights = [
    {
      type: "hemisphere",
      sky: blackout ? "#7a90a8" : isNight ? "#b8d6d4" : "#d8eeec",
      ground: blackout ? "#202730" : "#49585c",
      intensity: blackout ? 0.56 : isNight ? 0.92 : 1.1,
    },
    {
      id: "keyDir",
      type: "directional",
      color: blackout ? "#9fb6d1" : "#f4faf8",
      intensity: blackout ? 0.48 : isNight ? 0.95 : 1.15,
      pos: [r3(cx - 3.5), 7.5, r3(cz + 4.5)],
      target: [cx, 0, cz],
      castShadow: true,
      shadowSize: 2048,
      bounds: [-halfX, halfX, halfZ, -halfZ],
      far: 28,
    },
  ];
  if (!blackout) {
    for (const Z of zList) {
      lights.push({
        type: "point",
        color: Z.kind === "corridor" ? "#b6f2eb" : "#e2f5f2",
        intensity: isNight ? 1.35 : 1.15,
        distance: Math.max(12, Math.round(Math.max(Z.w, Z.d) * 1.4)),
        decay: 1.5,
        pos: [Z.cx, r3((Z.plan ? Z.h : DEFAULT_HEIGHT) - 0.15), Z.cz],
      });
    }
  }
  return lights;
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
      h: z.h || DEFAULT_HEIGHT,
      cx: r3(cx),
      cz: r3(cz),
      y0: z.y0 || 0,
      ...(z.plan ? { plan: true } : {}),
      ...(z.furnish === false ? { furnish: false } : {}),
      ...(z.corridorSide ? { corridorSide: z.corridorSide } : {}),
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

function addWallOpening(wallSpec, worldPos, width = 1.2, height = 2.32, y = 0) {
  if (!wallSpec) return;
  const alongX = wallSpec.size[0] >= wallSpec.size[2];
  const offset = alongX ? worldPos[0] - wallSpec.pos[0] : wallSpec.pos[2] - worldPos[2];
  wallSpec.openings ||= [];
  if (wallSpec.openings.some((o) => Math.abs(o.x - offset) < Math.min(o.w, width) * 0.5)) return;
  wallSpec.openings.push({ x: r3(offset), y: r3(y), w: r3(width), h: r3(height) });
}

function makeDoorPrefab(id, d, zoneBox, wallSide, pos, openInterior = true) {
  const rotY = WALL_ROTY[wallSide] ?? 0;
  const state = d.state || "closed";
  const doorMat = d.real || d.kind;
  const isGlassFull = doorMat === "glass" || d.glass === "full";
  const glass = isGlassFull ? "full" : (d.glass ?? (d.kind === "double" || d.kind === "hinged" || doorMat === "wood"));
  const tex = d.tex || (doorMat === "wood" ? "woodPanel" : "steelDoor");

  if (d.kind === "double") {
    return {
      id,
      type: "gym_double_doors",
      pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
      rotY: r3(rotY),
      width: d.width ?? 2.4,
      state,
      openInterior,
      hideSilhouettes: d.between ? d.between.every((z) => z !== "outside") : true,
      alarm: state === "locked" && d.between?.includes("outside"),
    };
  }
  if (d.kind === "roller") {
    const alongZ = wallSide === "left" || wallSide === "right";
    const height = d.height ?? 2.7;
    return {
      id,
      type: "roller_shutter",
      pos: [r3(pos[0]), r3(pos[1] + height/2), r3(pos[2])],
      size: alongZ ? [0.22, height, d.width ?? 2.4] : [d.width ?? 2.4, height, 0.22],
      open: state === "open" ? 1 : state === "ajar" ? 0.45 : 0,
    };
  }
  if (d.kind === "bars") {
    return {
      id,
      type: "cell_door",
      pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])],
      wall: wallSide,
      rotY: r3(rotY),
      dir: wallSide === "front" ? -1 : 1,
      hinged: true,
      state,
      openInterior,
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
    tex,
    glass,
    ...(isGlassFull || openInterior ? { clearGlass: true } : {}),
    state,
    hinge: d.hinge || "left",
    swing: d.swing || "in",
    openInterior,
    ...(!openInterior ? { interiorBacking: true } : {}),
  };
}

/**
 * Emit rich outdoor environment prefabs (streets, sidewalks, buildings, rooftops, parks, docks/water).
 */
const VEHICLE_MODELS = /^(car|pickup|van|motorbike|bus|truck|emergency|military|work_machine|small_boat|big_boat|cruise_ship|train|helicopter)$/;

function buildOutdoorSet({ prefabs, marks, category, zones, atlasSite, seed = 1, day = 0, blackout = false, placer = null, roadSpan = null }) {
  const pal = atlasSite.palette;
  const rand = seededRand(seed + 137);
  const allZ = [...zones.values()];
  const minX = Math.min(...allZ.map((z) => z.x0), roadSpan?.minX ?? Infinity);
  const maxX = Math.max(...allZ.map((z) => z.x1), roadSpan?.maxX ?? -Infinity);
  const minZ = Math.min(...allZ.map((z) => z.z0), roadSpan?.minZ ?? Infinity);
  const maxZ = Math.max(...allZ.map((z) => z.z1), roadSpan?.maxZ ?? -Infinity);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const W = Math.max(14, maxX - minX);
  const D = Math.max(12, maxZ - minZ);
  const cat = getItemCatalog();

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
    if (placer && cat.hasModel("utility_panel")) {
      placer.emitKit({ id: "roof_generator", item: "utility_panel", variant: "generator", pos: [hx - 3.0, 0, hz - 0.2], rotY: 0 });
    } else {
      addStaticBox("roof_hvac_2", [hx - 3.0, 0.48, hz - 0.2], [1.5, 0.92, 1.2], pal.wallC);
    }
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
    if (placer && cat.hasModel("crate")) {
      placer.emitKit({ id: "dock_crate_1", item: "crate", variant: "wood", pos: [minX + 2.2, 0, quayZ0 + 2.2], rotY: 0.2 });
    }
    if (!waterMark) {
      prefabs.push({ id: "canal_basin", type: "water", pos: [r3(cx), 0, r3(wz)], size: [r3(wW), r3(wLen)], level: -0.22, depth: 1.35, color: pal.water, rim: false });
    }
    return;
  }

  const roadW = Math.min(8.6, Math.max(5.6, (atlasSite.nearestRoad?.widthM || 8.0) * 0.72));
  const alongZ = roadSpan?.axis === "z";
  const roadZ = cz + (alongZ ? 0 : D * 0.08);
  const roadX = cx;
  const swDepth = Math.max(2.6, alongZ ? (roadX - roadW * 0.5 - minX) : (roadZ - roadW * 0.5 - minZ));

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
    prefabs.push({ id: "park_bench_1", type: "holding_bench", pos: [r3(cx - 1.5), 0, r3(roadZ - 1.5)] });
    return;
  }

  const roadColor = category === "yard" ? pal.concrete : pal.asphalt;
  prefabs.push({ id: "street_asphalt", type: "floor_plane", pos: [r3(cx), 0, r3(cz)], size: [r3(W + 8), r3(D + 4)], color: roadColor });

  if (category === "street") {
    // Keep each 1.65 m crown clear of the 14 cm lamp poles, including on narrow pavements.
    const besideLamp = (x, z) => prefabs.some(p => p.id?.startsWith("lamp_pole_")
      && Math.abs(p.pos[0] - x) < 0.9 && Math.abs(p.pos[2] - z) < 0.9);
    if (alongZ) {
      const swWc = roadX - roadW * 0.5 - swDepth * 0.5;
      addStaticBox("sidewalk_west", [swWc, 0.08, cz], [swDepth, 0.13, D + 8], pal.sidewalk);
      const swEastWc = roadX + roadW * 0.5 + 1.4;
      addStaticBox("sidewalk_east", [swEastWc, 0.08, cz], [2.8, 0.13, D + 8], pal.sidewalk);
      for (let lz = minZ - 2; lz <= maxZ + 2; lz += 3.6) {
        addStaticBox(`lane_dash_${Math.round(lz)}`, [roadX, 0.024, lz], [0.14, 0.016, 1.6], 0xe6e0cf);
      }
      const facadeX = swWc - swDepth * 0.5 - 1.5;
      let fz = minZ - 3.5;
      let bIdx = 0;
      const wallPalette = [pal.wallA, pal.wallB, pal.wallC];
      while (fz < maxZ + 3.5) {
        const bd = 5.4 + Math.floor(rand() * 2) * 1.6;
        const bh = 5.8 + (bIdx % 3) * 1.6;
        const bColor = wallPalette[bIdx % wallPalette.length];
        const bz = fz + bd * 0.5;
        addStaticBox(`facade_blk_${bIdx}`, [facadeX, bh * 0.5 + 0.02, bz], [2.6, bh, bd - 0.14], bColor);
        addStaticBox(`facade_awning_${bIdx}`, [facadeX + 1.70, 2.85, bz], [0.72, 0.22, bd - 0.6], bIdx % 2 ? pal.awning : pal.accent);
        addStaticBox(`facade_win_${bIdx}`, [facadeX + 1.35, 1.45, bz], [0.06, 1.75, bd * 0.65], blackout ? 0x1b2126 : pal.glass);
        fz += bd;
        bIdx++;
      }
      for (let sz = minZ - 1; sz <= maxZ + 1; sz += 9.0) {
        const lx = swWc + swDepth * 0.5 - 0.35;
        addStaticBox(`lamp_pole_${Math.round(sz)}`, [lx, 2.06, sz], [0.14, 4.08, 0.14], pal.trim);
        addStaticBox(`lamp_arm_${Math.round(sz)}`, [lx + 0.45, 4.16, sz], [0.92, 0.08, 0.10], pal.trim);
        if (!blackout) prefabs.push({ id: `lamp_glow_${Math.round(sz)}`, type: "glow_orb", pos: [r3(lx + 0.85), 4.02, r3(sz)], color: 0xffe4a0 });
      }
      for (let tz = minZ + 2, tIdx = 0; tz <= maxZ - 2; tz += 12.0, tIdx++) {
        const tx = swWc + (besideLamp(swWc + 0.2, tz) ? -0.1 : 0.2);
        addStaticBox(`st_trunk_${tIdx}`, [tx, 1.15, tz], [0.22, 2.0, 0.22], pal.trunk);
        addStaticBox(`st_leaf_${tIdx}`, [tx, 2.90, tz], [1.65, 1.45, 1.65], tIdx % 2 ? pal.leafA : pal.leafB);
      }
      return;
    }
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
      addStaticBox(`facade_win_${bIdx}`, [bx, 1.45, facadeZ + 1.35], [bw * 0.65, 1.75, 0.06], blackout ? 0x1b2126 : pal.glass);
      fx += bw;
      bIdx++;
    }

    for (let sx = minX - 1; sx <= maxX + 1; sx += 7.0) {
      const lx = sx, lz = swZc + swDepth * 0.5 - 0.35;
      addStaticBox(`lamp_pole_${Math.round(lx)}`, [lx, 2.06, lz], [0.14, 4.08, 0.14], pal.trim);
      addStaticBox(`lamp_arm_${Math.round(lx)}`, [lx, 4.16, lz + 0.45], [0.10, 0.08, 0.92], pal.trim);
      if (!blackout) prefabs.push({ id: `lamp_glow_${Math.round(lx)}`, type: "glow_orb", pos: [r3(lx), 4.02, r3(lz + 0.85)], color: 0xffe4a0 });
    }

    for (let tx = minX + 1.5, tIdx = 0; tx <= maxX - 1.5; tx += 9.5, tIdx++) {
      const tz = swZc + (besideLamp(tx, swZc + 0.2) ? -0.1 : 0.2);
      addStaticBox(`st_trunk_${tIdx}`, [tx, 1.15, tz], [0.22, 2.0, 0.22], pal.trunk);
      addStaticBox(`st_leaf_${tIdx}`, [tx, 2.90, tz], [1.65, 1.45, 1.65], tIdx % 2 ? pal.leafA : pal.leafB);
    }
    if (placer && cat.hasModel("barrier")) {
      placer.emitKit({ id: "street_barrier_1", item: "barrier", variant: "jersey", pos: [cx - 3.6, 0, roadZ - roadW * 0.45], rotY: 0 });
    }
    if (day <= 0 && !roadSpan?.skipParked) {
      if (placer && cat.hasModel("car")) {
        placer.emitKit({ id: "parked_sedan", item: "car", variant: "sedan", pos: [cx + 4.4, 0, roadZ - roadW * 0.3], rotY: Math.PI * 0.5 });
      } else {
        addStaticBox("parked_sedan_body", [cx + 4.4, 0.48, roadZ - roadW * 0.3], [3.9, 0.68, 1.65], pal.cars[seed % pal.cars.length]);
        addStaticBox("parked_sedan_cabin", [cx + 4.2, 1.08, roadZ - roadW * 0.3], [2.05, 0.48, 1.46], pal.glass);
      }
    }
  } else {
    const yH = 2.2;
    addStaticBox("yard_wall_back", [cx, yH * 0.5 + 0.02, minZ - 0.14], [W, yH, 0.24], pal.wallB, {
      openings: [{ x: 0, y: 0, w: 3.4, h: 2.1 }],
    });
    addStaticBox("yard_wall_left", [minX - 0.14, yH * 0.5 + 0.02, cz], [0.24, yH, D], pal.wallB);
    addStaticBox("yard_wall_right", [maxX + 0.14, yH * 0.5 + 0.02, cz], [0.24, yH, D], pal.wallB);
    addStaticBox("yard_dumpster", [minX + 1.8, 0.68, minZ + 1.4], [2.1, 1.3, 1.2], 0x355346);
    if (placer && cat.hasModel("crate")) {
      placer.emitKit({ id: "yard_crate_1", item: "crate", variant: "wood", pos: [cx - 2.6, 0, minZ + 2.2], rotY: 0.15 });
      if (cat.hasModel("barrier")) {
        placer.emitKit({ id: "yard_pallet_1", item: "barrier", variant: "pallet", pos: [cx - 1.2, 0, minZ + 2.0], rotY: 0 });
      }
    } else {
      addStaticBox("yard_crate_1", [cx - 2.6, 0.52, minZ + 2.2], [1.3, 1.0, 1.1], pal.stone);
    }
    if (category === "parking") {
      for (let sx = minX + 2.5; sx <= maxX - 2.5; sx += 3.0) {
        addStaticBox(`bay_line_${Math.round(sx)}`, [sx, 0.024, minZ + 2.6], [0.1, 0.016, 4.4], 0xe6e0cf);
      }
      if (day <= 0) {
        if (placer && cat.hasModel("car")) {
          placer.emitKit({ id: "parked_car", item: "car", variant: "hatchback", pos: [maxX - 3.0, 0, minZ + 2.6], rotY: 0 });
        } else {
          addStaticBox("parked_car_body", [maxX - 3.0, 0.48, minZ + 2.6], [1.7, 0.68, 3.8], pal.cars[(seed + 1) % pal.cars.length]);
          addStaticBox("parked_car_cab", [maxX - 3.0, 1.08, minZ + 2.7], [1.48, 0.48, 2.0], pal.glass);
        }
      }
    }
  }
  return {
    axis: alongZ ? "z" : "x",
    coord: r3(alongZ ? roadX : roadZ),
    width: r3(roadW),
    minX: r3(minX),
    maxX: r3(maxX),
    minZ: r3(minZ),
    maxZ: r3(maxZ),
  };
}

/**
 * Compile an H3 set layout into 3D world geometry, Atlas hooks, interactive doors, and motion marks.
 */
export function buildSet(layout0, { name = "H3 Set", hour = 12, fortify = [], seed = 1, site = null, place = "", look = "", bar = "", homeCity = null, day = 0, worldId = "W01", disasterSeed = 7, blackout = undefined, sceneText = "", hotspots = [], weather = null, cityAnchor = null, roadSpan = null } = {}) {
  const atlasSite = resolveAtlasSite({ site, homeCity, place, look, bar });
  const L = enrichLayout(layout0, { place, look, bar, atlasSite });
  const WALL_H = L.storey ? L.storey.height - 0.15 : DEFAULT_HEIGHT;
  const gaps = [...(L.gaps || []).map((g) => (typeof g === "string" ? g : g.what))];
  const zones = placeZones2D(L.zones || [], L.doors || []);
  const prefabs = [];
  const wallsByZone = new Map();
  const marks = new Map();
  const openings = [];
  const pal = atlasSite.palette;
  const numDay = Math.max(0, Number(day) || 0);
  const hasCity = Boolean(!L.underground && !L.vessel && (atlasSite.cityLayout || (L.campus && cityAnchor?.layout)) && L.category !== "roof" && L.category !== "sewer" && L.category !== "metro_station");
  const disasterSpec = (numDay > 0 || blackout === true || blackout === "partial")
    ? {
        world: worldId || "W01",
        day: numDay,
        ...(numDay > 0 && Number.isInteger(numDay) ? { hour: ((hour % 24) + 24) % 24 } : {}),
        seed: disasterSeed,
        ...(blackout !== undefined ? { blackout } : {}),
        ...(Array.isArray(hotspots) && hotspots.length ? { hotspots } : {}),
      }
    : null;
  const resolvedDisaster = disasterSpec ? resolveDisaster(disasterSpec) : null;
  const isBlackout = resolvedDisaster?.blackout === true;

  const registerWall = (zid, side, spec) => {
    if (!wallsByZone.has(zid)) wallsByZone.set(zid, {});
    wallsByZone.get(zid)[side] = spec;
  };
  // plan rooms: a side shared with some rooms is walled in pieces; a door / window finds the piece it stands in
  const wallPieces = [];
  const wallFor = (zid, side, pos) => {
    const u = side === "back" || side === "front" ? pos[0] : pos[2];
    const piece = wallPieces.find((w) => w.zone === zid && w.side === side && u >= w.a0 - 0.01 && u <= w.a1 + 0.01);
    return piece ? piece.spec : wallsByZone.get(zid)?.[side];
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
    p.spec = spec;
    registerWall(p.A.id, p.sideA, spec);
    registerWall(p.B.id, p.sideB, spec);
  }

  // Track exterior wall sides that hold doors or windows so `openSide` never omits a wall with an opening
  const usedSidesByZone = new Map();
  const markSideUsed = (zid, side) => {
    if (!zid || !side) return;
    if (!usedSidesByZone.has(zid)) usedSidesByZone.set(zid, new Set());
    usedSidesByZone.get(zid).add(side);
  };
  for (const d of L.doors || []) {
    const [a, b] = d.between || (d.a || d.from ? [d.a || d.from, d.b || d.to || "outside"] : [d.zone, "outside"]);
    if (zones.has(a) && zones.has(b)) continue;
    const hz = zones.get(a) || zones.get(b) || zList[0];
    const mDoor = (L.marks || []).find((m) => m.id === d.id);
    if (hz) markSideUsed(hz.id, mDoor?.side || d.wall || "back");
  }
  for (const m of L.marks || []) {
    if (m.kind === "window" || m.kind === "cell") {
      const hz = zones.get(m.zone) || zList[0];
      if (hz && m.wall) markSideUsed(hz.id, m.wall);
    }
  }

  const indoorZones = zList.filter((z) => !z.outdoor);
  const studioFronts = new Set();
  for (const Z of indoorZones) {
    const fTex = Z.tex || (Z.kind === "office" || Z.kind === "classroom" || Z.kind === "residential" ? "woodFloor" : Z.kind === "corridor" || Z.kind === "ward" ? "linoleum" : "concreteFloor");
    prefabs.push({ id: `floor_${Z.id}`, type: "floor_plane", pos: [Z.cx, 0, Z.cz], size: [Z.w, Z.d], tex: fTex });
    prefabs.push({ id: `ceil_${Z.id}`, type: "ceiling_plane", pos: [Z.cx, r3(WALL_H + 0.03), Z.cz], size: [Z.w, Z.d], tex: "plaster" });

    // plan rooms (building-plan.mjs): a lamp every ~5 m along the long side (a 60 m corridor is not lit by two)
    const planLamps = Z.plan ? Math.max(1, Math.round(Math.max(Z.w, Z.d) / 5)) : 0;
    const lampAt = planLamps
      ? Array.from({ length: planLamps }, (_, k) => {
          const u = -0.5 + (k + 0.5) / planLamps;
          return Z.w >= Z.d ? [Z.cx + u * Z.w, Z.cz] : [Z.cx, Z.cz + u * Z.d];
        })
      : (Z.w >= 11 ? [Z.cx - Z.w * 0.25, Z.cx + Z.w * 0.25] : [Z.cx]).map((x) => [x, Z.cz]);
    for (let k = 0; k < lampAt.length; k++) {
      prefabs.push({
        id: `lamp_${Z.id}_${k}`,
        type: Z.kind === "corridor" ? "corridor_lamp" : "fluorescent_strip",
        pos: [r3(lampAt[k][0]), r3(WALL_H - 0.02), r3(lampAt[k][1])],
        ...(Z.plan && Z.d > Z.w && Z.kind !== "corridor" ? { size: [0.34, 1.45] } : {}), // strip along the room's long side
        ...(isBlackout ? { off: true } : {}),
      });
    }

    // plan rooms: every wall centred on the room edge, like the partitions between rooms, so a wall face is in the
    // same place whether this scene shows the room next door or not
    const wOff = Z.plan ? 0 : WALL_T * 0.5;
    const wallSpecs = [
      ["back", Z.cx, Z.z0 - wOff, Z.w, WALL_T],
      ["front", Z.cx, Z.z1 + wOff, Z.w, WALL_T],
      ["left", Z.x0 - wOff, Z.cz, WALL_T, Z.d],
      ["right", Z.x1 + wOff, Z.cz, WALL_T, Z.d],
    ];
    for (const [side, wx, wz, sw, sd] of wallSpecs) {
      if (Z.plan && hasSharedWall(Z.id, side)) {
        // a plan room whose side touches some rooms of this scene: wall only the stretches nobody shares
        const alongX = side === "back" || side === "front";
        const a0 = alongX ? Z.x0 : Z.z0, a1 = alongX ? Z.x1 : Z.z1;
        const cov = sharedPairs
          .filter((p) => (p.A.id === Z.id && p.sideA === side) || (p.B.id === Z.id && p.sideB === side))
          .map((p) => [p.span0, p.span1])
          .sort((x, y) => x[0] - y[0]);
        const free = [];
        let u = a0;
        for (const [c0, c1] of cov) {
          if (c0 - u > 0.05) free.push([u, c0]);
          u = Math.max(u, c1);
        }
        if (a1 - u > 0.05) free.push([u, a1]);
        free.forEach(([f0, f1], k) => {
          const m = (f0 + f1) / 2, len = f1 - f0;
          const spec = {
            id: `wall_${Z.id}_${side}_${k}`,
            type: "wall_box",
            pos: alongX ? [r3(m), r3(WALL_H * 0.5 + 0.015), r3(wz)] : [r3(wx), r3(WALL_H * 0.5 + 0.015), r3(m)],
            size: alongX ? [r3(len), WALL_H, WALL_T] : [WALL_T, WALL_H, r3(len)],
            tex: Z.kind === "cells" || Z.kind === "garage" ? "concreteWall" : "plaster",
          };
          prefabs.push(spec);
          wallPieces.push({ zone: Z.id, side, a0: f0, a1: f1, spec });
        });
        continue;
      }
      if (hasSharedWall(Z.id, side)) continue;
      if (Z.openSide === side && !usedSidesByZone.get(Z.id)?.has(side)) {
        // A default open front is for filming. Never close a scripted opening or a connection to another room.
        if (side === "front" && !Z.plan && !layout0?.zones?.some(z => z.id === Z.id && z.openSide)) studioFronts.add(Z.id);
        continue;
      }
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

  // a building plan: one slab under and over its whole floor (20 mm below the room floors, 50 mm over the ceilings:
  // no coplanar faces), so the rooms this scene leaves out read as dark floor space past a cut wall
  if (!L.storey && L.plan && Array.isArray(L.planBox)) {
    const [bx0, bz0, bx1, bz1] = L.planBox;
    const c = [r3((bx0 + bx1) / 2), r3((bz0 + bz1) / 2)], sz = [r3(bx1 - bx0 + WALL_T), r3(bz1 - bz0 + WALL_T)];
    prefabs.push({ id: "plan_slab_floor", type: "floor_plane", pos: [c[0], -0.02, c[1]], size: sz, color: "#4a5153", cut: "keep" });
    prefabs.push({ id: "plan_slab_ceil", type: "ceiling_plane", pos: [c[0], r3(WALL_H + 0.08), c[1]], size: sz, color: "#3c4446" });
  }

  const placer = createSetPlacer({
    prefabs,
    zones,
    wallsByZone,
    // a plan room's walls are all real walls (shared or not, by which rooms this scene shows): fixtures may stand
    // against any of them — the door clearances keep doorways free — so a room is furnished the same in every scene
    // … except the corridor side: cameras cut through it, a tall cabinet there would fill the foreground
    hasSharedWall: (zid, side) => {
      const z = zones.get(zid);
      if (!z?.plan || z.kind === "corridor") return hasSharedWall(zid, side);
      return side === z.corridorSide;
    },
    seed,
    city: atlasSite.cityId || "BEL",
    isBlackout,
  });

  let outdoorRoad = null;
  if (!L.storey && !hasCity && (zList.some((z) => z.outdoor) || L.outdoor)) {
    outdoorRoad = buildOutdoorSet({ prefabs, marks, category: L.category, zones, atlasSite, seed, day: numDay, blackout: isBlackout, placer, roadSpan });
  }

  // 2) Place doors across shared walls AND any exterior wall (back/front/left/right)
  let streetAnchorDoor = null;
  for (const d of L.doors || []) {
    const [a, b] = d.between || (d.a || d.from ? [d.a || d.from, d.b || d.to || "outside"] : [d.zone, "outside"]);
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
      // `at` (building-plan.mjs): the door's spot along the wall (x on back/front walls, z on left/right ones)
      const along = typeof d.at === "number" && d.at > pair.span0 + 0.6 && d.at < pair.span1 - 0.6 ? d.at : mid;
      pos = pair.axis === "z" ? [pair.coord, hostZone.y0, along] : [along, hostZone.y0, pair.coord];
      targetWall = pair.spec || wallsByZone.get(hostZone.id)?.[wallSide];
    } else if (hostZone) {
      const mDoor = (L.marks || []).find((m) => m.id === d.id);
      wallSide = mDoor?.side || d.wall || "back";
      const halfT = hostZone.plan ? 0 : WALL_T * 0.5;
      const atX = typeof d.at === "number" && (wallSide === "back" || wallSide === "front") ? d.at : hostZone.cx;
      const atZ = typeof d.at === "number" && (wallSide === "left" || wallSide === "right") ? d.at : hostZone.cz;
      if (wallSide === "back") pos = [atX, hostZone.y0, hostZone.z0 - (hostZone.outdoor ? 0 : halfT)];
      else if (wallSide === "front") pos = [atX, hostZone.y0, hostZone.z1 + halfT];
      else if (wallSide === "left") pos = [hostZone.x0 - halfT, hostZone.y0, atZ];
      else pos = [hostZone.x1 + halfT, hostZone.y0, atZ];
      targetWall = wallFor(hostZone.id, wallSide, pos);
    }

    if (!pos || !hostZone) continue;

    const isOutside = !pair && (!d.between || d.between.includes("outside"));
    const doorOpenInterior = pair ? true : (isOutside && hasCity);
    const cutW = d.width != null ? d.width + 0.03 : d.kind === "double" || d.kind === "roller" ? 2.42 : 1.18;
    const cutH = d.height != null ? d.height + 0.06 : d.kind === "double" || d.kind === "roller" ? 2.52 : 2.30;
    addWallOpening(targetWall, pos, cutW, cutH);

    const doorPrefab = makeDoorPrefab(d.id, d, hostZone, wallSide, pos, doorOpenInterior);
    if (doorPrefab && !(hostZone.outdoor && isOutside && d.kind === "passage")) prefabs.push(doorPrefab);
    if (isOutside && (!streetAnchorDoor || (streetAnchorDoor.kind === "roller" && d.kind !== "roller") || /\b(front|main|custody|er|store)\b/i.test(d.id))) {
      streetAnchorDoor = { id: d.id, kind: d.kind, zone: hostZone.id, wall: wallSide, pos: pos.map(r3) };
    }

    const inUnit = wallSide === "back" ? [0, 1] : wallSide === "front" ? [0, -1] : wallSide === "left" ? [1, 0] : [-1, 0];
    // Reserve door swing clearance so auto-furnished fixtures never block doorways
    placer.addClear(pos[0] + inUnit[0] * 1.1, pos[2] + inUnit[1] * 1.1, wallSide === "left" || wallSide === "right" ? 2.2 : cutW + 0.8, wallSide === "left" || wallSide === "right" ? cutW + 0.8 : 2.2);
    if (pair) {
      placer.addClear(pos[0] - inUnit[0] * 1.1, pos[2] - inUnit[1] * 1.1, wallSide === "left" || wallSide === "right" ? 2.2 : cutW + 0.8, wallSide === "left" || wallSide === "right" ? cutW + 0.8 : 2.2);
    }

    const matchingFort = Array.isArray(fortify)
      ? fortify.filter((f) => f === d.id || f?.mark === d.id || f?.at === d.id)
      : [];
    if (matchingFort.length) {
      const alongZ = wallSide === "left" || wallSide === "right";
      const doorYaw = WALL_ROTY[wallSide] ?? 0;
      let emittedKitFort = false;
      for (let fi = 0; fi < matchingFort.length; fi++) {
        const f = matchingFort[fi];
        const fRef = typeof f === "object" ? resolveFixtureRef(f.itemSpec || f.item, f.what) : null;
        if (fRef && fRef.id === "cutters_lock" && fRef.variant === "chain") {
          placer.emitKit({
            id: `fortify_${d.id}_chain_${fi}`,
            item: "cutters_lock",
            variant: "chain",
            state: "new",
            pos: [pos[0] + inUnit[0] * 0.14, 1.04, pos[2] + inUnit[1] * 0.14],
            rotY: doorYaw,
            collider: false,
          });
          emittedKitFort = true;
        } else if (fRef && /^(locker_safe|barrier|furniture|crate)$/.test(fRef.id)) {
          const [fw] = getItemSize(fRef.id, fRef.variant);
          const count = cutW > 1.8 && fw < 1.0 ? 2 : 1;
          for (let ci = 0; ci < count; ci++) {
            const tang = count === 2 ? (ci - 0.5) * (fw + 0.06) : 0;
            const fx = pos[0] + inUnit[0] * 0.52 + (alongZ ? 0 : tang);
            const fz = pos[2] + inUnit[1] * 0.52 + (alongZ ? tang : 0);
            placer.emitKit({
              id: `fortify_${d.id}_${fi}_${ci}`,
              item: fRef.id,
              variant: fRef.variant,
              state: fRef.id === "locker_safe" ? "closed" : "worn",
              pos: [fx, 0, fz],
              rotY: doorYaw,
              collider: "solid",
            });
          }
          emittedKitFort = true;
        }
      }
      if (!emittedKitFort) {
        prefabs.push({
          id: `fortify_${d.id}`,
          type: "wall_box",
          cut: "keep",
          pos: [r3(pos[0] + inUnit[0] * 0.22), 1.05, r3(pos[2] + inUnit[1] * 0.22)],
          size: alongZ ? [0.14, 0.26, r3(cutW + 0.1)] : [r3(cutW + 0.1), 0.26, 0.14],
          color: pal.trunk,
        });
      }
    }

    const inOff = [inUnit[0] * 0.9, inUnit[1] * 0.9];
    openings.push({ id: d.id, kind: d.kind, zone: hostZone.id, wall: wallSide, pos: pos.map(r3), width: cutW, state: d.state || "closed" });
    const dFace = WALL_ROTY[wallSide] ?? 0;
    marks.set(d.id, {
      id: d.id,
      kind: d.kind === "double" ? "double_door" : d.kind === "roller" ? "shutter" : "door",
      zone: hostZone.id,
      wall: wallSide,
      x: r3(pos[0]),
      y: r3(pos[1]),
      z: r3(pos[2]),
      stand: [r3(pos[0] + inOff[0]), r3(pos[2] + inOff[1])],
      facing: dFace,
      face: dFace,
    });
  }

  // 3) Place marks + catalog fixtures + stairs + ladders + water prefabs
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
      const wallHug = /^(cell|screen_wall|lockers|appliance|utility|furniture)$/.test(m.kind);
      mz = wallHug
        ? Z.z0 + (m.kind === "cell" || m.kind === "screen_wall" ? 1.05 : 0.45)
        : Z.cz + (row - 0.5) * Math.min(1.6, Z.d * 0.22);
    }

    let facing = m.facing ?? (mz < Z.cz ? 0 : Math.PI);
    let stand = [r3(mx), r3(mz)];
    let markFace = facing;
    let markWall = m.wall || null;
    const fixRef = resolveFixtureRef(m.itemSpec || m.item, m.name);

    let markVehicle = null;
    if (fixRef && VEHICLE_MODELS.test(fixRef.id)) {
      const [vw, , vd] = getItemSize(fixRef.id, fixRef.variant);
      if (outdoorRoad && (Z.outdoor || L.outdoor)) {
        if (outdoorRoad.axis === "x") {
          mz = outdoorRoad.coord;
          facing = Math.PI * 0.5;
        } else {
          mx = outdoorRoad.coord;
          facing = 0;
        }
      }
      placer.addClear(mx, mz, vw + 1.2, vd + 1.2, facing);
      stand = [r3(mx - Math.cos(facing) * (vw * 0.5 + 0.7)), r3(mz + Math.sin(facing) * (vw * 0.5 + 0.7))];
      markFace = facing;
      markVehicle = { id: fixRef.id, variant: fixRef.variant || null, ref: m.itemSpec?.ref || null };
    } else if (m.kind === "stair") {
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
      placer.addClear(mx + dirX * 1.4, mz + dirZ * 1.4, 2.2, 3.8);
      stand = [r3(mx - dirX * 0.8), r3(mz - dirZ * 0.8)];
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
      placer.addClear(mx, mz, 1.4, 1.4);
      stand = [r3(mx), r3(mz - 0.8)];
    } else if (m.kind === "rope") {
      prefabs.push({
        id: `${m.id}_rope`,
        type: "rope",
        at: [r3(mx), 0, r3(mz)],
        base: 0,
        top: m.top ?? 3.6,
      });
      placer.addClear(mx, mz, 1.2, 1.2);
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
      placer.addClear(mx + dirX * 2.0, mz + dirZ * 2.0, 2.4, 4.4);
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
    } else if (m.kind === "cell") {
      const cellWall = m.wall || "back";
      markWall = cellWall;
      const cPos = cellWall === "front" ? [mx, 0, Z.z1 - 0.1]
        : cellWall === "left" ? [Z.x0 + 0.1, 0, mz]
        : cellWall === "right" ? [Z.x1 - 0.1, 0, mz]
        : [mx, 0, Z.z0 + 0.1];
      const cId = !prefabs.some((x) => x.id === m.id) ? m.id : `${m.id}_cell`;
      prefabs.push({
        id: cId,
        type: "cell_door",
        pos: cPos.map(r3),
        wall: cellWall,
        rotY: r3(WALL_ROTY[cellWall] ?? 0),
        dir: cellWall === "front" ? -1 : 1,
        hinged: true,
        state: m.state || "closed",
      });
      const inN = cellWall === "front" ? [0, -1] : cellWall === "left" ? [1, 0] : cellWall === "right" ? [-1, 0] : [0, 1];
      placer.addClear(cPos[0] + inN[0] * 0.7, cPos[2] + inN[1] * 0.7, 1.8, 1.8);
      stand = [r3(cPos[0] + inN[0] * 0.95), r3(cPos[2] + inN[1] * 0.95)];
    } else if (m.kind === "screen_wall") {
      const backW = wallsByZone.get(Z.id)?.back;
      prefabs.push({
        id: `${m.id}_screens`,
        type: "screen_wall",
        pos: [r3(mx), 1.55, r3(Z.z0 + 0.14)],
        width: Math.min(4.4, Z.w * 0.55),
        height: 1.75,
        ...(backW ? { on: backW.id } : {}),
      });
      placer.addClear(mx, Z.z0 + 1.05, Math.min(4.6, Z.w * 0.58), 1.8);
      stand = [r3(mx), r3(Z.z0 + 1.45)];
    } else if (m.kind === "window") {
      const winWall = m.wall || (streetAnchorDoor?.zone === Z.id ? streetAnchorDoor.wall : "back");
      markWall = winWall;
      const hostW = (Z.plan ? wallFor(Z.id, winWall, [mx, 0, mz]) : null) || wallsByZone.get(Z.id)?.[winWall] || wallsByZone.get(Z.id)?.back;
      if (hostW) {
        const alongX = hostW.size[0] >= hostW.size[2];
        const winW = m.width ?? 1.8, winH = m.height ?? 1.35;
        let wx = alongX ? mx : hostW.pos[0];
        let wz = alongX ? hostW.pos[2] : mz;
        const halfL = (alongX ? hostW.size[0] : hostW.size[2]) * 0.5 - winW * 0.5 - 0.35;
        const cCoord = alongX ? hostW.pos[0] : hostW.pos[2];
        let off = alongX ? wx - cCoord : cCoord - wz;
        if ((hostW.openings || []).some((o) => Math.abs(o.x - off) < (o.w + winW) * 0.5 + 0.25)) {
          const tries = [off + 2.2, off - 2.2, off + 3.2, off - 3.2].filter((u) => Math.abs(u) <= Math.max(0.2, halfL));
          const free = tries.find((u) => !(hostW.openings || []).some((o) => Math.abs(o.x - u) < (o.w + winW) * 0.5 + 0.2));
          if (free != null) off = free;
        }
        if (alongX) wx = cCoord + Math.max(-halfL, Math.min(halfL, off));
        else wz = cCoord - Math.max(-halfL, Math.min(halfL, off));
        const beforeN = (hostW.openings || []).length;
        addWallOpening(hostW, [wx, 0, wz], winW, winH, 0.95);
        if ((hostW.openings || []).length > beforeN) {
          prefabs.push({
            id: `${m.id}_frame`,
            type: "window_frame",
            pos: [r3(wx), r3(0.95 + winH * 0.5), r3(wz)],
            wall: winWall,
            rotY: r3(WALL_ROTY[winWall] ?? 0),
            width: winW,
            height: winH,
            depth: WALL_T + 0.02,
            on: hostW.id,
            clear: true,
          });
        }
      }
    } else if (m.kind === "workstation" || fixRef?.id === "workstation") {
      const variant = fixRef?.variant || "radio_desk";
      if (variant === "server_rack") {
        const [, , d] = getItemSize("workstation", "server_rack");
        const wz = Z.z0 + d * 0.5 + 0.04;
        placer.emitKit({ id: `${m.id}_rack`, item: "workstation", variant: "server_rack", pos: [mx, 0, wz], rotY: 0 });
        stand = [r3(mx), r3(wz + d * 0.5 + 0.55)];
        markFace = Math.PI;
      } else if (variant === "tv") {
        const backW = wallsByZone.get(Z.id)?.back;
        placer.emitKit({
          id: `${m.id}_tv`,
          item: "workstation",
          variant: "tv",
          pos: [mx, 1.5, Z.z0 + 0.14],
          rotY: 0,
          cut: "mount",
          ...(backW ? { on: backW.id } : {}),
          collider: false,
        });
        stand = [r3(mx), r3(Z.z0 + 1.4)];
        markFace = Math.PI;
      } else {
        // Place a real desk + workstation console/PC on top + office chair facing it
        placer.emitKit({ id: `${m.id}_desk`, item: "furniture", variant: "desk", pos: [mx, 0, mz], rotY: 0 });
        placer.emitKit({ id: `${m.id}_unit`, item: "workstation", variant, pos: [mx, 0.75, mz], rotY: 0, collider: false });
        const chairZ = mz + 0.72;
        placer.emitKit({ id: `${m.id}_chair`, item: "furniture", variant: "office_chair", pos: [mx, 0, chairZ], rotY: Math.PI });
        stand = [r3(mx), r3(chairZ)];
        facing = 0;
        markFace = Math.PI;
      }
    } else if (m.kind === "lockers" || fixRef?.id === "locker_safe") {
      const variant = fixRef?.variant || "metal_locker";
      const [lw, , ld] = getItemSize("locker_safe", variant);
      const lz = Math.min(mz, Z.z0 + ld * 0.5 + 0.04);
      const count = variant === "metal_locker" && Z.w >= 4.5 ? 3 : 1;
      for (let li = 0; li < count; li++) {
        const lx = mx + (li - (count - 1) * 0.5) * (lw + 0.02);
        placer.emitKit({ id: `${m.id}_locker_${li}`, item: "locker_safe", variant, pos: [lx, 0, lz], rotY: 0 });
      }
      stand = [r3(mx), r3(lz + ld * 0.5 + 0.65)];
      markFace = Math.PI;
    } else if (m.kind === "desk" || m.kind === "cover") {
      const isLongCounter = m.id === "booking_desk" || /\b(booking|reception|front[_ ]?desk|counter)\b/i.test(m.name);
      if (isLongCounter) {
        prefabs.push({ id: `${m.id}_desk`, type: "booking_desk", pos: [r3(mx), 0, r3(mz)] });
        placer.placedBoxes.push(rotBox2D(mx, mz, 4.7, 1.0, 0));
        stand = [r3(mx), r3(mz + 0.95)];
      } else {
        const variant = fixRef?.id === "furniture" && /^(desk|table)$/.test(fixRef.variant || "") ? fixRef.variant : "desk";
        const [, , fd] = getItemSize("furniture", variant);
        placer.emitKit({ id: `${m.id}_${variant}`, item: "furniture", variant, pos: [mx, 0, mz], rotY: facing });
        stand = [r3(mx), r3(mz + fd * 0.5 + 0.55)];
      }
    } else if (m.kind === "bench") {
      if (fixRef?.id === "furniture" && fixRef?.variant === "sofa") {
        placer.emitKit({ id: `${m.id}_sofa`, item: "furniture", variant: "sofa", pos: [mx, 0, mz], rotY: facing });
        stand = [r3(mx), r3(mz)];
      } else {
        prefabs.push({ id: `${m.id}_bench`, type: "holding_bench", pos: [r3(mx), 0, r3(mz)] });
        placer.placedBoxes.push(rotBox2D(mx, mz, 2.05, 0.52, 0));
        stand = [r3(mx), r3(mz)];
      }
    } else if (m.kind === "chair") {
      const variant = fixRef?.id === "furniture" && /^(chair|office_chair)$/.test(fixRef.variant || "") ? fixRef.variant : "chair";
      placer.emitKit({ id: `${m.id}_${variant}`, item: "furniture", variant, pos: [mx, 0, mz], rotY: facing });
      stand = [r3(mx), r3(mz)];
    } else if (fixRef && /^(furniture|appliances|utility_panel|barrier|iv_stand|stretcher|searchlight|crate)$/.test(fixRef.id)) {
      const [fw, , fd] = getItemSize(fixRef.id, fixRef.variant);
      const isWallMount = fixRef.id === "utility_panel" && /^(breaker_box|keypad|cctv)$/.test(fixRef.variant || "");
      const backW = wallsByZone.get(Z.id)?.back;
      const py = isWallMount ? (fixRef.variant === "cctv" ? 2.55 : 1.25) : 0;
      const pz = isWallMount || /^(appliances|furniture)$/.test(fixRef.id) ? Math.min(mz, Z.z0 + fd * 0.5 + 0.04) : mz;
      placer.emitKit({
        id: `${m.id}_${fixRef.variant || fixRef.id}`,
        item: fixRef.id,
        variant: fixRef.variant,
        pos: [mx, py, pz],
        rotY: isWallMount ? 0 : facing,
        ...(isWallMount && backW ? { cut: "mount", on: backW.id } : {}),
      });
      stand = [r3(mx), r3(pz + Math.max(0.55, fd * 0.5 + 0.45))];
      if (isWallMount || pz <= Z.z0 + fd + 0.2) markFace = Math.PI;
    } else {
      placer.addClear(mx, mz, 1.5, 1.5);
    }

      marks.set(m.id, {
      id: m.id,
      kind: markVehicle ? "vehicle" : m.kind,
      zone: Z.id,
      ...(markWall ? { wall: markWall } : {}),
      ...(markVehicle ? { vehicle: markVehicle } : {}),
      x: r3(mx),
      y: 0,
      z: r3(mz),
      stand,
      facing: markFace,
      face: markFace,
    });
  }

  for (const Z of zList) {
    if (!marks.has(Z.id)) {
      marks.set(Z.id, { id: Z.id, kind: "zone", zone: Z.id, x: Z.cx, y: Z.y0, z: Z.cz, stand: [Z.cx, Z.cz], facing: Math.PI, face: Math.PI });
    }
  }

  // 4) Prefab layout by building category x zone role (populates non-overlapping City Kit v2 fixtures)
  if (!L.outdoor && indoorZones.length) {
    // a plan room with `furnish: false` (gym hall, stair core) gets no stock fixtures: its own kit dresses it
    const furnishZones = new Map([...zones].filter(([, z]) => z.furnish !== false));
    populateBuildingPrefabs({ placer, zones: furnishZones, category: L.category, isBlackout });
    // Auto-add a street-facing window on street-front venues when no explicit window/screen wall occupies it
    const streetZ = (streetAnchorDoor && zones.get(streetAnchorDoor.zone)) || indoorZones[0];
    const streetWallSide = streetAnchorDoor?.wall || "back";
    const streetW = wallsByZone.get(streetZ.id)?.[streetWallSide];
    const hasWallMountOnStreet = streetW && prefabs.some((p) => p.on === streetW.id && /^(screen_wall|window_frame|kit:workstation)$/.test(p.type));
    const hasCellsOnStreet = streetWallSide === "back" && prefabs.some((p) => p.type === "cell_door");
    const wantsStreetWin = !L.storey && hasCity && streetW && !prefabs.some((p) => p.type === "window_frame")
      && !hasWallMountOnStreet && !hasCellsOnStreet
      && (/^(supermarket|office|hospital|residential|school|default_interior)$/.test(L.category)
        || /\b(window|glass|shopfront|storefront|cafe|diner|bakery|street)\b/i.test(look));
    if (wantsStreetWin) {
      const alongX = streetW.size[0] >= streetW.size[2];
      const len = alongX ? streetW.size[0] : streetW.size[2];
      const winW = Math.min(2.6, Math.max(1.5, len * 0.28)), winH = 1.45;
      const halfL = len * 0.5 - winW * 0.5 - 0.5;
      const cCoord = alongX ? streetW.pos[0] : streetW.pos[2];
      const cands = [0, -2.4, 2.4, -3.4, 3.4].filter((u) => Math.abs(u) <= Math.max(0.1, halfL));
      const freeU = cands.find((u) => !(streetW.openings || []).some((o) => Math.abs(o.x - u) < (o.w + winW) * 0.5 + 0.35));
      if (freeU != null) {
        const wx = alongX ? cCoord + freeU : streetW.pos[0];
        const wz = alongX ? streetW.pos[2] : cCoord - freeU;
        addWallOpening(streetW, [wx, 0, wz], winW, winH, 0.90);
        prefabs.push({
          id: `street_window_${streetZ.id}`,
          type: "window_frame",
          pos: [r3(wx), r3(0.90 + winH * 0.5), r3(wz)],
          wall: streetWallSide,
          rotY: r3(WALL_ROTY[streetWallSide] ?? 0),
          width: winW,
          height: winH,
          depth: WALL_T + 0.02,
          on: streetW.id,
          clear: true,
        });
      }
    }
    const firstZ = indoorZones[0];
    const backWall = wallsByZone.get(firstZ.id)?.back;
    if (!prefabs.some((p) => p.type === "wall_clock") && backWall) {
      prefabs.push({ id: "set_clock", type: "wall_clock", pos: [r3(firstZ.cx - firstZ.w * 0.3), 2.45, r3(firstZ.z0 + 0.06)], on: backWall.id });
    }
    if (!prefabs.some((p) => p.type === "fire_alarm") && backWall) {
      prefabs.push({ id: "set_alarm", type: "fire_alarm", pos: [r3(firstZ.x0 + 0.65), 1.5, r3(firstZ.z0 + 0.08)], on: backWall.id });
    }
    if (firstZ.furnish !== false && !prefabs.some((p) => p.type === "trash_bin")) {
      prefabs.push({ id: "set_bin", type: "trash_bin", pos: [r3(firstZ.x1 - 0.55), 0, r3(firstZ.z0 + 0.55)] });
    }
  }

  const allX0 = Math.min(...zList.map((z) => z.x0));
  const allX1 = Math.max(...zList.map((z) => z.x1));
  const allZ0 = Math.min(...zList.map((z) => z.z0));
  const allZ1 = Math.max(...zList.map((z) => z.z1));

  const lighting = hourLighting(hour, !!L.outdoor, L.category);
  if (isBlackout) lighting.blackout = true;
  const skyColorBg = hour >= 20 || hour < 5 ? "#0c131c" : (hour < 7 || hour >= 17 ? "#3a4554" : "#cfe2ec");
  const skyWeather = weather || inferSkyWeather(bar, sceneText, numDay);
  if (!L.outdoor && !hasCity && prefabs.some(p => p.type === "window_frame")) lighting.weather = skyWeather;
  const world = {
    name,
    category: L.category,
    ...(!L.outdoor && indoorZones.length ? {
      giLocation: { world: worldId, site: atlasSite.siteId || L.campus?.lot || place || name },
    } : {}),
    ...(layout0?.venueId ? { venueId: layout0.venueId } : {}),
    outdoor: !!L.outdoor,
    background: L.outdoor || hasCity ? skyColorBg : lighting.bg,
    ...(!L.outdoor && indoorZones.length ? { textures: DEFAULT_INDOOR_TEXTURES } : {}),
    levels: [{ id: 0, y: [-0.2, WALL_H + 0.6] }],
    rooms: Object.fromEntries(zList.map((z) => [
      z.id,
      { level: 0, box: [[z.x0, z.y0, z.z0], [z.x1, z.y0 + z.h, z.z1]], ...(studioFronts.has(z.id) ? { studioFront: true } : {}),
        ...(z.outdoor ? { outdoor: true } : {}),
        ...(z.corridorSide ? { corr: z.corridorSide, show: OPPOSITE_SIDE[z.corridorSide] } : {}) },
    ])),
    lighting,
    ...(L.outdoor
      ? { sky: { time: r3(((hour % 24) + 24) % 24), weather: skyWeather }, lights: [] }
      : {
          ...(hasCity ? {
            sky: {
              time: r3(((hour % 24) + 24) % 24),
              weather: skyWeather,
              lights: false,
              shelter: L.plan && indoorZones.length > 8
                ? [[r3(Math.min(...indoorZones.map((z) => z.x0))), r3(Math.min(...indoorZones.map((z) => z.z0))), r3(Math.max(...indoorZones.map((z) => z.x1))), r3(Math.max(...indoorZones.map((z) => z.z1)))]]
                : indoorZones.slice(0, 8).map((z) => [r3(z.x0), r3(z.z0), r3(z.x1), r3(z.z1)]),
            },
          } : {}),
          lights: buildIndoorLights(hour, zList, isBlackout),
        }),
    prefabs,
  };

  if (hasCity) {
    if ((!L.outdoor || L.storey) && cityAnchor && !cityAnchor.outdoor) {
      const refZ = (streetAnchorDoor && zones.get(streetAnchorDoor.zone)) || indoorZones[0] || zList[0];
      // a building plan fixes the city round the whole building (its entrance), whichever rooms this scene shows
      const streetWall = L.cityRef?.wall || streetAnchorDoor?.wall || "back";
      const dPos = L.cityRef?.pos || streetAnchorDoor?.pos || [refZ.cx, 0, refZ.z0 - WALL_T * 0.5];
      const streetOutDeg = WALL_OUT_DEG[streetWall] ?? 180;
      const cityYaw = normRad(((streetOutDeg - cityAnchor.facingDeg) * Math.PI) / 180);
      const [tx, , tz] = cityAnchor.threshold;
      const cosN = Math.cos(-cityYaw), sinN = Math.sin(-cityYaw);
      const rx = dPos[0] * cosN + dPos[2] * sinN;
      const rz = -dPos[0] * sinN + dPos[2] * cosN;
      const origin = [r3(tx - rx), r3(tz - rz)];
      const clear = [];
      for (const z of indoorZones) {
        const longX = z.w >= z.d;
        const len = longX ? z.w : z.d;
        const wid = longX ? z.d : z.w;
        const r = r3(Math.hypot(Math.min(len, wid) * 0.5, wid * 0.5) + 0.6);
        const n = Math.max(1, Math.ceil(len / Math.max(2.0, wid * 0.85)));
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : -len * 0.5 + (len * (i + 0.5)) / n;
          clear.push([r3(z.cx + (longX ? u : 0)), r3(z.cz + (longX ? 0 : u)), r]);
        }
      }
      world.city = {
        layout: cityAnchor.layout || atlasSite.cityLayout.layout,
        origin,
        ground: false,
        ...(Math.abs(cityYaw) > 1e-4 ? { yaw: r3(cityYaw) } : {}),
        ...(cityAnchor.omit ? { omit: cityAnchor.omit } : {}),
        fog: { near: 330, far: 1450 },
        clear,
        ...(disasterSpec ? { disaster: disasterSpec } : {}),
      };
    } else {
      const clearCx = r3((allX0 + allX1) * 0.5);
      const clearCz = r3((allZ0 + allZ1) * 0.5);
      const spanDist = roadSpan ? Math.max(Math.abs(roadSpan.minZ ?? 0), Math.abs(roadSpan.maxZ ?? 0), Math.abs(roadSpan.minX ?? 0), Math.abs(roadSpan.maxX ?? 0)) : 0;
      const stageR0 = Math.max(60, Math.ceil(spanDist + 35));
      const clearR = Math.round(Math.max(allX1 - allX0, allZ1 - allZ0) * 0.55 + 4);
      world.city = {
        layout: cityAnchor?.layout || atlasSite.cityLayout.layout,
        origin: cityAnchor?.origin || atlasSite.cityLayout.origin,
        ...(stageR0 > 60 ? { stage: { r0: stageR0, r1: stageR0 + 100 } } : {}),
        fog: { near: 330, far: 1450 },
        clear: [[clearCx, clearCz, clearR]],
        ...(disasterSpec ? { disaster: disasterSpec } : {}),
      };
    }
  }

  if (L.storey) fitStorey(L, world, marks);
  if (L.campus || L.underground || L.vessel) fitSite(L,world,isBlackout);
  installProgramComponents(L,world,seed,marks);
  return {
    world,
    disaster: resolvedDisaster,
    zones,
    marks,
    openings,
    gaps,
    atlas: atlasSite,
    cityAnchor,
    road: outdoorRoad,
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
