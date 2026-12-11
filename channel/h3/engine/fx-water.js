import * as THREE from "../vendor/three.module.js";
import { vehicleAt, vehicleBox, vehicleFrame, vehiclePoint, jointAt } from "./motion-vehicle.js";
import { skyTimeline } from "./sky.js";

/**
 * Water vs fire (docs/h3-fx-roadmap.md F8): extinguisher (`spray`), `hose` / `water_cannon` jets,
 * ceiling `sprinkler`s, open-air `rain` (`world.fx.rainBox` / `world.sky`), `douse`, and fire suppression.
 *
 * Pure and seekable (depends only on t and mount-time geometry / tracks): shared by fx-scene.js (drawing),
 * fx-expand.js (room_smoke thinning), motion-track.js (water cannon knockdowns) and fx-check.mjs (FIRE_UNDER_WATER).
 */
const G = 9.81;
const DEG = Math.PI / 180;
const xz = (p) => [p[0], p.length >= 3 ? p[2] : p[1]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth01 = (x) => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};

// ------------------------------------------------------------------ obstacles (walls, breached walls, furniture)
export function buildObstacles(world, sceneSpec) {
  const boxes = [];
  const breaks = (sceneSpec?.fx || []).filter((e) => e && e.kind === "wall_break" && e.prefab);
  const breakAt = new Map();
  for (const b of breaks) {
    const t = Array.isArray(b.hits) && b.hits.length ? b.hits[b.hits.length - 1] : b.t ?? 0;
    const list = breakAt.get(b.prefab) || [];
    list.push({ t, b });
    breakAt.set(b.prefab, list);
  }
  for (const sp of world?.prefabs || []) {
    if (!sp || !sp.type) continue;
    if (sp.type === "wall_box" && sp.pos && sp.size) {
      const [px, py, pz] = sp.pos, [sx, sy, sz] = sp.size;
      const br = sp.id ? breakAt.get(sp.id) : null;
      const holeUntil = br ? Math.min(...br.map((x) => x.t)) : Infinity;
      const holeRects = br
        ? br.map(({ t, b }) => {
            const alongX = sx >= sz, L = alongX ? sx : sz, H = sy;
            const at = b.at ? (b.at.length >= 3 ? b.at : [b.at[0], null, b.at[1]]) : sp.pos;
            const hw = Math.min((b.w ?? 1.4) / 2, L / 2 - 0.15) * 0.88;
            const hh = Math.min(b.h ?? 1.6, H - 0.15) / (b.floor ? 1 : 2);
            const cv = b.floor ? py - H / 2 + hh * 0.5 : at[1] ?? py;
            return { t, alongX, u: alongX ? at[0] : at[2], hw, v: cv, hh: hh * (b.floor ? 0.5 : 1) };
          })
        : null;
      if (Array.isArray(sp.openings) && sp.openings.length) {
        const alongX = sx >= sz, L = alongX ? sx : sz, H = sy, D = alongX ? sz : sx;
        const ops = [...sp.openings].sort((a, b) => a.x - b.x);
        const pushPart = (c, len, y0, h) => {
          if (len <= 0.02 || h <= 0.02) return;
          const cx = alongX ? px + c : px, cz = alongX ? pz : pz - c, cy = py - H / 2 + y0 + h / 2;
          const wx = alongX ? len : D, wz = alongX ? D : len;
          boxes.push({ min: [cx - wx / 2, cy - h / 2, cz - wz / 2], max: [cx + wx / 2, cy + h / 2, cz + wz / 2], holeRects, holeUntil });
        };
        let left = -L / 2;
        for (const o of ops) {
          const a = o.x - o.w / 2, b = o.x + o.w / 2;
          pushPart((left + a) / 2, a - left, 0, H);
          pushPart(o.x, o.w, 0, o.y);
          pushPart(o.x, o.w, o.y + o.h, H - o.y - o.h);
          left = b;
        }
        pushPart((left + L / 2) / 2, L / 2 - left, 0, H);
      } else {
        boxes.push({ min: [px - sx / 2, py - sy / 2, pz - sz / 2], max: [px + sx / 2, py + sy / 2, pz + sz / 2], holeRects, holeUntil });
      }
    } else if (sp.type === "roller_shutter" && sp.pos && sp.size) {
      const [px, py, pz] = sp.pos, [sx, sy, sz] = sp.size;
      boxes.push({ min: [px - sx / 2, py - sy / 2, pz - sz / 2], max: [px + sx / 2, py + sy / 2, pz + sz / 2] });
    } else if (sp.type === "booking_desk" && sp.pos) {
      const [px, py, pz] = sp.pos, w = sp.width ?? 4.6, h = sp.height ?? 1.07, d = sp.depth ?? 0.96;
      boxes.push({ min: [px - w / 2, py, pz - d / 2], max: [px + w / 2, py + h, pz + d / 2] });
    } else if (sp.type === "holding_bench" && sp.pos) {
      const [px, py, pz] = sp.pos, w = sp.width ?? 2.2, h = sp.height ?? 0.48, d = sp.depth ?? 0.56;
      boxes.push({ min: [px - w / 2, py, pz - d / 2], max: [px + w / 2, py + h, pz + d / 2] });
    }
  }
  return boxes;
}

function pointInBox(box, x, y, z, t) {
  if (x < box.min[0] || x > box.max[0] || y < box.min[1] || y > box.max[1] || z < box.min[2] || z > box.max[2]) return false;
  if (box.holeRects && t >= box.holeUntil) {
    for (const h of box.holeRects) {
      if (t < h.t) continue;
      const u = h.alongX ? x : z;
      if (Math.abs(u - h.u) < h.hw && Math.abs(y - h.v) < h.hh) return false;
    }
  }
  return true;
}

/**
 * Step along p(s) = p0 + v0 * s + 0.5 * [0, g, 0] * s^2 until hitting the first wall, actor body or ground.
 * actorsAtT: [{ id, x, y, z, r, h }]
 */
export function castWaterRay(obs, actorsAtT, p0, v0, g, maxT, t, excludeActor = null, ground = 0) {
  const spd = Math.hypot(v0[0], v0[1], v0[2]) || 1;
  const ds = clamp(0.12 / spd, 0.004, 0.025);
  let prev = p0;
  for (let s = ds; s <= maxT + 1e-6; s += ds) {
    const st = Math.min(s, maxT);
    const x = p0[0] + v0[0] * st;
    const y = p0[1] + v0[1] * st + 0.5 * g * st * st;
    const z = p0[2] + v0[2] * st;
    if (y <= ground) {
      const frac = clamp((prev[1] - ground) / Math.max(1e-4, prev[1] - y), 0, 1);
      const px = prev[0] + (x - prev[0]) * frac, pz = prev[2] + (z - prev[2]) * frac;
      return { hit: true, kind: "ground", actor: null, pos: [px, ground, pz], normal: [0, 1, 0], flightT: st, dist: Math.hypot(px - p0[0], ground - p0[1], pz - p0[2]) };
    }
    for (const b of obs) {
      if (pointInBox(b, x, y, z, t)) {
        const dx0 = Math.abs(prev[0] - b.min[0]), dx1 = Math.abs(prev[0] - b.max[0]);
        const dz0 = Math.abs(prev[2] - b.min[2]), dz1 = Math.abs(prev[2] - b.max[2]);
        const dy0 = Math.abs(prev[1] - b.min[1]), dy1 = Math.abs(prev[1] - b.max[1]);
        const m = Math.min(dx0, dx1, dz0, dz1, dy0, dy1);
        const normal = m === dx0 ? [-1, 0, 0] : m === dx1 ? [1, 0, 0] : m === dz0 ? [0, 0, -1] : m === dz1 ? [0, 0, 1] : m === dy0 ? [0, -1, 0] : [0, 1, 0];
        return { hit: true, kind: "wall", actor: null, pos: [x, y, z], normal, flightT: st, dist: Math.hypot(x - p0[0], y - p0[1], z - p0[2]) };
      }
    }
    for (const a of actorsAtT) {
      if (a.id === excludeActor) continue;
      const sc = a.cfg?.height ?? 1;
      const ay = a.y ?? 0;
      const ar = a.r ?? 0.36 * sc;
      const ah = a.h ?? 1.7 * sc;
      if (y >= ay && y <= ay + ah && Math.hypot(x - a.x, z - a.z) <= ar) {
        const dx = p0[0] - a.x, dz = p0[2] - a.z, dl = Math.hypot(dx, dz) || 1;
        return { hit: true, kind: "actor", actor: a.id, pos: [x, y, z], normal: [dx / dl, 0.1, dz / dl], flightT: st, dist: Math.hypot(x - p0[0], y - p0[1], z - p0[2]) };
      }
    }
    prev = [x, y, z];
  }
  const endPos = [p0[0] + v0[0] * maxT, p0[1] + v0[1] * maxT + 0.5 * g * maxT * maxT, p0[2] + v0[2] * maxT];
  return { hit: false, kind: "none", actor: null, pos: endPos, normal: [0, 1, 0], flightT: maxT, dist: Math.hypot(endPos[0] - p0[0], endPos[1] - p0[1], endPos[2] - p0[2]) };
}

// ------------------------------------------------------------------ shelter / cover
export function isCovered(x, y, z, world, fireEvent = null, t = 0) {
  if (fireEvent && (fireEvent.covered === true || fireEvent.indoor === true)) return true;
  const rects = [...(world?.sky?.shelter || []), ...(world?.fx?.shelter || []), ...(world?.shelter || [])];
  for (const r of rects) {
    if (!Array.isArray(r) || r.length < 4) continue;
    const x0 = Math.min(r[0], r[2]), x1 = Math.max(r[0], r[2]), z0 = Math.min(r[1], r[3]), z1 = Math.max(r[1], r[3]);
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return true;
  }
  for (const sp of world?.prefabs || []) {
    if (!sp || !sp.pos || !sp.size) continue;
    if (sp.type === "ceiling_plane") {
      if (sp.pos[1] > y + 0.3 && Math.abs(x - sp.pos[0]) <= sp.size[0] / 2 && Math.abs(z - sp.pos[2]) <= sp.size[1] / 2) return true;
    } else if (sp.type === "wall_box") {
      const minY = sp.pos[1] - sp.size[1] / 2;
      if (minY > y + 0.3 && Math.abs(x - sp.pos[0]) <= sp.size[0] / 2 && Math.abs(z - sp.pos[2]) <= sp.size[2] / 2) return true;
    }
  }
  void t;
  return false;
}

// ------------------------------------------------------------------ sprinklers & rain
export function sprinklerHeads(e) {
  if (Array.isArray(e.heads) && e.heads.length) {
    return e.heads.map((h) => (h.length >= 3 ? [h[0], h[1], h[2]] : [h[0], e.y ?? 2.8, h[1]]));
  }
  if (Array.isArray(e.box) && e.box.length >= 4) {
    const x0 = Math.min(e.box[0], e.box[2]), x1 = Math.max(e.box[0], e.box[2]);
    const z0 = Math.min(e.box[1], e.box[3]), z1 = Math.max(e.box[1], e.box[3]);
    const sp = Math.max(1.2, e.spacing ?? 2.8), y = e.y ?? 2.8;
    const nx = Math.max(1, Math.round((x1 - x0) / sp)), nz = Math.max(1, Math.round((z1 - z0) / sp));
    const out = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        out.push([x0 + ((ix + 0.5) / nx) * (x1 - x0), y, z0 + ((iz + 0.5) / nz) * (z1 - z0)]);
      }
    }
    return out;
  }
  if (Array.isArray(e.at)) return [[e.at[0], e.at.length >= 3 ? e.at[1] : e.y ?? 2.8, e.at.at(-1)]];
  return [];
}

/** Thinning multiplier (0..1) applied to `room_smoke` when active ceiling sprinklers overlap it. */
export function sprinklerSmokeFactor(fx, box, x, z, t) {
  let k = 1;
  for (const e of fx || []) {
    if (!e || e.kind !== "sprinkler" || e.clearSmoke === false) continue;
    const t0 = e.t ?? 0, t1 = e.until ?? Infinity;
    if (t < t0 + 0.4) continue;
    const r = e.r ?? 2.8;
    let hits = false;
    if (Array.isArray(e.box)) {
      const sx0 = Math.min(e.box[0], e.box[2]), sx1 = Math.max(e.box[0], e.box[2]);
      const sz0 = Math.min(e.box[1], e.box[3]), sz1 = Math.max(e.box[1], e.box[3]);
      if (x >= sx0 - 1 && x <= sx1 + 1 && z >= sz0 - 1 && z <= sz1 + 1) hits = true;
    }
    if (!hits) {
      for (const h of sprinklerHeads(e)) {
        if (Math.hypot(x - h[0], z - h[2]) <= r + 0.8) { hits = true; break; }
      }
    }
    if (!hits && Array.isArray(box)) {
      const bx0 = Math.min(box[0], box[2]), bx1 = Math.max(box[0], box[2]);
      const bz0 = Math.min(box[1], box[3]), bz1 = Math.max(box[1], box[3]);
      for (const h of sprinklerHeads(e)) {
        if (h[0] >= bx0 - r && h[0] <= bx1 + r && h[2] >= bz0 - r && h[2] <= bz1 + r) { hits = true; break; }
      }
    }
    if (hits) {
      const dur = Math.max(0.5, e.clearDur ?? 5.0);
      const u = clamp((Math.min(t, t1 + 2) - (t0 + 0.4)) / dur, 0, 1);
      k = Math.min(k, 1 - smooth01(u) * 0.92);
    }
  }
  return k;
}

export function rainAt(world, x, y, z, t, fireEvent = null) {
  if (isCovered(x, y, z, world, fireEvent, t)) return 0;
  const rb = world?.fx?.rainBox;
  if (rb && t >= (rb.t0 ?? 0) && t <= (rb.until ?? Infinity)) {
    const x0 = Math.min(rb.x0, rb.x1), x1 = Math.max(rb.x0, rb.x1), z0 = Math.min(rb.z0, rb.z1), z1 = Math.max(rb.z0, rb.z1);
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return rb.intensity ?? 1;
  }
  if (world?.sky && !world.sky.indoor) {
    const st = skyTimeline(world.sky)(t);
    if ((st.rain ?? 0) >= 0.35) return st.rain;
  }
  return 0;
}

// ------------------------------------------------------------------ aim & jet solver (spray, hose, water_cannon)
function resolveTargetPoint(tgt, t, rootOf) {
  if (!tgt) return null;
  if (Array.isArray(tgt)) return tgt.length >= 3 ? [tgt[0], tgt[1], tgt[2]] : [tgt[0], 0.45, tgt[1]];
  if (typeof tgt === "object" && tgt.actor && rootOf) {
    const r = rootOf(tgt.actor, t);
    if (r) return [r.x + (tgt.dx ?? 0), (r.y ?? 0) + (tgt.dy ?? 0.95), r.z + (tgt.dz ?? 0)];
  }
  return null;
}

function ballisticVel(p0, tgt, speed, gAbs) {
  const dx = tgt[0] - p0[0], dy = tgt[1] - p0[1], dz = tgt[2] - p0[2];
  const dh = Math.hypot(dx, dz) || 1e-4, d3 = Math.hypot(dx, dy, dz) || 1e-4;
  const flightT = d3 / Math.max(2, speed);
  // compensate gravity drop so arc passes through tgt at flightT
  const vy = (dy + 0.5 * gAbs * flightT * flightT) / Math.max(0.05, flightT);
  const vh = dh / Math.max(0.05, flightT);
  return [(dx / dh) * vh, vy, (dz / dh) * vh];
}

export function resolveJetAt(e, t, rootOf, vehicles, figures = null) {
  const kind = e.kind;
  let p0 = null, forwardYaw = 0, low = false;
  if (kind === "water_cannon") {
    const spec = e.vehicle ? (vehicles || []).find((v) => v.id === e.vehicle) : null;
    if (spec) {
      const vp = vehiclePoint(spec, "nozzle", t);
      const vf = vehicleFrame(spec, t);
      const tur = jointAt(spec, "turret", t, vf.at);
      forwardYaw = (vf.at?.yaw ?? 0) + tur * DEG;
      if (vp) p0 = [vp.x, vp.y, vp.z];
      else {
        const B = vehicleBox(spec);
        p0 = [vf.pos.x + Math.sin(forwardYaw) * B.halfL * 0.5, vf.pos.y + B.H + 0.25, vf.pos.z + Math.cos(forwardYaw) * B.halfL * 0.5];
      }
    } else if (Array.isArray(e.from)) {
      p0 = e.from.length >= 3 ? [...e.from] : [e.from[0], 2.4, e.from[1]];
    }
  } else if (e.by) {
    const r = rootOf ? rootOf(e.by, t) : null;
    if (r) {
      forwardYaw = r.yaw;
      const tgtP = resolveTargetPoint(e.target || e.to, t, rootOf);
      low = !!(e.low || (tgtP && tgtP[1] < 0.45 && kind === "spray"));
      const high = !!(e.high || (tgtP && tgtP[1] > 1.7));
      const fwd = kind === "spray" ? 0.50 : 0.48;
      const ht = kind === "spray" ? (high ? 1.46 : low ? 0.88 : 1.14) : 1.10;
      p0 = [r.x + Math.sin(r.yaw) * fwd, (r.y || 0) + ht, r.z + Math.cos(r.yaw) * fwd];
    }
  } else if (Array.isArray(e.from)) {
    p0 = e.from.length >= 3 ? [...e.from] : [e.from[0], 1.2, e.from[1]];
  }
  if (!p0) return null;

  const isSpray = kind === "spray";
  const speed = e.speed ?? (kind === "water_cannon" ? 21 : kind === "hose" ? 15 : 10);
  const gAbs = isSpray ? 0.8 : G;
  let tgt = null;
  if (Array.isArray(e.target) && Array.isArray(e.target[0])) {
    // keyframed target [[t, [x, y?, z]], ...]
    const ks = e.target;
    if (t <= ks[0][0]) tgt = resolveTargetPoint(ks[0][1], t, rootOf);
    else if (t >= ks.at(-1)[0]) tgt = resolveTargetPoint(ks.at(-1)[1], t, rootOf);
    else {
      let i = 0;
      while (i + 1 < ks.length && ks[i + 1][0] < t) i++;
      const a = resolveTargetPoint(ks[i][1], t, rootOf), b = resolveTargetPoint(ks[i + 1][1], t, rootOf);
      const u = clamp((t - ks[i][0]) / Math.max(1e-4, ks[i + 1][0] - ks[i][0]), 0, 1);
      tgt = a && b ? [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] : a || b;
    }
  } else {
    tgt = resolveTargetPoint(e.target || e.to, t, rootOf);
  }
  if (e.sweep && !tgt) {
    const r = e.range ?? (kind === "water_cannon" ? 18 : 10);
    const pitch = (e.pitch ?? 6) * DEG;
    tgt = [p0[0] + Math.sin(forwardYaw) * r, Math.max(0.2, p0[1] + Math.sin(pitch) * r - 1.5), p0[2] + Math.cos(forwardYaw) * r];
  }
  if (!tgt) {
    const r = e.range ?? (isSpray ? 4.2 : 14);
    const pitch = (e.pitch ?? (isSpray ? -4 : 4)) * DEG;
    tgt = [p0[0] + Math.sin(forwardYaw) * r, Math.max(0.15, p0[1] + Math.sin(pitch) * r), p0[2] + Math.cos(forwardYaw) * r];
  }
  const v0 = ballisticVel(p0, tgt, speed, gAbs);
  const vLen = Math.hypot(v0[0], v0[1], v0[2]) || 1;
  const maxRange = e.range ?? (isSpray ? 4.4 : kind === "water_cannon" ? 26 : 18);
  const maxT = maxRange / vLen;
  return { p0, v0, dir: [v0[0] / vLen, v0[1] / vLen, v0[2] / vLen], speed: vLen, g: -gAbs, maxT, tgt };
}

// ------------------------------------------------------------------ collect all water sources & query suppression
function actorsSnapshotAt(tracks, castMap, t) {
  const list = [];
  if (!tracks) return list;
  // tracks can be a Map or a helper { ids, at(id, t) }
  if (typeof tracks.entries === "function") {
    // Wait: tracks values are compiled tracks; rootAt needs to be passed by caller via actorsAt(t)
    return list;
  }
  return list;
}

export function collectWaterSources({ fx, world, sceneSpec, actorsAt, vehicles, duration }) {
  const obs = buildObstacles(world, sceneSpec);
  const jets = [];
  const sprinklers = [];
  const douses = [];
  const dur = duration ?? sceneSpec?.duration ?? 60;

  for (const e of fx || []) {
    if (!e) continue;
    if (e.kind === "spray" || e.kind === "hose" || e.kind === "water_cannon") {
      const t0 = e.t ?? 0, t1 = Math.min(e.until ?? t0 + (e.kind === "spray" ? 3 : 6), dur);
      const isCo2 = e.agent === "co2" || e.sprayKind === "co2" || e.kind === "co2";
      const coneAngle = e.cone ?? (isCo2 ? 0.22 : 0.28);
      const samples = [];
      const sprayHits = [];
      const dt = 0.2;
      for (let b = t0; b <= t1 + 1e-4; b += dt) {
        const tb = Math.min(b, t1);
        const acts = actorsAt ? actorsAt(tb) : [];
        const jet = resolveJetAt(e, tb, (id, tt) => acts.find((a) => a.id === id) || null, vehicles);
        if (!jet) continue;
        const hit = castWaterRay(obs, acts, jet.p0, jet.v0, jet.g, jet.maxT, tb, e.by || null, e.ground ?? 0);
        samples.push({ t: tb, ...jet, hit });
        if (e.kind === "spray" && e.blind !== false && !(e.empty != null && tb >= e.empty)) {
          const maxConeDist = hit.kind === "wall" || hit.kind === "ground" ? hit.dist + 0.15 : hit.kind === "actor" ? hit.dist + 0.45 : hit.dist;
          for (const a of acts) {
            if (a.id === e.by) continue;
            const sc = a.cfg?.height ?? 1;
            const ay = a.y ?? 0;
            const ah = a.h ?? 1.7 * sc;
            if (ah < 0.75 * sc && !e.low && jet.dir[1] >= -0.25) continue;
            let caught = hit.kind === "actor" && hit.actor === a.id;
            if (!caught) {
              const faceY = ay + Math.min(ah * 0.85, 1.45 * sc);
              const chestY = ay + Math.min(ah * 0.65, 1.1 * sc);
              for (const ty of [faceY, chestY]) {
                const vx = a.x - jet.p0[0], vy = ty - jet.p0[1], vz = a.z - jet.p0[2];
                const along = vx * jet.dir[0] + vy * jet.dir[1] + vz * jet.dir[2];
                if (along < 0.15 || along > maxConeDist) continue;
                const perp = Math.hypot(vx - jet.dir[0] * along, vy - jet.dir[1] * along, vz - jet.dir[2] * along);
                const coneR = 0.22 + along * coneAngle;
                if (perp > coneR) continue;
                if (obs.length) {
                  const d3 = Math.hypot(vx, vy, vz) || 1;
                  const los = castWaterRay(obs, [], jet.p0, [(vx / d3) * 20, (vy / d3) * 20, (vz / d3) * 20], 0, d3 / 20, tb, null, -9);
                  if (los.kind === "wall") continue;
                }
                caught = true;
                break;
              }
            }
            if (caught) sprayHits.push({ actor: a.id, t: tb, from: [jet.p0[0], jet.p0[2]] });
          }
        }
      }
      jets.push({ e, t0, t1, samples, sprayHits, coneAngle, isCo2 });
    } else if (e.kind === "sprinkler") {
      sprinklers.push({ e, t0: e.t ?? 0, t1: Math.min(e.until ?? dur, dur), heads: sprinklerHeads(e), r: e.r ?? 2.8, floor: e.floor ?? 0 });
    } else if (e.kind === "douse") {
      let at = resolveTargetPoint(e.target || e.at, e.t ?? 0, (id, tt) => (actorsAt ? actorsAt(tt).find((a) => a.id === id) || null : null));
      if (!at && e.fire) {
        const fe = (fx || []).find((x) => x && x.id === e.fire);
        if (fe && Array.isArray(fe.at)) at = [fe.at[0], fe.at.length >= 3 ? fe.at[1] : 0, fe.at.at(-1)];
        else if (fe && fe.poly) { const c = polyCentre(sheetPoly(fe)); at = [c[0], 0, c[1]]; }
      }
      if (!at && e.by && actorsAt) {
        const r = actorsAt(e.t ?? 0).find((a) => a.id === e.by);
        if (r) at = [r.x + Math.sin(r.yaw) * 0.85, r.y || 0, r.z + Math.cos(r.yaw) * 0.85];
      }
      if (at) {
        const w = e.with || "water";
        const delay = w === "stomp" ? 0.9 : w === "dirt" ? 0.35 : w === "blanket" ? 0.25 : 0.25;
        douses.push({ e, t: e.t ?? 0, tOut: (e.t ?? 0) + delay, at, r: e.r ?? 1.45, with: w });
      }
    }
  }

  /** Earliest water/douse interaction extinguishing a fire at (x, y, z) during [t0, t1]. */
  function hitFireAt(x, y, z, t0, t1, fireEvent = null) {
    if (fireEvent?.waterproof === true || fireEvent?.douse === false) return null;
    let best = null;
    const consider = (tHit, delay, dieDur, kind, withWhat, steam) => {
      if (tHit > t1) return;
      const tOut = tHit + delay;
      if (!best || tOut < best.tOut) best = { tHit, tOut, dieDur, kind, with: withWhat, steam };
    };

    // 1. Jets (spray / hose / water_cannon)
    for (const J of jets) {
      if (J.t1 < t0 || J.t0 > t1) continue;
      for (const s of J.samples) {
        if (s.t < t0 - 0.3 || s.t > t1) continue;
        if (J.e.kind === "spray") {
          const vx = x - s.p0[0], vy = y + 0.3 - s.p0[1], vz = z - s.p0[2];
          const along = vx * s.dir[0] + vy * s.dir[1] + vz * s.dir[2];
          if (along < 0 || along > s.hit.dist + 0.55) continue;
          const perp = Math.hypot(vx - s.dir[0] * along, vy - s.dir[1] * along, vz - s.dir[2] * along);
          const coneR = 0.14 + along * J.coneAngle + 0.35;
          if (perp <= coneR) consider(Math.max(t0, s.t), 0.25, 0.7, "spray", J.e.agent || J.e.sprayKind || "powder", true);
        } else {
          // hose / water_cannon: check splash disc AND trajectory arc passing through fire body
          const splashR = J.e.kind === "water_cannon" ? 1.65 : 1.2;
          const fireH = Math.max(1.2, (fireEvent?.h ?? 1.2) + 0.5);
          let hitArc = Math.hypot(x - s.hit.pos[0], z - s.hit.pos[2]) <= splashR && Math.abs(y - s.hit.pos[1]) <= 1.8;
          let arcT = s.hit.flightT;
          if (!hitArc) {
            for (let si = 1; si <= 6; si++) {
              const tau = (si / 6) * s.hit.flightT;
              const px = s.p0[0] + s.v0[0] * tau;
              const py = s.p0[1] + s.v0[1] * tau + 0.5 * s.g * tau * tau;
              const pz = s.p0[2] + s.v0[2] * tau;
              if (Math.hypot(x - px, z - pz) <= splashR && py >= y - 0.3 && py <= y + fireH) {
                hitArc = true;
                arcT = tau;
                break;
              }
            }
          }
          if (hitArc) consider(Math.max(t0, s.t + arcT), 0.22, 0.6, J.e.kind, "water", true);
        }
      }
    }

    // 2. Sprinklers
    for (const S of sprinklers) {
      if (S.t1 < t0 || S.t0 > t1) continue;
      if (fireEvent?.covered === true || fireEvent?.indoor === false) continue;
      let under = false;
      for (const h of S.heads) {
        if (y < h[1] && Math.hypot(x - h[0], z - h[2]) <= S.r) {
          // check if an interior ceiling slab above (x, y, z) sits below h[1]
          under = true;
          break;
        }
      }
      if (!under && Array.isArray(S.e.box)) {
        const bx0 = Math.min(S.e.box[0], S.e.box[2]), bx1 = Math.max(S.e.box[0], S.e.box[2]);
        const bz0 = Math.min(S.e.box[1], S.e.box[3]), bz1 = Math.max(S.e.box[1], S.e.box[3]);
        if (x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1 && y < (S.e.y ?? 2.8)) under = true;
      }
      if (under) consider(Math.max(t0, S.t0), 1.35, 1.2, "sprinkler", "water", true);
    }

    // 3. Rain (world.fx.rainBox or world.sky rain)
    if (fireEvent?.rainDouse !== false) {
      for (let tt = t0; tt <= t1; tt += 0.5) {
        const rk = rainAt(world, x, y, z, tt, fireEvent);
        if (rk >= 0.35) {
          const already = tt <= t0 + 0.1;
          consider(tt, already ? 1.8 : 2.1, 1.4, "rain", "water", true);
          break;
        }
      }
    }

    // 4. Douse
    for (const D of douses) {
      if (D.t > t1) continue;
      if (Math.hypot(x - D.at[0], z - D.at[2]) <= D.r && Math.abs(y - D.at[1]) <= 1.5) {
        consider(Math.max(t0, D.t), D.tOut - D.t, 0.6, "douse", D.with, D.with === "water");
      }
    }

    return best;
  }

  /** Water-cannon (or high-pressure hose with `knock: true`) knockdowns when jet strikes an actor directly. */
  function waterKnockEvents() {
    const out = [];
    for (const J of jets) {
      const knock = J.e.kind === "water_cannon" ? J.e.knock !== false : J.e.knock === true;
      if (!knock) continue;
      const hitOnce = new Set();
      for (const s of J.samples) {
        if (s.hit.kind === "actor" && s.hit.actor && !hitOnce.has(s.hit.actor)) {
          hitOnce.add(s.hit.actor);
          out.push({ t: s.t + s.hit.flightT, actor: s.hit.actor, from: [s.p0[0], s.p0[2]], cause: "push", zone: "torso", kill: false, strength: 1.2, throwK: J.e.kind === "water_cannon" ? 1.15 : 0.85 });
        }
      }
    }
    return out;
  }

  /** Extinguisher spray (`spray`) blinding windows when powder / CO2 cone strikes an actor's face/upper body. */
  function sprayBlindEvents() {
    const byActor = new Map();
    for (const J of jets) {
      if (J.e.kind !== "spray" || J.e.blind === false || !J.sprayHits?.length) continue;
      const agent = J.isCo2 ? "co2" : "powder";
      const hold = J.e.blindDur ?? (J.isCo2 ? 2.2 : 3.2);
      const stumble = !!J.e.stumble;
      for (const h of J.sprayHits) {
        (byActor.get(h.actor) || byActor.set(h.actor, []).get(h.actor)).push({ ...h, agent, hold, stumble });
      }
    }
    const out = [];
    for (const [actor, hits] of byActor) {
      hits.sort((a, b) => a.t - b.t);
      let cur = null;
      for (const h of hits) {
        if (!cur || h.t - cur.lastT > 0.55) {
          if (cur) out.push({ actor, t: cur.t, lastT: cur.lastT, until: Math.min(dur, cur.lastT + cur.hold), from: cur.from, agent: cur.agent, stumble: cur.stumble });
          cur = { t: h.t, lastT: h.t, from: h.from, agent: h.agent, hold: h.hold, stumble: h.stumble };
        } else {
          cur.lastT = h.t;
          cur.hold = Math.max(cur.hold, h.hold);
          if (h.stumble) cur.stumble = true;
        }
      }
      if (cur) out.push({ actor, t: cur.t, lastT: cur.lastT, until: Math.min(dur, cur.lastT + cur.hold), from: cur.from, agent: cur.agent, stumble: cur.stumble });
    }
    return out.sort((a, b) => a.t - b.t);
  }

  return { obs, jets, sprinklers, douses, hitFireAt, waterKnockEvents, sprayBlindEvents };
}

/**
 * Gate FIRE_UNDER_WATER (docs/h3-fx-roadmap.md §10.5):
 * Flags fires still scheduled to burn inside a sprinkler / rain area without cover (e.g. `douse: false`
 * without `waterproof: true`, or a fire ignited inside already-active rain/sprinklers without cover).
 */
export function checkFireUnderWater({ fx, world, sceneSpec, actorsAt, vehicles }) {
  const errors = [], warnings = [];
  const dur = Number(sceneSpec?.duration) || 60;
  const W = collectWaterSources({ fx, world, sceneSpec, actorsAt, vehicles, duration: dur });

  const fires = (fx || []).filter((e) => e && (e.kind === "fire" || e.kind === "fuel_sheet" || e.kind === "car_fire"));
  for (let i = 0; i < fires.length; i++) {
    const e = fires[i];
    if (e.waterproof === true || e.covered === true || e.indoor === true) continue;
    let cx, cy = 0, cz, tStart = e.t ?? 0, tEnd = e.until ?? dur;
    if (e.kind === "fire" && Array.isArray(e.at)) {
      cx = e.at[0]; cy = e.at.length >= 3 ? e.at[1] : 0; cz = e.at.at(-1);
    } else if (e.kind === "fuel_sheet") {
      if (e.ignite === false) continue;
      if (Array.isArray(e.poly) && e.poly.length) {
        cx = e.poly.reduce((s, p) => s + p[0], 0) / e.poly.length;
        cz = e.poly.reduce((s, p) => s + p[1], 0) / e.poly.length;
      } else if (Array.isArray(e.at)) {
        cx = e.at[0]; cz = e.at.at(-1);
      } else continue;
      tStart = e.ignite?.t ?? (e.t ?? 0) + (e.spread ?? 1.2);
      tEnd = Math.min(dur, tStart + (e.dur ?? 10));
    } else if (e.kind === "car_fire") {
      const v = (sceneSpec?.vehicles || []).find((x) => x.id === e.vehicle);
      if (!v) continue;
      const p = vehicleAt(v, tStart + (e.fire ?? 2.5));
      cx = p.x; cy = 0.5; cz = p.z;
      tStart = tStart + (e.fire ?? 2.5);
    } else continue;

    if (isCovered(cx, cy, cz, world, e, tStart)) continue;

    // Check overlap with sprinkler or rain
    let waterKind = null, waterT0 = Infinity;
    for (const S of W.sprinklers) {
      if (S.t1 < tStart || S.t0 > tEnd) continue;
      const inHeads = S.heads.some((h) => cy < h[1] && Math.hypot(cx - h[0], cz - h[2]) <= S.r);
      const inBox = Array.isArray(S.e.box) && cx >= Math.min(S.e.box[0], S.e.box[2]) && cx <= Math.max(S.e.box[0], S.e.box[2]) && cz >= Math.min(S.e.box[1], S.e.box[3]) && cz <= Math.max(S.e.box[1], S.e.box[3]);
      if (inHeads || inBox) {
        if (S.t0 < waterT0) { waterT0 = S.t0; waterKind = "sprinkler"; }
      }
    }
    if (!waterKind && e.rainDouse !== false) {
      for (let tt = tStart; tt <= tEnd; tt += 0.5) {
        if (rainAt(world, cx, cy, cz, tt, e) >= 0.35) { waterT0 = tt; waterKind = "rain"; break; }
      }
    }
    if (!waterKind) continue;

    // Forced to keep burning under water (`douse: false` or `rainDouse: false` without `waterproof: true`) -> error
    if (e.douse === false || (waterKind === "rain" && e.rainDouse === false)) {
      errors.push(`[FIRE_UNDER_WATER] ${e.kind} at [${cx.toFixed(1)}, ${cz.toFixed(1)}] is forced to burn inside ${waterKind} without cover or waterproof: true`);
    } else if (tStart >= waterT0 + 0.5 && tEnd - tStart > 3.5) {
      warnings.push(`[FIRE_UNDER_WATER] ${e.kind} ignites at ${tStart.toFixed(1)}s inside active ${waterKind} without cover (engine will douse it, or mark covered/waterproof)`);
    }
  }
  return { errors, warnings };
}
