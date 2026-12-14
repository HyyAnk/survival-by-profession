// "Xem Thế Giới" — a city layout through the H3 engine, to walk / fly through and pin review notes
// (pipeline/atlas/world-view.mjs serves it; docs/world-ground.md "Viewer").
//   world.html?layout=BEL_downtown[&mode=walk&cam=x,y,z,tx,ty,tz&hour=18&weather=rain&pin=p003]
import * as THREE from "../vendor/three.module.js";
import { createCityFx } from "../engine/city-fx.js";
import { bindFlight } from "./world-flight.js";
import { adaptivePreview, preparePreview } from "./world-preview.js";
import { OrbitControls } from "../vendor/addons/controls/OrbitControls.js";
import { makeToonGradient } from "../engine/materials.js";
import { createH3Renderer, createOutlineComposer } from "../engine/renderer.js";
import { createCity, loadCityKit, applyCityAtmosphere } from "../engine/city.js";
import { createSky, SKY_WEATHERS } from "../engine/sky.js";

const $ = (id) => document.getElementById(id);
const fail = (e) => { $("err").style.display = "block"; $("err").textContent += String(e?.stack || e) + "\n"; $("load").style.display = "none"; };
window.addEventListener("error", (e) => fail(e.error || e.message));
window.addEventListener("unhandledrejection", (e) => fail(e.reason));

const q = new URLSearchParams(location.search);
const layouts = await (await fetch("/api/layouts")).json();
// always the newest version of an area (owner 2026-12-10): `layout=BEL_downtown` opens BEL_downtown_w5 when it exists; an older
// version only when picked on purpose (`exact=1`, set by the "Bản cũ" entries of the list)
const EXACT = q.get("exact") === "1";
const newestOf = (name) => { const l = layouts.find((x) => x.name === name); return l ? (layouts.find((x) => x.base === l.base && x.latest) || l).name : null; };
const asked = q.get("layout") && layouts.some((l) => l.name === q.get("layout")) ? q.get("layout") : null;
const NAME = asked ? (EXACT ? asked : newestOf(asked)) : newestOf((layouts.find((l) => l.name === "BEL_downtown") || layouts[0]).name);
const CUR = layouts.find((l) => l.name === NAME);
const WEATHERS = Object.keys(SKY_WEATHERS);
const WEATHER_VI = { clear: "Trời quang", cloudy: "Có mây", overcast: "Âm u", haze: "Mù nhẹ", fog: "Sương mù", rain: "Mưa", storm: "Bão", snow: "Tuyết", blizzard: "Bão tuyết" };
const state = { look: q.get("look") === "flat" ? "flat" : "painted",   // the painted look is the default (owner approved 2026-12-10); look=flat = the old one
   mode: q.get("mode") === "walk" ? "walk" : "fly", hour: clampHour(+(q.get("hour") ?? 12)), weather: WEATHERS.includes(q.get("weather")) ? q.get("weather") : "clear", ink: q.get("ink") !== "0" };

// ---------- the side panel ----------
const stageVi = (l) => (l.stage ? `W${l.stage}` : "bản gốc");
const madeVi = (l) => { const d = new Date(l.made); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const opt = (l, exact) => `<option value="${l.name}${exact ? "|exact" : ""}"${l.name === NAME ? " selected" : ""}>${exact ? l.name : l.base} · ${stageVi(l)} · ${madeVi(l)}${l.open_pins ? ` · ${l.open_pins} ghim` : ""}</option>`;
// one list the owner can trust (owner 2026-12-10 "chỉ còn 4 khu"): "Bản chuẩn" = areas built by the block generator (W5+);
// a newest version still at the stand-in stage (cut-outs the scene compiler makes around a test episode's places) goes to its
// own group; older versions are not listed at all — still openable by URL (`&exact=1`), and listed only while one is open
const std = layouts.filter((l) => l.latest && l.stage > 0), cuts = layouts.filter((l) => l.latest && !l.stage);
const olds = layouts.filter((l) => !l.latest && l.name === NAME);
$("layout").innerHTML = `<optgroup label="Bản chuẩn (W5)">${std.map((l) => opt(l, false)).join("")}</optgroup>`
  + (cuts.length ? `<optgroup label="Cắt cho tập phim (thử) — chưa qua W5">${cuts.map((l) => opt(l, false)).join("")}</optgroup>` : "")
  + (olds.length ? `<optgroup label="Bản cũ (đang mở)">${olds.map((l) => opt(l, true)).join("")}</optgroup>` : "");
$("layout").onchange = () => {
  const [name, ex] = $("layout").value.split("|"), u = new URLSearchParams({ layout: name, hour: state.hour, weather: state.weather, ink: state.ink ? 1 : 0 });
  for (const key of ["preview", "blackout", "day", "outbreakHour", "traffic", "aerial"]) if (q.has(key)) u.set(key, q.get(key));
  if (ex) u.set("exact", "1"); if (state.look === "flat") u.set("look", "flat"); location.search = u.toString();
};
$("ver").textContent = CUR ? `${!CUR.latest ? "Bản cũ" : CUR.stage ? "Bản chuẩn" : "Cắt cho tập thử"} · ${stageVi(CUR)} · làm lúc ${madeVi(CUR)} · tự tải lại khi có bản mới` : "";
$("weather").innerHTML = WEATHERS.map((w) => `<option value="${w}"${w === state.weather ? " selected" : ""}>${WEATHER_VI[w] || w}</option>`).join("");
$("hour").value = state.hour; $("ink").checked = state.ink;
document.title = `Xem Thế Giới — ${NAME}`;
$("load").textContent = `Đang tải ${NAME}…`;

// ---------- the city ----------
const KIT = new URL("../../atlas/kit/", import.meta.url).href;
const t0 = performance.now();
const [layout, kit] = await Promise.all([(await fetch(`../../atlas/build/layout/${NAME}.json`)).json(), loadCityKit(KIT)]);
const aerial = CUR?.latest && layout.draft?.wave >= 21 && q.get("aerial") !== "0";
const canvas = document.createElement("canvas"); canvas.tabIndex = 0; $("view").appendChild(canvas);
const renderer = createH3Renderer(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 2000);
const noInk = [];
const composer = createOutlineComposer(renderer, scene, camera, { excludeFromOutline: noInk, inkStrength: 1, aerial });
const toonGrad = makeToonGradient();
applyCityAtmosphere(scene, camera, layout.terrain ? { near: 1200, far: 22000 } : { near: 330, far: 1450 });
// the baked terrain shade (pipeline/atlas/terrain-shade-build.mjs); missing → the horizon is baked at load, no fine normals
// the file also carries the land's erosion (terrain-erode.mjs): ?erosion=0 = the plain relief (a .noero file, --no-erosion)
const shadeFile = !layout.terrain ? null : await (async () => {
  try { const base = `../../atlas/build/terrain/shade/${NAME}${q.get("erosion") === "0" ? ".noero" : ""}`, [m, b] = await Promise.all([fetch(`${base}.json`), fetch(`${base}.bin`)]); return m.ok && b.ok ? { meta: await m.json(), bytes: new Uint8Array(await b.arrayBuffer()) } : true; } catch { return true; }
})();
// the far city (pipeline/atlas/far-city-build.mjs → city-far.js, 2026-12-10): every lot round the area out to the horizon,
// so a high camera sees whole cities; ?far=0 = off (before / after)
let farMiss = 0;
const districts = aerial && q.get("far") !== "0"
  ? fetch("/api/districts?host=" + encodeURIComponent(NAME), { signal: AbortSignal.timeout(12000) })
    .then(response => { if (!response.ok) throw Error(response.status); return response.json(); })
    .catch(error => { console.warn("District shells unavailable", error); return []; })
  : Promise.resolve([]);
const farFile = !layout.terrain || q.get("far") === "0" ? null : await (async () => {
  try { const base = `../../atlas/build/far/${NAME}`, [m, b] = await Promise.all([fetch(`${base}.json`), fetch(`${base}.bin`)]); if (m.ok && b.ok) return { meta: await m.json(), bytes: new Uint8Array(await b.arrayBuffer()), districts: await districts }; farMiss = m.status; return null; } catch { farMiss = -1; return null; }
})();
// no far city = only the 1.6 km area from high up (owner 2026-12-11: "vẫn chỉ thấy một góc khuyết thiếu"): a server window
// started before the far city existed does not serve build/far (404) — say so instead of a silent cut-off map
if (farMiss) { const w = document.createElement("div"); w.className = "hint"; w.style.cssText = "color:#ff8a7a;font-weight:600";
  w.textContent = "Thiếu phố xa — bay cao sẽ chỉ thấy một góc. Thường là cửa sổ đen \"Xem Thế Giới\" đang chạy bản cũ: đóng nó rồi bấm đúp lại Mo The Gioi.bat. Nếu vẫn thiếu: chạy node pipeline/atlas/far-city-build.mjs.";
  $("ver").after(w); }
const day = Math.min(365, Math.max(0, Number(q.get("day")) || 0));
// Sky controls remain independent so different story hours can be inspected under identical light.
const outbreakHour = q.has("outbreakHour") ? Number(q.get("outbreakHour")) : null;
if (outbreakHour != null && (!(outbreakHour >= 0 && outbreakHour < 24) || !Number.isInteger(day))) {
  throw new Error("outbreakHour must be in [0, 24) with an integer day");
}
const disaster = day || q.get("blackout") === "1" ? {
  day, ...(outbreakHour != null ? { hour: outbreakHour } : {}),
  ...(q.get("blackout") === "1" ? { blackout: true } : {}),
} : null;
const city = createCity({ layout, disaster, aerial, traffic: aerial && q.get("traffic") !== "0", kit, toonGrad, noInk, look: state.look, farCity: farFile, massGlow: true, terrainShade: !!layout.terrain && q.get("tshade") !== "0", terrainFile: shadeFile && shadeFile !== true ? shadeFile : null, landTrees: q.get("ltrees") !== "0", landRocks: q.get("lrocks") !== "0", waterReflect: q.get("wrefl") !== "0" });   // terrain shade (owner approved 2026-12-10, terrain-shade.js): land shadows at any hour + rock on steep faces; tshade=0 = off   // painted ground + trees (approved 2026-12-10, docs/world-ground.md "Painted look")
scene.add(city.group);
city.prepare();
const ambient = createCityFx({ scene, city, noInk });
const loadMs = Math.round(performance.now() - t0);
const [W, D] = layout.size_m;

// ---------- the sky: ONE sky for the whole visit (it patches the city's materials once), the hour and the weather picked
// by the timeline time: a flat stretch of 90 s per (weather, half hour), so rain and clouds still move while they hold ----------
const SLOTS = 48, keys = [];
WEATHERS.forEach((w, wi) => { for (let s = 0; s < SLOTS; s++) { const b = wi * 10000 + s * 100; keys.push({ t: b, time: s / 2, weather: w }, { t: b + 90, time: s / 2, weather: w }); } });
const puddleReflect = q.get("puddles") === "0" ? false : q.get("puddles") === "1" ? { scale: 0.25 } : undefined;
const sky = createSky({ scene, camera, renderer, excludeFromOutline: noInk, city, duration: WEATHERS.length * 10000,
  spec: { time: 12, weather: "clear", keys, puddleReflect, sun: { shadow: true, bounds: 150, size: 4096, far: 900 }, dome: true, ground: true, precip: { radius: 25 } } });
const skyT = (now) => WEATHERS.indexOf(state.weather) * 10000 + Math.round(state.hour * 2) * 100 + ((now / 1000) % 88) + 1;

// ---------- cameras ----------
const fly = new OrbitControls(camera, canvas);
fly.enableDamping = true; fly.dampingFactor = 0.12; fly.maxPolarAngle = Math.PI * 0.495; fly.minDistance = 3; fly.maxDistance = Math.max(W, D) * 2.5;
const walker = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, keys: new Set() };
const EYE = 1.65;
const ground = (x, z) => city.surfaceAt(x, z);
const wet = (x, z) => { const w = city.waterAt(x, z); return !!(w && ground(x, z) < w.level - 0.25); };
const blockedAt = (x, z) => city.blocked(x, z, 0.3) || wet(x, z);
function freeNear(x, z) {   // the nearest point a walker can stand on, spiralling out to 60 m
  if (!blockedAt(x, z)) return [x, z];
  for (let r = 2; r <= 60; r += 2) for (let a = 0; a < 16; a++) { const px = x + Math.cos((a / 16) * Math.PI * 2) * r, pz = z + Math.sin((a / 16) * Math.PI * 2) * r; if (!blockedAt(px, pz)) return [px, pz]; }
  return [x, z];
}

const start = (() => {   // URL camera, else a pavement near the centre
  const c = (q.get("cam") || "").split(",").map(Number);
  if (c.length === 6 && c.every(Number.isFinite)) return { pos: c.slice(0, 3), look: c.slice(3) };
  const s = city.pavementSpot({ near: [0, 0] }); const y = ground(s.pos[0], s.pos[1]);
  return { pos: [s.pos[0] - 70, y + 55, s.pos[1] + 80], look: [s.pos[0], y, s.pos[1]] };
})();
camera.position.set(...start.pos); fly.target.set(...start.look); fly.update();

function setMode(mode) {
  if (mode === state.mode && mode === "fly" && fly.enabled && $("modeHint").textContent) return;
  if (mode === "walk") {
    const t = fly.target, [x, z] = freeNear(t.x, t.z);
    Object.assign(walker, { x, z, y: ground(x, z) + EYE, pitch: 0, yaw: Math.atan2(t.x - camera.position.x, t.z - camera.position.z) });
    fly.enabled = false; camera.near = 0.1; camera.updateProjectionMatrix();
  } else {
    if (state.mode === "walk") {
      const fx = Math.sin(walker.yaw), fz = Math.cos(walker.yaw);
      fly.target.set(walker.x + fx * 12, walker.y - EYE, walker.z + fz * 12);
      camera.position.set(walker.x - fx * 30, walker.y + 28, walker.z - fz * 30);
    }
    fly.enabled = true; camera.near = 0.3; camera.updateProjectionMatrix(); fly.update();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  state.mode = mode;
  $("mFly").classList.toggle("on", mode === "fly"); $("mWalk").classList.toggle("on", mode === "walk");
  $("cross").style.display = mode === "walk" ? "block" : "none";
  $("modeHint").innerHTML = mode === "fly"
    ? "Kéo chuột trái: xoay · chuột phải: kéo ngang · cuộn: gần/xa · <kbd>W A S D</kbd>: lướt · bấm đúp: bay tới chỗ đó"
    : "Bấm vào hình để điều khiển chuột (<kbd>Esc</kbd> để thả) · <kbd>W A S D</kbd>: đi · giữ <kbd>Shift</kbd>: chạy · <kbd>Space</kbd>: nhìn thẳng";
}
$("mFly").onclick = () => setMode("fly"); $("mWalk").onclick = () => setMode("walk");

function goTo(x, z, look) {
  if (state.mode === "walk") { const [px, pz] = freeNear(x, z); Object.assign(walker, { x: px, z: pz, y: ground(px, pz) + EYE }); return; }
  const y = ground(x, z), off = camera.position.clone().sub(fly.target);
  if (off.length() > 120) off.setLength(120);
  fly.target.set(x, y, z); camera.position.set(x + off.x, y + Math.max(off.y, 8), z + off.z);
  if (look) { camera.position.set(...look.pos); fly.target.set(...look.look); }
  fly.update();
}

// walking: WASD on the ground, pointer-lock mouse look
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea, select")) return;
  const k = e.key.toLowerCase();
  if (k === "p") { e.preventDefault(); startPin(); return; }
  if (k === " " && state.mode === "walk") walker.pitch = 0;
  walker.keys.add(k); if (e.shiftKey) walker.keys.add("shift");
});
addEventListener("keyup", (e) => { walker.keys.delete(e.key.toLowerCase()); if (!e.shiftKey) walker.keys.delete("shift"); });
addEventListener("blur", () => walker.keys.clear());
canvas.addEventListener("click", () => { if (state.mode === "walk" && !pinning && document.pointerLockElement !== canvas) canvas.requestPointerLock(); });
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  walker.yaw -= e.movementX * 0.0025; walker.pitch = Math.max(-1.35, Math.min(1.35, walker.pitch - e.movementY * 0.0025));
});
function stepWalk(dt) {
  const K = walker.keys, f = (K.has("w") || K.has("arrowup") ? 1 : 0) - (K.has("s") || K.has("arrowdown") ? 1 : 0), s = (K.has("d") || K.has("arrowright") ? 1 : 0) - (K.has("a") || K.has("arrowleft") ? 1 : 0);
  if (f || s) {
    const sp = (K.has("shift") ? 6 : 1.6) * dt, fx = Math.sin(walker.yaw), fz = Math.cos(walker.yaw);
    const dx = (fx * f - fz * s) * sp, dz = (fz * f + fx * s) * sp;   // right of the heading = (-fz, fx)
    if (!blockedAt(walker.x + dx, walker.z + dz)) { walker.x += dx; walker.z += dz; }
    else if (!blockedAt(walker.x + dx, walker.z)) walker.x += dx;   // slide along a wall
    else if (!blockedAt(walker.x, walker.z + dz)) walker.z += dz;
  }
  const want = ground(walker.x, walker.z) + EYE;
  walker.y += (want - walker.y) * Math.min(1, dt * 12);   // the kerb step eases instead of jolting
  camera.position.set(walker.x, walker.y, walker.z);
  const cp = Math.cos(walker.pitch);
  camera.lookAt(walker.x + Math.sin(walker.yaw) * cp, walker.y + Math.sin(walker.pitch), walker.z + Math.cos(walker.yaw) * cp);
}
function stepFly(dt) {   // WASD slides the orbit across the ground, faster the higher the camera
  const K = walker.keys, f = (K.has("w") || K.has("arrowup") ? 1 : 0) - (K.has("s") || K.has("arrowdown") ? 1 : 0), s = (K.has("d") || K.has("arrowright") ? 1 : 0) - (K.has("a") || K.has("arrowleft") ? 1 : 0);
  if (f || s) {
    const dist = camera.position.distanceTo(fly.target), sp = Math.max(8, dist * 0.9) * dt * (K.has("shift") ? 3 : 1);
    const fw = fly.target.clone().sub(camera.position); fw.y = 0; fw.normalize();
    const mv = new THREE.Vector3(fw.x * f - fw.z * s, 0, fw.z * f + fw.x * s).multiplyScalar(sp);
    camera.position.add(mv); fly.target.add(mv);
    const gy = ground(fly.target.x, fly.target.z); camera.position.y += gy - fly.target.y; fly.target.y = gy;
  }
  fly.update();
  const floor = ground(camera.position.x, camera.position.z) + 1.5;   // never under the ground
  if (camera.position.y < floor) camera.position.y = floor;
  fitNear(camera.position.y - floor + 1.5);
}
// depth precision: near 0.3 m against a far plane of 1.6–17.6 km leaves cm-thin layers (road, kerb, pavement, roof caps)
// fighting from a few hundred metres up — the near plane follows the camera's height above the ground (2 %, 0.3–40 m)
function fitNear(h) {
  const n = Math.min(40, Math.max(0.3, h * 0.02));
  if (Math.abs(n - camera.near) > camera.near * 0.05) { camera.near = n; camera.updateProjectionMatrix(); }
}

// ---------- picking (double-click to fly to a point; pins) ----------
const ray = new THREE.Raycaster();
function pick(ndcX, ndcY) {
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
  const hits = ray.intersectObject(city.group, true).filter((h) => h.object.visible && visibleChain(h.object));
  const h = hits[0]; if (!h) return null;
  return { point: h.point, layer: layerName(h.object) };
}
const visibleChain = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function layerName(o) { const names = []; for (let p = o; p && p !== city.group; p = p.parent) if (p.name) names.unshift(p.name); return names.join(" › ") || o.type; }
const ndc = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; };
canvas.addEventListener("dblclick", (e) => {
  if (state.mode !== "fly") return;
  const h = pick(...ndc(e)); if (!h) return;
  const off = camera.position.clone().sub(fly.target); off.setLength(Math.min(off.length(), 60));
  fly.target.copy(h.point); camera.position.copy(h.point).add(off); fly.update();
});

// ---------- where am I: the road and the lot under a point ----------
const roadsAll = layout.roads.filter((r) => r.line?.length >= 2);
function roadAt(x, z) {
  let best = null, bd = Infinity;
  for (const r of roadsAll) for (let i = 0; i < r.line.length - 1; i++) {
    const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < bd) { bd = d; best = r; }
  }
  return best && bd < best.w / 2 + 6 ? `${best.name || best.cls} (${best.id})` : null;
}
function lotAt(x, z) {
  for (const l of layout.lots) if (l.poly && inPoly(x, z, l.poly)) return `${l.id}${l.name ? ` ${l.name}` : l.what ? ` ${l.what}` : ""}`;
  return null;
}
function inPoly(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }

// ---------- places to jump to ----------
const places = new Map();
const addPlace = (label, x, z) => { if (!places.has(label)) places.set(label, [x, z]); };
for (const b of city.bridges || []) addPlace(`Cầu: ${b.name}`, b.at[0], b.at[1]);
for (const tn of city.tunnels || []) addPlace(`Hầm: ${tn.name}`, tn.at[0], tn.at[1]);
for (const l of layout.lots) if (l.name && l.poly) { const c = l.poly.reduce((s, p) => [s[0] + p[0] / l.poly.length, s[1] + p[1] / l.poly.length], [0, 0]); addPlace(`Nơi: ${l.name}`, c[0], c[1]); }
for (const r of roadsAll) if (r.name) { const m = r.line[Math.floor(r.line.length / 2)]; if (Math.abs(m[0]) < W / 2 + 100 && Math.abs(m[1]) < D / 2 + 100) addPlace(`Phố: ${r.name}`, m[0], m[1]); }
for (const p of layout.place || []) if (p.name && p.at) addPlace(`Cửa hàng: ${p.name}`, p.at[0], p.at[1]);
addPlace("Trung tâm", 0, 0);
function fillPlaces() {
  const pinOpts = pins.map((p) => `Ghim ${p.id}: ${p.note.slice(0, 50)}`);
  $("places").innerHTML = [...pinOpts, ...places.keys()].map((k) => `<option value="${k.replace(/"/g, "&quot;")}">`).join("");
}
$("search").addEventListener("change", () => {
  const v = $("search").value, m = v.match(/^Ghim (p\d+)/);
  if (m) { const p = pins.find((x) => x.id === m[1]); if (p) showPin(p); }
  else if (places.has(v)) goTo(...places.get(v));
  $("search").value = ""; canvas.focus();
});

// ---------- layers ----------
const layerOff = new Set((q.get("hide") || "").split(",").filter(Boolean));
const layerSeen = new Set();
const matKey = new Map();   // material -> the city's material key ("~mass" = a massing stand-in); grows as tiles load
function layerKey(o) {   // a readable group: tiles (merged by material) split into real models / massing, the ground by part
  const chain = []; for (let p = o; p && p !== city.group; p = p.parent) chain.unshift(p.name || "");
  if (chain[0] === "city:traffic") return "xe lưu thông";
  if (chain[0] === "city:far") return "thành phố xa";
  if (chain[0] === "city:layout:lights") return "nhà, cây, xe, đồ vật";
  if (/^tile:/.test(chain[0])) { const m = Array.isArray(o.material) ? o.material[0] : o.material; return String(matKey.get(m) || "").includes("~mass") ? "nhà: khối giản lược" : "nhà, cây, xe, đồ vật"; }
  const leaf = chain[chain.length - 1] || o.type, all = chain.join(" ");
  if (/bridge/i.test(all)) return "cầu";
  if (/quay|deck|bollard|pier/i.test(all)) return "bến cảng, kè";
  if (/^groundTrees/.test(leaf) || all.includes("landTrees")) return "cây nền";
  if (/tufts/i.test(leaf)) return "cỏ";
  if (chain[1] === "streets") return `đường: ${leaf.split(":")[1] || leaf}`;
  if (/^water/.test(leaf)) return "nước";
  if (/horizon/.test(leaf)) return "đất/nước chân trời";
  if (/^ground(:base)?$/.test(leaf)) return "địa hình";
  return chain.slice(0, 2).filter(Boolean).join("/") || leaf;
}
function applyLayers() {
  for (const [k, m] of city.materials) if (!matKey.has(m)) matKey.set(m, k);
  let added = false;
  city.group.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh && !o.isLine && !o.isPoints) return;
    const k = layerKey(o); if (!layerSeen.has(k)) { layerSeen.add(k); added = true; }
    o.visible = !layerOff.has(k);
  });
  if (added) {
    $("layers").innerHTML = [...layerSeen].sort().map((k) => `<label><input type="checkbox" data-k="${k}"${layerOff.has(k) ? "" : " checked"}>${k}</label>`).join("");
    for (const cb of $("layers").querySelectorAll("input")) cb.onchange = () => { cb.checked ? layerOff.delete(cb.dataset.k) : layerOff.add(cb.dataset.k); applyLayers(); };
  }
}
setInterval(applyLayers, 700);   // tiles appear as the camera moves

// ---------- minimap ----------
const mini = $("mini"), mg = mini.getContext("2d"), PADM = 160, SPAN = Math.max(W, D) + PADM * 2, MS = mini.width / SPAN;
const toMini = (x, z) => [(x + SPAN / 2) * MS, (z + SPAN / 2) * MS];
const base = document.createElement("canvas"); base.width = base.height = mini.width;
{
  const g = base.getContext("2d"); g.fillStyle = "#c9c3b2"; g.fillRect(0, 0, base.width, base.height);   // north (−z) up
  const step = SPAN / 120;
  for (let i = 0; i < 120; i++) for (let j = 0; j < 120; j++) { const x = -SPAN / 2 + (i + 0.5) * step, z = -SPAN / 2 + (j + 0.5) * step; if (city.waterAt(x, z)) { g.fillStyle = "#7fa9c4"; g.fillRect(i * step * MS, j * step * MS, step * MS + 0.6, step * MS + 0.6); } }
  g.fillStyle = "#a9a596"; g.strokeStyle = "rgba(0,0,0,.15)";
  for (const l of layout.lots) if (l.poly) { g.beginPath(); l.poly.forEach((p, i) => { const [a, b] = toMini(p[0], p[1]); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill(); }
  g.strokeStyle = "#4b4f54"; g.lineCap = "round"; g.lineJoin = "round";
  for (const r of roadsAll) { g.lineWidth = Math.max(1, r.w * MS); g.beginPath(); r.line.forEach((p, i) => { const [a, b] = toMini(p[0], p[1]); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1; const [bx, bz] = toMini(-W / 2, -D / 2); g.strokeRect(bx, bz, W * MS, D * MS);
}
function drawMini() {
  mg.drawImage(base, 0, 0);
  for (const p of pins) { if (p.status === "fixed" && !$("showFixed").checked) continue; const [a, b] = toMini(p.at[0], p.at[2]); mg.fillStyle = p.status === "fixed" ? "#6fbf73" : "#e5383b"; mg.beginPath(); mg.arc(a, b, 3.2, 0, 7); mg.fill(); }
  const [cx, cz] = toMini(camera.position.x, camera.position.z), dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const ang = Math.atan2(dir.z, dir.x);
  mg.fillStyle = "rgba(255,214,90,.35)"; mg.beginPath(); mg.moveTo(cx, cz); mg.arc(cx, cz, 26, ang - 0.45, ang + 0.45); mg.closePath(); mg.fill();
  mg.fillStyle = "#ffd65a"; mg.strokeStyle = "#000"; mg.beginPath(); mg.arc(cx, cz, 4, 0, 7); mg.fill(); mg.stroke();
}
mini.addEventListener("click", (e) => { const r = mini.getBoundingClientRect(); goTo(((e.clientX - r.left) / r.width) * SPAN - SPAN / 2, ((e.clientY - r.top) / r.height) * SPAN - SPAN / 2); });

// ---------- pins ----------
let pins = [], pinning = false, pending = null;
const pinGroup = new THREE.Group(); pinGroup.name = "review-pins"; scene.add(pinGroup); noInk.push(pinGroup);
const pinTex = new Map();
function pinSprite(p) {
  const key = `${p.id}:${p.status}`;
  if (!pinTex.has(key)) {
    const c = document.createElement("canvas"); c.width = 96; c.height = 128; const g = c.getContext("2d");
    g.fillStyle = p.status === "fixed" ? "#4caf50" : "#e5383b"; g.strokeStyle = "#111"; g.lineWidth = 5;
    g.beginPath(); g.arc(48, 44, 38, Math.PI * 0.82, Math.PI * 2.18); g.lineTo(48, 124); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 30px Segoe UI, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.id.slice(1).replace(/^0+/, ""), 48, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; pinTex.set(key, t);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex.get(key), depthTest: false, sizeAttenuation: false, fog: false }));
  s.center.set(0.5, 0); s.scale.set(0.028, 0.037, 1); s.renderOrder = 999; s.position.set(...p.at); s.userData.pin = p;
  return s;
}
async function loadPins() { pins = (await (await fetch(`/api/pins/${NAME}`)).json()).pins || []; drawPins(); }
function drawPins() {
  pinGroup.clear();
  const showFixed = $("showFixed").checked, vis = pins.filter((p) => showFixed || p.status !== "fixed");
  for (const p of vis) pinGroup.add(pinSprite(p));
  const open = pins.filter((p) => p.status !== "fixed").length;
  $("pins").hidden = vis.length === 0;
  $("pinsT").textContent = `Ghim ở ${NAME}: ${open} chưa sửa${pins.length - open ? ` · ${pins.length - open} đã sửa` : ""}`;
  $("pinList").innerHTML = vis.slice().reverse().map((p) => `<div class="pin ${p.status}" data-id="${p.id}">
      ${p.thumb ? `<img src="/channel/atlas/review/${p.thumb}" data-go="${p.id}" title="Tới chỗ này">` : ""}
      <div class="t"><b>${p.id}</b> ${escapeHtml(p.note)}<div class="b"><button data-go="${p.id}">Tới</button>
      <button data-st="${p.id}">${p.status === "fixed" ? "Mở lại" : "Đã sửa"}</button><button data-del="${p.id}">Xoá</button></div></div></div>`).join("") || `<div class="hint">Chưa có ghim. Bấm <kbd>P</kbd> rồi bấm vào chỗ cần sửa.</div>`;
  for (const el of $("pinList").querySelectorAll("[data-go]")) el.onclick = () => showPin(pins.find((p) => p.id === el.dataset.go));
  for (const el of $("pinList").querySelectorAll("[data-st]")) el.onclick = async () => { const p = pins.find((x) => x.id === el.dataset.st); await api({ action: "update", id: p.id, status: p.status === "fixed" ? "open" : "fixed" }); loadPins(); };
  for (const el of $("pinList").querySelectorAll("[data-del]")) el.onclick = async () => { if (confirm(`Xoá ghim ${el.dataset.del}?`)) { await api({ action: "delete", id: el.dataset.del }); loadPins(); } };
  fillPlaces();
}
$("showFixed").onchange = drawPins;
const api = (body) => fetch(`/api/pins/${NAME}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function showPin(p) {
  if (!p) return;
  if (p.mode === "walk" && p.cam) {
    setMode("walk"); const [x, , z] = p.cam.pos; Object.assign(walker, { x, z, y: p.cam.pos[1] });
    const d = [p.cam.look[0] - x, p.cam.look[1] - p.cam.pos[1], p.cam.look[2] - z]; walker.yaw = Math.atan2(d[0], d[2]); walker.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  } else {
    setMode("fly");
    if (p.cam) { camera.position.set(...p.cam.pos); fly.target.set(...p.cam.look); } else { fly.target.set(...p.at); camera.position.set(p.at[0] - 25, p.at[1] + 20, p.at[2] + 25); }
    fly.update();
  }
  if (p.hour != null && p.hour !== state.hour) setHour(p.hour);
  if (p.weather && p.weather !== state.weather) { state.weather = p.weather; $("weather").value = p.weather; }
}
function startPin() {
  if (state.mode === "walk") { stepWalk(0); camera.updateMatrixWorld(); const h = pick(0, 0); if (h) openNote(h); return; }   // the crosshair (camera brought up to date first)
  pinning = !pinning; $("view").classList.toggle("pinning", pinning); $("pinBtn").classList.toggle("on", pinning);
}
$("pinBtn").onclick = () => startPin();
let down = null;
canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", (e) => {
  if (!pinning || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const h = pick(...ndc(e)); pinning = false; $("view").classList.remove("pinning"); $("pinBtn").classList.remove("on");
  if (h) openNote(h);
});
function openNote(h) {
  const look = state.mode === "fly" ? fly.target : new THREE.Vector3().copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10));
  const thumb = (() => { renderFrame(performance.now()); const c = document.createElement("canvas"); c.width = 480; c.height = 270; c.getContext("2d").drawImage(canvas, 0, 0, 480, 270); return c.toDataURL("image/jpeg", 0.82); })();
  const P = h.point;
  pending = {
    at: [P.x, P.y, P.z].map((v) => +v.toFixed(2)), layer: h.layer, mode: state.mode, hour: state.hour, weather: state.weather,
    cam: { pos: camera.position.toArray().map((v) => +v.toFixed(2)), look: look.toArray().map((v) => +v.toFixed(2)), fov: camera.fov },
    road: roadAt(P.x, P.z), lot: lotAt(P.x, P.z), thumb,
  };
  if (document.pointerLockElement) document.exitPointerLock();
  $("noteT").textContent = `Ghim mới · ${pending.road || pending.lot || `${P.x.toFixed(0)}, ${P.z.toFixed(0)}`}`;
  $("note").style.display = "block"; $("noteText").value = ""; $("noteText").focus();
}
$("noteCancel").onclick = () => { $("note").style.display = "none"; pending = null; canvas.focus(); };
$("noteSave").onclick = async () => {
  if (!pending) return; const note = $("noteText").value.trim(); if (!note) { $("noteText").focus(); return; }
  await api({ action: "add", pin: { ...pending, note } }); pending = null; $("note").style.display = "none"; canvas.focus(); loadPins();
};
$("noteText").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("noteSave").click(); if (e.key === "Escape") $("noteCancel").click(); });

// ---------- hour, weather, ink ----------
function clampHour(h) { return Number.isFinite(h) ? Math.max(0, Math.min(23.5, Math.round(h * 2) / 2)) : 12; }
function setHour(h) { state.hour = clampHour(h); $("hour").value = state.hour; $("hourT").textContent = `${String(Math.floor(state.hour)).padStart(2, "0")}:${state.hour % 1 ? "30" : "00"}`; }
$("hour").oninput = () => setHour(+$("hour").value);
$("weather").onchange = () => { state.weather = $("weather").value; canvas.focus(); };
$("ink").onchange = () => { state.ink = $("ink").checked; };
if ($("tshade")) { const S = city.terrainShade; $("tshade").checked = !!S && S.uniforms.uTsOn.value > 0; $("tshade").disabled = !S; $("tshade").onchange = () => { if (S) S.uniforms.uTsOn.value = $("tshade").checked ? 1 : 0; }; }
if ($("look")) { $("look").checked = state.look === "painted"; $("look").onchange = () => { const u = new URLSearchParams(location.search); if ($("look").checked) u.delete("look"); else u.set("look", "flat"); location.search = u.toString(); }; }
setHour(state.hour);

// ---------- the loop ----------
let last = performance.now(), fps = 0, hudT = 0, urlT = 0;
const preview = adaptivePreview(renderer, camera, q.get("preview") || "auto");
$("quality").value = preview.mode;
$("quality").onchange = () => {
  preview.mode = $("quality").value;
  q.set("preview", preview.mode);
  $("ink").disabled = preview.mode === "fast";
};
$("ink").disabled = preview.mode === "fast";
function renderFrame(now, interactive = false) {
  const fast = preview.update(now, !interactive);
  city.setTime?.(now / 1000);
  city.update(camera, true, fast);
  if (fast && city.paint?.tufts) city.paint.tufts.mesh.visible = false;
  else city.paint?.update(camera, now / 1000, renderer);
  sky.update(skyT(now), camera); composer.setFog?.(scene.fog.near, scene.fog.far);
  ambient?.update(now / 1000, camera, sky.stateAt?.(skyT(now))?.wind);
  if (state.ink && !fast) composer.render();
  else preview.draw(scene, fast, now);
}
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; fps = fps * 0.92 + (1 / Math.max(dt, 1e-3)) * 0.08;
  if (!flight.tick(now)) { if (state.mode === "walk") stepWalk(dt); else stepFly(dt); }
  renderFrame(now, true);
  if (now - hudT > 250) {
    hudT = now; drawMini();
    const at = state.mode === "walk" ? camera.position : fly.target, gy = ground(at.x, at.z);
    $("hud").textContent = `${NAME} · ${state.mode === "walk" ? "đi bộ" : "bay"} · ${fps.toFixed(0)} khung/s\nx ${at.x.toFixed(1)}  z ${at.z.toFixed(1)}  mặt đất ${gy.toFixed(2)} m${state.mode === "fly" ? `  · máy cao ${(camera.position.y - gy).toFixed(0)} m` : ""}\n${roadAt(at.x, at.z) || ""}${lotAt(at.x, at.z) ? `  lô ${lotAt(at.x, at.z)}` : ""}`;
  }
  if (now - urlT > 1000) {
    urlT = now; const t = state.mode === "walk" ? camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10)) : fly.target;
    const u = new URLSearchParams({ layout: NAME, mode: state.mode, cam: [...camera.position.toArray(), ...t.toArray()].map((v) => v.toFixed(1)).join(","), hour: state.hour, weather: state.weather });
    if (!state.ink) u.set("ink", "0"); if (state.look === "flat") u.set("look", "flat"); if (layerOff.size) u.set("hide", [...layerOff].join(",")); if (EXACT) u.set("exact", "1");
    for (const key of ["puddles", "blackout", "preview", "day", "outbreakHour", "traffic", "aerial"]) if (q.has(key)) u.set(key, q.get(key));
    history.replaceState(null, "", `?${u}`);
  }
  requestAnimationFrame(loop);
}
applyLayers();
await loadPins();
setMode(state.mode);
if (q.get("mode") === "walk" && q.get("cam")) { const c = q.get("cam").split(",").map(Number); Object.assign(walker, { x: c[0], z: c[2], y: c[1], yaw: Math.atan2(c[3] - c[0], c[5] - c[2]), pitch: Math.atan2(c[4] - c[1], Math.hypot(c[3] - c[0], c[5] - c[2])) }); }
if (q.get("pin")) showPin(pins.find((p) => p.id === q.get("pin")));
$("load").style.display = "none";
window.__world = { NAME, loadMs, preview, prepareRoute: (samples, options) => preparePreview(window.__world, samples, options), stats: city.stats, layers: () => [...layerSeen], city, scene, camera, fly, walker, state, renderer, renderFrame };
const flight = bindFlight(window.__world, setMode);
window.__world.flight = flight;
if (q.get("capture") !== "1") requestAnimationFrame(loop);
else renderFrame(0);

// ---------- always the newest version: reload when the layout is rewritten, a newer version appears or the kit changes ----------
// (the URL already carries the camera, so a reload comes back to the same view; a change is taken once it has been still for one
// poll, so a half-written file is never loaded; while a note is being typed the reload waits behind a button). ?live=0 = never
// (world-shot.mjs: a still must not be reloaded away while another session writes a kit model)
if (q.get("live") !== "0") {
  const stampNow = async () => { try { return await (await fetch("/api/stamp", { cache: "no-store" })).json(); } catch { return null; } };
  const key = (s) => s && JSON.stringify([s.kit, s.layouts[NAME],
    aerial ? Object.entries(s.layouts).filter(([name]) => name.startsWith(layout.city + "_")).sort()
      : EXACT ? 0 : Object.keys(s.layouts).filter((n) => n.startsWith(CUR?.base ?? NAME)).sort()]);
  let seen = key(await stampNow()), pending = null;
  const reload = () => { $("load").style.display = "flex"; $("load").textContent = "Có bản mới — đang tải lại…"; location.reload(); };
  setInterval(async () => {
    const k = key(await stampNow()); if (!k || k === seen) { pending = null; return; }
    if (pending !== k) { pending = k; return; }               // changed: wait one more poll for the write to settle
    const typing = document.activeElement?.closest?.("input[type=text], input:not([type]), textarea");
    if (!typing) return reload();
    $("ver").innerHTML = `<button id="verGo" style="width:100%">Có bản mới — bấm để tải lại</button>`; $("verGo").onclick = reload; seen = k;
  }, 3000);
}
