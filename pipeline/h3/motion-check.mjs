// Measures a stage that uses the H3 motion core, straight from the pure motion functions (no browser):
//   1) planted-foot drift   world movement of a pinned ankle per frame (must be ~0)
//   2) ground slide         fastest horizontal movement of a foot that is flat on the ground but not pinned
//   3) floor                lowest body point under / over the ground (feet, and the whole body when it lies)
//   5) contact gap          reach: distance between a hand / foot and the spot on the other body it holds — measured
//                           against the other body AS DRAWN (its final pose), not against what the reach aimed at
//   6) bone drift & sub-frame (f + 0.5): rigid bone length drift % + half-frame sink + hand-to-self-body penetration
//   4) pops                 a frame-to-frame jump of a joint that the frames around it do not explain (a jump right
//                           after a shot, a hit or a landing is listed apart as an impact accent)
//   node pipeline/h3/motion-check.mjs episodes/_h3_motion_test [--fps 30] [--json out.json] [--compare prev.json]
//   node pipeline/h3/motion-check.mjs --feet-library --fps 60 --strict-feet --json feet.json
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";
import { footAudit, shoeProbe } from "./foot-audit.mjs";
import { footLog, scanLibrary } from "./foot-library.mjs";

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("-"));
if (!epArg && !args.includes("--feet-library")) {
  console.error("Usage: node pipeline/h3/motion-check.mjs <episodeDir> | --feet-library [--fps 30] [--json file] [--strict-feet]");
  process.exit(1);
}
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const FPS = Number(opt("--fps", 30));
if (!Number.isFinite(FPS) || FPS <= 0) throw new Error("--fps must be positive and finite");
if (args.includes("--feet-library")) {
  const scan = await scanLibrary(FPS, opt("--json", null));
  process.exit(Object.keys(scan.errors).length || (args.includes("--strict-feet") && scan.flagged.length) ? 1 : 0);
}

const probe = await shoeProbe();
const epDir = path.resolve(epArg);
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints, trackEvents, bodyPoint, SINK } = await imp("motion-track.js");
const { dimsForRig, bodySpheres } = await imp("motion-ik.js");
const { contactAllowance } = await imp("contact-shells.js");

const scene = readJson(path.join(epDir, "scene.json"));
const worldPath = path.join(epDir, "world.json");
const world = fs.existsSync(worldPath) ? readJson(worldPath) : null;
if (args.includes("--no-piles")) scene.piles = false; // (A/B: bodies on the ground are not ground)
const cast = readJson(path.join(epDir, "cast.json"));
const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors);
if ((scene.vehicles || []).some((v) => v.model)) {
  await (await imp("vehicle-geo.js")).prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/"); // (wave 6)
  (await imp("motion-vehicle.js")).attachWatercraftEnv(scene, world);
  (await imp("motion-aircraft.js")).attachAircraftEnv(scene, world);
}
const tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
if (!tracks.size) {
  console.log("[H3 MOTION CHECK] no actor with a motion track in this stage.");
  process.exit(0);
}

const mm = (v) => (v * 1000).toFixed(2);
const report = { fps: FPS, duration: scene.duration, actors: {} };
const frames = Math.round(scene.duration * FPS);
const JOINTS = ["pelvisRot", "lowSpineRot", "upChestRot", "headRot", "shL", "shR", "hipL", "hipR"];
const HINGES = ["elL", "elR", "kneeL", "kneeR", "ankleL", "ankleR", "ankleRollL", "ankleRollR"];
const BONE_LINKS = [
  ["pelvisP", "chestP"], ["chestP", "neckP"], ["neckP", "headP"],
  ["shLP", "elLP"], ["elLP", "haLP"], ["shRP", "elRP"], ["elRP", "haRP"],
  ["hipLP", "knLP"], ["knLP", "anLP"], ["hipRP", "knRP"], ["knRP", "anRP"],
];
const SELF_SPHERES = new Set(["head", "chest", "pelvis"]);
let worst = { drift: 0, slide: 0, sink: 0, pop: 0, boneDrift: 0, selfPen: 0 };

function measureBoneAndSelf(W, D, t, refBone, boneDrift, selfPen, sink) {
  for (const [name, c, r] of bodySpheres(W._F, D)) {
    const v = (c.y - r) * D.scale;
    if (v < sink.min) Object.assign(sink, { min: v, at: t, who: name });
  }
  for (const [a, b] of BONE_LINKS) {
    const len = W[a].distanceTo(W[b]);
    const key = `${a}-${b}`;
    if (refBone[key] == null) refBone[key] = len;
    else if (refBone[key] > 1e-6) {
      const pct = (Math.abs(len - refBone[key]) / refBone[key]) * 100;
      if (pct > boneDrift.maxPct) Object.assign(boneDrift, { maxPct: pct, link: key, at: t });
    }
  }
  for (const s of ["L", "R"]) {
    const ha = W._F["ha" + s + "P"];
    for (const [bn, c, r] of bodySpheres(W._F, D)) {
      if (!SELF_SPHERES.has(bn)) continue;
      const pen = (r + D.handR - ha.distanceTo(c)) * D.scale;
      if (pen > selfPen.max) Object.assign(selfPen, { max: pen, at: t, hand: s, part: bn });
    }
  }
}

for (const [id, tr] of tracks) {
  const D = tr.dims;
  const flatY = D.ankleH * D.scale;
  const audit = footAudit(tr, probe);
  const A = {
    drift: { max: 0, sum: 0, n: 0, at: 0 },
    slide: { max: 0, at: 0, foot: "" },
    sink: { min: Infinity, at: 0, who: "" },
    lyingFloat: { max: 0, at: 0 },
    boneDrift: { maxPct: 0, link: "", at: 0 },
    selfPen: { max: 0, at: 0, hand: "", part: "" },
    wristFree: { maxDeg: 0, at: 0, side: "" },
    pops: [],
    locks: { L: tr.locks.L.length, R: tr.locks.R.length },
  };
  let prev = null;
  const refBone = {};
  const bite = { n: 0, far: 0, sum: 0, off: 0, offAt: 0 }; // the face of a biter: distance to the prey, and how far it looks away from it
  const gaps = {}; // reach: how far the hand / foot stays from the spot it holds (full-weight frames)
  const deltas = []; // per frame: { t, joint -> deg }
  for (let f = 0; f <= frames; f++) {
    const t = f / FPS;
    const res = evalTrack(tr, t);
    const W = worldJoints(tr, res);
    audit.sample(t, res, W);
    measureBoneAndSelf(W, D, t, refBone, A.boneDrift, A.selfPen, A.sink);
    // sub-frame midpoint (check_bones.cpp): catches half-frame ground dips or bone glitches between 30fps ticks
    if (f < frames) {
      const tMid = (f + 0.5) / FPS;
      const resMid = evalTrack(tr, tMid);
      measureBoneAndSelf(worldJoints(tr, resMid), D, tMid, refBone, A.boneDrift, A.selfPen, A.sink);
    }
    for (const s of ["L", "R"]) {
      if (res.reaching?.["hand" + s]?.w > 0.05) continue; // ignore deliberate weapon/prop grip wrist alignment
      const wq = res.pose.q["wrist" + s];
      const deg = 2 * Math.acos(Math.min(1, Math.abs(wq.w))) * 57.2958;
      if (deg > A.wristFree.maxDeg) A.wristFree = { maxDeg: deg, at: t, side: s };
    }
    for (const [limb, rc] of Object.entries(res.reaching || {})) {
      if (rc.w < 0.98) continue;
      // the spec behind it: a hand that has let go (a shove) no longer holds anything
      const side = limb.endsWith("L") ? "L" : "R";
      const hand = limb.startsWith("hand");
      const spec = tr.reach.find((r) => r.limb === limb && t >= r.t0 && (r.t1 == null || t <= r.t1));
      if (spec && spec.freezeAt != null && t > spec.freezeAt) continue;
      // a blow is judged at the moment it lands (after it the body that was hit flies off)
      if (spec && spec.t1 != null && spec.t1 - spec.t0 < 0.6 && Math.abs(t - (spec.t0 + (spec.fade ?? 0))) > 0.5 / FPS + 1e-6) continue;
      let gap = rc.gap;
      const tg = spec && spec.target;
      if (tg && tg.actor && tg.actor !== id && tg.point !== "nearest" && !spec.tip && tracks.has(tg.actor)) {
        const other = tracks.get(tg.actor);
        const J = worldJoints(other, evalTrack(other, t));
        const spot = bodyPoint(J, tg, W[(hand ? "sh" : "hip") + side + "P"]);
        const skin = (spec.surface ?? spot.surface) + (hand ? 0 : D.ankleH * D.scale);
        gap = Math.abs(W[(hand ? "ha" : "an") + side + "P"].distanceTo(spot.world) - skin);
      }
      const g = (gaps[limb] ||= { max: 0, at: 0, n: 0 });
      g.n++;
      if (gap > g.max) Object.assign(g, { max: gap, at: t });
    }
    if (res.biting && res.biting.w > 0.98) {
      const head = W.headP;
      const d = head.distanceTo(res.biting.world);
      // where the face points (world): the head's own +z, turned by the root
      const f = W._F.headQ ? null : null;
      const fz = { x: 0, y: 0, z: 1 };
      const q = W._F.headQ;
      const vx = 2 * (q.x * q.z + q.w * q.y), vy = 2 * (q.y * q.z - q.w * q.x), vz = 1 - 2 * (q.x * q.x + q.y * q.y);
      const c = Math.cos(res.root.yaw), s = Math.sin(res.root.yaw);
      const wx = vx * c + vz * s, wz = -vx * s + vz * c;
      const to = { x: res.biting.world.x - head.x, y: res.biting.world.y - head.y, z: res.biting.world.z - head.z };
      const len = Math.hypot(to.x, to.y, to.z) || 1;
      const ang = d > 0.12 ? Math.acos(Math.max(-1, Math.min(1, (wx * to.x + vy * to.y + wz * to.z) / len))) * 57.2958 : 0;
      bite.n++;
      bite.sum += d;
      bite.far = Math.max(bite.far, d);
      if (ang > bite.off) Object.assign(bite, { off: ang, offAt: t });
    }
    if (res.groundK > 0.98) {
      // a resting body: how far its torso hangs over the ground (0 = it lies on it)
      let low = Infinity;
      for (const [name, c, r] of bodySpheres(W._F, D)) if (["pelvis", "belly", "chest", "head"].includes(name)) low = Math.min(low, (c.y - r) * D.scale);
      if (low > A.lyingFloat.max) A.lyingFloat = { max: low, at: t };
    }
    if (prev) {
      for (const foot of ["L", "R"]) {
        const a0 = prev.W["an" + foot + "P"], a1 = W["an" + foot + "P"];
        const d = Math.hypot(a1.x - a0.x, a1.z - a0.z);
        if (prev.res.feet[foot].w > 0.999 && res.feet[foot].w > 0.999) {
          A.drift.sum += d;
          A.drift.n++;
          if (d > A.drift.max) A.drift = { ...A.drift, max: d, at: t };
        } else if (res.groundK < 0.05 && prev.res.groundK < 0.05 && a0.y < flatY + 0.003 && a1.y < flatY + 0.003) {
          // flat on the ground although the clip does not pin it (toe-off, heel strike, a settling step)
          if (d > A.slide.max) A.slide = { max: d, at: t, foot };
        }
      }
      const row = { t };
      for (const k of JOINTS) row[k] = (2 * Math.acos(Math.min(1, Math.abs(prev.res.pose.q[k].dot(res.pose.q[k]))))) * 57.2958;
      for (const k of HINGES) row[k] = Math.abs(res.pose.n[k] - prev.res.pose.n[k]) * 57.2958;
      row.root = Math.hypot(res.root.x - prev.res.root.x, res.root.z - prev.res.root.z) * 100; // cm
      row.pelvisY = Math.abs(W.pelvisP.y - prev.W.pelvisP.y) * 100; // cm
      deltas.push(row);
    }
    prev = { res, W };
  }
  // pops: a frame step far larger than the steps before and after it
  for (let i = 1; i + 1 < deltas.length; i++) {
    for (const k of [...JOINTS, ...HINGES, "root", "pelvisY"]) {
      const d = deltas[i][k];
      const around = Math.max(deltas[i - 1][k], deltas[i + 1][k]);
      const unit = k === "root" || k === "pelvisY" ? "cm" : "deg";
      const floor = unit === "cm" ? 3 : 14;
      if (d > floor && d > around * 2.2 + floor * 0.5) A.pops.push({ t: Number(deltas[i].t.toFixed(3)), joint: k, step: Number(d.toFixed(1)), around: Number(around.toFixed(1)), unit });
    }
  }
  // a jump right after an impact (a shot fired, a hit taken, a body landing) is an accent, not a pop
  const impacts = [...tr.shots, ...tr.hits.map((h) => h.t), ...tr.reach.filter((r) => r.push).map((r) => r.push.t - r.push.dur), ...trackEvents(tr).filter((e) => !e.name.startsWith("step_") && !/ready|unholster|sit_up|on_feet/.test(e.name)).map((e) => e.t)];
  for (const p of A.pops) p.impact = impacts.some((ti) => p.t >= ti - 0.04 && p.t <= ti + 0.3);
  A.accents = A.pops.filter((p) => p.impact);
  A.pops = A.pops.filter((p) => !p.impact);
  A.fastest = [...JOINTS, ...HINGES].map((k) => deltas.reduce((m, r) => (r[k] > m.step ? { joint: k, step: r[k], t: r.t } : m), { joint: k, step: 0, t: 0 })).sort((a, b) => b.step - a.step).slice(0, 3);
  A.events = trackEvents(tr).filter((e) => !e.name.startsWith("step_")).map((e) => `${e.t.toFixed(2)} ${e.name}`);
  A.feet = audit.result;
  const issues = A.feet.flags.length > 0;
  footLog(issues ? "WARN" : "OK", id, Object.entries(A.feet.peaks).map(([key, peak]) => `${key} ${peak.value.toFixed(2)}`).join(" · "));
  if (issues && args.includes("--strict-feet")) process.exitCode = 1;
  report.actors[id] = A;
  worst.drift = Math.max(worst.drift, A.drift.max);
  worst.slide = Math.max(worst.slide, A.slide.max);
  worst.sink = Math.min(worst.sink, A.sink.min);
  worst.pop = Math.max(worst.pop, A.pops.length);
  worst.boneDrift = Math.max(worst.boneDrift, A.boneDrift.maxPct);
  worst.selfPen = Math.max(worst.selfPen, A.selfPen.max);

  console.log(`\n${id}  (${D.rig}, scale ${D.scale.toFixed(3)}, plants L ${A.locks.L} / R ${A.locks.R})`);
  console.log(`  planted-foot drift   max ${mm(A.drift.max)} mm/frame at ${A.drift.at.toFixed(2)}s · mean ${mm(A.drift.n ? A.drift.sum / A.drift.n : 0)} mm/frame over ${A.drift.n} planted frames`);
  console.log(`  ground slide (unpinned, flat on the ground)   max ${mm(A.slide.max)} mm/frame${A.slide.max ? ` at ${A.slide.at.toFixed(2)}s (${A.slide.foot})` : ""}`);
  console.log(`  lowest body point    ${mm(A.sink.min)} mm (${A.sink.who}) at ${A.sink.at.toFixed(2)}s${A.sink.min < -2 ? "   <-- UNDER THE GROUND" : ""}`);
  if (A.boneDrift.maxPct > 0.1) console.log(`  BONE DRIFT           max ${A.boneDrift.maxPct.toFixed(2)} % (${A.boneDrift.link}) at ${A.boneDrift.at.toFixed(2)}s`);
  if (A.selfPen.max > 0.008) console.log(`  HAND IN OWN BODY     max ${mm(A.selfPen.max)} mm (hand${A.selfPen.hand} -> ${A.selfPen.part}) at ${A.selfPen.at.toFixed(2)}s`);
  if (A.wristFree.maxDeg > 75) console.log(`  free-hand wrist max  ${A.wristFree.maxDeg.toFixed(0)} deg (wrist${A.wristFree.side}) at ${A.wristFree.at.toFixed(2)}s`);
  if (A.lyingFloat.max > 0) console.log(`  resting body over the ground   max ${mm(A.lyingFloat.max)} mm at ${A.lyingFloat.at.toFixed(2)}s`);
  console.log(`  fastest joints       ${A.fastest.map((x) => `${x.joint} ${x.step.toFixed(0)} deg/frame @${x.t.toFixed(2)}s`).join(" · ")}`);
  console.log(A.pops.length ? `  POPS (${A.pops.length}): ${A.pops.slice(0, 8).map((p) => `${p.t}s ${p.joint} ${p.step}${p.unit} (around ${p.around})`).join(" · ")}` : "  pops                 none");
  if (A.accents.length) console.log(`  impact accents (${A.accents.length}, on a shot / hit / landing): ${A.accents.slice(0, 8).map((p) => `${p.t}s ${p.joint} ${p.step}${p.unit}`).join(" · ")}`);
  A.bite = bite;
  if (bite.n) console.log(`  bite (face to the prey)   mean ${mm(bite.sum / bite.n)} mm · furthest ${mm(bite.far)} mm · the face looks at most ${bite.off.toFixed(0)} deg away from it (at ${bite.offAt.toFixed(2)}s) over ${bite.n} frames`);
  A.gaps = gaps;
  if (Object.keys(gaps).length) console.log(`  contact gap (hand / foot to the spot it holds)   ${Object.entries(gaps).map(([k, g]) => `${k} max ${mm(g.max)} mm at ${g.at.toFixed(2)}s over ${g.n} frames`).join(" · ")}`);
  if (A.events.length) console.log(`  events               ${A.events.join(" · ")}`);
}
// bodies inside each other: torso and head spheres of every pair of actors, against the owner's rule — on their feet at
// most ~10 % of the thinner part, once one of them is down ~40 % (a bite or a hold comes close by design)
{
  const ids = [...tracks.keys()];
  const worstPair = {};
  let deepest = { deep: 0 };
  let stillWorst = { over: 0 };
  const downSince = {};
  const stood = { n: 0, top: 0 };
  const sm = (x) => Math.max(0, Math.min(1, x)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, x)));
  for (let f = 0; f <= frames; f += 2) {
    const t = f / FPS;
    const S = ids.map((id) => {
      const tr = tracks.get(id);
      const res = evalTrack(tr, t);
      const W = worldJoints(tr, res);
      const D = tr.dims;
      for (const k of ["L", "R"]) if (res.standsOn && res.standsOn[k] > 0.02 && res.feet[k].w > 0.5) {
        stood.n++;
        if (res.standsOn[k] > stood.top) Object.assign(stood, { top: res.standsOn[k], id, t });
      }
      if (res.groundK > 0.98) downSince[id] ??= t;
      else delete downSince[id];
      return { rest: sm((res.groundK - 0.3) / 0.4), gk: res.groundK, still: res.groundK < 0.02 || (downSince[id] != null && t - downSince[id] > 0.6), list: [[W.pelvisP, D.pelvisR * D.scale], [W.chestP.clone().lerp(W.neckP, 0.5), D.chestR * D.scale], [W.headP, D.headR * D.scale]] };
    });
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      const A=tracks.get(ids[a]), B=tracks.get(ids[b]);
      const sink = A.spec.solidContacts || B.spec.solidContacts ? contactAllowance(A,B,t)
        : SINK.up + (SINK.down - SINK.up) * Math.max(S[a].rest, S[b].rest);
      let over = 0, deep = 0;
      for (const [pa, ra] of S[a].list) for (const [pb, rb] of S[b].list) {
        const d = ra + rb - pa.distanceTo(pb);
        if (d - sink * 2 * Math.min(ra, rb) > over) {
          over = d - sink * 2 * Math.min(ra, rb);
          deep = d;
        }
        if (d > deepest.deep) deepest = { deep: d, t, key: ids[a] + " + " + ids[b] };
      }
      const key = ids[a] + " + " + ids[b];
      if (over > (worstPair[key]?.over ?? 0.005)) worstPair[key] = { over, deep, t, down: Math.max(S[a].rest, S[b].rest) > 0.5 };
      // (the same once both lie still — or stand: what a pile looks like when the falling is over)
      if (S[a].still && S[b].still && Math.max(S[a].gk, S[b].gk) > 0.98 && over > stillWorst.over) stillWorst = { over, deep, t, key };
    }
  }
  const list = Object.entries(worstPair);
  console.log(list.length ? `\nbodies exceeding pair allowance by more than 5 mm: ${list.map(([k, v]) => `${k} ${mm(v.over)} mm over (${mm(v.deep)} mm deep, ${v.down ? "down" : "standing"}) at ${v.t.toFixed(2)}s`).join(" · ")}` : "\nno body pair exceeds its allowance by more than 5 mm");
  console.log(stillWorst.key ? `  worst once both lie still: ${stillWorst.key} ${mm(stillWorst.over)} mm over the rule (${mm(stillWorst.deep)} mm deep) at ${stillWorst.t.toFixed(2)}s` : "  once both lie still: every pair within the rule");
  if (deepest.key) console.log(`  deepest overlap anywhere: ${deepest.key} ${mm(deepest.deep)} mm at ${deepest.t.toFixed(2)}s`);
  if (stood.n) console.log(`  feet planted on a body: ${stood.n} foot-frames, highest ${mm(stood.top)} mm over the floor (${stood.id} at ${stood.t.toFixed(2)}s)`);
  report.overlap = worstPair;
  report.stood = stood;
  report.stillWorst = stillWorst;
}
console.log(`\n[H3 MOTION CHECK] ${tracks.size} actors · ${FPS} fps · worst planted drift ${mm(worst.drift)} mm/frame · worst ground slide ${mm(worst.slide)} mm/frame · lowest point ${mm(worst.sink)} mm · bone drift ${worst.boneDrift.toFixed(2)} % · hand-in-body ${mm(worst.selfPen)} mm · pops ${[...tracks.keys()].reduce((n, id) => n + report.actors[id].pops.length, 0)}`);
const cmpFile = opt("--compare", null);
if (cmpFile) {
  const prevRep = readJson(path.resolve(cmpFile));
  const diffs = [];
  for (const [id, cur] of Object.entries(report.actors)) {
    const old = prevRep.actors?.[id];
    if (!old) { diffs.push(`${id}: new actor`); continue; }
    const checks = [
      ["drift", mm(old.drift?.max ?? 0), mm(cur.drift.max), "mm"],
      ["slide", mm(old.slide?.max ?? 0), mm(cur.slide.max), "mm"],
      ["sink", mm(old.sink?.min ?? 0), mm(cur.sink.min), "mm"],
      ["boneDrift", (old.boneDrift?.maxPct ?? 0).toFixed(2), cur.boneDrift.maxPct.toFixed(2), "%"],
      ["handInBody", mm(old.selfPen?.max ?? 0), mm(cur.selfPen.max), "mm"],
      ["pops", String(old.pops?.length ?? 0), String(cur.pops.length), ""],
    ];
    const ch = checks.filter(([, a, b]) => a !== b).map(([k, a, b, u]) => `${k} ${a}${u} -> ${b}${u}`);
    if (ch.length) diffs.push(`${id}: ${ch.join(" · ")}`);
  }
  console.log(diffs.length ? `[H3 COMPARE vs ${path.basename(cmpFile)}]\n  ${diffs.join("\n  ")}` : `[H3 COMPARE vs ${path.basename(cmpFile)}] identical across all motion metrics`);
}
const jsonOut = opt("--json", null);
if (jsonOut) fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(report, null, 1), "utf8");
