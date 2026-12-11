// W7 loader test page: a city layout through the H3 engine (city.js + items.js) — a still sheet (?sheet=1, used by
// `node pipeline/atlas/city-view.mjs`) or an orbit view (default). Static and read-only.
//   city.html?layout=BEL_downtown            orbit (drag / wheel; tiles switch level as you move)
//   city.html?layout=BEL_downtown&sheet=1    the test sheet: air, street, pavement with two figures holding items, hands close-up
import * as THREE from "../vendor/three.module.js";
import { OrbitControls } from "../vendor/addons/controls/OrbitControls.js";
import { makeToonGradient, makeScorchShieldTexture } from "../engine/materials.js";
import { createH3Renderer, createOutlineComposer } from "../engine/renderer.js";
import { createFigure3 } from "../engine/rig3.js";
import { applyPoseState } from "../engine/rig.js";
import { evalStandAlert } from "../engine/anim.js";
import { preloadRigAssets } from "../engine/assets.js";
import { createCity, loadCityKit, applyCityAtmosphere } from "../engine/city.js";
import { loadItemKit, makeItem, holdItem, itemLight, updateHeld } from "../engine/items.js";

const q = new URLSearchParams(location.search), NAME = q.get("layout") || "BEL_downtown", SHEET = q.get("sheet") === "1";
const err = document.getElementById("err");
const fail = (e) => { err.style.display = "block"; err.textContent = String(e?.stack || e); document.title = "error"; };
window.addEventListener("error", (e) => fail(e.error || e.message));
window.addEventListener("unhandledrejection", (e) => fail(e.reason));

const KIT = new URL("../../atlas/kit/", import.meta.url).href;
const t0 = performance.now();
const [layout, kit, items] = await Promise.all([(await fetch(`../../atlas/build/layout/${NAME}.json`)).json(), loadCityKit(KIT), loadItemKit(KIT)]);
await preloadRigAssets();
const tLoad = performance.now() - t0;

const canvas = document.createElement("canvas");
const renderer = createH3Renderer(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.3, 2000);
const noInk = [];
const composer = createOutlineComposer(renderer, scene, camera, { excludeFromOutline: noInk, inkStrength: 1 });
const toonGrad = makeToonGradient();
applyCityAtmosphere(scene, camera, layout.terrain ? { near: 1200, far: 16000 } : { near: 330, far: 1450 });   // W6: with terrain the hills and the sea read further
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d949a, 1.15));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
const sc = sun.shadow.camera; sc.left = -120; sc.right = 120; sc.top = 120; sc.bottom = -120; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix();
scene.add(sun, sun.target);
let sunY = 0;
const sunAt = (x, z) => { sun.position.set(x - 120, sunY + 200, z + 140); sun.target.position.set(x, sunY, z); sun.target.updateMatrixWorld(); };

const t1 = performance.now();
const city = createCity({ layout, kit, toonGrad, noInk });
scene.add(city.group);
// debug: ?hide=<regex> hides every mesh whose name matches (find which layer draws a stray shape); tiles are hidden as they load
if (q.get("hide")) { const re = new RegExp(q.get("hide")); const hide = () => city.group.traverse((o) => { if (o.isMesh && re.test(o.name)) o.visible = false; }); hide(); setInterval(hide, 200); city.hideRe = re; }
city.prepare();
const tFar = performance.now() - t1;

// two figures on the pavement of the arterial nearest the centre, holding items
const spot = city.pavementSpot({ near: [0, 0] }) || (() => {
  const tn = (city.tunnels || [])[0];
  if (tn) return { pos: [tn.at[0] + tn.t[0] * 35, tn.at[1] + tn.t[1] * 35], dir: tn.t, centre: tn.at, road: { name: tn.name } };
  const r0 = (layout.roads || [])[0];
  const p0 = r0?.line?.[0] || [0, 0], p1 = r0?.line?.[1] || [0, 10];
  const d = [p1[0] - p0[0], p1[1] - p0[1]], l = Math.hypot(...d) || 1;
  return { pos: p0, dir: [d[0] / l, d[1] / l], centre: [p0[0] + 2, p0[1]], road: r0 || { name: 'road' } };
})();
const shared = { toonGrad, inkMat: new THREE.MeshBasicMaterial({ color: 0x0b0d10 }), scorchShieldTex: makeScorchShieldTexture() };
const figs = [];
const heading = Math.atan2(spot.dir[0], spot.dir[1]);
const report = { items: [] };
const across = [spot.pos[0] - spot.centre[0], spot.pos[1] - spot.centre[1]], al = Math.hypot(...across) || 1; across[0] /= al; across[1] /= al;   // out from the road
function figureAt(offset, side, cfg, hold) {
  const f = createFigure3({ height: 1.0, rig: "d", ...cfg }, shared);
  applyPoseState(f, evalStandAlert(0.4, { calmBreath: true }));
  const p = [spot.pos[0] + spot.dir[0] * offset + across[0] * side, spot.pos[1] + spot.dir[1] * offset + across[1] * side];
  f.root.position.set(p[0], city.surfaceAt(p[0], p[1]), p[1]); f.root.rotation.y = heading; scene.add(f.root);
  f.root.updateMatrixWorld(true);
  for (const [hand, id, params, extra] of hold) {
    try { const it = makeItem(items, id, { params, toonGrad }); holdItem(f, it, { hand, ...extra }); if (params.on) itemLight(it, { noInk }); report.items.push(`${id}:${hand} ok`); }
    catch (e) { report.items.push(`${id}:${hand} FAILED ${e.message}`); }
  }
  updateHeld(f);
  figs.push(f); return f;
}
figureAt(0, 0, { hair: "short" }, [["R", "flashlight", { variant: "handheld", on: true, seed: 3 }], ["L", "bag", { variant: "carrier", state: "full", fill: 0.75, seed: 3 }]]);
figureAt(1.3, 0.9, {}, [["R", "shotgun", { variant: "pump", seed: 1 }]]);

const info = {
  layout: NAME, size_m: layout.size_m, load_ms: Math.round(tLoad), far_build_ms: Math.round(tFar), tiles: city.stats.tiles,
  placements: city.stats.placements, massing: city.stats.massing, colliders: city.colliders.length, anchors: city.anchors.length,
  missing: city.stats.missing, spot: { road: spot.road.name || spot.road.cls, pos: spot.pos.map((v) => +v.toFixed(1)) },
  figures_blocked: figs.map((f) => !!city.blocked(f.root.position.x, f.root.position.z, 0)), items: report.items,
};
window.__info = info;

if (!SHEET) {
  canvas.style.width = "100%"; document.getElementById("sheet").appendChild(canvas);
  camera.position.set(spot.pos[0] - 60, 45, spot.pos[1] + 70);
  const controls = new OrbitControls(camera, canvas); controls.target.set(spot.pos[0], 2, spot.pos[1]); controls.update();
  const loop = () => { city.update(camera); sunAt(controls.target.x, controls.target.z); composer.render(); requestAnimationFrame(loop); };
  loop();
  document.getElementById("sub").textContent = JSON.stringify(info);
} else {
  const sheet = document.getElementById("sheet");
  const shot = (pos, look, fov, title, w = 1180) => {
    camera.fov = fov; camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix();
    const t = performance.now(); city.update(camera); const tb = performance.now() - t;
    if (city.hideRe) city.group.traverse((o) => { if (o.isMesh && city.hideRe.test(o.name)) o.visible = false; });
    sunAt(look[0], look[2]); composer.render();
    const f = document.createElement("figure"); f.style.width = w + "px";
    f.innerHTML = `<img src="${canvas.toDataURL("image/jpeg", 0.92)}" width="${w}" height="${Math.round((w * 9) / 16)}"><figcaption>${title} · built ${Math.round(tb)} ms · tiles near/mid/far ${city.stats.built.join("/")}</figcaption>`;
    return f;
  };
  const row = (t) => { const h = document.createElement("h2"); h.textContent = t; sheet.appendChild(h); const r = document.createElement("div"); r.className = "row"; sheet.appendChild(r); return r; };
  const [sx, sz] = spot.pos, [dx, dz] = spot.dir, [cx, cz] = spot.centre, [vx, vz] = across, hw = spot.road.w / 2, gy = spot.y || 0; sunY = gy;
  let r = row("From the air — the whole area (fog hides the edge)");
  r.appendChild(shot([-layout.size_m[0] * 0.55, 380 + gy, layout.size_m[1] * 0.75], [0, gy, 0], 38, "oblique, from the south-west"));
  const back = alongRoad(spot.road.line, spot.centre, -46);
  r.appendChild(shot([back[0] + across[0] * 4, 13 + city.surfaceAt(back[0], back[1]), back[1] + across[1] * 4], [sx, 1 + gy, sz], 34, "down the street of the test figures (camera over the road)"));
  r = row("At street level");
  r.appendChild(shot([sx - dx * 9 - vx * 0.6, 1.65 + gy, sz - dz * 9 - vz * 0.6], [sx + dx * 60 - vx * 3, 4 + gy, sz + dz * 60 - vz * 3], 50, `eye level on the pavement of ${spot.road.name || "a " + spot.road.cls + " street"}`));
  r.appendChild(shot([cx - vx * (hw - 1.5) - dx * 3, 1.7 + gy, cz - vz * (hw - 1.5) - dz * 3], [sx + dx * 0.6, 1.0 + gy, sz + dz * 0.6], 42, "the two figures from the far pavement"));
  r = row("The items in the hands (grip check)");
  const f0 = figs[0].root.position, f1 = figs[1].root.position;
  r.appendChild(shot([f0.x + Math.sin(heading + 1.1) * 2.2, 1.25 + f0.y, f0.z + Math.cos(heading + 1.1) * 2.2], [f0.x, 0.9 + f0.y, f0.z], 30, "figure 1: torch (on) right, bag left"));
  r.appendChild(shot([f1.x + Math.sin(heading - 1.1) * 2.4, 1.25 + f1.y, f1.z + Math.cos(heading - 1.1) * 2.4], [f1.x, 0.9 + f1.y, f1.z], 30, "figure 2: shotgun right, axe left"));
  // W6: the ground — the nearest water from the street, and the land to the horizon
  if (layout.terrain) {
    let wet = null;
    for (let z = -layout.size_m[1] / 2; z <= layout.size_m[1] / 2; z += 40) for (let x = -layout.size_m[0] / 2; x <= layout.size_m[0] / 2; x += 40) {
      if (city.waterAt(x, z) && (!wet || Math.hypot(x, z) < Math.hypot(...wet))) wet = [x, z];
    }
    r = row("The ground (W6) — the water's edge and the land round the city");
    if (wet) {   // stand on the land 35 m back from the water, look across it (close enough to read the quay foot and its foam)
      const L = Math.hypot(...wet) || 1, ux = -wet[0] / L, uz = -wet[1] / L;
      let lx = wet[0], lz = wet[1]; for (let k = 0; k < 60 && city.waterAt(lx, lz); k++) { lx += ux * 10; lz += uz * 10; }
      // a camera never stands inside a building (the colliders, 3 m margin) or over the water
      const inside = (x, z) => city.waterAt(x, z) || city.colliders.some((c) => {
        const dx = x - c.center[0], dz = z - c.center[1], cs = Math.cos(c.rot || 0), sn = Math.sin(c.rot || 0);
        return Math.abs(dx * cs - dz * sn) < c.half[0] + 3 && Math.abs(dx * sn + dz * cs) < c.half[1] + 3;
      });
      const clearAt = (cands) => cands.find(([x, z]) => !inside(x, z)) || cands[0];
      const back = [35, 25, 50, 15, 70].map((d) => [lx + ux * d, lz + uz * d]);
      const [px, pz] = clearAt(back), py = city.surfaceAt(px, pz), lvl = city.waterAt(wet[0], wet[1]).level;
      r.appendChild(shot([px, py + 8, pz], [lx - ux * 70, lvl, lz - uz * 70], 50, `the water's edge (${city.waterAt(wet[0], wet[1]).kind})`));
      const along = [];
      for (const t of [60, -60, 110, -110, 30, -30, 160, -160]) for (const d of [12, 20, 6, 30]) along.push([lx + uz * t + ux * d, lz - ux * t + uz * d, t]);
      const [qx, qz, t] = clearAt(along), sg = Math.sign(t) || 1;
      r.appendChild(shot([qx, 3 + city.surfaceAt(qx, qz), qz], [lx - sg * uz * 60 - ux * 20, lvl + 0.5, lz + sg * ux * 60 - uz * 20], 40, "along the shore, low"));
    }
    r = row("The land beyond the city");
    r.appendChild(shot([layout.size_m[0] * 0.5, 650 + gy, layout.size_m[1] * 0.9], [-layout.size_m[0] * 0.8, gy, -layout.size_m[1] * 1.6], 42, "high, toward the land beyond the city"));
    // the same with a long, clear view (a mountain town's establishing shot): fog out to 30 km
    const f0 = [scene.fog.near, scene.fog.far, camera.near, camera.far];
    scene.fog.near = 6000; scene.fog.far = 30000; camera.near = 2; camera.far = 33000;
    r.appendChild(shot([layout.size_m[0] * 0.5, 650 + gy, layout.size_m[1] * 0.9], [-layout.size_m[0] * 0.8, gy + 120, -layout.size_m[1] * 6], 42, "the same, clear air (fog 30 km): hills and mountains"));
    [scene.fog.near, scene.fog.far, camera.near, camera.far] = f0;
    const tuns = (city.tunnels || []).slice().sort((a, b) => Math.hypot(...a.at) - Math.hypot(...b.at)).slice(0, 4);
    if (tuns.length) {
      r = row("Tunnels");
      for (const tn of tuns) {
        const cx = tn.at[0] + tn.t[0] * 48, cz = tn.at[1] + tn.t[1] * 48;
        const cy = Math.max(city.surfaceAt(cx, cz) + 5.5, tn.y + 8.5);
        if (r.children.length >= 2) r = row("Tunnels (more)");
        r.appendChild(shot([cx, cy, cz], [tn.at[0] - tn.t[0] * 14, tn.y + 2.5, tn.at[1] - tn.t[1] * 14], 45, `${tn.name} — ${tn.kind}, ${tn.len} m`));
      }
    }
    // bridges: the nearest four, each from the side and a little above, its whole span in frame
    const brs = (city.bridges || []).slice().sort((a, b) => Math.hypot(...a.at) - Math.hypot(...b.at)).slice(0, 4);
    if (brs.length) {
      r = row("Bridges");
      for (const b of brs) {
        const D = Math.min(1800, Math.max(110, b.len * 0.75)), nx = -b.t[1], nz = b.t[0];
        const cx = b.at[0] + nx * D + b.t[0] * D * 0.35, cz = b.at[1] + nz * D + b.t[1] * D * 0.35;
        const cy = Math.max(city.surfaceAt(cx, cz) + 6, b.y + Math.max(25, D * 0.3));
        if (r.children.length >= 2) r = row("Bridges (more)");
        r.appendChild(shot([cx, cy, cz], [b.at[0], b.y + Math.min(25, b.len * 0.04), b.at[1]], 45, `${b.name} — ${b.kind}, ${b.len} m over the water`));
      }
    }
    // kit bridges (docs/bridges.md step 4): on foot — the sidewalk at eye level, the road along the deck, the span from the quay
    const kits = brs.filter((b) => b.kit && b.half).slice(0, 2);
    for (const b of kits) {
      r = row(`On ${b.name} (${b.kind})`);
      const nx = -b.t[1], nz = b.t[0], sw = b.half + 1.4, P = (u, v) => [b.at[0] + b.t[0] * u + nx * v, b.at[1] + b.t[1] * u + nz * v];
      const H = (q) => (city.walkAt?.(q[0], q[1]) ?? city.surfaceAt(q[0], q[1]));
      const u0 = -Math.min(b.len * 0.35, 90), e = P(u0, sw), f = P(u0 + 60, sw * 0.7);
      r.appendChild(shot([e[0], H(e) + 1.6, e[1]], [f[0], H(f) + 1.4, f[1]], 55, "on the sidewalk, eye level, walking across"));
      const m = P(-25, 0), m2 = P(60, 0);
      r.appendChild(shot([m[0], H(m) + 1.7, m[1]], [m2[0], H(m2) + 1.0, m2[1]], 60, "mid-span, along the road"));
      const lvl = city.waterAt(b.at[0], b.at[1])?.level ?? b.y - 10;
      let q = P(b.len / 2 + 14, -sw - 18);
      for (const [u, v] of [[b.len / 2 + 14, -sw - 18], [b.len / 2 + 8, sw + 22], [-b.len / 2 - 14, -sw - 18], [-b.len / 2 - 8, sw + 22]]) { const c = P(u, v), w = city.waterAt(c[0], c[1]); if (!w || city.surfaceAt(c[0], c[1]) > w.level + 0.3) { q = c; break; } }
      const qy = (city.surfaceUnder ?? city.surfaceAt)(q[0], q[1]) + 1.7, mid = P(0, 0);
      r = row(`Under ${b.name}`);   // a row holds two shots
      r.appendChild(shot([q[0], qy, q[1]], [mid[0], (lvl + b.y) / 2, mid[1]], 62, "from the quay, under the span"));
    }
    Object.assign(info, { ground: city.groundStats, stageY: city.stageY, water_near: wet, bridge_kit: city.bridgeStats, tunnels: city.tunnels?.length || 0 });
  }
  Object.assign(info, { built: city.stats.built, tris: city.stats.tris });
  document.getElementById("title").textContent = `H3 city loader test — ${NAME}`;
  document.getElementById("sub").textContent = JSON.stringify(info);
}
document.title = "done";
// a point `dist` metres along a polyline from its point nearest `from` (negative = backwards), following the bends
function alongRoad(line, from, dist) {
  let bi = 0, bd = Infinity; line.forEach((p, i) => { const d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d < bd) { bd = d; bi = i; } });
  let pos = from, i = bi, left = Math.abs(dist), step = dist < 0 ? -1 : 1;
  while (left > 0) { const j = i + step; if (j < 0 || j >= line.length) break; const q = line[j], l = Math.hypot(q[0] - pos[0], q[1] - pos[1]); if (l >= left) return [pos[0] + ((q[0] - pos[0]) * left) / l, pos[1] + ((q[1] - pos[1]) * left) / l]; left -= l; pos = q; i = j; }
  return pos;
}
