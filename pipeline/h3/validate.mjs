import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const EPISODE_CODE_RE = /\b(?:H[123]-[A-Z]{2,4}-?)?E\d{3}\b/i;
const VALID_LOOKS = new Set(["memory", "recap"]);

export async function validateH3Episode(epDirInput) {
  const epDir = path.resolve(epDirInput);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(epDir)) {
    throw new Error(`Episode directory not found: ${epDir}`);
  }

  const worldPath = path.join(epDir, "world.json");
  const castPath = path.join(epDir, "cast.json");
  const scenePath = path.join(epDir, "scene.json");

  for (const p of [worldPath, castPath, scenePath]) {
    if (!fs.existsSync(p)) errors.push(`Missing required JSON file: ${path.basename(p)}`);
  }
  if (errors.length) return { ok: false, errors, warnings };

  const world = readJson(worldPath);
  const cast = readJson(castPath);
  const scene = readJson(scenePath);

  const { hasPrefab, PREFAB_TYPES } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "prefabs.js")).href
  );
  const { SHOW_MODES } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "show-draw.js")).href
  );

  // 1) World textures
  const sharedTexRoot = path.join(ROOT, "channel", "h3", "textures");
  const epTexRoot = path.join(epDir, "textures");
  for (const [key, spec] of Object.entries(world.textures || {})) {
    const rel = typeof spec === "string" ? spec : spec?.file;
    if (!rel) {
      errors.push(`world.textures.${key} missing file path`);
      continue;
    }
    const inEp = path.join(epTexRoot, rel);
    const inShared = path.join(sharedTexRoot, rel);
    if (!fs.existsSync(inEp) && !fs.existsSync(inShared)) {
      errors.push(`Texture "${key}" (${rel}) not found in ${epTexRoot} or ${sharedTexRoot}`);
    }
  }

  // 1b) Sky & weather (world.sky, channel/h3/engine/sky.js)
  if (world.sky) {
    const { checkSkySpec } = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "sky.js")).href);
    const r = checkSkySpec(world.sky, scene?.duration ?? Infinity);
    errors.push(...r.errors); warnings.push(...r.warnings);
    if (world.sky.lights !== false && (world.lights || []).some((l) => l.type === "hemisphere" || l.type === "directional"))
      warnings.push("world.sky makes the sun and sky light: the hemisphere / directional entries of world.lights are left out (keep only lamps)");
  }

  // 2) World prefabs
  // a World Atlas city (world.city, docs/world-loader.md) is the set: prefabs are then optional
  if (world.city && !world.city.layout) errors.push("world.city needs a layout name (channel/atlas/build/layout/<name>.json)");
  if (world.city?.layout && !fs.existsSync(path.join(ROOT, "channel", "atlas", "build", "layout", `${world.city.layout}.json`))) errors.push(`world.city.layout "${world.city.layout}" not found — run: node pipeline/atlas/city-layout.mjs <CITY> --name <name>`);
  if (world.city?.disaster != null) {
    const { validateDisasterSpec } = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "city-disaster.js")).href);
    const dr = validateDisasterSpec(world.city.disaster);
    errors.push(...dr.errors); warnings.push(...dr.warnings);
  }
  if (world.city && (!world.prefabs || world.prefabs.length === 0)) { /* the city is the set */ }
  else if (!Array.isArray(world.prefabs) || world.prefabs.length === 0) {
    errors.push("world.prefabs must be a non-empty array");
  } else {
    for (let i = 0; i < world.prefabs.length; i++) {
      const sp = world.prefabs[i];
      if (!sp?.type || !hasPrefab(sp.type)) {
        errors.push(`world.prefabs[${i}] has unknown type "${sp?.type}". Valid: ${PREFAB_TYPES.join(", ")}`);
      }
    }
  }

  // 3) Cast registry
  const castMap = new Map();
  if (Array.isArray(cast.actors)) {
    for (const a of cast.actors) {
      if (!a?.id) errors.push("cast.actors entry missing id");
      else castMap.set(a.id, a);
    }
  } else if (cast.actors && typeof cast.actors === "object") {
    for (const [id, a] of Object.entries(cast.actors)) {
      castMap.set(id, a);
    }
  } else {
    errors.push("cast.actors must be an array or object");
  }

  // 4) Scene duration & camera coverage
  const duration = Number(scene.duration);
  if (!Number.isFinite(duration) || duration <= 0) {
    errors.push(`scene.duration must be > 0 (got ${scene.duration})`);
  }

  const camShots = scene.camera?.shots || [];
  if (camShots.length === 0) {
    errors.push("scene.camera.shots must contain at least one camera shot");
  } else {
    const sorted = [...camShots].sort((a, b) => a.t0 - b.t0);
    if (sorted[0].t0 > 0.001) {
      errors.push(`Camera timeline gap at start: first shot starts at ${sorted[0].t0}s`);
    }
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      if (!(s.t1 > s.t0)) errors.push(`Camera shot ${i} invalid range [${s.t0}, ${s.t1}]`);
      // a camera-kit shot (`frame`) is built from the bodies and checked by the camera gate
      if (!s.frame && (!Array.isArray(s.pos0) || !Array.isArray(s.pos1) || !Array.isArray(s.look0) || !Array.isArray(s.look1))) {
        errors.push(`Camera shot ${i} missing pos0/pos1/look0/look1 vectors`);
      }
      if (i > 0 && sorted[i].t0 > sorted[i - 1].t1 + 0.02) {
        errors.push(`Camera gap between ${sorted[i - 1].t1}s and ${sorted[i].t0}s`);
      }
    }
    const endT = sorted[sorted.length - 1].t1;
    if (Number.isFinite(duration) && endT < duration - 0.05) {
      errors.push(`Camera ends at ${endT}s before scene.duration (${duration}s)`);
    }
  }

  // rig v2 and the look-test variants A / B / C were removed 2026-12-10: every figure is rig3 D
  for (const r of new Set([cast.rig, ...[...castMap.values()].map((a) => a?.rig)].filter((r) => r != null && r !== "d"))) warnings.push(`cast rig "${r}" no longer exists — every figure is drawn as rig3 D (drop the "rig" field)`);

  // 5) Scene actors, IK, lookAt, shots
  for (const id of Object.keys(scene.actors || {})) {
    if (!castMap.has(id)) errors.push(`scene.actors.${id} is not defined in cast.json`);
  }
  // 5a) Zombies only walk stairs, never climb ladders/ropes/walls/fences or vault (owner 2026-12-10)
  const { isLadderClip, isBlockedZombieTraversal } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "combat-levels.js")).href
  );
  const { getClip } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "clips", "index.js")).href
  );
  for (const [id, sp] of Object.entries(scene.actors || {})) {
    if (!castMap.get(id)?.zombie) continue;
    const m = sp?.motion || {};
    const checkList = [
      ...(m.segs || []).map((s, i) => ({ s, where: `motion.segs[${i}]` })),
      ...(m.upper || []).map((s, i) => ({ s, where: `motion.upper[${i}]` })),
      ...((m.layers || []).flatMap((l, j) => (l.segs || []).map((s, i) => ({ s, where: `motion.layers[${j}].segs[${i}]` })))),
      ...(m.add || []).map((s, i) => ({ s, where: `motion.add[${i}]` })),
      ...(sp?.tracks || []).map((s, i) => ({ s, where: `tracks[${i}]` })),
    ];
    for (const { s, where } of checkList) {
      const k = s?.clip ? getClip(s.clip) : null;
      if (isLadderClip(k) || (s?.ladder && !k?.climb?.rope)) {
        errors.push(`[ZOMBIE_LADDER] ${id} (${where}): zombies can only walk stairs (z_stairs_up / z_stairs_down), never climb ladders ("${s?.clip || "ladder"}")`);
      } else if (isBlockedZombieTraversal(k, s)) {
        errors.push(`[ZOMBIE_CLIMB] ${id} (${where}): zombies can only walk stairs (z_stairs_up / z_stairs_down), cannot use "${s?.clip}"`);
      }
    }
  }
  for (let i = 0; i < (scene.ik || []).length; i++) {
    const b = scene.ik[i];
    if (!castMap.has(b.actor)) errors.push(`scene.ik[${i}] unknown actor "${b.actor}"`);
    if (!castMap.has(b.targetActor)) errors.push(`scene.ik[${i}] unknown targetActor "${b.targetActor}"`);
  }
  for (let i = 0; i < (scene.lookAt || []).length; i++) {
    const l = scene.lookAt[i];
    if (!castMap.has(l.actor)) errors.push(`scene.lookAt[${i}] unknown actor "${l.actor}"`);
    if (!castMap.has(l.targetActor)) errors.push(`scene.lookAt[${i}] unknown targetActor "${l.targetActor}"`);
  }
  // dialogue (scene.speech, channel/h3/engine/speech.js)
  for (let i = 0; i < (scene.speech || []).length; i++) {
    const s = scene.speech[i], at = `scene.speech[${i}]`;
    if (!castMap.has(s?.actor)) errors.push(`${at} unknown actor "${s?.actor}"`);
    if (s?.to != null && !castMap.has(s.to)) errors.push(`${at} unknown listener to: "${s.to}"`);
    if (s?.to != null && s.to === s.actor) errors.push(`${at} speaks to itself`);
    if (!(Number(s?.t1) > Number(s?.t0))) errors.push(`${at} needs t0 < t1`);
    if (s?.env != null && (typeof s.env !== "string" || /[^0-3]/.test(s.env))) errors.push(`${at} env must be a string of digits 0–3 (30 fps from t0)`);
    else if (typeof s?.env === "string" && Math.abs(s.env.length / 30 - (s.t1 - s.t0)) > 0.1) warnings.push(`${at} env covers ${(s.env.length / 30).toFixed(2)} s but the line is ${(s.t1 - s.t0).toFixed(2)} s — re-run pipeline/h3/speech.mjs`);
    if (castMap.get(s?.actor)?.zombie) errors.push(`${at} "${s.actor}" is one of the dead — they do not speak`);
  }
  for (let i = 0; i < (scene.shots || []).length; i++) {
    const sh = scene.shots[i];
    if (sh.actor && !castMap.has(sh.actor)) errors.push(`scene.shots[${i}] unknown actor "${sh.actor}"`);
    if (!Array.isArray(sh.target) || sh.target.length !== 3) {
      errors.push(`scene.shots[${i}] missing 3D target vector`);
    }
  }

  // 5b) Crowds (scene.crowds[], channel/h3/engine/crowd-sim.js)
  if (scene.crowds != null) {
    if (!Array.isArray(scene.crowds)) errors.push("scene.crowds must be an array");
    else {
      const prefabIds = new Set((world.prefabs || []).map((p) => p?.id).filter(Boolean));
      scene.crowds.forEach((cr, i) => {
        const tag = `[CROWD_SCHEMA] scene.crowds[${i}]`;
        if (!cr?.id) errors.push(`${tag} missing id`);
        if (!Array.isArray(cr?.members) && !(Number(cr?.count) > 0)) errors.push(`${tag} needs count > 0 or members[]`);
        if (!Array.isArray(cr?.members) && !cr?.spawn) errors.push(`${tag} missing spawn`);
        const chkTgt = (t) => {
          if (t && typeof t === "object" && !Array.isArray(t)) {
            if (t.actor && !castMap.has(t.actor)) errors.push(`${tag} target.actor "${t.actor}" is not in cast.json`);
            if (t.door && !prefabIds.has(t.door)) errors.push(`${tag} target.door "${t.door}" is not in world.prefabs`);
          }
        };
        chkTgt(cr?.target);
        for (const seg of cr?.targets || []) chkTgt(seg?.to ?? seg?.target ?? (seg?.door ? { door: seg.door } : null));
        for (const did of Object.keys(cr?.doorBreak || {})) {
          if (!prefabIds.has(did)) errors.push(`${tag} doorBreak.${did} is not in world.prefabs`);
        }
      });
    }
  }

  // 5c) Scene Items (scene.items[], channel/h3/engine/items.js)
  if (scene.items != null) {
    if (!Array.isArray(scene.items)) errors.push("scene.items must be an array");
    else {
      const prefabIds = new Set((world.prefabs || []).map((p) => p?.id).filter(Boolean));
      const MODES = new Set(["world", "hand", "stow", "holster", "prefab", "hidden"]);
      scene.items.forEach((it, i) => {
        const tag = `[ITEM_SCHEMA] scene.items[${i}]`;
        if (!it?.id || typeof it.id !== "string") errors.push(`${tag} missing item id`);
        else {
          const modPath = path.join(ROOT, "channel", "atlas", "kit", "models", `${it.id}.mjs`);
          if (!fs.existsSync(modPath)) errors.push(`${tag} unknown City Kit item "${it.id}" (no models/${it.id}.mjs)`);
        }
        if (it?.showAt != null && it?.hideAt != null && !(Number(it.hideAt) > Number(it.showAt))) {
          errors.push(`${tag} needs showAt < hideAt (got ${it.showAt}..${it.hideAt})`);
        }
        if (it?.attach != null && !Array.isArray(it.attach)) errors.push(`${tag} attach must be an array`);
        for (let k = 0; k < (it?.attach || []).length; k++) {
          const st = it.attach[k];
          if (st?.t != null && !Number.isFinite(Number(st.t))) errors.push(`${tag}.attach[${k}] non-numeric t`);
          if (st?.mode && !MODES.has(st.mode)) errors.push(`${tag}.attach[${k}] invalid mode "${st.mode}"`);
          if (st?.actor && !castMap.has(st.actor)) errors.push(`${tag}.attach[${k}] unknown actor "${st.actor}"`);
          if (st?.hand && st.hand !== "R" && st.hand !== "L") errors.push(`${tag}.attach[${k}] invalid hand "${st.hand}"`);
          if (st?.parent && !prefabIds.has(st.parent)) errors.push(`${tag}.attach[${k}] unknown parent prefab "${st.parent}"`);
        }
        if (it?.joints && typeof it.joints === "object") {
          for (const [jName, keys] of Object.entries(it.joints)) {
            if (Array.isArray(keys)) {
              for (let k = 0; k < keys.length; k++) {
                if (!Array.isArray(keys[k]) || !Number.isFinite(Number(keys[k][0])) || !Number.isFinite(Number(keys[k][1]))) {
                  errors.push(`${tag}.joints.${jName}[${k}] must be [t, val, ease?]`);
                }
              }
            } else if (typeof keys !== "number") {
              errors.push(`${tag}.joints.${jName} must be number or [[t, val, ease?], ...]`);
            }
          }
        }
      });
    }
  }

  // 6) Audio stems, ambience & music cues
  for (const [stem, file] of Object.entries(scene.audio || {})) {
    if (!file) continue;
    const ap = path.join(epDir, "audio", file);
    if (!fs.existsSync(ap)) errors.push(`Audio stem "${stem}" missing file: ${ap}`);
  }
  if (scene.ambience != null && typeof scene.ambience !== "boolean" && typeof scene.ambience !== "string" && typeof scene.ambience !== "object") {
    errors.push("scene.ambience must be boolean, library id string, or { id?, secondary?, vol? }");
  }
  if (scene.music_cues != null) {
    if (!Array.isArray(scene.music_cues)) errors.push("scene.music_cues must be an array");
    else {
      scene.music_cues.forEach((mc, i) => {
        if (!mc?.mood || typeof mc.mood !== "string") errors.push(`scene.music_cues[${i}] missing mood`);
        if (mc?.t0 != null && mc?.t1 != null && !(Number(mc.t1) > Number(mc.t0))) {
          errors.push(`scene.music_cues[${i}] needs t0 < t1 (got ${mc.t0}..${mc.t1})`);
        }
      });
    }
  }

  // 7) No episode code on screen (+ % SHOW schema check + overlay/look validation)
  for (const bar of scene.overlays?.situationBars || []) {
    const txt = `${bar.location || ""} ${bar.label || ""} ${bar.note || ""}`;
    if (EPISODE_CODE_RE.test(txt)) {
      errors.push(`On-screen overlay text contains internal episode code: "${txt}"`);
    }
  }
  for (const rc of scene.overlays?.ruleCards || []) {
    const txt = `${rc.label || ""} ${rc.head || ""} ${rc.text || ""}`;
    if (EPISODE_CODE_RE.test(txt)) errors.push(`Rule card text contains internal episode code: "${txt}"`);
    if (rc.t != null && rc.end != null && !(Number(rc.end) > Number(rc.t))) {
      errors.push(`Rule card "${rc.id || rc.n || "?"}" needs t < end (got ${rc.t}..${rc.end})`);
    }
  }
  for (const dc of scene.overlays?.dayCards || []) {
    if (dc.label && EPISODE_CODE_RE.test(dc.label)) errors.push(`Day card label contains internal episode code: "${dc.label}"`);
  }
  if (scene.look && !VALID_LOOKS.has(scene.look)) errors.push(`Unknown scene.look "${scene.look}". Valid: memory, recap`);
  for (const lk of scene.looks || []) {
    if (lk?.look && !VALID_LOOKS.has(lk.look)) errors.push(`Unknown scene.looks[].look "${lk.look}"`);
  }
  for (let i = 0; i < camShots.length; i++) {
    if (camShots[i]?.look && !VALID_LOOKS.has(camShots[i].look)) errors.push(`Unknown camera.shots[${i}].look "${camShots[i].look}"`);
  }
  const allShows = [...(scene.overlays?.shows || []), ...(scene.shows || [])];
  allShows.forEach((sh, i) => {
    const tag = `[SHOW_SCHEMA] shows[${i}]`;
    const t0 = sh?.t0 ?? sh?.at;
    const t1 = sh?.t1 ?? sh?.until;
    if (t0 != null && t1 != null && !(Number(t1) > Number(t0))) errors.push(`${tag} needs t0 < t1 (got ${t0}..${t1})`);
    if (sh?.mode && !SHOW_MODES.includes(sh.mode)) errors.push(`${tag} unknown mode "${sh.mode}". Valid: ${SHOW_MODES.join(", ")}`);
    const raw = JSON.stringify(sh || {});
    if (EPISODE_CODE_RE.test(raw)) errors.push(`${tag} contains internal episode code`);
  });

  // 8) Check coplanar overlapping wall_box pairs (Z-fighting prevention)
  const wallBoxes = [];
  for (let i = 0; i < (world.prefabs || []).length; i++) {
    const sp = world.prefabs[i];
    if (sp?.type === "wall_box" && Array.isArray(sp.pos) && Array.isArray(sp.size)) {
      wallBoxes.push({
        idx: i,
        id: sp.id || `wall_box[${i}]`,
        pos: sp.pos,
        min: [sp.pos[0] - sp.size[0] * 0.5, sp.pos[1] - sp.size[1] * 0.5, sp.pos[2] - sp.size[2] * 0.5],
        max: [sp.pos[0] + sp.size[0] * 0.5, sp.pos[1] + sp.size[1] * 0.5, sp.pos[2] + sp.size[2] * 0.5],
      });
    }
  }
  for (let i = 0; i < wallBoxes.length; i++) {
    for (let j = i + 1; j < wallBoxes.length; j++) {
      const a = wallBoxes[i];
      const b = wallBoxes[j];
      const ov = [0, 1, 2].map((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]));
      if (ov[0] <= 0.001 || ov[1] <= 0.001 || ov[2] <= 0.001) continue;
      const strictCount = ov.filter((v) => v > 0.005).length;
      if (strictCount < 2) continue;
      for (const k of [0, 1, 2]) {
        const minSame = Math.abs(a.min[k] - b.min[k]) < 0.008;
        const maxSame = Math.abs(a.max[k] - b.max[k]) < 0.008;
        if (!minSame && !maxSame) continue;
        if (k === 1) {
          // Ignore perpendicular L-corners whose shared horizontal plane sits flush on floor/ceiling
          const sharedY = minSame ? a.min[1] : a.max[1];
          const atFloorOrCeil = sharedY <= 0.02 || sharedY >= 3.20;
          const thinCorner = Math.min(ov[0], ov[2]) <= 0.35;
          if (atFloorOrCeil && thinCorner) continue;
        }
        errors.push(
          `[COPLANAR_ZFIGHT] ${a.id} (${a.pos.join(",")}) and ${b.id} (${b.pos.join(",")}) overlap with coplanar faces on axis ${["X", "Y", "Z"][k]}`
        );
        break;
      }
    }
  }

  // 8b) FX gate: scene.fx shape + particle budget (pipeline/h3/fx-check.mjs; opt-in — only when scene.fx / a burn exists)
  if (!errors.length && (scene.fx || (scene.contacts || []).some((c) => c?.kind === "burn"))) {
    const { fxCheck } = await import("./fx-check.mjs");
    const fxr = await fxCheck({ world, cast, scene });
    errors.push(...fxr.errors);
    warnings.push(...fxr.warnings);
  }

  // 9) Camera gate: cut specs, camera inside a wall, a subject hidden behind structure (pipeline/h3/cam-gate.mjs)
  if (!errors.length) {
    const { camGate } = await import("./cam-gate.mjs");
    const cam = await camGate({ world, cast, scene });
    errors.push(...cam.errors);
    warnings.push(...cam.warnings);
  }

  return { ok: errors.length === 0, errors, warnings, world, cast, scene };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node pipeline/h3/validate.mjs <episodeDir>");
    process.exit(1);
  }
  const res = await validateH3Episode(target);
  if (res.warnings.length) {
    for (const w of res.warnings) console.warn(`[H3 WARN] ${w}`);
  }
  if (!res.ok) {
    for (const e of res.errors) console.error(`[H3 ERROR] ${e}`);
    process.exit(1);
  }
  console.log(`[H3 VALIDATE] PASS: ${path.resolve(target)} (${res.scene.duration}s, ${Object.keys(res.scene.actors || {}).length} scene actors, ${res.scene.camera.shots.length} shots)`);
}
