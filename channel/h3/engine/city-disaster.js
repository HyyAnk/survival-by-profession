/**
 * H3 World Disaster Layer (docs/world-disaster.md):
 * - D1: pure config resolver (`resolveDisaster`) & validator (`validateDisasterSpec`) — Node + Browser.
 * - V2 D1: fixed street history (`generateDisasterPlacements`) — evacuation pile-ups,
 *       overrun checkpoints, looted storefronts, street debris, downed poles, burnt trees, and clean remains.
 */
import { junctionModes } from "./junctions/state.js";
export { generateDisasterPlacements } from "./city-disaster-history.js";
import { decayAt, storyHours, siteHour, disruptionAt, damageAt } from "./city-disaster-clock.js";
import { traceErrors } from "./city-trace-state.js";

const VALID_WORLDS = new Set(["W01"]) // zombie world only (owner 2026-12-10);
const VALID_HOTSPOTS = new Set(["pileup", "checkpoint", "burn", "looting", "evac"]);

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Resolve `world.city.disaster` into normalized parameters, or `null` when inactive / day <= 0.
 * Pure & deterministic — runs in both Node (validate) and browser (city.js, director.js).
 */
export function resolveDisaster(spec) {
  if (!spec || typeof spec !== "object") return null;
  const world = spec.world || "W01";
  const day = Math.max(0, Number(spec.day ?? 0));
  if (!spec.junction && day <= 0 && spec.decay == null && spec.blackout !== true && spec.blackout !== "partial") return null;

  const elapsedHours = storyHours(day, spec.hour);
  const age = spec.hour == null ? day : elapsedHours / 24;
  const decay = clamp01(spec.decay != null ? Number(spec.decay) : decayAt(age));
  const weeds = clamp01(spec.weeds != null ? Number(spec.weeds) : (age < 8 ? 0 : (age - 8) / 32));
  const forcedOutage = spec.junction === "abandoned" || spec.junction === "blackout";
  const regionalPower = !forcedOutage && spec.blackout == null && elapsedHours >= 6 && elapsedHours < 72;
  const blackout = spec.blackout ?? (regionalPower ? "partial" : forcedOutage || elapsedHours >= 72);
  const seed = Number.isFinite(Number(spec.seed)) ? (Number(spec.seed) | 0) : 7;

  const d = spec.density || {};
  const density = {
    traffic: clamp01(d.traffic ?? 1),
    debris: clamp01(d.debris ?? 1),
    damage: clamp01(d.damage ?? 1),
    bodies: clamp01(d.bodies ?? 1),
    zombies: clamp01(d.zombies ?? 1),
    shelters: clamp01(d.shelters ?? 1),
  };
  const fxSpec = spec.fx || {};
  const fx = {
    smokePlumes: fxSpec.smokePlumes ?? (day >= 1),
    windDebris: fxSpec.windDebris ?? (elapsedHours >= 6),
    sparks: fxSpec.sparks ?? (day >= 1 && day <= 21),
    emergencyLights: fxSpec.emergencyLights ?? (day >= 1 && day <= 14),
  };

  return {
    world,
    day,
    elapsedHours,
    regionalPower,
    disruption: disruptionAt(elapsedHours),
    damage: damageAt(elapsedHours),
    seed,
    // Cosmetic only. Never feed this switch into D2 damage, D4 placement or the FX stream.
    aging: spec.aging !== false,
    traces: spec.traces !== false,
    ...(spec.junction ? { junction: spec.junction } : {}),
    surfaceEvents: Array.isArray(spec.surfaceEvents) ? spec.surfaceEvents : [],
    decay,
    manualDecay: spec.decay != null,
    weeds,
    blackout,
    density,
    hotspots: Array.isArray(spec.hotspots) ? spec.hotspots
      .filter(h => day > 0 && siteHour(h) <= elapsedHours)
      .sort((a, b) => siteHour(a) - siteHour(b)) : [],
    fx,
  };
}

/** Validate `world.city.disaster` in pipeline/h3/validate.mjs → { errors, warnings }. */
export function validateDisasterSpec(spec, where = "world.city.disaster") {
  const errors = [];
  const warnings = [];
  if (spec == null) return { errors, warnings };
  if (typeof spec !== "object" || Array.isArray(spec)) {
    return { errors: [`${where} must be an object`], warnings };
  }
  errors.push(...traceErrors(spec, where));
  if (spec.junction != null && !junctionModes.includes(spec.junction)) errors.push(where + ".junction must be one of " + junctionModes.join(", "));
  if (spec.aging !== undefined && typeof spec.aging !== "boolean") {
    errors.push(`${where}.aging must be boolean`);
  }
  if (spec.world != null && !VALID_WORLDS.has(spec.world)) {
    warnings.push(`${where}.world "${spec.world}" is not a standard world (${[...VALID_WORLDS].join(", ")})`);
  }
  if (spec.day != null && (typeof spec.day !== "number" || !Number.isFinite(spec.day) || spec.day < 0)) {
    errors.push(`${where}.day must be a number >= 0`);
  }
  if (spec.hour !== undefined && (!Number.isFinite(spec.hour) || spec.hour < 0 || spec.hour >= 24 || !Number.isSafeInteger(spec.day))) {
    errors.push(`${where}.hour must be in [0, 24) with an integer day`);
  }
  if (spec.decay != null && (typeof spec.decay !== "number" || spec.decay < 0 || spec.decay > 1)) {
    errors.push(`${where}.decay must be a number in 0..1`);
  }
  if (spec.weeds != null && (typeof spec.weeds !== "number" || spec.weeds < 0 || spec.weeds > 1)) {
    errors.push(`${where}.weeds must be a number in 0..1`);
  }
  if (spec.blackout != null && typeof spec.blackout !== "boolean" && spec.blackout !== "partial") {
    errors.push(`${where}.blackout must be boolean or "partial"`);
  }
  if (spec.seed != null && (typeof spec.seed !== "number" || !Number.isFinite(spec.seed))) {
    errors.push(`${where}.seed must be a finite number`);
  }
  if (spec.density != null) {
    if (typeof spec.density !== "object" || Array.isArray(spec.density)) {
      errors.push(`${where}.density must be an object`);
    } else {
      for (const k of ["traffic", "debris", "damage", "bodies", "zombies", "shelters"]) {
        const v = spec.density[k];
        if (v != null && (!Number.isFinite(v) || v < 0 || v > 1)) {
          errors.push(`${where}.density.${k} must be a number in 0..1`);
        }
      }
    }
  }
  if (spec.hotspots != null) {
    if (!Array.isArray(spec.hotspots)) {
      errors.push(`${where}.hotspots must be an array`);
    } else {
      spec.hotspots.forEach((h, i) => {
        if (!h || typeof h !== "object") { errors.push(`${where}.hotspots[${i}] must be an object`); return; }
        if (h.startDay !== undefined && (!Number.isSafeInteger(h.startDay) || h.startDay < 1)) {
          errors.push(`${where}.hotspots[${i}].startDay must be a positive integer`);
        }
        if (h.startHour !== undefined && (!Number.isFinite(h.startHour) || h.startHour < 0 || h.startHour >= 24)) {
          errors.push(`${where}.hotspots[${i}].startHour must be in [0, 24)`);
        }
        if (!VALID_HOTSPOTS.has(h.kind)) errors.push(`${where}.hotspots[${i}].kind "${h.kind}" invalid`);
        if (!Array.isArray(h.at) || h.at.length !== 2 || !h.at.every((n) => typeof n === "number" && Number.isFinite(n))) {
          errors.push(`${where}.hotspots[${i}].at must be [x, z] in metres`);
        }
      });
    }
  }
  return { errors, warnings };
}
