// The compiler's last pass on a stage with vehicles (owner 2026-12-11: "các vật thể/người/zombie 3d không thể tự do đi
// xuyên qua nhau"): the VEHICLE_THROUGH gate (vehicle-check.mjs) runs on the stage in memory and what it finds is mended
// in the stage itself, at most two rounds, the rest listed as gaps:
//   a wall a moving vehicle drives through        → a gateway cut in it where the vehicle crosses (wall_box openings);
//                                                   a wall lower than the vehicle → taken out
//   a set prop in a vehicle's lane                → moved aside, off the lane (kit items, furniture, crates…)
//   someone standing inside a vehicle at the start → stood beside it (the nearer side)
//   one of the dead in a moving vehicle's way     → a real hit: knocked flying (crush: run over, pressed flat), the engine
//                                                   times it to the moment the vehicle reaches the body (`fall` contact)
//   a living person in a moving vehicle's way     → steps / runs aside in time (a run off its line ~1 s before)
// Pure data edits on scene / world; nothing else is touched. Opt out: `scene.vehicleClear: false`.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../../lib/common.mjs";
import { checkVehicleStage } from "../vehicle-check.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const KIT_URL = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";
const r3 = (x) => Math.round(x * 1000) / 1000;
const HEAVY = /^(truck|bus|military|work_machine|emergency)$/;

export async function clearVehicleStage({ scene, cast, world, log = null }) {
  // (already killed before t — a head blow / head shot on one of the dead, or `kill` — a body the car moves stays down)
  const deadBy = (id, t) => (scene.contacts || []).some((c) => c.actor === id && c.t != null && c.t < t
    && (c.kill === true || (c.zone === "head" && (c.kind === "fall" || c.cause === "shot"))));
  const out = { fixes: [], gaps: [], before: 0, after: 0 };
  if (!scene.vehicles?.length || scene.vehicleClear === false) return out;
  const MV = await import(pathToFileURL(path.join(ENGINE, "motion-vehicle.js")).href);
  const { prepareVehicles } = await import(pathToFileURL(path.join(ENGINE, "vehicle-geo.js")).href);
  const castOf = (id) => (Array.isArray(cast.actors) ? cast.actors.find((a) => a.id === id) : cast.actors?.[id]) || {};
  const mended = new Set();
  for (let round = 0; round < 3; round++) {
    const r = await checkVehicleStage({ scene, cast, world });
    const hits = r.hits.filter((h) => !h.over && h.depth >= 0.08);
    if (round === 0) out.before = hits.length;
    out.after = hits.length;
    if (!hits.length || round === 2) {
      for (const h of hits) out.gaps.push({ kind: "move", what: `VEHICLE_THROUGH ${h.veh} × ${h.kind} ${h.thing} ${h.t0.toFixed(1)}–${h.t1.toFixed(1)} s (${(h.depth * 100).toFixed(0)} cm, ${h.part}) — not mended by the compiler: hand fix` });
      break;
    }
    const vs = structuredClone(scene.vehicles);
    await prepareVehicles({ vehicles: vs }, KIT_URL);
    MV.attachVehicleShoves(vs, scene.duration);
    const V = new Map(vs.map((v) => [v.id, v]));
    let changed = false;
    for (const h of hits) {
      const key = `${h.veh}|${h.kind}|${h.thing}|${h.t0.toFixed(1)}`;
      if (mended.has(key)) continue;
      const v = V.get(h.veh), box = MV.vehicleBox(v), p = MV.vehicleAt(v, h.at);
      const fwd = [Math.sin(p.yaw), Math.cos(p.yaw)], side = [Math.cos(p.yaw), -Math.sin(p.yaw)];
      let ok = false;
      if (h.kind === "wall_box" && h.pid) ok = openWall(world, h, v, box, MV);
      else if (h.src === "prefab" && h.pid) ok = moveProp(world, h, p, box, fwd, side, r.allThings || []);
      else if (h.kind === "actor") {
        const a = scene.actors?.[h.thing];
        const m = a?.motion;
        if (!m) continue;
        const pushed = MV.vehicleShoves(v).some((sv) => sv.kind === "target" && h.t0 >= sv.t0 - 0.1 && h.t0 <= sv.t0 + (sv.rollDur ?? 1.2) + 0.8);
        const moving = (h.speed0 || 0) > 0.8 || pushed;
        if (!moving && h.t0 < 0.25 && m.start?.pos) {
          // stood inside a parked / waiting vehicle at the start: beside it, on the nearer side
          const pv = MV.vehicleAt(v, 0), [lx, lz] = toLocal(m.start.pos[0] - pv.x, m.start.pos[1] - pv.z, pv.yaw);
          const sx = box.halfW + 0.55, fz = box.halfL + 0.55, bz = box.back + 0.55;
          const opts = [[Math.sign(lx || 1) * sx, clamp(lz, -box.back + 0.4, box.halfL - 0.4)], [-Math.sign(lx || 1) * sx, clamp(lz, -box.back + 0.4, box.halfL - 0.4)], [lx, fz], [lx, -bz]];
          const best = opts.sort((A, B) => Math.hypot(A[0] - lx, A[1] - lz) - Math.hypot(B[0] - lx, B[1] - lz))[0];
          const [wx, wz] = rotW(best[0], best[1], pv.yaw);
          m.start.pos = [r3(pv.x + wx), r3(pv.z + wz)];
          out.fixes.push(`${h.thing} stood inside ${h.veh} at the start → beside it`);
          ok = true;
        } else if (moving && h.zombie && !(scene.contacts || []).some((c) => c.actor === h.thing && (c.from?.vehicle === h.veh || c.hitBy === h.veh))) {
          // the dead in the road: a real hit (crush: run over and pressed flat), timed by the engine
          const heavy = v.crush === true || HEAVY.test(v.model?.id || "");
          if (pushed && deadBy(h.thing, h.t0) && !MV.TWO_WHEEL(v)) {
            // a body already killed (falling / down) that the shoved car slides onto: pinned under it and pressed flat
            // (owner 2026-12-10: crushed by a vehicle = flattened) — never a corpse that gets up, never one through the car
            (scene.contacts ||= []).push({ kind: "fall", t: r3(Math.max(0, h.t0 - 0.05)), actor: h.thing, from: { vehicle: h.veh }, crush: true, kill: true, zone: "torso" });
          } else if (pushed) {
            // a car shoved into it: knocked down by the car's flank, away from its middle (the engine's push, timed here)
            // (thrown the way the car slides: the push comes from behind its motion, never back under it)
            const a = MV.vehicleAt(v, h.t0 - 0.05), b = MV.vehicleAt(v, h.t0 + 0.05), mv = Math.hypot(b.x - a.x, b.z - a.z) || 1;
            // thrown off to the side the body stands on (a sliding car would land on a body thrown ahead of it)
            const ux = (b.x - a.x) / mv, uz = (b.z - a.z) / mv, rx = h.root ? h.root[0] - b.x : 0, rz = h.root ? h.root[1] - b.z : 0;
            const sd = rx * uz - rz * ux >= 0 ? 1 : -1, lx = uz * sd, lz = -ux * sd;   // unit side, car → body
            // the throw direction whose landing (≈ 2 m) stays clear of the sliding, spinning car for the next 2.5 s:
            // the side throw first, then the other headings round it (a car that swings its tail must not land on it)
            const box = MV.vehicleBox(v), clearAt = (px, pz) => {
              for (let tt = h.t0; tt <= h.t0 + 2.5; tt += 0.1) {
                const q = MV.vehicleAt(v, tt), dx = px - q.x, dz = pz - q.z, cs = Math.cos(q.yaw), sn = Math.sin(q.yaw);
                const ac = dx * cs - dz * sn, al = dx * sn + dz * cs;
                if (Math.abs(ac) < box.halfW + 0.75 && al < box.halfL + 0.75 && al > -box.back - 0.75) return false;
              }
              return true;
            };
            const base = Math.atan2(lx * 0.85 + ux * 0.5, lz * 0.85 + uz * 0.5);
            let dir = [Math.sin(base), Math.cos(base)];
            if (h.root) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) {
              const ang = base + k * 0.39, d = [Math.sin(ang), Math.cos(ang)];
              if (clearAt(h.root[0] + d[0] * 2.1, h.root[1] + d[1] * 2.1)) { dir = d; break; }
            }
            const fx = h.root ? h.root[0] - dir[0] * 2.5 : b.x, fz = h.root ? h.root[1] - dir[1] * 2.5 : b.z;
            (scene.contacts ||= []).push({ kind: "fall", t: r3(Math.max(0, h.t0 - 0.08)), actor: h.thing, from: [r3(fx), r3(fz)], cause: "vehicle", speed: 6, zone: "torso", hitBy: h.veh });
          } else (scene.contacts ||= []).push({ kind: "fall", actor: h.thing, from: { vehicle: h.veh }, zone: "torso", after: r3(Math.max(0, h.t0 - 1.2)), ...(heavy && !MV.TWO_WHEEL(v) ? { crush: true } : {}) });
          out.fixes.push(`${h.thing} in ${h.veh}'s way at ${h.t0.toFixed(1)} s → hit by it${heavy || (pushed && deadBy(h.thing, h.t0)) ? " (run over)" : " (knocked flying)"}`);
          ok = true;
        } else if (moving && !h.zombie && h.root && !(m.ride || []).length) {
          // the living step aside in time: off the vehicle's line, ~1 s before it gets there
          const tGo = Math.max(0, h.t0 - 1.1), tArr = Math.max(tGo + 0.5, h.t0 - 0.15);
          const pv = MV.vehicleAt(v, h.t0), [lx] = toLocal(h.root[0] - pv.x, h.root[1] - pv.z, pv.yaw);
          const need = box.halfW + 0.9, s = Math.sign(lx || 1);
          const [wx, wz] = rotW(s * need - lx, 0, pv.yaw);
          const to = [r3(h.root[0] + wx), r3(h.root[1] + wz)];
          const segs = (m.segs ||= []);
          const cur = segs.filter((sg) => sg.t0 <= tGo).sort((a, b) => a.t0 - b.t0).pop();
          const after = segs.filter((sg) => sg.t0 > tGo);
          m.segs = [...segs.filter((sg) => sg.t0 <= tGo), { t0: r3(tGo), clip: "run", to, arrive: r3(tArr), fade: 0.2, dodge: h.veh }, { t0: r3(tArr), clip: "idle_alert", yaw: r3(pv.yaw + Math.PI), fade: 0.3 }];
          // (an interrupted walk goes on once the vehicle is past)
          if (cur && Array.isArray(cur.to) && (cur.arrive ?? 0) > tGo) m.segs.push({ ...cur, t0: r3(h.t1 + 0.4), arrive: r3(h.t1 + 0.4 + Math.max(0.8, (cur.arrive - tGo))) });
          m.segs.push(...after.map((sg) => (sg.t0 < h.t1 + 0.4 ? { ...sg, t0: r3(h.t1 + 0.45) } : sg)));
          out.fixes.push(`${h.thing} in ${h.veh}'s way at ${h.t0.toFixed(1)} s → steps aside`);
          ok = true;
        }
      }
      if (ok) { mended.add(key); changed = true; }
    }
    if (!changed) {
      for (const h of hits) out.gaps.push({ kind: "move", what: `VEHICLE_THROUGH ${h.veh} × ${h.kind} ${h.thing} ${h.t0.toFixed(1)}–${h.t1.toFixed(1)} s (${(h.depth * 100).toFixed(0)} cm, ${h.part}) — not mended by the compiler: hand fix` });
      break;
    }
  }
  if (out.fixes.length) log?.(`  vehicle clear: ${out.fixes.length} fix(es): ${out.fixes.join("; ")}`);
  return out;
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rotW = (x, z, yaw) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
const toLocal = (dx, dz, yaw) => [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];

/** Cut a gateway in a wall where the vehicle crosses it (the span of its body along the wall, + 0.6 m each side). */
function openWall(world, h, v, box, MV) {
  const sp = (world.prefabs || []).find((q) => q.id === h.pid && q.type === "wall_box");
  if (!sp) return false;
  const alongX = sp.size[0] >= sp.size[2], L = alongX ? sp.size[0] : sp.size[2], H = sp.size[1];
  const along = (x, z) => (alongX ? x - sp.pos[0] : -(z - sp.pos[2]));
  // the body's footprint corners while it is at the wall
  let a = Infinity, b = -Infinity;
  for (let t = h.t0; t <= h.t1 + 1e-6; t += 1 / 30) {
    const p = MV.vehicleAt(v, t);
    for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [wx, wz] = rotW(i * box.halfW, k > 0 ? box.halfL : -box.back, p.yaw);
      const u = along(p.x + wx, p.z + wz);
      a = Math.min(a, u); b = Math.max(b, u);
    }
  }
  a = Math.max(-L / 2, a - 0.6); b = Math.min(L / 2, b + 0.6);
  if (!(b > a)) return false;
  if (H < box.H + 0.3 || b - a > L - 0.6) {
    // a low wall / one the vehicle spans: gone
    world.prefabs = world.prefabs.filter((q) => q !== sp);
    return true;
  }
  const o = { x: r3((a + b) / 2), y: 0, w: r3(b - a), h: r3(Math.min(H - 0.2, box.H + 0.7)) };
  sp.openings = [...(sp.openings || []).filter((q) => q.x + q.w / 2 < a || q.x - q.w / 2 > b), o].sort((p, q) => p.x - q.x);
  sp.collider ??= "solid";
  return true;
}

/** A set prop in the lane: moved straight aside, off the vehicle's line (or out of the set when it cannot). */
function moveProp(world, h, p, box, fwd, side, things) {
  const sp = (world.prefabs || []).find((q) => q.id === h.pid);
  if (!sp || !Array.isArray(sp.pos) || /^(floor|ceiling|wall|door|stairs|ramp|water|dressing)/.test(sp.type)) return false;
  const th = things.filter((b) => b.pid === h.pid);
  if (!th.length) return false;
  let worst = 0, sgn = 0;
  for (const b of th) {
    const lx = (b.cx - p.x) * side[0] + (b.cz - p.z) * side[1];
    const ext = Math.abs(b.hx * side[0]) + Math.abs(b.hz * side[1]);
    const need = box.halfW + 0.5 + ext - Math.abs(lx);
    if (need > worst) { worst = need; sgn = Math.sign(lx || 1); }
  }
  if (worst <= 0) return false;
  sp.pos = [r3(sp.pos[0] + side[0] * sgn * worst), sp.pos[1], r3(sp.pos[2] + side[1] * sgn * worst)];
  return true;
}
