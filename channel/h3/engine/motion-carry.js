// H3 motion core — one body carried by another (wave 4, 2026-12-10): `motion.ride`.
// A rider's ROOT and its whole body follow a joint of its carrier: over the shoulder, in the arms, on the back, by the
// collar or the ankles along the ground, held up for a throw over a rail or a slam into a wall.
//
//   actors.<rider>.motion.ride: [{
//     t0, t1,              the window (the attachment fades in from t0 over `fade`, out before t1 over `fadeOut`)
//     on,                  the carrier's actor id
//     joint: "chest",      the carrier's joint it hangs on: pelvis | chest | neck | head | shoulderL | shoulderR |
//                          handL | handR | hands (the middle of both hands)
//     point: "pelvis",     the rider's own point that is put there: pelvis | chest | neck | head | knees | feet |
//                          kneeL | kneeR | footL | footR
//     offset: [x, y, z],   metres, in the carrier joint's frame (x = its left, y = up, z = its front)
//     frame: "joint",      "joint" = the rider turns with that joint (shoulder / chest carries) · "root" = only with the
//                          carrier's facing (drags, a body held by the hands: the hand's own twist is not passed on);
//                          "hands" defaults to "root"
//     yaw: 0,              the rider's facing against the carrier's (rad; Math.PI = it faces the carrier)
//     rot: [x, y, z],      an extra turn of the whole rider (Euler XYZ, in that frame) — rarely needed, the rider's own
//                          clip keys its lie (`pelvisRot`) in the carrier's frame
//     at: [dx, dz],        where the rider's ROOT is meanwhile, in the carrier's root frame (x = its left, z = its front):
//                          the blob shadow, others' distance checks — and the spot its own track goes on from after t1
//     ground: false,       true = after the attachment the rider is turned about the attach point (pitch) until its
//                          lowest part rests on the floor — a dragged body: the collar in the hands, the heels on the ground
//     fade: 0.4, fadeOut: 0.3 }]
//
// Wave 6 — riding a VEHICLE (scene.vehicles, motion-vehicle.js): the same entry with `vehicle` instead of `on`:
//   { t0, t1, vehicle: "car", seat: "seat_driver",   a seat anchor of the model (seat_driver, seat_front, seat_rear_l …)
//     point: "pelvis", offset: [x, y, z],            the rider's point put at the seat + offset (MODEL metres, its frame:
//                                                    x = the vehicle's left, z = its nose; default SEAT_OFFSET: the pelvis
//                                                    a little up and back against the backrest)
//     yaw: 0, rot, at: [dx, dz],                     as above; `at` defaults to the seat's own spot
//     sway: 1,                                       how much the upper body goes with the drive: leans out of a turn,
//                                                    lurches forward on the brake / back on the throttle (0 = none)
//     fade, fadeOut }
// The rider follows the vehicle's whole frame (yaw, roll, pitch) every frame; its hands go on the wheel with `reach`
// targets `{ vehicle, point: "wheel_l" | "wheel_r" | <anchor> }` (motion-track.js reachTarget).
//
// Rules (no recursion, still a pure function of t): the rider reads the carrier's FINAL body at t; the carrier never reads
// the rider — its arms round the rider are keyed in its own clip, never a reach onto the rider (a guard skips such a
// circle and says so once). The pair does not keep apart and is not ground for each other; a rider keeps apart from
// nobody and nobody from it (a third body that read it would read the carrier through it, which may read that third
// body: a circle). The rider's hands may hold on to the carrier (`hold` contacts by the rider on the carrier are fine).
//
// Hand-off: the rider's own track after t1 is moved rigidly (turned + shifted) so that it goes on from where the ride
// left it — its root at t1 is the ride's `at` spot. A stage writes the rider's later segments (lie there, a fall over the
// rail, a slump at the wall) as if it stood at that spot. Before t0 the rider is where its own track puts it.
//
// Wiring (motion-track.js): compileSceneTracks filters `others` / `around` through `rideFilter`, calls `settleRides`
// once after the passes (rewrites the rider's root tables, re-plants its feet); evalTrackNow calls `rideAttach` right
// after the pre-IK pose, so every corrector after it (ground, reaches, limbs over the ground, look) works on the carried
// body.
import * as THREE from "../vendor/three.module.js";
import { clamp, lerp, smooth01 } from "./motion.js";
import { fkPose } from "./motion-ik.js";
import { vehicleAt, vehicleFrame, vehicleLocalPoint, vehicleScale, jointChainQuat, seatJointNode, IS_WATERCRAFT, IS_AIRCRAFT, IS_RAIL } from "./motion-vehicle.js";
import { vehicleGeo } from "./vehicle-geo.js";

/** Where a rider's pelvis sits against a seat anchor (model metres): up off the anchor, back against the backrest. */
export const SEAT_OFFSET = [0, 0.03, -0.13];

const V3 = THREE.Vector3;
const Q4 = THREE.Quaternion;
const HZ = 120; // (the table rate of motion-track.js)
const Y_AXIS = new V3(0, 1, 0);
const ry = (a) => new Q4().setFromAxisAngle(Y_AXIS, a);
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// carrier joints: [position key, orientation key] of worldJoints / fkPose
const JOINTS = {
  pelvis: ["pelvisP", "pelvisQ"], chest: ["chestP", "chestQ"], neck: ["neckP", "neckQ"], head: ["headP", "headQ"],
  shoulderL: ["shLP", "chestQ"], shoulderR: ["shRP", "chestQ"], handL: ["haLP", "haLQ"], handR: ["haRP", "haRQ"], hands: [null, "chestQ"],
};
// rider points (figure space of fkPose)
const POINT = (F, name) => {
  switch (name) {
    // (wave 6b: standing ON a vehicle's floor — the feet's ground goes to the spot: the soles, an ankle height under the
    //  ankles, as the foot plant puts them on the ground)
    case "root": return new V3(0, -0.034, 0);
    case "chest": return F.chestP.clone();
    case "neck": return F.neckP.clone();
    case "head": return F.headP.clone();
    case "knees": return F.knLP.clone().lerp(F.knRP, 0.5);
    case "feet": return F.anLP.clone().lerp(F.anRP, 0.5);
    case "kneeL": return F.knLP.clone();
    case "kneeR": return F.knRP.clone();
    case "footL": return F.anLP.clone();
    case "footR": return F.anRP.clone();
    case "handL": return F.haLP.clone();
    case "handR": return F.haRP.clone();
    case "hands": {
      const mid = F.haLP.clone().lerp(F.haRP, 0.5);
      // Hanging by hands overhead: if pre-IK clip hands sit below the head, anchor overhead above the crown
      return mid.y >= F.headP.y + 0.12 ? mid : F.headP.clone().add(new V3(0, 0.24, 0.04));
    }
    default: return F.pelvisP.clone();
  }
};

const IS_UPRIGHT_PLATFORM = (seat) => /^(fork_stand|fork_l|fork_r|(bucket|basket)_(stand|floor)|ladder_top(_stand)?)$/.test(seat || "");
const IS_HANG_POINT = (seat) => /^hook(_hang|_drop)?$/.test(seat || "");

function norm(r) {
  const t1 = r.t1 ?? 9999;
  const seat = r.seat || "seat_driver";
  const isPlat = r.vehicle && IS_UPRIGHT_PLATFORM(seat);
  const isHang = r.vehicle && IS_HANG_POINT(seat);
  const point = r.point ?? (isPlat ? "root" : isHang ? "hands" : "pelvis");
  const worldUp = r.worldUp ?? (isPlat || isHang ? true : false);
  const noFloor = r.noFloor ?? (isHang && point !== "root" ? true : false);
  return {
    ...r, t1, joint: r.joint ?? "chest", point, worldUp, noFloor,
    offset: r.offset ?? (r.vehicle && point !== "root" && !isPlat && !isHang ? SEAT_OFFSET : [0, 0, 0]),
    frame: r.frame ?? (r.joint === "hands" ? "root" : "joint"), yaw: r.yaw ?? 0, at: r.at ?? [0, 0],
    fade: r.fade ?? (r.vehicle && r.t0 === 0 ? 0 : 0.4), fadeOut: r.t1 == null ? 0 : (r.fadeOut ?? 0.3), mid: (r.t0 + t1) / 2,
  };
}
const weightAt = (e, t) => {
  if (t < e.t0 || t > e.t1) return 0;
  let k = e.fade > 0 ? smooth01((t - e.t0) / e.fade) : 1;
  if (e.fadeOut > 0) k *= 1 - smooth01((t - (e.t1 - e.fadeOut)) / e.fadeOut);
  return k;
};

/** The ride pairs of a scene -> filters for each track's `others` (keep-apart) and `around` (piles). */
export function rideFilter(sceneSpec) {
  const riders = new Set();
  const pair = new Map();
  const link = (a, b) => (pair.get(a) || pair.set(a, new Set()).get(a)).add(b);
  const byVehicle = new Map();
  for (const [id, a] of Object.entries(sceneSpec.actors || {})) {
    const m = a.motion || {};
    // (wave 6c-2: the riders of one vehicle — its seats, or boarded — do not step round each other: a pillion's leg going
    //  over the seat behind the rider)
    for (const b of m.board || []) if (b.vehicle) (byVehicle.get(b.vehicle) || byVehicle.set(b.vehicle, new Set()).get(b.vehicle)).add(id);
    for (const r of m.ride || []) {
      riders.add(id);
      if (r.vehicle) (byVehicle.get(r.vehicle) || byVehicle.set(r.vehicle, new Set()).get(r.vehicle)).add(id);
      if (!r.on) continue; // (wave 6: a vehicle seat — nobody to pair with)
      link(id, r.on);
      link(r.on, id);
    }
  }
  for (const set of byVehicle.values()) for (const a of set) for (const b of set) if (a !== b) link(a, b);
  if (!riders.size && !pair.size) return { others: (id, l) => l, around: (id, l) => l };
  return {
    others: (id, l) => (l == null ? l : riders.has(id) ? null : l.filter((o) => !riders.has(o))),
    around: (id, l) => (l == null ? l : l.filter((o) => !(pair.get(id) && pair.get(id).has(o)))),
  };
}

const tbl = (arr, t) => {
  const f = clamp(t * HZ, 0, arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return lerp(arr[i], arr[i + 1], f - i);
};
const ownRoot = (R, t) => ({ x: tbl(R.rx, t), z: tbl(R.rz, t), yaw: tbl(R.ryaw, t) });
/** The rider's own root, moved by the hand-offs of the first k rides. */
function baseAt(R, k, t) {
  const r = ownRoot(R, t);
  for (let i = 0; i < k; i++) {
    const d = R.deltas[i];
    const c = Math.cos(d.dyaw), s = Math.sin(d.dyaw);
    const dx = r.x - d.px, dz = r.z - d.pz;
    r.x = d.tx + dx * c + dz * s;
    r.z = d.tz - dx * s + dz * c;
    r.yaw += d.dyaw;
  }
  return r;
}
/** Where the rider's root is while it rides entry e at t (the carrier's root + `at`). */
function rideRoot(carrier, e, t) {
  const f = clamp(t * HZ, 0, carrier.rx.length - 1);
  const i = Math.min(carrier.rx.length - 2, Math.floor(f));
  const cx = lerp(carrier.rx[i], carrier.rx[i + 1], f - i), cz = lerp(carrier.rz[i], carrier.rz[i + 1], f - i), cy = lerp(carrier.ryaw[i], carrier.ryaw[i + 1], f - i);
  const c = Math.cos(cy), s = Math.sin(cy);
  if (e.vspec && e.dynamicSeat && !e.path && !e._atSet) {
    const sp = vehicleLocalPoint(e.vspec, e.seat || "seat_driver", t) || new V3();
    const sc = e.sc ?? vehicleScale(e.vspec);
    const ax = (sp.x + e.offset[0]) * sc, az = (sp.z + e.offset[2]) * sc;
    let seatYaw = 0;
    if (e.seatNode) {
      const fwd = new V3(0, 0, 1).applyQuaternion(jointChainQuat(e.vspec, e.seatNode, t));
      seatYaw = Math.atan2(fwd.x, fwd.z);
    }
    return { x: cx + ax * c + az * s, z: cz - ax * s + az * c, yaw: cy + seatYaw + e.yaw };
  }
  if (e.path && e.seatXZ) {
    const P = pathAt(e, t), y = e.yaw + P.yaw;
    const ax = e.seatXZ[0] + P.pos[0] * e.sc + (P.lead || 0) * Math.sin(y), az = e.seatXZ[1] + P.pos[2] * e.sc + (P.lead || 0) * Math.cos(y);
    return { x: cx + ax * c + az * s, z: cz - ax * s + az * c, yaw: cy + y };
  }
  return { x: cx + e.at[0] * c + e.at[1] * s, z: cz - e.at[0] * s + e.at[1] * c, yaw: cy + e.yaw };
}
// wave 6b: a vehicle ride's `path: [{ t, pos: [x, y, z] (model metres, added to the seat), yaw (added), lead }]` — getting
// in / out (motion-board.js): the pelvis goes from the seat's edge (facing out) onto the seat (facing forward); `lead` =
// how far ahead of the pelvis the root (the feet) is in that pose, so the root tables stand where the feet stand
function pathAt(e, t) {
  const P = e.path;
  if (t <= P[0].t) return P[0];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1];
    if (t > b.t) continue;
    const k = smooth01((t - a.t) / Math.max(1e-6, b.t - a.t));
    const out = { pos: [0, 1, 2].map((j) => lerp(a.pos[j], b.pos[j], k)), yaw: lerp(a.yaw, b.yaw, k), lead: lerp(a.lead || 0, b.lead || 0, k) };
    if (a.rot || b.rot) out.rot = [0, 1, 2].map((j) => lerp(a.rot?.[j] ?? 0, b.rot?.[j] ?? 0, k));
    return out;
  }
  return P.at(-1);
}
const blendRoot = (a, b, w) => ({ x: lerp(a.x, b.x, w), z: lerp(a.z, b.z, w), yaw: a.yaw + wrapPi(b.yaw - a.yaw) * w });
// how many hand-offs have happened by t (each at the middle of its window, where the ride holds fully)
const doneBy = (R, t) => R.list.reduce((n, e) => n + (t > e.mid ? 1 : 0), 0);

/**
 * After the scene has settled: rewrite every rider's root tables (its own root -> the carrier's + `at` while it rides,
 * moved rigidly after each hand-off) and re-plant its feet (`relock(track)`). Mutates the tracks.
 */
export function settleRides(tracks, relock, downSpans = null, vehicles = null) {
  for (const [id, tr] of tracks) {
    const spec = (tr.spec && tr.spec.ride) || [];
    const vOf = (r) => (r.vehicle && vehicles ? vehicles.get(r.vehicle) : null);
    const list = spec.filter(Boolean).map(norm).filter((r) => r.t1 > r.t0 && (vOf(r) || (r.on && r.on !== id && tracks.has(r.on)))).sort((a, b) => (a.layer ?? 0) - (b.layer ?? 0) || a.t0 - b.t0);
    // (`layer`: drawn over the lower layers whatever its start — wave 6b-2: a seat ride over the floor ride of a climb)
    if (!list.length) continue;
    const R = { list, rx: tr.rx.slice(), rz: tr.rz.slice(), ryaw: tr.ryaw.slice(), deltas: [] };
    list.forEach((e, k) => {
      e.vspec = vOf(e);
      if (e.vspec) {
        // a vehicle "carrier": its root tables (the frame under its middle), the rider's `at` = its seat's own spot
        const C = { rx: [], rz: [], ryaw: [] };
        for (let j = 0; j < tr.N; j++) {
          const p = vehicleAt(e.vspec, j / HZ);
          C.rx.push(p.x);
          C.rz.push(p.z);
          C.ryaw.push(j ? C.ryaw[j - 1] + wrapPi(p.yaw - C.ryaw[j - 1]) : p.yaw);
        }
        e.carrier = C;
        e.sc = vehicleScale(e.vspec);
        e.seatNode = seatJointNode(e.vspec, e.seat || "seat_driver");
        e.dynamicSeat = !!e.seatNode;
        if (!e._atSet && !(e.at && (e.at[0] || e.at[1]))) {
          const sp = vehicleLocalPoint(e.vspec, e.seat || "seat_driver", e.t0);
          if (sp) e.at = [(sp.x + e.offset[0]) * e.sc, (sp.z + e.offset[2]) * e.sc];
        }
        if (e.path && e.path.length) {
          const sp = vehicleLocalPoint(e.vspec, e.seat || "seat_driver", e.t0) || new V3();
          e.seatXZ = [(sp.x + e.offset[0]) * e.sc, (sp.z + e.offset[2]) * e.sc];
        }
        // (getting in / out — motion-board.js: the actor's own root path already stands where the ride lets go; no hand-off
        //  shift, several rides of one board / alight may overlap)
        if (e.board) { R.deltas.push({ px: 0, pz: 0, tx: 0, tz: 0, dyaw: 0 }); return; }
        const b = baseAt(R, k, e.t1), r = rideRoot(e.carrier, e, e.t1);
        R.deltas.push({ px: b.x, pz: b.z, tx: r.x, tz: r.z, dyaw: wrapPi(r.yaw - b.yaw) });
        return;
      }
      e.carrier = tracks.get(e.on);
      const b = baseAt(R, k, e.t1), r = rideRoot(e.carrier, e, e.t1);
      R.deltas.push({ px: b.x, pz: b.z, tx: r.x, tz: r.z, dyaw: wrapPi(r.yaw - b.yaw) });
    });
    for (let j = 0; j < tr.N; j++) {
      const t = j / HZ;
      let r = baseAt(R, doneBy(R, t), t);
      for (const e of list) {
        const w = weightAt(e, t);
        if (w > 0) r = blendRoot(r, rideRoot(e.carrier, e, t), w);
      }
      tr.rx[j] = r.x;
      tr.rz[j] = r.z;
      tr.ryaw[j] = j === 0 ? r.yaw : tr.ryaw[j - 1] + wrapPi(r.yaw - tr.ryaw[j - 1]);
    }
    tr.rides = R;
    delete tr._down;
    delete tr._memo;
    if (relock) relock(tr);
    // a carried / dragged body is nobody's ground while it rides (a stretcher patient lies, but in the air): the spans
    // in which it lies are cut at the ride windows
    if (downSpans) {
      for (const I of downSpans(tr)) {
        for (const e of list) {
          if (I.b < e.t0 || I.a > e.t1) continue;
          if (I.a >= e.t0 && I.b <= e.t1) I.inert = false;
          else if (I.a >= e.t0) I.a = e.t1;
          else if (I.b <= e.t1) I.b = e.t0;
          else I.inert = false;
        }
        I.rest = clamp(I.rest, I.a, I.b);
        // (a span cut down to the part outside every ride is ground again — unless its own reaches / bites keep it busy)
        if (!list.some((e) => I.a < e.t1 && I.b > e.t0)) I.inert = tr.inertOk && ![...tr.reach.filter((r) => !(r.target && r.target.actor === tr.id)), ...tr.bite, ...tr.struts].some((w) => w.t0 < I.b && (w.t1 ?? Infinity) > I.a);
      }
    }
  }
}

const toWorld = (root, D, p) => {
  const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
  return new V3(root.x + (p.x * c + p.z * s) * D.scale, p.y * D.scale + (root.y || 0), root.z + (-p.x * s + p.z * c) * D.scale);
};
// (the rig's own frame turns by root yaw as ry(yaw): a figure-space vector v is v.applyQuaternion(ry(yaw)) in the world —
// the same as toWorld's sums)
const BODY = [["anLP", "ankleH"], ["anRP", "ankleH"], ["knLP", "limbR"], ["knRP", "limbR"], ["pelvisP", "pelvisR"], ["chestP", "chestR"], ["headP", "headR"], ["haLP", "handR"], ["haRP", "handR"]];
const busy = new Set();
let warned = false;

/**
 * Put a riding body where its carrier holds it (mutates P.pos.pelvisPos / P.q.pelvisRot; `root` = the rider's root as
 * the rewritten tables give it). Returns the ride weight at t (0 = not riding).
 */
export function rideAttach(track, t, root, P) {
  const R = track.rides;
  if (!R || !track.actorJoints) return 0;
  const act = R.list.filter((e) => t >= e.t0 && t <= e.t1);
  if (!act.length) return 0;
  const key = track.id + "@" + t;
  if (busy.has(key)) {
    if (!warned) console.warn(`[H3 motion] ride: ${track.id} is read back by its carrier (a reach onto the rider?) — the carrier must never read the rider`);
    warned = true;
    return 0;
  }
  busy.add(key);
  try {
    const D = track.dims;
    const F = fkPose(P, D);
    // where its own clips would put it (at the root it would have without this ride)
    const away = { ...baseAt(R, doneBy(R, t), t), y: root.y || 0 };
    let pos = toWorld(away, D, F.pelvisP);
    let quat = ry(away.yaw).multiply(P.q.pelvisRot);
    let wSum = 0;
    for (const e of act) {
      const w = weightAt(e, t);
      if (w <= 0) continue;
      if (e.vspec) {
        // (wave 6: a seat of a vehicle — its whole frame at t, the seat anchor + offset in model metres)
        const VF = vehicleFrame(e.vspec, t);
        const seat = vehicleLocalPoint(e.vspec, e.seat || "seat_driver", t, VF.at) || new V3();
        const Pp = e.path && e.path.length ? pathAt(e, t) : null;
        const Qjoint = e.seatNode ? jointChainQuat(e.vspec, e.seatNode, t, VF.at) : null;
        let target, Qf;
        if (e.worldUp) {
          // Gravity-vertical frame anchored to the vehicle point (e.g. hanging rope ladder, aerial platform, crane hook)
          const anchorW = seat.clone().multiplyScalar(VF.scale).applyQuaternion(VF.quat).add(VF.pos);
          let yawW = VF.at.yaw;
          if (Qjoint) {
            const fwd = new V3(0, 0, 1).applyQuaternion(VF.quat.clone().multiply(Qjoint));
            yawW = Math.atan2(fwd.x, fwd.z);
          }
          const Qyaw = ry(yawW);
          const off = new V3(...e.offset);
          if (Pp) off.add(new V3(...Pp.pos));
          target = anchorW.add(off.multiplyScalar(VF.scale).applyQuaternion(Qyaw));
          Qf = Qyaw.clone().multiply(ry(e.yaw + (Pp ? Pp.yaw : 0)));
        } else {
          if (Pp) seat.add(new V3(...Pp.pos));
          target = seat.clone().add(new V3(...e.offset)).multiplyScalar(VF.scale).applyQuaternion(VF.quat).add(VF.pos);
          Qf = VF.quat.clone();
          if (Qjoint) Qf.multiply(Qjoint);
          Qf.multiply(ry(e.yaw + (Pp ? Pp.yaw : 0)));
        }
        const rot = Pp?.rot || e.rot;
        if (rot) Qf.multiply(new Q4().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "XYZ")));
        const v = POINT(F, e.point).sub(F.pelvisP).applyQuaternion(Qf).multiplyScalar(D.scale);
        pos.lerp(target.clone().sub(v), w);
        quat.slerp(Qf.clone().multiply(P.q.pelvisRot), w);
        wSum = Math.max(wSum, w);
        if (IS_WATERCRAFT(e.vspec) && !e.noFloor && w > 0.25) {
          const hg = vehicleGeo(e.vspec);
          const fl = (hg?.hull?.floorY ?? 0) * VF.scale;
          const relFloor = (VF.pos.y + fl - (root.y || 0)) / D.scale;
          P._rideFloor = P._rideFloor == null ? relFloor : lerp(P._rideFloor, relFloor, w);
        } else if (IS_AIRCRAFT(e.vspec) && !e.worldUp && !e.noFloor && w > 0.01) {
          const hg = vehicleGeo(e.vspec);
          const cabFl = seat.clone();
          cabFl.y = (hg?.heli?.yFloor ?? 0.58) - 0.08;
          cabFl.z += 0.42;
          const flW = cabFl.multiplyScalar(VF.scale).applyQuaternion(VF.quat).add(VF.pos).y;
          const relFloor = e.groundY != null
            ? (e.groundY - (root.y || 0)) / D.scale
            : (flW - (root.y || 0)) / D.scale;
          const wk = smooth01((w - 0.15) / 0.75);
          if (wk > 0) P._rideFloor = P._rideFloor == null ? relFloor * wk : lerp(P._rideFloor, relFloor, wk);
        } else if (IS_RAIL(e.vspec) && !e.noFloor && w > 0.25) {
          const hg = vehicleGeo(e.vspec);
          const fl = (hg?.rail?.floorY ?? 1.06) * VF.scale;
          const relFloor = e.groundY != null
            ? (e.groundY - (root.y || 0)) / D.scale
            : (VF.pos.y + fl - (root.y || 0)) / D.scale;
          P._rideFloor = P._rideFloor == null ? relFloor : lerp(P._rideFloor, relFloor, w);
        } else if (!e.noFloor && w > 0.05 && (e.point === "root" || e.groundY != null)) {
          const flY = e.groundY != null ? e.groundY : target.y;
          const relFloor = (flY - (root.y || 0)) / D.scale;
          const wk = smooth01((w - 0.05) / 0.45);
          if (wk > 0) P._rideFloor = P._rideFloor == null ? relFloor : lerp(P._rideFloor, relFloor, wk);
        }
        // the upper body goes with the drive, a beat late: out of a turn, forward on the brake
        const k = (e.sway ?? 1) * w;
        if (k > 0) {
          const late = vehicleAt(e.vspec, Math.max(0, t - 0.12)), early = vehicleAt(e.vspec, Math.max(0, t - 0.32));
          const lat = late.speed * late.speed * late.kappa;
          const acc = (late.vel - early.vel) / 0.2; // (along the nose: backing away fast throws them forward too)
          const sway = clamp(lat * 0.045, -0.13, 0.13) * k, lurch = clamp(-acc * 0.035, -0.12, 0.12) * k;
          if (Math.abs(sway) + Math.abs(lurch) > 1e-4) P.q.lowSpineRot.premultiply(new Q4().setFromEuler(new THREE.Euler(lurch * 0.6, 0, sway * 0.6, "XYZ")));
          if (Math.abs(sway) + Math.abs(lurch) > 1e-4) P.q.upChestRot.premultiply(new Q4().setFromEuler(new THREE.Euler(lurch * 0.4, 0, sway * 0.4, "XYZ")));
        }
        continue;
      }
      const J = track.actorJoints(e.on, t, "final");
      if (!J) continue;
      const [pk, qk] = JOINTS[e.joint] || JOINTS.chest;
      const Pj = pk ? J[pk].clone() : J.haLP.clone().lerp(J.haRP, 0.5);
      const Qoff = e.frame === "root" ? ry(J._yaw) : ry(J._yaw).multiply(J._F[qk]);
      let Qf = Qoff.clone().multiply(ry(e.yaw));
      if (e.rot) Qf.multiply(new Q4().setFromEuler(new THREE.Euler(e.rot[0], e.rot[1], e.rot[2], "XYZ")));
      const target = Pj.add(new V3(...e.offset).applyQuaternion(Qoff));
      const v = POINT(F, e.point).sub(F.pelvisP).applyQuaternion(Qf).multiplyScalar(D.scale);
      let pW = target.clone().sub(v);
      if (e.ground) {
        // turn the body about the attach point (about the horizontal line across it) until its lowest part rests on the floor
        const pts = BODY.map(([k, r]) => [F[k].clone().sub(F.pelvisP).applyQuaternion(Qf).multiplyScalar(D.scale).add(pW).sub(target), D[r] * D.scale]);
        const far = pW.clone().sub(target);
        far.y = 0;
        if (far.lengthSq() > 1e-8) {
          far.normalize();
          const axis = new V3().crossVectors(Y_AXIS, far).normalize();
          const floor = (root.y || 0) + 0.004;
          const low = (a) => {
            const q = new Q4().setFromAxisAngle(axis, a);
            let m = Infinity;
            for (const [p, r] of pts) m = Math.min(m, target.y + p.clone().applyQuaternion(q).y - r);
            return m;
          };
          let lo = -1.2, hi = 1.2;
          if (low(lo) < floor) lo = hi = 0; // (even turned up as far as it goes it is under: leave it to the ground corrector)
          else if (low(hi) > floor) lo = hi;
          else for (let it = 0; it < 22; it++) {
            const m = (lo + hi) / 2;
            if (low(m) > floor) lo = m;
            else hi = m;
          }
          const q = new Q4().setFromAxisAngle(axis, (lo + hi) / 2);
          pW = target.clone().add(pW.clone().sub(target).applyQuaternion(q));
          Qf = q.multiply(Qf);
        }
      }
      const qW = Qf.clone().multiply(P.q.pelvisRot);
      pos.lerp(pW, w);
      quat.slerp(qW, w);
      wSum = Math.max(wSum, w);
    }
    if (wSum <= 0) return 0;
    // (what rides does not rest on the ground: the ground corrector must not lay it down — a drag puts it there itself)
    P.n.groundK *= 1 - wSum;
    // back into the frame of the root the rider has now
    const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
    const dx = (pos.x - root.x) / D.scale, dz = (pos.z - root.z) / D.scale;
    P.pos.pelvisPos.set(dx * c - dz * s, (pos.y - (root.y || 0)) / D.scale - D.s0, dx * s + dz * c);
    P.q.pelvisRot.copy(ry(-root.yaw).multiply(quat));
    return wSum;
  } finally {
    busy.delete(key);
  }
}
