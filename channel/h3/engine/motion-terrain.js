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

const tableAt = (arr, t) => {
  const f = clamp(t * HZ, 0, arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return lerp(arr[i], arr[i + 1], f - i);
};

/** Hook A (before the root and the phase are compiled): per-segment flags the core reads. */
export function terrainSegs(segs, ws) {
  for (const s of segs) {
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

const used = (s) => s.stairs || s.settle || s.ladder || s.water != null || (s.clip && (s.clip.climb || s.clip.rootY || s.clip.grips || s.clip.floatY != null));

/**
 * Hook B (after the planted-foot intervals): the root height (stairs, ladder, jumps, water), feet put on treads, and the
 * reaches that hold hands / feet on rungs, tops and the ground. `api` = { segU, preIKPose } of motion-track.js.
 */
export function terrainTrack(track, api) {
  const segs = track.segs;
  if (!segs.some(used)) return;
  const D = track.dims;
  const N = track.N;
  const root0 = (t) => ({ x: tableAt(track.rx, t), z: tableAt(track.rz, t), yaw: tableAt(track.ryaw, t) });

  // --- frames of the things in the world (ladders, walls, fences): a plane across the segment's facing
  let lastLadder = null;
  for (const s of segs) {
    const c = s.clip;
    const r = root0(s.t0);
    const yaw = s.yawRaw ?? r.yaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const planeAt = (at, z) => (at ? { x: at[0], z: at[1] } : { x: r.x + fx * z * D.scale, z: r.z + fz * z * D.scale });
    if (c && (c.ladderZ != null || c.climb || s.ladder)) {
      // a new ladder, or the one of the segment before (the same object: its base is set once, below)
      if (s.ladder || !lastLadder) {
        const L = s.ladder || {};
        s.lad = { p: planeAt(L.at, c.ladderZ ?? 0.42), fx, fz, base: L.base ?? (lastLadder ? lastLadder.base : null), gap: L.gap ?? (lastLadder ? lastLadder.gap : 0.3 * D.scale), top: L.top ?? (lastLadder ? lastLadder.top : null) };
        if (!L.at && lastLadder) Object.assign(s.lad, { p: lastLadder.p, fx: lastLadder.fx, fz: lastLadder.fz });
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
      s.rise = 2 * s.lad.gap; // two rungs a cycle
      s.yMax = s.lad.top != null ? Math.max(s.y0, s.lad.top - s.rise) : Infinity;
      curY = climbY(track, s, s.t1);
    } else if (c && c.rootY && s.toY != null) curY = s.toY;
    else if (c && c.floatY != null && s.water != null) curY = s.water - c.floatY * D.scale;
  }
  if (track.ry.length !== N) track.ry = new Float64Array(N);

  // --- flights of stairs: world terrain for this actor
  const flights = [];
  for (const s of segs) {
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
  track.terrain = flights.length ? { flights, foot: { fwd: D.footFwd * D.scale, back: D.footBack * D.scale } } : null;

  // --- the root height table
  for (let j = 0, kk = 0; j < N; j++) {
    const t = j / HZ;
    while (kk + 1 < segs.length && segs[kk + 1].t0 <= t) kk++;
    track.ry[j] = segY(track, segs, kk, t, api);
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
    if (!c || !c.grips) continue;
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
  return Math.min(s.yMax, s.y0 + Math.max(0, ph - s.phaseRef) * s.rise);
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

/** Height (figure units, over the root) of the terrain at a world spot — 0 off the terrain. evalTrack adds it to the pile height. */
export function terrainRel(track, root, x, z, spread = 1) {
  const T = track.terrain;
  if (!T) return 0;
  const h = flightAt(T, x, z, spread > 1 ? 0.5 * (T.foot.fwd + T.foot.back) : 0);
  return h == null ? 0 : (h - (root.y || 0)) / track.dims.scale;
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
  } else if (g.on === "ledge") {
    // a hand flat on the floor a ladder leads to (or the top of a wall), beyond the plane
    const fr = s.lad || s.wall;
    const top = fr ? (s.lad ? s.lad.top : s.wall.top) : null;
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

