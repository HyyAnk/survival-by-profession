// Resolves real World Atlas / City Kit anchors (entrance, back_door, loading, pavementSpot) from city.js
// so interior sets in S3 connect flush onto the real street outside instead of a dark void.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../../lib/common.mjs";

const KIT_DIR = path.join(ROOT, "channel", "atlas", "kit");
const LAYOUTS_DIR = path.join(ROOT, "channel", "atlas", "build", "layout");
const ENGINE_CITY = pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "city.js")).href;

const _cityCache = new Map();
const _modelCache = new Map();
let _palette = null;

function getPalette() {
  if (!_palette) _palette = readJson(path.join(KIT_DIR, "palette.json"), { slots: {}, themes: {} });
  return _palette;
}

async function loadKitForLayout(layout) {
  const needed = new Set((layout.place || []).map((p) => p.m).filter(Boolean));
  const LIB = {};
  for (const id of needed) {
    if (_modelCache.has(id)) {
      const mod = _modelCache.get(id);
      if (mod) LIB[id] = mod;
      continue;
    }
    const f = path.join(KIT_DIR, "models", `${id}.mjs`);
    let mod = null;
    if (fs.existsSync(f)) {
      try {
        mod = await import(pathToFileURL(f).href);
      } catch {
        mod = null;
      }
    }
    _modelCache.set(id, mod);
    if (mod) LIB[id] = mod;
  }
  return { LIB, palette: getPalette() };
}

async function loadPreparedCity(layoutName) {
  if (_cityCache.has(layoutName)) return _cityCache.get(layoutName);
  const file = path.join(LAYOUTS_DIR, `${layoutName}.json`);
  if (!fs.existsSync(file)) {
    _cityCache.set(layoutName, null);
    return null;
  }
  const layout = readJson(file);
  const [{ createCity }, kit] = await Promise.all([import(ENGINE_CITY), loadKitForLayout(layout)]);
  const city = createCity({
    layout,
    kit,
    toonGrad: null,
    signs: false,
    horizon: null,
    terrainShade: false,
    landTrees: false,
    landRocks: false,
    waterReflect: false,
  });
  city.prepare();
  const entry = { layoutName, layout, city };
  _cityCache.set(layoutName, entry);
  return entry;
}

const PREFERRED_MODELS = {
  supermarket: ["shopfront_walkup"],
  office: ["office_midrise", "office_tower", "shopfront_walkup"],
  residential: ["rowhouse", "detached_house", "residential_tower", "@house", "@block"],
  police_station: ["@landmark", "office_midrise", "shopfront_walkup"],
  hospital: ["@landmark", "office_midrise", "shopfront_walkup"],
  fire_station: ["@landmark", "office_midrise", "gas_station"],
  school: ["@landmark", "office_midrise", "parish_church"],
  warehouse: ["office_midrise", "gas_station", "@block", "@shed"],
};

function scoreAnchor(a, { lotId, origin, category, wantName }) {
  let s = 0;
  if (lotId && a.lot === lotId) s += 1000;
  if (a.name === wantName) s += 200;
  else if (a.name === "entrance") s += 120;
  else if (a.name === "back_door" || a.name === "loading") s += 60;
  else s -= 200;
  if (a.model === "parking_lot" || a.model === "pocket_park") s -= 300;
  const prefs = PREFERRED_MODELS[category] || [];
  const pIdx = prefs.indexOf(a.model);
  if (pIdx >= 0) s += 150 - pIdx * 25;
  const d = Math.hypot(a.pos[0] - origin[0], a.pos[2] - origin[1]);
  s -= d * 0.5;
  return s;
}

/**
 * Resolve the city building/street anchor for a scene's Atlas site.
 * Returns null if the layout is unavailable or has no matching anchor.
 */
export async function resolveCityAnchor({ atlasSite, category = "", outdoor = false, wantDoorKind = null } = {}) {
  const cl = atlasSite?.cityLayout;
  if (!cl?.layout) return null;
  const loaded = await loadPreparedCity(cl.layout);
  if (!loaded) return null;
  const { city } = loaded;
  const origin = cl.origin || [0, 0];

  if (outdoor) {
    const spot = category === "street" ? city.pavementSpot({ near: origin }) : null;
    const ox = spot ? Math.round(spot.pos[0] * 100) / 100 : origin[0];
    const oz = spot ? Math.round(spot.pos[1] * 100) / 100 : origin[1];
    const roadLine = spot?.road?.line
      ? spot.road.line.map(([rx, rz]) => [Math.round((rx - ox) * 100) / 100, Math.round((rz - oz) * 100) / 100])
      : null;
    return {
      layout: cl.layout,
      outdoor: true,
      origin: [ox, oz],
      roadName: spot?.road?.name || atlasSite.nearestRoad?.name || null,
      roadCentre: spot ? [Math.round((spot.centre[0] - ox) * 100) / 100, Math.round((spot.centre[1] - oz) * 100) / 100] : null,
      roadWidth: spot?.road?.w || null,
      roadLine,
      facingDeg: spot ? ((Math.atan2(spot.dir[0], spot.dir[1]) * 180) / Math.PI + 360) % 360 : 0,
      omit: null,
    };
  }

  const anchors = city.anchors || [];
  if (!anchors.length) return null;
  const wantName = wantDoorKind === "roller" ? "loading" : "entrance";
  const lotId = atlasSite.lotId || null;
  const pool = lotId && anchors.some((a) => a.lot === lotId)
    ? anchors.filter((a) => a.lot === lotId)
    : anchors.filter((a) => Math.hypot(a.pos[0] - origin[0], a.pos[2] - origin[1]) <= 160);
  if (!pool.length) return null;

  const ranked = [...pool].sort(
    (a, b) => scoreAnchor(b, { lotId, origin, category, wantName }) - scoreAnchor(a, { lotId, origin, category, wantName })
  );
  const best = ranked[0];
  if (!best) return null;

  const fRad = ((best.facing || 0) * Math.PI) / 180;
  const nx = Math.sin(fRad);
  const nz = Math.cos(fRad);
  // City Kit anchors sit 0.9 m outside the door face along `facing`
  const threshold = [
    Math.round((best.pos[0] - nx * 0.9) * 1000) / 1000,
    best.pos[1],
    Math.round((best.pos[2] - nz * 0.9) * 1000) / 1000,
  ];

  const omit = best.placeIdx != null
    ? { places: [best.placeIdx] }
    : best.massIdx != null
      ? { mass: [best.massIdx] }
      : best.lot
        ? { lots: [best.lot] }
        : null;

  return {
    layout: cl.layout,
    outdoor: false,
    anchor: best,
    anchorName: best.name,
    lot: best.lot || lotId,
    model: best.model,
    sign: best.sign || null,
    threshold,
    facingDeg: best.facing || 0,
    doorSize: best.door || [1.2, 2.3],
    omit,
  };
}
