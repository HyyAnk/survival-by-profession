import { memberLook, separateLooks } from "./crowd-wardrobe.js";
import { dressMember } from "./wardrobe-context.js";
import { bearingAt, zombieManner } from "./zombie-acting.js";
import { constrainWalls, touchesWall, wallSide } from "./crowd-walls.js";
import { prepareFlow } from "./crowd-flow.js";
import { crowdReactions } from "./crowd-reaction.js";
import { variantIndex } from "./crowd-identity.js";
import { STREET_CUTS, zombieLook, ZOMBIE_SHIRTS } from "./zombie-looks.js";
import { BLAST_TYPES } from "./blast-types.js";
import * as THREE from "../vendor/three.module.js";
import { makeRng } from "./materials.js";
import { paceSpeed } from "./pace.js";
import { expandFx, fireAreas } from "./fx-expand.js";
import { COLLAPSE_KINDS, planCollapse } from "./fx-collapse.js";
import { vehicleAt, vehicleBox, TWO_WHEEL, addVehicleBumps } from "./motion-vehicle.js";

/**
 * Deterministic Crowd Simulator (pure JS + Three math — runs identically in Node gates and Browser).
 *
 * Pre-bakes a lightweight 10 Hz timeline for all `scene.crowds[]` (both zombies and living crowds) so:
 *   - Frame evaluation `evalMember(sim, i, t)` is O(1) and 100% seek-safe (zero state carried across frames).
 *   - Anti-overlap capsule separation + tangential slip prevents clumping/stacking and models doorway bottlenecks.
 *   - Solid world colliders & closed doors block movement; pushing crowds rattle/bow doors and can burst them open.
 *   - Integrates with `fireAreas` (flee on ignition, mass burn + crumple + char on contact), explosions, collapses,
 *     living evacuation flows/exits, zombie-threat flee, and seamless `handoffs` to full rig3 actors for bite/turn clips.
 */

export const CROWD_SIM_HZ = 10;
export const AGENT_RADIUS = 0.23;
// how far a body reaches past its centre toward a wall it faces: the dead lean in with the head and both arms
// forward, the living a little (owner 2026-12-11: "các zombie tuyệt đối không được xuyên thấu qua các vùng tường
// kín") — a wall keeps a body this much further off its FACE; at a wall's end (a door jamb) the plain radius stays,
// so a doorway is still passable
export const WALL_REACH_DEAD = 0.36;
const WALL_REACH_LIVING = 0.14;
const CELL_SIZE = 0.85;
const ZOMBIE_PACES = new Set(["z_wander", "z_shamble", "z_chase", "z_run", "wander", "shamble", "chase", "run"]);

// ── Smooth, orderly, real-pace crowds (owner 2026-12-11 on the H3-E903 test render: "giật và lộn xộn hơi bị nhanh quá so
// với môi trường thực tế") — docs/h3-architecture.md "Crowd motion: smooth, orderly, real pace".
// Every member on its feet has a VELOCITY that changes no faster than a body can (KIN: accel / brake m/s², turn rad/s of
// the facing), steers round the others before it touches them (predictive + queue behind the one ahead + an early
// side-step), and its legs are driven by the distance it really travels (CROWD_STRIDE = metres per gait cycle at height 1,
// matched to evalCrowdPose's leg swing). The separation / wall solver stays only as the last-resort constraint.
const KIN = {
  livingWalk: { acc: 1.4, brake: 2.4, turn: 3.6, look: 1.4, queue: 1.0, side: 0.55, pred: 0.9, sep: 0.7 },
  livingRun: { acc: 3.0, brake: 3.6, turn: 3.8, look: 1.0, queue: 0.85, side: 0.7, pred: 1.0, sep: 0.9 },
  dead: { acc: 1.9, brake: 2.6, turn: 3.2, look: 0.7, queue: 0.55, side: 0.45, pred: 0.6, sep: 0.8 },
  deadSlow: { acc: 0.7, brake: 1.4, turn: 1.8, look: 0.6, queue: 0.7, side: 0.35, pred: 0.5, sep: 0.6 },
};
/** metres per gait cycle (two steps) at height 1, from the pose's leg swing (crowd.js evalCrowdPose: hip amplitude) */
const DWELL = 0.35;
// locomotion-like states a member keeps at least DWELL s (no pose flicker between them)
const DWELL_STATES = new Set([0, 1, 2, 3, 4, 11, 12, 13, 14]); // idle shamble chase bang flee walk panic_run cower squeeze
// states whose baked path is smoothed and read as a spline (a body on its feet, not falling / burning / on a mound)
const SMOOTH_STATES = DWELL_STATES;
// states whose legs are driven by the distance travelled
const MOVE_STATES = new Set([1, 2, 4, 11, 12, 14]); // shamble chase flee walk panic_run squeeze
export const CROWD_STRIDE = { walk: 1.3, chase: 1.75, run: 2.1, shamble: 1.0, squeeze: 1.25 };
/** the stride one member covers per gait cycle in a state */
export function crowdStride(m, state) {
  // each body its own stride (±6 %): a file of runners never steps in lockstep
  const h = (m.height || 1) * (m.strideK || 1);
  if (state === CS_WALK) return CROWD_STRIDE.walk * h;
  if (state === CS_SQUEEZE) return CROWD_STRIDE.squeeze * h;
  if (state === CS_PANIC_RUN || (state === CS_FLEE && m.living)) return CROWD_STRIDE.run * h;
  if (state === CS_CHASE) return CROWD_STRIDE.chase * h;
  return CROWD_STRIDE.shamble * h;
}
/** a second, independent number in 0..1 from a member's seed (no extra rnd() draw: spawn points stay where they were) */
const seedHash = (s, k) => {
  const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
/** the baked tick of time t; a time that lands on a tick (t = f/30 on a 10 Hz bake) snaps to it, so a render block
 *  that starts mid-way (t = start + n/30, a different float) reads the very same tick (seek-identical) */
function bakeTick(t, duration, frames) {
  let fu = clamp(t, 0, duration) * CROWD_SIM_HZ;
  const fr = Math.round(fu);
  if (Math.abs(fu - fr) < 1e-6 * Math.max(1, fr)) fu = fr;
  const f0 = Math.min(frames - 1, Math.floor(fu));
  return { f0, f1: Math.min(frames - 1, f0 + 1), k: Math.max(0, fu - f0) };
}

// State codes packed into Uint8Array per frame
export const CS_IDLE = 0;
export const CS_SHAMBLE = 1;
export const CS_CHASE = 2;
export const CS_BANG = 3;
export const CS_FLEE = 4;
export const CS_BURN = 5;
export const CS_DEAD = 6;
export const CS_FALL = 7;
export const CS_PILE_BASE = 8;
export const CS_CLAMBER = 9;
export const CS_TOP_REACH = 10;
export const CS_WALK = 11;
export const CS_PANIC_RUN = 12;
export const CS_COWER = 13;
export const CS_SQUEEZE = 14;

export const MOUND_DEFAULTS = {
  maxHeight: 2.8,
  baseY: 0,
  buildRate: 0.28,
  climbSpeed: 0.48,
  slopeAngle: 38,
  spillOver: false,
  collapseOnBlast: true,
  collapseOnFire: true,
};

/** Validate an opt-in `scene.crowds[].mound` specification. */
export function checkCrowdMoundSpec(mound, ctx = {}) {
  const { where = "mound", prefabsById = null, prefabIds = null, duration = Infinity } = ctx;
  const errors = [];
  const warnings = [];
  if (!mound || typeof mound !== "object" || Array.isArray(mound)) {
    return { errors: [`${where} must be an object { wall | at, ... }`], warnings };
  }

  const isFin = (v) => typeof v === "number" && Number.isFinite(v);
  if (mound.wall != null) {
    if (typeof mound.wall !== "string" || !mound.wall.trim()) {
      errors.push(`${where}.wall must be a non-empty prefab id string`);
    } else if (prefabIds && !prefabIds.has(mound.wall)) {
      errors.push(`${where}.wall "${mound.wall}" is not in world.prefabs`);
    } else if (prefabsById) {
      const wp = prefabsById.get(mound.wall);
      if (wp && wp.type === "wall_box" && !wp.collider) {
        warnings.push(`${where}.wall "${mound.wall}" has no collider — add collider: "solid" so the crowd banks against it`);
      }
    }
  }

  if (mound.at != null) {
    if (!Array.isArray(mound.at) || (mound.at.length !== 2 && mound.at.length !== 3) || !mound.at.every(isFin)) {
      errors.push(`${where}.at must be [x, z] or [x, y, z]`);
    }
  }
  if (mound.normal != null) {
    if (!Array.isArray(mound.normal) || mound.normal.length !== 2 || !mound.normal.every(isFin) || Math.hypot(mound.normal[0], mound.normal[1]) <= 1e-4) {
      errors.push(`${where}.normal must be a non-zero [nx, nz] vector`);
    }
  }
  if (mound.width != null && (!isFin(mound.width) || mound.width <= 0)) {
    errors.push(`${where}.width must be > 0`);
  }

  if (mound.wall == null) {
    if (mound.at == null) errors.push(`${where} needs wall or explicit at [x, z]`);
    if (mound.normal == null) errors.push(`${where} without wall needs normal [nx, nz]`);
    if (mound.width == null) errors.push(`${where} without wall needs width > 0`);
  }

  if (mound.maxHeight != null && (!isFin(mound.maxHeight) || mound.maxHeight <= 0 || mound.maxHeight > 15)) {
    errors.push(`${where}.maxHeight must be in (0, 15] metres`);
  }
  if (mound.baseY != null && !isFin(mound.baseY)) {
    errors.push(`${where}.baseY must be a finite number`);
  }
  if (mound.depth != null && (!isFin(mound.depth) || mound.depth <= 0.4)) {
    errors.push(`${where}.depth must be > 0.4 m`);
  }
  if (mound.buildRate != null && (!isFin(mound.buildRate) || mound.buildRate <= 0)) {
    errors.push(`${where}.buildRate must be > 0 m/s`);
  }
  if (mound.climbSpeed != null && (!isFin(mound.climbSpeed) || mound.climbSpeed <= 0)) {
    errors.push(`${where}.climbSpeed must be > 0 m/s`);
  }
  if (mound.slopeAngle != null && (!isFin(mound.slopeAngle) || mound.slopeAngle < 15 || mound.slopeAngle > 65)) {
    errors.push(`${where}.slopeAngle must be 15–65 degrees`);
  }
  if (mound.t0 != null) {
    if (!isFin(mound.t0) || mound.t0 < 0) errors.push(`${where}.t0 must be >= 0`);
    else if (Number.isFinite(duration) && mound.t0 >= duration) {
      warnings.push(`${where}.t0 (${mound.t0}s) is at or after scene.duration (${duration}s)`);
    }
  }
  for (const flag of ["spillOver", "collapseOnBlast", "collapseOnFire"]) {
    if (mound[flag] != null && typeof mound[flag] !== "boolean") {
      errors.push(`${where}.${flag} must be a boolean`);
    }
  }

  return { errors, warnings };
}

const hash01 = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, t) {
  return a + wrapAngle(b - a) * t;
}

function speedForPace(pace, height = 1, living = false) {
  const k = 1.0; // standard scale k
  if (living) {
    if (pace === "walk") return paceSpeed("walk") * k * height;
    if (pace === "limp") return paceSpeed("limp") * k * height;
    if (pace === "jog") return paceSpeed("jog") * k * height;
    if (pace === "sprint") return paceSpeed("sprint") * k * height;
    if (pace === "panic" || pace === "flee" || pace === "run") return paceSpeed("sprint") * 0.90 * k * height;
    return paceSpeed("walk") * k * height;
  }
  if (pace === "z_shamble" || pace === "shamble") return 0.62 * height;
  // the dead have NO run (owner 2026-12-09, pace.js): an old `z_run` / `run` is their chase lurch (160 %)
  if (pace === "z_run" || pace === "run") return paceSpeed("z_chase") * k * height;
  if (pace === "z_wander" || pace === "wander") return paceSpeed("z_wander") * k * height;
  if (pace === "z_chase" || pace === "chase") return paceSpeed("z_chase") * k * height;
  return paceSpeed("z_chase") * k * height;
}

/** Extract solid AABBs, doorway openings, and interactive door descriptors from world.prefabs + city colliders. */
export function extractObstacles(world) {
  const solids = [];
  const doors = new Map();
  const openings = [];

  for (const sp of world.prefabs || []) {
    if (!sp) continue;
    if (sp.type === "wall_box" && sp.collider !== false && Array.isArray(sp.pos) && Array.isArray(sp.size)) {
      if (Array.isArray(sp.openings) && sp.openings.length) {
        const alongX = sp.size[0] >= sp.size[2];
        const L = alongX ? sp.size[0] : sp.size[2];
        const H = sp.size[1];
        const D = alongX ? sp.size[2] : sp.size[0];
        const ops = [...sp.openings].sort((a, b) => a.x - b.x);
        const addPart = (c, len, y0, h) => {
          if (len <= 0.02 || h <= 0.02 || y0 > 1.7) return;
          const cx = alongX ? sp.pos[0] + c : sp.pos[0];
          const cz = alongX ? sp.pos[2] : sp.pos[2] - c;
          const sx = alongX ? len : D;
          const sz = alongX ? D : len;
          solids.push({ id: sp.id, wall: true, minX: cx - sx * 0.5, maxX: cx + sx * 0.5, minZ: cz - sz * 0.5, maxZ: cz + sz * 0.5 });
        };
        let left = -L * 0.5;
        for (const o of ops) {
          addPart((left + (o.x - o.w * 0.5)) * 0.5, o.x - o.w * 0.5 - left, 0, H);
          if (o.y > 0.25) addPart(o.x, o.w, 0, o.y);
          else {
            const ox = alongX ? sp.pos[0] + o.x : sp.pos[0];
            const oz = alongX ? sp.pos[2] : sp.pos[2] - o.x;
            openings.push({ x: ox, z: oz, w: o.w ?? 1.2, alongX });
          }
          left = o.x + o.w * 0.5;
        }
        addPart((left + L * 0.5) * 0.5, L * 0.5 - left, 0, H);
      } else if (sp.pos[1] - sp.size[1] * 0.5 < 1.8) {
        solids.push({
          id: sp.id,
          wall: true,
          minX: sp.pos[0] - sp.size[0] * 0.5,
          maxX: sp.pos[0] + sp.size[0] * 0.5,
          minZ: sp.pos[2] - sp.size[2] * 0.5,
          maxZ: sp.pos[2] + sp.size[2] * 0.5,
        });
      }
    } else if ((sp.type === "booking_desk" || sp.type === "holding_bench" || sp.type === "trash_bin" || sp.type === "chair") && sp.id) {
      const w = sp.width ?? (sp.type === "trash_bin" ? 0.4 : 0.46);
      const d = sp.depth ?? (sp.type === "trash_bin" ? 0.4 : 0.44);
      solids.push({
        id: sp.id,
        minX: sp.pos[0] - w * 0.5,
        maxX: sp.pos[0] + w * 0.5,
        minZ: sp.pos[2] - d * 0.5,
        maxZ: sp.pos[2] + d * 0.5,
      });
    } else if (sp.type === "dressing" && Array.isArray(sp.colliders) && sp.colliders.length) {
      // a hero-set dressing's solid parts (a shelf unit: prefabs-dressing.js `colliders: [{ p, s }]`, world metres) —
      // the crowd keeps out of them like the actors do (H3-E903 s04: civilians walked through the dock shelf)
      sp.colliders.forEach((c, k) => {
        if (!Array.isArray(c?.p) || !Array.isArray(c?.s) || (c.p[1] ?? 0) - (c.s[1] ?? 0) / 2 > 1.7) return;
        solids.push({ id: `${sp.id}:c${k}`, minX: c.p[0] - c.s[0] / 2, maxX: c.p[0] + c.s[0] / 2, minZ: c.p[2] - c.s[2] / 2, maxZ: c.p[2] + c.s[2] / 2 });
      });
    } else if (sp.type === "kit_item" && sp.collider === "solid" && Array.isArray(sp.pos)) {
      const sx = Array.isArray(sp.size) ? sp.size[0] : 0.7;
      const sz = Array.isArray(sp.size) ? sp.size[2] : 0.7;
      solids.push({
        id: sp.id || sp.item || "kit_item",
        minX: sp.pos[0] - sx * 0.5,
        maxX: sp.pos[0] + sx * 0.5,
        minZ: sp.pos[2] - sz * 0.5,
        maxZ: sp.pos[2] + sz * 0.5,
      });
    } else if (sp.type === "gym_double_doors") {
      const id = sp.id || "gym_doors";
      const [gx, , gz] = sp.pos;
      const rot = sp.rotY ?? 0;
      const hw = (sp.width ?? 2.4) * 0.5;
      const hd = 0.22;
      openings.push({ x: gx, z: gz, w: hw * 2, alongX: Math.abs(Math.sin(rot)) < 0.5 });
      doors.set(id, {
        id,
        type: "gym_double_doors",
        cx: gx,
        cz: gz,
        rotY: rot,
        nx: Math.sin(rot),
        nz: Math.cos(rot),
        halfW: hw,
        halfD: hd,
        openAt: sp.state === "open" ? 0 : (sp.openAt ?? sp.openAnim?.openStart ?? null),
        breakThreshold: sp.crowdBreak?.threshold ?? null,
        breakHold: sp.crowdBreak?.hold ?? 3.0,
        brokenAt: sp.state === "broken" ? 0 : (sp.breakAt ?? null),
      });
    } else if (sp.type === "hinged_door" || (sp.type === "cell_door" && sp.hinged)) {
      const id = sp.id || sp.type;
      const w = sp.width ?? 1.1;
      const oriented = Boolean(sp.pos || sp.rotY != null || sp.wall);
      const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
      const rot = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? (sp.dir === -1 ? Math.PI : 0)) : 0;
      const alignX = sp.alignX ?? (sp.type === "cell_door" ? -1 : sp.hinge === "right" ? -1 : 1);
      let cx, cz;
      if (oriented && sp.pos) {
        cx = sp.pos[0];
        cz = sp.pos[2];
      } else {
        const px = sp.pivot ? sp.pivot[0] : sp.pos[0] + 0.52;
        const pz = sp.pivot ? sp.pivot[2] : sp.pos[2];
        cx = px + alignX * w * 0.5 * Math.cos(rot);
        cz = pz - alignX * w * 0.5 * Math.sin(rot);
      }
      const openAt = sp.state === "open" ? 0 : (sp.openAnim?.openStart ?? sp.swing?.openAt ?? sp.openAt ?? null);
      openings.push({ x: cx, z: cz, w, alongX: Math.abs(Math.sin(rot)) < 0.5 });
      doors.set(id, {
        id,
        type: sp.type,
        cx,
        cz,
        rotY: rot,
        nx: Math.sin(rot),
        nz: Math.cos(rot),
        halfW: w * 0.52,
        halfD: 0.14,
        openAt,
        breakThreshold: sp.crowdBreak?.threshold ?? null,
        breakHold: sp.crowdBreak?.hold ?? 3.0,
        brokenAt: sp.state === "broken" ? 0 : (sp.breakAt ?? null),
      });
    }
  }

  return { solids, doors, openings };
}

function pointInPoly(pts, x, z) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function insideAnySolid(solids, x, z, pad = AGENT_RADIUS, reach = 0) {
  for (const s of solids) {
    const p = pad + (s.wall ? reach : 0);
    if (x >= s.minX - p && x <= s.maxX + p && z >= s.minZ - p && z <= s.maxZ + p) return true;
  }
  return false;
}

function clearSpawnPoint(solids, x, z, reach) {
  return !solids.some(s => s.wall ? touchesWall(s,x,z,AGENT_RADIUS,reach) :
    x > s.minX-AGENT_RADIUS && x < s.maxX+AGENT_RADIUS && z > s.minZ-AGENT_RADIUS && z < s.maxZ+AGENT_RADIUS);
}

/** Generate deterministic non-overlapping spawn points from a crowd spawn specification. */
function generateMembers(crowd, idxOffset, solids, rnd) {
  const isLiving = crowd.kind === "living" || crowd.living === true || crowd.zombie === false;
  const defaultShirts = isLiving
    ? ["#4b5c6e", "#7d4640", "#5a684e", "#6d6558", "#3a4659", "#8c7258", "#585366"]
    : ZOMBIE_SHIRTS;
  const defaultTrousers = isLiving
    ? ["#272d38", "#2d323a", "#38332e", "#20242b", "#3d4859"]
    : ["#2d3548", "#2f3238", "#3a3530", "#262b30"];
  const defaultSkins = isLiving
    ? ["#dcdad5", "#d8c4b0", "#e2d4c8", "#c8a98e"]
    : ["#8a9c7c", "#7d9070", "#94a486", "#75876b"];
  const pal = crowd.palette || {};
  const shirts = pal.shirts || defaultShirts;
  const trousers = pal.trousers || defaultTrousers;
  const skins = pal.skins || defaultSkins;

  const spacing = crowd.spacing ?? crowd.spawn?.spacing ?? 0.56;
  const pace = crowd.pace || (isLiving ? (crowd.panic ? "panic" : "walk") : "z_chase");
  const count = Array.isArray(crowd.members) ? crowd.members.length : Math.max(1, Number(crowd.count) || 12);
  const out = [];

  const makeMember = (i, x, z, yaw, ov = {}) => {
    const height = ov.height ?? (0.94 + rnd() * 0.12);
    const mPace = ov.pace || pace;
    const baseSpeed = ov.speed ?? crowd.speed ?? speedForPace(mPace, height, isLiving);
    const seed = rnd();
    const sidePref = rnd() < 0.5 ? 1 : -1;
    // each body its own pace (the same draw as before, a wider spread): the living 0.88–1.10, the dead 0.80–1.12
    const spreadU = rnd();
    return dressMember({
      idx: idxOffset + i,
      localIdx: i,
      crowdId: crowd.id,
      living: isLiving,
      seed,
      sidePref,
      height,
      speed: baseSpeed * (isLiving ? 0.88 + spreadU * 0.22 : 0.8 + spreadU * 0.32),
      // how quick this body reacts (0 = at once, 1 = slow) and how hard it runs in a panic (jog 200 % .. near sprint 252 %)
      react: seedHash(seed, 1),
      manner: isLiving ? null : zombieManner(seedHash(seed, 4)),
      explicitSpeed: ov.speed != null || crowd.speed != null,
      panicK: 0.8 + 0.2 * seedHash(seed, 2),
      strideK: 0.94 + 0.12 * seedHash(seed, 3),
      pace: mPace,
      shirt: ov.shirt || shirts[Math.floor(rnd() * shirts.length)],
      trousers: ov.trousers || trousers[Math.floor(rnd() * trousers.length)],
      skin: ov.skin || skins[Math.floor(rnd() * skins.length)],
      x0: x,
      z0: z,
      yaw0: yaw ?? (rnd() * Math.PI * 2 - Math.PI),
      fearless: !!(ov.fearless ?? crowd.fearless),
      fireproof: !!(ov.fireproof ?? crowd.fireproof),
      fleeFire: crowd.fleeFire !== false,
      fleeZombies: isLiving ? crowd.fleeZombies !== false : false,
      panicRadius: crowd.panicRadius ?? 8.0,
      fleeRadius: crowd.fleeRadius ?? 4.8,
      panicAt: ov.panicAt ?? crowd.panicAt ?? (crowd.panic ? 0 : null),
      burnable: crowd.burnable !== false,
      pushPower: crowd.pushPower ?? (isLiving ? 0.65 : 1.0),
      t0: ov.t0 ?? crowd.t0 ?? 0,
      promoteAt: null,
      promoteActor: null,
      promoteGuideDur: 0.65,
    }, crowd, ov);
  };

  if (Array.isArray(crowd.members)) {
    crowd.members.forEach((m, i) => {
      out.push(makeMember(i, m.pos[0], m.pos[1], m.yaw, m));
    });
    return out;
  }

  const sp = crowd.spawn || { box: [-3, -3, 3, 3] };
  let samplePt;
  if (Array.isArray(sp.box)) {
    const x0 = Math.min(sp.box[0], sp.box[2]), x1 = Math.max(sp.box[0], sp.box[2]);
    const z0 = Math.min(sp.box[1], sp.box[3]), z1 = Math.max(sp.box[1], sp.box[3]);
    samplePt = () => [x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)];
  } else if (Array.isArray(sp.poly) && sp.poly.length >= 3) {
    const xs = sp.poly.map((p) => p[0]), zs = sp.poly.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    samplePt = () => {
      for (let k = 0; k < 24; k++) {
        const px = x0 + rnd() * (x1 - x0), pz = z0 + rnd() * (z1 - z0);
        if (pointInPoly(sp.poly, px, pz)) return [px, pz];
      }
      return [(x0 + x1) * 0.5, (z0 + z1) * 0.5];
    };
  } else if (Array.isArray(sp.line) && sp.line.length >= 2) {
    const [a, b] = sp.line;
    const hw = (sp.width ?? 2.0) * 0.5;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const nx = -dz / L, nz = dx / L;
    samplePt = () => {
      const u = rnd(), v = (rnd() * 2 - 1) * hw;
      return [a[0] + dx * u + nx * v, a[1] + dz * u + nz * v];
    };
  } else {
    const at = sp.at || [0, 0], R = sp.r ?? 3.0;
    samplePt = () => {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * R;
      return [at[0] + Math.cos(a) * rr, at[1] + Math.sin(a) * rr];
    };
  }

  for (let i = 0; i < count; i++) {
    let best = null, bestMinD = -1;
    // Preserve the original sampling sequence unless all 36 points failed.
    // A tight spawn retries with exact jamb clearance, never an unchecked draw.
    const reach = isLiving ? WALL_REACH_LIVING : WALL_REACH_DEAD;
    for (let k = 0; k < 256; k++) {
      if (k >= 36 && best) break;
      const [px, pz] = samplePt();
      if (k < 36 ? insideAnySolid(solids, px, pz, AGENT_RADIUS + 0.04, reach) :
          !clearSpawnPoint(solids, px, pz, reach)) continue;
      let md = Infinity;
      for (const p of out) {
        const d = Math.hypot(px - p.x0, pz - p.z0);
        if (d < md) md = d;
      }
      if (md < 1e-5) continue;
      if (md >= spacing) {
        best = [px, pz];
        break;
      }
      if (md > bestMinD) {
        bestMinD = md;
        best = [px, pz];
      }
    }
    if (!best) throw new Error("No clear spawn point for crowd " + crowd.id + " member " + i + ". Enlarge or move the spawn area.");
    const [fx, fz] = best;
    out.push(makeMember(i, fx, fz, crowd.yaw, {}));
  }
  return out;
}

function resolvePointRef(tgt, t, actorPosFn, doors) {
  if (!tgt) return null;
  if (Array.isArray(tgt)) return tgt;
  if (tgt.to) return resolvePointRef(tgt.to, t, actorPosFn, doors);
  if (tgt.at) return resolvePointRef(tgt.at, t, actorPosFn, doors);
  if (tgt.actor && actorPosFn) {
    const p = actorPosFn(tgt.actor, t);
    return p ? [p.x, p.z] : null;
  }
  if (tgt.door && doors.has(tgt.door)) {
    const d = doors.get(tgt.door);
    return [d.cx, d.cz];
  }
  return null;
}

function resolveTarget(crowd, t, actorPosFn, doors) {
  let tgt = crowd.target;
  let pace = crowd.pace || (crowd.kind === "living" || crowd.living ? "walk" : "z_chase");
  if (Array.isArray(crowd.targets) && crowd.targets.length) {
    let active = crowd.targets[0];
    for (const seg of crowd.targets) {
      if (t >= (seg.t ?? 0)) active = seg;
    }
    if (active) {
      tgt = active.to ?? active.target ?? (active.door ? { door: active.door } : tgt);
      if (active.pace) pace = active.pace;
    }
  }
  if (!tgt || tgt === "living" || tgt.crowd) return { pt: null, pace, dynamic: tgt };
  return { pt: resolvePointRef(tgt, t, actorPosFn, doors), pace, dynamic: null };
}

/** Check if segment (ax,az)->(bx,bz) crosses an axis-aligned solid AABB. */
function segmentHitsSolid(ax, az, bx, bz, solids, pad = AGENT_RADIUS) {
  const dx = bx - ax, dz = bz - az;
  for (const s of solids) {
    const minX = s.minX - pad, maxX = s.maxX + pad, minZ = s.minZ - pad, maxZ = s.maxZ + pad;
    let t0 = 0, t1 = 1;
    for (const [p0, dp, lo, hi] of [[ax, dx, minX, maxX], [az, dz, minZ, maxZ]]) {
      if (Math.abs(dp) < 1e-8) {
        if (p0 < lo || p0 > hi) { t0 = 2; break; }
      } else {
        let u0 = (lo - p0) / dp, u1 = (hi - p0) / dp;
        if (u0 > u1) { const tmp = u0; u0 = u1; u1 = tmp; }
        t0 = Math.max(t0, u0);
        t1 = Math.min(t1, u1);
        if (t0 > t1) break;
      }
    }
    if (t0 <= t1 && t1 > 0.02 && t0 < 0.98) return true;
  }
  return false;
}

/** Funnel steering around walls toward the nearest doorway/opening on the path to `pt`. */
function steerThroughOpening(sx, sz, pt, solids, openings) {
  if (!openings.length || !segmentHitsSolid(sx, sz, pt[0], pt[1], solids, AGENT_RADIUS * 0.9)) return pt;
  const distToPt = Math.hypot(pt[0] - sx, pt[1] - sz);
  let best = null, bestScore = Infinity;
  for (const op of openings) {
    const dSelf = Math.hypot(op.x - sx, op.z - sz);
    const dGoal = Math.hypot(pt[0] - op.x, pt[1] - op.z);
    if (dSelf > 8.5 && dGoal > distToPt) continue;
    const score = dSelf + dGoal;
    if (score < bestScore && !segmentHitsSolid(sx, sz, op.x, op.z, solids, AGENT_RADIUS * 0.5)) {
      bestScore = score;
      best = op;
    }
  }
  if (!best) return pt;
  const lat = best.alongX ? Math.abs(sx - best.x) : Math.abs(sz - best.z);
  const perp = best.alongX ? sz - best.z : sx - best.x;
  if (lat > best.w * 0.36 && Math.abs(perp) > 0.35) {
    const side = perp >= 0 ? 1 : -1;
    return best.alongX ? [best.x, best.z + side * 0.65] : [best.x + side * 0.65, best.z];
  }
  return [best.x, best.z];
}

function pushOutOfBox(st, minX, maxX, minZ, maxZ, r) {
  const cx = clamp(st.x, minX, maxX);
  const cz = clamp(st.z, minZ, maxZ);
  const ox = st.x - cx, oz = st.z - cz;
  const d2 = ox * ox + oz * oz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    const pen = r - d;
    st.x += (ox / d) * pen;
    st.z += (oz / d) * pen;
  } else {
    const dl = st.x - minX, dr = maxX - st.x, df = st.z - minZ, db = maxZ - st.z;
    const m = Math.min(dl, dr, df, db);
    if (m === dl) st.x = minX - r;
    else if (m === dr) st.x = maxX + r;
    else if (m === df) st.z = minZ - r;
    else st.z = maxZ + r;
  }
  return true;
}

/** Check if agent collides with a closed door; if yes, push out and return pushing impact. */
function collideWithDoor(st, door, r) {
  const dx = st.x - door.cx, dz = st.z - door.cz;
  const cos = Math.cos(-door.rotY), sin = Math.sin(-door.rotY);
  const lx = dx * cos + dz * sin;
  const lz = -dx * sin + dz * cos;
  const cx = clamp(lx, -door.halfW, door.halfW);
  const cz = clamp(lz, -door.halfD, door.halfD);
  const ox = lx - cx, oz = lz - cz;
  const d2 = ox * ox + oz * oz;
  if (d2 >= r * r) return false;
  let plx = 0, plz = 0;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    plx = (ox / d) * (r - d);
    plz = (oz / d) * (r - d);
  } else {
    plz = lz >= 0 ? r + door.halfD - lz : -(r + door.halfD + lz);
  }
  const cw = Math.cos(door.rotY), sw = Math.sin(door.rotY);
  st.x += plx * cw + plz * sw;
  st.z += -plx * sw + plz * cw;
  return Math.abs(lx) <= door.halfW + 0.15;
}

/** Build a deterministic mound heightfield & wall frame for a crowd with `cr.mound`. */
function createMoundField(cr, world, crowdMembers, frames) {
  const mc = cr.mound;
  if (!mc || typeof mc !== "object") return null;

  let avgX = 0, avgZ = 0;
  for (const m of crowdMembers) { avgX += m.x0; avgZ += m.z0; }
  if (crowdMembers.length) { avgX /= crowdMembers.length; avgZ /= crowdMembers.length; }

  const pref = mc.wall ? (world?.prefabs || []).find((p) => p?.id === mc.wall) : null;
  let ax = 0, az = 0, nx = 0, nz = 1, width = 4.0, wallThick = 0.3, wallTop = null;

  if (pref && Array.isArray(pref.pos) && Array.isArray(pref.size)) {
    const [px, py, pz] = pref.pos;
    const [sx, sy, sz] = pref.size;
    wallTop = py + sy * 0.5;
    if (Array.isArray(mc.normal)) {
      const nl = Math.hypot(mc.normal[0], mc.normal[1]) || 1;
      nx = mc.normal[0] / nl;
      nz = mc.normal[1] / nl;
    } else if (Math.abs(avgX - px) / Math.max(0.2, sx) >= Math.abs(avgZ - pz) / Math.max(0.2, sz)) {
      nx = avgX >= px ? 1 : -1;
      nz = 0;
    } else {
      nx = 0;
      nz = avgZ >= pz ? 1 : -1;
    }
    const alongX = Math.abs(nx) > Math.abs(nz);
    wallThick = alongX ? sx : sz;
    width = mc.width ?? (alongX ? sz : sx);
    if (Array.isArray(mc.at)) {
      ax = mc.at[0];
      az = mc.at.length >= 3 ? mc.at[2] : mc.at[1];
    } else {
      ax = px + nx * (wallThick * 0.5);
      az = pz + nz * (wallThick * 0.5);
    }
  } else {
    ax = mc.at?.[0] ?? 0;
    az = mc.at?.length >= 3 ? mc.at[2] : (mc.at?.[1] ?? 0);
    const nl = Math.hypot(mc.normal?.[0] ?? 0, mc.normal?.[1] ?? 1) || 1;
    nx = (mc.normal?.[0] ?? 0) / nl;
    nz = (mc.normal?.[1] ?? 1) / nl;
    width = mc.width ?? 4.0;
    if (pref?.size) wallThick = Math.min(pref.size[0] ?? 0.3, pref.size[2] ?? 0.3);
  }

  const tx = -nz, tz = nx;
  const baseY = mc.baseY ?? MOUND_DEFAULTS.baseY;
  const maxHeight = mc.maxHeight ?? (wallTop != null ? clamp(wallTop - baseY, 1.0, 4.0) : MOUND_DEFAULTS.maxHeight);
  const slopeAngle = mc.slopeAngle ?? MOUND_DEFAULTS.slopeAngle;
  const tanSlope = Math.tan((slopeAngle * Math.PI) / 180);
  const depth = mc.depth ?? Math.max(1.2, maxHeight / Math.max(0.25, tanSlope));
  const buildRate = mc.buildRate ?? MOUND_DEFAULTS.buildRate;
  const climbSpeed = mc.climbSpeed ?? MOUND_DEFAULTS.climbSpeed;
  const t0 = mc.t0 ?? 0;

  const nu = Math.max(3, Math.ceil(width / 0.55));
  const nd = Math.max(3, Math.ceil(depth / 0.50));
  const du = width / nu;
  const dd = depth / nd;

  return {
    crowdId: cr.id,
    wallId: mc.wall || null,
    ax, az, nx, nz, tx, tz,
    width, halfW: width * 0.5, wallThick,
    baseY, maxHeight, tanSlope, depth,
    buildRate, climbSpeed, t0,
    spillOver: mc.spillOver ?? MOUND_DEFAULTS.spillOver,
    collapseOnBlast: mc.collapseOnBlast ?? MOUND_DEFAULTS.collapseOnBlast,
    collapseOnFire: mc.collapseOnFire ?? MOUND_DEFAULTS.collapseOnFire,
    nu, nd, du, dd,
    H: new Float32Array(nu * nd),
    sup: new Float32Array(nu * nd),
    basePerCol: new Uint16Array(nu),
    peakArr: new Float32Array(frames),
    baseCountArr: new Uint16Array(frames),
    climbCountArr: new Uint16Array(frames),
    topCountArr: new Uint16Array(frames),
  };
}

function moundLocal(mf, x, z) {
  const dx = x - mf.ax, dz = z - mf.az;
  return { u: dx * mf.tx + dz * mf.tz, d: dx * mf.nx + dz * mf.nz };
}

function moundSampleH(mf, u, d) {
  if (d < -0.15 || d >= mf.depth || Math.abs(u) > mf.halfW + mf.du * 0.5) return 0;
  const fu = clamp((u + mf.halfW) / mf.du - 0.5, 0, mf.nu - 1);
  const fd = clamp(d / mf.dd, 0, mf.nd - 1);
  const u0 = Math.floor(fu), u1 = Math.min(mf.nu - 1, u0 + 1);
  const d0 = Math.floor(fd), d1 = Math.min(mf.nd - 1, d0 + 1);
  const ku = fu - u0, kd = fd - d0;
  const h00 = mf.H[u0 * mf.nd + d0], h10 = mf.H[u1 * mf.nd + d0];
  const h01 = mf.H[u0 * mf.nd + d1], h11 = mf.H[u1 * mf.nd + d1];
  const h0 = h00 + (h10 - h00) * ku;
  const h1 = h01 + (h11 - h01) * ku;
  const edgeFade = Math.abs(u) > mf.halfW ? clamp(1 - (Math.abs(u) - mf.halfW) / (mf.du * 0.5), 0, 1) : 1;
  return (h0 + (h1 - h0) * kd) * edgeFade;
}

function moundSampleSlope(mf, u, d) {
  const hIn = moundSampleH(mf, u, Math.max(0, d - 0.25));
  const hOut = moundSampleH(mf, u, d + 0.25);
  const span = d >= 0.25 ? 0.5 : Math.max(0.25, d + 0.25);
  return Math.atan(Math.max(0, (hIn - hOut) / span));
}

function stepMoundField(mf, mi, dt, t, members, st) {
  mf.sup.fill(0);
  mf.basePerCol.fill(0);
  let baseCount = 0, climbCount = 0, topCount = 0;

  // Group active mound members by cell (iu, id) to compute physical layer support (no hollow floating shell)
  const cellCount = mf.nu * mf.nd;
  const cellBuckets = Array.from({ length: cellCount }, () => []);

  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (m.moundIdx !== mi) continue;
    const s = st[i];
    if (s.state === CS_DEAD || s.state === CS_FALL || s.state === CS_BURN || s.state === CS_FLEE) continue;
    if (s.moundRole !== "base" && s.moundRole !== "climb" && s.moundRole !== "top") continue;
    const { u, d } = moundLocal(mf, s.x, s.z);
    const iu = clamp(Math.floor((u + mf.halfW) / mf.du), 0, mf.nu - 1);
    const id = clamp(Math.floor(Math.max(0, d) / mf.dd), 0, mf.nd - 1);
    cellBuckets[iu * mf.nd + id].push(i);
    if (s.moundRole === "base") {
      baseCount++;
      mf.basePerCol[iu]++;
      mf.sup[iu * mf.nd + id] += 1.0;
      mf.sup[iu * mf.nd] += 0.45;
    } else {
      if (s.moundRole === "top") topCount++;
      else climbCount++;
      mf.sup[iu * mf.nd + id] += 0.9;
      const pushCol = iu * mf.nd;
      mf.sup[pushCol] += 0.45;
      if (id > 0) mf.sup[pushCol + id - 1] += 0.35;
    }
  }

  // Assign stable vertical slot (tierY) per member based on physical stack underneath it in its cell
  const LAYER_H = 0.44;
  for (let c = 0; c < cellCount; c++) {
    const list = cellBuckets[c];
    if (!list.length) continue;
    list.sort((a, b) => (st[a].y - st[b].y) || (a - b));
    for (let rank = 0; rank < list.length; rank++) {
      st[list[rank]].tierY = rank * LAYER_H;
    }
  }

  if (t >= mf.t0) {
    for (let iu = 0; iu < mf.nu; iu++) {
      for (let id = 0; id < mf.nd; id++) {
        const idx = iu * mf.nd + id;
        let localSup = mf.sup[idx];
        if (iu > 0) localSup += mf.sup[(iu - 1) * mf.nd + id] * 0.35;
        if (iu + 1 < mf.nu) localSup += mf.sup[(iu + 1) * mf.nd + id] * 0.35;
        if (id > 0) localSup += mf.sup[iu * mf.nd + id - 1] * 0.30;
        if (id + 1 < mf.nd) localSup += mf.sup[iu * mf.nd + id + 1] * 0.45;

        const cap = Math.min(mf.maxHeight, Math.max(0, (cellBuckets[idx].length - 0.5) * LAYER_H + 0.35, Math.sqrt(Math.max(0, localSup)) * 0.55));
        if (localSup >= 0.7 && mf.H[idx] < cap) {
          const rateScale = clamp(localSup / 3.0, 0.35, 1.35);
          mf.H[idx] = Math.min(cap, mf.H[idx] + mf.buildRate * rateScale * dt);
        } else if (mf.H[idx] > cap) {
          mf.H[idx] = Math.max(cap, mf.H[idx] - 0.9 * dt);
        }
      }
    }

    // Angle-of-repose relaxation (outward along d, then lateral along u)
    const maxStepD = mf.dd * mf.tanSlope;
    const maxStepU = mf.du * mf.tanSlope * 1.15;
    for (let iu = 0; iu < mf.nu; iu++) {
      for (let id = 1; id < mf.nd; id++) {
        const prev = mf.H[iu * mf.nd + id - 1];
        const cur = mf.H[iu * mf.nd + id];
        if (cur < prev - maxStepD) mf.H[iu * mf.nd + id] = prev - maxStepD;
      }
    }
    for (let id = 0; id < mf.nd; id++) {
      for (let iu = 1; iu < mf.nu; iu++) {
        const a = mf.H[(iu - 1) * mf.nd + id], b = mf.H[iu * mf.nd + id];
        if (b < a - maxStepU) mf.H[iu * mf.nd + id] = a - maxStepU;
      }
      for (let iu = mf.nu - 2; iu >= 0; iu--) {
        const a = mf.H[(iu + 1) * mf.nd + id], b = mf.H[iu * mf.nd + id];
        if (b < a - maxStepU) mf.H[iu * mf.nd + id] = a - maxStepU;
      }
    }
  }

  let peak = 0;
  for (let k = 0; k < mf.H.length; k++) {
    mf.H[k] = clamp(mf.H[k], 0, mf.maxHeight);
    if (mf.H[k] > peak) peak = mf.H[k];
  }
  return { peak, baseCount, climbCount, topCount };
}

/**
 * Compile and bake all `scene.crowds[]` deterministically.
 */
export function compileCrowds({ sceneSpec, world, actorPosFn = null, rootOf = null, cast = null }) {
  const specs = sceneSpec?.crowds;
  if (!Array.isArray(specs) || !specs.length) return null;

  const duration = Number(sceneSpec.duration) || 30;
  const frames = Math.max(2, Math.ceil(duration * CROWD_SIM_HZ) + 1);
  const dt = 1 / CROWD_SIM_HZ;
  const { solids, doors, openings } = extractObstacles(world || {});

  // Apply crowd-level door break config if declared on a crowd
  for (const cr of specs) {
    if (cr.doorBreak && typeof cr.doorBreak === "object") {
      for (const [id, cfg] of Object.entries(cr.doorBreak)) {
        const d = doors.get(id);
        if (d) {
          if (cfg.threshold != null) d.breakThreshold = cfg.threshold;
          if (cfg.hold != null) d.breakHold = cfg.hold;
          if (cfg.breakAt != null) d.brokenAt = cfg.breakAt;
        }
      }
    }
  }

  // Generate all members across all crowds
  const members = [];
  const mounds = [];
  const flowByGroup = new Map();
  const crowdMoundIdx = new Map();
  const handoffMembers = [];
  const castActors = cast?.actors
    ? (Array.isArray(cast.actors) ? Object.fromEntries(cast.actors.map((a) => [a.id, a])) : cast.actors)
    : {};
  const zombieActorIds = new Set(
    Object.entries(castActors).filter(([, c]) => c?.zombie).map(([id]) => id)
  );
  if (Array.isArray(sceneSpec.zombieActorIds)) {
    for (const id of sceneSpec.zombieActorIds) zombieActorIds.add(id);
  }

  specs.forEach((cr, ci) => {
    const rnd = makeRng((cr.seed ?? 101) + ci * 997);
    const list = generateMembers(cr, members.length, solids, rnd);
    let mIdx = -1;
    if (cr.mound) {
      const mf = createMoundField(cr, world, list, frames);
      if (mf) {
        mIdx = mounds.length;
        mounds.push(mf);
        crowdMoundIdx.set(cr.id, mIdx);
      }
    }
    for (const m of list) {
      m.crowdSpec = cr;
      m.moundIdx = mIdx;
      // Assign nearest weighted exit if cr.exits is defined
      if (Array.isArray(cr.exits) && cr.exits.length) {
        let bestExit = null, bestScore = Infinity;
        for (const ex of cr.exits) {
          const ep = resolvePointRef(ex, 0, actorPosFn, doors);
          if (!ep) continue;
          const w = Math.max(0.1, Number(ex.weight ?? 1));
          const sc = Math.hypot(ep[0] - m.x0, ep[1] - m.z0) / w + m.seed * 0.9;
          if (sc < bestScore) { bestScore = sc; bestExit = ex; }
        }
        m.exitTarget = bestExit;
      }
    }
    // Bind opt-in handoffs (victim separated from crowd into full actor for bite/turn)
    if (Array.isArray(cr.handoffs) && cr.handoffs.length) {
      const usedLocal = new Set();
      for (const h of cr.handoffs) {
        if (!h || !h.actor || h.at == null) continue;
        let pick = null;
        if (h.member != null && Number.isInteger(h.member) && list[h.member] && !usedLocal.has(h.member)) {
          pick = list[h.member];
        } else {
          const refPt = Array.isArray(h.near) ? h.near : (actorPosFn ? (() => { const p = actorPosFn(h.actor, h.at); return p ? [p.x, p.z] : null; })() : null);
          let bestD = Infinity;
          for (const cand of list) {
            if (usedLocal.has(cand.localIdx)) continue;
            const d = refPt ? Math.hypot(cand.x0 - refPt[0], cand.z0 - refPt[1]) : cand.localIdx;
            if (d < bestD) { bestD = d; pick = cand; }
          }
        }
        if (pick) {
          usedLocal.add(pick.localIdx);
          pick.promoteAt = Number(h.at);
          pick.promoteActor = h.actor;
          pick.promoteGuideDur = Number(h.guideDur ?? 0.65);
          const ca = castActors[h.actor];
          if (ca) {
            const sh = ca.shirt || ca.hoodie || ca.coat || ca.jacket || ca.overalls || ca.suit || ca.dress;
            if (sh) pick.shirt = sh;
            if (ca.trousers) pick.trousers = ca.trousers;
            // The authored actor already exists in the director. Use its exact mesh before promotion too.
            pick.actorLook = { ...ca };
            pick.height = ca.height ?? 1;
          }
          handoffMembers.push(pick);
        }
      }
    }
    separateLooks(list);
    if (cr.kind === "living" && cr.behavior?.length) flowByGroup.set(cr.id, prepareFlow(list, cr.behavior, doors, actorPosFn));
    members.push(...list);
  });
  const N = members.length;
  if (!N) return null;
  const vehs = (sceneSpec.vehicles || []).filter((v) => v && v.crowdHit !== false);
  const vehicleHits = [];

  // FX awareness: fireAreas + explosions + collapses + scripted crowdKills
  const XF = expandFx(sceneSpec.fx || [], rootOf || (() => null), sceneSpec.vehicles || []);
  const areas = fireAreas(XF.fx);
  const explosions = XF.fx.filter((e) => e && e.kind === "explosion" && Array.isArray(e.at));
  const collapses = [];
  for (const e of XF.fx) {
    if (e && COLLAPSE_KINDS.includes(e.kind) && e.crush !== false) collapses.push(planCollapse(e));
  }
  const crowdKills = [
    ...(sceneSpec.crowdKills || []),
    ...specs.flatMap((c) => (c.kills || []).map((k) => ({ ...k, crowdId: c.id }))),
  ];

  // Typed sample storage: frames × N
  const xArr = new Float32Array(frames * N);
  const yArr = new Float32Array(frames * N);
  const zArr = new Float32Array(frames * N);
  const yawArr = new Float32Array(frames * N);
  const pitchArr = new Float32Array(frames * N);
  const stateArr = new Uint8Array(frames * N);
  const phaseArr = new Float32Array(frames * N);
  const fallStartArr = new Float32Array(frames * N);
  fallStartArr.fill(-1);
  const stateT0Arr = new Float32Array(frames * N);
  const prevStateArr = new Uint8Array(frames * N);

  // Per-door pressure timeline (frames)
  const doorIds = [...doors.keys()];
  const doorPress = new Map(doorIds.map((id) => [id, new Float32Array(frames)]));
  const doorCounts = new Map(doorIds.map((id) => [id, new Uint16Array(frames)]));
  const doorHold = new Map(doorIds.map((id) => [id, 0]));

  // Live baking state per member
  const st = members.map((m) => ({
    x: m.x0,
    y: m.moundIdx >= 0 ? mounds[m.moundIdx].baseY : 0,
    z: m.z0,
    vy: 0,
    yaw: m.yaw0 ?? 0,
    slopePitch: 0,
    tierY: 0,
    phase: m.seed * 6.283,
    state: CS_IDLE,
    moundRole: "none",
    stalledTicks: 0,
    prevX: m.x0,
    prevZ: m.z0,
    desiredStep: 0,
    wpIdx: 0,
    // a crowd in panic from the start still reacts person by person (alarm: 0–0.6 s by `react`)
    panicked: false,
    panicPend: m.panicAt != null && m.panicAt <= 0 ? 0.6 * m.react : null,
    fleeUntil: -1,
    fleeDir: [0, 0],
    burnAt: null,
    killAt: null,
    fallAt: null,
    getupAt: null,
    fallKind: "crumple",
    fallYaw: m.yaw0 ?? 0,
    throwVel: null,
    throwT0: 0,
    // smooth / orderly / real pace (KIN, CROWD_STRIDE): velocity, when the dead noticed + react, a living panic
    // still to come (reaction delay), the gait kept (hysteresis), when the state began and the one before
    vx: 0,
    vz: 0,
    hx: 0,
    hz: 0,
    stirAt: null,
    stirCue: null,
    gaitFast: false,
    stateT0: 0,
    prevState: CS_IDLE,
    lastState: CS_IDLE,
    gaitMove: false,
  }));

  const grid = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;
  const namedActorIds = Object.keys(sceneSpec.actors || {});
  const shotEvents = (sceneSpec.shots || []).map((sh) => ({ t: sh.t ?? 0, actor: sh.actor || "you" }));
  const hasLivingCrowds = members.some((m) => m.living);

  // a living body hears / sees the alarm at t and panics `delay` s later (never earlier than an alarm already pending)
  const alarm = (i, at, delay) => {
    const s = st[i];
    if (s.panicked) return;
    const when = at + Math.max(0, delay);
    if (s.panicPend == null || when < s.panicPend) s.panicPend = when;
    if (when <= t0Tick) { s.panicked = true; s.panicPend = null; }
  };
  let t0Tick = 0;
  const wallSolids = solids.filter((b) => b.wall);
  const furnishings = solids.filter((b) => !b.wall);
  // steering snapshot (see step 2) + its grid
  const SCELL = 1.3;
  const sgrid = new Map();
  const impacts = [];
  const reactions = crowdReactions(members, st, sgrid, SCELL, cellKey,
    (a,b) => segmentHitsSolid(a.x,a.z,b.x,b.z,wallSolids,.035));
  const snapX = new Float32Array(N), snapZ = new Float32Array(N), snapY = new Float32Array(N);
  const snapVX = new Float32Array(N), snapVZ = new Float32Array(N), snapOn = new Uint8Array(N);
  const forNear = (i, fn) => {
    const cx = Math.floor(snapX[i] / SCELL), cz = Math.floor(snapZ[i] / SCELL);
    for (let ox = -2; ox <= 2; ox++) {
      for (let oz = -2; oz <= 2; oz++) {
        const list = sgrid.get(cellKey(cx + ox, cz + oz));
        if (list) for (const j of list) if (j !== i) fn(j);
      }
    }
  };
  /** a dead body within 3 m that is already after something stirs this one too */
  const nearStirred = (i, t) => {
    let hit = null;
    forNear(i, (j) => {
      if (hit || members[j].living) return;
      const sj = st[j];
      if (sj.stirAt != null && t >= sj.stirAt && Math.hypot(snapX[j] - snapX[i], snapZ[j] - snapZ[i]) <= 3) hit = [snapX[j], snapZ[j]];
    });
    return hit;
  };
  /** the velocity a member wants after steering round the others: queue behind the one in its way (match its pace, keep
   *  a gap), side-step early to the side with room, turn away from a coming collision (time to closest approach under
   *  K.look s), and keep a little personal space — before the solver ever has to shove anyone */
  const steerVel = (i, ux, uz, vd, K) => {
    if (vd <= 1e-3) return [0, 0];
    const s = st[i], m = members[i];
    let ax = 0, az = 0, cap = vd;
    const px0 = snapX[i], pz0 = snapZ[i];
    forNear(i, (j) => {
      if (!snapOn[j]) return;
      if (mounds.length && Math.abs(snapY[j] - snapY[i]) >= 0.72) return;
      const px = snapX[j] - px0, pz = snapZ[j] - pz0;
      const d = Math.hypot(px, pz);
      if (d > 2.6 || d < 1e-5) return;
      const ahead = px * ux + pz * uz, lat = px * uz - pz * ux;
      if (ahead > 0.05 && ahead < 1.7 && Math.abs(lat) < 0.58) {
        const fwd = Math.max(0, snapVX[j] * ux + snapVZ[j] * uz);
        const allow = fwd + Math.max(0, ahead - 0.52) * 1.6;
        if (allow < cap) cap = cap + (Math.max(0, allow) - cap) * K.queue;
        const sgn = Math.abs(lat) > 0.06 ? -Math.sign(lat) : m.sidePref;
        const w = (1 - ahead / 1.7) * (1 - Math.abs(lat) / 0.58) * K.side * vd;
        ax += uz * sgn * w;
        az += -ux * sgn * w;
      }
      const wx = s.vx - snapVX[j], wz = s.vz - snapVZ[j], w2 = wx * wx + wz * wz;
      if (w2 > 0.04) {
        const tau = (px * wx + pz * wz) / w2;
        if (tau > 0 && tau < K.look) {
          const qx = px - wx * tau, qz = pz - wz * tau, qd = Math.hypot(qx, qz);
          if (qd < 0.72) {
            const k = (1 - tau / K.look) * ((0.72 - qd) / 0.72) * vd * K.pred;
            const nx = qd > 1e-3 ? -qx / qd : uz * m.sidePref, nz = qd > 1e-3 ? -qz / qd : -ux * m.sidePref;
            ax += nx * k;
            az += nz * k;
          }
        }
      }
      if (d < 0.6) {
        const k = ((0.6 - d) / 0.6) * K.sep;
        ax -= (px / d) * k;
        az -= (pz / d) * k;
      }
    });
    let dvx = ux * cap + ax, dvz = uz * cap + az;
    const L = Math.hypot(dvx, dvz);
    if (L > vd) { dvx *= vd / L; dvz *= vd / L; }
    return [dvx, dvz];
  };
  /** move a member toward its wanted velocity no faster than a body can change it (K.acc / K.brake m/s²), facing turned
   *  toward where it goes at K.turn rad/s (toward (fx, fz) when it hardly moves) */
  const integrate = (s, dvx, dvz, K, fx, fz) => {
    let ex = dvx - s.vx, ez = dvz - s.vz;
    const el = Math.hypot(ex, ez);
    const lim = (Math.hypot(dvx, dvz) >= Math.hypot(s.vx, s.vz) ? K.acc : K.brake) * dt;
    if (el > lim) { ex *= lim / el; ez *= lim / el; }
    s.vx += ex;
    s.vz += ez;
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    // the facing follows a calmed heading (a jostle in a jam does not swing the body round)
    s.hx += (s.vx - s.hx) * 0.3;
    s.hz += (s.vz - s.hz) * 0.3;
    const sp = Math.hypot(s.hx, s.hz);
    const hx = sp > 0.2 ? s.hx : fx, hz = sp > 0.2 ? s.hz : fz;
    if (Math.hypot(hx, hz) > 1e-4) {
      // a body shuffling in a jam side-steps rather than spins: the slower it goes the slower it turns
      const mx = K.turn * dt * clamp((sp - 0.1) / 0.8, 0.25, 1);
      s.yaw = wrapAngle(s.yaw + clamp(wrapAngle(Math.atan2(hx, hz) - s.yaw), -mx, mx));
    }
  };
  const noticeOf = (cr) => cr.noticeR ?? 18;

  for (let f = 0; f < frames; f++) {
    const t = f * dt;
    t0Tick = t;
    // loud things this tick (shots, blasts): the dead within 25 m notice them at once (crowd-sim stir)
    const cuesNow = [];
    for (const sh of shotEvents) {
      if (t >= sh.t && t < sh.t + dt && actorPosFn) {
        const sp = actorPosFn(sh.actor, t);
        if (sp) cuesNow.push([sp.x, sp.z]);
      }
    }
    for (const ex of explosions) {
      const te = ex.t ?? 0;
      if (t >= te && t < te + dt) cuesNow.push([ex.at[0], ex.at.length >= 3 ? ex.at[2] : ex.at[1]]);
    }

    // 0) Evaluate scripted kills, explosions, collapses at this time
    for (const ex of explosions) {
      const te = ex.t ?? 0;
      if (t >= te && t < te + dt) {
        const ax = ex.at[0], az = ex.at.length >= 3 ? ex.at[2] : ex.at[1];
        const S = ex.size ?? 1, zc = ex.zones || {};
        // (the kind of blast — blast-types.js — scales the crowd's zones like the actors'; generic = as before)
        const BT = BLAST_TYPES[ex.type] || BLAST_TYPES.generic, burnOn = (zc.burn ?? BT.burn) !== false;
        const r1 = zc.r ?? BT.r * Math.sqrt(S);
        const r2 = zc.r2 ?? 4.6 * (BT.r2 / 5.5) * Math.sqrt(S);
        for (let i = 0; i < N; i++) {
          const s = st[i], m = members[i];
          if (s.killAt != null && t >= s.killAt) continue;
          const dx = s.x - ax, dz = s.z - az, d = Math.hypot(dx, dz);
          if (d < r1) {
            s.killAt = t;
            s.fallKind = "thrown";
            s.fallYaw = Math.atan2(dx, dz);
            const sp = clamp(4.2 - d * 0.7, 1.8, 4.5) * Math.pow(S, 0.25);
            s.throwVel = [(dx / (d || 1e-4)) * sp, (dz / (d || 1e-4)) * sp];
            s.throwT0 = t;
            if (!m.fireproof && burnOn) s.burnAt = t;
          } else if (d < r2 && s.fallAt == null) {
            s.fallAt = t;
            s.getupAt = t + 2.2 + m.seed * 1.1;
            s.fallKind = "back";
            s.fallYaw = Math.atan2(-dx, -dz);
          }
        }
        for (let mi = 0; mi < mounds.length; mi++) {
          const mf = mounds[mi];
          if (!mf.collapseOnBlast) continue;
          const loc = moundLocal(mf, ax, az);
          if (Math.abs(loc.u) <= mf.halfW + r2 + 1.5 && loc.d >= -1.5 && loc.d <= mf.depth + r2 + 1.5) {
            for (let iu = 0; iu < mf.nu; iu++) {
              const cu = -mf.halfW + (iu + 0.5) * mf.du;
              for (let id = 0; id < mf.nd; id++) {
                const cd = (id + 0.5) * mf.dd;
                const wx = mf.ax + mf.tx * cu + mf.nx * cd;
                const wz = mf.az + mf.tz * cu + mf.nz * cd;
                const dist = Math.hypot(wx - ax, wz - az);
                if (dist < r2 + 1.4) {
                  const k = 1 - clamp(dist / (r2 + 1.4), 0, 1);
                  mf.H[iu * mf.nd + id] = Math.max(0, mf.H[iu * mf.nd + id] * (1 - 0.85 * k) - 0.5 * k);
                }
              }
            }
            for (let i = 0; i < N; i++) {
              const m = members[i], s = st[i];
              if (m.moundIdx !== mi || (s.killAt != null && t >= s.killAt)) continue;
              if (s.y > mf.baseY + 0.3 && Math.hypot(s.x - ax, s.z - az) < r2 + 2.0) {
                s.moundRole = "none";
                if (s.fallAt == null) {
                  s.fallAt = t;
                  s.getupAt = t + 2.2 + m.seed * 1.1;
                  s.fallKind = "back";
                  s.fallYaw = Math.atan2(s.x - ax, s.z - az);
                }
              }
            }
          }
        }
      }
    }

    for (const plan of collapses) {
      for (const pc of plan.pieces) {
        if (!pc.heavy) continue;
        if (t >= pc.tI && t < pc.tI + dt) {
          const P = new THREE.Vector3(), Q = new THREE.Quaternion();
          pc.pose(pc.tI, P, Q);
          const hx = pc.size[0] * 0.52, hz = pc.size[2] * 0.52;
          for (let i = 0; i < N; i++) {
            const s = st[i];
            if (s.killAt != null) continue;
            if (Math.abs(s.x - P.x) <= hx && Math.abs(s.z - P.z) <= hz) {
              s.killAt = t;
              s.fallKind = "crumple";
            }
          }
        }
      }
    }

    for (const ck of crowdKills) {
      const kt = ck.t ?? 0;
      if (t >= kt && t < kt + dt) {
        const ref = resolvePointRef(ck.at, t, actorPosFn, doors);
        if (!ref) continue;
        const ax = ref[0], az = ref.length >= 3 ? ref[2] : ref[1], r = ck.r ?? 1.5;
        const fromPt = ck.from ? resolvePointRef(ck.from, t, actorPosFn, doors) : null;
        const hits = [];
        for (let i = 0; i < N; i++) {
          const s = st[i], m = members[i];
          if (ck.crowdId && m.crowdId !== ck.crowdId) continue;
          if (s.killAt != null || t < m.t0 || (m.promoteAt != null && t >= m.promoteAt)) continue;
          const dx = s.x - ax, dz = s.z - az;
          const d = Math.hypot(dx, dz);
          if (d <= r) hits.push({ i, d, dx, dz });
        }
        hits.sort((a, b) => a.d - b.d);
        const limit = ck.count && ck.count > 0 ? Math.min(ck.count, hits.length) : hits.length;
        for (let k = 0; k < limit; k++) {
          const { i, dx, dz } = hits[k];
          const s = st[i];
          s.killAt = t;
          s.fallKind = ck.fall || "back";
          if (!members[i].living && (ck.zone || ck.shotT != null || ck.cause === "shot")) {
            s.marked = true;
            s.killAt = kt;
            impacts.push({ i, t: kt, shotT: ck.shotT, crowdId: members[i].crowdId,
              zone: ck.zone ?? "torso", actor: ck.actor, primary: k === 0 });
          }
          s.fallYaw = fromPt ? Math.atan2(fromPt[0] - s.x, fromPt[1] - s.z) : Math.atan2(-dx, -dz);
        }
      }
    }

    // 1) FireAreas: flee when ignited + catch fire on contact
    for (const A of areas) {
      if (A.flee && t >= A.ignite && t < A.ignite + dt) {
        for (let i = 0; i < N; i++) {
          const s = st[i], m = members[i];
          if (!m.fleeFire || m.fearless || m.fireproof || s.killAt != null || s.burnAt != null) continue;
          const nr = A.near(s.x, s.z);
          if (nr.d >= 0.45 && nr.d <= A.fleeR) {
            const dx = s.x - nr.p[0], dz = s.z - nr.p[1], L = Math.hypot(dx, dz) || 1;
            const ux = dx / L, uz = dz / L;
            // Subtle lateral bend so fleeing crowd spreads instead of lining up
            const bend = (m.seed - 0.5) * 0.65;
            const fx = ux * Math.cos(bend) - uz * Math.sin(bend);
            const fz = ux * Math.sin(bend) + uz * Math.cos(bend);
            s.fleeUntil = t + 2.4 + m.seed * 1.4;
            s.fleeDir = [fx, fz];
          }
        }
      }
      if (t <= A.t1) {
        for (let i = 0; i < N; i++) {
          const s = st[i], m = members[i];
          if (!m.burnable || m.fireproof || s.burnAt != null || s.killAt != null) continue;
          if (A.inside(s.x, s.z) && t >= A.tAt(s.x, s.z)) {
            s.burnAt = t;
            s.killAt = t + 1.85 + m.seed * 1.05;
            s.fallKind = "crumple";
            s.fallYaw = s.yaw;
            if (m.moundIdx >= 0 && mounds[m.moundIdx].collapseOnFire) s.moundRole = "none";
          }
        }
      }
    }

    // 1a) Living crowd panic triggers + zombie-threat flee (reuses fleeDir / fleeUntil)
    let zombieThreats = null;
    if (hasLivingCrowds) {
      // a panic that was set off earlier lands now (each person reacts after their own delay — never all at once)
      for (let i = 0; i < N; i++) {
        const s = st[i];
        if (s.panicPend != null && t >= s.panicPend) { s.panicked = true; s.panicPend = null; }
      }
      zombieThreats = [];
      for (let i = 0; i < N; i++) {
        const m = members[i], s = st[i];
        if (m.living || s.killAt != null || (s.fallAt != null && (s.getupAt == null || t < s.getupAt))) continue;
        if (t < m.t0 || (m.promoteAt != null && t >= m.promoteAt)) continue;
        zombieThreats.push([s.x, s.z]);
      }
      if (actorPosFn) {
        for (const zid of zombieActorIds) {
          const zp = actorPosFn(zid, t);
          if (zp) zombieThreats.push([zp.x, zp.z]);
        }
      }
      // Gunfire panic trigger within 18 m
      for (const sh of shotEvents) {
        if (t >= sh.t && t < sh.t + dt && actorPosFn) {
          const sp = actorPosFn(sh.actor, t);
          if (sp) {
            for (let i = 0; i < N; i++) {
              const dS = Math.hypot(st[i].x - sp.x, st[i].z - sp.z);
              if (members[i].living && dS <= 18) alarm(i, t, 0.15 + 0.5 * members[i].react + 0.02 * dS);
            }
          }
        }
      }
      // Explosion panic trigger within 18 m
      for (const ex of explosions) {
        const te = ex.t ?? 0;
        if (t >= te && t < te + dt) {
          const ax = ex.at[0], az = ex.at.length >= 3 ? ex.at[2] : ex.at[1];
          for (let i = 0; i < N; i++) {
            const m = members[i], s = st[i];
            if (!m.living || s.killAt != null) continue;
            const dx = s.x - ax, dz = s.z - az, d = Math.hypot(dx, dz);
            if (d <= 18) {
              alarm(i, t, 0.1 + 0.35 * m.react + 0.015 * d);
              if (!m.fearless && d > 0.1 && d <= 8.5) {
                const bend = (m.seed - 0.5) * 0.5;
                const ux = dx / d, uz = dz / d;
                s.fleeDir = [ux * Math.cos(bend) - uz * Math.sin(bend), ux * Math.sin(bend) + uz * Math.cos(bend)];
                s.fleeUntil = Math.max(s.fleeUntil, t + 1.8 + m.seed * 0.9);
              }
            }
          }
        }
      }
      // Zombie proximity -> panic + reactive fleeDir
      for (let i = 0; i < N; i++) {
        const m = members[i], s = st[i];
        if (!m.living || s.killAt != null || s.burnAt != null || t < m.t0 || (m.promoteAt != null && t >= m.promoteAt)) continue;
        if (m.panicAt != null && t >= m.panicAt) alarm(i, m.panicAt, 0.6 * m.react);
        if (m.promoteAt != null && t >= m.promoteAt - m.promoteGuideDur) continue;
        if (!m.fleeZombies || !zombieThreats.length) continue;
        let nearD = Infinity, nearZ = null;
        for (const zpt of zombieThreats) {
          const d = Math.hypot(s.x - zpt[0], s.z - zpt[1]);
          if (d < nearD) { nearD = d; nearZ = zpt; }
        }
        if (nearD <= m.panicRadius) alarm(i, t, 0.15 + 0.45 * m.react);
        if (nearZ && nearD <= m.fleeRadius && !m.fearless) {
          const dx = s.x - nearZ[0], dz = s.z - nearZ[1], L = Math.hypot(dx, dz) || 1;
          const bend = (m.seed - 0.5) * 0.55;
          const ax = (dx / L) * Math.cos(bend) - (dz / L) * Math.sin(bend);
          const az = (dx / L) * Math.sin(bend) + (dz / L) * Math.cos(bend);
          // If member has a safe evacuation exit not blocked by the zombie, blend away+exit
          let fx = ax, fz = az;
          const cr = m.crowdSpec;
          let evacPt = m.exitTarget ? resolvePointRef(m.exitTarget, t, actorPosFn, doors) : null;
          if (!evacPt && Array.isArray(cr.flow) && cr.flow.length) {
            evacPt = resolvePointRef(cr.flow[Math.min(s.wpIdx, cr.flow.length - 1)], t, actorPosFn, doors);
          }
          if (!evacPt) evacPt = resolveTarget(cr, t, actorPosFn, doors).pt;
          if (evacPt) {
            const ex = evacPt[0] - s.x, ez = evacPt[1] - s.z, eL = Math.hypot(ex, ez) || 1;
            const exu = ex / eL, ezu = ez / eL;
            if (ax * exu + az * ezu > -0.2) {
              const bx = ax * 0.42 + exu * 0.58, bz = az * 0.42 + ezu * 0.58;
              const bL = Math.hypot(bx, bz) || 1;
              fx = bx / bL; fz = bz / bL;
            }
          }
          s.fleeDir = [fx, fz];
          s.fleeUntil = Math.max(s.fleeUntil, t + 1.1 + m.seed * 0.7);
        }
      }
      // Panic contagion between nearby living members
      for (let i = 0; i < N; i++) {
        if (!members[i].living || !st[i].panicked || members[i].crowdSpec?.panicContagion === false) continue;
        if (members[i].promoteAt != null && t >= members[i].promoteAt) continue;
        for (let j = 0; j < N; j++) {
          if (i === j || !members[j].living || st[j].panicked) continue;
          if (Math.hypot(st[j].x - st[i].x, st[j].z - st[i].z) <= 2.0) alarm(j, t, 0.3 + 0.6 * members[j].react);
        }
      }
    }

    // 1b) Moving vehicles hitting / crushing / flinging crowd members (Wave 6d)
    for (const v of vehs) {
      const vp = vehicleAt(v, t);
      if (!vp || Math.abs(vp.speed || 0) < 0.8) continue;
      const B = vehicleBox(v), twoW = TWO_WHEEL(v);
      const cy = Math.cos(vp.yaw), sy = Math.sin(vp.yaw);
      const frontPad = v.plow ? 0.55 : 0.25;
      for (let i = 0; i < N; i++) {
        const s = st[i];
        if (s.killAt != null || (s.fallAt != null && (s.getupAt == null || t < s.getupAt))) continue;
        const dx = s.x - vp.x, dz = s.z - vp.z;
        const along = dx * sy + dz * cy, across = dx * cy - dz * sy;
        if (Math.abs(across) > B.halfW + AGENT_RADIUS || along < -B.back * 0.55 || along > B.halfL + frontPad) continue;
        const heavy = v.crush === true || /^(truck|bus|van|military)/.test(v.model?.id || "");
        const underWheel = !twoW && !v.plow && v.crush !== false && heavy && Math.abs(across) <= B.halfW * 0.82;
        if (underWheel) {
          s.killAt = t;
          s.fallKind = "crush";
          s.fallYaw = vp.yaw;
          s.throwVel = null;
          addVehicleBumps(v, [{ t, speed: vp.speed || 6, side: across >= 0 ? 1 : -1 }]);
          vehicleHits.push({ t, kind: "crush", vehicle: v.id, x: s.x, z: s.z, idx: i });
        } else {
          const sideSign = across >= 0 ? 1 : -1;
          const sp = Math.min(11, Math.max(4.4, Math.abs(vp.speed || 6) * 0.88));
          const vx = sy * sp * 0.52 + cy * sideSign * sp * 0.86;
          const vz = cy * sp * 0.52 - sy * sideSign * sp * 0.86;
          s.killAt = t;
          s.fallKind = "thrown";
          s.fallYaw = Math.atan2(-vx, -vz);
          s.throwT0 = t;
          s.throwVel = [vx, vz];
          vehicleHits.push({ t, kind: "throw", vehicle: v.id, x: s.x, z: s.z, idx: i });
        }
      }
    }

    // 1c) Step mound heightfields (use previous tick's roles & positions so Step 2 sees fresh H)
    for (let mi = 0; mi < mounds.length; mi++) {
      const mf = mounds[mi];
      const mRes = stepMoundField(mf, mi, dt, t, members, st);
      mf.peakArr[f] = mRes.peak;
    }

    // 2) Update movement / desired step for each active member
    // (a snapshot of where everyone is and how they move at the start of the tick: steering reads it, so the order the
    // members are stepped in changes nothing)
    sgrid.clear();
    for (let i = 0; i < N; i++) {
      const s = st[i];
      snapX[i] = s.x; snapZ[i] = s.z; snapY[i] = s.y; snapVX[i] = s.vx; snapVZ[i] = s.vz;
      const upright = s.killAt == null && s.fallAt == null && !(members[i].promoteAt != null && t >= members[i].promoteAt) && t >= members[i].t0;
      snapOn[i] = upright ? 1 : 0;
      if (!upright) continue;
      const k = cellKey(Math.floor(s.x / SCELL), Math.floor(s.z / SCELL));
      let b = sgrid.get(k);
      if (!b) { b = []; sgrid.set(k, b); }
      b.push(i);
    }
    reactions.bake(t);
    for (let i = 0; i < N; i++) {
      const s = st[i], m = members[i];
      const mf = m.moundIdx >= 0 ? mounds[m.moundIdx] : null;
      const baseFloor = mf ? mf.baseY : 0;
      s.prevX = s.x;
      s.prevZ = s.z;
      s.desiredStep = 0;

      const applyGravity = () => {
        if (s.y > baseFloor) {
          s.vy -= 9.8 * dt;
          s.y = Math.max(baseFloor, s.y + s.vy * dt);
          if (s.y <= baseFloor) s.vy = 0;
        }
        s.slopePitch *= Math.max(0, 1 - dt * 6);
      };

      if (s.killAt != null && t >= s.killAt) {
        s.state = CS_DEAD;
        s.moundRole = "none";
        applyGravity();
        if (s.throwVel) {
          const age = t - s.throwT0;
          if (age < 0.72) {
            const damp = Math.exp(-age * 2.2);
            s.x += s.throwVel[0] * damp * dt;
            s.z += s.throwVel[1] * damp * dt;
          }
        }
        continue;
      }
      if (s.fallAt != null) {
        if (s.getupAt != null && t >= s.getupAt) {
          s.fallAt = null;
          s.getupAt = null;
          s.moundRole = "none";
          s.vy = 0;
        } else {
          s.state = CS_FALL;
          applyGravity();
          continue;
        }
      }
      if (m.promoteAt != null && t >= m.promoteAt) {
        if (t < m.promoteAt + dt * 1.1 && actorPosFn) {
          const ap = actorPosFn(m.promoteActor, m.promoteAt);
          if (ap && Math.hypot(ap.x - s.x, ap.z - s.z) < 0.75) { s.x = ap.x; s.z = ap.z; }
        }
        s.state = CS_IDLE;
        continue;
      }
      if (t < m.t0) {
        s.state = CS_IDLE;
        continue;
      }

      if (s.burnAt != null) {
        // Stagger forward on fire before crumpling
        s.state = CS_BURN;
        applyGravity();
        const sp = 0.55 * m.height;
        s.x += Math.sin(s.yaw) * sp * dt;
        s.z += Math.cos(s.yaw) * sp * dt;
        s.phase += sp * dt * 2.2;
        continue;
      }

      // Smooth final-approach guidance to full-actor handoff point if present
      if (m.promoteAt != null && t >= m.promoteAt - m.promoteGuideDur && actorPosFn) {
        const ap = actorPosFn(m.promoteActor, m.promoteAt);
        if (ap) {
          const dx = ap.x - s.x, dz = ap.z - s.z, d = Math.hypot(dx, dz);
          const rem = Math.max(dt, m.promoteAt - t);
          const refSpeed = m.living && s.panicked ? Math.max(m.speed, speedForPace("panic", m.height, true)) : m.speed;
          const stepSpeed = clamp(d / rem, refSpeed * 0.4, refSpeed * 1.45);
          if (d > 0.03) {
            const vx = dx / d, vz = dz / d;
            const move = Math.min(d, stepSpeed * dt);
            s.x += vx * move;
            s.z += vz * move;
            s.yaw = lerpAngle(s.yaw, Math.atan2(vx, vz), Math.min(1, dt * 10));
            s.phase += (stepSpeed / 1.1) * dt;
            s.state = m.living ? (s.panicked ? CS_PANIC_RUN : CS_WALK) : CS_CHASE;
          } else {
            s.state = m.living && s.panicked ? CS_COWER : CS_IDLE;
          }
          continue;
        }
      }

      if (t < s.fleeUntil) {
        s.state = CS_FLEE;
        s.moundRole = "none";
        applyGravity();
        const sp = m.living ? speedForPace("panic", m.height, true) * m.panicK : m.speed * 0.92;
        const K = m.living ? KIN.livingRun : KIN.dead;
        const [dvx, dvz] = steerVel(i, s.fleeDir[0], s.fleeDir[1], sp, K);
        s.desiredStep = sp * dt;
        integrate(s, dvx, dvz, K, s.fleeDir[0], s.fleeDir[1]);
        continue;
      }

      // Mound traversal / climbing state machine (opt-in when crowd has `mound`)
      if (mf) {
        if (s.moundRole === "over") {
          const loc = moundLocal(mf, s.x, s.z);
          s.state = CS_CHASE;
          const sp = m.speed * 0.85;
          s.x += -mf.nx * sp * dt;
          s.z += -mf.nz * sp * dt;
          s.yaw = lerpAngle(s.yaw, Math.atan2(-mf.nx, -mf.nz), Math.min(1, dt * 7));
          s.phase += (sp / 1.1) * dt;
          if (loc.d < -mf.wallThick * 0.5) applyGravity();
          if (loc.d < -mf.wallThick - 0.45 && s.y <= baseFloor + 0.03) {
            s.y = baseFloor;
            s.vy = 0;
            s.slopePitch = 0;
            s.moundRole = "none";
          }
          continue;
        }

        const loc = moundLocal(mf, s.x, s.z);
        const insideMound = Math.abs(loc.u) <= mf.halfW + 0.35 && loc.d >= -0.05 && loc.d <= mf.depth + 0.35;
        if (t >= mf.t0 && insideMound) {
          const iu = clamp(Math.floor((loc.u + mf.halfW) / mf.du), 0, mf.nu - 1);
          const localH = moundSampleH(mf, loc.u, loc.d);
          if (s.moundRole === "none") {
            if (loc.d <= 1.25 && mf.basePerCol[iu] < 3 && localH < 0.65) {
              s.moundRole = "base";
              mf.basePerCol[iu]++;
            } else if (localH >= 0.10 || (loc.d <= 1.45 && (s.stalledTicks >= 2 || mf.basePerCol[iu] >= 1))) {
              s.moundRole = "climb";
              s.tierY = localH;
            }
          }

          const yawVar = (m.seed - 0.5) * 0.34;
          const wallYaw = Math.atan2(-mf.nx, -mf.nz) + yawVar;

          if (s.moundRole === "base") {
            s.state = CS_PILE_BASE;
            s.stalledTicks = 0;
            s.yaw = lerpAngle(s.yaw, wallYaw, Math.min(1, dt * 6));
            s.y += clamp(baseFloor - s.y, -1.5 * dt, 1.0 * dt);
            s.slopePitch += clamp(0.18 - s.slopePitch, -2 * dt, 2 * dt);
            if (loc.d > 0.55) {
              s.x += -mf.nx * 0.32 * dt;
              s.z += -mf.nz * 0.32 * dt;
            }
            s.phase += dt * 1.1;
            continue;
          }

          if (s.moundRole === "climb" || s.moundRole === "top") {
            s.stalledTicks = 0;
            const supportedY = baseFloor + Math.min(localH, s.tierY);
            const targetPitch = moundSampleSlope(mf, loc.u, loc.d);
            s.y += clamp(supportedY - s.y, -3.5 * dt, 1.35 * dt);
            s.slopePitch += clamp(targetPitch - s.slopePitch, -2.2 * dt, 2.2 * dt);
            s.yaw = lerpAngle(s.yaw, wallYaw, Math.min(1, dt * 6));

            if (loc.d <= 0.65 && s.y >= baseFloor + mf.maxHeight - 0.72) {
              if (mf.spillOver && s.y >= baseFloor + mf.maxHeight - 0.35) {
                s.moundRole = "over";
                s.vy = 0.55;
                s.state = CS_CHASE;
                continue;
              }
              s.moundRole = "top";
              s.state = CS_TOP_REACH;
              s.phase += dt * 1.45;
              continue;
            }

            s.moundRole = "climb";
            s.state = CS_CLAMBER;
            const sp = mf.climbSpeed * (0.85 + 0.3 * m.seed) * Math.max(0.55, Math.cos(s.slopePitch));
            const wiggle = Math.sin(t * 1.35 + m.seed * 19.0) * 0.16;
            const wx = -mf.nx + mf.tx * wiggle;
            const wz = -mf.nz + mf.tz * wiggle;
            const wl = Math.hypot(wx, wz) || 1;
            if (loc.d > 0.34) {
              s.x += (wx / wl) * sp * dt;
              s.z += (wz / wl) * sp * dt;
            }
            s.phase += (sp / 0.72) * dt;
            continue;
          }
        } else if (s.moundRole === "climb" || s.moundRole === "top") {
          s.moundRole = "none";
          applyGravity();
        }
      }

      const guidance = !s.panicked && flowByGroup.get(m.crowdId)?.(m,s,t,st);
      if (guidance && !guidance.target) {
        s.state = CS_IDLE;
        const [x,z] = guidance.face ?? [s.x,s.z];
        integrate(s,0,0,KIN.livingWalk,x-s.x,z-s.z);
        continue;
      }
      const resTgt = guidance
        ? { pt: guidance.target, pace: "walk" }
        : resolveTarget(m.crowdSpec, t, actorPosFn, doors);
      let resolvedPt = resTgt.pt;
      let pace = resTgt.pace;

      // Living evacuation flow (waypoints) or per-member weighted exit
      if (!resolvedPt && Array.isArray(m.crowdSpec.flow) && m.crowdSpec.flow.length) {
        const flow = m.crowdSpec.flow;
        let wp = flow[Math.min(s.wpIdx, flow.length - 1)];
        let wpPt = resolvePointRef(wp, t, actorPosFn, doors);
        const rad = wp?.radius ?? 1.35;
        if (wpPt && s.wpIdx < flow.length - 1) {
          const dWp = Math.hypot(wpPt[0] - s.x, wpPt[1] - s.z);
          const nextPt = resolvePointRef(flow[s.wpIdx + 1], t, actorPosFn, doors);
          const passed = nextPt && dWp < 2.2 && ((s.x - wpPt[0]) * (nextPt[0] - wpPt[0]) + (s.z - wpPt[1]) * (nextPt[1] - wpPt[1]) > 0);
          if (dWp <= rad || passed) {
            s.wpIdx++;
            wp = flow[s.wpIdx];
            wpPt = resolvePointRef(wp, t, actorPosFn, doors);
          }
        }
        resolvedPt = wpPt;
        if (wp?.pace) pace = wp.pace;
      } else if (!resolvedPt && m.exitTarget) {
        resolvedPt = resolvePointRef(m.exitTarget, t, actorPosFn, doors);
        if (m.exitTarget.pace) pace = m.exitTarget.pace;
      } else if (resTgt.dynamic) {
        // Dynamic zombie target: chase nearest visible living crowd member (or named living actor)
        const wantCrowd = typeof resTgt.dynamic === "object" ? resTgt.dynamic.crowd : null;
        let bestD = Infinity, bestPt = null;
        for (let j = 0; j < N; j++) {
          const mj = members[j], sj = st[j];
          if (!mj.living || sj.killAt != null || (mj.promoteAt != null && t >= mj.promoteAt) || t < mj.t0) continue;
          if (wantCrowd && mj.crowdId !== wantCrowd) continue;
          const d = Math.hypot(sj.x - s.x, sj.z - s.z);
          if (d < bestD) { bestD = d; bestPt = [sj.x, sj.z]; }
        }
        if (!bestPt && actorPosFn) {
          for (const aid of namedActorIds) {
            if (zombieActorIds.has(aid)) continue;
            const ap = actorPosFn(aid, t);
            if (!ap) continue;
            const d = Math.hypot(ap.x - s.x, ap.z - s.z);
            if (d < bestD) { bestD = d; bestPt = [ap.x, ap.z]; }
          }
        }
        resolvedPt = bestPt;
      }

      const rawPt = resolvedPt || (mf ? [mf.ax, mf.az] : null);
      const restK = m.living ? (s.panicked ? KIN.livingRun : KIN.livingWalk) : KIN.dead;
      if (!rawPt) {
        s.state = CS_IDLE;
        integrate(s, 0, 0, restK, 0, 0);
        continue;
      }
      const distRaw = Math.hypot(rawPt[0] - s.x, rawPt[1] - s.z);
      if (distRaw < 0.35) {
        s.state = m.living && s.panicked ? CS_COWER : CS_IDLE;
        const face = guidance?.face ?? rawPt;
        integrate(s, 0, 0, restK, face[0] - s.x, face[1] - s.z);
        continue;
      }

      const pt = m.living || openings.length ? steerThroughOpening(s.x, s.z, rawPt, solids, openings) : rawPt;
      const dx = pt[0] - s.x, dz = pt[1] - s.z;
      const dist = Math.hypot(dx, dz) || 1e-4;
      const vx = dx / dist, vz = dz / dist;

      let stepSpeed, K;
      if (m.living) {
        const effPace = s.panicked && (pace === "walk" || !pace) ? "panic" : pace;
        // a run pace waits for this body's own panic when one is still to come (startled: a few steps first)
        const runPace = (effPace === "panic" || effPace === "flee" || effPace === "run") && !(s.panicPend != null && !s.panicked);
        // a panic run: each person at their own pace (jog .. near sprint), unless the spec names a speed
        const panicSp = speedForPace("panic", m.height, true) * m.panicK;
        stepSpeed = m.explicitSpeed ? m.speed
          : effPace !== m.pace ? (runPace ? panicSp : speedForPace(effPace, m.height, true) * (0.92 + m.seed * 0.16))
          : runPace || s.panicked ? Math.max(runPace ? 0 : m.speed, panicSp) : m.speed;
        const fast = s.panicked || runPace || effPace === "sprint" || effPace === "jog";
        s.state = fast ? CS_PANIC_RUN : CS_WALK;
        K = fast ? KIN.livingRun : KIN.livingWalk;
      } else {
        const chasePace = pace === "z_chase" || pace === "chase" || pace === "z_run" || pace === "run";
        stepSpeed = pace !== m.pace ? speedForPace(pace, m.height, false) * (m.speed / Math.max(1e-3, speedForPace(m.pace, m.height, false))) : m.speed;
        K = KIN.dead;
        if (chasePace && m.crowdSpec.stir !== false) {
          // the dead do not all charge at once (owner 2026-12-11): until one notices (the target within noticeR, a shot /
          // blast within 25 m, a stirred one within 3 m) it shambles toward the sound; when it notices it still drifts
          // for its reaction time (0.2–1.5 s: further / out of sight = later), then lurches into the chase
          if (s.stirAt == null) {
            let cue = distRaw <= noticeOf(m.crowdSpec) ? rawPt : null;
            if (!cue) for (const c of cuesNow) if (Math.hypot(c[0] - s.x, c[1] - s.z) <= 25) { cue = c; break; }
            if (!cue) cue = nearStirred(i, t);
            if (cue) {
              const los = !wallSolids.length || !segmentHitsSolid(s.x, s.z, rawPt[0], rawPt[1], wallSolids, 0.05);
              s.stirAt = t + clamp(0.2 + 0.85 * clamp(distRaw / 16, 0, 1) + (los ? 0 : 0.35) + (m.react - 0.5) * 0.5, 0.2, 1.5);
              s.stirCue = { start: t, end: s.stirAt, yaw: Math.atan2(cue[0] - s.x, cue[1] - s.z) };
            }
          }
          if (s.stirAt == null || t < s.stirAt) {
            const noticed = s.stirAt != null;
            stepSpeed = speedForPace(noticed ? "z_wander" : "z_shamble", m.height, false) * (0.85 + 0.3 * m.react);
            // A brief hold before noticing a distant target. Preserve explicit speeds and timed routes.
            if (!noticed && !m.explicitSpeed && !m.promoteActor && !m.crowdSpec.targets && !m.crowdSpec.flow) {
              if (m.manner === 2 && t - m.t0 < 1.2 + m.react * 1.8) stepSpeed = 0;
              if (m.manner === 4) stepSpeed *= 0.78;
            }
            K = KIN.deadSlow;
            s.state = CS_SHAMBLE;
          } else s.state = CS_CHASE;
        } else s.state = pace === "z_shamble" || pace === "z_wander" || pace === "shamble" || pace === "wander" ? CS_SHAMBLE : CS_CHASE;
      }
      // brake into the spot (a body slows before it stops) — not at a waypoint it walks on past
      const flowOn = !resTgt.pt && Array.isArray(m.crowdSpec.flow) && s.wpIdx < m.crowdSpec.flow.length - 1;
      if (!flowOn) stepSpeed = Math.min(stepSpeed, Math.sqrt(2 * K.brake * Math.max(0, distRaw - 0.35)) + 0.05);
      s.desiredStep = stepSpeed * dt;
      const cue = reactions.active[i];
      const slip = cue?.kind === "step" ? cue.side * cue.weight * .66 : 0;
      const brake = cue?.kind === "stumble" ? 1 - .67*cue.weight : 1;
      const [dvx, dvz] = steerVel(i, vx + vz*slip, vz - vx*slip, stepSpeed * brake / Math.hypot(1,slip), K);
      integrate(s, dvx, dvz, K, vx, vz);
    }

    // the vehicles' bodies this tick (the solver below keeps every standing member out of them)
    const vehBodies = [];
    for (const v of vehs) {
      const vp = vehicleAt(v, t);
      if (!vp || (vp.y || 0) > 1.2) continue;
      const B = vehicleBox(v);
      vehBodies.push({ x: vp.x, z: vp.z, c: Math.cos(vp.yaw), s: Math.sin(vp.yaw), hw: B.halfW, front: B.halfL, back: B.back });
    }
    // 3) Iterative separation + solid/door constraint solver (6 passes prevents doorway pile-ups / overlaps)
    const minDist = AGENT_RADIUS * 2.0;
    const isDoorOpen = (door) => (door.openAt != null && t >= door.openAt) || (door.brokenAt != null && t >= door.brokenAt);
    const doorHits = new Uint8Array(N);
    const doorPressedBy = doorIds.map(() => new Uint8Array(N));
    const nearCount = new Uint8Array(N);
    const nearOpening = new Uint8Array(N);
    const isInactive = (i) => {
      const s = st[i], m = members[i];
      return s.state === CS_DEAD || s.state === CS_FALL || (m.promoteAt != null && t >= m.promoteAt);
    };
    if (hasLivingCrowds && openings.length) {
      for (let i = 0; i < N; i++) {
        if (!members[i].living || isInactive(i)) continue;
        for (const op of openings) {
          if (Math.hypot(st[i].x - op.x, st[i].z - op.z) <= Math.max(1.5, op.w * 0.85)) {
            nearOpening[i] = 1;
            break;
          }
        }
      }
    }

    for (let iter = 0; iter < 8; iter++) {
      grid.clear();
      for (let i = 0; i < N; i++) {
        if (isInactive(i)) continue;
        const s = st[i];
        const cx = Math.floor(s.x / CELL_SIZE), cz = Math.floor(s.z / CELL_SIZE);
        const k = cellKey(cx, cz);
        let b = grid.get(k);
        if (!b) { b = []; grid.set(k, b); }
        b.push(i);
      }

      for (let i = 0; i < N; i++) {
        if (isInactive(i)) continue;
        const A = st[i];
        const cx = Math.floor(A.x / CELL_SIZE), cz = Math.floor(A.z / CELL_SIZE);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const list = grid.get(cellKey(cx + ox, cz + oz));
            if (!list) continue;
            for (const j of list) {
              if (j <= i) continue;
              const B = st[j];
              if (mounds.length && Math.abs(A.y - B.y) >= 0.72) continue;
              const bothOnMound = A.moundRole !== "none" && B.moundRole !== "none";
              const squeezePair = nearOpening[i] && nearOpening[j];
              const pairMinDist = bothOnMound ? 0.32 : squeezePair ? 0.44 : minDist;
              const dx = B.x - A.x, dz = B.z - A.z;
              const d = Math.hypot(dx, dz);
              if (iter === 0 && d < 0.82) {
                nearCount[i]++;
                nearCount[j]++;
              }
              if (d < pairMinDist) {
                const a = i * 1.7 + j * 0.9;
                const nx = d > 1e-4 ? dx / d : Math.cos(a);
                const nz = d > 1e-4 ? dz / d : Math.sin(a);
                const push = (pairMinDist - d) * 0.52;
                const slipK = squeezePair ? 0.32 : 0.2;
                const slip = iter === 0 ? push * slipK * members[i].sidePref : 0;
                let wA = 1, wB = 1;
                if (A.moundRole === "base" && B.moundRole !== "base") { wA = 0.25; wB = 1.75; }
                else if (B.moundRole === "base" && A.moundRole !== "base") { wA = 1.75; wB = 0.25; }
                else if (members[i].promoteAt != null && t >= members[i].promoteAt - 0.5) { wA = 0.15; wB = 1.85; }
                else if (members[j].promoteAt != null && t >= members[j].promoteAt - 0.5) { wA = 1.85; wB = 0.15; }
                A.x -= (nx * push - nz * slip) * wA;
                A.z -= (nz * push + nx * slip) * wA;
                B.x += (nx * push - nz * slip) * wB;
                B.z += (nz * push + nx * slip) * wB;
              }
            }
          }
        }
      }

      // Separate from named cast actors (skip a promoted member's own target actor & final snap window)
      if (actorPosFn) {
        for (const aid of namedActorIds) {
          const ap = actorPosFn(aid, t);
          if (!ap) continue;
          for (let i = 0; i < N; i++) {
            if (isInactive(i)) continue;
            const m = members[i], s = st[i];
            if (m.promoteActor === aid) continue;
            if (m.promoteAt != null && t >= m.promoteAt - 0.15) continue;
            const dx = s.x - ap.x, dz = s.z - ap.z, d = Math.hypot(dx, dz);
            const minA = AGENT_RADIUS + 0.28;
            if (d < minA && d > 1e-4) {
              const pen = minA - d;
              s.x += (dx / d) * pen;
              s.z += (dz / d) * pen;
            }
          }
        }
      }

      // Doors + solids + mound barrier plane
      for (let di = 0; di < doorIds.length; di++) {
        const door = doors.get(doorIds[di]);
        if (isDoorOpen(door)) continue;
        for (let i = 0; i < N; i++) {
          if (isInactive(i)) continue;
          const s = st[i];
          if (collideWithDoor(s, door, AGENT_RADIUS + 0.03)) {
            doorHits[i] = 1;
            doorPressedBy[di][i] = 1;
            if (iter === 0) {
              s.state = CS_BANG;
              s.yaw = lerpAngle(s.yaw, Math.atan2(door.cx - s.x, door.cz - s.z), 0.55);
              s.phase += dt * 1.6;
            }
          }
        }
      }
      for (let i = 0; i < N; i++) {
        if (isInactive(i)) continue;
        const s = st[i], m = members[i];
        const mf = m.moundIdx >= 0 ? mounds[m.moundIdx] : null;
        const skipWallId = mf && s.moundRole === "over" && s.y >= mf.baseY + mf.maxHeight - 0.35 ? mf.wallId : null;
        const reach = m.living ? WALL_REACH_LIVING : WALL_REACH_DEAD;
        for (const box of furnishings) pushOutOfBox(s, box.minX, box.maxX, box.minZ, box.maxZ, AGENT_RADIUS);
        // a vehicle's body is a solid too (owner 2026-12-11: never through a car): out to its nearest side — a parked /
        // slow one they crowd round and bang on; a fast one has hit them above (1b) and they are out of this solver
        for (const vb of vehBodies) {
          const dx = s.x - vb.x, dz = s.z - vb.z;
          const across = dx * vb.c - dz * vb.s, along = dx * vb.s + dz * vb.c;
          const ox = vb.hw + AGENT_RADIUS - Math.abs(across), oF = vb.front + AGENT_RADIUS - along, oB = along + vb.back + AGENT_RADIUS;
          if (ox <= 0 || oF <= 0 || oB <= 0) continue;
          let na = across, nl = along;
          if (ox <= oF && ox <= oB) na = Math.sign(across || 1) * (vb.hw + AGENT_RADIUS + 0.005);
          else if (oF < oB) nl = vb.front + AGENT_RADIUS + 0.005;
          else nl = -vb.back - AGENT_RADIUS - 0.005;
          s.x = vb.x + na * vb.c + nl * vb.s;
          s.z = vb.z - na * vb.s + nl * vb.c;
        }
        if (mf && s.moundRole !== "over") {
          const loc = moundLocal(mf, s.x, s.z);
          if (Math.abs(loc.u) <= mf.halfW + 0.2 && loc.d < AGENT_RADIUS && loc.d > -mf.wallThick - 0.1) {
            const pen = AGENT_RADIUS - loc.d;
            s.x += mf.nx * pen;
            s.z += mf.nz * pen;
          }
        }
        constrainWalls(s, wallSolids, AGENT_RADIUS, reach, skipWallId);
      }
    }

    // Track horizontal stall + living doorway squeeze / cornered cower
    if (mounds.length || hasLivingCrowds) {
      for (let i = 0; i < N; i++) {
        if (isInactive(i)) continue;
        const s = st[i], m = members[i];
        const moved = Math.hypot(s.x - s.prevX, s.z - s.prevZ);
        if (s.desiredStep > 0.005) {
          if (moved < s.desiredStep * 0.28) s.stalledTicks++;
          else s.stalledTicks = 0;
        }
        if (m.living) {
          if ((s.state === CS_WALK || s.state === CS_PANIC_RUN || s.state === CS_FLEE) && ((nearOpening[i] && nearCount[i] >= 2) || (nearCount[i] >= 4 && moved < s.desiredStep * 0.6))) {
            s.state = CS_SQUEEZE;
          } else if (s.state === CS_BANG && s.stalledTicks >= 3 && zombieThreats?.some((zp) => Math.hypot(zp[0] - s.x, zp[1] - s.z) < 2.8)) {
            s.state = CS_COWER;
          }
        }
      }
    }

    // Record door pressures after solver settles
    for (let di = 0; di < doorIds.length; di++) {
      const did = doorIds[di], door = doors.get(did);
      const isOpen = isDoorOpen(door);
      let count = 0, press = 0;
      if (!isOpen) {
        for (let i = 0; i < N; i++) {
          if (doorPressedBy[di][i]) {
            count++;
            press += members[i].pushPower;
          }
        }
      }
      doorPress.get(did)[f] = press;
      doorCounts.get(did)[f] = count;

      if (!isOpen && door.breakThreshold != null && door.brokenAt == null) {
        if (press >= door.breakThreshold) {
          const h = doorHold.get(did) + dt;
          doorHold.set(did, h);
          if (h >= door.breakHold) door.brokenAt = t;
        } else {
          doorHold.set(did, Math.max(0, doorHold.get(did) - dt * 0.5));
        }
      }
    }

    // 4) velocity = what the body really did this tick (the solver may have held it back), the gait it shows read from
    // that speed with hysteresis (a slow runner in a jam walks; a stopped one stands), and no gait flicker: a body keeps
    // a locomotion state at least DWELL s before it changes to another one
    for (let i = 0; i < N; i++) {
      const s = st[i], m = members[i];
      if (s.state === CS_DEAD || s.state === CS_FALL || s.state === CS_BURN || s.moundRole !== "none" || (m.promoteAt != null && t >= m.promoteAt)) {
        s.vx = 0;
        s.vz = 0;
      } else {
        let vx = (s.x - s.prevX) / dt, vz = (s.z - s.prevZ) / dt;
        const vmax = Math.max(m.speed, m.living ? speedForPace("panic", m.height, true) : m.speed) * 1.15;
        const vl = Math.hypot(vx, vz);
        if (vl > vmax) { vx *= vmax / vl; vz *= vmax / vl; }
        s.vx = vx;
        s.vz = vz;
        const sp = Math.min(vl, vmax) / (m.height || 1);
        s.gaitMove = s.gaitMove ? sp > (m.living ? 0.08 : 0.05) : sp > (m.living ? 0.25 : 0.15);
        if (m.living) {
          if (s.state === CS_PANIC_RUN || s.state === CS_FLEE) {
            s.gaitFast = s.gaitFast ? sp > 1.25 : sp > 1.7;
            if (!s.gaitFast) s.state = s.gaitMove ? CS_WALK : s.state === CS_FLEE ? CS_WALK : CS_IDLE;
          } else s.gaitFast = false;
          if (s.state === CS_WALK && !s.gaitMove) s.state = s.panicked ? (nearCount[i] >= 2 ? CS_SQUEEZE : CS_COWER) : CS_IDLE;
        } else {
          if (s.state === CS_CHASE) {
            s.gaitFast = s.gaitFast ? sp > 0.8 : sp > 1.15;
            if (!s.gaitFast) s.state = CS_SHAMBLE;
          } else s.gaitFast = false;
          if ((s.state === CS_SHAMBLE || s.state === CS_CHASE) && !s.gaitMove) s.state = CS_IDLE;
        }
      }
      if (s.state !== s.lastState) {
        if (DWELL_STATES.has(s.state) && DWELL_STATES.has(s.lastState) && t - s.stateT0 < DWELL) s.state = s.lastState;
        else {
          s.prevState = s.lastState;
          s.stateT0 = t;
          s.lastState = s.state;
        }
      }
    }

    // 5) Write baked sample row
    const row = f * N;
    for (let i = 0; i < N; i++) {
      const s = st[i];
      stateT0Arr[row + i] = s.stateT0;
      prevStateArr[row + i] = s.prevState;
      xArr[row + i] = s.x;
      yArr[row + i] = s.y;
      zArr[row + i] = s.z;
      yawArr[row + i] = s.yaw;
      pitchArr[row + i] = s.slopePitch;
      stateArr[row + i] = s.state;
      phaseArr[row + i] = s.phase;
      fallStartArr[row + i] = s.fallAt != null ? s.fallAt : -1;
      const m = members[i];
      if (m.moundIdx >= 0) {
        const mf = mounds[m.moundIdx];
        if (s.state === CS_PILE_BASE) mf.baseCountArr[f]++;
        else if (s.state === CS_CLAMBER) mf.climbCountArr[f]++;
        else if (s.state === CS_TOP_REACH) mf.topCountArr[f]++;
      }
    }
  }

  // 6) smoothing pass over the baked path (keeps every constraint): a 5-tap binomial over x / z / yaw of a body on its feet
  // (SMOOTH_STATES on all five ticks, no handoff window, flat ground); a smoothed point is kept only when it is no deeper
  // in a wall / box / closed door and no closer to another standing member than the solver allows. Then the gait phase
  // of every moving tick is re-driven by the distance really travelled along the smoothed path (no foot slide), and a
  // flag per tick says the spline read (evalMember) may use it
  const crOk = new Uint8Array(frames * N);
  const interpolationWalls = new Map();
  {
    const W = [1, 4, 6, 4, 1];
    const sx = Float32Array.from(xArr), sz = Float32Array.from(zArr), syaw = Float32Array.from(yawArr);
    const okAt = (f, i) => {
      if (f < 0 || f >= frames) return false;
      if (!SMOOTH_STATES.has(stateArr[f * N + i])) return false;
      const m = members[i], tt = f * dt;
      if (tt < m.t0) return false;
      if (m.promoteAt != null && tt >= m.promoteAt - m.promoteGuideDur - 0.25) return false;
      if (m.moundIdx >= 0 && Math.abs(yArr[f * N + i] - mounds[m.moundIdx].baseY) > 0.02) return false;
      return true;
    };
    const ok = new Uint8Array(frames * N);
    for (let f = 0; f < frames; f++) for (let i = 0; i < N; i++) ok[f * N + i] = okAt(f, i) ? 1 : 0;
    const doorList = [...doors.values()];
    const deeper = (rx, rz, nx, nz, i, tt) => {
      const reach = members[i].living ? WALL_REACH_LIVING : WALL_REACH_DEAD;
      const a = { x: rx, z: rz }, b = { x: nx, z: nz };
      const fix = (o) => {
        const x0 = o.x, z0 = o.z;
        for (const box of furnishings) pushOutOfBox(o, box.minX, box.maxX, box.minZ, box.maxZ, AGENT_RADIUS);
        for (const door of doorList) {
          const open = (door.openAt != null && tt >= door.openAt) || (door.brokenAt != null && tt >= door.brokenAt);
          if (!open) collideWithDoor(o, door, AGENT_RADIUS + 0.03);
        }
        return Math.hypot(o.x - x0, o.z - z0);
      };
      for (const box of wallSolids) {
        const was = wallSide(box, rx, rz), now = wallSide(box, nx, nz);
        if ((was && now && was !== now) || touchesWall(box, nx, nz, AGENT_RADIUS, reach)) return true;
      }
      return fix(b) > fix(a) + 0.005;
    };
    const cgrid = new Map();
    for (let f = 2; f < frames - 2; f++) {
      const row = f * N, tt = f * dt;
      cgrid.clear();
      for (let i = 0; i < N; i++) {
        const st0 = stateArr[row + i];
        if (st0 === CS_DEAD || st0 === CS_FALL || (members[i].promoteAt != null && tt >= members[i].promoteAt)) continue;
        const k = cellKey(Math.floor(xArr[row + i] / 0.9), Math.floor(zArr[row + i] / 0.9));
        let b = cgrid.get(k);
        if (!b) { b = []; cgrid.set(k, b); }
        b.push(i);
      }
      for (let i = 0; i < N; i++) {
        let all = true;
        for (let o = -2; o <= 2 && all; o++) if (!ok[(f + o) * N + i]) all = false;
        if (!all) continue;
        let ax = 0, az = 0, ay = 0;
        const y0 = yawArr[row + i];
        for (let o = -2; o <= 2; o++) {
          const r2 = (f + o) * N + i;
          ax += W[o + 2] * xArr[r2];
          az += W[o + 2] * zArr[r2];
          ay += W[o + 2] * wrapAngle(yawArr[r2] - y0);
        }
        ax /= 16; az /= 16;
        syaw[row + i] = wrapAngle(y0 + ay / 16);
        const rx = xArr[row + i], rz = zArr[row + i];
        if (Math.hypot(ax - rx, az - rz) < 1e-5) continue;
        if (deeper(rx, rz, ax, az, i, tt)) continue;
        // no closer to a standing neighbour than 90 % of two radii (or than it already was)
        let clash = false;
        const cx = Math.floor(ax / 0.9), cz = Math.floor(az / 0.9);
        for (let ox = -1; ox <= 1 && !clash; ox++) {
          for (let oz = -1; oz <= 1 && !clash; oz++) {
            const list = cgrid.get(cellKey(cx + ox, cz + oz));
            if (!list) continue;
            for (const j of list) {
              if (j === i) continue;
              if (mounds.length && Math.abs(yArr[row + j] - yArr[row + i]) >= 0.72) continue;
              const jx = j < i ? sx[row + j] : xArr[row + j], jz = j < i ? sz[row + j] : zArr[row + j];
              const dn = Math.hypot(ax - jx, az - jz);
              if (dn < AGENT_RADIUS * 2 * 0.9 && dn < Math.hypot(rx - jx, rz - jz)) { clash = true; break; }
            }
          }
        }
        if (clash) continue;
        sx[row + i] = ax;
        sz[row + i] = az;
      }
    }
    xArr.set(sx);
    zArr.set(sz);
    yawArr.set(syaw);
    // gait phase from the distance travelled; the spline flag
    for (let i = 0; i < N; i++) {
      const m = members[i];
      let ph = phaseArr[i], rawPrev = phaseArr[i];
      for (let f = 1; f < frames; f++) {
        const r1 = f * N + i, r0 = r1 - N;
        const stt = stateArr[r1], raw = phaseArr[r1];
        const step = Math.hypot(xArr[r1] - xArr[r0], zArr[r1] - zArr[r0]);
        if (MOVE_STATES.has(stt) && step < 1.0) ph += step / crowdStride(m, stt);
        else ph += raw - rawPrev;
        rawPrev = raw;
        phaseArr[r1] = ph;
        crOk[r1] = ok[r1] && step < 0.8 ? 1 : 0;
        if (wallSolids.length && ok[r0] && ok[r1]) {
          // Bound both linear and cubic reads. Catmull-Rom overshoot is at
          // most 1/8 of the 0.8 m neighbour step limit on each axis.
          const pad = AGENT_RADIUS + (m.living ? WALL_REACH_LIVING : WALL_REACH_DEAD) + 0.1;
          const left = Math.min(xArr[r0],xArr[r1])-pad, right = Math.max(xArr[r0],xArr[r1])+pad;
          const back = Math.min(zArr[r0],zArr[r1])-pad, front = Math.max(zArr[r0],zArr[r1])+pad;
          let nearby;
          for (const w of wallSolids) if (w.minX < right && w.maxX > left && w.minZ < front && w.maxZ > back)
            (nearby ??= []).push(w);
          if (nearby) interpolationWalls.set(r0,nearby);
        }
      }
      crOk[i] = ok[i];
    }
  }

  // a body that went down lies clear of every wall: if the way it falls would put the head / arms through one, it
  // turns to the nearest clear way (owner 2026-12-11: nothing of a zombie through a closed wall)
  {
    const hitsWall = (x, z, yaw, len) => {
      const tx = x + Math.sin(yaw) * len, tz = z + Math.cos(yaw) * len;
      return segmentHitsSolid(x, z, tx, tz, wallSolids, 0.2) || insideAnySolid(wallSolids, tx, tz, 0.25);
    };
    if (wallSolids.length) {
      for (let i = 0; i < N; i++) {
        const s = st[i];
        if (s.fallAt == null || s.fallYaw == null) continue;
        const len = 1.65 * (members[i].height || 1);
        if (!hitsWall(s.x, s.z, s.fallYaw, len)) continue;
        for (const d of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1, Math.PI]) {
          if (!hitsWall(s.x, s.z, s.fallYaw + d, len)) { s.fallYaw += d; break; }
        }
      }
    }
  }

  /** Pure seek-safe member query at time t. */
  function evalMember(i, t) {
    const m = members[i];
    const s = st[i];
    const { f0, f1, k } = bakeTick(t, duration, frames);
    const i0 = f0 * N + i, i1 = f1 * N + i;

    let x, z, yaw;
    // a body on its feet reads its path as a Catmull-Rom spline through the ticks (velocity continuous: no corner every
    // 0.1 s); anything else (a fall, a throw, a handoff snap) reads the ticks straight
    const fm = Math.max(0, f0 - 1), fp = Math.min(frames - 1, f1 + 1);
    const im = fm * N + i, ip = fp * N + i;
    if (k > 0 && crOk[im] && crOk[i0] && crOk[i1] && crOk[ip]) {
      const k2 = k * k, k3 = k2 * k;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k2 + (3 * b - a - 3 * c + d) * k3);
      x = cr(xArr[im], xArr[i0], xArr[i1], xArr[ip]);
      z = cr(zArr[im], zArr[i0], zArr[i1], zArr[ip]);
      const y0 = yawArr[i0];
      yaw = wrapAngle(y0 + cr(wrapAngle(yawArr[im] - y0), 0, wrapAngle(yawArr[i1] - y0), wrapAngle(yawArr[ip] - y0)));
    } else {
      x = xArr[i0] + (xArr[i1] - xArr[i0]) * k;
      z = zArr[i0] + (zArr[i1] - zArr[i0]) * k;
      yaw = lerpAngle(yawArr[i0], yawArr[i1], k);
    }
    // End guidance on the incoming track's tangent. The entrance is
    // sampled in absolute time so a seek does not need a previous frame.
    const left=m.promoteAt-t;
    if (m.promoteAt!=null && left>=0 && left<.35 && actorPosFn) {
      const a=actorPosFn(m.promoteActor,m.promoteAt);
      const b=actorPosFn(m.promoteActor,m.promoteAt+1/30) ?? a;
      if (a && Math.hypot(a.x-x,a.z-z)<1.4) {
        const u=1-left/.35, w=u*u*(3-2*u);
        const tx=a.x-(b.x-a.x)*30*left, tz=a.z-(b.z-a.z)*30*left;
        if (!segmentHitsSolid(x,z,tx,tz,wallSolids,.18)) {
          x+=(tx-x)*w; z+=(tz-z)*w;
          if (Number.isFinite(a.yaw)) yaw=lerpAngle(yaw,a.yaw,w);
        }
      }
    }
    const nearby = k > 0 && interpolationWalls.get(i0);
    if (nearby) {
      const point = { x, z, prevX:xArr[i0], prevZ:zArr[i0] };
      constrainWalls(point, nearby, AGENT_RADIUS, m.living ? WALL_REACH_LIVING : WALL_REACH_DEAD);
      x = point.x;
      z = point.z;
    }
    const y = yArr[i0] + (yArr[i1] - yArr[i0]) * k;
    const slopePitch = pitchArr[i0] + (pitchArr[i1] - pitchArr[i0]) * k;
    const state = s.marked && t >= s.killAt ? CS_DEAD : stateArr[i0];
    const phase = phaseArr[i0] + (phaseArr[i1] - phaseArr[i0]) * k;
    // the state before this one and how long ago it changed (crowd.js blends the two poses over a moment)
    const prevState = prevStateArr[i0];
    const stateAge = Math.max(0, t - stateT0Arr[i0]);

    const burnAge = s.burnAt != null && t >= s.burnAt ? t - s.burnAt : -1;
    const killAge = s.killAt != null && t >= s.killAt ? t - s.killAt : -1;
    const bakedFallAt = fallStartArr[i0];
    const fallAge = bakedFallAt >= 0 && t >= bakedFallAt ? t - bakedFallAt : -1;

    // Char and ember levels matching fx-scene.js charMaterials
    const charAmt = burnAge >= 0 ? Math.min(1, burnAge / 1.6) * 0.72 : 0;
    const burnDur = 8.0;
    const emberAmt = burnAge >= 0
      ? Math.min(1, burnAge / 0.4) * (0.12 + 0.88 * Math.exp(-burnAge / (burnDur * 0.35))) * (0.75 + 0.25 * Math.sin(t * 11.3 + m.seed * 17))
      : 0;

    const visible = m.promoteAt == null || t < m.promoteAt;

    return {
      x,
      y,
      z,
      yaw,
      slopePitch,
      state,
      prevState,
      stateAge,
      phase,
      burnAge,
      killAge,
      fallAge,
      fallKind: s.fallKind,
      fallYaw: s.fallYaw,
      charAmt,
      emberAmt,
      alive: killAge < 0,
      reaction: killAge < 0 && fallAge < 0 ? reactions.sample(i,t) : null,
      marked: killAge >= 0 && !!s.marked,
      attention: bearingAt(s.stirCue, t, yaw),
      visible,
    };
  }

  /** Query exact handoff transform & palette at promotion time for a full-actor takeover. */
  function handoffPose(actorId) {
    const m = handoffMembers.find((x) => x.promoteActor === actorId);
    if (!m) return null;
    const ev = evalMember(m.idx, Math.max(0, m.promoteAt - 0.02));
    return {
      crowdId: m.crowdId,
      memberIdx: m.idx,
      localIdx: m.localIdx,
      look: m.actorLook ? { ...m.actorLook } : m.outfit ? memberLook(m) : m.living ? null : {
        ...zombieLook(variantIndex(m, STREET_CUTS), m.shirt), zMouth:variantIndex(m, STREET_CUTS), trousers: m.trousers, shoes: "#3d3129", height: m.height,
      },
      at: m.promoteAt,
      x: ev.x,
      y: ev.y,
      z: ev.z,
      yaw: ev.yaw,
      shirt: m.shirt,
      trousers: m.trousers,
      skin: m.skin,
      height: m.height,
    };
  }

  /** Pure seek-safe mound summary query at time t. */
  function moundState(crowdId, t) {
    const mi = crowdMoundIdx.get(crowdId);
    if (mi == null) return null;
    const mf = mounds[mi];
    const { f0, f1, k } = bakeTick(t, duration, frames);
    return {
      peakHeight: mf.peakArr[f0] + (mf.peakArr[f1] - mf.peakArr[f0]) * k,
      baseCount: mf.baseCountArr[f0],
      climbCount: mf.climbCountArr[f0],
      topCount: mf.topCountArr[f0],
      maxHeight: mf.maxHeight,
    };
  }

  /** Pure seek-safe door pressure query at time t. */
  function doorState(doorId, t) {
    const door = doors.get(doorId);
    const pArr = doorPress.get(doorId);
    const cArr = doorCounts.get(doorId);
    if (!door || !pArr) return null;
    const { f0, f1, k } = bakeTick(t, duration, frames);
    const pressure = pArr[f0] + (pArr[f1] - pArr[f0]) * k;
    const count = cArr[f0];
    const broken = door.brokenAt != null && t >= door.brokenAt;
    // Bow / rattle curves derived deterministically from t & pressure
    const surge = pressure > 0 ? Math.min(1, pressure / 5.0) : 0;
    const rattle = !broken && surge > 0 ? Math.sin(t * 21.0) * 0.025 * surge + Math.sin(t * 33.7) * 0.015 * surge : 0;
    const bow = !broken && surge > 0 ? surge * 0.09 + Math.max(0, Math.sin(t * 6.8)) * 0.045 * surge : 0;
    return {
      pressure,
      count,
      rattle,
      bow,
      brokenAt: door.brokenAt,
      broken,
      openAge: broken ? t - door.brokenAt : -1,
    };
  }

  /** List of burning crowd members for fx-scene.js (zero bone anchors used). */
  function burners() {
    const out = [];
    for (let i = 0; i < N; i++) {
      const s = st[i], m = members[i];
      if (s.burnAt == null) continue;
      out.push({
        idx: i,
        seed: m.seed,
        t: s.burnAt,
        killAt: s.killAt,
        dur: 8.0,
        posAt: (tt) => {
          const ev = evalMember(i, tt);
          const y = ev.y + (ev.killAge >= 0 ? Math.max(0.18, 0.95 - Math.min(1, ev.killAge / 0.55) * 0.77) : 0.95 * m.height);
          return [ev.x, y, ev.z];
        },
      });
    }
    return out;
  }

  return {
    specs,
    members,
    count: N,
    duration,
    doors,
    mounds,
    vehicleHits,
    impacts,
    evalMember,
    handoffPose,
    doorState,
    moundState,
    burners,
  };
}
