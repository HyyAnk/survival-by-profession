#!/usr/bin/env node
/**
 * H3 Auto-Foley Engine (F9 — docs/h3-fx-roadmap.md §11, docs/h3-architecture.md).
 *
 * Reads the compiled H3 scene in plain Node (no browser):
 *   - fxScene.timeline() + expanded scene.fx: explosions (bang-near / bang-in / bang-far by camera distance + debris-fall),
 *     fire / fuel_sheet / burning bodies (ignite / ignite-small + fire-bed / fire-roar sampled by screen share ≥ 5 % / 25 %),
 *     molotov (throw-burn, glass-smash), smoke_grenade / tear_gas / steam (smoke-hiss, douse-hiss, throw, can clatter),
 *     glass / skylight / door_blast / wall_break / boards (cp-glass-crack, glass-smash, cp-glass-burst, door-slam-metal, stack-crash),
 *     collapses (roof_fold / beam_fall / facade_fold / stack_fall / collapse → stack-groan, stack-crash, dust-rumble),
 *     vehicles (car_crash, car_land, car_tip, scrape_sparks → cabin-crash, cp-clang, cp-glass-burst, cp-scrape-metal),
 *     water vs fire (spray-ext, pin-ext, water-main-gush, sprinkler-burst, splash-body, dirt-throw, stomp-embers, smother).
 *   - motion-track.js trackEvents(track): footsteps (surface-aware walk/run/wade), falls/landings, melee swings & hits,
 *     coughing in smoke, climbing (ladder/fence), reloading/dry-fire, vehicle boarding doors.
 *   - scene.shots (gunfire pistol/rifle/shotgun, outdoor/indoor), world.prefabs doors (openAnim, booms), crowdSim doors,
 *     and legacy eval* paths/tracks when an actor has no `motion` block.
 *
 * Spatial audio (pan, dist low-pass, indoor room reflections), hand-planned SFX suppression (scene.sfx),
 * and voice-aware ducking (sfxmix.mjs MIX + placeCue) before mixing to a single WAV stem (`foley_auto.wav` / `foley.wav`).
 *
 * Usage:
 *   node pipeline/h3/fx-foley.mjs <stageDir> [--out <wav>] [--attach] [--dry-run] [--report] [--json <cues.json>] [--force]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, CHANNEL_DIR, ensureDir, readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { MIX, mixClass, masteredSfx, placeCue } from "../lib/sfxmix.mjs";
import { readWav } from "../lib/pauses.mjs";
import { impactFoley, contactFilter } from "./impact-foley.mjs";
import { scratchFoley } from "./scratch-foley.mjs";
import { BLADE } from "../h2/weapon-kinds.mjs";
import { spatialFilter, stepGroup, fallGroup, kit, hash01, foleyFor as h2FoleyFor } from "../h2/foley-lib.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => +Number(v).toFixed(2);
const r3 = (v) => +Number(v).toFixed(3);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

let _libCache = null;
function loadLibrary() {
  if (_libCache) return _libCache;
  const raw = readJson(path.join(CHANNEL_DIR, "audio", "library.json"), { items: [] });
  const byId = new Map();
  for (const it of raw.items || []) {
    if (it && it.id && it.file) byId.set(it.id, it);
  }
  _libCache = byId;
  return byId;
}

const fileExistsMemo = new Map();
function audioFileExists(item) {
  if (!item?.file) return false;
  let ok = fileExistsMemo.get(item.file);
  if (ok === undefined) {
    ok = fs.existsSync(path.join(CHANNEL_DIR, "audio", item.file));
    fileExistsMemo.set(item.file, ok);
  }
  return ok;
}

/** Pick deterministically from a foley_kit group or a fallback list of library IDs, verifying file existence on disk. */
function pickSound(groupOrIds, seed, last = {}, libById = loadLibrary()) {
  const K = kit();
  const candidates = Array.isArray(groupOrIds)
    ? groupOrIds
    : (K[groupOrIds] && K[groupOrIds].length ? K[groupOrIds] : [groupOrIds]);
  const valid = candidates.filter((id) => audioFileExists(libById.get(id)));
  if (!valid.length) return null;
  let i = Math.floor(hash01(seed) * valid.length);
  const tag = Array.isArray(groupOrIds) ? groupOrIds[0] : groupOrIds;
  if (valid.length > 1 && valid[i] === last[tag]) i = (i + 1) % valid.length;
  last[tag] = valid[i];
  return valid[i];
}

// H3-specific planned SFX suppression extensions over H2 foley-lib.mjs
const H3_PLAN_CLASS = [
  ["scratch", /claw-scrape-metal|dead-fingers-scrape|nails-scrape-wood-door|claw-door-wood|door-scratch|scratch-door/, /(?!)/],
  ["collapse", /collapse|roof-collapse|stack-crash|wall-break|facade-fold|beam-fall/, /(?!)/],
  ["car_crash", /car-crash|car-skid-thud|tyre-wall-hit|car-hit-body|vehicle-crash|car-impact/, /(?!)/],
  ["car_land", /car-land|car-flip|cabin-crash/, /(?!)/],
  ["car_tip", /car-tip|bus-tip-crash/, /(?!)/],
  ["scrape", /scrape-metal|tyre-screech|tyre-skid|skid-metal/, /(?!)/],
  ["hose", /water-main-gush|water-spray-jet|hose-spray|water-cannon/, /(?!)/],
  ["sprinkler", /sprinklers?-burst|sprinklers?-hiss|sprinkler/, /(?!)/],
  ["creak", /stack-groan|groan|creak/, /door/],
  ["glass_crack", /glass-crack/, /(?!)/],
  ["break", /board-snap|wood-splinter|plank-snap/, /(?!)/],
  ["douse", /douse|smother|blanket-drop|stomp-embers|dirt-throw/, /(?!)/],
  ["bang", /(^|-)bang-(near|in|far)|grenade-boom/, /(?!)/],
  ["mound_groan", /pile-crowd-lean|zombie-groan-crowd|crowd-groan-banks|zombie-crowd-moan/, /(?!)/],
  ["mound_top", /zombie-crowd-close-snarl|zombie-snarl-lunge/, /(?!)/],
  ["boat_wash", /water-surface-burst|water-splash-big|water-splash-wade|water-main-gush/, /(?!)/],
  ["boat_motor", /small-engine-start|engine-start/, /(?!)/],
  ["boat_moor", /rope-creak|rope-slap/, /(?!)/],
  ["heli_rotor", /helicopter-|heli-landing-close|heli-crash-slam/, /(?!)/],
  ["heli_door", /helicopter-door-slide/, /(?!)/],
  ["rope_ladder", /rope-ladder-climb|rope-ladder-knock/, /(?!)/],
  ["plane_engine", /small-plane-|jet-engine-|jet-takeoff-|jet-taxi-|jet-pass-|jet-rolling-|jet-reverse-|apu-wind/, /(?!)/],
  ["plane_touchdown", /plane-touchdown|jet-touchdown-squeal|fol-jet-touchdown/, /(?!)/],
  ["plane_gear", /fol-jet-gear/, /(?!)/],
  ["plane_slide", /slide-inflate-bang|fol-slide-release|fol-bd-slide/, /(?!)/],
  ["plane_stairs", /jet-bridge-steps|pa-chime|fol-pa-chime/, /(?!)/],
  ["engine", /engine-start|suv-engine-roar|truck-engine-start|van-engine-rev|car-engine-tired/, /(?!)/],
];
const H3_WIN = {
  scratch: [-.15, 1.1],
  collapse: [-0.5, 1.5],
  car_crash: [-0.4, 0.8],
  car_land: [-0.3, 0.6],
  car_tip: [-0.4, 0.8],
  scrape: [-0.4, 1.4],
  hose: [-0.4, 2.2],
  sprinkler: [-0.4, 2.4],
  creak: [-0.4, 1.2],
  glass_crack: [-0.3, 0.5],
  break: [-0.3, 0.5],
  douse: [-0.4, 0.8],
  bang: [-0.3, 0.7],
  mound_groan: [-0.8, 2.2],
  mound_top: [-0.6, 1.6],
  boat_wash: [-0.3, 0.9],
  boat_motor: [-0.5, 1.8],
  boat_moor: [-0.4, 0.9],
  heli_rotor: [-1.0, 4.0],
  heli_door: [-0.3, 0.9],
  rope_ladder: [-0.3, 0.8],
  plane_engine: [-1.2, 4.5],
  plane_touchdown: [-0.4, 1.6],
  plane_gear: [-0.3, 1.2],
  plane_slide: [-0.4, 1.8],
  plane_stairs: [-0.3, 1.0],
  engine: [-0.8, 3.5],
};

function suppressByPlannedSfx(cues, sfx = [], duration = Infinity, beds = []) {
  const normSfx = (sfx || []).map((c) => {
    if (typeof c === "string") return { name: c, at: 0 };
    if (c && !c.name && (c.id || c.sfx)) return { ...c, name: c.id || c.sfx };
    return c;
  });
  // First apply standard H2 foleyFor for shared classes (step, fall, hit, swish, gun, door, bang, debris, ignite, smash, throwb, firebed, hiss, cough, spray, pin, wade, swim, splash, climb)
  let out = h2FoleyFor(cues, normSfx, duration, beds);
  const planned = normSfx
    .filter((c) => c && c.name)
    .map((c) => {
      const name = String(c.name || "");
      const hit = H3_PLAN_CLASS.find(([, re, no]) => re.test(name) && !no.test(name));
      return hit ? { k: hit[0], at: +c.at || 0, dur: c.dur != null && Number.isFinite(+c.dur) ? +c.dur : null } : null;
    })
    .filter(Boolean);
  if (!planned.length) return out;
  return out.filter((q) => {
    const w = H3_WIN[q.k];
    if (!w) return true;
    return !planned.some((p) => p.k === q.k && q.at >= p.at + w[0] && q.at <= p.at + (p.dur ?? w[1]));
  });
}

// ---------------------------------------------------------------------------
// Geometry, Camera & Surface Helpers
// ---------------------------------------------------------------------------
function projectPoint(cam, p) {
  if (!cam || !p) return null;
  const fx = cam.look[0] - cam.pos[0];
  const fy = cam.look[1] - cam.pos[1];
  const fz = cam.look[2] - cam.pos[2];
  const fL = Math.hypot(fx, fy, fz) || 1;
  const f = [fx / fL, fy / fL, fz / fL];
  let rx = -f[2], ry = 0, rz = f[0];
  let rL = Math.hypot(rx, ry, rz);
  if (rL < 1e-4) { rx = 1; ry = 0; rz = 0; rL = 1; }
  const r = [rx / rL, ry / rL, rz / rL];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const px = p[0], py = p.length >= 3 ? p[1] : 0, pz = p.length >= 3 ? p[2] : p[1];
  const dx = px - cam.pos[0], dy = py - cam.pos[1], dz = pz - cam.pos[2];
  const z = dx * f[0] + dy * f[1] + dz * f[2];
  const dist3D = Math.hypot(dx, dy, dz);
  const tv = Math.tan(((cam.fov || 52) * Math.PI) / 360);
  if (z <= 0.1) {
    const sideDot = dist3D > 1e-4 ? (dx * r[0] + dy * r[1] + dz * r[2]) / dist3D : 0;
    return { inFrame: false, behind: true, z, dist3D, ndcX: 0, ndcY: 0, pan: Math.abs(sideDot) >= 0.08 ? clamp(sideDot * 0.45, -0.45, 0.45) : 0, tv };
  }
  const ndcX = (dx * r[0] + dy * r[1] + dz * r[2]) / (z * tv * (16 / 9));
  const ndcY = (dx * u[0] + dy * u[1] + dz * u[2]) / (z * tv);
  const inFrame = Math.abs(ndcX) <= 1.25 && Math.abs(ndcY) <= 1.25;
  const pan = Math.abs(ndcX) >= 0.07 ? clamp(ndcX * 0.52, -0.52, 0.52) : 0;
  return { inFrame, behind: false, z, dist3D, ndcX, ndcY, pan, tv };
}

function figureScaleAt(proj, height = 1.75) {
  if (!proj || proj.behind || proj.z <= 0.1) return { k: 0.5, dist: 0.5, pan: proj?.pan || 0, vis: false };
  const frac = height / (2 * proj.z * proj.tv);
  const k = clamp(Math.sqrt(frac / 0.35), 0.45, 1.15);
  const d = clamp((0.24 - frac) / 0.2, 0, 1);
  return { k, dist: d >= 0.2 ? r2(d) : 0, pan: r2(proj.pan), vis: proj.inFrame };
}

function fxDistAt(proj) {
  if (!proj) return 0;
  const d = proj.dist3D > 8 ? clamp((proj.dist3D - 8) / 36, 0, 0.9) : 0;
  return d >= 0.2 ? r2(d) : 0;
}

const SURF_RE = [
  ["wood", /wood|plank|timber|deck|board/i],
  ["metal", /metal|steel|iron|grate|catwalk|deck_plate/i],
  ["carpet", /carpet|rug/i],
  ["tile", /tile|lino|marble|vinyl/i],
  ["grass", /grass|lawn|meadow|turf/i],
  ["gravel", /gravel|shingle|ballast/i],
  ["dirt", /dirt|earth|soil/i],
  ["mud", /mud|swamp|marsh/i],
  ["wet", /wet|puddle/i],
  ["road", /road|asphalt|tarmac|street/i],
  ["stone", /stone|cobble|flagstone/i],
  ["sand", /sand|beach|dune/i],
  ["snow", /snow/i],
  ["concrete", /concrete|pavement|sidewalk|floor/i],
];

function inferSurfaceWord(str) {
  if (!str) return null;
  for (const [s, re] of SURF_RE) if (re.test(String(str))) return s;
  return null;
}

function makeEnvironmentHelpers({ world, scene, skyAt }) {
  const floors = (world.prefabs || []).filter((p) => p && p.type === "floor_plane" && Array.isArray(p.pos) && Array.isArray(p.size));
  const ceilings = (world.prefabs || []).filter((p) => p && p.type === "ceiling_plane" && Array.isArray(p.pos) && Array.isArray(p.size));
  const rooms = Object.values(world.rooms || {}).filter((r) => r && Array.isArray(r.box) && r.box.length === 2);
  const shelters = Array.isArray(world.sky?.shelter) ? world.sky.shelter : [];

  function inRectXZ(x, z, x0, z0, x1, z1) {
    return x >= Math.min(x0, x1) - 0.1 && x <= Math.max(x0, x1) + 0.1 && z >= Math.min(z0, z1) - 0.1 && z <= Math.max(z0, z1) + 0.1;
  }

  function isIndoorAt(p) {
    if (scene.indoor != null) return !!scene.indoor;
    if (world.indoor != null) return !!world.indoor;
    if (world.sky?.indoor === true) return true;
    const x = p ? p[0] : 0;
    const y = p && p.length >= 3 ? p[1] : 1.0;
    const z = p ? (p.length >= 3 ? p[2] : p[1]) : 0;
    for (const r of rooms) {
      const [a, b] = r.box;
      if (inRectXZ(x, z, a[0], a[2], b[0], b[2]) && y >= Math.min(a[1], b[1]) - 0.2 && y <= Math.max(a[1], b[1]) + 0.5) return true;
    }
    for (const c of ceilings) {
      const [cx, , cz] = c.pos, [sx, sz] = c.size;
      if (inRectXZ(x, z, cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2)) return true;
    }
    if (rooms.length > 0 || ceilings.length > 0) return false;
    // Fallback heuristic if no rooms/ceilings defined: check world name / backdrop
    return /custody|corridor|hall|room|interior|indoor|locker|gym|warehouse|bunker/i.test(String(world.name || scene.title || ""));
  }

  function surfaceAt(x, z, t) {
    if (scene.surface) return scene.surface;
    if (world.surface) return world.surface;
    const indoor = isIndoorAt([x, 0.5, z]);
    const inShelter = shelters.some((sh) => Array.isArray(sh) && sh.length === 4 && inRectXZ(x, z, sh[0], sh[1], sh[2], sh[3]));
    if (skyAt && !indoor && !inShelter) {
      const st = skyAt(t);
      if ((st.cover ?? 0) > 0.35 || (st.snow ?? 0) > 0.4) return "snow";
      if ((st.wet ?? 0) > 0.35) return "wet";
    }
    // Check floor planes top-down (last wins or smallest area wins)
    const hits = [];
    for (const fl of floors) {
      const [fx, , fz] = fl.pos, [sx, sz] = fl.size;
      if (inRectXZ(x, z, fx - sx / 2, fz - sz / 2, fx + sx / 2, fz + sz / 2)) {
        const s = fl.surface || inferSurfaceWord(fl.material) || inferSurfaceWord(fl.tex) || inferSurfaceWord(fl.id);
        if (s) hits.push({ area: sx * sz, s });
      }
    }
    if (hits.length) {
      hits.sort((a, b) => a.area - b.area);
      return hits[0].s;
    }
    if (world.city?.layout && !indoor) return "road";
    return "concrete";
  }

  return { isIndoorAt, surfaceAt };
}

// ---------------------------------------------------------------------------
// Voice Interval Detection (for placeCue voice-aware ducking)
// ---------------------------------------------------------------------------
export function detectSpeechIntervals(wavFile, { offset = 0, duration = Infinity } = {}) {
  if (!wavFile || !fs.existsSync(wavFile)) return [];
  const w = readWav(wavFile);
  if (!w || !w.x?.length) return [];
  const frame = 0.05;
  const hop = Math.max(1, Math.round(w.sr * frame));
  const rms = [];
  for (let i = 0; i + hop <= w.x.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += w.x[j] * w.x[j];
    rms.push(Math.sqrt(s / hop));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 0;
  if (peak < 1e-4) return [];
  const thr = Math.max(0.004, peak * 0.08);
  const raw = [];
  let start = -1;
  for (let k = 0; k <= rms.length; k++) {
    const active = k < rms.length && rms[k] >= thr;
    if (active && start < 0) start = k;
    if (!active && start >= 0) {
      raw.push({ start: start * frame, end: k * frame });
      start = -1;
    }
  }
  // Merge gaps shorter than 0.28 s
  const merged = [];
  for (const iv of raw) {
    if (merged.length && iv.start - merged[merged.length - 1].end < 0.28) {
      merged[merged.length - 1].end = iv.end;
    } else {
      merged.push({ ...iv });
    }
  }
  return merged
    .map((iv) => ({ start: iv.start - offset, end: iv.end - offset }))
    .filter((iv) => iv.end > 0 && iv.start < duration)
    .map((iv) => ({ start: Math.max(0, iv.start), end: Math.min(duration, iv.end) }));
}

function resolveVoiceIntervals({ epDir, scene, duration, voice = null, voiceSource = null, voiceOffset = 0 }) {
  if (Array.isArray(voice)) return voice;
  const intervals = [];
  const tlFile = path.join(epDir, "timeline.json");
  if (fs.existsSync(tlFile)) {
    const tl = readJson(tlFile, {});
    for (const e of tl.entries || []) {
      if (typeof e.start === "number" && typeof e.end === "number") {
        const s = e.start - voiceOffset, en = e.end - voiceOffset;
        if (en > 0 && s < duration) intervals.push({ start: Math.max(0, s), end: Math.min(duration, en) });
      }
    }
  }
  if (!intervals.length) {
    const src = voiceSource || (scene.audio?.narration ? path.join(epDir, "audio", scene.audio.narration) : null);
    if (src && fs.existsSync(src)) {
      intervals.push(...detectSpeechIntervals(src, { offset: voiceOffset, duration }));
    }
  }
  for (const sp of scene.speech || []) {
    if (typeof sp.t0 === "number" && typeof sp.t1 === "number" && sp.t1 > sp.t0) {
      intervals.push({ start: Math.max(0, sp.t0), end: Math.min(duration, sp.t1) });
    }
  }
  intervals.sort((a, b) => a.start - b.start);
  const merged = [];
  for (const iv of intervals) {
    if (merged.length && iv.start - merged[merged.length - 1].end < 0.15) {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, iv.end);
    } else {
      merged.push({ ...iv });
    }
  }
  return merged;
}

// ---------------------------------------------------------------------------
// Main Analysis: Scene + FX + Motion -> Foley Cues
// ---------------------------------------------------------------------------
export async function analyzeH3Foley({ epDir, world, cast, scene, duration: durOverride }) {
  const duration = Number(durOverride ?? scene.duration ?? 0);
  if (!(duration > 0)) return { cues: [], timeline: [], surface: "concrete", indoor: false, stats: {} };
  if (scene.foley === false) return { cues: [], timeline: [], surface: "concrete", indoor: false, stats: { disabled: true } };

  const THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);
  await imp("clips/index.js");
  const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
  if ((scene.vehicles || []).some((v) => v?.model)) {
    await prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/");
  }
  const { compileSceneTracks, rootAt, trackEvents, freezeTimes } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { createFxScene } = await imp("fx-scene.js");
  const { expandFx } = await imp("fx-expand.js");
  const { collectWaterSources } = await imp("fx-water.js");
  const kitCam = await imp("camera-kit.js");
  const { vehicleAt, vehicleBox, vehicleShoves, IS_WATERCRAFT, IS_AIRCRAFT, IS_FIXED_WING, IS_RAIL, rotorRpmAt, fixedWingEvents, gearAt, attachWatercraftEnv, resolveMooring, attachVehicleHydraulics, jointAt, hoistDropAt } = await imp("motion-vehicle.js");
  const { railDoorEvents } = await imp("rail.js");
  const { attachAircraftEnv } = await imp("motion-aircraft.js");
  const { stuntDust } = await imp("bike-decor.js");
  const { watercraftSpray } = await imp("watercraft-fx.js");
  if ((scene.vehicles || []).length) attachVehicleHydraulics(scene.vehicles, scene.fx);
  if ((scene.vehicles || []).some((v) => IS_WATERCRAFT(v) || IS_AIRCRAFT(v))) {
    await prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/");
    attachWatercraftEnv(scene, world);
    attachAircraftEnv(scene, world);
  }

  let skyAt = null;
  if (world.sky) {
    const { skyTimeline } = await import(pathToFileURL(path.join(ENGINE, "sky.js")).href);
    skyAt = skyTimeline(world.sky);
  }

  const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
  const castMap = new Map(entries);

  let tracks = new Map();
  try {
    tracks = compileSceneTracks(
      scene,
      entries,
      (id, cfg) => dimsForRig(cfg?.rig ?? cast.rig, cfg),
      (id, t) => {
        const sp = scene.actors?.[id];
        return sp?.path ? kitCam.pathAt(sp.path, t) : kitCam.trackPosAt(sp?.tracks, t);
      },
      world
    );
  } catch (err) {
    console.warn(`[H3 FOLEY] tracks did not compile (${err.message})`);
  }

  // Stand-in figures and prefabs in a Three.js Scene (same pattern as fx-check.mjs)
  const figures = new Map();
  for (const [id] of entries) {
    const root = new THREE.Object3D();
    const f = { root };
    for (const n of ["head", "shoulderL", "shoulderR", "hipL", "hipR", "handR", "handL"]) root.add((f[n] = new THREE.Object3D()));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial()));
    figures.set(id, f);
  }
  const prefabs = new Map(), glassMat = new THREE.MeshBasicMaterial();
  const three = new THREE.Scene();
  for (const sp of world.prefabs || []) {
    if (!sp?.id) continue;
    if (sp.type === "wall_box") {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...sp.size), new THREE.MeshStandardMaterial());
      mesh.position.set(...sp.pos);
      three.add(mesh);
      prefabs.set(sp.id, { mesh, objects: [mesh] });
    } else if (sp.type === "hinged_door") {
      const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
      const w = sp.width ?? 1.15, h = sp.height ?? 2.24, th = sp.thickness ?? 0.08;
      const ax = sp.alignX ?? (sp.hinge === "right" ? -1 : 1);
      const oriented = Boolean(sp.pos || sp.rotY != null || sp.wall);
      const rotY = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : 0;
      const piv = new THREE.Group();
      if (oriented) {
        const [gx, gy, gz] = sp.pos || sp.pivot || [0, 0, 0];
        const lpx = sp.pos ? -ax * w * 0.5 : 0;
        piv.position.set(gx + lpx * Math.cos(rotY), gy, gz - lpx * Math.sin(rotY));
        piv.rotation.y = rotY + (sp.baseAngle ?? 0);
      } else {
        piv.position.set(...(sp.pivot || [0, 0, 0]));
        piv.rotation.y = sp.baseAngle ?? -0.28;
      }
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, th), new THREE.MeshStandardMaterial());
      leaf.position.set(ax * w * 0.5, h * 0.5, 0);
      if (sp.glass) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), glassMat);
        win.position.set(0.15, 0.42, th * 0.5 + 0.012);
        leaf.add(win);
      }
      piv.add(leaf);
      three.add(piv);
      prefabs.set(sp.id, { group: piv, leaf, objects: [piv] });
    }
  }

  const actorPosAt = (id, t) => {
    const sp = scene.actors?.[id];
    if (sp) {
      if ((sp.showAt != null && t < sp.showAt) || (sp.hideAt != null && t >= sp.hideAt)) return null;
    }
    const tr = tracks.get(id);
    if (tr) {
      const r = rootAt(tr, t);
      return { x: r.x, y: r.y ?? 0, z: r.z, hx: r.x, hy: (r.y ?? 0) + 1.5, hz: r.z, yaw: r.yaw };
    }
    if (!sp) return null;
    if (sp.path) {
      const p = kitCam.pathAt(sp.path, t);
      return { x: p.x, y: 0, z: p.z, hx: p.x, hy: 1.5, hz: p.z };
    }
    const tp = kitCam.trackPosAt(sp.tracks, t);
    return tp ? { x: tp.x, y: 0, z: tp.z, hx: tp.x, hy: 1.5, hz: tp.z } : null;
  };

  let crowdSim = null;
  if (Array.isArray(scene.crowds) && scene.crowds.length) {
    const { compileCrowds } = await imp("crowd-sim.js");
    crowdSim = compileCrowds({
      sceneSpec: scene,
      tracks,
      world,
      cast,
      actorPosFn: actorPosAt,
      rootOf: actorPosAt,
    });
  }

  const warn0 = console.warn;
  let fxs = null;
  console.warn = () => {};
  try {
    fxs = createFxScene({ scene: three, figures, tracks, severs: null, noInk: [], sceneSpec: scene, prefabs, prefabCtx: { glassMat }, world, crowdSim });
  } finally {
    console.warn = warn0;
  }

  const fxTimeline = fxs ? fxs.timeline() : [];
  const expandedFx = expandFx(scene.fx || [], (id, tt) => (tracks.get(id) ? rootAt(tracks.get(id), tt) : null), scene.vehicles, scene.actors);
  const waterSources = collectWaterSources({
    fx: expandedFx.fx || [],
    world,
    sceneSpec: scene,
    actorsAt: (t) => entries.filter(([id]) => tracks.get(id)).map(([id, cfg]) => ({ id, ...rootAt(tracks.get(id), t), cfg })),
    vehicles: scene.vehicles,
    duration,
  });

  const vehiclesById = new Map((scene.vehicles || []).map((v) => [v.id, v]));
  const camShots = scene.camera?.shots || [];
  const defaultFov = scene.camera?.fov ?? 52;
  let lastValidCam = { pos: [0, 2.2, 6], look: [0, 1.0, 0], fov: defaultFov };
  function camAt(t) {
    if (!camShots.length) return lastValidCam;
    let active = camShots[camShots.length - 1];
    for (const cs of camShots) {
      if (t >= cs.t0 && t < cs.t1) { active = cs; break; }
    }
    const c = kitCam.cameraAt(active, t, actorPosAt, defaultFov, vehiclesById);
    if (c) { lastValidCam = c; return c; }
    return lastValidCam;
  }

  const { isIndoorAt, surfaceAt } = makeEnvironmentHelpers({ world, scene, skyAt });
  const libById = loadLibrary();
  const cues = [];
  const lastPick = {};

  const addCue = (k, groupOrIds, at, vol, why, seed, sp = null, extra = null) => {
    if (!Number.isFinite(at) || at < -0.02 || at > duration + 0.05) return;
    const tClamped = clamp(at, 0, Math.max(0, duration - 0.05));
    const name = pickSound(groupOrIds, `${k}:${seed}:${tClamped.toFixed(2)}`, lastPick, libById);
    if (!name) return;
    const cue = { name, at: r3(tClamped), vol: r3(clamp(vol, 0.05, 1.25)), k, why };
    if (sp) {
      if (sp.pan && Math.abs(sp.pan) >= 0.04) cue.pan = r2(clamp(sp.pan, -0.65, 0.65));
      if (sp.dist && sp.dist >= 0.2) cue.dist = r2(clamp(sp.dist, 0, 1));
      if (sp.room) cue.room = true;
    }
    if (extra) Object.assign(cue, extra);
    cues.push(cue);
    return cue;
  };

  const spatialForPoint = (p, t, { heightScale = false, halfDist = false } = {}) => {
    const cam = camAt(t);
    const proj = projectPoint(cam, p);
    const room = isIndoorAt(p);
    if (heightScale) {
      const f = figureScaleAt(proj, 1.75);
      return { pan: f.pan, dist: halfDist ? f.dist * 0.5 : f.dist, room, k: f.k, vis: f.vis, proj };
    }
    const dist = halfDist ? fxDistAt(proj) * 0.5 : fxDistAt(proj);
    return { pan: proj ? r2(proj.pan) : 0, dist: dist >= 0.2 ? r2(dist) : 0, room, k: 1, vis: proj ? proj.inFrame : true, proj };
  };

  // =========================================================================
  // 1) FX Timeline Events (F0 - F8)
  // =========================================================================
  const explosionTimes = fxTimeline.filter((e) => e.kind === "explosion").map((e) => e.t);
  const collapseImpactTimes = fxTimeline.filter((e) => e.kind === "collapse_impact").map((e) => e.t);
  let lastBurnIgniteT = -9;

  // Build fire descriptors for screen-share sampling (respecting F8 water suppression)
  const fireInstances = [];
  for (const e of expandedFx.fx || []) {
    if (!e || e.foley === false) continue;
    if (e.kind === "fire" && Array.isArray(e.at)) {
      const p = e.at.length >= 3 ? e.at : [e.at[0], 0.4, e.at[1]];
      const t0 = e.t ?? 0;
      let t1 = Math.min(e.until ?? duration, duration);
      const wh = waterSources.hitFireAt(p[0], p[1] ?? 0, p[2], t0, t1, e);
      if (wh && wh.tOut < t1) t1 = wh.tOut;
      if (t1 > t0 + 0.05) fireInstances.push({ t0, t1, at: p, w: e.w ?? 0.8, h: e.h ?? 1.2 });
    } else if (e.kind === "fuel_sheet" && e.ignite !== false) {
      const ig = e.ignite || {};
      const ti = ig.t ?? (e.t ?? 0) + (e.spread ?? 1.2);
      let t1 = Math.min(ti + (e.dur ?? 10), duration);
      let cx = 0, cz = 0, w = 2.6;
      if (Array.isArray(e.poly) && e.poly.length >= 3) {
        cx = e.poly.reduce((s, pt) => s + pt[0], 0) / e.poly.length;
        cz = e.poly.reduce((s, pt) => s + pt[1], 0) / e.poly.length;
        const xs = e.poly.map((pt) => pt[0]), zs = e.poly.map((pt) => pt[1]);
        w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      } else if (Array.isArray(e.at)) {
        cx = e.at[0]; cz = e.at.length >= 3 ? e.at[2] : e.at[1];
        w = (e.r ?? 1.6) * 2;
      }
      const wh = waterSources.hitFireAt(cx, 0, cz, ti, t1, e);
      if (wh && wh.tOut < t1) t1 = wh.tOut;
      if (t1 > ti + 0.05) fireInstances.push({ t0: ti, t1, at: [cx, 0.3, cz], w, h: e.h ?? 0.85 });
    }
  }
  for (const ev of fxTimeline) {
    if (ev.kind === "burn") {
      const until = Math.min(ev.until ?? duration, duration);
      fireInstances.push({
        t0: ev.t,
        t1: until,
        actor: ev.actor || null,
        at: ev.at || null,
        w: 0.75,
        h: 1.0,
      });
    }
  }

  // Merge close collapse_impact times so multi-panel cascades don't clip
  const rawCollapseImpacts = fxTimeline.filter((ev) => ev.kind === "collapse_impact").sort((a, b) => a.t - b.t);
  const mergedCollapseImpacts = [];
  for (const ev of rawCollapseImpacts) {
    const prev = mergedCollapseImpacts[mergedCollapseImpacts.length - 1];
    if (prev && ev.t - prev.t < 0.16) {
      prev.power = Math.max(prev.power ?? 1, ev.power ?? 1);
    } else {
      mergedCollapseImpacts.push({ ...ev });
    }
  }

  for (const ev of fxTimeline) {
    const p = ev.at || (ev.actor ? (() => { const a = actorPosAt(ev.actor, ev.t); return a ? [a.x, a.y + 0.8, a.z] : [0, 0.8, 0]; })() : [0, 0.5, 0]);
    const sp = spatialForPoint(p, ev.t);

    if (ev.kind === "explosion") {
      const cam = camAt(ev.t);
      const d = dist3(cam.pos, p);
      const S = ev.power ?? 1;
      const zCam = sp.proj && !sp.proj.behind ? Math.max(0.5, sp.proj.z) : d;
      const big = sp.proj && !sp.proj.behind ? (S * 1.6) / (2 * zCam * sp.proj.tv) : 0.03;
      const grp = sp.room ? "bang-in" : (d > 28 || big < 0.05) ? "bang-far" : "bang-near";
      const vol = grp === "bang-far" ? clamp(0.65 + 0.15 * S, 0.6, 0.9) : clamp(0.8 + 0.25 * S - sp.dist * 0.25, 0.7, 1.15);
      addCue("bang", grp, ev.t, vol, `explosion${sp.room ? " indoors" : grp === "bang-far" ? " (far)" : " (near)"}`, `ex${ev.t}`, { pan: sp.pan, dist: grp === "bang-far" ? Math.max(0.35, sp.dist) : sp.dist * 0.5 });
      if (!sp.room && S >= 0.7 && ev.t + 0.9 < duration) {
        addCue("debris", "debris-fall", ev.t + 0.9, 0.55 * clamp(S, 0.6, 1.2), "explosion debris settling", `db${ev.t}`, { pan: sp.pan, dist: sp.dist });
      }
    } else if (ev.kind === "fire") {
      if (ev.t > 0.08 && !explosionTimes.some((et) => Math.abs(et - ev.t) < 0.6)) {
        const small = (ev.power ?? 1) < 0.7;
        addCue("ignite", small ? "ignite-small" : "ignite", ev.t, small ? 0.65 : 0.85, "fire ignites", `fi${ev.t}`, sp);
      }
    } else if (ev.kind === "fuel_ignite") {
      addCue("ignite", "ignite", ev.t, (ev.power ?? 4) > 6 ? 1.0 : 0.85, "fuel sheet ignites", `fg${ev.t}`, sp);
    } else if (ev.kind === "burn") {
      if (ev.t > 0.05 && ev.t - lastBurnIgniteT >= 0.6 && !explosionTimes.some((et) => Math.abs(et - ev.t) < 0.55)) {
        lastBurnIgniteT = ev.t;
        addCue("ignite", "ignite-small", ev.t, 0.58, `${ev.actor || "crowd"} catches fire`, `bn${ev.t}`, sp);
      }
    } else if (ev.kind === "grenade_throw") {
      addCue("swish", "sl-throw", ev.t, 0.55, "grenade thrown", `gt${ev.t}`, sp);
    } else if (ev.kind === "grenade_land") {
      addCue("debris", "sl-clatter-stone", ev.t, 0.55, "grenade lands", `gl${ev.t}`, sp);
    } else if (ev.kind === "molotov_throw") {
      addCue("throwb", "throw-burn", ev.t, 0.65, "molotov thrown", `mt${ev.t}`, sp);
    } else if (ev.kind === "molotov_smash") {
      addCue("smash", "glass-smash", ev.t, 0.88, "molotov smashes", `ms${ev.t}`, sp);
    } else if (ev.kind === "smoke_grenade_throw" || ev.kind === "tear_gas_throw") {
      addCue("swish", "sl-throw", ev.t, 0.52, `${ev.kind}`, `st${ev.t}`, sp);
    } else if (ev.kind === "smoke_grenade_land" || ev.kind === "tear_gas_land") {
      addCue("debris", "sl-clatter-can", ev.t, 0.62, `${ev.kind}`, `sl${ev.t}`, sp);
    } else if (ev.kind === "smoke_grenade_pop" || ev.kind === "tear_gas_pop") {
      const end = Math.min(duration, ev.until ?? ev.t + 14);
      for (let t0 = ev.t, n = 0; t0 < end && n < 7; t0 += 2.4, n++) {
        addCue("hiss", "smoke-hiss", t0, n === 0 ? 0.72 : 0.45, `${ev.kind} hiss`, `sp${t0.toFixed(1)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "steam") {
      const isSceneSteam = (scene.fx || []).some((x) => x && x.kind === "steam" && Math.abs((x.t ?? 0) - ev.t) < 0.15);
      const end = Math.min(duration, ev.until ?? ev.t + 2.5);
      for (let t0 = ev.t, n = 0; t0 < end && n < 5; t0 += 2.4, n++) {
        addCue("hiss", isSceneSteam ? "smoke-hiss" : "douse-hiss", t0, clamp(0.45 + (ev.power ?? 0.5) * 0.2, 0.45, 0.85) * (n === 0 ? 1 : 0.75), isSceneSteam ? "steam hiss" : "fire quench steam", `stm${t0.toFixed(1)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "dust_wave") {
      const nearBig = explosionTimes.some((et) => Math.abs(et - ev.t) < 0.65) || collapseImpactTimes.some((ct) => Math.abs(ct - ev.t) < 0.65);
      if (!nearBig) {
        addCue("debris", "dust-rumble", ev.t, clamp(0.42 + (ev.power ?? 4) * 0.04, 0.42, 0.75), "dust wave", `dw${ev.t}`, sp);
      }
    } else if (ev.kind === "glass_crack") {
      addCue("glass_crack", "cp-glass-crack", ev.t, clamp(0.65 * (ev.power ?? 1), 0.45, 0.9), "glass cracks", `gc${ev.t}`, sp);
    } else if (ev.kind === "glass_tip") {
      addCue("creak", "cp-creak", ev.t, 0.52, "glass sheet tips", `gtp${ev.t}`, sp);
    } else if (ev.kind === "glass") {
      const big = (ev.power ?? 1) >= 1.4;
      addCue("smash", big ? "cp-glass-burst" : "glass-smash", ev.t, clamp(0.75 + Math.min(0.3, (ev.power ?? 1) * 0.14), 0.72, 1.08), "glass shatters", `gl${ev.t}`, sp);
    } else if (ev.kind === "door_blast") {
      addCue("door", "door-slam-metal", ev.t, clamp(0.9 * (ev.power ?? 1), 0.75, 1.15), "door blown off hinges", `db${ev.t}`, sp);
      addCue("break", "lk-splinter", ev.t + 0.02, 0.75, "door frame splinters", `dbs${ev.t}`, sp);
    } else if (ev.kind === "door_land") {
      addCue("fall", "cp-clang", ev.t, clamp(0.78 * (ev.power ?? 1), 0.55, 1.0), "blasted door lands", `dl${ev.t}`, sp);
    } else if (ev.kind === "wall_hit") {
      addCue("hit", "knock-heavy", ev.t, clamp(0.75 + (ev.power ?? 1) * 0.15, 0.65, 1.0), "wall battered", `wh${ev.t}`, sp);
    } else if (ev.kind === "wall_break") {
      addCue("collapse", "stack-crash", ev.t, clamp(0.88 + (ev.power ?? 1) * 0.15, 0.75, 1.12), "wall breached", `wb${ev.t}`, sp);
      if (ev.t + 0.55 < duration) addCue("debris", "debris-fall", ev.t + 0.55, 0.58, "breach rubble settles", `wbr${ev.t}`, sp);
    } else if (ev.kind === "board_snap") {
      addCue("break", "cp-crash-wood", ev.t, 0.78, "board snaps", `bs${ev.t}`, sp);
    } else if (ev.kind === "creak") {
      addCue("creak", "stack-groan", ev.t, 0.65, "structure groans before collapse", `cr${ev.t}`, sp);
    } else if (ev.kind === "stack_fall") {
      addCue("creak", "stack-groan", ev.t, 0.6, "stack starts toppling", `sf${ev.t}`, sp);
    } else if (ev.kind === "car_crash") {
      addCue("car_crash", ["car-skid-thud", "tyre-wall-hit", "cabin-crash", "cp-clang"], ev.t, clamp(0.82 + (ev.power ?? 1) * 0.15, 0.75, 1.15), "vehicle crash", `cc${ev.t}`, sp);
      const srcCrash = (scene.fx || []).find((x) => x.kind === "car_crash" && Math.abs((x.t ?? 0) - ev.t) < 0.05);
      if (!srcCrash || srcCrash.glass !== false) {
        addCue("smash", "cp-glass-burst", ev.t + 0.03, 0.78, "vehicle windshield bursts", `ccg${ev.t}`, sp);
      }
    } else if (ev.kind === "car_land") {
      addCue("car_land", "cabin-crash", ev.t, 0.95, "flipped car lands on roof", `cl${ev.t}`, sp);
      addCue("scrape", "cp-scrape-metal", ev.t + 0.08, 0.72, "wrecked roof scrapes", `cls${ev.t}`, sp);
    } else if (ev.kind === "car_tip") {
      addCue("car_tip", "cp-clang", ev.t, 0.85, "vehicle slams onto side", `ct${ev.t}`, sp);
      addCue("scrape", "cp-scrape-metal", ev.t + 0.08, 0.72, "vehicle panel scrapes", `cts${ev.t}`, sp);
    } else if (ev.kind === "scrape_sparks") {
      const end = Math.min(duration, ev.until ?? ev.t + 2.5);
      for (let t0 = ev.t, n = 0; t0 < end && n < 8; t0 += 1.15, n++) {
        addCue("scrape", "cp-scrape-metal", t0, 0.68, "metal scraping sparks", `sc${t0.toFixed(1)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "spray") {
      const end = Math.min(duration, ev.until ?? ev.t + 3);
      for (let t0 = ev.t, n = 0; t0 < end - 0.15 && n < 12; t0 += 0.95, n++) {
        addCue("spray", "spray-ext", t0, 0.78, `extinguisher (${ev.agent || "powder"})`, `sy${t0.toFixed(2)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "hose" || ev.kind === "water_cannon") {
      const end = Math.min(duration, ev.until ?? ev.t + 6);
      const isCannon = ev.kind === "water_cannon";
      for (let t0 = ev.t, n = 0; t0 < end - 0.2 && n < 10; t0 += 2.2, n++) {
        addCue("hose", ["water-main-gush", "water-spray-jet", "sprinkler-burst"], t0, isCannon ? 0.9 : 0.75, ev.kind, `hs${t0.toFixed(1)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "sprinkler") {
      const end = Math.min(duration, ev.until ?? duration);
      for (let t0 = ev.t, n = 0; t0 < end - 0.2 && n < 16; t0 += 2.4, n++) {
        addCue("sprinkler", "sprinkler-burst", t0, 0.68, "sprinkler spray", `spr${t0.toFixed(1)}`, spatialForPoint(p, t0));
      }
    } else if (ev.kind === "tank_fire") {
      addCue("gun", "tank-main-gun-fire", ev.t, clamp(0.95 * (ev.power ?? 1), 0.85, 1.15), "tank 120mm cannon fires", `tkf${ev.t.toFixed(2)}`, sp);
    } else if (ev.kind === "apc_fire") {
      addCue("gun", "turret-burst", ev.t, clamp(0.82 * (ev.power ?? 1), 0.72, 0.96), "apc 30mm autocannon fires", `apf${ev.t.toFixed(2)}`, sp);
    } else if (ev.kind === "douse") {
      if (ev.with === "water") addCue("splash", "splash-body", ev.t + 0.15, 0.82, "douse with water", `dw${ev.t}`, sp);
      else if (ev.with === "dirt") addCue("douse", "dirt-throw", ev.t + 0.18, 0.65, "douse with dirt", `dd${ev.t}`, sp);
      else if (ev.with === "stomp") addCue("douse", "stomp-embers", ev.t + 0.2, 0.68, "stomp embers", `ds${ev.t}`, sp);
      else if (ev.with === "blanket") addCue("douse", "smother", ev.t + 0.1, 0.65, "smother with blanket", `db${ev.t}`, sp);
    }
  }

  for (const ci of mergedCollapseImpacts) {
    const p = ci.at || [0, 0.2, 0];
    const sp = spatialForPoint(p, ci.t);
    addCue("collapse", "stack-crash", ci.t, clamp(0.75 + (ci.power ?? 1) * 0.22, 0.7, 1.15), "structure impact", `ci${ci.t}`, sp);
    if (ci.t + 0.4 < duration) {
      addCue("debris", "dust-rumble", ci.t + 0.4, 0.58, "collapse dust rumble", `cir${ci.t}`, sp);
    }
  }

  // Fire beds by screen share (≥ 5% -> fire-bed, ≥ 25% -> fire-roar), sampled every 2.5 s
  if (fireInstances.length) {
    for (let t = 0.15; t < duration - 0.35; t += 2.5) {
      const cam = camAt(t);
      let bestShare = 0;
      let bestPan = 0;
      let bestRoom = false;
      for (const f of fireInstances) {
        if (t < f.t0 || t > f.t1) continue;
        let pos = f.at;
        if (!pos && f.actor) {
          const ap = actorPosAt(f.actor, t);
          if (!ap) continue;
          pos = [ap.x, ap.y + 0.8, ap.z];
        }
        if (!pos) continue;
        const proj = projectPoint(cam, pos);
        if (!proj || proj.behind || Math.abs(proj.ndcX) > 1.3 || Math.abs(proj.ndcY) > 1.3) continue;
        const wFrac = f.w / (2 * Math.max(0.4, proj.z) * proj.tv * (16 / 9));
        const hFrac = f.h / (2 * Math.max(0.4, proj.z) * proj.tv);
        const share = clamp(Math.max(wFrac, hFrac), 0, 1);
        if (share > bestShare) {
          bestShare = share;
          bestPan = proj.pan;
          bestRoom = isIndoorAt(pos);
        }
      }
      if (bestShare >= 0.05) {
        const grp = bestShare >= 0.25 ? "fire-roar" : "fire-bed";
        addCue("firebed", grp, t, clamp(0.4 + bestShare * 0.8, 0.42, 0.9), `fire on screen (${Math.round(bestShare * 100)}%)`, `fb${t.toFixed(1)}`, { pan: bestPan, room: bestRoom });
      }
    }
  }

  // =========================================================================
  // 2) Motion Core Track Events (trackEvents) + Legacy Tracks
  // =========================================================================
  const RUN_CLIPS = /^(run|jog|sprint|z_run|z_chase|run_to_cover|bike_)/;
  const fallSeenByActor = new Map();
  const coughLastByActor = new Map();
  const strikeSeenByActor = new Map();
  const hitSeenOnVictim = new Map();

  const weaponClassForActor = (id, clipName = "") => {
    const cfg = castMap.get(id) || {};
    if (/^ext_/.test(clipName) || cfg.extinguisher) return { hit: "hit-ext", swish: "swish-heavy", w: "extinguisher" };
    if (/^ride_(strike_under|strike_thrust)/.test(clipName)) return { hit: "hit-blade", swish: "swish-light", w: cfg.melee || "blade" };
    if (/^ride_(strike_over|strike_back|lance)/.test(clipName)) return { hit: "hit-blunt", swish: "swish-heavy", w: cfg.melee || "blunt" };
    if (/^ride_kick/.test(clipName)) return { hit: "hit-fist", swish: "swish-light", w: "kick" };
    if (/^ride_punch/.test(clipName)) return { hit: "hit-fist", swish: "swish-light", w: "fist" };
    if (/^(blade|knife)_/.test(clipName) || (cfg.melee && BLADE.test(String(cfg.melee)))) return { hit: "hit-blade", swish: "swish-light", w: cfg.melee || "blade" };
    if (/^(bat|butt_strike|muzzle_shove|gun_club)_/.test(clipName) || cfg.melee) return { hit: "hit-blunt", swish: "swish-heavy", w: cfg.melee || "blunt" };
    if (/^z_/.test(clipName) || cfg.zombie) return { hit: "e45-bite", swish: "swish-light", w: "bite" };
    return { hit: "hit-fist", swish: "swish-light", w: /kick/.test(clipName) ? "kick" : "fist" };
  };

  // frozen (engine/freeze.js, docs/h3-death-kinds.md): the frost crackles up the body, a frozen body lands with a thud and an
  // ice crack, the dead shatter (glass break + crunch of the shards), a thaw crackles and drips
  for (const [id, tr] of tracks.entries()) {
    const fz = tr.freeze;
    if (!fz) continue;
    const T = freezeTimes(fz);
    const at = (t) => {
      const ap = rootAt(tr, t);
      return spatialForPoint([ap.x, (ap.y || 0) + 0.9, ap.z], t, { heightScale: true });
    };
    let sp = at(fz.t0);
    if (sp.vis) addCue("hiss", "frost-crackle-coats", fz.t0 + 0.05, 0.62 * sp.k, `${id} freezes (frost)`, `${id}fz`, sp);
    if (T.hit < Infinity) {
      sp = at(T.hit);
      if (fz.shatter) {
        addCue("smash", "glass-break", T.hit, 0.82 * Math.max(0.6, sp.k), `${id} shatters (ice)`, `${id}fzb`, sp);
        addCue("debris", "glass-crunch", T.hit + 0.28, 0.5 * Math.max(0.6, sp.k), `${id} ice shards settle`, `${id}fzc`, sp);
      } else {
        const r = rootAt(tr, T.hit);
        addCue("fall", fallGroup(surfaceAt(r.x, r.z, T.hit)), T.hit, 0.8 * sp.k, `${id} frozen body lands`, `${id}fzf`, sp);
        addCue("glass_crack", "ice-pack-crackle", T.hit + 0.02, 0.6 * sp.k, `${id} ice cracks`, `${id}fzk`, sp);
      }
    }
    if (T.thaw < Infinity) {
      sp = at(T.thaw);
      if (sp.vis) addCue("hiss", "ice-pack-crackle", T.thaw, 0.5 * sp.k, `${id} thaws`, `${id}fzt`, sp);
    }
  }

  for (const [id, tr] of tracks.entries()) {
    const cfg = castMap.get(id) || {};
    const actorSpec = scene.actors?.[id] || {};
    if (actorSpec.foley === false || cfg.foley === false) continue;
    if (tr.scratches?.length) scratchFoley(tr,scene,world,spatialForPoint,addCue);
    const isZombie = !!cfg.zombie;
    const evs = trackEvents(tr);

    for (const ev of evs) {
      const t = ev.t;
      const ap = actorPosAt(id, t);
      if (!ap) continue;
      const sp = spatialForPoint([ap.x, ap.y + 0.9, ap.z], t, { heightScale: true });
      const surf = surfaceAt(ap.x, ap.z, t);

      if (ev.name === "step_L" || ev.name === "step_R") {
        if (!sp.vis) continue;
        const activeSeg = (tr.segs || []).find((s) => t >= s.t0 && t < s.t1);
        const speed = tr.speed ? tr.speed[Math.min(tr.speed.length - 1, Math.round(t * 30))] : 0;
        const isWade = ev.clip === "wade" || activeSeg?.water != null;
        const isRun = RUN_CLIPS.test(ev.clip || "") || speed > 1.75;
        const whoK = isZombie ? 0.55 : id === (scene.primaryShooter || "you") ? 1.0 : 0.78;
        const surfK = surf === "metal" ? 0.65 : 1.0;
        const grp = isWade ? (isRun ? "wade-run" : "wade-walk") : stepGroup(surf, isRun);
        const vol = (isRun ? 0.85 : 0.68) * sp.k * whoK * surfK * (isWade ? 1.12 : 1);
        addCue(isWade ? "wade" : "step", grp, t, vol, `${id} ${isRun ? "run" : "walk"} (${isWade ? "water" : surf})`, `${id}${ev.name}`, sp);
      } else if (ev.name === "hit_ground" || ev.name === "seat_ground" || ev.name === "knees_ground" || ev.name === "land" || ev.name === "land_feet" || ev.name === "roll") {
        if (!sp.vis) continue;
        const prevT = fallSeenByActor.get(id) ?? -9;
        if (t - prevT < 0.28) continue;
        fallSeenByActor.set(id, t);
        const grp = ev.name === "land" || ev.name === "land_feet" ? "land-feet" : ev.name === "roll" ? "bd-roll" : fallGroup(surf);
        const vol = (ev.name === "knees_ground" ? 0.55 : ev.name === "roll" ? 0.65 : 0.85) * sp.k;
        addCue("fall", grp, t, vol, `${id} ${ev.name} (${surf})`, `${id}${ev.name}`, sp);
      } else if (ev.name === "strike") {
        if (!sp.vis) continue;
        const wc = weaponClassForActor(id, ev.clip);
        strikeSeenByActor.set(id, t);
        addCue("swish", wc.swish, Math.max(0, t - 0.1), 0.55 * sp.k, `${id} swing (${wc.w})`, `${id}sw`, sp);
        // Check if this strike connects with a contact/hit around t
        const hitNear = (scene.contacts || []).find((c) => (c.kind === "attack" || c.kind === "strike") && c.by === id && Math.abs((c.t ?? 0) - t) < 0.18);
        if (hitNear || ev.clip) {
          addCue("hit", wc.hit, t, 0.85 * sp.k, `${id} strike (${wc.w})`, `${id}ht`, sp);
        }
      } else if (ev.name === "hit" || ev.name === "head_hit") {
        if (!sp.vis) continue;
        const prevH = hitSeenOnVictim.get(id) ?? -9;
        if (t - prevH < 0.18) continue;
        hitSeenOnVictim.set(id, t);
        const byAttacker = (scene.contacts || []).find((c) => (c.kind === "attack" || c.kind === "strike") && c.on === id && Math.abs((c.t ?? 0) - t) < 0.22);
        // Only emit melee hit when an actual attack/strike contact targets this actor (not burn/blast/crush crumples)
        if (!byAttacker) continue;
        if (Math.abs((strikeSeenByActor.get(byAttacker.by) ?? -9) - t) < 0.18) continue;
        const wc = weaponClassForActor(byAttacker.by, byAttacker.move || "");
        addCue("hit", wc.hit, t, (ev.name === "head_hit" ? 0.95 : 0.78) * sp.k, `${id} ${ev.name}`, `${id}vh`, sp);
      } else if (ev.name === "bite") {
        if (sp.vis) addCue("hit", "e45-bite", t, 0.72 * sp.k, `${id} bite`, `${id}bt`, sp);
      } else if (ev.name === "bang_L" || ev.name === "bang_R") {
        if (sp.vis) addCue("door", "bd-bang", t, 0.62 * sp.k, `${id} bangs`, `${id}bg`, sp);
      } else if (ev.name === "cough") {
        const lastC = coughLastByActor.get(id) ?? -9;
        if (t - lastC >= 1.4) {
          coughLastByActor.set(id, t);
          addCue("cough", "cough", t, 0.65 * clamp(sp.k, 0.6, 1.1), `${id} coughs`, `${id}cg`, sp);
        }
      } else if (ev.name === "pin_out") {
        if (sp.vis) addCue("pin", "pin-ext", Math.max(0, t - 0.03), 0.68 * sp.k, `${id} pulls extinguisher pin`, `${id}pn`, sp);
      } else if (ev.name === "dry_fire" || ev.name === "dry_click") {
        addCue("gun", "gun-dry", t, 0.7 * sp.k, `${id} dry fire`, `${id}df`, sp);
      } else if (ev.name === "mag_in" || ev.name === "mag_tap" || ev.name === "pump_back" || ev.name === "pump_fwd" || ev.name === "shell_in" || ev.name === "xbow_latch") {
        if (sp.vis) addCue("gun", ["lk-turn", "rs-cuff-click", "rifle-bolt-click"], t, 0.45 * sp.k, `${id} ${ev.name}`, `${id}rl`, sp);
      } else if (ev.name === "door_open" || ev.name === "door_shut" || ev.name === "door_slam" || ev.name === "tailgate_down" || ev.name === "hatch_open") {
        const isVeh = /car_|cab_|pillion|tailgate|hatch_|truck_/.test(ev.clip || "") || ev.name === "tailgate_down" || ev.name === "hatch_open";
        if (ev.name === "tailgate_down") addCue("board", "bd-tailgate", t, 0.68 * sp.k, `${id} tailgate/ramp`, `${id}tg`, sp);
        else if (ev.name === "hatch_open") addCue("board", "bd-car-open", t, 0.72 * sp.k, `${id} opens roof hatch`, `${id}ht`, sp);
        else if (isVeh) addCue("board", ev.name === "door_open" ? "bd-car-open" : ev.name === "door_slam" ? "bd-car-slam" : "bd-car-close", t, 0.68 * sp.k, `${id} vehicle ${ev.name}`, `${id}vd`, sp);
        else addCue("door", ev.name === "door_open" ? "door-open" : ev.name === "door_slam" ? "door-slam" : "door-close", t, (ev.name === "door_slam" ? 0.85 : 0.65) * sp.k, `${id} ${ev.name}`, `${id}dr`, sp);
      } else if (ev.name === "rung_L" || ev.name === "rung_R") {
        const isRope = /rope|heli_ladder/.test(ev.clip || "");
        if (sp.vis) addCue(isRope ? "rope_ladder" : "climb", isRope ? "rope-ladder-climb" : "climb-metal", t, 0.55 * sp.k, `${id} ${isRope ? "rope ladder" : "ladder"} rung`, `${id}rg`, sp);
      } else if (ev.name === "fence_L" || ev.name === "fence_R") {
        if (sp.vis) addCue("climb", "climb-fence", t, 0.62 * sp.k, `${id} climbs fence`, `${id}fn`, sp);
      } else if (ev.name === "stroke") {
        if (sp.vis) addCue("swim", "swim-stroke", t, 0.7 * sp.k, `${id} swim stroke`, `${id}swm`, sp);
      } else if (ev.name === "splash") {
        const dupDouse = fxTimeline.some((x) => x.kind === "douse" && Math.abs(x.t - t) < 0.45);
        if (sp.vis && !dupDouse) addCue("splash", "splash-small", t, 0.72 * sp.k, `${id} splash`, `${id}spl`, sp);
      } else if (ev.name === "throw_dirt") {
        const dupDouse = fxTimeline.some((x) => x.kind === "douse" && x.with === "dirt" && Math.abs(x.t - t) < 0.45);
        if (sp.vis && !dupDouse) addCue("douse", "dirt-throw", t, 0.65 * sp.k, `${id} throws dirt`, `${id}drt`, sp);
      } else if (ev.name === "stomp") {
        const dupDouse = fxTimeline.some((x) => x.kind === "douse" && x.with === "stomp" && Math.abs(x.t - t) < 0.55);
        if (sp.vis && !dupDouse) addCue("douse", "stomp-embers", t, 0.62 * sp.k, `${id} stomps`, `${id}stmp`, sp);
      }
    }

    // Additive clips on track.adds (e.g., cough in smokeAreas)
    for (const a of tr.adds || []) {
      if (a?.clip?.name === "cough") {
        const end = Math.min(duration, a.t1 ?? a.t0 + 1.6);
        for (let tc = a.t0 + 0.15; tc < end; tc += 1.65) {
          const lastC = coughLastByActor.get(id) ?? -9;
          if (tc - lastC < 1.4) continue;
          const ap = actorPosAt(id, tc);
          if (!ap) continue;
          coughLastByActor.set(id, tc);
          const sp = spatialForPoint([ap.x, ap.y + 1.2, ap.z], tc, { heightScale: true });
          addCue("cough", "cough", tc, 0.65 * clamp(sp.k, 0.6, 1.1), `${id} coughs in smoke`, `${id}cga`, sp);
        }
      }
    }
  }

  // Legacy eval* tracks (actors without `motion` block)
  for (const [id, spec] of Object.entries(scene.actors || {})) {
    if (spec.motion || spec.foley === false || !spec.tracks?.length) continue;
    const cfg = castMap.get(id) || {};
    if (cfg.foley === false) continue;
    const isZombie = !!cfg.zombie;
    if (spec.path) {
      let lastStep = -9;
      for (let t = 0.2; t < duration; t += 0.1) {
        const seg = spec.tracks.find((s) => t >= s.t0 && t < s.t1);
        if (!seg || !/walk|sprint|run/.test(seg.action || "")) continue;
        const p0 = kitCam.pathAt(spec.path, Math.max(0, t - 0.1));
        const p1 = kitCam.pathAt(spec.path, t);
        const speed = Math.hypot(p1.x - p0.x, p1.z - p0.z) / 0.1;
        const run = /sprint|run/.test(seg.action) || speed > 1.8;
        const gap = run ? 0.34 : 0.54;
        if (speed > 0.35 && t - lastStep >= gap) {
          const ap = actorPosAt(id, t);
          if (ap) {
            const sp = spatialForPoint([ap.x, 0.9, ap.z], t, { heightScale: true });
            if (sp.vis) {
              const surf = surfaceAt(ap.x, ap.z, t);
              const whoK = isZombie ? 0.55 : id === (scene.primaryShooter || "you") ? 1.0 : 0.75;
              addCue("step", stepGroup(surf, run), t, (run ? 0.8 : 0.62) * sp.k * whoK, `${id} ${run ? "run" : "walk"} (${surf})`, `${id}lg`, sp);
              lastStep = t;
            }
          }
        }
      }
    }
    for (const seg of spec.tracks) {
      if (/collapse|takedown/.test(seg.action || "")) {
        const tFall = (seg.t0 ?? 0) + Math.min(0.65, ((seg.t1 ?? seg.t0 + 1) - (seg.t0 ?? 0)) * 0.65);
        const ap = actorPosAt(id, tFall);
        if (ap) {
          const sp = spatialForPoint([ap.x, 0.4, ap.z], tFall, { heightScale: true });
          if (sp.vis) addCue("fall", fallGroup(surfaceAt(ap.x, ap.z, tFall)), tFall, 0.8 * sp.k, `${id} ${seg.action}`, `${id}lf`, sp);
        }
      }
    }
  }

  // =========================================================================
  impactFoley({ scene, world, crowdSim, actorPosAt, spatialForPoint, addCue,
    floorGroup: (x,z,t) => fallGroup(surfaceAt(x,z,t)) });
  // 3) Gunfire (scene.shots)
  // =========================================================================
  const shots = [...(scene.shots || [])].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  let lastShotAt = -9;
  for (const sh of shots) {
    const t = sh.t;
    if (typeof t !== "number") continue;
    const actor = sh.actor || scene.primaryShooter || "you";
    const cfg = castMap.get(actor) || {};
    if (cfg.silenced || sh.silenced) continue;
    const ap = actorPosAt(actor, t) || { x: 0, y: 0, z: 0 };
    const pos = sh.muzzle || [ap.x, (ap.y ?? 0) + 1.35, ap.z];
    const sp = spatialForPoint(pos, t, { heightScale: true, halfDist: true });
    let kind = "pistol";
    const gunStr = String(sh.weapon || cfg.longGun || cfg.gun || "");
    if (cfg.crossbow || /crossbow|xbow/i.test(gunStr)) {
      addCue("swish", ["twig-snap", "bat-swish"], t, 0.78 * clamp(sp.k, 0.6, 1.1), `${actor} crossbow bolt`, `${actor}xb${t}`, { pan: sp.pan, dist: sp.dist });
      continue;
    }
    if (/shotgun/i.test(gunStr)) kind = "shotgun";
    else if (cfg.longGun || cfg.heavyGun || /rifle|carbine|smg|ar|hmg/i.test(gunStr)) kind = "rifle";
    const grp = `gun-${kind}${sp.room ? "-in" : ""}`;
    const burst = t - lastShotAt < 0.09;
    lastShotAt = t;
    addCue("gun", grp, t, (burst ? 0.6 : 1.0) * clamp(sp.k, 0.7, 1.15), `${actor} ${kind}${sp.room ? " indoors" : ""}${burst ? " (burst)" : ""}`, `${actor}${t}`, { pan: sp.pan, dist: sp.dist });
  }

  // =========================================================================
  // 4) Doors, Crowd Doors & Vehicle Hits/Stunts
  // =========================================================================
  for (const pf of world.prefabs || []) {
    if (!pf) continue;
    if ((pf.type === "hinged_door" || pf.type === "cell_door") && pf.openAnim) {
      const a = pf.openAnim;
      const p = pf.pivot || pf.pos || [0, 1, 0];
      const metal = /steel|metal|iron|cell/i.test(`${pf.id || ""} ${pf.tex || ""} ${pf.type}`);
      if (typeof a.openStart === "number") {
        const sp = spatialForPoint(p, a.openStart);
        addCue("door", metal ? "door-open-metal" : "door-open", a.openStart, 0.72, `${pf.id || pf.type} opens`, `${pf.id}o`, sp);
      }
      if (typeof a.closeStart === "number") {
        const durC = a.closeDur ?? 0.6;
        const fast = durC < 0.35;
        const tC = a.closeStart + (fast ? durC : Math.max(0, durC - 0.05));
        const sp = spatialForPoint(p, tC);
        addCue("door", fast ? (metal ? "door-slam-metal" : "door-slam") : "door-close", tC, fast ? 0.88 : 0.62, `${pf.id || pf.type} ${fast ? "slams" : "closes"}`, `${pf.id}c`, sp);
      }
    }
    if (pf.type === "gym_double_doors" && Array.isArray(pf.booms)) {
      const p = pf.pos || [0, 1.2, 0];
      for (const bt of pf.booms) {
        if (typeof bt !== "number") continue;
        addCue("door", "bd-bang", bt, 0.88, `${pf.id || "gym_doors"} boom`, `${pf.id}${bt}`, spatialForPoint(p, bt));
      }
    }
  }

  if (crowdSim?.doors) {
    for (const [doorId, door] of crowdSim.doors.entries()) {
      const p = door.pos ? [door.pos[0], 1.2, door.pos[1]] : [0, 1.2, 0];
      if (door.brokenAt != null) {
        const sp = spatialForPoint(p, door.brokenAt);
        addCue("door", "lk-splinter", door.brokenAt, 0.95, `crowd bursts ${doorId}`, `${doorId}brk`, sp);
        addCue("door", "horde-pour", door.brokenAt + 0.15, 0.78, `crowd pours through ${doorId}`, `${doorId}pour`, sp);
      }
      let lastRattle = -9;
      const endR = door.brokenAt != null ? door.brokenAt : duration;
      for (let t = 0.3; t < endR; t += 0.4) {
        const ds = crowdSim.doorState(doorId, t);
        if (ds && ds.pressure > 1.5 && t - lastRattle >= 1.35) {
          lastRattle = t;
          addCue("door", "lk-gate-rattle", t, clamp(0.45 + ds.pressure * 0.08, 0.45, 0.85), `crowd strains ${doorId}`, `${doorId}rt${t.toFixed(1)}`, spatialForPoint(p, t));
        }
      }
    }
  }

  if (crowdSim?.mounds?.length && crowdSim.moundState) {
    for (const mf of crowdSim.mounds) {
      let lastGroan = -9;
      let lastScramble = -9;
      let lastTop = -9;
      let lastCollapse = -9;
      let prevPeak = 0;
      let prevTop = 0;
      for (let t = 0.25; t < duration; t += 0.25) {
        const ms = crowdSim.moundState(mf.crowdId, t);
        if (!ms) continue;
        const active = ms.baseCount + ms.climbCount + ms.topCount;
        const climbers = ms.climbCount + ms.topCount;
        const pMid = [mf.ax, mf.baseY + Math.max(0.6, ms.peakHeight * 0.5), mf.az];

        if (prevPeak - ms.peakHeight >= 0.45 && t - lastCollapse >= 1.2) {
          lastCollapse = t;
          const sp = spatialForPoint(pMid, t, { heightScale: true });
          addCue("fall", ["fol-body-drop-floor-1", "fol-body-drop-floor-2", "body-drop-concrete", "fol-fall-concrete-1"], t, clamp(0.84 * sp.k, 0.6, 1.0), `mound ${mf.crowdId} collapses`, `mc${mf.crowdId}${t.toFixed(1)}`, sp);
        }

        if (active >= 3 && ms.peakHeight >= 0.25 && t - lastGroan >= 2.4) {
          lastGroan = t;
          const sp = spatialForPoint(pMid, t, { heightScale: true });
          addCue("mound_groan", ["pile-crowd-lean", "zombie-groan-crowd", "crowd-groan-banks"], t, clamp(0.42 + active * 0.006, 0.42, 0.72) * sp.k, `mound ${mf.crowdId} strains`, `mg${mf.crowdId}${t.toFixed(1)}`, sp);
        }

        if (climbers >= 3 && ms.peakHeight >= 0.35 && t - lastScramble >= 1.65) {
          lastScramble = t;
          const sp = spatialForPoint(pMid, t, { heightScale: true });
          addCue("climb", ["boxes-climb-scramble", "fol-climb-wall-1", "fol-climb-wall-2"], t, clamp(0.38 + climbers * 0.005, 0.38, 0.65) * sp.k, `mound ${mf.crowdId} clambers`, `ms${mf.crowdId}${t.toFixed(1)}`, sp);
        }

        if (ms.topCount >= 2 && (prevTop < 2 || t - lastTop >= 3.2)) {
          lastTop = t;
          const pTop = [mf.ax, mf.baseY + ms.peakHeight, mf.az];
          const sp = spatialForPoint(pTop, t, { heightScale: true });
          addCue("mound_top", ["zombie-crowd-close-snarl", "zombie-snarl-lunge"], t, clamp(0.58 * sp.k, 0.4, 0.8), `mound ${mf.crowdId} reaches crest`, `mt${mf.crowdId}${t.toFixed(1)}`, sp);
        }

        prevPeak = ms.peakHeight;
        prevTop = ms.topCount;
      }
    }
  }

  // Vehicle hits on actors (`contacts` cause: "vehicle"), crowd hits, plow_shove + bike stunt sparks
  if (crowdSim?.vehicleHits?.length) {
    let lastCrowdVeh = -9;
    for (const h of crowdSim.vehicleHits) {
      if (h.t - lastCrowdVeh < 0.14) continue;
      lastCrowdVeh = h.t;
      const hv = vehiclesById.get(h.vehicle);
      const isMil = (typeof hv?.model === "string" ? hv.model : hv?.model?.id) === "military";
      const grp = h.kind === "crush"
        ? (isMil ? ["tank-crush-thump", "slump-tyre-thud"] : ["car-hit-body", "slump-tyre-thud"])
        : ["car-hit-body", "cp-clang"];
      addCue("car_crash", grp, h.t, 0.78, `${h.vehicle} hits crowd`, `cvh${h.vehicle}${h.t}`, spatialForPoint([h.x, 0.7, h.z], h.t));
    }
  }
  for (const v of scene.vehicles || []) {
    for (const s of vehicleShoves(v) || []) {
      if (s.kind !== "target") continue;
      const vp = vehicleAt(v, s.t0);
      const p = vp ? [vp.x, 0.7, vp.z] : [0, 0.7, 0];
      const sp = spatialForPoint(p, s.t0);
      addCue("car_crash", ["cp-clang", "car-hit-body"], s.t0, 0.92, `${v.id} plow shove`, `shv${v.id}${s.t0}`, sp);
      addCue("scrape", "cp-scrape-metal", s.t0 + 0.1, 0.72, `${v.id} metal scrape`, `shs${v.id}${s.t0}`, sp);
    }
  }
  for (const c of scene.contacts || []) {
    if (c.kind === "fall" && (c.cause === "vehicle" || c.from?.vehicle)) {
      let ct = c.t;
      if (ct == null && tracks.get(c.actor)) {
        const hitSeg = (tracks.get(c.actor).segs || []).find((s) => s.impact);
        if (hitSeg) ct = hitSeg.t0;
      }
      ct ??= 0;
      const ap = actorPosAt(c.actor, ct);
      const p = ap ? [ap.x, 0.8, ap.z] : [0, 0.8, 0];
      addCue("car_crash", ["car-hit-body", "cp-clang"], ct, 0.82, `${c.from?.vehicle || "vehicle"} hits ${c.actor}`, `vh${c.actor}${ct}`, spatialForPoint(p, ct));
    }
  }
  let lastStuntSpark = -9;
  for (const q of stuntDust(scene.vehicles) || []) {
    if (q.kind === "spark" && q.t - lastStuntSpark >= 0.95) {
      lastStuntSpark = q.t;
      addCue("scrape", "cp-scrape-metal", q.t, 0.65, "stunt sparks", `ss${q.t.toFixed(1)}`, spatialForPoint([q.x, 0.1, q.z], q.t));
    }
  }
  // Watercraft foley: oar stroke splashes, planing bow spray, outboard/engine start, mooring rope creaks
  let lastBowSplash = -9, lastOarSplash = -9;
  for (const q of watercraftSpray(scene.vehicles, duration) || []) {
    if (q.n >= 4 && q.t - lastOarSplash >= 0.72) {
      lastOarSplash = q.t;
      addCue("boat_wash", "water-splash-wade", q.t, 0.56, "oar blade splash", `wo${q.t.toFixed(1)}`, spatialForPoint([q.x, q.y, q.z], q.t));
    } else if (q.n < 4 && q.power >= 0.35 && q.t - lastBowSplash >= 1.35) {
      lastBowSplash = q.t;
      addCue("boat_wash", ["water-surface-burst", "water-splash-big"], q.t, clamp(0.46 + q.power * 0.25, 0.45, 0.75), "bow wake spray", `wb${q.t.toFixed(1)}`, spatialForPoint([q.x, q.y, q.z], q.t));
    }
  }
  for (const v of scene.vehicles || []) {
    if (!IS_WATERCRAFT(v)) continue;
    const isPaddled = v.variant === "rowboat" || v.variant === "canoe" || v.variant === "raft" || (typeof v.model === "object" && (v.model.variant === "rowboat" || v.model.variant === "canoe" || v.model.variant === "raft"));
    let wasMoving = false, wasMoored = null, lastMotor = -9, lastCreak = -9;
    for (let t = 0.0; t < duration; t += 0.2) {
      const vp = vehicleAt(v, t);
      const moving = vp.speed > 0.75;
      if (!isPaddled && moving && !wasMoving && t - lastMotor > 4.0) {
        lastMotor = t;
        addCue("boat_motor", v.model === "small_boat" || v.model?.id === "small_boat" ? "small-engine-start-far" : "engine-start", t, 0.62, `${v.id} motor engages`, `bm${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, 0.4, vp.z], t));
      }
      wasMoving = moving;
      const moored = !!resolveMooring(v, t, vp);
      if (wasMoored !== null && moored !== wasMoored && t - lastCreak > 2.2) {
        lastCreak = t;
        addCue("boat_moor", "rope-creak", t, 0.52, `${v.id} mooring line ${moored ? "taut" : "cast off"}`, `mr${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, 0.6, vp.z], t));
      }
      wasMoored = moored;
    }
  }
  // Aircraft foley: helicopters (rotor/doors) & fixed-wing planes (prop/jet engine, takeoff, flyby, touchdown, reverse, gear, slide, stairs)
  for (const v of scene.vehicles || []) {
    if (!IS_AIRCRAFT(v)) continue;
    if (IS_FIXED_WING(v)) {
      const gp = vehicleGeo(v)?.plane;
      const isJet = gp?.isJet ?? false;
      const fev = fixedWingEvents(v);
      let prevRpm = rotorRpmAt(v, 0), prevGear = gearAt(v, 0).norm;
      let lastEng = -9, lastGear = -9;
      for (let t = 0.0; t < duration; t += 0.25) {
        const vp = vehicleAt(v, t);
        const rpm = rotorRpmAt(v, t, vp);
        const sp = spatialForPoint([vp.x, vp.y || 1.5, vp.z], t);
        const air = (vp.y || 0) > 0.35;
        if (prevRpm < 0.2 && rpm >= 0.2 && t - lastEng > 2.0) {
          lastEng = t;
          addCue("plane_engine", isJet ? "jet-engine-spool-up" : "small-plane-engine-start", t, 0.72, `${v.id} engines spool`, `pstart${v.id}${t.toFixed(1)}`, sp);
        } else if (rpm >= 0.25 && t - lastEng > 4.5) {
          lastEng = t;
          if (!air && vp.speed > 0.4) {
            addCue("plane_engine", isJet ? "jet-taxi-roar" : "small-plane-drone", t, clamp(0.45 + sp.k * 0.25, 0.38, 0.75), `${v.id} taxiing`, `ptax${v.id}${t.toFixed(1)}`, sp);
          } else if (air) {
            const flySound = isJet ? (sp.dist > 0.55 ? "jet-pass-far" : "jet-takeoff-roar-far") : (sp.dist > 0.55 ? "small-plane-drone-far" : "small-plane-pass-low");
            addCue("plane_engine", flySound, t, clamp(0.48 + sp.k * 0.28, 0.40, 0.80), `${v.id} flight pass`, `pfly${v.id}${t.toFixed(1)}`, sp);
          }
        } else if (prevRpm >= 0.25 && rpm < 0.2 && t - lastEng > 2.0) {
          lastEng = t;
          addCue("plane_engine", isJet ? "apu-wind-down" : "small-plane-bank-away", t, 0.62, `${v.id} engines idle down`, `pwind${v.id}${t.toFixed(1)}`, sp);
        }
        prevRpm = rpm;
        const gn = gearAt(v, t).norm;
        if (Math.abs(gn - prevGear) > 0.05 && t - lastGear > 3.0) {
          lastGear = t;
          addCue("plane_gear", "fol-jet-gear-crack-1", t, 0.64, `${v.id} landing gear cycle`, `pgear${v.id}${t.toFixed(1)}`, sp);
        }
        prevGear = gn;
      }
      for (const tk of fev.takeoffs) {
        if (tk.tLift < 0 || tk.tLift > duration) continue;
        const vp = vehicleAt(v, tk.tLift);
        const sp = spatialForPoint([vp.x, vp.y || 1.5, vp.z], tk.tLift);
        addCue("plane_engine", isJet ? "jet-takeoff-roar" : "small-plane-pass-low", Math.max(0, tk.tVr), 0.82, `${v.id} takeoff roll`, `ptk${v.id}${tk.tLift.toFixed(1)}`, sp);
      }
      for (const ld of fev.landings) {
        if (ld.tTouch < 0 || ld.tTouch > duration) continue;
        const vp = vehicleAt(v, ld.tTouch);
        const sp = spatialForPoint([vp.x, vp.y || 1.2, vp.z], ld.tTouch);
        addCue("plane_touchdown", isJet ? "jet-touchdown-squeal" : "plane-touchdown", ld.tTouch, 0.84, `${v.id} runway touchdown`, `pld${v.id}${ld.tTouch.toFixed(1)}`, sp);
        if (isJet) {
          addCue("plane_engine", "jet-reverse-roar", ld.tTouch + 0.45, 0.74, `${v.id} thrust reversers`, `prev${v.id}${ld.tTouch.toFixed(1)}`, sp);
        }
      }
      if (v.escapeSlide) {
        const sAt = (typeof v.escapeSlide === "object" ? v.escapeSlide.at : 0) ?? 0;
        if (sAt >= 0 && sAt <= duration) {
          const vp = vehicleAt(v, sAt);
          const sp = spatialForPoint([vp.x, vp.y || 1.2, vp.z], sAt);
          addCue("plane_slide", "slide-inflate-bang", sAt, 0.82, `${v.id} escape slide deploys`, `psl${v.id}${sAt.toFixed(1)}`, sp);
          addCue("plane_slide", "fol-slide-release-1", sAt + 0.18, 0.68, `${v.id} slide inflates`, `psl2${v.id}${sAt.toFixed(1)}`, sp);
        }
      }
      continue;
    }
    let prevRpm = rotorRpmAt(v, 0), prevAir = vehicleAt(v, 0).y > 0.35, lastRotor = -9, lastDoor = -9;
    let prevDoorOpen = false;
    for (let t = 0.0; t < duration; t += 0.25) {
      const vp = vehicleAt(v, t);
      const rpm = rotorRpmAt(v, t, vp);
      const air = (vp.y || 0) > 0.35;
      const sp = spatialForPoint([vp.x, vp.y || 1.2, vp.z], t);
      if (rpm >= 0.3) {
        if (!prevAir && air && t - lastRotor > 2.0) {
          lastRotor = t;
          addCue("heli_rotor", "helicopter-lift-away", t, 0.78, `${v.id} lifts off`, `hl${v.id}${t.toFixed(1)}`, sp);
        } else if (prevAir && !air && t - lastRotor > 2.0) {
          lastRotor = t;
          addCue("heli_rotor", "heli-landing-close", t, 0.80, `${v.id} touches down`, `hld${v.id}${t.toFixed(1)}`, sp);
        } else if (vp.speed > 5.0 && t - lastRotor > 4.2) {
          lastRotor = t;
          addCue("heli_rotor", "helicopter-river-pass", t, clamp(0.55 + sp.k * 0.22, 0.48, 0.82), `${v.id} flight pass`, `hp${v.id}${t.toFixed(1)}`, sp);
        } else if (t - lastRotor > 5.2) {
          lastRotor = t;
          addCue("heli_rotor", sp.dist > 0.55 ? "helicopter-lurch-far" : "helicopter-idle-close", t, clamp(0.45 + sp.k * 0.24, 0.42, 0.72), `${v.id} rotor hover`, `hh${v.id}${t.toFixed(1)}`, sp);
        }
      } else if (prevRpm >= 0.3 && rpm < 0.3 && t - lastRotor > 2.0) {
        lastRotor = t;
        addCue("heli_rotor", "helicopter-wind-down", t, 0.72, `${v.id} rotors spool down`, `hw${v.id}${t.toFixed(1)}`, sp);
      }
      prevRpm = rpm;
      prevAir = air;
      const j = vp.joints || {};
      const doorOpen = (j.door_l || 0) > 0.25 || (j.door_r || 0) > 0.25;
      if (doorOpen !== prevDoorOpen && t - lastDoor > 0.8) {
        lastDoor = t;
        addCue("heli_door", "helicopter-door-slide", t, 0.68, `${v.id} cabin door slides`, `hd${v.id}${t.toFixed(1)}`, sp);
      }
      prevDoorOpen = doorOpen;
    }
  }
  // Rail / Train foley: timeline doors, track joint clacks, braking squeal, horns
  for (const de of railDoorEvents(scene.vehicles)) {
    if (de.t < 0 || de.t > duration) continue;
    const v = (scene.vehicles || []).find((x) => x.id === de.vehicle);
    const vp = v ? vehicleAt(v, de.t) : { x: 0, y: 1, z: 0 };
    const sp = spatialForPoint([vp.x, vp.y ?? 1, vp.z], de.t);
    if (de.kind === "train_door_open") {
      addCue("train_door", "pa-chime", de.t, 0.56, `${de.vehicle} doors opening`, `tdo${de.vehicle}${de.t.toFixed(1)}`, sp);
      addCue("train_door", "sliding-door", de.t + 0.14, 0.62, `${de.vehicle} doors slide`, `tds${de.vehicle}${de.t.toFixed(1)}`, sp);
    } else {
      addCue("train_door", "sliding-door", de.t, 0.60, `${de.vehicle} doors closing`, `tdc${de.vehicle}${de.t.toFixed(1)}`, sp);
      addCue("train_door", "door-metal-slam", de.t + 0.65, 0.48, `${de.vehicle} doors latch`, `tdl${de.vehicle}${de.t.toFixed(1)}`, sp);
    }
  }
  for (const v of scene.vehicles || []) {
    if (!IS_RAIL(v) || v._autoConsist) continue;
    let nextClackDist = 6.0, lastClackT = -9, lastBrake = -9;
    for (let t = 0.0; t < duration; t += 0.2) {
      const vp = vehicleAt(v, t);
      const sp = spatialForPoint([vp.x, (vp.y || 0) + 0.8, vp.z], t);
      if (Math.abs(vp.dist || 0) >= nextClackDist && vp.speed > 1.2 && t - lastClackT >= 0.42) {
        lastClackT = t;
        nextClackDist = Math.abs(vp.dist || 0) + clamp(11.0 / Math.max(2, vp.speed * 0.4), 4.0, 12.0);
        addCue("train_rail", ["fol-cart-brake-clack-1", "fol-cart-brake-clack-2"], t, clamp(0.42 + vp.speed * 0.025, 0.42, 0.72), `${v.id} rail clack`, `tc${v.id}${t.toFixed(1)}`, sp);
      }
      if ((vp.acc || 0) < -1.4 && vp.speed > 1.0 && vp.speed < 8.5 && t - lastBrake > 3.2) {
        lastBrake = t;
        addCue("train_brake", "fol-cart-brake-squeal-1", t, 0.64, `${v.id} brake squeal`, `tb${v.id}${t.toFixed(1)}`, sp);
      }
    }
    for (const ht of v.horns || []) {
      const vp = vehicleAt(v, ht);
      addCue("train_horn", "air-horn-blast", ht, 0.78, `${v.id} train horn`, `th${v.id}${ht.toFixed(1)}`, spatialForPoint([vp.x, (vp.y || 0) + 2.5, vp.z], ht));
    }
  }
  // Vehicle high-speed cornering / brake screech, keyframed vehicle door open/close, and engine cues
  for (const v of scene.vehicles || []) {
    if (v.foley === false) continue;
    // Keyframed doors / hatches / ramps (`joints.door_*`, `joints.tailgate`, `joints.hatch`, `joints.ramp`, `joints.rear_door`, `joints.back_*`, `joints.cage`)
    for (const [jName, keys] of Object.entries(v.joints || {})) {
      if (!/^(door_|tailgate|hatch|ramp|rear_door|back_|cage)/.test(jName) || !Array.isArray(keys) || keys.length < 2) continue;
      for (let ki = 1; ki < keys.length; ki++) {
        const [tA, vA] = keys[ki - 1], [tB, vB] = keys[ki];
        if (Math.abs(vB - vA) < (jName === "rear_door" ? 0.4 : 12)) continue;
        const opening = Math.abs(vB) > Math.abs(vA);
        const dt = Math.max(0.05, tB - tA);
        const tCue = opening ? tA + 0.05 : tB - 0.04;
        if (cues.some((c) => c.k === "board" && Math.abs(c.at - tCue) < 0.35)) continue;
        const vp = vehicleAt(v, tCue);
        const sp = spatialForPoint([vp.x, (vp.y || 0) + 0.9, vp.z], tCue);
        const grp = (jName === "tailgate" || jName === "ramp" || jName === "rear_door") ? "bd-tailgate" : opening ? "bd-car-open" : dt < 0.35 ? "bd-car-slam" : "bd-car-close";
        addCue("board", grp, tCue, (dt < 0.35 ? 0.78 : 0.62), `${v.id} ${jName} ${opening ? "opens" : "closes"}`, `vd${v.id}${jName}${tCue.toFixed(1)}`, sp);
      }
    }
    // Hydraulic joints & crane hoist cues (mast, boom, ladder, slew, blade, header, bucket, plow, turret, gun, ramp, cage)
    const vg = vehicleGeo(v);
    if (vg) {
      const hydJoints = ["mast", "boom", "ladder", "slew", "blade", "header", "bucket", "plow", "turret", "gun", "ramp", "cage"].filter((n) => !!vg.joints[n]);
      let lastHyd = -9;
      for (const jn of hydJoints) {
        const isSlide = vg.joints[jn].kind === "slide";
        const thresh = isSlide ? 0.08 : 3.5;
        let prev = jointAt(v, jn, 0);
        for (let t = 0.25; t < duration; t += 0.25) {
          const cur = jointAt(v, jn, t);
          const rate = Math.abs(cur - prev) / 0.25;
          prev = cur;
          if (rate > thresh && t - lastHyd > 2.2) {
            lastHyd = t;
            const vp = vehicleAt(v, t);
            const midH = typeof v.model === "string" ? v.model : v.model?.id;
            const sfxId = jn === "slew"
              ? "crane-creak"
              : jn === "turret" && midH === "military"
                ? ["turret-traverse", "turret-whine"]
                : (jn === "turret" || jn === "gun")
                  ? "robot-servo"
                  : "hoist-motor";
            const vol = jn === "slew" ? 0.56 : 0.52;
            addCue("hydraulics", sfxId, t, vol, `${v.id} hydraulic ${jn}`, `hy${v.id}${jn}${t.toFixed(1)}`, spatialForPoint([vp.x, (vp.y || 0) + 1.6, vp.z], t));
          }
        }
      }
      if (vg.tracks && Object.keys(vg.tracks).length) {
        let prevYaw = vehicleAt(v, 0).yaw, lastTrack = -9;
        for (let t = 0.25; t < duration; t += 0.25) {
          const vp = vehicleAt(v, t);
          const yawRate = Math.abs(Math.atan2(Math.sin(vp.yaw - prevYaw), Math.cos(vp.yaw - prevYaw))) / 0.25;
          prevYaw = vp.yaw;
          if ((vp.speed > 0.45 || yawRate > 0.12) && t - lastTrack > 2.2) {
            lastTrack = t;
            const vol = clamp(0.45 + vp.speed * 0.04 + yawRate * 0.18, 0.45, 0.78);
            addCue("tracks", "tank-tracks", t, vol, `${v.id} tank tracks clank`, `trk${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, (vp.y || 0) + 0.4, vp.z], t));
          }
        }
      }
      if (vg.hydraulics?.kind === "mobile_crane") {
        let prevH = hoistDropAt(v, 0), lastHoist = -9;
        for (let t = 0.25; t < duration; t += 0.25) {
          const curH = hoistDropAt(v, t);
          if (Math.abs(curH - prevH) / 0.25 > 0.10 && t - lastHoist > 2.2) {
            lastHoist = t;
            const vp = vehicleAt(v, t);
            addCue("hydraulics", "hoist-motor", t, 0.54, `${v.id} crane hoist`, `hyh${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, (vp.y || 0) + 2.2, vp.z], t));
          }
          prevH = curH;
        }
      }
    }
    if (v.path?.length && !IS_RAIL(v) && !IS_WATERCRAFT(v) && !IS_AIRCRAFT(v)) {
      let prevSpd = vehicleAt(v, 0).speed, lastSkid = -9, lastEng = -9;
      const mid = typeof v.model === "string" ? v.model : v.model?.id;
      const mvar = typeof v.model === "object" ? v.model?.variant : v.variant;
      const engGrp = mid === "military" && mvar !== "humvee"
        ? "tank-engine-rev"
        : mid === "truck" || mid === "bus" || mid === "emergency"
          ? "truck-engine-start"
          : mid === "van"
            ? "van-engine-rev-yard"
            : "suv-engine-roar";
      for (let t = 0.2; t < duration; t += 0.25) {
        const vp = vehicleAt(v, t);
        const decel = (prevSpd - vp.speed) / 0.25;
        const accel = (vp.speed - prevSpd) / 0.25;
        if (v.engineSound !== false && accel > 2.8 && vp.speed > 1.2 && t - lastEng > 5.0) {
          lastEng = t;
          addCue("engine", engGrp, t, 0.48, `${v.id} accelerates`, `eng${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, 0.7, vp.z], t));
        }
        prevSpd = vp.speed;
        const hasCrash = (scene.fx || []).some((e) => e.vehicle === v.id && e.kind === "car_crash");
        if (!hasCrash && decel > 8.5 && vp.speed > 1.0 && t - lastSkid > 2.5) {
          lastSkid = t;
          addCue("scrape", "tyre-screech-short", t, 0.68, `${v.id} brake screech`, `vs${v.id}${t.toFixed(1)}`, spatialForPoint([vp.x, 0.2, vp.z], t));
        }
      }
    }
  }

  // =========================================================================
  // 5) Thinning, Merging & Hand-Planned SFX Suppression
  // =========================================================================
  cues.sort((a, b) => a.at - b.at);
  const baseName = (n) => String(n || "").replace(/-\d+$/, "");
  const thinned = [];
  for (const c of cues) {
    const gap = c.k === "step" ? 0.18 : c.k === "fall" ? 0.12 : 0;
    const match = gap
      ? [...thinned].reverse().find((x) => x.k === c.k && c.at - x.at < gap)
      : [...thinned].reverse().find((x) => x.k === c.k && baseName(x.name) === baseName(c.name) && c.at - x.at < 0.08);
    if (match) {
      if (c.vol > match.vol) Object.assign(match, c);
      else if (c.k === "fall") match.vol = r3(Math.min(1.18, match.vol + 0.12));
      continue;
    }
    if (c.k === "cough") {
      const nearCough = [...thinned].reverse().find((x) => x.k === "cough" && c.at - x.at < 0.4);
      if (nearCough) continue;
    }
    thinned.push(c);
  }
  // Max 2 footsteps per 1 s window (keep 2 loudest)
  const steps = thinned.filter((c) => c.k === "step");
  const dropped = new Set();
  for (const c of steps) {
    const win = steps.filter((x) => !dropped.has(x) && x.at >= c.at - 0.5 && x.at < c.at + 0.5);
    if (win.length > 2) {
      for (const x of win.sort((a, b) => a.vol - b.vol).slice(0, win.length - 2)) dropped.add(x);
    }
  }
  let finalCues = thinned.filter((c) => !dropped.has(c));

  // Suppress cues covered by hand-planned scene.sfx (or scene.audio beds)
  const beds = Object.values(scene.audio || {}).filter((v) => typeof v === "string");
  if (Array.isArray(scene.sfx) && scene.sfx.length) {
    finalCues = suppressByPlannedSfx(finalCues, scene.sfx, duration, beds);
  }

  const byKind = {};
  for (const c of finalCues) byKind[c.k] = (byKind[c.k] || 0) + 1;

  return {
    cues: finalCues,
    timeline: fxTimeline,
    surface: scene.surface || world.surface || "concrete",
    indoor: isIndoorAt([0, 1, 0]),
    stats: { total: finalCues.length, byKind, fxTimelineCount: fxTimeline.length },
  };
}

// ---------------------------------------------------------------------------
// Mix Cues into a Single Mastered WAV Stem via sfxmix + spatialFilter + ffmpeg
// ---------------------------------------------------------------------------
function mixBatch(list, out, dur) {
  const inp = list.flatMap((p) => ["-i", p.f]);
  const fl = list
    .map((p, i) => {
      const trim = p.sampleOffset ? `atrim=start=${p.sampleOffset},asetpts=PTS-STARTPTS,afade=t=in:d=0.008` : "";
      const sp = [trim,contactFilter(p), spatialFilter(p.space === "corridor" ? {...p,room:false} : p)].filter(Boolean).join(",");
      const ms = Math.max(0, Math.round(p.at * 1000));
      return `[${i}:a]aformat=sample_fmts=fltp:channel_layouts=stereo${sp ? `,${sp}` : ""},adelay=${ms}|${ms},volume=${(p.vol ?? 1).toFixed(3)}[a${i}]`;
    })
    .join(";");
  // Anchor every chunk at sample zero. With only delayed MP3 inputs amix can
  // discard the leading silence and independently shift each chunk earlier.
  const clock = `anullsrc=r=48000:cl=stereo:d=${dur.toFixed(3)}[clock]`;
  const graph = `${fl};${clock};[clock]${list.map((_, i) => `[a${i}]`).join("")}amix=inputs=${list.length+1}:duration=first:normalize=0:dropout_transition=0[o]`;
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...inp, "-filter_complex", graph, "-map", "[o]", "-ar", "48000", "-ac", "2", out], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`fx-foley ffmpeg mix failed: ${(r.stderr || "").slice(-800)}`);
}

export async function buildH3Foley({ epDir, world, cast, scene, duration, outFile, voice = null, voiceSource = null, voiceOffset = 0, force = false }) {
  const ep = path.resolve(epDir);
  const W = world || readJson(path.join(ep, "world.json"));
  const C = cast || readJson(path.join(ep, "cast.json"));
  const S = scene || readJson(path.join(ep, "scene.json"));
  const D = Number(duration ?? S.duration ?? 0);
  if (!(D > 0) || S.foley === false) return null;

  const voiceIntervals = resolveVoiceIntervals({ epDir: ep, scene: S, duration: D, voice, voiceSource, voiceOffset });
  const analysis = await analyzeH3Foley({ epDir: ep, world: W, cast: C, scene: S, duration: D });
  if (!analysis.cues.length) {
    if (outFile && fs.existsSync(outFile)) fs.rmSync(outFile, { force: true });
    return null;
  }

  // Deterministic signature for caching WAV builds
  const sig = crypto
    .createHash("sha1")
    .update(JSON.stringify({ mixVersion: 2, cues: analysis.cues, voiceIntervals, duration: D }))
    .digest("hex")
    .slice(0, 12);
  const sigFile = `${outFile}.sig`;
  if (!force && fs.existsSync(outFile) && fs.existsSync(sigFile) && fs.readFileSync(sigFile, "utf8").trim() === sig) {
    return { file: path.basename(outFile), cues: analysis.cues, byKind: analysis.stats.byKind, cached: true, sig };
  }

  const libById = loadLibrary();
  const cacheDir = path.join(os.tmpdir(), "sbp-h3-sfx-cache");
  ensureDir(path.join(cacheDir, "assets", "sfx"));
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "h3foley-"));

  try {
    const parts = [];
    for (const c of analysis.cues) {
      const item = libById.get(c.name);
      if (!item || !audioFileExists(item)) continue;
      const pl = placeCue({ cls: mixClass(item), t: c.at, dur: c.sampleOffset ? c.seconds : item.duration, voice: voiceIntervals });
      const maxDur = Math.max(0.15, Math.min(pl.dur, D - c.at + 0.05)) + (c.sampleOffset || 0);
      const rel = masteredSfx({ channelDir: CHANNEL_DIR, projectDir: cacheDir, item, target: pl.target, dur: maxDur });
      parts.push({ f: path.join(cacheDir, rel), at: c.at, vol: c.vol, pan: c.pan || 0, dist: c.dist || 0,
        room: !!c.room, space: c.space, seconds: c.seconds, sampleOffset:c.sampleOffset });
    }
    if (!parts.length) return null;

    ensureDir(path.dirname(outFile));
    const CHUNK = 35;
    const chunks = [];
    for (let i = 0; i < parts.length; i += CHUNK) {
      const chunkFile = path.join(workDir, `chunk_${i}.wav`);
      mixBatch(parts.slice(i, i + CHUNK), chunkFile, D);
      chunks.push({ f: chunkFile, at: 0, vol: 1 });
    }
    const rawOut = path.join(workDir, "merged.wav");
    if (chunks.length === 1) fs.copyFileSync(chunks[0].f, rawOut);
    else mixBatch(chunks, rawOut, D);

    // Final gentle head/tail fade + limiter
    const fadeOutSt = Math.max(0, D - 0.12).toFixed(3);
    const fin = spawnSync(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", "-i", rawOut, "-af", `atrim=0:${D.toFixed(3)},afade=t=in:d=0.02,afade=t=out:st=${fadeOutSt}:d=0.12,alimiter=limit=0.89:latency=1`, "-ar", "48000", "-ac", "2", outFile],
      { encoding: "utf8" }
    );
    if (fin.status !== 0) throw new Error(`fx-foley finalize failed: ${(fin.stderr || "").slice(-800)}`);
    fs.writeFileSync(sigFile, sig, "utf8");
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }

  return { file: path.basename(outFile), cues: analysis.cues, byKind: analysis.stats.byKind, cached: false, sig };
}

// ---------------------------------------------------------------------------
// CLI Entrypoint
// ---------------------------------------------------------------------------
async function main() {
  const args = parseArgs();
  const target = args._[0];
  if (!target) {
    console.error("Usage: node pipeline/h3/fx-foley.mjs <stageDir> [--out <wav>] [--attach] [--dry-run] [--report] [--json <out.json>] [--force]");
    process.exit(1);
  }
  const epDir = path.resolve(target);
  const world = readJson(path.join(epDir, "world.json"));
  const cast = readJson(path.join(epDir, "cast.json"));
  const sceneFile = path.join(epDir, "scene.json");
  const scene = readJson(sceneFile);
  const t0 = Date.now();

  if (args["dry-run"]) {
    const analysis = await analyzeH3Foley({ epDir, world, cast, scene });
    const summary = Object.entries(analysis.stats.byKind || {}).map(([k, v]) => `${k} ${v}`).join(", ");
    console.log(`[H3 FOLEY DRY-RUN] ${path.basename(epDir)}: ${analysis.cues.length} cues (${summary || "none"}) in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
    if (args.report) {
      for (const c of analysis.cues) {
        const sp = [c.pan ? `pan=${c.pan}` : "", c.dist ? `dist=${c.dist}` : "", c.room ? "room" : ""].filter(Boolean).join(" ");
        console.log(`  ${c.at.toFixed(2).padStart(6)}s  ${c.k.padEnd(10)} ${c.name.padEnd(26)} vol=${c.vol.toFixed(2)} ${sp ? `(${sp}) ` : ""}[${c.why}]`);
      }
    }
    if (args.json) writeJson(path.resolve(args.json), analysis);
    return;
  }

  const outFile = args.out ? path.resolve(args.out) : path.join(epDir, "audio", "foley.wav");
  const res = await buildH3Foley({ epDir, world, cast, scene, outFile, force: !!args.force });
  if (!res) {
    console.log(`[H3 FOLEY] ${path.basename(epDir)}: 0 cues — nothing written`);
    return;
  }

  const foleyJsonPath = args.json ? path.resolve(args.json) : path.join(epDir, "audio", "foley.json");
  writeJson(foleyJsonPath, { sig: res.sig, file: res.file, byKind: res.byKind, cues: res.cues });

  if (args.attach) {
    const rel = path.relative(path.join(epDir, "audio"), outFile).replace(/\\/g, "/");
    scene.audio = { ...(scene.audio || {}), foley: rel };
    writeJson(sceneFile, scene);
  }

  const summary = Object.entries(res.byKind).map(([k, v]) => `${k} ${v}`).join(", ");
  console.log(`[H3 FOLEY] ${res.cues.length} cues (${summary}) → ${outFile}${res.cached ? " (cached)" : ""} (${((Date.now() - t0) / 1000).toFixed(2)}s)`);
  if (args.report) {
    for (const c of res.cues) {
      const sp = [c.pan ? `pan=${c.pan}` : "", c.dist ? `dist=${c.dist}` : "", c.room ? "room" : ""].filter(Boolean).join(" ");
      console.log(`  ${c.at.toFixed(2).padStart(6)}s  ${c.k.padEnd(10)} ${c.name.padEnd(26)} vol=${c.vol.toFixed(2)} ${sp ? `(${sp}) ` : ""}[${c.why}]`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
