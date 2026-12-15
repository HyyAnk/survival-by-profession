// H3 motion core, part 3: the motion track of one actor — compile (root table, gait phase, planted-foot
// intervals) and evaluate (crossfades, layers, additive, correctors). `evalTrack(track, t)` is a pure function of
// (track, t): the track is compiled once from JSON and never changes, so any frame can be drawn in any order.
import * as THREE from "../vendor/three.module.js";
import { checkReachPath, reachPoint } from "./reach-path.js";
import { actionLayers, gripWeight } from "./motion-actions.js";
import { bindDescent, descentMotion } from "./motion-descent.js";
import { sharedRestraint } from "./restraint-state.js";
import { planTurns, turnStep } from "./turn-steps.js";
import { actAttention, departureAt, departureFoot, planDepartures } from "./zombie-departure.js";
import { searchAt } from "./zombie-search.js";
import { checkScratchOptions, scratchContacts, scratchDoor } from "./zombie-scratch.js";
import { stageSoundApproaches } from "./zombie-approach.js";
import { contactAllowance, nearbySolids } from "./contact-shells.js";
import { clearHands } from "./contact-hands.js";
import { footRotation, soleHeight } from "./foot-contact.js";
import { actWithProp, propPerformance, stagePropArm } from "./prop-acting.js";
import { carriedFrame, easePropWrist } from "./prop-wrist.js";
import { blendPropLayer, layerHands, propMask } from "./prop-layers.js";
import { relaxWrists } from "./arm-joints.js";
import { checkSupport, fitSupports } from "./motion-support.js";
import { restDetails } from "./clips/rest-details.js";
import { contactFrame } from "./contact-frame.js";
import { presentAt } from "./actor-presence.js";
import {
  clamp, lerp, frac, smooth01, getClip, clipNames, sampleClip, clipContact, clipRoot, clipTag,
  blendQPose, addQPose, maskOf, cloneQPose, restQPose, MASKS, hash01,
} from "./motion.js";
import { vehicleAt, vehicleHalfLength, vehicleHalfReach, vehiclePoint, TWO_WHEEL, IS_WATERCRAFT, attachWatercraftEnv, attachVehicleShoves, attachVehicleHydraulics, attachVehicleFx, addVehicleBumps, resetVehicleBumps } from "./motion-vehicle.js";
import { shotPlan, gunOf } from "./ballistics.js";
import { prepareImpacts, zombieImpact } from "./zombie-impact.js";
import { crushList } from "./fx-collapse.js";
import { blastZones } from "./blast-types.js";
import { paceSpeed, withPaceClips } from "./pace.js";
import { expandFx, fireAreas, smokeAreas, THROW_CLIP } from "./fx-expand.js";
import { collectWaterSources } from "./fx-water.js";
import { machineFrame } from "./machine.js"; // (the press line that catches people: `caught` contacts)
import { hitStopView, eventsToReal, segTau, segTimeAt, blowWeight, hitStopFor, attackLayout, TEMPO, HITSTOP_DEFAULT } from "./hitstop.js"; // (system pass: hit-stop + blow tempo)
import { combatOf, levelPool, assertZombieMove, assertZombieTraversal } from "./combat-levels.js"; // (system pass: combat levels, ZOMBIE_MARTIAL, ZOMBIE_LADDER)
import { aimGait, WELD_HEAD } from "./clips/firefight.js"; // (wave 2: the gait for a travel angle while the body faces elsewhere)
import { fkPose, footPitchYaw, ankleFloorHeight, solveLeg, solveFoot, solveArm, bodyClearance } from "./motion-ik.js";
import { rideFilter, settleRides, rideAttach } from "./motion-carry.js"; // (wave 4: one body carried by another — `motion.ride`)
import { terrainSegs, terrainTrack, terrainRel, terrainPitch } from "./motion-terrain.js"; // (wave 5: stairs, ladders, ropes, walls, slopes, jumps, water, grips)
import { expandBoards, releaseBoardLimbs } from "./motion-board.js"; // (wave 6b: getting in / out of a vehicle — `motion.board` / `motion.alight`; wave 6d: release grips)

const V3 = THREE.Vector3;
const Q4 = THREE.Quaternion;
const X_AXIS = new V3(1, 0, 0);
const Y_AXIS = new V3(0, 1, 0);
const Z_AXIS = new V3(0, 0, 1);
const HZ = 120; // table rate (root, phase, contact scan)
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rx = (a) => new Q4().setFromAxisAngle(X_AXIS, a);
const ry = (a) => new Q4().setFromAxisAngle(Y_AXIS, a);

/** Hand frames on a weapon frame W (+z = barrel, +y = up): hand -y runs along the barrel, hand +z looks up. */
const HAND_ON_WPN = rx(-Math.PI / 2);
export const WEAPONS = {
  // the pistol sits in the right hand (rig): the weapon frame IS the right-hand frame; the left hand cups it
  pistol: { gripR: new V3(0, 0, 0), gripL: new V3(0.052, -0.03, -0.012), handL: HAND_ON_WPN.clone().multiply(ry(0.5)), eye: new V3(0, 0.44, 0.06), kick: 1, push: 0.6 },
  // a long gun: frame origin = its pistol grip; the left hand under the fore-end; the stock at the right shoulder
  longgun: { gripR: new V3(0, -0.045, -0.075), gripL: new V3(0, -0.05, 0.22), handL: HAND_ON_WPN.clone().multiply(ry(1.15)), eye: new V3(-0.13, 0.27, 0.03), kick: 0.45, push: 1.4,
    // (cheek weld: an aim's look tips the face down onto the stock, turns the right eye over it and cants the head onto it)
    weld: new Q4().setFromEuler(new THREE.Euler(...WELD_HEAD, "XYZ")) },
};

// ---------------------------------------------------------------------------
// Compile
// ---------------------------------------------------------------------------
function resolveClip(name) {
  const c = getClip(name);
  if (!c) throw new Error(`[H3 motion] unknown clip "${name}"`);
  return c;
}

function normaliseSegs(list, duration, firstFade = 0) {
  const segs = (list || []).map((s) => ({ ...s })).sort((a, b) => a.t0 - b.t0);
  segs.forEach((s, i) => {
    s.clip = s.clip ? resolveClip(s.clip) : null;
    s.t1 = segs[i + 1] ? segs[i + 1].t0 : Math.max(duration, s.t0) + 60;
    s.fade = i === 0 ? (s.fade ?? firstFade) : s.fade ?? 0.25;
    s.tPose = s.t0; // when its pose starts to fade in (a stop is blended in while the actor still slows down)
    s.rate = s.rate ?? 1;
    s.offset = s.offset ?? 0;
  });
  return segs;
}

/** Segments active at t, newest first: [{ seg, w (its own fade-in), e (effective share, sums to 1) }]. */
function activeAt(segs, t, fadeFirst = false) {
  let k = 0;
  while (k + 1 < segs.length && segs[k + 1].tPose <= t) k++;
  const out = [];
  let rem = 1;
  for (let j = k; j >= 0; j--) {
    const s = segs[j];
    const w = (j === 0 && !fadeFirst) || s.fade <= 0 || out.length >= 3 ? 1 : smooth01((t - s.tPose) / s.fade);
    out.push({ seg: s, w, e: rem * w });
    rem *= 1 - w;
    if (rem < 1e-4) break;
  }
  return out;
}

/**
 * Compile the motion of one actor.
 *
 * spec (scene.json → actors.<id>.motion):
 *   start: { pos: [x, z], yaw }
 *   segs:  [{ t0, clip, fade, to: [x, z], yaw, face: [x, z], rate, offset, phase, treadmill, rootScale }]   the full-body track
 *   upper: [{ t0, clip | null, fade }]        upper-body layer track (null = hand the upper body back)
 *   layers: [{ mask, segs: [...] }]           further partial layers
 *   add:   [{ t0, t1, clip, fade, fadeOut, weight }]     additive clips
 *   hits:  [{ t, dir: [x, z] | from: [x, z], strength, side }]   impact reactions (world direction of the push)
 *   aim:   [{ t0, t1, target, fade }]         weapon + chest follow a world target ([x, y, z] | { actor, y })
 *   look:  [{ t0, t1, target, weight, fade }] head look-at
 *   reach: [{ t0, t1, limb: "handL" | "handR" | "footL" | "footR", target: { actor, point, offset } | [x, y, z],
 *             fade, fadeOut, weight, surface, lean, hand }]   a hand / foot goes to a point of the world or of another
 *            actor's body (head chest pelvis shoulderL/R elbowL/R handL/R kneeL/R footL/R) and stays on it: grabs, pushes,
 *            a punch that lands, an arm round a shoulder. `surface` = how far from the joint's centre the skin is
 *            (default by point), `lean` = how much the torso leans in when the arm is too short (default 1),
 *            `hand` = hand shape while it holds, `freezeAt` = from then on the spot stays where it was (a shove),
 *            target `frame: "joint"` = the offset is in the held hand's own frame (a second hand on a handle).
 *            `push: { t, dist, dur }` = the spot moves away from the one who pushes (the arms extend into a shove).
 *            scene.json `contacts` writes these for strikes and holds (`release` = freezeAt).
 *   bite:  [{ t0, t1, target: { actor, point: "nearest" | "head" | "handL" | … }, fade, weight, crouch }]
 *            the dead go for a bite (owner rule: they lunge to BITE, the face always leads, never a bow): the torso
 *            leans along the line from the hips to the target, the hips shift toward it (and sink for a low target),
 *            the face turns onto it and the mouth snaps when it is close. "nearest" = the closest of the prey's head,
 *            hands, feet and belly. Hands that grab are reaches (scene `contacts` kind "bite" writes both).
 *   match on a segment: a one-shot may start up to that share into itself, at the sample closest to the pose it takes over from
 *   overlap: number (1 = default follow-through, 0 = off), lockFeet: false to switch the foot pinning off
 *   contactBalance: preserve head clearance and lift free feet through sharp standing turns
 *   carry: clip a long gun is held with while no upper clip plays (default "longgun_ready"; false = none)
 * opts: { dims, duration, shots: [t…] (this actor's shots), weapon: "pistol" | "longgun" | null, zombie, seed, actorPos(id, t) }
 */
export function compileTrack(spec, opts) {
  const tr = compileTrackCore(spec, opts);
  // `match` on a one-shot segment: start it part-way in, at the sample closest to the pose it takes over from
  const offsets = new Map();
  tr.segs.forEach((s, i) => {
    if (i === 0 || !s.match || s.offset > 0 || s.clip.cyclic) return;
    const from = foldPose(tr, Math.max(0, s.t0 - 1 / HZ));
    const maxU = Math.min(0.6, s.match === true ? 0.3 : s.match);
    let best = 0, bestD = Infinity, d0 = 0;
    for (let k = 0; k <= 24; k++) {
      const d = poseDistance(from, sampleClip(s.clip, (k / 24) * maxU));
      if (k === 0) d0 = d;
      if (d < bestD) {
        bestD = d;
        best = (k / 24) * maxU;
      }
    }
    if (bestD < d0 * 0.85) offsets.set(s.t0, best * s.clip.dur);
  });
  if (!offsets.size) return tr;
  return compileTrackCore({ ...spec, segs: spec.segs.map((s) => (offsets.has(s.t0) ? { ...s, offset: offsets.get(s.t0) } : s)) }, opts);
}

const MATCH_ROT = ["pelvisRot", "lowSpineRot", "upChestRot", "shL", "shR", "hipL", "hipR"];
const MATCH_NUM = ["elL", "elR", "kneeL", "kneeR"];
/** How different two poses are (radians, summed over the big joints; the pelvis height counts too). */
function poseDistance(A, B) {
  let d = Math.abs(A.pos.pelvisPos.y - B.pos.pelvisPos.y) * 4;
  for (const k of MATCH_ROT) d += 2 * Math.acos(Math.min(1, Math.abs(A.q[k].dot(B.q[k]))));
  for (const k of MATCH_NUM) d += Math.abs(A.n[k] - B.n[k]) * 0.5;
  return d;
}

function compileTrackCore(spec, opts) {
  const D = opts.dims;
  const duration = opts.duration;
  const ws = D.k * D.scale; // clip metres -> world metres
  const segs = normaliseSegs(withPaceClips(spec.segs), duration);
  for (const seg of segs) {
    seg.support ??= seg.clip?.support;
    if (seg.support) checkSupport(seg.support,seg.clip,D);
  }
  if (!segs.length) throw new Error("[H3 motion] a motion track needs at least one segment");
  assertZombieTraversal(!!opts.zombie, segs, opts.id || "zombie");
  terrainSegs(segs, ws, opts.world, spec.start); // (wave 5, motion-terrain.js: stairs stride, ladder/rope clock, world prefab binding)
  const layers = [];
  // a long gun is in both hands from the first frame: until the upper track says otherwise it is carried at low ready
  // (it steps aside while a full-body clip that holds the gun its own way plays — `upperOwn`: the cover clips)
  const ownsCarry = s => s.clip === "longgun_carry_onehand" || (s.clipMask && s.clip === "longgun_ready");
  const hasCarryLayer = spec.layers?.some(layer => layer.segs?.some(ownsCarry)) || spec.upper?.some(ownsCarry);
  if (opts.weapon === "longgun" && spec.carry !== false && !hasCarryLayer) {
    const carry = spec.carry || "longgun_ready", cs = [{ t0: 0, clip: carry, fade: 0 }];
    segs.forEach((s, i) => {
      if (!s.clip || !s.clip.upperOwn) return;
      cs.push({ t0: s.t0, clip: null, fade: s.fade });
      const nx = segs[i + 1];
      if (nx && !(nx.clip && nx.clip.upperOwn)) cs.push({ t0: nx.t0, clip: carry, fade: Math.max(0.2, nx.fade) });
    });
    layers.push({ mask: MASKS.upper, segs: normaliseSegs(cs, duration, 0) });
  }
  if (spec.upper) {
    // (a weapon stance the scene put there by itself — `stance: true`, compileSceneTracks — steps aside the same way
    //  for an `upperOwn` clip and comes back after it; a stance the stage wrote itself stays on top)
    const us = [...spec.upper];
    segs.forEach((s, i) => {
      if (!s.clip || !s.clip.upperOwn) return;
      const on = spec.upper.filter((u) => u.t0 <= s.t0).sort((a, b) => a.t0 - b.t0).pop();
      if (!on || !on.stance || !on.clip) return;
      us.push({ t0: s.t0, clip: null, fade: s.fade });
      const nx = segs[i + 1];
      if (nx && !(nx.clip && nx.clip.upperOwn) && !spec.upper.some((u) => u.t0 > s.t0 && u.t0 <= nx.t0)) us.push({ t0: nx.t0, clip: on.clip, fade: Math.max(0.2, nx.fade), stance: true });
    });
    layers.push({ mask: MASKS.upper, segs: normaliseSegs(us, duration, 0.2) });
  }
  for (const l of spec.layers || []) layers.push({ mask: maskOf(l.mask ?? "upper"), segs: normaliseSegs(l.segs, duration, 0.2) });
  if (!spec.rawProps && !opts.zombie) {
    for (const layer of layers) for (const seg of layer.segs) {
      seg.acting = propPerformance(seg, spec.propMood);
    }
  }
  const actions = actionLayers(spec.actions, duration);
  for (const a of actions) layers.push({ mask: a.mask, segs: normaliseSegs(a.segs, duration) });
  const adds = [...(spec.add || []), ...restDetails(segs,opts.seed??0,duration)]
    .map((a) => ({ fade: 0.15, fadeOut: 0.2, weight: 1, rate: 1, ...a, clip: resolveClip(a.clip) }));

  const track = {
    spec, dims: D, duration, ws, segs, layers, adds, actions, supports: segs.some(s => s.support),
    hits: opts.zombie ? prepareImpacts(spec.hits || [], segs) : spec.hits || [],
    aim: chainAim(spec.aim || []), look: spec.look || [], reach: (spec.reach || []).map(checkReachPath), bite: spec.bite || [],
    id: opts.id ?? null, actorJoints: opts.actorJoints || null,
    shots: (opts.shots || []).slice().sort((a, b) => a - b),
    weapon: opts.weapon ? WEAPONS[opts.weapon] : null, weaponName: opts.weapon || null,
    zombie: !!opts.zombie, seed: opts.seed ?? 0, actorPos: opts.actorPos || null,
    vehicleSpecs: opts.vehicles || null, // (wave 6: reach targets on a vehicle — `{ vehicle, point }`)
    overlap: spec.overlap ?? 1, lockFeet: spec.lockFeet !== false,
    // other bodies: `others` = ids this body keeps clear of (scene tracks; `apart: false` in the spec = never)
    apart: spec.apart !== false, others: opts.others || null,
    // every other body of the scene (those that lie down are ground to stand on), this body's place in the scene's
    // order, who of the others lies inert at t (see `inertSpan`); `inert: false` in the spec = never ground for others
    around: opts.around || null, rank: opts.rank ?? 0, downOf: opts.downOf || null, inertOk: spec.inert !== false,
    severs: opts.severs || [], // limbs a heavy round takes off: [{ t, part, at, from }] (ballistics.js; drawn by sever.js)
    // arms of others that hold this body off (see `hold` contacts): [{ t0, t1, fade, by, limb, point }]
    struts: spec.struts || [],
  };

  // --- raw root: every segment starts where the one before it ended
  let cur = { x: spec.start?.pos?.[0] ?? 0, z: spec.start?.pos?.[1] ?? 0, yaw: spec.start?.yaw ?? 0 };
  // height of the ground under the actor: `start.y`, a segment's `y` (it stands on something that high), and a
  // segment with `drop: { to }` — it comes down from where it stood as a stone falls (y0 - g t^2 / 2), to `to`
  let curY = spec.start?.y ?? 0;
  for (const s of segs) {
    if (s.y != null) curY = s.y;
    s.y0 = curY;
    if (s.drop) {
      // (`after`: the drop starts that long into the segment — a body that first goes over a rail)
      const to = s.drop.to ?? 0, g = s.drop.g ?? 9.81, after = s.drop.after ?? 0, vy0 = s.drop.vy0 ?? 0;
      s.fallY = (t) => { const dt = Math.max(0, t - s.t0 - after); return Math.max(to, s.y0 + vy0 * dt - 0.5 * g * dt ** 2); };
      curY = s.fallY(s.t1);
    } else if (s.ramp) {
      // `ramp: { to, over }` — down a slope (a flight of stairs) evenly over `over` seconds
      const to = s.ramp.to ?? 0, over = Math.max(0.05, s.ramp.over ?? 1);
      s.fallY = (t) => s.y0 + (to - s.y0) * clamp((t - s.t0) / over, 0, 1);
      curY = s.fallY(s.t1);
    }
  }
  for (const s of segs) {
    s.r0 = { ...cur };
    // wave 6b: `rootPlan: [{ u, pos: [x, z] (world), yaw (world), turn: ±1, ease }]` — a one-shot's root path given in the
    // world (getting in / out of a vehicle, motion-board.js): baked into this segment's own copy of the clip's root keys,
    // from wherever the segment starts (keys without `pos` stay where it is)
    if (s.rootPlan) {
      const y0 = s.rootPlan[0].yaw ?? cur.yaw, c0 = Math.cos(y0), s0 = Math.sin(y0);
      let last = 0;
      const keys = s.rootPlan.map((k) => {
        const dX = k.pos ? k.pos[0] - cur.x : 0, dZ = k.pos ? k.pos[1] - cur.z : 0;
        let dy = k.yaw == null ? last : wrapPi(k.yaw - y0);
        if (k.turn && Math.sign(dy) !== Math.sign(k.turn) && Math.abs(dy) > 1e-3) dy += Math.sign(k.turn) * 2 * Math.PI;
        last = dy;
        return { u: k.u, x: dX * c0 - dZ * s0, z: dX * s0 + dZ * c0, yaw: dy, ease: k.ease };
      });
      for (let i = 0; i < keys.length; i++) if (!s.rootPlan[i].pos) Object.assign(keys[i], i ? { x: keys[i - 1].x, z: keys[i - 1].z } : { x: 0, z: 0 });
      s.clip = { ...s.clip, root: keys };
      s.yaw = y0;
      s.rootWorld = true;
      s.rootPlan = null;
    }
    // `to: { vehicle, point }` = a spot of a vehicle (motion-vehicle.js: an anchor, `board_fl` beside a door …) where the
    // vehicle is at the arrival
    if (s.to && !Array.isArray(s.to) && s.to.vehicle) {
      const vs = opts.vehicles && opts.vehicles.get(s.to.vehicle);
      const p = vs ? vehiclePoint(vs, s.to.point || "board_fl", Math.min(s.to.at ?? s.arrive ?? s.t1, duration)) : null;
      s.to = p ? [p.x, p.z] : null;
    }
    let c = s.clip; // (a gait that faces elsewhere is swapped for the aim-set gait of its angle — see below)
    // `by: [dx, dz]` = a move from wherever the segment starts (a body that crawls on from where it fell)
    if (s.by && !s.to) s.to = [cur.x + s.by[0], cur.z + s.by[1]];
    // `to: { actor, point, gap, at }` = a move that ENDS `gap` metres short of another body (its root, or a point of
    // it) where that body is at `at` — a gait walks there; a clip with a step in it (an attack) has the step scaled,
    // also backward when it stands too close, and faces the other. `face: { actor, at }` = only the facing.
    // (the other's place comes from the compile pass before this one — see compileSceneTracks)
    if (s.to && !Array.isArray(s.to)) {
      const want = s.to;
      s.toActor = want.actor ?? null; // (the bows round bodies that lie in the way leave this one out)
      const p = opts.actorPoint ? opts.actorPoint(want.actor, want.point ?? null, Math.min(want.at ?? s.arrive ?? s.t1, duration)) : null;
      s.to = null;
      if (p) {
        const ax = p.x - cur.x, az = p.z - cur.z, d = Math.hypot(ax, az), gap = want.gap ?? 1;
        if (d > 1e-4 && c.kind === "cycle") s.to = [p.x - (ax / d) * gap, p.z - (az / d) * gap];
        else if (d > 1e-4) {
          s.yaw = s.yaw ?? Math.atan2(ax, az);
          const end = c.root.length ? clipRoot(c, 1) : null;
          const len = end ? Math.hypot(end.x, end.z) * ws : 0;
          if (len > 1e-4) {
            const need = (d - gap) / len;
            s.rootScale = clamp(need, want.min ?? -0.8, want.max ?? 2.4);
            // (told once the scene has settled: the stage must bring the two closer / further apart before this move)
            if (Math.abs(need - s.rootScale) * len > 0.08) s.warn = `[H3 motion] ${opts.id}: "${c.name}" at ${s.t0.toFixed(2)}s cannot reach its range of "${want.actor}" — ${((need - s.rootScale) * len).toFixed(2)} m ${need > s.rootScale ? "too far" : "too close"}`;
          }
        }
      }
    }
    if (s.face && !Array.isArray(s.face)) {
      const p = opts.actorPoint ? opts.actorPoint(s.face.actor, null, Math.min(s.face.at ?? s.t0, duration)) : null;
      s.face = null;
      if (p && Math.hypot(p.x - cur.x, p.z - cur.z) > 1e-4) {
        s.yaw = s.yaw ?? Math.atan2(p.x - cur.x, p.z - cur.z);
        s.faced = true;
      }
    }
    const dx = s.to ? s.to[0] - cur.x : 0;
    const dz = s.to ? s.to[1] - cur.z : 0;
    const dist = Math.hypot(dx, dz);
    s.move = null;
    s.rootScale = s.rootScale ?? 1;
    // Fire on the move (wave 2): a gait segment that travels `to` while it FACES elsewhere — `face: [x, z] | { actor, at }`,
    // or `strafe: true` (+ `yaw`, else the facing it has) — gets the aim-set gait of the angle between the two
    // (clips/firefight.js: tactical walk ahead, side-step, diagonals, step back), baked for that angle so the feet travel
    // exactly where the root goes. Nearly straight ahead (< 10 degrees) a `face` keeps its own gait and walks the line.
    if (c.kind === "cycle" && s.to && dist > 1e-4 && (s.strafe || s.faced || Array.isArray(s.face))) {
      const fy = s.yaw ?? (Array.isArray(s.face) ? Math.atan2(s.face[0] - cur.x, s.face[1] - cur.z) : cur.yaw);
      const th = wrapPi(Math.atan2(dx, dz) - fy);
      if (!s.strafe && !c.steer && Math.abs(th) < 10 * Math.PI / 180) s.yaw = Math.atan2(dx, dz);
      else {
        s.clip = c = aimGait(th);
        s.yaw = fy;
      }
    }
    if (c.kind === "cycle" && s.to) {
      s.move = { x1: s.to[0], z1: s.to[1], t1: s.arrive ?? s.t1 };
      s.yawRaw = s.yaw ?? (dist > 1e-4 ? Math.atan2(dx, dz) - (c.travelAngle ?? (c.backward ? -Math.PI : 0)) : cur.yaw);
    } else if (c.root.length) {
      s.yawRaw = s.yaw ?? cur.yaw;
      if (s.to && dist > 1e-4) {
        const end = clipRoot(c, 1);
        const len = Math.hypot(end.x, end.z) * ws;
        if (len > 1e-4) s.rootScale = dist / len;
        if (s.yaw == null) s.yawRaw = Math.atan2(dx, dz) + (end.z < 0 ? Math.PI : 0);
      }
    } else {
      s.yawRaw = s.yaw ?? (s.face ? Math.atan2(s.face[0] - cur.x, s.face[1] - cur.z) : cur.yaw);
    }
    s.smooth = s.smooth ?? (c.kind === "cycle" ? 0.5 : 0.14);
    if (s.move) {
      // a start from rest and a stop to rest happen INSIDE the segment (the smoothing below eases them over
      // about 0.7 * smooth on either side of the raw move)
      const i = segs.indexOf(s);
      const prev = segs[i - 1], next = segs[i + 1];
      const fromRest = !prev || prev.clip.kind !== "cycle";
      // (`through: true`: a charge — it does not slow down toward its goal, it is there at `arrive` at full speed, whatever follows)
      // (wave 6b: a walk up to a car door comes to rest there — the get-in's own root path starts from a stand)
      const toRest = !s.through && (!next || (next.clip.kind !== "cycle" && (!next.clip.root.length || !!next.rootPlan || !!next.rootWorld)));
      s.move.t0 = s.t0 + (fromRest ? s.smooth * 0.7 : 0);
      s.move.t1 = Math.max(s.move.t0 + 0.05, s.move.t1 - (toRest ? s.smooth * 0.7 : 0));
      // `pace` (engine/pace.js) and no `arrive`: it travels at that speed — the time follows from the way
      if (s.pace != null && s.arrive == null) s.move.t1 = s.move.t0 + Math.max(0.05, dist / (paceSpeed(s.pace, s.mods, s.paceK) * ws));
      // the pose of what follows a stop fades in while the actor is still slowing down (no frozen stride)
      // (never LATER than its own start: a walker that is cut before it arrives — shot dead as it crawls — stops there)
      if (toRest && next) next.tPose = Math.min(next.t0, Math.max(s.t0, s.move.t1 - s.smooth * 0.5));
    }
    cur = rawRoot(s, s.t1, ws);
  }

  // --- tables
  const N = Math.ceil(duration * HZ) + 2;
  const rxs = new Float64Array(N), rzs = new Float64Array(N), ryw = new Float64Array(N);
  let k = 0;
  for (let j = 0; j < N; j++) {
    const t = j / HZ;
    while (k + 1 < segs.length && segs[k + 1].t0 <= t) k++;
    const r = rawRoot(segs[k], t, ws);
    rxs[j] = r.x;
    rzs[j] = r.z;
    ryw[j] = j === 0 ? r.yaw : ryw[j - 1] + wrapPi(r.yaw - ryw[j - 1]);
  }
  // smoothing width per sample: wide where the actor travels on a gait cycle (speed changes ease in and out),
  // narrow inside one-shots (their own root motion stays crisp); it ramps across segment boundaries
  const width = new Float64Array(N);
  for (let j = 0; j < N; j++) {
    const t = j / HZ;
    let w = 0.06;
    for (const s of segs) {
      const out = t < s.t0 ? s.t0 - t : t > s.t1 ? t - s.t1 : 0;
      w = Math.max(w, s.smooth * clamp(1 - out / 0.3, 0, 1));
    }
    width[j] = w;
  }
  // An IMPACT (a segment with `impact: true`: the fall of one that is hit, a stagger) is a hard moment: the smoothing
  // never reaches across it. Otherwise one that runs at its killer would slow down BEFORE the blow lands — the
  // smoothing would let it "know" — and stand waiting to be hit.
  const impacts = segs.filter((s) => s.impact).map((s) => s.t0 * HZ);
  const reachAt = new Float64Array(N).fill(Infinity);
  for (const jt of impacts) for (let j = 0; j < N; j++) reachAt[j] = Math.min(reachAt[j], j < jt ? Math.floor(jt - j - 1e-6) : Math.floor(j - jt));
  const box = (src, widthAt) => {
    const pre = new Float64Array(N + 1);
    for (let j = 0; j < N; j++) pre[j + 1] = pre[j] + src[j];
    const dst = new Float64Array(N);
    for (let j = 0; j < N; j++) {
      const h = Math.max(0, Math.min(reachAt[j], Math.round(widthAt(j) * HZ * 0.5)));
      let sum = pre[Math.min(N, j + h + 1)] - pre[Math.max(0, j - h)];
      // past the ends the signal continues at its end value
      if (j - h < 0) sum += src[0] * (h - j);
      if (j + h > N - 1) sum += src[N - 1] * (j + h - (N - 1));
      dst[j] = sum / (2 * h + 1);
    }
    return dst;
  };
  const twice = (src, f) => box(box(src, f), f);
  track.rx = twice(rxs, (j) => width[j] * 0.7);
  track.rz = twice(rzs, (j) => width[j] * 0.7);
  // (the facing may turn across an impact: a body that is hit turns into its fall)
  const reachKeep = reachAt.slice();
  reachAt.fill(Infinity);
  track.ryaw = twice(ryw, () => 0.22);
  reachAt.set(reachKeep);
  const rys = new Float64Array(N);
  for (let j = 0, kk = 0; j < N; j++) {
    const t = j / HZ;
    while (kk + 1 < segs.length && segs[kk + 1].t0 <= t) kk++;
    rys[j] = segs[kk].fallY ? segs[kk].fallY(t) : segs[kk].y0;
  }
  track.ry = rys;
  track.N = N;

  // --- bodies that lie in the way: a gait bows round them (opts.obstacles: [{ a, b, x0, z0, x1, z1, cx, cz, r }] = a
  // body that is down from a to b, as a bar from its head to its feet). Only inside a gait's own move, and back on its line at both ends — what
  // follows (a blow, a stop at a distance from someone) starts from the exact spot. A segment with `over: true`
  // walks straight across instead: the feet find the body (see evalTrack).
  if (opts.obstacles && opts.obstacles.length) {
    const gate = new Float64Array(N);
    // (a gait that goes TO a body that lies there — a run-up to finish it — does not bow round that body: it walks up to it;
    //  bowed, a 1.3 m run-up became a 2.3 m S that the legs ran at 1.4 x their pace — _h3_fall_test fm 12.9 s)
    const goal = new Array(N).fill(null);
    for (const s of segs) {
      if (!s.move || s.over || s.clip.kind !== "cycle") continue;
      for (let j = Math.max(0, Math.ceil(s.t0 * HZ)); j < N && j / HZ <= s.move.t1; j++) {
        gate[j] = smooth01((j / HZ - s.t0) / 0.35) * smooth01((s.move.t1 - j / HZ) / 0.35);
        goal[j] = s.toActor ?? null;
      }
    }
    const clear = 0.34 * D.scale;
    const dirAt = (j) => {
      const a = Math.max(0, j - 12), b = Math.min(N - 1, j + 12);
      const vx = track.rx[b] - track.rx[a], vz = track.rz[b] - track.rz[a], v = Math.hypot(vx, vz);
      return v * HZ / (b - a) > 0.25 ? [vx / v, vz / v] : null;
    };
    // the side a body is passed on is chosen once: where the way comes closest to it, the side its middle is NOT on
    // (the shorter way round: past its head if the way crosses its chest, past its feet if it crosses its shins)
    for (const o of opts.obstacles) {
      let best = Infinity;
      o.side = 0;
      for (let j = 0; j < N; j += 4) {
        const t = j / HZ;
        if (gate[j] <= 0 || t < o.a - 0.15 || t > o.b || (o.id != null && o.id === goal[j])) continue;
        const d = Math.hypot(track.rx[j] - o.cx, track.rz[j] - o.cz);
        const dir = d < best ? dirAt(j) : null;
        if (!dir) continue;
        best = d;
        o.side = (o.cx - track.rx[j]) * -dir[1] + (o.cz - track.rz[j]) * dir[0] > 0 ? -1 : 1;
      }
    }
    const srcX = new Float64Array(N), srcZ = new Float64Array(N);
    let offX = new Float64Array(N), offZ = new Float64Array(N);
    let any = false;
    for (let it = 0; it < 12; it++) {
      let pushed = false;
      for (let j = 0; j < N; j++) {
        if (gate[j] <= 0) continue;
        const dir = dirAt(j);
        if (!dir) continue;
        const t = j / HZ, px = track.rx[j] + offX[j] * gate[j], pz = track.rz[j] + offZ[j] * gate[j];
        for (const o of opts.obstacles) {
          if (!o.side || t < o.a - 0.15 || t > o.b || (o.id != null && o.id === goal[j])) continue;
          // the body as a bar from head to feet, seen along the way: is it abeam, and how far sideways does it reach
          const R = clear + o.r;
          const a0 = (o.x0 - px) * dir[0] + (o.z0 - pz) * dir[1], a1 = (o.x1 - px) * dir[0] + (o.z1 - pz) * dir[1];
          if (Math.min(a0, a1) > R || Math.max(a0, a1) < -R) continue;
          const l0 = (o.x0 - px) * -dir[1] + (o.z0 - pz) * dir[0], l1 = (o.x1 - px) * -dir[1] + (o.z1 - pz) * dir[0];
          // (a body wholly to one side of the way is clear — the side was chosen where the way came closest, and a way that
          // turns back (a strafe one way, then the other) would otherwise be thrown to the far side of a body metres off)
          if ((l0 > R && l1 > R) || (l0 < -R && l1 < -R)) continue;
          const need = o.side > 0 ? Math.max(0, Math.max(l0, l1) + R) : Math.min(0, Math.min(l0, l1) - R);
          if (Math.abs(need) < 0.004) continue;
          srcX[j] += -dir[1] * need * 1.15;
          srcZ[j] += dir[0] * need * 1.15;
          pushed = true;
        }
        // (never further out than a couple of steps: a field of bodies is crossed, not circled)
        const far = Math.hypot(srcX[j], srcZ[j]);
        if (far > 2.2) {
          srcX[j] *= 2.2 / far;
          srcZ[j] *= 2.2 / far;
        }
      }
      if (!pushed) break;
      any = true;
      offX = twice(srcX, () => 0.5);
      offZ = twice(srcZ, () => 0.5);
    }
    if (any) {
      const turn = new Float64Array(N);
      for (let j = 0; j < N; j++) {
        const d0 = dirAt(j);
        track.rx[j] += offX[j] * gate[j];
        track.rz[j] += offZ[j] * gate[j];
        turn[j] = d0 ? 1 : 0;
      }
      // the body turns with its way
      const raw = new Float64Array(N);
      for (let j = 0; j < N; j++) {
        if (!turn[j] || gate[j] <= 0) continue;
        const a = Math.max(0, j - 12), b = Math.min(N - 1, j + 12);
        const before = Math.atan2(track.rx[b] - offX[b] * gate[b] - (track.rx[a] - offX[a] * gate[a]), track.rz[b] - offZ[b] * gate[b] - (track.rz[a] - offZ[a] * gate[a]));
        raw[j] = wrapPi(Math.atan2(track.rx[b] - track.rx[a], track.rz[b] - track.rz[a]) - before) * gate[j];
      }
      const add = twice(raw, () => 0.2);
      for (let j = 0; j < N; j++) track.ryaw[j] += add[j];
      track.bowed = true;
    }
  }

  // --- gait phase: distance / stride, where the stride follows the crossfade (walk <-> run stay in step)
  const phase = new Float64Array(N);
  const speed = new Float64Array(N);
  for (let j = 1; j < N; j++) {
    const t = j / HZ;
    const ds = Math.hypot(track.rx[j] - track.rx[j - 1], track.rz[j] - track.rz[j - 1]);
    speed[j] = ds * HZ;
    let wsum = 0, stride = 0, mill = 0;
    for (const a of activeAt(segs, t)) {
      if (a.seg.clip.kind !== "cycle") continue;
      wsum += a.e;
      stride += a.e * a.seg.clip.stride * ws * (a.seg.strideK ?? 1); // (wave 5: `strideK`)
      if (a.seg.treadmill) mill += a.e * (a.seg.treadmill === true ? a.seg.clip.stride / a.seg.clip.dur : a.seg.treadmill) * ws;
    }
    phase[j] = phase[j - 1] + (wsum > 1e-3 && stride > 1e-6 ? (ds + mill / wsum / HZ) / (stride / wsum) : 0);
  }
  speed[0] = speed[1] || 0;
  track.phase = phase;
  track.speed = speed;
  for (const s of segs) s.phaseRef = s.phase != null ? tableAt(phase, s.t0) : null;
  for (const l of layers) for (const s of l.segs) s.phaseRef = s.phase != null ? tableAt(phase, s.t0) : null;

  if (track.zombie) track.departures = planDepartures(track, HZ);
  const descentY = bindDescent(track, HZ);
  // --- planted-foot intervals: where the blended contact tags say "flat on the ground", the foot is pinned to
  // the spot it has at the start of the interval
  track.locks = { L: [], R: [] };
  if (track.lockFeet) compileLocks(track);
  if (spec.contactBalance) track.turns = planTurns(track, rootAt, freeFoot);
  terrainTrack(track, { segU, preIKPose }, { world: opts.world, surfaceAt: opts.surfaceAt }); // (wave 5, motion-terrain.js: root height on stairs / ladders / ropes / slopes / jumps / water, grips)
  if (descentY) track.ry.set(descentY);
  return track;
}

function rawRoot(s, t, ws) {
  const r0 = s.r0;
  if (s.move) {
    const k = clamp((t - s.move.t0) / Math.max(1e-4, s.move.t1 - s.move.t0), 0, 1);
    return { x: lerp(r0.x, s.move.x1, k), z: lerp(r0.z, s.move.z1, k), yaw: s.yawRaw };
  }
  if (s.clip.root.length) {
    const r = clipRoot(s.clip, segTau(s, t) / s.clip.dur);
    // (a clip entered part-way: its travel counts from that point, in the frame it has there)
    const b = s.offset > 0 ? clipRoot(s.clip, s.offset / s.clip.dur) : null;
    let rx0 = r.x, rz0 = r.z, ryaw = r.yaw;
    if (b) {
      const cb = Math.cos(-b.yaw), sb = Math.sin(-b.yaw);
      const dx = r.x - b.x, dz = r.z - b.z;
      rx0 = dx * cb + dz * sb;
      rz0 = -dx * sb + dz * cb;
      ryaw = r.yaw - b.yaw;
    }
    const sc = s.rootWorld ? 1 : ws * s.rootScale;
    const c = Math.cos(s.yawRaw), sn = Math.sin(s.yawRaw);
    return { x: r0.x + (rz0 * sn + rx0 * c) * sc, z: r0.z + (rz0 * c - rx0 * sn) * sc, yaw: s.yawRaw + ryaw };
  }
  return { x: r0.x, z: r0.z, yaw: s.yawRaw };
}

function tableAt(arr, t) {
  const f = clamp(t * HZ, 0, arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return lerp(arr[i], arr[i + 1], f - i);
}

// ---- frozen (freeze.js, `freeze` contacts): the actor's own clock — it runs on until t0, slows to a stop over D (ending
// at t0 + D/2: half its motion again) and holds; `thaw`: from then on it starts again, up to full speed over THAW_R s.
// evalTrack / rootAt / trackEvents read a frozen track on that clock, so every reader (director, gates, foley) sees the statue.
export const THAW_R = 0.8;
export function freezeFwd(fz, t) {
  if (!fz || t <= fz.t0) return t;
  const L = fz.t0 + fz.D / 2;
  if (fz.thaw != null && t >= fz.thaw) {
    const w = t - fz.thaw;
    return L + (w < THAW_R ? (w * w) / (2 * THAW_R) : w - THAW_R / 2);
  }
  const u = Math.min(1, (t - fz.t0) / fz.D);
  return fz.t0 + fz.D * (u - (u * u) / 2);
}
/** The actor's own time -> real time (the hold: its first frame; past the hold with no thaw: never — Infinity). */
export function freezeInv(fz, u) {
  if (!fz || u <= fz.t0) return u;
  const L = fz.t0 + fz.D / 2;
  if (u < L - 1e-9) return fz.t0 + fz.D * (1 - Math.sqrt(Math.max(0, 1 - (2 * (u - fz.t0)) / fz.D)));
  if (fz.thaw == null) return u <= L + 1e-9 ? fz.t0 + fz.D : Infinity;
  const x = u - L;
  return fz.thaw + (x < THAW_R / 2 ? Math.sqrt(2 * THAW_R * x) : x + THAW_R / 2);
}
/** The moments of a freeze: lock (fully frozen), fall (it starts to tip), hit (it lies — and shatters), thaw. */
export function freezeTimes(fz) {
  const lock = fz.t0 + fz.D;
  const fall = fz.thaw != null || fz.fall === false ? Infinity : typeof fz.fall === "number" ? Math.max(lock, fz.fall) : lock + (fz.stand ?? 0.8);
  return { lock, fall, hit: fall + (fz.T ?? 0.62), thaw: fz.thaw ?? Infinity };
}
function freezeView(track, t) {
  const fz = track.freeze;
  if (!fz || track._fzView) return null;
  let view = track._fzV;
  if (!view) {
    view = Object.create(track);
    view._fzView = true;
    view._memo = {}; // (its own memo: keyed by the actor's own time — the whole hold is one result)
    view._hsV = undefined; // (hit-stop builds its own view of this one)
    const inv = (x) => Math.min(freezeInv(fz, x), 1e6);
    if (track.actorJoints) view.actorJoints = (id, x, ask) => track.actorJoints(id, inv(x), ask);
    if (track.actorPos) view.actorPos = (id, x) => track.actorPos(id, inv(x));
    if (track.downOf) view.downOf = (id, x) => track.downOf(id, inv(x));
    track._fzV = view;
  }
  return { view, t: freezeFwd(fz, t) };
}

/** Root transform at t: world position on the ground + yaw. */
export function rootAt(track, t) {
  if (track.freeze && !track._fzView) t = freezeFwd(track.freeze, t);
  return { x: tableAt(track.rx, t), z: tableAt(track.rz, t), yaw: tableAt(track.ryaw, t), y: track.ry ? tableAt(track.ry, t) : 0 };
}
export const speedAt = (track, t) => tableAt(track.speed, t);

function segU(track, s, t) {
  const c = s.clip;
  if (c.kind === "cycle") {
    const ph = tableAt(track.phase, t);
    return frac(s.phaseRef != null ? ph - s.phaseRef + s.phase : ph + (s.phaseAdd ?? 0));
  }
  const tau = segTau(s, Math.max(t, s.t0));
  return c.cyclic ? frac(tau / c.dur) : clamp(tau / c.dur, 0, 1);
}

function foldPose(track, t) {
  const act = activeAt(track.segs, t);
  let P = null;
  for (let i = act.length - 1; i >= 0; i--) {
    const a = act[i];
    const Q = sampleClip(a.seg.clip, segU(track, a.seg, t));
    P = P ? blendQPose(P, Q, a.w) : Q;
  }
  return P;
}

const LAG_SPINE = ["lowSpineRot", "upChestRot"];
const LAG_ENDS = ["headRot", "shL", "shR", "wristL", "wristR"];
const LAG_ENDS_N = ["elL", "elR"];

/** The pose before any corrector: full-body crossfades + follow-through + partial layers + additive layers. */
export function preIKPose(track, t) {
  let P = foldPose(track, t);
  // follow-through / overlap: the spine trails the hips, the head and the arms trail the spine
  if (track.overlap > 0) {
    const A = foldPose(track, Math.max(0, t - 0.03 * track.overlap));
    const B = foldPose(track, Math.max(0, t - 0.06 * track.overlap));
    P = cloneQPose(P);
    for (const k of LAG_SPINE) P.q[k] = A.q[k];
    for (const k of LAG_ENDS) P.q[k] = B.q[k];
    for (const k of LAG_ENDS_N) P.n[k] = B.n[k];
  }
  // partial layers (upper body …)
  let performance = null, performancePriority = 0;
  for (const L of track.layers) {
    if (!L.segs.length || t < L.segs[0].t0) continue;
    const act = activeAt(L.segs, t, true);
    const priority = act.reduce((p, a) => Math.max(p, a.seg.acting?.priority ?? 0), 0);
    // The face and torso follow one lead prop. A later authored upper layer still takes over.
    if ((priority && priority >= performancePriority) || (act[0].seg.clip && L.mask?.upChestRot)) {
      performance = priority ? act : null;
      performancePriority = priority;
    }
    if (act.some(a => a.seg.clipMask != null)) {
      P = blendPropLayer(P, act, L.mask, seg => {
        const u = segU(track, seg, t);
        return stagePropArm(sampleClip(seg.clip, u), seg.acting, u, P);
      });
      continue;
    }
    let Q = null;
    let alpha = 0;
    let segMask = null;
    for (let i = act.length - 1; i >= 0; i--) {
      const a = act[i];
      if (a.seg.clip) {
        const S = sampleClip(a.seg.clip, segU(track, a.seg, t));
        Q = Q ? blendQPose(Q, S, a.w) : S;
        alpha = lerp(alpha, 1, a.w);
        if (!segMask && a.seg.clip.mask && typeof a.seg.clip.mask === "object") segMask = a.seg.clip.mask;
      } else alpha = lerp(alpha, 0, a.w);
    }
    if (Q && alpha > 0) P = blendQPose(P, Q, alpha, segMask || L.mask || MASKS.upper);
  }
  // additive clips
  for (const a of track.adds) {
    if (t < a.t0 || (a.t1 != null && t > a.t1 + 1e-9)) continue;
    let w = a.weight * (a.fade > 0 ? smooth01((t - a.t0) / a.fade) : 1);
    if (a.t1 != null && a.fadeOut > 0) w *= 1 - smooth01((t - (a.t1 - a.fadeOut)) / a.fadeOut);
    if (w <= 0) continue;
    const tau = (t - a.t0) * a.rate;
    P = addQPose(P, sampleClip(a.clip, a.clip.cyclic ? frac(tau / a.clip.dur) : clamp(tau / a.clip.dur, 0, 1)), w, maskOf(a.mask));
  }
  P = cloneQPose(P);
  procedural(track, t, P);
  if (performance) for (const {seg, e} of performance) {
    if (seg.acting) actWithProp(P, seg.acting, e, Math.max(0,t-seg.t0), track.seed, speedAt(track,t), tableAt(track.phase,t));
  }
  standOnFeet(track, P, t);
  return P;
}

/**
 * The clips put a standing ankle at y ~ 0, while a planted foot is held flat with its ankle at `ankleH` — the leg came up
 * short and every planted stand bent its knees 25–40 degrees. A quiet stand is lifted by up to ankleH (2026-12-09: the
 * standing weight leg now bends ~15 degrees, as keyed); the lift fades as a knee comes down to the ground (kneeling is carried by the knees)
 * and as the body rests on the ground (groundK); only clips marked `stand: true` are lifted (see below). Mutates P.
 */
function standOnFeet(track, P, t) {
  const D = track.dims;
  // (only clips that say `stand: true` — a quiet stand — by their share of the blend: gaits, blows, startles and falls were
  // keyed for their own knees, and lifted they run their planted legs to full reach, the lock lets go and the knee snaps)
  let still = 0;
  for (const a of activeAt(track.segs, t)) if (a.seg.clip && a.seg.clip.stand) still += a.e;
  const carry = (1 - clamp(P.n.groundK, 0, 1)) * still;
  if (carry <= 0) return;
  const F = fkPose(P, D);
  const knee = Math.min(F.knLP.y, F.knRP.y) - D.limbR;
  // (and as the hips come down: a crouch, a seat, the start of a fall — the lift is gone before the body lands)
  const hips = F.pelvisP.y / (2 * D.legLen);
  const k = carry * smooth01((knee - 0.03) / 0.06) * smooth01((hips - 0.68) / 0.22);
  if (k <= 0) return;
  // never so high that a planted leg reaches past 99 % (a stance with one foot far back): the lock (99.5 %, compileLocks
  // maxLeg — 98.5 % before the lift) must keep holding it
  let lift = D.ankleH;
  const reach = 2 * D.legLen * 0.99;
  for (const s of ["L", "R"]) {
    const h = Math.hypot(F["hip" + s + "P"].x - F["an" + s + "P"].x, F["hip" + s + "P"].z - F["an" + s + "P"].z);
    const room = Math.sqrt(Math.max(0, reach * reach - h * h)) - (F["hip" + s + "P"].y - D.ankleH);
    lift = Math.min(lift, Math.max(0, room));
  }
  P.pos.pelvisPos.y += lift * k;
}

const springEnv = (tau, attack, damp, freq) => (tau < 0 ? 0 : tau < attack ? tau / attack : Math.exp(-(tau - attack) * damp) * Math.cos((tau - attack) * freq));

/** Analytic additive motion: breath, the dead's twitch, hit reactions, recoil in the body. Mutates P. */
function procedural(track, t, P) {
  const seed = track.seed;
  const alive = 1 - P.n.groundK * 0.6;
  if (track.zombie) {
    // the dead: a slow lolling head and uneven jerks
    const a = (0.05 * Math.sin(t * 2.3 + seed) + 0.03 * Math.sin(t * 5.1 + seed * 1.7)) * alive;
    const b = 0.04 * Math.sin(t * 3.4 + seed * 2.1) * alive;
    P.q.headRot.multiply(new Q4().setFromEuler(new THREE.Euler(b, a * 0.6, a, "XYZ")));
    P.q.upChestRot.multiply(rx(0.012 * Math.sin(t * 2.9 + seed)));
    actAttention(P, track, t);
  } else {
    const br = Math.sin(t * 1.95 + seed);
    P.q.upChestRot.multiply(rx(-0.012 * br * alive));
    P.q.headRot.multiply(rx(0.006 * br * alive));
  }
  // hit reactions: direction + strength, a damped spring per impact (the head whips late)
  const root = rootAt(track, t);
  for (const h of track.hits) {
    const tau = t - h.t;
    if (tau < 0 || tau > 1.4) continue;
    let dx = 0, dz = -1;
    if (h.dir) [dx, dz] = h.dir;
    else if (h.from) {
      dx = root.x - h.from[0];
      dz = root.z - h.from[1];
    } else if (h.fromActor && track.actorPos) {
      const p = track.actorPos(h.fromActor, h.t);
      if (p) {
        dx = root.x - p.x;
        dz = root.z - p.z;
      }
    }
    const len = Math.hypot(dx, dz) || 1;
    // world push -> the actor's own frame (x = its left, z = its front)
    const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
    let lx = (dx * c - dz * s) / len;
    let lz = (dx * s + dz * c) / len;
    if (h.local) [lx, lz] = h.local; // already in the actor's frame
    if (track.zombie && h.region) {
      zombieImpact(P, h, tau, lx, lz, seed);
      continue;
    }
    const k = h.strength ?? 1;
    const e = springEnv(tau, 0.045, 5.2, 8.5) * k;
    const eh = springEnv(tau - 0.055, 0.05, 4.6, 7.5) * k;
    const side = h.side ?? 0;
    P.pos.pelvisPos.x += lx * 0.045 * e;
    P.pos.pelvisPos.z += lz * 0.045 * e;
    P.q.pelvisRot.multiply(new Q4().setFromEuler(new THREE.Euler(lz * 0.1 * e, side * 0.12 * e, -lx * 0.08 * e, "XYZ")));
    P.q.lowSpineRot.multiply(new Q4().setFromEuler(new THREE.Euler(lz * 0.17 * e, side * 0.14 * e, -lx * 0.14 * e, "XYZ")));
    P.q.upChestRot.multiply(new Q4().setFromEuler(new THREE.Euler(lz * 0.3 * e, side * 0.3 * e, -lx * 0.24 * e, "XYZ")));
    P.q.headRot.multiply(new Q4().setFromEuler(new THREE.Euler(-lz * 0.34 * eh, -side * 0.2 * eh, lx * 0.22 * eh, "XYZ")));
    const fl = Math.max(0, e);
    P.q.shL.multiply(new Q4().setFromEuler(new THREE.Euler(-0.25 * fl * -lz, 0, 0.3 * fl, "XYZ")));
    P.q.shR.multiply(new Q4().setFromEuler(new THREE.Euler(-0.25 * fl * -lz, 0, -0.3 * fl, "XYZ")));
  }
  // recoil in the body (the weapon's own kick is added on its frame in evalTrack)
  const rc = recoilAt(track, t);
  if (rc !== 0 && track.weapon) {
    const push = track.weapon.push;
    P.q.upChestRot.multiply(new Q4().setFromEuler(new THREE.Euler(-0.035 * rc * push, -0.03 * rc * push, 0, "XYZ")));
    P.q.lowSpineRot.multiply(rx(-0.015 * rc * push));
    P.q.headRot.multiply(rx(0.03 * rc * push));
  }
}

export function recoilAt(track, t) {
  let e = 0;
  for (const ts of track.shots) {
    const tau = t - ts;
    if (tau < 0 || tau > 0.6) continue;
    const v = springEnv(tau, 0.022, 9.5, 12);
    if (Math.abs(v) > Math.abs(e)) e = v;
  }
  return e;
}

// --- locks
function contactAt(track, foot, t) {
  let c = 0;
  for (const a of activeAt(track.segs, t)) c += a.e * clipContact(a.seg.clip, foot, segU(track, a.seg, t));
  return c;
}

const toWorld = (root, D, p) => {
  const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
  return new V3(root.x + (p.x * c + p.z * s) * D.scale, p.y * D.scale + (root.y || 0), root.z + (-p.x * s + p.z * c) * D.scale);
};
const toFigure = (root, D, w) => {
  const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
  const dx = (w.x - root.x) / D.scale, dz = (w.z - root.z) / D.scale;
  return new V3(dx * c - dz * s, (w.y - (root.y || 0)) / D.scale, dx * s + dz * c);
};

function freeFoot(track, t, foot) {
  const P = preIKPose(track, t);
  const F = fkPose(P, track.dims);
  const root = rootAt(track, t);
  const py = footPitchYaw(F["ft" + foot + "Q"]);
  // heading of the foot; a foot that points up or down has none — then the knee's forward direction stands in
  const kf = Z_AXIS.clone().applyQuaternion(F["hip" + foot + "Q"]);
  const yawLocal = py.flat > 0.35 ? py.yaw : Math.atan2(kf.x, kf.z);
  return { P, F, root, ankle: toWorld(root, track.dims, F["an" + foot + "P"]), hip: toWorld(root, track.dims, F["hip" + foot + "P"]), hipY: F["hip" + foot + "P"].y, yaw: root.yaw + yawLocal, groundK: P.n.groundK };
}

function compileLocks(track) {
  const D = track.dims;
  const maxLeg = 2 * D.legLen * 0.995; // a pinned leg may stretch this far (figure units), measured in 3-D
  for (const foot of ["L", "R"]) {
    const list = track.locks[foot];
    let open = null;
    let blockedUntil = -1;
    let waitOff = false; // a gait foot that was let go stays free until its stance tag ends
    let blockedBy = null; // (the segment that led when the settling step was blocked)
    const drops = track.segs.filter((s) => s.drop).map((s) => [s.t0, s.t1 ?? Infinity]);
    for (let j = 0; j < track.N; j++) {
      const t = j / HZ;
      // (a body falling from a height has no foot on the ground: a pin held while the root drops folds the knee, which
      //  snaps when the pin lets go — _h3_fall_test lh / lh2)
      const tagged = contactAt(track, foot, t) >= 0.5 && !drops.some(([d0, d1]) => t >= d0 && t < d1);
      if (!tagged) waitOff = false;
      // (a gait that takes over at speed during a one-shot's settling step plants on its own stance — the step is that gait's
      //  stride; blocked, the foot skated flat on the ground through a run-up's first stance — _h3_fall_test fm 12.82–12.90 s.
      //  A slow gait keeps the settling step: cut short, its arc lands in a hurry — _h3_wave4_pairs cl 3.3 s)
      if (t < blockedUntil && tagged && blockedBy && blockedBy.clip.kind !== "cycle" && track.speed[j] > 1.5 * track.dims.scale) {
        const lead = activeAt(track.segs, t).reduce((m, a) => (a.e > m.e ? a : m)).seg;
        if (lead !== blockedBy && lead.clip.kind === "cycle") blockedUntil = t;
      }
      let on = tagged && t >= blockedUntil && !waitOff;
      let ff = null;
      if (on || open) ff = freeFoot(track, t, foot);
      if (on && ff.groundK > 0.5) on = false;
      if (open && on) {
        // the body left this foot behind (too far to reach, or it turned away): let go, a new step may follow
        // (in 3-D: a hip that rides high leaves little room behind it — the foot must go before the leg locks straight)
        const far = Math.hypot(Math.hypot(ff.hip.x - open.x, ff.hip.z - open.z) / D.scale, ff.hipY - D.ankleH) > maxLeg;
        const turned = Math.abs(wrapPi(ff.yaw - open.yaw)) > 0.95;
        // standing on a spot the clip does not want (after a stop, a turn, a shove): one settling step — never
        // both feet at once (the right foot waits until the left one stands again)
        const off = Math.hypot(ff.ankle.x - open.x, ff.ankle.z - open.z) > 0.13 * D.scale && t - open.ta > 0.07;
        const otherStands = foot === "L" || track.locks.L.some((I) => t >= I.ta + 0.04 && t <= I.tb - 0.26);
        if (far || turned || (off && otherStands)) {
          on = false;
          const lead = activeAt(track.segs, t).reduce((m, a) => (a.e > m.e ? a : m));
          if (far && lead.seg.clip.kind === "cycle") waitOff = true; // late stance of a gait: it simply lifts off
          else {
            blockedUntil = t + 0.22; // standing: one settling step to where the clip wants the foot
            blockedBy = lead.seg;
            open.step = true;
          }
        }
      }
      if (on && !open) open = { ta: t, tb: t, x: ff.ankle.x, z: ff.ankle.z, yaw: ff.yaw };
      else if (on) open.tb = t;
      else if (open) {
        if (open.tb - open.ta >= 0.05) list.push(open);
        open = null;
      }
    }
    if (open && open.tb - open.ta >= 0.05) list.push(open);
    // blend windows: in before the plant, out after the release, never across the neighbouring plant
    // contact tags that flicker (measured data): two stands of one foot with almost no time between them. Close
    // together they are one stand; apart, the foot needs time to get there — the second stand starts later and the
    // foot is carried over in a step (never a jump from one spot to the other)
    for (let i = 0; i + 1 < list.length; ) {
      const I = list[i], J = list[i + 1];
      if (J.ta - I.tb >= 0.05) {
        i++;
        continue;
      }
      if (Math.hypot(J.x - I.x, J.z - I.z) < 0.04 * D.scale) {
        I.tb = J.tb;
        list.splice(i + 1, 1);
        continue;
      }
      const ta = I.tb + 0.18;
      if (J.tb - ta < 0.05) {
        list.splice(i + 1, 1);
        continue;
      }
      const ff = freeFoot(track, ta, foot);
      Object.assign(J, { ta, x: ff.ankle.x, z: ff.ankle.z, yaw: ff.yaw });
      I.step = true;
      i++;
    }
    // a foot that leaves its spot only to shuffle low over the ground to the next one (a stagger, a flinch, a
    // weight shift inside a one-shot) is carried there in a step instead — gait cycles keep their own swing
    list.forEach((I, i) => {
      const J = list[i + 1];
      if (I.step || !J || J.ta - I.tb > 0.45 || J.ta - I.tb < 0.05) return;
      const lead = activeAt(track.segs, I.tb).reduce((m, a) => (a.e > m.e ? a : m));
      if (lead.seg.clip.kind === "cycle") return;
      let top = 0;
      for (const k of [0.3, 0.5, 0.7]) top = Math.max(top, freeFoot(track, I.tb + (J.ta - I.tb) * k, foot).ankle.y);
      if (top < (D.ankleH + 0.035) * D.scale && Math.hypot(J.x - I.x, J.z - I.z) > 0.03) I.step = true;
    });
    list.forEach((I, i) => {
      const gapPrev = i > 0 ? I.ta - list[i - 1].tb : 1;
      const gapNext = i + 1 < list.length ? list[i + 1].ta - I.tb : 1;
      I.din = Math.min(0.07, gapPrev * 0.45);
      I.dout = Math.min(0.15, gapNext * 0.6);
      // (a pin that ends where a drop starts lets go at once: the body is already falling away from it)
      if (track.segs.some((s) => s.drop && s.t0 >= I.tb - 0.04 && s.t0 <= I.tb + 0.04)) I.dout = Math.min(I.dout, 0.03);
      // a settling step: the foot is carried in one arc from this spot to the next one
      if (I.step && i + 1 < list.length && gapNext <= 0.45) {
        I.next = list[i + 1];
        I.dout = 0;
      } else I.step = false;
    });
    list.forEach((I, i) => {
      if (i > 0 && list[i - 1].next === I) I.din = 0;
    });
  }
}

function lockAt(track, foot, t) {
  // -> the intervals that pull on the foot at t (at most two: one letting go, one coming up)
  const list = track.locks[foot];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const I = list[i];
    if (t < I.ta - I.din) break;
    if (I.next && t > I.tb && t < I.next.ta) return [{ I, J: I.next, s: (t - I.tb) / (I.next.ta - I.tb), w: 1 }];
    if (t > I.tb + I.dout) continue;
    const w = t < I.ta ? smooth01((t - (I.ta - I.din)) / Math.max(1e-6, I.din)) : t <= I.tb ? 1 : 1 - smooth01((t - I.tb) / Math.max(1e-6, I.dout));
    if (w > 0) out.push({ I, w });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Evaluate
// ---------------------------------------------------------------------------
function resolveTarget(track, target, t) {
  if (Array.isArray(target)) return new V3(target[0], target[1], target[2]);
  if (target && target.actor && track.actorPos) {
    const p = track.actorPos(target.actor, t);
    if (p) return new V3(p.x, target.y ?? 1.3, p.z);
  }
  return null;
}
// aim windows (wave 2b): a window that the next one follows within AIM_CHAIN_GAP s holds on (no fade out) until the next has
// faded in — the gun swings from one target to the next instead of dropping to the carry and coming back up (evalTrack blends
// the targets in start order). `chain: false` on a window keeps its own fade out.
const AIM_CHAIN_GAP = 0.6;
const AIM_REACH = 0.96; // (the support hand's reach under an aim, of a straight arm)
const SUPPORT_PUSH = 0.3; // (how much of the recoil's push back the support hand goes with)
function chainAim(list) {
  const s = list.map((a) => ({ ...a })).sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], nx = s[i + 1];
    if (a.chain === false || a.t1 == null || nx.t0 <= a.t0 || nx.t0 - a.t1 > AIM_CHAIN_GAP) continue;
    if (nx.t1 != null && nx.t1 <= a.t1) continue;
    a.t1 = Math.max(a.t1, nx.t0 + (nx.fade ?? 0.25));
    a.fadeOut = 0;
  }
  return s;
}
const windowWeight = (w, t) => {
  if (t < w.t0 || (w.t1 != null && t > w.t1)) return 0;
  const fi = w.fade ?? 0.25;
  const fo = w.fadeOut ?? fi;
  let k = fi > 0 ? smooth01((t - w.t0) / fi) : 1;
  if (w.t1 != null && fo > 0) k *= 1 - smooth01((t - (w.t1 - fo)) / fo);
  return k * (w.weight ?? 1);
};

/**
 * The actor at time t: { root: { x, z, yaw }, pose (QPose, corrected), feet: { L, R }, weapon, expr, hands, clip }.
 * Pure: the same (track, t) always gives the same result.
 */
export function evalTrack(track, t, opt = {}) {
  if (!track.spec.solidContacts || !track.contactFrame || opt.pre || opt.noReach || opt.noBite || opt.alone)
    return evaluatedPose(track,t,opt);
  const entry = track.contactFrame(track.id,t);
  if (!entry) return evaluatedPose(track,t,{...opt,alone:true});
  const {result:base,boxes} = entry;
  // A pair can hold each other. Recheck against both completed poses without
  // feeding a corrected arm back into its partner or modifying a cached pose.
  const nearby = [];
  for (const id of track.others || []) {
    const p = track.actorPos(id,t);
    if (!p || Math.hypot(p.x-base.root.x,p.z-base.root.z)>1.8) continue;
    const other = track.contactFrame(id,t);
    const joints = other ? (other.joints ??= worldJoints(other.track,other.result)) : track.actorJoints(id,t,"final");
    if (joints) nearby.push({ joints, allowance:track.allowance(id,t) });
  }
  if (!nearby.length && !boxes.length) return base;
  const pose = { ...base.pose, q:{...base.pose.q}, n:{...base.pose.n} };
  clearHands(track,base.root,pose,fkPose(pose,track.dims),nearby,base.reaching,base.hands,{boxes,recheck:true});
  return { ...base, pose };
}

function evaluatedPose(track, t, opt = {}) {
  // (frozen: the actor's own clock, above)
  const fzv = freezeView(track, t);
  if (fzv) return evaluatedPose(fzv.view, fzv.t, opt);
  // (one result per variant is remembered: actors read each other's body at the same t several times)
  // (only scene tracks: nobody changes their results)
  // (hit-stop, engine/hitstop.js: a track with freezes is evaluated on its own clock — a view of it whose reads of other
  //  bodies go back to real time; none = as always)
  const hs = hitStopView(track, t);
  if (!track.memoOn) return hs ? evalTrackNow(hs.view, hs.t, opt) : evalTrackNow(track, t, opt);
  const memoKey = opt.alone ? "alone" : opt.noBite ? "bare" : opt.noReach ? "raw" : opt.pre ? "pre" : "full";
  const list = ((track._memo ||= {})[memoKey] ||= []);
  const hit = list.find((m) => m.t === t);
  if (hit) return hit.res;
  const res = hs ? evalTrackNow(hs.view, hs.t, opt) : evalTrackNow(track, t, opt);
  list.push({ t, res });
  if (list.length > 12) list.shift();
  return res;
}

const midOf = (a, b, k) => a.clone().lerp(b, k);
/** Torso and head of the bodies near this actor at t (world): [{ root, rest, firm, spheres: [[centre, radius]…] }]. */
function nearBodies(track, t, root, opt, upK) {
  // Each: { root, rest, firm, spheres, apartK (how much this body gives way to it), under (it is ground: this body
  // may stand / lie on it), parts }.
  // Who reads whom (never a circle): a body that lies INERT (see inertSpan) is the same for everyone — it reads only
  // the inert bodies that went down before it (it comes to rest on them) and, while it is still falling, the others
  // "alone" (their clips, nothing else). Everyone else reads inert bodies as they finally lie, and each other by rank.
  const out = [];
  const ids = track.around || track.others;
  if (opt.alone || !ids || !track.actorJoints || !track.actorPos) return out;
  const mine = track.downOf ? inertSpan(track, t) : null;
  for (const id of ids) {
    const p = track.actorPos(id, t);
    const far = p ? Math.hypot(p.x - root.x, p.z - root.z) : Infinity;
    if (far > 2.6) continue;
    const theirs = track.downOf ? track.downOf(id, t) : null;
    const apartOk = track.apart && !!track.others && track.others.includes(id) && far <= 1.6;
    let ask, apartK = apartOk ? upK : 0, under = false;
    if (theirs) {
      // (one that went down after this one lies on this one: not this one's business)
      if (mine && (theirs.a > mine.a || (theirs.a === mine.a && theirs.rank > track.rank))) continue;
      ask = "final";
      under = true;
      // (while it is still upright it gives way as before — that fades as it goes down and step 1d takes over)
      if (opt.noReach && !mine) apartK = 0;
    } else if (mine) ask = "alone";
    else {
      if (opt.noReach) continue;
      ask = !!opt.pre;
    }
    const solid = track.spec.solidContacts && apartOk && !opt.noReach;
    if (!under && apartK <= 0 && !solid) continue;
    // (what a body on the ground is for others to stand / lie on: itself as it finally LIES — worked out once —, counted
    // in as it goes down and out again if it gets up; never its limbs in mid-fall, or a foot on it would be thrown about)
    const ground = under ? smooth01((t - theirs.a + 1 / 30) / Math.max(0.3, theirs.rest - theirs.a)) * (theirs.b < track.duration - 0.05 ? smooth01((theirs.b + 0.05 - t) / 0.4) : 1) : 0;
    const J = apartK > 0 || solid ? track.actorJoints(id, t, ask) : null;
    if (apartK > 0 && !J) continue;
    const Do = J ? J._dims : null;
    out.push({
      joints: solid ? J : null, allowance: track.spec.solidContacts ? (track.allowance?.(id,t) ?? 0) : undefined,
      id, root: p, rest: J ? smooth01((J._gk - 0.3) / 0.4) : 1, firm: !J || !!J._final || ask === "alone", apartK, under, ground,
      spheres: J ? [[J.pelvisP, Do.pelvisR * Do.scale], [midOf(J.chestP, J.neckP, 0.5), Do.chestR * Do.scale], [J.headP, Do.headR * Do.scale]] : null,
      parts: under ? theirs.parts() : null,
    });
  }
  return out;
}

// --- bodies that are down ---------------------------------------------------------------------------------------
// Legacy scenes (2026-12-09): two bodies on their feet may be inside each other by at most ~10 % of the thickness of the
// thinner part; once one of them is down, by ~40 % — so the living can tread on the dead, the dead can climb over
// each other, and a mass kill can leave a real pile. A foot presses in less than a body that lies on another.
export const SINK = { up: 0.1, down: 0.4, foot: 0.25 };
/**
 * Stretches in which the clips say "this body rests on the ground" (groundK > 0.3): [{ a, b, inert }].
 * inert = nothing of its own reaches, bites or is held in that stretch (a corpse, one knocked out).
 */
export function downSpans(track) {
  if (track._down) return track._down;
  const out = [];
  let open = null;
  const n = Math.ceil(track.duration * 30);
  for (let j = 0; j <= n; j++) {
    const t = Math.min(track.duration, j / 30);
    if (preIKPose(track, t).n.groundK > 0.3) {
      if (!open) out.push((open = { a: t, b: t }));
      else open.b = t;
    } else open = null;
  }
  // (wave 4: a body that rides another — carried, dragged — is nobody's ground or obstacle while it rides: `spec.ride`)
  const busy = [...track.reach.filter((r) => !(r.target && r.target.actor === track.id)), ...track.bite, ...track.struts, ...((track.spec && track.spec.ride) || [])];
  for (const I of out) {
    I.inert = track.inertOk && !busy.some((w) => w.t0 < I.b && (w.t1 ?? Infinity) > I.a);
    // `rest`: the moment it has come to lie (fully on the ground, no longer travelling)
    I.rest = I.b;
    for (let t = I.a; t <= I.b; t += 1 / 30) {
      const r0 = rootAt(track, Math.max(0, t - 1 / 30)), r1 = rootAt(track, t);
      if (preIKPose(track, t).n.groundK > 0.97 && Math.hypot(r1.x - r0.x, r1.z - r0.z) < 0.002) {
        I.rest = t;
        break;
      }
    }
  }
  return (track._down = out);
}
/** The stretch in which this body lies inert at t (or null). */
export function inertSpan(track, t) {
  for (const I of downSpans(track)) if (I.inert && t >= I.a - 1 / 30 && t <= I.b + 1 / 30) return I;
  return null;
}
/** How this body lies once it has come to rest (its own clips, no other body): what step 1d lays onto the pile. */
function lieSnapshot(track, t) {
  const D = track.dims;
  const J = worldJoints(track, evalTrack(track, t, { noReach: true, noBite: true, alone: true }));
  const chest = midOf(J.chestP, J.neckP, 0.5);
  const sx = chest.x - J.pelvisP.x, sz = chest.z - J.pelvisP.z, flat = Math.max(1e-3, Math.hypot(sx, sz));
  const ux = sx / flat, uz = sz / flat;
  const along = (v) => (v.x - J.pelvisP.x) * ux + (v.z - J.pelvisP.z) * uz;
  return {
    pelvis: J.pelvisP, chest, head: J.headP, flat, ux, uz, toHead: Math.max(flat, Math.abs(along(J.headP))),
    lieK: smooth01((flat / Math.max(1e-3, chest.distanceTo(J.pelvisP)) - 0.45) / 0.3),
    ends: [["anL", "hipL", "pelvisQ", D.limbR], ["anR", "hipR", "pelvisQ", D.limbR], ["haL", "shL", "chestQ", D.handR], ["haR", "shR", "chestQ", D.handR]].map(([end, rootKey, parent, r]) => {
      const E = J[end + "P"], R0 = J[rootKey + "P"], d = E.clone().sub(R0);
      return { rootKey, parent, r, E, d, rho: Math.max(1e-3, d.length()), hl: Math.hypot(d.x, d.z), alongE: along(E), alongR: along(R0), rootY: R0.y };
    }),
  };
}
/** The parts of a body that others can lie or stand on (world): [[a, b, radius]] — capsules; a ball has a === b. */
function bodyParts(J) {
  const D = J._dims, s = D.scale;
  return [
    [J.pelvisP, midOf(J.chestP, J.neckP, 0.5), (D.pelvisR + D.chestR) * 0.5 * s], [J.headP, J.headP, D.headR * s],
    [J.hipLP, J.knLP, D.limbR * s], [J.knLP, J.anLP, D.limbR * s], [J.hipRP, J.knRP, D.limbR * s], [J.knRP, J.anRP, D.limbR * s],
    // (arms and hands too, for FEET: a foot that comes down on an arm stands on it, it does not pass through it. A body
    // that lies down does not count them — an arm that sticks up out of a pile would carry the next body on its hand)
    [J.shLP, J.elLP, D.limbR * s, true], [J.elLP, J.haLP, D.limbR * s, true], [J.haLP, J.haLP, D.handR * s, true],
    [J.shRP, J.elRP, D.limbR * s, true], [J.elRP, J.haRP, D.limbR * s, true], [J.haRP, J.haRP, D.handR * s, true],
  ];
}
/**
 * How high the centre of a ball of radius r must be at (x, z) to rest on the bodies under it, pressed in by `sink`
 * of the thinner of the two (world metres; 0 = nothing there). A body that is still going down counts by its `ground`.
 */
function restHeight(x, z, r, under, sink, floor = 0, cap = Infinity, spread = 1, full = false) {
  let top = floor;
  for (const b of under) {
    if (b.ground <= 0) continue;
    for (const [pa, pb, R, arm] of b.parts) {
      if (arm && full) continue;
      const ux = pb.x - pa.x, uz = pb.z - pa.z, L2 = ux * ux + uz * uz;
      const k = L2 > 1e-8 ? clamp(((x - pa.x) * ux + (z - pa.z) * uz) / L2, 0, 1) : 0;
      const S = r + R - (b.allowance ?? sink) * 2 * Math.min(r, R);
      // (`spread` > 1: the same height over a wider foot — a gentler slope for a foot that slides across)
      const u2 = ((x - pa.x - ux * k) ** 2 + (z - pa.z - uz * k) ** 2) / (S * S * spread * spread);
      if (u2 >= 1) continue;
      // (a dome, not the ball itself: a ball has a wall at its rim — a foot that reaches it would jump up in one frame)
      // (`full`: for a body that lies on it — close to the ball itself; a foot gets the gentler dome)
      const rim = full ? 1 - smooth01((Math.sqrt(u2) - 0.75) / 0.25) : 1 - smooth01((Math.sqrt(u2) - 0.55) / 0.45);
      top = Math.max(top, lerp(floor, Math.min(cap, lerp(pa.y, pb.y, k) * rim + S * (full ? 1 - u2 * u2 : 1 - u2)), b.ground));
    }
  }
  return top;
}
const ownSpheres = (F, D, root, withPelvis = true) => {
  const list = [[midOf(F.chestP, F.neckP, 0.5), D.chestR], [F.headP, D.headR]];
  if (withPelvis) list.push([F.pelvisP, D.pelvisR]);
  return list.map(([c, r]) => [toWorld(root, D, c), r * D.scale]);
};
/** How deep this body's chest / head sit inside the bodies near it (m, 0 = clear). */
function deepestInside(F, D, root, bodies) {
  let deep = 0;
  const mine = ownSpheres(F, D, root, false);
  for (const b of bodies) if (b.spheres) for (const [pa, ra] of mine) for (const [pb, rb] of b.spheres) deep = Math.max(deep, ra + rb - pa.distanceTo(pb));
  return deep;
}
const actorPosOf = (track, id, t) => (track.actorPos ? track.actorPos(id, t) : null);
/**
 * The move (world) that takes this body's torso and head out of the bodies near it. Sideways, away from the other
 * (over a body that rests on the ground also upward). `share`: how much of an overlap is this body's to solve —
 * all of it against a body whose final pose it sees or that lies still, half against one that will give way too,
 * all of it again while it is the one that drives in (a bite).
 */
function apartShift(F, D, root, bodies, drive, myRest = 0, contactBalance = false) {
  const shift = new V3();
  const mine = ownSpheres(F, D, root);
  for (const b of bodies) {
    const share = (b.firm ? 1 : lerp(Math.max(0.5, drive), 1, b.rest)) * (b.apartK ?? 1);
    if (share <= 0) continue;
    // (how far two parts may be inside each other: ~10 % of the thinner one on their feet, ~40 % once one is down)
    const sink = b.allowance ?? lerp(SINK.up, SINK.down, Math.max(b.rest, myRest));
    // (a strut is one pair of its own: the held spot against the holder's shoulder)
    const pairs = b.strut ? [[b.strut[0], 0, b.strut[1], b.strut[2]]] : mine.flatMap(([pa, ra]) => b.spheres.map(([pb, rb]) => [pa, ra, pb, rb]));
    for (const [pa, ra, pb, rb] of pairs) {
      const c = pa.clone().add(shift).sub(pb);
      // (a soft skin: it starts to give way 4 cm before the touch, so the meeting is not a jolt)
      const soft = 0.04;
      // Soft tissue can compress. Head shells retain their full radius.
      const heads = contactBalance && !b.strut && pa === mine[1][0] && pb === b.spheres[2][0];
      const touch = ra + rb - (heads ? 0 : sink * 2 * Math.min(ra, rb));
      const gap = c.length() - touch;
      if (gap >= soft) continue;
      const R = touch + soft * Math.exp((gap - soft) / soft);
      const h = new V3(c.x, Math.max(0, c.y) * b.rest, c.z);
      if (h.length() < 0.03) h.set(root.x - b.root.x, 0, root.z - b.root.z);
      if (h.lengthSq() < 1e-8) continue;
      h.normalize();
      const ch = c.dot(h);
      const response = heads || b.allowance != null ? 1 - (1-share) ** 2 : share;
      shift.addScaledVector(h, (-ch + Math.sqrt(Math.max(0, ch * ch - (c.lengthSq() - R * R)))) * response);
    }
  }
  if (shift.length() > 0.4) shift.setLength(0.4);
  return shift;
}

function evalTrackNow(track, t, opt) {
  const D = track.dims;
  const root = rootAt(track, t);
  const P = preIKPose(track, t);
  if (track.rides) rideAttach(track, t, root, P); // (wave 4: a carried body hangs on its carrier — motion-carry.js)
  const gk = clamp(P.n.groundK, 0, 1);

  // 1) the body and the ground: nothing sinks into it, a body that lies down rests on it
  let F = fkPose(P, D);
  const ankle0 = { L: F.anLP.clone(), R: F.anRP.clone() }; // (as the clips give them, before any corrector)
  let ankleBefore = null;
  if (P._rideFloor == null) {
    const torso = bodyClearance(F, D, ["pelvis", "belly", "chest"]);
    const knees = bodyClearance(F, D, ["kneeL", "kneeR"]);
    // under the ground: lifted out (a kneeling figure is carried by its knees); over it: lowered as the clip
    // says "resting" (groundK -> 1)
    const liftK = Math.max(0, -knees.min) * (1 - gk);
    const lift = Math.max(0, -torso.min, liftK);
    // (the settling fades out as the knees start to carry the body, so the two never fight)
    const settle = gk > 0 && torso.min > 0 ? torso.min * gk * gk * (1 - Math.min(1, liftK / 0.02)) : 0;
    P.pos.pelvisPos.y += lift - settle;
    if (lift > 0 || settle > 0) F = fkPose(P, D);
    // the head is a big ball: where it would sink, the spine arches until it rests on the ground
    if (F.headP.y < D.headR) {
      archHeadOut(P, D);
      F = fkPose(P, D);
      if (F.headP.y < D.headR) {
        P.pos.pelvisPos.y += D.headR - F.headP.y;
        F = fkPose(P, D);
      }
    }
  }

  // 1a) bodies on the ground are ground: who lies inert near this one (read once, used by the steps below)
  const upK = 1 - smooth01((gk - 0.3) / 0.4);
  const bodies = nearBodies(track, t, root, opt, upK);
  const under = bodies.filter((b) => b.under);
  const footBall = D.ankleH * D.scale;
  // how far over the floor a foot stands at a spot (figure units)
  // (nobody steps up onto a head: under a foot a body is never higher than a chest is thick)
  // (wave 5: plus the terrain of this actor — treads of a flight of stairs — over the root, motion-terrain.js)
  const terr = !!track.terrain;
  const heightAt = (x, z, spread = 1) => (under.length ? Math.max(0, restHeight(x, z, footBall, under, SINK.foot, footBall, footBall + 2.2 * D.chestR * D.scale, spread) - footBall) / D.scale : 0) + (terr ? terrainRel(track, root, x, z, spread) : 0);
  // what a foot stands on, or is on its way to between two stands: { base, bump } (a step up clears the edge)
  // (a body that is going down for good — the clip it is in ends on the ground — stops looking for footing as it falls:
  // its free feet no longer climb what they slide across; what it stood on still carries it until it lies)
  let falling = 0;
  if (under.length) for (const a of activeAt(track.segs, t)) {
    const c = a.seg.clip;
    if (c.kind === "cycle" || c.cyclic) continue;
    if (c._endsDown == null) c._endsDown = sampleClip(c, 1).n.groundK > 0.5;
    if (c._endsDown) falling = Math.max(falling, a.e * smooth01(segU(track, a.seg, t) / 0.35));
  }
  const footGround = (foot) => {
    if ((!under.length && !terr) || gk >= 1) return { base: 0, bump: 0, on: 0 };
    let prev = null, next = null;
    for (const I of track.locks[foot]) {
      if (I.ta <= t) prev = I;
      else {
        next = I;
        break;
      }
    }
    // (`on`: this foot is stepping — it stands, or stood / will stand within a moment; the feet of a body that is
    // thrown or falls are not looking for ground)
    const since = prev ? Math.max(0, t - prev.tb) : Infinity, until = next ? next.ta - t : Infinity;
    const on = 1 - smooth01((Math.min(since, until) - 0.3) / 0.3);
    const hp = prev ? heightAt(prev.x, prev.z) : 0;
    if (prev && (t <= prev.tb || !next)) return { base: hp * on, bump: 0, on };
    const hn = next ? heightAt(next.x, next.z) : 0;
    if (!prev && track.terrain?.flights.length) {
      const at = toWorld(root, D, F["an" + foot + "P"]);
      return { base: lerp(heightAt(at.x, at.z), hn, on), bump: 0, on: 1 };
    }
    if (!prev) return { base: hn * on, bump: 0, on };
    const s = clamp((t - prev.tb) / Math.max(1e-4, next.ta - prev.tb), 0, 1);
    // on the way from one stand to the next the foot is carried over whatever lies between them
    let over = Math.max(hp, hn);
    for (const k of [0.2, 0.35, 0.5, 0.65, 0.8]) over = Math.max(over, heightAt(lerp(prev.x, next.x, k), lerp(prev.z, next.z, k)));
    const base = lerp(hp, hn, smooth01(s));
    const arc = smooth01(s / 0.3) * smooth01((1 - s) / 0.3);
    return { base: base * on, bump: Math.max(0, (over + (over > 0.01 ? 0.03 : 0) - base) * arc) * on, on };
  };
  const ground = { L: footGround("L"), R: footGround("R") };
  if (ground.L.base + ground.R.base > 1e-5) {
    // the hips ride half-way between what the two feet stand on (a planted leg that cannot reach pulls them down again)
    P.pos.pelvisPos.y += 0.5 * (ground.L.base + ground.R.base) * (1 - gk);
    F = fkPose(P, D);
  }

  // 1b) bite: the hips and the torso go for the prey — before the feet are pinned (the face is turned onto it in step 5)
  let biting = null;
  // which level of the other bodies this evaluation may read (see compileSceneTracks): a final one reads final /
  // provisional bodies, a provisional one reads raw bodies, a raw one (no reaches — but WITH its bite, so that the
  // hands that push a biter find it where it really is) reads bare bodies, a bare one reads nobody
  const see = opt.noReach ? "bare" : !!opt.pre;
  if (track.bite.length && !opt.noBite) {
    for (const b of track.bite) {
      const w = windowWeight(b, t);
      if (w <= 0) continue;
      const world = biteTarget(track, b, t, toWorld(root, D, F.headP), see);
      if (!world) continue;
      const centre = toFigure(root, D, world.point);
      // the face stops AT the prey: its own head keeps its radius (+ the prey's) away from the centre of what it bites
      // (it comes at it from its own side, level with it or a little above — not from underneath)
      const back = new V3(F.pelvisP.x - centre.x, 0, F.pelvisP.z - centre.z);
      if (back.lengthSq() > 1e-6) back.normalize();
      back.y = 0.3;
      const T = centre.clone().addScaledVector(back.normalize(), world.radius / D.scale + D.headR * 1.05);
      // hips: a little toward it, and down for something low (a leg, a body on the ground)
      const flat = new V3(T.x - F.pelvisP.x, 0, T.z - F.pelvisP.z);
      const far = flat.length();
      // (the hips keep a torso's length from the bite: closer than that and the head would shoot past it)
      const torso = D.spineLen + D.chestH + D.headUp;
      const need = Math.sqrt(Math.max(0, torso * torso - Math.min(torso, Math.abs(T.y - F.pelvisP.y)) ** 2));
      if (far > 1e-4) P.pos.pelvisPos.addScaledVector(flat.multiplyScalar(1 / far), clamp(far - need, -0.3, 0.12) * w);
      P.pos.pelvisPos.y -= clamp((0.95 - T.y) * 0.5, 0, 0.42) * (b.crouch ?? 1) * w;
      F = fkPose(P, D);
      // torso: along the line from the hips to the bite, so the head leads and arrives first — never a bow away from it
      const d0 = F.neckP.clone().sub(F.pelvisP).normalize();
      const to = T.clone().sub(F.pelvisP);
      if (to.length() > 0.3) {
        const q = new Q4().setFromUnitVectors(d0, to.normalize());
        const ang = 2 * Math.acos(clamp(q.w, -1, 1));
        const k = w * 0.9 * Math.min(1, 1.15 / Math.max(ang, 1e-4));
        const turn = new Q4().slerp(q, k);
        P.q.lowSpineRot = F.pelvisQ.clone().invert().multiply(turn).multiply(F.pelvisQ).multiply(P.q.lowSpineRot);
        F = fkPose(P, D);
      }
      biting = { w, world: world.point, radius: world.radius };
    }
  }

  // (a bite at something low must not push its own head into the ground)
  if (biting && F.headP.y < D.headR) {
    P.pos.pelvisPos.y += D.headR - F.headP.y;
    F = fkPose(P, D);
  }

  // 1c) two bodies never share a place: the torso and the head give way before the feet are pinned
  // (a body that rests on the ground stays where it lies: the others go round it)
  // an arm that holds this body off is a strut: the spot it holds cannot come closer to the holder's shoulder than
  // most of that arm's length (the one who is held strains against it — it does not walk through it)
  if (!opt.noReach && upK > 0 && track.struts.length && track.actorJoints) {
    for (const st of track.struts) {
      const w = windowWeight(st, t);
      if (w <= 0) continue;
      const J = track.actorJoints(st.by, t, !!opt.pre);
      if (!J) continue;
      const [key, rad] = POINTS[st.point] || POINTS.chest;
      const mine = toWorld(root, D, key === "chestMid" ? midOf(F.chestP, F.neckP, 0.5) : F[key]);
      const Dj = J._dims;
      const keep = ((Dj.arm1 + Dj.arm2) * (st.stiff ?? 0.84) * Dj.scale + D[rad] * D.scale) * w;
      bodies.push({ root: actorPosOf(track, st.by, t) || root, rest: 0, firm: true, apartK: upK, strut: [mine, J["sh" + (st.limb.endsWith("L") ? "L" : "R") + "P"], keep] });
    }
  }
  if (bodies.some((b) => b.apartK > 0)) {
    const sh = apartShift(F, D, root, bodies, biting ? biting.w : 0, 1 - upK, track.spec.contactBalance);
    if (sh.lengthSq() > 1e-10) {
      const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
      P.pos.pelvisPos.x += (sh.x * c - sh.z * s) / D.scale;
      P.pos.pelvisPos.y += sh.y / D.scale;
      P.pos.pelvisPos.z += (sh.x * s + sh.z * c) / D.scale;
      F = fkPose(P, D);
    }
  }

  // 1d) a body that goes down where others lie comes to rest ON them, pressed in by ~40 % of the thinner part: the
  // hips and the chest each find their height, the torso tilts between them, arms and legs hang down to whatever is
  // under them. Straight up and down only — a pile grows upward, nobody is shoved aside.
  const lying = track.downOf ? inertSpan(track, t) : null;
  if (under.length && upK < 1 && lying) {
    // (over a third of a second, never faster — some falls say "on the ground" from one frame to the next)
    const w = Math.min(1 - upK, smooth01((t - lying.a + 1 / 30) / 0.3));
    // (worked out for the pose it comes to REST in, once: while it falls it only blends toward that — a body that
    // drops across other bodies is not thrown about by every edge it passes)
    const lie = (lying.lie ||= lieSnapshot(track, lying.rest));
    const top = (wp, r) => restHeight(wp.x, wp.z, r * D.scale, under, SINK.down, 0, Infinity, 1, true);
    const Lp = Math.max(0, top(lie.pelvis, D.pelvisR) - lie.pelvis.y);
    const Lc = Math.max(0, top(lie.chest, D.chestR) - lie.chest.y);
    const Lh = Math.max(0, top(lie.head, D.headR) - lie.head.y);
    // (lying: the torso turns about the hips so that chest and head each get the height they need; not lying — it
    // sits, it kneels —: the whole body is carried)
    // (it tilts only a little — a body propped up at 40 degrees sits, it does not lie: what the tilt cannot give is
    // given to the whole body, which then lies across what is under it)
    const tilt = clamp(Math.max((Lc - Lp) / lie.flat, (Lh - Lp) / lie.toHead), -0.4, 0.32) * lie.lieK;
    const up = lerp(Math.max(Lp, Lc, Lh), Lp + Math.max(0, Lc - Lp - tilt * lie.flat, Lh - Lp - tilt * lie.toHead), lie.lieK);
    const c = Math.cos(root.yaw), sn = Math.sin(root.yaw);
    const toFig = (x, z) => new V3(x * c - z * sn, 0, x * sn + z * c);
    P.pos.pelvisPos.y += (up * w) / D.scale;
    if (Math.abs(tilt) > 1e-4) P.q.pelvisRot = new Q4().setFromAxisAngle(toFig(-lie.uz, lie.ux), tilt * w).multiply(P.q.pelvisRot);
    F = fkPose(P, D);
    // arms and legs: each end goes back to the height its clip gave it (the ground), or onto what lies under it
    for (const e of lie.ends) {
      const k = smooth01((e.hl / e.rho - 0.25) / 0.3);
      if (k <= 0) continue;
      const rootY = e.rootY + up + tilt * e.alongR, floatY = e.E.y + up + tilt * e.alongE;
      const want = Math.max(e.E.y, top(e.E, e.r));
      const turn = clamp(Math.asin(clamp((want - rootY) / e.rho, -1, 1)) - Math.asin(clamp((floatY - rootY) / e.rho, -1, 1)), -1.1, 1.1) * w * k;
      if (Math.abs(turn) < 1e-4) continue;
      const q = new Q4().setFromAxisAngle(toFig(-e.d.z / e.hl, e.d.x / e.hl), turn).multiply(F[e.rootKey + "Q"]);
      P.q[e.rootKey] = F[e.parent].clone().invert().multiply(q);
    }
    F = fkPose(P, D);
    if (F.headP.y < D.headR) {
      P.pos.pelvisPos.y += D.headR - F.headP.y;
      F = fkPose(P, D);
    }
  }

  // 2) feet: planted feet are pinned to their spot, no foot goes under the ground
  const feet = {};
  const goals = {};
  for (const foot of ["L", "R"]) {
    const free = F["an" + foot + "P"];
    const py = footPitchYaw(F["ft" + foot + "Q"]);
    const goal = { pos: free.clone(), pitch: py.pitch, yawAdd: 0, w: 0, authored: P.n["ankle" + foot] };
    // (a foot on its way onto / off a body on the ground is carried up and over its edge)
    // (the hips carried it half of the way already — step 1a)
    goal.pos.y += (ground[foot].base + ground[foot].bump - 0.5 * (ground.L.base + ground.R.base)) * (1 - gk);
    if (gk < 1) {
      const kf = Z_AXIS.clone().applyQuaternion(F["hip" + foot + "Q"]);
      const kneeYaw = Math.atan2(kf.x, kf.z);
      const yawFree = root.yaw + kneeYaw + wrapPi(py.yaw - kneeYaw) * smooth01((py.flat - 0.1) / 0.55);
      for (const { I, J, s, w: w0 } of lockAt(track, foot, t)) {
        const w = w0 * (1 - gk);
        if (J) {
          // a settling step between two spots
          const ss = smooth01(s);
          const a = toFigure(root, D, new V3(lerp(I.x, J.x, ss), 0, lerp(I.z, J.z, ss)));
          const lift = clamp(Math.hypot(J.x - I.x, J.z - I.z) * 0.3, 0.025, 0.09) / D.scale;
          goal.pos.x = lerp(goal.pos.x, a.x, w);
          goal.pos.z = lerp(goal.pos.z, a.z, w);
          goal.pos.y = lerp(goal.pos.y, D.ankleH + lerp(heightAt(I.x, I.z), heightAt(J.x, J.z), ss) + lift * Math.sin(Math.PI * s), w);
          const spJ = terr ? lerp(terrainPitch(track, I.x, I.z, I.yaw), terrainPitch(track, J.x, J.z, J.yaw), ss) : 0;
          goal.pitch = lerp(goal.pitch, spJ + 0.22 * Math.sin(Math.PI * s), w);
          goal.yawAdd = wrapPi(I.yaw + wrapPi(J.yaw - I.yaw) * ss - yawFree) * w;
          goal.w = Math.max(goal.w, w);
          goal.stepping = true;
          continue;
        }
        const a = toFigure(root, D, new V3(I.x, 0, I.z));
        // on the way between two spots the foot is carried, not dragged
        const lift = Math.min(0.07, Math.hypot(goal.pos.x - a.x, goal.pos.z - a.z) * 0.3) * 4 * w * (1 - w);
        // Move over the tread before lowering the heel past the previous step.
        const across = track.terrain?.flights.length ? smooth01(w / 0.78) : w;
        goal.pos.x = lerp(goal.pos.x, a.x, across);
        goal.pos.z = lerp(goal.pos.z, a.z, across);
        goal.pos.y = lerp(goal.pos.y, D.ankleH + heightAt(I.x, I.z), w) + lift;
        const spI = terr ? terrainPitch(track, I.x, I.z, I.yaw) : 0;
        goal.pitch = lerp(goal.pitch, spI, w);
        goal.yawAdd = lerp(goal.yawAdd, wrapPi(I.yaw - yawFree), w);
        goal.w = Math.max(goal.w, w);
      }
    }
    // a foot that a change of stance carries along the ground (no gait, no pin) is lifted, not dragged
    if (gk < 1 && goal.w < 1 && ankle0[foot].y < D.ankleH + 0.07) {
      // (only while one stance fades into another: inside a clip the feet are the clip's own business)
      const act = activeAt(track.segs, t);
      const top = act.reduce((m, a) => Math.max(m, a.e), 0);
      const still = act.some((a) => a.seg.clip.kind !== "cycle") ? clamp(4 * top * (1 - top), 0, 1) : 0;
      if (still > 0.01) {
        if (!ankleBefore) {
          const tb = Math.max(0, t - 1 / 60);
          const Fb = fkPose(preIKPose(track, tb), D), rb = rootAt(track, tb);
          ankleBefore = { L: toWorld(rb, D, Fb.anLP), R: toWorld(rb, D, Fb.anRP), dt: Math.max(1e-4, t - tb) };
        }
        const now = toWorld(root, D, ankle0[foot]);
        const v = Math.hypot(now.x - ankleBefore[foot].x, now.z - ankleBefore[foot].z) / ankleBefore.dt;
        const low = 1 - smooth01((ankle0[foot].y - D.ankleH - 0.02) / 0.05);
        const lift = (clamp((v - 0.35) * 0.04, 0, 0.055) * low * still * (1 - goal.w)) / D.scale;
        goal.pos.y += lift;
        if (track.spec.contactBalance && !terr && P._rideFloor == null)
          goal.pos.y = Math.max(goal.pos.y, D.ankleH + lift * (1-gk));
      }
    }
    const pivot = !terr && !gk && P._rideFloor == null &&
      (track.zombie ? departureFoot(track, foot, t) : turnStep(track.turns, foot, t));
    if (pivot) {
      const step = toFigure(root, D, new V3(pivot.x, 0, pivot.z)), w = pivot.w;
      goal.pos.x = lerp(goal.pos.x, step.x, w);
      goal.pos.z = lerp(goal.pos.z, step.z, w);
      goal.pos.y = lerp(goal.pos.y, pivot.height + heightAt(pivot.x,pivot.z), w);
      goal.pitch = lerp(goal.pitch, 0, w);
      goal.yawAdd = lerp(goal.yawAdd, wrapPi(pivot.yaw-root.yaw-py.yaw), w);
      goal.w = Math.max(goal.w,w);
      if (w > .5) goal.stepping = pivot.swing;
    }
    goal.surface = P._rideFloor ?? 0;
    if ((under.length || terr) && gk < 1) {
      const wp = toWorld(root, D, goal.pos);
      const on = (1 - gk) * (1 - falling);
      // Tread locks already include the complete shoe. Fade out the swing's
      // riser clearance on landing or it lifts a planted heel one step too high.
      const swingFloor = heightAt(wp.x, wp.z, 1.8);
      const localFloor = track.terrain?.flights.length && !goal.stepping
        ? lerp(swingFloor, heightAt(wp.x, wp.z), smooth01((goal.w - 0.65) / 0.35))
        : swingFloor;
      goal.surface += localFloor * (track.terrain?.flights.length ? 1 : ground[foot].on) * on;
      if (terr && on > 0 && P._rideFloor == null && (track.terrain.slopes?.length || track.terrain.surfaceAt)) {
        // A long swing may be outside both lock windows. The ramp is still solid.
        goal.surface = Math.max(goal.surface, terrainRel(track, root, wp.x, wp.z) * on);
        const slope = yaw => Math.tan(terrainPitch(track, wp.x, wp.z, yaw + root.yaw)) * on;
        goal.normal = new V3(slope(Math.PI / 2), 1, slope(0));
      }
    }
    const floor = goal.surface + (goal.normal ? D.ankleH : lerp(ankleFloorHeight(D, goal.pitch), D.ankleH * 0.9, gk));
    if (goal.pos.y < floor) goal.pos.y = floor;
    goals[foot] = goal;
  }
  // the pelvis comes down as far as a planted leg needs to reach its spot
  if (gk < 1) {
    const maxR = 2 * D.legLen * 0.998;
    let drop = 0;
    for (const foot of ["L", "R"]) {
      const g = goals[foot];
      if (g.w <= 0) continue;
      const hip = F["hip" + foot + "P"];
      const r = Math.hypot(g.pos.x - hip.x, g.pos.z - hip.z);
      const allowed = g.pos.y + Math.sqrt(Math.max(0, maxR * maxR - r * r));
      drop = Math.max(drop, Math.max(0, hip.y - allowed) * g.w);
    }
    if (drop > 0) {
      P.pos.pelvisPos.y -= drop;
      F = fkPose(P, D);
    }
  }
  const pelvisInv = F.pelvisQ.clone().invert();
  for (const foot of ["L", "R"]) {
    const g = goals[foot];
    const hipQ0 = F["hip" + foot + "Q"];
    const pole = Z_AXIS.clone().applyQuaternion(hipQ0);
    if (g.yawAdd !== 0) pole.applyAxisAngle(Y_AXIS, g.yawAdd);
    const sol = solveFoot(D, F["hip" + foot + "P"], g, pole, gk);
    P.q["hip" + foot] = pelvisInv.clone().multiply(sol.q);
    P.n["knee" + foot] = sol.knee;
    P.n["ankle" + foot] = sol.angle;
    P.n["ankleRoll" + foot] = sol.roll;
    feet[foot] = { planted: g.w > 0.5 && !g.stepping, w: g.stepping ? 0.5 : g.w, stepping: !!g.stepping };
  }

  // 3) weapon: aim, kick, both hands on it
  let weapon = null;
  F = fkPose(P, D);
  // (windows in start order, each later one taking the aim over as it fades in: a switch of target swings the gun across,
  // it never drops between the two — compileTrack runs back-to-back windows into each other, `chainAim`)
  let aimW = 0, aimT = null;
  for (const a of track.aim) {
    const w = windowWeight(a, t);
    if (w <= 0) continue;
    const T = resolveTarget(track, a.target, t);
    if (!T) continue;
    aimT = aimT ? aimT.lerp(T, w) : T;
    aimW = Math.max(aimW, w);
  }
  const aimFig = aimT ? toFigure(root, D, aimT) : null;
  if (aimFig && aimW > 0) {
    // the torso turns most of the way toward the target; the weapon frame takes the rest
    const from = F.neckP;
    const yawT = Math.atan2(aimFig.x - from.x, aimFig.z - from.z);
    const fwd = Z_AXIS.clone().applyQuaternion(F.chestQ);
    const dyaw = clamp(wrapPi(yawT - Math.atan2(fwd.x, fwd.z)), -1.1, 1.1) * aimW;
    const turn = (key, parentQ, share) => {
      const inv = parentQ.clone().invert();
      P.q[key] = inv.multiply(ry(dyaw * share)).multiply(parentQ).multiply(P.q[key]);
    };
    turn("lowSpineRot", F.pelvisQ, 0.35);
    F = fkPose(P, D);
    turn("upChestRot", F.spineQ, 0.45);
    F = fkPose(P, D);
  }
  if (track.weapon) {
    const W = track.weapon;
    const k = clamp(P.n.wpnK, 0, 1);
    let wq = P.q.wpnRot.clone();
    let wp = P.pos.wpnPos.clone();
    if (aimFig && aimW > 0) {
      const pivot = W.eye;
      const want = aimFig.clone().sub(pivot.clone().applyQuaternion(F.chestQ).add(F.chestP)).applyQuaternion(F.chestQ.clone().invert()).normalize();
      const have = Z_AXIS.clone().applyQuaternion(wq);
      const dq = new Q4().slerp(new Q4().setFromUnitVectors(have, want), aimW);
      wq = dq.clone().multiply(wq);
      wp = wp.sub(pivot).applyQuaternion(dq).add(pivot);
      // turned about the eye, the fore-end can swing out of the support hand's reach (the bladed stance, a target off to
      // the side: up to 7 cm past a straight arm) — the gun comes in toward that shoulder until the hand holds it again
      if (W.gripL && k * clamp(P.n.suppK, 0, 1) > 0.001) {
        const gripC = W.gripL.clone().applyQuaternion(wq).add(wp);
        const shC = F.shLP.clone().sub(F.chestP).applyQuaternion(F.chestQ.clone().invert());
        const d = gripC.distanceTo(shC), lim = AIM_REACH * (D.arm1 + D.arm2);
        if (d > lim) wp.add(shC.sub(gripC).multiplyScalar(((d - lim) / d) * aimW));
      }
    }
    // (the support hand rides the kick but lets the gun slide back through it: a straight-ish arm would fold in one frame)
    const wpRest = wp.clone();
    const rc = recoilAt(track, t);
    if (rc !== 0) {
      wp.add(new V3(0, 0.012 * rc, -0.05 * rc * W.push).applyQuaternion(wq));
      wq.multiply(rx(-0.2 * rc * W.kick));
    }
    // the cheek weld under an aim (any target, gait or kick): the stock (+ receiver top, a capsule) rests 4 mm off the
    // head sphere, never in it — the gun slides along the head's normal (toward it by 1.5 cm at most, out as far as it must)
    if (W.weld && aimW > 0) {
      const l = F.headP.clone().sub(F.chestP).applyQuaternion(F.chestQ.clone().invert()).sub(wp).applyQuaternion(wq.clone().invert());
      const z = clamp(l.z, -0.3, 0.2), n = l.sub(new V3(0, Math.min(0.016, -0.014 + (z + 0.3) * 0.13), z)), gap = n.length() - D.headR - 0.035;
      const dv = n.normalize().applyQuaternion(wq).multiplyScalar(-clamp(0.004 - gap, -0.015, 0.08) * aimW);
      wp.add(dv); wpRest.add(dv);
    }
    weapon = { pos: wp, q: wq, k };
    const wqF = F.chestQ.clone().multiply(wq);
    const wpF = wp.clone().applyQuaternion(F.chestQ).add(F.chestP);
    const wpSupF = wpRest.lerp(wp, SUPPORT_PUSH).applyQuaternion(F.chestQ).add(F.chestP);
    const chestInv = F.chestQ.clone().invert();
    const arm = (s, grip, handQ, kk) => {
      if (kk <= 0.001) return;
      const sh = F["sh" + s + "P"];
      const target = grip.clone().applyQuaternion(wqF).add(s === "L" ? wpSupF : wpF);
      const pole = F["el" + s + "P"].clone().sub(sh);
      const sol = solveArm(sh, target, pole, D.arm1, D.arm2);
      P.q["sh" + s] = P.q["sh" + s].clone().slerp(chestInv.clone().multiply(sol.q), kk);
      P.n["el" + s] = lerp(P.n["el" + s], sol.elbow, kk);
      const foreQ = F.chestQ.clone().multiply(P.q["sh" + s]).multiply(rx(P.n["el" + s]));
      P.q["wrist" + s] = P.q["wrist" + s].clone().slerp(foreQ.invert().multiply(wqF.clone().multiply(handQ)), kk);
    };
    if (k > 0.001) {
      arm("R", W.gripR, HAND_ON_WPN, k);
      arm("L", W.gripL, W.handL, k * clamp(P.n.suppK, 0, 1));
      F = fkPose(P, D);
    }
  }

  // 3b) reach: a hand or a foot on a point of the world / of another body
  const reaching = {};
  let reachHands = null;
  if (track.searches && !opt.noReach)
    F = scratchDoor(track,t,root,P,F,reaching,toFigure,toWorld);
  if (track.reach.length && !opt.noReach) {
    // a hand on the actor's OWN body (the second hand on a bat) comes last and follows the body as it is by then
    const own = (rc) => !!(rc.target && rc.target.actor && rc.target.actor === track.id);
    const ordered = [...track.reach.filter((rc) => !own(rc)), ...track.reach.filter(own)];
    for (const rc of ordered) {
      const w = windowWeight({ fade: 0.15, ...rc }, t) * gripWeight(track.actions, rc, t);
      if (w <= 0) continue;
      const self = own(rc);
      const selfJ = () => {
        const J = {};
        for (const [k, v] of Object.entries(F)) if (v.isVector3) J[k] = toWorld(root, D, v);
        J._F = F; J._yaw = root.yaw; J._dims = D;
        return J;
      };
      const side = rc.limb.endsWith("L") ? "L" : "R";
      const from = toWorld(root, D, F[(rc.limb.startsWith("hand") ? "sh" : "hip") + side + "P"]);
      let hit;
      if (!self && rc.target && rc.target.point === "nearest") {
        // the hands of a biter go where its mouth goes: one on either side of the spot
        if (!biting) continue;
        const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
        const o = (side === "L" ? 1 : -1) * 0.09 * D.scale;
        hit = { world: biting.world.clone().add(new V3(o * c, 0, -o * s)), surface: biting.radius };
      } else hit = reachTarget(track, rc, t, self ? selfJ() : null, from, !!opt.pre);
      if (!hit) continue;
      // `grip: <metres along the handle>` — the second hand on what the other hand holds. A handle runs through a fist
      // a little off the hand joint (GRIP, mirrored for the left hand): this hand's FIST — not its wrist — sits on the
      // handle's own line, and the hand takes the other hand's orientation (the mirrored hand closes round it from the
      // other side: palms facing).
      let gripQ = null;
      // (the scene's own second hand on a bat: a full-body clip may hold the handle elsewhere — `grip` on the clip, a
      //  shaft held crosswise — blended by the clips' shares; clips without it leave the grip as it was)
      const gripAlong = (r) => {
        if (!r.clipGrip) return r.grip;
        const act = activeAt(track.segs, t);
        if (!act.some((a) => a.seg.clip && a.seg.clip.grip != null)) return r.grip;
        let g = 0, sw = 0;
        for (const a of act) {
          g += a.e * (a.seg.clip.grip ?? r.grip);
          sw += a.e;
        }
        return sw > 0 ? g / sw : r.grip;
      };
      const gripSpot = () => {
        const o = side === "L" ? "R" : "L";
        const qO = F["ha" + o + "Q"];
        const onAxis = F["ha" + o + "P"].clone().add(new V3(o === "R" ? GRIP.x : -GRIP.x, GRIP.y, gripAlong(rc)).applyQuaternion(qO));
        gripQ = qO.clone();
        return { world: toWorld(root, D, onAxis.sub(new V3(side === "R" ? GRIP.x : -GRIP.x, GRIP.y, 0).applyQuaternion(qO))), surface: 0 };
      };
      const gripping = self && rc.grip != null && rc.limb.startsWith("hand");
      if (gripping) hit = gripSpot();
      if (self && rc.limb.startsWith("hand") && /^hand[LR]$/.test(rc.target.point || "") && rc.target.point !== rc.limb) {
        // both hands on one handle: where this arm is too short, the other hand comes in toward this shoulder
        const o = side === "L" ? "R" : "L";
        const sh = F["sh" + side + "P"];
        // (a soft limit: from 82 % of the arm's length on the other hand starts to come in, so the elbow never snaps straight)
        const armLen = D.arm1 + D.arm2, d0 = sh.distanceTo(toFigure(root, D, hit.world));
        const short = d0 > armLen * 0.82 ? d0 - armLen * (0.82 + 0.13 * (1 - Math.exp(-(d0 / armLen - 0.82) / 0.13))) : 0;
        if (short > 0) {
          const hand = F["ha" + o + "P"], handQ = F["ha" + o + "Q"].clone(), shO = F["sh" + o + "P"];
          const goal = hand.clone().add(sh.clone().sub(hand).setLength(Math.min(short, 0.3) * w));
          const sol = solveArm(shO, goal, F["el" + o + "P"].clone().sub(shO), D.arm1, D.arm2);
          P.q["sh" + o] = F.chestQ.clone().invert().multiply(sol.q);
          P.n["el" + o] = sol.elbow;
          // (the hand keeps its own direction: what it holds does not swing)
          P.q["wrist" + o] = sol.q.clone().multiply(rx(sol.elbow)).invert().multiply(handQ);
          F = fkPose(P, D);
          hit = gripping ? gripSpot() : reachTarget(track, rc, t, selfJ(), from, !!opt.pre);
        }
      }
      const tf = toFigure(root, D, hit.world);
      if (rc.limb.startsWith("hand")) {
        // `tip`: it is the end of what the hand holds that must arrive (a bat: [0, 0, 0.55] = 0.55 along the hand's +z).
        // The hand stops that far short of the spot, on the line from the shoulder; the wrist then lays the weapon on it.
        const spot = rc.tip ? tf.clone() : null;
        let sh = F["sh" + side + "P"];
        // (`keepHand`: the hand keeps its turn against the chest — a shaft held crosswise stays crosswise as the arm reaches)
        const handRel = rc.keepHand ? F.chestQ.clone().invert().multiply(F["ha" + side + "Q"]) : null;
        if (rc.tip) {
          const line = tf.clone().sub(sh);
          const len = Math.hypot(...rc.tip);
          if (line.length() > len * 0.5) tf.addScaledVector(line.normalize(), -len * 0.92);
        }
        // the skin, not the joint's centre: the hand stops short of it, on the side it comes from
        const away = sh.clone().sub(tf);
        const surf = (rc.surface ?? hit.surface) / D.scale;
        if (away.length() > surf + 0.02) tf.add(away.normalize().multiplyScalar(surf));
        // too far for the arm: the torso leans in
        const short = sh.distanceTo(tf) - (D.arm1 + D.arm2) * 0.97;
        const lean = self ? 0 : rc.lean ?? 1;
        if (short > 0 && lean > 0) {
          const dir = tf.clone().sub(F.chestP).setY(0);
          if (dir.lengthSq() > 1e-6) {
            const axis = new V3().crossVectors(Y_AXIS, dir.normalize());
            const ang = Math.min(0.5, short / 0.45) * w * lean;
            const q0a = P.q.lowSpineRot.clone(), q0b = P.q.upChestRot.clone(), pelvisQ = F.pelvisQ;
            const leanTo = (a) => {
              P.q.lowSpineRot = pelvisQ.clone().invert().multiply(new Q4().setFromAxisAngle(axis, a * 0.4)).multiply(pelvisQ).multiply(q0a);
              F = fkPose(P, D);
              P.q.upChestRot = F.spineQ.clone().invert().multiply(new Q4().setFromAxisAngle(axis, a * 0.6)).multiply(F.spineQ).multiply(q0b);
              F = fkPose(P, D);
            };
            // (the lean stops where the chest or the head would go into the other body)
            const base = bodies.length ? Math.max(0, deepestInside(F, D, root, bodies)) + 0.002 : 0;
            leanTo(ang);
            if (bodies.length && deepestInside(F, D, root, bodies) > base) {
              let lo = 0, hi = ang;
              for (let i = 0; i < 7; i++) {
                const m = (lo + hi) / 2;
                leanTo(m);
                if (deepestInside(F, D, root, bodies) > base) hi = m;
                else lo = m;
              }
              leanTo(lo);
            }
            sh = F["sh" + side + "P"];
          }
        }
        // (the elbow keeps to where it was, pulled a little down and outward: it never flips over the top — and where that
        //  hint is nearly in line with the arm, the plane of the frames before is carried on: carriedPole)
        // (`pole`: a fixed elbow direction in the chest's frame — the hands on a two-wheeler's bars, elbows out and down,
        //  whatever the lean and the twist do to the clip's own elbow: wave 6c)
        const pole = rc.pole ? new V3(...rc.pole).applyQuaternion(F.chestQ) : carriedPole(track, rc, side, t, F, sh, tf, root);
        const sol = solveArm(sh, tf, pole, D.arm1, D.arm2);
        P.q["sh" + side] = P.q["sh" + side].clone().slerp(F.chestQ.clone().invert().multiply(sol.q), w);
        P.n["el" + side] = lerp(P.n["el" + side], sol.elbow, w);
        if (spot) {
          const Fh = fkPose(P, D);
          const hand = Fh["ha" + side + "P"], fore = Fh["el" + side + "Q"];
          // (a blade held point-down — reverse grip — lies along the hand's -z)
          const z = spot.clone().sub(hand).normalize().multiplyScalar(rc.tip[2] < 0 ? -1 : 1);
          const y0 = new V3(0, 1, 0).applyQuaternion(fore);
          const x = new V3().crossVectors(y0, z);
          if (x.lengthSq() > 1e-6) {
            x.normalize();
            const y = new V3().crossVectors(z, x).normalize();
            const qh = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
            P.q["wrist" + side] = P.q["wrist" + side].clone().slerp(fore.clone().invert().multiply(qh), w);
          }
        }
        if (handRel) {
          const Fh = fkPose(P, D);
          P.q["wrist" + side] = P.q["wrist" + side].clone().slerp(Fh["el" + side + "Q"].clone().invert().multiply(Fh.chestQ.clone().multiply(handRel)), w);
        }
        if (gripQ) {
          const fore = fkPose(P, D)["el" + side + "Q"];
          P.q["wrist" + side] = P.q["wrist" + side].clone().slerp(fore.clone().invert().multiply(gripQ), w);
        }
        if (rc.hand && w > 0.5) (reachHands ||= {})[side] = rc.hand;
      } else {
        const hip = F["hip" + side + "P"];
        // (the sole lands on the skin: the ankle stops short of it, on the side the leg comes from)
        const away = hip.clone().sub(tf);
        const surf = (rc.surface ?? hit.surface) / D.scale + D.ankleH;
        if (away.length() > surf + 0.02) tf.add(away.normalize().multiplyScalar(surf));
        const sol = solveLeg(hip, tf, Z_AXIS.clone().applyQuaternion(F["hip" + side + "Q"]), D.legLen);
        P.q["hip" + side] = P.q["hip" + side].clone().slerp(F.pelvisQ.clone().invert().multiply(sol.q), w);
        P.n["knee" + side] = lerp(P.n["knee" + side], sol.knee, w);
      }
      F = fkPose(P, D);
      reaching[rc.limb] = { w, target: hit.world, gap: toWorld(root, D, F[(rc.limb.startsWith("hand") ? "ha" : "an") + side + "P"]).distanceTo(toWorld(root, D, tf)) };
      if (track.spec.solidContacts) Object.assign(reaching[rc.limb], {
        body: !self && !!rc.target?.actor, fixedGrip: !!(rc.tip || rc.keepHand || gripQ || rc.target?.vehicle),
        floor: Array.isArray(rc.target) && hit.world.y <= (root.y || 0) + D.handR * D.scale + .02,
      });
    }
  }

  // 3c) a hand or a free foot does not pass through another body's torso or head (a hand that reaches for that
  // body is at its skin already: left alone)
  if (bodies.some((b) => b.apartK > 0)) {
    for (const s of ["L", "R"]) {
      for (const part of ["hand", "foot"]) {
        const limb = part + s;
        if (reaching[limb] && reaching[limb].w > 0.3) continue;
        if (part === "foot" && feet[s].w > 0.3) continue;
        const key = (part === "hand" ? "ha" : "an") + s + "P";
        const at = toWorld(root, D, F[key]);
        const own = (part === "hand" ? D.handR : D.ankleH) * D.scale * 0.5;
        let moved = false;
        // (a foot and a body on the ground: that body is ground — step 2 put the foot on it)
        for (const b of bodies) if (b.apartK > 0 && !(b.under && (part === "foot" || lying))) for (const [c, r] of b.spheres || []) {
          const d = at.distanceTo(c);
          if (d < r + own && d > 1e-4) {
            at.sub(c).multiplyScalar((r + own) / d).add(c);
            moved = true;
          }
        }
        if (!moved) continue;
        const tf = toFigure(root, D, at);
        if (part === "hand") {
          const sh = F["sh" + s + "P"];
          const sol = solveArm(sh, tf, F["el" + s + "P"].clone().sub(sh), D.arm1, D.arm2);
          P.q["sh" + s] = F.chestQ.clone().invert().multiply(sol.q);
          P.n["el" + s] = sol.elbow;
        } else {
          const hip = F["hip" + s + "P"];
          const sol = solveLeg(hip, tf, Z_AXIS.clone().applyQuaternion(F["hip" + s + "Q"]), D.legLen);
          P.q["hip" + s] = F.pelvisQ.clone().invert().multiply(sol.q);
          P.n["knee" + s] = sol.knee;
        }
        F = fkPose(P, D);
      }
    }
  }

  // 4) no limb goes under the ground (elbows, hands, knees, ankles)
  const useTerrFloor = P._rideFloor == null && terr && !!(track.terrain.slopes?.length || track.terrain.surfaceAt);
  const rideFloorOff = P._rideFloor ?? 0;
  for (const s of ["L", "R"]) {
    const arm = clampChain(F["sh" + s + "P"], F["sh" + s + "Q"], P.n["el" + s], D.arm1, D.arm2, D.limbR + rideFloorOff, D.handR + rideFloorOff);
    if (arm) {
      P.q["sh" + s] = F.chestQ.clone().invert().multiply(arm.q);
      P.n["el" + s] = arm.hinge;
    }
    if (reaching["foot" + s] && reaching["foot" + s].w > 0.3) continue;
    let floorOff = rideFloorOff;
    if (useTerrFloor) {
      const wpFoot = toWorld(root, D, F["an" + s + "P"]);
      floorOff = Math.min(0, terrainRel(track, root, wpFoot.x, wpFoot.z));
    }
    const leg = clearSole(F, P, D, s, floorOff, goals[s]);
    if (leg) {
      P.q["hip" + s] = F.pelvisQ.clone().invert().multiply(leg.q);
      P.n["knee" + s] = leg.hinge;
    }
  }

  // 5) head: look at a target (an aim looks down its sights by itself)
  const looks = track.look.map((l) => ({ w: windowWeight(l, t), target: l.target })).filter((l) => l.w > 0);
  if (biting) looks.push({ w: biting.w, target: null, world: biting.world, bite: true });
  if (aimT && aimW > 0) looks.push({ w: aimW * 0.85, target: null, world: aimT, weld: track.weapon && track.weapon.weld });
  if (looks.length) {
    F = fkPose(P, D);
    for (const l of looks) {
      const world = l.world || resolveTarget(track, l.target, t);
      if (!world) continue;
      const d = toFigure(root, D, world).sub(F.headP).applyQuaternion(F.neckQ.clone().invert());
      if (l.bite) d.z += 0.4 * d.length() + 0.05; // (prey straight "above" the neck: the face still has a front)
      const yawRaw = Math.atan2(d.x, d.z);
      const yaw = clamp(yawRaw, -1.15, 1.15);
      // (a biting head may crane far up out of a leaning torso: the face must stay on the prey)
      const pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), l.bite ? -1.35 : -0.6, l.bite ? 0.9 : 0.7);
      const behind = l.bite ? 1 : 1 - smooth01((Math.abs(yawRaw) - 1.5) / 0.9);
      const lq = ry(yaw).multiply(rx(pitch));
      P.q.headRot = P.q.headRot.clone().slerp(l.weld ? lq.multiply(l.weld) : lq, clamp(l.w, 0, 1) * behind);
    }
  }

  // tags of the leading clip: face, hand shapes
  const lead = activeAt(track.segs, t).reduce((m, a) => (a.e > m.e ? a : m));
  const sharedDead = track.zombie && sharedRestraint(lead.seg.clip.name);
  let expr = lead.seg.expr ?? (sharedDead ? "dead_snarl" : clipTag(lead.seg.clip.expr, segU(track, lead.seg, t)));
  const departure = departureAt(track, t);
  if (departure && !lead.seg.expr) expr = t < departure.end ? "dead_alert" : "dead_chase";
  else if (!lead.seg.expr && searchAt(track.searches,t)?.weight > .1) expr = "dead_alert";
  let hands = lead.seg.hands ?? (sharedDead ? "claw" : clipTag(lead.seg.clip.hands, segU(track, lead.seg, t)));
  // a prop a clip holds (`prop: "phone:L"` …): shown while the clip leads its layer (motion-props.js)
  let prop = lead.seg.prop ?? clipTag(lead.seg.clip.prop, segU(track, lead.seg, t)); // (a segment's own `prop` wins: a can still in the hand)
  let facePriority = 0;
  for (const L of track.layers) {
    if (!L.segs.length || t < L.segs[0].t0) continue;
    const active = activeAt(L.segs, t, true);
    // Retain the outgoing hand and face tags until the new prop pose takes over.
    const top = active[0].seg.clipMask != null ? active.find(a => a.e >= 0.5) : active[0];
    if (!top?.seg.clip || top.w < 0.5) continue;
    const u = segU(track, top.seg, t);
    const priority = top.seg.acting?.priority ?? 0;
    if (!priority || priority >= facePriority || L.mask?.upChestRot) {
      expr = top.seg.acting?.style[5] ?? clipTag(top.seg.clip.expr, u) ?? expr;
      if (priority || L.mask?.upChestRot) facePriority = priority;
    }
    hands = layerHands(hands, clipTag(top.seg.clip.hands, u), propMask(top.seg, L.mask));
    prop = clipTag(top.seg.clip.prop, u) ?? prop;
  }
  if (biting && biting.w > 0.5) {
    // the mouth: wide open on the way in, snapping once the face is at the prey
    const near = toWorld(root, D, fkPose(P, D).headP).distanceTo(biting.world) < 0.5 * D.scale;
    expr = near && Math.sin(t * 21 + track.seed) < 0 ? "bite_snap" : "bite_open";
  }
  if (reachHands) hands = { ...(typeof hands === "string" ? { L: hands, R: hands } : hands || {}), ...reachHands };
  if (!track.zombie && !track.spec.rawProps) {
    for (const layer of track.layers) {
      if (!layer.segs.length || t < layer.segs[0].t0) continue;
      for (const {seg, e} of activeAt(layer.segs, t, true)) {
        if (weapon && track.weaponName === "longgun" && seg.clip?.name === "longgun_carry_onehand")
          carriedFrame(fkPose(P,D), e, weapon);
        if (!seg.acting) continue;
        const mask = propMask(seg, layer.mask);
        for (const side of ["L", "R"]) {
          if (mask?.["wrist" + side] && !reaching["hand" + side]) easePropWrist(P, side, D, e);
        }
      }
    }
  }
  if (!weapon && !prop) relaxWrists(P, hands, reaching, track.zombie);
  if (track.supports) fitSupports(track,root,P,feet,activeAt(track.segs,t),s => segU(track,s,t));
  if (track.spec.solidContacts && !opt.noReach)
    clearHands(track, root, P, fkPose(P,D), bodies, reaching, hands,
      {boxes:nearbySolids(track.solidsAt?.(t),root,1.75*D.scale)});
  return { root, pose: P, feet, weapon, expr, hands, prop, clip: lead.seg.clip.name, groundK: gk, reaching, biting, standsOn: { L: ground.L.base * D.scale, R: ground.R.base * D.scale }, reverseGrip: !!lead.seg.clip.reverseGrip && lead.w > 0.5 };
}

/** Where a handle runs through a closed fist, from the hand joint (right hand; the left hand mirrors x) — as motion-props.js places it. */
const GRIP = new V3(0.012, -0.071, 0);
const POINTS = {
  head: ["headP", "headR"], chest: ["chestMid", "chestR"], pelvis: ["pelvisP", "pelvisR"], neck: ["neckP", "limbR"],
  shoulderL: ["shLP", "limbR"], shoulderR: ["shRP", "limbR"], elbowL: ["elLP", "limbR"], elbowR: ["elRP", "limbR"],
  handL: ["haLP", "handR"], handR: ["haRP", "handR"], kneeL: ["knLP", "limbR"], kneeR: ["knRP", "limbR"], footL: ["anLP", "ankleH"], footR: ["anRP", "ankleH"],
};
const BITE_POINTS = ["headP", "haLP", "haRP", "knLP", "knRP", "anLP", "anRP"];
/** Where a bite goes: a named point of the prey, or ("nearest") the closest of its head, hands, feet and belly to the biter's head. */
function biteTarget(track, b, t, headWorld, pre = false) {
  const tg = b.target;
  if (Array.isArray(tg)) return { point: new V3(tg[0], tg[1], tg[2]), radius: 0 };
  if (!tg || !tg.actor || !track.actorJoints) return null;
  const J = track.actorJoints(tg.actor, t, pre);
  if (!J) return null;
  if (tg.point && tg.point !== "nearest") {
    const [key, rad] = POINTS[tg.point] || POINTS.head;
    return { point: key === "chestMid" ? J.chestP.clone().lerp(J.neckP, 0.5) : J[key].clone(), radius: J._dims[rad] * J._dims.scale };
  }
  // a soft choice (weights fall off with distance): the target glides from one part to the next, it never jumps.
  // And it is where the part has been over the last third of a second: a leg that kicks does not throw the biter about.
  const out = new V3();
  let sum = 0;
  [0.4, 0.3, 0.2, 0.1].forEach((share, i) => {
    const Jk = i ? track.actorJoints(tg.actor, Math.max(0, t - i * 0.1), pre) : J;
    const pts = [...BITE_POINTS.map((k) => Jk[k]), Jk.pelvisP.clone().lerp(Jk.chestP, 0.5)];
    let near = Infinity;
    for (const p of pts) near = Math.min(near, p.distanceTo(headWorld));
    for (const p of pts) {
      const wgt = share * Math.exp(-(p.distanceTo(headWorld) - near) / 0.1);
      out.addScaledVector(p, wgt);
      sum += wgt;
    }
  });
  return { point: out.multiplyScalar(1 / sum), radius: J._dims.limbR * J._dims.scale };
}

/**
 * A named point of a body J (worldJoints): { world, surface }. `armL` / `armR` = the point of that arm (shoulder -
 * elbow - hand) that is closest to `from` — a grab takes the arm where it can get it.
 */
export function bodyPoint(J, tg, from = null) {
  const D = J._dims;
  const arm = /^arm([LR])$/.exec(tg.point || "");
  let world, surface;
  if (arm) {
    // (a soft choice along the arm: the spot glides as the two bodies move, it never jumps from one bone to the other)
    const pts = [J["sh" + arm[1] + "P"], J["el" + arm[1] + "P"], J["ha" + arm[1] + "P"]];
    const ref = from || pts[0];
    const along = [];
    for (let i = 0; i < 2; i++) for (let k = i ? 1 : 0; k <= 6; k++) along.push(pts[i].clone().lerp(pts[i + 1], k / 6));
    // (best at about two thirds of an arm's length: a hand does not grab what lies against its own shoulder)
    const comfy = 0.38 * D.scale;
    const cost = (c) => Math.abs(c.distanceTo(ref) - comfy);
    let near = Infinity;
    for (const c of along) near = Math.min(near, cost(c));
    world = new V3();
    let sum = 0;
    for (const c of along) {
      const wgt = Math.exp(-(cost(c) - near) / 0.07);
      world.addScaledVector(c, wgt);
      sum += wgt;
    }
    world.multiplyScalar(1 / sum);
    surface = D.limbR * D.scale;
  } else {
    const [key, rad] = POINTS[tg.point || "chest"] || POINTS.chest;
    world = key === "chestMid" ? J.chestP.clone().lerp(J.neckP, 0.5) : J[key].clone();
    surface = D[rad] * D.scale;
  }
  if (tg.offset && tg.frame === "joint" && (tg.point === "handL" || tg.point === "handR")) {
    // offset in the hand's own frame (a second hand on a handle: +z runs along a held bat, -y along the fingers)
    const v = new V3(...tg.offset).applyQuaternion(J._F[(tg.point === "handL" ? "haL" : "haR") + "Q"]).multiplyScalar(D.scale);
    const c = Math.cos(J._yaw), s = Math.sin(J._yaw);
    world.add(new V3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c));
  } else if (tg.offset) {
    // offset in the other actor's own frame (x = its left, y = up, z = its front)
    const c = Math.cos(J._yaw), s = Math.sin(J._yaw);
    world.add(new V3(tg.offset[0] * c + tg.offset[2] * s, tg.offset[1], -tg.offset[0] * s + tg.offset[2] * c));
  }
  return { world, surface };
}

// --- the elbow's plane on a reach (wave 5 fix). The raw hint is the clip's own elbow direction pulled out / down / back;
// solveArm only uses its part at right angles to shoulder -> hand. Where that part is short (the clip arm nearly straight
// along the line, the hand below, out and behind the shoulder: a hang-drop off a fence) the plane is barely defined and
// flips as the hand passes the hint — 74 deg/frame at the shoulder, _h3_wave5_moving fF 3.13 s. So the plane is carried:
// re-derived from the clip on a fixed 1/30 s grid from at most 0.5 s back (never before the reach began), each step kept
// at right angles to that step's line and turned about it toward that step's raw hint — at most POLE_TURN per step, and
// only as far as the hint is defined (x smooth POLE_LO -> POLE_HI). A hint that is well defined and turns slower than
// that is followed exactly (the old pose); a flip is crossed in a few frames. A pure function of (track, t), no state.
const POLE_LO = 0.1, POLE_HI = 0.5, POLE_STEP = 1 / 30, POLE_BACK = 15, POLE_TURN = (25 * Math.PI) / 180;
function armHint(F, side, sh, tf) {
  const line = tf.clone().sub(sh).normalize();
  const pole = F["el" + side + "P"].clone().sub(sh).normalize().add(new V3(side === "L" ? 0.4 : -0.4, -0.8, -0.15).applyQuaternion(F.chestQ));
  const perp = pole.clone().addScaledVector(line, -pole.dot(line));
  return { pole, line, perp, m: perp.length() };
}
function carriedPole(track, rc, side, t, F, sh, tf, root) {
  const now = armHint(F, side, sh, tf);
  // (a fixed spot of the world stays put in the world; a spot on a body — another's hand, its own — moves with this one: kept
  //  where it is now in the figure's frame)
  const D = track.dims, world = Array.isArray(rc.target) ? toWorld(root, D, tf) : null;
  const k1 = Math.ceil(t / POLE_STEP - 1e-6) - 1, k0 = Math.max(Math.ceil((rc.t0 ?? 0) / POLE_STEP - 1e-6), k1 - POLE_BACK);
  let state = null; // (unit, in the chest's frame)
  const take = (h, chestQ) => {
    const inv = chestQ.clone().invert();
    const line = h.line.clone().applyQuaternion(inv), raw = h.perp.clone().applyQuaternion(inv);
    const rawN = h.m > 1e-6 ? raw.multiplyScalar(1 / h.m) : null;
    if (state) {
      state.addScaledVector(line, -state.dot(line));
      // (a line that swings onto the carried plane leaves nothing of it: start again from the hint)
      state = state.lengthSq() > 0.04 ? state.normalize() : null;
    }
    if (!state) {
      state = rawN ? rawN.clone() : null;
      return;
    }
    if (!rawN) return;
    const ang = Math.atan2(line.dot(new V3().crossVectors(state, rawN)), state.dot(rawN));
    const lim = POLE_TURN * smooth01((h.m - POLE_LO) / (POLE_HI - POLE_LO));
    if (Math.abs(ang) <= lim) state = rawN.clone();
    else state.applyAxisAngle(line, Math.sign(ang) * lim);
  };
  // (the figure on the grid as it stands before any reach — the same pose the hint is read from at t: carried by another
  //  body, its feet planted —, remembered per track once the scene is compiled: a pure cache, its own on a hit-stop view)
  const memo = !track.memoOn ? null : Object.prototype.hasOwnProperty.call(track, "_poleMemo") ? track._poleMemo : (track._poleMemo = new Map());
  // (wave 6: a spot on a vehicle moves with it — the earlier steps look at where it WAS, not where it is now)
  const onVehicle = !!(rc.target && rc.target.vehicle);
  for (let k = k0; k <= k1; k++) {
    const tk = k * POLE_STEP;
    let Fk = memo && memo.get(k);
    if (!Fk) {
      Fk = fkPose(evalTrack(track, tk, { noReach: true }).pose, D);
      if (memo) {
        if (memo.size > 256) memo.delete(memo.keys().next().value);
        memo.set(k, Fk);
      }
    }
    const wk = onVehicle ? (reachTarget(track, rc, tk) || {}).world || null : world;
    take(armHint(Fk, side, Fk["sh" + side + "P"], wk ? toFigure(rootAt(track, tk), D, wk) : tf), Fk.chestQ);
  }
  take(now, F.chestQ);
  return state ? state.applyQuaternion(F.chestQ) : now.pole;
}

/** World point a reach goes to + how far from it the skin is: a fixed point, or a point of another actor's body at t. */
function reachTarget(track, rc, t, own = null, from = null, pre = false) {
  const tg = rc.target;
  if (Array.isArray(tg)) return { world: new V3(...reachPoint(rc, t)), surface: 0 };
  if (tg && tg.vehicle) {
    // (wave 6: a point of a vehicle — a seat, the steering-wheel rim turned with the steering — motion-vehicle.js)
    const vs = track.vehicleSpecs && track.vehicleSpecs.get(tg.vehicle);
    const world = vs ? vehiclePoint(vs, tg.point || "wheel_l", t) : null;
    return world ? { world, surface: rc.surface ?? 0 } : null;
  }
  if (!tg || !tg.actor || (!own && !track.actorJoints)) return null;
  // `freezeAt`: from that moment on the hand goes to where the spot WAS (a shove: the palms push through and let go,
  // they do not chase the body that flies off)
  const J = own || track.actorJoints(tg.actor, rc.freezeAt != null ? Math.min(t, rc.freezeAt) : t, pre);
  if (!J) return null;
  const { world, surface } = bodyPoint(J, tg, from);
  if (rc.push) {
    // a shove: the spot moves away from the one who pushes, `dist` metres over `dur` seconds, arriving at push.t
    const me = rootAt(track, t);
    const dx = world.x - me.x, dz = world.z - me.z;
    const len = Math.hypot(dx, dz) || 1;
    const k = smooth01((t - (rc.push.t - rc.push.dur)) / rc.push.dur) * rc.push.dist;
    world.x += (dx / len) * k;
    world.z += (dz / len) * k;
  }
  return { world, surface };
}

/**
 * A two-bone chain that dips under the ground: the middle joint (elbow / knee), then the end (hand / ankle) are
 * lifted by turning the chain about its root. Small dips give small corrections (no flips).
 * Returns { q (upper bone, figure space), hinge } or null when nothing is under the ground.
 */
function clampChain(rootP, q1, hinge, L1, L2, r1, r2, bend = Math.sign(hinge) || 1) {
  let q = q1;
  let changed = false;
  const dir = new V3(0, -1, 0).applyQuaternion(q);
  let mid = rootP.clone().addScaledVector(dir, L1);
  if (mid.y < r1 && rootP.y > r1 - L1) {
    // keep the joint over its spot, raise it to the ground: the bone turns about a horizontal axis
    const want = new V3(dir.x * L1, r1 - rootP.y, dir.z * L1);
    const horiz = Math.sqrt(Math.max(1e-8, L1 * L1 - want.y * want.y));
    const hl = Math.hypot(want.x, want.z);
    if (hl > 1e-6) {
      want.x *= horiz / hl;
      want.z *= horiz / hl;
    } else want.z = horiz;
    q = new Q4().setFromUnitVectors(dir, want.normalize()).multiply(q1);
    mid = rootP.clone().addScaledVector(want, L1);
    changed = true;
  }
  // the end joint: the whole chain turns about its root, the hinge keeps its angle (never a flip)
  const e = new V3(0, -L2, 0).applyQuaternion(q.clone().multiply(rx(hinge))).add(mid).sub(rootP);
  const Le = e.length();
  if (rootP.y + e.y < r2 && Le > 1e-4 && Math.abs(r2 - rootP.y) < Le) {
    const want = new V3(e.x, r2 - rootP.y, e.z);
    const horiz = Math.sqrt(Math.max(1e-8, Le * Le - want.y * want.y));
    const hl = Math.hypot(want.x, want.z);
    if (hl > 1e-6) {
      want.x *= horiz / hl;
      want.z *= horiz / hl;
    } else want.z = horiz;
    const qTurn = new Q4().setFromUnitVectors(e.multiplyScalar(1 / Le), want.normalize()).multiply(q);
    // (wave 2b: a middle joint that rests on the ground — a knee on the floor as the body comes up onto it — would be
    // turned back under it: the limb folds at its hinge instead, the shin swings up behind the knee)
    const midTurn = rootP.clone().addScaledVector(new V3(0, -1, 0).applyQuaternion(qTurn), L1);
    const fold = midTurn.y < r1 - 1e-6 ? foldHinge(q, mid, hinge, L2, r2, bend) : null;
    if (fold != null) hinge = fold;
    else q = qTurn;
    changed = true;
  }
  return changed ? { q, hinge } : null;
}
// A knee raised off the floor by clampChain also rotates the toe. Recheck
// that edge without re-solving the knee pole or touching explicit foot reaches.
function clearSole(F, P, D, s, floor, goal) {
  const hip = F["hip" + s + "P"];
  let q = F["hip" + s + "Q"], hinge = P.n["knee" + s], result = null;
  let foot = F["ft" + s + "Q"];
  for (let pass = 0; pass < 5; pass++) {
    const clearance = Math.max(floor + D.ankleH * 0.9, goal.surface + soleHeight(D, foot, goal.normal) - 0.0001);
    const leg = clampChain(hip, q, hinge, D.legLen, D.legLen, D.limbR + floor, clearance);
    if (!leg) break;
    result = leg;
    ({ q, hinge } = leg);
    foot = footRotation(q.clone().multiply(rx(hinge)), P.n["ankle" + s], P.n["ankleRoll" + s]);
  }
  return result;
}

/** The hinge (bent further, never through straight) that brings the end joint of a chain up to height r2 — null if none. */
function foldHinge(q, mid, hinge, L2, r2, bend) {
  const endY = (h) => mid.y + new V3(0, -L2, 0).applyQuaternion(q.clone().multiply(rx(h))).y;
  const MAX = 2.8;
  let lo = hinge, hi = null;
  for (let d = 0.04; Math.abs(hinge + bend * d) <= MAX; d += 0.04) {
    const h = hinge + bend * d;
    if (endY(h) >= r2) {
      hi = h;
      break;
    }
    lo = h;
  }
  if (hi == null) return null;
  for (let i = 0; i < 12; i++) {
    const m = (lo + hi) / 2;
    if (endY(m) >= r2) hi = m;
    else lo = m;
  }
  return hi;
}

/** The head would sink into the ground: arch the spine (a fixed number of bisection steps — pure) until it rests. */
function archHeadOut(P, D) {
  const q0a = P.q.lowSpineRot.clone(), q0b = P.q.upChestRot.clone();
  const headY = (a) => {
    P.q.lowSpineRot = q0a.clone().multiply(rx(a * 0.35));
    P.q.upChestRot = q0b.clone().multiply(rx(a * 0.65));
    return fkPose(P, D).headP.y - D.headR;
  };
  // which way lifts the head?
  const sign = headY(0.05) >= headY(-0.05) ? 1 : -1;
  let lo = 0, hi = 1.1;
  if (headY(sign * hi) < 0) {
    headY(sign * hi);
    return;
  }
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (headY(sign * m) < 0) lo = m;
    else hi = m;
  }
  headY(sign * hi);
}

/** World positions of the joints after evalTrack (measuring, markers). */
export function worldJoints(track, res) {
  const F = fkPose(res.pose, track.dims);
  const out = {};
  for (const [k, v] of Object.entries(F)) if (v.isVector3) out[k] = toWorld(res.root, track.dims, v);
  out._F = F;
  out._yaw = res.root.yaw;
  out._dims = track.dims;
  out._gk = res.groundK ?? 0;
  return out;
}

/** Named clip events on the timeline: [{ t, name, clip }] — for foley and fx later. */
export function trackEvents(track) {
  const out = [];
  const lists = [track.segs, ...track.layers.map((l) => l.segs)];
  for (const segs of lists) {
    for (const s of segs) {
      if (!s.clip) continue;
      for (const ev of s.clip.events) {
        if (s.clip.kind === "cycle") {
          // every pass of the phase through ev.u while the segment plays
          for (let j = Math.ceil(s.t0 * HZ) + 1; j < track.N && j / HZ < s.t1; j++) {
            const a = segU(track, s, (j - 1) / HZ), b = segU(track, s, j / HZ);
            if (a === b) continue;
            const crossed = b >= a ? ev.u > a && ev.u <= b : ev.u > a || ev.u <= b;
            if (crossed) out.push({ t: j / HZ, name: ev.name, clip: s.clip.name });
          }
        } else if (!s.clip.cyclic) {
          const t = segTimeAt(s, ev.u * s.clip.dur);
          if (t >= s.t0 && t < s.t1) out.push({ t, name: ev.name, clip: s.clip.name });
        }
      }
    }
  }
  // (hit-stop: the actor's own time -> real time; frozen: the same, and nothing after the hold unless it thaws)
  eventsToReal(track, out);
  if (track.freeze) {
    const fz = track.freeze, L = fz.t0 + fz.D / 2;
    for (const e of out) e.t = e.t > L + 1e-6 && fz.thaw == null ? Infinity : freezeInv(fz, e.t);
    return out.filter((e) => e.t < Infinity).sort((a, b) => a.t - b.t);
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Time of the first event with this name on the track (or null). */
export function firstEvent(track, name) {
  const ev = trackEvents(track).find((e) => e.name === name);
  return ev ? ev.t : null;
}

// ---------------------------------------------------------------------------
// Apply to a figure (rig.js / rig3.js joints)
// ---------------------------------------------------------------------------
export function applyTrackResult(fig, res) {
  const P = res.pose;
  fig.root.position.set(res.root.x, res.root.y || 0, res.root.z);
  fig.root.rotation.y = res.root.yaw;
  fig.pelvis.position.copy(P.pos.pelvisPos);
  fig.pelvis.quaternion.copy(P.q.pelvisRot);
  fig.lowerSpine.quaternion.copy(P.q.lowSpineRot);
  fig.upperChest.quaternion.copy(P.q.upChestRot);
  fig.neck.rotation.set(0, 0, 0);
  fig.head.quaternion.copy(P.q.headRot);
  fig.shoulderL.quaternion.copy(P.q.shL);
  fig.shoulderR.quaternion.copy(P.q.shR);
  fig.elbowL.rotation.set(P.n.elL, 0, 0);
  fig.elbowR.rotation.set(P.n.elR, 0, 0);
  fig.handL.quaternion.copy(P.q.wristL);
  fig.handR.quaternion.copy(P.q.wristR);
  fig.hipL.quaternion.copy(P.q.hipL);
  fig.hipR.quaternion.copy(P.q.hipR);
  fig.kneeL.rotation.set(P.n.kneeL, 0, 0);
  fig.kneeR.rotation.set(P.n.kneeR, 0, 0);
  fig.ankleL.rotation.set(P.n.ankleL, 0, P.n.ankleRollL ?? 0);
  fig.ankleR.rotation.set(P.n.ankleR, 0, P.n.ankleRollR ?? 0);
  // the contact shadow (contact-shadow.js) reads the posed body itself; it is left out on a ladder / rope / in the water
  fig.shadow.visible = true;
  const lead = res.clip ? getClip(res.clip) : null;
  fig.shadow.userData.hide = !!(lead && (lead.climb || lead.rope || lead.floatY != null || (lead.airborne && res.root.y > 0.1)));
}

/**
 * Compile the motion tracks of a scene: every actor of scene.actors with a `motion` block.
 * dimsOf(id, castCfg) -> skeleton dimensions; fallbackPos(id, t) -> { x, z } for actors without a motion track.
 * Returns Map id -> track.
 */
/**
 * Where a scene FX event happens: `at: [x, z]` (on the ground), `[x, y, z]`, or `{ actor, dx, dy, dz }` = that actor's root
 * at the event's time (a car that blows up, a zombie set alight where it stands). `rootOf(id, t)` -> { x, y, z } | null.
 * Returns [x, z] (ground) or [x, y, z] when dy is given; null when the actor is unknown.
 */
export function fxPoint(at, t, rootOf) {
  if (Array.isArray(at)) return at;
  if (!at || typeof at !== "object" || !at.actor) return null;
  const r = rootOf(at.actor, at.t ?? t);
  if (!r) return null;
  const x = r.x + (at.dx ?? 0), z = r.z + (at.dz ?? 0);
  return at.dy != null ? [x, at.dy, z] : [x, z];
}

export function compileSceneTracks(sceneSpec, castEntries, dimsOf, fallbackPos = null, world = null, surfaceAtFor = null) {
  if (world && (sceneSpec.vehicles || []).some((v) => IS_WATERCRAFT(v) && !v._water)) {
    attachWatercraftEnv(sceneSpec, world);
  }
  let tracks = new Map();
  const vehSpecs = new Map((sceneSpec.vehicles || []).map((v) => [v.id, v])); // (wave 6: seats, wheel grips)
  // what a track sees of the others while it is compiled (see the passes at the end); at draw time = the final tracks
  let view = tracks;
  const cast = new Map(castEntries);
  const absent = (id,t) => sceneSpec.actors?.[id] && !presentAt(sceneSpec.actors[id],t);
  const actorPos = (id, t) => {
    if (absent(id,t)) return null;
    const tr = view.get(id);
    if (tr) return rootAt(tr, t);
    return fallbackPos ? fallbackPos(id, t) : null;
  };
  // where another body (its root, or a named point of its bare body) is at t — for `to: { actor }` / `face: { actor }`
  const actorPoint = (id, point, t) => {
    const tr = view.get(id);
    if (!tr) return fallbackPos ? fallbackPos(id, t) : null;
    if (!point) return rootAt(tr, t);
    return bodyPoint(worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true })), { point }).world;
  };
  // The body of another actor at t. Two actors may hold each other, so who sees what is ordered (no circle):
  // an actor sees the FINAL body of everyone before it in the order (their bite, their reaches, their giving way)
  // and the body WITHOUT reaches of everyone after it. The dead come first, the living after them: the living
  // put their hands exactly on the body that comes at them and lean away from it. `motion.rank` overrides.
  const ids = Object.keys(sceneSpec.actors || {}).filter((id) => sceneSpec.actors[id].motion);
  const rank = new Map();
  ids
    .map((id, i) => ({ id, i, r: sceneSpec.actors[id].motion.rank ?? ((cast.get(id) || {}).zombie ? 0 : 1) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .forEach((e, k) => rank.set(e.id, k));
  // (those after it are not seen bare, though: it sees their PROVISIONAL body = with their reaches worked out against
  // everyone's bare body — so the dead can grab the arms that push it. Three levels, never a circle:
  // bare -> provisional (sees only bare bodies) -> final.)
  const jointCache = new Map();
  const jointsFor = (me) => (id, t, ask = false) => {
    if (absent(id,t)) return null;
    const tr = tracks.get(id);
    if (!tr) return null;
    // levels: a = alone (its clips and the floor, no other body) · b = bare (no bite, no reaches) · r = raw (its bite,
    // no reaches) · p = provisional · f = final. A body that lies inert is the same for everyone: final (it reads
    // only inert bodies that went down before it, and the others alone — see nearBodies).
    const level = ask === "alone" ? "a" : ask === "final" || (pilesOn && id !== me && inertSpan(tr, t)) ? "f" : ask === "bare" ? "b" : ask || id === me ? "r" : rank.get(id) < rank.get(me) ? "f" : "p";
    const key = id + "|" + level;
    let list = jointCache.get(key);
    if (!list) jointCache.set(key, (list = []));
    const hit = list.find((c) => c.t === t);
    if (hit) return hit.J;
    const J = worldJoints(tr, evaluatedPose(tr, t, level === "f" ? {} : level === "p" ? { pre: true } : level === "r" ? { noReach: true } : level === "a" ? { noReach: true, noBite: true, alone: true } : { noReach: true, noBite: true }));
    J._final = level === "f";
    list.push({ t, J });
    if (list.length > 12) list.shift();
    return J;
  };
  const apartOn = (id) => sceneSpec.apart !== false && sceneSpec.actors[id].motion.apart !== false;
  const rideX = rideFilter(sceneSpec); // (wave 4: a rider and its carrier neither keep apart nor stand on each other)
  // bodies on the ground (`scene.piles: false` = the old way: nobody stands or lies on anybody)
  const pilesOn = sceneSpec.piles !== false;
  const lieCache = new Map();
  const downOf = (id, t) => {
    const tr = tracks.get(id);
    const I = tr ? inertSpan(tr, t) : null;
    if (!I) return null;
    return {
      a: I.a, b: I.b, rest: I.rest, rank: rank.get(id),
      // (its parts as it finally lies — on whatever lay there before it: that is the body the others stand / lie on)
      parts: () => {
        const key = id + "|" + I.a;
        if (!lieCache.has(key)) lieCache.set(key, bodyParts(worldJoints(tr, evaluatedPose(tr, I.rest, {}))));
        return lieCache.get(key);
      },
    };
  };
  // `motion.corpses`: "around" = a gait bows round the bodies that lie in its way (the living, by default) ·
  // "over" = straight across them, treading on them (the dead, by default). One segment: `over: true`.
  const corpsesMode = (id) => sceneSpec.actors[id].motion.corpses ?? ((cast.get(id) || {}).zombie ? "over" : "around");
  const obstaclesFor = (me) => {
    if (!pilesOn || corpsesMode(me) !== "around") return null;
    const out = [];
    for (const o of ids) {
      const tr = o === me ? null : view.get(o);
      if (!tr) continue;
      for (const I of downSpans(tr)) {
        if (!I.inert) continue;
        const J = worldJoints(tr, evalTrack(tr, Math.min(I.b, I.a + 1.4), { noReach: true, noBite: true, alone: true }));
        // (the whole body, head to feet, as a bar 40 cm wide)
        const fx = (J.anLP.x + J.anRP.x) / 2, fz = (J.anLP.z + J.anRP.z) / 2;
        out.push({ id: o, a: I.a, b: I.b, x0: J.headP.x, z0: J.headP.z, x1: fx, z1: fz, cx: (J.headP.x + fx) / 2, cz: (J.headP.z + fz) / 2, r: 0.2 * J._dims.scale });
      }
    }
    return out;
  };
  // scene.contacts -> reaches of the one who touches + a hit on the one who is struck
  //   { kind: "strike", t, by, limb, on, point, strength, side, lead, hold }     a blow that lands at t
  //   { kind: "hold", t0, t1, by, limb, on, point, offset, fade, fadeOut, hand } a hand that stays on a body
  const extra = {};
  const add = (id, key, item) => ((extra[id] ||= { reach: [], hits: [], bite: [], struts: [], severs: [], burns: [], flats: [], impales: [], shocks: [], heads: [], cuts: [], drowns: [], caught: [] })[key].push(item));
  // --- the combat system: one line per blow —
  //   { kind: "attack", t (the moment it lands), by, on, move: <attack clip>, point: "head" | "chest" | …,
  //     result: "kill" | "knockdown" | "stagger", fall: <clip of the one who is hit>, after: <clip the attacker returns to>,
  //     gap, rate, strength }
  // becomes: the attacker's clip, timed so that its strike falls on t, stepping in (or back) to the clip's own range
  // of the target and facing it; the blow that lands (hand, foot or the end of the weapon); the reaction of the one
  // who is hit. Owner rule: a blow to the HEAD with a weapon kills, a blow to the body only knocks down (it gets up).
  // what an actor fights with decides its family of blows and the stance it holds its weapon in
  const familyOf = (id) => {
    const cfg = cast.get(id) || {};
    if (cfg.zombie) return "zombie";
    const kind = !cfg.melee ? null : typeof cfg.melee === "string" ? cfg.melee : cfg.melee.kind || "bat";
    // (a long / heavy gun and no melee weapon: the gun is the club — butt_strike / gun_club_down, clips/firearms.js)
    if (!kind && (cfg.longGun || cfg.heavyGun)) return "longgun";
    const hasExt = cfg.extinguisher || (sceneSpec.fx || []).some((e) => e && e.kind === "spray" && e.by === id) || (sceneSpec.actors[id]?.motion?.segs || []).some((s) => s.spray || /^ext_/.test(typeof s.clip === "string" ? s.clip : s.clip?.name || ""));
    if (!kind && hasExt) return "ext";
    return !kind ? "unarmed" : kind === "machete" ? "blade" : kind === "knife" ? "knife" : (kind === "lance" || kind === "spear" || kind === "pole") ? "lance" : "bat";
  };
  const STANCE = { bat: "melee_ready", blade: "blade_ready", knife: "knife_ready" };
  const xzOrActor = (tgt) => Array.isArray(tgt) ? (Array.isArray(tgt[0]) ? xzOrActor(tgt[0][1]) : [tgt[0], tgt[tgt.length - 1]]) : (tgt && tgt.actor ? { actor: tgt.actor } : undefined);
  attachVehicleHydraulics([...vehSpecs.values()], sceneSpec.fx);
  const fallThroughSegs = [];
  const motions = {};
  const killed = new Map();
  for (const id of ids) {
    const source = sceneSpec.actors[id].motion;
    const m = source.parachute && !source.segs?.length
      ? { ...source, ...descentMotion(source.parachute, source.start) } : source;
    const rawSegs = withPaceClips(m.segs).map((s) => {
      let out = s;
      if (s.spray) {
        const sp = typeof s.spray === "object" ? s.spray : {};
        out = { ...out, clip: s.clip || (sp.high ? "ext_spray_high" : sp.low ? "ext_spray_low" : "ext_spray"), face: s.face ?? xzOrActor(sp.target || sp.to || s.target) };
      } else if (s.hose) {
        const hs = typeof s.hose === "object" ? s.hose : {};
        out = { ...out, clip: s.clip || "hose_spray", face: s.face ?? xzOrActor(hs.target || hs.to || s.target) };
      } else if (s.douse) {
        const ds = typeof s.douse === "object" ? s.douse : {};
        const dw = ds.with || s.with || "water";
        out = { ...out, clip: s.clip || (dw === "dirt" ? "douse_dirt" : dw === "stomp" ? "stomp_fire" : dw === "blanket" ? "douse_blanket" : "douse_water"), face: s.face ?? xzOrActor(ds.target || ds.at || s.target) };
      }
      if (s.fall_through || s.clip === "fall_through") {
        const ft = typeof s.fall_through === "object" ? s.fall_through : {};
        fallThroughSegs.push({ kind: "fall", cause: "height", actor: id, t: (s.t0 ?? 0) + (ft.after ?? s.after ?? 0), to: ft.to ?? s.toHeight ?? 0, land: ft.land ?? s.land ?? "front", kill: ft.kill ?? s.kill ?? false, clip: ft.clip ?? s.fallClip });
        if (out.clip === "fall_through") out = { ...out, clip: out.to ? "run_careful" : "walk" };
      }
      return out;
    });
    motions[id] = { ...m, segs: rawSegs, upper: m.upper ? [...m.upper] : m.upper, reach: [...(m.reach || [])] };
    const fam = familyOf(id);
    // a weapon is held ready by itself (`upper: []` = no), a long one with both hands (`grip: false` = no)
    if (STANCE[fam] && !m.upper) motions[id].upper = [{ t0: 0, clip: STANCE[fam], fade: 0 }];
    // a long gun (wave 2): its low-ready carry is that stance — on the upper track (`stance: true`), so a blow with the gun
    // lets go of it and it comes back after; the compile-time carry layer is then off. `carry: "<clip>"` names the stance,
    // `carry: false` = none; a stage that writes its own `upper` keeps the old carry layer under it.
    if (fam === "longgun" && !m.upper && m.carry !== false) {
      motions[id].upper = [{ t0: 0, clip: m.carry || "longgun_ready", fade: 0, stance: true }];
      motions[id].carry = false;
    }
    if (fam === "bat" && m.grip !== false) motions[id].reach.push({ t0: 0, t1: sceneSpec.duration + 60, limb: "handL", target: { actor: id, point: "handR" }, grip: -0.1, fade: 0, surface: 0, hand: "grip", clipGrip: true });
    if (m.board || m.alight) for (const w of expandBoards(motions[id], id, vehSpecs, sceneSpec.duration, world)) console.warn(w);
  }
  resetVehicleBumps([...vehSpecs.values()]);
  attachVehicleShoves([...vehSpecs.values()], sceneSpec.duration);
  attachVehicleFx([...vehSpecs.values()], sceneSpec.fx);
  const busyLimbs = {};
  const addBusyLimb = (id, limb, t0, t1) => { if (limb) (busyLimbs[id] ||= []).push({ limb, t0, t1 }); };
  const riderAt = (id, t) => {
    const rs = motions[id]?.ride;
    const list = Array.isArray(rs) ? rs : rs ? [rs] : [];
    for (const r of list) {
      if (!r || !r.vehicle) continue;
      if ((r.t0 != null && t < r.t0 - 1e-4) || (r.t1 != null && t > r.t1 + 1e-4)) continue;
      const vs = vehSpecs.get(r.vehicle);
      if (!vs) continue;
      const vp = vehicleAt(vs, t);
      const seat = r.seat || "seat_driver";
      const sp = vehiclePoint(vs, seat, t);
      return { r, vs, vp, seat, pos: sp ? { x: sp.x, y: sp.y, z: sp.z, yaw: vp.yaw } : { x: vp.x, y: vp.y || 0, z: vp.z, yaw: vp.yaw }, speed: vp.speed || 0 };
    }
    return null;
  };
  // `move: "auto"` (or none): the blow is picked — of the attacker's family, at the height of the target, never the
  // kind of blow it struck before, and by preference one that flows on from it (a swing -> the backhand …)
  const LEVELS = ["floor", "low", "mid", "high"];
  const FLOW = { side: "back", back: "side", down: "side", thrust: "down", up: "down", push: "side", jab: "cross", cross: "hook", hook: "upper", upper: "jab", elbow: "cross", knee: "thrust", butt: "down" };
  const lastBlow = {}, struck = {};
  let lastFall = null;
  // (a rough look at the scene as it stands so far, each actor alone: where the target point is when the blow lands)
  // (moves that go to another body see that body where it started, or where its last blow left it)
  const roughLog = {};
  for (const id of ids) roughLog[id] = [{ t: -1, x: motions[id].start?.pos?.[0] ?? 0, z: motions[id].start?.pos?.[1] ?? 0 }];
  const roughAt = (id, t) => (roughLog[id] ? roughLog[id].filter((e) => e.t <= t).pop() || roughLog[id][0] : null);
  const rough = new Proxy({}, { get: (_, id) => (roughLog[id] ? roughLog[id][roughLog[id].length - 1] : undefined) });
  // two rough looks: `lite` = an actor whose moves toward others go at where the log says they stood; `alone` = an
  // actor whose moves go at the others' `lite` tracks (an attacker's step toward one who runs at it)
  const opts0 = (id) => ({ id, dims: dimsOf(id, cast.get(id) || {}), duration: sceneSpec.duration, zombie: !!(cast.get(id) || {}).zombie, vehicles: vehSpecs, world });
  const lite = (id) => compileTrack(motions[id], { ...opts0(id), actorPoint: (o, point, t) => roughAt(o, t) });
  const alone = (id) => compileTrack(motions[id], { ...opts0(id), actorPoint: (o, point, t) => {
    if (!motions[o]) return null;
    const tr = lite(o);
    return point ? bodyPoint(worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true })), { point }).world : rootAt(tr, t);
  } });
  const targetOf = (c) => {
    const tr = lite(c.on);
    return bodyPoint(worldJoints(tr, evalTrack(tr, c.t, { noReach: true, noBite: true })), { point: c.point ?? "head" }).world;
  };
  const levelOf = (y) => (y < 0.32 ? "floor" : y < 0.7 ? "low" : y < 1.28 ? "mid" : "high");
  const lastHit = {};
  // who holds whom pinned (a `pin` attack): a kill of the pinned one ends the pinner's hold early
  const pins = {};
  // (system pass, engine/combat-levels.js: the fighting level of an actor — cast `combat`, scene `combat` — or null)
  const levelFor = (id) => combatOf(id, cast.get(id) || {}, sceneSpec);
  const pickBlow = (c, level) => {
    const fam = c.family ?? familyOf(c.by);
    // (a grab is asked for by name, never picked)
    let pool = clipNames().map((n) => getClip(n)).filter((k) => k.strike && k.family === fam && k.blow !== "grab" && k.auto !== false && (c.result !== "kill" || fam === "zombie" || k.weapon) && (c.result === "knockdown" ? true : !k.push));
    if (!pool.length) throw new Error(`[H3 motion] attack: no blow of family "${fam}" for "${c.by}"`);
    // (a level's kit: an ORDINARY hero has no technique blows and no combo flow; no level = every blow, as before)
    const lvP = levelFor(c.by);
    pool = levelPool(pool, lvP);
    // the height: the same level, else the nearest one
    const dist = (k) => Math.abs(LEVELS.indexOf(k.level) - LEVELS.indexOf(level));
    const near = Math.min(...pool.map(dist));
    pool = pool.filter((k) => dist(k) === near);
    if (c.result === "knockdown" && pool.some((k) => k.push)) pool = pool.filter((k) => k.push);
    const fresh = pool.filter((k) => k.blow !== lastBlow[c.by]);
    if (fresh.length) pool = fresh;
    const flow = !lvP || lvP.flow ? pool.find((k) => k.blow === FLOW[lastBlow[c.by]]) : null;
    return (flow || pool[(struck[c.by] || 0) % pool.length]).name;
  };
  const pickFall = (blow) => {
    const pool = clipNames().map((n) => getClip(n)).filter((k) => k.fallFor && k.fallFor[blow]).sort((a, b) => a.fallFor[blow] - b.fallFor[blow]);
    const k = pool.find((x) => x.name !== lastFall) || pool[0];
    return k ? k.name : "z_dead_back";
  };
  const contacts = (sceneSpec.contacts || []).map((c) => ({ ...c }));
  // ---- the fall system: one way down for every cause x zone x direction (clips/falls.js)
  const pickFallClip = (q) => {
    const all = clipNames().map((n) => getClip(n)).filter((k) => k.fall && k.name.startsWith("z_") === !!q.zombie);
    const special = ["vehicle", "blast", "height"];
    const fits = (k, lax) =>
      k.fall.dir === q.dir && !!k.fall.low === !!q.low && (!k.fall.side || !q.side || k.fall.side === q.side)
      && (lax > 1 || k.fall.zones.includes(q.zone))
      && (k.fall.causes ? k.fall.causes.includes(q.cause) || (lax > 0 && !special.some((x) => k.fall.causes.includes(x) && !special.includes(q.cause))) : !special.includes(q.cause) || lax > 0);
    for (let lax = 0; lax < 3; lax++) {
      // (`rank` may differ by cause: a shot in the belly folds it, a blow in the body throws it back)
      const rankOf = (k) => (typeof k.fall.rank === "object" ? k.fall.rank[q.cause] ?? k.fall.rank.default ?? 5 : k.fall.rank);
      const pool = all.filter((k) => fits(k, lax)).sort((a, b) => rankOf(a) - rankOf(b));
      if (pool.length) return (pool.find((k) => k.name !== lastFall) || pool[0]).name;
    }
    return null;
  };
  // --- Wave 1b: detect a solid wall right behind a falling body (`z_wall_slump` / `wall_slump`)
  const wallBoxes = [];
  for (const sp of (world || sceneSpec._world || {})?.prefabs || []) {
    if (!sp || !sp.pos || !sp.size) continue;
    const [px, py, pz] = sp.pos, [sx, sy, sz] = sp.size;
    if (sp.type === "wall_box") {
      if (Array.isArray(sp.openings) && sp.openings.length) {
        const alongX = sx >= sz, L = alongX ? sx : sz, H = sy, D = alongX ? sz : sx;
        const ops = [...sp.openings].sort((a, b) => a.x - b.x);
        const pushPart = (c, len, y0, h) => {
          if (len <= 0.02 || h <= 0.02) return;
          const cx = alongX ? px + c : px, cz = alongX ? pz : pz - c, cy = py - H / 2 + y0 + h / 2;
          const wx = alongX ? len : D, wz = alongX ? D : len;
          wallBoxes.push([cx - wx / 2, cx + wx / 2, cy - h / 2, cy + h / 2, cz - wz / 2, cz + wz / 2]);
        };
        let left = -L / 2;
        for (const o of ops) {
          pushPart((left + (o.x - o.w / 2)) / 2, o.x - o.w / 2 - left, 0, H);
          pushPart(o.x, o.w, 0, o.y);
          pushPart(o.x, o.w, o.y + o.h, H - o.y - o.h);
          left = o.x + o.w / 2;
        }
        pushPart((left + L / 2) / 2, L / 2 - left, 0, H);
      } else {
        wallBoxes.push([px - sx / 2, px + sx / 2, py - sy / 2, py + sy / 2, pz - sz / 2, pz + sz / 2]);
      }
    } else if (sp.type === "roller_shutter" && (sp.open ?? 0) < 0.25) {
      wallBoxes.push([px - sx / 2, px + sx / 2, py - sy / 2, py + sy / 2, pz - sz / 2, pz + sz / 2]);
    }
  }
  const wallBehind = (x, y, z, bx, bz, scale = 1) => {
    if (!wallBoxes.length) return null;
    const bl = Math.hypot(bx, bz);
    if (bl < 1e-4) return null;
    const ux = bx / bl, uz = bz / bl;
    let best = null;
    for (const [minX, maxX, minY, maxY, minZ, maxZ] of wallBoxes) {
      if (minY > y + 0.55 * scale || maxY < y + 1.45 * scale) continue;
      let tx0, tx1, tz0, tz1;
      if (Math.abs(ux) < 1e-8) { if (x < minX || x > maxX) continue; tx0 = -Infinity; tx1 = Infinity; }
      else { const a = (minX - x) / ux, b = (maxX - x) / ux; tx0 = Math.min(a, b); tx1 = Math.max(a, b); }
      if (Math.abs(uz) < 1e-8) { if (z < minZ || z > maxZ) continue; tz0 = -Infinity; tz1 = Infinity; }
      else { const a = (minZ - z) / uz, b = (maxZ - z) / uz; tz0 = Math.min(a, b); tz1 = Math.max(a, b); }
      const tEnter = Math.max(tx0, tz0), tExit = Math.min(tx1, tz1);
      if (tExit < tEnter || tEnter < 0.06 * scale || tEnter > 0.52 * scale) continue;
      const nx = tx0 > tz0 ? (ux > 0 ? -1 : 1) : 0;
      const nz = tx0 > tz0 ? 0 : (uz > 0 ? -1 : 1);
      if (-(ux * nx + uz * nz) < 0.65) continue;
      if (!best || tEnter < best.dist) best = { dist: tEnter, nx, nz };
    }
    return best;
  };
  // --- pressed flat (owner 2026-12-10, squash.js): one of the dead crushed by a collapse or run over (a vehicle contact
  //   with `crush: true`), or smashed on hard ground by a fall from a height, is pressed flat — the head always squashed —
  //   and random arms / legs / the head come loose (sever.js `squash`: squeezed out sideways, flat too). `scene.flatten:
  //   false` = none of it; `scene.dismember: false` or cast `sever: false` = flat but whole.
  //   o: k (height left, 0.14 = flat), dur, spread, odds (× the chance of each part), most (parts at most), ring (dust ring
  //   on the ground, × its size)
  const flatten = (id, t, from, o = {}) => {
    if (!zombieOf(id) || sceneSpec.flatten === false || !motions[id]) return;
    add(id, "flats", { t, dur: o.dur ?? 0.16, k: o.k ?? 0.14, spread: o.spread ?? 0.22, ...(o.ring ? { ring: o.ring } : {}) });
    if (sceneSpec.dismember === false || (cast.get(id) || {}).sever === false || o.most === 0) return;
    const seed = [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) * 0.71 + t * 7.13, odds = o.odds ?? 1;
    const parts = [["armL", 0.45], ["armR", 0.45], ["legL", 0.35], ["legR", 0.35], ["head", 0.3]].filter(([, pr], k) => hash01(seed + k * 3.37) < pr * odds).map(([pt]) => pt);
    if (!parts.length && (o.least ?? 1) > 0) parts.push(["armL", "armR", "legL", "legR", "head"][Math.floor(hash01(seed + 9.1) * 5) % 5]);
    for (const part of parts.slice(0, o.most ?? 3)) {
      const deep = hash01(seed + part.length * 2.9 + part.charCodeAt(part.length - 1)) < 0.5;
      const at = part === "head" ? "neck" : part.startsWith("arm") ? (deep ? "shoulder" : "elbow") : deep ? "hip" : "knee";
      add(id, "severs", { t: t + 0.03, part, at, from, squash: true, ...(o.k ? { k: Math.max(o.k, 0.18) } : {}) });
    }
  };
  // --- a head smashed in (owner 2026-12-10, "đập nát đầu" → "chỉ lõm 1 chút và có vết nứt", docs/h3-death-kinds.md; drawn
  //   by headsmash.js, the puff by fx-scene.js): a dent + cracks where the blow lands — the blow comes `down` (a stomp, a
  //   hammer from above, a thing dropped on it) or from `from` (an actor id / [x, z] / [x, y, z]); `dent` = its depth as a
  //   share of the head radius (default 0.14)
  const smashHead = (id, t, o = {}) => {
    if (!motions[id] || (extra[id] && extra[id].heads.length)) return;
    const tr = lite(id), H = worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true })).headP;
    let d = [0, -1, 0];
    const src = typeof o.from === "string" && motions[o.from] ? (() => { const b = rootAt(lite(o.from), t); return [b.x, (b.y || 0) + 1.4, b.z]; })()
      : Array.isArray(o.from) ? (o.from.length >= 3 ? o.from : [o.from[0], H.y, o.from[1]]) : null;
    if (src) {
      const h = [H.x - src[0], 0, H.z - src[2]], l = Math.hypot(h[0], h[2]) || 1;
      d = o.down ? [(h[0] / l) * 0.3, -1, (h[2] / l) * 0.3] : [h[0] / l, o.dy ?? (o.down === false ? 0 : -0.25), h[2] / l];
    }
    add(id, "heads", { t, dent: o.dent ?? 0.14, dir: d, dur: o.dur ?? 0.06, at: [H.x, H.y, H.z], ...(o.drop ? { drop: o.drop, dropH: o.dropH } : {}) });
  };
  // --- a body cut in half at the waist (owner 2026-12-10, "cắt đôi", docs/h3-death-kinds.md; the lower half is drawn by
  //   cut.js): the upper half drops to the ground (`z_cut_drop` / `cut_drop`); the dead are not killed by it (only a head
  //   blow kills them) — they crawl on by the arms at what cut them (or at what they were after), then lie clawing at it;
  //   the living die of it. `from` = an actor id / [x, z] (where the blow came from), `kill` / `then` override.
  const cutBody = (id, t, o = {}) => {
    if (!motions[id] || (extra[id] && extra[id].cuts.length)) return;
    const V = motions[id], zombie = zombieOf(id), DV = dimsOf(id, cast.get(id) || {}), tr = lite(id);
    const r1 = rootAt(tr, t), r0 = rootAt(tr, Math.max(0, t - 0.06)), dt = Math.min(0.06, t) || 0.06;
    const fromXZ = typeof o.from === "string" && motions[o.from] ? (() => { const b = rough[o.from] || rootAt(lite(o.from), t); return [b.x, b.z]; })() : Array.isArray(o.from) ? [o.from[0], o.from[o.from.length - 1]] : null;
    add(id, "cuts", { t, from: fromXZ, vel: [(r1.x - r0.x) / dt, (r1.z - r0.z) / dt] });
    const before = o.before ?? V.segs.filter((s) => s.t0 <= t).sort((a, b) => a.t0 - b.t0).pop();
    const kill = o.kill ?? !zombie, name = zombie ? "z_cut_drop" : "cut_drop";
    let then = o.then;
    if (!then && !kill && zombie) {
      const crawl = getClip("z_crawl"), down = getClip(name).dur + 0.05, pace = (crawl.stride / crawl.dur) * DV.k * DV.scale;
      const prey = typeof o.from === "string" && motions[o.from] ? o.from : before && before.to && !Array.isArray(before.to) && before.to.actor ? before.to.actor : null;
      if (prey) {
        // (the half lies with its arms out at its prey: from the waist that is about its own length off — near enough
        //  already, it only reaches; never a crawl backwards)
        const goal = roughAt(prey, t) || r1;
        const gap = 0.95 + 0.35 * (Math.abs(Math.sin(t * 91.7 + r1.x * 12.9 + r1.z * 78.2) * 43758.5453) % 1);
        const far = Math.hypot(r1.x - goal.x, r1.z - goal.z) - gap, arriveDt = down + Math.max(0, far) / pace + 0.4;
        then = far > 0.3
          ? [{ dt: down, clip: "z_crawl", to: { actor: prey, gap, at: t + down }, arriveDt, fade: 0.45 }, { dt: arriveDt, clip: "z_prone_reach", fade: 0.5 }]
          : [{ dt: down, clip: "z_prone_reach", face: { actor: prey, at: t + down }, fade: 0.5 }];
      } else then = [{ dt: down, clip: "z_prone_reach", fade: 0.5 }];
    }
    // (it keeps the way it faces — it falls toward what cut it, never turns away; a body on the move is carried on over
    //  the ground by its own speed while it drops: the clip's 0.25 m forward x the speed)
    goDown(id, t, { cause: "cut", zone: "cut", kill, fall: name, then, before });
    const sp = Math.hypot(r1.x - r0.x, r1.z - r0.z) / dt, drop = V.segs.find((s) => s.clip === name && Math.abs(s.t0 - t) < 1e-6);
    if (drop) drop.fade = 0.12; // (arms flung out of a run: a little longer than a fall's 0.07)
    if (drop && sp > 0.6) drop.rootScale = Math.min(6, (sp * 0.42) / 0.25);
  };
  /** Put `id` down at t: the fall by cause / zone / direction, eyes closed if it is a kill, the get-up after it if not. */
  const goDown = (id, t, o) => {
    const V = motions[id], zombie = zombieOf(id), DV = dimsOf(id, cast.get(id) || {});
    if (o.kill && pins[id] && t < pins[id].t2) {
      // (killed while pinned: the one who pins it lets go)
      const P = pins[id], end = t + 0.3;
      if (P.after) P.after.t0 = end;
      if (P.upper) P.upper.t0 = end - 0.12;
      for (const h of P.holds) h.t1 = Math.min(h.t1, t + 0.06);
      P.t2 = t;
    }
    const tr = lite(id), r = rootAt(tr, t);
    const pelvisY = (worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true })).pelvisP.y - (r.y || 0)) / DV.scale;
    const lying = pelvisY < 0.3, low = !lying && pelvisY < 0.62;
    // a round that lands: the gun x the zone decide (ballistics.js) — only when the scene names the gun
    const shot = o.gun && o.cause === "shot" && !o.fall && !o.dir
      ? shotPlan({ gun: o.gun, zone: o.spot ?? o.zone, side: o.side, at: o.at, sever: o.sever, topple: o.topple, from: o.from, root: r, zombie, t, last: lastFall, pick: pickFallClip,
        seed: [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) })
      : null;
    if (shot && shot.nudge) {
      // (a small round in the body: a jolt, breaks its stride and limps on)
      add(id, "hits", { t, from: o.from ? [o.from.x, o.from.z] : undefined, strength: shot.nudge.strength,
        side: shot.nudge.side, region: o.spot ?? o.zone, contactSide: o.side });
      const b = o.before, gait = b && getClip(b.clip);
      const limpName = zombie ? "z_limp" : "limp";
      if (gait && gait.kind === "cycle" && !/crawl|swim|stairs|ladder|rope|balance|wade/.test(gait.name) && sceneSpec.limp !== false && o.limp !== false) {
        if (gait.name !== limpName || t - b.t0 > 0.35) {
          const st = getClip(zombie ? "z_stagger_back" : "hit_gut");
          const again = t + st.dur;
          const limp = getClip(limpName);
          const follow = V.segs.filter((s) => s.t0 > again).sort((a, b) => a.t0 - b.t0)[0];
          V.segs = V.segs.filter((s) => s.t0 < t - 1e-6 || s.t0 > again + 0.3);
          V.segs.push({ t0: t, clip: st.name, face: o.from ? [o.from.x, o.from.z] : undefined, fade: 0.08, impact: true, rootScale: 0.35 });
          let arrive = undefined;
          if (b.arrive != null && b.to) {
            const atNow = rootAt(lite(id), Math.min(sceneSpec.duration, again));
            const goal = Array.isArray(b.to) ? { x: b.to[0], z: b.to[1] } : (b.to.actor ? roughAt(b.to.actor, again) || atNow : atNow);
            const gap = Array.isArray(b.to) ? 0 : (b.to.gap ?? 1);
            const far = Math.max(0.2, Math.hypot(atNow.x - goal.x, atNow.z - goal.z) - gap);
            arrive = again + far / ((limp.stride / limp.dur) * DV.k * DV.scale) + 0.25;
            if (follow && Math.abs(follow.t0 - b.arrive) < 0.05) {
              V.segs = V.segs.filter((s) => s !== follow);
              V.segs.push({ ...follow, t0: arrive });
            }
          }
          if (!V.segs.some((s) => s.t0 > t && s.t0 <= again + 0.3)) {
            const nextSeg = { ...b, t0: again, clip: limpName, fade: 0.22 };
            delete nextSeg.paceK; delete nextSeg.mods;
            if (nextSeg.to && !Array.isArray(nextSeg.to)) nextSeg.to = { ...nextSeg.to, at: again };
            if (arrive != null) { nextSeg.arrive = arrive; delete nextSeg.pace; }
            else { delete nextSeg.arrive; nextSeg.pace = limpName; }
            V.segs.push(nextSeg);
          }
        }
      }
      return "nudge";
    }
    if (shot && shot.sever) add(id, "severs", { t, ...shot.sever, from: o.from ? [o.from.x, o.from.z] : null });
    // (a blast: the parts it takes off — `sever: ["armL", "legR", …]`, set by the explosion expansion below; fx-scene.js)
    if (o.cause === "blast" && Array.isArray(o.sever)) {
      for (const part of o.sever) {
        const deep = hash01(t * 13.7 + part.length * 3.1 + String(id).length + (o.burst ? part.charCodeAt(part.length - 1) : 0)) < (o.burst ? 0.7 : 0.5);
        const at = part === "head" ? "neck" : part.startsWith("arm") ? (deep ? "shoulder" : "elbow") : deep ? "hip" : "knee";
        add(id, "severs", { t, part, at, from: o.from ? [o.from.x, o.from.z] : null, ...(o.burst ? { burst: true } : {}) });
      }
    }
    // (a fall from a height onto hard ground — owner 2026-12-10: the dead are smashed: from 3.5 m killed and squashed, from
    //  7 m pressed nearly flat with parts loose; `soft: true` (water, a mattress, a pile of bodies) or `smash: false` = none)
    const dropH = o.cause === "height" ? (r.y || 0) - (o.to ?? 0) : 0;
    const smash = zombie && dropH >= (sceneSpec.smashFrom ?? 3.5) && !o.soft && o.smash !== false && sceneSpec.flatten !== false;
    if (smash) o.kill = true;
    if (o.kill) killed.set(id, Math.min(t, killed.get(id) ?? Infinity));
    const dead = o.kill ? { expr: "dead_closed", hands: "limp" } : {};
    // what it held it lets go; what it was doing is over
    V.segs = V.segs.filter((s) => s.t0 < t - 1e-6);
    if (o.kill) for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04;
    let ends = "supine";
    if (o.cause === "height") {
      // the drop: the body in the air until the ground, then the landing
      const y0 = r.y || 0, to = o.to ?? 0;
      const tLand = t + Math.sqrt(Math.max(0, (2 * (y0 - to)) / 9.81));
      const landing = !zombie && o.land === "feet" ? "land_feet" : o.fall ?? pickFallClip({ zombie, cause: "height", zone: "torso", dir: o.land === "back" ? "back" : "front" });
      V.segs.push({ t0: t, clip: zombie ? "z_fall_air" : "fall_air", drop: { to }, fade: 0.18 }, { t0: tLand, clip: landing, y: to, fade: 0.04, impact: true, ...(landing === "land_feet" ? {} : dead) });
      ends = getClip(landing).fall.ends;
      if (smash) {
        const hard = dropH >= (sceneSpec.smashHard ?? 7);
        flatten(id, tLand + 0.02, null, hard ? { k: 0.3, dur: 0.08, spread: 0.26, odds: 1, most: 3, ring: 1.4 } : { k: 0.55, dur: 0.08, spread: 0.14, odds: 0.5, most: 1, least: 0, ring: 1 });
      }
      t = tLand;
    } else if (lying) {
      // one that already lies on the ground does not fall again: it goes still (or stays as it is)
      const J = worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true }));
      const faceDown = new V3(0, 0, 1).applyQuaternion(J._F.pelvisQ).y < -0.3;
      if (o.kill) V.segs.push({ t0: t, clip: faceDown ? "z_dead_still_front" : "z_dead_still", fade: 0.25, ...dead });
      return;
    } else if (o.cause === "stairs") {
      // head over heels down a flight: `to: [x, z]` = the foot of the stairs, `toY` = its height
      const name = o.fall ?? ((zombie ? "z_" : "") + "stairs_tumble");
      const dur = getClip(name).dur;
      V.segs.push({ t0: t, clip: name, to: o.toPos, ramp: { to: o.toY ?? 0, over: dur * 0.8 }, fade: 0.07, impact: true, ...dead });
      ends = "prone";
    } else if (o.cause === "rail") {
      // over a rail: over it, a drop if the far side is lower, the landing
      let back = o.dir ? o.dir === "back" : true, yaw;
      if (o.from) {
        const dx = o.from.x - r.x, dz = o.from.z - r.z, c0 = Math.cos(r.yaw), s0 = Math.sin(r.yaw);
        if (!o.dir) back = dx * s0 + dz * c0 > 0; // it comes from the front: over backward
        yaw = back ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz);
      }
      const pre = zombie ? "z_" : "";
      const over = getClip(pre + (back ? "over_rail_back" : "over_rail_fwd")), land = pre + (back ? "rail_land_front" : "rail_land_back");
      const y0 = r.y || 0, to = o.to ?? 0, after = over.dur * 0.8;
      const tLand = t + after + Math.sqrt(Math.max(0, (2 * (y0 - to)) / 9.81)) + (y0 - to > 0.2 ? 0 : over.dur * 0.2);
      V.segs.push({ t0: t, clip: over.name, yaw, drop: { to, after }, fade: 0.07, impact: true, ...dead }, { t0: tLand, clip: land, y: to, fade: 0.05, impact: true, ...dead });
      ends = back ? "prone" : "supine";
      t = tLand;
    } else {
      // the direction: away from where the hit comes from, by quarters of the body's own facing
      let dir = o.dir, away = null;
      if (o.from) {
        const dx = o.from.x - r.x, dz = o.from.z - r.z, len = Math.hypot(dx, dz);
        if (len > 1e-4) {
          const c0 = Math.cos(r.yaw), s0 = Math.sin(r.yaw);
          const th = Math.atan2(dx * c0 - dz * s0, dx * s0 + dz * c0); // 0 = it comes from the front, + = from its left
          dir ??= Math.abs(th) < 0.87 ? "back" : Math.abs(th) > 2.27 ? "front" : th > 0 ? "right" : "left";
          away = [-dx / len, -dz / len];
        }
      }
      // (a leg that is SHOT from under it: it goes down forward over that leg, wherever the shot came from)
      if (!o.dir && o.zone === "leg" && o.cause === "shot") dir = "front";
      dir ??= "back";
      // (Wave 1b: a head hit from the front with a solid wall right behind it slumps down the wall instead of clipping into it)
      const backDir = away || [-Math.sin(r.yaw), -Math.cos(r.yaw)];
      const wallHit = !o.fall && !o.topple && o.wallSlump !== false && sceneSpec.wallSlump !== false && !low && !lying
        && dir === "back" && o.zone === "head" && o.gun !== "heavy" && ["melee", "shot", "push"].includes(o.cause)
        ? wallBehind(r.x, r.y || 0, r.z, backDir[0], backDir[1], DV.scale) : null;
      // (hit from the front by a blow: the kind of blow shapes the fall, as before)
      let name = wallHit ? (zombie ? "z_wall_slump" : "wall_slump") : (shot && shot.fall) || o.fall;
      if (!name && dir === "back" && zombie && o.cause === "melee" && o.zone === "head" && o.kill && o.blow) name = pickFall(o.blow);
      if (!name && low && zombie && dir === "back") name = "z_knockoff_crouch";
      // (a vehicle from the side: the side fall, thrown as far as a vehicle throws)
      let scale = wallHit ? undefined : o.cause === "vehicle" ? clamp((o.speed ?? 8) / 8, 0.5, 1.6) : o.cause === "blast" && o.throwK ? o.throwK : shot && shot.fall ? shot.scale : undefined;
      if (!name && o.cause === "vehicle" && (dir === "left" || dir === "right")) {
        name = (zombie ? "z_" : "") + "knockdown_side_" + (dir === "right" ? "r" : "l");
        scale *= 3.2;
      }
      name ??= pickFallClip({ zombie, cause: o.cause, zone: o.zone, dir, side: o.side }) ?? (zombie ? "z_knockdown_back" : "knockdown_back");
      lastFall = name;
      // it turns into its fall: the clip's own fall axis points away from the hit (or faces out from the wall for wall slump)
      const yaw = wallHit ? Math.atan2(wallHit.nx, wallHit.nz) : shot && shot.fall ? shot.yaw : !away ? undefined : dir === "back" ? Math.atan2(-away[0], -away[1]) : dir === "front" ? Math.atan2(away[0], away[1]) : dir === "right" ? Math.atan2(away[1], -away[0]) : Math.atan2(-away[1], away[0]);
      V.segs.push({ t0: t, clip: name, yaw, fade: 0.07, impact: true, rootScale: scale, ...(o.rate ? { rate: o.rate } : {}), ...dead });
      ends = (getClip(name).fall || {}).ends || "supine";
    }
    // what follows: `then` (counted from the hit), or by default — if it is not dead — it gets up and comes on again
    let then = o.then;
    if (!then && !o.kill && zombie && o.zone === "leg" && ends !== "feet") {
      // a leg is gone: it does not get up — if it landed on its back, roll over onto its front first (`z_roll_prone` / `_turn`),
      // then crawl on after what it was after (or lie there, clawing)
      const b = o.before, gait = b && getClip(b.clip), crawl = getClip("z_crawl");
      const down = (getClip(V.segs[V.segs.length - 1].clip).dur || 1.2) + 0.05;
      const lies = rootAt(lite(id), Math.min(sceneSpec.duration, t + down));
      const preyId = gait && gait.kind === "cycle" && b.to && !Array.isArray(b.to) ? b.to.actor
        : (shot || o.cause === "shot") && o.fromActor && motions[o.fromActor] ? o.fromActor : null;
      const goal = preyId ? (roughAt(preyId, t) || o.from || lies) : o.from;
      let roll = null, rollDur = 0;
      if (ends === "supine") {
        let rollClip = "z_roll_prone";
        if (goal) {
          const toPrey = Math.atan2(goal.x - lies.x, goal.z - lies.z);
          // `z_roll_prone` leaves the body facing `lies.yaw + pi`; `z_roll_prone_turn` turns back to `lies.yaw` (toward a prey in front)
          if (Math.abs(wrapPi(toPrey - lies.yaw)) <= Math.PI * 0.5) rollClip = "z_roll_prone_turn";
        }
        roll = { dt: down, clip: rollClip, fade: 0.25 };
        rollDur = getClip(rollClip).dur;
      }
      const startDt = down + rollDur;
      if (gait && gait.kind === "cycle" && b.to && !Array.isArray(b.to)) {
        const gTarget = roughAt(b.to.actor, t) || lies;
        const far = Math.max(0.2, Math.hypot(lies.x - gTarget.x, lies.z - gTarget.z) - (b.to.gap ?? 1));
        const arriveDt = startDt + far / ((crawl.stride / crawl.dur) * DV.k * DV.scale) + 0.4;
        then = [...(roll ? [roll] : []), { dt: startDt, clip: "z_crawl", to: { ...b.to, at: t + startDt }, arriveDt, fade: 0.45 }];
        // (a round: when it is there it lies and claws at its prey — it does not get up)
        if (shot || o.cause === "shot") then.push({ dt: arriveDt, clip: "z_prone_reach", fade: 0.5 });
      } else if ((shot || o.cause === "shot") && o.fromActor && motions[o.fromActor]) {
        // (it was not after anyone: now it goes at what shot it — by its arms, the pace of a crawl with a dead leg)
        const gTarget = roughAt(o.fromActor, t) || o.from || lies;
        // (how near it gets is a seeded throw: several that crawl at one prey do not end on the same spot)
        const gap = 0.9 + 0.9 * (Math.abs(Math.sin(t * 91.7 + lies.x * 12.9 + lies.z * 78.2) * 43758.5453) % 1);
        const far = Math.max(0.2, Math.hypot(lies.x - gTarget.x, lies.z - gTarget.z) - gap);
        const arriveDt = startDt + far / ((crawl.stride / crawl.dur) * DV.k * DV.scale) + 0.4;
        then = [...(roll ? [roll] : []), { dt: startDt, clip: "z_crawl", to: { actor: o.fromActor, gap, at: t + startDt }, arriveDt, fade: 0.45 }, { dt: arriveDt, clip: "z_prone_reach", fade: 0.5 }];
      } else then = [...(roll ? [roll] : []), { dt: startDt, clip: "z_prone_reach", fade: 0.5 }];
    }
    if (!then && !o.kill && ends === "feet") {
      const lasts = getClip(V.segs[V.segs.length - 1].clip).dur || 0.9;
      then = [{ dt: lasts + 0.08, clip: zombie ? "z_idle" : "idle_alert", fade: 0.25 }];
    }
    if (!then && !o.kill && ends !== "feet") {
      const up = (zombie ? "z_" : "") + (ends === "prone" ? "getup_front" : "getup_back");
      // (not before the fall is over)
      const lasts = getClip(V.segs[V.segs.length - 1].clip).dur || 1.2;
      const rise = Math.max(1.6, lasts + 0.25);
      then = [{ dt: rise, clip: up, fade: ends === "side" ? 0.6 : 0.3 }];
      const b = o.before, gait = b && getClip(b.clip);
      if (zombie && gait && gait.kind === "cycle" && b.to && !Array.isArray(b.to)) {
        const lies = rootAt(lite(id), Math.min(sceneSpec.duration, t + 1.5)), goal = roughAt(b.to.actor, t) || lies;
        const far = Math.max(0.2, Math.hypot(lies.x - goal.x, lies.z - goal.z) - (b.to.gap ?? 1));
        then.push({ dt: rise + 2.2, clip: b.clip, to: { ...b.to, at: t + rise + 2.2 }, arriveDt: rise + 2.2 + far / ((gait.stride / gait.dur) * DV.k * DV.scale) + 0.3, through: b.through, fade: 0.3 });
      } else then.push({ dt: rise + 2.2, clip: zombie ? "z_idle" : "idle_alert", fade: 0.3 });
    }
    for (const n of o.kill ? [] : then || []) {
      const { dt, arriveDt, ...seg } = n;
      const arrive = arriveDt != null ? t + arriveDt : seg.arrive;
      V.segs.push({ ...seg, t0: t + dt, arrive, to: seg.to && !Array.isArray(seg.to) ? { ...seg.to, at: seg.to.at ?? arrive } : seg.to });
    }
  };
  // (blows with a time are taken in order of time; with `t: "meet"` among them the stage's own order counts)
  const attacks = contacts.filter((c) => c.kind === "attack");
  if (attacks.every((c) => typeof c.t === "number")) attacks.sort((a, b) => a.t - b.t);
  const REACH = { bat: 1.3, blade: 1.15, knife: 0.8, unarmed: 0.9, zombie: 0.78, longgun: 1.1 };
  const zombieOf = (id) => !!(cast.get(id) || {}).zombie;
  // (back to the stance after a living recoil: a held pose goes on in its own rhythm, as if never broken off)
  const backSeg = (back, t, fade) => ({ clip: back.clip, yaw: back.yaw, t0: t, fade, _rcBack: true,
    ...(back.ref ? { offset: (t - back.ref[0]) * back.ref[2] + back.ref[1], rate: back.ref[2] } : {}) });
  const fightLog = []; // (system pass: every blow as it was expanded — read by pipeline/h3/fight-check.mjs as `tracks.fight`)
  const lastKill = {}; // (system pass: a level's kill spacing)
  const pickRideBlow = (c, level, side) => {
    const fam = c.family ?? familyOf(c.by);
    const suf = side === "l" ? "_l" : "";
    let base = "ride_strike_over";
    if (fam === "lance") base = "ride_lance";
    else if (fam === "knife") base = "ride_strike_thrust";
    else if (fam === "blade") base = level === "low" || level === "floor" ? "ride_strike_under" : "ride_strike_over";
    else if (fam === "bat" || fam === "longgun") base = lastBlow[c.by] === "down" ? "ride_strike_back" : "ride_strike_over";
    else if (fam === "unarmed") base = (c.blow === "kick" || level === "low" || level === "floor") ? "ride_kick" : "ride_punch";
    return getClip(base + suf) ? base + suf : base;
  };
  // (fight v2a, combat-levels.js LEVELS fin / miss: a hero under ELITE does not kill every one of the dead with its first
  //  blow — a share of its hand kills (`fin`: ORDINARY 1 in 2, SKILLED 1 in 3, ELITE 1 in 8) get a SET-UP first: a body
  //  blow that throws the dead back half a step (on it comes again, the kill meets it), or — a share of those (`miss`:
  //  ORDINARY 1 in 2) — a swing that comes too soon and cuts the air, then half a step back out of its reach. Only
  //  `t: "meet"` + `move: "auto"` kills of the dead on foot (the stage leaves the timing to the engine); never from a
  //  vehicle. `setup: false` on the blow / scene `setups: false` = none; `setup: true | "body" | "miss"` = that one.)
  if (sceneSpec.setups !== false) {
    const acc = {};
    for (let i = 0; i < attacks.length; i++) {
      const c = attacks[i];
      if (c._setup || c.setup === false || typeof c.t === "number" || (c.move && c.move !== "auto") || c.cut) continue;
      if (!motions[c.by] || !motions[c.on] || zombieOf(c.by) || !zombieOf(c.on)) continue;
      const lv = levelFor(c.by), kill = c.result === "kill" || (c.result == null && (c.point ?? "head") === "head");
      if (!lv || !kill || riderAt(c.by, c.from ?? 0)) continue;
      const a = (acc[c.by] ||= { fin: 0.5, miss: 0.5 });
      let kind = c.setup === "miss" || c.setup === "body" ? c.setup : null;
      if (!kind && c.setup !== true) {
        a.fin += lv.fin;
        if (a.fin < 1 - 1e-9) continue;
        a.fin -= 1;
      }
      if (!kind) {
        a.miss += lv.miss;
        kind = a.miss >= 1 - 1e-9 ? ((a.miss -= 1), "miss") : "body";
      }
      const miss = kind === "miss";
      // (the kill after it waits for the dead one to come on — no run-up that would cut the set-up's swing short)
      if (c.approach == null) c.approach = false;
      attacks.splice(i, 0, { kind: "attack", t: "meet", by: c.by, on: c.on, move: "auto", family: c.family, from: c.from, _setup: kind, point: miss ? "head" : "chest", result: miss ? "miss" : "stagger", ...(miss ? { approach: false } : {}), ...(c.id ? { id: `${c.id}_setup` } : {}) });
      i++;
    }
  }
  for (const c of attacks) {
    const A = motions[c.by], V = motions[c.on];
    if (!A) throw new Error(`[H3 motion] attack: "${c.by}" has no motion`);
    const DA = dimsOf(c.by, cast.get(c.by) || {});
    // (system pass: the blow's tempo — the contact's `tempo`, else its level's (cast / scene `combat`), else none = as before)
    const lvA = levelFor(c.by), tempo = c.tempo ?? (lvA ? lvA.tempo : null), TP = TEMPO[tempo] || null;
    // `t: "meet"` — the blow lands the moment the two are in range of each other: the one who comes does not stop and
    // wait to be hit, the swing starts while it is still coming. `dt` = at the earliest that long after this
    // attacker's blow before (a chain; default 0.55 s), `from` = not before that time.
    const meet = typeof c.t !== "number";
    if (meet) {
      const known = c.move && c.move !== "auto" ? getClip(c.move) : null;
      const rider0 = riderAt(c.by, c.from ?? 0);
      const reach = ((c.gap ?? (known && known.range) ?? (rider0 ? 1.55 : REACH[c.family ?? familyOf(c.by)]) ?? 1) + 0.2) * DA.scale;
      const lead = known ? (known.strike.u * known.dur) / ((c.rate ?? 1) * (TP ? TP.pre : 1)) : 0.36;
      const ta = alone(c.by), tv = V ? lite(c.on) : null;
      // (a level: a blow that will kill comes no sooner than the level's kill spacing after its last kill — ORDINARY 1.2 s)
      const killNext = lvA && (c.result === "kill" || (c.result == null && (c.point ?? "head") === "head"));
      const first = Math.max(c.from ?? 0, (lastHit[c.by] ?? -9) + (c.dt ?? (TP ? TP.dt : 0.55)), lead, killNext ? (lastKill[c.by] ?? -9) + lvA.killGap : -9);
      let best = first, bestD = Infinity, found = null;
      for (let t = first; tv && t <= sceneSpec.duration; t += 1 / 60) {
        // (the attacker where it is when the blow STARTS — or on its vehicle at t —, the other where it is when it lands)
        const rs = riderAt(c.by, t);
        const a = rs ? rs.pos : rootAt(ta, t - lead), v = rootAt(tv, t);
        const d = Math.hypot(v.x - a.x, v.z - a.z);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
        if (d <= reach) {
          found = t;
          break;
        }
      }
      c.t = found ?? best;
      // (a set-up that misses swings one beat too soon — the dead one still that far out of reach —, so the kill after it
      //  lands where and when the blow would have landed alone: no body that walks on into the fighter while it recovers)
      //  A dead one already in reach when the try may start (it stands at him clawing) is not missed: the set-up becomes a body
      //  blow that throws it back, the kill then meets it at the blow's range.
      if (c.result === "miss" && found != null && found <= first + 1e-6) Object.assign(c, { result: "stagger", _setup: "body", point: "chest", approach: undefined });
      else if (c.result === "miss" && found != null) c.t = Math.max(first, found - (c.dt ?? (TP ? TP.dt : 0.55)));
      // one that does not come (it lies where a blow left it, it stands off): the attacker goes to it — it does not
      // stand and wait for a body on the ground to get up (`chase: false` = it does wait)
      if (tv && c.chase !== false && !riderAt(c.by, first)) {
        const d0 = Math.hypot(rootAt(tv, first).x - rootAt(ta, first - lead).x, rootAt(tv, first).z - rootAt(ta, first - lead).z);
        const d1 = Math.hypot(rootAt(tv, first + 0.5).x - rootAt(ta, first - lead).x, rootAt(tv, first + 0.5).z - rootAt(ta, first - lead).z);
        // (only one that will never come, or one that is DOWN at that moment: a run that starts later is not "standing off")
        const down = worldJoints(tv, evalTrack(tv, Math.min(sceneSpec.duration, first), { noReach: true, noBite: true })).pelvisP.y < 0.45 * DA.scale;
        if (d0 > reach && d1 > d0 - 0.1 && (found == null || down)) {
          const run = getClip(zombieOf(c.by) ? "z_run" : "run");
          c.t = first + (d0 - reach) / ((run.stride / run.dur) * DA.k * DA.scale) + 0.35;
        }
      }
    }
    let spot = V ? targetOf(c) : null;
    const level = spot ? levelOf(spot.y / DA.scale) : "high";
    const ride = riderAt(c.by, c.t);
    const vPosRide = ride && V ? rootAt(lite(c.on), c.t) : spot;
    const rideAcross = ride && vPosRide ? (vPosRide.x - ride.vp.x) * Math.cos(ride.vp.yaw) - (vPosRide.z - ride.vp.z) * Math.sin(ride.vp.yaw) : -0.5;
    const rideSide = rideAcross > 0.08 ? "l" : "r";
    if (!c.move || c.move === "auto") c.move = ride ? pickRideBlow(c, level, rideSide) : pickBlow(c, level);
    else if (ride && rideSide === "l" && !c.side && /^ride_/.test(c.move) && !c.move.endsWith("_l") && getClip(c.move + "_l")) c.move += "_l";
    const clip = getClip(c.move);
    if (!clip || !clip.strike) throw new Error(`[H3 motion] attack: "${c.move}" is not an attack clip (it needs a strike)`);
    assertZombieMove(zombieOf(c.by), clip, c); // (ZOMBIE_MARTIAL: the dead never use a human martial / weapon move)
    lastBlow[c.by] = clip.blow;
    struck[c.by] = (struck[c.by] || 0) + 1;
    const rate = c.rate ?? 1;
    const dur = clip.dur / rate;
    // (a `t: "meet"` blow — its time is the engine's to choose — whose run-up (below) does not fit between the recovery of the
    //  attacker's blow before and its wind-up lands later: the attacker runs there at its gait's own pace. Squeezed into the
    //  gap it ran at twice that pace, its legs cycling so fast the knee swung 70 degrees in two frames — _h3_fall_test fm 12.87 s)
    if (meet && spot && c.approach !== false && lastHit[c.by] != null) {
      const end = clipRoot(clip, 1), step = Math.hypot(end.x, end.z) * DA.k * DA.scale, gap0 = (c.gap ?? clip.range ?? 1) * DA.scale;
      const gait = getClip(typeof c.approach === "string" ? c.approach : zombieOf(c.by) ? "z_run" : "run");
      const speed = (gait.stride / gait.dur) * DA.k * DA.scale;
      for (let k = 0; k < 3; k++) {
        const t0k = TP ? attackLayout(clip, c.t, rate, tempo).t0 : c.t - clip.strike.u * dur;
        const from = rootAt(alone(c.by), Math.max(0, t0k));
        const d = Math.hypot(spot.x - from.x, spot.z - from.z);
        if (d - gap0 - step * 2 <= 0.05) break;
        const need = clamp((d - gap0 - step) / speed + 0.3, 0.45, 2), short = need - (t0k - lastHit[c.by] - 0.15);
        // (a run-up a little short of its time just runs a little faster — only one squeezed by more than a quarter waits;
        //  the first one counts, its later rounds only follow the target)
        if (short <= (k === 0 ? need * 0.25 : 1e-3)) break;
        c.t += short;
        spot = targetOf(c);
      }
    }
    // (a tempo: the wind-up and the follow-through each at their own speed, the strike still on c.t)
    const LY = TP ? attackLayout(clip, c.t, rate, tempo) : null;
    const t0 = LY ? LY.t0 : c.t - clip.strike.u * dur, t1 = LY ? LY.t1 : t0 + dur;
    const point = c.point ?? (c.cut ? "pelvis" : "head"); // (a cut in half lands at the waist)
    const missed = c.result === "miss"; // (fight v2a: a set-up swing that cuts the air — no hit, no hit-stop, no reaction)
    let gap = (c.gap ?? clip.range ?? 1) * DA.scale;
    // (it swings where it stands — the step in the swing does not carry it on into the dead one's path: the try after it
    //  then meets the body at the blow's own range)
    if (missed && spot) { const fr = rootAt(alone(c.by), Math.max(0, t0)); gap = Math.max(gap + 0.3 * DA.scale, Math.hypot(spot.x - fr.x, spot.z - fr.z)); }
    const zombieA = !!(cast.get(c.by) || {}).zombie;
    // (one that is hit keeps coming: where it was going before the blow)
    const before = V ? V.segs.filter((s) => s.t0 <= c.t).sort((a, b) => a.t0 - b.t0).pop() : null;
    // too far for the step that is in the blow: the attacker closes in first, at a run (`approach: false` = it does
    // not; `approach: "<gait>"` = with that gait) — a stage says who strikes whom when, it does not count metres
    if (spot && c.approach !== false && !ride) {
      const end = clipRoot(clip, 1);
      const step = Math.hypot(end.x, end.z) * DA.k * DA.scale;
      const from = rootAt(alone(c.by), Math.max(0, t0));
      const d = Math.hypot(spot.x - from.x, spot.z - from.z);
      if (d - gap - step * 2 > 0.05) {
        const gait = getClip(typeof c.approach === "string" ? c.approach : zombieA ? "z_run" : "run");
        const speed = (gait.stride / gait.dur) * DA.k * DA.scale;
        const T = Math.min(clamp((d - gap - step) / speed + 0.3, 0.45, 2), Math.max(0.3, t0 - (lastHit[c.by] ?? -9) - 0.15));
        A.segs = A.segs.filter((s) => s.t0 < t0 - T - 1e-6 || s.t0 > t0);
        A.segs.push({ t0: t0 - T, clip: gait.name, to: { actor: c.on, point, gap: gap + step, at: c.t }, arrive: t0 - 0.02, smooth: 0.22, fade: 0.2 });
      }
    }
    lastHit[c.by] = c.t;
    {
      const r = ride ? ride.pos : rootAt(alone(c.by), Math.min(sceneSpec.duration, t1));
      roughLog[c.by].push({ t: t1, x: r.x, z: r.z });
    }
    // a clip that ends in a hold (the pin): the attacker stays in `clip.hold` for `holdFor` seconds after it (t1 -> t2)
    const holdClip = c.hold === false || !clip.hold ? null : getClip(clip.hold);
    const t2 = holdClip ? t1 + (c.holdFor ?? clip.holdFor ?? 2) : t1;
    let afterSeg = null, upperSeg = null;
    if (ride) {
      // rider strike plays on a partial layer so the seated body + off-hand grip stay intact
      (A.layers ||= []).push({
        mask: clip.mask || MASKS.upper,
        segs: [
          { t0: Math.max(0, t0 - 0.08), clip: null, fade: 0 },
          { t0, clip: c.move, rate, fade: c.fade ?? 0.12 },
          ...(holdClip ? [{ t0: t1, clip: holdClip.name, fade: 0.15 }] : []),
          { t0: t2, clip: null, fade: 0.18 },
        ],
      });
      addBusyLimb(c.by, clip.strike.limb, t0 - 0.12, t2 + 0.14);
    } else {
      // the attacker: what lay in [t0, t2] gives way; after it, back to its stance
      // (a blow that cuts into a gait: what that gait was to do on arriving is void)
      {
        const sorted = A.segs.slice().sort((x, y) => x.t0 - y.t0);
        const cut = sorted.filter((x) => x.t0 <= t0).pop();
        const next = cut ? sorted[sorted.indexOf(cut) + 1] : null;
        if (cut && next && getClip(cut.clip) && getClip(cut.clip).kind === "cycle" && cut.arrive != null && Math.abs(next.t0 - cut.arrive) < 1e-6) A.segs = A.segs.filter((x) => x !== next);
      }
      A.segs = A.segs.filter((s) => s.t0 < t0 - 1e-6 || s.t0 > t2 + 1e-6);
      // (a blow from a held pose — a push from the floor — keeps where it lies and its heading: no step, no turn)
      // (`stepMin`: a short shuffle may still step back that many times its own length — one that is too close)
      A.segs.push({ t0, clip: c.move, rate, fade: c.fade ?? (TP ? TP.fade : 0.16), ...(LY ? { rate: LY.pre, warp: LY.warp } : {}), ...(clip.kind === "pose" ? {} : { to: { actor: c.on, point, gap, at: c.t, ...(clip.stepMin != null ? { min: clip.stepMin } : {}) } }) });
      if (holdClip) A.segs.push({ t0: t1, clip: holdClip.name, fade: 0.2 });
      if (c.after !== false && !A.segs.some((s) => s.t0 > t2 - 0.3 && s.t0 <= t2 + 1e-6)) A.segs.push((afterSeg = { t0: t2, clip: c.after ?? (zombieA ? "z_idle" : "idle_alert"), fade: 0.3 }));
      if (A.upper && A.upper.length) {
        // an upper-body stance (a weapon held ready) lets go for the blow and comes back after it
        const held = A.upper.filter((s) => s.t0 <= t0).sort((a, b) => a.t0 - b.t0).pop();
        A.upper = A.upper.filter((s) => s.t0 <= t0 || s.t0 > t2);
        if (held && held.clip) A.upper.push({ t0: t0 + 0.02, clip: null, fade: 0.16 }, (upperSeg = { t0: t2 - 0.22, clip: held.clip, fade: 0.3, ...(held.stance ? { stance: true } : {}) }));
      }
    }
    // the result: the contact's, else the clip's own (fend: a stagger, pin: a pin), else by the blow and the zone
    // (`cut: true`: the blow cuts the body in half at the waist — cutBody below; the dead go down, the living die)
    const result = c.cut ? (zombieOf(c.on) ? "knockdown" : "kill") : c.result ?? clip.result ?? (point === "head" && clip.weapon ? "kill" : clip.push ? "knockdown" : "stagger");
    // (`strike.reach: false` — an elbow, a knee — lands by its keyed pose: only the hit; `strike.offset` / `surface` —
    //  where on the point the striking hand goes: a shaft held crosswise)
    const strike = { kind: "strike", t: c.t, by: c.by, limb: clip.strike.limb, on: c.on, point, offset: clip.strike.offset, tip: clip.weapon ? clip.strike.tip : undefined, surface: clip.strike.surface ?? (clip.weapon ? 0.1 : undefined), noReach: clip.strike.reach === false, freeze: clip.strike.freeze === true, keepHand: clip.strike.keepHand === true, strength: c.strength ?? (result === "kill" ? 0.8 : 1.1), lead: 0.16, hold: 0.04, lean: ride ? 0.25 : 0.6 };
    if (missed) {
      // (a miss: an ORDINARY hero gives half a step back after it, facing the dead one, out of its lunge — the "back-off")
      if (!ride && lvA && lvA.level === "ORDINARY" && V && c.after == null) {
        const me = rootAt(alone(c.by), Math.min(sceneSpec.duration, t1)), it = rootAt(lite(c.on), Math.min(sceneSpec.duration, t1));
        const dx = me.x - it.x, dz = me.z - it.z, n = Math.hypot(dx, dz) || 1, back = 0.4 * DA.scale;
        A.segs = A.segs.filter((s) => !(s === afterSeg));
        A.segs.push({ t0: t1, clip: "back_step", to: [me.x + (dx / n) * back, me.z + (dz / n) * back], arrive: t1 + 0.45, strafe: true, yaw: Math.atan2(-dx, -dz), fade: 0.18 }, (afterSeg = { t0: t1 + 0.45, clip: "idle_alert", yaw: Math.atan2(-dx, -dz), fade: 0.25 }));
      }
    } else if (clip.strike.both) {
      contacts.push({ ...strike, limb: "handL", offset: [0.08, 0, 0] }, { ...strike, limb: "handR", offset: [-0.08, 0, 0], strength: 0 });
    } else contacts.push(strike);
    // (system pass, engine/hitstop.js: HIT-STOP — never at speed on a moving vehicle (`speed > 1.5 m/s`))
    const movingRide = !!(ride && Math.abs(ride.speed) > 1.5);
    const weight = blowWeight(c, clip, result), HS = hitStopFor(weight, tempo, c.hitStop);
    const hsOn = !missed && !movingRide && c.hitStop !== 0 && c.hitStop !== false && (sceneSpec.hitStop ?? HITSTOP_DEFAULT) !== false && clip.blow !== "grab" && HS.hold > 0;
    // (the one hit catches up over the full catch-up of the weight — its fall is not "fierce", a short one would throw it)
    const catchOn = Math.max(HS.catch, hitStopFor(weight, null, c.hitStop).catch);
    if (hsOn) for (const id of new Set([c.by, c.on])) if (motions[id] && motions[id].hitStop !== false) motions[id].hitStops = [...(motions[id].hitStops || []), { t: c.t, hold: HS.hold, catch: id === c.by ? HS.catch : catchOn, by: c.by }];
    if (result === "kill") lastKill[c.by] = c.t;
    fightLog.push({ id: c.id, t: c.t, by: c.by, on: c.on, move: c.move, family: clip.family, blow: clip.blow, result, point, weight, tempo, level: lvA ? lvA.level : null, hold: hsOn ? HS.hold : 0, catch: hsOn ? HS.catch : 0, t0, t1, ...(c._setup ? { setup: c._setup } : {}) });
    // hands that hold the target during the blow (the clinch: on the head; the pin: on the chest until the hold ends)
    const myHolds = [];
    for (const h of missed ? [] : clip.holds || []) {
      const hc = { kind: "hold", t0: LY ? LY.at(h.u0) : t0 + h.u0 * dur, t1: h.u1 === "hold" ? t2 : LY ? LY.at(h.u1) : t0 + h.u1 * dur, by: c.by, limb: h.limb, on: c.on, point: h.point, offset: h.offset, hand: h.hand, surface: h.surface, strut: h.strut, lean: h.lean, keepHand: h.keepHand, fade: h.fade ?? 0.12, fadeOut: h.fadeOut ?? 0.15 };
      contacts.push(hc);
      myHolds.push(hc);
    }
    if (V && result === "pin") {
      // pinned: flat against what is behind it until the hold ends, the face straining at the pinner, the hands on his arms
      const name = c.pinned ?? (zombieOf(c.on) ? "z_pinned" : "hold_off");
      V.segs = V.segs.filter((s) => s.t0 < c.t - 1e-6 || s.t0 > t2 + 1e-6);
      V.segs.push({ t0: c.t, clip: name, face: { actor: c.by, at: c.t }, fade: 0.12, impact: true });
      const b = before && getClip(before.clip);
      if (!V.segs.some((s) => s.t0 > c.t && s.t0 <= t2 + 0.3)) V.segs.push(b && b.kind === "pose" ? { t0: t2 + 0.05, clip: b.name, fade: 0.3 } : { t0: t2 + 0.05, clip: zombieOf(c.on) ? "z_idle" : "idle_alert", fade: 0.3 });
      V.look = [...(V.look || []), { t0: c.t, t1: t2, target: { actor: c.by, y: 1.45 * DA.scale }, weight: 1, fade: 0.2 }];
      if (zombieOf(c.on) && c.grab !== false) for (const [limb, pt] of [["handL", "armR"], ["handR", "armL"]]) contacts.push({ kind: "hold", t0: c.t + 0.12, t1: t2, by: c.on, limb, on: c.by, point: pt, hand: "claw", fade: 0.2, fadeOut: 0.2 });
      pins[c.on] = { by: c.by, t2, after: afterSeg, upper: upperSeg, holds: myHolds };
    }
    if (V && result === "stagger" && (cast.get(c.on) || {}).zombie && c.reaction !== false) {
      // a body blow that only staggers: thrown back half a step — and on it comes again, it does not stand and wait
      const st = getClip("z_stagger_back");
      const again = c.t + st.dur;
      V.segs = V.segs.filter((s) => s.t0 < c.t - 1e-6 || s.t0 > again + 0.3);
      // (`knockBack` on the blow: thrown that many times as far — a fend makes room for the next swing)
      V.segs.push({ t0: c.t, clip: st.name, face: { actor: c.by, at: c.t }, fade: 0.06, impact: true, ...(clip.knockBack ? { rootScale: clip.knockBack } : {}) });
      const gait = before && getClip(before.clip);
      if (gait && gait.kind === "cycle" && before.to && !V.segs.some((s) => s.t0 > c.t && s.t0 <= again + 0.3)) {
        const DV = dimsOf(c.on, cast.get(c.on) || {});
        const at = rootAt(lite(c.on), Math.min(sceneSpec.duration, again)), me = rough[c.by];
        const far = Math.max(0.2, Math.hypot(at.x - me.x, at.z - me.z) - (Array.isArray(before.to) ? 0 : before.to.gap ?? 1));
        const arrive = again + far / ((gait.stride / gait.dur) * DV.k * DV.scale) + 0.3;
        // (what it was to do on arriving now waits for the new arrival)
        const follow = V.segs.filter((s) => s.t0 > again).sort((a, b) => a.t0 - b.t0)[0];
        V.segs = V.segs.filter((s) => s.t0 <= again || s.t0 > arrive + 1e-6);
        if (follow && follow.t0 <= arrive + 1e-6) V.segs.push({ ...follow, t0: arrive });
        // (it goes at where its prey is as it sets off again — not at where a later blow will have moved it: no circle)
        V.segs.push({ ...before, t0: again, fade: 0.2, arrive, to: Array.isArray(before.to) ? before.to : { ...before.to, at: again } });
      } else if (!V.segs.some((s) => s.t0 > c.t && s.t0 <= again + 0.3)) V.segs.push({ t0: again, clip: before ? before.clip : "z_idle", fade: 0.25 });
    }
    if (V && result === "stagger" && !zombieOf(c.on) && c.reaction !== false && clip.reaction !== false && clip.blow !== "grab") {
      // the living, hit on its feet by a blow that does not put it down: a recoil by zone x strength (row 14 clips) on
      // top of the procedural hit, then back to what it was doing (a stance) — `recoil: <clip>` picks one,
      // `reaction: false` = the procedural hit only
      const DV = dimsOf(c.on, cast.get(c.on) || {}), tv = lite(c.on);
      const standing = (worldJoints(tv, evalTrack(tv, c.t, { noReach: true, noBite: true })).pelvisP.y - (rootAt(tv, c.t).y || 0)) / DV.scale > 0.62;
      const zone = point === "head" ? "head" : /knee|foot/.test(point) ? "leg" : "torso";
      const strength = c.strength ?? 1.1;
      const name = c.recoil ?? (zone === "head" ? "hit_head" : strength >= 1.25 || (zone === "leg" && strength >= 1) ? "hit_stagger" : "hit_gut");
      // (none while it holds something off — a hold_* stance or a hand held on a body: the procedural hit only, so the hands stay put)
      const bc = before && getClip(before.clip);
      const holding = (bc && (/^hold_/.test(bc.name) || bc.held)) || contacts.some((x) => x.kind === "hold" && x.by === c.on && x.t0 <= c.t + 0.3 && (x.t1 == null || x.t1 > c.t));
      const rc = standing && !holding && getClip(name);
      if (rc) {
        const again = c.t + rc.dur;
        // (what it goes back to: the stance it held before — also when this blow lands inside the last recoil)
        const b = before && getClip(before.clip);
        const back = before && before._back ? before._back : b && b.kind === "pose" ? { clip: b.name, yaw: before.yaw, ref: [before.t0, before.offset ?? 0, before.rate ?? 1] } : { clip: "idle_alert" };
        V.segs = V.segs.filter((s) => s.t0 < c.t - 1e-6 || s.t0 > again + 0.3);
        V.segs.push({ t0: c.t, clip: name, face: { actor: c.by, at: c.t }, fade: 0.06, impact: true, _back: back });
        if (!V.segs.some((s) => s.t0 > c.t && s.t0 <= again + 0.3)) V.segs.push(backSeg(back, again, 0.3));
      }
    }
    if (V && clip.blow === "grab" && !zombieOf(c.on)) {
      // one that is grabbed is held: no recoil of its own from now on (the grabber's hands are on it) — a recoil that
      // runs at the grab goes straight back to the stance, later ones are dropped
      const gone = V.segs.filter((s) => s._back && s.t0 >= c.t - 0.05);
      V.segs = V.segs.filter((s) => !gone.includes(s) && !(s._rcBack && s.t0 > c.t - 0.05));
      const cur = V.segs.filter((s) => s.t0 <= c.t).sort((a, b) => a.t0 - b.t0).pop();
      if (cur && cur._back && !V.segs.some((s) => s.t0 > c.t)) V.segs.push(backSeg(cur._back, c.t, 0.25));
    }
    if (V && result !== "stagger" && result !== "pin" && result !== "miss") {
      const zone = point === "head" ? "head" : /knee|foot/.test(point) ? "leg" : "torso";
      const rideFrom = movingRide && vPosRide ? (() => {
        const lat = rideAcross >= 0 ? -1 : 1;
        return { x: vPosRide.x - Math.sin(ride.vp.yaw) * 2.4 + Math.cos(ride.vp.yaw) * lat * 0.9, z: vPosRide.z - Math.cos(ride.vp.yaw) * 2.4 - Math.sin(ride.vp.yaw) * lat * 0.9 };
      })() : null;
      if (c.cut) cutBody(c.on, c.t, { from: rideFrom || c.by, before, kill: c.kill, then: c.then });
      else goDown(c.on, c.t, { cause: movingRide ? "vehicle" : clip.push ? "push" : "melee", zone, from: rideFrom || (ride ? ride.pos : rough[c.by]), speed: movingRide ? Math.max(5.5, Math.abs(ride.speed)) : undefined, rate: movingRide ? 1.45 : undefined, kill: result === "kill", blow: clip.blow, fall: c.fall, then: c.then, before });
      // (a head smashed flat: a stomp always, a sledgehammer / maul / club hammer on a head kill, or `smash: true | k`)
      const mk = (() => { const m = (cast.get(c.by) || {}).melee; return typeof m === "string" ? m : m?.kind || ""; })();
      const sm = c.smash ?? (clip.blow === "stomp" || /sledge|maul|hammer|mallet/.test(mk));
      if (result === "kill" && zone === "head" && zombieOf(c.on) && sm) {
        smashHead(c.on, c.t, { from: c.by, down: clip.blow === "stomp" || clip.level === "floor", dy: clip.blow === "down" ? -0.75 : undefined, dent: typeof sm === "number" ? sm : clip.blow === "stomp" ? 0.13 : /sledge|maul/.test(mk) ? 0.17 : 0.12 });
      }
    }
  }
  // --- falls that are not blows: `{ kind: "fall", t, actor, cause, zone, from, dir, kill, then, height … }`
  //   cause  "shot" | "melee" | "push" | "vehicle" | "blast" | "trip" | "height"      zone  "head" | "torso" | "leg"
  //   from   where the hit comes from: { actor } | [x, z] — the body falls AWAY from it (hit from its left: to its right)
  //   dir    or say it outright: "back" | "front" | "left" | "right"
  //   kill   it does not get up (owner rule for the dead: only a head hit kills) — default: zone "head" for the dead
  //   cause "height": it comes down from where it stands (its `y`) and lands `land: "front" | "back" | "feet"`
  //   from { vehicle: id } (scene.vehicles) with no `t`: the fall happens the moment the vehicle's front reaches the body
  // --- explosions (scene.fx `{ kind: "explosion", t, at, size, zones }`, drawn by fx-scene.js; docs/h3-fx-roadmap.md F3):
  //   every actor in reach becomes a fall / a jolt here, by its distance from the blast (in metres x size; the radii, limbs,
  //   throw and fire by the blast's `type` — blast-types.js; the defaults below are "generic"; core < 1.1: blown apart):
  //   near (< r, default 2.6): thrown hard away from it; the dead are killed, lose limbs (dismember) and burn
  //   mid  (< r2, default 5.5): knocked down, gets up again          far (< r3, default 9): a jolt / flinch
  //   cast `blast: false | "flinch" | "knock"` caps what one actor takes. `{ kind: "burn", t, actor, dur }` sets one alight.
  // (cluster 1, fx-expand.js: a grenade / molotov becomes an explosion / a fuel sheet; its thrower gets throw_lob, turned to
  // the target — the stance it was in comes back after the throw)
  const XF = expandFx(sceneSpec.fx || [], (aid, tt) => (motions[aid] ? rootAt(lite(aid), tt) : null), sceneSpec.vehicles, sceneSpec.actors);
  for (const th of XF.throws) {
    const m = motions[th.actor];
    if (!m) continue;
    const before = m.segs.filter((sg) => sg.t0 <= th.t0).pop();
    const back = before && !before.to && getClip(before.clip)?.kind !== "oneshot" ? { t0: th.t0 + THROW_CLIP.dur, clip: before.clip, yaw: th.yaw, fade: 0.3 } : null;
    m.segs = [...m.segs, { t0: th.t0, clip: THROW_CLIP.name, yaw: th.yaw, fade: 0.2 }, ...(back ? [back] : [])].sort((a, b) => a.t0 - b.t0);
  }
  for (const wm of XF.waterMoves || []) {
    const m = motions[wm.actor];
    if (!m) continue;
    const clip = wm.kind === "spray" ? (wm.high ? "ext_spray_high" : wm.low ? "ext_spray_low" : "ext_spray")
      : wm.kind === "hose" ? "hose_spray"
      : wm.with === "dirt" ? "douse_dirt" : wm.with === "stomp" ? "stomp_fire" : wm.with === "blanket" ? "douse_blanket" : "douse_water";
    const t1 = Math.min(sceneSpec.duration, wm.until ?? (wm.t + (wm.kind === "douse" ? (getClip(clip)?.dur || 1.1) : 2.5)));
    const before = m.segs.filter((sg) => sg.t0 <= wm.t).pop();
    const hasLater = m.segs.some((sg) => sg.t0 > wm.t && sg.t0 < t1 - 0.1);
    const face = xzOrActor(wm.target);
    if (before && before.to && !before.arrive && wm.kind !== "douse") {
      // spraying or holding hose while walking: drive upper body
      m.upper = [...(m.upper || []), { t0: wm.t, clip, fade: 0.2 }, { t0: t1, clip: null, fade: 0.25 }].sort((a, b) => a.t0 - b.t0);
    } else if (!hasLater) {
      const restClip = before && !before.to && getClip(before.clip)?.kind !== "oneshot" ? before.clip : "idle_alert";
      const nextExists = m.segs.some((sg) => Math.abs(sg.t0 - t1) < 0.15);
      m.segs = [...m.segs.filter((sg) => Math.abs(sg.t0 - wm.t) > 0.15), { t0: wm.t, clip, ...(face ? { face } : {}), fade: 0.22 }, ...(!nextExists ? [{ t0: t1, clip: restClip, ...(face ? { face } : {}), fade: 0.28 }] : [])].sort((a, b) => a.t0 - b.t0);
    }
  }
  for (const e of XF.fx) {
    if (e.kind !== "explosion" || e.zones === false) continue;
    const at = fxPoint(e.at, e.t ?? 0, (aid, tt) => (motions[aid] ? rootAt(lite(aid), tt) : null));
    if (!at) continue;
    // (the zones by the kind of blast — blast-types.js: grenade, gas, fuel, charge, mine, rocket; none = generic)
    const ax = at[0], az = at.length >= 3 ? at[2] : at[1], size = e.size ?? 1, B = blastZones(e);
    const r1 = B.r, r2 = B.r2, r3 = B.r3;
    for (const id of ids) {
      if (!motions[id]) continue;
      const cap = (cast.get(id) || {}).blast;
      if (cap === false) continue;
      const r = rootAt(lite(id), e.t), d = Math.hypot(r.x - ax, r.z - az), t = e.t + 0.02 + d * 0.006;
      const hz = (k) => hash01(d * 7.31 + k * 3.7 + String(id).length * 1.9 + e.t);
      if (d < r1 && !cap) {
        const zombie = zombieOf(id), parts = [];
        // (owner 2026-12-10, "nổ tung hẳn": in the core — its radius by the kind, `zones.core` for one blast, 0 = none — one
        //  of the dead is blown apart: head, both arms, both legs fly off, the trunk is thrown hardest; docs/h3-death-kinds.md)
        const burst = zombie && sceneSpec.dismember !== false && B.sever !== false && d < B.core;
        if (burst) parts.push("head", "armL", "armR", "legL", "legR");
        else if (zombie && sceneSpec.dismember !== false && B.sever !== false) {
          const pool = B.pool, n = d < r1 * 0.55 ? B.limbs[1] : B.limbs[0];
          for (let k = 0; parts.length < n && k < 8; k++) {
            const p = pool[Math.floor(hz(k) * pool.length)];
            if (!parts.includes(p)) parts.push(p);
          }
        }
        contacts.push({ kind: "fall", t, actor: id, cause: "blast", zone: "torso", from: [ax, az], kill: zombie, strength: 0,
          throwK: (burst ? 1.9 : clamp(1.7 - (d / r1) * 0.7, 1.0, 1.7)) * B.throw * Math.pow(size, 0.25), sever: parts.length ? parts : undefined, burst: burst || undefined, _blast: true });
        if (zombie && B.burn !== false) add(id, "burns", { t, dur: B.burnDur, char: true });
      } else if (d < r2 && cap !== "flinch") {
        contacts.push({ kind: "fall", t, actor: id, cause: "blast", zone: "torso", from: [ax, az], kill: false, strength: 0,
          throwK: clamp(1.1 - ((d - r1) / (r2 - r1)) * 0.3, 0.8, 1.1), _blast: true });
      } else if (d < r3) {
        add(id, "hits", { t, from: [ax, az], strength: 0.5 + 0.9 * (1 - (d - r2) / Math.max(0.1, r3 - r2)) });
      }
    }
  }
  // --- structures coming down (fx-collapse.js, F6 — roof_fold / beam_fall / facade_fold / collapse): a body that a heavy piece
  //   comes down on while it falls is killed where it stands (the dead crumple, eyes closed); cast `crush: false` = never
  const liteC = {}; // (lite() compiles a whole track: once per body here)
  for (const c of crushList(sceneSpec.fx || [], ids, (aid, tt) => (motions[aid] ? rootAt((liteC[aid] ??= lite(aid)), tt) : null), (aid) => (cast.get(aid) || {}).crush === false)) {
    // (it goes down fast — the piece is on its way — and flinches at the first crack if there is time)
    if (c.t - c.start > 0.3) add(c.actor, "hits", { t: c.start, from: c.from, strength: 0.5 });
    // it looks up at the crack and puts both hands up at what is coming (reach only: its feet and path are untouched)
    const tr = liteC[c.actor], tR = c.start + 0.1 + 0.15 * ((c.actor.charCodeAt(c.actor.length - 1) % 7) / 7), r = tr && rootAt(tr, Math.min(c.t, tR + 0.2));
    const tE = c.near ? Math.min(c.t, tR + 1.1) : c.t - 0.04; // (one beside it lowers its hands once it is down)
    if (r && tE - tR > 0.3) for (const [limb, sd] of [["handL", 1], ["handR", -1]]) {
      const yaw = Math.atan2(c.from[0] - r.x, c.from[1] - r.z), ox = Math.cos(yaw) * 0.28 * sd, oz = -Math.sin(yaw) * 0.28 * sd;
      add(c.actor, "reach", { t0: tR, t1: tE, limb, target: [r.x + ox + Math.sin(yaw) * 0.25, (r.y || 0) + 2.0, r.z + oz + Math.cos(yaw) * 0.25], fade: 0.22, fadeOut: 0.12, hand: "reach", lean: 0 });
    }
    if (!c.near) contacts.push({ kind: "fall", t: c.t, actor: c.actor, cause: "push", zone: "torso", from: c.from, kill: true, strength: 0, clip: zombieOf(c.actor) ? "z_dead_crumple" : undefined, rate: 2.4, _crush: true });
    if (!c.near) flatten(c.actor, c.t + 0.05, c.from, { dur: 0.22 });
  }
  for (const c of [...contacts, ...(sceneSpec.fx || []).filter((e) => e.kind === "burn")]) if (c.kind === "burn" && motions[c.actor]) add(c.actor, "burns", { t: c.t, dur: c.dur ?? 14, char: c.char !== false });
  // --- fire on the ground (fx-expand.js fireAreas: fires, fuel sheets, molotov pools): the dead 0.5 m–fleeR (3 + 1.5 × size, ≤ 8.5 m) from its edge
  //   when it lights turn and shamble away from it (`flee`); the dead who walk into it while it burns catch fire and go down
  //   2–3 s later (z_dead_crumple, they stay down); cast `fireproof` never burns, `fearless` never flees, the living burn
  //   only with `burnable: true`.
  const areas = fireAreas(XF.fx);
  if (areas.length) {
    const killedAt = (id) => Math.min(Infinity, ...contacts.filter((c) => c.kind === "fall" && c.actor === id && c.kill && typeof c.t === "number").map((c) => c.t));
    for (const A of areas) {
      if (!A.flee) continue;
      for (const id of ids) {
        const cfg = cast.get(id) || {};
        if (!motions[id] || !zombieOf(id) || cfg.fearless || cfg.fireproof || killedAt(id) <= A.ignite) continue;
        // (one of the dead on the charge — z_chase toward its prey — is fixed on it: it keeps coming, into the fire)
        const cur = motions[id].segs.filter((sg) => sg.t0 <= A.ignite).pop();
        if (cur && (cur.clip === "z_chase" || cur.clip?.name === "z_chase") && cur.to && !cfg.timid) continue;
        const r = rootAt(lite(id), A.ignite), nr = A.near(r.x, r.z);
        if (nr.d < 0.5 || nr.d > A.fleeR) continue;
        const dx = r.x - nr.p[0], dz = r.z - nr.p[1], dc = Math.hypot(dx, dz) || 1e-6;
        const h = hash01(dc * 5.3 + String(id).length * 2.1 + A.ignite), tf = A.ignite + 0.3 + h * 0.4, go = 3.8 + h * 1.8;
        const to = [r.x + (dx / dc) * go, r.z + (dz / dc) * go];
        // (it shies from the flames: its walk runs out to a stop (the walk's own ease-out, no skate), it stands facing them a
        // beat, shuffles round on a curve — to one side and away — and hurries off. A step back cut into a walk, or a cycle
        // that reverses in one stride, skates the feet (2026-12-10: 57–120 mm a frame))
        const ux = dx / dc, uz = dz / dc, side = h < 0.5 ? 1 : -1, tStop = tf + 0.35;
        const keep = motions[id].segs.filter((sg) => sg.t0 < tf), last = keep[keep.length - 1];
        const lc = last && getClip(typeof last.clip === "string" ? last.clip : last.clip?.name);
        if (last && last.to && lc && lc.kind === "cycle") {
          const rs = rootAt(lite(id), tStop - 0.18); // (short of where it would be: the ease-out loses that much)
          keep[keep.length - 1] = { ...last, to: [rs.x, rs.z], arrive: tStop, pace: undefined };
        }
        const r0 = rootAt(lite(id), tStop), p1 = [r0.x - uz * side * 0.9 + ux * 0.15, r0.z + ux * side * 0.9 + uz * 0.15]; // (first a quarter turn)
        const tr2 = tStop + 0.35, tr3 = tr2 + 1.5;
        motions[id].segs = [...keep, { t0: tStop, clip: "z_idle", face: nr.p, fade: 0.3 },
          { t0: tr2, clip: "z_shamble", to: p1, arrive: tr3, fade: 0.35, smooth: 1.2 },
          { t0: tr3, pace: "z_chase", clip: "z_chase", to, fade: 0.5, smooth: 1.2 }, { t0: tr3 + go / 1.7 + 1.0, clip: "z_idle", face: nr.p, fade: 0.5 }];
      }
    }
    for (const id of ids) {
      const cfg = cast.get(id) || {};
      if (!motions[id] || cfg.fireproof || (!zombieOf(id) && !cfg.burnable)) continue;
      const tr = lite(id), kAt = killedAt(id);
      let tb = null, A0 = null;
      for (let t = 0; t <= sceneSpec.duration && tb == null && t < kAt; t += 1 / 20) {
        const r = rootAt(tr, t);
        for (const A of areas) if (t <= A.t1 && A.inside(r.x, r.z) && t >= A.tAt(r.x, r.z)) { tb = t; A0 = A; break; }
      }
      if (tb == null || (extra[id] && extra[id].burns.some((b) => b.t <= tb))) continue;
      add(id, "burns", { t: tb, dur: 8, char: true }); // (on the ground it burns out sooner than a body set alight on its own)
      const tf = tb + 2 + hash01(tb * 3.1 + String(id).length) * 1.1;
      // (on fire it does not keep its charge: it staggers on a short way — 0.8–1.4 m — and crumples there)
      if (zombieOf(id) && tf < kAt && tf < sceneSpec.duration) {
        const r = rootAt(tr, tb), go = 0.8 + hash01(tb * 7.7 + String(id).length) * 0.6;
        motions[id].segs = [...motions[id].segs.filter((sg) => sg.t0 < tb + 0.15), { t0: tb + 0.15, clip: "z_shamble", to: [r.x + Math.sin(r.yaw) * go, r.z + Math.cos(r.yaw) * go], arrive: tf - 0.05, fade: 0.45, smooth: 0.8 }];
      }
      if (tf < kAt && tf < sceneSpec.duration) contacts.push({ kind: "fall", t: tf, actor: id, cause: "melee", zone: "head", kill: true, fall: zombieOf(id) ? "z_dead_crumple" : undefined, from: A0.centre, strength: 0 });
    }
  }
  // --- smoke and gas (fx-expand.js smokeAreas; FX cluster 2): the living whose head is in thick smoke cover their mouth with
  //   the right sleeve (`cover_mouth`, arm layer) and cough (`cough`, additive; bent over in tear gas when standing still);
  //   crouched / crawling under a room's layer the head is clear. Not with the hands busy (own upper / arm layers, a gun,
  //   crawling); cast `smokeReact: false` never; the dead never react.
  const smokes = smokeAreas(XF.fx);
  if (smokes.length) {
    const LOW = /crawl/, CROUCH = /crouch|duck|kneel/, STOOP = /sneak|run_careful/, SEATED = /sit|lie|z_|dead/;
    const clipAt = (m, t) => {
      const s = m.segs.filter((sg) => sg.t0 <= t).pop();
      return s ? (typeof s.clip === "string" ? s.clip : s.clip?.name || "") : "";
    };
    for (const id of ids) {
      const cfg = cast.get(id) || {}, m = motions[id];
      if (!m || zombieOf(id) || cfg.smokeReact === false) continue;
      const tr = lite(id), hgt = cfg.height ?? 1, DT = 0.1, on = [];
      let tear = false;
      for (let t = 0; t <= sceneSpec.duration; t += DT) {
        const c = clipAt(m, t);
        if (SEATED.test(c)) { on.push(0); continue; }
        const r = rootAt(tr, t), head = (LOW.test(c) ? 0.55 : CROUCH.test(c) ? 1.0 : STOOP.test(c) ? 1.3 : 1.5) * hgt + (r.y || 0);
        let d = 0;
        for (const S of smokes) {
          const v = S.dens(r.x, head, r.z, t);
          if (v > d) d = v;
          if (v > 0.5 && S.tear) tear = true;
        }
        on.push(d >= 0.5 ? 1 : 0);
      }
      // runs of exposure (gaps < 1 s closed, runs < 0.5 s dropped)
      const runs = [];
      for (let i = 0; i < on.length; i++) {
        if (!on[i]) continue;
        const a = i * DT;
        while (i < on.length && on[i]) i++;
        const b = i * DT, last = runs[runs.length - 1];
        if (last && a - last[1] < 1.0) last[1] = b;
        else runs.push([a, b]);
      }
      const keep = runs.filter(([a, b]) => b - a >= 0.5);
      if (!keep.length) continue;
      const busy = (t) => (m.upper || []).some((u) => u.clip && u.t0 <= t) || (m.layers || []).length || cfg.gun || cfg.weapon || cfg.longgun;
      const adds = [], segs = [];
      for (const [a, b] of keep) {
        adds.push({ t0: a + 0.25, t1: Math.min(sceneSpec.duration, b + 1.4), clip: "cough", mask: "torso", fade: 0.3, fadeOut: 0.6, weight: tear ? 1 : 0.85 });
        // in tear gas, one standing still bends over coughing
        if (tear) {
          const st = m.segs.filter((sg) => sg.t0 < b && !sg.to && !sg.pace && (sg.t0 >= a || m.segs.filter((s2) => s2.t0 <= a).pop() === sg));
          for (const sg of st) {
            const c = clipAt(m, Math.max(sg.t0, a) + 0.01);
            if (/idle|stand|alert/.test(c)) {
              // (until the next thing it does — not over a walk that starts in the gas)
              const t0 = Math.max(sg.t0, a) + 0.5, nx = m.segs.filter((s2) => s2.t0 > sg.t0).sort((x, y) => x.t0 - y.t0)[0];
              const t1 = Math.min(b + 0.8, nx ? nx.t0 : sceneSpec.duration);
              if (t1 - t0 > 1.5) m.segs = [...m.segs, { t0, clip: "cough_bent", fade: 0.5 }, { t0: t1, clip: c, fade: 0.5 }].sort((x, y) => x.t0 - y.t0);
            }
          }
        }
        // the sleeve over the mouth while the hands are free (not on the floor crawling)
        let c0 = null;
        for (let t = a; t <= b + 0.6 + 1e-6; t += DT) {
          const free = !LOW.test(clipAt(m, t)) && !/cough_bent/.test(clipAt(m, t)) && !busy(t) && t < b + 0.6;
          if (free && c0 == null) c0 = t;
          if ((!free || t + DT > b + 0.6) && c0 != null) {
            if (t - c0 >= 0.6) segs.push({ t0: Math.max(0, c0 - 0.1), clip: "cover_mouth", fade: 0.35 }, { t0: t, clip: null, fade: 0.45 });
            c0 = null;
          }
        }
      }
      m.add = [...(m.add || []), ...adds];
      if (segs.length) m.layers = [...(m.layers || []), { mask: "armR", segs }];
    }
  }
  const falls = [
    ...contacts.filter((x) => x.kind === "fall"),
    ...contacts.filter((x) => x.kind === "fall_through").map((c) => ({ ...c, kind: "fall", cause: "height", t: (c.t ?? 0) + (c.after ?? 0) })),
    ...fallThroughSegs,
  ];
  // skylight `fall_through`: `{ kind: "glass", skylight: true, by, at: [x, y, z] }` auto-drops the actor if no height fall is scheduled
  for (const g of XF.fx) {
    if (!g || g.kind !== "glass" || !g.skylight || !g.by || !motions[g.by] || !Array.isArray(g.at) || g.at.length < 3) continue;
    if (falls.some((f) => f.actor === g.by && f.cause === "height")) continue;
    const tr = lite(g.by), cy = Math.cos((g.yaw ?? 0) * Math.PI / 180), sy = Math.sin((g.yaw ?? 0) * Math.PI / 180);
    const hw = (g.w ?? 1.2) * 0.5 + 0.22, hh = (g.h ?? 1.0) * 0.5 + 0.22;
    for (let t = 0; t <= sceneSpec.duration; t += 1 / 60) {
      const r = rootAt(tr, t);
      const dx = r.x - g.at[0], dz = r.z - g.at[2];
      const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hh && Math.abs((r.y ?? 0) - g.at[1]) <= 0.45) {
        falls.push({ kind: "fall", actor: g.by, t: t + (g.lead ?? 0), cause: "height", to: g.ground ?? 0, land: g.land ?? "front", kill: g.kill ?? false, clip: g.fallClip });
        break;
      }
    }
  }
  // F8 high-pressure water_cannon / hose knockdowns & extinguisher spray zombie blinding
  const waterInfo = collectWaterSources({
    fx: XF.fx, world: world || sceneSpec._world || null, sceneSpec,
    actorsAt: (t) => ids.filter((id) => motions[id]).map((id) => {
      const tr = lite(id), r = rootAt(tr, t), cfg = cast.get(id) || {};
      const res = evalTrack(tr, t, { noReach: true, noBite: true });
      const sc = tr.dims?.scale ?? cfg.height ?? 1;
      const h = res.groundK > 0.5 ? 0.42 * sc : /crawl/.test(res.clip || "") ? 0.55 * sc : /crouch|kneel/.test(res.clip || "") ? 1.05 * sc : 1.7 * sc;
      return { id, ...r, r: 0.36 * sc, h, cfg };
    }),
    vehicles: sceneSpec.vehicles, duration: sceneSpec.duration,
  });
  for (const wk of waterInfo.waterKnockEvents()) {
    if (motions[wk.actor] && !falls.some((f) => f.actor === wk.actor && Math.abs((f.t ?? 0) - wk.t) < 1.2)) falls.push({ kind: "fall", ...wk });
  }
  const blindUntil = {};
  for (const sb of waterInfo.sprayBlindEvents()) {
    const id = sb.actor, m = motions[id], cfg = cast.get(id) || {};
    if (!m || !zombieOf(id) || cfg.blindReact === false) continue;
    const t = sb.t;
    if (falls.some((f) => f.actor === id && ((f.kill && f.t <= t + 0.05) || Math.abs((f.t ?? 0) - t) < 0.8))) continue;
    if (fightLog.some((f) => f.by === id && f.t >= t - 0.15 && f.t <= t + 0.85)) continue;
    const tr = lite(id), resAtT = evalTrack(tr, t, { noReach: true, noBite: true });
    if (resAtT.groundK > 0.45 || /getup/.test(resAtT.clip || "")) continue;
    let tEnd = sb.until;
    for (const f of falls) if (f.actor === id && f.t > t) tEnd = Math.min(tEnd, f.t - 0.05);
    for (const f of fightLog) if (f.by === id && f.t > t) tEnd = Math.min(tEnd, f.t - 0.2);
    if (tEnd <= t + 0.25) continue;
    if (blindUntil[id] != null && t <= blindUntil[id] + 0.1) {
      if (tEnd > blindUntil[id]) {
        const prevEnd = blindUntil[id];
        m.segs = m.segs.filter((s) => !(Math.abs(s.t0 - prevEnd) < 0.05 && (s.clip === "z_idle" || s.clip?.name === "z_idle")));
        if (!m.segs.some((s) => s.t0 >= tEnd - 1e-6 && s.t0 <= tEnd + 0.2) && tEnd < sceneSpec.duration - 0.1) {
          m.segs.push({ t0: tEnd, clip: "z_idle", fade: 0.4 });
          m.segs.sort((a, b) => a.t0 - b.t0);
        }
        blindUntil[id] = tEnd;
      }
      continue;
    }
    for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04;
    const before = m.segs.filter((s) => s.t0 <= t).sort((a, b) => a.t0 - b.t0).pop();
    if (before && getClip(typeof before.clip === "string" ? before.clip : before.clip?.name)?.kind === "cycle") before.through = true;
    const recoilDur = getClip("z_blind_recoil")?.dur || 0.72;
    const tBlind = t + recoilDur;
    const blindClip = sb.stumble || cfg.blindStumble ? "z_blind_stumble" : "z_blind";
    const kept = m.segs.filter((s) => s.t0 < t - 1e-6 || s.t0 >= tEnd - 1e-6);
    const hasAtEnd = kept.some((s) => s.t0 >= tEnd - 1e-6 && s.t0 <= tEnd + 0.2);
    const added = [{ t0: t, clip: "z_blind_recoil", face: sb.from, fade: 0.14, impact: true }];
    if (tEnd > tBlind + 0.25) added.push({ t0: tBlind, clip: blindClip, face: sb.from, fade: 0.22 });
    if (!hasAtEnd && tEnd < sceneSpec.duration - 0.1) added.push({ t0: tEnd, clip: "z_idle", fade: 0.4 });
    m.segs = [...kept, ...added].sort((a, b) => a.t0 - b.t0);
    blindUntil[id] = tEnd;
    add(id, "hits", { t, from: sb.from, strength: 0 });
  }
  // --- Wave 1b: `{ kind: "ankle_grab", by, on, t?, from?, foot?, hold?, trip?, kill?, then?, after?, fade? }`
  // A lying/crawling zombie snatches a passerby's ankle (`z_ankle_grab`), holds it with both hands, and trips them (`cause: "trip"`).
  const grabClip = getClip("z_ankle_grab");
  for (const c of contacts.filter((x) => x.kind === "ankle_grab")) {
    if (!motions[c.by] || !motions[c.on] || !grabClip) continue;
    const tb = lite(c.by), ton = lite(c.on);
    const Dby = dimsOf(c.by, cast.get(c.by) || {}), Don = dimsOf(c.on, cast.get(c.on) || {});
    const reach = (grabClip.range ?? 0.95) * Dby.scale;
    const wantFoot = c.foot === "L" || c.foot === "R" ? c.foot : null;
    let tGrab = typeof c.t === "number" ? c.t : null, side = wantFoot, fx = 0, fz = 0;
    if (tGrab == null) {
      let best = null, fallback = null;
      for (let t = c.from ?? 0; t <= sceneSpec.duration && !(best && best.done); t += 1 / 120) {
        const rb = rootAt(tb, t), ro = rootAt(ton, t);
        const hx = rb.x + Math.sin(rb.yaw) * reach, hz = rb.z + Math.cos(rb.yaw) * reach;
        const J = worldJoints(ton, evalTrack(ton, t, { noReach: true, noBite: true }));
        for (const s of best ? [best.s] : wantFoot ? [wantFoot] : ["L", "R"]) {
          const a = J["an" + s + "P"];
          const dh = Math.hypot(a.x - hx, a.z - hz);
          const low = a.y - (ro.y || 0) < 0.14 * Don.scale;
          if (!fallback || dh < fallback.dh) fallback = { t, s, x: a.x, z: a.z, dh };
          if (!best && low && dh < 0.45 * Dby.scale) best = { t, s, x: a.x, z: a.z };
          else if (best && low && dh < 0.55 * Dby.scale) { best.t = t; best.x = a.x; best.z = a.z; }
          else if (best) best.done = true;
        }
      }
      const pick = best || fallback;
      if (!pick) continue;
      if (!best && pick.dh > 0.65 * Dby.scale) console.warn(`[H3 motion] ankle_grab (${c.by} -> ${c.on}): foot never comes within reach (closest ${pick.dh.toFixed(2)} m at ${pick.t.toFixed(2)}s)`);
      tGrab = pick.t; side = pick.s; fx = pick.x; fz = pick.z;
    } else {
      const rb = rootAt(tb, tGrab), J = worldJoints(ton, evalTrack(ton, tGrab, { noReach: true, noBite: true }));
      if (!side) side = J.anLP.distanceTo(new V3(rb.x, J.anLP.y, rb.z)) <= J.anRP.distanceTo(new V3(rb.x, J.anRP.y, rb.z)) ? "L" : "R";
      const a = J["an" + side + "P"];
      fx = a.x; fz = a.z;
    }
    const rb = rootAt(tb, tGrab), foot = "foot" + side;
    const t0 = Math.max(0, tGrab - grabClip.strike.u * grabClip.dur), t1 = t0 + grabClip.dur;
    const faceYaw = Math.hypot(fx - rb.x, fz - rb.z) > 1e-4 ? Math.atan2(fx - rb.x, fz - rb.z) : rb.yaw;
    const Vby = motions[c.by];
    Vby.segs = Vby.segs.filter((s) => s.t0 < t0 - 1e-6 || s.t0 > t1 + 1e-6);
    Vby.segs.push({ t0, clip: "z_ankle_grab", yaw: faceYaw, fade: c.fade ?? 0.12 });
    if (c.after !== false && !Vby.segs.some((s) => s.t0 > t0 && s.t0 <= t1 + 0.3)) {
      Vby.segs.push({ t0: t1, clip: c.after ?? "z_floor_claw", fade: 0.35 });
    }
    Vby.look = [...(Vby.look || []), { t0: Math.max(0, t0 - 0.5), t1: t1 + 1.2, target: { actor: c.on, point: foot }, weight: 0.7 }];
    const holdEnd = tGrab + (c.hold ?? 0.3);
    contacts.push(
      { kind: "hold", t0: tGrab - 0.04, t1: holdEnd, by: c.by, limb: "handR", on: c.on, point: foot, hand: "claw", lean: 0, fade: 0.06, fadeOut: 0.22 },
      { kind: "hold", t0: tGrab - 0.02, t1: holdEnd, by: c.by, limb: "handL", on: c.on, point: foot, offset: [0, 0.06, 0], hand: "claw", lean: 0, fade: 0.06, fadeOut: 0.22 }
    );
    if (c.trip !== false) {
      falls.push({ kind: "fall", t: tGrab + 0.05, actor: c.on, cause: "trip", zone: "leg", dir: c.dir ?? "front", strength: c.strength ?? 0.5, ...(c.kill != null ? { kill: c.kill } : {}), ...(c.then ? { then: c.then } : {}) });
    }
  }
  const vehicleOf = (c) => (c.from && c.from.vehicle ? (sceneSpec.vehicles || []).find((v) => v.id === c.from.vehicle) : null);
  for (const c of falls) {
    const veh = vehicleOf(c);
    if (!veh || typeof c.t === "number" || !motions[c.actor]) continue;
    const tr = lite(c.actor), half = vehicleHalfLength(veh);
    c.t = sceneSpec.duration;
    for (let t = c.after ?? 0; t <= sceneSpec.duration; t += 1 / 120) {
      const p = vehicleAt(veh, t), a = rootAt(tr, t);
      const dx = a.x - p.x, dz = a.z - p.z, along = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), across = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw);
      if (Math.abs(across) < vehicleHalfReach(veh) && along > -half && along < half + 0.3 && p.speed > 0.5) {
        c.t = t;
        break;
      }
    }
  }
  for (const c of falls.sort((a, b) => a.t - b.t)) {
    if (!motions[c.actor]) continue;
    const veh = vehicleOf(c), vp = veh ? vehicleAt(veh, c.t) : null;
    const twoW = !!(veh && TWO_WHEEL(veh));
    const aPre = vp ? rootAt(lite(c.actor), c.t) : null;
    const vehAcross = vp && aPre ? (aPre.x - vp.x) * Math.cos(vp.yaw) - (aPre.z - vp.z) * Math.sin(vp.yaw) : 0;
    // (a vehicle hits from where it comes: a point behind its front, pushed outward laterally for bikes/corner grazes)
    const latSign = vehAcross >= 0 ? -1 : 1; // source on opposite side of centerline throws victim outward
    const latPush = twoW ? latSign * 1.6 : Math.abs(vehAcross) > vehicleHalfReach(veh || {}) * 0.45 ? latSign * 1.1 : 0;
    const from = vp ? { x: vp.x - Math.sin(vp.yaw) * 3 + Math.cos(vp.yaw) * latPush, z: vp.z - Math.cos(vp.yaw) * 3 - Math.sin(vp.yaw) * latPush }
      : Array.isArray(c.from) ? { x: c.from[0], z: c.from[1] } : c.from && c.from.actor ? (motions[c.from.actor] ? rootAt(lite(c.from.actor), c.t) : null) : null;
    // (a round: `gun` on the contact, or — with `scene.ballistics` — the shooter's own gun; `zone` may then also be
    //  "shoulder" | "arm" | "belly", `side: "L" | "R" | "C"` = where on the body, `at` / `sever` / `topple`: ballistics.js)
    const gun = c.cause === "shot" ? c.gun ?? (sceneSpec.ballistics && c.from && c.from.actor ? gunOf(cast.get(c.from.actor)) : null) : null;
    const spot = c.zone ?? "torso";
    const zone = !gun || spot === "head" || spot === "leg" ? spot : "torso";
    // (run over — `crush: true` on a 4-wheel vehicle contact: knocked down under it, no throw, pressed flat; a bike NEVER flattens)
    const runOver = !!(veh && !twoW && c.crush && zombieOf(c.actor) && sceneSpec.flatten !== false), a0 = runOver ? aPre : null;
    if (runOver) {
      c.kill = true;
      c.rate ??= 2.6; // (knocked flat at once: it is down before the wheels reach it)
      addVehicleBumps(veh, [{ t: c.t, speed: vp?.speed || 6, side: vehAcross >= 0 ? 1 : -1 }]);
    }
    const went = goDown(c.actor, c.t, { cause: c.cause ?? (veh ? "vehicle" : "push"), zone, from, dir: c.dir, kill: c.kill ?? (gun === "heavy" || (zombieOf(c.actor) && zone === "head")), fall: c.clip, rate: c.rate, then: c.then, land: c.land, to: c.to, side: c.side, soft: c.soft, smash: c.smash,
      gun, spot, at: c.at, sever: sceneSpec.dismember === false ? false : c.sever, topple: c.topple, fromActor: c.from && c.from.actor,
      speed: runOver ? 3 : vp ? vp.speed : c.speed, toPos: c.toPos, toY: c.toY, throwK: c.throwK, burst: c.burst,
      before: motions[c.actor].segs.filter((s) => s.t0 <= c.t).sort((a, b) => a.t0 - b.t0).pop() });
    if (went !== "nudge" && c.strength !== 0 && c.cause !== "height") add(c.actor, "hits", {
      t: c.t, from: from ? [from.x, from.z] : undefined, strength: c.strength ?? 1,
      ...(c.cause === "shot" ? { region: spot, contactSide: c.side } : {}),
    });
    if (runOver) {
      // (the bumper takes it under — pressed flat at once, before the car's front can pass through a standing body; its
      //  loose parts are squeezed out sideways, away from the car's centre line)
      const p = vehicleAt(veh, c.t), along = (a0.x - p.x) * Math.sin(p.yaw) + (a0.z - p.z) * Math.cos(p.yaw);
      flatten(c.actor, c.t + 0.05, [p.x + Math.sin(p.yaw) * along, p.z + Math.cos(p.yaw) * along], { dur: 0.16 });
    }
  }
  // --- a head smashed by a thing that is not a blow (owner 2026-12-10, docs/h3-death-kinds.md): `{ kind: "smash", t, actor,
  //   from: <actor> | [x, z] | [x, y, z], down, k }` — a brick / a rock / an anvil dropped on it (`down: true`, the default
  //   when there is no `from`), a car door slammed on it, a press; it is a kill (a head), whole body, the head flat
  // --- `{ kind: "cut", t, actor, from?, kill?, then? }`: cut in half at the waist with no blow of an actor (a wire across
  //   the road, a steel door, a sheet of glass, a rotor) — cutBody above; cut.js draws the lower half
  for (const c of contacts.filter((x) => x.kind === "cut")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    cutBody(c.actor, c.t, { from: c.from, kill: c.kill, then: c.then });
  }
  for (const c of contacts.filter((x) => x.kind === "smash")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    const V = motions[c.actor], before = V.segs.filter((s) => s.t0 <= c.t).sort((a, b) => a.t0 - b.t0).pop();
    const from = typeof c.from === "string" ? { actor: c.from } : Array.isArray(c.from) ? { x: c.from[0], z: c.from[c.from.length - 1] } : undefined;
    goDown(c.actor, c.t, { cause: "melee", zone: "head", from, kill: c.kill ?? true, before, ...(c.fall ? { fall: c.fall } : {}) });
    smashHead(c.actor, c.t, { from: c.from, down: c.down ?? !c.from, dent: c.dent, drop: c.drop, dropH: c.dropH });
  }
  // --- electrocuted (owner 2026-12-10, "điện giật", docs/h3-death-kinds.md; clips/shock.js, arcs: shock.js, sparks + scorch:
  //   fx-scene.js): `{ kind: "shock", t, actor, volt, dur, at: [x, y, z], kill }`
  //   volt  "high" (default: a power line, a third rail, a substation, a live cable in water) — it locks and jerks `dur`
  //         (default 1.4 s), then drops dead where it stands (the dead too: the current cooks the head), scorched, smoking
  //         "low" (a taser, an electric fence, a car battery) — 0.7 s, then it falls; the dead get up again, nobody dies
  //   at    where the current goes in (the wire, the rail) — default: the hand nearest… the right hand at t
  //   kill  overrides the default of the volt
  for (const c of contacts.filter((x) => x.kind === "shock")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    const id = c.actor, t = c.t, V = motions[id], zombie = zombieOf(id), high = c.volt !== "low";
    const dur = c.dur ?? (high ? 1.4 : 0.7), kill = c.kill ?? high;
    const tr = lite(id), r = rootAt(tr, t), J = worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true }));
    const at = Array.isArray(c.at) ? (c.at.length >= 3 ? [...c.at] : [c.at[0], 1.0, c.at[1]]) : J.haRP.toArray();
    const before = V.segs.filter((s) => s.t0 <= t).sort((a, b) => a.t0 - b.t0).pop();
    // (it locks the instant it touches — mid-stride: a walk that was slowing to a stop there is not, or the lock comes early)
    if (before && getClip(typeof before.clip === "string" ? before.clip : before.clip?.name)?.kind === "cycle") before.through = true;
    V.segs = [...V.segs.filter((s) => s.t0 < t - 1e-6), { t0: t, clip: zombie ? "z_shock" : "shock", fade: 0.08, impact: true }];
    add(id, "hits", { t, from: [at[0], at[2]], strength: 0 }); // (no jolt of its own: it marks the lock as a hit for the gates)
    for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04;
    // (it drops when the current lets go: high = a dead crumple where it stands, low = thrown off the source, it gets up)
    const fromXZ = { x: at[0], z: at[2] };
    if (kill) goDown(id, t + dur, { cause: "push", zone: "torso", from: fromXZ, kill: true, fall: zombie ? "z_dead_crumple" : "fall_crumple", strength: 0, before });
    else goDown(id, t + dur, { cause: "push", zone: "torso", from: Math.hypot(at[0] - r.x, at[2] - r.z) > 0.05 ? fromXZ : { x: r.x + Math.sin(r.yaw), z: r.z + Math.cos(r.yaw) }, kill: false, before });
    add(id, "shocks", { t, dur, at, high, kill });
  }
  // --- drowning (owner 2026-12-10, "chết đuối", docs/h3-death-kinds.md; clips/drown.js, the splashes / rings / bubbles
  //   by drown.js): `{ kind: "drown", t, actor, water, dur?, under?, end?, kill? }` — from t it is in water over its head
  //   (it walked / fell off an edge — a splash going in — or it was swimming and is spent)
  //   water  the water line's y (default: the swim it was in)          dur  how long it fights at the surface (3.6 / 1.6 s)
  //   the living: struggle → under (the arms go up, it sinks) → `end: "float"` (default: `under` s later, 2 s, it comes up
  //     face down and floats there, dead) | "sink" (it stays under)
  //   the dead (they do not breathe; only a head blow kills them): struggle → under → hang in the murk, swaying — out of
  //     the fight, not dead (`kill: true`: it hangs there still)
  for (const c of contacts.filter((x) => x.kind === "drown")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    const id = c.actor, t = c.t, V = motions[id], zombie = zombieOf(id);
    const before = V.segs.filter((s) => s.t0 <= t).sort((a, b) => a.t0 - b.t0).pop();
    const level = typeof c.water === "number" ? c.water : before && typeof before.water === "number" ? before.water : null;
    if (level == null) continue;
    const dur = c.dur ?? (zombie ? 1.6 : 3.6), end = zombie ? "hang" : c.end ?? "float";
    const fell = !(before && before.water != null); // (it went in from the side: the root drops into the water — a splash)
    const strug = zombie ? "z_drown_struggle" : "drown_struggle", under = zombie ? "z_drown_under" : "drown_under";
    const t2 = t + dur, t3 = t2 + getClip(under).dur + (zombie ? 0 : end === "float" ? c.under ?? 2 : 1e3);
    // (going under = the whole body sinks — the root's `rootY` curve down to `toY`: a pelvis lowered in the pose is held up by
    //  the feet; the living ~1.15 m more (the head well under), the dead 0.6 m and they hang there)
    const sc = dimsOf(id, cast.get(id) || {}).scale ?? 1, upF = getClip(strug).floatY;
    const toY = level - (upF + (zombie ? 0.6 : 1.15)) * sc;
    V.segs = [...V.segs.filter((s) => s.t0 < t - 1e-6), { t0: t, clip: strug, water: level, fade: fell ? 0.35 : 0.6, impact: fell }, { t0: t2, clip: under, water: level, toY, fade: 0.2 }];
    if (zombie) V.segs.push({ t0: t3, clip: "z_drown_hang", water: level, fade: 0.6, ...(c.kill ? { expr: "dead_closed" } : {}) });
    else if (end === "float") V.segs.push({ t0: t3, clip: "drown_float", water: level, fade: 2.4 });
    for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04;
    add(id, "drowns", { t, t2, t3: end === "sink" ? null : t3, level, zombie, end, fell, cd: getClip(strug).dur, ud: getClip(under).dur });
  }
  // --- frozen (owner 2026-12-10, "đông cứng", docs/h3-death-kinds.md; drawn by freeze.js): `{ kind: "freeze", t, actor,
  //   dur?, stand?, fall?, shatter?, from? }` — from t frost creeps up the body from the feet over `dur` s (2.2) and its motion
  //   slows to a stop (its clock: freeze.js `frozenT`); a statue, it stands `stand` s (0.8) and topples over stiff (away
  //   from `from` [x, z], else the way it was going) — `fall: false`: it stays standing. The dead shatter into ice where it
  //   lands (`shatter`, default true for them: the head too — dead); the living lie there frozen (shatter default false).
  const freezeOf = {};
  for (const c of contacts.filter((x) => x.kind === "freeze")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    const id = c.actor, t = c.t, V = motions[id], zombie = zombieOf(id), D = c.dur ?? 2.2, L = t + D / 2;
    const thaw = typeof c.thaw === "number" && c.thaw > t + D ? c.thaw : null;
    // (its clock never passes t + D/2 — what comes after that is never seen —, unless it thaws: what is planned from the thaw
    //  on is moved onto its clock)
    const fzc = { t0: t, D, thaw };
    V.segs = V.segs
      .filter((s) => s.t0 < L - 1e-6 || (thaw != null && s.t0 >= thaw))
      .map((s) => (s.t0 < L ? s : { ...s, t0: Math.max(L + 0.02, freezeFwd(fzc, s.t0)), ...(typeof s.arrive === "number" ? { arrive: freezeFwd(fzc, s.arrive) } : {}) }));
    for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + D * 0.6;
    const r = rootAt(lite(id), t);
    const dir = Array.isArray(c.from) ? [r.x - c.from[0], r.z - c.from[c.from.length - 1]] : null;
    // (`fall: <t>`: knocked over then; `by: <actor>`: knocked over by that one's first blow after the lock — a kick, a shove)
    freezeOf[id] = { t0: t, D, thaw, stand: c.stand ?? 0.8, fall: typeof c.fall === "number" ? c.fall : c.fall !== false, by: c.by ?? null, shatter: thaw != null ? false : c.shatter ?? zombie, dir };
  }
  // --- caught in a machine (owner 2026-12-10, "bị máy cuốn", docs/h3-death-kinds.md; clips/machine.js, the machine by
  //   machine.js): `{ kind: "caught", t, actor, machine?, drag?, free?, then? }` — at t a hand is caught between the rollers
  //   of `machine` (a `sceneSpec.machines` id; default the nearest): it is dragged to the mouth in jerks over `drag` s (1.3)
  //   the dead: pulled in head first, through, and out of the far end on the belt pressed flat as paper; it drops off the
  //     belt's end and lies there (dead: the head went through)
  //   the living: pulled in and gone (never seen again — the machine jams: it stops, smokes, a red lamp)
  //   `free: true`: torn loose at the last moment and thrown back — the dead leave the arm in the rollers (and come on:
  //     `then`, default a stand), the living are let go
  const machines = new Map((sceneSpec.machines || []).filter((m) => m && m.pos).map((m, i) => [m.id ?? `machine${i}`, { ...m, id: m.id ?? `machine${i}` }]));
  for (const c of contacts.filter((x) => x.kind === "caught")) {
    if (!motions[c.actor] || typeof c.t !== "number" || !machines.size) continue;
    const id = c.actor, t = c.t, V = motions[id], zombie = zombieOf(id), r = rootAt(lite(id), t);
    const m = machines.get(c.machine) || [...machines.values()].sort((p, q) => Math.hypot(p.pos[0] - r.x, p.pos.at(-1) - r.z) - Math.hypot(q.pos[0] - r.x, q.pos.at(-1) - r.z))[0];
    const F = machineFrame(m), sc = dimsOf(id, cast.get(id) || {}).scale ?? 1;
    const across = clamp((r.x - F.mouth[0]) * F.side[0] + (r.z - F.mouth[1]) * F.side[1], -0.2, 0.2);
    // (it faces the machine; the right hand is caught: the hand ~0.18 m right of the body's middle line)
    const right = [-Math.cos(F.yaw), Math.sin(F.yaw)];
    const reachD = 0.74 * sc, Pm = F.at(-reachD, across), N = [F.mouth[0] + F.side[0] * across + right[0] * 0.17 * sc, F.mouth[1] + F.side[1] * across + right[1] * 0.17 * sc];
    const drag = c.drag ?? 1.3, free = !!c.free, t1 = t + drag;
    const before = V.segs.filter((s) => s.t0 <= t).sort((p, q) => p.t0 - q.t0).pop();
    if (before && getClip(typeof before.clip === "string" ? before.clip : before.clip?.name)?.kind === "cycle") before.through = true;
    V.segs = [...V.segs.filter((s) => s.t0 < t - 1e-6), { t0: t, clip: zombie ? "z_caught_drag" : "caught_drag", to: Pm, yaw: F.yaw, fade: 0.12, impact: true }];
    for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04;
    const ev = { t, machine: F.id, free, t1 };
    if (free) {
      add(id, "reach", { t0: t, t1, limb: "handR", target: [N[0], F.H, N[1]], fade: 0.12, fadeOut: 0.08, hand: "grab", lean: 0 });
      V.segs.push({ t0: t1, clip: zombie ? "z_caught_free" : "caught_free", to: F.at(-reachD - 0.95 * sc, across), yaw: F.yaw, fade: 0.06, impact: true });
      if (zombie) add(id, "severs", { t: t1 + 0.02, part: "armR", at: "shoulder", from: N, swallow: true });
      const tEnd = t1 + getClip("caught_free").dur;
      if (c.then) for (const s of [].concat(c.then)) V.segs.push({ ...s, t0: tEnd + (s.dt ?? 0) });
      else V.segs.push({ t0: tEnd, clip: zombie ? "z_idle" : "idle_alert", fade: 0.3 });
    } else {
      // (the hand stays at the nip until the body folds over it and goes in)
      add(id, "reach", { t0: t, t1: t1 + 0.15, limb: "handR", target: [N[0], F.H, N[1]], fade: 0.12, fadeOut: 0.12, hand: "grab", lean: 0 });
      const inDur = getClip("caught_in").dur, t2 = t1 + inDur;
      // (the body goes in level with the nip: the prone pose's pelvis rides 0.12 over the root)
      V.segs.push({ t0: t1, clip: zombie ? "z_caught_in" : "caught_in", to: F.at(F.L / 2, across), yaw: F.yaw, toY: F.H - 0.12 * sc, fade: 0.06 });
      ev.t2 = t2;
      if (zombie) {
        // through the rollers (hidden in the housing), pressed flat there, out on the belt at its speed, off its end
        const bEnd = F.at(F.L + F.OUT - 0.15, across), dist = Math.hypot(bEnd[0] - F.centre[0], bEnd[1] - F.centre[1]);
        const tOut = t2 + 0.25, T = dist / F.speed, t3 = tOut + T;
        // (pressed flat it lies ON the belt: the root back up to its top — inside the housing, unseen)
        V.segs.push({ t0: tOut, clip: "caught_flat", to: bEnd, yaw: F.yaw, y: F.H, rate: 1 / T, fade: 0.04, expr: "dead_closed", hands: "limp" });
        V.segs.push({ t0: t3, clip: "caught_drop", to: F.at(F.L + F.OUT + 0.55, across), yaw: F.yaw, toY: 0, fade: 0.04, expr: "dead_closed", hands: "limp" });
        V.segs.push({ t0: t3 + getClip("caught_drop").dur, clip: "caught_lie", fade: 0.04, expr: "dead_closed", hands: "limp" });
        flatten(id, t2 + 0.05, null, { k: 0.1, dur: 0.05, spread: 0.28, most: 0 });
        Object.assign(ev, { out: tOut, t3 });
      } else ev.jam = t2 + 0.1;
    }
    add(id, "caught", ev);
  }
  // --- run through / pinned (owner 2026-12-10, "bị ghim / xuyên", docs/h3-death-kinds.md; clips/impale.js, the shaft is
  //   drawn by impale.js): `{ kind: "impale", t, actor, by: "<shooter>" | from: [x, y, z], item, zone, side, pin, wall,
  //   back, flight }`
  //   item  "arrow" | "bolt" | "spear" | "javelin" | "stake" | "rebar" | "pitchfork" (how fast it flies, how it looks)
  //   zone  "head" (default) | "torso" | "leg" (`side: "L" | "R"`)           t = when it goes in (it is let fly `flight` before)
  //   pin   "wall": thrown back onto the wall behind it (`wall: [x, z]` = a point of the wall's face, else `back` metres,
  //         default 0.7) and held there — through the head it hangs dead, through the body it struggles on, alive
  //         "ground": one that lies on the ground is pinned to it — through the head dead, else stuck there, clawing
  //         "none" (default): the shaft stays in — the head: a kill; the body: a jolt, it walks on; a leg: down, it crawls
  //   (only the head kills the dead; the living are never pinned: they fall as from a round)
  const SHAFT_SPEED = { arrow: 48, bolt: 60, spear: 17, javelin: 20, stake: 30, rebar: 40, pitchfork: 15 };
  for (const c of contacts.filter((x) => x.kind === "impale")) {
    if (!motions[c.actor] || typeof c.t !== "number") continue;
    const id = c.actor, t = c.t, V = motions[id], zombie = zombieOf(id), DV = dimsOf(id, cast.get(id) || {});
    const tr = lite(id), r = rootAt(tr, t), item = SHAFT_SPEED[c.item] ? c.item : "arrow", zone = c.zone ?? "head";
    // where it comes from: the shooter's chest, a point, or (neither) 6 m in front of the body
    let from = Array.isArray(c.from) ? (c.from.length >= 3 ? [...c.from] : [c.from[0], 1.3, c.from[1]]) : null;
    if (!from && c.by && motions[c.by]) {
      const b = rootAt(lite(c.by), t), bs = dimsOf(c.by, cast.get(c.by) || {}).scale, fy = Math.atan2(r.x - b.x, r.z - b.z);
      from = [b.x + Math.sin(fy) * 0.45, (b.y || 0) + 1.25 * bs, b.z + Math.cos(fy) * 0.45];
    }
    from ??= [r.x + Math.sin(r.yaw) * 6, (r.y || 0) + 1.3, r.z + Math.cos(r.yaw) * 6];
    const dx = r.x - from[0], dz = r.z - from[2], dl = Math.hypot(dx, dz) || 1, D = [dx / dl, dz / dl];
    const J = worldJoints(tr, evalTrack(tr, t, { noReach: true, noBite: true }));
    const lying = (J.pelvisP.y - (r.y || 0)) / DV.scale < 0.3;
    let pin = zombie ? c.pin ?? (lying ? "ground" : "none") : "none";
    if ((pin === "ground" && !lying) || (pin === "wall" && (lying || zone === "leg"))) pin = "none";
    const before = V.segs.filter((s) => s.t0 <= t).sort((a, b) => a.t0 - b.t0).pop();
    const fromXZ = { x: from[0], z: from[2] };
    const face = Math.atan2(-D[0], -D[1]); // (it faces where the shaft came from)
    const stand = (off) => (Array.isArray(c.wall) ? [c.wall[0] - D[0] * off * DV.scale, c.wall[1] - D[1] * off * DV.scale] : [r.x + D[0] * (c.back ?? 0.7), r.z + D[1] * (c.back ?? 0.7)]);
    const endHolds = () => { for (const x of contacts) if (x.by === id && (x.kind === "bite" || x.kind === "hold") && (x.t1 == null || x.t1 > t)) x.t1 = t + 0.04; };
    if (zombie && zone === "head" && pin === "wall") {
      V.segs = [...V.segs.filter((s) => s.t0 < t - 1e-6), { t0: t, clip: "z_pin_wall_head", to: stand(0.34), fade: 0.05, impact: true },
        { t0: t + 0.9, clip: "z_pinned_head", yaw: face, fade: 0.2 }];
      endHolds();
    } else if (zombie && zone !== "head" && pin === "wall") {
      V.segs = [...V.segs.filter((s) => s.t0 < t - 1e-6), { t0: t, clip: "z_pin_wall_body", to: stand(0.3), fade: 0.05, impact: true },
        { t0: t + 0.55, clip: "z_pinned", yaw: face, fade: 0.15 }];
      endHolds();
    } else if (zombie && zone !== "head" && pin === "ground") {
      // (stuck to the ground: whatever it was going to do is over — face down it claws where it lies, on its back it lies)
      const faceDown = new V3(0, 0, 1).applyQuaternion(J._F.pelvisQ).y < -0.3;
      V.segs = V.segs.filter((s) => s.t0 < t - 1e-6);
      // (face down it claws at the ground; else it goes on with what it did, in place)
      V.segs.push(faceDown || !before ? { t0: t + 0.05, clip: "z_floor_claw", fade: 0.25 } : { t0: t + 0.05, clip: before.clip?.name ?? before.clip, fade: 0.25 });
      add(id, "hits", { t, from: [from[0], from[2]], strength: 0.6 });
    } else if (zombie && zone === "torso") {
      add(id, "hits", { t, from: [from[0], from[2]], strength: 0.9 }); // (a jolt: it walks on with it in)
    } else {
      // the head (a kill), a leg (down, it crawls on), the living: the fall of a round
      goDown(id, t, { cause: "shot", zone, from: fromXZ, kill: zone === "head" && (zombie || c.kill !== false), before });
    }
    const flight = c.flight ?? Math.hypot(dx, dz, ((r.y || 0) + 1) - from[1]) / SHAFT_SPEED[item];
    add(id, "impales", { t, launch: t - flight, from, item, zone, side: c.side === "L" ? "L" : "R", pin, arc: c.arc ?? (/spear|javelin|pitchfork/.test(item) ? 0.06 : 0) });
  }
  // a time may hang on a blow: `"@<id of an attack>+0.1"` = that long after it lands (a bite that follows a pounce)
  const landed = {};
  for (const c of attacks) if (c.id) landed[c.id] = c.t;
  const when = (v) => {
    const m = typeof v === "string" ? /^@([\w-]+)([+-][\d.]+)?$/.exec(v) : null;
    if (!m) return v;
    if (landed[m[1]] == null) throw new Error(`[H3 motion] contact time "${v}": no attack with id "${m[1]}"`);
    return landed[m[1]] + Number(m[2] || 0);
  };
  for (const c of contacts) {
    if (c.kind === "attack" || c.kind === "fall" || c.kind === "ankle_grab" || c.kind === "impale" || c.kind === "shock" || c.kind === "smash" || c.kind === "cut" || c.kind === "drown" || c.kind === "caught" || c.kind === "freeze") continue;
    for (const k of ["t", "t0", "t1", "handsFrom", "handsUntil", "release"]) if (typeof c[k] === "string") c[k] = when(c[k]);
    const target = { actor: c.on, point: c.point, offset: c.offset, frame: c.frame };
    if (c.kind === "bite") {
      // { kind: "bite", t0, t1, by, on, point: "nearest" | …, hands: [pointForLeftHand, pointForRightHand] | "nearest" | false,
      //   handsFrom / handsUntil (the grab may start later than the bite — after the landing of a leap — and end sooner), fade }
      add(c.by, "bite", { t0: c.t0, t1: c.t1, target: { actor: c.on, point: c.point ?? "nearest" }, fade: c.fade ?? 0.2, fadeOut: c.fadeOut ?? 0.2, crouch: c.crouch });
      // (hands: default = the arms of a prey on its feet, the spot it bites on a prey that is down)
      const grab = c.hands === false ? [] : c.hands === "nearest" || (!c.hands && (c.point ?? "nearest") === "nearest") ? ["nearest", "nearest"] : c.hands || ["armR", "armL"];
      grab.forEach((pt, i) => pt && add(c.by, "reach", { t0: c.handsFrom ?? c.t0, t1: c.handsUntil ?? c.t1, limb: i ? "handR" : "handL", target: typeof pt === "string" ? { actor: c.on, point: pt } : { actor: c.on, ...pt }, fade: c.fade ?? 0.2, fadeOut: c.fadeOut ?? 0.2, hand: "reach", lean: 0 }));
      continue;
    }
    if (c.kind === "strike") {
      const lead = c.lead ?? 0.12;
      // (`strike.freeze`: the hands stay where the blow landed while the body they shoved flies off — a shove from the ground)
      if (!c.noReach) add(c.by, "reach", { t0: c.t - lead, t1: c.t + (c.hold ?? 0.05) + 0.14, limb: c.limb, target, fade: lead, fadeOut: 0.14, lean: c.lean ?? 0.6, surface: c.surface, tip: c.tip, ...(c.freeze ? { freezeAt: c.t } : {}), ...(c.keepHand ? { keepHand: true } : {}) });
      if (c.strength !== 0) add(c.on, "hits", { t: c.t, fromActor: c.by, strength: c.strength ?? 1, side: c.side ?? 0 });
    } else {
      add(c.by, "reach", { t0: c.t0, t1: c.t1, limb: c.limb, target, fade: c.fade ?? 0.2, fadeOut: c.fadeOut ?? 0.25, hand: c.hand, surface: c.surface, lean: c.lean, weight: c.weight, freezeAt: c.release, push: c.push, ...(c.keepHand ? { keepHand: true } : {}) });
      // `strut: true | <stiffness 0..1>`: the arm holds the other body OFF — that body cannot come closer than the arm lets it
      if (c.strut && c.limb.startsWith("hand") && POINTS[c.point || "chest"]) add(c.on, "struts", { t0: c.t0, t1: c.t1, fade: c.fade ?? 0.2, fadeOut: c.fadeOut ?? 0.25, by: c.by, limb: c.limb, point: c.point || "chest", stiff: c.strut === true ? undefined : c.strut });
    }
  }
  // Moves that end at a distance from ANOTHER body need that body's place first. No circle: the scene is compiled
  // in passes, and a track sees the others as the pass before left them (first pass: such a move stays where it is).
  // Three passes settle a chain "A goes to B, who goes to C". Without such moves: one pass, as before.
  // The passes go on until nothing moves any more (a chain "the dead comes to A, A steps to it, the next one comes to
  // where A stands by then …" settles one link per pass); a track is compiled again only when one it goes to has moved.
  // Wave 6d: pillion shooting ahead auto-ducks the bike driver (`bike_duck`), and board grips release during aims/strikes/spans
  for (const id of ids) {
    const mP = motions[id];
    const rsP = Array.isArray(mP.ride) ? mP.ride : mP.ride ? [mP.ride] : [];
    const pill = rsP.find((r) => r && r.seat === "seat_pillion" && r.vehicle);
    if (!pill || !mP.aim?.length) continue;
    for (const w of mP.aim) {
      const t0 = w.t0 ?? 0, t1 = w.t1 ?? sceneSpec.duration, tMid = (t0 + t1) * 0.5;
      const vs = vehSpecs.get(pill.vehicle);
      if (!vs) continue;
      const vp = vehicleAt(vs, tMid), sp = vehiclePoint(vs, "seat_pillion", tMid);
      if (!sp) continue;
      let tx = null, tz = null;
      if (Array.isArray(w.target)) { tx = w.target[0]; tz = w.target[w.target.length - 1]; }
      else if (w.target?.actor && motions[w.target.actor]) { const a = roughAt(w.target.actor, tMid); if (a) { tx = a.x; tz = a.z; } }
      else if (w.target?.x != null) { tx = w.target.x; tz = w.target.z; }
      if (tx == null) continue;
      const relYaw = wrapPi(Math.atan2(tx - sp.x, tz - sp.z) - vp.yaw);
      if (Math.abs(relYaw) > 1.15) continue;
      for (const dId of ids) {
        if (dId === id) continue;
        const mD = motions[dId];
        const rsD = Array.isArray(mD.ride) ? mD.ride : mD.ride ? [mD.ride] : [];
        if (!rsD.some((r) => r && r.vehicle === pill.vehicle && r.seat === "seat_driver" && (r.t0 == null || r.t0 <= t1) && (r.t1 == null || r.t1 >= t0))) continue;
        if ((mD.upper || []).some((u) => /bike_duck|bike_tuck/.test(u.clip || "") && u.t0 <= tMid)) continue;
        (mD.layers ||= []).push({ mask: maskOf(getClip("bike_duck").mask), segs: [{ t0: Math.max(0, t0 - 0.18), clip: null, fade: 0 }, { t0: Math.max(0, t0 - 0.16), clip: "bike_duck", fade: 0.16 }, { t0: Math.min(sceneSpec.duration, t1 + 0.12), clip: null, fade: 0.2 }] });
      }
    }
  }
  for (const id of ids) {
    const m = motions[id], cfg = cast.get(id) || {};
    const twoH = !!(cfg.longGun || cfg.heavyGun || cfg.crossbow);
    // Rider one-hand rule: remove automatic 2-handed `clipGrip` (handL->handR) while seated on a vehicle
    const rideList = Array.isArray(m.ride) ? m.ride : m.ride ? [m.ride] : [];
    if (rideList.length && m.reach?.length) {
      const clipped = [];
      for (const rc of m.reach) {
        if (!rc?.clipGrip) { clipped.push(rc); continue; }
        let cur = { ...rc };
        for (const rd of rideList.filter((r) => r?.vehicle).sort((a, b) => (a.t0 ?? 0) - (b.t0 ?? 0))) {
          const a = rd.t0 ?? 0, b = rd.t1 ?? (sceneSpec.duration + 60);
          if (b <= cur.t0 || a >= cur.t1) continue;
          if (a > cur.t0 + 0.04) clipped.push({ ...cur, t1: a, fadeOut: 0.14 });
          cur = b < cur.t1 - 0.04 ? { ...cur, t0: b, fade: 0.14 } : null;
          if (!cur) break;
        }
        if (cur && cur.t1 > cur.t0 + 0.04) clipped.push(cur);
      }
      m.reach = clipped;
    }
    const checkSegs = (arr) => {
      if (!arr?.length) return;
      const sorted = arr.slice().sort((a, b) => a.t0 - b.t0);
      for (let i = 0; i < sorted.length; i++) {
        const seg = sorted[i];
        if (!seg?.clip) continue;
        const cObj = getClip(seg.clip);
        const nxt = sorted[i + 1];
        const end = seg.t1 ?? (cObj?.dur && cObj.kind === "oneshot" ? seg.t0 + cObj.dur / (seg.rate ?? 1) : nxt ? nxt.t0 : sceneSpec.duration);
        if (/xbow_span|pillion_longgun|bed_shoot|hatch_gunner_aim/.test(seg.clip)) {
          addBusyLimb(id, "handL", seg.t0 - 0.12, end + 0.12);
          addBusyLimb(id, "handR", seg.t0 - 0.12, end + 0.12);
        } else if (/bike_pistol_aim|car_window_aim/.test(seg.clip)) {
          addBusyLimb(id, "handR", seg.t0 - 0.12, end + 0.12);
        }
      }
    };
    checkSegs(m.upper);
    for (const l of m.layers || []) checkSegs(l.segs);
    for (const w of m.aim || []) {
      const t0 = w.t0 ?? 0, t1 = w.t1 ?? sceneSpec.duration;
      if (!riderAt(id, (t0 + t1) * 0.5)) continue;
      const rMid = riderAt(id, (t0 + t1) * 0.5);
      if (twoH) {
        addBusyLimb(id, "handL", t0 - 0.12, t1 + 0.12);
        addBusyLimb(id, "handR", t0 - 0.12, t1 + 0.12);
      } else if (cfg.pistol) {
        addBusyLimb(id, "handR", t0 - 0.12, t1 + 0.12);
      }
      if (rMid?.seat === "seat_driver") addBusyLimb(id, "handR", t0 - 0.12, t1 + 0.12);
    }
    if (busyLimbs[id]?.length) releaseBoardLimbs(m, busyLimbs[id]);
  }
  const goesTo = {};
  for (const id of ids) goesTo[id] = new Set(motions[id].segs.flatMap((s) => [s.to, s.face]).filter((x) => x && !Array.isArray(x)).map((x) => x.actor));
  // (one that goes round bodies on the ground needs to know where everyone comes to lie)
  const walks = (id) => motions[id].segs.some((s) => (s.to || s.by) && getClip(s.clip) && getClip(s.clip).kind === "cycle" && !s.over);
  if (pilesOn && ids.length > 1) for (const id of ids) if (corpsesMode(id) === "around" && walks(id)) for (const o of ids) if (o !== id) goesTo[id].add(o);
  const relative = ids.some((id) => goesTo[id].size);
  const passes = relative ? 24 : 1;
  let moved = new Set(ids);
  const sameRoot = (a, b) => {
    if (!a || !b || a.N !== b.N) return false;
    for (let j = 0; j < a.N; j += 6) if (Math.abs(a.rx[j] - b.rx[j]) > 1e-4 || Math.abs(a.rz[j] - b.rz[j]) > 1e-4) return false;
    return true;
  };
  const zombieOptions = new Map();
  for (let pass = 0; pass < passes; pass++) {
    const out = relative ? new Map() : tracks;
    const nowMoved = new Set();
    let n = 0;
    for (const [id, spec] of Object.entries(sceneSpec.actors || {})) {
      n++;
      if (!spec.motion) continue;
      if (pass > 0 && ![...goesTo[id]].some((o) => moved.has(o))) {
        out.set(id, tracks.get(id));
        continue;
      }
      const cfg = cast.get(id) || {};
      const base = motions[id];
      const motion = extra[id] ? { ...base, reach: [...(base.reach || []), ...extra[id].reach], hits: [...(base.hits || []), ...extra[id].hits], bite: [...(base.bite || []), ...extra[id].bite], struts: [...(base.struts || []), ...extra[id].struts] } : base;
      const options = {
        id, actorJoints: jointsFor(id), vehicles: vehSpecs,
        others: rideX.others(id, apartOn(id) ? ids.filter((o) => o !== id && apartOn(o)) : null),
        around: rideX.around(id, pilesOn ? ids.filter((o) => o !== id) : null), rank: rank.get(id), downOf: pilesOn ? downOf : null,
        severs: extra[id] ? extra[id].severs : null,
        obstacles: pass > 0 ? obstaclesFor(id) : null,
        dims: dimsOf(id, cfg),
        duration: sceneSpec.duration,
        shots: (sceneSpec.shots || []).filter((s) => (s.actor || "you") === id).map((s) => s.t),
        weapon: (cfg.longGun || cfg.heavyGun || cfg.crossbow) ? "longgun" : cfg.pistol ? "pistol" : null,
        zombie: !!cfg.zombie,
        seed: spec.motion.seed ?? n * 1.7,
        actorPos, actorPoint, world,
        surfaceAt: typeof surfaceAtFor === "function" ? surfaceAtFor(id) : null,
      };
      if (cfg.zombie) zombieOptions.set(id, options);
      out.set(id, compileTrack(motion, options));
      if (!sameRoot(out.get(id), tracks.get(id))) nowMoved.add(id);
    }
    tracks = out;
    view = out;
    jointCache.clear(); // (bodies of the tracks of the pass before)
    lieCache.clear();
    moved = nowMoved;
    if (!moved.size) break;
    if (pass === passes - 1) console.warn(`[H3 motion] the scene did not settle: ${[...moved].join(", ")} keep adjusting to each other (two actors that each go to the other?)`);
  }
  // (wave 4: riders follow their carriers — root tables rewritten, feet planted again)
  settleRides(tracks, (tr) => {
    tr.locks = { L: [], R: [] };
    if (tr.lockFeet) compileLocks(tr);
  }, downSpans, vehSpecs);
  let stageListeners;
  if (zombieOptions.size) {
    const reserved = new Set([...killed.keys(), ...Object.keys(extra), ...Object.keys(freezeOf)]);
    stageListeners = stageSoundApproaches({ scene:sceneSpec, world, fx:XF.fx, tracks, cast, position:actorPos, rootAt, reserved,
      rebuild:(id,spec) => compileTrack(spec,zombieOptions.get(id)) });
    jointCache.clear();
    lieCache.clear();
  }
  function finishTrack(tr) {
    tr.killedAt = killed.get(tr.id) ?? Infinity;
    tr.presence = sceneSpec.actors[tr.id];
    tr.inactive = sceneSpec.actors[tr.id].exprTracks?.filter(k => k.expr === "dead_closed");
    tr.allowance = (id,t) => contactAllowance(tr,tracks.get(id),t);
    tr.memoOn = true;
    for (const s of tr.segs) if (s.warn) console.warn(s.warn);
  }
  for (const tr of tracks.values()) finishTrack(tr);
  // who burns (explosions / `burn` contacts): read by fx-scene.js — flames on the body, charring, smoulder
  for (const [id, x] of Object.entries(extra)) if (x.burns.length && tracks.get(id)) tracks.get(id).burns = x.burns;
  for (const [id, x] of Object.entries(extra)) if (x.flats.length && tracks.get(id)) tracks.get(id).flats = x.flats; // (squash.js)
  for (const [id, x] of Object.entries(extra)) if (x.impales.length && tracks.get(id)) tracks.get(id).impales = x.impales; // (impale.js)
  for (const [id, x] of Object.entries(extra)) if (x.shocks.length && tracks.get(id)) tracks.get(id).shocks = x.shocks; // (shock.js, fx-scene.js)
  for (const [id, x] of Object.entries(extra)) if (x.heads.length && tracks.get(id)) tracks.get(id).heads = x.heads; // (headsmash.js, fx-scene.js)
  for (const [id, x] of Object.entries(extra)) if (x.cuts.length && tracks.get(id)) tracks.get(id).cuts = x.cuts; // (cut.js)
  for (const [id, x] of Object.entries(extra)) if (x.drowns.length && tracks.get(id)) tracks.get(id).drowns = x.drowns; // (drown.js)
  for (const [id, x] of Object.entries(extra)) if (x.caught.length && tracks.get(id)) tracks.get(id).caught = x.caught; // (machine.js)
  for (const [id, fz] of Object.entries(freezeOf)) {
    if (!tracks.get(id)) continue;
    if (fz.by && tracks.get(fz.by)) {
      const ev = trackEvents(tracks.get(fz.by)).find((e) => e.t >= fz.t0 + fz.D - 0.05 && /^(strike|hit|push|kick|impact)/.test(e.name));
      if (ev) {
        fz.fall = ev.t;
        if (!fz.dir) { const a = rootAt(tracks.get(fz.by), ev.t), b = rootAt(tracks.get(id), fz.t0); fz.dir = [b.x - a.x, b.z - a.z]; }
      }
    }
    tracks.get(id).freeze = fz; // (freeze.js)
  }
  const bindFrame = () => contactFrame(tracks,(tr,t)=>{
    const result=evaluatedPose(tr,t);
    return {result,joints:worldJoints(tr,result)};
  });
  const frame = bindFrame();
  for (const tr of tracks.values()) if (tr.spec.solidContacts) tr.contactFrame=frame;
  for (const tr of tracks.values()) {
    checkScratchOptions(tr.spec);
    if (tr.searches?.some(c => c.scratch)) tr.scratches = scratchContacts(tr,evalTrack);
  }
  let restaged = false;
  stageListeners?.(tr => {
    finishTrack(tr);
    tracks.set(tr.id,tr);
    restaged = true;
  });
  if (restaged) {
    jointCache.clear();
    lieCache.clear();
    const updated = bindFrame();
    for (const tr of tracks.values()) {
      delete tr._memo;
      if (tr.spec.solidContacts) tr.contactFrame = updated;
    }
  }
  tracks.fight = fightLog; // (system pass: the expanded blows, for pipeline/h3/fight-check.mjs)
  return tracks;
}

export { restQPose };
