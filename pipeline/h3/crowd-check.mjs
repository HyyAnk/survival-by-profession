// Measures how the simulated crowds of an H3 stage MOVE (owner 2026-12-11, H3-E903 test render: "giật và lộn xộn hơi bị
// nhanh quá so với môi trường thực tế"), straight from crowd-sim.js in Node — no browser:
//   jerk       acceleration per frame (m/s²) and its frame-to-frame change (m/s³) of every member on its feet and moving
//   turn       change of walking direction per frame (deg) and of facing (yaw, deg) — corners every few frames = jerky
//   slide      feet that do not match the ground: |distance moved − gait cycles × stride| (m/s, crowd-sim CROWD_STRIDE)
//   pace       speed per state in % of a person's walk (pace.js: walk 100, z_wander 20, z_chase 160 …)
//   onset      when each member first reaches 70 % of its top speed after its crowd starts: all at once = a drilled
//              squad, spread over a second or more = people (and the dead) reacting one by one
//   overlap    standing members closer than 90 % of two body radii (owner: ≤ 10 % overlap standing)
//   seek       the same frame evaluated as f/30 and as block-start + local/30 (a render block starting mid-way) must match
//   node pipeline/h3/crowd-check.mjs <stageDir> [--fps 30] [--json out.json] [--quiet]
//   (stageDir = a folder with scene.json + world.json + cast.json, e.g. episodes/_h3_crowd_test or
//    episodes/H3-E903_riot_police_officer_zombie/h3/stages/s04_precinct_hall)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
if (!epArg) {
  console.error("Usage: node pipeline/h3/crowd-check.mjs <stageDir> [--fps 30] [--json file] [--quiet]");
  process.exit(1);
}
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const FPS = Number(opt("--fps", 30));
const dir = path.resolve(epArg);
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const CS = await imp("crowd-sim.js");
const { compileSceneTracks, rootAt } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const scene = readJson(path.join(dir, "scene.json"));
if (!scene.crowds?.length) {
  console.log("[H3 CROWD CHECK] no crowds in this stage.");
  process.exit(0);
}
const world = fs.existsSync(path.join(dir, "world.json")) ? readJson(path.join(dir, "world.json")) : {};
const cast = fs.existsSync(path.join(dir, "cast.json")) ? readJson(path.join(dir, "cast.json")) : { actors: {} };
const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
let tracks = new Map();
try {
  if ((scene.vehicles || []).some((v) => v.model)) {
    await (await imp("vehicle-geo.js")).prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/");
  }
  tracks = compileSceneTracks(scene, entries, (id, c) => dimsForRig(c.rig ?? cast.rig, c), null, world);
} catch (e) {
  console.warn(`[H3 CROWD CHECK] actor tracks not compiled (${e.message.split("\n")[0]}) — actors stand at their first spot`);
}
const actorPosAt = (id, tt) => {
  const sp = scene.actors?.[id];
  if (!sp) return null;
  if ((sp.showAt != null && tt < sp.showAt) || (sp.hideAt != null && tt >= sp.hideAt)) return null;
  const mt = tracks.get?.(id);
  if (mt) { const r = rootAt(mt, tt); return { x: r.x, z: r.z }; }
  const seg = (sp.tracks || []).find((s) => tt >= s.t0 && tt < s.t1) || sp.tracks?.[0];
  return seg?.pos ? { x: seg.pos[0], z: seg.pos[1] } : null;
};

const t0 = performance.now();
const sim = CS.compileCrowds({ sceneSpec: scene, world, actorPosFn: actorPosAt, rootOf: actorPosAt, cast, tracks });
const bakeMs = performance.now() - t0;
const N = sim.count, D = sim.duration, F = Math.floor(D * FPS);
const dt = 1 / FPS;
const WALK = 1.32 / 1.02;
const NAME = Object.fromEntries(Object.entries(CS).filter(([k, v]) => k.startsWith("CS_") && typeof v === "number").map(([k, v]) => [v, k.slice(3).toLowerCase()]));
const MOVING = new Set([CS.CS_SHAMBLE, CS.CS_CHASE, CS.CS_WALK, CS.CS_PANIC_RUN, CS.CS_FLEE, CS.CS_SQUEEZE]);
// stride of one gait cycle (two steps) at height 1, matched to the pose's leg swing (crowd.js evalCrowdPose); the engine's
// own table wins when it has one
const STRIDE = CS.CROWD_STRIDE || { walk: 1.3, chase: 1.75, run: 2.1, shamble: 1.0, squeeze: 1.25 };
const strideOf = (m, st) => {
  const h = m.height || 1;
  if (CS.crowdStride) return CS.crowdStride(m, st);
  if (st === CS.CS_WALK) return STRIDE.walk * h;
  if (st === CS.CS_SQUEEZE) return STRIDE.squeeze * h;
  if (st === CS.CS_PANIC_RUN || (st === CS.CS_FLEE && m.living)) return STRIDE.run * h;
  if (st === CS.CS_CHASE) return STRIDE.chase * h;
  return STRIDE.shamble * h;
};

const q = (arr, p) => {
  if (!arr.length) return 0;
  const s = Float64Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
};
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

const acc = [], jerk = [], turn = [], yawStep = [], slide = [], slideRel = [];
const speedBy = new Map();
const onsets = [];
let overlapFrames = 0, pairChecks = 0, minPair = Infinity;
const ev = new Array(N);
for (let i = 0; i < N; i++) {
  const m = sim.members[i];
  let prev = null, prev2 = null, prevV = null, prevA = null, vmax = 0;
  const speeds = [];
  for (let f = 0; f <= F; f++) {
    const t = f / FPS;
    const e = sim.evalMember(i, t);
    if (prev && prev2 && e.visible && MOVING.has(e.state) && MOVING.has(prev.state) && MOVING.has(prev2.state)) {
      const vx = (e.x - prev.x) / dt, vz = (e.z - prev.z) / dt;
      const sp = Math.hypot(vx, vz);
      const pvx = (prev.x - prev2.x) / dt, pvz = (prev.z - prev2.z) / dt;
      const ax = (vx - pvx) / dt, az = (vz - pvz) / dt;
      acc.push(Math.hypot(ax, az));
      if (prevA) jerk.push(Math.hypot(ax - prevA[0], az - prevA[1]) / dt);
      prevA = [ax, az];
      if (sp > 0.3 && Math.hypot(pvx, pvz) > 0.3) turn.push(Math.abs(wrap(Math.atan2(vx, vz) - Math.atan2(pvx, pvz))) * 180 / Math.PI);
      yawStep.push(Math.abs(wrap(e.yaw - prev.yaw)) * 180 / Math.PI);
      const dist = Math.hypot(e.x - prev.x, e.z - prev.z);
      const gait = Math.abs(e.phase - prev.phase) * strideOf(m, prev.state);
      slide.push(Math.abs(dist - gait) / dt);
      if (dist > 0.005) slideRel.push(Math.abs(dist - gait) / dist);
      const key = `${m.living ? "living" : "dead"}:${NAME[e.state]}`;
      if (!speedBy.has(key)) speedBy.set(key, []);
      speedBy.get(key).push(sp / (WALK * (m.height || 1)));
      speeds.push([t, sp]);
      vmax = Math.max(vmax, sp);
    } else prevA = null;
    prev2 = prev;
    prev = e;
  }
  // onset: first time at 70 % of the member's top speed, after its crowd's start
  if (vmax > 0.5) {
    const startT = m.t0 || 0;
    const hit = speeds.find(([t, s]) => t >= startT && s >= vmax * 0.7);
    if (hit) onsets.push({ crowd: m.crowdId, dt: hit[0] - startT });
  }
}
for (let f = 0; f <= F; f += 3) {
  const t = f / FPS;
  const up = [];
  for (let i = 0; i < N; i++) {
    const e = sim.evalMember(i, t);
    if (e.visible && e.alive && e.state !== CS.CS_FALL && e.state !== CS.CS_DEAD && Math.abs(e.y || 0) < 0.3) up.push(e);
  }
  for (let a = 0; a < up.length; a++) {
    for (let b = a + 1; b < up.length; b++) {
      const d = Math.hypot(up[a].x - up[b].x, up[a].z - up[b].z);
      if (d > 1.0) continue;
      pairChecks++;
      if (d < minPair) minPair = d;
      if (d < 0.46 * 0.9) overlapFrames++;
    }
  }
}
// seek: the same frame from a block that starts at frame S (render blocks start mid-way)
let seekDiff = 0, seekMax = 0;
for (const S of [37, 68, 101]) {
  for (let f = S; f <= Math.min(F, S + 90); f++) {
    const ta = f / FPS, tb = S / FPS + (f - S) / FPS;
    for (let i = 0; i < N; i++) {
      const a = sim.evalMember(i, ta), b = sim.evalMember(i, tb);
      const d = Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.yaw - b.yaw) + Math.abs(a.phase - b.phase) + (a.state !== b.state ? 1 : 0);
      if (d > 1e-4) seekDiff++;
      seekMax = Math.max(seekMax, d);
    }
  }
}

const byCrowd = {};
for (const o of onsets) (byCrowd[o.crowd] ||= []).push(o.dt);
const report = {
  stage: path.relative(ROOT, dir).replace(/\\/g, "/"),
  members: N,
  bakeMs: Math.round(bakeMs),
  accel: { p50: +q(acc, 0.5).toFixed(2), p95: +q(acc, 0.95).toFixed(2), p99: +q(acc, 0.99).toFixed(2) },
  jerk: { p50: +q(jerk, 0.5).toFixed(1), p95: +q(jerk, 0.95).toFixed(1) },
  turnDeg: { p50: +q(turn, 0.5).toFixed(2), p95: +q(turn, 0.95).toFixed(2), p99: +q(turn, 0.99).toFixed(2) },
  yawStepDeg: { p95: +q(yawStep, 0.95).toFixed(2), p99: +q(yawStep, 0.99).toFixed(2) },
  slide: { mean: +mean(slide).toFixed(3), p95: +q(slide, 0.95).toFixed(3), relP50: +q(slideRel, 0.5).toFixed(3) },
  pacePct: Object.fromEntries([...speedBy].sort().map(([k, v]) => [k, { p50: Math.round(q(v, 0.5) * 100), p95: Math.round(q(v, 0.95) * 100), n: v.length }])),
  onset: Object.fromEntries(Object.entries(byCrowd).map(([k, v]) => [k, { min: +q(v, 0).toFixed(2), p50: +q(v, 0.5).toFixed(2), max: +q(v, 1).toFixed(2), n: v.length }])),
  overlap: { minPair: +minPair.toFixed(3), under90pct: overlapFrames, pairs: pairChecks },
  seek: { framesOff: seekDiff, max: +seekMax.toFixed(5) },
};
if (args.includes("--json")) fs.writeFileSync(path.resolve(opt("--json")), JSON.stringify(report, null, 2));
if (!args.includes("--quiet")) {
  const r = report;
  console.log(`[H3 CROWD CHECK] ${r.stage} · ${N} members · bake ${r.bakeMs} ms`);
  console.log(`  accel m/s²  p50 ${r.accel.p50}  p95 ${r.accel.p95}  p99 ${r.accel.p99}   jerk m/s³ p50 ${r.jerk.p50} p95 ${r.jerk.p95}`);
  console.log(`  turn °/frame p50 ${r.turnDeg.p50}  p95 ${r.turnDeg.p95}  p99 ${r.turnDeg.p99}   yaw step p95 ${r.yawStepDeg.p95} p99 ${r.yawStepDeg.p99}`);
  console.log(`  foot slide  mean ${r.slide.mean} m/s  p95 ${r.slide.p95} m/s  (median ${(r.slide.relP50 * 100).toFixed(0)} % of the step)`);
  console.log(`  pace % walk ${Object.entries(r.pacePct).map(([k, v]) => `${k} ${v.p50} (p95 ${v.p95})`).join(" · ")}`);
  console.log(`  onset s     ${Object.entries(r.onset).map(([k, v]) => `${k} ${v.min}–${v.p50}–${v.max}`).join(" · ")}`);
  console.log(`  overlap     min pair ${r.overlap.minPair} m · ${r.overlap.under90pct} / ${r.overlap.pairs} close pairs under 0.414 m`);
  console.log(`  seek        ${r.seek.framesOff} member-frames differ (max ${r.seek.max})`);
}
