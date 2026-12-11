// H3 wave 6e (2026-12-10): what the dead at a car and the riders of a moving one touch — measured from the City Kit model's
// own meshes when its geometry is built (vehicle-geo.js geoFromModel calls `measureGlass`; nothing else reads it):
//
//   geo.glass.windows["door_fl"]  the side window of a door, as it hangs shut (door-local = model frame, turned with the
//                                 door's joint by the user): bottom edge (the sill) y / x of its OUTER face, top edge y / x
//                                 (the pane leans in toward the roof), z range at the bottom; `glass: false` = no pane
//                                 drawn (a wrecked / burnt car: the window is open — an arm goes through)
//   geo.glass.windscreen          the front pane on the body: bottom (z, y), top (z, y), half width, its outward normal
//   geo.glass.hood                the bonnet's top: back edge (z0, y0) by its hinge, front (z1, y1), half width
//   geo.glass.poles               standing grab poles (a city bus: the yellow stanchions) [{ x, z, y0, y1 }]
//
// Model frame (vehicle-geo.js): tyres on y = 0, nose to +z, +x = the vehicle's left. All in model metres (before the
// vehicle's scale). A model without a part gives null for it.
const GLASS = /^glass/;

function boxOf(pos, keep = () => true) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  let n = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const p = [pos[i], pos[i + 1], pos[i + 2]];
    if (!keep(p)) continue;
    n++;
    for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  }
  return n ? { mn, mx, n } : null;
}
const glassPos = (slots, keepN = null) => {
  const out = [];
  for (const [slot, m] of Object.entries(slots)) {
    if (!GLASS.test(slot)) continue;
    for (let i = 0; i < m.pos.length; i += 3) if (!keepN || keepN(m.nrm[i], m.nrm[i + 1], m.nrm[i + 2])) out.push(m.pos[i], m.pos[i + 1], m.pos[i + 2]);
  }
  return out;
};

/** The parts of one built model `r` the 6e moves need (see the header). */
export function measureGlass(r, meshBySlotN, geo, params = {}) {
  const st = params.state || "clean";
  const broken = st === "wrecked" || st === "burnt";
  const out = { windows: {}, windscreen: null, hood: null, poles: [] };
  // --- side windows: the glass on each door joint (its outer face: the points farthest out at the bottom / the top)
  for (const [name, d] of Object.entries(geo.doors || {})) {
    const pos = glassPos(meshBySlotN(r, name));
    const B = pos.length ? boxOf(pos) : null;
    const s = d.side;
    if (!B || broken) {
      // (no pane: the opening is still there — above the door panel, up to the frame; the sill from the panel's top)
      const belt = d.yMin + (d.yMax - d.yMin) * 0.54;
      const za = d.pivot[2] + d.along[1] * d.len * 0.08, zb = d.pivot[2] + d.along[1] * d.len * 0.92;
      out.windows[name] = { glass: false, side: s, yBot: belt, yTop: d.yMax - 0.04, xBot: d.innerX + s * 0.1, xTop: d.innerX + s * 0.02, z0: Math.min(za, zb), z1: Math.max(za, zb) };
      continue;
    }
    const yBot = B.mn[1], yTop = B.mx[1], h = yTop - yBot;
    const outer = (lo, hi) => { const b = boxOf(pos, (p) => p[1] >= lo && p[1] <= hi); return b ? (s > 0 ? b.mx[0] : b.mn[0]) : null; };
    const zs = boxOf(pos, (p) => p[1] <= yBot + h * 0.15) || B;
    out.windows[name] = { glass: true, side: s, yBot, yTop, xBot: outer(yBot, yBot + h * 0.12), xTop: outer(yTop - h * 0.12, yTop), z0: zs.mn[2], z1: zs.mx[2] };
  }
  // --- the body's glass: the windscreen = the front pane across the middle (side quarter-lights stay out: |x| near the side)
  const body = meshBySlotN(r, null);
  // (faces that look forward / up — not the side windows, whose faces look out along x)
  const bpos = glassPos(body, (nx, ny, nz) => Math.abs(nx) < 0.5 && nz > 0.2);
  if (bpos.length && !broken) {
    // (the front-most pane, and whatever such glass lies within a metre behind its bottom edge;
    //  on helicopters with lower chin panes ahead of the upper canopy, prefer the taller upper canopy when chin is low)
    const C = boxOf(bpos);
    const zMax = C ? C.mx[2] : -Infinity;
    const beltRef = geo.anchors?.seat_driver?.pos?.[1] != null ? geo.anchors.seat_driver.pos[1] + 0.25 : null;
    const upperPos = beltRef != null
      ? (() => {
          const up = [];
          for (let i = 0; i < bpos.length; i += 3) if (bpos[i + 1] >= beltRef) up.push(bpos[i], bpos[i + 1], bpos[i + 2]);
          return up;
        })()
      : [];
    const usePos = upperPos.length >= 18 ? upperPos : bpos;
    const U = boxOf(usePos);
    const uzMax = U ? U.mx[2] : zMax;
    const inWs = (p) => p[2] > uzMax - 1.15;
    const W = U && boxOf(usePos, inWs);
    if (W && W.mx[1] - W.mn[1] > 0.2) {
      const bot = boxOf(usePos, (p) => inWs(p) && p[1] <= W.mn[1] + 0.04);
      const top = boxOf(usePos, (p) => inWs(p) && p[1] >= W.mx[1] - 0.04);
      const wide = boxOf(usePos, (p) => p[2] > W.mn[2] - 0.02 && p[2] < W.mx[2] + 0.02 && p[1] > W.mn[1] - 0.02 && p[1] < W.mx[1] + 0.02 && Math.abs(p[0]) < geo.halfW - 0.12);
      if (bot && top) {
        const zb = bot.mx[2], yb = W.mn[1], zt = top.mn[2], yt = W.mx[1];
        const dz = zt - zb, dy = yt - yb, l = Math.hypot(dz, dy) || 1;
        // (the outward normal: up and forward, ⟂ the pane in the y-z plane)
        out.windscreen = { zBot: zb, yBot: yb, zTop: zt, yTop: yt, halfW: wide ? Math.min(wide.mx[0], -wide.mn[0]) : 0.5, n: [0, -dz / l, dy / l].map((v) => +v.toFixed(4)) };
        if (out.windscreen.n[2] < 0) out.windscreen.n = out.windscreen.n.map((v) => -v);
      }
    }
  }
  // --- the bonnet: the `hood` joint's mesh, its top (the highest points at the back edge / the front)
  const hj = r.joints.find((j) => j.name === "hood");
  if (hj) {
    const hp = [];
    for (const m of Object.values(meshBySlotN(r, "hood"))) for (let i = 0; i < m.pos.length; i++) hp.push(m.pos[i]);
    const H = boxOf(hp);
    if (H) {
      const z0 = H.mn[2], z1 = H.mx[2];
      const back = boxOf(hp, (p) => p[2] <= z0 + 0.12), front = boxOf(hp, (p) => p[2] >= z1 - 0.12);
      out.hood = { z0, y0: back ? back.mx[1] : H.mx[1], z1, y1: front ? front.mx[1] : H.mx[1], halfW: Math.min(H.mx[0], -H.mn[0]) };
    }
  }
  // --- standing grab poles (a bus's stanchions: thin vertical yellow limbs from the floor to the roof)
  const poleSlot = Object.entries(body).find(([slot]) => slot === "plastic_yellow");
  if (poleSlot) {
    const cells = new Map();
    const p = poleSlot[1].pos;
    for (let i = 0; i < p.length; i += 3) {
      const key = `${Math.round(p[i] / 0.08)},${Math.round(p[i + 2] / 0.08)}`;
      const c = cells.get(key) || cells.set(key, { x: 0, z: 0, n: 0, y0: Infinity, y1: -Infinity }).get(key);
      c.x += p[i]; c.z += p[i + 2]; c.n++; c.y0 = Math.min(c.y0, p[i + 1]); c.y1 = Math.max(c.y1, p[i + 1]);
    }
    for (const c of cells.values()) {
      if (c.y1 - c.y0 < 1.2) continue;
      const x = c.x / c.n, z = c.z / c.n, near = out.poles.find((q) => Math.hypot(q.x - x, q.z - z) < 0.12);
      if (near) continue; // (one pole whose vertices fell into two cells)
      out.poles.push({ x: +x.toFixed(3), z: +z.toFixed(3), y0: +c.y0.toFixed(3), y1: +c.y1.toFixed(3) });
    }
    out.poles.sort((a, b) => b.z - a.z || a.x - b.x);
  }
  return out;
}

/** The window opening's outer face at height y (model metres): x of the pane's outer face there. */
export function windowX(w, y) {
  const k = Math.min(1, Math.max(0, (y - w.yBot) / Math.max(1e-6, w.yTop - w.yBot)));
  return w.xBot + (w.xTop - w.xBot) * k;
}
/** The bonnet's top at z. */
export function hoodY(h, z) {
  const k = Math.min(1, Math.max(0, (z - h.z0) / Math.max(1e-6, h.z1 - h.z0)));
  return h.y0 + (h.y1 - h.y0) * k;
}
