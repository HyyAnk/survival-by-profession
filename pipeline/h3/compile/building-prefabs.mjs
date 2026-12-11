// Architectural Prefab Layouts & City Kit Fixture Placement for H3 Sets (items.json v2).
// Maps building categories (police_station, hospital, school, supermarket, fire_station, office, residential,
// warehouse, metro_station, sewer) x zone roles into non-overlapping City Kit v2 fixtures with real footprints,
// wall mounting, clearance checks (doors/stairs/marks), and live screen hooks.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "../../lib/common.mjs";

const r3 = (x) => Math.round(x * 1000) / 1000;
const ITEMS_FILE = path.join(ROOT, "channel", "atlas", "kit", "items.json");
const MODELS_DIR = path.join(ROOT, "channel", "atlas", "kit", "models");

let _catalog = null;

export function getItemCatalog() {
  if (_catalog) return _catalog;
  const raw = fs.existsSync(ITEMS_FILE) ? readJson(ITEMS_FILE, { models: [] }) : { models: [] };
  const byId = new Map();
  const byVariant = new Map();
  const byAlias = new Map();
  const built = new Set(
    fs.existsSync(MODELS_DIR)
      ? fs.readdirSync(MODELS_DIR).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4))
      : []
  );
  for (const m of raw.models || []) {
    byId.set(m.id, m);
    for (const v of Object.keys(m.variants || {})) {
      if (!byVariant.has(v)) byVariant.set(v, []);
      byVariant.get(v).push(m.id);
    }
    for (const a of m.h2 || []) {
      const key = String(a).toLowerCase().replace(/\s+/g, "_");
      if (!byAlias.has(key)) byAlias.set(key, m.id);
    }
  }
  _catalog = { byId, byVariant, byAlias, built, hasModel: (id) => built.has(id) };
  return _catalog;
}

export function getItemSize(itemId, variant = null) {
  const cat = getItemCatalog();
  const m = cat.byId.get(itemId);
  if (!m) return [0.8, 1.0, 0.6];
  const vars = m.variants || {};
  const vKey = variant && vars[variant] ? variant : Object.keys(vars)[0];
  const sz = vKey ? vars[vKey]?.size : null;
  return Array.isArray(sz) && sz.length === 3 ? [...sz] : [0.8, 1.0, 0.6];
}

export function resolveFixtureRef(itemRef, fallbackText = "") {
  const cat = getItemCatalog();
  if (itemRef && typeof itemRef === "object" && itemRef.id) {
    return cat.hasModel(itemRef.id) ? itemRef : null;
  }
  if (typeof itemRef === "string" && itemRef.trim()) {
    const [id, v] = itemRef.trim().toLowerCase().split(".");
    if (cat.hasModel(id)) return { id, variant: v || null };
    const vs = cat.byVariant.get(id);
    if (vs?.length === 1 && cat.hasModel(vs[0])) return { id: vs[0], variant: id };
    const al = cat.byAlias.get(id);
    if (al && cat.hasModel(al)) return { id: al, variant: null };
  }
  const low = String(fallbackText || "").toLowerCase();
  const RULES = [
    [/\bgun[_ ]?locker\b/, "locker_safe", "gun_locker"],
    [/\bsafe\b/, "locker_safe", "safe"],
    [/\bdisplay[_ ]?case\b/, "locker_safe", "display_case"],
    [/\blockers?\b/, "locker_safe", "metal_locker"],
    [/\bradio[_ ]?desk|dispatch[_ ]?desk\b/, "workstation", "radio_desk"],
    [/\bdesktop|computer|pc\b/, "workstation", "desktop_pc"],
    [/\bserver[_ ]?rack\b/, "workstation", "server_rack"],
    [/\btv|television\b/, "workstation", "tv"],
    [/\bfridge|refrigerator\b/, "appliances", "fridge"],
    [/\bstove|oven\b/, "appliances", "stove"],
    [/\bvending\b/, "appliances", "vending"],
    [/\batm\b/, "appliances", "atm"],
    [/\bbreaker|fuse[_ ]?box\b/, "utility_panel", "breaker_box"],
    [/\bvalve|sluice\b/, "utility_panel", "valve_wheel"],
    [/\bkeypad\b/, "utility_panel", "keypad"],
    [/\bgenerator\b/, "utility_panel", "generator"],
    [/\bcctv\b/, "utility_panel", "cctv"],
    [/\bjersey\b/, "barrier", "jersey"],
    [/\bsandbags?\b/, "barrier", "sandbags"],
    [/\bpallet\b/, "barrier", "pallet"],
    [/\bguardrail\b/, "barrier", "guardrail"],
    [/\btraffic[_ ]?cone|\bcone\b/, "barrier", "cone"],
    [/\bcrowd[_ ]?barrier|\bbarricade\b/, "barrier", "crowd"],
    [/\boffice[_ ]?chair\b/, "furniture", "office_chair"],
    [/\bchair\b/, "furniture", "chair"],
    [/\bsofa|couch\b/, "furniture", "sofa"],
    [/\bbookcase|bookshelf\b/, "furniture", "bookcase"],
    [/\bfiling[_ ]?cabinet\b/, "furniture", "filing_cabinet"],
    [/\bwardrobe|closet\b/, "furniture", "wardrobe"],
    [/\bshop[_ ]?shelf|shelves|aisle\b/, "furniture", "shop_shelf"],
    [/\bbed\b/, "furniture", "bed"],
    [/\btable\b/, "furniture", "table"],
    [/\bdesk\b/, "furniture", "desk"],
    [/\biv[_ ]?stand|drip[_ ]?stand\b/, "iv_stand", "iv_stand"],
    [/\bwheelchair\b/, "stretcher", "wheelchair"],
    [/\bstretcher\b/, "stretcher", "stretcher"],
    [/\bsearchlight|floodlight\b/, "searchlight", "tripod"],
    [/\bcrate\b/, "crate", "wood"],
  ];
  for (const [re, id, variant] of RULES) {
    if (re.test(low) && cat.hasModel(id)) return { id, variant };
  }
  return null;
}

export function rotBox2D(cx, cz, w, d, rotY = 0) {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  const hw = (c * w + s * d) * 0.5;
  const hd = (s * w + c * d) * 0.5;
  return { x0: cx - hw, x1: cx + hw, z0: cz - hd, z1: cz + hd };
}

function boxesOverlap2D(a, b, pad = 0) {
  return !(a.x1 + pad <= b.x0 || a.x0 - pad >= b.x1 || a.z1 + pad <= b.z0 || a.z0 - pad >= b.z1);
}

/**
 * Create a placement manager that tracks occupied furniture/fixture boxes and clearance corridors.
 */
export function createSetPlacer({ prefabs, zones, wallsByZone, hasSharedWall, seed = 1, city = "BEL", isBlackout = false }) {
  const placedBoxes = [];
  const clearRects = [];
  const cat = getItemCatalog();
  let seq = 0;

  const addClear = (cx, cz, w, d, rotY = 0) => {
    clearRects.push(rotBox2D(cx, cz, w, d, rotY));
  };

  const defaultStateFor = (item, variant) => {
    if (item === "workstation" || item === "appliances" || item === "utility_panel" || item === "searchlight") {
      return isBlackout ? "off" : "on";
    }
    if (item === "locker_safe") return "closed";
    if (item === "furniture" || item === "barrier" || item === "iv_stand" || item === "stretcher") return "new";
    if (item === "crate") return "closed";
    return undefined;
  };

  const defaultColliderFor = (item, variant) => {
    if (item === "furniture" && /^(table|desk|chair|office_chair|sofa|bed)$/.test(variant || "")) return "surface";
    if (item === "barrier" && variant === "pallet") return "surface";
    if (item === "utility_panel" && /^(breaker_box|keypad|cctv)$/.test(variant || "")) return false;
    return "solid";
  };

  const emitKit = ({ id, item, variant = null, state = undefined, pos, rotY = 0, scale = 1, cut, on, collider, screen, light, joints, itemSeed, trackFootprint = true }) => {
    if (!cat.hasModel(item)) return null;
    const [w, h, d] = getItemSize(item, variant).map((v) => v * scale);
    const st = state !== undefined ? state : defaultStateFor(item, variant);
    const col = collider !== undefined ? collider : defaultColliderFor(item, variant);
    const uid = id || `kit_${item}_${++seq}`;
    const spec = {
      id: uid,
      type: "kit_item",
      item,
      params: {
        ...(variant ? { variant } : {}),
        ...(st ? { state: st } : {}),
        seed: itemSeed ?? (seed + seq * 13),
        city,
      },
      pos: pos.map(r3),
      ...(Math.abs(rotY) > 1e-4 ? { rotY: r3(rotY) } : {}),
      ...(scale !== 1 ? { scale: r3(scale) } : {}),
      size: [r3(w), r3(h), r3(d)],
      ...(cut ? { cut } : {}),
      ...(on ? { on } : {}),
      ...(col !== undefined ? { collider: col } : {}),
      ...(screen ? { screen } : {}),
      ...(light ? { light } : {}),
      ...(joints ? { joints } : {}),
    };
    prefabs.push(spec);
    if (trackFootprint) {
      placedBoxes.push(rotBox2D(pos[0], pos[2], w, d, rotY));
    }
    return spec;
  };

  const wallClearOfOpenings = (Z, side, uCenter, span) => {
    const wSpec = wallsByZone.get(Z.id)?.[side];
    if (!wSpec || Z.openSide === side) return false;
    const alongX = side === "back" || side === "front";
    const wallCenter = alongX ? wSpec.pos[0] : wSpec.pos[2];
    const localU = alongX ? uCenter - wallCenter : wallCenter - uCenter;
    for (const o of wSpec.openings || []) {
      if (Math.abs(localU - o.x) < (o.w + span) * 0.5 + 0.35) return false;
    }
    return true;
  };

  const canFitInZone = (Z, cx, cz, w, d, rotY = 0, { pad = 0.28, wallPad = 0.03, ignoreClear = false } = {}) => {
    const b = rotBox2D(cx, cz, w, d, rotY);
    if (b.x0 < Z.x0 + wallPad || b.x1 > Z.x1 - wallPad || b.z0 < Z.z0 + wallPad || b.z1 > Z.z1 - wallPad) {
      return false;
    }
    if (!ignoreClear && clearRects.some((cr) => boxesOverlap2D(b, cr, 0.05))) return false;
    if (placedBoxes.some((pb) => boxesOverlap2D(b, pb, pad))) return false;
    return true;
  };

  const tryPlaceFloor = (Z, { id, item, variant, cx, cz, rotY = 0, pad = 0.35, state, collider, screen, onDesk = false }) => {
    if (!cat.hasModel(item)) return null;
    const [w, h, d] = getItemSize(item, variant);
    if (!canFitInZone(Z, cx, cz, w, d, rotY, { pad, wallPad: 0.12 })) return null;
    return emitKit({ id, item, variant, state, pos: [cx, onDesk ? 0.75 : 0, cz], rotY, collider, screen });
  };

  const tryPlaceAlongWall = (Z, side, { id, item, variant, offset = 0, y = 0, gap = 0.04, pad = 0.24, state, cut, collider, screen, ignoreOpenings = false }) => {
    if (!cat.hasModel(item)) return null;
    if (hasSharedWall(Z.id, side) && y < 0.8) return null; // avoid blocking shared walls unless mounted high
    const wSpec = wallsByZone.get(Z.id)?.[side];
    if (!wSpec || Z.openSide === side) return null;

    const [w, h, d] = getItemSize(item, variant);
    const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
    const rotY = WALL_ROTY[side] ?? 0;

    let cx, cz;
    if (side === "back") { cx = Z.cx + offset; cz = Z.z0 + d * 0.5 + gap; }
    else if (side === "front") { cx = Z.cx + offset; cz = Z.z1 - d * 0.5 - gap; }
    else if (side === "left") { cx = Z.x0 + d * 0.5 + gap; cz = Z.cz + offset; }
    else { cx = Z.x1 - d * 0.5 - gap; cz = Z.cz + offset; }

    const uCoord = side === "back" || side === "front" ? cx : cz;
    if (!ignoreOpenings && !wallClearOfOpenings(Z, side, uCoord, w)) return null;

    const isMountedHigh = y > 0.6;
    if (!isMountedHigh && !canFitInZone(Z, cx, cz, w, d, rotY, { pad, wallPad: 0.025 })) return null;

    return emitKit({
      id,
      item,
      variant,
      state,
      pos: [cx, y, cz],
      rotY,
      cut: cut || (isMountedHigh ? "mount" : "keep"),
      on: isMountedHigh ? wSpec.id : undefined,
      collider,
      screen,
      trackFootprint: !isMountedHigh,
    });
  };

  return { placedBoxes, clearRects, addClear, emitKit, canFitInZone, tryPlaceFloor, tryPlaceAlongWall };
}

/**
 * Determine a zone's architectural furnishing profile from building category + zone id/kind/name.
 */
function zoneRole(category, Z) {
  const txt = `${Z.id} ${Z.kind} ${Z.name}`.toLowerCase();
  if (/\b(cell|cells|cage|holding_cell)\b/.test(txt)) return "cells";
  if (/\b(control|dispatch|monitor|comms|security)\b/.test(txt)) return "control";
  if (/\b(locker|changing|quarters|bunk|dorm)\b/.test(txt)) return /\b(bunk|dorm|quarters)\b/.test(txt) ? "quarters" : "lockers";
  if (/\b(corridor|hallway|passage|gangway|walkway)\b/.test(txt)) return category === "sewer" ? "sewer" : "corridor";
  if (/\b(ward|triage|icu|medbay|clinic|infirmary)\b/.test(txt)) return "ward";
  if (/\b(class|classroom|lecture|study|library)\b/.test(txt)) return "classroom";
  if (/\b(sales|retail|aisle|store|supermarket|grocery|shop)\b/.test(txt)) return "retail";
  if (/\b(storage|backroom|stock|warehouse|depot|loading)\b/.test(txt)) return "storage";
  if (/\b(garage|bay|engine_bay|workshop|sally)\b/.test(txt)) return "garage";
  if (/\b(kitchen|pantry|canteen|cafeteria|diner)\b/.test(txt)) return "kitchen";
  if (/\b(bedroom)\b/.test(txt)) return "bedroom";
  if (/\b(booking|reception|lobby|foyer)\b/.test(txt)) return category === "hospital" ? "hospital_lobby" : "lobby";
  if (/\b(office|briefing)\b/.test(txt)) return "office";

  if (category === "police_station") return "lobby";
  if (category === "hospital") return "ward";
  if (category === "school") return "classroom";
  if (category === "supermarket") return "retail";
  if (category === "fire_station") return "garage";
  if (category === "warehouse") return "storage";
  if (category === "metro_station") return "metro";
  if (category === "sewer") return "sewer";
  if (category === "residential") return "living";
  if (category === "office") return "office";
  return "default_room";
}

/**
 * Populate indoor zones with rich, non-overlapping City Kit v2 fixtures matched to the building type.
 */
export function populateBuildingPrefabs({ placer, zones, category, isBlackout }) {
  const zList = [...zones.values()].filter((z) => !z.outdoor);
  const WALLS = ["back", "left", "right"];

  const placeWallSet = (Z, specs) => {
    for (const sp of specs) {
      const sides = sp.sides || WALLS;
      let done = false;
      for (const side of sides) {
        const spanLen = side === "back" || side === "front" ? Z.w : Z.d;
        const offsets = sp.offsets || [0, -spanLen * 0.25, spanLen * 0.25, -spanLen * 0.34, spanLen * 0.34];
        for (const off of offsets) {
          if (placer.tryPlaceAlongWall(Z, side, { ...sp, offset: off })) {
            done = true;
            break;
          }
        }
        if (done) break;
      }
    }
  };

  const placeDeskWorkstation = (Z, idPrefix, cx, cz, rotY = 0, { pc = true, chair = true } = {}) => {
    const desk = placer.tryPlaceFloor(Z, { id: `${idPrefix}_desk`, item: "furniture", variant: "desk", cx, cz, rotY, pad: 0.45 });
    if (!desk) return false;
    if (pc) {
      placer.emitKit({
        id: `${idPrefix}_pc`,
        item: "workstation",
        variant: "desktop_pc",
        pos: [cx, 0.75, cz],
        rotY,
        collider: false,
        trackFootprint: false,
      });
    }
    if (chair) {
      const chX = cx - Math.sin(rotY) * 0.65;
      const chZ = cz - Math.cos(rotY) * 0.65;
      placer.tryPlaceFloor(Z, { id: `${idPrefix}_chair`, item: "furniture", variant: "office_chair", cx: chX, cz: chZ, rotY, pad: 0.12 });
    }
    return true;
  };

  for (const Z of zList) {
    const role = zoneRole(category, Z);
    const pfx = `auto_${Z.id}`;
    const hasWallMount = (v, y) => placeWallSet(Z, [{ id: `${pfx}_${v}`, item: "utility_panel", variant: v, y, sides: ["back", "left", "right"], ignoreOpenings: y >= 2.35, offsets: y < 2.35 ? [-Z.w * 0.28, Z.w * 0.28, -Z.w * 0.38, Z.w * 0.38, 0] : undefined }]);

    if (role === "lobby") {
      placeWallSet(Z, [
        { id: `${pfx}_gun_locker`, item: "locker_safe", variant: "gun_locker" },
        { id: `${pfx}_cabinet_1`, item: "furniture", variant: "filing_cabinet" },
        { id: `${pfx}_cabinet_2`, item: "furniture", variant: "filing_cabinet" },
        { id: `${pfx}_vending`, item: "appliances", variant: "vending" },
      ]);
      placeDeskWorkstation(Z, `${pfx}_ws`, Z.cx + Z.w * 0.22, Z.cz - Z.d * 0.18, 0, { pc: true, chair: true });
      hasWallMount("breaker_box", 1.25);
      hasWallMount("cctv", 2.55);
    } else if (role === "hospital_lobby") {
      placeWallSet(Z, [
        { id: `${pfx}_vending`, item: "appliances", variant: "vending" },
        { id: `${pfx}_atm`, item: "appliances", variant: "atm" },
        { id: `${pfx}_cabinet`, item: "furniture", variant: "filing_cabinet" },
      ]);
      placeDeskWorkstation(Z, `${pfx}_ws`, Z.cx + Z.w * 0.24, Z.cz - Z.d * 0.15, 0, { pc: true, chair: true });
      hasWallMount("breaker_box", 1.25);
    } else if (role === "control") {
      placeWallSet(Z, [
        { id: `${pfx}_rack_1`, item: "workstation", variant: "server_rack" },
        { id: `${pfx}_rack_2`, item: "workstation", variant: "server_rack" },
        { id: `${pfx}_cabinet`, item: "furniture", variant: "filing_cabinet" },
      ]);
      placeDeskWorkstation(Z, `${pfx}_ws`, Z.cx + Z.w * 0.24, Z.cz + 0.4, Math.PI, { pc: true, chair: true });
      hasWallMount("breaker_box", 1.25);
    } else if (role === "lockers") {
      const count = Math.min(4, Math.max(2, Math.floor((Z.w - 2.0) / 0.55)));
      const startX = -((count - 1) * 0.49) * 0.5;
      for (let i = 0; i < count; i++) {
        placer.tryPlaceAlongWall(Z, "back", { id: `${pfx}_lck_${i}`, item: "locker_safe", variant: "metal_locker", offset: startX + i * 0.49, pad: 0.01 });
      }
      placeWallSet(Z, [{ id: `${pfx}_gun`, item: "locker_safe", variant: "gun_locker", sides: ["right", "left"] }]);
      hasWallMount("breaker_box", 1.25);
    } else if (role === "cells") {
      hasWallMount("cctv", 2.55);
      hasWallMount("breaker_box", 1.25);
    } else if (role === "ward") {
      const xs = Z.w >= 7.5 ? [Z.cx - 2.2, Z.cx + 2.2] : [Z.cx - 1.2];
      for (let i = 0; i < xs.length; i++) {
        const bx = xs[i], bz = Z.z0 + 1.2;
        if (placer.tryPlaceFloor(Z, { id: `${pfx}_bed_${i}`, item: "furniture", variant: "bed", cx: bx, cz: bz, rotY: 0, pad: 0.45 })) {
          placer.tryPlaceFloor(Z, { id: `${pfx}_iv_${i}`, item: "iv_stand", variant: "iv_stand", cx: bx + 0.95, cz: bz - 0.35, rotY: 0, pad: 0.15 });
        }
      }
      placeWallSet(Z, [
        { id: `${pfx}_med_case`, item: "locker_safe", variant: "display_case" },
        { id: `${pfx}_wheelchair`, item: "stretcher", variant: "wheelchair", sides: ["left", "right"] },
      ]);
      hasWallMount("breaker_box", 1.25);
    } else if (role === "classroom") {
      placeWallSet(Z, [
        { id: `${pfx}_bookcase`, item: "furniture", variant: "bookcase" },
        { id: `${pfx}_cabinet`, item: "furniture", variant: "filing_cabinet" },
      ]);
      for (const dx of [-1.8, 0, 1.8]) {
        for (const dz of [-0.6, 1.1]) {
          const cx = Z.cx + dx, cz = Z.cz + dz;
          if (placer.tryPlaceFloor(Z, { id: `${pfx}_sd_${dx}_${dz}`, item: "furniture", variant: "desk", cx, cz, rotY: 0, pad: 0.35 })) {
            placer.tryPlaceFloor(Z, { id: `${pfx}_sc_${dx}_${dz}`, item: "furniture", variant: "chair", cx, cz: cz + 0.62, rotY: Math.PI, pad: 0.10 });
          }
        }
      }
      hasWallMount("breaker_box", 1.25);
    } else if (role === "retail") {
      placeWallSet(Z, [
        { id: `${pfx}_fridge_1`, item: "appliances", variant: "fridge" },
        { id: `${pfx}_fridge_2`, item: "appliances", variant: "fridge" },
        { id: `${pfx}_atm`, item: "appliances", variant: "atm", sides: ["left", "right"] },
      ]);
      for (const sx of [-2.4, 0.2, 2.8]) {
        placer.tryPlaceFloor(Z, { id: `${pfx}_shelf_${sx}`, item: "furniture", variant: "shop_shelf", cx: Z.cx + sx, cz: Z.cz - 0.3, rotY: 0, pad: 0.55 });
      }
    } else if (role === "storage") {
      placeWallSet(Z, [
        { id: `${pfx}_shelf`, item: "furniture", variant: "shop_shelf" },
        { id: `${pfx}_gen`, item: "utility_panel", variant: "generator" },
      ]);
      for (let i = 0; i < 3; i++) {
        const px = Z.cx + (i - 1) * 1.9;
        placer.tryPlaceFloor(Z, { id: `${pfx}_pallet_${i}`, item: "barrier", variant: "pallet", cx: px, cz: Z.cz + 0.3, rotY: 0, pad: 0.45 });
        placer.tryPlaceFloor(Z, { id: `${pfx}_crate_${i}`, item: "crate", variant: i % 2 ? "plastic_crate" : "wood", cx: px, cz: Z.cz - 1.1, rotY: (i * 0.25), pad: 0.35 });
      }
      hasWallMount("breaker_box", 1.25);
    } else if (role === "garage") {
      placeWallSet(Z, [
        { id: `${pfx}_lck_1`, item: "locker_safe", variant: "metal_locker" },
        { id: `${pfx}_lck_2`, item: "locker_safe", variant: "metal_locker" },
        { id: `${pfx}_gen`, item: "utility_panel", variant: "generator" },
      ]);
      placer.tryPlaceFloor(Z, { id: `${pfx}_cone_1`, item: "barrier", variant: "cone", cx: Z.x0 + 1.2, cz: Z.z1 - 1.2, pad: 0.2 });
      placer.tryPlaceFloor(Z, { id: `${pfx}_crate`, item: "crate", variant: "wood", cx: Z.x1 - 1.4, cz: Z.cz, pad: 0.35 });
      hasWallMount("breaker_box", 1.25);
    } else if (role === "quarters") {
      placeWallSet(Z, [
        { id: `${pfx}_wardrobe`, item: "furniture", variant: "wardrobe" },
        { id: `${pfx}_lck`, item: "locker_safe", variant: "metal_locker" },
      ]);
      placer.tryPlaceFloor(Z, { id: `${pfx}_bed_1`, item: "furniture", variant: "bed", cx: Z.cx - 1.4, cz: Z.z0 + 1.25, rotY: 0, pad: 0.4 });
      placer.tryPlaceFloor(Z, { id: `${pfx}_table`, item: "furniture", variant: "table", cx: Z.cx + 1.6, cz: Z.cz + 0.5, rotY: 0, pad: 0.4 });
    } else if (role === "living") {
      placeWallSet(Z, [
        { id: `${pfx}_tv`, item: "workstation", variant: "tv" },
        { id: `${pfx}_bookcase`, item: "furniture", variant: "bookcase" },
        { id: `${pfx}_fridge`, item: "appliances", variant: "fridge", sides: ["right", "left"] },
        { id: `${pfx}_stove`, item: "appliances", variant: "stove", sides: ["right", "left"] },
      ]);
      placer.tryPlaceFloor(Z, { id: `${pfx}_sofa`, item: "furniture", variant: "sofa", cx: Z.cx - 0.6, cz: Z.cz + 0.6, rotY: Math.PI, pad: 0.4 });
      placer.tryPlaceFloor(Z, { id: `${pfx}_table`, item: "furniture", variant: "table", cx: Z.cx - 0.6, cz: Z.cz - 0.7, rotY: 0, pad: 0.35 });
    } else if (role === "kitchen") {
      placeWallSet(Z, [
        { id: `${pfx}_fridge`, item: "appliances", variant: "fridge" },
        { id: `${pfx}_stove`, item: "appliances", variant: "stove" },
      ]);
      placer.tryPlaceFloor(Z, { id: `${pfx}_table`, item: "furniture", variant: "table", cx: Z.cx, cz: Z.cz + 0.4, rotY: 0, pad: 0.4 });
    } else if (role === "bedroom") {
      placeWallSet(Z, [{ id: `${pfx}_wardrobe`, item: "furniture", variant: "wardrobe" }]);
      placer.tryPlaceFloor(Z, { id: `${pfx}_bed`, item: "furniture", variant: "bed", cx: Z.cx - 1.0, cz: Z.z0 + 1.2, rotY: 0, pad: 0.4 });
      placeDeskWorkstation(Z, `${pfx}_ws`, Z.cx + 1.6, Z.cz + 0.4, Math.PI, { pc: true, chair: true });
    } else if (role === "office") {
      placeWallSet(Z, [
        { id: `${pfx}_cabinet`, item: "furniture", variant: "filing_cabinet" },
        { id: `${pfx}_bookcase`, item: "furniture", variant: "bookcase" },
        { id: `${pfx}_vending`, item: "appliances", variant: "vending" },
      ]);
      placeDeskWorkstation(Z, `${pfx}_ws1`, Z.cx - 1.4, Z.cz - 0.4, 0, { pc: true, chair: true });
      placeDeskWorkstation(Z, `${pfx}_ws2`, Z.cx + 1.4, Z.cz - 0.4, 0, { pc: true, chair: true });
      hasWallMount("breaker_box", 1.25);
    } else if (role === "metro") {
      placeWallSet(Z, [
        { id: `${pfx}_vending`, item: "appliances", variant: "vending" },
        { id: `${pfx}_atm`, item: "appliances", variant: "atm" },
      ]);
      hasWallMount("keypad", 1.25);
      hasWallMount("cctv", 2.6);
      placer.tryPlaceFloor(Z, { id: `${pfx}_barrier`, item: "barrier", variant: "crowd", cx: Z.cx, cz: Z.cz - 0.6, rotY: 0, pad: 0.5 });
    } else if (role === "sewer") {
      placeWallSet(Z, [
        { id: `${pfx}_valve`, item: "utility_panel", variant: "valve_wheel", y: 1.0, ignoreOpenings: true },
      ]);
      hasWallMount("breaker_box", 1.25);
      placer.tryPlaceFloor(Z, { id: `${pfx}_sandbags`, item: "barrier", variant: "sandbags", cx: Z.cx + 1.8, cz: Z.cz + 0.8, pad: 0.4 });
      placer.tryPlaceFloor(Z, { id: `${pfx}_crate`, item: "crate", variant: "plastic_crate", cx: Z.cx - 2.0, cz: Z.cz + 0.8, pad: 0.35 });
    } else if (role === "corridor") {
      placeWallSet(Z, [
        { id: `${pfx}_locker`, item: "locker_safe", variant: "metal_locker" },
        { id: `${pfx}_stretcher`, item: "stretcher", variant: "stretcher" },
      ]);
      hasWallMount("breaker_box", 1.25);
      hasWallMount("cctv", 2.55);
    } else {
      placeWallSet(Z, [
        { id: `${pfx}_cabinet`, item: "furniture", variant: "filing_cabinet" },
        { id: `${pfx}_bookcase`, item: "furniture", variant: "bookcase" },
      ]);
      placeDeskWorkstation(Z, `${pfx}_ws`, Z.cx + 1.4, Z.cz - 0.5, 0, { pc: !isBlackout, chair: true });
      hasWallMount("breaker_box", 1.25);
    }
  }
}
