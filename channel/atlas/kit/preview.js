// City Kit preview sheet: one model drawn with the real H3 look (toon steps + ink outline from the engine).
// Opened by pipeline/atlas/model-preview.mjs:  preview.html?id=<model>&city=BEL
import * as THREE from '../../h3/vendor/three.module.js';
import { createH3Renderer, createOutlineComposer } from '../../h3/engine/renderer.js';
import { makeToonGradient } from '../../h3/engine/materials.js';
import { buildModel, meshBySlotN, resolvePalette, ITEM_GROUPS } from './kit.mjs';

const q = new URLSearchParams(location.search), id = q.get('id'), CITY = q.get('city') || 'BEL', DMG = q.get('damage');
const CITIES = { ALD: 'Aldercrest', IRV: 'Ironvale', SLT: 'Saltmere', BEL: 'Bellhaven', KES: 'Kestrel', THW: 'Thornwood' };
const NAMES = { // stand-ins: in the engine the name comes from the atlas lot
  cafe: ['HARBOR CAFE', 'MILL STREET COFFEE', 'CORNER CUP', "JUNO'S"], restaurant: ['LANTERN GRILL', 'OSTERIA NINA', 'THE COPPER POT'], bakery: ['BAKERY', 'RISE & CRUMB'],
  barbershop: ['BARBER', 'CLIP JOINT'], pharmacy: ['PHARMACY', 'WELLS CHEMIST'], clinic: ['CLINIC', 'NORTHSIDE MEDICAL'], dental_clinic: ['DENTAL', 'BRIGHT DENTAL'],
  bar: ['THE ANCHOR', 'RED DOOR', 'LAST CALL'], bank: ['GREYWATER BANK', 'MERCHANTS TRUST'], gun_store: ['ARMS & TACKLE'], gym: ['IRON GYM', 'PULSE'] };
const nameFor = (p) => { const l = NAMES[p.tenant]; return l ? l[(p.seed ?? 1) % l.length] : (p.tenant || meta.title).toUpperCase(); };
const sheet = document.getElementById('sheet');
const palette = await (await fetch('./palette.json')).json();
const LIB = {}; // every model that exists, for k.place
for (const w of [...(await (await fetch('./wanted.json')).json()).models, ...(await (await fetch('./items.json')).json()).models]) { try { LIB[w.id] = await import(`./models/${w.id}.mjs`); } catch { /* not built yet */ } }
const mod = LIB[id] || await import(`./models/${id}.mjs`);
const meta = mod.meta, hero = Math.min(Number(q.get('sample') || 0), meta.samples.length - 1), S = [meta.samples[hero], ...meta.samples.filter((_, i) => i !== hero)];   // ?sample=n puts another sample first

const canvas = document.createElement('canvas');
const renderer = createH3Renderer(canvas);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfe2ec');
const camera = new THREE.PerspectiveCamera(28, 16 / 9, 1, 600);
const noInk = [];
const composer = createOutlineComposer(renderer, scene, camera, { excludeFromOutline: noInk, inkStrength: 1 });
const grad = makeToonGradient();
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d949a, 1.15));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const stage = new THREE.Group(); scene.add(stage);
const toon = (hex) => new THREE.MeshToonMaterial({ color: hex, gradientMap: grad });

function signText(text, w, h) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d'); g.fillStyle = '#23282b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = c.height * 0.72; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`;
  while (g.measureText(text).width > c.width * 0.9) { size *= 0.94; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`; }
  g.fillText(text, c.width / 2, c.height / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function figure(at) { // 1.83 m scale figure in the channel's stick style
  const g = new THREE.Group(), ink = new THREE.MeshBasicMaterial({ color: 0x14181a });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 8), ink); body.position.y = 0.7;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14), toon('#f6f4ee')); head.position.y = 1.62;
  g.add(body, head); g.position.set(at[0], at[1], at[2]); g.traverse((o) => { o.castShadow = true; }); return g;
}
function place(sample, lod, city, x = 0, frontZ = null) {
  const dmgLv = DMG && DMG !== 'all' ? Number(DMG) : 0;
  const p = { ...(meta.defaults || {}), ...sample, city, ...(dmgLv > 0 && !sample.damage ? { damage: { level: dmgLv, seed: (sample.seed ?? 1) + 7 } } : {}) }, r = buildModel(mod, p, lod, LIB), col = resolvePalette(palette, city, p.seed ?? 1), g = new THREE.Group();
  for (const [slot, { pos, nrm }] of Object.entries(meshBySlotN(r))) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const m = new THREE.Mesh(geo, toon(col[slot] || '#ff00ff')); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  if (lod === 0) for (const s of r.signs) {
    const n = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0] }[s.face];
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(s.size[0], s.size[1]), new THREE.MeshBasicMaterial({ map: signText(nameFor(p), s.size[0], s.size[1]), transparent: true }));
    pl.position.set(s.center[0] + n[0] * (s.proud / 2 + 0.015), s.center[1], s.center[2] + n[2] * (s.proud / 2 + 0.015));
    pl.rotation.y = Math.atan2(n[0], n[2]); g.add(pl); noInk.push(pl);
  }
  const dd = p.d ?? meta.footprint[1];
  g.position.x = x; if (frontZ != null) g.position.z = frontZ - dd / 2; stage.add(g);
  return { r, p, w: p.w ?? meta.footprint[0], d: dd };
}
function ground(span, depth) { // the lot, a 4 m sidewalk, a 12 m street a kerb lower, the far sidewalk
  const f = depth / 2, mk = (d, hex, top, z0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(span + 500, 0.5, d), toon(hex)); m.position.set(0, top - 0.25, z0 + d / 2); m.receiveShadow = true; stage.add(m); };
  mk(300, palette.slots.concrete, 0, f - 300);
  mk(4, palette.slots.sidewalk, 0, f);
  mk(12, palette.slots.asphalt, -0.15, f + 4);
  mk(300, palette.slots.sidewalk, 0, f + 16);
}
function shoot(box, dir, zoom = 1) {
  const c = new THREE.Vector3((box.x0 + box.x1) / 2, box.h * 0.46, 0), rad = Math.hypot(box.x1 - box.x0, box.h, box.d) / 2;
  const v = new THREE.Vector3(...dir).normalize(), tv = Math.tan((camera.fov * Math.PI) / 360), dist = Math.max((box.x1 - box.x0) / 2 / (tv * 16 / 9), (box.h * 0.62) / tv) * zoom + box.d / 2;
  camera.position.copy(c).addScaledVector(v, dist); camera.lookAt(c); camera.updateProjectionMatrix();
  sun.position.set(c.x - 30, 55, 40); sun.target.position.copy(c);
  const sc = sun.shadow.camera, e = rad * 1.5; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
  composer.render();
  return canvas.toDataURL('image/jpeg', 0.93);
}
function clear() { for (const o of [...stage.children]) stage.remove(o); noInk.length = 0; }
function card(row, src, caption, w) {
  const f = document.createElement('figure'); f.style.width = w + 'px';
  f.innerHTML = `<img src="${src}" width="${w}" height="${Math.round((w * 9) / 16)}"><figcaption>${caption}</figcaption>`; row.appendChild(f);
}
function row(title) { const h = document.createElement('h2'); h.textContent = title; sheet.appendChild(h); const r = document.createElement('div'); r.className = 'row'; sheet.appendChild(r); return r; }

if (ITEM_GROUPS.includes(meta.group)) { // items (kit v2): their own sheet — variants, states, moving parts, anchors
  document.getElementById('title').textContent = `${meta.id} — ${meta.title}`;
  document.getElementById('sub').textContent = `City Kit v${meta.kit} · ${meta.group} · status ${meta.status} · by ${meta.author}`;
  await (await import('./item-preview.js')).runItemSheet({ THREE, mod, meta, palette, LIB, buildModel, meshBySlotN, resolvePalette, row, card, composer, camera, sun, stage, toon, figure, clear, scene, canvas });
} else if (meta.group === 'bridge') { // bridges: their own sheet — the standard shots people are filmed in (docs/bridges.md §5)
  document.getElementById('title').textContent = `${meta.id} — ${meta.title}`;
  document.getElementById('sub').textContent = `City Kit v${meta.kit} · ${meta.group} · status ${meta.status} · by ${meta.author}`;
  await (await import('./bridge-preview.js')).runBridgeSheet({ THREE, meta, palette, row, card, composer, camera, sun, stage, toon, figure, clear, place, CITY, CITIES, S, canvas });
} else {
document.getElementById('title').textContent = `${meta.id} — ${meta.title}`;
document.getElementById('sub').textContent = `City Kit v${meta.kit} · ${meta.group} · status ${meta.status} · by ${meta.author} · serves: ${(meta.serves || []).join(', ') || '—'}`;

{ // 1. hero + street
  const r = row(`Near view (LOD0) and a street of the samples — ${CITIES[CITY]} colours`);
  clear(); const a = place(S[0], 0, CITY); ground(a.w, a.d);
  const ent = a.r.anchors.find((n) => n.name === 'entrance'); if (ent) stage.add(figure(ent.pos));
  card(r, shoot({ x0: -a.w / 2, x1: a.w / 2, h: a.r.bbox.max[1], d: a.d }, [0.75, 0.2, 1], 1.2), `${S[0].name} · ${a.r.tris} triangles · scale figure 1.83 m at the entrance anchor`, 1180);
  clear(); let x = 0, h = 0; const total = S.reduce((n, s) => n + (s.w ?? meta.footprint[0]), 0), d = Math.max(...S.map((s) => s.d ?? meta.footprint[1]));
  for (const s of S) { const w = s.w ?? meta.footprint[0]; const b = place(s, 0, CITY, -total / 2 + x + w / 2, d / 2); x += w; h = Math.max(h, b.r.bbox.max[1]); }
  ground(total, d); stage.add(figure([0, 0, d / 2 + 2.2]));
  card(r, shoot({ x0: -total / 2, x1: total / 2, h, d }, [0.5, 0.16, 1], 0.95), `all ${S.length} samples side by side: one model, different tenant / width / floors / seed`, 1180);
}
if (DMG === 'all') {
  const r = row(`Disaster Layer D2 — Building Damage levels 0, 1, 2, 3 (${S[0].name})`);
  for (const lv of [0, 1, 2, 3]) {
    clear(); const a = place({ ...S[0], damage: { level: lv, seed: 77 } }, 0, CITY); ground(a.w, a.d);
    card(r, shoot({ x0: -a.w / 2, x1: a.w / 2, h: a.r.bbox.max[1], d: a.d }, [0.75, 0.2, 1], 1.15), `Level ${lv} · ${a.r.tris} triangles`, 585);
  }
}
{ // 1b. the variety test: ONE parameter set, 16 seeds — must not read as one building copied (owner 2026-12-09)
  const r = row(`Variety test — the same parameters (${S[0].name}), seeds 1–16: nothing but the seed changes`);
  for (const from of [1, 9]) {
    clear(); const w = S[0].w ?? meta.footprint[0], d = S[0].d ?? meta.footprint[1]; let h = 0, names = 0;
    for (let i = 0; i < 8; i++) { const b = place({ ...S[0], seed: from + i }, 0, CITY, (i - 3.5) * w, d / 2); h = Math.max(h, b.r.bbox.max[1]); names += b.r.signs.length ? 1 : 0; }
    ground(8 * w, d); stage.add(figure([0, 0, d / 2 + 2.2]));
    card(r, shoot({ x0: -4 * w, x1: 4 * w, h, d }, [0.4, 0.12, 1], 1.02), `seeds ${from}–${from + 7} · ${names} of 8 carry a name board`, 1180);
  }
}
{ // 1c. a street as the generator will build it: width, floors, tenant and seed all change — one row per city
  const P = meta.params || {}, rnd = (n) => { let t = (n * 2654435761) >>> 0; t ^= t >>> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; };
  const r = row('A street as the generator will build it — width, floors, tenant and seed all vary (two cities)');
  for (const [ci, city] of [CITY, CITY === 'THW' ? 'SLT' : 'THW'].entries()) {
    clear(); const list = []; let total = 0;
    for (let i = 0; total < 96; i++) {
      const s = { ...S[0], seed: 200 + ci * 50 + i, name: '' };
      for (const [key, v] of Object.entries(P)) { const u = rnd(ci * 1000 + i * 17 + key.length * 31); if ('min' in v) { const st = v.step || 1; s[key] = v.min + Math.floor(u * ((v.max - v.min) / st + 1)) * st; } else if (v.any) { const l = meta[v.any] || meta.serves; s[key] = l[Math.floor(u * l.length)]; } else if (v.bool) s[key] = false; }
      list.push(s); total += s.w ?? meta.footprint[0];
    }
    const d = Math.max(...list.map((s) => s.d ?? meta.footprint[1])); let x = 0, h = 0, names = 0;
    for (const s of list) { const w = s.w ?? meta.footprint[0]; const b = place(s, 0, city, -total / 2 + x + w / 2, d / 2); x += w; h = Math.max(h, b.r.bbox.max[1]); names += b.r.signs.length ? 1 : 0; }
    ground(total, d); stage.add(figure([0, 0, d / 2 + 2.2]));
    card(r, shoot({ x0: -total / 2, x1: total / 2, h, d }, [0.4, 0.12, 1], 1.02), `${CITIES[city]} · ${list.length} buildings · ${names} carry a name board`, 1180);
  }
}
{ // 2. LODs
  const r = row('Levels of detail — the same building near, mid, far');
  for (const lod of [0, 1, 2]) {
    clear(); const a = place(S[0], lod, CITY); ground(a.w, a.d);
    card(r, shoot({ x0: -a.w / 2, x1: a.w / 2, h: a.r.bbox.max[1], d: a.d }, [0.8, 0.42, 1], [1, 1.5, 2.6][lod]), `LOD${lod} · ${a.r.tris} triangles · ${['camera in this street', 'across the district', 'skyline'][lod]}`, 780);
  }
}
{ // 3. city themes
  const r = row('One model, six cities (palette themes)'), s = S[1] || S[0];
  for (const city of Object.keys(CITIES)) {
    clear(); const a = place(s, 0, city); ground(a.w, a.d);
    card(r, shoot({ x0: -a.w / 2, x1: a.w / 2, h: a.r.bbox.max[1], d: a.d }, [0.8, 0.42, 1], 1.05), `${CITIES[city]} · ${s.name}`, 385);
  }
}
}
document.title = 'done';
