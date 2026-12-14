/**
 * W6 Tunnels (docs/tunnels-and-chains.md §2): road, rail and metro tunnels, portals, approach cuts, interior bores,
 * emergency walkways, track/road surfaces, tunnel lights and colliders. Pure geometry — flat triangle arrays per slot,
 * turned into meshes by city-ground.js.
 *
 *   const KT = createTunnels({ layout, O, raw, heightAt, waterAt, farReach })
 *   KT.groundAt(x, z)       → deformed ground height in approach cuts / portal brows (else null)
 *   KT.skipBaseTri(a, b, c) → true for base-lattice triangles inside a portal mouth opening
 *   KT.walkAt(x, z, yHint?) → approach or tunnel floor/walk height, or null
 *   KT.tunnelAt(x, z)       → { id, kind, floorY, walkY, ceilingY, s, len } inside tunnel corridor, else null
 *   KT.meshes               → { concrete, asphalt, sidewalk, metal_dark, stone, lamp_glow, steel, sleeper }
 *   KT.stretches            → road stretches covered by underground bores (cut from surface streets by city-streets.js)
 *   KT.colliders · KT.spots · KT.stats
 */


const mix = (a, b, k) => a + (b - a) * k;
const n2 = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

export function createTunnels({ layout, O = [0, 0], raw, heightAt, waterAt, farReach = 3000 }) {
  const meshes = { concrete: [], asphalt: [], sidewalk: [], metal_dark: [], stone: [], lamp_glow: [], steel: [], sleeper: [] };
  const colliders = [], stretches = [], spots = [], walks = [], tunnels = [];
  const stats = { count: 0, road: 0, rail: 0, metro: 0, portals: 0 };

  const rawTunnels = [];
  const [W, D] = layout.size_m || [1600, 1200];
  const inReach = (pts) => pts.some(([x, z]) => Math.abs(x) <= W / 2 + farReach && Math.abs(z) <= D / 2 + farReach);

  // 1. Collect atlas tunnels (terrain.tunnels) & explicit layout.tunnels
  for (const t of layout.terrain?.tunnels || []) {
    if (!t.line || t.line.length < 2) continue;
    const line = t.line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]);
    if (!inReach(line)) continue;
    const carries = t.carries || [];
    const kind = carries.includes("metro") ? "metro" : carries.includes("rail") ? "rail" : "road";
    rawTunnels.push({ id: t.id, name: t.name || t.id, kind, line, atlas: true });
  }
  for (const t of layout.tunnels || []) {
    if (!t.line || t.line.length < 2) continue;
    rawTunnels.push({ ...t, kind: t.kind || "road", atlas: false });
  }

  // Geometry helpers
  const pushTri = (slot, A, B, C, nHint = null) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-12) return;
    const arr = meshes[slot] || meshes.concrete;
    if (nHint && cx * nHint[0] + cy * nHint[1] + cz * nHint[2] < 0) arr.push(...A, ...C, ...B);
    else arr.push(...A, ...B, ...C);
  };
  const pushQuad = (slot, A, B, C, D, nHint = null) => {
    pushTri(slot, A, B, C, nHint);
    pushTri(slot, A, C, D, nHint);
  };
  const box = (slot, cx, y0, cz, sx, sy, sz, dir = [1, 0]) => {
    const n = [-dir[1], dir[0]];
    const hx = sx / 2, hz = sz / 2;
    const P = (u, y, v) => [cx + dir[0] * u + n[0] * v, y, cz + dir[1] * u + n[1] * v];
    const b0 = P(-hx, y0, -hz), b1 = P(hx, y0, -hz), b2 = P(hx, y0, hz), b3 = P(-hx, y0, hz);
    const t0 = P(-hx, y0 + sy, -hz), t1 = P(hx, y0 + sy, -hz), t2 = P(hx, y0 + sy, hz), t3 = P(-hx, y0 + sy, hz);
    pushQuad(slot, b0, b1, b2, b3, [0, -1, 0]);
    pushQuad(slot, t0, t3, t2, t1, [0, 1, 0]);
    pushQuad(slot, b0, b1, t1, t0, [-n[0], 0, -n[1]]);
    pushQuad(slot, b2, b3, t3, t2, [n[0], 0, n[1]]);
    pushQuad(slot, b1, b2, t2, t1, [dir[0], 0, dir[1]]);
    pushQuad(slot, b3, b0, t0, t3, [-dir[0], 0, -dir[1]]);
  };

  // Match atlas road tunnels to layout roads
  const matchRoad = (line) => {
    let best = null, bestHits = 0;
    for (const r of layout.roads || []) {
      if (!r.line || r.line.length < 2) continue;
      let hits = 0;
      for (const p of line) {
        let md = Infinity;
        for (let i = 0; i < r.line.length - 1; i++) {
          const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
          md = Math.min(md, Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u));
        }
        if (md < 90) hits++;
      }
      if (hits >= 1 && (hits > bestHits || (hits === bestHits && (!best || r.w > best.w)))) {
        best = r; bestHits = hits;
      }
    }
    return best;
  };

  const densify = (line, step = 16) => {
    const out = [line[0]];
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(l / step));
      for (let k = 1; k <= n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
    }
    return out;
  };

  // Build each tunnel
  for (const spec of rawTunnels) {
    const matchedRoad = spec.road ? (layout.roads || []).find((r) => r.id === spec.road) : (spec.kind === "road" ? matchRoad(spec.line) : null);
    const roadW = spec.w ?? matchedRoad?.w ?? (spec.kind === "road" ? 13 : 9);
    const walkW = spec.kind === "road" ? Math.max(1.0, Math.min(2.2, matchedRoad?.walk || 1.4)) : 1.0;
    const roadHalf = spec.kind === "road" ? Math.max(3.5, roadW / 2 - (matchedRoad?.walk || 1.5)) : 2.6;
    const halfW = spec.kind === "road" ? roadHalf + walkW : (spec.bores === 2 ? 5.2 : 3.2);
    const clearH = spec.h ?? (spec.kind === "road" ? 5.6 : 5.8);
    const wallT = 0.75;
    const roofT = 0.85;
    const appLen = spec.approach ?? 36;

    const L = densify(spec.line, 18);
    const S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const totalLen = S.at(-1);
    if (totalLen < 24) continue;

    // Elevations along the tunnel bore
    const st = L.map((p, idx) => {
      const a = L[Math.max(0, idx - 1)], b = L[Math.min(L.length - 1, idx + 1)];
      const t = n2(b[0] - a[0], b[1] - a[1]), n = [-t[1], t[0]];
      const terr = heightAt(p[0], p[1]), w = waterAt(p[0], p[1]);
      return { x: p[0], z: p[1], s: S[idx], t, n, terr, w };
    });

    // Portal floor heights: either explicit or terrain height at portals, staying below intermediate terrain/water
    const yEndA = Array.isArray(spec.y) ? spec.y[0] : (typeof spec.y === "number" ? spec.y : (st[0].w ? Math.min(st[0].terr, st[0].w.level - clearH - 4) : st[0].terr));
    const yEndB = Array.isArray(spec.y) ? spec.y[1] : (typeof spec.y === "number" ? spec.y : (st.at(-1).w ? Math.min(st.at(-1).terr, st.at(-1).w.level - clearH - 4) : st.at(-1).terr));
    for (let idx = 0; idx < st.length; idx++) {
      const u = st[idx].s / totalLen;
      let y = mix(yEndA, yEndB, u);
      if (idx > 0 && idx < st.length - 1) {
        const cap = st[idx].w ? st[idx].w.level - clearH - 3.5 : st[idx].terr - clearH - 2.0;
        if (spec.submerged || st[idx].w) y = Math.min(y, cap);
      }
      st[idx].y = y;
    }

    const portalA = spec.portalA !== false && (!st[0].w || st[0].terr > st[0].w.level - 0.5);
    const portalB = spec.portalB !== false && (!st.at(-1).w || st.at(-1).terr > st.at(-1).w.level - 0.5);

    const T = {
      id: spec.id || `tunnel:${stats.count}`,
      name: spec.name || spec.id || "Tunnel",
      kind: spec.kind,
      roadId: matchedRoad?.id || spec.road || null,
      st,
      totalLen,
      halfW,
      roadHalf,
      walkW,
      clearH,
      appLen,
      portalA,
      portalB,
      approaches: [],
      mouths: [],
    };
    tunnels.push(T);
    stats.count++;
    stats[spec.kind] = (stats[spec.kind] || 0) + 1;

    const addWalk = (name, pts) => {
      const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[2]);
      walks.push({ name, pts, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], tunnelId: T.id });
    };

    // 2. Build bore interior segments
    for (let i = 0; i < st.length - 1; i++) {
      const A = st[i], B = st[i + 1];
      const P = (q, lat, dy) => [q.x + q.n[0] * lat, q.y + dy, q.z + q.n[1] * lat];
      const segLen = B.s - A.s;
      const archY = clearH;
      const shoulderY = clearH * 0.72;
      const archOff = halfW * 0.65;

      // Floor / road / ballast
      if (spec.kind === "road") {
        pushQuad("asphalt", P(A, -roadHalf, 0.02), P(A, roadHalf, 0.02), P(B, roadHalf, 0.02), P(B, -roadHalf, 0.02), [0, 1, 0]);
        pushQuad("concrete", P(A, -halfW - wallT, -0.35), P(A, halfW + wallT, -0.35), P(B, halfW + wallT, -0.35), P(B, -halfW - wallT, -0.35), [0, -1, 0]);
        addWalk("road", [P(A, -roadHalf, 0.02), P(A, roadHalf, 0.02), P(B, roadHalf, 0.02), P(B, -roadHalf, 0.02)]);
        for (const s of [-1, 1]) {
          const z0 = s < 0 ? -halfW : roadHalf, z1 = s < 0 ? -roadHalf : halfW;
          pushQuad("sidewalk", P(A, z0, 0.15), P(A, z1, 0.15), P(B, z1, 0.15), P(B, z0, 0.15), [0, 1, 0]);
          const kz = s * roadHalf;
          pushQuad("concrete", P(A, kz, 0.02), P(A, kz, 0.15), P(B, kz, 0.15), P(B, kz, 0.02), [-s * A.n[0], 0, -s * A.n[1]]);
          addWalk(s < 0 ? "walk_l" : "walk_r", [P(A, z0, 0.15), P(A, z1, 0.15), P(B, z1, 0.15), P(B, z0, 0.15)]);
        }
        // Centre dashed / edge markings (+0.035 over floor, 15 mm over asphalt)
        if (Math.floor(A.s / 8) % 2 === 0) {
          pushQuad("lamp_glow", P(A, -0.1, 0.038), P(A, 0.1, 0.038), P(B, 0.1, 0.038), P(B, -0.1, 0.038), [0, 1, 0]);
        }
      } else {
        // Rail / metro track bed
        pushQuad("concrete", P(A, -halfW, 0), P(A, halfW, 0), P(B, halfW, 0), P(B, -halfW, 0), [0, 1, 0]);
        pushQuad("sleeper", P(A, -1.65, 0.02), P(A, 1.65, 0.02), P(B, 1.65, 0.02), P(B, -1.65, 0.02), [0, 1, 0]);
        addWalk("road", [P(A, -halfW, 0.02), P(A, halfW, 0.02), P(B, halfW, 0.02), P(B, -halfW, 0.02)]);
        for (const s of [-1, 1]) {
          const rz = s * 0.72;
          pushQuad("steel", P(A, rz - 0.04, 0.12), P(A, rz + 0.04, 0.12), P(B, rz + 0.04, 0.12), P(B, rz - 0.04, 0.12), [0, 1, 0]);
          pushQuad("steel", P(A, rz + 0.04, 0.02), P(A, rz + 0.04, 0.12), P(B, rz + 0.04, 0.12), P(B, rz + 0.04, 0.02), [A.n[0], 0, A.n[1]]);
          pushQuad("steel", P(A, rz - 0.04, 0.12), P(A, rz - 0.04, 0.02), P(B, rz - 0.04, 0.02), P(B, rz - 0.04, 0.12), [-A.n[0], 0, -A.n[1]]);
        }
        if (spec.kind === "metro") {
          pushQuad("lamp_glow", P(A, 1.05, 0.14), P(A, 1.18, 0.14), P(B, 1.18, 0.14), P(B, 1.05, 0.14), [0, 1, 0]);
        }
        // Inspection catwalk on left side
        pushQuad("sidewalk", P(A, -halfW, 0.85), P(A, -halfW + 0.95, 0.85), P(B, -halfW + 0.95, 0.85), P(B, -halfW, 0.85), [0, 1, 0]);
        pushQuad("concrete", P(A, -halfW + 0.95, 0), P(A, -halfW + 0.95, 0.85), P(B, -halfW + 0.95, 0.85), P(B, -halfW + 0.95, 0), [A.n[0], 0, A.n[1]]);
        addWalk("walk_l", [P(A, -halfW, 0.85), P(A, -halfW + 0.95, 0.85), P(B, -halfW + 0.95, 0.85), P(B, -halfW, 0.85)]);
      }

      // Inner arch walls & ceiling + outer shell (double-walled so seen from inside & outside)
      for (const s of [-1, 1]) {
        const innerN = [-s * A.n[0], 0, -s * A.n[1]];
        // Side wall inner & outer
        pushQuad("concrete", P(A, s * halfW, 0), P(A, s * halfW, shoulderY), P(B, s * halfW, shoulderY), P(B, s * halfW, 0), innerN);
        pushQuad("concrete", P(A, s * (halfW + wallT), 0), P(A, s * (halfW + wallT), shoulderY + 0.4), P(B, s * (halfW + wallT), shoulderY + 0.4), P(B, s * (halfW + wallT), 0), [-innerN[0], 0, -innerN[1]]);
        // Haunch slope to crown
        pushQuad("concrete", P(A, s * halfW, shoulderY), P(A, s * archOff, archY), P(B, s * archOff, archY), P(B, s * halfW, shoulderY), [innerN[0], -0.4, innerN[1]]);
        pushQuad("concrete", P(A, s * (halfW + wallT), shoulderY + 0.4), P(A, s * (archOff + 0.4), archY + roofT), P(B, s * (archOff + 0.4), archY + roofT), P(B, s * (halfW + wallT), shoulderY + 0.4), [-innerN[0], 0.4, -innerN[1]]);
      }
      // Crown ceiling inner & outer
      pushQuad("concrete", P(A, -archOff, archY), P(A, archOff, archY), P(B, archOff, archY), P(B, -archOff, archY), [0, -1, 0]);
      pushQuad("concrete", P(A, -archOff - 0.4, archY + roofT), P(A, archOff + 0.4, archY + roofT), P(B, archOff + 0.4, archY + roofT), P(B, -archOff - 0.4, archY + roofT), [0, 1, 0]);

      // Structural ribs & tunnel lights every segment (~16–18 m)
      if (i % 2 === 0 && segLen > 2) {
        const xm = (A.x + B.x) / 2, zm = (A.z + B.z) / 2, ym = (A.y + B.y) / 2;
        box("metal_dark", xm, ym + archY - 0.14, zm, 2.8, 0.08, 0.45, A.t);
        box("lamp_glow", xm, ym + archY - 0.19, zm, 2.2, 0.05, 0.28, A.t);
      }

      // Wall & roof colliders (only near layout bounds)
      if (Math.hypot(A.x, A.z) <= farReach) {
        const cx = (A.x + B.x) / 2, cz = (A.z + B.z) / 2, ym = Math.min(A.y, B.y);
        const rot = Math.atan2(-A.t[1], A.t[0]);
        for (const s of [-1, 1]) {
          const wx = cx + A.n[0] * s * (halfW + wallT / 2), wz = cz + A.n[1] * s * (halfW + wallT / 2);
          colliders.push({ id: `${T.id}:wall:${i}:${s}`, model: "tunnel", kind: "solid", center: [+wx.toFixed(2), +wz.toFixed(2)], half: [segLen / 2, wallT / 2], rot, h: clearH + roofT, y0: +ym.toFixed(2) });
        }
      }
    }

    // 3. Build portals & open-cut approaches at enabled ends
    const buildPortal = (isStart) => {
      const idx = isStart ? 0 : st.length - 1;
      const P0 = st[idx];
      const dIn = isStart ? P0.t : [-P0.t[0], -P0.t[1]];       // into the tunnel
      const dOut = [-dIn[0], -dIn[1]];                           // out toward the approach
      const n = [-dIn[1], dIn[0]];
      const yFloor = P0.y;
      const headH = Math.max(clearH + 2.2, heightAt(P0.x, P0.z) - yFloor + 1.4);
      const headW = halfW + wallT + 3.2;

      // Register approach cut & mouth aperture box for terrain mesh carving
      T.approaches.push({ p: [P0.x, P0.z], dOut, halfW: halfW + 0.6, len: appLen, yFloor, yEnd: heightAt(P0.x + dOut[0] * appLen, P0.z + dOut[1] * appLen) });
      T.mouths.push({ p: [P0.x, P0.z], dIn, halfW: halfW - 0.1, depth: 16, crownY: yFloor + clearH });

      // Headwall pillars (left & right of the opening) + top lintel (from clearH up to headH)
      const hwLat = (halfW + headW) / 2, hwW = headW - halfW;
      for (const s of [-1, 1]) {
        box("stone", P0.x + n[0] * s * hwLat, yFloor - 0.5, P0.z + n[1] * s * hwLat, 2.2, headH + 0.5, hwW, dIn);
      }
      box("stone", P0.x, yFloor + clearH, P0.z, 2.2, Math.max(1.2, headH - clearH), 2 * headW, dIn);
      // Concrete coping & portal hood projecting 1.4 m outward
      box("concrete", P0.x, yFloor + headH, P0.z, 2.6, 0.45, 2 * headW + 0.6, dIn);
      box("trim", P0.x + dOut[0] * 1.1, yFloor + clearH - 0.35, P0.z + dOut[1] * 1.1, 0.35, 0.45, 2 * halfW + 1.0, dIn);
      // Portal top collar extending 18 m back under the hillside to seal terrain edges
      box("concrete", P0.x + dIn[0] * 9, yFloor + clearH, P0.z + dIn[1] * 9, 18, roofT + 0.6, 2 * (halfW + wallT + 1.2), dIn);
      // Warning beacons at portal lintel corners
      for (const s of [-1, 1]) {
        box("lamp_glow", P0.x + dOut[0] * 1.15 + n[0] * s * (halfW - 0.4), yFloor + clearH - 0.25, P0.z + dOut[1] * 1.15 + n[1] * s * (halfW - 0.4), 0.3, 0.3, 0.4, dIn);
      }

      // Flared approach retaining wing walls + approach floor (if road/rail approach)
      const yAppEnd = heightAt(P0.x + dOut[0] * appLen, P0.z + dOut[1] * appLen);
      const nSteps = 6;
      for (let k = 0; k < nSteps; k++) {
        const u0 = k / nSteps, u1 = (k + 1) / nSteps;
        const s0 = u0 * appLen, s1 = u1 * appLen;
        const p0 = [P0.x + dOut[0] * s0, P0.z + dOut[1] * s0];
        const p1 = [P0.x + dOut[0] * s1, P0.z + dOut[1] * s1];
        const y0 = mix(yFloor, yAppEnd, u0), y1 = mix(yFloor, yAppEnd, u1);
        const flare0 = halfW + u0 * 1.8, flare1 = halfW + u1 * 1.8;
        const top0 = Math.max(y0 + 0.5, mix(yFloor + headH * 0.75, yAppEnd + 0.4, u0));
        const top1 = Math.max(y1 + 0.5, mix(yFloor + headH * 0.75, yAppEnd + 0.4, u1));
        for (const s of [-1, 1]) {
          const A0 = [p0[0] + n[0] * s * flare0, y0 - 0.3, p0[1] + n[1] * s * flare0];
          const B0 = [p1[0] + n[0] * s * flare1, y1 - 0.3, p1[1] + n[1] * s * flare1];
          const A1 = [p0[0] + n[0] * s * flare0, top0, p0[1] + n[1] * s * flare0];
          const B1 = [p1[0] + n[0] * s * flare1, top1, p1[1] + n[1] * s * flare1];
          const A2 = [p0[0] + n[0] * s * (flare0 + 0.65), top0, p0[1] + n[1] * s * (flare0 + 0.65)];
          const B2 = [p1[0] + n[0] * s * (flare1 + 0.65), top1, p1[1] + n[1] * s * (flare1 + 0.65)];
          const innerN = [-s * n[0], 0, -s * n[1]];
          pushQuad("stone", A0, B0, B1, A1, innerN);
          pushQuad("concrete", A1, B1, B2, A2, [0, 1, 0]);
          const C0 = [p0[0] + n[0] * s * (flare0 + 0.65), y0 - 0.3, p0[1] + n[1] * s * (flare0 + 0.65)];
          const D0 = [p1[0] + n[0] * s * (flare1 + 0.65), y1 - 0.3, p1[1] + n[1] * s * (flare1 + 0.65)];
          pushQuad("stone", C0, D0, B2, A2, [-innerN[0], 0, -innerN[1]]);
        }
        // Approach surface & walk
        if (spec.kind === "road") {
          const R0L = [p0[0] - n[0] * roadHalf, y0 + 0.02, p0[1] - n[1] * roadHalf];
          const R0R = [p0[0] + n[0] * roadHalf, y0 + 0.02, p0[1] + n[1] * roadHalf];
          const R1R = [p1[0] + n[0] * roadHalf, y1 + 0.02, p1[1] + n[1] * roadHalf];
          const R1L = [p1[0] - n[0] * roadHalf, y1 + 0.02, p1[1] - n[1] * roadHalf];
          pushQuad("asphalt", R0L, R0R, R1R, R1L, [0, 1, 0]);
          addWalk("road", [R0L, R0R, R1R, R1L]);
          for (const s of [-1, 1]) {
            const zA = s < 0 ? -flare0 : roadHalf, zB = s < 0 ? -roadHalf : flare0;
            const zA1 = s < 0 ? -flare1 : roadHalf, zB1 = s < 0 ? -roadHalf : flare1;
            const WL = [p0[0] + n[0] * zA, y0 + 0.15, p0[1] + n[1] * zA];
            const WR = [p0[0] + n[0] * zB, y0 + 0.15, p0[1] + n[1] * zB];
            const WR1 = [p1[0] + n[0] * zB1, y1 + 0.15, p1[1] + n[1] * zB1];
            const WL1 = [p1[0] + n[0] * zA1, y1 + 0.15, p1[1] + n[1] * zA1];
            pushQuad("sidewalk", WL, WR, WR1, WL1, [0, 1, 0]);
            addWalk(s < 0 ? "walk_l" : "walk_r", [WL, WR, WR1, WL1]);
          }
        } else {
          // Rail / metro tracks extend along the open approach
          for (const s of [-1, 1]) {
            const rz = s * 0.72;
            pushQuad("steel", [p0[0] + n[0] * (rz - 0.04), y0 + 0.12, p0[1] + n[1] * (rz - 0.04)], [p0[0] + n[0] * (rz + 0.04), y0 + 0.12, p0[1] + n[1] * (rz + 0.04)], [p1[0] + n[0] * (rz + 0.04), y1 + 0.12, p1[1] + n[1] * (rz + 0.04)], [p1[0] + n[0] * (rz - 0.04), y1 + 0.12, p1[1] + n[1] * (rz - 0.04)], [0, 1, 0]);
          }
          pushQuad("sleeper", [p0[0] - n[0] * 1.65, y0 + 0.02, p0[1] - n[1] * 1.65], [p0[0] + n[0] * 1.65, y0 + 0.02, p0[1] + n[1] * 1.65], [p1[0] + n[0] * 1.65, y1 + 0.02, p1[1] + n[1] * 1.65], [p1[0] - n[0] * 1.65, y1 + 0.02, p1[1] - n[1] * 1.65], [0, 1, 0]);
          addWalk("road", [[p0[0] - n[0] * halfW, y0 + 0.02, p0[1] - n[1] * halfW], [p0[0] + n[0] * halfW, y0 + 0.02, p0[1] + n[1] * halfW], [p1[0] + n[0] * halfW, y1 + 0.02, p1[1] + n[1] * halfW], [p1[0] - n[0] * halfW, y1 + 0.02, p1[1] - n[1] * halfW]]);
        }
      }
      stats.portals++;
      spots.push({ name: `${T.name} (${isStart ? "North/A" : "South/B"} portal)`, kind: `${spec.kind} tunnel`, at: [P0.x, P0.z], y: yFloor, t: dOut, len: Math.round(totalLen), half: halfW });
    };

    if (portalA) buildPortal(true);
    if (portalB) buildPortal(false);
    if (!portalA && !portalB) {
      const m = st[Math.floor(st.length / 2)];
      spots.push({ name: T.name, kind: `${spec.kind} tunnel`, at: [m.x, m.z], y: m.y, t: m.t, len: Math.round(totalLen), half: halfW });
    }

    // 4. Cut covered bore section from surface streets (for road tunnels)
    if (spec.kind === "road" && T.roadId) {
      const boreLine = L.map((p) => [p[0], p[1]]);
      stretches.push({ road: T.roadId, from: boreLine[0], to: boreLine.at(-1), line: boreLine, half: halfW + 1.0, tunnel: true, surfaceAt: (x, z) => heightAt(x, z) });
    }
  }

  // ---- Spatial lookup helpers ----
  const inTri = (x, z, A, B, C) => {
    const det = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(det) < 1e-9) return null;
    const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / det, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / det, l3 = 1 - l1 - l2;
    return l1 >= -2e-3 && l2 >= -2e-3 && l3 >= -2e-3 ? l1 * A[1] + l2 * B[1] + l3 * C[1] : null;
  };
  function walkAt(x, z, yHint = null) {
    let best = null;
    for (const w of walks) {
      if (x < w.box[0] - 0.05 || x > w.box[2] + 0.05 || z < w.box[1] - 0.05 || z > w.box[3] + 0.05) continue;
      const P = w.pts, y = inTri(x, z, P[0], P[1], P[2]) ?? inTri(x, z, P[0], P[2], P[3]);
      if (y == null) continue;
      if (best == null || (yHint == null ? y > best : Math.abs(y - yHint) < Math.abs(best - yHint))) best = y;
    }
    return best;
  }
  function tunnelAt(x, z) {
    for (const T of tunnels) {
      for (let i = 0; i < T.st.length - 1; i++) {
        const A = T.st[i], B = T.st[i + 1], dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / l2));
        const px = A.x + dx * u, pz = A.z + dz * u, d = Math.hypot(x - px, z - pz);
        if (d <= T.halfW) {
          const y = mix(A.y, B.y, u), s = mix(A.s, B.s, u);
          return { id: T.id, kind: T.kind, floorY: y, walkY: y + (T.kind === "road" ? 0.15 : 0.85), ceilingY: y + T.clearH, s, distPortal: Math.min(s, T.totalLen - s) };
        }
      }
      for (const a of T.approaches) {
        const dx = x - a.p[0], dz = z - a.p[1];
        const s = dx * a.dOut[0] + dz * a.dOut[1], lat = Math.abs(-dx * a.dOut[1] + dz * a.dOut[0]);
        if (s >= 0 && s <= a.len && lat <= a.halfW) {
          const y = mix(a.yFloor, a.yEnd, s / a.len);
          return { id: T.id, kind: T.kind, floorY: y, walkY: y + 0.15, ceilingY: Infinity, s: -s, distPortal: s, approach: true };
        }
      }
    }
    return null;
  }
  /** Deform terrain height in open approach cuts so the ground descends cleanly to the portal mouth. */
  function groundAt(x, z) {
    if (!tunnels.length) return null;
    for (const T of tunnels) {
      for (const a of T.approaches) {
        const dx = x - a.p[0], dz = z - a.p[1];
        const s = dx * a.dOut[0] + dz * a.dOut[1], lat = Math.abs(-dx * a.dOut[1] + dz * a.dOut[0]);
        if (s >= -2 && s <= a.len + 4 && lat <= a.halfW + 6) {
          const u = Math.max(0, Math.min(1, s / a.len));
          const yCut = mix(a.yFloor, a.yEnd, u) - 0.18;
          const hRaw = heightAt(x, z);
          if (lat <= a.halfW) return Math.min(hRaw, yCut);
          const k = (lat - a.halfW) / 6;
          return mix(Math.min(hRaw, yCut), hRaw, k * k * (3 - 2 * k));
        }
      }
    }
    return null;
  }
  /** Skip base-lattice triangles whose centroid falls inside a portal mouth opening (< 16 m into the hill). */
  function skipBaseTri(p0, p1, p2) {
    if (!tunnels.length) return false;
    const cx = (p0[0] + p1[0] + p2[0]) / 3, cz = (p0[2] + p1[2] + p2[2]) / 3, cy = (p0[1] + p1[1] + p2[1]) / 3;
    for (const T of tunnels) {
      for (const m of T.mouths) {
        const dx = cx - m.p[0], dz = cz - m.p[1];
        const s = dx * m.dIn[0] + dz * m.dIn[1], lat = Math.abs(-dx * m.dIn[1] + dz * m.dIn[0]);
        // An oblique portal can straddle an 8 m terrain cell. Remove the sloped
        // triangles across the aperture, while retaining the level roof above.
        if (layout.junction?.tunnel?.id === T.id && s >= -7 && s <= 10 && lat <= m.halfW + 3 &&
            Math.min(p0[1], p1[1], p2[1]) < m.crownY && Math.max(p0[1], p1[1], p2[1]) > m.crownY - T.clearH + 1) return true;
        if (s >= -1.5 && s <= m.depth && lat <= m.halfW && cy < m.crownY + 0.6) return true;
      }
    }
    return false;
  }

  return { tunnels, meshes, colliders, stretches, spots, walks, stats, walkAt, tunnelAt, groundAt, skipBaseTri };
}
