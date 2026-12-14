import { aerialLight, tintCitySky, aerialHaze } from "./city-atmosphere.js";
import { CLOUD_FIELD, cloudUniforms, setClouds } from "./land-atmosphere.js";
import * as THREE from "../vendor/three.module.js";
import { createWaterReflect } from "./water-reflect.js";

/**
 * Sky & weather (opt-in, world.json → "sky"; docs/h3-architecture.md "Sky & weather"). Absent = nothing here runs.
 *
 *   "sky": {
 *     "time": "dawn" | "morning" | "noon" | "afternoon" | "golden" | "dusk" | "evening" | "night" | "midnight" | <hour 0–24>,
 *     "weather": "clear" | "cloudy" | "overcast" | "haze" | "fog" | "rain" | "storm" | "snow" | "blizzard",
 *     "intensity": 1,              // scales rain / snow amount
 *     "wind": [1.5, 0.4],          // m/s on x / z (each weather has its own default)
 *     "keys": [ { "t": 0, "time": "dusk", "weather": "cloudy" }, { "t": 20, "time": 19.6, "weather": "rain", "wet": 1 } ],
 *                                  // changes along the timeline (eased between keys); a key may override any weather value:
 *                                  // cloud, rain, snow, vis, wet, cover, dim, grey, flash, wind
 *     "lights": true,              // the sky makes the sun / moon + the sky light (world.lights keeps only point / spot lamps)
 *     "sun": { "shadow": true, "bounds": 30, "size": 2048, "follow": false, "center": [0, 0, 0], "yaw": 0 },
 *     "dome": true,                // the painted sky (gradient, sun, moon, stars, clouds, lightning)
 *     "ground": true,              // wet ground + puddles, snow cover, lit windows / lamps at night
 *     "precip": { "radius": 16, "floor": 0, "splash": true },
 *     "shelter": [[x0, z0, x1, z1]],   // roofed areas (scene metres): no rain / snow / splashes inside
 *     "indoor": false,             // true = only the light of the hour (no dome, precipitation or wet ground)
 *     "flashes": [12.4, 30.1]      // lightning at these times (storm); absent = seeded flashes while flash > 0
 *   }
 *
 * Everything is a pure function of the timeline time t (seekable, deterministic): precipitation positions, clouds,
 * flashes and splashes are computed from t and fixed seeds, never from frame-to-frame state.
 */

export const SKY_TIMES = { midnight: 0, predawn: 5.3, dawn: 6.2, sunrise: 6.7, morning: 8.5, noon: 12.5, afternoon: 15.5, golden: 17.7, dusk: 18.6, sunset: 18.6, evening: 19.6, night: 22.5 };

// weather presets: cloud cover 0..1, rain / snow rate (1 = steady, 2+ = heavy), visibility m (null = keep the scene's fog),
// wet / cover = ground wetness / snow cover 0..1, dim = how much the sun is cut, grey = sky washed to cloud grey,
// flash = lightning rate, wind m/s [x, z]
export const SKY_WEATHERS = {
  clear:    { cloud: 0.08, rain: 0,   snow: 0,   vis: null, wet: 0, cover: 0, dim: 0,    grey: 0,    flash: 0, wind: [0.6, 0.2] },
  cloudy:   { cloud: 0.55, rain: 0,   snow: 0,   vis: null, wet: 0, cover: 0, dim: 0.25, grey: 0.15, flash: 0, wind: [1.2, 0.3] },
  overcast: { cloud: 1,    rain: 0,   snow: 0,   vis: 900,  wet: 0, cover: 0, dim: 0.62, grey: 0.72, flash: 0, wind: [1.0, 0.3] },
  haze:     { cloud: 0.3,  rain: 0,   snow: 0,   vis: 260,  wet: 0, cover: 0, dim: 0.3,  grey: 0.35, flash: 0, wind: [0.4, 0.1] },
  fog:      { cloud: 0.9,  rain: 0,   snow: 0,   vis: 42,   wet: 0.25, cover: 0, dim: 0.55, grey: 0.6, flash: 0, wind: [0.2, 0.1] },
  rain:     { cloud: 1,    rain: 1,   snow: 0,   vis: 240,  wet: 1, cover: 0, dim: 0.66, grey: 0.78, flash: 0, wind: [1.4, 0.4] },
  storm:    { cloud: 1,    rain: 2.2, snow: 0,   vis: 130,  wet: 1, cover: 0, dim: 0.8,  grey: 0.9,  flash: 1, wind: [3.6, 1.0] },
  snow:     { cloud: 1,    rain: 0,   snow: 1,   vis: 200,  wet: 0, cover: 1, dim: 0.5,  grey: 0.62, flash: 0, wind: [0.7, 0.2] },
  blizzard: { cloud: 1,    rain: 0,   snow: 2.4, vis: 55,   wet: 0, cover: 1, dim: 0.7,  grey: 0.85, flash: 0, wind: [4.5, 1.2] },
};
const NUM_KEYS = ["cloud", "rain", "snow", "wet", "cover", "dim", "grey", "flash"];

// the light of the hour (cyclic, eased between rows): sun colour / strength (before the sun's height and the clouds),
// sky light (hemisphere) sky / ground colours and strength, the painted sky's zenith / horizon
const HOURS = [
  { h: 0,    sun: "#ffd2a0", sunI: 0,   hs: "#34486e", hg: "#151a24", hI: 0.62, zen: "#0a1128", hor: "#1f2d4c" },
  { h: 5.3,  sun: "#ff9a5c", sunI: 0,   hs: "#4a5478", hg: "#1d1e28", hI: 0.66, zen: "#1a2550", hor: "#6c5d80" },
  { h: 6.3,  sun: "#ff9156", sunI: 0.7, hs: "#9eacd0", hg: "#6a5a56", hI: 0.9,  zen: "#4a6aa8", hor: "#f2a26e" },
  { h: 7.4,  sun: "#ffd2a0", sunI: 1.55, hs: "#bdd0e8", hg: "#6c6658", hI: 0.98, zen: "#6c9cd6", hor: "#f2d4b2" },
  { h: 9.5,  sun: "#fff0dc", sunI: 2.0, hs: "#dae7f3", hg: "#7d7b70", hI: 1.1,  zen: "#5c95d8", hor: "#cde0ec" },
  { h: 12.5, sun: "#fffaf0", sunI: 2.25, hs: "#e8f1f8", hg: "#8a8a80", hI: 1.18, zen: "#4c8cd8", hor: "#cfe2ec" },
  { h: 15.5, sun: "#fff0d8", sunI: 2.1, hs: "#e0e8f0", hg: "#857c6c", hI: 1.1,  zen: "#5890d0", hor: "#d8e2e4" },
  { h: 17.6, sun: "#ffc27a", sunI: 1.8, hs: "#f4dcc4", hg: "#8c7862", hI: 1.1, zen: "#6a88c0", hor: "#f6c890" },
  { h: 18.6, sun: "#ff7a3c", sunI: 0.9, hs: "#d0a4a8", hg: "#5c4a4c", hI: 0.9,  zen: "#4a5a98", hor: "#f08a5a" },
  { h: 19.5, sun: "#ff7a3c", sunI: 0,   hs: "#5c6292", hg: "#22222e", hI: 0.68, zen: "#1e2a5a", hor: "#7a5a7c" },
  { h: 20.6, sun: "#ffd2a0", sunI: 0,   hs: "#34486e", hg: "#151a24", hI: 0.62, zen: "#0a1128", hor: "#1f2d4c" },
];
const RISE = 6.3, SET = 18.7, MAX_ELEV = 62;   // the sun's day: hours, highest point in degrees
const MOON = { color: "#a9bfe6", I: 0.55 };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hashf = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mulberry = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function hourOf(v) {
  if (typeof v === "number") return ((v % 24) + 24) % 24;
  if (typeof v === "string" && v in SKY_TIMES) return SKY_TIMES[v];
  return SKY_TIMES.noon;
}

/** Checks a world.sky spec (pipeline/h3/validate.mjs) → { errors, warnings }. */
export function checkSkySpec(sky, duration = Infinity) {
  const errors = [], warnings = [];
  if (!sky || typeof sky !== "object") return { errors: ["world.sky must be an object"], warnings };
  const chk = (o, where) => {
    if (o.time != null && typeof o.time !== "number" && !(o.time in SKY_TIMES)) errors.push(`${where}.time "${o.time}" — use an hour 0–24 or one of ${Object.keys(SKY_TIMES).join(", ")}`);
    if (typeof o.time === "number" && (o.time < 0 || o.time > 24)) errors.push(`${where}.time ${o.time} is not an hour 0–24`);
    if (o.weather != null && !(o.weather in SKY_WEATHERS)) errors.push(`${where}.weather "${o.weather}" — use one of ${Object.keys(SKY_WEATHERS).join(", ")}`);
    for (const k of NUM_KEYS) if (o[k] != null && !(typeof o[k] === "number" && o[k] >= 0)) errors.push(`${where}.${k} must be a number ≥ 0`);
    if (o.vis != null && !(typeof o.vis === "number" && o.vis > 0)) errors.push(`${where}.vis must be metres > 0`);
    if (o.wind != null && !(Array.isArray(o.wind) && o.wind.length === 2)) errors.push(`${where}.wind must be [x, z] m/s`);
  };
  chk(sky, "world.sky");
  if (sky.keys != null) {
    if (!Array.isArray(sky.keys) || !sky.keys.length) errors.push("world.sky.keys must be a non-empty array");
    else sky.keys.forEach((k, i) => {
      if (typeof k.t !== "number") errors.push(`world.sky.keys[${i}].t missing`);
      else if (i && k.t < sky.keys[i - 1].t) errors.push(`world.sky.keys[${i}].t ${k.t} comes before the key above it (keys must be in time order)`);
      else if (k.t > duration) warnings.push(`world.sky.keys[${i}].t ${k.t} is after the scene ends (${duration} s)`);
      chk(k, `world.sky.keys[${i}]`);
    });
  }
  for (const [i, r] of (sky.shelter || []).entries()) if (!(Array.isArray(r) && r.length === 4 && r[0] < r[2] && r[1] < r[3])) errors.push(`world.sky.shelter[${i}] must be [x0, z0, x1, z1] with x0 < x1, z0 < z1`);
  if ((sky.shelter || []).length > 8) errors.push("world.sky.shelter: at most 8 roofed areas");
  for (const t of sky.flashes || []) if (typeof t !== "number") errors.push("world.sky.flashes must be times in seconds");
  return { errors, warnings };
}

/**
 * The lightning of a sky spec over a scene → [{ t, k }] (k = strength 0..1). `spec.flashes` when given, else one candidate
 * per 7.5 s window (seeded), kept with a chance that grows with the weather's `flash`. The engine draws these and
 * pipeline/h3/sky-audio.mjs puts the thunder on them: picture and sound never disagree.
 */
export function skyFlashTimes(spec, duration) {
  if (!spec || spec.indoor) return [];
  if (spec.flashes) return spec.flashes.map((t) => ({ t, k: 1 }));
  const at = makeTimeline(spec), W = 7.5, out = [];
  for (let j = 0; j * W < duration; j++) {
    const ft = j * W + 0.6 + hashf(j * 5.3 + 2.1) * (W - 1.2);
    if (ft > duration) break;
    const rate = at(ft).flash;
    if (rate > 0.05 && hashf(j * 3.1 + 0.7) < 0.75 * Math.min(1, rate)) out.push({ t: +ft.toFixed(3), k: Math.min(1, 0.45 + 0.55 * rate) });
  }
  return out;
}

// ---------- the state at time t ----------
function weatherOf(o, base) {
  const w = SKY_WEATHERS[o.weather] || base;
  const s = { ...w, wind: [...w.wind] };
  for (const k of NUM_KEYS) if (o[k] != null) s[k] = o[k];
  if (o.vis !== undefined) s.vis = o.vis;
  if (o.wind) s.wind = [...o.wind];
  return s;
}

/** The weather state at time t (hour + every weather value) for a sky spec: pipeline/h3/sky-audio.mjs reads the same curve. */
export function skyTimeline(spec) { return makeTimeline(spec); }

function makeTimeline(spec) {
  const base = weatherOf({ ...spec, weather: spec.weather || "clear" }, SKY_WEATHERS.clear);
  const baseHour = hourOf(spec.time ?? "noon");
  if (!spec.keys?.length) return () => ({ hour: baseHour, ...base, wind: base.wind });
  // a key inherits what the key before it set: only what it names changes
  const keys = [];
  let prevW = base, prevH = baseHour;
  for (const k of spec.keys) {
    const w = weatherOf(k, prevW);   // no weather named: the key before it, with what this key overrides
    const h = k.time != null ? hourOf(k.time) : prevH;
    keys.push({ t: k.t, hour: h, w });
    prevW = w; prevH = h;
  }
  const visOf = (v) => (v == null ? 1e5 : v);   // "keep the scene's fog" blends as a very long sight
  return (t) => {
    if (t <= keys[0].t) return { hour: keys[0].hour, ...keys[0].w };
    const last = keys[keys.length - 1];
    if (t >= last.t) return { hour: last.hour, ...last.w };
    let i = 0; while (t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], k = sstep(a.t, b.t, t);
    let dh = b.hour - a.hour; if (dh > 12) dh -= 24; if (dh < -12) dh += 24;   // the short way round the clock
    const s = { hour: (((a.hour + dh * k) % 24) + 24) % 24 };
    for (const n of NUM_KEYS) s[n] = a.w[n] + (b.w[n] - a.w[n]) * k;
    const va = visOf(a.w.vis), vb = visOf(b.w.vis);
    const v = Math.exp(Math.log(va) + (Math.log(vb) - Math.log(va)) * k);   // sight eases on a log scale
    s.vis = v > 9e4 ? null : v;
    s.wind = [a.w.wind[0] + (b.w.wind[0] - a.w.wind[0]) * k, a.w.wind[1] + (b.w.wind[1] - a.w.wind[1]) * k];
    return s;
  };
}

function hourLight(h, out) {
  let i = 0;
  while (i < HOURS.length - 1 && h >= HOURS[i + 1].h) i++;
  const a = HOURS[i], b = HOURS[Math.min(i + 1, HOURS.length - 1)];
  const span = b.h - a.h, k = span > 0 ? sstep(0, 1, (h - a.h) / span) : 0;
  const c = (p) => out[p].set(a[p]).lerp(_tmpC.set(b[p]), k);
  c("sun"); c("hs"); c("hg"); c("zen"); c("hor");
  out.sunI = a.sunI + (b.sunI - a.sunI) * k;
  out.hI = a.hI + (b.hI - a.hI) * k;
  return out;
}
const _tmpC = new THREE.Color();

export function sunDirection(h, yawDeg, out) {
  const u = (h - RISE) / (SET - RISE);
  const e = THREE.MathUtils.degToRad(MAX_ELEV) * Math.sin(Math.PI * u);
  const az = Math.PI * u;   // east (+x) at sunrise, south (+z) at noon, west (−x) at sunset
  out.set(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az));
  if (yawDeg) out.applyAxisAngle(_Y, THREE.MathUtils.degToRad(yawDeg));
  return { dir: out, elev: THREE.MathUtils.radToDeg(e) };
}
const _Y = new THREE.Vector3(0, 1, 0);

// ---------- the painted sky ----------
const NOISE_GLSL = /* glsl */ `
  float sbpHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float sbpNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sbpHash(i), sbpHash(i + vec2(1, 0)), f.x), mix(sbpHash(i + vec2(0, 1)), sbpHash(i + vec2(1, 1)), f.x), f.y);
  }`;

function createDome(clouds) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: {
      ...clouds, uVeil: { value: new THREE.Vector4() }, uCloudEye: { value: new THREE.Vector3() }, uCloudFrame: { value: new THREE.Matrix3() },
      uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunVis: { value: 1 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 },
      uCloud: { value: 0 }, uGrey: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2(1, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${CLOUD_FIELD}
      uniform vec4 uVeil;
      uniform vec3 uCloudEye; uniform mat3 uCloudFrame;
      uniform vec3 uZen, uHor, uGround, uCloudLit, uCloudDark, uSunDir, uSunCol, uMoonDir;
      uniform float uSunVis, uNight, uCloud, uGrey, uFlash, uTime;
      uniform vec2 uWind;
      varying vec3 vDir;
      ${NOISE_GLSL}
      float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * sbpNoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uZen, pow(clamp(h, 0.0, 1.0), 0.55));
        col = mix(col, uGround, smoothstep(0.0, -0.18, h));
        float clear = 1.0 - uCloud * 0.85;
        // sun: a glow + a disc, moon: a disc, stars: dots in the clear night sky
        float sd = dot(d, uSunDir);
        col += uSunCol * (pow(max(sd, 0.0), 48.0) * 0.55 + pow(max(sd, 0.0), 6.0) * 0.12) * uSunVis * clear;
        col = mix(col, vec3(1.0, 0.97, 0.9), smoothstep(0.99955, 0.9997, sd) * uSunVis * clear);
        float md = dot(d, uMoonDir);
        col = mix(col, vec3(0.93, 0.95, 1.0), smoothstep(0.99965, 0.9998, md) * uNight * clear);
        col += vec3(0.6, 0.7, 1.0) * pow(max(md, 0.0), 200.0) * 0.25 * uNight * clear;
        vec3 sc = d * 260.0; vec3 cell = floor(sc); vec3 f = fract(sc) - 0.5;
        float st = sbpHash(cell.xy + cell.z * 13.7);
        float star = step(0.9965, st) * smoothstep(0.32, 0.08, length(f)) * smoothstep(0.03, 0.25, h);
        col += vec3(0.9, 0.93, 1.0) * star * uNight * (1.0 - uCloud) * (0.5 + 0.5 * fract(st * 91.0));
        // clouds: a drifting layer seen from below
        vec2 uv = d.xz / max(h, 0.06) * 0.55 + uWind * uTime * 0.004;
        float n = fbm(uv * 1.3);
        float cover = smoothstep(1.02 - uCloud * 0.95, 1.22 - uCloud * 0.85, n + 0.25) * smoothstep(-0.02, 0.18, h);
        vec3 cl = mix(uCloudDark, uCloudLit, smoothstep(0.35, 0.85, n) * 0.8 + 0.2 * max(sd, 0.0));
        if (uCloudState.y > 0.0 && h > 0.0) {
          vec3 ray = uCloudFrame * d;
          float deck = lcDeck(uCloudEye, ray);
          float detail = fbm(uv * 6.0 + 5.7);
          float low = lcCover(deck + (detail - 0.5) * 0.28) * smoothstep(0.01, 0.17, h);
          float wisps = smoothstep(0.51,0.76,fbm(uv * vec2(2.6,7.4) + 31.0)) * smoothstep(0.02,0.32,h);
          vec3 edge = mix(uCloudLit, uSunCol, 0.32 * max(sd,0.0));
          col = mix(col, edge, wisps * 0.38 * uCloudState.y);
          cl = mix(uCloudDark, edge * 1.23, smoothstep(0.18,0.78,detail) + 0.16 * max(sd,0.0));
          cover = max(cover, low * 0.86 * uCloudState.y);
        }
        col = mix(col, cl, cover * 0.92);
        col = mix(col, mix(uCloudDark, uCloudLit, 0.55 + 0.25 * h), uGrey * 0.82 * smoothstep(-0.1, 0.05, h));
        col += vec3(0.78, 0.84, 1.0) * uFlash * (0.55 + 0.45 * cover);
        col = mix(col, uVeil.rgb, uVeil.w * (1.0 - smoothstep(0.22, 0.78, h)));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  m.name = "sky:dome"; m.frustumCulled = false; m.renderOrder = -1000; m.matrixAutoUpdate = true;
  return m;
}

// ---------- rain / snow / splashes (instanced, positions from t) ----------
const MAX_SHELTER = 8;
const SHELTER_GLSL = /* glsl */ `
  uniform vec4 uShelter[${MAX_SHELTER}]; uniform int uShelterN;
  bool sheltered(vec3 p) {
    for (int i = 0; i < ${MAX_SHELTER}; i++) { if (i >= uShelterN) break; vec4 r = uShelter[i]; if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w) return true; }
    return false;
  }`;

// the height map: a top-down depth render round the camera (figures left out) — the highest surface at (x, z).
// Rain and snow stop on roofs, awnings, cars and furniture; splashes land on the surface that is really there.
const HMAP_GLSL = /* glsl */ `
  uniform sampler2D uHMap; uniform mat4 uHMat; uniform float uHTop, uHNear, uHFar, uHUse;
  float groundAt(vec3 p) {
    if (uHUse < 0.5) return -1e4;
    vec4 q = uHMat * vec4(p, 1.0); vec2 uv = q.xy * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return -1e4;
    float d = texture2D(uHMap, uv).r;
    if (d > 0.9999) return -1e4;   // nothing under this texel
    return uHTop - (uHNear + d * (uHFar - uHNear));
  }`;

function instancedQuads(count, seed, corners) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(12), 3));   // unused: the shader places every corner
  g.setAttribute("corner", new THREE.Float32BufferAttribute(corners, 2));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const rnd = mulberry(seed), a = new Float32Array(count * 4);
  for (let i = 0; i < a.length; i++) a[i] = rnd();
  g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = count;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  return g;
}

function precipUniforms(shelter) {
  const rects = Array.from({ length: MAX_SHELTER }, (_, i) => new THREE.Vector4(...(shelter[i] || [0, 0, 0, 0])));
  return {
    uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(32, 14, 32) },
    uVel: { value: new THREE.Vector3(0, -9, 0) }, uAmount: { value: 0 }, uColor: { value: new THREE.Color() }, uOpacity: { value: 0.5 },
    uRes: { value: new THREE.Vector2(1920, 1080) }, uShelter: { value: rects }, uShelterN: { value: Math.min(MAX_SHELTER, shelter.length) },
    uHMap: { value: null }, uHMat: { value: new THREE.Matrix4() }, uHTop: { value: 0 }, uHNear: { value: 0.1 }, uHFar: { value: 400 }, uHUse: { value: 0 },
  };
}

function createRain(shelter, count) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,   // screen-built quads: either winding
    uniforms: { ...precipUniforms(shelter), uStreak: { value: 0.045 }, uWidth: { value: 1.6 } },
    vertexShader: /* glsl */ `
      attribute vec2 corner; attribute vec4 aSeed;
      uniform float uTime, uAmount, uStreak, uWidth; uniform vec3 uCam, uBox, uVel; uniform vec2 uRes;
      varying float vA; varying float vEnd;
      ${SHELTER_GLSL}
      ${HMAP_GLSL}
      void main() {
        vA = 0.0; vEnd = corner.y;
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        if (aSeed.w > uAmount) return;
        vec3 v = uVel * (0.85 + 0.3 * fract(aSeed.x * 7.31 + aSeed.z * 3.7));
        vec3 c = uCam + vec3(0.0, 2.0, 0.0);
        vec3 head = c + mod(aSeed.xyz * uBox + v * uTime - c + uBox * 0.5, uBox) - uBox * 0.5;
        if (sheltered(head) || head.y < groundAt(head) - 0.03) return;
        vec3 tail = head - v * uStreak;
        vec4 c0 = projectionMatrix * viewMatrix * vec4(head, 1.0);
        vec4 c1 = projectionMatrix * viewMatrix * vec4(tail, 1.0);
        if (c0.w < 0.2 || c1.w < 0.2) return;
        vec2 dir = (c1.xy / c1.w - c0.xy / c0.w) * uRes;
        dir = length(dir) > 1e-4 ? normalize(dir) : vec2(0.0, 1.0);
        vec2 off = vec2(-dir.y, dir.x) * uWidth / uRes;
        vec4 p = corner.y < 0.5 ? c0 : c1;
        p.xy += off * corner.x * p.w;
        gl_Position = p;
        float dist = length(head - uCam);
        vA = smoothstep(0.5, 1.4, dist) * (1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, dist));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA; varying float vEnd;
      void main() {
        if (vA <= 0.0) discard;
        gl_FragColor = vec4(uColor, uOpacity * vA * (1.0 - vEnd * 0.75));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(instancedQuads(count, 9101, [-1, 0, 1, 0, -1, 1, 1, 1]), mat);
  m.name = "sky:rain"; m.frustumCulled = false; m.renderOrder = 10;
  return m;
}

function createSnow(shelter, count) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,   // screen-built quads: either winding
    uniforms: { ...precipUniforms(shelter), uSize: { value: 0.028 } },
    vertexShader: /* glsl */ `
      attribute vec2 corner; attribute vec4 aSeed;
      uniform float uTime, uAmount, uSize; uniform vec3 uCam, uBox, uVel; uniform vec2 uRes;
      varying float vA; varying vec2 vUv;
      ${SHELTER_GLSL}
      ${HMAP_GLSL}
      void main() {
        vA = 0.0; vUv = corner;
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        if (aSeed.w > uAmount) return;
        vec3 v = uVel * (0.75 + 0.5 * fract(aSeed.y * 13.7));
        float ph = aSeed.w * 40.0 + aSeed.x * 17.0;
        vec3 p0 = aSeed.xyz * uBox + v * uTime;
        p0.x += sin(uTime * 1.3 + ph) * 0.35; p0.z += cos(uTime * 1.05 + ph * 1.7) * 0.35;
        vec3 c = uCam + vec3(0.0, 2.0, 0.0);
        vec3 p = c + mod(p0 - c + uBox * 0.5, uBox) - uBox * 0.5;
        if (sheltered(p) || p.y < groundAt(p) - 0.02) return;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        if (-mv.z < 0.25) return;
        float size = uSize * (0.6 + 0.8 * fract(aSeed.z * 9.1));
        float px = size * uRes.y * projectionMatrix[1][1] * 0.5 / -mv.z;   // half size in pixels
        float a = 1.0;
        if (px < 1.3) { a = px / 1.3; size *= 1.3 / px; }   // never below ~2.6 px: no shimmer far away
        if (px > 5.0) size *= 5.0 / px;   // a flake right at the lens never fills the frame
        mv.xy += corner * size;
        gl_Position = projectionMatrix * mv;
        float dist = length(p - uCam);
        vA = a * smoothstep(1.0, 2.2, dist) * (1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, dist));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA; varying vec2 vUv;
      void main() {
        float a = vA * (1.0 - smoothstep(0.45, 1.0, length(vUv)));
        if (a <= 0.003) discard;
        gl_FragColor = vec4(uColor, uOpacity * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(instancedQuads(count, 7303, [-1, -1, 1, -1, -1, 1, 1, 1]), mat);
  m.name = "sky:snow"; m.frustumCulled = false; m.renderOrder = 10;
  return m;
}

function createSplashes(shelter, count) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,   // screen-built quads: either winding
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { ...precipUniforms(shelter), uFloor: { value: 0 }, uRadius: { value: 11 } },
    vertexShader: /* glsl */ `
      attribute vec2 corner; attribute vec4 aSeed;
      uniform float uTime, uAmount, uFloor, uRadius; uniform vec3 uCam;
      varying float vA; varying vec2 vUv; varying float vK;
      ${SHELTER_GLSL}
      ${HMAP_GLSL}
      float h1(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
      void main() {
        vA = 0.0; vUv = corner; vK = 0.0;
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        if (aSeed.w > uAmount) return;
        float per = 0.35 + aSeed.x * 0.4;
        float tt = uTime / per + aSeed.y * 7.0;
        float n = floor(tt); vK = fract(tt);
        float id = n * 13.1 + aSeed.z * 1000.0;
        float r = uRadius * sqrt(h1(id)), a = h1(id + 1.7) * 6.2831853;
        vec3 p = vec3(floor(uCam.x) + cos(a) * r, uFloor, floor(uCam.z) + sin(a) * r);
        if (sheltered(p)) return;
        if (uHUse > 0.5) {   // on the surface that is there; never on a slope, a car side or a wall top edge
          float y = groundAt(p);
          if (y < -1e3) return;
          float gx = groundAt(p + vec3(0.25, 0.0, 0.0)) - groundAt(p - vec3(0.25, 0.0, 0.0));
          float gz = groundAt(p + vec3(0.0, 0.0, 0.25)) - groundAt(p - vec3(0.0, 0.0, 0.25));
          if (abs(gx) > 0.08 || abs(gz) > 0.08) return;
          p.y = y;
        }
        p.y += 0.014;
        float s = 0.03 + 0.1 * vK;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(corner.x * s, 0.0, corner.y * s), 1.0);
        vA = 1.0 - smoothstep(uRadius * 0.6, uRadius, r);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA; varying vec2 vUv; varying float vK;
      void main() {
        float d = length(vUv);
        float ring = smoothstep(0.62, 0.86, d) * (1.0 - smoothstep(0.86, 1.0, d));
        float a = vA * ring * (1.0 - vK);
        if (a <= 0.003) discard;
        gl_FragColor = vec4(uColor, uOpacity * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(instancedQuads(count, 5501, [-1, -1, 1, -1, -1, 1, 1, 1]), mat);
  m.name = "sky:splash"; m.frustumCulled = false; m.renderOrder = 9;
  return m;
}

// ---------- the ground: wet + puddles, snow cover, windows / lamps lit at night ----------
const GROUND_PATCHABLE = new Set(["MeshToonMaterial", "MeshLambertMaterial", "MeshStandardMaterial", "MeshPhongMaterial", "MeshPhysicalMaterial"]);

const GLOW_COL = { lamp_glow: "#fff2c4", facade: "#ffd79a", far: "#ffd38f" };

// figure: wet = a little darker with a cool sheen on the tops; snow = flakes settled on head, shoulders, tops of arms
const FIGURE_FRAG = (street) => /* glsl */ `
        {
          float up = clamp(vSbpWN.y, 0.0, 1.0);
          float wet = uSbpFigWet * (1.0 - uSbpFigSnow);
          diffuseColor.rgb *= 1.0 - wet * 0.24;
          diffuseColor.rgb += uSbpSky * wet * 0.14 * pow(up, 3.0);
          ${street ? `// Diffuse sky fill and a cool wet edge keep the cast legible against bright shop windows.
          vec3 eye = normalize(cameraPosition - vSbpWPos);
          float edge = 1.0 - clamp(abs(dot(normalize(vSbpWN), eye)), 0.0, 1.0);
          float overcast = wet * (1.0 - smoothstep(0.08, 0.32, uSbpSky.b));
          totalEmissiveRadiance += overcast * (diffuseColor.rgb * vec3(0.13,0.15,0.18) + vec3(0.035,0.052,0.072) * edge * edge);` : ""}
          float n = sbpNoise(vSbpWPos.xz * 14.0 + vSbpWPos.y * 6.0);
          float s = uSbpFigSnow * smoothstep(0.3, 0.75, up) * smoothstep(0.25, 0.45, n + up * 0.3);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSbpSnowCol, clamp(s, 0.0, 1.0));
        }`;

// the ground: darker when wet, sky-tinted puddles on flat ground, snow on upward faces (patchy below cover 1)
const GROUND_FRAG = (sheen) => /* glsl */ `
        {
          float up = clamp(vSbpWN.y, 0.0, 1.0);
          float n = sbpNoise(vSbpWPos.xz * 0.33) * 0.62 + sbpNoise(vSbpWPos.xz * 1.9 + 7.0) * 0.38;
          float wet = uSbpWet * (1.0 - uSbpSnow);
          diffuseColor.rgb *= 1.0 - wet * (0.14 + 0.22 * up);
          float puddle = wet * smoothstep(0.93, 0.99, up) * smoothstep(0.6, 0.7, n);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSbpSky, puddle * 0.5);
          ${sheen ? `// One-pass sky reflection. Use the same water mask as the diffuse wet surface.
          float grazing = 1.0 - clamp(abs(normalize(cameraPosition - vSbpWPos).y), 0.0, 1.0);
          totalEmissiveRadiance += uSbpSky * puddle * grazing * grazing * 0.42;` : ""}
          float th = 1.12 - uSbpSnow;
          float s = smoothstep(0.3, 0.55, up) * smoothstep(th, th + 0.08, up * 0.5 + n * 0.62);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSbpSnowCol, clamp(s, 0.0, 1.0));
        }`;

// opt-in puddle reflection (spec.puddleReflect): mirrored lamps/windows smeared vertically by surface roughness + seekable rain ripples
const PUDDLE_REFL_FRAG = /* glsl */ `
        if (uSbpPReflOn > 0.5) {
          float up = clamp(vSbpWN.y, 0.0, 1.0);
          float wet = uSbpWet * (1.0 - uSbpSnow);
          float n = sbpNoise(vSbpWPos.xz * 0.33) * 0.62 + sbpNoise(vSbpWPos.xz * 1.9 + 7.0) * 0.38;
          float puddle = wet * smoothstep(0.93, 0.99, up) * smoothstep(0.56, 0.72, n);
          if (puddle > 0.01) {
            vec4 rc = uSbpPReflMat * vec4(vSbpWPos - vec3(0.0, 2.0 * (vSbpWPos.y - uSbpPReflY), 0.0), 1.0);
            vec2 ruv = rc.xy / max(0.0001, rc.w);
            vec3 toCam = cameraPosition - vSbpWPos;
            float rD = length(toCam);
            float rNear = 1.0 - smoothstep(40.0, 260.0, rD);
            float agg = sbpNoise(vSbpWPos.xz * 14.0) - 0.5;
            vec2 rip = vec2(0.0);
            if (uSbpRain > 0.01) {
              vec2 cell = floor(vSbpWPos.xz * 1.6);
              vec2 lc = fract(vSbpWPos.xz * 1.6) - 0.5;
              float ph = fract(uSbpTime * 1.35 + sbpHash(cell) * 7.13);
              float d = length(lc);
              float ring = sin((d - ph * 0.45) * 42.0) * exp(-abs(d - ph * 0.45) * 18.0) * (1.0 - ph);
              rip = (lc / max(0.001, d)) * ring * 0.0045 * clamp(uSbpRain, 0.0, 1.5);
            }
            ruv += (vec2(agg * 0.0025, agg * 0.004) + rip) * rNear;
            float rough = mix(2.8, 0.9, puddle) * uSbpStreak;
            vec3 rs = vec3(0.0); float rw = 0.0;
            for (int k = -3; k <= 3; k++) {
              float w = 1.0 - abs(float(k)) / 4.0;
              rs += texture2D(uSbpPRefl, clamp(ruv + vec2(0.0, float(k) * uSbpPReflPx.y * rough * 2.0), uSbpPReflPx, 1.0 - uSbpPReflPx)).rgb * w;
              rw += w;
            }
            rs /= rw;
            float fres = pow(1.0 - clamp(abs(dot(normalize(vSbpWN), toCam / max(0.001, rD))), 0.0, 1.0), 2.5);
            float rk = puddle * (0.28 + 0.52 * fres) * uSbpPReflAmt;
            outgoingLight = mix(outgoingLight, rs, clamp(rk, 0.0, 0.85));
          }
        }`;

function glowGlsl(glow) {
  if (glow === "lamp_glow") return "float lit = 1.0;";
  if (glow === "far") return "float lit = farLit;";   // the far city (city-far.js): its facade shader picks the lit windows
  if (glow === "facade") return `   // simplified walls: use height above the building's foot even on sloping ground
          vec3 nH = normalize(vec3(vSbpWN.x, 0.0, vSbpWN.z) + vec3(1e-5));
          float vert = 1.0 - smoothstep(0.15, 0.35, abs(vSbpWN.y));
          vec2 c = vec2(dot(vSbpWPos.xz, vec2(-nH.z, nH.x)) / 3.0, vFacadeHeight / 3.25);
          vec2 f = fract(c), id = floor(c);
          float win = step(0.22, f.x) * step(f.x, 0.78) * step(0.32, f.y) * step(f.y, 0.78);
          vec2 seed = floor(nH.xz * 3.0 + 3.0) * 17.0;
          float on = step(0.6, sbpHash(id + seed));
          // Keep patches of lit rooms as individual windows shrink below a pixel.
          vec2 footprint = fwidth(c);
          float fade = smoothstep(0.3, 0.85, max(footprint.x, footprint.y));
          float patchLit = step(0.55, sbpHash(floor(c / vec2(3.0, 2.0)) + seed));
          float lit = mix(win * on, 0.11 * patchLit, fade) * vert * step(0.0, id.y);`;
  return `
          vec3 cell = floor(vSbpWPos / vec3(2.6, 3.1, 2.6) + 0.001);
          float lit = step(${glow === "glass_shop" ? "0.3" : "0.5"}, sbpHash(cell.xz + cell.y * 7.31));`;
}

function patchMaterial(mat, U, glow, figure = false, streetsOnly = false) {
  // Interior layers receive local ingress at unglazed openings, never the street's blanket wetness.
  if (!mat || mat.userData.indoorLayers || mat.userData.sbpSky || !GROUND_PATCHABLE.has(mat.type)) return;
  mat.userData.sbpSky = true;
  const usePuddleRefl = !figure && !!U.uSbpPRefl && (!streetsOnly || !!mat.userData.streetReflect);
  const glowU = glow ? { uSbpGlow: { value: 0 }, uSbpGlowCol: { value: new THREE.Color(GLOW_COL[glow] || "#ffcf8a") } } : null;
  if (glowU) mat.userData.sbpGlow = { kind: glow, u: glowU };
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, U, glowU || {});
    if (glow === "facade") {
      sh.vertexShader = "attribute float facadeHeight; varying float vFacadeHeight;\n" +
        sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFacadeHeight = facadeHeight;");
      sh.fragmentShader = "varying float vFacadeHeight;\n" + sh.fragmentShader;
    }
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSbpWPos; varying vec3 vSbpWN;")
      .replace("#include <project_vertex>", `{
        vec4 sbpP = vec4(transformed, 1.0); vec3 sbpN = objectNormal;
        #ifdef USE_INSTANCING
          sbpP = instanceMatrix * sbpP; sbpN = mat3(instanceMatrix) * sbpN;
        #endif
        vSbpWPos = (modelMatrix * sbpP).xyz; vSbpWN = normalize(mat3(modelMatrix) * sbpN);
      }
      #include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vSbpWPos; varying vec3 vSbpWN;
        uniform float uSbpWet, uSbpSnow, uSbpFigWet, uSbpFigSnow; uniform vec3 uSbpSnowCol, uSbpSky;
        ${usePuddleRefl ? "uniform sampler2D uSbpPRefl; uniform mat4 uSbpPReflMat; uniform float uSbpPReflOn, uSbpPReflY, uSbpPReflAmt, uSbpTime, uSbpRain, uSbpStreak; uniform vec2 uSbpPReflPx;" : ""}
        ${glowU ? "uniform float uSbpGlow; uniform vec3 uSbpGlowCol;" : ""}
        ${NOISE_GLSL}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
${figure ? FIGURE_FRAG(streetsOnly) : GROUND_FRAG(mat.userData.streetReflect && !usePuddleRefl)}`);
    if (usePuddleRefl) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `${PUDDLE_REFL_FRAG}
        #include <opaque_fragment>`);
    }
    if (mat.userData.cityAir) sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", aerialHaze + "\n#include <opaque_fragment>");
    if (glowU) sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          ${glowGlsl(glow)}
          ${mat.userData.cityAir && glow !== "lamp_glow" ? `vec2 suite = floor(vSbpWPos.xz / 8.0) + floor(vSbpWPos.y / 3.4) * 1.63;
          vec3 roomLight = mix(uSbpGlowCol, vec3(0.44,0.72,1.0), smoothstep(0.54,0.94,sbpHash(suite)));
          totalEmissiveRadiance += roomLight * uSbpGlow * lit * (0.48 + 0.52 * sbpHash(suite + 8.0));` :
          "totalEmissiveRadiance += uSbpGlowCol * uSbpGlow * lit;"}
        }`);
  };
  mat.customProgramCacheKey = () => `sbpSky:${mat.userData.cityAir ? "air" : ""}:${figure ? (streetsOnly ? "streetFig" : "fig") : ""}:${usePuddleRefl ? "pr" : mat.userData.streetReflect ? "sheen" : ""}:${glow || ""}:${prevKey ? prevKey() : ""}`;
  mat.needsUpdate = true;
}

/**
 * createSky({ scene, camera, renderer, spec, excludeFromOutline, city, figureRoots, duration }) → { update(t, camera) }
 * Builds the sun / moon light, the sky light, the dome, precipitation and splashes; takes over scene.fog and
 * scene.background (the fog the scene had becomes the clear-weather fog).
 */
export function createSky({ scene, camera, renderer, spec, excludeFromOutline, city = null, figureRoots = [], duration = 60 }) {
  const indoor = !!spec.indoor;
  const aerial = city?.aerial && !indoor;
  const at = makeTimeline(spec);
  const intensity = spec.intensity ?? 1;
  const sunSpec = spec.sun || {};
  const useLights = spec.lights !== false;
  const shelter = spec.shelter || [];
  const pre = spec.precip || {};
  const R = pre.radius ?? 16;

  // lights: one key light (the sun by day, the moon by night: both are ~0 at the hand-over) + the sky light
  let key = null, hemi = null;
  const bounds = sunSpec.bounds ?? 30, follow = sunSpec.follow ?? !!city;
  const center = new THREE.Vector3(...(sunSpec.center || [0, 0, 0]));
  if (useLights) {
    hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    key = new THREE.DirectionalLight(0xffffff, 1);
    if (sunSpec.shadow !== false) {
      key.castShadow = true;
      const sz = sunSpec.size ?? 2048;
      key.shadow.mapSize.set(sz, sz);
      key.shadow.camera.near = 1; key.shadow.camera.far = sunSpec.far ?? 400;
      Object.assign(key.shadow.camera, { left: -bounds, right: bounds, top: bounds, bottom: -bounds });
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.bias = sunSpec.bias ?? -0.0004;
      key.shadow.normalBias = sunSpec.normalBias ?? 0.02;
    }
    scene.add(hemi, key, key.target);
  }

  // fog: the scene's own fog is the clear-weather fog; weather shortens the sight
  const baseFog = scene.fog && scene.fog.isFog ? { near: scene.fog.near, far: scene.fog.far } : scene.fog && scene.fog.isFogExp2 ? { near: 0, far: 2.3 / scene.fog.density } : null;
  scene.fog = new THREE.Fog(0xffffff, baseFog?.near ?? 1e5, baseFog?.far ?? 2e5);

  const clouds = cloudUniforms(), terrainU = city?.terrainShade?.uniforms;
  const cloudFrame = new THREE.Matrix4(), localSun = new THREE.Vector3();
  if (terrainU?.uCloudOrigin) clouds.uCloudOrigin.value.copy(terrainU.uCloudOrigin.value);
  const dome = !indoor && spec.dome !== false ? createDome(clouds) : null;
  if (dome) { scene.add(dome); excludeFromOutline.push(dome); }
  // precipitation is built only when some key asks for it
  const keysAll = [spec, ...(spec.keys || [])];
  const anyRain = !indoor && keysAll.some((k) => (k.rain ?? SKY_WEATHERS[k.weather]?.rain ?? 0) > 0);
  const anySnow = !indoor && keysAll.some((k) => (k.snow ?? SKY_WEATHERS[k.weather]?.snow ?? 0) > 0);
  const MAX_RAIN = 9000, MAX_SNOW = 7000, MAX_SPLASH = 700;
  const rain = anyRain ? createRain(shelter, MAX_RAIN) : null;
  const snow = anySnow ? createSnow(shelter, MAX_SNOW) : null;
  const splash = anyRain && pre.splash !== false ? createSplashes(shelter, MAX_SPLASH) : null;
  for (const m of [rain, snow, splash]) if (m) { scene.add(m); excludeFromOutline.push(m); }
  for (const m of [rain, snow]) if (m) m.material.uniforms.uBox.value.set(R * 2, 14, R * 2);
  if (splash) splash.material.uniforms.uFloor.value = pre.floor ?? 0;

  // the ground: every lit material of the set (figures keep theirs), the city's materials as tiles appear
  const useGround = !indoor && spec.ground !== false;
  const prCfg = useGround && spec.puddleReflect ? (typeof spec.puddleReflect === "object" ? spec.puddleReflect : {}) : null;
  const puddleRefl = prCfg ? createWaterReflect({
    levelAt: (pos) => {
      if (prCfg.level != null || !city?.streetFinish) return prCfg.level ?? 0;
      const p = city.group.worldToLocal(pos.clone());
      const level = city.heightAt(p.x, p.z);
      if (!Number.isFinite(level) || p.y - level > 45) return null;
      p.y = level;
      return city.group.localToWorld(p).y;
    },
    scale: prCfg.scale ?? 1 / 3,
    amount: prCfg.amount ?? 0.85,
    // Distant massing is behind rain fog. Keep it out of the street mirror.
    skip: (o) => !!((city?.streetFinish && (o.name === "city:far" || o.name === "lod2" || o.name?.startsWith("ground:horizon"))) || o.userData?.sbpFloor || (o.name && /^(ground:(streets|kerb|marks|landTrees|landRocks)|street:furniture|water:|sky:(rain|snow|splash))/.test(o.name))),
  }) : null;
  const G = {
    uSbpWet: { value: 0 }, uSbpSnow: { value: 0 }, uSbpFigWet: { value: 0 }, uSbpFigSnow: { value: 0 },
    uSbpSnowCol: { value: new THREE.Color("#eef3f8") }, uSbpSky: { value: new THREE.Color() },
    ...(puddleRefl ? {
      uSbpPRefl: puddleRefl.uniforms.uRefl, uSbpPReflMat: puddleRefl.uniforms.uReflMat,
      uSbpPReflOn: puddleRefl.uniforms.uReflOn, uSbpPReflPx: puddleRefl.uniforms.uReflPx,
      uSbpPReflY: puddleRefl.uniforms.uReflY, uSbpPReflAmt: puddleRefl.uniforms.uReflAmt,
      uSbpTime: { value: 0 }, uSbpRain: { value: 0 }, uSbpStreak: { value: prCfg.streak ?? 1.0 },
    } : {}),
  };
  const glowMats = [];
  const patchCity = () => {
    if (!city) return;
    for (const [k, m] of city.materials) {
      if (m.userData.sbpSky) continue;
      const g = city.glow?.get(String(k).replace(/:vc$/, "")) || (String(k).includes("~mass") ? "facade" : null);
      if (aerial) m.userData.cityAir = true;
      if (useGround || g) patchMaterial(m, G, g, false, city.streetFinish);
      if (m.userData.sbpGlow) glowMats.push(m);
    }
  };
  patchCity();   // first: the city's own materials carry their glow kind (windows, lamps, stand-in facades)
  if (useGround) {
    const skip = new Set(figureRoots);
    const walk = (o) => {
      if (skip.has(o) || o === dome || o === rain || o === snow || o === splash) return;
      if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) patchMaterial(m, G, null, false, city?.streetFinish);
      for (const c of o.children) walk(c);
    };
    walk(scene);
    // the cast (and what they hold): wet in the rain, snow settling on them while it snows
    const walkFig = (o) => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) patchMaterial(m, G, null, true, city?.streetFinish); for (const c of o.children) walkFig(c); };
    for (const r of figureRoots) walkFig(r);
  }
  patchCity();

  // the height map (rain / snow / splashes): built only when something falls
  let hmap = null;
  if (rain || snow) {
    const N = 256, S = 2 * (R + 3);
    const rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true });
    rt.depthTexture = new THREE.DepthTexture(N, N, THREE.FloatType);
    const oc = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 0.1, 400);
    oc.up.set(0, 0, -1);
    hmap = { rt, oc, S, N, mat: new THREE.MeshBasicMaterial({ colorWrite: false }), m: new THREE.Matrix4() };
    for (const m of [rain, snow, splash]) if (m) { const U = m.material.uniforms; U.uHMap.value = rt.depthTexture; U.uHNear.value = oc.near; U.uHFar.value = oc.far; }
  }
  const hidden = [dome, rain, snow, splash].filter(Boolean);
  function renderHeightMap(cam) {
    if (!hmap || !renderer?.render || !cam) return false;
    const { rt, oc, S, N } = hmap, step = S / N;
    const cx = Math.round(cam.position.x / step) * step, cz = Math.round(cam.position.z / step) * step, top = cam.position.y + 150;
    oc.position.set(cx, top, cz); oc.lookAt(cx, top - 1, cz); oc.updateMatrixWorld(); oc.updateProjectionMatrix();
    const vis = [...hidden, ...figureRoots].map((o) => o.visible);
    for (const o of [...hidden, ...figureRoots]) o.visible = false;
    const prev = { o: scene.overrideMaterial, bg: scene.background, rt: renderer.getRenderTarget(), auto: renderer.shadowMap.autoUpdate };
    scene.overrideMaterial = hmap.mat; scene.background = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, oc);
    renderer.setRenderTarget(prev.rt); scene.overrideMaterial = prev.o; scene.background = prev.bg; renderer.shadowMap.autoUpdate = prev.auto;
    [...hidden, ...figureRoots].forEach((o, i) => { o.visible = vis[i]; });
    hmap.m.multiplyMatrices(oc.projectionMatrix, oc.matrixWorldInverse);
    for (const m of [rain, snow, splash]) if (m) { const U = m.material.uniforms; U.uHMat.value.copy(hmap.m); U.uHTop.value = top; U.uHUse.value = 1; }
    return true;
  }

  // lightning: the flash at time t (a bright spike, a second smaller one) — the same list the thunder is placed on
  const flashes = skyFlashTimes(spec, duration);
  const pulse = (dt) => (dt < 0 || dt > 0.9 ? 0 : Math.exp(-dt * 16) + (dt > 0.17 ? 0.75 * Math.exp(-(dt - 0.17) * 11) : 0));
  const flashAt = (t) => Math.min(1.4, flashes.reduce((sum, f) => sum + f.k * pulse(t - f.t), 0));

  const L = { sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), zen: new THREE.Color(), hor: new THREE.Color(), sunI: 0, hI: 0 };
  const sunV = new THREE.Vector3(), moonV = new THREE.Vector3(), fogC = new THREE.Color(), cloudLit = new THREE.Color(), cloudDark = new THREE.Color();
  const fwd = new THREE.Vector3(), size = new THREE.Vector2();
  const NIGHT_GREY = new THREE.Color("#3a4152"), DAY_GREY = new THREE.Color("#aeb6bd");

  function update(t, cam = camera) {
    const s = at(t);
    hourLight(s.hour, L);
    const { dir, elev } = sunDirection(s.hour, sunSpec.yaw ?? 0, sunV);
    const gradient = aerial ? aerialLight(elev, s.grey) : null;
    if (gradient) tintCitySky(L, gradient);
    const day = sstep(-6, 6, elev), night = 1 - sstep(-10, -2, elev);
    const sunK = sstep(-2, 3, elev), moonK = 1 - sstep(-10, -5, elev);
    moonV.set(-dir.x * 0.55, 0.78, -dir.z * 0.55 + 0.25).normalize();
    const flash = flashAt(t);
    const dim = clamp01(s.dim);

    // clouds and overcast light: grey by day, dark blue-grey by night, warmed by a low sun
    cloudLit.copy(NIGHT_GREY).lerp(DAY_GREY, day).lerp(L.hor, 0.25 * day);
    cloudLit.multiplyScalar(1 - 0.45 * clamp01((dim - 0.5) / 0.3));   // rain / storm clouds hang darker
    cloudDark.copy(cloudLit).multiplyScalar(0.62);
    fogC.copy(L.hor).lerp(cloudLit, clamp01(s.grey * (0.9 + 0.1 * dim) + (s.vis != null && s.vis < 120 ? 0.35 : 0)));
    fogC.multiplyScalar(1 - 0.3 * clamp01((dim - 0.6) / 0.2));   // a storm sky is darker than a rainy one
    if (flash > 0) fogC.lerp(_tmpC.set("#dfe6ff"), Math.min(0.5, flash * 0.35));

    if (key) {
      const useSun = elev > -5;
      const kDir = useSun ? dir : moonV;
      const I = useSun ? L.sunI * sunK * (1 - dim * 0.92) : MOON.I * moonK * (1 - dim * 0.85);
      if (useSun) key.color.copy(L.sun); else key.color.set(MOON.color);
      key.intensity = I;
      if (follow && cam) {
        cam.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
        const step = (2 * bounds) / (sunSpec.size ?? 2048) * 8;
        center.set(Math.round((cam.position.x + fwd.x * bounds * 0.6) / step) * step, 0, Math.round((cam.position.z + fwd.z * bounds * 0.6) / step) * step);
      }
      key.target.position.copy(center);
      key.position.copy(center).addScaledVector(kDir, 150);
      key.target.updateMatrixWorld();
      // overcast skies wash the sky light grey and lift it a little (diffuse light)
      hemi.color.copy(L.hs).lerp(cloudLit, s.grey * 0.6);
      hemi.groundColor.copy(L.hg).lerp(_tmpC.copy(cloudDark).multiplyScalar(0.7), s.grey * 0.35);
      hemi.intensity = L.hI * (1 + s.grey * 0.12) + flash * 2.2;
    }

    // fog: the clear-weather fog, shortened by the weather's sight
    const bf = baseFog || { near: 1e5, far: 2e5 };
    const vis = s.vis;
    scene.fog.color.copy(fogC);
    if (vis != null) { scene.fog.far = Math.min(bf.far, vis); scene.fog.near = Math.min(bf.near, vis * (vis < 80 ? 0.02 : 0.08)); }
    else { scene.fog.far = bf.far; scene.fog.near = bf.near; }
    if (scene.background?.isColor) scene.background.copy(fogC); else scene.background = fogC.clone();

    if (dome && cam) {
      const U = dome.material.uniforms;
      if (city?.terrain && city.group) {
        city.group.updateWorldMatrix(true, false);
        cloudFrame.copy(city.group.matrixWorld).invert();
        U.uCloudEye.value.copy(cam.position).applyMatrix4(cloudFrame);
        U.uCloudFrame.value.setFromMatrix4(cloudFrame);
        localSun.copy(dir).transformDirection(cloudFrame);
        const mist = (1 - sstep(2, 28, elev)) * day * 0.47 + 0.08 * day;
        setClouds(clouds, t, s, localSun, day, mist);
        if (terrainU?.uCloudState) setClouds(terrainU, t, s, localSun, day, mist);
      }
      U.uVeil.value.set(fogC.r, fogC.g, fogC.b, city?.terrain ? 1 - sstep(55, 520, scene.fog.far) : 0);
      U.uZen.value.copy(L.zen); U.uHor.value.copy(L.hor); U.uGround.value.copy(L.hor).multiplyScalar(0.55);
      U.uCloudLit.value.copy(cloudLit); U.uCloudDark.value.copy(cloudDark);
      U.uSunDir.value.copy(dir); U.uSunCol.value.copy(L.sun); U.uSunVis.value = sstep(-4, 1, elev);
      U.uMoonDir.value.copy(moonV); U.uNight.value = night;
      U.uCloud.value = s.cloud; U.uGrey.value = s.grey; U.uFlash.value = flash; U.uTime.value = t;
      U.uWind.value.set(s.wind[0], s.wind[1]);
      dome.position.copy(cam.position);
      dome.scale.setScalar(cam.far * 0.9);
    }

    // precipitation: colour from the light, amount from the weather
    renderer?.getDrawingBufferSize?.(size);
    if ((rain && s.rain > 0.001) || (snow && s.snow > 0.001)) renderHeightMap(cam);
    const lightLvl = 0.35 + 0.65 * day;
    for (const [m, amt, kind] of [[rain, s.rain, "rain"], [snow, s.snow, "snow"], [splash, s.rain, "splash"]]) {
      if (!m) continue;
      const U = m.material.uniforms;
      const a = clamp01((amt * intensity) / 2.5);
      m.visible = a > 0.001;
      U.uAmount.value = a; U.uTime.value = t; if (cam) U.uCam.value.copy(cam.position);
      if (size.x) U.uRes.value.copy(size);
      if (kind === "rain") {
        U.uVel.value.set(s.wind[0], -(8.5 + amt * 0.6), s.wind[1]);
        U.uColor.value.copy(fogC).lerp(_tmpC.set("#ffffff"), 0.45).multiplyScalar(lightLvl * 1.05);
        U.uOpacity.value = 0.42 + 0.12 * Math.min(1, amt);
        U.uWidth.value = Math.max(1.1, (size.y || 1080) / 720);
      } else if (kind === "snow") {
        U.uVel.value.set(s.wind[0] * 0.8, -(0.9 + amt * 0.15), s.wind[1] * 0.8);
        U.uColor.value.set("#ffffff").multiplyScalar(0.55 + 0.45 * lightLvl);
        U.uOpacity.value = 0.92;
      } else {
        U.uColor.value.copy(fogC).lerp(_tmpC.set("#ffffff"), 0.6).multiplyScalar(lightLvl);
        U.uOpacity.value = 0.55;
      }
    }

    // ground + city lights
    patchCity();
    G.uSbpWet.value = clamp01(s.wet);
    G.uSbpSnow.value = clamp01(s.cover);
    G.uSbpFigWet.value = clamp01(s.wet) * (spec.castWet ?? 1);
    G.uSbpFigSnow.value = clamp01(s.snow * 0.85) * (spec.castSnow ?? 1);
    G.uSbpSky.value.copy(fogC).lerp(L.zen, 0.35).multiplyScalar(0.85);
    G.uSbpSnowCol.value.set("#eef3f8");
    const glowK = clamp01(night * 1.0 + (1 - day) * 0.4 + dim * 0.25 * (1 - day * 0.5));
    const nightStrength = Math.max(sstep(0.25, 0.85, glowK), gradient?.windows ?? 0);
    for (const m of glowMats) {
      const g = m.userData.sbpGlow;
      g.u.uSbpGlow.value = (g.kind === "lamp_glow" ? 1.6 : g.kind === "glass_shop" ? 0.85 : g.kind === "facade" ? 0.75 : g.kind === "far" ? 0.7 : 0.6) * nightStrength;
    }
    city?.setNight?.(nightStrength, s);
    if (puddleRefl) {
      G.uSbpTime.value = t;
      G.uSbpRain.value = s.rain;
      const wantRefl = s.wet > 0.02 && s.cover < 0.8 && (!prCfg.nightOnly || night > 0.15);
      puddleRefl.enabled = wantRefl;
      if (wantRefl && renderer && cam) { cam.updateWorldMatrix(true, false); puddleRefl.update(renderer, scene, cam); }
    }
  }

  return { update, stateAt: at, flashes };
}
