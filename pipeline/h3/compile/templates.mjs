import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "../../lib/common.mjs";

const ATLAS_FILE = path.join(ROOT, "channel", "atlas", "atlas.json");
const PALETTE_FILE = path.join(ROOT, "channel", "atlas", "kit", "palette.json");
const STREETS_DIR = path.join(ROOT, "channel", "atlas", "build", "streets");
const LAYOUTS_DIR = path.join(ROOT, "channel", "atlas", "build", "layout");

let _atlas = null;
let _palette = null;
const _streets = new Map();
let _builtLayouts = null;

function readJsonCached(file) {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function getAtlas() {
  if (_atlas === null) _atlas = readJsonCached(ATLAS_FILE) || { cities: [] };
  return _atlas;
}

function getPalette() {
  if (_palette === null) _palette = readJsonCached(PALETTE_FILE) || { slots: {}, themes: {} };
  return _palette;
}

function getCityStreets(cityId) {
  if (!cityId) return null;
  if (!_streets.has(cityId)) {
    _streets.set(cityId, readJsonCached(path.join(STREETS_DIR, `${cityId}.json`)) || null);
  }
  return _streets.get(cityId);
}

function getBuiltLayouts() {
  if (_builtLayouts !== null) return _builtLayouts;
  _builtLayouts = [];
  if (!fs.existsSync(LAYOUTS_DIR)) return _builtLayouts;
  const files = fs.readdirSync(LAYOUTS_DIR).filter((f) => f.endsWith(".json") && !f.endsWith("_w5.json"));
  for (const f of files) {
    try {
      // Read just first 512 bytes for frame header before parsing large 1.5 MB layouts
      const fd = fs.openSync(path.join(LAYOUTS_DIR, f), "r");
      const buf = Buffer.alloc(640);
      const n = fs.readSync(fd, buf, 0, 640, 0);
      fs.closeSync(fd);
      const head = buf.slice(0, n).toString("utf8");
      const mCity = /"city"\s*:\s*"([A-Z]+)"/.exec(head);
      const mOrig = /"origin_km"\s*:\s*\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/.exec(head);
      const mBox = /"box_km"\s*:\s*\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/.exec(head);
      if (mCity && mOrig && mBox) {
        _builtLayouts.push({
          name: f.replace(/\.json$/, ""),
          city: mCity[1],
          originKm: [Number(mOrig[1]), Number(mOrig[2])],
          boxKm: [Number(mBox[1]), Number(mBox[2]), Number(mBox[3]), Number(mBox[4])],
        });
      }
    } catch {
      // ignore malformed layout files
    }
  }
  return _builtLayouts;
}

const CITY_NAMES = [
  ["ALD", /\baldercrest\b|\bald\b/i],
  ["IRV", /\bironvale\b|\birv\b/i],
  ["SLT", /\bsaltmere\b|\bslt\b/i],
  ["BEL", /\bbellhaven\b|\bbel\b/i],
  ["KES", /\bkestrel\b|\bkes\b/i],
  ["THW", /\bthornwood\b|\bthw\b/i],
];

function inferCityId(site, homeCity, text = "") {
  if (typeof site === "string" && /^([A-Z]{2,4})-/.test(site)) return site.split("-")[0];
  if (typeof homeCity === "string" && homeCity.trim()) {
    const up = homeCity.trim().toUpperCase();
    if (/^(ALD|IRV|SLT|BEL|KES|THW)$/.test(up)) return up;
    for (const [id, re] of CITY_NAMES) if (re.test(homeCity)) return id;
  }
  for (const [id, re] of CITY_NAMES) if (re.test(text)) return id;
  return "BEL";
}

function hashSeed(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 9973;
}

export function hexToInt(hex, fallback = 0x7a8086) {
  if (typeof hex !== "string") return fallback;
  const clean = hex.replace(/^#/, "");
  const n = parseInt(clean, 16);
  return Number.isFinite(n) ? n : fallback;
}

function pickSlot(slots, theme, key, idx = 0) {
  const val = theme?.[key] ?? slots?.[key];
  if (Array.isArray(val)) return val[idx % val.length];
  return val || null;
}

function cityPalette(cityId, seedIdx = 0) {
  const pal = getPalette();
  const slots = pal.slots || {};
  const theme = pal.themes?.[cityId] || {};
  const pick = (k, offset = 0) => pickSlot(slots, theme, k, seedIdx + offset);
  return {
    city: cityId,
    look: theme._look || "",
    wallA: hexToInt(pick("wall_a"), 0xc8ccd0),
    wallB: hexToInt(pick("wall_b"), 0xaeb4ba),
    wallC: hexToInt(pick("wall_c"), 0x6f777e),
    trim: hexToInt(pick("trim"), 0x2e3438),
    roofFlat: hexToInt(pick("roof_flat"), 0x5a5d60),
    roofPitch: hexToInt(pick("roof_pitch"), 0x4f5459),
    glass: hexToInt(pick("glass"), 0x86b2cc),
    door: hexToInt(pick("door"), 0x2e3438),
    awning: hexToInt(pick("awning"), 0xa83a34),
    accent: hexToInt(pick("accent"), 0x2f5f8a),
    concrete: hexToInt(pick("concrete"), 0xb9b8b2),
    stone: hexToInt(pick("stone"), 0xa39c8e),
    asphalt: hexToInt(pick("asphalt"), 0x494d52),
    sidewalk: hexToInt(pick("sidewalk"), 0xb8b5ac),
    grass: hexToInt(pick("grass"), 0x6f8e55),
    water: hexToInt(pick("water"), 0x2d6473),
    leafA: hexToInt(pick("leaf_a"), 0x5c844a),
    leafB: hexToInt(pick("leaf_b"), 0x42683d),
    trunk: hexToInt(pick("trunk"), 0x5b4636),
    cars: [
      hexToInt(pick("car_1"), 0xb8473c),
      hexToInt(pick("car_2"), 0x3b5f8a),
      hexToInt(pick("car_3"), 0xe0dbd0),
      hexToInt(pick("car_4"), 0x3a3f42),
      hexToInt(pick("car_5"), 0xc9a23a),
    ],
  };
}

/**
 * Look up Atlas landmark, street lot polygon, adjacent streets, City Kit palette, and layout coverage.
 */
export function resolveAtlasSite({ site = null, homeCity = null, place = "", look = "", bar = "" } = {}) {
  const combined = `${place} ${look} ${bar}`;
  const siteId = typeof site === "string" ? site : site?.site || site?.id || null;
  const cityId = inferCityId(siteId, homeCity, combined);
  const atlas = getAtlas();
  const cityObj = (atlas.cities || []).find((c) => c.id === cityId) || null;
  const seed = hashSeed(`${cityId}:${siteId || place}`);
  const palette = cityPalette(cityId, seed);

  // Find matching landmark from top-level atlas.landmarks (or cityObj.landmarks if present)
  const allLandmarks = [
    ...(Array.isArray(atlas.landmarks) ? atlas.landmarks : []),
    ...(Array.isArray(cityObj?.landmarks) ? cityObj.landmarks : []),
  ].filter((l) => !l.city || l.city === cityId || (siteId && l.id === siteId));
  let landmark = null;
  if (allLandmarks.length) {
    if (siteId) landmark = allLandmarks.find((l) => l.id === siteId) || null;
    if (!landmark && place) {
      const low = place.toLowerCase();
      landmark = allLandmarks.find((l) => low.includes(l.name.toLowerCase()) || low.includes((l.type || "").replace(/_/g, " "))) || null;
    }
  }

  const streetsData = getCityStreets(cityId);
  let lot = null;
  let lotWidthM = null;
  let lotDepthM = null;
  let lotCenter = null;
  let nearestRoad = null;

  if (streetsData) {
    const lots = streetsData.lots || [];
    if (siteId) lot = lots.find((l) => l.landmark === siteId || l.id === siteId || l.zone === siteId.replace(`${cityId}-`, "")) || null;
    if (!lot && landmark?.at) {
      let bestD = Infinity;
      for (const l of lots) {
        if (!Array.isArray(l.poly) || !l.poly.length) continue;
        const cx = l.poly.reduce((s, p) => s + p[0], 0) / l.poly.length;
        const cy = l.poly.reduce((s, p) => s + p[1], 0) / l.poly.length;
        const d = Math.hypot(cx - landmark.at[0], cy - landmark.at[1]);
        if (d < bestD) { bestD = d; lot = l; }
      }
      if (bestD > 0.25) lot = null;
    }

    if (lot?.poly?.length >= 3) {
      const xs = lot.poly.map((p) => p[0]);
      const ys = lot.poly.map((p) => p[1]);
      lotWidthM = Math.round((Math.max(...xs) - Math.min(...xs)) * 1000);
      lotDepthM = Math.round((Math.max(...ys) - Math.min(...ys)) * 1000);
      lotCenter = [xs.reduce((a, b) => a + b, 0) / xs.length, ys.reduce((a, b) => a + b, 0) / ys.length];
    }

    const pt = landmark?.at || lotCenter || allLandmarks[0]?.at;
    if (pt && Array.isArray(streetsData.roads)) {
      let bestD = Infinity;
      for (const r of streetsData.roads) {
        if (!Array.isArray(r.line) || r.line.length < 2) continue;
        for (let i = 0; i < r.line.length - 1; i++) {
          const [ax, ay] = r.line[i], [bx, by] = r.line[i + 1];
          const dx = bx - ax, dy = by - ay;
          const l2 = dx * dx + dy * dy || 1e-9;
          const u = Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - ay) * dy) / l2));
          const px = ax + u * dx, py = ay + u * dy;
          const dKm = Math.hypot(pt[0] - px, pt[1] - py);
          if (dKm < bestD) {
            bestD = dKm;
            nearestRoad = {
              id: r.id,
              name: r.name || "Main Street",
              cls: r.cls || "local",
              widthM: r.cls === "arterial" ? 11.5 : 8.5,
              walkM: r.cls === "arterial" ? 3.2 : 2.4,
              distM: Math.round(dKm * 1000),
              dirX: dx / Math.sqrt(l2),
              dirZ: dy / Math.sqrt(l2),
            };
          }
        }
      }
    }
  }

  // Fallback footprint from atlas landmark.size ([radius/diameter km])
  if (!lotWidthM && Array.isArray(landmark?.size)) {
    lotWidthM = Math.round((landmark.size[0] || 0.04) * 1000);
    lotDepthM = Math.round((landmark.size[1] || landmark.size[0] || 0.04) * 1000);
  }

  // Optional pre-built city-layout coverage check (landmark point, lot center, or matching district center)
  let cityLayout = null;
  const coverPt = landmark?.at || lotCenter;
  const pickCovering = () => {
    if (!coverPt) return null;
    const [kx, ky] = coverPt;
    let best = null, bestD = Infinity;
    for (const b of getBuiltLayouts()) {
      if (b.city !== cityId) continue;
      if (kx >= b.boxKm[0] + 0.04 && kx <= b.boxKm[2] - 0.04 && ky >= b.boxKm[1] + 0.04 && ky <= b.boxKm[3] - 0.04) {
        const d = Math.hypot(kx - b.originKm[0], ky - b.originKm[1]);
        if (d < bestD) { bestD = d; best = b; }
      }
    }
    return best ? { layout: best.name, origin: [Math.round((kx - best.originKm[0]) * 1000), Math.round((ky - best.originKm[1]) * 1000)] } : null;
  };
  cityLayout = pickCovering();
  if (!cityLayout && coverPt && landmark?.id && streetsData) {
    const slug = landmark.id.replace(new RegExp(`^${cityId}-`, "i"), "").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const layoutName = `${cityId}_${slug}`;
    const outPath = path.join(LAYOUTS_DIR, `${layoutName}.json`);
    if (!fs.existsSync(outPath)) {
      const r = spawnSync(process.execPath, [
        path.join(ROOT, "pipeline", "atlas", "city-layout.mjs"),
        cityId, "--at", landmark.id, "--size", "1.0,0.8", "--name", slug,
      ], { encoding: "utf8" });
      if (r.status === 0) _builtLayouts = null;
    } else {
      _builtLayouts = null;
    }
    cityLayout = pickCovering();
  }
  if (!cityLayout && siteId) {
    for (const b of getBuiltLayouts()) {
      if (b.name.toLowerCase() === siteId.toLowerCase().replace(/-/g, "_")) {
        cityLayout = { layout: b.name, origin: [0, 0] };
        break;
      }
    }
  }

  return {
    cityId,
    cityName: cityObj?.name || cityId,
    siteId,
    landmark,
    lotId: lot?.id || null,
    lotZone: lot?.zone || null,
    lotWidthM: lotWidthM || 20,
    lotDepthM: lotDepthM || 16,
    nearestRoad,
    palette,
    cityLayout,
    seed,
  };
}

/**
 * Classify place / landmark into an interior or exterior architectural template category.
 */
export function classifyPlace(place = "", look = "", bar = "", atlasSite = null, hasIndoorZones = false) {
  const txt = `${place} ${look} ${bar}`.toLowerCase();
  const lmType = (atlasSite?.landmark?.type || "").toLowerCase();

  // Underground / sewer / transit checked before outdoor waterfront (avoid matching "storm drain" or "canal tunnel" as open-air)
  if (lmType === "sewer" || /\b(?:sewer|storm\s*drain|culvert|cistern|drainage\s*tunnel|pipe\s*shaft|catacomb|utility\s*tunnel)\b/.test(txt)) {
    return { category: "sewer", outdoor: false };
  }

  // Specific elevated/outdoor venues checked first (avoid turning indoor "loading dock" into outdoor waterfront)
  if (!hasIndoorZones && /\b(?:roof(?:top)?|terrace|street|avenue|boulevard|road|highway|freeway|motorway|overpass|bridge|park|garden|parking\s*lot|yard|courtyard|alley|canal|harbor|harbour|waterfront|wharf|pier|outside|in\s+the\s+(?:car|van|truck|pickup|bus|cab)|on\s+the\s+(?:bike|motorbike|motorcycle))\b/.test(txt)) {
    if (/\broof(?:top)?\b|\bterrace\b|\bhelipad\b|\broof\s*deck\b/.test(txt)) return { category: "roof", outdoor: true };
    if (/\b(?:canal|pier|wharf|harbor|harbour|lock\s*basin|riverbank|flooded\s*street|waterfront)\b/.test(txt) || (!hasIndoorZones && /\bdock\b/.test(txt)) || lmType === "waterfront") {
      return { category: "dock_water", outdoor: true };
    }
    if (/\b(?:park|garden|cemetery|graveyard|lawn|greenway)\b/.test(txt) || lmType === "park") {
      return { category: "park", outdoor: true };
    }
    if (/\b(?:parking\s*lot|car\s*park|surface\s*lot)\b/.test(txt)) return { category: "parking", outdoor: true };
    if (/\b(?:street|road|avenue|boulevard|ave\b|blvd\b|intersection|crosswalk|highway|freeway|motorway|overpass|bridge|plaza|square|sidewalk|in\s+the\s+(?:car|van|truck|pickup|bus|cab)|on\s+the\s+(?:bike|motorbike|motorcycle))\b/.test(txt)) {
      return { category: "street", outdoor: true };
    }
    if (/\b(?:yard|courtyard|alley|alleyway|backyard|compound|quad|patio|schoolyard)\b/.test(txt)) {
      return { category: "yard", outdoor: true };
    }
  }

  // Interior templates (landmark type first, then text patterns)
  if (lmType === "police_station" || /\b(?:police|precinct|custody|station\s*house|booking|cell\s*block|holding|dispatch|interrogation)\b/.test(txt)) {
    return { category: "police_station", outdoor: false };
  }
  if (lmType === "hospital" || /\b(?:hospital|clinic|triage|emergency\s*room|er\b|ward|icu|pharmacy|medbay|morgue|nurse)\b/.test(txt)) {
    return { category: "hospital", outdoor: false };
  }
  if (lmType === "school" || /\b(?:school|classroom|gymnasium|gym\b|cafeteria|auditorium|locker\s*room|library)\b/.test(txt)) {
    return { category: "school", outdoor: false };
  }
  if (lmType === "supermarket" || /\b(?:supermarket|grocery|market|mart\b|aisle|store|shop|mall|bakery|cafe|barista|deli|diner|restaurant)\b/.test(txt)) {
    return { category: "supermarket", outdoor: false };
  }
  if (lmType === "fire_station" || /\b(?:fire\s*station|firehouse|engine\s*bay|apparatus\s*bay)\b/.test(txt)) {
    return { category: "fire_station", outdoor: false };
  }
  if (lmType === "warehouse" || lmType === "factory" || /\b(?:warehouse|depot|hangar|factory|plant|storage|basement|cellar|garage)\b/.test(txt)) {
    return { category: "warehouse", outdoor: false };
  }
  if (/\b(?:metro|subway|underground|concourse|platform|tunnel|train\s*station)\b/.test(txt) || lmType === "transit") {
    return { category: "metro_station", outdoor: false };
  }
  if (lmType === "office_tower" || lmType === "city_hall" || /\b(?:office|cubicle|conference|server\s*room|studio|bank|vault|control\s*room)\b/.test(txt)) {
    return { category: "office", outdoor: false };
  }
  if (/\b(?:apartment|house|home|living\s*room|kitchen|bedroom|attic|hotel|motel|cabin|flat)\b/.test(txt)) {
    return { category: "residential", outdoor: false };
  }
  if (/\b(?:outside|exterior|open\s*air)\b/.test(txt)) return { category: "street", outdoor: true };
  return { category: "default_interior", outdoor: false };
}

function scaleDim(m, minV, maxV) {
  return Math.round(Math.max(minV, Math.min(maxV, m)) * 10) / 10;
}

/**
 * Synthesize a multi-zone 2D spatial layout + marks + doors when a scene lacks explicit Đ3 `layout`.
 */
export function synthesizeLayout(placeName = "", look = "", bar = "", atlasSite = null) {
  const { category, outdoor } = classifyPlace(placeName, look, bar, atlasSite);
  const wScale = scaleDim((atlasSite?.lotWidthM || 20) * 0.45, 9, 18);
  const dScale = scaleDim((atlasSite?.lotDepthM || 16) * 0.45, 7, 13);

  const tpl = (zones, marks, doors, extra = {}) => ({
    category,
    outdoor,
    synthetic: true,
    zones,
    marks,
    doors,
    ...extra,
  });

  switch (category) {
    case "police_station": {
      const lw = Math.max(9.5, wScale * 0.65), ld = Math.max(7.5, dScale * 0.85);
      return tpl(
        [
          { id: "lobby", kind: "lobby", w: lw, d: ld, tex: "concreteFloor", openSide: "front", at: [0, 0] },
          { id: "dispatch", kind: "office", w: 5.8, d: ld * 0.68, tex: "linoleum", at: [lw * 0.5 + 2.9, -ld * 0.16] },
          { id: "corridor", kind: "corridor", w: 3.4, d: ld * 0.9, tex: "concreteFloor", at: [lw * 0.5 + 7.5, 0] },
          { id: "cell_block", kind: "cells", w: 6.4, d: ld * 0.72, tex: "concreteFloor", at: [lw * 0.5 + 12.4, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -ld * 0.5 + 0.9], facing: 0 },
          { id: "desk", kind: "cover", pos: [-1.4, -0.8], facing: 0 },
          { id: "hero", kind: "hero", pos: [-0.6, 0.9], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [0.4, -ld * 0.5 + 1.2], facing: 0 },
          { id: "stair_up", kind: "stair", pos: [lw * 0.5 + 7.5, -ld * 0.25], facing: 0 },
        ],
        [
          { id: "front_doors", kind: "double", zone: "lobby", wall: "back", state: "locked", glass: true },
          { id: "dispatch_door", kind: "hinged", zone: "dispatch", wall: "left", state: "open", glass: true },
          { id: "hall_doors", kind: "double", zone: "corridor", wall: "right", state: "ajar", glass: true },
        ],
      );
    }

    case "hospital": {
      const rw = Math.max(9.5, wScale * 0.68), rd = Math.max(7.5, dScale * 0.85);
      return tpl(
        [
          { id: "reception", kind: "lobby", w: rw, d: rd, tex: "linoleum", openSide: "front", at: [0, 0] },
          { id: "er_corridor", kind: "corridor", w: 4.0, d: rd, tex: "linoleum", at: [rw * 0.5 + 2.0, 0] },
          { id: "triage_ward", kind: "ward", w: 7.4, d: rd * 0.88, tex: "linoleum", at: [rw * 0.5 + 7.7, -0.3] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -rd * 0.5 + 0.9], facing: 0 },
          { id: "desk", kind: "cover", pos: [-2.0, -1.0], facing: 0 },
          { id: "hero", kind: "hero", pos: [-0.8, 1.0], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [1.5, -rd * 0.5 + 1.2], facing: 0 },
        ],
        [
          { id: "er_doors", kind: "double", zone: "reception", wall: "back", state: "ajar", glass: true },
          { id: "ward_doors", kind: "double", zone: "er_corridor", wall: "right", state: "open", glass: true },
          { id: "supply_door", kind: "hinged", zone: "triage_ward", wall: "back", state: "closed", glass: false },
        ],
      );
    }

    case "school": {
      const hw = Math.max(9.0, wScale * 0.65), hd = 7.4;
      return tpl(
        [
          { id: "hallway", kind: "corridor", w: hw, d: 4.8, tex: "linoleum", openSide: "front", at: [0, 0] },
          { id: "classroom", kind: "classroom", w: 8.0, d: hd, tex: "woodFloor", at: [0, -6.1] },
          { id: "gym_side", kind: "hall", w: 9.0, d: 8.6, tex: "woodFloor", at: [hw * 0.5 + 4.5, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -2.0], facing: 0 },
          { id: "hero", kind: "hero", pos: [0.5, 0.8], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [hw * 0.5 + 3.2, 0.2], facing: -1.57 },
          { id: "stair_main", kind: "stair", pos: [-hw * 0.35, -1.2], facing: 0 },
        ],
        [
          { id: "class_door", kind: "hinged", zone: "hallway", wall: "back", state: "open", glass: true },
          { id: "gym_doors", kind: "double", zone: "hallway", wall: "right", state: "locked", glass: true },
        ],
      );
    }

    case "supermarket": {
      const sw = Math.max(11.0, wScale * 0.8), sd = Math.max(8.5, dScale * 0.95);
      return tpl(
        [
          { id: "sales_floor", kind: "retail", w: sw, d: sd, tex: "linoleum", openSide: "front", at: [0, 0] },
          { id: "backroom", kind: "storage", w: 6.8, d: sd * 0.72, tex: "concreteFloor", at: [sw * 0.5 + 3.4, -sd * 0.14] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -sd * 0.5 + 0.9], facing: 0 },
          { id: "counter", kind: "cover", pos: [-2.4, 1.4], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.4, 2.2], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [1.0, -sd * 0.5 + 1.4], facing: 0 },
        ],
        [
          { id: "store_front", kind: "shutter", zone: "sales_floor", wall: "back", state: "ajar" },
          { id: "stock_door", kind: "hinged", zone: "sales_floor", wall: "right", state: "open", glass: false },
        ],
      );
    }

    case "fire_station": {
      const bw = Math.max(11.0, wScale * 0.75), bd = Math.max(8.5, dScale * 0.9);
      return tpl(
        [
          { id: "engine_bay", kind: "garage", w: bw, d: bd, tex: "concreteFloor", openSide: "front", at: [0, 0] },
          { id: "bunk_room", kind: "quarters", w: 6.4, d: bd * 0.75, tex: "linoleum", at: [bw * 0.5 + 3.2, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -bd * 0.5 + 0.9], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.6, 1.5], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [0.6, -bd * 0.5 + 1.2], facing: 0 },
          { id: "ladder_bay", kind: "ladder", pos: [bw * 0.5 - 1.2, -bd * 0.45], facing: 0 },
        ],
        [
          { id: "bay_shutter", kind: "shutter", zone: "engine_bay", wall: "back", state: "ajar" },
          { id: "bunk_door", kind: "hinged", zone: "engine_bay", wall: "right", state: "open", glass: true },
        ],
      );
    }

    case "sewer": {
      const sw = Math.max(14.0, wScale * 0.9), sd = Math.max(7.2, dScale * 0.72);
      return tpl(
        [
          { id: "sewer_tunnel", kind: "corridor", w: sw, d: sd, tex: "concreteFloor", openSide: "front", at: [0, 0] },
          { id: "pump_alcove", kind: "room", w: 5.2, d: sd * 0.85, tex: "concreteFloor", at: [sw * 0.5 + 2.6, 0] },
        ],
        [
          { id: "drain_water", kind: "water", pos: [0, -sd * 0.22], facing: 0, size: [sw * 0.92, sd * 0.36], level: -0.18, depth: 0.9 },
          { id: "entry", kind: "door", pos: [-sw * 0.4, sd * 0.18], facing: 0 },
          { id: "access_ladder", kind: "ladder", pos: [sw * 0.5 + 1.8, -sd * 0.35], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.8, sd * 0.2], facing: 1.57 },
          { id: "threat", kind: "threat", pos: [2.8, sd * 0.18], facing: -1.57 },
        ],
        [
          { id: "bulkhead_door", kind: "hinged", zone: "sewer_tunnel", wall: "right", state: "open", glass: false },
        ],
      );
    }

    case "warehouse":
    case "metro_station": {
      const ww = Math.max(12.0, wScale * 0.85), wd = Math.max(9.0, dScale);
      return tpl(
        [
          { id: "main_floor", kind: category, w: ww, d: wd, tex: "concreteFloor", openSide: "front", at: [0, 0] },
          { id: "loading_side", kind: "corridor", w: 5.5, d: wd * 0.7, tex: "concreteFloor", at: [ww * 0.5 + 2.75, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -wd * 0.5 + 1.0], facing: 0 },
          { id: "crate_cover", kind: "cover", pos: [-2.2, 0.2], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.2, 1.8], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [1.8, -wd * 0.5 + 1.5], facing: 0 },
          { id: "stair_catwalk", kind: "stair", pos: [ww * 0.35, -wd * 0.35], facing: 0 },
        ],
        [
          { id: "bay_door", kind: "shutter", zone: "main_floor", wall: "back", state: "ajar" },
          { id: "side_exit", kind: "hinged", zone: "loading_side", wall: "right", state: "closed", glass: true },
        ],
      );
    }

    case "residential":
    case "office": {
      const rw = Math.max(8.5, wScale * 0.6), rd = Math.max(7.0, dScale * 0.8);
      return tpl(
        [
          { id: "main_room", kind: category, w: rw, d: rd, tex: "woodFloor", openSide: "front", at: [0, 0] },
          { id: "side_room", kind: "office", w: 5.8, d: rd * 0.78, tex: "woodFloor", at: [rw * 0.5 + 2.9, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -rd * 0.5 + 0.8], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.2, 1.2], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [0.8, -rd * 0.5 + 1.0], facing: 0 },
        ],
        [
          { id: "front_door", kind: "hinged", zone: "main_room", wall: "back", state: "closed", glass: category === "office" },
          { id: "inner_door", kind: "hinged", zone: "main_room", wall: "right", state: "open", glass: false },
        ],
      );
    }

    case "roof": {
      const rw = Math.max(12.0, wScale * 0.85), rd = Math.max(10.0, dScale * 0.9);
      return tpl(
        [{ id: "roof_deck", kind: "roof", outdoor: true, w: rw, d: rd, tex: "concreteFloor", at: [0, 0] }],
        [
          { id: "roof_access", kind: "door", pos: [-rw * 0.35, -rd * 0.5 + 1.2], facing: 0 },
          { id: "ladder_edge", kind: "ladder", pos: [rw * 0.48, 0.5], facing: -1.57 },
          { id: "hero", kind: "hero", pos: [-1.2, 1.4], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [-rw * 0.3, -rd * 0.5 + 2.2], facing: 0 },
        ],
        [{ id: "bulkhead_door", kind: "hinged", zone: "roof_deck", wall: "back", state: "open", glass: false }],
      );
    }

    case "dock_water": {
      const dw = Math.max(14.0, wScale), dd = Math.max(11.0, dScale);
      return tpl(
        [{ id: "quayside", kind: "dock_water", outdoor: true, w: dw, d: dd, tex: "concreteFloor", at: [0, 0] }],
        [
          { id: "canal_basin", kind: "water", pos: [0, -dd * 0.28], facing: 0, size: [dw * 0.92, dd * 0.42] },
          { id: "quay_ladder", kind: "ladder", pos: [2.4, -dd * 0.05], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.8, 2.2], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [2.2, 2.4], facing: -1.57 },
        ],
        [],
      );
    }

    case "park":
    case "parking":
    case "yard":
    case "street": {
      const sw = Math.max(16.0, wScale * 1.1), sd = Math.max(12.0, dScale * 1.1);
      return tpl(
        [{ id: category === "street" ? "street_block" : category, kind: category, outdoor: true, w: sw, d: sd, tex: "concreteFloor", at: [0, 0] }],
        [
          { id: "entry", kind: "door", pos: [-3.5, -sd * 0.35], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.6, 1.8], facing: 1.57 },
          { id: "threat", kind: "threat", pos: [4.2, 1.5], facing: -1.57 },
        ],
        [],
      );
    }

    default: {
      const dw = Math.max(10.0, wScale * 0.7), dd = Math.max(8.0, dScale * 0.85);
      return tpl(
        [
          { id: "main", kind: "room", w: dw, d: dd, tex: "concreteFloor", openSide: "front", at: [0, 0] },
          { id: "annex", kind: "corridor", w: 4.8, d: dd * 0.75, tex: "linoleum", at: [dw * 0.5 + 2.4, 0] },
        ],
        [
          { id: "entry", kind: "door", pos: [0, -dd * 0.5 + 0.9], facing: 0 },
          { id: "hero", kind: "hero", pos: [-1.0, 1.2], facing: 3.14 },
          { id: "threat", kind: "threat", pos: [1.0, -dd * 0.5 + 1.2], facing: 0 },
        ],
        [
          { id: "main_door", kind: "hinged", zone: "main", wall: "back", state: "ajar", glass: true },
          { id: "annex_door", kind: "hinged", zone: "main", wall: "right", state: "open", glass: false },
        ],
      );
    }
  }
}

/**
 * Enrich a layout (from Đ3 script or synthesized) with Atlas metadata and 2D zone adjacency hints.
 */
export function enrichLayout(layout, { place = "", look = "", bar = "", atlasSite = null } = {}) {
  const hasExplicitZones = Array.isArray(layout?.zones) && layout.zones.length > 0;
  const hasIndoorZones = hasExplicitZones && layout.zones.some((z) => !z.outdoor);
  const { category, outdoor } = classifyPlace(place, look, bar, atlasSite, hasIndoorZones);
  const base = hasExplicitZones
    ? { ...layout, category: layout.category || category, outdoor: layout.outdoor ?? outdoor }
    : synthesizeLayout(place, look, bar, atlasSite);
  return { ...base, atlas: atlasSite };
}
