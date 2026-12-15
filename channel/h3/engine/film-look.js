// Scene policy only. Never mutate JSON reused by other places or a second mount.
const PRESETS = new Set(["interiorNight", "interiorDusk", "fluorescent", "outdoorNight", "overcastDusk", "overcastDay"]);
const clamp = (value, base, max) => Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : base;

export function checkFilmLook(world) {
  if (!resolveFilmLook(world)) return [];
  const look = world.look ?? {};
  const errors = [];
  const range = (path, value, max) => {
    if (value !== undefined && !(Number.isFinite(value) && value >= 0 && value <= max)) {
      errors.push(`world.look.${path} must be a number between 0 and ${max}`);
    }
  };
  range("exposure", look.exposure, 3);
  range("vignette", look.vignette, 0.9);
  for (const [key, prop, max] of [["ao", "intensity", 0.8], ["bloom", "strength", 0.6]]) {
    const spec = look[key];
    if (spec === undefined || spec === false) continue;
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) errors.push(`world.look.${key} must be an object or false`);
    else range(`${key}.${prop}`, spec[prop], max);
  }
  if (look.extendSet !== undefined && typeof look.extendSet !== "boolean") errors.push("world.look.extendSet must be boolean");
  if (look.windowSun !== undefined && typeof look.windowSun !== "boolean") errors.push("world.look.windowSun must be boolean");
  if (look.surfaceLayers !== undefined && typeof look.surfaceLayers !== "boolean") errors.push("world.look.surfaceLayers must be boolean");
  if (look.irradianceProbes !== undefined && typeof look.irradianceProbes !== "boolean") errors.push("world.look.irradianceProbes must be boolean");
  if (look.portalGI !== undefined && typeof look.portalGI !== "boolean") errors.push("world.look.portalGI must be boolean");
  const lighting = look.lightingV2;
  if (lighting !== undefined && lighting !== false) {
    if (!lighting || typeof lighting !== "object" || Array.isArray(lighting)) {
      errors.push("world.look.lightingV2 must be an object or false");
    } else {
      for (const [key, value] of Object.entries(lighting)) {
        if (!["bounce", "contact", "shafts"].includes(key)) errors.push(`Unknown world.look.lightingV2.${key}`);
        else if (typeof value !== "boolean") errors.push(`world.look.lightingV2.${key} must be boolean`);
      }
    }
  }
  return errors;
}

/** Authored modes always win. Legacy test rigs without a production lighting preset stay unchanged. */
export function resolveFilmLook(world) {
  const look = world.look ?? {};
  const { preset, hour = world.sky?.time } = world.lighting ?? {};
  if (look.mode !== "film" && (look.mode != null || !PRESETS.has(preset))) return null;
  const outdoor = world.outdoor ?? (world.sky?.lights !== false && !!world.sky);
  const night = Number.isFinite(hour) ? hour < 5 || hour >= 20 : /Night$/.test(preset) || ["night", "midnight"].includes(hour);
  const dusk = !night && (Number.isFinite(hour) ? hour < 7 || hour >= 17 :
    /Dusk$/.test(preset) || ["dawn", "sunrise", "golden", "dusk", "sunset", "evening"].includes(hour));
  const blackout = world.lighting?.blackout ?? (world.city?.disaster?.blackout === true);
  const weather = world.sky?.weather;
  const wet = ["rain", "storm", "snow", "blizzard", "fog"].includes(weather);
  const v2 = look.lightingV2 !== false;
  const useProbes = !outdoor && v2 && look.lightingV2?.bounce !== false && look.irradianceProbes !== false;
  const unpowered = v2 && blackout === true;
  const hasAlarm = !outdoor && !unpowered && !!world.prefabs?.some(p => p.type === "gym_double_doors" && p.alarm !== false);
  return {
    outdoor, night, blackout, hasAlarm, unpowered,
    probeMains: !blackout && (!world.venueEnvironment?.power || world.venueEnvironment.power === "normal"),
    useProbes, portalGI: useProbes && look.portalGI !== false,
    probes: useProbes && world.bakedGi ? {
      data: world.bakedGi,
      sky: { weather: world.lighting?.weather, ...world.sky, time: world.sky?.time ?? hour ?? (night ? 22 : dusk ? 18 : 12) },
    } : null,
    bounce: v2 && !unpowered && look.lightingV2?.bounce !== false,
    contact: v2 && look.lightingV2?.contact !== false,
    shafts: v2 && !unpowered && look.lightingV2?.shafts !== false &&
      (outdoor ? !!world.sky : night || dusk || look.lightingV2?.shafts === true),
    autoExposure: look.exposure == null,
    fill: blackout ? 0.88 : hasAlarm ? 0.45 : night ? 0.74 : dusk ? 0.85 : 0.91,
    exposure: clamp(look.exposure, outdoor ? (night ? 1.12 : 1) : (night ? 1.18 : 1.07), 3),
    cool: blackout ? 0.9 : night ? 0.74 : wet ? 0.56 : dusk ? 0.24 : 0.17,
    warmth: dusk && !wet ? 0.14 : 0.035,
    occlusion: look.ao === false ? 0 : clamp(look.ao?.intensity, outdoor ? 0.23 : 0.36, 0.8),
    bloom: look.bloom === false ? 0 : clamp(look.bloom?.strength, night ? 0.15 : 0.08, 0.6),
    vignette: clamp(look.vignette, outdoor ? 0.27 : 0.39, 0.9),
  };
}

// Use the real fixtures and their existing offsets, attenuation, timings and shadow maps.
// A local lamp remains local. No spectator-following or per-actor lights.
export function balanceFilmLights(lights, film) {
  if (!film || film.outdoor) return lights;
  return lights.map(light => {
    if (light.type === "hemisphere") {
      return { ...light, intensity: (light.intensity ?? 0.92) * film.fill };
    }
    if (light.type === "directional") {
      return { ...light, intensity: (light.intensity ?? 1.12) * film.fill,
        shadowRadius: light.shadowRadius ?? 2, normalBias: light.normalBias ?? 0.012 };
    }
    if (light.type !== "point" || film.blackout) return light;
    const [, y] = light.pos;
    const color = typeof light.color === "string" ? parseInt(light.color.slice(1), 16) : light.color ?? 0xffffff;
    const red = (color >> 16) & 255, blue = color & 255;
    const warm = red - blue > 38;
    const screen = blue - red > 54 && y < 2.6;
    // Keep bright desk details below clipping. Lower falloff lets the practical reach the operator.
    if (warm && y < 1.6) return { ...light, decay: Math.min(light.decay ?? 2, 1.05), intensity: (light.intensity ?? 1) * 2.15 };
    if (screen) return { ...light, intensity: (light.intensity ?? 1) * (y < 1.4 ? 1.2 : 3.2) };
    const gain = film.hasAlarm ? 0.62 : film.night ? 1.38 : 1.07;
    return { ...light, intensity: (light.intensity ?? 1) * gain };
  });
}
