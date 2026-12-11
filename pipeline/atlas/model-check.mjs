#!/usr/bin/env node
// City Kit gate: every model must pass before it is 'approved' (docs/world-atlas-models.md).
//   node pipeline/atlas/model-check.mjs [id …]     check the named models (default: all); prints only problems + one line each
//   node pipeline/atlas/model-check.mjs <id> --stress=300   random sizes × seeds × every city: what the samples and range corners miss
//   node pipeline/atlas/model-check.mjs <id> --seeds=1-40 [--city=BEL]   what each seed picks (named choices)
//   node pipeline/atlas/model-check.mjs --kinds    the valid values for meta.serves and meta.zones (from the atlas)
//   node pipeline/atlas/model-check.mjs --board [--items | --city]   who builds what (wanted.json + items.json × models/)
//   Items (weapon / item / fixture / vehicle / vehicle_large, kit v2): checked against their entry in items.json — size,
//   origin, required anchors and joints per variant, every variant × state builds (docs/item-models.md).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, readJson } from './lib.mjs';

const KIT_DIR = path.join(ROOT, 'channel', 'atlas', 'kit');
const { KIT_VERSION, BUDGETS, VARIETY, MIN_SEP, ITEM_GROUPS, MIN_PART, buildModel, hash32 } = await import(pathToFileURL(path.join(KIT_DIR, 'kit.mjs')).href);
const palette = readJson(path.join(KIT_DIR, 'palette.json'));
const wanted = readJson(path.join(KIT_DIR, 'wanted.json')).models;
const ITEMS = fs.existsSync(path.join(KIT_DIR, 'items.json')) ? readJson(path.join(KIT_DIR, 'items.json')).models : [];
const CATALOG = Object.fromEntries(ITEMS.map((m) => [m.id, m]));
const isItem = (meta) => ITEM_GROUPS.includes(meta?.group);
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), ids = args.filter((a) => !a.startsWith('--'));
const files = fs.existsSync(path.join(KIT_DIR, 'models')) ? fs.readdirSync(path.join(KIT_DIR, 'models')).filter((f) => f.endsWith('.mjs')) : [];
const STATUS = ['wip', 'review', 'changes', 'approved'];   // changes = the owner sent it back (notes in review_notes.json)
const BANNED = [[/^\s*import\s/m, 'import'], [/\brequire\s*\(/, 'require()'], [/Math\.random/, 'Math.random (use k.rng / k.pick / k.chance)'], [/\bDate\b/, 'Date'], [/\bfetch\s*\(/, 'fetch'], [/\bprocess\./, 'process'], [/#[0-9a-fA-F]{6}\b/, 'a hex colour (use a palette slot)'], [/\bTHREE\b/, 'THREE (use the kit only)']];

async function load(file) { return import(pathToFileURL(path.join(KIT_DIR, 'models', file)).href + `?t=${Date.now()}`); }
const LIB = {}; // every model, for k.place
for (const f of files) { try { LIB[f.replace(/\.mjs$/, '')] = await load(f); } catch { /* reported when that model is checked */ } }
const buildM = (mod, params, lod) => buildModel(mod, params, lod, LIB);

function sweep(meta) { // the corners of the numeric ranges, and every value of every list parameter
  const P = meta.params || {}, num = Object.entries(P).filter(([, v]) => 'min' in v), out = [];
  const lists = Object.entries(P).filter(([, v]) => v.any || v.list).map(([key, v]) => [key, v.list || meta[v.any] || meta.serves || [null]]);
  const n = Math.max(1 << num.length, ...lists.map(([, l]) => l.length));
  for (let m = 0; m < n; m++) {
    const p = { seed: 100 + m * 7 };
    for (const [key, v] of Object.entries(P)) if (v.bool) p[key] = !!(m & 1);
    for (const [key, l] of lists) p[key] = l[m % l.length];
    const vName = p.variant ?? meta.defaults?.variant;
    num.forEach(([key, v], i) => {
      if (v.variants && !v.variants.includes(vName)) { p[key] = meta.defaults?.[key]; return; }
      const br = v.byVariant?.[vName];
      const lo = br ? br[0] : v.min, hi = br ? br[1] : v.max;
      p[key] = m & (1 << i) ? hi : lo;
    });
    out.push({ name: 'range ' + JSON.stringify(p), ...p });
  }
  return out;
}

function faces(parts) { // legacy unrotated-box coplanar check for previously approved models
  const out = [];
  for (const p of parts) {
    if (p.prim !== 'box' || p.rotY || p.rotX || p.rotZ) continue;
    const [x, y, z] = p.at, [w, h, d] = p.size, lo = [x - w / 2, y, z - d / 2], hi = [x + w / 2, y + h, z + d / 2];
    for (const f of p.drawn || []) {
      const axis = 'xyz'.indexOf(f[1]), dir = f[0] === '+' ? 1 : -1, [a, b] = [0, 1, 2].filter((i) => i !== axis);
      out.push({ axis, dir, at: dir > 0 ? hi[axis] : lo[axis], a0: lo[a], a1: hi[a], b0: lo[b], b1: hi[b], part: p });
    }
  }
  return out;
}
function clipPolyEdge2(poly, a, b) {
  const out = [], inside = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-9;
  const hit = (p, q) => {
    const da = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const db = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    const t = da / (da - db || 1);
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
  };
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i], nxt = poly[(i + 1) % poly.length], ic = inside(cur), inxt = inside(nxt);
    if (ic && inxt) out.push(nxt);
    else if (ic && !inxt) out.push(hit(cur, nxt));
    else if (!ic && inxt) { out.push(hit(cur, nxt)); out.push(nxt); }
  }
  return out;
}
function triOverlapArea3(A, B) {
  const dom = A.dom, u = dom === 0 ? 1 : 0, v = dom === 2 ? 1 : 2;
  let a = A.v.map((p) => [p[u], p[v]]), b = B.v.map((p) => [p[u], p[v]]);
  if ((a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[1][1] - a[0][1]) * (a[2][0] - a[0][0]) < 0) a = [a[0], a[2], a[1]];
  let poly = b;
  for (let i = 0; i < 3 && poly.length >= 3; i++) poly = clipPolyEdge2(poly, a[i], a[(i + 1) % 3]);
  if (poly.length < 3) return 0;
  let a2 = 0;
  for (let i = 0; i < poly.length; i++) { const q = poly[(i + 1) % poly.length]; a2 += poly[i][0] * q[1] - poly[i][1] * q[0]; }
  return (0.5 * Math.abs(a2)) / Math.max(0.2, Math.abs(A.n[dom]));
}
function checkTriCoplanar(parts, tag, problems) {
  const SKIP_PRIMS = new Set(['limb', 'ball', 'torus']);
  const tris = [], buckets = new Map();
  for (const p of parts) {
    if (SKIP_PRIMS.has(p.prim)) continue;
    const tv = p.tris;
    for (let i = 0; i < tv.length; i += 3) {
      const a = tv[i], b = tv[i + 1], c = tv[i + 2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const len = Math.hypot(cx, cy, cz);
      if (len * 0.5 < 0.0004) continue;
      const n = [cx / len, cy / len, cz / len], d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
      const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
      const dom = ay >= ax && ay >= az ? 1 : (ax >= az ? 0 : 2);
      const u = dom === 0 ? 1 : 0, v = dom === 2 ? 1 : 2;
      const u0 = Math.min(a[u], b[u], c[u]), u1 = Math.max(a[u], b[u], c[u]);
      const v0 = Math.min(a[v], b[v], c[v]), v1 = Math.max(a[v], b[v], c[v]);
      const item = { part: p, v: [a, b, c], n, d, dom, u0, u1, v0, v1 };
      const idx = tris.push(item) - 1;
      const qd = Math.floor(d / MIN_SEP);
      const key = `${dom}:${qd}`;
      let list = buckets.get(key); if (!list) buckets.set(key, list = []);
      list.push(idx);
    }
  }
  const seen = new Set(); let reported = 0;
  for (let i = 0; i < tris.length && reported < 8; i++) {
    const A = tris[i];
    const qd = Math.floor(A.d / MIN_SEP);
    for (let dd = -1; dd <= 1 && reported < 8; dd++) {
      const list = buckets.get(`${A.dom}:${qd + dd}`); if (!list) continue;
      for (const j of list) {
        if (j <= i) continue;
        const B = tris[j];
        if (A.part === B.part || A.dom !== B.dom) continue;
        if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < 0.999) continue;
        if (Math.min(A.u1, B.u1) - Math.max(A.u0, B.u0) <= 0.015 || Math.min(A.v1, B.v1) - Math.max(A.v0, B.v0) <= 0.015) continue;
        if (Math.max(Math.abs(A.n[0] * B.v[0][0] + A.n[1] * B.v[0][1] + A.n[2] * B.v[0][2] - A.d), Math.abs(A.n[0] * B.v[1][0] + A.n[1] * B.v[1][1] + A.n[2] * B.v[1][2] - A.d), Math.abs(A.n[0] * B.v[2][0] + A.n[1] * B.v[2][1] + A.n[2] * B.v[2][2] - A.d)) >= MIN_SEP) continue;
        if (triOverlapArea3(A, B) <= 0.0003) continue;
        const pairKey = A.part.name && B.part.name ? `${A.part.name}|${B.part.name}|${A.dom}|${Math.round(A.d * 100)}` : `${i}:${j}`;
        if (seen.has(pairKey)) continue; seen.add(pairKey);
        reported++;
        const axName = ['x', 'y', 'z'][A.dom], sign = A.n[A.dom] >= 0 ? '+' : '-';
        problems.push(`${tag}: coplanar faces (z-fighting): ${sign}${axName} faces at ${A.d.toFixed(3)} / ${B.d.toFixed(3)} of ${label(A.part)} and ${label(B.part)} overlap — offset one ≥ 8 mm, resize, or skip the hidden face`);
      }
    }
  }
}
const label = (p) => `${p.prim}${p.name ? ' "' + p.name + '"' : ''} [${p.mat}] at ${p.at.join(',')}`;

function checkBuild(meta, mod, sample, problems) {
  let p = { ...(meta.defaults || {}), ...sample }; const tag = sample.name || JSON.stringify(sample);
  if (meta.fit) p = meta.fit(p);
  const item = isItem(meta), fp = [p.w ?? meta.footprint?.[0], p.d ?? meta.footprint?.[1]];
  if (!item && !(fp[0] > 0 && fp[1] > 0)) { problems.push(`${tag}: no footprint (params w/d or meta.footprint [w, d])`); return null; }
  const budget = BUDGETS[meta.group] || BUDGETS.building, res = [];
  for (const lod of [0, 1, 2]) {
    let r;
    try { r = buildM(mod, p, lod); } catch (e) { problems.push(`${tag} LOD${lod}: build threw ${e.message}`); return null; }
    res.push(r);
    const again = buildM(mod, p, lod);
    const sig = (q) => hash32(JSON.stringify(q.parts.map((t) => [t.prim, t.at, t.size, t.mat, t.rotY])));
    if (sig(r) !== sig(again)) problems.push(`${tag} LOD${lod}: not deterministic (same seed gave two results)`);
    for (const e of new Set(r.errors)) problems.push(`${tag} LOD${lod}: ${e}`);
    if (r.tris > budget[lod]) problems.push(`${tag} LOD${lod}: ${r.tris} triangles > budget ${budget[lod]} (${meta.group})`);
    for (const part of r.parts) {
      if (!(part.mat in palette.slots)) problems.push(`${tag} LOD${lod}: unknown palette slot "${part.mat}" (${label(part)})`);
      const thin = MIN_PART[meta.group] ?? 0.02;
      if (Math.min(...part.size) < thin) problems.push(`${tag} LOD${lod}: a part thinner than ${thin * 1000} mm (${label(part)})`);
      if (item) continue;   // items: size and origin are checked against items.json (itemChecks)
      for (const v of part.tris) {
        const tol = v[1] < 2.4 ? 0.2 : 1.5;
        if (Math.abs(v[0]) > fp[0] / 2 + tol || Math.abs(v[2]) > fp[1] / 2 + tol || v[1] < -0.3) { problems.push(`${tag} LOD${lod}: outside the footprint ${fp.join(' × ')} m (+${tol}) — ${label(part)}`); break; }
      }
    }
    if (lod === 0) { // coplanar faces = z-fighting
      if (meta.status !== 'approved' || meta.group === 'ship_large' || meta.id === 'cruise_ship') {
        checkTriCoplanar(r.parts, tag, problems);
      } else {
        const F = faces(r.parts); let n = 0;
        for (let i = 0; i < F.length && n < 4; i++) for (let j = i + 1; j < F.length && n < 4; j++) {
          const A = F[i], B = F[j];
          if (A.part === B.part || A.axis !== B.axis || A.dir !== B.dir || Math.abs(A.at - B.at) >= MIN_SEP) continue;
          const oa = Math.min(A.a1, B.a1) - Math.max(A.a0, B.a0), ob = Math.min(A.b1, B.b1) - Math.max(A.b0, B.b0);
          if (oa > 0.02 && ob > 0.02) { n++; problems.push(`${tag}: coplanar faces (z-fighting): the ${A.dir > 0 ? '+' : '-'}${'xyz'[A.axis]} faces at ${'xyz'[A.axis]} = ${A.at.toFixed(3)} / ${B.at.toFixed(3)} of ${label(A.part)} and ${label(B.part)} overlap — move one ≥ 8 mm, make one longer than the other, or skip the hidden face`); }
        }
      }
    }
  }
  const [r0, r1, r2] = res;
  const mass = (r) => JSON.stringify(r.parts.filter((t) => t.lod === 2 && t.lodOnly == null).map((t) => [t.prim, t.at, t.size, t.mat]));
  if (mass(r0) !== mass(r2)) problems.push(`${tag}: the lod-2 parts differ between LOD0 and LOD2 — either a part exists only far away (a far stand-in must be a lod-2 part drawn at EVERY level; only seg / detail may change), or a seeded choice (k.chance / k.pick) sits inside an "if (k.lod …)" block; draw every choice at every LOD, in the same order`);
  if (!(r0.tris >= r1.tris && r1.tris >= r2.tris)) problems.push(`${tag}: LODs must get lighter (${r0.tris} / ${r1.tris} / ${r2.tris} triangles)`);
  if (item) itemChecks(meta, p, tag, res, problems);
  else if (meta.group !== 'prop') {
    if (!r2.tris) problems.push(`${tag}: nothing left at LOD2 — the massing parts must keep lod 2`);
    else if (r2.parts.length) {
      const own = r0.parts.filter((t) => !t.placed && Math.min(t.size[0], t.size[2]) >= 0.5).flatMap((t) => t.tris.map((v) => v[1])), h0 = own.length ? Math.max(...own) : 0, h2 = r2.bbox.max[1];   // placed props (lamps, trees) and thin things (poles, rails, wires < 0.5 m across) do not count
      if (h0 > 1.5 && h2 < h0 * 0.7) problems.push(`${tag}: far silhouette is ${h2.toFixed(1)} m tall, near is ${h0.toFixed(1)} m — keep the main mass in LOD2`);
    }
    if (meta.group === 'building' && !r0.colliders.length) problems.push(`${tag}: no collider (a solid lod-2 box of the main mass)`);
  }
  for (const a of meta.anchors || []) if (!r0.anchors.some((q) => q.name === a)) problems.push(`${tag}: anchor "${a}" promised in meta.anchors is missing`);
  for (const lod of [1, 2]) if (JSON.stringify(res[lod].walks || []) !== JSON.stringify(r0.walks || [])) problems.push(`${tag}: walk surfaces differ between LOD0 and LOD${lod} (call every k.walk at every LOD, with the same points)`);
  for (const lod of [1, 2]) if (JSON.stringify(res[lod].anchors) !== JSON.stringify(r0.anchors)) problems.push(`${tag}: anchors differ between LOD0 and LOD${lod} (place doors / anchors outside "if (k.lod …)")`);
  for (const q of r0.signs) if (!(meta.signs || []).includes(q.slot)) problems.push(`${tag}: sign slot "${q.slot}" is not listed in meta.signs`);
  return res;
}

// an item against its catalog entry (channel/atlas/kit/items.json): size, origin, anchors, joints
function itemChecks(meta, p, tag, [r0, r1, r2], problems) {
  const entry = CATALOG[meta.id]; if (!entry) return;
  const spec = entry.variants[p.variant];
  if (!spec) { problems.push(`${tag}: variant "${p.variant}" is not in items.json (${Object.keys(entry.variants).join(', ')})`); return; }
  if (!(r0.tris > 0)) { problems.push(`${tag}: draws nothing at LOD0`); return; }
  const lo = r0.bbox.min, hi = r0.bbox.max, dim = [0, 1, 2].map((i) => hi[i] - lo[i]), want = spec.size;
  const restSizeOk = (p.state === undefined || p.state === entry.states[0]) && Object.entries(meta.params || {}).every(([k2, pv]) => !pv.affectsSize || p[k2] === undefined || p[k2] === meta.defaults?.[k2]);
  if (restSizeOk) {   // sizes are for the rest state (excluding params marked affectsSize); wrecked / open / resized states may differ
    const off = [0, 1, 2].filter((i) => Math.abs(dim[i] - want[i]) > Math.max(0.25 * want[i], 0.02));
    if (off.length) problems.push(`${tag}: size ${dim.map((v) => v.toFixed(3)).join(' × ')} m, items.json says ${want.join(' × ')} (±25 %) — off on ${off.map((i) => 'xyz'[i]).join(', ')}${off.includes(2) && entry.held ? ' (held items point along +Z)' : ''}`);
  }
  const origin = entry.origin || 'grip_r';
  if (entry.held) {
    const g = r0.anchors.find((a) => a.name === origin);
    if (g && Math.hypot(...g.pos) > 0.01) problems.push(`${tag}: ${origin} must be the origin [0, 0, 0] of a held item (it is at ${g.pos.join(', ')})`);
  } else if (!r0.anchors.some((a) => a.name === 'waterline')) {
    if (lo[1] < -0.03) problems.push(`${tag}: goes ${(-lo[1]).toFixed(2)} m under the ground (origin = on the ground)`);
    if (Math.abs((lo[0] + hi[0]) / 2) > 0.15 * dim[0] + 0.02 || Math.abs((lo[2] + hi[2]) / 2) > 0.15 * dim[2] + 0.02) problems.push(`${tag}: not centred on its origin (x ${((lo[0] + hi[0]) / 2).toFixed(2)}, z ${((lo[2] + hi[2]) / 2).toFixed(2)})`);
  }
  const needA = [...(entry.anchors || []), ...((entry.anchors_by_variant || {})[p.variant] || [])];
  if (entry.held && !needA.includes(origin)) needA.push(origin);
  for (const a of needA) if (!r0.anchors.some((q) => q.name === a)) problems.push(`${tag}: anchor "${a}" (items.json) is missing`);
  for (const a of r0.anchors) {
    if (/^grip/.test(a.name) && a.kind !== 'grip') problems.push(`${tag}: "${a.name}" must be made with k.grip (axis + palm), not k.anchor / k.point`);
    if (/^mount_/.test(a.name) && (!a.dir || !a.up)) problems.push(`${tag}: "${a.name}" must be made with k.point(name, pos, dir, { up })`);
  }
  for (const j of entry.joints || []) {
    if (j.variants && !j.variants.includes(p.variant)) continue;
    const got = r0.joints.find((q) => q.name === j.name);
    if (!got) problems.push(`${tag}: joint "${j.name}" (${j.kind}, items.json) is missing`);
    else if (got.kind !== j.kind) problems.push(`${tag}: joint "${j.name}" is a ${got.kind}, items.json says ${j.kind}`);
  }
  for (const j of r0.joints) if (!j.empty && !r0.parts.some((q) => q.node === j.name) && !r0.joints.some((c) => c.parent === j.name)) problems.push(`${tag}: joint "${j.name}" moves no part (draw its parts inside k.joint(name, spec, () => { … }), or give it empty: true)`);
  for (const [lod, r] of [[1, r1], [2, r2]]) if (JSON.stringify(r.joints) !== JSON.stringify(r0.joints)) problems.push(`${tag}: joints differ between LOD0 and LOD${lod} (call every k.joint at every LOD, outside "if (k.lod …)")`);
  const big = (r) => Math.max(...[0, 1, 2].map((i) => r.bbox.max[i] - r.bbox.min[i]));
  if (r2.tris && big(r2) < 0.7 * big(r0)) problems.push(`${tag}: the far model is ${big(r2).toFixed(2)} m long, the near one ${big(r0).toFixed(2)} m — keep the silhouette at LOD2`);
}

async function checkModel(file) {
  const id = file.replace(/\.mjs$/, ''), problems = [], src = fs.readFileSync(path.join(KIT_DIR, 'models', file), 'utf8');
  for (const [re, what] of BANNED) if (re.test(src)) problems.push(`source uses ${what}`);
  let mod; try { mod = await load(file); } catch (e) { return { id, problems: [`does not load: ${e.message}`] }; }
  const meta = mod.meta;
  if (!meta || typeof mod.build !== 'function') return { id, problems: ['must export meta and build(k, p)'] };
  if (meta.id !== id) problems.push(`meta.id "${meta.id}" ≠ file name`);
  if (!(meta.kit >= (isItem(meta) ? 2 : 1) && meta.kit <= KIT_VERSION)) problems.push(`meta.kit ${meta.kit}: must be ${isItem(meta) ? 2 : '1 or 2'} (kit is v${KIT_VERSION}${isItem(meta) ? '; items need v2' : ''})`);
  if (!BUDGETS[meta.group]) problems.push(`meta.group "${meta.group}" — one of ${Object.keys(BUDGETS).join(', ')}`);
  if (!STATUS.includes(meta.status)) problems.push(`meta.status "${meta.status}" — one of ${STATUS.join(', ')}`);
  if (!meta.author) problems.push('meta.author missing');
  if (!meta.title) problems.push('meta.title missing');
  if (!wanted.some((w) => w.id === id) && !CATALOG[id]) problems.push('not in wanted.json / items.json — ask the atlas owner session to add the id first');
  if (isItem(meta)) {
    const entry = CATALOG[id];
    if (!entry) problems.push(`group "${meta.group}" is an item group: the id must be in items.json`);
    else {
      if (entry.group !== meta.group) problems.push(`meta.group "${meta.group}" ≠ items.json group "${entry.group}"`);
      const P = meta.params || {}, vl = P.variant?.list || [], sl = P.state?.list || [];
      for (const v of Object.keys(entry.variants)) if (!vl.includes(v)) problems.push(`params.variant.list lacks "${v}" (items.json variants: ${Object.keys(entry.variants).join(', ')})`);
      for (const st of entry.states) if (!sl.includes(st)) problems.push(`params.state.list lacks "${st}" (items.json states: ${entry.states.join(', ')})`);
      if (meta.defaults?.state !== entry.states[0]) problems.push(`defaults.state must be "${entry.states[0]}" (the rest state, the first in items.json)`);
    }
  }
  if (!(meta.samples?.length >= 3)) problems.push('meta.samples: at least 3 (the first is the hero picture)');
  let stats = null;
  for (const s of meta.samples || []) { const r = checkBuild(meta, mod, s, problems); stats ||= r; }
  for (const s of sweep(meta)) checkBuild(meta, mod, s, problems);
  if (isItem(meta) && CATALOG[id]) for (const v of Object.keys(CATALOG[id].variants)) for (const st of CATALOG[id].states) checkBuild(meta, mod, { name: `${v} · ${st}`, variant: v, state: st, seed: 3 }, problems);
  // variety: 40 seeds of the hero sample must not read as one template
  let variety = null; const V = VARIETY[meta.group];
  if (V && meta.samples?.length && !problems.length) {
    const N = 40, mid = {}, far = new Set(), vals = {}, tops = []; let named = 0;
    const sig = (r) => hash32(JSON.stringify(r.parts.map((t) => [t.prim, t.at, t.size, t.mat])));
    for (let sd = 1; sd <= N; sd++) {
      const pp = { ...(meta.defaults || {}), ...meta.samples[0], seed: sd }, r0 = buildM(mod, pp, 0);
      const m = sig(buildM(mod, pp, 1)); mid[m] = (mid[m] || 0) + 1; const rFar = buildM(mod, pp, 2); far.add(sig(rFar)); tops.push(rFar.bbox.max[1]);
      for (const [k2, v] of Object.entries(r0.notes)) (vals[k2] ||= new Set()).add(String(v));
      if (r0.signs.some((q) => q.slot === 'name')) named++;
    }
    const axes = Object.values(vals).filter((s2) => s2.size >= 2).length, top = Math.max(...Object.values(mid)) / N;
    variety = { axes, mid: Object.keys(mid).length, far: far.size, top, name: named / N, styles: vals.style?.size || 0, roofline: Math.max(...tops) - Math.min(...tops) };
    if (V.styles && variety.styles < V.styles) problems.push(`variety: the named choice 'style' takes ${variety.styles} values (need ≥ ${V.styles}) — a generic building needs whole different compositions (k.pick([...], 'style')), not one recipe with shuffled trim`);
    if (V.roofline && variety.roofline < V.roofline) problems.push(`variety: every seed has the same roofline (${variety.roofline.toFixed(1)} m spread, need ≥ ${V.roofline}) — vary floor heights, add a wing, an attic, a parapet`);
    const hint = ' — add independent seeded choices (roof shape, facade style, window shape, colours, door place, shade, sign kind…), each with a name: k.pick(list, "roof")';
    if (axes < V.axes) problems.push(`variety: only ${axes} named choices that change (need ≥ ${V.axes})${hint}`);
    if (variety.mid < V.mid) problems.push(`variety: ${variety.mid} different buildings in ${N} seeds at mid distance (need ≥ ${V.mid})${hint}`);
    if (variety.far < V.far) problems.push(`variety: ${variety.far} different far silhouettes in ${N} seeds (need ≥ ${V.far}) — vary the roof / height / mass at lod 2`);
    if (top > V.top) problems.push(`variety: one identical building is ${Math.round(top * 100)} % of the seeds (max ${Math.round(V.top * 100)} %)`);
    if (variety.name > V.name) problems.push(`signs: ${Math.round(variety.name * 100)} % of the seeds carry a name board (max ${Math.round(V.name * 100)} %) — most buildings get a blank band, a hanging sign, an awning only, or nothing`);
  }
  return { id, meta, problems: [...new Set(problems)], stats, variety };
}

if (flags.has('--kinds')) {
  const atlas = readJson(path.join(ROOT, 'channel', 'atlas', 'atlas.json')), kinds = new Set();
  JSON.stringify(atlas.fillers || {}, (key, v) => { if (key === 'kind' && typeof v === 'string') kinds.add(v); if (Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'number') kinds.add(v[0]); return v; });
  console.log('zones:   downtown, commercial, residential_dense, residential, industrial, port');
  console.log('serves — filler kinds: ' + ([...kinds].sort().join(', ') || '(see atlas.json → fillers)'));
  console.log('serves — businesses:   ' + Object.keys(atlas.core_program?.services?.per_500k || {}).join(', '));
  console.log('serves — core types:   ' + [...new Set((atlas.core_program?.sites || []).flatMap((s2) => s2.types))].join(', '));
  process.exit(0);
}
if (flags.has('--board')) {
  const metas = {};
  for (const f of files) { try { metas[f.replace(/\.mjs$/, '')] = (await load(f)).meta; } catch { metas[f.replace(/\.mjs$/, '')] = { status: 'BROKEN', author: '?' }; } }
  const only = flags.has('--items') ? 'items' : flags.has('--city') ? 'city' : null;
  const all = [...(only === 'items' ? [] : wanted), ...(only === 'city' ? [] : ITEMS.map((m) => ({ id: m.id, group: m.group, pri: m.wave })))];
  const rows = all.map((w) => { const m = metas[w.id]; return `  ${String(w.pri)}  ${w.id.padEnd(24)} ${w.group.padEnd(13)} ${(m ? m.status : 'free').padEnd(9)} ${m ? m.author : ''}`; });
  const n = (s) => all.filter((w) => (metas[w.id]?.status || 'free') === s).length;
  console.log(`City Kit board — ${all.length} models (${wanted.length} city · ${ITEMS.length} items; --items / --city to filter): ${n('approved')} approved · ${n('review')} review · ${n('wip')} wip · ${n('free')} free`);
  console.log('  pri id                       group         status    author        (items: pri = wave)');
  console.log(rows.join('\n'));
  process.exit(0);
}

const stressArg = args.find((a) => a.startsWith('--stress=')), cityArg = (args.find((a) => a.startsWith('--city=')) || '').slice(7) || undefined, dmgCheck = flags.has('--damage');
if (stressArg && ids.length) { // many random parameter sets, in every city: budgets, footprint, coplanar faces, LOD rules
  const N = Number(stressArg.slice(9)) || 200, CITIES = [undefined, 'ALD', 'IRV', 'SLT', 'BEL', 'KES', 'THW'];
  let worst = 0;
  for (const id of ids) {
    const mod = await load(`${id}.mjs`), meta = mod.meta, P = meta.params || {}, problems = [], max = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      const u = (j) => (hash32(`${id}:${i}:${j}`) % 100000) / 100000, s = { seed: 1000 + i, city: CITIES[i % CITIES.length], name: '' };
      if (dmgCheck) { const lv = i % 4; if (lv > 0) s.damage = { level: lv, seed: 500 + i }; }
      const entries = Object.entries(P);
      entries.forEach(([key, v], j) => { if (!('min' in v)) { if (v.any) { const l = meta[v.any] || meta.serves || [null]; s[key] = l[Math.floor(u(j) * l.length)]; } else if (v.list) s[key] = v.list[Math.floor(u(j) * v.list.length)]; else if (v.bool) s[key] = u(j) < 0.3; } });
      const vName = s.variant ?? meta.defaults?.variant;
      entries.forEach(([key, v], j) => {
        if (!('min' in v)) return;
        if (v.variants && !v.variants.includes(vName)) return;
        const br = v.byVariant?.[vName], lo = br ? br[0] : v.min, hi = br ? br[1] : v.max, st = v.step || 1;
        s[key] = Math.round((lo + Math.floor(u(j) * ((hi - lo) / st + 1)) * st) * 1e6) / 1e6;
      });
      s.name = `stress ${JSON.stringify({ ...s, name: undefined })}`;
      const r = checkBuild(meta, mod, s, problems); if (r) r.forEach((q, l) => { max[l] = Math.max(max[l], q.tris); });
    }
    const uniq = [...new Set(problems)]; worst += uniq.length;
    console.log(`${uniq.length ? 'FAIL' : 'OK  '} ${id} — ${N} random builds in 7 city settings · worst triangles ${max.join(' / ')} (budget ${BUDGETS[meta.group].join(' / ')})${uniq.length ? ` · ${uniq.length} problems` : ''}`);
    for (const q of uniq.slice(0, flags.has("--all") ? 1e9 : 12)) console.log(`  - ${q}`); if (!flags.has("--all") && uniq.length > 12) console.log(`  … ${uniq.length - 12} more`);
  }
  process.exit(worst ? 1 : 0);
}
const seedsArg = args.find((a) => a.startsWith('--seeds='));
if (seedsArg && ids.length === 1) { // what each seed picks (named choices: k.pick(list, 'roof'), k.chance(0.5, 'door left'))
  const [a, b] = seedsArg.slice(8).split('-').map(Number), mod = await load(`${ids[0]}.mjs`), s0 = mod.meta.samples?.[0] || {};
  for (let sd = a; sd <= (b || a); sd++) { const r = buildM(mod, { ...(mod.meta.defaults || {}), ...s0, seed: sd, city: cityArg }, 0); console.log(`  seed ${String(sd).padStart(3)}  ${Object.entries(r.notes).map(([k2, v]) => `${k2}: ${v}`).join(' · ') || '(no named choices)'}  · ${r.tris} tris`); }
  process.exit(0);
}
const todo = ids.length ? ids.map((i) => `${i}.mjs`) : files;
let bad = 0;
for (const f of todo) {
  if (!files.includes(f)) { console.log(`FAIL ${f}: no such file in channel/atlas/kit/models/`); bad++; continue; }
  const r = await checkModel(f);
  if (dmgCheck && r.meta && (r.meta.group === 'building' || r.meta.group === 'large')) {
    const mod = LIB[r.id];
    for (const s of r.meta.samples || []) for (const lv of [1, 2, 3]) checkBuild(r.meta, mod, { ...s, name: `${s.name} [D2 lv${lv}]`, damage: { level: lv, seed: 70 + lv } }, r.problems);
    r.problems = [...new Set(r.problems)];
  }
  if (r.problems.length) { bad++; console.log(`FAIL ${r.id} (${r.problems.length})`); for (const p of r.problems.slice(0, flags.has("--all") ? 1e9 : 30)) console.log(`  - ${p}`); if (!flags.has("--all") && r.problems.length > 30) console.log(`  … ${r.problems.length - 30} more`); }
  else console.log(`OK   ${r.id} — ${r.meta.group}, triangles ${r.stats.map((s) => s.tris).join(' / ')} (near / mid / far), ${r.stats[0].anchors.length} anchors, ${r.meta.samples.length} samples + range sweep${dmgCheck ? ' + D2 lv1..3' : ''}${r.variety ? ` · variety in 40 seeds: ${r.variety.axes} axes, ${r.variety.mid} mid, ${r.variety.far} far silhouettes, top ${Math.round(r.variety.top * 100)} %, name signs ${Math.round(r.variety.name * 100)} %${r.variety.styles ? `, ${r.variety.styles} styles, roofline ±${(r.variety.roofline / 2).toFixed(1)} m` : ''}` : ''}`);
}
process.exit(bad ? 1 : 0);
