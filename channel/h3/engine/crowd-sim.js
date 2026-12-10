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
 * Pre-bakes a lightweight 10 Hz timeline for all `scene.crowds[]` zombies so:
 *   - Frame evaluation `evalMember(sim, i, t)` is O(1) and 100% seek-safe (zero state carried across frames).
 *   - Anti-overlap capsule separation + tangential slip prevents clumping/stacking.
 *   - Solid world colliders & closed doors block movement; pushing crowds rattle/bow doors and can burst them open.
 *   - Integrates with `fireAreas` (flee on ignition, mass burn + crumple + char on contact), explosions, and collapses.
 */

export const CROWD_SIM_HZ = 10;
const AGENT_RADIUS = 0.23;
const CELL_SIZE = 0.85;
const ZOMBIE_PACES = new Set(["z_wander", "z_shamble", "z_chase", "z_run", "wander", "shamble", "chase", "run"]);

// State codes packed into Uint8Array per frame
export const CS_IDLE = 0;
export const CS_SHAMBLE = 1;
export const CS_CHASE = 2;
export const CS_BANG = 3;
export const CS_FLEE = 4;
export const CS_BURN = 5;
export const CS_DEAD = 6;
export const CS_FALL = 7;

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

function speedForPace(pace, height = 1) {
  const k = 1.0; // standard scale k
  if (pace === "z_shamble" || pace === "shamble") return 0.62 * height;
  if (pace === "z_run" || pace === "run") return 2.85 * height;
  if (pace === "z_wander" || pace === "wander") return paceSpeed("z_wander") * k * height;
  if (pace === "z_chase" || pace === "chase") return paceSpeed("z_chase") * k * height;
  return paceSpeed("z_chase") * k * height;
}

/** Extract solid AABBs and interactive door descriptors from world.prefabs + city colliders. */
function extractObstacles(world) {
  const solids = [];
  const doors = new Map();

  for (const sp of world.prefabs || []) {
    if (!sp) continue;
    if (sp.type === "wall_box" && sp.collider && Array.isArray(sp.pos) && Array.isArray(sp.size)) {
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
          solids.push({ id: sp.id, minX: cx - sx * 0.5, maxX: cx + sx * 0.5, minZ: cz - sz * 0.5, maxZ: cz + sz * 0.5 });
        };
        let left = -L * 0.5;
        for (const o of ops) {
          addPart((left + (o.x - o.w * 0.5)) * 0.5, o.x - o.w * 0.5 - left, 0, H);
          if (o.y > 0.25) addPart(o.x, o.w, 0, o.y);
          left = o.x + o.w * 0.5;
        }
        addPart((left + L * 0.5) * 0.5, L * 0.5 - left, 0, H);
      } else if (sp.pos[1] - sp.size[1] * 0.5 < 1.8) {
        solids.push({
          id: sp.id,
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
    } else if (sp.type === "gym_double_doors") {
      const id = sp.id || "gym_doors";
      const [gx, , gz] = sp.pos;
      const rot = sp.rotY ?? 0;
      const hw = (sp.width ?? 2.4) * 0.5;
      const hd = 0.22;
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
      const oriented = sp.type === "hinged_door" && Boolean(sp.pos || sp.rotY != null || sp.wall);
      const WALL_ROTY = { back: 0, front: Math.PI, left: Math.PI * 0.5, right: -Math.PI * 0.5 };
      const rot = oriented ? (sp.rotY ?? WALL_ROTY[sp.wall] ?? 0) : 0;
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

  return { solids, doors };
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

function insideAnySolid(solids, x, z, pad = AGENT_RADIUS) {
  for (const s of solids) {
    if (x >= s.minX - pad && x <= s.maxX + pad && z >= s.minZ - pad && z <= s.maxZ + pad) return true;
  }
  return false;
}

/** Generate deterministic non-overlapping spawn points from a crowd spawn specification. */
function generateMembers(crowd, idxOffset, solids, rnd) {
  const defaultShirts = ["#5e676d", "#4f5d70", "#725056", "#5f6b52", "#686258", "#47525e"];
  const defaultTrousers = ["#2d3548", "#2f3238", "#3a3530", "#262b30"];
  const defaultSkins = ["#8a9c7c", "#7d9070", "#94a486", "#75876b"];
  const pal = crowd.palette || {};
  const shirts = pal.shirts || defaultShirts;
  const trousers = pal.trousers || defaultTrousers;
  const skins = pal.skins || defaultSkins;

  const spacing = crowd.spacing ?? crowd.spawn?.spacing ?? 0.56;
  const pace = crowd.pace || "z_chase";
  const count = Array.isArray(crowd.members) ? crowd.members.length : Math.max(1, Number(crowd.count) || 12);
  const out = [];

  const makeMember = (i, x, z, yaw, ov = {}) => {
    const height = ov.height ?? (0.94 + rnd() * 0.12);
    const baseSpeed = ov.speed ?? crowd.speed ?? speedForPace(ov.pace || pace, height);
    return {
      idx: idxOffset + i,
      crowdId: crowd.id,
      seed: rnd(),
      sidePref: rnd() < 0.5 ? 1 : -1,
      height,
      speed: baseSpeed * (0.9 + rnd() * 0.2),
      pace: ov.pace || pace,
      shirt: ov.shirt || shirts[Math.floor(rnd() * shirts.length)],
      trousers: ov.trousers || trousers[Math.floor(rnd() * trousers.length)],
      skin: ov.skin || skins[Math.floor(rnd() * skins.length)],
      x0: x,
      z0: z,
      yaw0: yaw ?? (rnd() * Math.PI * 2 - Math.PI),
      fearless: !!(ov.fearless ?? crowd.fearless),
      fireproof: !!(ov.fireproof ?? crowd.fireproof),
      fleeFire: crowd.fleeFire !== false,
      burnable: crowd.burnable !== false,
      pushPower: crowd.pushPower ?? 1.0,
      t0: ov.t0 ?? crowd.t0 ?? 0,
    };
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
    for (let k = 0; k < 36; k++) {
      const [px, pz] = samplePt();
      if (insideAnySolid(solids, px, pz, AGENT_RADIUS + 0.04)) continue;
      let md = Infinity;
      for (const p of out) {
        const d = Math.hypot(px - p.x0, pz - p.z0);
        if (d < md) md = d;
      }
      if (md >= spacing) {
        best = [px, pz];
        break;
      }
      if (md > bestMinD) {
        bestMinD = md;
        best = [px, pz];
      }
    }
    const [fx, fz] = best || samplePt();
    out.push(makeMember(i, fx, fz, crowd.yaw, {}));
  }
  return out;
}

function resolveTarget(crowd, t, actorPosFn, doors) {
  let tgt = crowd.target;
  let pace = crowd.pace || "z_chase";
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
  if (!tgt) return { pt: null, pace };
  if (Array.isArray(tgt)) return { pt: tgt, pace };
  if (tgt.actor && actorPosFn) {
    const p = actorPosFn(tgt.actor, t);
    return { pt: p ? [p.x, p.z] : null, pace };
  }
  if (tgt.door && doors.has(tgt.door)) {
    const d = doors.get(tgt.door);
    return { pt: [d.cx, d.cz], pace };
  }
  return { pt: null, pace };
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

/**
 * Compile and bake all `scene.crowds[]` deterministically.
 */
export function compileCrowds({ sceneSpec, world, actorPosFn = null, rootOf = null }) {
  const specs = sceneSpec?.crowds;
  if (!Array.isArray(specs) || !specs.length) return null;

  const duration = Number(sceneSpec.duration) || 30;
  const frames = Math.max(2, Math.ceil(duration * CROWD_SIM_HZ) + 1);
  const dt = 1 / CROWD_SIM_HZ;
  const { solids, doors } = extractObstacles(world || {});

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
  specs.forEach((cr, ci) => {
    const rnd = makeRng((cr.seed ?? 101) + ci * 997);
    const list = generateMembers(cr, members.length, solids, rnd);
    for (const m of list) m.crowdSpec = cr;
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
  const zArr = new Float32Array(frames * N);
  const yawArr = new Float32Array(frames * N);
  const stateArr = new Uint8Array(frames * N);
  const phaseArr = new Float32Array(frames * N);

  // Per-door pressure timeline (frames)
  const doorIds = [...doors.keys()];
  const doorPress = new Map(doorIds.map((id) => [id, new Float32Array(frames)]));
  const doorCounts = new Map(doorIds.map((id) => [id, new Uint16Array(frames)]));
  const doorHold = new Map(doorIds.map((id) => [id, 0]));

  // Live baking state per member
  const st = members.map((m) => ({
    x: m.x0,
    z: m.z0,
    yaw: m.yaw0 ?? 0,
    phase: m.seed * 6.283,
    state: CS_IDLE,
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
  }));

  const grid = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;
  const namedActorIds = Object.keys(sceneSpec.actors || {});

  for (let f = 0; f < frames; f++) {
    const t = f * dt;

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
        const ax = ck.at[0], az = ck.at.length >= 3 ? ck.at[2] : ck.at[1], r = ck.r ?? 1.5;
        let dropped = 0;
        for (let i = 0; i < N; i++) {
          const s = st[i], m = members[i];
          if (ck.crowdId && m.crowdId !== ck.crowdId) continue;
          if (s.killAt != null) continue;
          const dx = s.x - ax, dz = s.z - az;
          if (Math.hypot(dx, dz) <= r) {
            s.killAt = t;
            s.fallKind = ck.fall || "back";
            s.fallYaw = ck.from ? Math.atan2(ck.from[0] - s.x, ck.from[1] - s.z) : Math.atan2(-dx, -dz);
            dropped++;
            if (ck.count && dropped >= ck.count) break;
          }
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
          }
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

    // 2) Update movement / desired step for each active member
    for (let i = 0; i < N; i++) {
      const s = st[i], m = members[i];
      if (s.killAt != null && t >= s.killAt) {
        s.state = CS_DEAD;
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
        } else {
          s.state = CS_FALL;
          continue;
        }
      }
      if (t < m.t0) {
        s.state = CS_IDLE;
        continue;
      }

      if (s.burnAt != null) {
        // Stagger forward on fire before crumpling
        s.state = CS_BURN;
        const sp = 0.55 * m.height;
        s.x += Math.sin(s.yaw) * sp * dt;
        s.z += Math.cos(s.yaw) * sp * dt;
        s.phase += sp * dt * 2.2;
        continue;
      }

      if (t < s.fleeUntil) {
        s.state = CS_FLEE;
        const sp = m.speed * 0.92;
        const ty = Math.atan2(s.fleeDir[0], s.fleeDir[1]);
        s.yaw = lerpAngle(s.yaw, ty, Math.min(1, dt * 6));
        s.x += s.fleeDir[0] * sp * dt;
        s.z += s.fleeDir[1] * sp * dt;
        s.phase += (sp / 0.85) * dt;
        continue;
      }

      const { pt, pace } = resolveTarget(m.crowdSpec, t, actorPosFn, doors);
      if (!pt) {
        s.state = CS_IDLE;
        continue;
      }
      const dx = pt[0] - s.x, dz = pt[1] - s.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        s.state = CS_IDLE;
        continue;
      }

      const vx = dx / dist, vz = dz / dist;
      const stepSpeed = (pace !== m.pace ? speedForPace(pace, m.height) : m.speed);
      s.state = pace === "z_shamble" || pace === "z_wander" ? CS_SHAMBLE : CS_CHASE;
      const ty = Math.atan2(vx, vz);
      s.yaw = lerpAngle(s.yaw, ty, Math.min(1, dt * 7));
      s.x += vx * stepSpeed * dt;
      s.z += vz * stepSpeed * dt;
      s.phase += (stepSpeed / (s.state === CS_SHAMBLE ? 0.8 : 1.28)) * dt;
    }

    // 3) Iterative separation + solid/door constraint solver (4 passes prevents doorway pile-ups / overlaps)
    const minDist = AGENT_RADIUS * 2.0;
    const isDoorOpen = (door) => (door.openAt != null && t >= door.openAt) || (door.brokenAt != null && t >= door.brokenAt);
    const doorHits = new Uint8Array(N);
    const doorPressedBy = doorIds.map(() => new Uint8Array(N));

    for (let iter = 0; iter < 6; iter++) {
      grid.clear();
      for (let i = 0; i < N; i++) {
        const s = st[i];
        if (s.state === CS_DEAD || s.state === CS_FALL) continue;
        const cx = Math.floor(s.x / CELL_SIZE), cz = Math.floor(s.z / CELL_SIZE);
        const k = cellKey(cx, cz);
        let b = grid.get(k);
        if (!b) { b = []; grid.set(k, b); }
        b.push(i);
      }

      for (let i = 0; i < N; i++) {
        const A = st[i];
        if (A.state === CS_DEAD || A.state === CS_FALL) continue;
        const cx = Math.floor(A.x / CELL_SIZE), cz = Math.floor(A.z / CELL_SIZE);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const list = grid.get(cellKey(cx + ox, cz + oz));
            if (!list) continue;
            for (const j of list) {
              if (j <= i) continue;
              const B = st[j];
              const dx = B.x - A.x, dz = B.z - A.z;
              const d = Math.hypot(dx, dz);
              if (d < minDist) {
                const a = i * 1.7 + j * 0.9;
                const nx = d > 1e-4 ? dx / d : Math.cos(a);
                const nz = d > 1e-4 ? dz / d : Math.sin(a);
                const push = (minDist - d) * 0.52;
                const slip = iter === 0 ? push * 0.2 * members[i].sidePref : 0;
                A.x -= nx * push - nz * slip;
                A.z -= nz * push + nx * slip;
                B.x += nx * push - nz * slip;
                B.z += nz * push + nx * slip;
              }
            }
          }
        }
      }

      // Separate from named cast actors
      if (actorPosFn) {
        for (const aid of namedActorIds) {
          const ap = actorPosFn(aid, t);
          if (!ap) continue;
          for (let i = 0; i < N; i++) {
            const s = st[i];
            if (s.state === CS_DEAD || s.state === CS_FALL) continue;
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

      // Doors + solids
      for (let di = 0; di < doorIds.length; di++) {
        const door = doors.get(doorIds[di]);
        if (isDoorOpen(door)) continue;
        for (let i = 0; i < N; i++) {
          const s = st[i];
          if (s.state === CS_DEAD || s.state === CS_FALL) continue;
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
        const s = st[i];
        if (s.state === CS_DEAD || s.state === CS_FALL) continue;
        for (const box of solids) {
          pushOutOfBox(s, box.minX, box.maxX, box.minZ, box.maxZ, AGENT_RADIUS);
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

    // 5) Write baked sample row
    const row = f * N;
    for (let i = 0; i < N; i++) {
      const s = st[i];
      xArr[row + i] = s.x;
      zArr[row + i] = s.z;
      yawArr[row + i] = s.yaw;
      stateArr[row + i] = s.state;
      phaseArr[row + i] = s.phase;
    }
  }

  /** Pure seek-safe member query at time t. */
  function evalMember(i, t) {
    const m = members[i];
    const s = st[i];
    const tc = clamp(t, 0, duration);
    const fu = tc * CROWD_SIM_HZ;
    const f0 = Math.min(frames - 1, Math.floor(fu));
    const f1 = Math.min(frames - 1, f0 + 1);
    const k = fu - f0;
    const i0 = f0 * N + i, i1 = f1 * N + i;

    const x = xArr[i0] + (xArr[i1] - xArr[i0]) * k;
    const z = zArr[i0] + (zArr[i1] - zArr[i0]) * k;
    const yaw = lerpAngle(yawArr[i0], yawArr[i1], k);
    const state = stateArr[i0];
    const phase = phaseArr[i0] + (phaseArr[i1] - phaseArr[i0]) * k;

    const burnAge = s.burnAt != null && t >= s.burnAt ? t - s.burnAt : -1;
    const killAge = s.killAt != null && t >= s.killAt ? t - s.killAt : -1;
    const fallAge = s.fallAt != null && t >= s.fallAt && (s.getupAt == null || t < s.getupAt) ? t - s.fallAt : -1;

    // Char and ember levels matching fx-scene.js charMaterials
    const charAmt = burnAge >= 0 ? Math.min(1, burnAge / 1.6) * 0.72 : 0;
    const burnDur = 8.0;
    const emberAmt = burnAge >= 0
      ? Math.min(1, burnAge / 0.4) * (0.12 + 0.88 * Math.exp(-burnAge / (burnDur * 0.35))) * (0.75 + 0.25 * Math.sin(t * 11.3 + m.seed * 17))
      : 0;

    return {
      x,
      z,
      yaw,
      state,
      phase,
      burnAge,
      killAge,
      fallAge,
      fallKind: s.fallKind,
      fallYaw: s.fallYaw,
      charAmt,
      emberAmt,
      alive: killAge < 0,
      visible: true,
    };
  }

  /** Pure seek-safe door pressure query at time t. */
  function doorState(doorId, t) {
    const door = doors.get(doorId);
    const pArr = doorPress.get(doorId);
    const cArr = doorCounts.get(doorId);
    if (!door || !pArr) return null;
    const tc = clamp(t, 0, duration);
    const fu = tc * CROWD_SIM_HZ;
    const f0 = Math.min(frames - 1, Math.floor(fu));
    const f1 = Math.min(frames - 1, f0 + 1);
    const k = fu - f0;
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
          const y = ev.killAge >= 0 ? Math.max(0.18, 0.95 - Math.min(1, ev.killAge / 0.55) * 0.77) : 0.95 * m.height;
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
    vehicleHits,
    evalMember,
    doorState,
    burners,
  };
}
