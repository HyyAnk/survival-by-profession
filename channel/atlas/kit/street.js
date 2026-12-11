// City Kit street sheet: a whole street built from EVERY model that exists — the picture that shows whether the
// city reads as a city (owner 2026-12-09: boxes, one building type, equal heights, no life = rejected).
// It is the prototype of the block generator: parcels of mixed types and sizes, gaps and alleys, street trees,
// lamps, parked cars, café tables.   street.html?city=BEL&seed=1
import * as THREE from '../../h3/vendor/three.module.js';
import { createH3Renderer, createOutlineComposer } from '../../h3/engine/renderer.js';
import { makeToonGradient } from '../../h3/engine/materials.js';
import { buildModel, meshBySlotN, resolvePalette } from './kit.mjs';

const q = new URLSearchParams(location.search), CITY = q.get('city') || 'BEL', SEED = Number(q.get('seed') || 1), DMG = q.get('damage'), LEN = 230;
const CITIES = { ALD: 'Aldercrest', IRV: 'Ironvale', SLT: 'Saltmere', BEL: 'Bellhaven', KES: 'Kestrel', THW: 'Thornwood' };
// how often each model appears along a commercial street (models that are not built yet are simply left out)
const MIX = { shopfront_walkup: 40, office_midrise: 14, rowhouse: 12, apartment_block: 8, pocket_park: 6, parking_lot: 5, gas_station: 4, parish_church: 3, detached_house: 3, garage_workshop: 3 };
const OPEN = new Set(['pocket_park', 'parking_lot', 'gas_station']);
const NAMES = ['HARBOR CAFE', 'MILL STREET COFFEE', 'LANTERN GRILL', 'WELLS CHEMIST', 'THE ANCHOR', 'GREYWATER BANK', 'RED DOOR', 'CORNER CUP', 'OSTERIA NINA', 'RISE & CRUMB', 'CLIP JOINT', 'NORTHSIDE MEDICAL', 'MERCHANTS TRUST', 'IRON GYM'];
const sheet = document.getElementById('sheet');
const palette = await (await fetch('./palette.json')).json();
const LIB = {};
for (const w of (await (await fetch('./wanted.json')).json()).models) { try { LIB[w.id] = await import(`./models/${w.id}.mjs`); } catch { /* not built yet */ } }

let rs = (SEED * 2654435761) >>> 0;
const rnd = () => { rs |= 0; rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

const canvas = document.createElement('canvas');
const renderer = createH3Renderer(canvas);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfe2ec');
const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 900);
const noInk = [];
const composer = createOutlineComposer(renderer, scene, camera, { excludeFromOutline: noInk, inkStrength: 1 });
const grad = makeToonGradient(), mats = {};
const toon = (hex) => (mats[hex] ||= new THREE.MeshToonMaterial({ color: hex, gradientMap: grad }));
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d949a, 1.15));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(8192, 8192); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
sun.position.set(-90, 150, 120); const sc = sun.shadow.camera; sc.left = -170; sc.right = 170; sc.top = 110; sc.bottom = -110; sc.near = 1; sc.far = 500; sc.updateProjectionMatrix();
scene.add(sun, sun.target);

function signText(text, w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(32, Math.round((512 * h) / w));
  const g = c.getContext('2d'); g.fillStyle = '#23282b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = c.height * 0.72; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`;
  while (g.measureText(text).width > c.width * 0.9) { size *= 0.94; g.font = `700 ${size}px "Segoe UI", Arial, sans-serif`; }
  g.fillText(text, c.width / 2, c.height / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const stats = { things: 0, tris: 0, byModel: {}, names: 0, buildings: 0 };
let bucket = null; // the side being built: its groups can be hidden for a picture of the other side
function put(id, params, x, z, rotDeg = 0) { // origin of the model at (x, z), turned about Y
  const mod = LIB[id]; if (!mod) return null;
  const dmgLv = DMG === 'mix' ? (rnd() < 0.15 ? 3 : rnd() < 0.5 ? 2 : 1) : (DMG ? Number(DMG) : 0);
  const p = { ...(mod.meta.defaults || {}), ...params, city: CITY, ...(dmgLv > 0 && !OPEN.has(id) && id !== 'street_kit' ? { damage: { level: dmgLv, seed: (params.seed ?? 1) + 7 } } : {}) }, r = buildModel(mod, p, 0, LIB), col = resolvePalette(palette, CITY, p.seed ?? 1), g = new THREE.Group();
  for (const [slot, { pos, nrm }] of Object.entries(meshBySlotN(r))) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const m = new THREE.Mesh(geo, toon(col[slot] || '#ff00ff')); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  for (const s of r.signs) {
    const n = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0] }[s.face];
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(s.size[0], s.size[1]), new THREE.MeshBasicMaterial({ map: signText(NAMES[(p.seed ?? 1) % NAMES.length], s.size[0], s.size[1]), transparent: true }));
    pl.position.set(s.center[0] + n[0] * (s.proud / 2 + 0.015), s.center[1], s.center[2] + n[2] * (s.proud / 2 + 0.015)); pl.rotation.y = Math.atan2(n[0], n[2]); g.add(pl); noInk.push(pl);
  }
  g.position.set(x, 0, z); g.rotation.y = (rotDeg * Math.PI) / 180; scene.add(g); if (bucket) bucket.push(g);
  stats.things++; stats.tris += r.tris; stats.byModel[id] = (stats.byModel[id] || 0) + 1;
  return r;
}
const slab = (x0, x1, z0, z1, top, hex) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.6, z1 - z0), toon(hex)); m.position.set((x0 + x1) / 2, top - 0.3, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };

// ---- the street: side A faces +Z at z = 0, side B faces −Z at z = ZB ----
const WALK = 4.5, ROAD = 12, ZB = WALK * 2 + ROAD, X0 = -LEN / 2;
slab(X0 - 150, -X0 + 150, -200, 0, 0, palette.slots.concrete); slab(X0 - 150, -X0 + 150, ZB, ZB + 200, 0, palette.slots.concrete);
slab(X0 - 150, -X0 + 150, 0, WALK, 0, palette.slots.sidewalk); slab(X0 - 150, -X0 + 150, ZB - WALK, ZB, 0, palette.slots.sidewalk);
slab(X0 - 150, -X0 + 150, WALK, ZB - WALK, -0.15, palette.slots.asphalt);
for (let x = X0 - 60; x < -X0 + 60; x += 9) slab(x, x + 4, ZB / 2 - 0.08, ZB / 2 + 0.08, -0.14, palette.slots.line);

function param(meta, room) { // random parameters inside the model's ranges; the frontage must fit the room left
  const s = { seed: 1 + Math.floor(rnd() * 100000) }, P = meta.params || {};
  for (const [key, v] of Object.entries(P)) {
    if ('min' in v) { const st = v.step || 1, hi = key === 'w' ? Math.min(v.max, v.min + Math.floor((room - v.min) / st) * st) : v.max; s[key] = v.min + Math.floor(rnd() * ((hi - v.min) / st + 1)) * st; }
    else if (v.any) s[key] = pick(meta[v.any] || meta.serves); else if (v.bool) s[key] = false;
  }
  if (P.floors) { const u = rnd(); s.floors = Math.round(P.floors.min + (u * u * 0.75 + rnd() * 0.25) * (P.floors.max - P.floors.min)); }   // mostly low, sometimes tall
  return s;
}
const ids = Object.keys(MIX).filter((id) => LIB[id]), total = ids.reduce((n, id) => n + MIX[id], 0);
function side(zFront, flip) {
  let x = X0, last = null; const parcels = [];
  while (x < -X0 - 6) {
    let id, u = rnd() * total; for (const c of ids) { u -= MIX[c]; if (u <= 0) { id = c; break; } }
    const meta = LIB[id].meta, minW = meta.params?.w?.min ?? meta.footprint?.[0] ?? 8, room = -X0 - x;
    if ((OPEN.has(id) && OPEN.has(last)) || minW > room) { if (room < 8) break; continue; }
    const s = param(meta, room), w = s.w ?? meta.footprint[0], d = s.d ?? meta.footprint[1];
    const cx = x + w / 2, r = flip ? put(id, s, -cx, zFront + d / 2, 180) : put(id, s, cx, zFront - d / 2, 0);
    parcels.push({ id, x0: flip ? -cx - w / 2 : x, w, tenant: s.tenant, r }); last = id; x += w;
    if (!OPEN.has(id)) { stats.buildings++; if (r.signs.length) stats.names++; }
    if (rnd() < 0.16) x += 1.6 + rnd() * 1.8;             // an alley
  }
  return parcels;
}
function dress(parcels, zFacade, zKerb, out) { // out = +1 when the road is on the +Z side of this pavement
  for (const pc of parcels) if (['cafe', 'restaurant', 'bakery', 'bar'].includes(pc.tenant) && rnd() < 0.6) put('street_kit', { piece: 'cafe_set', seed: Math.floor(rnd() * 1e5) }, pc.x0 + pc.w / 2 + (rnd() - 0.5) * 2, zFacade + out * 1.5, 0);
  let k = 0;
  for (let x = X0 + 3 + rnd() * 4; x < -X0 - 3; k++) {
    const u = rnd(), piece = k % 2 === 0 ? 'tree' : u < 0.45 ? 'lamp' : u < 0.58 ? 'bench' : u < 0.68 ? 'bin' : u < 0.75 ? 'hydrant' : u < 0.82 ? 'planter' : u < 0.87 ? 'mailbox' : u < 0.92 ? 'bike_rack' : u < 0.96 ? 'bus_stop' : 'newsstand';
    const big = piece === 'bus_stop' || piece === 'newsstand';
    put('street_kit', { piece, seed: Math.floor(rnd() * 1e5) }, x, zKerb - out * (big ? 1.3 : 0.8), piece === 'bus_stop' || piece === 'bench' || piece === 'newsstand' ? (out > 0 ? 0 : 180) : 0);
    x += (big ? 6 : 4) + rnd() * 5;
  }
  for (let x = X0 + 4; x < -X0 - 6;) { if (rnd() < 0.45 && Math.abs(Math.abs(x + 2.6) - (-X0 - 22)) > 13) put('street_kit', { piece: 'car', seed: Math.floor(rnd() * 1e5) }, x + 2.6, zKerb + out * 1.25, rnd() < 0.5 ? 0 : 180); x += 5.9 + (rnd() < 0.2 ? 6 : 0); }
}
const GA = [], GB = [];
bucket = GA; const A = side(0, false); dress(A, 0, WALK, 1);
bucket = GB; const B = side(ZB, true); dress(B, ZB, ZB - WALK, -1);
const show = (a, b) => { for (const g of GA) g.visible = a; for (const g of GB) g.visible = b; };

// ---- the pictures ----
function shot(pos, look, fov, title, w) {
  camera.fov = fov; camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix(); composer.render();
  const f = document.createElement('figure'); f.style.width = w + 'px';
  f.innerHTML = `<img src="${canvas.toDataURL('image/jpeg', 0.93)}" width="${w}" height="${Math.round((w * 9) / 16)}"><figcaption>${title}</figcaption>`; return f;
}
const row = (t) => { const h = document.createElement('h2'); h.textContent = t; sheet.appendChild(h); const r = document.createElement('div'); r.className = 'row'; sheet.appendChild(r); return r; };
document.getElementById('title').textContent = `A street of ${CITIES[CITY]} — every City Kit model that exists (seed ${SEED})`;
document.getElementById('sub').textContent = `${LEN} m, both sides · ${stats.things} placed things · ${Math.round(stats.tris / 1000)} k triangles near · ` + Object.entries(stats.byModel).map(([k, v]) => `${k} ×${v}`).join(' · ') + ` · ${stats.names} of ${stats.buildings} buildings carry a written name`;
let r = row('Standing in the middle of the street (eye level, 1.7 m)');
r.appendChild(shot([X0 + 22, 1.7, ZB / 2 - 0.9], [X0 + 110, 6, ZB / 2 + 0.4], 50, 'looking east from the west end', 1180));
r.appendChild(shot([-X0 - 22, 1.7, ZB / 2 + 0.9], [-X0 - 110, 6, ZB / 2 - 0.4], 50, 'looking west from the east end', 1180));
r = row('The north side seen from across the street (the south side is hidden for the picture)');
show(true, false);
r.appendChild(shot([-58 + 26, 13, 50], [-58, 6.5, 0], 30, 'west half', 1180));
r.appendChild(shot([58 + 26, 13, 50], [58, 6.5, 0], 30, 'east half', 1180));
r = row('The south side, and the whole street from the air');
show(false, true);
r.appendChild(shot([-26, 13, ZB - 50], [0, 6.5, ZB], 30, 'south side, middle (the north side is hidden)', 1180));
show(true, true);
r.appendChild(shot([-105, 78, 118], [-4, 0, ZB / 2], 30, 'both sides from the air — the skyline must step up and down', 1180));
document.title = 'done';
