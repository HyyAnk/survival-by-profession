// H3 city loader (W7, docs/world-loader.md): a city layout (sbp-city-layout v1) → one three.js group with
//   - the ground: lot fills, pavements and carriageways as flat ribbons (one mesh per colour),
//   - the buildings and street pieces of the City Kit, merged per TILE and per colour, at three levels of detail
//     (near / mid / far = kit LOD 0 / 1 / 2) chosen by the camera's distance — a tile builds a level the first time it
//     is needed (prepare() builds all that a camera needs at once: use it before a still or a render frame),
//   - massing stand-ins where no model exists yet (towers, blocks, houses, landmarks),
//   - colliders (oriented boxes) and named anchors (entrances…) in world metres, for the director,
//   - the city atmosphere (fog + far plane) for scenes at city scale.
// Pure engine code: no fetch except loadCityKit(); the layout is passed in.
import * as THREE from "../vendor/three.module.js";
import { buildModel, meshBySlotN, resolvePalette, hash32 } from "../../atlas/kit/kit.mjs";
import { station, widthAt, walkProfile } from "./street-section.js";
import { applyFrontage, entranceBoxes } from "./city-frontage.js";
import { finishFrontage, streetMaterial } from "./street-finish.js";
import { createStreetLighting } from "./street-lightmap.js";
import { pickupSign, furnitureBoxes } from "./street-wayfinding.js";
import { renderJunction } from "./junctions/render.js";
import { containerRibs } from "./maritime/freight.js";
import { buildHarbor } from "./maritime/harbor.js";
import { reserveDecks } from "./waterfront/conditions.js";
import { chartLayout } from "./maritime/chart.js";
import { createGround } from "./city-ground.js";
import { createFarCity } from "./city-far.js";
import { createLayoutLamps, isWindowWall } from "./city-layout-lights.js";
import { createPaint, createTufts } from "./city-paint.js";
import { resolveDisaster, generateDisasterPlacements } from "./city-disaster.js";
import { StreetDetail, streetDetail, tileColors } from "./city-disaster-lod.js";
import { districtHaze } from "./city-disaster-sky.js";
import { patchSurfaceDamage } from "./city-surface-damage.js";
import { createRegions } from "./city-disaster-regions.js";
import { structureHistory, buildingSeed, smokeSources } from "./city-disaster-buildings.js";
import { collapseStoreys } from "./city-collapse.js";
import { burnBatch, patchFireSkin } from "./city-fire-skin.js";
import { patchWeathering, weatheringSlot } from "./city-weathering.js";
import { exposedMetal, patchPatina } from "./city-patina.js";
import { reclamation, weedField } from "./city-overgrowth.js";
import { tracePolicy } from "./city-trace-state.js";
import { traceMaterials } from "./city-trace-material.js";
import { facadeTraces, attachTraces, shardSites } from "./city-trace-facade.js";
import { patchRoadTraces, streetSurfaces } from "./city-trace-road.js";

import { createTraffic } from "./city-traffic.js";
import { projectedScale, districtLevel } from "./city-districts.js";
import { cityTowers, dressRoof } from "./city-rooftop.js";
import { patchArchitecture } from "./city-glazing.js";
import { createTileStream, warmRoute } from "./city-stream.js";

const DISASTER_VEHICLES = new Set(["car", "pickup", "van", "bus", "truck", "emergency", "military"]);

/** Load the City Kit modules + palette (browser). base = URL of channel/atlas/kit/ (ends with '/'). */
export async function loadCityKit(base) {
  const json = async (f) => (await fetch(base + f)).json();
  const [wanted, items, palette] = await Promise.all([json("wanted.json"), json("items.json").catch(() => ({ models: [] })), json("palette.json")]);
  const LIB = {}, built = await builtModels(base);   // a built composition lists its model files (no 404s for models not made yet)
  const wantedIds = new Set(wanted.models.map((w) => w.id));
  const extraIds = (items.models || []).filter((m) => DISASTER_VEHICLES.has(m.id) && !wantedIds.has(m.id));
  await Promise.all([...wanted.models, ...extraIds].filter((w) => !built || built.has(w.id)).map(async (w) => { try { LIB[w.id] = await import(`${base}models/${w.id}.mjs`); } catch { /* not built yet */ } }));
  return { LIB, palette };
}

/** The model ids a staged kit holds (models/index.json, written by the H3 build), or null to try every catalog id. */
export async function builtModels(base) {
  try { const r = await fetch(`${base}models/index.json`); if (!r.ok) return null; return new Set(await r.json()); } catch { return null; }
}

const GROUND_SLOT = { paved: "concrete", yard: "grass", park: "grass", plaza: "sidewalk" };
const GLOW_SLOTS = new Set(["glass", "glass_shop", "lamp_glow"]);   // night glow (sky.js); glass_dark stays dark
const Y = { base: -0.08, lot: -0.04, walk: 0.0, road: 0.02, line: 0.035 };   // ≥ 20 mm between ground layers (no z-fighting)

/**
 * @param {object} o
 * @param {object} o.layout   sbp-city-layout v1
 * @param {object} o.kit      { LIB, palette } from loadCityKit
 * @param {THREE.Texture} o.toonGrad  the engine's toon gradient (materials.js makeToonGradient)
 * @param {number} [o.tile=150]       tile size (m)
 * @param {number[]} [o.lodDist=[230, 650]]  near → mid → far switch distances (m, camera to the tile's nearest point)
 * @param {boolean} [o.signs=true]    print the name boards (canvas text, near level only)
 * @param {boolean} [o.massGlow=false] sky-driven windows and distant lamp sprites in the main layout
 * @param {Array} [o.noInk]           planes the outline pass must skip (the composer's excludeFromOutline list)
 * @param {Array} [o.clear]           [[x, z, r]] layout metres: street pieces inside these circles are left out
 * @param {Array} [o.paving]          Stage slabs in layout metres. Only suppress ground tufts.
 * @param {object} [o.omit]           { places?: number[], mass?: number[], lots?: string[], near?: [[x, z, r]] } host buildings omitted
 */
export function createCity({ layout, kit, toonGrad, tile = 150, lodDist = layout.lodDist ?? [230, 650], signs = true, noInk = [], clear = [], paving = [], omit = null, stage = null, horizon = undefined, massGlow = false, look = "flat", terrainShade = true, terrainFile = null, landTrees = true, landRocks = true, waterReflect = true, disaster = null, farCity = null, farGlow = massGlow, farTraffic = true, traffic = false, aerial = false }) {
  const { LIB, palette } = kit, CITY = layout.city;
  const D = resolveDisaster(disaster);
  const origin = stage?.at || [0, 0];
  const traces = tracePolicy(D, CITY, origin);
  const traceMats = traces ? traceMaterials(D.seed) : null;
  const recovery = reclamation(D);
  const weathering = D?.aging && D.day > 0 && (D.decay > 0 || D.weeds > 0);
  const blackout = D?.blackout === true;
  const regionAt = D?.day ? createRegions(layout, D) : null;
  const powerAt = D?.regionalPower ? at => regionAt(at).powered : null;
  const nightFacades = massGlow && !blackout;
  const group = new THREE.Group(); group.name = `city:${CITY}`;
  const fireTime = { value: 0 };
  const mats = new Map();
  const glow = new Map();   // material key (hex) -> "glass" | "glass_shop" | "lamp_glow": windows and lamps sky.js lights at night
  // look "painted" (opt-in look test 2026-12-10, city-paint.js): grass / soil / paving / tree crowns get painterly shaders,
  // keyed "<hex>~p:<kind>" — every other colour stays the flat toon material
  const paint = look === "painted" ? createPaint({ toonGrad, decay: D?.decay ?? 0, growth: recovery?.growth }) : null;
  let shade = null;   // terrain-shade.js (opt-in `terrainShade`): every city material takes the land's shadows + hollows
  const toon = (hex, vc = false, lot = false) => {
    const k = hex + (vc ? ":vc" : "") + (lot && layout.streetFinish ? ":lot" : "");
    if (!mats.has(k)) {
      if (hex.includes("~street:")) mats.set(k, streetMaterial(hex.split("~street:")[1], hex.split("~")[0], toonGrad, hex.includes("~off") ? street.unpowered : street.lighting));
      else if (paint && hex.includes("~p:")) mats.set(k, paint.material(hex, vc));
      else if (hex.endsWith("~clear")) mats.set(k, new THREE.MeshToonMaterial({ color: hex.split("~")[0], gradientMap: toonGrad, transparent: true, opacity: 0.42, depthWrite: false }));
      else mats.set(k, new THREE.MeshToonMaterial({ color: hex.split("~")[0], gradientMap: toonGrad, vertexColors: vc }));
      if (hex.endsWith("~fire")) patchFireSkin(mats.get(k), fireTime);
      if (hex.includes("~pane") || hex.includes("~deck")) patchArchitecture(mats.get(k), hex.includes("~deck"));
      if (hex.endsWith("~weather")) patchWeathering(mats.get(k), D, CITY);
      if (hex.endsWith("~rust")) patchPatina(mats.get(k), "rust", recovery.rust, D, CITY);
      if (recovery?.vines && (hex.endsWith("~weather") || hex.endsWith("~fire"))) {
        patchPatina(mats.get(k), hex.endsWith("~fire") ? "ruin" : "ivy", recovery.vines, D, CITY);
      }
      const layers = hex.match(/~trace(\d+)/);
      if (layers) traceMats.facade(mats.get(k), Number(layers[1]));
      shade?.patch(mats.get(k));
    }
    return mats.get(k);
  };
  const base = resolvePalette(palette, CITY, 1);
  const stats = { tiles: 0, built: [0, 0, 0], placements: layout.place.length, massing: layout.mass.length, tris: [0, 0, 0], missing: {} };

  // ---------- ground (W6: draped on the atlas terrain, with water, road decks and the land to the horizon) ----------
  // the ground's flat fills (lots, aprons): its grass / soil / paving colours take the painted kinds on world axes
  const paintHex = paint ? new Map([[base.grass, "grass"], [base.soil, "soil"], [base.concrete, "pave"], [base.sidewalk, "pave"]]) : null;
  const groundToon = paint ? Object.assign((hex, vc = false, lot = false) => toon(!vc && paintHex.has(hex) ? `${hex}~p:${paintHex.get(hex)}:w` : hex, vc, lot), { paint }) : toon;
  layout = reserveDecks(chartLayout(layout));
  const G = createGround({
    layout, toon: groundToon, toonGrad, stage, noInk, terrainShade, terrainFile, landTrees, landRocks, waterReflect, ...(horizon !== undefined ? { horizon } : {}),
    bridgeKit: LIB.bridge_kit ? { mod: LIB.bridge_kit, buildModel } : null,   // docs/bridges.md step 4: bridges from the City Kit model
    disaster: powerAt ? { ...D, powerAt } : D,
    colors: { base: base.concrete, lot: (g) => base[GROUND_SLOT[g] || "concrete"], walk: base.sidewalk, road: base.asphalt, line: base.line || "#e8e2c8", water: base.water || "#6f93a6", bed: base.soil || "#6e6250", deck: base.concrete, metalDark: base.metal_dark || "#4b5357", trim: base.trim || "#3a3f42", stone: base.stone || "#a39c8e", lampGlow: base.lamp_glow || "#f6e8b0" },
  });
  const junction = layout.junction ? renderJunction(layout, G, toon, LIB, base, D) : null;
  const docks = layout.maritime ? buildHarbor(layout,G,toon,base,D) : null;
  if (docks) { group.add(docks.group); stats.maritime = docks.stats; }
  const ground = G.group; group.add(ground);
  patchRoadTraces(ground, D, CITY, origin, layout.roads);
  shade = G.shade; if (shade) for (const m of mats.values()) shade.patch(m);
  const { heightAt, surfaceAt } = G;
  // the far city (city-far.js, owner 2026-12-10): every atlas lot round the layout, out to the horizon, as plain massing —
  // a high camera sees whole cities instead of the layout's island on grey land. farCity = the baked file { meta, bytes }.
  const far = farCity?.meta && horizon !== null && layout.terrain ? createFarCity({ data: farCity, layout, disaster: D, regionAt, heightAt, waterAt: G.waterAt, toon, palette, ringHeight: G.ringHeight, noInk, glow, lights: farGlow && !blackout, traffic: farTraffic && !blackout && (!D?.day || (D.elapsedHours < 12 && D.density.traffic > 0)) }) : null;
  if (far) { group.add(far.group); stats.far = far.stats; }
  const baseY = new Map();   // placement idx -> the height its base stands at (the lowest corner: never floats)
  // a corner standing over the water (a lot the planner's smoother coast let poke past a quay) never pulls a base down
  const landH = (x, z) => { const h = heightAt(x, z), w = G.waterAt(x, z); return w && h < w.level ? Infinity : h; };
  const footY = (pl, r) => {
    if (baseY.has(pl.idx)) return baseY.get(pl.idx);
    if (pl.y0 != null) { baseY.set(pl.idx, pl.y0); return pl.y0; }   // a bridge piece: its own base (the river bed / the ramp foot)
    let y = surfaceAt(pl.at[0], pl.at[1]);
    if (!pl.prop && r?.bbox) {
      const th = (pl.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), B = r.bbox;
      for (const [x, z] of [[B.min[0], B.min[2]], [B.max[0], B.min[2]], [B.max[0], B.max[2]], [B.min[0], B.max[2]]]) { const [wx, wz] = rotXZ(x, z, c, s); y = Math.min(y, landH(wx + pl.at[0], wz + pl.at[1])); }
    }
    baseY.set(pl.idx, y); return y;
  };

  // ---------- tiles ----------
  const tiles = new Map();
  const tileOf = (x, z) => `${Math.floor(x / tile)},${Math.floor(z / tile)}`;
  const getTile = (key) => {
    if (!tiles.has(key)) {
      const [i, j] = key.split(",").map(Number);
      const t = { key, x0: i * tile, z0: j * tile, items: [], mass: [], levels: [null, null, null], shown: -1, group: new THREE.Group() };
      t.group.name = `tile:${key}`; group.add(t.group); tiles.set(key, t); stats.tiles++;
    }
    return tiles.get(key);
  };
  const cleared = (pl) => (pl.prop || pl.disaster) && clear.some(([x, z, r]) => Math.hypot(pl.at[0] - x, pl.at[1] - z) < r);
  const ST = G.streets, off = (stats.offStreet = { mass: 0, massCut: 0, massPieces: 0, place: 0, props: 0 });
  const onCarriageway = (P) => {
    if (!ST) return false;
    let n = 0, hit = 0; const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x += 1) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z += 1) if (inPolyXZ(x, z, P)) { n++; if (ST.inRoad(x, z)) hit++; }
    return hit >= 3 || (n > 0 && hit / n > 0.03);
  };
  const omitPlaces = new Set(omit?.places || []);
  const omitMass = new Set(omit?.mass || []);
  const omitLots = new Set(omit?.lots || []);
  const omitNear = omit?.near || [];
  const isOmittedPlace = (pl, idx) => {
    if (pl.submerged || pl.obsoleteFrontage) return true;
    if (pl.bridge) return false;
    if (pl.noParking || omitPlaces.has(idx)) return true;
    if ((!pl.prop || omit?.siteProps) && pl.lot && omitLots.has(pl.lot)) return true;
    if (!pl.prop && omitNear.some(([x, z, r]) => Math.hypot(pl.at[0] - x, pl.at[1] - z) < r)) return true;
    return false;
  };
  const { levels: buildingDamage, fires } = structureHistory(layout, D, regionAt, origin);
  const dis = D ? generateDisasterPlacements({
    layout, streets: ST, waterAt: G.waterAt,
    onDeck: G.bridgeKit?.walkAt ? (x, z) => !!G.bridgeKit.walkAt(x, z) : () => false,
    disaster: D, clear, origin, buildingDamage, regionAt, isOmittedPlace,
  }) : { skipIdx: new Set(), items: [], stats: null };
  if (dis.stats) {
    const buildings = [0, 0, 0];
    for (const level of buildingDamage.values()) buildings[level - 1]++;
    const totalLamps = layout.place.filter(pl => pl.m === "street_kit" && pl.p?.piece === "lamp").length;
    const activeFires = [...fires.values()].filter(f => f.active).length;
    stats.disaster = { ...dis.stats, buildings, fireReached: fires.size, activeFires, poweredLamps: 0, totalLamps };
  }
  const disasterFx = { burns: [], poles: [], beacons: [] };
  if (D && D.day > 0) {
    const [fxOx, fxOz] = stage?.at || [0, 0];
    const d2Ox = (x, z) => Math.hypot(x - fxOx, z - fxOz);
    const poleCands = [], beaconCands = [];
    for (const pl of dis.items) {
      const d = d2Ox(pl.at[0], pl.at[1]);
      if (pl.m === "apocalypse_infra" && pl.p?.piece === "fallen_pole" && d <= 220 && !blackout && (!powerAt || powerAt(pl.at))) {
        const th = ((pl.rot || 0) * Math.PI) / 180, cp = Math.cos(th), sp = Math.sin(th);
        const wx = 0.16 * cp + 1.45 * sp, wz = -0.16 * sp + 1.45 * cp;
        const yP = surfaceAt(pl.at[0] + wx, pl.at[1] + wz);
        poleCands.push({ x: pl.at[0] + wx, y: (Number.isFinite(yP) ? yP : 0) + 0.14, z: pl.at[1] + wz, seed: pl.p.seed ?? pl.idx, d });
      } else if (
        pl.p?.state !== "burnt" && d <= 220 &&
        (pl.m === "emergency" || (pl.m === "car" && pl.p?.variant === "police") || (pl.m === "van" && pl.p?.variant === "ambulance"))
      ) {
        const yV = surfaceAt(pl.at[0], pl.at[1]);
        const roofH = pl.m === "car" ? 1.56 : 2.18;
        beaconCands.push({ x: pl.at[0], y: (Number.isFinite(yV) ? yV : 0) + roofH, z: pl.at[1], rot: pl.rot || 0, variant: pl.p?.variant, seed: pl.p?.seed ?? pl.idx, d });
      }
    }
    poleCands.sort((a, b) => a.d - b.d);
    beaconCands.sort((a, b) => a.d - b.d);
    disasterFx.poles = poleCands.slice(0, 8);
    disasterFx.beacons = beaconCands.slice(0, 5);
  }
  if (D?.day) {
    const local = smokeSources(layout, D, fires, origin, surfaceAt, isOmittedPlace, 24);
    disasterFx.burns = local.concat(far?.smoke ?? []);
    disasterFx.haze = districtHaze(layout, fires, surfaceAt, isOmittedPlace);
    stats.disaster.hazeDistricts = disasterFx.haze.length;
    stats.disaster.smokeSites = local.length;
    stats.disaster.distantSmokeSites = far?.smoke.length ?? 0;
  }
  const isOmittedMass = (ms, idx) => {
    if (omitMass.has(idx)) return true;
    if (ms.lot && omitLots.has(ms.lot)) return true;
    if (omitNear.length) {
      const c = centroid(ms.poly);
      if (omitNear.some(([x, z, r]) => Math.hypot(c[0] - x, c[1] - z) < r)) return true;
    }
    return false;
  };
  if (traces && LIB.shopfront_walkup) {
    const sites = shardSites(layout.place, traces, origin, clear, isOmittedPlace, buildingDamage, pl => {
      try {
        const r = buildModel(LIB.shopfront_walkup, { ...pl.p, city: CITY }, 0, LIB);
        return pl.frontage ? applyFrontage(r, pl) : r;
      }
      catch { stats.missing["shopfront (shards)"] = (stats.missing["shopfront (shards)"] || 0) + 1; return null; }
    });
    traceMats.pavement(streetSurfaces(ground).pavement?.material, sites);
  }
  layout.place.forEach((pl, idx) => {
    if (dis.skipIdx.has(idx)) return;
    if (isOmittedPlace(pl, idx)) { stats.omitted = (stats.omitted || 0) + 1; return; }
    if (cleared(pl)) { stats.cleared = (stats.cleared || 0) + 1; return; }
    if (pl.prop && ST && pl.p?.piece !== "car" && [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([dx, dz]) => ST.inRoad(pl.at[0] + dx, pl.at[1] + dz))) { off.props++; return; }   // on it, or within 0.6 m
    if (dis.stats && pl.m === "street_kit" && pl.p?.piece === "lamp" && !blackout &&
        (powerAt ? powerAt(pl.at) : D.blackout !== "partial")) stats.disaster.poweredLamps++;
    getTile(tileOf(pl.at[0], pl.at[1])).items.push({ ...pl, idx });
  });
  for (const pl of dis.items) {
    getTile(tileOf(pl.at[0], pl.at[1])).items.push(pl);
  }
  // bridge pieces (city-bridge-kit.js via city-ground): placements with their own base height and colliders
  // each piece is its own tile with its full extent (a 400 m bridge must not hide or drop LOD with the 150 m cell at its centre)
  (G.bridgeKit?.place || []).forEach((pl, n) => {
    const a = (pl.rot * Math.PI) / 180, ux = Math.cos(a), uz = -Math.sin(a), L = (pl.p.piece === "pylon" ? pl.p.w : pl.len || pl.p.w) / 2 + 10, W = 45;
    const ex = Math.abs(ux) * L + Math.abs(uz) * W, ez = Math.abs(uz) * L + Math.abs(ux) * W, key = `bridge:${n}`;
    const t = { key, x0: pl.at[0] - ex, z0: pl.at[1] - ez, x1: pl.at[0] + ex, z1: pl.at[1] + ez, items: [{ ...pl, idx: 1e6 + n }], mass: [], levels: [null, null, null], shown: -1, group: new THREE.Group() };
    t.group.name = `tile:${key}`; group.add(t.group); tiles.set(key, t); stats.tiles++;
  });
  layout.mass.forEach((ms, idx) => {
    if (isOmittedMass(ms, idx)) { stats.omitted = (stats.omitted || 0) + 1; return; }
    let polys = [ms.poly];
    if (onCarriageway(ms.poly)) {
      polys = ST.cutRoad ? ST.cutRoad(ms.poly) : [];
      if (polys.length) { off.massCut++; off.massPieces += polys.length; } else off.mass++;
    }
    for (const poly of polys) { const c = centroid(poly); getTile(tileOf(c[0], c[1])).mass.push({ ...ms, poly, idx }); }
  });
  const street = layout.streetFinish ? createStreetLighting(layout.streetFinish, ground, tiles, buildingDamage, D?.blackout, powerAt) : null;
  patchSurfaceDamage(ground, D, dis.items, clear, layout.size_m);
  const lamps = nightFacades && (powerAt || D?.blackout !== "partial") && LIB.street_kit ? createLayoutLamps(tiles, surfaceAt, powerAt) : null;
  if (lamps) { group.add(lamps.group); noInk.push(lamps.group); }
  const offRoad = new Map();   // placement idx -> its footprint is on a carriageway (decided once, at the first LOD built)
  const placeOnRoad = (pl, r, c, s) => {
    if (pl.prop || pl.bridge || pl.disaster || !r.bbox) return false;
    if (!offRoad.has(pl.idx)) {
      const B = r.bbox, P = [[B.min[0], B.min[2]], [B.max[0], B.min[2]], [B.max[0], B.max[2]], [B.min[0], B.max[2]]].map(([x, z]) => { const [wx, wz] = rotXZ(x, z, c, s); return [wx + pl.at[0], wz + pl.at[1]]; });
      const v = onCarriageway(P); offRoad.set(pl.idx, v); if (v) off.place++;
    }
    return offRoad.get(pl.idx);
  };

  // a parked car sits on its four wheels: the plane through the ground under them (a kerb, a dropped kerb, a slope), lifted by
  // the plane's twist so no wheel sinks — was the ground at the car's centre (2026-12-10: 59 of 2721 BEL_downtown cars sank
  // 0.14 m into the pavement, 44 floated). tilt = the model-axes slope [dy/dx, dy/dz] (a shear: ≤ ~5°).
  const carSeat = (pl, B, c, s) => {
    if (seatCache.has(pl.idx)) return seatCache.get(pl.idx);
    const bw = B.max[0] - B.min[0], bd = B.max[2] - B.min[2], alongZ = bd > bw;
    const ax = Math.max(0.4, bw / 2 - (alongZ ? 0.15 : 0.8)), az = Math.max(0.4, bd / 2 - (alongZ ? 0.8 : 0.15));
    const cx = (B.min[0] + B.max[0]) / 2, cz = (B.min[2] + B.max[2]) / 2;
    const h = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, k]) => { const [wx, wz] = rotXZ(cx + i * ax, cz + k * az, c, s); return surfaceAt(wx + pl.at[0], wz + pl.at[1]); });
    let out = null;
    if (h.every(Number.isFinite)) {
      const tx = (h[0] + h[1] - h[2] - h[3]) / (4 * ax), tz = (h[0] - h[1] + h[2] - h[3]) / (4 * az), tw = Math.abs(h[0] - h[1] - h[2] + h[3]) / 4;
      const yc = (h[0] + h[1] + h[2] + h[3]) / 4 + tw - tx * cx - tz * cz;   // the plane at the model origin, lifted by the twist
      out = { y: yc, tilt: Math.abs(tx) + Math.abs(tz) > 1e-4 ? [tx, tz] : null };
    }
    seatCache.set(pl.idx, out); return out || {};
  };
  const seatCache = new Map();
  const colliders = [...G.shoreColliders, ...(docks?.colliders || []), ...(junction?.colliders || []), ...(G.bridgeKit?.colliders || []), ...(G.tunnelColliders || []), ...(G.streets?.posts || [])], anchors = [], seenColl = new Set();   // a bridge's own colliders (railings, piers, towers, lamps), not its box
  const rotXZ = (x, z, c, s) => [x * c + z * s, -x * s + z * c];   // three.js rotation about +Y

  const treeSize = new Map();   // tree placement idx → { y0, bbox } (model frame), recorded as its tile is built
  const batchDisaster = D?.world === "W01" && D.day > 0;
  const details = new WeakMap();
  const stream = createTileStream(buildSteps, noInk);
  const buildLevel = stream.ensure;
  let protectedLevels = new Set();
  function* buildSteps(t, lod) {
    const burned = burnBatch(lod, !!recovery?.vines);
    const buf = new Map(); // material and visibility group → geometry streams
    const push = (hex, pos, nrm, pl, c, s, loc = false, stamps = null, tint = null) => {
      const key = pl.detail ? "detail:" + hex : hex;
      if (!buf.has(key)) buf.set(key, { hex, detail: pl.detail, pos: [], nrm: [], loc: loc ? [] : null, height: /~rust$|~weather$|~windows|~mass|~street:/.test(hex) ? [] : null });
      const B = buf.get(key), lu = pl.at[0] * c - pl.at[1] * s, lv = pl.at[0] * s + pl.at[1] * c;   // painted: the model's axes, one grid across placements that share a rotation
      if (tint) B.colors ??= [];
      if (stamps) (B.stamps ??= []).push(stamps);
      for (let i = 0; i < pos.length; i += 3) {
        const [x, z] = rotXZ(pos[i], pos[i + 2], c, s); B.pos.push(x + pl.at[0], pos[i + 1] + (pl.y || 0) + (pl.tilt ? pos[i] * pl.tilt[0] + pos[i + 2] * pl.tilt[1] : 0), z + pl.at[1]);
        const [nx, nz] = rotXZ(nrm[i], nrm[i + 2], c, s); B.nrm.push(nx, nrm[i + 1], nz);
        if (tint) B.colors.push(tint.r,tint.g,tint.b);
        if (B.height) B.height.push(pos[i + 1]);   // model metres above the foot, before terrain placement
        if (B.loc) { if (loc.length) B.loc.push(loc[(i / 3) * 2], loc[(i / 3) * 2 + 1]); else B.loc.push(pos[i] + lu, pos[i + 2] + lv); }
      }
      return B;
    };
    const solid = (color, surface, pos, nrm, at, c, s) => {
      if (!batchDisaster) return push(color + surface, pos, nrm, at, c, s);
      const batch = push("#ffffff~solid" + surface, pos, nrm, at, c, s);
      (batch.runs ??= []).push({ hex: color, end: batch.pos.length });
    };
    const lg = new THREE.Group(); lg.name = `lod${lod}`;
    let tris = 0;
    for (const pl of t.items) {
      yield;
      const mod = LIB[pl.m]; if (!mod) { stats.missing[pl.m] = (stats.missing[pl.m] || 0) + 1; continue; }
      const p = { ...(mod.meta.defaults || {}), ...pl.p, city: CITY };
      const dmgLevel = buildingDamage.get(pl.idx) || 0;
      if (dmgLevel > 0) p.damage = { level: dmgLevel, seed: hash32("damage:" + buildingSeed(pl, D, CITY)) };
      let r; try { r = buildModel(mod, p, lod, LIB); } catch (e) { stats.missing[pl.m + " (error)"] = (stats.missing[pl.m + " (error)"] || 0) + 1; continue; }
      // The continuous burn material replaces the kit's flat triangular soot decals.
      if (dmgLevel >= 2) r.parts = r.parts.filter(part => !(part.mat === "soot" && part.prim === "shape" && !part.name));
      if (dmgLevel === 3 && cityTowers.has(pl.m)) collapseStoreys(r, p.damage.seed);
      if (pl.frontage && !dmgLevel) applyFrontage(r, pl);
      if (r.joints?.length) bakeJointRest(r);
      const th = (pl.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), col = resolvePalette(palette, CITY, p.seed ?? 1);
      if (dmgLevel >= 1) {
        const sootHex = palette.slots.soot || "#2a2624", kSoot = dmgLevel === 3 ? 0.18 : dmgLevel === 2 ? 0.10 : 0.04;
        for (const sl of ["wall_a", "wall_b", "wall_c", "roof_flat", "roof_pitch"]) {
          if (col[sl]) col[sl] = "#" + new THREE.Color(col[sl]).lerp(new THREE.Color(sootHex), kSoot).getHexString();
        }
        const dryHex = palette.slots.soil || "#7a6a55";
        for (const sl of ["grass", "leaf_a", "blossom"]) {
          if (col[sl]) col[sl] = "#" + new THREE.Color(col[sl]).lerp(new THREE.Color(dryHex), 0.55).getHexString();
        }
      }
      if (placeOnRoad(pl, r, c, s)) continue;
      const y0 = footY(pl, r), at = { at: pl.at, y: y0, tilt: null, detail: batchDisaster && streetDetail(pl) };
      if (pl.prop && pl.p?.piece === "tree" && r.bbox && !(treeSize.get(pl.idx)?.lod <= lod)) treeSize.set(pl.idx, { y0, bbox: r.bbox, lod, c, s });   // treesNear(): its real crown (the nearest level seen)
      const isCar = (pl.m === "street_kit" && pl.p?.piece === "car") || (DISASTER_VEHICLES.has(pl.m) && pl.p?.state !== "overturned");
      if (isCar && r.bbox) Object.assign(at, carSeat(pl, r.bbox, c, s));   // all four wheels on the ground (half on a kerb: the car leans)
      const crown = paint && lod < 2 ? paint.crownCards(r, lod, pl.idx + 1, col) : null;   // painted: leaf cards + a dark core per leaf ball
      if (crown) for (const it of crown.items) push(it.key, it.pos, it.nrm, at, c, s, it.uv || false);
      const face = traces && lod < 2 && mod.meta.group !== "prop"
        ? facadeTraces(r.parts, traces(pl, p.damage?.level ?? 0)) : null;
      if (street && pl.finish && !dmgLevel && lod < 2) finishFrontage(r, pl, face);
      const slots = meshBySlotN(r);
      const fire = dmgLevel >= 2 && r.bbox ? {
        width: Math.max(1, p.w ?? r.bbox.max[0]-r.bbox.min[0]),
        depth: Math.max(1, p.d ?? r.bbox.max[2]-r.bbox.min[2]),
        height: Math.max(1, p.floors ? 3.4*p.floors : r.bbox.max[1]),
        seed: p.damage.seed, severe: dmgLevel === 3, active: fires.get(pl.idx)?.active,
      } : null;
      const tower = aerial && cityTowers.has(pl.m);
      if (tower && lod < 2 && !dmgLevel) dressRoof(r, p.seed ?? 1, slots);
      const dark = blackout || (powerAt && !powerAt(pl.at));
      const powerKey = dark && powerAt ? "~off" : "";
      const bare = nightFacades && !dark && lod === 2 && !pl.prop && !pl.bridge && !pl.disaster &&
        !slots.glass && !slots.glass_shop && mod.meta.group !== "prop";
      for (const [slot, { pos, nrm }] of Object.entries(slots)) {
        if (slot.includes("~street:")) { push(powerKey ? slot.replace("~street:", "~off~street:") : slot, pos, nrm, at, c, s); continue; }
        if (recovery?.rust && col[slot] && exposedMetal(pl,slot)) {
          push("#ffffff~rust",pos,nrm,at,c,s,false,null,new THREE.Color(col[slot]));
          continue;
        }
        if (fire && burned.append(slot, slots[slot], col[slot], at, c, s, fire, face?.get(slot))) continue;
        if (bare && col[slot] && isWindowWall(slot, pl.m)) {
          const key = col[slot] + "~windows" + (weathering && weatheringSlot(slot) ? "~weather" : "");
          glow.set(key, "facade");
          push(key, pos, nrm, at, c, s);
          continue;
        }
        if (crown?.skip.has(slot)) continue;
        const stamps = face?.get(slot);
        if (stamps && col[slot]) {
          const key = col[slot] + powerKey + "~trace" + stamps.length + (weathering && weatheringSlot(slot) ? "~weather" : "");
          push(key, pos, nrm, at, c, s, false, stamps);
          if (!dark && GLOW_SLOTS.has(slot)) glow.set(key, slot);
          continue;
        }
        if (tower && col[slot] && ["glass", "glass_dark", "roof_flat"].includes(slot)) {
          const deck = slot === "roof_flat";
          const key = col[slot] + powerKey + (deck ? "~deck" : "~pane") + (deck && weathering ? "~weather" : "");
          push(key, pos, nrm, at, c, s);
          if (!dark && slot === "glass") glow.set(key, slot);
          continue;
        }
        const pk = paint && col[slot] ? paint.kindOf(slot) : null;
        if (pk) push(`${col[slot]}~p:${pk}`, pos, nrm, at, c, s, pk === "pave" || pk === "soil");
        else if (weathering && !pl.prop && !pl.bridge && !pl.disaster && col[slot] && weatheringSlot(slot)) solid(col[slot], "~weather", pos, nrm, at, c, s);
        else if (slot === "water" && pl.p?.piece === "broken_hydrant") push("#54666b", pos, nrm, at, c, s);
        else if (dark && slot === "lamp_glow") push("#3e4347", pos, nrm, at, c, s);
        else if (dark && slot === "tail") push("#5e2620", pos, nrm, at, c, s);
        else if (slot === "glass_clear") push(`${col[slot] || "#cfe3ea"}~clear`, pos, nrm, at, c, s);
        else if (GLOW_SLOTS.has(slot)) push((col[slot] || "#ff00ff") + powerKey, pos, nrm, at, c, s);
        else solid(col[slot] || "#ff00ff", "", pos, nrm, at, c, s);
        if (!dark && GLOW_SLOTS.has(slot) && col[slot] && (powerAt || D?.blackout !== "partial" || slot !== "lamp_glow")) glow.set(col[slot], slot);   // sky.js lights these at night
      }
      tris += r.tris || 0;
      if (!seenColl.has(pl.idx)) {             // colliders + anchors: once per placement (the same at every LOD)
        seenColl.add(pl.idx);
        if (pl.walkBoxes) colliders.push(...furnitureBoxes(pl, y0));
        else if (pl.disaster && r.colliders?.length && pl.prop) {
          for (const cb of r.colliders) {
            const [wx, wz] = rotXZ(cb.center[0], cb.center[2], c, s);
            colliders.push({ id: `dis:${pl.idx}:${colliders.length}`, model: pl.m, center: [+(wx + pl.at[0]).toFixed(2), +(wz + pl.at[1]).toFixed(2)], half: [cb.size[0] / 2, cb.size[2] / 2], rot: th + ((cb.rotY || 0) * Math.PI) / 180, h: cb.size[1], y0: +(y0 + cb.center[1] - cb.size[1] / 2).toFixed(2) });
          }
        } else if ((!pl.prop || pl.solid) && !pl.bridge && r.bbox) {
          const B = r.bbox, cx = (B.min[0] + B.max[0]) / 2, cz = (B.min[2] + B.max[2]) / 2, [wx, wz] = rotXZ(cx, cz, c, s);
          const box = { id: `${pl.lot || "dis"}:${pl.idx}`, model: pl.m, center: [+(wx + pl.at[0]).toFixed(2), +(wz + pl.at[1]).toFixed(2)], half: [(B.max[0] - B.min[0]) / 2, (B.max[2] - B.min[2]) / 2], rot: th, h: B.max[1], y0: +y0.toFixed(2) };
          if (pl.frontage && !dmgLevel) colliders.push(...entranceBoxes(pl, box));
          else colliders.push(box);
        }
        for (const a of r.anchors || []) {
          if (a.kind === "grip" || a.kind === "point") continue;
          const [ax, az] = rotXZ(a.pos[0], a.pos[2], c, s);
          if (pl.frontage && !dmgLevel && a.name === "entrance") a.pos[1] = surfaceAt(ax + pl.at[0], az + pl.at[1]) - y0;
          anchors.push({ name: a.name, lot: pl.lot, model: pl.m, placeIdx: pl.idx, at: pl.at, rot: pl.rot, ...(pl.name ? { sign: pl.name } : {}), pos: [+(ax + pl.at[0]).toFixed(2), +(a.pos[1] + y0).toFixed(2), +(az + pl.at[1]).toFixed(2)], facing: ((a.facing || 0) + pl.rot + 360) % 360, ...(a.door ? { door: a.door } : {}) });
        }
      }
      if (pl.pickup && lod < 2) pickupSign(lg, pl, y0);
      if (lod === 0 && signs && r.signs?.length && pl.name) for (const sg of r.signs) lg.add(signPlane(sg, pl, c, s, y0));
    }
    burned.finish(lg, toon);
    for (const ms of t.mass) tris += massing(ms, lod, push);
    for (const { hex, detail, pos, nrm, loc, height, stamps, colors, runs } of buf.values()) {
      const geo = new THREE.BufferGeometry();
      const P = new Float32Array(pos);
      if (paint && lod < 2 && /~p:leaf/.test(hex)) paint.crownDisplace(P);   // painted crowns: lumpy, broken edges
      geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
      if (loc) geo.setAttribute(/~p:card/.test(hex) ? "uv" : "paintLoc", new THREE.Float32BufferAttribute(loc, 2));
      if (runs) geo.setAttribute("color", tileColors(P.length, runs));
      if (colors) geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
      if (height) {
        const attr = new THREE.Float32BufferAttribute(height, 1);
        if (colors) geo.setAttribute("patinaHeight",attr);
        if (hex.endsWith("~weather")) geo.setAttribute("weatherHeight", attr);
        if (hex.includes("~windows") || hex.endsWith("~mass") || hex.includes("~street:")) geo.setAttribute("facadeHeight", attr);
      }
      if (stamps) attachTraces(geo, stamps);
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, toon(hex, !!(colors || runs))); m.castShadow = lod < 2; m.receiveShadow = true;
      if (detail) {
        if (!details.has(lg)) { const group = new StreetDetail(); lg.add(group); details.set(lg, group); }
        details.get(lg).include(m);
      } else lg.add(m);
      if (paint && /~p:(card|core)/.test(hex)) {   // painted crowns take no ink (like the reference) but still hide what lies behind from it
        m.userData.inkMask = "veil"; noInk.push(m);
        if (/~p:card/.test(hex)) m.customDepthMaterial = paint.cardDepth();
      }
    }
    for (const child of lg.children) if (child.userData.citySign) noInk.push(child);
    stats.built[lod]++; stats.tris[lod] += tris;
    t.group.add(lg); lg.visible = false; t.levels[lod] = lg;
    return lg;
  }

  // massing stand-ins: an extruded footprint, flat roof with a parapet line, or a gable (houses)
  function massing(ms, lod, push) {
    const col = resolvePalette(palette, CITY, hash32(`${ms.lot}:${ms.idx}`));
    const freight = ms.kind === "@crate" && layout.draft;
    const wall = freight ? col["car_" + (1 + hash32(ms.lot + ms.idx) % 11)] : col[ms.slot] || col.wall_b, roof = freight ? wall : ms.roof === "gable" ? col.roof_pitch : col.roof_flat, trim = col.trim;
    const P0 = ms.poly.slice(); if (area2(P0) < 0) P0.reverse();   // CCW in x/z
    if (!baseY.has("m" + ms.idx)) { const lo = Math.min(...P0.map(([x, z]) => landH(x, z))); baseY.set("m" + ms.idx, Number.isFinite(lo) ? lo : null); }
    if (baseY.get("m" + ms.idx) == null) return;   // the whole footprint is over the water: not drawn (a street-plan lot past the shore)
    const yb = baseY.get("m" + ms.idx), id = { at: [0, 0], y: yb }, H = ms.h, gable = ms.roof === "gable" && P0.length === 4, cen = centroid(P0);
    // towers step back as they rise (2–3 tiers, deterministic per massing) so the skyline is not a row of boxes
    const tall = !gable && (ms.tiers || (H > 50 && (ms.kind === "@tower" || ms.kind === "@landmark")));
    const nT = tall ? ms.tiers || (H > 95 ? 3 : 2) : 1, cuts = nT === 3 ? [0, 0.56, 0.84, 1] : nT === 2 ? [0, 0.7 + (hash32(`t${ms.idx}`) % 10) / 100, 1] : [0, 1];
    let n = 0;
    const dm = D && D.day > 0 && D.density.damage > 0 ? hash32(`msdmg:${ms.lot || ""}:${ms.idx}:${D.seed}`) / 4294967296 : 1;
    const severity = regionAt ? regionAt(cen).damage * D.density.damage : 0;
    const msScorch = dm < .40 * severity;
    const msBurnTop = dm < .10 * severity;
    const sootCol = palette.slots.soot || "#2a2624";
    for (let k = 0; k < nT; k++) {
      const sc = 1 - 0.15 * k, P = P0.map(([x, z]) => [cen[0] + (x - cen[0]) * sc, cen[1] + (z - cen[1]) * sc]);
      const y0 = k ? H * cuts[k] : -1.2, y1 = H * cuts[k + 1], eave = gable ? H * 0.62 : y1;   // the first tier runs a little into the ground (slopes)
      const tri = [], nrm = [];
      const quadV = (a, b, ya, yb, nn) => { tri.push(a[0], ya, a[1], b[0], ya, b[1], b[0], yb, b[1], a[0], ya, a[1], b[0], yb, b[1], a[0], yb, a[1]); for (let q = 0; q < 6; q++) nrm.push(nn[0], 0, nn[1]); };
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; quadV(b, a, y0, eave, [dz / l, -dx / l]); }
      const tierWall = msBurnTop && k === nT - 1 ? "#" + new THREE.Color(wall).lerp(new THREE.Color(sootCol), 0.35).getHexString() : wall;
      push(nightFacades && (!powerAt || powerAt(cen)) ? `${tierWall}~mass` : tierWall, fixWind(tri, nrm), nrm, id, 1, 0); n += tri.length / 9;
      if (msScorch && lod < 2 && eave - Math.max(0, y0) > 8) {
        const st = [], sn = [], step = ms.kind === "@tower" || ms.kind === "@landmark" ? 3.4 : 3.1;
        for (let i = 0; i < P.length; i++) {
          if ((hash32(`msf:${ms.idx}:${k}:${i}:${D.seed}`) % 3) !== 0) continue;
          const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
          if (l < 7) continue;
          const nn = [dz / l, -dx / l], off = 0.09, u = 0.25 + (hash32(`msu:${ms.idx}:${i}`) % 50) / 100;
          const bandY = Math.ceil((Math.max(1.5, y0) + step) / step) * step;
          const ph = Math.min(eave - bandY - 0.8, 5 + (hash32(`msh:${ms.idx}:${i}`) % 8));
          if (ph < 3.0) continue;
          const bw = Math.min(l * 0.36, 4.2), cx = a[0] + dx * u + nn[0] * off, cz = a[1] + dz * u + nn[1] * off, ux = dx / l, uz = dz / l;
          // Charred blown-out window bay sitting right on the floor band + 2 tapered soot tongues rising upward
          const bL = [cx - ux * bw * 0.55, bandY + 0.35, cz - uz * bw * 0.55], bR = [cx + ux * bw * 0.55, bandY + 0.35, cz + uz * bw * 0.55];
          const bTL = [cx - ux * bw * 0.55, bandY + 2.1, cz - uz * bw * 0.55], bTR = [cx + ux * bw * 0.55, bandY + 2.1, cz + uz * bw * 0.55];
          st.push(...bR, ...bL, ...bTL, ...bR, ...bTL, ...bTR);
          for (let q = 0; q < 6; q++) sn.push(nn[0], 0, nn[1]);
          for (const [ox, kh] of [[-0.25, 1.0], [0.22, 0.72]]) {
            const tx = cx + ux * bw * ox, tz = cz + uz * bw * ox, tw = bw * 0.34, th = ph * kh;
            const tL = [tx - ux * tw, bandY + 2.0, tz - uz * tw], tR = [tx + ux * tw, bandY + 2.0, tz + uz * tw];
            const tTip = [tx + ux * tw * 0.15, bandY + 2.0 + th, tz + uz * tw * 0.15];
            st.push(...tR, ...tL, ...tTip);
            for (let q = 0; q < 3; q++) sn.push(nn[0], 0, nn[1]);
          }
        }
        if (st.length) { push(sootCol, fixWind(st, sn), sn, id, 1, 0); n += st.length / 9; }
      }
      // storey bands (near + mid): a slightly proud strip every ~3.4 m reads as floors from afar
      if (freight && lod === 0) {
        tri.length = nrm.length = 0;
        containerRibs(P, H, quadV);
        push(col.metal_dark, fixWind(tri,nrm), nrm, id, 1, 0);
        n += tri.length / 9;
      }
      if (!gable && lod < 2 && H > 9) {
        const bt = [], bn = [], step = ms.kind === "@tower" || ms.kind === "@landmark" ? 3.4 : 3.1, Q = offsetPoly(P, 0.06);
        for (let y = Math.ceil((y0 + 0.5) / step) * step; y < y1 - 1; y += step) for (let i = 0; i < Q.length; i++) {
          const a = Q[i], b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nn = [dz / l, -dx / l];
          bt.push(b[0], y, b[1], a[0], y, a[1], a[0], y + 0.35, a[1], b[0], y, b[1], a[0], y + 0.35, a[1], b[0], y + 0.35, b[1]); for (let q = 0; q < 6; q++) bn.push(nn[0], 0, nn[1]);
        }
        if (bt.length) { push(trim, fixWind(bt, bn), bn, id, 1, 0); n += bt.length / 9; }
      }
      const rt = [], rn = [];
      if (gable) {
        const e01 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), e12 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
        const [A, B, C, D] = e01 >= e12 ? P : [P[1], P[2], P[3], P[0]];   // ridge along the long side A→B
        const mAD = mid(A, D), mBC = mid(B, C), v = (q, y) => [q[0], y, q[1]], tri3 = (p, q, r) => rt.push(...p, ...q, ...r);
        tri3(v(A, eave), v(B, eave), v(mBC, H)); tri3(v(A, eave), v(mBC, H), v(mAD, H));
        tri3(v(C, eave), v(D, eave), v(mAD, H)); tri3(v(C, eave), v(mAD, H), v(mBC, H));
        tri3(v(B, eave), v(C, eave), v(mBC, H)); tri3(v(D, eave), v(A, eave), v(mAD, H));
        for (let t = 0; t < rt.length; t += 9) faceNormal(rt, t, rn, [cen[0], eave, cen[1]]);
      } else {
        const pts = P.map(([x, z]) => new THREE.Vector2(x, z));
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) { for (const i of [a, c, b]) rt.push(pts[i].x, y1, pts[i].y); rn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
      }
      push(roof, fixWind(rt, rn), rn, id, 1, 0); n += rt.length / 9;
    }
    if (!seenColl.has(`mass:${ms.idx}`)) {
      seenColl.add(`mass:${ms.idx}`);
      const bb = obbOf(P0); colliders.push({ id: `mass:${ms.idx}`, model: ms.kind, lot: ms.lot, center: bb.center, half: bb.half, rot: bb.rot, h: H, y0: +yb.toFixed(2) });
      if (ms.poly?.length >= 3 && !anchors.some((a) => a.massIdx === ms.idx)) {
        let bestMid = null, bestN = null, bestScore = -Infinity;
        let roadDir = null;
        if (!ms.front && layout.roads?.length) {
          let rd = Infinity;
          for (const r of layout.roads) {
            if (!r.walk || !r.line?.length) continue;
            for (let i = 0; i < r.line.length - 1; i++) {
              const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
              const t = Math.max(0, Math.min(1, ((cen[0] - a[0]) * dx + (cen[1] - a[1]) * dz) / l2));
              const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - cen[0], pz - cen[1]);
              if (d < rd) { rd = d; roadDir = [px - cen[0], pz - cen[1]]; }
            }
          }
        }
        const want = ms.front || roadDir;
        const wl = want ? (Math.hypot(want[0], want[1]) || 1) : 1;
        const wx = want ? want[0] / wl : 0, wz = want ? want[1] / wl : 1;
        for (let i = 0; i < P0.length; i++) {
          const a = P0[i], b = P0[(i + 1) % P0.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
          const nx = dz / l, nz = -dx / l;
          const sc = nx * wx + nz * wz;
          if (sc > bestScore) { bestScore = sc; bestMid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; bestN = [nx, nz]; }
        }
        if (bestMid && bestN) {
          anchors.push({
            name: "entrance",
            lot: ms.lot,
            model: ms.kind,
            massIdx: ms.idx,
            pos: [+(bestMid[0] + bestN[0] * 0.9).toFixed(2), +yb.toFixed(2), +(bestMid[1] + bestN[1] * 0.9).toFixed(2)],
            facing: ((Math.atan2(bestN[0], bestN[1]) * 180) / Math.PI + 360) % 360,
            door: [1.2, 2.3],
            synthetic: true,
          });
        }
      }
    }
    return n;
  }
  function signPlane(sg, pl, c, s, y0 = 0) {
    const n = { "+z": [0, 0, 1], "-z": [0, 0, -1], "+x": [1, 0, 0], "-x": [-1, 0, 0] }[sg.face];
    const SignMaterial = street && pl.frontage ? THREE.MeshToonMaterial : THREE.MeshBasicMaterial;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(sg.size[0], sg.size[1]), new SignMaterial({ map: signText(pl.frontage?.use === "landmark" ? pl.name.split(" (")[0] : pl.name, sg.size[0], sg.size[1]), transparent: true }));
    const lx = sg.center[0] + n[0] * (sg.proud / 2 + 0.015), lz = sg.center[2] + n[2] * (sg.proud / 2 + 0.015), [wx, wz] = rotXZ(lx, lz, c, s);
    pm.position.set(wx + pl.at[0], sg.center[1] + y0, wz + pl.at[1]);
    pm.rotation.y = Math.atan2(n[0], n[2]) + (pl.rot * Math.PI) / 180;
    pm.userData.citySign = true;
    return pm;
  }

  const _pos = new THREE.Vector3(), _invMat = new THREE.Matrix4(), _fr = new THREE.Frustum(), _proj = new THREE.Matrix4(), _box = new THREE.Box3(), _bmin = new THREE.Vector3(), _bmax = new THREE.Vector3();
  let tilesVersion = 0;

  function levelFor(t, camPos, scale, interactive = false) {
    const dx = Math.max(t.x0 - camPos.x, 0, camPos.x - (t.x1 ?? t.x0 + tile)), dz = Math.max(t.z0 - camPos.z, 0, camPos.z - (t.z1 ?? t.z0 + tile));
    const d = Math.hypot(dx, dz, Math.max(0, camPos.y - 40) * 0.6);
    return districtLevel(d / scale, lodDist, interactive ? t.shown : -1);
  }
  // Prepare after the far tiles have supplied their complete set of colliders.
  let population, loadingPopulation;
  function preparePopulation({ reserveStage = false, ...materials } = {}) {
    if (!D?.day || D.world !== "W01" || !stats.disaster || !(D.density.zombies || D.density.shelters || recovery?.growth)) return;
    return loadingPopulation ??= import("./city-walkers.js").then(async ({ createCityPopulation }) => {
      population = await createCityPopulation({
        layout, disaster:D, regionAt, items:dis.items, tiles, colliders, streets:ST, surfaceAt, waterAt:G.waterAt,
        clear: reserveStage ? [...clear, [...origin, 12]] : clear,
        group, ground, toonGrad, ...materials, buildingDamage, baseY, LIB, fireTime, recovery, paving, noInk,
      });
      Object.assign(stats.disaster, population.stats);
    }).catch(error => { loadingPopulation = null; throw error; });
  }

  /** Show the right level of every tile for this camera, building any that are missing. */
  function update(camera, frustumCull = true, preview = false, collect = null) {
    group.updateWorldMatrix(true, false);   // Only the layout transform is needed here. The renderer updates descendants.
    _invMat.copy(group.matrixWorld).invert();
    _pos.copy(camera.position).applyMatrix4(_invMat);
    docks?.update(_pos);
    if (!collect && camera.projectionMatrix) population?.update(fireTime.value, camera, _invMat, preview);
    const detailScale = projectedScale(camera.getEffectiveFOV?.() ?? camera.fov);
    const scale = aerial ? projectedScale(camera.fov) : 1;
    const needed = preview ? new Set() : null;
    let fr = null;
    if (frustumCull) {
      camera.updateMatrixWorld();
      _proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _fr.setFromProjectionMatrix(_proj);
      fr = _fr;
    }
    for (const t of tiles.values()) {
      _bmin.set(t.x0 - 20, G.yRange[0] - 2, t.z0 - 20);
      _bmax.set((t.x1 ?? t.x0 + tile) + 20, G.yRange[1] + 400, (t.z1 ?? t.z0 + tile) + 20);
      _box.set(_bmin, _bmax).applyMatrix4(group.matrixWorld);
      const vis = !(fr && !fr.intersectsBox(_box));
      if (collect) {
        if (vis) {
          const level = levelFor(t, _pos, scale);
          if (level < 2) collect(stream.key(t, level), () => buildLevel(t, level));
        }
        continue;
      }
      if (t.group.visible !== vis) { t.group.visible = vis; tilesVersion++; }
      if (!vis) continue;
      let lv = levelFor(t, _pos, scale, preview && !protectedLevels.size);
      if (preview && !t.levels[lv] && t.levels[2]) {
        needed.add(stream.key(t, lv));
        stream.request(t, lv);
        lv = t.shown >= 0 ? t.shown : 2;
      }
      if (lv !== t.shown) {
        if (!t.levels[lv]) buildLevel(t, lv);
        for (let i = 0; i < 3; i++) if (t.levels[i]) t.levels[i].visible = i === lv;
        t.shown = lv;
        tilesVersion++;
      }
      details.get(t.levels[lv])?.update(_pos, detailScale);
    }
    far?.update(_pos, fr, group.matrixWorld, camera.far, collect, scale, preview && !protectedLevels.size);
    if (preview && !collect) {
      stream.pump(3, needed);
      stream.trim(protectedLevels);
    }
  }
  let warming = false;
  async function preload(cameras, options) {
    if (warming) throw new Error("City route preparation already active");
    warming = true;
    try {
      const planned = new Set();
      protectedLevels = planned;
      const result = await warmRoute(cameras, (camera, add) => {
        update(camera, true, false, (id, run) => { planned.add(id); add(id, run); });
      }, options);
      return result.size;
    } catch (error) {
      protectedLevels.clear();
      throw error;
    } finally { warming = false; }
  }
  /** Build every tile at its far level (colliders + anchors complete), then update for the camera if given. */
  function prepare(camera) {
    for (const t of tiles.values()) if (!t.levels[2]) buildLevel(t, 2);
    if (camera) update(camera, false);
  }
  /** Street trees within `r` m of (x, z) (layout metres), each as a crown capsule for camera-kit.js treesInView:
   *  { id: placement idx, x, z, y (foot), r (crown radius), ya / yb (crown bottom / top above the foot), rt (trunk) }.
   *  From the tree's own built size when its tile is built (prepare() builds them all), else a typical street tree. */
  function treesNear(x, z, r = 400) {
    const out = [];
    for (const t of tiles.values()) {
      if ((t.x1 ?? t.x0 + tile) < x - r || t.x0 > x + r || (t.z1 ?? t.z0 + tile) < z - r || t.z0 > z + r) continue;
      for (const pl of t.items) {
        if (!pl.prop || pl.p?.piece !== "tree" || Math.hypot(pl.at[0] - x, pl.at[1] - z) > r) continue;
        const k = treeSize.get(pl.idx), B = k?.bbox;
        if (B) {   // the crown's own centre (windswept / spreading crowns sit off the foot), turned with the tree
          const far = k.lod === 2, cx = (B.min[0] + B.max[0]) / 2, cz = (B.min[2] + B.max[2]) / 2, [ox, oz] = rotXZ(cx, cz, k.c, k.s);
          const rad = Math.max(B.max[0] - B.min[0], B.max[2] - B.min[2]) / 2 * (far ? 1.25 : 1), H = B.max[1] * (far ? 1.08 : 1);
          out.push({ id: pl.idx, x: pl.at[0] + ox, z: pl.at[1] + oz, y: k.y0, r: Math.max(0.8, rad), ya: far ? Math.max(0.8, B.min[1] * 0.85) : Math.min(H * 0.4, 3), yb: H, rt: 0.4, foot: pl.at });
        } else out.push({ id: pl.idx, x: pl.at[0], z: pl.at[1], y: surfaceAt(pl.at[0], pl.at[1]) || 0, r: 3.6, ya: 2.4, yb: 9.5, rt: 0.45 });
      }
    }
    return out;
  }
  /** Leave these placements out (idx list; e.g. trees in the camera's way): their tiles are rebuilt without them. */
  function dropItems(idxs) {
    const gone = new Set(idxs); let n = 0;
    lamps?.drop(gone);
    for (let i = colliders.length - 1; i >= 0; i--) {
      const cb = colliders[i];
      if (gone.has(cb.placeIdx) && cb.id.startsWith("walk:")) colliders.splice(i, 1);
    }
    for (const t of tiles.values()) {
      const keep = t.items.filter((pl) => !gone.has(pl.idx));
      if (keep.length === t.items.length) continue;
      stream.forget(t);
      n += t.items.length - keep.length; t.items = keep;
      for (let i = 0; i < 3; i++) if (t.levels[i]) { t.group.remove(t.levels[i]); t.levels[i].traverse((o) => o.geometry?.dispose?.()); t.levels[i] = null; }
      t.shown = -1; buildLevel(t, 2);
      tilesVersion++;
    }
    if (n) street?.refresh();
    stats.dropped = (stats.dropped || 0) + n;
    return n;
  }
  /** Is the point (x, z) inside a building (with a margin)? For blocking and spawn checks. */
  function blocked(x, z, pad = 0.3, y = junction ? G.surfaceUnder(x, z) : null, height = 1.8) {
    for (const cb of colliders) {
      if (y != null && (cb.y0 > y + height || cb.y0 + cb.h < y + 0.03)) continue;
      const dx = x - cb.center[0], dz = z - cb.center[1], c = Math.cos(cb.rot), s = Math.sin(cb.rot);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) > cb.half[0] + pad || Math.abs(lz) > cb.half[1] + pad) continue;
      if (y == null && (cb.model === "bridge_kit" || cb.model === "waterfront")) {
        const foot = surfaceAt(x,z);
        if (cb.y0 + cb.h <= foot + 0.02 || cb.y0 >= foot + height) continue;
      }
      return cb;
    }
    return null;
  }
  /** A point on a pavement of the named (or the first) road nearest to `near`: for placing a figure. */
  function pavementSpot({ road = null, near = [0, 0], side = 1, inset } = {}) {
    let best = null;
    for (const r of layout.roads) {
      if (!r.walk || (road && r.name !== road && r.id !== road)) continue;
      for (let i = 0; i < r.line.length - 1; i++) {
        const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0.1, Math.min(0.9, ((near[0] - a[0]) * dx + (near[1] - a[1]) * dz) / L2)), p = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(p[0] - near[0], p[1] - near[1]);
        if (!best || d < best.d) {
          const l = Math.sqrt(L2), width = r.section && widthAt(r, station(r.section, p), side);
          const band = walkProfile(r.section?.walk, side);
          const setback = band ? 1.4 + width.f * (band.front + band.clear / 2 - 1.4) : 1.4;
          const off = (width ? width.edge : r.w / 2) - (inset ?? setback);
          const q = [p[0] - (dz / l) * off * side, p[1] + (dx / l) * off * side];
          best = { d, road: r, dir: [dx / l, dz / l], centre: p, pos: q, y: surfaceAt(q[0], q[1]) };
        }
      }
    }
    return best;
  }
  // painted: grass tufts near a low camera (city-paint.js createTufts); paint.update(camera, t, renderer) once a frame
  const tufts = paint ? createTufts({ root: group, paint, grassHex: base.grass, noInk, toonGrad, weeds: D?.weeds ?? 0, field: weedField(D, CITY), clear, paving }) : null;
  const paintApi = paint ? { look, tufts, setDownwash: (list) => tufts.setDownwash(list), update: (camera, t, renderer, o) => tufts.update(camera, t, renderer, surfaceAt, { ...o, version: o?.version ?? tilesVersion }), stats: () => ({ ...paint.stats, tufts: { ...tufts.stats, count: tufts.count, visible: tufts.mesh.visible } }) } : null;
  if ((G.tunnels?.length || junction) && !blackout) glow.set(base.lamp_glow || "#f6e8b0", "lamp_glow");
  const cars = traffic && !junction ? createTraffic({ roads: layout.roads, city: CITY, kit, disaster: D,
    surfaceAt, waterAt: G.waterAt, inRoad: ST?.inRoad, clear, obstacles: dis.items, bake: bakeJointRest }) : null;
  if (cars) { group.add(cars.group); stats.trafficRoad = cars.road; stats.trafficCount = cars.count; }
  const setNight = (k, weather) => { G.shoreWeather?.(weather); docks?.setNight(k, weather); cars?.setNight(k); street?.setNight(k); lamps?.setNight(k); far?.setNight(k); };
  return { group, ground, far, aerial, preload, releaseRoute: () => protectedLevels.clear(), get pending() { return stream.pending; }, streetFinish: !!street, setNight, update, prepare, preparePopulation, treesNear, dropItems, paint: paintApi, disaster: D, disasterFx, blocked, pavementSpot, colliders, anchors, stats, tiles, materials: mats, glow, heightAt, junction, surfaceAt: junction ? (x, z, y) => junction.surfaceAt(x, z, y, surfaceAt(x, z)) : surfaceAt, surfaceUnder: G.surfaceUnder, waterAt: G.waterAt, quays: G.quays, piers: G.piers, stageY: G.stageY, bridges: G.bridges, tunnels: G.tunnels, tunnelAt: G.tunnelAt, walkAt: G.bridgeKit?.walkAt || null, bridgeStats: G.bridgeKit?.stats || null, setTime: (t) => { fireTime.value = t; G.setTime(t); docks?.setTime(t); junction?.setTime?.(t); far?.setTime(t); cars?.setTime(t); }, groundStats: G.stats, terrain: G.terrain, terrainShade: G.shade , waterReflect: G.reflect};
}

/** City atmosphere: sky colour, fog that hides the edge of the built area, a far plane that fits it. */
export function applyCityAtmosphere(scene, camera, { sky = "#cfe2ec", near = 350, far = 1500 } = {}) {
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, near, far);
  camera.far = far * 1.1; camera.updateProjectionMatrix();
}

// ---------- helpers ----------
function signText(text, w, h) {
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.max(32, Math.round((512 * h) / w));
  const g = c.getContext("2d"); g.fillStyle = "#23282b"; g.textAlign = "center"; g.textBaseline = "middle";
  let size = c.height * 0.72; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`;
  while (g.measureText(text).width > c.width * 0.9) { size *= 0.94; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`; }
  g.fillText(text, c.width / 2, c.height / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function centroid(P) { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; }
function area2(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
function offsetPoly(P, d) { // push every edge out by d (CCW polygon in x/z → outward = right of the edge)
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2], bis = [n1[0] + n2[0], n1[1] + n2[1]], bl = Math.hypot(...bis) || 1;
    const cos = (n1[0] * bis[0] + n1[1] * bis[1]) / bl, k = d / Math.max(0.35, cos);
    out.push([b[0] + (bis[0] / bl) * k, b[1] + (bis[1] / bl) * k]);
  }
  return out;
}
// make each triangle's winding agree with its stored normal (front face = the normal side)
function fixWind(pos, nrm) {
  for (let t = 0; t < pos.length; t += 9) {
    const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2];
    const vx = pos[t + 6] - pos[t], vy = pos[t + 7] - pos[t + 1], vz = pos[t + 8] - pos[t + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * nrm[t] + cy * nrm[t + 1] + cz * nrm[t + 2] < 0) for (let j = 0; j < 3; j++) { const s = pos[t + 3 + j]; pos[t + 3 + j] = pos[t + 6 + j]; pos[t + 6 + j] = s; }
  }
  return pos;
}
function faceNormal(pos, t, out, centre) { // the normal points away from `centre` (inside of the solid)
  const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2];
  const vx = pos[t + 6] - pos[t], vy = pos[t + 7] - pos[t + 1], vz = pos[t + 8] - pos[t + 2];
  let cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; const l = Math.hypot(cx, cy, cz) || 1;
  const mx = (pos[t] + pos[t + 3] + pos[t + 6]) / 3 - centre[0], my = (pos[t + 1] + pos[t + 4] + pos[t + 7]) / 3 - centre[1], mz = (pos[t + 2] + pos[t + 5] + pos[t + 8]) / 3 - centre[2];
  if (cx * mx + cy * my + cz * mz < 0) { cx = -cx; cy = -cy; cz = -cz; }
  for (let k = 0; k < 3; k++) out.push(cx / l, cy / l, cz / l);
}
function inPolyXZ(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) c = !c; } return c; }
function obbOf(P) { // minimum-area box of a convex-ish polygon, in the x/z plane
  let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of P) { const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; best = { A, center: [+(cu * ux - cv * uz).toFixed(2), +(cu * uz + cv * ux).toFixed(2)], half: [(u1 - u0) / 2, (v1 - v0) / 2], rot: -Math.atan2(uz, ux) }; }
  }
  return best;
}
function bakeJointRest(r) {
  const byName = new Map(r.joints.map((j) => [j.name, j]));
  const mats = new Map();
  const buildM = (name) => {
    if (mats.has(name)) return mats.get(name);
    const j = byName.get(name);
    if (!j) return new THREE.Matrix4();
    const pM = j.parent ? buildM(j.parent) : new THREE.Matrix4();
    const v = j.rest ?? 0;
    const loc = new THREE.Matrix4();
    if (v && j.kind !== "scroll") {
      const piv = new THREE.Vector3(...j.pivot), ax = new THREE.Vector3(...j.axis).normalize();
      const op = j.kind === "slide" ? new THREE.Matrix4().makeTranslation(ax.x * v, ax.y * v, ax.z * v) : new THREE.Matrix4().makeRotationAxis(ax, (v * Math.PI) / 180);
      loc.makeTranslation(piv.x, piv.y, piv.z).multiply(op).multiply(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
    }
    const world = pM.clone().multiply(loc);
    mats.set(name, world);
    return world;
  };
  for (const j of r.joints) buildM(j.name);
  const v3 = new THREE.Vector3(), nMat = new THREE.Matrix3();
  for (const part of r.parts) {
    if (!part.node) continue;
    const M = mats.get(part.node); if (!M) continue;
    nMat.getNormalMatrix(M);
    for (let i = 0; i < part.tris.length; i++) {
      v3.set(part.tris[i][0], part.tris[i][1], part.tris[i][2]).applyMatrix4(M);
      part.tris[i] = [v3.x, v3.y, v3.z];
      if (part.nrm[i]) {
        v3.set(part.nrm[i][0], part.nrm[i][1], part.nrm[i][2]).applyMatrix3(nMat).normalize();
        part.nrm[i] = [v3.x, v3.y, v3.z];
      }
    }
  }
}
