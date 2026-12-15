// Wave 6 S3 Vehicle & Transit Compiler (`pipeline/h3/compile/vehicles.mjs`):
// Detects vehicles from % CAST, props, building_map, and narration lines, builds seek-safe `scene.vehicles[]`
// trajectories (curve: true, speeds, swerves, brakes, reverses, stunts, shoves), compiles rider mounts/boards/alights
// (`motion-board.js`, `motion-board-moving.js`), and exposes exact `vehicleAt` / `vehiclePoint` / `vehicleGeo`
// queries for `compile/fight.mjs` (Wave 6d/6e) and `compile-scene.mjs` (`vehicle-cam.js`).
import path from "node:path";
import { cabinActions } from "./motion-context.mjs";
import { pathToFileURL } from "node:url";
import { ROOT } from "../../lib/common.mjs";
import {
  inferVehicleModel,
  NON_ROAD_VEHICLE,
  VEH_SEAT_STATE,
  VEH_BOARD_RE,
  VEH_ALIGHT_RE,
  VEH_DRIVE_RE,
  VEH_SWERVE_RE,
  VEH_BRAKE_RE,
  VEH_REVERSE_RE,
  VEH_RAM_RE,
  VEH_SHOVE_RE,
  VEH_STUNT_RE,
} from "./lexicon.mjs";
import { prepareVehicles, vehicleGeo } from "../../../channel/h3/engine/vehicle-geo.js";
import { vehicleAt, vehiclePoint, TWO_WHEEL } from "../../../channel/h3/engine/motion-vehicle.js";
import { HAUL_LEAD } from "../../../channel/h3/engine/motion-board-moving.js";
import { cityRoads, routeOnRoads, routeViaNearestRoad } from "./road-route.mjs";

import { blockCoaches } from "./coach-blocking.mjs";
const KIT_URL = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";
const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;

/**
 * Pure vehicle noun check in % CAST (so "a patrol car" or "the stalled sedan" is NOT spawned as an extra stick figure).
 * Note: "You (on a motorbike)" or "Kit (in the pickup bed)" IS a person riding a vehicle — kept in peopleOf.
 */
export function isCastVehicleEntry(who, state = "") {
  const w = String(who || "").trim();
  if (!w || /^you\b/i.test(w)) return false;
  if (/\b(driver|passenger|rider|gunner|officer|soldier|civilian|prisoner|survivor|man|woman|dead|zombie|infected)\b/i.test(w)) return false;
  return !!inferVehicleModel(w);
}

/**
 * Detect road vehicles & transit context for one scene before building the set.
 */
export function detectSceneVehicles({ scene, front, entry, placeName, hour = 12, cityAnchor = null, layout = null }) {
  const castItems = scene.cast?.cast?.items || [];
  const barTxt = `${scene.bar?.text || ""} ${placeName || ""} ${entry?.look || ""}`;
  const lineTexts = (scene.lines || []).map((l) => l.text || "");
  const allTxt = [barTxt, scene.cast?.text || "", scene.cast?.stage || "", ...lineTexts].join(" ");

  const vehicles = [];
  const seenKey = new Set();
  const addVeh = (spec) => {
    const k = `${spec.role}:${spec.model.id}:${spec.model.variant}`;
    if (seenKey.has(k) && spec.role === "primary") return vehicles.find((v) => v.role === "primary");
    if (vehicles.some((v) => v.id === spec.id)) spec.id = `${spec.id}_${vehicles.length + 1}`;
    seenKey.add(k);
    vehicles.push(spec);
    return spec;
  };

  // 1) % CAST explicit vehicle items (e.g. "a patrol car", "the stalled sedan", "a police motorbike")
  castItems.forEach((it, idx) => {
    if (!isCastVehicleEntry(it.who, it.state)) return;
    const mod = inferVehicleModel(`${it.who} ${it.state || ""}`);
    if (!mod) return;
    const isStalled = /\b(stalled|blocked|wrecked|abandoned|parked|blocking|burnt)\b/i.test(`${it.who} ${it.state || ""}`);
    const baseName = mod.id === "motorbike" ? "bike" : mod.id;
    addVeh({
      id: isStalled ? `stalled_${baseName}` : `${baseName}${vehicles.filter((v) => v.role === "primary").length + 1}`,
      role: isStalled ? "obstacle" : "primary",
      model: mod,
      castWho: it.who,
      castState: it.state || "",
      seed: (scene.n || 1) * 17 + idx + 3,
      lights: !isStalled && (hour >= 18.5 || hour < 6),
    });
  });

  // 2) If no primary vehicle from % CAST, detect from % CAST rider notes, props, bar, or narration
  const hasPrimary = () => vehicles.some((v) => v.role === "primary");
  const riderHints = castItems.map((it) => `${it.who} ${it.state || ""}`).join(" ");
  const hasVehAction = VEH_DRIVE_RE.test(allTxt) || VEH_BOARD_RE.test(allTxt) || VEH_RAM_RE.test(allTxt)
    || VEH_SWERVE_RE.test(allTxt) || VEH_BRAKE_RE.test(allTxt) || VEH_STUNT_RE.test(allTxt)
    || /\b(windscreen|windshield|bonnet|hood|tailgate|handlebar|steering wheel|driver['’]s window|car window|bus aisle|roof hatch)\b/i.test(allTxt)
    || VEH_SEAT_STATE.some((s) => s.re.test(riderHints));

  // (a generic verb — "the baton crashes across…", "halts", "heads down" — is a vehicle action only when this scene itself
  //  names a vehicle: its own text, a rider note or a layout vehicle mark; owner 2026-12-11, a phantom car in a hall)
  const vehNamed = !!inferVehicleModel(allTxt) || VEH_SEAT_STATE.some((s) => s.re.test(riderHints))
    || (layout?.marks || []).some((mk) => inferVehicleModel(`${mk.item || ""} ${mk.id || ""} ${mk.note || ""}`));
  if (!hasPrimary() && hasVehAction && vehNamed) {
    // Check layout vehicle marks, then props with vehicle models, then cast rider hints, then bar/narration
    let mod = null;
    for (const mk of layout?.marks || []) {
      const m = inferVehicleModel(`${mk.item || ""} ${mk.id || ""} ${mk.note || ""}`);
      if (m) { mod = m; break; }
    }
    if (!mod) {
      for (const pr of front.props || []) {
        const m = inferVehicleModel(`${pr.item?.ref || pr.item || ""} ${pr.name || ""} ${pr.look || ""}`);
        if (m) { mod = m; break; }
      }
    }
    if (!mod) mod = inferVehicleModel(riderHints);
    if (!mod) mod = inferVehicleModel(barTxt);
    if (!mod) mod = inferVehicleModel(lineTexts.join(" "));
    if (mod) {
      const baseName = mod.id === "motorbike" ? "bike" : mod.id;
      addVeh({
        id: `${baseName}1`,
        role: "primary",
        model: mod,
        seed: (scene.n || 1) * 19 + 5,
        lights: hour >= 18.5 || hour < 6,
      });
    }
  }

  // 3) Check for a stalled / blocking car mentioned in narration/shove if none in % CAST
  if (hasPrimary() && !vehicles.some((v) => v.role === "obstacle") && (VEH_SHOVE_RE.test(allTxt) || /\b(stalled|abandoned|blocking)\s+(car|sedan|van|truck|suv|vehicle)\b/i.test(allTxt))) {
    const mStall = /\b(stalled|abandoned|blocking|wrecked)\s+(?:[a-z]+\s+){0,2}(car|sedan|van|truck|suv|pickup|bus|vehicle)\b/i.exec(allTxt);
    const mod = inferVehicleModel(mStall ? mStall[0] : "abandoned sedan") || { id: "car", variant: "sedan", state: "abandoned" };
    addVeh({
      id: "stalled1",
      role: "obstacle",
      model: mod,
      seed: (scene.n || 1) * 23 + 7,
      lights: false,
    });
  }

  const nonRoadNotice = !vehicles.length && NON_ROAD_VEHICLE.test(allTxt)
    ? (NON_ROAD_VEHICLE.exec(allTxt)?.[0] || "non-road vehicle")
    : null;

  const primary = vehicles.find((v) => v.role === "primary") || null;
  const firstBoard = lineTexts.findIndex((t) => VEH_BOARD_RE.test(t));
  const firstDrive = lineTexts.findIndex((t) => VEH_DRIVE_RE.test(t) || VEH_RAM_RE.test(t) || VEH_SWERVE_RE.test(t) || /\b(windscreen|windshield|bonnet|tailgate|steering wheel|car window|bus aisle)\b/i.test(t));
  const castRider = castItems.some((it) => !isCastVehicleEntry(it.who, it.state) && VEH_SEAT_STATE.some((s) => s.re.test(`${it.who} ${it.state || ""}`)));
  const bus = primary?.model.id === "bus";
  const aboard = lineTexts.some((text) => /^(?:you|we) (?:drive|steer|ride|sit (?:in|on)|are (?:in|on|aboard))\b/i.test(text));
  const startsRiding = !!primary && (castRider || ((!bus || aboard) && firstDrive >= 0 && (firstBoard < 0 || firstDrive < firstBoard)));
  const hasMovingVehicles = !!primary && (VEH_DRIVE_RE.test(allTxt) || VEH_RAM_RE.test(allTxt) || VEH_SWERVE_RE.test(allTxt) || VEH_BRAKE_RE.test(allTxt) || VEH_STUNT_RE.test(allTxt) || /\b(chase|highway|road|avenue|street|convoy|moving|speeding)\b/i.test(barTxt));

  const dur = Math.max(4, (scene.end ?? 20) - (scene.start ?? 0));
  const cruiseSpeed = primary?.model?.id === "motorbike" ? 13.5 : primary?.model?.id === "bus" || primary?.model?.id === "truck" ? 8.5 : 10.5;
  const estDist = hasMovingVehicles ? Math.max(45, Math.min(280, Math.round(dur * cruiseSpeed * 0.72))) : 24;

  // Compute road heading & span for set.mjs (so outdoor fallback street & world.city.stage cover the drive)
  const yaw = cityAnchor?.outdoor && cityAnchor?.facingDeg != null ? (cityAnchor.facingDeg * Math.PI) / 180 : 0;
  const roadSpan = vehicles.length
    ? {
        axis: Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw)) ? "x" : "z",
        minX: Math.min(-14, Math.sin(yaw) * estDist - 12),
        maxX: Math.max(14, Math.sin(yaw) * estDist + 12),
        minZ: -16,
        maxZ: Math.max(24, Math.abs(Math.cos(yaw)) * estDist + 18),
        skipParked: true,
      }
    : null;

  return {
    vehicles,
    startsRiding,
    castRider,
    hasMovingVehicles,
    nonRoadNotice,
    roadSpan,
    estDist,
    yaw,
  };
}

function defaultSeatFor(vid, mod, people, p, lineText = "") {
  const ownTxt = `${p.note || ""} ${p.state || ""}`.toLowerCase();
  const relLines = lineText.split(/(?<=[.!?])\s+/).filter((s) => {
    const sl = s.toLowerCase();
    return p.id === "you" ? /\byou\b/.test(sl) : new RegExp(`\\b${p.id}\\b`, "i").test(sl);
  }).join(" ").toLowerCase();
  for (const src of [ownTxt, relLines]) {
    if (!src.trim()) continue;
    for (const s of VEH_SEAT_STATE) {
      if (s.re.test(src)) {
        if (s.seat === "bed" && mod.id !== "pickup" && mod.id !== "truck") continue;
        if (s.seat === "aisle" && mod.id !== "bus") continue;
        if (s.seat === "fork_stand" && !(mod.id === "work_machine" && mod.variant === "forklift")) continue;
        if (s.seat === "bucket_stand" && !(mod.id === "truck" && mod.variant === "bucket")) continue;
        if (s.seat === "ladder_top_stand" && !(mod.id === "emergency" && mod.variant === "fire_engine")) continue;
        if (s.seat === "crane_seat" && !(mod.id === "work_machine" && mod.variant === "mobile_crane")) continue;
        if (s.seat === "hatch_top" && mod.id !== "military" && !(mod.id === "pickup" && mod.variant === "armored")) continue;
        if (s.seat === "roof_top" && mod.id === "motorbike") continue;
        if (s.seat === "seat_pillion" && mod.id !== "motorbike") continue;
        if (s.seat === "bed" && mod.id === "truck") return { seat: "cargo", onto: "cargo" };
        return { seat: s.seat, onto: s.onto || null };
      }
    }
  }
  if (mod.id === "bus" && /\b(aisle|pole|standing)\b/i.test(ownTxt)) return { seat: "aisle", onto: "aisle" };
  if (p.id === "you") return { seat: "seat_driver", onto: null };
  if (mod.id === "motorbike") return { seat: "seat_pillion", onto: null };
  if (mod.id === "pickup" && people.filter((x) => !x.zombie).length > 2) return { seat: "bed", onto: "bed" };
  return { seat: "seat_front", onto: null };
}

function doorForSeat(geo, seat) {
  const map = { seat_driver: "fl", seat_front: "fr", seat_rear_l: "rl", seat_rear_r: "rr" };
  const want = map[seat] || "fl";
  if (geo?.doors?.[`door_${want}`]) return want;
  const first = Object.keys(geo?.doors || {})[0];
  return first ? first.replace(/^door_/, "") : "fl";
}

function resolveRoadPoint(s, baseOrigin, yaw, roadLine = null, laneOff = 0) {
  // If we have a real city road polyline, walk along it from the nearest point to baseOrigin
  if (Array.isArray(roadLine) && roadLine.length >= 2) {
    let acc = 0;
    const pts = [roadLine[0]];
    const segLen = [];
    for (let i = 1; i < roadLine.length; i++) {
      const d = Math.hypot(roadLine[i][0] - roadLine[i - 1][0], roadLine[i][1] - roadLine[i - 1][1]);
      if (d > 0.2) { pts.push(roadLine[i]); segLen.push(d); }
    }
    if (pts.length >= 2) {
      // Find closest vertex to [0,0] as start, advance along +dir
      let bestI = 0, bestD = Infinity;
      pts.forEach((p, idx) => { const d = Math.hypot(p[0] - baseOrigin[0], p[1] - baseOrigin[1]); if (d < bestD) { bestD = d; bestI = idx; } });
      const dirSign = bestI < pts.length - 1 ? 1 : -1;
      let rem = s;
      let cur = bestI;
      while (cur + dirSign >= 0 && cur + dirSign < pts.length) {
        const a = pts[cur], b = pts[cur + dirSign];
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
        if (rem <= L) {
          const u = rem / L;
          const px = a[0] + dx * u, pz = a[1] + dz * u;
          const nx = -dz / L, nz = dx / L;
          return [r2(px + nx * laneOff), r2(pz + nz * laneOff)];
        }
        rem -= L;
        cur += dirSign;
      }
      const last = pts[cur], prev = pts[Math.max(0, Math.min(pts.length - 1, cur - dirSign))];
      const dx = last[0] - prev[0], dz = last[1] - prev[1], L = Math.hypot(dx, dz) || 1;
      const nx = -dz / L, nz = dx / L;
      return [r2(last[0] + (dx / L) * rem + nx * laneOff), r2(last[1] + (dz / L) * rem + nz * laneOff)];
    }
  }
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -fz, rz = fx;
  return [r2(baseOrigin[0] + fx * s + rx * laneOff), r2(baseOrigin[1] + fz * s + rz * laneOff)];
}

/**
 * Compile vehicle specs, paths, boarding/riding/alighting tracks, and return live query context for fight.mjs & camera.
 */
export async function compileSceneVehicles({
  detected, scene, L, D, people, st, set, tr, at, busy, subjectOf, gap, stage, cityAnchor, moveToFn, onVehicles = null,
}) {
  if (detected?.coaches) return blockCoaches({
    coaches: detected.coaches, L, D, people, tr, at, point: vehiclePoint,
    prepare: (vehicles) => prepareVehicles({ vehicles }, KIT_URL), onVehicles,
  });
  if (!detected?.vehicles?.length) {
    if (detected?.nonRoadNotice) {
      gap(stage, { kind: "other", what: `scene mentions "${detected.nonRoadNotice}" (watercraft/rail/aircraft S3 auto-compiler not yet wired — stage vehicle manually or keep road vehicle)` });
    }
    return { vehicles: [], riders: new Map(), brakeTimes: [], stalledIds: [], fx: [], roadSpan: null };
  }

  const primaryRaw = detected.vehicles.find((v) => v.role === "primary") || detected.vehicles[0];
  const obstaclesRaw = detected.vehicles.filter((v) => v !== primaryRaw);

  // First prepare prototype vehicles to read exact geometry (doors, seats, wheel, bike vs car)
  const protoList = detected.vehicles.map((v) => ({ id: v.id, model: { ...v.model } }));
  await prepareVehicles({ vehicles: protoList }, KIT_URL);
  const protoGeo = new Map(protoList.map((v) => [v.id, vehicleGeo(v)]));

  const yaw = detected.yaw || (set?.road?.axis === "x" && !cityAnchor?.outdoor ? Math.PI / 2 : 0);
  const roadFallback = set?.road ? (set.road.axis === "x" ? [0, set.road.coord] : [set.road.coord, 0]) : [0, 0];
  const parkedMark = !detected.hasMovingVehicles
    ? [...(set?.marks?.values() ?? [])].find((m) => m.vehicle &&
        (Array.isArray(m.pos) ? m.pos.length >= 3 : Number.isFinite(m.x) && Number.isFinite(m.z)))
    : null;
  const origin = cityAnchor?.outdoor && cityAnchor?.roadCentre
    ? cityAnchor.roadCentre
    : parkedMark
      ? [r2(parkedMark.pos?.[0] ?? parkedMark.x), r2(parkedMark.pos?.[2] ?? parkedMark.z)]
      : roadFallback;
  let effYaw = parkedMark && parkedMark.yaw != null ? parkedMark.yaw : yaw;
  let roadLine = cityAnchor?.outdoor ? cityAnchor.roadLine : null;
  let originUse = origin;
  // a drive in a World Atlas city follows its streets (road-route.mjs, owner 2026-12-11): from the road point nearest the
  // stage, never straight down the stage's +z nor off the end of one road polyline (through houses and shop fronts)
  const drives = detected.hasMovingVehicles || detected.startsRiding || VEH_DRIVE_RE.test(L.map((l) => l.text || "").join(" "));
  const roads = drives ? cityRoads(set?.world) : null;
  let route = null;
  if (roads) {
    const cruiseGuess = primaryRaw.model.id === "motorbike" ? 13.0 : 10.5;
    const want = Math.max(80, cruiseGuess * D + 60);
    route = routeOnRoads(roads, origin, { heading: effYaw, length: want });
    // (far from any road — a park, open land: straight on until the first road it meets, then along that road)
    if (!route) route = routeViaNearestRoad(roads, origin, { heading: effYaw, length: want });
    if (route?.line?.length >= 2) {
      roadLine = route.line.map(([x, z]) => [r2(x), r2(z)]);
      originUse = roadLine[0];
      const d0 = [roadLine[1][0] - roadLine[0][0], roadLine[1][1] - roadLine[0][1]];
      effYaw = Math.atan2(d0[0], d0[1]);
      if (route.startDist > 3) gap(stage, { kind: "layout", what: `the drive starts on ${route.roadIds[0]} ${route.startDist.toFixed(1)} m from the set (the set is off the road)` });
    } else route = null;
  }
  const routeLen = route ? route.length : Infinity;
  const gPrimary = protoGeo.get(primaryRaw.id);
  const isBike = primaryRaw.model.id === "motorbike";

  // Scan timeline for boarding, driving, swerves, brakes, reverses, alighting, stunts, shoves, and vehicle FX
  let tBoard = null, boardLine = null, boardHow = "walk", boardOnto = null;
  let tAlight = null, alightLine = null, alightHow = "step";
  let tDriveStart = detected.startsRiding ? 0 : null;
  const swerves = [];
  const brakes = [];
  const reverses = [];
  const stunts = [];
  const vehFx = [];
  const cannonCues = [];
  let wantsCrush = false;
  let wantsShove = false;

  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    const text = l.text || "";
    if (!l.dialogue) {
      if (tBoard == null && VEH_BOARD_RE.test(text) && !/\b(bed|tailgate)\b/i.test(text)) {
        tBoard = r3(Math.max(0.2, l.a + 0.35));
        boardLine = l;
        if (/\b(roof hatch|turret hatch|cupola|through the hatch)\b/i.test(text)) boardOnto = "hatch";
        else if (/\b(?:onto|up onto|on top of) (?:the )?(?:van |truck |bus |ambulance |apc |tank |vehicle )?roof\b/i.test(text)) boardOnto = "roof";
        else if (/\b(dives?|leaps?|yanks?|rushes?|scrambles?)\b/i.test(text) || (l.tags || []).includes("DANGER")) boardHow = "dive";
      }
      if (VEH_BOARD_RE.test(text) && /\b(bed|tailgate|cargo|flatbed|truck|aboard)\b/i.test(text) && /\b(jumps?|runs?|sprints?|dives?|pulls?|hauls?)\b/i.test(text)) {
        boardOnto = /\b(pulls?|hauls?)\b/i.test(text) ? "bed_pulled" : "bed_jump";
        tBoard = r3(Math.max(0.4, l.a + 0.5));
        boardLine = l;
      }
      if (VEH_DRIVE_RE.test(text) && tDriveStart == null) {
        tDriveStart = r3(Math.max(0.2, l.a + 0.2));
      }
      if (VEH_SWERVE_RE.test(text)) {
        const dir = /\bleft\b/i.test(text) ? 1 : /\bright\b/i.test(text) ? -1 : (swerves.length % 2 === 0 ? 1 : -1);
        swerves.push({ t: r3(l.a + 0.35), dir, line: l });
      }
      if (VEH_BRAKE_RE.test(text)) {
        brakes.push({ t: r3(Math.min(D - 0.5, l.a + 0.55)), line: l });
      }
      if (VEH_REVERSE_RE.test(text)) {
        reverses.push([r3(l.a + 0.15), r3(Math.min(D, l.b + 0.6))]);
      }
      if (VEH_ALIGHT_RE.test(text) && !/\bsteps? out of (?:the )?line\b/i.test(text) && (tBoard == null || l.a > tBoard + 0.5)) {
        tAlight = r3(Math.max(0.5, l.a + 0.3));
        alightLine = l;
        if (/\b(jumps?|leaps?|vaults?|bails?|dives?)\b/i.test(text)) alightHow = /\b(bed|rail|pickup)\b/i.test(text) ? "jump" : "quick";
      }
      if (VEH_RAM_RE.test(text)) wantsCrush = true;
      if (VEH_SHOVE_RE.test(text)) wantsShove = true;
      if (VEH_STUNT_RE.test(text) && isBike) {
        const tS = r3(l.a + 0.25), tE = r3(Math.min(D - 0.3, Math.max(l.a + 1.4, l.b - 0.1)));
        if (/\bskids?|powerslides?\b/i.test(text)) stunts.push({ kind: "skid", t0: tS, t1: tE, side: /\bleft\b/i.test(text) ? "left" : "right", angle: 34 });
        else if (/\bwheelie\b/i.test(text)) stunts.push({ kind: "wheelie", t0: tS, t1: tE, angle: 24 });
        else if (/\bstoppie\b/i.test(text)) stunts.push({ kind: "stoppie", t0: tS, t1: tE, angle: 14 });
        else if (/\bjumps?\b/i.test(text)) stunts.push({ kind: "jump", t0: tS, t1: tE, ramp: true });
        else if (/\bcrashes?|lays? the bike down\b/i.test(text)) stunts.push({ kind: "crash", t: tS, side: /\bright\b/i.test(text) ? "right" : "left" });
      }
      if (!isBike) {
        const tEv = r3(Math.min(D - 0.3, l.a + 0.35));
        if (/\b(flips?\s+over|rolls?\s+over|tips?\s+onto\s+its\s+side|overturns?)\b/i.test(text)) {
          vehFx.push({ kind: "car_tip", vehicle: primaryRaw.id, t: tEv, side: /\bleft\b/i.test(text) ? "left" : "right", dur: 0.85 });
          brakes.push({ t: r3(Math.min(D - 0.5, tEv + 0.2)), line: l });
        } else if (/\b(crashes?\s+into|smashes?\s+into|slams?\s+into|wrecks?)\b/i.test(text)) {
          vehFx.push({ kind: "car_crash", vehicle: primaryRaw.id, t: tEv, state: "wrecked", glass: true, smoke: true });
          brakes.push({ t: r3(Math.min(D - 0.5, tEv + 0.1)), line: l });
        }
        if (/\b(catches?\s+fire|engine\s+burns?|flames?\s+(?:pour|shoot)|hood\s+(?:is\s+)?on\s+fire|bonnet\s+(?:is\s+)?on\s+fire)\b/i.test(text)) {
          vehFx.push({ kind: "car_fire", vehicle: primaryRaw.id, t: tEv, fire: 2.0, until: r3(D + 2), size: 1.0, soot: 0.8 });
        }
        if (/\b(car|truck|van|suv|pickup|bus|vehicle|tank)\b.*\b(explodes?|blows?\s+up|detonates?)\b|\b(explodes?|blows?\s+up|detonates?)\b.*\b(car|truck|van|suv|pickup|bus|vehicle)\b/i.test(text)) {
          vehFx.push({ kind: "car_blast", vehicle: primaryRaw.id, t: tEv, size: 1.3 });
        }
        if (primaryRaw.model.id === "military" && (primaryRaw.model.variant === "tank" || primaryRaw.model.variant === "apc")
          && /\b(turret\s+(?:turns?|rotates?|swings?|tracks?|aims?|traverses?)|main\s+gun|120\s*mm|30\s*mm|autocannon|(?:cannon|tank|apc)\s+(?:fires?|blasts?|booms?|roars?|shells?))\b/i.test(text)) {
          cannonCues.push({ t: r3(Math.min(D - 0.3, l.a + 0.5)), text });
        }
      }
    }
  }

  // Ensure vehicle holds still during static boarding/alighting clips (motion-board.js requires stationary vehicle for car_get_in/bike_mount/car_get_out)
  const isMovingBedBoard = boardOnto === "bed_jump" || boardOnto === "bed_pulled";
  const boardDur = isBike ? 2.5 : boardOnto ? 4.3 : boardHow === "dive" ? 1.7 : 2.7;
  const alightDur = isBike ? 2.5 : alightHow === "jump" ? 0.5 : alightHow === "quick" ? 1.6 : 2.6;

  // Build path keyframes: [{ t, pos, v?, stop?, round? }]
  const cruiseSpeed = isBike ? 13.0 : primaryRaw.model.id === "bus" || primaryRaw.model.id === "truck" ? 8.2 : wantsCrush ? 7.5 : 10.2;
  const pathPts = [];
  let sCur = 0;
  const pushPt = (t, s, lane = 0, extra = {}) => {
    // (the route ends where the street network does: the vehicle stops short of the end, never off it)
    if (s > routeLen - 3) { s = routeLen - 3; extra = { ...extra, stop: true }; }
    const pos = resolveRoadPoint(s, originUse, effYaw, roadLine, lane);
    if (pathPts.length && Math.abs(pathPts[pathPts.length - 1].t - t) < 0.08) {
      Object.assign(pathPts[pathPts.length - 1], { pos, ...extra, _s: s, _lane: lane });
    } else {
      pathPts.push({ t: r3(t), pos, ...extra, _s: s, _lane: lane });
    }
  };

  const holdUntil = (tBoard != null && !isMovingBedBoard)
    ? Math.max(tDriveStart ?? 0, tBoard + boardDur + 0.15)
    : (tDriveStart ?? (detected.startsRiding ? 0 : D + 1));

  if (!detected.hasMovingVehicles && tDriveStart == null && !isMovingBedBoard) {
    // Stationary vehicle scene (e.g. zombies slapping glass / dragging someone out of a parked car)
    pushPt(0, 0, 0);
  } else {
    let tCur = 0;
    pushPt(0, 0, 0);
    if (holdUntil > 0.15) {
      pushPt(Math.min(D, holdUntil), 0, 0, { stop: true });
      tCur = Math.min(D, holdUntil);
    }
    const tEndDrive = tAlight != null && alightHow !== "jump" ? Math.max(tCur + 0.8, tAlight - 0.3) : D;
    const events = [
      ...swerves.map((e) => ({ ...e, kind: "swerve" })),
      ...brakes.map((e) => ({ ...e, kind: "brake" })),
    ].filter((e) => e.t > tCur + 0.4 && e.t < tEndDrive - 0.3).sort((a, b) => a.t - b.t);

    let lane = 0;
    for (const ev of events) {
      const dt = Math.max(0.3, ev.t - tCur);
      const rev = reverses.some(([a, b]) => ev.t >= a && ev.t <= b);
      const spd = ev.kind === "brake" ? cruiseSpeed * 0.72 : cruiseSpeed;
      sCur += (rev ? -1 : 1) * spd * dt;
      if (ev.kind === "swerve") {
        lane = ev.dir * 1.85;
        pushPt(ev.t, sCur, lane, { round: 4.5, v: r2(cruiseSpeed * 0.85) });
        tCur = ev.t;
      } else if (ev.kind === "brake") {
        // Hard brake ramp: cruise speed right up to brake start -> sharp stop 0.65 s later (throws bonnet riders forward cleanly)
        if (ev.t - tCur > 0.45) {
          const tPre = r3(ev.t - 0.15);
          sCur -= spd * 0.15;
          pushPt(tPre, sCur, lane, { v: r2(cruiseSpeed) });
          tCur = tPre;
        }
        sCur += spd * 0.35;
        const tStop = r3(Math.min(tEndDrive - 0.2, ev.t + 0.55));
        pushPt(tStop, sCur, lane, { stop: true, ease: "brake" });
        tCur = tStop;
        // Brief pause after hard brake unless end of drive
        if (tStop + 1.0 < tEndDrive) {
          pushPt(tStop + 0.7, sCur, lane, { stop: true });
          tCur = tStop + 0.7;
        }
      }
    }
    if (tEndDrive > tCur + 0.25) {
      const dt = tEndDrive - tCur;
      const rev = reverses.some(([a, b]) => tEndDrive >= a && a >= tCur);
      sCur += (rev ? -1 : 1) * cruiseSpeed * dt;
      pushPt(tEndDrive, sCur, lane, tAlight != null ? { stop: true } : {});
      tCur = tEndDrive;
    }
    if (tEndDrive < D && tAlight != null) {
      pushPt(D, sCur, lane, { stop: true });
    }
  }

  // A drive along a real road (a city route or the anchor's road line): keys every ~7 m along it, so the vehicle's
  // curve follows the street between the event keys instead of cutting straight across (through the buildings) —
  // their times follow the leg's own speed profile (eased from / to a stop the way the engine eases a leg)
  if (roadLine && pathPts.length >= 2) {
    const dense = [pathPts[0]];
    const legEnds = new Set(pathPts.map((k, i) => (k.stop || i === 0 || i === pathPts.length - 1 ? i : -1)).filter((i) => i >= 0));
    for (let i = 1; i < pathPts.length; i++) {
      const a = pathPts[i - 1], b = pathPts[i], ds = (b._s ?? 0) - (a._s ?? 0);
      const n = Math.floor(Math.abs(ds) / 7);
      if (n >= 1 && b.t - a.t > 0.4) {
        // the leg this pair sits in starts / ends at rest? (the engine splits legs at stop keys)
        const zs = legEnds.has(i - 1), ze = legEnds.has(i);
        const h = (u) => (zs && ze ? 0.4 * u + 0.6 * (3 * u * u - 2 * u * u * u) : zs ? 0.45 * u + 0.55 * u * u : ze ? 0.45 * u + 0.55 * (2 * u - u * u) : u);
        for (let j = 1; j <= n; j++) {
          const q = j / (n + 1);
          let lo = 0, hi = 1;
          for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (h(m) < q) lo = m; else hi = m; }
          const u = (lo + hi) / 2, sQ = a._s + ds * q, lane = (a._lane ?? 0) + ((b._lane ?? 0) - (a._lane ?? 0)) * q;
          dense.push({ t: r3(a.t + (b.t - a.t) * u), pos: resolveRoadPoint(sQ, originUse, effYaw, roadLine, lane) });
        }
      }
      dense.push(b);
    }
    pathPts.length = 0;
    pathPts.push(...dense);
  }
  for (const k of pathPts) { delete k._s; delete k._lane; }

  // Build obstacle/stalled vehicles ahead on the road if needed
  const compiledVehicles = [];
  const primarySpec = {
    id: primaryRaw.id,
    model: primaryRaw.model,
    curve: true,
    ease: "smooth",
    round: 5.0,
    ...(primaryRaw.lights ? { lights: true } : {}),
    ...(wantsCrush && !isBike ? { crush: true } : {}),
    ...(reverses.length ? { reverse: reverses } : {}),
    ...(stunts.length ? { stunts } : {}),
    ...(pathPts.length === 1 ? { yaw: r3(effYaw) } : {}),
    path: pathPts,
  };
  compiledVehicles.push(primarySpec);

  const stalledIds = [];
  for (const obs of obstaclesRaw) {
    // Place stalled car ahead on the road at ~48% of primary drive distance (or s = 12 m if stationary)
    const maxS = Math.max(12, sCur * 0.48);
    const sObs = Math.min(maxS, routeLen - 8);
    const pos = resolveRoadPoint(sObs, originUse, effYaw, roadLine, 0.45);
    const pos2 = resolveRoadPoint(sObs + 1.5, originUse, effYaw, roadLine, 0.45);
    const roadYaw = Math.hypot(pos2[0] - pos[0], pos2[1] - pos[1]) > 0.2 ? Math.atan2(pos2[0] - pos[0], pos2[1] - pos[1]) : effYaw;
    const obsSpec = {
      id: obs.id,
      model: obs.model,
      curve: true,
      yaw: r3(roadYaw + 1.18),
      path: [{ t: 0, pos }],
    };
    compiledVehicles.push(obsSpec);
    stalledIds.push(obs.id);
    if (wantsShove || obs.role === "obstacle") {
      (primarySpec.shoves ||= []).push({ target: obs.id });
    }
  }

  // Prepare vehicles so vehicleAt / vehiclePoint / vehicleGeo work immediately
  await prepareVehicles({ vehicles: compiledVehicles }, KIT_URL);
  onVehicles?.(compiledVehicles);

  // Compile military tank/apc turret aim & cannon/autocannon fire FX
  if (cannonCues.length) {
    const isApc = primaryRaw.model.variant === "apc";
    const zombies = people.filter((p) => p.zombie);
    for (const cc of cannonCues) {
      const vp = vehicleAt(primarySpec, cc.t);
      const side = /\bleft\b/i.test(cc.text) ? 0.62 : /\bright\b/i.test(cc.text) ? -0.62 : 0;
      let target = [r2(vp.x + Math.sin(vp.yaw + side) * 24), 0.9, r2(vp.z + Math.cos(vp.yaw + side) * 24)];
      if (!side && zombies.length) {
        const zNear = zombies.slice().sort((a, b) => Math.hypot((a.pos?.[0] ?? 0) - vp.x, (a.pos?.[1] ?? 0) - vp.z) - Math.hypot((b.pos?.[0] ?? 0) - vp.x, (b.pos?.[1] ?? 0) - vp.z))[0];
        if (zNear?.pos) target = [r2(zNear.pos[0]), 0.95, r2(zNear.pos[1])];
      }
      vehFx.push({
        kind: isApc ? "apc_fire" : "tank_fire",
        vehicle: primarySpec.id,
        t: cc.t,
        target,
        ...(isApc ? { bursts: 4, rate: 0.16 } : { size: 1.25 }),
      });
    }
  }

  // Assign riders to vehicles (people in % CAST who are not zombies)
  const riders = new Map();
  const living = people.filter((p) => !p.zombie);
  const usedSeats = new Set();
  const seatCandidates = isBike
    ? ["seat_driver", "seat_pillion"]
    : primaryRaw.model.id === "pickup"
      ? ["seat_driver", "seat_front", "bed"]
      : primaryRaw.model.id === "truck"
        ? (primaryRaw.model.variant === "bucket" ? ["seat_driver", "bucket_stand", "seat_front"] : ["seat_driver", "seat_front", "cargo"])
        : primaryRaw.model.id === "bus"
          ? ["seat_driver", "aisle"]
          : primaryRaw.model.id === "military"
            ? ["seat_driver", "hatch_top", "seat_front"]
            : ["seat_driver", "seat_front", "seat_rear_l", "seat_rear_r"];

  // Assign "you" first so the hero gets seat_driver (or explicit bed/pillion/hatch if stated)
  const orderedLiving = [...living].sort((a, b) => (a.id === "you" ? -1 : b.id === "you" ? 1 : 0));
  let driverId = null;

  for (const p of orderedLiving) {
    // Only assign people who actually ride in this scene (either startsRiding, or boards, or explicitly mentioned on vehicle)
    const pTxt = `${p.note || ""} ${p.state || ""}`;
    const explicitSeat = VEH_SEAT_STATE.some((s) => s.re.test(pTxt));
    const explicitlyOnFoot = /\b(outside|verge|shoulder|street|running|foot|chasing)\b/i.test(pTxt);
    const mentionedBoarding = boardLine && !explicitSeat && (explicitlyOnFoot || p.id === "you" || subjectOf(boardLine, people) === p || new RegExp(`\\b${p.id}\\b`, "i").test(boardLine.text));
    // A named driver in the cast does not put the rest of the scene on the bus.
    if (detected.castRider && !explicitSeat && !mentionedBoarding) continue;
    if (primaryRaw.model.id === "bus" && !explicitSeat && !detected.startsRiding &&
        (!mentionedBoarding || !/\b(bus|coach|aboard|aisle)\b/i.test(boardLine.text))) continue;
    if (!detected.startsRiding && !explicitSeat && !mentionedBoarding && living.length > 2) continue;

    const pref = defaultSeatFor(primarySpec.id, primaryRaw.model, people, p, L.map((x) => x.text).join(" "));
    let seat = pref.seat;
    let onto = pref.onto;
    if (mentionedBoarding && isMovingBedBoard) {
      seat = gPrimary?.anchors?.bed ? "bed" : "cargo";
      onto = seat;
    } else if (mentionedBoarding && (boardOnto === "hatch" || boardOnto === "roof") && !explicitSeat) {
      onto = boardOnto;
      seat = boardOnto === "hatch" ? "hatch_top" : "roof_top";
    } else if (usedSeats.has(seat) && seat !== "bed" && seat !== "cargo" && seat !== "aisle" && seat !== "roof_top") {
      seat = seatCandidates.find((s) => !usedSeats.has(s) && (s === "bed" || s === "cargo" || s === "aisle" || gPrimary?.anchors?.[s])) || (gPrimary?.cargo ? gPrimary.cargo.anchor : "bed");
      if (seat === "bed" || seat === "cargo" || seat === "aisle") onto = seat;
    }
    usedSeats.add(seat);
    if (seat === "seat_driver") driverId = p.id;

    const m = tr.get(p.id);
    const door = doorForSeat(gPrimary, seat);
    const holdArg = seat === "seat_pillion" && driverId ? driverId : undefined;
    const alightsSelf = tAlight != null && (!(alightHow === "jump" && onto !== "bed") || subjectOf(alightLine, people) === p);

    if (detected.startsRiding && !mentionedBoarding) {
      const tEndRide = alightsSelf ? tAlight : D + 60;
      const bedRideEnd = alightsSelf && alightHow !== "jump" ? tAlight : D + 60;
      const seatPt = vehiclePoint(primarySpec, onto === "bed" ? "bed" : onto === "cargo" ? (gPrimary?.cargo?.anchor || "cargo") : onto === "roof" ? "roof_top" : onto === "aisle" ? "aisle_front" : seat, 0);
      if (seatPt) {
        p.pos = [r3(seatPt.x), r3(seatPt.z)];
        p.yaw = r3(effYaw);
        at.set(p.id, [...p.pos]);
      }
      if (onto === "aisle") {
        m.board = [...(m.board || []), { t: 0, vehicle: primarySpec.id, onto: "aisle", spot: 0.6, pole: true }];
      } else if (onto === "fork" || onto === "bucket" || onto === "ladder") {
        m.ride = [...(m.ride || []), { t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat, point: "root", worldUp: true }];
        m.segs = [{ t0: 0, clip: "idle_alert" }];
      } else if (onto === "bed" || onto === "cargo") {
        m.ride = [...(m.ride || []), { t0: 0, t1: bedRideEnd, vehicle: primarySpec.id, seat: onto === "bed" ? "bed" : (gPrimary?.cargo?.anchor || "cargo"), point: "root" }];
        m.segs = [{ t0: 0, clip: "stand_ride" }];
      } else if (onto === "roof" || seat === "roof_top") {
        m.ride = [...(m.ride || []), { t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat: "roof_top", point: "root" }];
        m.segs = [{ t0: 0, clip: "roof_stand" }];
      } else if (seat === "hatch_top") {
        m.ride = [...(m.ride || []), { t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat: "hatch_top", point: "pelvis" }];
        m.segs = [{ t0: 0, clip: "hatch_gunner" }];
      } else if (isBike) {
        m.ride = [...(m.ride || []), { t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat, point: "pelvis", offset: [0, 0.05, 0.05] }];
        m.segs = [{ t0: 0, clip: seat === "seat_pillion" ? "pillion_ride" : "bike_ride" }];
        if (seat === "seat_driver") {
          m.reach = [
            ...(m.reach || []),
            { t0: 0, t1: tEndRide, limb: "handL", target: { vehicle: primarySpec.id, point: "grip_bar_l" }, hand: "grip", board: true },
            { t0: 0, t1: tEndRide, limb: "handR", target: { vehicle: primarySpec.id, point: "grip_bar_r" }, hand: "grip", board: true },
            { t0: 0, t1: tEndRide, limb: "footL", target: { vehicle: primarySpec.id, point: "foot_l" }, board: true },
            { t0: 0, t1: tEndRide, limb: "footR", target: { vehicle: primarySpec.id, point: "foot_r" }, board: true },
          ];
        }
      } else {
        m.ride = [...(m.ride || []), { t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat, sway: 1 }];
        m.segs = [{ t0: 0, clip: seat === "seat_driver" ? "sit_drive" : "sit_ride" }];
        for (const [ra, rb] of reverses) {
          if (seat === "seat_driver") {
            m.segs.push({ t0: ra, clip: "sit_drive_back", fade: 0.3 }, { t0: rb, clip: "sit_drive", fade: 0.35 });
          }
        }
        if (seat === "seat_driver" && gPrimary?.wheel) {
          m.reach = [
            ...(m.reach || []),
            { t0: 0, t1: tEndRide, limb: "handL", target: { vehicle: primarySpec.id, point: "wheel_l" }, hand: "grip", board: true },
            { t0: 0, t1: tEndRide, limb: "handR", target: { vehicle: primarySpec.id, point: "wheel_r" }, hand: "grip", board: true },
          ];
        }
      }
      if (alightsSelf) {
        m.alight = [...(m.alight || []), { t: tAlight, vehicle: primarySpec.id, ...(onto === "bed" && alightHow === "jump" ? { how: "jump", side: "left" } : { how: alightHow === "quick" ? "quick" : "step", door }) }];
        const endPt = vehiclePoint(primarySpec, isBike ? "mount_l" : `shut_${door}`, Math.min(D, tAlight + alightDur));
        if (endPt) at.set(p.id, [r3(endPt.x), r3(endPt.z)]);
      }
      riders.set(p.id, [{ t0: 0, t1: tEndRide, vehicle: primarySpec.id, seat, onto }]);
    } else if (tBoard != null) {
      // Actor starts on foot and walks/runs to board the vehicle at tBoard
      const targetPt = isBike
        ? (seat === "seat_pillion" ? "mount_pillion" : "mount_l")
        : onto === "bed"
          ? "tail_board"
          : onto === "cargo" ? "cargo_board"
          : onto === "roof" ? "roof_board"
          : onto === "hatch" ? "hatch_deck"
          : onto === "fork" ? "fork_approach"
          : onto === "bucket" ? "bucket_enter"
          : onto === "ladder" ? "ladder_base"
          : onto === "crane" ? "crane_enter"
          : (gPrimary?.doors?.[`door_${door}`]?.yMin > 0.6 ? `climb_${door}` : gPrimary?.doors?.[`door_${door}`] ? `board_${door}` : "cab_enter");
      const arriveBy = r3(Math.max(0.3, tBoard - 0.05));
      const bPt = vehiclePoint(primarySpec, targetPt, arriveBy);
      if (bPt && moveToFn) {
        const tWalkStart = isMovingBedBoard ? r3(Math.max(0, arriveBy - 2.6)) : Math.max(0, (boardLine?.a ?? 0) + 0.1);
        if (isMovingBedBoard) {
          const vpArr = vehicleAt(primarySpec, arriveBy);
          const fx = Math.sin(vpArr.yaw), fz = Math.cos(vpArr.yaw), rx = -fz, rz = fx;
          p.pos = [r3(bPt.x - fx * 8.2 + rx * 1.4), r3(bPt.z - fz * 8.2 + rz * 1.4)];
          at.set(p.id, [...p.pos]);
        }
        moveToFn(p, tWalkStart, [bPt.x, bPt.z], boardHow === "dive" || boardOnto ? "run" : "walk", arriveBy, boardLine, { vehicle: primarySpec.id, point: targetPt, at: arriveBy });
      }
      const bEv = (onto === "bed" || onto === "cargo")
        ? (boardOnto === "bed_pulled"
            ? { t: tBoard, vehicle: primarySpec.id, onto, how: "pulled", by: living.find((x) => x.id !== p.id && riders.has(x.id))?.id || driverId || living[0]?.id }
            : { t: tBoard, vehicle: primarySpec.id, onto, how: boardOnto === "bed_jump" ? "jump" : undefined })
        : onto === "aisle"
          ? { t: tBoard, vehicle: primarySpec.id, onto: "aisle", spot: 0.6, pole: true }
          : (onto === "fork" || onto === "bucket" || onto === "ladder" || onto === "crane" || onto === "hatch" || onto === "roof")
            ? { t: tBoard, vehicle: primarySpec.id, onto, seat }
          : isBike
            ? { t: tBoard, vehicle: primarySpec.id, seat, ...(holdArg ? { hold: holdArg } : {}) }
            : { t: tBoard, vehicle: primarySpec.id, door, seat, how: boardHow };
      m.board = [...(m.board || []), bEv];
      const tEndRide = alightsSelf ? tAlight : D + 60;
      if (alightsSelf) {
        m.alight = [...(m.alight || []), { t: tAlight, vehicle: primarySpec.id, ...((onto === "bed" || onto === "cargo") && alightHow === "jump" ? { how: "jump", side: "left" } : { how: alightHow === "quick" ? "quick" : "step", door }) }];
      }
      const seatPtEnd = vehiclePoint(primarySpec, onto === "bed" ? "bed" : onto === "cargo" ? (gPrimary?.cargo?.anchor || "cargo") : seat, Math.min(D, tBoard + boardDur));
      if (seatPtEnd) at.set(p.id, [r3(seatPtEnd.x), r3(seatPtEnd.z)]);
      riders.set(p.id, [{ t0: r3(tBoard + boardDur * 0.4), t1: tEndRide, vehicle: primarySpec.id, seat, onto }]);
    }
  }

  for (const [id, [ride]] of riders) {
    if (ride.onto || isBike) continue;
    const start = ride.t0 > 0 ? ride.t0 + 1.4 : 0;
    const lines = L.filter(l => subjectOf(l, people)?.id === id);
    const actions = cabinActions({ lines, brakes, swerves, seat: ride.seat, start, end: Math.min(D, ride.t1) });
    if (actions.length) tr.get(id).actions = actions;
  }

  // If someone is pulled onto a moving pickup bed, pair a helper with `haul` at tBoard - HAUL_LEAD
  if (boardOnto === "bed_pulled") {
    const pulled = living.find((p) => (tr.get(p.id)?.board || []).some((b) => b.onto === "bed" && b.how === "pulled"));
    const hauler = living.find((p) => p.id !== pulled?.id && riders.get(p.id)?.[0]?.onto === "bed")
      || living.find((p) => p.id !== pulled?.id && riders.has(p.id));
    if (pulled && hauler) {
      const hm = tr.get(hauler.id);
      hm.board = [...(hm.board || []), { t: r3(Math.max(0.2, tBoard - HAUL_LEAD)), vehicle: primarySpec.id, how: "haul", who: pulled.id }];
    }
  }

  return {
    vehicles: compiledVehicles,
    riders,
    brakeTimes: brakes.map((b) => r3(Math.max(0.2, b.t - 0.1))),
    stalledIds,
    fx: vehFx,
    primaryId: primarySpec.id,
    yaw: effYaw,
    origin: originUse,
    roadLine,
  };
}
