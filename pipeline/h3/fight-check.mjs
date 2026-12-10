// H3 fight gates (owner fight rules, docs/fight-rules.md; gate lean, docs/gate-lean.md): one BLOCK, the rest ADVICE.
//   node pipeline/h3/fight-check.mjs <episodeDir> [--quiet]
// BLOCK (exit code 1):
//   ZOMBIE_MARTIAL  a zombie actor (cast `zombie: true`) uses a human martial / weapon / gun clip — in its segs, upper, layers,
//                   add, old-style `tracks` actions, or an `attack` whose clip is not a zombie move (the compile refuses that one
//                   itself: motion-track.js -> combat-levels.js assertZombieMove). Decided by clip metadata (family, strike,
//                   weapon, the `z_` prefix), then by name (combat-levels.js isMartialClip).
// ADVICE (taste — never a fail, never a loop; fix a row only if a viewer would notice it):
//   SPACING   two chained blows of one fighter (<= 1.2 s apart) closer than 0.45 s or further than the level allows
//             (none / ELITE 0.65 s, SKILLED 0.8 s; ORDINARY has no upper bound)
//   IDLE      a living fighter idle > 0.4 s while one of the dead stands within 2 m (a `brace` counts as ready; WAIT = a brace
//             held > 1 s with the dead that close)
//   REPEAT    the same blow twice in a row by one fighter
//   COUNT     more dead by one fighter in this stage than its level x weapon tier allows (combat-levels.js LIMITS)
//   FAST      two kills by one fighter closer than its level x tier allows
//   ZOMBIE_HUMAN_CLIP  a zombie plays a living clip that is not martial (idle_alert, walk …) — looks wrong, not a rule break
// Prints the hit-stop of every blow (freeze frames, catch-up) so the numbers can be read. Wired nowhere else.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epDir = path.resolve(args.find((a) => !a.startsWith("--")) || "");
const quiet = args.includes("--quiet");
if (!fs.existsSync(path.join(epDir, "scene.json"))) {
  console.error("usage: node pipeline/h3/fight-check.mjs <episodeDir>   (a folder with scene.json + cast.json)");
  process.exit(2);
}
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints, rootAt } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");
const CL = await imp("combat-levels.js");

const scene = readJson(path.join(epDir, "scene.json"));
const worldPath = path.join(epDir, "world.json");
const world = fs.existsSync(worldPath) ? readJson(worldPath) : null;
const cast = readJson(path.join(epDir, "cast.json"));
const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
const cfgOf = new Map(entries);
const isZ = (id) => !!(cfgOf.get(id) || {}).zombie;
const name = path.basename(epDir);
const block = [], advice = [];
const f2 = (v) => Number(v).toFixed(2);

// ---- ZOMBIE_MARTIAL & ZOMBIE_LADDER, written: every clip a zombie actor is told to play
const clipUse = (id, where, nm, seg = null) => {
  if (!nm || typeof nm !== "string") {
    if (seg && seg.ladder) block.push(`ZOMBIE_LADDER  ${id}: ${where} uses ladder — zombies can only walk stairs (z_stairs_up / z_stairs_down), never ladders`);
    return;
  }
  const k = getClip(nm);
  if (!k) return;
  if (CL.isLadderClip(k) || (seg && seg.ladder && !k.climb?.rope)) {
    block.push(`ZOMBIE_LADDER  ${id}: ${where} uses ladder clip "${nm}" — zombies can only walk stairs (z_stairs_up / z_stairs_down), never ladders`);
  } else if (CL.isBlockedZombieTraversal(k, seg)) {
    block.push(`ZOMBIE_CLIMB  ${id}: ${where} uses "${nm}" — zombies can only walk stairs (z_stairs_up / z_stairs_down), not climb ropes/walls/fences or vault`);
  } else if (CL.isMartialClip(k)) block.push(`ZOMBIE_MARTIAL  ${id}: ${where} plays "${nm}" (family ${k.family || "-"}${k.strike ? ", strikes" : ""}${k.weapon ? ", weapon" : ""}) — the dead only claw, lunge, grab, bite`);
  else if (!CL.isZombieClip(k)) advice.push(`ZOMBIE_HUMAN_CLIP  ${id}: ${where} plays the living clip "${nm}" (a z_* twin reads as the dead)`);
};
for (const [id, spec] of Object.entries(scene.actors || {})) {
  if (!isZ(id)) continue;
  const m = spec.motion || {};
  (m.segs || []).forEach((s, i) => clipUse(id, `motion.segs[${i}] @${s.t0}`, s.clip || (s.pace ? `pace:${s.pace}` : null), s));
  (m.upper || []).forEach((s, i) => clipUse(id, `motion.upper[${i}] @${s.t0}`, s.clip));
  (m.layers || []).forEach((l, j) => (l.segs || []).forEach((s, i) => clipUse(id, `motion.layers[${j}].segs[${i}] @${s.t0}`, s.clip)));
  (m.add || []).forEach((s, i) => clipUse(id, `motion.add[${i}] @${s.t0}`, s.clip));
  (spec.tracks || []).forEach((s, i) => clipUse(id, `tracks[${i}] @${s.t0 ?? s.t ?? "?"}`, s.clip));
}
for (const c of scene.contacts || []) {
  if (c.kind !== "attack" || !isZ(c.by) || !c.move || c.move === "auto") continue;
  const k = getClip(c.move);
  if (k && !CL.isZombieClip(k)) block.push(`ZOMBIE_MARTIAL  ${c.by}: attack @${c.t} on ${c.on} with "${c.move}" (family ${k.family || "-"}) — not a zombie move`);
}

// ---- compile (the engine refuses a zombie attack with a human move by itself)
let tracks = null;
try {
  if ((scene.vehicles || []).some((v) => v.model)) await (await imp("vehicle-geo.js")).prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/"); // (wave 6)
  tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
} catch (e) {
  if (/ZOMBIE_(MARTIAL|LADDER|CLIMB)/.test(String(e.message))) {
    const msg = String(e.message).replace(/^\[H3 motion\] /, "");
    if (!block.some((b) => b === msg)) block.push(msg);
  } else throw e;
}

// ---- ZOMBIE_MARTIAL, as compiled (moves the picker chose, clips the expansion added)
if (tracks) {
  for (const [id, tr] of tracks) {
    if (!isZ(id)) continue;
    const seen = new Set();
    for (const s of [...tr.segs, ...tr.layers.flatMap((l) => l.segs)]) {
      if (!s.clip || seen.has(s.clip.name)) continue;
      seen.add(s.clip.name);
      if (CL.isMartialClip(s.clip) && !block.some((b) => b.includes(`"${s.clip.name}"`) && b.includes(id))) block.push(`ZOMBIE_MARTIAL  ${id}: the compiled track plays "${s.clip.name}" @${f2(s.t0)} (family ${s.clip.family || "-"})`);
    }
  }
}

// ---- the blows, the hit-stops
const blows = tracks ? tracks.fight || [] : [];
const byActor = {};
for (const b of blows) (byActor[b.by] ||= []).push(b);
for (const list of Object.values(byActor)) list.sort((a, b) => a.t - b.t);
const lvOf = (id) => CL.combatOf(id, cfgOf.get(id) || {}, scene);

// SPACING + REPEAT
for (const [id, list] of Object.entries(byActor)) {
  const lv = lvOf(id), upper = !lv ? 0.65 : lv.level === "ORDINARY" ? Infinity : lv.level === "SKILLED" ? 0.8 : 0.65;
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], gap = b.t - a.t;
    if (gap <= 1.0) {
      if (gap < 0.45 - 1e-3) advice.push(`SPACING  ${id}: blows at ${f2(a.t)} -> ${f2(b.t)} s only ${f2(gap)} s apart (min 0.45)`);
      else if (gap > upper + 1e-3) advice.push(`SPACING  ${id}: chained blows at ${f2(a.t)} -> ${f2(b.t)} s ${f2(gap)} s apart (${lv ? lv.level : "no level"}: <= ${upper} s)`);
    }
    if (a.move === b.move && gap < 3) advice.push(`REPEAT  ${id}: "${b.move}" twice in a row (${f2(a.t)}, ${f2(b.t)} s)`);
  }
}

// kills: blows with result kill + rounds that kill (fall contacts cause "shot" from an actor)
const kills = {};
for (const b of blows) if (b.result === "kill") (kills[b.by] ||= []).push({ t: b.t, tier: CL.castTiers(cfgOf.get(b.by) || {}).hand, on: b.on });
for (const c of scene.contacts || []) {
  if (c.kind !== "fall" || c.cause !== "shot" || !c.from || !c.from.actor || typeof c.t !== "number") continue;
  const kill = c.kill ?? (isZ(c.actor) && (c.zone ?? "torso") === "head");
  if (!kill) continue;
  const T = CL.castTiers(cfgOf.get(c.from.actor) || {});
  (kills[c.from.actor] ||= []).push({ t: c.t, tier: c.gun ? CL.tierOf(c.gun === "heavy" ? "hmg" : c.gun) : T.gun || "pistol", on: c.actor });
}
// COUNT + FAST (fighters with a level)
for (const [id, list] of Object.entries(kills)) {
  const lv = lvOf(id);
  if (!lv) continue;
  list.sort((a, b) => a.t - b.t);
  const tier = CL.maxTier(list.map((k) => k.tier)), L = CL.limitFor(lv.level, tier);
  if (L && L.max != null && list.length > L.max) advice.push(`COUNT  ${id} (${lv.level}, ${tier}): ${list.length} dead in this stage, the level allows ${L.max}`);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    // (two gun kills use the gun's spacing; a kill by hand keeps the hand weapon's)
    const g = CL.limitFor(lv.level, CL.isGunTier(a.tier) && CL.isGunTier(b.tier) ? CL.maxTier([a.tier, b.tier]) : b.tier).gap;
    if (b.t - a.t < g - 1e-3) advice.push(`FAST  ${id} (${lv.level}, ${b.tier}): kills at ${f2(a.t)} -> ${f2(b.t)} s, ${f2(b.t - a.t)} s apart (min ${g})`);
  }
}

// IDLE under threat (living fighters: they strike, or hold a weapon, or have a level)
if (tracks) {
  const FPS = 30, frames = Math.round(scene.duration * FPS);
  const killedAt = {};
  for (const b of blows) if (b.result === "kill") killedAt[b.on] = Math.min(killedAt[b.on] ?? Infinity, b.t);
  for (const c of scene.contacts || []) if (c.kind === "fall" && typeof c.t === "number" && (c.kill ?? (isZ(c.actor) && c.zone === "head"))) killedAt[c.actor] = Math.min(killedAt[c.actor] ?? Infinity, c.t);
  const zs = [...tracks.keys()].filter(isZ);
  const fighters = [...tracks.keys()].filter((id) => !isZ(id) && (byActor[id] || (cfgOf.get(id) || {}).melee || (cfgOf.get(id) || {}).longGun || (cfgOf.get(id) || {}).pistol || (cfgOf.get(id) || {}).combat));
  // the dead on their feet at t (pelvis up, not killed)
  const upCache = new Map();
  const zUp = (z, f) => {
    const key = z + "|" + f;
    if (!upCache.has(key)) {
      const tr = tracks.get(z), t = f / FPS;
      const J = worldJoints(tr, evalTrack(tr, t));
      upCache.set(key, t < (killedAt[z] ?? Infinity) && J.pelvisP.y - (rootAt(tr, t).y || 0) > 0.5 * tr.dims.scale ? rootAt(tr, t) : null);
    }
    return upCache.get(key);
  };
  // (on camera: a test stage plays several scenes on patches of one floor — the dead standing by off-shot are no threat yet;
  //  "on camera" = within 6 m of where the active shot looks)
  const camShots = (scene.camera && scene.camera.shots) || [];
  const onCam = (p, t) => {
    if (!camShots.length) return true;
    const s = camShots.find((c) => t >= c.t0 && t < c.t1) || (t >= camShots[camShots.length - 1].t1 ? camShots[camShots.length - 1] : null);
    if (!s || !s.look0) return !!s;
    const k = Math.min(1, Math.max(0, (t - s.t0) / Math.max(1e-3, s.t1 - s.t0))), L1 = s.look1 || s.look0;
    return Math.hypot(p.x - (s.look0[0] + (L1[0] - s.look0[0]) * k), p.z - (s.look0[2] + (L1[2] - s.look0[2]) * k)) < 6;
  };
  const shotsOf = (id) => (scene.shots || []).filter((s) => (s.actor || "you") === id).map((s) => s.t);
  for (const id of fighters) {
    const tr = tracks.get(id), mine = byActor[id] || [], shots = shotsOf(id);
    let run = null, brace = null;
    const close = (kind, r, f) => {
      const len = (f - r) / FPS;
      if (kind === "idle" && len > 0.4 + 1e-6) advice.push(`IDLE  ${id}: idle ${f2(len)} s (${f2(r / FPS)} -> ${f2(f / FPS)} s) with the dead within 2 m`);
      if (kind === "brace" && len > 1.0 + 1e-6) advice.push(`WAIT  ${id}: brace held ${f2(len)} s (${f2(r / FPS)} -> ${f2(f / FPS)} s) with the dead within 2 m`);
    };
    for (let f = 0; f <= frames; f++) {
      const t = f / FPS, me = rootAt(tr, t);
      const threat = onCam(me, t) && zs.some((z) => { const p = zUp(z, f); return p && Math.hypot(p.x - me.x, p.z - me.z) < 2; });
      const seg = tr.segs.filter((s) => s.t0 <= t).pop();
      const clip = seg && seg.clip;
      const prev = rootAt(tr, Math.max(0, t - 1 / FPS));
      const moving = Math.hypot(me.x - prev.x, me.z - prev.z) * FPS > 0.25;
      const striking = mine.some((b) => t >= b.t0 - 0.05 && t <= b.t1 + 0.05);
      const firing = shots.some((s) => Math.abs(s - t) < 0.35);
      const holding = tr.reach.some((r) => !r.clipGrip && !(r.target && r.target.actor === id) && t >= r.t0 && t <= (r.t1 ?? Infinity));
      const oneShot = clip && clip.kind === "oneshot" && t < seg.t0 + clip.dur / (seg.rate || 1);
      const ready = clip && /^brace/.test(clip.name);
      const kind = !threat || moving || striking || firing || holding || oneShot ? null : ready ? "brace" : "idle";
      if (kind !== (run && run.kind)) {
        if (run) close(run.kind, run.f, f);
        run = kind ? { kind, f } : null;
      }
    }
    if (run) close(run.kind, run.f, frames);
  }
}

// ---- report
console.log(`[H3 FIGHT CHECK] ${name}: ${blows.length} blows by ${Object.keys(byActor).length} fighters`);
if (!quiet && blows.length) {
  console.log("  hit-stops (t · attacker -> target · move · result · weight · tempo · freeze frames + catch-up s):");
  for (const b of blows) console.log(`    ${f2(b.t).padStart(6)}  ${b.by} -> ${b.on}  ${b.move}  ${b.result}  ${b.weight}  ${b.tempo || "-"}${b.level ? ` (${b.level})` : ""}  ${b.hold ? `${Math.round(b.hold * 30)} f + ${f2(b.catch)} s` : "none"}  · wind-up ${f2(b.t - b.t0)} s, follow ${f2(b.t1 - b.t)} s`);
}
for (const [id] of entries) {
  const lv = lvOf(id);
  if (lv) console.log(`  level  ${id}: ${lv.level} · tempo ${lv.tempo} · weapons ${JSON.stringify(lv.tiers)} · kills ${(kills[id] || []).length}`);
}
for (const b of block) console.log(`  BLOCK   ${b}`);
const shown = quiet ? advice.slice(0, 12) : advice;
for (const a of shown) console.log(`  advice  ${a}`);
if (shown.length < advice.length) console.log(`  advice  … ${advice.length - shown.length} more`);
console.log(`[H3 FIGHT CHECK] ${block.length ? `BLOCK ${block.length}` : "clean"} · advice ${advice.length}`);
process.exit(block.length ? 1 : 0);
