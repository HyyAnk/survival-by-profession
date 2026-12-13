#!/usr/bin/env node
/**
 * PROTOTYPE (2026-12-11, camera A/B test — not part of the H3 steps yet).
 *
 * An intent sheet (who the line is about + WHY the viewer looks: PLACE, FOLLOW, THREAT, REVEAL, REACT, TALK, FIGHT,
 * AFTERMATH, WORK, PORTRAIT, HOLD) -> camera.shots, by trying set-ups and scoring what the camera really sees:
 * sight lines past furniture and other bodies, the face of whoever must be read, the figure's size for that intent,
 * a wall behind the subject (never the open side of the set), one camera side for the whole scene, no jump cuts.
 * Nobody writes a coordinate: the sheet names people and meaning, the search finds where the camera stands.
 *
 *   node pipeline/h3/cam-intent-proto.mjs <stageDir> [--report] [--dry]
 *   <stageDir>/camera_intent.json:
 *   { "side": 0,                        compass side the scene is filmed from (0 = the +z side, like camera-kit `from`)
 *     "down": { "dead1": 38.4 },        from when a body lies on the floor (head height for the framing)
 *     "beats": [ { "t0", "t1", "line", "intent", "on": [ids], "fg": id, "to": id | [x, y, z], "accent": true } ] }
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const args = process.argv.slice(2);
const dir = path.resolve(args.find((a) => !a.startsWith("-")) || ".");
const REPORT = args.includes("--report"), DRY = args.includes("--dry");

const world = readJson(path.join(dir, "world.json"));
const cast = readJson(path.join(dir, "cast.json"));
const scene = readJson(path.join(dir, "scene.json"));
const sheet = readJson(path.join(dir, "camera_intent.json"));
const kit = await imp("camera-kit.js");
const cutm = await imp("cutaway.js");

// ---------------------------------------------------------------------------------------------- where the bodies are
await imp("clips/index.js");
const mt = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");
const specs = scene.actors || {};
const castEntries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
const tracks = mt.compileSceneTracks(scene, castEntries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), () => null, world);
const clipAt = (id, t) => { let c = ""; for (const s of specs[id]?.motion?.segs || []) if ((s.t0 ?? 0) <= t) c = s.clip || c; return c; };
const headH = (id, t) => {
  if (sheet.down?.[id] != null && t >= sheet.down[id]) return 0.32;
  const c = clipAt(id, t);
  if (/sit_floor|prone|crawl/.test(c)) return 0.85;
  if (/sit_/.test(c)) return 1.22;
  return 1.5;
};
const at = (id, t) => {
  const tr = tracks.get(id), sp = specs[id];
  if (!tr || !sp || (sp.showAt != null && t < sp.showAt) || (sp.hideAt != null && t >= sp.hideAt)) return null;
  const r = mt.rootAt(tr, Math.max(0, t));
  return { x: r.x, z: r.z, hx: r.x, hy: headH(id, t), hz: r.z, y: 0, yaw: r.yaw ?? 0 };
};
const ids = Object.keys(specs);

// --------------------------------------------------------------------------------------------------------- the set
const prefabs = world.prefabs || [];
const boxOf = (p, s) => ({ min: [p[0] - s[0] / 2, p[1] - s[1] / 2, p[2] - s[2] / 2], max: [p[0] + s[0] / 2, p[1] + s[1] / 2, p[2] + s[2] / 2] });
const obstacles = []; // { box, i (prefab index | -1), wall, id }
prefabs.forEach((sp, i) => {
  if (!sp?.type || !(sp.pos || sp.pivot)) return;
  if (/floor_plane|ceiling_plane|fluorescent|lamp|wall_clock|fire_alarm/.test(sp.type)) return;
  if (sp.type === "dressing") { for (const c of sp.colliders || []) obstacles.push({ box: boxOf(c.p, c.s), i: -1, wall: false, id: sp.id }); return; }
  if (sp.collider === false) return;
  const b = cutm.prefabBox(sp);
  if (!b || b.min[1] > 2.2 || (b.max[1] - b.min[1] < 0.35 && b.min[1] < 0.2)) return;
  obstacles.push({ box: b, i, wall: sp.type === "wall_box", id: sp.id });
});
const rooms = Object.entries(world.rooms || {}).map(([id, r]) => ({ id, b: cutm.roomBox(r) })).filter((r) => r.b);
const roomsOf = (pts) => { const out = []; for (const r of rooms) if (pts.some((p) => p[0] >= r.b.min[0] - 0.2 && p[0] <= r.b.max[0] + 0.2 && p[2] >= r.b.min[2] - 0.2 && p[2] <= r.b.max[2] + 0.2)) out.push(r.id); return out; };

// ------------------------------------------------------------------------------------------------------------ maths
const DEG = Math.PI / 180, ASPECT = 16 / 9;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function project(cam, p) {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, cam.pos), z = dot(d, f);
  if (z < 0.15) return null;
  const tv = Math.tan((cam.fov * Math.PI) / 360);
  return { x: dot(d, r) / (z * tv * ASPECT), y: dot(d, u) / (z * tv), z };
}
const SIDE = (sheet.side ?? 0) * DEG, sideVec = [Math.sin(SIDE), Math.cos(SIDE)];
const fov35 = cutm.lensFov("normal"), FOV = scene.camera?.fov ?? 52;

const FOOT = { lat0: Infinity, lat1: -Infinity, dep0: Infinity, dep1: -Infinity };
for (const r of rooms) for (const x of [r.b.min[0], r.b.max[0]]) for (const z of [r.b.min[2], r.b.max[2]]) {
  const lat = x * sideVec[1] - z * sideVec[0], dep = x * sideVec[0] + z * sideVec[1];
  FOOT.lat0 = Math.min(FOOT.lat0, lat); FOOT.lat1 = Math.max(FOOT.lat1, lat); FOOT.dep0 = Math.min(FOOT.dep0, dep); FOOT.dep1 = Math.max(FOOT.dep1, dep);
}
// ------------------------------------------------------------------------------------- what each intent asks for
// size = the main figure's height as a share of the frame height [lo, hi]; face = how much the face matters (0..1)
const NEED = {
  PLACE: { size: [0.13, 0.34], face: 0.15 }, FOLLOW: { size: [0.3, 0.6], face: 0.6 }, THREAT: { size: [0.26, 0.7], face: 0.3 },
  REVEAL: { size: [0.3, 0.9], face: 0.5 }, REACT: { size: [0.7, 1.4], face: 1 }, TALK: { size: [0.5, 1.4], face: 1 },
  FIGHT: { size: [0.3, 0.8], face: 0.3 }, AFTERMATH: { size: [0.12, 0.36], face: 0 }, WORK: { size: [0.6, 1.4], face: 0.7 },
  PORTRAIT: { size: [0.8, 1.4], face: 1 },
};

const fromsFor = (yawDeg) => {
  const side = sheet.side ?? 0, list = [side, side - 25, side + 25, side - 50, side + 50, side - 72, side + 72];
  if (yawDeg != null) list.push(yawDeg, yawDeg - 30, yawDeg + 30, yawDeg - 55, yawDeg + 55);
  return [...new Set(list.map((d) => Math.round(((d % 360) + 360) % 360)))].filter((d) => Math.cos(d * DEG - SIDE) > 0.2);
};
const targetAt = (to) => (t) => {
  if (Array.isArray(to)) return to;
  const b = at(to, t) || at(to, 0);
  return b && [b.hx, Math.max(0.5, b.hy * 0.8), b.hz];
};

/** Foreground figure near the lens, the other one (or a point) down the room: for people too far apart to stand side by side. */
function depthShot(beat, fg, to, o) {
  const tgt = targetAt(to), A = at(fg, beat.t0), A1 = at(fg, beat.t1), B0 = tgt(beat.t0), B1 = tgt(beat.t1);
  if (!A || !B0 || !B1) return null;
  let dx = B0[0] - A.x, dz = B0[2] - A.z;
  const L = Math.hypot(dx, dz);
  if (L < 1.2) return null;
  dx /= L; dz /= L;
  let sx = -dz, sz = dx;
  if (sx * sideVec[0] + sz * sideVec[1] < 0) { sx = -sx; sz = -sz; }
  sx *= o.sign; sz *= o.sign;
  const pos0 = [A.x - dx * o.back + sx * o.off, o.h, A.z - dz * o.back + sz * o.off];
  const mv = A1 ? [A1.x - A.x, A1.z - A.z] : [0, 0];
  const pos1 = [pos0[0] + mv[0], o.h, pos0[2] + mv[1]];
  const look = (pos, a, B) => {
    const ya = Math.atan2(a.hx - pos[0], a.hz - pos[2]), yb = Math.atan2(B[0] - pos[0], B[2] - pos[2]);
    const yaw = ya + wrap(yb - ya) * 0.64, D = Math.hypot(B[0] - pos[0], B[2] - pos[2]);
    return [pos[0] + Math.sin(yaw) * D, 1.0 + 0.3 * Math.min(1, B[1] / 1.2), pos[2] + Math.cos(yaw) * D];
  };
  const r3 = (v) => v.map((x) => +x.toFixed(3));
  return { t0: beat.t0, t1: beat.t1, pos0: r3(pos0), pos1: r3(pos1), look0: r3(look(pos0, A, B0)), look1: r3(look(pos1, A1 || A, B1)), lens: o.lens || "normal", _depth: { fg, to, ...o } };
}

function candidates(beat) {
  const out = [], on = beat.on || [], main = on[0], b0 = main && at(main, (beat.t0 + beat.t1) / 2);
  const yawDeg = b0 ? b0.yaw / DEG : null;
  const push = (shot, prior, tag, mains = null) => shot && out.push({ shot: { t0: beat.t0, t1: beat.t1, ...shot }, prior, tag, mains });
  const single = (who, sizes, hs, follow, prior0) => {
    const yb = at(Array.isArray(who) ? who[0] : who, (beat.t0 + beat.t1) / 2);
    for (const size of sizes) for (const from of fromsFor(yb ? yb.yaw / DEG : null)) for (const h of hs)
      push({ frame: { on: who, size, from, ...(h != null ? { height: h } : {}) }, follow }, prior0 + (sizes.indexOf(size)) * 0.4, `${Array.isArray(who) ? "group" : "single"} ${size} from ${from}${h != null ? ` h${h}` : ""}`);
  };
  const depth = (fg, to, prior0, backs = [3.2, 4.2, 5.2], offs = [1.0, 1.5]) => {
    for (const back of backs) for (const off of offs) for (const sign of [1, -1]) for (const h of [1.5, 1.75])
      push(depthShot(beat, fg, to, { back, off, sign, h }), prior0 + (sign < 0 ? 0.8 : 0), `depth over ${fg} back ${back} off ${off}${sign < 0 ? " (far side)" : ""} h${h}`);
  };
  const group = on.length > 1 ? on : main;
  const low = (id) => headH(id, (beat.t0 + beat.t1) / 2) < 1.0;   // on the floor: frame the whole body, a waist-up has no waist to find
  switch (beat.intent) {
    case "PLACE": single(group, ["wide", "full"], [1.7, 2.5], "still", 0); break;
    case "AFTERMATH": single(group, ["wide", "full"], [2.5, 1.7], "still", 0); break;
    case "FOLLOW": single(main, ["full"], [null], "pan", 0); if (beat.to) depth(main, beat.to, 1.2); break;
    case "THREAT":
      if (beat.fg) depth(beat.fg, beat.to || main, 0);
      single(group, ["full", "wide"], [null, 1.9], beat.pan ? "pan" : "still", beat.fg ? 1 : 0); break;
    case "REVEAL": single(group, ["full", "medium"], [null], beat.pan ? "pan" : "still", 0); if (beat.fg) depth(beat.fg, beat.to || main, 0.6); break;
    case "REACT": case "PORTRAIT": case "WORK":
      single(main, low(main) ? ["full"] : ["medium"], [low(main) ? 1.25 : null], "pan", 0);
      if (beat.intent === "REACT" && beat.to) depth(main, beat.to, 1.5, [2.4, 3.2], [0.9, 1.3]);
      break;
    case "TALK": {
      const [sp, li] = [main, beat.to || on[1]];
      for (const from of fromsFor(yawDeg)) push({ frame: { on: sp, size: low(sp) ? "full" : "medium", from, ...(low(sp) ? { height: 1.25 } : {}), ...(li ? { axis: [sp, li] } : {}) }, follow: "pan" }, 0, `single ${low(sp) ? "full (on the floor)" : "medium"} from ${from}`);
      if (li && !Array.isArray(li)) {
        depth(li, sp, 0.3, [2.4, 3.0, 3.8], [0.9, 1.3]);
        for (const size of ["full", 2.6]) for (const from of fromsFor(null)) push({ frame: { two: [sp, li], size, from }, follow: "still" }, 1.0, `two ${size} from ${from}`);
      }
      break;
    }
    case "FIGHT": {
      const [a, b] = [beat.fg || main, beat.to || on[1]];
      const A = at(a, beat.t0), B = b && targetAt(b)((beat.t0 + beat.t1) / 2);
      const far = A && B ? Math.hypot(B[0] - A.x, B[2] - A.z) : 0;
      if (b && far > 3.6) {
        depth(a, b, 0, beat.accent ? [2.6, 3.2] : [2.4, 3.4, 4.4, 5.4], [0.4, 1.0, 1.5, 2.2]);
        // or the one who comes: the camera stands near the fighter and turns with the body that closes in
        if (!Array.isArray(b)) for (const from of fromsFor(at(b, beat.t0)?.yaw / DEG)) push({ frame: { on: b, size: "full", from }, follow: "pan" }, 0.7, `the one who comes: full on ${b} from ${from}`, [b]);
      }
      if (b && !Array.isArray(b)) for (const size of beat.accent ? ["medium", "full"] : ["full"]) for (const from of fromsFor(null)) push({ frame: { two: [a, b], size, from }, follow: "pan" }, far > 3.6 ? 2.5 : 0, `two ${size} from ${from}`);
      break;
    }
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------ the scoring
function evaluate(c, beat, prev, holdOf = null) {
  const shot = c.shot, need = NEED[beat.intent] || NEED.FOLLOW;
  const mainIds = (c.mains || (beat.intent === "TALK" ? [beat.on[0]] : beat.intent === "FIGHT" ? [beat.fg || beat.on[0], ...(typeof beat.to === "string" ? [beat.to] : beat.on.slice(1, 2))] : beat.on)).filter((id) => specs[id]);
  const times = [beat.t0 + 0.05, (beat.t0 + beat.t1) / 2, beat.t1 - 0.05];
  const cams = times.map((t) => kit.cameraAt(shot, holdOf ? Math.min(t, shot.t1 + (beat.t1 - beat.t0)) : t, at, FOV));
  if (cams.some((k) => !k)) return null;
  const reasons = [];
  // the cut: rooms the subjects stand in; a wall still in the way is taken out (a wild wall), at a price
  if (!holdOf) {
    const pts = []; for (const id of beat.on) for (const t of times) { const b = at(id, t); if (b) pts.push([b.x, 0, b.z]); }
    if (shot._depth) pts.push([cams[0].pos[0], 0, cams[0].pos[2]]);
    shot.cut = { room: roomsOf(pts) };
    if (!shot.cut.room.length) delete shot.cut;
  }
  let hidden = new Set(), wild = 0;
  const sight = (cam, P, t, skip) => {   // what stands between the camera and a point
    let wall = null, furn = false, body = false;
    for (const o of obstacles) {
      if (o.i >= 0 && hidden.has(o.i)) continue;
      // furniture the subject sits on / stands at (its box holds the point) is not in the way
      if (!o.wall && P[0] > o.box.min[0] - 0.15 && P[0] < o.box.max[0] + 0.15 && P[2] > o.box.min[2] - 0.15 && P[2] < o.box.max[2] + 0.15) continue;
      if (cutm.segmentHitsBox(cam.pos, P, o.box)) { if (o.wall) wall = o; else furn = true; }
    }
    const vx = P[0] - cam.pos[0], vz = P[2] - cam.pos[2], L2 = vx * vx + vz * vz;
    for (const id of ids) {
      if (skip.includes(id)) continue;
      const b = at(id, t); if (!b) continue;
      const s = ((b.x - cam.pos[0]) * vx + (b.z - cam.pos[2]) * vz) / L2;
      if (s < 0.04 || s > 0.93) continue;
      const d = Math.hypot(cam.pos[0] + vx * s - b.x, cam.pos[2] + vz * s - b.z), y = cam.pos[1] + (P[1] - cam.pos[1]) * s;
      if (d < 0.26 && y < b.hy + 0.25) body = true;
    }
    return { wall, furn, body };
  };
  for (let round = 0; round < 3; round++) {
    hidden = shot.cut ? cutm.resolveCut(world, shot, cams.map((k) => k.pos)).hidden : new Set();
    const hits = new Set();
    for (const id of mainIds) times.forEach((t, k) => { const b = at(id, t); if (!b) return; const s = sight(cams[k], [b.hx, b.hy - 0.05, b.hz], t, [id]); if (s.wall) hits.add(s.wall.id); });
    if (!hits.size || holdOf || !shot.cut) { if (hits.size) return null; break; }
    if (round === 2) return null;
    shot.cut.hide = [...new Set([...(shot.cut.hide || []), ...hits])]; wild += hits.size;
  }
  for (const cam of cams) for (const o of obstacles) {
    if (o.i >= 0 && hidden.has(o.i)) continue;
    const g = 0.28, p = cam.pos, b = o.box;
    if (p[0] > b.min[0] - g && p[0] < b.max[0] + g && p[1] > b.min[1] - g && p[1] < b.max[1] + g && p[2] > b.min[2] - g && p[2] < b.max[2] + g) return null;
  }
  if (cams.some((k) => k.pos[1] < 0.35)) return null;
  // the camera stays in the building, or just outside its open (filmed) side — never out past an end wall, looking at a box in a park
  for (const k of cams) {
    const lat = k.pos[0] * sideVec[1] - k.pos[2] * sideVec[0], dep = k.pos[0] * sideVec[0] + k.pos[2] * sideVec[1];
    if (lat < FOOT.lat0 - 0.3 || lat > FOOT.lat1 + 0.3 || dep < FOOT.dep0 - 0.3 || dep > FOOT.dep1 + 7) return null;
  }
  // the gate (and the director) place a kit camera from their own idea of the body's height: stay clear with a standing figure too
  if (shot.frame) for (const t of times) {
    const k15 = kit.cameraAt(shot, t, (id, tt) => { const b = at(id, tt); return b && { ...b, hy: 1.5 }; }, FOV);
    if (k15) for (const o of obstacles) {
      if (o.i >= 0 && hidden.has(o.i)) continue;
      const g = 0.4, p = k15.pos, b = o.box;
      if (p[0] > b.min[0] - g && p[0] < b.max[0] + g && p[1] > b.min[1] - g && p[1] < b.max[1] + g && p[2] > b.min[2] - g && p[2] < b.max[2] + g) return null;
    }
  }
  let cost = c.prior + wild * 1.2;
  if (wild) reasons.push(`wild wall ×${wild}`);
  // 1 sight lines, 2 in frame, 3 size, 4 face
  let blocked = 0, rays = 0, out = 0, pts = 0, sizeSum = 0, sizeN = 0, faceCost = 0;
  mainIds.forEach((id, mi) => times.forEach((t, k) => {
    const b = at(id, t); if (!b) return;
    const cam = cams[k], head = [b.hx, b.hy - 0.05, b.hz], chest = [b.x, b.hy * 0.68, b.z];
    for (const P of [head, chest]) { const s = sight(cam, P, t, [id]); rays++; if (s.furn || s.body) blocked += s.furn ? 1 : mainIds.length > 1 && mi > 0 ? 0.6 : 1; }
    const ph = project(cam, [b.hx, b.hy + 0.27, b.hz]), pf = project(cam, [b.x, 0, b.z]), pc = project(cam, head);
    pts++; if (!pc || Math.abs(pc.x) > 0.9 || Math.abs(pc.y) > 0.86) out++;
    if (ph && pf && mi === 0 && !(shot._depth && shot._depth.fg === id && beat.intent !== "REACT")) { sizeSum += (ph.y - pf.y) / 2; sizeN++; }
    if (mi === 0 || beat.intent === "FIGHT") {
      const tc = norm([cam.pos[0] - b.x, 0, cam.pos[2] - b.z]), ang = Math.acos(Math.max(-1, Math.min(1, Math.sin(b.yaw) * tc[0] + Math.cos(b.yaw) * tc[2]))) / DEG;
      faceCost += (need.face * Math.max(0, ang - 55)) / 125 / times.length / (beat.intent === "FIGHT" ? 2 : 1);
    }
  }));
  // a depth shot: the size that matters is the far figure's (the near one is a frame for it)
  if (shot._depth && beat.intent !== "REACT") {
    const tgt = targetAt(shot._depth.to);
    times.forEach((t, k) => { const B = tgt(t); if (!B) return; const hy = typeof shot._depth.to === "string" ? at(shot._depth.to, t)?.hy ?? 1.5 : 1.5; const a = project(cams[k], [B[0], hy + 0.27, B[2]]), f = project(cams[k], [B[0], 0, B[2]]); pts++; if (!a || Math.abs(a.x) > 0.9) out++; if (a && f) { sizeSum += Math.max((a.y - f.y) / 2, 0.01) * 1.6; sizeN++; } });
    // and the near figure must be in the picture, not cut by its edge
    const A = at(shot._depth.fg, times[1]), pa = A && project(cams[1], [A.hx, A.hy, A.hz]);
    if (!pa || Math.abs(pa.x) > 0.8 || pa.y > 0.8) { cost += 3; reasons.push("near figure at the edge"); }
  }
  if (rays) { cost += (blocked / rays) * 12; if (blocked) reasons.push(`blocked ${Math.round((blocked / rays) * 100)} %`); }
  if (pts) { cost += (out / pts) * 9; if (out) reasons.push(`out of frame ${Math.round((out / pts) * 100)} %`); }
  if (sizeN) {
    const s = sizeSum / sizeN, [lo, hi] = beat.accent ? [need.size[0] * 1.5, need.size[1] * 1.6] : need.size;
    const dev = s < lo ? Math.log(lo / s) : s > hi ? Math.log(s / hi) : 0;
    cost += dev * 7; if (dev > 0.05) reasons.push(`size ${s.toFixed(2)} (wants ${lo.toFixed(2)}–${hi.toFixed(2)})`);
  }
  cost += faceCost * 6; if (faceCost > 0.15) reasons.push("back to the camera");
  // 4b nothing big between the lens and the subject that the shot is not about (a head, a shelf filling a third of the frame)
  {
    let clutter = 0;
    [0, 1, 2].forEach((k) => {
      const cam = cams[k], t = times[k], m = at(mainIds[0], t); if (!m) return;
      let depthMain = project(cam, [m.hx, m.hy, m.hz])?.z;
      if (shot._depth) { const B = targetAt(shot._depth.to)(t); depthMain = B ? project(cam, B)?.z : depthMain; }
      if (!depthMain) return;
      for (const id of ids) {
        if (beat.on.includes(id) || mainIds.includes(id) || shot._depth?.fg === id) continue;
        const b = at(id, t); if (!b) continue;
        const ph = project(cam, [b.hx, b.hy, b.hz]);
        if (ph && Math.abs(ph.x) < 1.1 && ph.y > -1.3 && ph.y < 1.3 && ph.z < 0.62 * depthMain) clutter += ph.z < 0.35 * depthMain ? 1.5 : 1;
      }
      for (const o of obstacles) {
        if (o.wall || (o.i >= 0 && hidden.has(o.i))) continue;
        const c = [(o.box.min[0] + o.box.max[0]) / 2, 0, (o.box.min[2] + o.box.max[2]) / 2];
        const top = project(cam, [c[0], o.box.max[1], c[2]]), bot = project(cam, [c[0], o.box.min[1], c[2]]);
        if (top && bot && Math.abs(top.x) < 1.0 && top.z < 0.6 * depthMain && (top.y - bot.y) / 2 > 0.42) clutter += 1;
      }
    });
    clutter /= 3;
    if (clutter > 0) { cost += Math.min(clutter, 3) * 2.6; reasons.push(`foreground clutter ${clutter.toFixed(1)}`); }
  }
  // 5 something of the set behind the subject — never the open side
  let voidN = 0, voidT = 0;
  for (const cam of cams) {
    const f = norm(sub(cam.look, cam.pos)), yaw0 = Math.atan2(f[0], f[2]), half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * ASPECT);
    for (const k of [-0.75, -0.35, 0, 0.35, 0.75]) {
      const yaw = yaw0 + k * half, far = [cam.pos[0] + Math.sin(yaw) * 45, 1.6, cam.pos[2] + Math.cos(yaw) * 45], p0 = [cam.pos[0], 1.6, cam.pos[2]];
      voidT++; if (!obstacles.some((o) => o.wall && !(o.i >= 0 && hidden.has(o.i)) && cutm.segmentHitsBox(p0, far, o.box))) voidN++;
    }
  }
  cost += (voidN / voidT) * 7; if (voidN / voidT > 0.25) reasons.push(`open side in ${Math.round((voidN / voidT) * 100)} % of the background`);
  // 6 one side for the whole scene; 7 no jump cut
  const m0 = at(mainIds[0], times[1]);
  if (m0) {
    const v = [cams[1].pos[0] - m0.x, cams[1].pos[2] - m0.z], sdot = (v[0] * sideVec[0] + v[1] * sideVec[1]) / (Math.hypot(v[0], v[1]) || 1);
    if (sdot < 0.05) { cost += 6 * (0.05 - sdot + 0.3); reasons.push("wrong side of the scene"); }
    if (prev && !holdOf && prev.main === mainIds[0]) {
      const da = Math.abs(wrap(Math.atan2(v[0], v[1]) - prev.az)) / DEG, ds = sizeN ? Math.abs(Math.log((sizeSum / sizeN) / (prev.size || 0.4))) : 1;
      if (da < 28 && ds < 0.35) { cost += 3; reasons.push("jump cut"); }
    }
    c.az = Math.atan2(v[0], v[1]);
  }
  c.size = sizeN ? sizeSum / sizeN : null; c.main = mainIds[0];
  if (holdOf) cost += beat.t1 - beat.t0 < 2.2 ? -0.8 : 0;
  c.cost = cost; c.reasons = reasons;
  return c;
}

// --------------------------------------------------------------------------------------------------------- the run
const shotsOut = [], report = [];
let prev = null, accentTime = 0;
for (const beat of sheet.beats) {
  if (beat.intent === "HOLD" && shotsOut.length) { shotsOut[shotsOut.length - 1].t1 = beat.t1; report.push(`${beat.t0.toFixed(1)}–${beat.t1.toFixed(1)} HOLD  the previous picture stays`); continue; }
  const cands = candidates(beat).map((c) => evaluate(c, beat, prev)).filter(Boolean);
  const last = shotsOut[shotsOut.length - 1];
  const prevBeat = sheet.beats[sheet.beats.indexOf(beat) - 1];
  if (last && !beat.accent && !beat.cut && (beat.t1 - beat.t0 < 2.2 || (prevBeat && prevBeat.intent === beat.intent && prevBeat.on[0] === beat.on[0] && (prevBeat.to ?? null) === (beat.to ?? null)))) { const h = evaluate({ shot: last, prior: 0, tag: "hold the previous shot" }, beat, prev, true); if (h) cands.push({ ...h, hold: true }); }
  cands.sort((a, b) => a.cost - b.cost);
  const best = cands[0];
  if (!best) { report.push(`${beat.t0.toFixed(1)}–${beat.t1.toFixed(1)} ${beat.intent}  NO SET-UP FOUND — the previous picture stays`); if (last) last.t1 = beat.t1; continue; }
  report.push(`${beat.t0.toFixed(1)}–${beat.t1.toFixed(1)} ${beat.intent.padEnd(9)} ${best.tag}  cost ${best.cost.toFixed(2)}${best.reasons.length ? "  [" + best.reasons.join("; ") + "]" : ""}   (${cands.length} tried; next ${cands.slice(1, 3).map((c) => c.cost.toFixed(2) + " " + c.tag).join(" | ")})   « ${beat.line || ""} »`);
  if (best.hold) { last.t1 = beat.t1; continue; }
  const shot = best.shot;
  shot.subjects = beat.on.filter((id) => specs[id]);
  shot.city = "keep";   // the search already looked past people and furniture: the director must not turn the camera again
  if (beat.accent) { shot.beat = beat.line || beat.intent; accentTime += beat.t1 - beat.t0; if (shot.frame && !shot.frame.two && shot.frame.size === "medium") shot.move = { size: "close" }; }
  delete shot._depth;
  shotsOut.push(shot);
  prev = { main: best.main, az: best.az, size: best.size };
}
// close the gaps between lines: a shot runs to the next one's first frame
shotsOut.forEach((s, i) => { s.t0 = i ? shotsOut[i - 1].t1 : 0; if (i === shotsOut.length - 1) s.t1 = scene.duration; else s.t1 = shotsOut[i + 1].t0 > s.t1 ? (s.t1 + shotsOut[i + 1].t0) / 2 : s.t1; });
shotsOut.forEach((s, i) => { if (i) s.t0 = shotsOut[i - 1].t1; s.t0 = +s.t0.toFixed(3); s.t1 = +s.t1.toFixed(3); });

console.log(`[CAM INTENT] ${sheet.beats.length} beats -> ${shotsOut.length} shots; accents ${(100 * accentTime / scene.duration).toFixed(0)} % of ${scene.duration.toFixed(1)} s`);
if (REPORT) console.log(report.join("\n"));
if (!DRY) {
  scene.camera = { ...scene.camera, shots: shotsOut, by: "cam-intent-proto" };
  fs.writeFileSync(path.join(dir, "scene.json"), JSON.stringify(scene, null, 1));
  fs.writeFileSync(path.join(dir, "camera_report.txt"), report.join("\n") + "\n");
  console.log(`[CAM INTENT] wrote ${path.join(dir, "scene.json")}`);
}
