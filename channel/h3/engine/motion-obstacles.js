import { doorTiming } from "./motion-doors.js";

// The same physical partitions govern crowd movement and sound-driven approaches.
export const AGENT_RADIUS = 0.23;

// Only the initial, flat, stationary leaf has a known contact surface. Passage
// clearance comes later than the first movement, even for a crack in the door.
function scratchSurface(sp) {
  if (sp.type !== "hinged_door" || !sp.pos || sp.glass || sp.crowdBreak ||
      sp.collider === false || sp.open || sp.baseAngle || sp.openAnim?.baseAngle ||
      ![undefined,"locked","closed"].includes(sp.state)) return null;
  return { halfDepth:(sp.thickness ?? .08)/2, bottom:sp.pos[1], height:sp.height ?? 2.24,
    until:Math.min(sp.openAnim?.openStart ?? Infinity,sp.openAt ?? Infinity,
      sp.swing?.openAt ?? Infinity,sp.breakAt ?? Infinity,
      sp.venueDoors?.find(e => e.op === "open")?.t0 ?? Infinity) };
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
          if (o.y > 0.25 || (o.h != null && o.h + (o.y ?? 0) < 1.75)) addPart(o.x, o.w, 0, H);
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
        ...doorTiming(sp),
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
        surface: scratchSurface(sp),
        ...doorTiming(sp),
        breakThreshold: sp.crowdBreak?.threshold ?? null,
        breakHold: sp.crowdBreak?.hold ?? 3.0,
        brokenAt: sp.state === "broken" ? 0 : (sp.breakAt ?? null),
      });
    }
  }

  return { solids, doors, openings };
}

/** Check if segment (ax,az)->(bx,bz) crosses an axis-aligned solid AABB. */
export function segmentHitsSolid(ax, az, bx, bz, solids, pad = AGENT_RADIUS, trim = .02) {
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
    if (t0 <= t1 && t1 > trim && t0 < 1-trim) return true;
  }
  return false;
}
