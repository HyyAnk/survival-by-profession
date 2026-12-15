import { layoutFile } from "../atlas/current/catalogue.mjs";
import { VISEMES } from "../../channel/h3/engine/visemes.js";
import { restraintErrors } from "../../channel/h3/engine/restraint-state.js";
import { prepareVenue } from "../../channel/h3/engine/venue-actions.js";
import fs from "node:fs";
import { reviewRefs } from "./film-props/catalog.mjs";
import { rehearsalErrors } from "./film-props/rehearsal/contract.mjs";
import { actingErrors } from "./compile/film-acting/contract.mjs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";
import { checkFilmLook } from "../../channel/h3/engine/film-look.js";
import { checkFlow } from "../../channel/h3/engine/crowd-flow.js";
import { eyeTrack } from "../../channel/h3/engine/eye-cues.js";
import { checkScratchOptions } from "../../channel/h3/engine/zombie-scratch.js";
import { TOPS } from "../../channel/h3/engine/wardrobe.js";
import { accessoryErrors, coverageNotes } from "./compile/wardrobe-qa.mjs";
import { hatCoverage } from "./compile/film-view.mjs";
import { yellowGarments } from "./compile/hero-wardrobe.mjs";

const EPISODE_CODE_RE = /\b(?:H\d+-[A-Z]{2,4}-?)?E\d{3}\b/i;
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
  errors.push(...checkFilmLook(world));
  const cast = readJson(castPath);
  let scene = readJson(scenePath);
  try { scene = prepareVenue(world,scene); }
  catch (error) { return { ok:false, errors:[...errors,error.message], warnings }; }

  const { hasPrefab, PREFAB_TYPES } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "prefabs.js")).href
  );
  const { SHOW_MODES } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "show-draw.js")).href
  );
  const { INTERIOR_RIGS, TRACKING_RIGS } = await import(
    pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "vehicle-cam.js")).href
  );

  let itemsCatalog = null;
  const getItemsCatalog = () => {
    if (itemsCatalog) return itemsCatalog;
    const p = path.join(ROOT, "channel", "atlas", "kit", "items.json");
    const raw = fs.existsSync(p) ? readJson(p, { models: [] }) : { models: [] };
    itemsCatalog = new Map((raw.models || []).map((m) => [m.id, m]));
    return itemsCatalog;
  };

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
  if (world.city && !world.city.layout) errors.push("world.city needs a layout name");
  if (world.city?.layout) {
    try {
      if (!fs.existsSync(layoutFile(world.city.layout))) errors.push("Unknown Atlas layout " + world.city.layout);
    } catch (error) { errors.push(error.message); }
  }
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
        continue;
      }
      if (sp.type === "kit_item") {
        if (!sp.item || typeof sp.item !== "string") {
          errors.push(`world.prefabs[${i}] (kit_item) missing item id`);
        } else {
          const modPath = path.join(ROOT, "channel", "atlas", "kit", "models", `${sp.item}.mjs`);
          if (!fs.existsSync(modPath)) {
            errors.push(`world.prefabs[${i}] (kit_item) unknown City Kit model "${sp.item}" (no models/${sp.item}.mjs)`);
          } else if (sp.params?.variant) {
            const cat = getItemsCatalog().get(sp.item);
            if (cat?.variants && !Object.prototype.hasOwnProperty.call(cat.variants, sp.params.variant)) {
              errors.push(`world.prefabs[${i}] (kit_item ${sp.item}) unknown variant "${sp.params.variant}" (valid: ${Object.keys(cat.variants).join(", ")})`);
            }
          }
        }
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

  errors.push(...accessoryErrors(scene,castMap));
  // A single-stage build cannot reproduce comparisons with earlier takes.
  const accessoryQA = scene.compiled?.filmQA?.accessories;
  for (const conflict of accessoryQA?.continuityErrors ?? [])
    errors.push(conflict+" · Recompile the affected scenes together");
  for (const issue of accessoryQA?.review ?? [])
    if (issue.code !== "HAT_COVERAGE") warnings.push(issue.what);
  if (scene.compiled && castMap.has("you")) {
    const yellow = yellowGarments(castMap.get("you"));
    if (yellow.length) errors.push(`[HERO_WARDROBE] Solid yellow ${yellow.join(", ")} on you. Recompile with the occupational base colour and reserve yellow for details.`);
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
    const vehicleIds = new Set();
    for (const v of scene.vehicles || []) {
      if (!v?.id) continue;
      vehicleIds.add(v.id);
      if (v.consist) {
        const cCfg = typeof v.consist === "number" ? { cars: v.consist } : v.consist;
        const count = Math.max(1, cCfg.cars ?? (Array.isArray(cCfg.variants) ? cCfg.variants.length : 1));
        for (let ci = 1; ci < count; ci++) {
          vehicleIds.add((cCfg.ids && cCfg.ids[ci - 1]) || `${v.id}_car${ci + 1}`);
        }
      }
    }
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      if (!(s.t1 > s.t0)) errors.push(`Camera shot ${i} invalid range [${s.t0}, ${s.t1}]`);
      // a camera-kit shot (`frame`) is built from the bodies or a vehicle and checked by the camera gate
      if (!s.frame && (!Array.isArray(s.pos0) || !Array.isArray(s.pos1) || !Array.isArray(s.look0) || !Array.isArray(s.look1))) {
        errors.push(`Camera shot ${i} missing pos0/pos1/look0/look1 vectors`);
      }
      if (s.frame?.vehicle) {
        if (!vehicleIds.has(s.frame.vehicle)) {
          errors.push(`[CAM_FRAME] Camera shot ${i} references unknown vehicle "${s.frame.vehicle}"`);
        }
        if (s.frame.rig && !INTERIOR_RIGS.has(s.frame.rig) && !TRACKING_RIGS.has(s.frame.rig)) {
          errors.push(`[CAM_FRAME] Camera shot ${i} has unknown vehicle rig "${s.frame.rig}"`);
        }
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
    try { checkScratchOptions(scene.actors[id]?.motion ?? {}); }
    catch (error) { errors.push(`scene.actors.${id}.${error.message}`); }
    const eyes = scene.actors[id]?.eyes;
    if (eyes === undefined) continue;
    try {
      if (!Array.isArray(eyes)) throw new Error("expected an array");
      eyeTrack(eyes, id);
      if (eyes.at(-1)?.t1 > duration) throw new Error("cue ends after the scene");
    } catch (error) {
      errors.push(`scene.actors.${id}.eyes: ${error.message}`);
    }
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
    for (const ev of [...(m.board || []), ...(m.alight || [])]) {
      if (ev?.how === "rope_ladder" || ev?.onto === "ladder" || /^ladder/.test(ev?.seat || "")) {
        errors.push(`[ZOMBIE_CLIMB] ${id} (motion): zombies can only walk stairs (z_stairs_up / z_stairs_down), cannot climb ladders`);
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
    if (s?.visemes != null && (typeof s.visemes !== "string" || !s.visemes.length ||
        [...s.visemes].some(code => !VISEMES.includes(code)) ||
        Math.abs(s.visemes.length - Math.round((s.t1-s.t0)*30)) > 1)) {
      errors.push(`${at} visemes must cover the line at 30 fps with codes ${VISEMES.join("")}`);
    }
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
      const prefabsById = new Map((world.prefabs || []).filter((p) => p?.id).map((p) => [p.id, p]));
      const prefabIds = new Set(prefabsById.keys());
      let checkCrowdMoundSpec = null;
      if (scene.crowds.some((cr) => cr?.mound != null)) {
        ({ checkCrowdMoundSpec } = await import(
          pathToFileURL(path.join(ROOT, "channel", "h3", "engine", "crowd-sim.js")).href
        ));
      }
      scene.crowds.forEach((cr, i) => {
        const tag = `[CROWD_SCHEMA] scene.crowds[${i}]`;
        if (cr?.wardrobeDyes != null) {
          const count = cr.members?.length ?? cr.count ?? 12;
          if (typeof cr.wardrobeDyes !== "object" || Array.isArray(cr.wardrobeDyes) ||
              Object.entries(cr.wardrobeDyes).some(([key, dyes]) => !/^(0|[1-9]\d*)$/.test(key) ||
                Number(key) >= count || !dyes || typeof dyes !== "object" || Array.isArray(dyes) ||
                Object.entries(dyes).some(([field, dye]) => !["shirt", "trousers"].includes(field) ||
                  typeof dye !== "string" || !/^#[0-9a-f]{6}$/i.test(dye)))) {
            errors.push(tag + " invalid wardrobeDyes member index or clothing colour");
          }
        }
        if (cr?.wardrobeCuts != null) {
          const count = cr.members?.length ?? cr.count ?? 12;
          if (typeof cr.wardrobeCuts !== "object" || Array.isArray(cr.wardrobeCuts) ||
              Object.entries(cr.wardrobeCuts).some(([key, cut]) => !/^(0|[1-9]\d*)$/.test(key) ||
                Number(key) >= count || !(cut === "shirtlong" || TOPS.includes(cut)))) {
            errors.push(tag + " invalid wardrobeCuts member index or garment cut");
          }
        }
        if (cr?.behavior != null) {
          const issue = checkFlow(cr, prefabsById, castMap);
          if (issue) errors.push(tag + " " + issue);
        }
        if (!cr?.id) errors.push(`${tag} missing id`);
        if (cr?.kind != null && cr.kind !== "zombie" && cr.kind !== "living") {
          errors.push(`${tag} invalid kind "${cr.kind}" (expected "zombie" or "living")`);
        }
        if (!Array.isArray(cr?.members) && !(Number(cr?.count) > 0)) errors.push(`${tag} needs count > 0 or members[]`);
        if (!Array.isArray(cr?.members) && !cr?.spawn) errors.push(`${tag} missing spawn`);
        const chkTgt = (t) => {
          if (t && typeof t === "object" && !Array.isArray(t)) {
            if (t.actor && !castMap.has(t.actor)) errors.push(`${tag} target.actor "${t.actor}" is not in cast.json`);
            if (t.door && !prefabIds.has(t.door)) errors.push(`${tag} target.door "${t.door}" is not in world.prefabs`);
            if (t.to) chkTgt(t.to);
            if (t.at) chkTgt(t.at);
          }
        };
        chkTgt(cr?.target);
        for (const seg of cr?.targets || []) chkTgt(seg?.to ?? seg?.target ?? (seg?.door ? { door: seg.door } : null));
        for (const ex of cr?.exits || []) chkTgt(ex);
        for (const wp of cr?.flow || []) chkTgt(wp);
        for (const [hi, h] of (cr?.handoffs || []).entries()) {
          if (!h?.actor) errors.push(`${tag}.handoffs[${hi}] missing actor`);
          else if (!castMap.has(h.actor)) errors.push(`${tag}.handoffs[${hi}] actor "${h.actor}" is not in cast.json`);
          if (typeof h?.at !== "number" || !Number.isFinite(h.at) || h.at < 0) errors.push(`${tag}.handoffs[${hi}] needs at >= 0`);
          else if (Number.isFinite(duration) && h.at > duration) warnings.push(`${tag}.handoffs[${hi}] at (${h.at}s) exceeds scene.duration (${duration}s)`);
          if (h?.member != null && (!Number.isInteger(h.member) || h.member < 0 || (Number(cr?.count) > 0 && h.member >= Number(cr.count)))) {
            errors.push(`${tag}.handoffs[${hi}] invalid member index ${h.member}`);
          }
        }
        for (const did of Object.keys(cr?.doorBreak || {})) {
          if (!prefabIds.has(did)) errors.push(`${tag} doorBreak.${did} is not in world.prefabs`);
        }
        if (cr?.mound != null && checkCrowdMoundSpec) {
          const mr = checkCrowdMoundSpec(cr.mound, {
            where: `[CROWD_MOUND] scene.crowds[${i}].mound`,
            prefabsById,
            prefabIds,
            duration,
          });
          errors.push(...mr.errors);
          warnings.push(...mr.warnings);
        }
      });
    }
  }

  if (scene.items == null || Array.isArray(scene.items)) {
    for (const message of restraintErrors(scene)) errors.push("[RESTRAINT] " + message);
  }

  // 5c) Scene Items (scene.items[], channel/h3/engine/items.js)
  for (const problem of rehearsalErrors(scene)) errors.push("[REHEARSAL] " + problem);
  for (const problem of actingErrors(scene)) errors.push("[ACTING] " + problem);
  let localProps = new Map();
  try { localProps = reviewRefs(scene); }
  catch (error) { errors.push("[FILM_PROPS] " + error.message); }
  if (scene.items != null) {
    if (!Array.isArray(scene.items)) errors.push("scene.items must be an array");
    else {
      const prefabIds = new Set((world.prefabs || []).map((p) => p?.id).filter(Boolean));
      const MODES = new Set(["world", "hand", "stow", "holster", "prefab", "hidden"]);
      scene.items.forEach((it, i) => {
        const tag = `[ITEM_SCHEMA] scene.items[${i}]`;
        if (!it?.id || typeof it.id !== "string") errors.push(`${tag} missing item id`);
        else {
          const kitId = it.kit?.id || it.id;
          const modPath = path.join(ROOT, "channel", "atlas", "kit", "models", `${kitId}.mjs`);
          if (!localProps.has(kitId) && !fs.existsSync(modPath)) errors.push(`${tag} unknown City Kit item "${kitId}" (no models/${kitId}.mjs)`);
        }
        if (it?.at && typeof it.at === "object") {
          if (it.at.actor && !castMap.has(it.at.actor)) errors.push(`${tag}.at unknown actor "${it.at.actor}"`);
          if (it.at.hand && it.at.hand !== "R" && it.at.hand !== "L") errors.push(`${tag}.at invalid hand "${it.at.hand}"`);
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

  // 5c-bis) Stance Conflict gate: warn if climbing / driving / two-handed box carry while holding ready/engage weapons
  {
    const READY_CLIPS = /^(shield_guard|shield_brace|pistol_aim|pistol_low|longgun_aim|longgun_ready|melee_ready|melee_ready_1h|blade_ready|knife_ready)$/;
    const HANDS_FREE_SEGS = /^(ladder_|climb_ladder|climb_fence|rope_|climb_rope|wall_climb|mantle|swim|push_heavy)/;
    const durEnd = Number.isFinite(duration) ? duration : 9999;
    const itemWindowsFor = (actorId) => {
      const out = [];
      for (const it of scene.items || []) {
        if (/^(crate|stretcher|flashlight|keys)$/.test(it.id || "")) continue;
        const att = [...(it.attach || [])].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        for (let k = 0; k < att.length; k++) {
          const st = att[k];
          if (st.actor !== actorId || st.mode !== "hand") continue;
          if (st.stance !== "ready" && st.stance !== "engage") continue;
          const t0 = st.t ?? 0;
          const t1 = att[k + 1]?.t ?? durEnd;
          out.push({ t0, t1, what: `${it.id} (${st.stance})` });
        }
      }
      return out;
    };
    const layerWindows = (segs) => {
      const sorted = [...(segs || [])].sort((a, b) => (a.t0 ?? 0) - (b.t0 ?? 0));
      const out = [];
      for (let k = 0; k < sorted.length; k++) {
        const s = sorted[k];
        if (!READY_CLIPS.test(s.clip || "")) continue;
        out.push({ t0: s.t0 ?? 0, t1: sorted[k + 1]?.t0 ?? durEnd, what: s.clip });
      }
      return out;
    };
    for (const [id, sp] of Object.entries(scene.actors || {})) {
      if (castMap.get(id)?.zombie) continue;
      const m = sp?.motion || {};
      const busyWins = [];
      for (const r of m.ride || []) {
        if (r?.seat === "seat_driver" || r?.seat === "seat_rider") busyWins.push({ t0: r.t0 ?? 0, t1: r.t1 ?? durEnd, reason: `driving (${r.seat})` });
      }
      const segsSorted = [...(m.segs || [])].sort((a, b) => (a.t0 ?? 0) - (b.t0 ?? 0));
      for (let k = 0; k < segsSorted.length; k++) {
        const s = segsSorted[k];
        if (HANDS_FREE_SEGS.test(s?.clip || "")) busyWins.push({ t0: s.t0 ?? 0, t1: s.arrive ?? segsSorted[k + 1]?.t0 ?? Math.min(durEnd, (s.t0 ?? 0) + 2.5), reason: s.clip });
      }
      const upsSorted = [...(m.upper || [])].sort((a, b) => (a.t0 ?? 0) - (b.t0 ?? 0));
      for (let k = 0; k < upsSorted.length; k++) {
        const s = upsSorted[k];
        if (s?.clip === "carry_box") busyWins.push({ t0: s.t0 ?? 0, t1: upsSorted[k + 1]?.t0 ?? Math.min(durEnd, (s.t0 ?? 0) + 2.5), reason: "carry_box" });
      }
      if (!busyWins.length) continue;
      const weaponWins = [
        ...itemWindowsFor(id),
        ...layerWindows(m.upper),
        ...(m.layers || []).flatMap((l) => layerWindows(l.segs)),
      ];
      for (const bw of busyWins) {
        if (bw.t1 - bw.t0 < 0.35) continue;
        for (const ww of weaponWins) {
          const ov0 = Math.max(bw.t0 + 0.15, ww.t0 + 0.15);
          const ov1 = Math.min(bw.t1 - 0.15, ww.t1 - 0.15);
          if (ov1 > ov0 + 0.1) {
            warnings.push(`[STANCE_CONFLICT] ${id}: "${ww.what}" active during ${bw.reason} (${ov0.toFixed(1)}–${ov1.toFixed(1)}s) — stow weapon first`);
          }
        }
      }
    }
  }

  // 5d) Vehicles, Watercraft, Rail & Aircraft schema checks
  const WATERCRAFT_VARIANTS = {
    small_boat: new Set(["rowboat", "skiff", "rib", "canoe", "raft"]),
    big_boat: new Set(["houseboat", "trawler", "patrol"]),
    cruise_ship: new Set(["mid_cruise", "mega_cruise"]),
    train: new Set(["commuter", "metro"]),
    helicopter: new Set(["utility", "transport"]),
  };
  const VALID_SEA = new Set(["calm", "chop", "swell", "storm"]);
  if (scene.rails != null) {
    if (!Array.isArray(scene.rails)) errors.push("scene.rails must be an array");
    else {
      scene.rails.forEach((r, i) => {
        const tag = `[RAIL_SCHEMA] scene.rails[${i}] (${r?.id || "?"})`;
        if (!r?.id) errors.push(`${tag} missing id`);
        if (!Array.isArray(r?.points) || r.points.length < 2) errors.push(`${tag} needs at least 2 points`);
      });
    }
  }
  if (scene.vehicles != null) {
    if (!Array.isArray(scene.vehicles)) errors.push("scene.vehicles must be an array");
    else {
      scene.vehicles.forEach((v, i) => {
        const tag = `[VEHICLE_SCHEMA] scene.vehicles[${i}] (${v?.id || "?"})`;
        if (!v?.id) errors.push(`${tag} missing id`);
        const mid = typeof v?.model === "string" ? v.model : v?.model?.id;
        const mvar = v?.variant ?? (typeof v?.model === "object" ? v.model.variant : null);
        if (mid) {
          const cat = getItemsCatalog().get(mid);
          const knownVars = WATERCRAFT_VARIANTS[mid] || (cat?.variants ? new Set(Object.keys(cat.variants)) : null);
          if (mvar && knownVars && !knownVars.has(mvar)) {
            errors.push(`${tag} unknown variant "${mvar}" for ${mid}`);
          }
          if (mid !== "train" && mid !== "helicopter" && v.sea && !VALID_SEA.has(v.sea)) {
            errors.push(`${tag} unknown sea state "${v.sea}". Valid: calm, chop, swell, storm`);
          }
          if (mid === "train") {
            for (const [si, st] of (v.stops || []).entries()) {
              if (st?.tArrive != null && st?.tDepart != null && Number(st.tDepart) < Number(st.tArrive)) {
                errors.push(`${tag}.stops[${si}] needs tDepart >= tArrive`);
              }
            }
            for (const [di, dw] of (v.doors || []).entries()) {
              if (dw?.t0 != null && dw?.t1 != null && !(Number(dw.t1) > Number(dw.t0))) {
                errors.push(`${tag}.doors[${di}] needs t0 < t1`);
              }
            }
          }
          const moorList = Array.isArray(v.mooring) ? v.mooring : v.mooring && typeof v.mooring === "object" ? [v.mooring] : [];
          moorList.forEach((mr, mi) => {
            if (mr?.t0 != null && mr?.t1 != null && !(Number(mr.t1) > Number(mr.t0))) {
              errors.push(`${tag}.mooring[${mi}] needs t0 < t1 (got ${mr.t0}..${mr.t1})`);
            }
          });
          if (v.hydraulics != null) {
            const items = Array.isArray(v.hydraulics) ? v.hydraulics : [v.hydraulics];
            items.forEach((h, hi) => {
              if (!h || typeof h !== "object") errors.push(`${tag}.hydraulics[${hi}] must be an object`);
              else if (h.t0 != null && h.t1 != null && Number(h.t1) < Number(h.t0)) {
                errors.push(`${tag}.hydraulics[${hi}] needs t1 >= t0`);
              }
            });
          }
          if (v.turret != null && typeof v.turret === "object" && !Array.isArray(v.turret)) {
            if (v.turret.maxRate != null && !(Number(v.turret.maxRate) > 0)) errors.push(`${tag}.turret.maxRate must be > 0`);
          }
          for (const [fi, fe] of (Array.isArray(v.fire) ? v.fire : v.fire ? [v.fire] : []).entries()) {
            if (fe?.bursts != null && Number(fe.bursts) < 1) errors.push(`${tag}.fire[${fi}].bursts must be >= 1`);
          }
        }
      });
    }
  }
  if (Array.isArray(scene.fx)) {
    const fxVehIds = new Set((scene.vehicles || []).map((v) => v?.id).filter(Boolean));
    scene.fx.forEach((e, fi) => {
      if (e && /^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind)) {
        if (!e.vehicle || !fxVehIds.has(e.vehicle)) {
          errors.push(`[VEHICLE_FX] scene.fx[${fi}] (${e.kind}) references unknown vehicle "${e.vehicle || ""}"`);
        }
        if (e.bursts != null && Number(e.bursts) < 1) {
          errors.push(`[VEHICLE_FX] scene.fx[${fi}] (${e.kind}) bursts must be >= 1`);
        }
      }
    });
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
    if (!errors.length && scene.compiled?.accessoryPlan && scene.hatMotions?.some(h => !h.resting)) {
      const actors = {...cast,actors:Object.fromEntries(castMap)};
      const sim = scene.crowds?.length ? (await import("./compile/crowd-audit.mjs")).simulateCrowds(scene,actors,world) : null;
      warnings.push(...coverageNotes(hatCoverage(scene,actors,world,sim)).map(r => r.what));
    }
    if (!errors.length && (scene.compiled?.filmQA?.wardrobe || scene.crowds?.length)) {
      const { wardrobeErrors } = await import("./compile/wardrobe-mix.mjs");
      errors.push(...wardrobeErrors(scene, { ...cast, actors: Object.fromEntries(castMap) }, world));
    }
  }

  // 10) Vehicle gate (pipeline/h3/vehicle-check.mjs): no road vehicle body through a person, one of the dead, a prop, a
  //     building or another vehicle. A compiled stage (scene.compiled) BLOCKS on it — the S3 compiler mends what it can
  //     (compile/vehicle-clear.mjs) — a hand-built stage only warns. `scene.vehicleCheck: false` = off; env SBP_H3_VEHICLE_CHECK=0.
  if (!errors.length && (scene.vehicles || []).length && scene.vehicleCheck !== false && process.env.SBP_H3_VEHICLE_CHECK !== "0") {
    const { checkVehicleStage } = await import("./vehicle-check.mjs");
    const vc = await checkVehicleStage({ scene, cast, world });
    if (vc.checked) {
      (scene.compiled ? errors : warnings).push(...vc.errors);
      warnings.push(...vc.warnings);
    }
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
