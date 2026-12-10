// FX gate (docs/h3-fx-roadmap.md F0): the shape of every scene.fx event and the particle budget of the stage.
//   FX_SCHEMA         unknown kind, a missing / bad `t` or `at`, `until` before `t`, an unknown actor, a size out of range
//   FX_POOL_OVERFLOW  more particles in one pool than the stage can draw smoothly (caps below) — fewer / shorter events
//   FX_ANCHORS_FULL   more burning body parts than the anchor slots (48): the rest burn without flames (warning)
// Runs the real fx-scene.js in node on the compiled tracks (burning bodies get stand-in bones), so the counts are exact.
//   node pipeline/h3/fx-check.mjs <episodeDir>       (validate.mjs runs it when scene.fx / a burn exists)
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

export const FX_KINDS = {
  fire: ["at", "t"],
  smoke: ["at", "t"],
  explosion: ["at", "t"],
  burn: ["actor", "t"],
  glass: [], // at | prefab, and t | by (checked below)
  door_blast: ["prefab", "t"],
  wall_break: ["prefab"], // t | hits
  boards: ["at"], // t | hits
};
export const FX_CAPS = { ball: 4000, flame: 24000, smoke: 8000, dust: 3000, spark: 3000, ember: 4000, debris: 600 };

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
      if (e.t == null && !e.by) errors.push(`${tag}: needs "t" or "by" (the actor who goes through it)`);
      if (e.by && !castIds.has(e.by)) errors.push(`${tag}: by "${e.by}" is not in cast.json`);
    }
    if ((e.kind === "wall_break" || e.kind === "boards") && e.t == null && !(Array.isArray(e.hits) && e.hits.length)) errors.push(`${tag}: needs "t" or "hits"`);
    if (Array.isArray(e.hits) && !e.hits.every((h) => num(h) && h >= 0 && (!dur || h <= dur))) errors.push(`${tag}: hits must be times inside the scene`);
    if (e.kind === "burn" && e.actor && !castIds.has(e.actor)) errors.push(`${tag}: actor "${e.actor}" is not in cast.json`);
    if (e.size != null && !(num(e.size) && e.size >= 0.2 && e.size <= 4)) errors.push(`${tag}: size ${e.size} out of range (0.2–4)`);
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
  const { compileSceneTracks } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { createFxScene } = await imp("fx-scene.js");
  const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
  let tracks = new Map();
  try {
    tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  } catch (err) {
    warnings.push(`[FX] tracks did not compile in node (${err.message}) — burning bodies not counted`);
  }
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
      const w = sp.width ?? 1.15, h = sp.height ?? 2.24, th = sp.thickness ?? 0.08, ax = sp.alignX ?? 1;
      const piv = new THREE.Group();
      piv.position.set(...sp.pivot);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, th), new THREE.MeshStandardMaterial());
      leaf.position.set(ax * w * 0.5, h * 0.5, 0);
      if (sp.glass) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), glassMat);
        win.position.set(0.15, 0.42, th * 0.5 + 0.012);
        leaf.add(win);
      }
      piv.add(leaf);
      piv.rotation.y = sp.baseAngle ?? -0.28;
      three.add(piv);
      prefabs.set(sp.id, { group: piv, objects: [piv] });
    }
  }
  const warn0 = console.warn;
  let fxs = null;
  console.warn = (m) => warnings.push(String(m));
  try {
    fxs = createFxScene({ scene: three, figures, tracks, severs: null, noInk: [], sceneSpec: scene, prefabs, prefabCtx: { glassMat }, world });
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
