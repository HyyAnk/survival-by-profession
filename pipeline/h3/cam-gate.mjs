import { measureShot, framingSummary } from "./framing.mjs";
import { visiblePortals } from "../../channel/h3/engine/venue-portals.js";
import { prepareVenue, venueWorld } from "../../channel/h3/engine/venue-actions.js";
// H3 camera gate (2026-12-09): can the camera SEE the people the shot is about — and is the camera work in measure?
//
//   node pipeline/h3/cam-gate.mjs <episodeDir> [--verbose] [--scene other.json]
//
// Plain node, no browser. For every camera shot it computes the camera (channel/h3/engine/camera-kit.js for `frame`
// shots, pos0 / pos1 otherwise) and the cutaway (channel/h3/engine/cutaway.js) with the same functions the director
// uses, then walks the shot in steps and casts two sight lines per actor (head, chest) against the structure that is
// still standing.
//
//   BREAKAGE — errors
//   [CAM_BLOCKED]  a SUBJECT of the shot (shot `subjects`, else the framed actors, else the hero) is in frame but
//                  behind structure for half the shot or more   -> move the camera, or `cut: { room }` / `cut.hide`
//   [CAM_IN_WALL]  the camera sits inside a wall that is still standing
//   [CAM_CUT]      a cut names a room / prefab id that world.json does not have, or an unknown lens
//   [CAM_FRAME]    a `frame` names an actor the scene does not have, or one that is never on stage in the shot
//   [CAM_CITY]     (world.city) a kit shot whose subject stays inside / behind the city's buildings from every set-up the
//                  director tries (camera-kit.js avoidCity)   -> frame it from the street side, closer, or move the action
//
//   TASTE — warnings (advice, never a fail)
//   [CAM_RHYTHM]   owner 2026-12-09: cinematic set-ups only on the beats that need emphasis, in moderation. Accents
//                  (close-up, low / high angle, push-in, arc, crane, travelling, tele) over 15 % of the running time
//                  (scene.camera.accentMax), two accents back to back, or an accent without its `beat`.
//                  Only for scenes that use the camera kit.
//   [CAM_AXIS]     two shots of the same pair in a row from opposite sides of the line between them (180° rule)
//   [CAM_BLOCKED]  another actor is in frame the whole shot but never seen (behind a wall on purpose?)
//   [CAM_CUT]      a cut that hides nothing
//   [CAM_CITY]     (world.city) buildings were in the way: the director films this kit shot from another set-up (named)
//   [CAM_FAR_LOW]  (world.city, 2026-12-11) the camera flies lower than 80 m over the FAR city (outside the layout's box, over
//                  far lots): there the blocks are simple massing (city-far.js) — put a layout under that part of the
//                  flight (world.city.layout / origin), or fly higher
//   [CAM_LEAP]     (motion.md) camera + subject easing combine into a sudden multi-pixel jump in screen space within a shot
//
// Limits: positions come from path / motion track / track `pos` (a body = feet + a head 1.5 m above them — a body on
// the floor is judged as if standing; the director itself frames from the posed figures); doors and furniture are not
// occluders (a door may be open). validate.mjs runs it for every stage.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

const OCCLUDER_TYPES = new Set(["wall_box", "ceiling_plane", "floor_plane", "roller_shutter", "storm_backdrop"]);
const STEP = 0.5; // seconds between samples
const HEAD = 1.5, CHEST = 1.05;
const ACCENT_MAX = 0.15;

/** id -> (t) => { x, z } | null for every actor of the scene. */
async function actorPositions(scene, cast, kit, world = null) {
  const specs = scene.actors || {};
  const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
  let tracks = new Map(), rootAt = null, headAt = null;
  if (Object.values(specs).some((a) => a.motion)) {
    try {
      await imp("clips/index.js");
      const mt = await imp("motion-track.js");
      const { dimsForRig } = await imp("motion-ik.js");
      rootAt = mt.rootAt;
      headAt = (track, t) => {
        const j = mt.worldJoints(track, mt.evalTrack(track, t));
        return {head:j.headP, feet:j.anLP.clone().lerp(j.anRP,.5), radius:track.dims.headR*track.dims.scale};
      };
      if ((scene.vehicles || []).some((v) => v.model)) await (await imp("vehicle-geo.js")).prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/"); // (wave 6)
      tracks = mt.compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), (id, t) => {
        const sp = specs[id];
        return sp?.path ? kit.pathAt(sp.path, t) : kit.trackPosAt(sp?.tracks, t);
      }, world);
    } catch (e) {
      console.warn(`[H3 CAM GATE] motion tracks not compiled (${e.message}); using track positions.`);
    }
  }
  const out = new Map();
  for (const [id, sp] of Object.entries(specs)) {
    const tr = tracks.get(id);
    const hasRide = !!(sp.motion?.ride?.length || sp.motion?.board?.length);
    out.set(id, (t, posed = false) => {
      if ((sp.showAt != null && t < sp.showAt) || (sp.hideAt != null && t >= sp.hideAt)) return null;
      if (tr) {
        const r = rootAt(tr, t);
        // Use posed joints for dialogue and projected framing, including falls.
        if (posed && !hasRide) return { ...r, ...headAt(tr, t) };
        let headOff = null;
        if (hasRide) {
          const rd = (sp.motion.ride || []).find((x) => x && (x.t0 == null || t >= x.t0) && (x.t1 == null || t <= x.t1));
          if (rd && rd.seat !== "bed" && rd.seat !== "aisle" && rd.seat !== "hatch_top") headOff = 0.72;
        }
        return { x: r.x, y: r.y ?? 0, z: r.z, yaw: r.yaw, ...(headOff != null ? { headOff } : {}) };
      }
      if (sp.path) return { ...kit.pathAt(sp.path, t), yaw: pathYaw(kit, sp.path, t) };
      const p = kit.trackPosAt(sp.tracks, t);
      return p && { ...p, yaw: trackYaw(sp.tracks, t, p) };
    });
  }
  return out;
}

/** Facing of a path walker: its last direction of travel (the director turns it along the path). */
function pathYaw(kit, way, t) {
  const p = kit.pathAt(way, t);
  for (let back = 0.15; back <= 4; back += 0.25) {
    const q = kit.pathAt(way, t - back), r = kit.pathAt(way, t + 0.15);
    const a = Math.hypot(p.x - q.x, p.z - q.z) > 0.02 ? q : null, b = Math.hypot(r.x - p.x, r.z - p.z) > 0.02 ? r : null;
    if (b) return Math.atan2(b.x - p.x, b.z - p.z);
    if (a) return Math.atan2(p.x - a.x, p.z - a.z);
  }
  return null;
}
/** Facing of an old `eval*` track segment, as far as the spec says it (yaw / yaw0→yaw1 / lookAt); else unknown. */
function trackYaw(tracks, t, p) {
  const seg = tracks.find((s) => t >= s.t0 && t < s.t1) || (t < tracks[0].t0 ? tracks[0] : tracks[tracks.length - 1]);
  if (seg.lookAt) return Math.atan2(seg.lookAt[0] - p.x, seg.lookAt[1] - p.z);
  if (seg.yaw0 != null && seg.yaw1 != null) { const k = Math.min(1, Math.max(0, (t - seg.t0) / Math.max(1e-4, seg.t1 - seg.t0))); return seg.yaw0 + (seg.yaw1 - seg.yaw0) * k; }
  return seg.yaw ?? null;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Is the point inside the 16:9 frame of this camera? */
function inFrame(cam, p) {
  const f = norm(sub(cam.look, cam.pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(p, cam.pos);
  const z = dot(d, f);
  if (z < 0.1) return false;
  const tv = Math.tan((cam.fov * Math.PI) / 360);
  return Math.abs(dot(d, u)) <= z * tv && Math.abs(dot(d, r)) <= z * tv * (16 / 9);
}

/** A point in the 16:9 frame: x, y in -1…1 at the edges; kx / ky = frame units per metre at that depth (null behind). */
function project(cam, p) {
  const f = norm(sub(cam.look, cam.pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(p, cam.pos);
  const z = dot(d, f);
  if (z < 0.1) return null;
  const tv = Math.tan((cam.fov * Math.PI) / 360);
  return { x: dot(d, r) / (z * tv * (16 / 9)), y: dot(d, u) / (z * tv), kx: 1 / (z * tv * (16 / 9)), ky: 1 / (z * tv), z };
}
const SPEAKER_MIN = 0.15;   // a speaker under 15 % of the frame height: the mouth does not read
const LEAP_PX = 35;         // 1080p screen-space jump threshold per 30fps step

/** Detect sudden screen-space leaps of a shot's subjects at 30fps (camera ease + actor ease compounding). */
function checkScreenLeaps({ shot, name, subjects, camAt, at, warnings }) {
  if (!(shot.t1 - shot.t0 > 0.25) || !subjects.length) return [];
  const leaps = [];
  const dt = 1 / 30;
  for (const id of subjects) {
    const pts = [];
    for (let t = shot.t0; t <= shot.t1 - 1e-6; t += dt) {
      const cam = camAt(t);
      const p = at(id, t);
      if (!cam || !p) { pts.push(null); continue; }
      const pr = project(cam, [p.hx, p.hy, p.hz]);
      pts.push(pr && pr.z >= 0.4 && Math.abs(pr.x) <= 1.15 && Math.abs(pr.y) <= 1.15 ? { t, x: pr.x * 960, y: pr.y * 540 } : null);
    }
    const steps = [];
    for (let i = 1; i < pts.length; i++) {
      steps.push(pts[i] && pts[i - 1] ? { t: pts[i].t, d: Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) } : null);
    }
    let worst = null;
    for (let i = 1; i + 1 < steps.length; i++) {
      if (!steps[i]) continue;
      const win = [];
      for (let j = Math.max(0, i - 3); j <= Math.min(steps.length - 1, i + 3); j++) {
        if (j !== i && steps[j]) win.push(steps[j].d);
      }
      if (win.length < 3) continue;
      win.sort((a, b) => a - b);
      const around = win[Math.floor(win.length / 2)];
      if (steps[i].d > LEAP_PX && steps[i].d > around * 2.5 + 15) {
        if (!worst || steps[i].d > worst.d) worst = { id, t: steps[i].t, d: steps[i].d, around };
      }
    }
    if (worst) {
      leaps.push({ id: worst.id, t: +worst.t.toFixed(2), px: +worst.d.toFixed(1), around: +worst.around.toFixed(1) });
      warnings.push(`[CAM_LEAP] ${name}: "${worst.id}" jumps ${worst.d.toFixed(0)} px in one frame at ${worst.t.toFixed(2)}s (around ${worst.around.toFixed(0)} px/frame) — check camera + subject easing`);
    }
  }
  return leaps;
}

const label = (sp, i) => sp.id || `${sp.type}#${i}`;

export async function camGate({ world, cast, scene, framingHz = 4 }) {
  scene = prepareVenue(world,scene);
  world = venueWorld(world,scene);
  const errors = [], warnings = [], report = [];
  const { resolveCut, prefabBox, segmentHitsBox, lensFov } = await imp("cutaway.js");
  const kit = await imp("camera-kit.js");
  const { prepareVehicles } = await imp("vehicle-geo.js");
  if ((scene.vehicles || []).some((v) => v.model)) {
    await prepareVehicles(scene, pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/");
  }
  const vehiclesMap = new Map((scene.vehicles || []).map((v) => [v.id, v]));
  const prefabs = world.prefabs || [];
  const boxes = prefabs.map((sp) => (sp?.type && (sp.pos || sp.pivot) ? prefabBox(sp) : null));
  const posOf = await actorPositions(scene, cast, kit, world);
  // breaches (scene.fx wall_break, fx-break.js): from their time on, a sight line through the hole is clear
  const holes = new Map();
  for (const e of scene.fx || []) {
    if (e?.kind !== "wall_break" || !e.prefab) continue;
    const i = prefabs.findIndex((p) => p.id === e.prefab && p.type === "wall_box");
    if (i < 0) continue;
    const sp = prefabs[i], alongX = sp.size[0] >= sp.size[2], H = sp.size[1], base = sp.pos[1] - H / 2;
    const n = alongX ? 2 : 0, a = alongX ? 0 : 2, at = e.at ? (e.at.length >= 3 ? e.at : [e.at[0], null, e.at[1]]) : sp.pos;
    const hw = ((e.w ?? 1.4) / 2) * 0.8, hh = Math.min(e.h ?? 1.6, H - 0.15) * 0.8;
    const cv = e.floor ? null : at[1] ?? sp.pos[1];
    const T = Array.isArray(e.hits) && e.hits.length ? e.hits[e.hits.length - 1] : e.t ?? 0;
    const hole = { T: T + 0.05, n, a, plane: sp.pos[n], u0: at[a] - hw, u1: at[a] + hw, v0: e.floor ? base : cv - hh / 2, v1: e.floor ? base + hh : cv + hh / 2 };
    (holes.get(i) || holes.set(i, []).get(i)).push(hole);
  }
  if (scene.venueTimeline) visiblePortals(world, scene.venueTimeline, holes);
  const throughHole = (i, t, A, B) => (holes.get(i) || []).some((h) => {
    if (t < h.T || Math.abs(B[h.n] - A[h.n]) < 1e-6) return false;
    const s = (h.plane - A[h.n]) / (B[h.n] - A[h.n]);
    if (s < 0 || s > 1) return false;
    const u = A[h.a] + (B[h.a] - A[h.a]) * s, v = A[1] + (B[1] - A[1]) * s;
    return (!h.visible || h.visible(t,u)) && u > h.u0 && u < h.u1 && v > h.v0 && v < h.v1;
  });
  // the kit's view of a body: feet + a head 1.5 m above them
  let floorOf = null;   // World Atlas ground "follow" / "under": the feet's floor under (x, z), set below once the city is built
  const at = (id, t, posed = false) => {
    const p = posOf.get(id)?.(t, posed);
    if (!p) return null;
    const y = floorOf ? floorOf(id, p.x, p.z) : (p.y ?? 0);
    const head = p.head;
    return { x: p.x, z: p.z, hx: head?.x ?? p.x, hy: y + (head ? head.y - (p.y ?? 0) : p.headOff ?? HEAD), hz: head?.z ?? p.z, y, yaw: p.yaw ?? null };
  };
  const hero = world.hero?.actor || "you";
  const defaultFov = scene.camera?.fov ?? 52;
  const shots = scene.camera?.shots || [];
  const usesKit = shots.some(kit.isKitShot);

  // World Atlas city (docs/world-loader.md): the same avoidance as the director, so the checks below judge the camera
  // that will really be used
  if (world.city?.layout && usesKit) {
    const cb = await cityBoxes(world), blk = kit.cityBlocker(cb.boxes, 32, cb.ground);
    const modeOf = (id) => scene.actors?.[id]?.ground ?? scene.ground ?? world.city.ground ?? null;
    if ([...posOf.keys()].some((id) => ["follow", "under"].includes(modeOf(id)))) floorOf = (id, x, z) => { const m = modeOf(id); return m === "follow" || m === "under" ? cb.surface(m, x, z) : 0; };
    // W6: the land is levelled only round the scene origin (world.city.stage r0): an actor beyond it walks on a level
    // floor while the city's ground rises or falls under it
    const r0 = world.city.stage?.r0 ?? 60;
    for (const id of posOf.keys()) {
      let far = 0; for (let t = 0; t <= (scene.duration ?? 60); t += 0.5) { const p = posOf.get(id)(t); if (p) far = Math.max(far, Math.hypot(p.x, p.z)); }
      if (far > r0 && !["follow", "under"].includes(modeOf(id))) warnings.push(`[CITY_STAGE] "${id}" goes ${Math.round(far)} m from the scene origin, past the level stage (${r0} m): the ground there is not level — widen world.city.stage.r0 (and r1), or keep the action nearer`);
    }
    shots.forEach((shot, si) => {
      if (!kit.isKitShot(shot) || shot.city === "keep" || !kit.kitSubjects(shot).every((id) => posOf.has(id))) return;
      const name = `camera shot ${si} (${shot.t0}–${shot.t1}s)`, r = kit.avoidCity(shot, at, defaultFov, blk, [...posOf.keys()]);
      const desc = (f) => [f.from != null && `from ${Math.round(f.from)}`, f.swing && `swing ${f.swing}`, f.height != null && `height ${f.height}`, f.shoulder && `${f.shoulder} shoulder`, f.back != null && `back ${f.back}`].filter(Boolean).join(", ");
      if (!r.clear) errors.push(`[CAM_CITY] ${name}: the subject is ${r.score.inside ? "filmed from inside a building" : `behind buildings / other people for ${Math.round(r.score.blocked * 100)} % of the sight lines`} from every set-up tried — frame it from the street side, closer, or move the action (or "city": "keep" on the shot)`);
      else if (r.moved) warnings.push(`[CAM_CITY] ${name}: buildings or people in the way (${desc(shot.frame) || "as written"}) — the director films it with ${desc(r.shot.frame)}`);
      if (r.moved) shots[si] = r.shot;
    });
  }
  const kinds = [];
  const farLow = world.city?.layout ? farLowCheck(world) : null;

  shots.forEach((shot, si) => {
    const name = `camera shot ${si} (${shot.t0}–${shot.t1}s)`;
    const isKit = kit.isKitShot(shot);
    if (!isKit && (!Array.isArray(shot.pos0) || !Array.isArray(shot.pos1) || !Array.isArray(shot.look0) || !Array.isArray(shot.look1))) { kinds.push(null); return; }
    if (shot.lens != null && lensFov(shot.lens) == null) errors.push(`[CAM_CUT] ${name}: lens "${shot.lens}" is not a preset (wide, normal, long, tele) or a focal length in mm`);

    if (isKit) {
      const isVeh = kit.isVehicleShot(shot);
      const ids = kit.kitSubjects(shot);
      const unknown = ids.filter((id) => !posOf.has(id));
      if (isVeh) {
        if (!vehiclesMap.has(shot.frame.vehicle)) {
          errors.push(`[CAM_FRAME] ${name}: frame names vehicle "${shot.frame.vehicle}", which is not in scene.vehicles`);
          kinds.push(null);
          return;
        }
      } else if (!ids.length) {
        errors.push(`[CAM_FRAME] ${name}: frame needs "on", "two" or "ots"`);
      }
      for (const id of unknown) errors.push(`[CAM_FRAME] ${name}: frame names "${id}", which is not an actor of the scene`);
      const size = shot.frame.size;
      if (size != null && typeof size !== "number" && !["wide", "full", "medium", "close"].includes(size)) errors.push(`[CAM_FRAME] ${name}: size "${size}" is not wide, full, medium, close or a number of metres`);
      if (!unknown.length && (isVeh || ids.length) && !kit.cameraAt(shot, (shot.t0 + shot.t1) / 2, at, defaultFov, vehiclesMap)) {
        errors.push(`[CAM_FRAME] ${name}: a framed actor (${ids.join(", ")}) is never on stage in this shot`);
      }
      if (unknown.length || (!isVeh && !ids.length) || !kit.cameraAt(shot, (shot.t0 + shot.t1) / 2, at, defaultFov, vehiclesMap)) { kinds.push(null); return; }
    }
    const camAt = (t) => kit.cameraAt(shot, t, at, defaultFov, vehiclesMap) || kit.cameraAt(shot, (shot.t0 + shot.t1) / 2, at, defaultFov, vehiclesMap);

    const cut = resolveCut(world, shot, isKit ? kit.cameraSamples(shot, at, defaultFov, 5, vehiclesMap) : null);
    for (const e of cut.errors) errors.push(`[CAM_CUT] ${name}: ${e}`);
    // a door kept (`cut.keep`) while the wall it stands in is cut away: a frame floating in the room (heroset pilot
    // 2026-12-11, gym doors filmed from the gym side) — the compiler drops it from keep, it goes with its wall
    for (const id of shot.cut?.keep || []) {
      const di = prefabs.findIndex((p) => p.id === id);
      if (di < 0 || !boxes[di]) continue;
      const host = prefabs.findIndex((p, i) => p.type === "wall_box" && boxes[i] && i !== di
        && boxes[di].min[0] <= boxes[i].max[0] + 0.05 && boxes[di].max[0] >= boxes[i].min[0] - 0.05
        && boxes[di].min[2] <= boxes[i].max[2] + 0.05 && boxes[di].max[2] >= boxes[i].min[2] - 0.05
        && (p.openings || []).some((o) => o.y < 0.2));
      if (host >= 0 && cut.hidden.has(host)) errors.push(`[CAM_DOOR_FLOAT] ${name}: door ${id} is kept but its wall ${prefabs[host].id} is cut — it would float`);
    }
    if (shot.cut && !cut.hidden.size && !cut.errors.length) warnings.push(`[CAM_CUT] ${name}: the cut hides nothing (the camera is inside the room, or nothing stands in the way)`);

    const standing = [];
    prefabs.forEach((sp, i) => OCCLUDER_TYPES.has(sp.type) && boxes[i] && !cut.hidden.has(i) && standing.push(i));

    const times = [];
    for (let t = shot.t0; t < shot.t1 - 1e-6; t += STEP) times.push(t);
    times.push(shot.t1 - 0.01);
    if (farLow) {
      const low = times.filter((t) => farLow(camAt(t).pos));
      if (low.length) warnings.push(`[CAM_FAR_LOW] ${name}: the camera is under 80 m over the far city for ${((low.length / times.length) * (shot.t1 - shot.t0)).toFixed(1)} s (from ${low[0].toFixed(1)} s): far blocks are simple massing there — put a layout under that stretch (world.city.layout / origin) or fly higher`);
    }

    // camera inside a wall
    const inWall = new Set();
    for (const t of times) {
      const c = camAt(t).pos;
      for (const i of standing) {
        if (prefabs[i].type !== "wall_box") continue;
        const b = boxes[i], pad = isKit ? 0.3 : 0.1; // a kit camera is built from estimated bodies here: keep it clear of walls
        if (c[0] > b.min[0] - pad && c[0] < b.max[0] + pad && c[1] > b.min[1] - pad && c[1] < b.max[1] + pad && c[2] > b.min[2] - pad && c[2] < b.max[2] + pad) inWall.add(i);
      }
    }
    for (const i of inWall) errors.push(`[CAM_IN_WALL] ${name}: the camera is inside ${label(prefabs[i], i)} — move it (frame.from / size), or hide the wall (cut.hide)`);

    // sight lines
    const subjects = (shot.subjects || (isKit ? kit.kitSubjects(shot) : [hero])).filter((id) => posOf.has(id));
    const seen = [];
    for (const [id, pos] of posOf) {
      let framed = 0, blocked = 0;
      const by = new Map();
      for (const t of times) {
        const p = pos(t);
        if (!p) continue;
        const cam = camAt(t);
        const head = [p.x, HEAD, p.z], chest = [p.x, CHEST, p.z];
        if (!inFrame(cam, head) && !inFrame(cam, chest)) continue;
        framed++;
        const hitHead = standing.find((i) => segmentHitsBox(cam.pos, head, boxes[i]) && !throughHole(i, t, cam.pos, head));
        const hitChest = hitHead == null ? null : standing.find((i) => segmentHitsBox(cam.pos, chest, boxes[i]) && !throughHole(i, t, cam.pos, chest));
        if (hitHead != null && hitChest != null) {
          blocked++;
          by.set(hitHead, (by.get(hitHead) || 0) + 1);
        }
      }
      if (!framed) continue;
      const share = blocked / framed;
      const worst = [...by].sort((a, b) => b[1] - a[1])[0]?.[0];
      const behind = worst != null ? label(prefabs[worst], worst) : "";
      seen.push({ id, framed: framed / times.length, blocked: share, behind });
      if (subjects.includes(id) && share >= 0.5) {
        errors.push(`[CAM_BLOCKED] ${name}: "${id}" is behind ${behind} for ${Math.round(share * 100)} % of the shot — move the camera, or film from outside with cut: { room } (cut.hide: ["${behind}"] for one wall)`);
      } else if (!subjects.includes(id) && share >= 0.999 && framed / times.length >= 0.5) {
        warnings.push(`[CAM_BLOCKED] ${name}: "${id}" is in frame but never seen (behind ${behind}) — on purpose?`);
      }
    }

    // dialogue (scene.speech, owner 2026-12-10 gaps 17 / 19): the one who speaks in this shot is not cut by the frame
    // edge (breakage) and is big enough for the mouth to read (advice; a wide on purpose is fine)
    const isVehOts = isKit && kit.isVehicleShot(shot) && /^(backseat|over_shoulder|windscreen|driver_pov|cockpit)$/.test(shot.frame.rig || (shot.frame.seat ? "backseat" : "chase"));
    for (const sp of scene.speech || []) {
      if (isVehOts) continue; // intentional cabin POV / OTS through windscreen
      const a0 = Math.max(shot.t0, sp.t0), a1 = Math.min(shot.t1, sp.t1);
      if (a1 - a0 < 0.3 || !posOf.has(sp.actor)) continue;
      let n = 0, cutN = 0, inN = 0, small = 0, blockedN = 0, hMax = 0, faceN = 0, backN = 0;
      for (let t = a0 + 0.05; t < a1; t += 0.25) {
        const p = at(sp.actor, t, true);
        if (!p) continue;
        n++;
        const cam = camAt(t), head = [p.hx, p.hy + 0.05, p.hz], feet = [p.x, p.y, p.z], chest = [p.x, p.y + CHEST, p.z];
        const H = project(cam, head), F = project(cam, feet), C = project(cam, chest);
        if (!H && !C) continue;
        const headIn = H && Math.abs(H.x) <= 1 && Math.abs(H.y) <= 1, chestIn = C && Math.abs(C.x) <= 1 && Math.abs(C.y) <= 1;
        if (!headIn && !chestIn) continue;
        inN++;
        // head disc (≈ 0.15 m) over the edge, or the head out while the chest is in: cut
        if (!headIn || Math.abs(H.x) + 0.15 * H.kx > 1 || Math.abs(H.y) + 0.15 * H.ky > 1) cutN++;
        const hFrac = H && F ? Math.abs(H.y + 0.2 * H.ky - F.y) / 2 : 0;
        hMax = Math.max(hMax, hFrac);
        if (hFrac < SPEAKER_MIN) small++;
        if (standing.some((i) => segmentHitsBox(cam.pos, head, boxes[i]) && !throughHole(i, t, cam.pos, head))) blockedN++;
        // which way the face points: the body's facing + the turn to the listener (speech.js: ≤ 1.3 rad)
        if (p.yaw != null) {
          let face = p.yaw;
          const q = sp.to && sp.turn !== false ? at(sp.to, t) : null;
          if (q) { let d = Math.atan2(q.x - p.x, q.z - p.z) - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += Math.max(-1.3, Math.min(1.3, d)); }
          const cx = cam.pos[0] - p.x, cz = cam.pos[2] - p.z, cl = Math.hypot(cx, cz) || 1;
          faceN++;
          if ((Math.sin(face) * cx + Math.cos(face) * cz) / cl < Math.cos((100 * Math.PI) / 180)) backN++;   // past 100° the face stops sliding toward the camera (rig3 makeFace): the mouth does not read
        }
      }
      if (!n || !inN) continue;
      const when = `${sp.t0.toFixed(2)}–${sp.t1.toFixed(2)}s`;
      if (cutN / inN >= 0.5) errors.push(`[SPEAKER_CUT] ${name}: "${sp.actor}" speaks (${when}) with the head cut by the frame edge for ${Math.round((cutN / inN) * 100)} % of the line — reframe (frame.on / size, look) so the whole head is in`);
      else if (small / inN >= 0.8 && a1 - a0 >= 1) warnings.push(`[SPEAKER_SMALL] ${name}: "${sp.actor}" speaks (${when}) at ${Math.round(hMax * 100)} % of the frame height (under ${Math.round(SPEAKER_MIN * 100)} %): the mouth will not read — fine for a wide on purpose, else frame closer`);
      if (faceN && backN / faceN >= 0.6) warnings.push(`[SPEAKER_BACK] ${name}: "${sp.actor}" speaks (${when}) turned away from the camera (more than 100°) for ${Math.round((backN / faceN) * 100)} % of the line — the mouth does not show: film from the front side, or let the line play over the listener`);
      if (blockedN / inN >= 0.5) warnings.push(`[SPEAKER_HIDDEN] ${name}: "${sp.actor}" speaks (${when}) behind structure for ${Math.round((blockedN / inN) * 100)} % of the line`);
    }

    const leaps = checkScreenLeaps({ shot, name, subjects, camAt, at, warnings });
    const kind = kit.shotKind(shot, at, defaultFov, vehiclesMap);
    kinds.push({ ...kind, si, dur: shot.t1 - shot.t0, name, beat: shot.beat, axis: kit.kitAxis(shot), cam: camAt((shot.t0 + shot.t1) / 2), tMid: (shot.t0 + shot.t1) / 2 });
    const framing = framingHz ? measureShot({shot, ids:subjects, project, hz:framingHz, sample(t) {
      const cam = camAt(t);
      const bodies = [];
      for (const [id, pos] of posOf) {
        const p = pos(t,true);
        if (!p) continue;
        const y = floorOf ? floorOf(id,p.x,p.z) : (p.y ?? 0);
        const lift = y-(p.y ?? 0);
        const head = p.head ? [p.head.x,p.head.y+lift,p.head.z] : [p.x,y+(p.headOff ?? HEAD),p.z];
        const feet = p.feet ? [p.feet.x,p.feet.y+lift,p.feet.z] : [p.x,y,p.z];
        bodies.push({id,head,feet,radius:p.radius ?? .215});
      }
      const blocked = head => standing.some(i => segmentHitsBox(cam.pos,head,boxes[i]) && !throughHole(i,t,cam.pos,head));
      return {cam,bodies,blocked};
    }}) : null;
    const c0 = camAt(shot.t0);
    report.push({
      shot: si, framing, t0: shot.t0, t1: shot.t1, fov: +c0.fov.toFixed(1), lens: shot.lens ?? null, kind: kind.kind, why: kind.why,
      setup: isKit
        ? shot.frame.vehicle
          ? `vehicle ${shot.frame.vehicle} ${shot.frame.rig || (shot.frame.seat ? "backseat" : "chase")}`.trim()
          : `${shot.frame.ots ? "ots" : shot.frame.two ? "two" : "on"} ${kit.kitSubjects(shot).join("+")} ${shot.frame.size ?? (shot.frame.ots ? "" : "full")}`.trim()
        : null,
      pos: c0.pos.map((v) => +v.toFixed(2)), hidden: [...cut.hidden].map((i) => label(prefabs[i], i)), subjects, seen,
      ...(leaps.length ? { leaps } : {}),
      // the camera at the start, middle and end of the shot (set dressing, docs/h3-hero-sets.md: near detail goes where it looks)
      views: [shot.t0, (shot.t0 + shot.t1) / 2, shot.t1].map((t) => camAt(t)).filter((c) => c?.pos && c?.look)
        .map((c) => ({ pos: c.pos.map((v) => +v.toFixed(2)), look: c.look.map((v) => +v.toFixed(2)), fov: +(c.fov || defaultFov).toFixed(1) })),
    });
  });

  // ---- taste: the measure of the camera work (advice only)
  const done = kinds.filter(Boolean);
  const total = done.reduce((s, k) => s + k.dur, 0) || 1;
  const share = (kind) => done.filter((k) => k.kind === kind).reduce((s, k) => s + k.dur, 0) / total;
  const rhythm = { still: share("still"), pan: share("pan"), drift: share("drift"), accent: share("accent"), max: scene.camera?.accentMax ?? ACCENT_MAX };
  if (usesKit) {
    if (rhythm.accent > rhythm.max + 1e-6) {
      warnings.push(`[CAM_RHYTHM] accents take ${Math.round(rhythm.accent * 100)} % of the running time (limit ${Math.round(rhythm.max * 100)} %): keep the cinematic set-ups for the beats that need them — calm the weakest (${done.filter((k) => k.kind === "accent").map((k) => `shot ${k.si}: ${k.why.join(" + ")}`).join("; ")})`);
    }
    for (let i = 0; i < kinds.length; i++) {
      const k = kinds[i];
      if (!k || k.kind !== "accent") continue;
      if (!k.beat) warnings.push(`[CAM_RHYTHM] ${k.name}: an accent (${k.why.join(" + ")}) without a "beat" — name the story beat it emphasises, or make it plain coverage`);
      if (kinds[i + 1]?.kind === "accent") warnings.push(`[CAM_RHYTHM] ${k.name} and the next shot are both accents (${k.why.join(" + ")} -> ${kinds[i + 1].why.join(" + ")}): put calm coverage between them`);
    }
  }
  // 180° line: two shots of one pair in a row must stay on one side of the line between them
  for (let i = 0; i + 1 < kinds.length; i++) {
    const a = kinds[i], b = kinds[i + 1];
    if (!a?.axis || !b?.axis) continue;
    if ([...a.axis].sort().join("|") !== [...b.axis].sort().join("|")) continue;
    const sa = kit.axisSide(a.axis, a.cam, at, a.tMid), sb = kit.axisSide(a.axis, b.cam, at, b.tMid);
    if (sa && sb && sa !== sb) warnings.push(`[CAM_AXIS] ${b.name}: crosses the line between "${a.axis[0]}" and "${a.axis[1]}" (the shot before is on the other side) — they would swap sides on screen; mirror it (frame.from / shoulder)`);
  }
  const framing = framingSummary(report,shots,warnings);
  return { errors, warnings, report, rhythm, usesKit, framing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const epArg = args.find((a, i) => !a.startsWith("-") && args[i - 1] !== "--scene");
  if (!epArg) {
    console.error("Usage: node pipeline/h3/cam-gate.mjs <episodeDir> [--verbose] [--scene other.json]");
    process.exit(1);
  }
  const epDir = path.resolve(epArg);
  const sceneFile = args.includes("--scene") ? args[args.indexOf("--scene") + 1] : "scene.json";
  if (!fs.existsSync(path.join(epDir, "world.json"))) {
    console.error(`No world.json in ${epDir}`);
    process.exit(1);
  }
  const world = readJson(path.join(epDir, "world.json"));
  const cast = readJson(path.join(epDir, "cast.json"));
  const scene = readJson(path.join(epDir, sceneFile));
  const res = await camGate({ world, cast, scene });
  if (args.includes("--verbose")) console.log(new Date().toISOString(), "[INFO] [STEP:framing]", JSON.stringify(res.framing));
  const pct = (x) => `${Math.round(x * 100)} %`;
  if (args.includes("--verbose")) {
    for (const r of res.report) {
      console.log(`shot ${r.shot}  ${r.t0}–${r.t1}s  ${r.kind.toUpperCase()}${r.why.length ? ` (${r.why.join(" + ")})` : ""}  ${r.setup ? `[${r.setup}]  ` : ""}fov ${r.fov}°${r.lens != null ? ` (lens ${r.lens})` : ""}  cam ${r.pos.join(", ")}`);
      if (r.hidden.length) console.log(`   hidden (${r.hidden.length}): ${r.hidden.join(", ")}`);
      for (const s of r.seen) console.log(`   ${s.id.padEnd(12)} in frame ${String(Math.round(s.framed * 100)).padStart(3)} %   hidden ${String(Math.round(s.blocked * 100)).padStart(3)} %${s.behind ? `  (${s.behind})` : ""}${r.subjects.includes(s.id) ? "  <- subject" : ""}`);
    }
  }
  if (res.usesKit || args.includes("--verbose")) {
    console.log(`[H3 CAM GATE] rhythm: still ${pct(res.rhythm.still)} · pan ${pct(res.rhythm.pan)} · drift ${pct(res.rhythm.drift)} · accent ${pct(res.rhythm.accent)} (limit ${pct(res.rhythm.max)})`);
  }
  for (const w of res.warnings) console.warn(`[H3 WARN] ${w}`);
  for (const e of res.errors) console.error(`[H3 ERROR] ${e}`);
  console.log(`[H3 CAM GATE] ${res.errors.length ? "FAIL" : "PASS"}: ${res.report.length} shots, ${res.errors.length} errors, ${res.warnings.length} warnings`);
  process.exit(res.errors.length ? 1 : 0);
}

// the far city under a camera (scene metres): outside the layout's box, within 150 m of a far lot, lower than 80 m over the
// scene floor. null when the layout has no far file (far-city-build.mjs).
function farLowCheck(world) {
  const dir = path.join(ROOT, "channel", "atlas", "build");
  const L = readJson(path.join(dir, "layout", `${world.city.layout}.json`), null), meta = readJson(path.join(dir, "far", `${world.city.layout}.json`), null);
  const bin = path.join(dir, "far", `${world.city.layout}.bin`);
  if (!L?.size_m || !meta || !fs.existsSync(bin) || world.city.far === false) return null;
  const b = fs.readFileSync(bin), I = new Int16Array(b.buffer, b.byteOffset, b.length >> 1), cells = new Set(), C = 150;
  for (let o = 0; o < (meta.n16 ?? I.length);) { const n = I[o]; let x = 0, z = 0; for (let k = 0; k < n; k++) { x += I[o + 6 + 2 * k]; z += I[o + 7 + 2 * k]; } cells.add(`${Math.floor(x / n / C)},${Math.floor(z / n / C)}`); o += 6 + 2 * n; }
  const [W, D] = L.size_m, [ox, oz] = world.city.origin || [0, 0], yaw = world.city.yaw || 0, cc = Math.cos(yaw), ss = Math.sin(yaw);
  return ([sx, sy, sz]) => {
    if (sy >= 80) return false;
    const x = yaw ? ox + sx * cc - sz * ss : ox + sx, z = yaw ? oz + sx * ss + sz * cc : oz + sz;
    if (Math.abs(x) < W / 2 && Math.abs(z) < D / 2) return false;
    const i = Math.floor(x / C), j = Math.floor(z / C);
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (cells.has(`${i + a},${j + c}`)) return true;
    return false;
  };
}

// the city's buildings as oriented boxes in scene metres (the loader's own colliders, built in node)
async function cityBoxes(world) {
  const kitDir = path.join(ROOT, "channel", "atlas", "kit");
  const layout = readJson(path.join(ROOT, "channel", "atlas", "build", "layout", `${world.city.layout}.json`));
  const palette = readJson(path.join(kitDir, "palette.json")), LIB = {};
  const wanted = readJson(path.join(kitDir, "wanted.json")).models;
  const extraVeh = world.city.disaster
    ? (readJson(path.join(kitDir, "items.json"), { models: [] }).models || []).filter((m) => ["car", "pickup", "van", "bus", "truck", "emergency", "military"].includes(m.id))
    : [];
  for (const w of [...wanted, ...extraVeh]) {
    if (LIB[w.id]) continue;
    const f = path.join(kitDir, "models", `${w.id}.mjs`);
    if (fs.existsSync(f)) try { LIB[w.id] = await import(pathToFileURL(f).href); } catch { /* broken model: no box */ }
  }
  const { createCity } = await imp("city.js");
  const [ox, oz] = world.city.origin || [0, 0];
  const yaw = world.city.yaw || 0;
  const cCos = Math.cos(yaw), cSin = Math.sin(yaw);
  const toSceneXZ = (lx, lz) => {
    const dx = lx - ox, dz = lz - oz;
    return yaw ? [dx * cCos + dz * cSin, -dx * cSin + dz * cCos] : [dx, dz];
  };
  const toCityXZ = (sx, sz) => (yaw ? [ox + sx * cCos - sz * cSin, oz + sx * cSin + sz * cCos] : [ox + sx, oz + sz]);
  const clear = (Array.isArray(world.city.clear) ? world.city.clear : []).map(([x, z, r]) => [...toCityXZ(x, z), r]);
  const c = createCity({ layout, kit: { LIB, palette }, toonGrad: null, signs: false, horizon: null, clear,
    omit: world.city.omit || null,
    disaster: world.city.disaster || null,
    stage: { at: [ox, oz], r0: world.city.stage?.r0 ?? 60, r1: world.city.stage?.r1 ?? 160 } });
  c.prepare();
  const stageY = c.stageY + (world.city.floorElevation ?? 0);
  return {
    boxes: c.colliders.map((b) => ({ center: toSceneXZ(b.center[0], b.center[1]), half: b.half, rot: b.rot + yaw, h: b.h, y0: (b.y0 ?? 0) - stageY })),
    ground: (x, z) => { const [lx, lz] = toCityXZ(x, z); return c.heightAt(lx, lz) - stageY; },
    surface: (mode, x, z) => { const [lx, lz] = toCityXZ(x, z); return (mode === "under" && c.surfaceUnder ? c.surfaceUnder(lx, lz) : c.surfaceAt(lx, lz)) - stageY; },
  };
}
