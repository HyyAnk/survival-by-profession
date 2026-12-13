// Terrain shade (W6, 2026-12-10, after crossps/world-turtle-3js `tools/terrain.py` sun_shadow / ambient — ideas only, MIT):
// the land's own shadows and hollows for ANY hour, baked once per city.
//
//   - a HORIZON MAP: for every point of two grids (near: the city + the 3 km ring, 30 m; far: out to the horizon, 300 m)
//     the elevation angle of the land's skyline in 16 directions (curvature of the earth included). Stored as bytes in
//     4 + 4 RGBA textures (4 directions each), plus the far land's fine normals (100 m, RG bytes): the far ring's 150 m
//     mesh has no ridges of its own, so its light and its rock follow those.
//   - baked ONCE per layout by `node pipeline/atlas/terrain-shade-build.mjs <layout>|--all` (~5-9 s, 1.8 MB in
//     channel/atlas/build/terrain/shade/); without the file the horizon is worked out at load (~2 s, no fine normals).
//   - shader: the key light (sun or moon) is cut where its elevation is under the skyline in its azimuth (soft edge), so
//     a mountain throws its shadow across the valley / the city at a low sun — far past the shadow map (a few hundred m).
//     The same angles give the sky's share (ambient occlusion): valleys and gullies darker, ridges open.
//   - rock (opt-in per material, the ground's vertex-coloured land): faces steeper than ~33° turn to banded rock
//     (ledges by height, broken by noise), so snow and grass lie on the flats and the cliffs read as stone. Never inside
//     the layout box (embankments in town stay paving).
//
//   const S = createTerrainShade({ height: (x, z) => y, ...shadeBoxes(layout), city: [W, D], baked: unpackShade(meta, bytes) });
//   (city-ground.js does this for `createCity({ terrainShade: true | { meta, bytes } })`; city.js patches every city material)
//   S.patch(material, { rock: true })   // any lit three.js material (Toon / Lambert / Phong / Standard); chains onBeforeCompile
//   S.track(mesh)                       // a mesh in the layout frame: keeps the world → layout matrix current
//   S.uniforms.uTsOn.value = 0          // switch off at run time (before / after); S.stats = { ms, texels }
//
// Coordinates: layout metres (x east, z = atlas y, y up), the frame of city-ground.js. The world may move the city
// (the director lifts it so the stage is at y = 0): `track` reads that from a ground mesh's matrixWorld.
import { GROUND_DETAIL } from "./land-regions.js";
import { CLOUD_FIELD, CLOUD_LIGHT, VALLEY_MIST, cloudUniforms } from "./land-atmosphere.js";
import * as THREE from "../vendor/three.module.js";
import { erosionGrid } from "../../atlas/ground/terrain.mjs";

export const TS_DIRS = 16;
const CURV = 1 / (2 * 6371000);   // the earth falls away d² / 2R

/** The horizon angles (radians, 16 per point, direction k = angle k·2π/16 from +x toward +z) on the two grids. Pure. */
export function bakeHorizon({ height, near, far, reach = 26000, lift = 2.0 }) {
  const t0 = Date.now();
  const mk = ({ box, step }) => {
    const nx = Math.round((box[2] - box[0]) / step) + 1, nz = Math.round((box[3] - box[1]) / step) + 1;
    const h = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = height(box[0] + i * step, box[1] + j * step);
    return { x0: box[0], z0: box[1], step, nx, nz, h };
  };
  const F = mk(far), N = near ? mk(near) : null;
  const samp = (g, x, z) => {
    const fx = (x - g.x0) / g.step, fz = (z - g.z0) / g.step;
    if (fx < 0 || fz < 0 || fx > g.nx - 1 || fz > g.nz - 1) return NaN;
    const i = Math.min(g.nx - 2, Math.floor(fx)), j = Math.min(g.nz - 2, Math.floor(fz)), u = fx - i, v = fz - j, k = j * g.nx + i;
    return (g.h[k] * (1 - u) + g.h[k + 1] * u) * (1 - v) + (g.h[k + g.nx] * (1 - u) + g.h[k + g.nx + 1] * u) * v;
  };
  const H = (x, z) => { if (N) { const y = samp(N, x, z); if (y === y) return y; } return samp(F, x, z); };
  const dirs = [];
  for (let k = 0; k < TS_DIRS; k++) { const a = (k / TS_DIRS) * Math.PI * 2; dirs.push([Math.cos(a), Math.sin(a)]); }
  const run = (g, fine) => {
    const out = new Float32Array(g.nx * g.nz * TS_DIRS);
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
      const x = g.x0 + i * g.step, z = g.z0 + j * g.step, y0 = Math.max(g.h[j * g.nx + i], 0) + lift, o = (j * g.nx + i) * TS_DIRS;
      for (let k = 0; k < TS_DIRS; k++) {
        const [dx, dz] = dirs[k];
        let best = -0.05, t = g.step * 0.75;
        while (t < reach) {
          const y = fine ? H(x + dx * t, z + dz * t) : samp(g, x + dx * t, z + dz * t);
          if (y !== y) break;
          const s = (Math.max(y, 0) - y0 - t * t * CURV) / t;
          if (s > best) best = s;
          t += Math.max(g.step * 0.6, t * 0.14);
        }
        out[o + k] = Math.atan(best);
      }
    }
    return out;
  };
  const res = { far: { ...F, ang: run(F, false) }, near: N ? { ...N, ang: run(N, true) } : null };
  res.ms = Date.now() - t0; res.texels = F.nx * F.nz + (N ? N.nx * N.nz : 0);
  return res;
}

/** The land's normal on a fine grid (the far ring's 300 m mesh is too coarse to show ridges / cliffs): RG = x, z. Pure. */
export function bakeNormals({ height, box, step }) {
  const nx = Math.round((box[2] - box[0]) / step) + 1, nz = Math.round((box[3] - box[1]) / step) + 1;
  const h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = Math.max(height(box[0] + i * step, box[1] + j * step), 0);
  const n = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const L = h[j * nx + Math.max(0, i - 1)], R = h[j * nx + Math.min(nx - 1, i + 1)], U = h[Math.max(0, j - 1) * nx + i], D = h[Math.min(nz - 1, j + 1) * nx + i];
    const gx = (R - L) / (2 * step), gz = (D - U) / (2 * step), l = Math.hypot(gx, 1, gz), p = (j * nx + i) * 4;
    n[p] = Math.round((-gx / l * 0.5 + 0.5) * 255); n[p + 1] = Math.round((-gz / l * 0.5 + 0.5) * 255); n[p + 2] = 255; n[p + 3] = 255;
  }
  return { x0: box[0], z0: box[1], step, nx, nz, n };
}

// ---------- the baked set: grids, angles as bytes (4 RGBA planes per grid), fine normals as RG bytes ----------
export const TS_ENC = [-0.1, 1.5];   // an angle byte v ↔ ENC0 + v / 255 · ENC1 radians (0.36° steps; the edge is 2° soft)
const LAT = 0.05;                    // km: the terrain's cached lattice (terrain.mjs STEP) — far / detail grids sit on it

/** The three grids a city needs (layout metres): near = city + horizon.near at 30 m, far = city + horizon.far at 300 m,
 *  detail normals over the far box at 100 m. Far / detail start on the terrain's 50 m lattice (one cached node per sample). */
export function shadeBoxes(layout, horizon = {}) {
  const [W, D] = layout.size_m, O = layout.frame?.origin_km || [0, 0], R1 = horizon.near ?? 3000, R2 = Math.max(horizon.far ?? 24000, 24000);
  const snap = (v, o) => Math.floor((o + v / 1000) / LAT + 1e-6) * LAT * 1000 - o * 1000;
  const fb = (R, step) => { const x0 = snap(-W / 2 - R, O[0]), z0 = snap(-D / 2 - R, O[1]); return { box: [x0, z0, x0 + Math.ceil((W + 2 * R + (-W / 2 - R - x0)) / step) * step, z0 + Math.ceil((D + 2 * R + (-D / 2 - R - z0)) / step) * step], step }; };
  return { near: { box: [-W / 2 - R1, -D / 2 - R1, W / 2 + R1, D / 2 + R1], step: 30 }, far: fb(R2, 300), detail: fb(R2, 100) };
}

/** Bake everything (pure, node or browser): { near, far, detail, ms }. `detail: null` skips the fine normals. */
export function bakeShade({ height, near, far, detail = null, reach = 26000 }) {
  const t0 = Date.now();
  const H = bakeHorizon({ height, near, far, reach });
  const enc = (g) => {
    if (!g) return null;
    const n = g.nx * g.nz, planes = [];
    for (let q = 0; q < TS_DIRS / 4; q++) {
      const d = new Uint8Array(n * 4);
      for (let p = 0; p < n; p++) for (let c = 0; c < 4; c++) d[p * 4 + c] = Math.max(0, Math.min(255, Math.round((g.ang[p * TS_DIRS + q * 4 + c] - TS_ENC[0]) / TS_ENC[1] * 255)));
      planes.push(d);
    }
    return { x0: g.x0, z0: g.z0, step: g.step, nx: g.nx, nz: g.nz, planes };
  };
  const N = detail ? bakeNormals({ height, ...detail }) : null;
  return { near: enc(H.near), far: enc(H.far), detail: N && { x0: N.x0, z0: N.z0, step: N.step, nx: N.nx, nz: N.nz, rg: rgOf(N.n) }, ms: Date.now() - t0 };
}
const rgOf = (rgba) => { const o = new Uint8Array(rgba.length / 2); for (let i = 0, j = 0; i < rgba.length; i += 4, j += 2) { o[j] = rgba[i]; o[j + 1] = rgba[i + 1]; } return o; };
const rgbaOf = (rg) => { const o = new Uint8Array(rg.length * 2); for (let i = 0, j = 0; j < rg.length; i += 4, j += 2) { o[i] = rg[j]; o[i + 1] = rg[j + 1]; o[i + 2] = 255; o[i + 3] = 255; } return o; };

/** What a baked file must match to be used: the terrain (version, seed, layers) and the layout's frame. */
export function shadeStamp(layout) {
  const t = layout.terrain || {}, s = JSON.stringify(t.layers || null) + JSON.stringify(t.urban || null);
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return { terrain: { version: t.version ?? null, seed: t.seed ?? null, layers: (h >>> 0).toString(16) }, size_m: layout.size_m, origin_km: layout.frame?.origin_km || [0, 0] };
}

/** A baked set → { meta, bytes } for a file (meta.parts = byte ranges); `stamp` = what it was baked for (checked on load). */
export function packShade(baked, stamp = {}) {
  const parts = {}, chunks = []; let off = 0;
  const add = (k, a) => { parts[k] = [off, a.length]; chunks.push(a); off += a.length; };
  const grid = (g) => g && { x0: g.x0, z0: g.z0, step: g.step, nx: g.nx, nz: g.nz };
  for (const k of ["near", "far"]) if (baked[k]) baked[k].planes.forEach((p, q) => add(`${k}${q}`, p));
  if (baked.detail) add("detail", baked.detail.rg);
  const E = baked.erosion;   // the land's erosion for this layout (terrain-erode.mjs), cropped: createTerrain reads it before anything is drawn
  if (E) add("erosion", new Uint8Array(E.data.buffer, E.data.byteOffset, E.data.byteLength));
  const LT = baked.trees;   // the countryside's trees (land-trees.js bakeLandTrees): positions (float32) + kind / size / turn / tone
  if (LT?.n) { add("trees_pos", new Uint8Array(LT.pos.buffer, LT.pos.byteOffset, LT.pos.byteLength)); add("trees_attr", LT.attr); }
  const LR = baked.rocks;   // crags / boulders (land-rocks.js bakeLandRocks)
  if (LR?.n) { add("rocks_pos", new Uint8Array(LR.pos.buffer, LR.pos.byteOffset, LR.pos.byteLength)); add("rocks_attr", LR.attr); }
  const bytes = new Uint8Array(off); let o = 0; for (const c of chunks) { bytes.set(c, o); o += c.length; }
  return { meta: { format: "sbp-terrain-shade v1", enc: TS_ENC, dirs: TS_DIRS, ...stamp, near: grid(baked.near), far: grid(baked.far), detail: grid(baked.detail), erosion: E ? { x0: E.x0, y0: E.y0, step: E.step, nx: E.nx, ny: E.ny, scale: E.scale, id: E.id } : null, trees: LT?.n ? { n: LT.n, v: LT.v } : null, rocks: LR?.n ? { n: LR.n, v: LR.v } : null, parts }, bytes };
}
export function unpackShade(meta, buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), get = (k) => { const [o, n] = meta.parts[k]; return u8.subarray(o, o + n); };
  const g = (k) => meta[k] && { ...meta[k], planes: [0, 1, 2, 3].map((q) => get(`${k}${q}`)) };
  return { near: g("near"), far: g("far"), detail: meta.detail && { ...meta.detail, rg: get("detail") }, erosion: meta.erosion && meta.parts.erosion ? erosionGrid(meta.erosion, get("erosion")) : null, trees: meta.trees?.n ? { n: meta.trees.n, v: meta.trees.v, pos: new Float32Array(get("trees_pos").slice().buffer), attr: get("trees_attr") } : null, rocks: meta.rocks?.n ? { n: meta.rocks.n, v: meta.rocks.v, pos: new Float32Array(get("rocks_pos").slice().buffer), attr: get("rocks_attr") } : null, ms: 0, file: true };
}

function textures(g) {
  return g.planes.map((d) => {
    const t = new THREE.DataTexture(d, g.nx, g.nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  });
}

const COMMON = /* glsl */ `
${CLOUD_FIELD}
varying vec3 vTsW; varying vec3 vTsN;
uniform sampler2D uTsN0, uTsN1, uTsN2, uTsN3, uTsF0, uTsF1, uTsF2, uTsF3;
uniform vec4 uTsNG, uTsFG;          // grid: x0, z0, step, (unused)
uniform vec2 uTsNS, uTsFS;          // grid size in points
uniform mat4 uTsL;                  // world → layout
uniform float uTsOn, uTsSoft, uTsAO, uTsHasN; uniform vec2 uTsEnc;
#define TS_SHADE 1
float tsSun = 1.0;                  // the first directional light (the sun) over the skyline: water dims its sheen with it
float tsPick(vec4 a, vec4 b, vec4 c, vec4 d, int i) {
  i = i - (i / 16) * 16; vec4 v = i < 4 ? a : i < 8 ? b : i < 12 ? c : d; int k = i - (i / 4) * 4;
  return k == 0 ? v.x : k == 1 ? v.y : k == 2 ? v.z : v.w;
}
// the 16 skyline angles at this point (near grid blended into the far one over its last 6 %)
void tsFetch(vec3 pl, out vec4 a, out vec4 b, out vec4 c, out vec4 d) {
  vec2 fu = ((pl.xz - uTsFG.xy) / uTsFG.z + 0.5) / uTsFS;
  a = texture2D(uTsF0, fu); b = texture2D(uTsF1, fu); c = texture2D(uTsF2, fu); d = texture2D(uTsF3, fu);
  if (uTsHasN > 0.5) {
    vec2 nu = ((pl.xz - uTsNG.xy) / uTsNG.z + 0.5) / uTsNS;
    vec2 e = min(nu, 1.0 - nu);
    float w = smoothstep(0.0, 0.06, min(e.x, e.y));
    if (w > 0.0) {
      a = mix(a, texture2D(uTsN0, nu), w); b = mix(b, texture2D(uTsN1, nu), w);
      c = mix(c, texture2D(uTsN2, nu), w); d = mix(d, texture2D(uTsN3, nu), w);
    }
  }
  a = uTsEnc.x + a * uTsEnc.y; b = uTsEnc.x + b * uTsEnc.y; c = uTsEnc.x + c * uTsEnc.y; d = uTsEnc.x + d * uTsEnc.y;
}
// how much of a light from view-space direction L reaches this point over the skyline (1 open, 0 behind the land)
float tsLight(vec3 L, vec4 a, vec4 b, vec4 c, vec4 d) {
  vec3 Ll = mat3(uTsL) * (vec4(L, 0.0) * viewMatrix).xyz;
  float el = atan(Ll.y, max(length(Ll.xz), 1e-4));
  float az = atan(Ll.z, Ll.x); if (az < 0.0) az += 6.2831853;
  float f = az / (6.2831853 / 16.0); int i0 = int(floor(f));
  float hz = mix(tsPick(a, b, c, d, i0), tsPick(a, b, c, d, i0 + 1), f - floor(f));
  return smoothstep(-uTsSoft, uTsSoft, el - hz);
}
float tsSky(vec4 a, vec4 b, vec4 c, vec4 d) {
  vec4 s = sin(max(a, 0.0)) + sin(max(b, 0.0)) + sin(max(c, 0.0)) + sin(max(d, 0.0));
  return 1.0 - (s.x + s.y + s.z + s.w) / 16.0;
}
`;

const ROCK = /* glsl */ `
uniform vec3 uTsRockLo, uTsRockHi; uniform vec4 uTsCity; uniform vec2 uTsSteep;
uniform sampler2D uTsD; uniform vec4 uTsDG; uniform vec2 uTsDS; uniform float uTsHasD;
float tsHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tsNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tsHash(i), tsHash(i + vec2(1, 0)), f.x), mix(tsHash(i + vec2(0, 1)), tsHash(i + vec2(1, 1)), f.x), f.y); }
// past the near grid the mesh is 150 m: the land's own normal comes from the fine normal grid (layout frame)
float tsFarW(vec3 pl) {
  if (uTsHasD < 0.5) return 0.0;
  if (uTsHasN < 0.5) return 1.0;
  vec2 nu = ((pl.xz - uTsNG.xy) / uTsNG.z + 0.5) / uTsNS; vec2 e = min(nu, 1.0 - nu);
  return 1.0 - smoothstep(-0.01, 0.03, min(e.x, e.y));
}
vec3 tsDetailN(vec3 pl) {
  vec2 r = texture2D(uTsD, ((pl.xz - uTsDG.xy) / uTsDG.z + 0.5) / uTsDS).rg * 2.0 - 1.0;
  return normalize(vec3(r.x, sqrt(max(1.0 - dot(r, r), 0.0)), r.y));
}
// rock: ledges by height, tilted by noise; the bands widen with distance (no shimmer far off)
vec3 tsRock(vec3 pl, float dist) {
  float n1 = tsNoise(pl.xz / 70.0), n2 = tsNoise(pl.xz / 17.0 + 3.1), n3 = tsNoise(pl.xz / 260.0 + 7.7);
  float k = smoothstep(900.0, 5000.0, dist);
  float b0 = fract(pl.y / 9.0 + n1 * 1.7 + n2 * 0.25), b1 = fract(pl.y / 70.0 + n3 * 1.3 + n1 * 0.2);
  float l0 = smoothstep(0.0, 0.08, b0) - smoothstep(0.42, 0.5, b0), l1 = smoothstep(0.0, 0.06, b1) - smoothstep(0.38, 0.46, b1);
  float ledge = mix(l0, l1, k);
  float crack = smoothstep(0.62, 0.7, tsNoise(vec2(pl.x * 0.9 + pl.z * 0.43, pl.y * 0.08) / 6.0)) * (1.0 - k);
  vec3 rock = mix(uTsRockLo, uTsRockHi, ledge * (0.75 + 0.25 * n2));
  return rock * (1.0 - 0.28 * crack);
}
`;

const ROCK_FRAG = /* glsl */ `
float tsFar = 0.0; vec3 tsNL = vec3(0.0, 1.0, 0.0);
{
  vec3 pl = (uTsL * vec4(vTsW, 1.0)).xyz;
  tsFar = tsFarW(pl) * uTsOn;
  tsNL = normalize(mix(normalize(mat3(uTsL) * vTsN), tsFar > 0.0 ? tsDetailN(pl) : vec3(0.0, 1.0, 0.0), tsFar));
  tsNL = normalize(mix(tsNL, normalize(mat3(uTsL) * vTsN), 0.68 * smoothstep(620.0, 1400.0, pl.y)));
  vec2 inC = abs(pl.xz) - uTsCity.xy;                           // the layout box: never rock in town
  float outC = uTsCity.w > 0.5 ? 1.0 : smoothstep(0.0, uTsCity.z, max(inC.x, inC.y));
  ${GROUND_DETAIL}
  float steep = smoothstep(uTsSteep.x, uTsSteep.y, 1.0 - tsNL.y) * outC * uTsOn;
  float alpine = smoothstep(620.0, 1180.0, pl.y) * outC * uTsOn;
  if (uTsCity.w > 0.5) {
    float edge = tsNoise((pl.xz+uCloudOrigin)/56.0);
    alpine = smoothstep(1010.0, 1490.0, pl.y+145.0*(edge-0.5))*uTsOn;
    steep *= 0.42 + 0.42*edge;
  }
  if (steep + alpine > 0.0) {
    vec3 stone = tsRock(pl, length(vViewPosition));
    vec2 alpineXZ = pl.xz + uCloudOrigin;
    float stratum = tsNoise(alpineXZ / 230.0 + pl.y * 0.0016);
    float ledge = tsNoise(alpineXZ / 76.0 + stratum);
    float snow = smoothstep(1670.0, 1890.0, pl.y + stratum * 330.0 + ledge * 95.0 - 1250.0 * (1.0 - tsNL.y));
    float face = clamp(dot(tsNL, normalize(vec3(-0.7, 0.5, 0.45))), -1.0, 1.0);
    vec3 scree = mix(vec3(0.105, 0.115, 0.14), vec3(0.315, 0.295, 0.26), stratum * 0.68 + ledge * 0.32);
    scree *= 0.73 + 0.53 * face + 0.12 * ledge;
    if (uTsCity.w > 0.5) stone = mix(stone,scree,0.77);
    vec3 cap = mix(scree, vec3(0.83, 0.9, 0.98) * (0.77 + 0.28 * face), snow * smoothstep(0.60, 0.86, tsNL.y));
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, stone, steep), cap, alpine);
  }
}
`;

// the far land's lighting normal from the fine grid (view space), blended in where the mesh is coarse
const NORMAL_FRAG = /* glsl */ `
if (tsFar > 0.0) normal = normalize(mix(normal, normalize((viewMatrix * vec4(tsNL * mat3(uTsL), 0.0)).xyz), tsFar));
`;

/**
 * createTerrainShade({ height, near, far, city, reach }) → { uniforms, patch(mat, { rock }), track(mesh), stats }
 * height(x, z) = the bare land in layout metres (no stage levelling: a 160 m patch never shades a valley).
 */
export function createTerrainShade({ origin, height, near = null, far, detail = null, baked = null, city = [0, 0], countryside = false, reach = 26000, soft = 0.035, ao = 0.55 }) {
  // a baked file (pipeline/atlas/terrain-shade-build.mjs) when there is one; else the horizon now (~2 s) and the fine
  // normals only when asked (`detail`, ~5-15 s: the far land's 50 m lattice is filled point by point)
  const B = baked || bakeShade({ height, near, far, detail, reach });
  const fT = textures(B.far), nT = B.near ? textures(B.near) : fT;
  let dT = null;
  if (B.detail) {
    dT = new THREE.DataTexture(rgbaOf(B.detail.rg), B.detail.nx, B.detail.nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    dT.minFilter = dT.magFilter = THREE.LinearFilter; dT.wrapS = dT.wrapT = THREE.ClampToEdgeWrapping; dT.generateMipmaps = false; dT.needsUpdate = true;
  }
  const g = (G) => new THREE.Vector4(G.x0, G.z0, G.step, 0), s = (G) => new THREE.Vector2(G.nx, G.nz), dN = B.detail;
  const U = {
    ...cloudUniforms(origin),
    uTsF0: { value: fT[0] }, uTsF1: { value: fT[1] }, uTsF2: { value: fT[2] }, uTsF3: { value: fT[3] },
    uTsN0: { value: nT[0] }, uTsN1: { value: nT[1] }, uTsN2: { value: nT[2] }, uTsN3: { value: nT[3] },
    uTsFG: { value: g(B.far) }, uTsFS: { value: s(B.far) },
    uTsNG: { value: g(B.near || B.far) }, uTsNS: { value: s(B.near || B.far) }, uTsHasN: { value: B.near ? 1 : 0 },
    uTsEnc: { value: new THREE.Vector2(TS_ENC[0], TS_ENC[1]) },
    uTsL: { value: new THREE.Matrix4() }, uTsOn: { value: 1 }, uTsSoft: { value: soft }, uTsAO: { value: ao },
    uTsRockLo: { value: new THREE.Color("#6d655d") }, uTsRockHi: { value: new THREE.Color("#a39a8c") },
    uTsCity: { value: new THREE.Vector4(city[0] / 2, city[1] / 2, 60, +countryside) }, uTsSteep: { value: new THREE.Vector2(0.15, 0.25) },
    uTsD: { value: dT || fT[0] }, uTsHasD: { value: dT ? 1 : 0 },
    uTsDG: { value: new THREE.Vector4(dN?.x0 ?? 0, dN?.z0 ?? 0, dN?.step ?? 1, 0) }, uTsDS: { value: new THREE.Vector2(dN?.nx ?? 1, dN?.nz ?? 1) },
  };
  const LIGHT_HOOK = "getDirectionalLightInfo( directionalLight, directLight );";
  function patch(mat, { rock = false } = {}) {
    if (!mat || !(mat.isMeshToonMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial || mat.isMeshStandardMaterial)) return false;
    const tag = rock ? "rock" : "light";
    if (mat.userData.tsShade) return mat.userData.tsShade === tag;
    mat.userData.tsShade = tag;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey?.bind(mat);
    mat.onBeforeCompile = (sh, r) => {
      prev?.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTsW; varying vec3 vTsN;")
        .replace("#include <project_vertex>", `{
          vec4 tsP = vec4(transformed, 1.0); vec3 tsN = objectNormal;
          #ifdef USE_INSTANCING
            tsP = instanceMatrix * tsP; tsN = mat3(instanceMatrix) * tsN;
          #endif
          vTsW = (modelMatrix * tsP).xyz; vTsN = normalize(mat3(modelMatrix) * tsN);
        }
        #include <project_vertex>`);
      const begin = THREE.ShaderChunk.lights_fragment_begin.replace(LIGHT_HOOK, `${LIGHT_HOOK}\n\t\t{ float tsL = tsLight(directLight.direction, tsA, tsB, tsC, tsD); if (UNROLLED_LOOP_INDEX == 0) tsSun = tsL; directLight.color *= mix(1.0, tsL, uTsOn); }`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\n${COMMON}${rock ? ROCK : ""}`)
        .replace("#include <lights_fragment_begin>", `vec4 tsA, tsB, tsC, tsD; tsFetch((uTsL * vec4(vTsW, 1.0)).xyz, tsA, tsB, tsC, tsD);\n${begin}`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n\treflectedLight.indirectDiffuse *= mix(1.0, tsSky(tsA, tsB, tsC, tsD), uTsAO * uTsOn);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <opaque_fragment>", CLOUD_LIGHT + "\n#include <opaque_fragment>")
        .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + VALLEY_MIST);
      if (rock) sh.vertexShader = "attribute vec4 habitat; varying vec4 vHabitat;\n" +
        sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vHabitat = habitat;");
      if (rock) sh.fragmentShader = "varying vec4 vHabitat;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${ROCK_FRAG}`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL_FRAG}`);
    };
    mat.customProgramCacheKey = () => `ts:${tag}:${prevKey ? prevKey() : ""}`;
    mat.needsUpdate = true;
    return true;
  }
  const inv = new THREE.Matrix4();
  function track(mesh) {
    const prev = mesh.onBeforeRender;
    mesh.onBeforeRender = function (...a) { U.uTsL.value.copy(inv.copy(this.matrixWorld).invert()); prev?.apply(this, a); };
  }
  return { uniforms: U, patch, track, stats: { ms: B.ms, file: !!B.file, texels: B.far.nx * B.far.nz + (B.near ? B.near.nx * B.near.nz : 0), detail: dN ? dN.nx * dN.nz : 0 } };
}
