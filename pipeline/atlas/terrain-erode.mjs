#!/usr/bin/env node
// Terrain erosion bake (W6, 2026-12-10; docs/world-ground.md "Erosion"): hydraulic erosion by droplets over the region's
// relief (the mountain range, the hills and their foothills) on the terrain's own 50 m lattice. Method after
// crossps/world-turtle-3js `tools/terrain.py` erode() (MIT, ideas + the droplet loop), with our masks: the result is a
// HEIGHT CHANGE that is zero in and round the towns (+1.5 km), near rivers / lakes / the coast and at the named summits,
// so every street, quay, water level and peak height stays exactly as the atlas gives it.
//
//   node pipeline/atlas/terrain-erode.mjs [--droplets 0.5] [--strength 1] [--seed 3] [--map]   (~1 min)
//     → channel/atlas/build/terrain/erosion.{json,bin}   (+ --map: erosion_before.png / erosion_after.png, shaded relief crops)
//
// Then re-bake the city shade files (they carry each city's crop): node pipeline/atlas/terrain-shade-build.mjs --all --stale
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { createTerrain, segIndex, TERRAIN_VERSION } = await import(pathToFileURL(path.join(ROOT, 'channel/atlas/ground/terrain.mjs')));
const { urbanPolys } = await import(pathToFileURL(path.join(ROOT, 'pipeline/atlas/lib.mjs')));
const OUT = path.join(ROOT, 'channel/atlas/build/terrain');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const DROPS = arg('--droplets', 0.5), STRENGTH = arg('--strength', 1), SEED = arg('--seed', 3), MAP = process.argv.includes('--map');
const HS = arg('--hscale', 500), BOX = process.argv.includes('--box') ? process.argv[process.argv.indexOf('--box') + 1].split(',').map(Number) : null;
// heights run in units of HS metres: slopes then sit where the droplet constants were tuned (a few % per cell)
// tuned 2026-12-10 on the Corrin box (tuning: --box 22,0,42,14 --map --tag _x --p key=value,…): gullies down the flanks, the
// range's rough crests kept; deposits count at 15 % (`fill`) so valleys keep their V instead of filling the noise pits flat
const PARAMS = { inertia: 0.05, capacity: 3, minSlope: 0.01, deposit: 0.15, erode: 0.2, evap: 0.012, gravity: 4, life: 40, radius: 2, hscale: HS, drops: DROPS, strength: STRENGTH, seed: SEED, cap_m: 80, fill: 0.15 };
// --p key=value,… overrides any of these (tuning runs)
if (process.argv.includes('--p')) for (const kv of process.argv[process.argv.indexOf('--p') + 1].split(',')) { const [k, v] = kv.split('='); PARAMS[k] = Number(v); }

const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'channel/atlas/atlas.json'), 'utf8'));
const W = atlas.world.w, H = atlas.world.h, terr = atlas.terrain, urban = urbanPolys(atlas);
const T = createTerrain(terr, { seed: atlas.terrain_seed ?? 7, W, H, urban });
const t0 = Date.now(), lap = (s) => console.log(`  ${s} ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// ---------- the grid: the relief's box (mountains + hills, 5 km round them), on the 50 m lattice ----------
const STEP = 0.05, CELL = STEP * 1000;
let bx = [Infinity, Infinity, -Infinity, -Infinity];
for (const P of [terr.mountains || [], ...(terr.hills || []).map((h) => h.poly)]) for (const [x, y] of P) bx = [Math.min(bx[0], x), Math.min(bx[1], y), Math.max(bx[2], x), Math.max(bx[3], y)];
bx = BOX || [Math.max(0, bx[0] - 5), Math.max(0, bx[1] - 5), Math.min(W, bx[2] + 5), Math.min(H, bx[3] + 5)].map((v, i) => (i < 2 ? Math.floor(v / STEP) : Math.ceil(v / STEP)) * STEP);
const nx = Math.round((bx[2] - bx[0]) / STEP) + 1, ny = Math.round((bx[3] - bx[1]) / STEP) + 1, N = nx * ny;
const X = (i) => bx[0] + i * STEP, Y = (j) => bx[1] + j * STEP;
console.log(`erosion grid ${nx}×${ny} (${(N / 1e6).toFixed(2)} M cells, ${CELL} m) over km [${bx.map((v) => v.toFixed(2)).join(', ')}]`);

const h0 = new Float32Array(N);
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h0[j * nx + i] = T.heightAt(X(i), Y(j));
lap('heights');

// ---------- where the land may change (0..1) ----------
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// distance (km) from cells that are "blocked" (towns, water), by a two-pass chamfer transform
function distFrom(blocked) {
  const d = new Float32Array(N).fill(1e9), D1 = STEP, D2 = STEP * Math.SQRT2;
  for (let k = 0; k < N; k++) if (blocked[k]) d[k] = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; let v = d[k];
    if (i > 0) v = Math.min(v, d[k - 1] + D1);
    if (j > 0) { v = Math.min(v, d[k - nx] + D1); if (i > 0) v = Math.min(v, d[k - nx - 1] + D2); if (i < nx - 1) v = Math.min(v, d[k - nx + 1] + D2); }
    d[k] = v;
  }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const k = j * nx + i; let v = d[k];
    if (i < nx - 1) v = Math.min(v, d[k + 1] + D1);
    if (j < ny - 1) { v = Math.min(v, d[k + nx] + D1); if (i < nx - 1) v = Math.min(v, d[k + nx + 1] + D2); if (i > 0) v = Math.min(v, d[k + nx - 1] + D2); }
    d[k] = v;
  }
  return d;
}
const town = new Uint8Array(N), water = new Uint8Array(N);
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const k = j * nx + i, x = X(i), y = Y(j);
  if (T.isUrban(x, y)) town[k] = 1;
  if (T.waterAt(x, y) || T.coastDist(x, y) < 0.3) water[k] = 1;
}
const dTown = distFrom(town), dWater = distFrom(water);
// rivers carve their valleys at load (banks from the un-eroded land): keep the whole valley + 300 m untouched
const rSegs = []; for (const r of T.rivers) for (let q = 0; q < r.line.length - 1; q++) rSegs.push([r.line[q], r.line[q + 1], Math.max(0.35, r.width * 2.5) + r.width / 2 + 0.3]);
const rIdx = segIndex(rSegs.map((s) => [s[0], s[1]]), 2);
const mask = new Float32Array(N);
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const k = j * nx + i, x = X(i), y = Y(j);
  let m = smooth(1.0, 2.0, dTown[k]) * smooth(0.25, 0.7, dWater[k]);
  if (m > 0 && rSegs.length) { const q = rIdx(x, y, 3); if (q.n >= 0) { const reach = rSegs[q.n][2]; m *= smooth(reach, reach + 0.4, q.d); } }
  for (const p of terr.peaks || []) m *= smooth(0.4, 1.2, Math.hypot(x - p.at[0], y - p.at[1]));   // summits keep their atlas height
  m *= smooth(20, 120, h0[k]);   // the plains stay as they are; erosion is for the slopes
  mask[k] = m;
}
// lakes: their basin + banks are set at load from the un-eroded land (0.6 km round the polygon)
for (const lk of T.lakes) {
  let b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of lk.poly) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
  for (let j = 0; j < ny; j++) { const y = Y(j); if (y < b[1] - 1.2 || y > b[3] + 1.2) continue; for (let i = 0; i < nx; i++) { const x = X(i); if (x < b[0] - 1.2 || x > b[2] + 1.2) continue; const dx = Math.max(b[0] - x, 0, x - b[2]), dy = Math.max(b[1] - y, 0, y - b[3]); mask[j * nx + i] *= smooth(0.6, 1.2, Math.hypot(dx, dy)); } }
}
lap('masks');

// ---------- droplets (heights in cell units, so slopes mean something) ----------
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h = new Float32Array(N); for (let k = 0; k < N; k++) h[k] = h0[k] / HS;
const spawn = new Float32Array(N); for (let k = 0; k < N; k++) spawn[k] = Math.min(1, mask[k] * 1.2 + (h0[k] > 300 ? 0.15 : 0));
// the erosion brush: cells within `radius`, weights summing to 1
const RB = PARAMS.radius, brush = []; { let t = 0; for (let oz = -Math.ceil(RB); oz <= Math.ceil(RB); oz++) for (let ox = -Math.ceil(RB); ox <= Math.ceil(RB); ox++) { const d = Math.hypot(ox, oz); if (d < RB) { brush.push([ox, oz, RB - d]); t += RB - d; } } for (const w of brush) w[2] /= t; }
const R = mulberry(PARAMS.seed), drops = Math.round(N * PARAMS.drops), { inertia: ins, capacity: capK, minSlope, deposit: depK, erode: eroK, evap, gravity, life: LIFE } = PARAMS;
const pad = Math.ceil(RB) + 1;
for (let it = 0; it < drops; it++) {
  let px = R() * (nx - 3) + 1, pz = R() * (ny - 3) + 1;
  if (R() > spawn[(pz | 0) * nx + (px | 0)]) continue;
  let dx = 0, dz = 0, vel = 1, wat = 1, sed = 0;
  for (let l = 0; l < LIFE; l++) {
    const ix = px | 0, iz = pz | 0, fx = px - ix, fz = pz - iz, k = iz * nx + ix;
    const a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    const gx = (b - a) * (1 - fz) + (d - c) * fz, gz = (c - a) * (1 - fx) + (d - b) * fx;
    const hold = a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + d * fx * fz;
    dx = dx * ins - gx * (1 - ins); dz = dz * ins - gz * (1 - ins);
    const ln = Math.hypot(dx, dz); if (ln < 1e-12) break;
    dx /= ln; dz /= ln; px += dx; pz += dz;
    if (px < pad || px >= nx - pad - 1 || pz < pad || pz >= ny - pad - 1) break;
    const jx = px | 0, jz = pz | 0, ux = px - jx, uz = pz - jz, q = jz * nx + jx;
    const hnew = h[q] * (1 - ux) * (1 - uz) + h[q + 1] * ux * (1 - uz) + h[q + nx] * (1 - ux) * uz + h[q + nx + 1] * ux * uz;
    const dh = hnew - hold, cap = Math.max(-dh, minSlope) * vel * wat * capK;
    if (sed > cap || dh > 0) {   // drop sediment: fill the pit it climbs out of, or the surplus
      const amt = dh > 0 ? Math.min(dh, sed) : (sed - cap) * depK;
      sed -= amt;
      h[k] += amt * (1 - fx) * (1 - fz); h[k + 1] += amt * fx * (1 - fz); h[k + nx] += amt * (1 - fx) * fz; h[k + nx + 1] += amt * fx * fz;
    } else {   // take up to the capacity, never deeper than the step down, spread over the brush
      const amt = Math.min((cap - sed) * eroK, -dh);
      for (const [ox, oz, w] of brush) { const r = (iz + oz) * nx + ix + ox, t = amt * w; h[r] -= t; }
      sed += amt;
    }
    vel = Math.sqrt(Math.max(vel * vel - dh * gravity, 0));
    wat *= 1 - evap;
  }
}
lap(`${(drops / 1e6).toFixed(1)} M droplets`);

// ---------- the change: blurred a little, masked, capped, as decimetre-ish integers ----------
let delta = new Float32Array(N); for (let k = 0; k < N; k++) delta[k] = (h[k] * HS - h0[k]);
const blur = (a) => { const o = new Float32Array(N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0, w = 0; for (let oj = -1; oj <= 1; oj++) for (let oi = -1; oi <= 1; oi++) { const ii = i + oi, jj = j + oj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const ww = oi || oj ? (oi && oj ? 0.06 : 0.12) : 0.28; s += a[jj * nx + ii] * ww; w += ww; } o[j * nx + i] = s / w; } return o; };
delta = blur(delta);
const SCALE = 0.05, data = new Int16Array(N);
let lo = 0, hi = 0, sumAbs = 0, moved = 0;
for (let k = 0; k < N; k++) {
  const dv = delta[k] > 0 ? delta[k] * PARAMS.fill : delta[k];
  const v = Math.max(-PARAMS.cap_m, Math.min(PARAMS.cap_m, dv * PARAMS.strength)) * mask[k];
  data[k] = Math.round(v / SCALE); lo = Math.min(lo, v); hi = Math.max(hi, v); if (mask[k] > 0.01) { sumAbs += Math.abs(v); moved++; }
}
const meta = { format: 'sbp-terrain-erosion v1', terrain_version: TERRAIN_VERSION, terrain_seed: atlas.terrain_seed ?? 7, atlas_version: atlas.version, params: PARAMS,
  x0: bx[0], y0: bx[1], step: STEP, nx, ny, scale: SCALE, range_m: [+lo.toFixed(1), +hi.toFixed(1)], mean_abs_m: +(sumAbs / Math.max(1, moved)).toFixed(2), made: new Date().toISOString() };
meta.id = `${TERRAIN_VERSION}.${meta.terrain_seed}.${atlas.version}.${SEED}.${DROPS}.${STRENGTH}`;
fs.mkdirSync(OUT, { recursive: true });
if (!BOX) { fs.writeFileSync(path.join(OUT, 'erosion.bin'), Buffer.from(data.buffer)); fs.writeFileSync(path.join(OUT, 'erosion.json'), JSON.stringify(meta, null, 1)); }
lap(`written: change ${meta.range_m[0]} … +${meta.range_m[1]} m, mean |change| ${meta.mean_abs_m} m where it may change`);

// ---------- a look: shaded relief of the Corrin massif before / after ----------
if (MAP) {
  const TAG = process.argv.includes('--tag') ? process.argv[process.argv.indexOf('--tag') + 1] : '';
  const crop = BOX ? [BOX[0], BOX[1], BOX[2] - STEP, BOX[3] - STEP] : [18, 0, 48, 20];   // km: Mount Corrin + Wren Crag side
  const ci0 = Math.round((crop[0] - bx[0]) / STEP), cj0 = Math.round((crop[1] - bx[1]) / STEP), cw = Math.round((crop[2] - crop[0]) / STEP), ch = Math.round((crop[3] - crop[1]) / STEP);
  const shade = (get, file) => {
    const rgb = Buffer.alloc(cw * ch * 3);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const I = Math.min(nx - 2, ci0 + i), J = Math.min(ny - 2, cj0 + j), k = J * nx + I;
      const gx = (get(k + 1) - get(k)) / CELL, gy = (get(k + nx) - get(k)) / CELL, l = Math.hypot(gx, gy, 1);
      const lam = Math.max(0, (0.6 * gx + 0.5 * gy + 0.62) / l);
      const e = Math.min(1, get(k) / 2800), base = [120 + 110 * e, 130 + 100 * e, 110 + 120 * e];
      for (let c = 0; c < 3; c++) rgb[(j * cw + i) * 3 + c] = Math.max(0, Math.min(255, base[c] * (0.25 + 0.85 * lam)));
    }
    const raw = path.join(OUT, `${file}.raw`); fs.writeFileSync(raw, rgb);
    spawnSync('python', ['-c', 'import sys\nfrom PIL import Image\nw,h=int(sys.argv[3]),int(sys.argv[4])\nImage.frombytes("RGB",(w,h),open(sys.argv[1],"rb").read()).save(sys.argv[2])', raw, path.join(OUT, file), String(cw), String(ch)]);
    fs.rmSync(raw, { force: true });
  };
  shade((k) => h0[k], 'erosion_before.png'); shade((k) => h0[k] + data[k] * SCALE, `erosion_after${TAG}.png`);
  lap(`maps: ${path.relative(ROOT, path.join(OUT, 'erosion_before.png'))} / erosion_after.png`);
}
