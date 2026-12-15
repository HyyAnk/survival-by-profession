// H3 motion core, wave 5 (2026-12-10): getting around — ground that is not flat, and things the hands and feet hold on to.
// Called from motion-track.js through two hooks (compileTrackCore) and one height lookup (evalTrack); a track that uses none
// of the options below is left exactly as it was (no table is touched).
//
// Segment options (scene.json -> actors.<id>.motion.segs[k]):
//   stairs: { rise, run, steps, from: [x, z], width }   a flight of `steps` risers (rise > 0 up, < 0 down; metres), each
//            tread `run` deep, starting at `from` (default: where the segment starts) along the way the segment goes. The
//            flight is GROUND for this actor from then on: a planted foot stands on the tread under it, a swinging foot is
//            carried over the nosing, the hips ride between the two treads. Feet are put on the middle of a tread (never on
//            an edge) and the gait takes one tread per step (`strideK` is set from `run`). The landing at the top / bottom
//            reaches `margin` (1.5 m) past the flight. A flight that STOPS (the next segment is a stance, not a gait) ends
//            on a planned last step: the feet come to rest on the stance of what follows (`planStop`), whatever the distance.
//   settle: true        any gait that stops: the same planned last step (on a flight it is always on; `false` = off).
//   strideK: <k>        any gait: its stride x k (the cadence follows the way travelled).
//   ladder: { at: [x, z], base, gap, top }   a ladder (clips `ladder_on`, `climb_ladder`, `ladder_off`): `at` = a point of the
//            rung plane (default: the clip's `ladderZ` ahead of the root), rungs every `gap` metres from `base` (the ground),
//            `top` = the floor it leads to. Inherited by the next ladder segments. The climb cycle raises the root by two
//            rungs per cycle in step with its own phase; hands and feet are held on the rungs (reaches written here).
//   toY: <y>             a one-shot with a `rootY` curve (jump up / down, ladder off): the root goes from its height to `toY`
//            along the clip's curve (no `toY`: the curve is only an arc of the body, the root stays).
//   top: <y>             vault / fence: the height of the top that the hands go on (default: the clip's own).
//   at: [x, z]           vault / fence: a point of the wall / fence plane (default: the clip's `planeZ` ahead of the root).
//   water: <y>           swim: the water line; the root rides `floatY` (clip) under it, eased in over the segment's fade.
// Clip keys read here: `climb: { rise }`, `ladderZ`, `planeZ`, `rootY: [[u, k], …]` (share of the height change),
// `grips: [{ limb, u: [u0, u1], on: "rung" | "top" | "face" | "ground" | null, d, y }]` (where a hand / foot is held: a
// reach for each interval — on a cycle, every time the phase passes it), `floatY`, `topY`.
import * as THREE from "../vendor/three.module.js";
import { clamp, lerp, smooth01 } from "./motion.js";
import { fkPose, footPitchYaw } from "./motion-ik.js";

const V3 = THREE.Vector3;
const HZ = 120; // = motion-track.js (tables)
const MARGIN = 1.5; // landings: how far past the flight the terrain still counts (metres)
const SLOPE_MARGIN = 0.02; // ramp approach/exit blend (metres)

const tableAt = (arr, t) => {
  const f = clamp(t * HZ, 0, arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return lerp(arr[i], arr[i + 1], f - i);
};

function slopeSpecOf(p) {
  const from = p.from || p.pos || [0, 0, 0];
  let ux = 0, uz = 1, totalRun = p.run ?? 4.0, totalRise = p.rise ?? 1.2;
  if (p.to) {
    const dx = p.to[0] - from[0], dz = p.to[2] - from[2];
    const d = Math.hypot(dx, dz) || 1;
    ux = dx / d; uz = dz / d;
    totalRun = p.run ?? d;
    totalRise = p.rise ?? (p.to[1] - (from[1] ?? 0));
  } else if (typeof p.dir === "number") {
    ux = Math.sin(p.dir); uz = Math.cos(p.dir);
  } else if (Array.isArray(p.dir)) {
    const dx = p.dir[0] ?? 0, dz = p.dir.length >= 3 ? p.dir[2] : (p.dir[1] ?? 1);
    const d = Math.hypot(dx, dz) || 1;
    ux = dx / d; uz = dz / d;
  } else if (p.rotY != null) {
    ux = Math.sin(p.rotY); uz = Math.cos(p.rotY);
  }
  return {
    id: p.id,
    x0: from[0], y0: from[1] ?? 0, z0: from[2],
    ux, uz, run: Math.max(0.1, totalRun), rise: totalRise,
    half: (p.width ?? 1.6) * 0.5 + 0.15,
  };
}

function stairsSpecOf(p) {
  const from = p.from || p.pos || [0, 0, 0];
  let ux = 0, uz = -1, totalRun, totalRise;
  if (p.to) {
    const dx = p.to[0] - from[0], dz = p.to[2] - from[2];
    const d = Math.hypot(dx, dz) || 1;
    ux = dx / d; uz = dz / d;
    totalRun = p.run ?? d;
    totalRise = p.rise ?? (p.to[1] - from[1]);
  } else {
    if (typeof p.dir === "number") { ux = Math.sin(p.dir); uz = Math.cos(p.dir); }
    else if (Array.isArray(p.dir)) {
      const dx = p.dir[0] ?? 0, dz = p.dir.length >= 3 ? p.dir[2] : (p.dir[1] ?? -1);
      const d = Math.hypot(dx, dz) || 1;
      ux = dx / d; uz = dz / d;
    } else if (p.rotY != null) {
      ux = Math.sin(p.rotY); uz = Math.cos(p.rotY);
    }
    const steps0 = p.steps ?? 12;
    totalRun = p.run ?? steps0 * (p.stepRun ?? 0.28);
    totalRise = p.rise ?? steps0 * (p.stepRise ?? 0.18);
  }
  const steps = Math.max(1, p.steps ?? Math.round(Math.abs(totalRise) / (p.stepRise ?? 0.18)));
  return {
    id: p.id,
    fx: from[0], fy: from[1] ?? 0, fz: from[2],
    tx: from[0] + ux * totalRun, ty: (from[1] ?? 0) + totalRise, tz: from[2] + uz * totalRun,
    ux, uz, steps, stepRun: totalRun / steps, stepRise: totalRise / steps, width: p.width ?? 1.4,
  };
}

/** Resolve string/prefab references on `s.stairs`, `s.ladder`, `s.water` against `world.prefabs`. */
function bindWorldTerrain(segs, world, startPos) {
  const prefabs = world?.prefabs;
  if (!Array.isArray(prefabs) || !prefabs.length) return;
  const stairsList = prefabs.filter((p) => p && (p.type === "stairs" || p.type === "stair_flight")).map(stairsSpecOf);
  const ladderList = prefabs.filter((p) => p && p.type === "ladder");
  const ropeList = prefabs.filter((p) => p && p.type === "rope");
  const waterList = prefabs.filter((p) => p && (p.type === "water" || p.type === "water_surface"));
  const ptOf = (v) => (Array.isArray(v) ? [v[0], v[v.length >= 3 ? 2 : 1]] : null);
  let lastXZ = ptOf(startPos?.pos) || [startPos?.x ?? 0, startPos?.z ?? 0];

  for (const s of segs) {
    const cName = s.clip?.name || "";
    const toXZ = ptOf(s.to) || ptOf(s.at);
    const refXZ = toXZ || lastXZ;

    if (stairsList.length && (typeof s.stairs === "string" || s.stairs?.prefab || (!s.stairs && /^(z_)?stairs_(up|down)$/.test(cName)))) {
      const wantId = typeof s.stairs === "string" ? s.stairs : s.stairs?.prefab;
      const st = wantId ? stairsList.find((x) => x.id === wantId) : stairsList.slice().sort((a, b) => Math.hypot((a.fx + a.tx) * 0.5 - refXZ[0], (a.fz + a.tz) * 0.5 - refXZ[1]) - Math.hypot((b.fx + b.tx) * 0.5 - refXZ[0], (b.fz + b.tz) * 0.5 - refXZ[1]))[0];
      if (st) {
        const dBot = Math.hypot(lastXZ[0] - st.fx, lastXZ[1] - st.fz);
        const dTop = Math.hypot(lastXZ[0] - st.tx, lastXZ[1] - st.tz);
        const down = (typeof s.stairs === "object" && s.stairs?.down) || /^(z_)?stairs_down$/.test(cName) || (toXZ && dTop + 0.1 < dBot);
        const dir = down ? Math.atan2(-st.ux, -st.uz) : Math.atan2(st.ux, st.uz);
        const from = down ? [st.tx, st.tz] : [st.fx, st.fz];
        const rise = down ? -st.stepRise : st.stepRise;
        const extra = typeof s.stairs === "object" && s.stairs !== null ? s.stairs : {};
        s.stairs = { from, dir, run: st.stepRun, rise, steps: st.steps, width: st.width, ...extra };
        delete s.stairs.prefab;
        delete s.stairs.down;
      }
    }

    const wantsRope = s.rope || s.clip?.rope || s.clip?.climb?.rope || /rope/.test(cName);
    if (wantsRope && ropeList.length && (typeof s.rope === "string" || s.rope?.prefab || !s.ladder)) {
      const wantId = typeof s.rope === "string" ? s.rope : s.rope?.prefab;
      const rp = wantId ? ropeList.find((p) => p.id === wantId) : ropeList.slice().sort((a, b) => {
        const ap = a.at || a.pos || [0, 0, 0], bp = b.at || b.pos || [0, 0, 0];
        return Math.hypot(ap[0] - refXZ[0], ap[2] - refXZ[1]) - Math.hypot(bp[0] - refXZ[0], bp[2] - refXZ[1]);
      })[0];
      if (rp) {
        const at = rp.at || rp.pos || [0, 0, 0];
        if (wantId || Math.hypot(at[0] - refXZ[0], at[2] - refXZ[1]) <= 3.5) {
          const base = rp.base ?? at[1] ?? 0;
          const top = rp.top ?? (base + (rp.height ?? 3.6));
          const extra = typeof s.rope === "object" && s.rope !== null ? s.rope : {};
          s.ladder = { at: [at[0], at[2]], base, top, gap: 0.28, rope: true, ...extra };
          s.ladder.handRail = { radius: rp.radius ?? 0.022 };
          delete s.ladder.prefab;
        }
      }
    } else if (!wantsRope && ladderList.length && (typeof s.ladder === "string" || s.ladder?.prefab || (!s.ladder && (s.clip?.climb || /ladder/.test(cName))))) {
      const wantId = typeof s.ladder === "string" ? s.ladder : s.ladder?.prefab;
      const ld = wantId ? ladderList.find((p) => p.id === wantId) : ladderList.slice().sort((a, b) => {
        const ap = a.at || a.pos || [0, 0, 0], bp = b.at || b.pos || [0, 0, 0];
        return Math.hypot(ap[0] - refXZ[0], ap[2] - refXZ[1]) - Math.hypot(bp[0] - refXZ[0], bp[2] - refXZ[1]);
      })[0];
      if (ld) {
        const at = ld.at || ld.pos || [0, 0, 0];
        if (wantId || Math.hypot(at[0] - refXZ[0], at[2] - refXZ[1]) <= 3.5) {
          const base = ld.base ?? at[1] ?? 0;
          const top = ld.top ?? (base + (ld.height ?? 3.2));
          const extra = typeof s.ladder === "object" && s.ladder !== null ? s.ladder : {};
          s.ladder = { at: [at[0], at[2]], base, top, gap: ld.gap ?? 0.30, ...extra };
          s.ladder.handRail = { width: ld.width ?? 0.48, loop: ld.topLoop !== false };
          delete s.ladder.prefab;
        }
      }
    }

    if (waterList.length && (typeof s.water === "string" || s.water?.prefab || (s.water == null && s.clip?.floatY != null))) {
      const wantId = typeof s.water === "string" ? s.water : s.water?.prefab;
      const wt = wantId ? waterList.find((p) => p.id === wantId) : waterList.find((p) => {
        const cp = p.pos || [0, 0, 0];
        const hw = (p.size?.[0] ?? p.width ?? 8) * 0.5 + 0.3, hl = (p.size?.[1] ?? p.length ?? 8) * 0.5 + 0.3;
        return Math.abs(refXZ[0] - cp[0]) <= hw && Math.abs(refXZ[1] - cp[2]) <= hl;
      });
      if (wt) s.water = wt.level ?? wt.y ?? wt.pos?.[1] ?? 0.4;
    }

    if (toXZ) lastXZ = toXZ;
  }
}

/** Hook A (before the root and the phase are compiled): per-segment flags the core reads. */
export function terrainSegs(segs, ws, world = null, startPos = null) {
  bindWorldTerrain(segs, world, startPos);
  for (const s of segs) {
    if (s.clip?.aquatic) {
      if (!Number.isFinite(s.water)) throw new Error("[H3 swim] Missing water level for " + s.clip.name);
      if (s.depth != null) {
        if (!Number.isFinite(s.depth) || s.depth < 0) throw new Error("[H3 swim] Invalid depth");
        s.clip = { ...s.clip, floatY: s.clip.floatY + s.depth };
      }
    }
    const c = s.clip;
    if (!c) continue;
    if (s.stairs && c.kind === "cycle" && c.stride > 0 && s.strideK == null) s.strideK = (2 * Math.abs(s.stairs.run ?? 0.28)) / (c.stride * ws);
    if (c.climb) {
      // the ladder cycle runs on its own clock (no travel) from u = 0
      if (s.treadmill == null) s.treadmill = true;
      if (s.phase == null) s.phase = 0;
    }
  }
}

const used = (s) => !s.board && (s.stairs || s.settle || s.ladder || s.rope || s.slope || s.water != null || (s.clip && (s.clip.climb || s.clip.rope || s.clip.rootY || s.clip.grips || s.clip.floatY != null)));

/**
 * Hook B (after the planted-foot intervals): the root height (stairs, ladder, rope, jumps, slopes, water), feet put on treads, and the
 * reaches that hold hands / feet on rungs, ropes, tops and the ground. `api` = { segU, preIKPose } of motion-track.js.
 */
export function terrainTrack(track, api, opts = {}) {
  const segs = track.segs;
  const worldSlopes = (opts.world?.prefabs || []).filter((p) => p && (p.type === "ramp" || p.type === "slope")).map(slopeSpecOf);
  const surfaceAt = typeof opts.surfaceAt === "function" ? opts.surfaceAt : null;
  if (!segs.some(used) && !worldSlopes.length && !surfaceAt) return;
  const D = track.dims;
  const N = track.N;
  const root0 = (t) => ({ x: tableAt(track.rx, t), z: tableAt(track.rz, t), yaw: tableAt(track.ryaw, t) });

  // --- frames of the things in the world (ladders, ropes, walls, fences): a plane across the segment's facing
  let lastLadder = null;
  for (const s of segs) {
    const c = s.clip;
    const r = root0(s.t0);
    const yaw = s.yawRaw ?? r.yaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const planeAt = (at, z) => (Array.isArray(at) ? { x: at[0], z: at[1] } : { x: r.x + fx * z * D.scale, z: r.z + fz * z * D.scale });
    if (c && (c.ladderZ != null || c.climb || c.rope || s.ladder || s.rope)) {
      const L0 = (s.ladder && typeof s.ladder === "object" ? s.ladder : null) || (s.rope && typeof s.rope === "object" ? s.rope : null);
      if (L0 || !lastLadder) {
        const L = L0 || {};
        s.lad = { p: planeAt(L.at, c.ladderZ ?? 0.42), fx, fz, base: L.base ?? (lastLadder ? lastLadder.base : null), gap: L.gap ?? (lastLadder ? lastLadder.gap : 0.3 * D.scale), top: L.top ?? (lastLadder ? lastLadder.top : null), rope: !!(L.rope ?? c?.rope ?? c?.climb?.rope ?? lastLadder?.rope) };
        if (!Array.isArray(L.at) && lastLadder) Object.assign(s.lad, { p: lastLadder.p, fx: lastLadder.fx, fz: lastLadder.fz });
        if (L.base == null && lastLadder) s.lad.baseFrom = lastLadder;
      } else s.lad = lastLadder;
      lastLadder = s.lad;
    } else lastLadder = null;
    if (c && c.planeZ != null) s.wall = { p: planeAt(s.at, c.planeZ), fx, fz, top: s.top ?? (c.topY != null ? c.topY * D.scale : null) };
  }

  // --- the height chain (as compileTrackCore, plus the new kinds)
  let curY = track.spec.start?.y ?? 0;
  for (const s of segs) {
    if (s.y != null) curY = s.y;
    s.y0 = curY;
    const c = s.clip;
    if (s.lad && s.lad.base == null) s.lad.base = s.lad.baseFrom ? s.lad.baseFrom.base : s.y0;
    if (s.drop || s.ramp) curY = s.fallY(s.t1);
    else if (s.stairs) curY = s.y0 + (s.stairs.steps ?? 1) * (s.stairs.rise ?? 0.17);
    else if (c && c.climb) {
      const dir = c.climb.dir ?? 1;
      s.rise = dir * (c.climb.rope ? Math.abs(c.climb.rise ?? 0.56) * D.scale : 2 * s.lad.gap);
      if (dir < 0) {
        s.yMin = s.lad.base != null ? s.lad.base : 0;
        s.yMax = Infinity;
      } else {
        s.yMax = s.lad.top != null ? Math.max(s.y0, s.lad.top - (c.climb.rope ? 0.9 * D.scale : s.rise)) : Infinity;
      }
      curY = climbY(track, s, s.t1);
    } else if (c && c.rootY) {
      if (s.toY == null && s.lad) {
        if (c.climbDownOn) s.toY = s.y0 - (s.lad.rope ? 1.2 * D.scale : 5 * s.lad.gap);
        else if (c.climbDownOff && s.lad.base != null) s.toY = s.lad.base;
        else if (!c.climbDownOn && s.lad.top != null) s.toY = s.lad.top;
      } else if (s.toY == null && s.wall?.top != null) {
        s.toY = s.wall.top;
      }
      if (s.toY != null) curY = s.toY;
    } else if (c && c.floatY != null && s.water != null) curY = s.water - c.floatY * D.scale;
  }
  if (track.ry.length !== N) track.ry = new Float64Array(N);

  // --- flights of stairs + sloped ramps: world terrain for this actor
  const flights = [];
  const slopes = [...worldSlopes];
  for (const s of segs) {
    if (s.slope) slopes.push(slopeSpecOf(s.slope));
    if (!s.stairs) continue;
    const st = s.stairs;
    const from = st.from ? { x: st.from[0], z: st.from[1] } : { x: s.r0.x, z: s.r0.z };
    let dx = 0, dz = 1;
    if (st.dir != null) [dx, dz] = [Math.sin(st.dir), Math.cos(st.dir)];
    else if (s.to) {
      const l = Math.hypot(s.to[0] - from.x, s.to[1] - from.z);
      if (l > 1e-4) [dx, dz] = [(s.to[0] - from.x) / l, (s.to[1] - from.z) / l];
    } else [dx, dz] = [Math.sin(s.yawRaw), Math.cos(s.yawRaw)];
    flights.push({ x0: from.x, z0: from.z, ux: dx, uz: dz, run: Math.abs(st.run ?? 0.28), rise: st.rise ?? 0.17, steps: Math.max(1, st.steps ?? 1), y0: s.y0, half: (st.width ?? 1.2) / 2 + 0.2, seg: s });
  }
  track.terrain = (flights.length || slopes.length || surfaceAt) ? { flights, slopes, surfaceAt, foot: { fwd: D.footFwd * D.scale, back: D.footBack * D.scale } } : null;
  if (surfaceAt) track.handlesCityGround = true;

  // --- the root height table
  for (let j = 0, kk = 0; j < N; j++) {
    const t = j / HZ;
    while (kk + 1 < segs.length && segs[kk + 1].t0 <= t) kk++;
    let ry = segY(track, segs, kk, t, api);
    const s = segs[kk];
    const onSpecial = s && (s.stairs || s.fallY || (s.clip && (s.clip.climb || s.clip.rootY || s.clip.floatY != null)));
    if (!onSpecial && (slopes.length || surfaceAt)) {
      const rx = tableAt(track.rx, t), rz = tableAt(track.rz, t);
      const yaw = tableAt(track.ryaw, t);
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const sh = terrainGroundAt(track.terrain, rx, rz);
      const shF = terrainGroundAt(track.terrain, rx + fx * 0.25, rz + fz * 0.25);
      const shB = terrainGroundAt(track.terrain, rx - fx * 0.25, rz - fz * 0.25);
      if (sh != null) ry = Math.min(sh, shF ?? sh, shB ?? sh);
    }
    track.ry[j] = ry;
  }

  // the last step of a flight (or of a gait with `settle: true`) that stops: the feet come to rest on the stance of what follows
  if (track.locks.L.length || track.locks.R.length) {
    segs.forEach((s, i) => {
      const nx = segs[i + 1];
      if (!(s.stairs || s.settle) || s.settle === false || !s.move || s.through || !nx || !nx.clip) return;
      if (nx.clip.kind === "cycle" || (nx.clip.root && nx.clip.root.length)) return; // (not a stop: the core does not ease it to rest)
      planStop(track, s, nx, api, root0);
    });
  }

  if (flights.length) {
    // feet on the middle of a tread, never on an edge
    // (a spot moved by the snap is reached in the late swing: the foot is steered to it over up to 0.25 s, not slid)
    for (const foot of ["L", "R"]) {
      const list = track.locks[foot];
      list.forEach((I, i) => {
        const moved = snapToTread(track.terrain, I);
        if (moved > 0.005 && i > 0 && !list[i - 1].next) I.din = Math.max(I.din, Math.min(0.25, (I.ta - list[i - 1].tb) * 0.7));
      });
    }
    // the root rides on the LOWER of the two treads the feet stand on (so nothing of the body is ever under the root) —
    // every height in evalTrack is taken against it, so where it sits does not move anything in the world
    for (let j = 0; j < N; j++) {
      const t = j / HZ;
      const a = supportAt(track, "L", t), b = supportAt(track, "R", t);
      if (a == null && b == null) {
        const f = flightOver(track.terrain, tableAt(track.rx, t), tableAt(track.rz, t));
        if (f != null) track.ry[j] = f;
        continue;
      }
      track.ry[j] = Math.min(a ?? Infinity, b ?? Infinity);
    }
  }

  // --- grips: hands / feet held on rungs, tops, the fence face, the ground (reaches)
  const extra = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], c = s.clip;
    if (!c || !c.grips || s.noGrips || s.board) continue;
    const tEnd = segs[i + 1] ? segs[i + 1].t0 + Math.min(0.12, segs[i + 1].fade ?? 0) : track.duration;
    for (const g of c.grips) {
      for (const [ta, tb] of gripWindows(track, s, g, tEnd, api)) {
        const tm = Math.min(tb, ta + 0.03);
        const P = api.preIKPose(track, tm);
        const F = fkPose(P, D);
        const r = { ...root0(tm), y: tableAt(track.ry, tm) };
        const side = g.limb.endsWith("L") ? "L" : "R";
        const hand = g.limb.startsWith("hand");
        const p = toWorld(r, D, F[(hand ? "ha" : "an") + side + "P"]);
        const tgt = snapGrip(track, s, g, p, hand, tm);
        if (!tgt) continue;
        extra.push({ t0: ta, t1: tb, limb: g.limb, target: tgt, fade: g.fade ?? 0.07, fadeOut: g.fadeOut ?? 0.09, surface: hand ? 0 : -D.ankleH * D.scale, lean: g.lean ?? 0.25, hand: hand ? g.hand ?? "grip" : undefined });
        // Keep the original IK target for the motion core. The grouped hand
        // pass needs the actual supporting surface and must ignore authored reaches.
        if (hand) extra.at(-1).terrainGrip = {
          on: g.on, frame: s.lad ?? s.wall, rail: s.ladder?.handRail,
          top: g.on === "ledge" && c.rope ? s.toY : undefined
        };
      }
    }
  }
  if (extra.length) {
    // one hold that goes on from one segment into the next (same spot): one reach
    extra.sort((a, b) => (a.limb < b.limb ? -1 : a.limb > b.limb ? 1 : a.t0 - b.t0));
    const merged = [];
    for (const e of extra) {
      const m = merged[merged.length - 1];
      if (m && m.limb === e.limb && e.t0 <= m.t1 + 0.02 && Math.hypot(e.target[0] - m.target[0], e.target[1] - m.target[1], e.target[2] - m.target[2]) < 0.06 * D.scale) m.t1 = Math.max(m.t1, e.t1);
      else merged.push(e);
    }
    track.reach = [...track.reach, ...merged];
  }
}

const toWorld = (root, D, p) => {
  const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
  return new V3(root.x + (p.x * c + p.z * s) * D.scale, p.y * D.scale + (root.y || 0), root.z + (-p.x * s + p.z * c) * D.scale);
};

function climbY(track, s, t) {
  const ph = tableAt(track.phase, Math.max(t, s.t0));
  const y = s.y0 + Math.max(0, ph - s.phaseRef) * s.rise;
  return s.rise < 0 ? Math.max(s.yMin ?? 0, y) : Math.min(s.yMax ?? Infinity, y);
}

function curveAt(list, u) {
  if (!list.length) return 0;
  if (u <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [u1, k1] = list[i], [u0, k0] = list[i - 1];
    if (u <= u1) return lerp(k0, k1, smooth01((u - u0) / Math.max(1e-6, u1 - u0)));
  }
  return list[list.length - 1][1];
}

/** Root height of segment kk at t (the new kinds; the core's own `drop` / `ramp` as before). */
function segY(track, segs, kk, t, api) {
  const s = segs[kk], c = s.clip;
  if (s.fallY) return s.fallY(t);
  if (c && c.climb) return climbY(track, s, t);
  if (c && c.rootY) return s.y0 + curveAt(c.rootY, api.segU(track, s, t)) * ((s.toY ?? s.y0) - s.y0);
  if (c && c.floatY != null && s.water != null) {
    const want = s.water - c.floatY * track.dims.scale;
    const prev = kk > 0 ? segs[kk - 1] : null;
    const from = prev ? segY(track, segs, kk - 1, s.t0, api) : want;
    return lerp(from, want, smooth01((t - s.t0) / Math.max(0.3, s.fade ?? 0.3)));
  }
  // a one-shot with a height curve before this one that is still fading out: its curve goes on until it ends
  const prev = kk > 0 ? segs[kk - 1] : null;
  if (prev && prev.clip && prev.clip.rootY && s.y == null && Math.abs((prev.toY ?? prev.y0) - s.y0) < 1e-9) {
    const u = api.segU(track, prev, t);
    if (u < 1) return prev.y0 + curveAt(prev.clip.rootY, u) * ((prev.toY ?? prev.y0) - prev.y0);
  }
  if (prev && prev.water != null && prev.clip && prev.clip.floatY != null && s.water == null) {
    // out of the water: back onto the ground over the fade
    const from = prev.water - prev.clip.floatY * track.dims.scale;
    return lerp(from, s.y0, smooth01((t - s.t0) / Math.max(0.3, s.fade ?? 0.3)));
  }
  return s.y0;
}

// --- the last step of a stop
// A gait eases to rest wherever its cycle happens to be, so the feet stood where the stride left them and the stance that
// follows (idle) pulled them to its own spots: a slide, or one late settling step from a narrow / split stance. Here the stop
// is planned instead. Each foot's spots from its last landing on (a landing and the settling steps after it) are taken
// together: a foot that LANDS during the stop has that landing steered onto its stance spot (in the late swing, as a tread
// snap is), when the spot lies within ~half of that swing; any other foot (the one that stood, or a landing too far off)
// takes one short settling step there once the other foot stands — never both at once. A foot within STOP_TOL stays put.
const STOP_TOL = 0.012; // metres
const STOP_STEP = 0.26; // seconds in the air of a settling step
function planStop(track, s, nx, api, root0) {
  const D = track.dims;
  const tEnd = Math.min(nx.t1, track.duration);
  // when the root has come to rest and what follows stands at full weight
  let j = Math.max(0, Math.ceil(s.move.t1 * HZ));
  const jEnd = Math.min(track.N - 1, Math.floor(tEnd * HZ));
  while (j < jEnd && track.speed[j] > 0.003) j++;
  const tq = Math.max(j / HZ, nx.tPose + nx.fade) + 0.02;
  if (tq > tEnd - 0.1) return;
  const r = root0(tq);
  const F = fkPose(api.preIKPose(track, tq), D);
  const plan = {};
  for (const k of ["L", "R"]) {
    const p = toWorld(r, D, F["an" + k + "P"]);
    const py = footPitchYaw(F["ft" + k + "Q"]);
    const list = track.locks[k];
    let e = list.findIndex((I) => I.ta <= tq && I.tb >= tq);
    if (e < 0) {
      const a = list.findIndex((I) => I.next && I.tb < tq && I.next.ta >= tq); // (in the air of a settling step)
      e = a < 0 ? -1 : a + 1;
    }
    if (e < 0) return; // a foot that does not stand at rest: no plan
    let b = e;
    while (b > 0 && list[b - 1].next === list[b]) b--;
    const first = list[b], last = list[e], prev = b > 0 ? list[b - 1] : null;
    const want = { x: p.x, z: p.z, yaw: py.flat > 0.35 ? r.yaw + py.yaw : last.yaw };
    const off = (I) => Math.hypot(want.x - I.x, want.z - I.z);
    // a landing of the stop: it comes out of a swing (not a settling step) while the root slows down
    const swing = prev && !prev.next ? first.ta - prev.tb : 0;
    // (how far a landing may be steered: about half of its swing — at least 15 cm, the short shuffle a slowing gait ends on)
    const reach = prev ? Math.max(0.45 * Math.hypot(first.x - prev.x, first.z - prev.z), 0.15 * D.scale) : 0;
    const landing = swing >= 0.08 && first.ta >= s.move.t1 - s.smooth && off(first) <= reach;
    plan[k] = { list, b, e, first, last, want, landing, keep: b === e && off(last) < STOP_TOL };
  }
  const put = (I, w) => Object.assign(I, { x: w.x, z: w.z, yaw: w.yaw });
  const standFrom = {};
  // 1) landings steered onto the stance (the chain after them folds into the one spot)
  for (const k of ["L", "R"]) {
    const P = plan[k];
    if (P.keep) standFrom[k] = P.last.ta;
    if (P.keep || !P.landing) continue;
    const { list, b, e, first, last } = P;
    const din = Math.max(first.din, Math.min(0.25, (first.ta - list[b - 1].tb) * 0.7));
    put(Object.assign(last, { ta: first.ta, din }), P.want);
    list.splice(b, e - b);
    P.done = true;
    standFrom[k] = last.ta;
  }
  // 2) the other feet: one settling step each, while the other foot stands (the one planted first goes first)
  const rest = ["L", "R"].filter((k) => !plan[k].keep && !plan[k].done).sort((a, c) => plan[a].first.ta - plan[c].first.ta);
  for (const k of rest) {
    const P = plan[k], o = k === "L" ? "R" : "L";
    const { list, b, e, first, last } = P;
    const tS = Math.max(first.ta + 0.07, (standFrom[o] ?? plan[o].last.ta) + 0.06, plan[o].stepEnd ?? -Infinity);
    if (tS + STOP_STEP > last.tb - 0.1) {
      standFrom[k] = last.ta;
      continue;
    }
    if (b === e) {
      // the one spot is split in two: stand, step, stand
      const J = { ...last, ta: tS + STOP_STEP, din: 0, step: last.step, next: last.next };
      put(J, P.want);
      Object.assign(first, { tb: tS, step: true, next: J, dout: 0 });
      list.splice(b + 1, 0, J);
    } else {
      put(Object.assign(last, { ta: tS + STOP_STEP, din: 0 }), P.want);
      Object.assign(first, { tb: tS, step: true, next: last, dout: 0 });
      list.splice(b + 1, e - b - 1);
    }
    standFrom[k] = tS + STOP_STEP;
    P.stepEnd = tS + STOP_STEP + 0.04;
  }
}

// --- stairs
/** Height of the terrain at a world spot (null = no flight there). `pad`: the highest point under a foot that long. */
export function flightAt(terrain, x, z, pad = 0) {
  // (a spot on the treads of one flight wins over the landing margin of another: two flights that share a landing)
  let best = null, rank = -1;
  for (const f of terrain.flights) {
    const ax = x - f.x0, az = z - f.z0;
    const lat = Math.abs(ax * -f.uz + az * f.ux);
    if (lat > f.half) continue;
    const s = ax * f.ux + az * f.uz;
    const L = (f.steps - 1) * f.run;
    if (s < -MARGIN || s > L + MARGIN) continue;
    const r = s >= -pad && s <= L + pad ? 1 : 0;
    if (r < rank) continue;
    if (r > rank) best = null;
    rank = r;
    let h = -Infinity;
    // (with `pad` — the floor under a moving foot — a riser is a short ramp: a toe that runs into it lifts the foot over a
    // few frames, never in one)
    for (const ss of pad > 0 ? [s - pad, s, s + pad] : [s]) h = Math.max(h, pad > 0 ? levelRamp(f, ss) : levelY(f, ss));
    best = best == null ? h : Math.max(best, h);
  }
  return best;
}
const levelY = (f, s) => (s < 0 ? f.y0 : f.y0 + Math.min(f.steps, Math.floor(s / f.run) + 1) * f.rise);
const RAMP = 0.1;
function levelRamp(f, s) {
  let h = f.y0;
  for (let k = 0; k < f.steps; k++) {
    const e = k * f.run;
    h += f.rise * clamp(f.rise > 0 ? (s - (e - RAMP)) / RAMP : (s - e) / RAMP, 0, 1);
  }
  return h;
}

/** The slope under the root (before any foot stands in the flight): the line through the middles of the treads. */
function flightOver(terrain, x, z) {
  for (const f of terrain.flights) {
    const ax = x - f.x0, az = z - f.z0;
    if (Math.abs(ax * -f.uz + az * f.ux) > f.half) continue;
    const s = ax * f.ux + az * f.uz;
    if (s < -MARGIN || s > (f.steps - 1) * f.run + MARGIN) continue;
    return f.y0 + clamp(s / f.run + 0.5, 0, f.steps) * f.rise;
  }
  return null;
}

/** Height of sloped ramps / city ground at (x, z) (null if none). */
function terrainGroundAt(terrain, x, z) {
  if (!terrain) return null;
  let best = terrain.surfaceAt ? terrain.surfaceAt(x, z) : null;
  if (best != null && !Number.isFinite(best)) best = null;
  for (const sl of terrain.slopes || []) {
    const ax = x - sl.x0, az = z - sl.z0;
    const lat = Math.abs(ax * -sl.uz + az * sl.ux);
    if (lat > sl.half) continue;
    const s = ax * sl.ux + az * sl.uz;
    if (s < -SLOPE_MARGIN || s > sl.run + SLOPE_MARGIN) continue;
    const h = sl.y0 + clamp(s / sl.run, 0, 1) * sl.rise;
    best = best == null ? h : Math.max(best, h);
  }
  return best;
}

/** Height (figure units, over the root) of the terrain at a world spot — 0 off the terrain. evalTrack adds it to the pile height. */
export function terrainRel(track, root, x, z, spread = 1) {
  const T = track.terrain;
  if (!T) return 0;
  const fh = T.flights.length ? flightAt(T, x, z, spread > 1 ? T.foot.fwd : 0) : null;
  const sh = (T.slopes?.length || T.surfaceAt) ? terrainGroundAt(T, x, z) : null;
  const h = fh != null && sh != null ? Math.max(fh, sh) : (fh ?? sh);
  return h == null ? 0 : (h - (root.y || 0)) / track.dims.scale;
}

/** Forward slope pitch (radians, positive = toe down / negative = toe up) for a planted foot facing `yaw`. */
export function terrainPitch(track, x, z, yaw) {
  const T = track.terrain;
  if (!T || (!T.slopes?.length && !T.surfaceAt)) return 0;
  if (T.flights.length && flightAt(T, x, z) != null) return 0;
  const eps = 0.12, fx = Math.sin(yaw), fz = Math.cos(yaw);
  const hF = terrainGroundAt(T, x + fx * eps, z + fz * eps);
  const hB = terrainGroundAt(T, x - fx * eps, z - fz * eps);
  if (hF == null || hB == null) return 0;
  return clamp(-Math.atan2(hF - hB, 2 * eps), -0.45, 0.45);
}

function snapToTread(T, I) {
  for (const f of T.flights) {
    const ax = I.x - f.x0, az = I.z - f.z0;
    if (Math.abs(ax * -f.uz + az * f.ux) > f.half) continue;
    const s = ax * f.ux + az * f.uz;
    const L = (f.steps - 1) * f.run;
    if (s < -f.run || s > L + f.run) continue;
    // zones where the whole foot is on one level (heel `back`, toe `fwd` from the ankle; 1 cm spare)
    const m = 0.01, fwd = T.foot.fwd, back = T.foot.back;
    const zones = [[-Infinity, -fwd - m]];
    for (let k = 0; k < f.steps - 1; k++) zones.push([k * f.run + back + m, (k + 1) * f.run - fwd - m]);
    zones.push([L + back + m, Infinity]);
    let best = s, dist = Infinity;
    for (const [a, b] of zones) {
      const v = clamp(s, a, Math.max(a, b));
      if (Math.abs(v - s) < dist) {
        dist = Math.abs(v - s);
        best = v;
      }
    }
    I.x += (best - s) * f.ux;
    I.z += (best - s) * f.uz;
    I.tread = levelY(f, best);
    return Math.abs(best - s);
  }
  return 0;
}

/** World height a foot stands on at t (its last spot; between two spots the lower one) — null off the terrain. */
function supportAt(track, foot, t) {
  let prev = null, next = null;
  for (const I of track.locks[foot]) {
    if (I.ta <= t) prev = I;
    else {
      next = I;
      break;
    }
  }
  const h = (I) => (I ? (I.tread ?? flightAt(track.terrain, I.x, I.z)) : null);
  const hp = h(prev), hn = h(next);
  if (prev && t <= prev.tb) return hp;
  if (hp == null) return hn;
  if (hn == null) return hp;
  return Math.min(hp, hn);
}

// --- grips
function gripWindows(track, s, g, tEnd, api) {
  const [u0, u1] = g.u;
  const c = s.clip;
  const out = [];
  if (c.kind !== "cycle") {
    // the times at which the one-shot passes u0 and u1 (scan: rate and hit-stop are the core's business)
    let ta = null, tb = null;
    for (let t = s.t0; t <= Math.min(tEnd, s.t0 + (c.dur / (s.rate || 1)) * 3 + 1); t += 1 / HZ) {
      const u = api.segU(track, s, t);
      if (ta == null && u >= u0) ta = t;
      if (u <= u1) tb = t;
      if (u >= 1) break;
    }
    if (ta != null && tb != null && tb > ta + 0.02) out.push([ta, Math.min(tb, tEnd)]);
    return out;
  }
  const inside = (u) => (u1 <= 1 ? u >= u0 && u <= u1 : u >= u0 || u <= u1 - 1);
  let open = null;
  for (let t = s.t0; t <= tEnd + 1e-9; t += 1 / HZ) {
    const on = inside(api.segU(track, s, t));
    if (on && open == null) open = t;
    if (!on && open != null) {
      if (t - open > 0.04) out.push([open, t]);
      open = null;
    }
  }
  if (open != null && tEnd - open > 0.04) out.push([open, tEnd]);
  return out;
}

function snapGrip(track, s, g, p, hand, t) {
  const D = track.dims;
  const out = p.clone();
  const plane = (fr, d) => {
    const cur = (p.x - fr.p.x) * fr.fx + (p.z - fr.p.z) * fr.fz;
    out.x += (d * D.scale - cur) * fr.fx;
    out.z += (d * D.scale - cur) * fr.fz;
  };
  const yOff = (g.y ?? (hand ? 0.02 : D.ankleH)) * D.scale;
  if (g.on === "rung") {
    const L = s.lad;
    if (!L) return [p.x, p.y, p.z];
    const n = Math.round((p.y - yOff - L.base) / L.gap);
    out.y = L.base + Math.max(0, n) * L.gap + yOff;
    plane(L, g.d ?? (hand ? -0.03 : -0.06));
  } else if (g.on === "rope") {
    const L = s.lad;
    if (!L) return [p.x, p.y, p.z];
    out.x = L.p.x;
    out.z = L.p.z;
  } else if (g.on === "ledge") {
    // a hand flat on the floor a ladder / rope leads to (or the top of a wall), beyond the plane
    const fr = s.lad || s.wall;
    const top = (s.clip?.rope && s.toY != null) ? s.toY : (fr ? (s.lad ? s.lad.top : s.wall.top) : null);
    if (top != null) out.y = top + (g.y ?? (hand ? D.handR : D.ankleH)) * D.scale;
    if (fr) plane(fr, g.d ?? 0.22);
  } else if (g.on === "top") {
    const W = s.wall;
    if (W && W.top != null) out.y = W.top + yOff;
    if (W) plane(W, g.d ?? 0.04);
  } else if (g.on === "face") {
    if (s.wall) plane(s.wall, g.d ?? -0.06);
  } else if (g.on === "ground") {
    const gy = track.terrain ? flightAt(track.terrain, p.x, p.z) : null;
    out.y = (gy ?? tableAt(track.ry, t)) + (hand ? D.handR : D.ankleH) * D.scale;
  }
  return [+out.x.toFixed(4), +out.y.toFixed(4), +out.z.toFixed(4)];
}

