// FX gate (docs/h3-fx-roadmap.md F0): the shape of every scene.fx event and the particle budget of the stage.
//   FX_SCHEMA         unknown kind, a missing / bad `t` or `at`, `until` before `t`, an unknown actor, a size out of range
//   FX_POOL_OVERFLOW  more particles in one pool than the stage can draw smoothly (caps below) — fewer / shorter events
//   FX_ANCHORS_FULL   more burning body parts than the anchor slots (48): the rest burn without flames (warning)
// Runs the real fx-scene.js in node on the compiled tracks (burning bodies get stand-in bones), so the counts are exact.
//   node pipeline/h3/fx-check.mjs <episodeDir>       (validate.mjs runs it when scene.fx / a burn exists)
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

import { COLLAPSE_KINDS } from "../../channel/h3/engine/fx-collapse.js";
export const FX_KINDS = {
  fire: ["at", "t"],
  smoke: ["at", "t"],
  explosion: ["at", "t"],
  burn: ["actor", "t"],
  glass: [], // at | prefab, and t | by (checked below)
  door_blast: ["prefab", "t"],
  wall_break: ["prefab"], // t | hits
  boards: ["at"], // t | hits
  grenade: ["t", "to"], // by | from (fx-expand.js)
  molotov: ["t", "to"], // by | from
  fuel_sheet: ["t"], // at + r | poly
  room_smoke: ["box"], // cluster 2 (fx-expand.js)
  smoke_grenade: ["t", "to"], // by | from
  tear_gas: ["t", "to"], // by | from
  dust_wave: ["t"], // at | line
  motes: ["box"],
  steam: ["at"],
  // F8: water vs fire (channel/h3/engine/fx-water.js)
  spray: [], // by | from
  hose: [], // by | from | vehicle
  water_cannon: [], // vehicle | from
  sprinkler: [], // heads | box
  douse: [], // at | target | fire | by
  // cluster 3 (F7): what happens to a vehicle of scene.vehicles
  car_crash: ["vehicle", "t"],
  car_fire: ["vehicle", "t"],
  car_blast: ["vehicle", "t"],
  car_tip: ["vehicle", "t"],
  scrape_sparks: ["vehicle", "t"],
  tank_fire: ["vehicle", "t"],
  cannon_fire: ["vehicle", "t"],
  apc_fire: ["vehicle", "t"],
  turret_fire: ["vehicle", "t"],
  downwash: ["t"],
  // cluster 4 (F6): big structures (channel/h3/engine/fx-collapse.js)
  roof_fold: ["at", "t"],
  beam_fall: ["at", "t"],
  facade_fold: ["at", "t"],
  stack_fall: ["at", "t"],
  collapse: ["at", "t"],
};
export const FX_CAPS = { ball: 4000, flame: 24000, smoke: 8000, dust: 3000, spark: 3000, ember: 4000, water: 12000, debris: 600 };

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

export async function fxCheck({ world, cast, scene }) {
  const errors = [], warnings = [];
  const fx = scene.fx;
  const burnContacts = (scene.contacts || []).filter((c) => c?.kind === "burn");
  if (fx == null && !burnContacts.length) return { errors, warnings, stats: null };
  if (fx != null && !Array.isArray(fx)) return { errors: ["[FX_SCHEMA] scene.fx must be an array"], warnings, stats: null };
  const dur = Number(scene.duration) || 0;
  const castIds = new Set(Array.isArray(cast.actors) ? cast.actors.map((a) => a.id) : Object.keys(cast.actors || {}));
  const prefabIds = new Set((world.prefabs || []).map((p) => p?.id).filter(Boolean));
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  (fx || []).forEach((e, i) => {
    const tag = `[FX_SCHEMA] scene.fx[${i}]${e?.kind ? ` (${e.kind})` : ""}`;
    if (!e || !FX_KINDS[e.kind]) return errors.push(`${tag}: unknown kind "${e?.kind}". Valid: ${Object.keys(FX_KINDS).join(", ")}`);
    for (const k of FX_KINDS[e.kind]) if (e[k] == null) errors.push(`${tag}: missing "${k}"`);
    if (e.t != null && (!num(e.t) || e.t < 0 || (dur && e.t > dur))) errors.push(`${tag}: t=${e.t} outside the scene (0–${dur})`);
    if (e.until != null && !(num(e.until) && e.until > (e.t ?? 0))) errors.push(`${tag}: until=${e.until} must be after t=${e.t}`);
    if (e.at != null) {
      if (Array.isArray(e.at)) {
        if (!(e.at.length === 2 || e.at.length === 3) || !e.at.every(num)) errors.push(`${tag}: at must be [x, z] or [x, y, z] (got ${JSON.stringify(e.at)})`);
      } else if (typeof e.at === "object") {
        if (!castIds.has(e.at.actor)) errors.push(`${tag}: at.actor "${e.at.actor}" is not in cast.json`);
      } else errors.push(`${tag}: at must be [x, z], [x, y, z] or { actor, dx, dy, dz }`);
    }
    if (e.kind === "glass") {
      if (e.at == null && !e.prefab) errors.push(`${tag}: needs "at" (a free pane) or "prefab" (that prefab's glass)`);
      const anyBlast = fx.some((x) => x.kind === "explosion" && x.glass !== false);
      if (e.t == null && !e.by && (e.blast === false || !anyBlast)) errors.push(`${tag}: needs "t", "by" (the actor who goes through it) or an explosion in reach`);
      if (e.skylight && !(Array.isArray(e.at) && e.at.length >= 3)) errors.push(`${tag}: a skylight needs at: [x, y, z]`);
      if (e.by && !castIds.has(e.by)) errors.push(`${tag}: by "${e.by}" is not in cast.json`);
    }
    if ((e.kind === "wall_break" || e.kind === "boards") && e.t == null && !(Array.isArray(e.hits) && e.hits.length)) errors.push(`${tag}: needs "t" or "hits"`);
    if (Array.isArray(e.hits) && !e.hits.every((h) => num(h) && h >= 0 && (!dur || h <= dur))) errors.push(`${tag}: hits must be times inside the scene`);
    if (e.box != null && !(Array.isArray(e.box) && e.box.length === 4 && e.box.every(num) && e.box[0] !== e.box[2] && e.box[1] !== e.box[3])) errors.push(`${tag}: box must be [x0, z0, x1, z1] (a non-empty area)`);
    if (e.kind === "room_smoke") {
      if (e.ceil != null && !(num(e.ceil) && e.ceil >= 1.6 && e.ceil <= 12)) errors.push(`${tag}: ceil ${e.ceil} out of range (1.6–12)`);
      if (e.low != null && !(num(e.low) && e.low >= 0 && e.low < (e.ceil ?? 2.8))) errors.push(`${tag}: low ${e.low} must be under the ceiling (${e.ceil ?? 2.8})`);
      if (e.from != null && !(Array.isArray(e.from) && e.from.length === 2 && e.from.every(num))) errors.push(`${tag}: from must be [x, z]`);
      if (e.clear && !(num(e.clear.t) && e.clear.t >= (e.t ?? 0))) errors.push(`${tag}: clear.t must be a time after t`);
    }
    if (e.kind === "dust_wave") {
      if (e.at == null && !(Array.isArray(e.line) && e.line.length === 2 && e.line.every((p) => Array.isArray(p) && p.length === 2 && p.every(num)))) errors.push(`${tag}: needs "at" (a ring) or "line": [[x, z], [x, z]] (a front)`);
      if (e.r != null && !(num(e.r) && e.r >= 0.5 && e.r <= 30)) errors.push(`${tag}: r ${e.r} out of range (0.5–30)`);
    }
    if (e.kind === "motes" && e.type != null && !["ash", "dust", "embers"].includes(e.type)) errors.push(`${tag}: type "${e.type}" — ash | dust | embers`);
    if (e.kind === "grenade" || e.kind === "molotov" || e.kind === "smoke_grenade" || e.kind === "tear_gas") {
      if (!e.by && !Array.isArray(e.from)) errors.push(`${tag}: needs "by" (the thrower) or "from": [x, y, z]`);
      if (e.by && !castIds.has(e.by)) errors.push(`${tag}: by "${e.by}" is not in cast.json`);
      if (!(Array.isArray(e.to) && e.to.length === 2 && e.to.every(num))) errors.push(`${tag}: to must be [x, z]`);
      if (e.by && e.t != null && e.t < 0.52) errors.push(`${tag}: t=${e.t} is the release — the throw_lob wind-up needs t ≥ 0.52`);
      if (e.kind !== "molotov" && e.fuse != null && !(num(e.fuse) && e.fuse >= 0.3 && e.fuse <= 8)) errors.push(`${tag}: fuse ${e.fuse} out of range (0.3–8)`);
      if ((e.kind === "smoke_grenade" || e.kind === "tear_gas") && e.spread != null && !(num(e.spread) && e.spread >= 1 && e.spread <= 12)) errors.push(`${tag}: spread ${e.spread} out of range (1–12)`);
    }
    if (e.kind === "fuel_sheet") {
      if (e.at == null && e.poly == null) errors.push(`${tag}: needs "at" (+ r) or "poly"`);
      if (e.poly != null && !(Array.isArray(e.poly) && e.poly.length >= 3 && e.poly.every((p) => Array.isArray(p) && p.length === 2 && p.every(num)))) errors.push(`${tag}: poly must be ≥ 3 points [x, z]`);
      if (e.poly == null && e.r != null && !(num(e.r) && e.r >= 0.3 && e.r <= 8)) errors.push(`${tag}: r ${e.r} out of range (0.3–8)`);
      if (e.ignite && e.ignite.t != null && !(num(e.ignite.t) && e.ignite.t >= (e.t ?? 0))) errors.push(`${tag}: ignite.t must be ≥ t`);
    }
    if (/^car_|^scrape_sparks$/.test(e.kind || "")) {
      const v = (scene.vehicles || []).find((x) => x && x.id === e.vehicle);
      if (!v) errors.push(`${tag}: vehicle "${e.vehicle}" is not in scene.vehicles`);
      else if (!v.model && e.kind !== "scrape_sparks") warnings.push(`${tag}: vehicle "${e.vehicle}" has no City Kit model — states / parts need one`);
      if (e.kind === "car_tip" && e.side != null && !["left", "right"].includes(e.side)) errors.push(`${tag}: side "${e.side}" — left | right`);
      if (e.kind === "car_blast" && e.flip && typeof e.flip === "object" && e.flip.side != null && !["left", "right"].includes(e.flip.side)) errors.push(`${tag}: flip.side "${e.flip.side}" — left | right`);
      if (e.kind === "car_fire" && e.fire != null && !(num(e.fire) && e.fire >= 0 && e.fire <= 30)) errors.push(`${tag}: fire ${e.fire} out of range (0–30 s after t)`);
      if (e.until != null && !(num(e.until) && e.until > (e.t ?? 0))) errors.push(`${tag}: until must be > t`);
      const blasts = (fx || []).filter((x) => x && x.kind === "car_blast" && x.vehicle === e.vehicle);
      if (e.kind === "car_blast" && blasts.length > 1 && blasts[0] !== e) errors.push(`${tag}: a second car_blast on "${e.vehicle}" — a tank goes once`);
      if (e.kind === "car_tip" && blasts.some((b) => (b.t ?? 0) < (e.t ?? 0))) errors.push(`${tag}: tips after its car_blast — the blast already turned it over`);
    }
    if (e.kind === "spray" || e.kind === "hose") {
      if (!e.by && !Array.isArray(e.from)) errors.push(`${tag}: needs "by" (actor) or "from": [x, y, z]`);
      if (e.by && !castIds.has(e.by)) errors.push(`${tag}: by "${e.by}" is not in cast.json`);
      if (e.kind === "spray" && e.agent != null && !["powder", "co2"].includes(e.agent)) errors.push(`${tag}: agent "${e.agent}" — powder | co2`);
      if (e.vehicle && !(scene.vehicles || []).some((x) => x && x.id === e.vehicle)) errors.push(`${tag}: vehicle "${e.vehicle}" is not in scene.vehicles`);
    }
    if (e.kind === "water_cannon") {
      if (!e.vehicle && !Array.isArray(e.from)) errors.push(`${tag}: needs "vehicle" or "from": [x, y, z]`);
      if (e.vehicle && !(scene.vehicles || []).some((x) => x && x.id === e.vehicle)) errors.push(`${tag}: vehicle "${e.vehicle}" is not in scene.vehicles`);
    }
    if (/^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind)) {
      if (e.vehicle && !(scene.vehicles || []).some((x) => x && x.id === e.vehicle)) errors.push(`${tag}: vehicle "${e.vehicle}" is not in scene.vehicles`);
      if (e.bursts != null && (!num(e.bursts) || e.bursts < 1)) errors.push(`${tag}: bursts must be >= 1`);
      if (e.rate != null && (!num(e.rate) || e.rate <= 0)) errors.push(`${tag}: rate must be > 0`);
    }
    if (e.kind === "sprinkler") {
      if (!Array.isArray(e.heads) && !e.box) errors.push(`${tag}: needs "heads" (array of [x, y, z]) or "box"`);
      if (Array.isArray(e.heads) && !e.heads.length) errors.push(`${tag}: heads must not be empty`);
      if (e.r != null && !(num(e.r) && e.r >= 0.3 && e.r <= 15)) errors.push(`${tag}: r ${e.r} out of range (0.3–15)`);
    }
    if (e.kind === "douse") {
      if (!e.target && !e.at && !e.fire && !e.by) errors.push(`${tag}: needs "target", "at", "fire", or "by"`);
      if (e.by && !castIds.has(e.by)) errors.push(`${tag}: by "${e.by}" is not in cast.json`);
      if (e.with != null && !["water", "dirt", "stomp", "blanket"].includes(e.with)) errors.push(`${tag}: with "${e.with}" — water | dirt | stomp | blanket`);
    }
    if (e.kind === "burn" && e.actor && !castIds.has(e.actor)) errors.push(`${tag}: actor "${e.actor}" is not in cast.json`);
    if (COLLAPSE_KINDS.includes(e.kind)) {
      const MODES = { roof_fold: ["v", "pancake", "lean"], collapse: ["pancake", "lean", "span"] };
      if (e.mode != null && MODES[e.kind] && !MODES[e.kind].includes(e.mode)) errors.push(`${tag}: mode "${e.mode}" — ${MODES[e.kind].join(" | ")}`);
      if (e.kind === "beam_fall" && !(Array.isArray(e.at) && e.at.length === 3)) errors.push(`${tag}: at must be [x, y, z] (the beam's middle, up in the air)`);
      if (e.kind === "beam_fall" && e.pivot != null && !["a", "b"].includes(e.pivot)) errors.push(`${tag}: pivot "${e.pivot}" — a | b | none`);
      if (e.kind === "stack_fall" && e.size != null && !(Array.isArray(e.size) && e.size.length === 3 && e.size.every(num))) errors.push(`${tag}: size must be [thick, tall, wide]`);
      if (e.side != null && ![1, -1].includes(e.side)) errors.push(`${tag}: side ${e.side} — 1 | -1`);
      for (const k of ["w", "d", "h", "len"]) if (e[k] != null && !(num(e[k]) && e[k] > 0.3 && e[k] <= 60)) errors.push(`${tag}: ${k} ${e[k]} out of range (0.3–60 m)`);
    }
    if (e.kind !== "stack_fall" && e.size != null && !(num(e.size) && e.size >= 0.2 && e.size <= 4)) errors.push(`${tag}: size ${e.size} out of range (0.2–4)`);
    if ((e.kind === "door_blast" || e.kind === "wall_break") && e.prefab && !prefabIds.has(e.prefab)) errors.push(`${tag}: prefab "${e.prefab}" is not in world.prefabs`);
    if (e.kind === "door_blast" && e.prefab && prefabIds.has(e.prefab)) {
      const pf = world.prefabs.find((p) => p.id === e.prefab);
      if (pf.type !== "hinged_door") errors.push(`${tag}: prefab "${e.prefab}" is a ${pf.type}, door_blast needs a hinged_door`);
    }
    if (e.kind === "wall_break" && e.prefab && prefabIds.has(e.prefab)) {
      const pf = world.prefabs.find((p) => p.id === e.prefab);
      if (pf.type !== "wall_box") errors.push(`${tag}: prefab "${e.prefab}" is a ${pf.type}, wall_break needs a wall_box`);
    }
  });
  for (const c of burnContacts) if (!castIds.has(c.actor)) errors.push(`[FX_SCHEMA] burn contact at t=${c.t}: actor "${c.actor}" is not in cast.json`);
  if (errors.length) return { errors, warnings, stats: null };

  // ---- the budget: build the stage's FX in node (no GL) and count
  const THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);
  await imp("clips/index.js");
  if ((scene.vehicles || []).some((v) => v?.model)) {
    const { prepareVehicles } = await imp("vehicle-geo.js");
    await prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/");
  }
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { createFxScene } = await imp("fx-scene.js");
  const { checkFireUnderWater } = await imp("fx-water.js");
  const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
  let tracks = new Map();
  try {
    tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
  } catch (err) {
    warnings.push(`[FX] tracks did not compile in node (${err.message}) — burning bodies not counted`);
  }
  const waterCheck = checkFireUnderWater({
    fx: scene.fx || [], world, sceneSpec: scene,
    actorsAt: (t) => entries.filter(([id]) => tracks.get(id)).map(([id, cfg]) => ({ id, ...rootAt(tracks.get(id), t), cfg })),
    vehicles: scene.vehicles,
  });
  errors.push(...waterCheck.errors);
  warnings.push(...waterCheck.warnings);
  // stand-in bodies: the bones the burn anchors read, and one mesh to char
  const figures = new Map();
  for (const [id] of entries) {
    const root = new THREE.Object3D();
    const f = { root };
    for (const n of ["head", "shoulderL", "shoulderR", "hipL", "hipR"]) root.add((f[n] = new THREE.Object3D()));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial()));
    figures.set(id, f);
  }
  // stand-in prefabs for the breakables (wall_box / hinged_door, same shapes as prefabs.js; no textures in node)
  const prefabs = new Map(), glassMat = new THREE.MeshBasicMaterial();
  const three = new THREE.Scene();
  for (const sp of world.prefabs || []) {
    if (!sp?.id) continue;
    if (sp.type === "wall_box") {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...sp.size), new THREE.MeshStandardMaterial());
      mesh.position.set(...sp.pos);
      three.add(mesh);
      prefabs.set(sp.id, { mesh, objects: [mesh] });
    } else if (sp.type === "hinged_door") {
      const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
      const w = sp.width ?? 1.15, h = sp.height ?? 2.24, th = sp.thickness ?? 0.08;
      const ax = sp.alignX ?? (sp.hinge === "right" ? -1 : 1);
      const oriented = Boolean(sp.pos || sp.rotY != null || sp.wall);
      const rotY = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : 0;
      const piv = new THREE.Group();
      if (oriented) {
        const [gx, gy, gz] = sp.pos || sp.pivot || [0, 0, 0];
        const lpx = sp.pos ? -ax * w * 0.5 : 0;
        piv.position.set(gx + lpx * Math.cos(rotY), gy, gz - lpx * Math.sin(rotY));
        piv.rotation.y = rotY + (sp.baseAngle ?? 0);
      } else {
        piv.position.set(...(sp.pivot || [0, 0, 0]));
        piv.rotation.y = sp.baseAngle ?? -0.28;
      }
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, th), new THREE.MeshStandardMaterial());
      leaf.position.set(ax * w * 0.5, h * 0.5, 0);
      if (sp.glass) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), glassMat);
        win.position.set(0.15, 0.42, th * 0.5 + 0.012);
        leaf.add(win);
      }
      piv.add(leaf);
      three.add(piv);
      prefabs.set(sp.id, { group: piv, leaf, objects: [piv] });
    }
  }
  let crowdSim = null;
  if (Array.isArray(scene.crowds) && scene.crowds.length) {
    const { compileCrowds } = await imp("crowd-sim.js");
    const { rootAt } = await imp("motion-track.js");
    crowdSim = compileCrowds({
      sceneSpec: scene,
      tracks,
      world,
      cast,
      actorPosFn: (id, tt) => (tracks.get(id) ? rootAt(tracks.get(id), tt) : null),
      rootOf: (id, tt) => (tracks.get(id) ? rootAt(tracks.get(id), tt) : null),
    });
  }
  const warn0 = console.warn;
  let fxs = null;
  console.warn = (m) => warnings.push(String(m));
  try {
    fxs = createFxScene({ scene: three, figures, tracks, severs: null, noInk: [], sceneSpec: scene, prefabs, prefabCtx: { glassMat }, world, crowdSim });
  } finally {
    console.warn = warn0;
  }
  if (!fxs) return { errors, warnings, stats: null };
  const st = fxs.stats();
  for (const [k, cap] of Object.entries(FX_CAPS)) {
    if ((st[k] ?? 0) > cap) errors.push(`[FX_POOL_OVERFLOW] ${k}: ${st[k]} > ${cap} — fewer / shorter / smaller fires, or a lower rate`);
  }
  if (st.anchorsWanted > st.anchors) warnings.push(`[FX_ANCHORS_FULL] ${st.anchorsWanted} burning body points > ${st.anchors} slots — the rest burn without flames`);
  return { errors, warnings, stats: st, timeline: fxs.timeline() };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const ep = process.argv[2];
  if (!ep) {
    console.error("Usage: node pipeline/h3/fx-check.mjs <episodeDir>");
    process.exit(1);
  }
  const d = path.resolve(ep);
  const r = await fxCheck({ world: readJson(path.join(d, "world.json")), cast: readJson(path.join(d, "cast.json")), scene: readJson(path.join(d, "scene.json")) });
  for (const w of r.warnings) console.warn(`[H3 FX WARN] ${w}`);
  for (const e of r.errors) console.error(`[H3 FX ERROR] ${e}`);
  if (r.stats) console.log(`[H3 FX] ${Object.entries(r.stats).map(([k, v]) => `${k} ${v}`).join(" · ")}`);
  if (r.timeline) for (const ev of r.timeline) console.log(`  ${ev.t.toFixed(2).padStart(6)}s ${ev.kind}${ev.actor ? ` ${ev.actor}` : ""}${ev.at ? ` @ ${ev.at.map((v) => v.toFixed(1)).join(",")}` : ""}${ev.until ? ` → ${ev.until.toFixed(1)}s` : ""}`);
  process.exit(r.errors.length ? 1 : 0);
}
