// W5 block generator — outside-lot dressing: finger piers, riverbanks / waterfront promenades,
// pedestrian streets (wide paved non-lot corridors), and open non-lot land (east banks, harbour edges, verges).
// Pure W5 post-pass: never touches lots, road carriageways/pavements, bridges, or water, and never edits W6/W7 files.
import { TREES } from '../../../channel/atlas/kit/models/street_kit.mjs';
import { inside, segDist, overlap, quad, rotOf, r2, hash32, rng, LotGrid, chaikin } from './geom.mjs';
import { LIFT, coverFree, canopyFree, looseGrove, clump, bench, lamp, greenBits } from './common.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Dress all outside-lot areas of `layout`:
 *  1. Finger piers (`layout.piers`)
 *  2. Riverbanks & waterfront quay aprons (`TER.shoreLines`)
 *  3. Pedestrian streets (wide non-lot corridors between blocks) & large open non-lot land / verges
 */
export function dressOutside({ layout, ST, TER, has, addPlace, stats, bump }) {
  const [W, D] = layout.size_m;
  const O = layout.frame?.origin_km || [0, 0];
  const city = layout.city;
  const R = rng(hash32(`${city}:${layout.frame?.box_km?.join(',') || ''}:outside:w5`));
  const outStats = { piers: 0, waterfront: 0, corridors: 0, parks: 0, pockets: 0, patches: 0, props: 0 };

  const km = (x, z) => [O[0] + x / 1000, O[1] + z / 1000];
  const rawH = (x, z) => (TER ? TER.heightAt(...km(x, z)) : 0);
  const waterAt = (x, z) => (TER ? TER.waterAt(...km(x, z)) : null);
  const isDry = (x, z, clear = 0.5) => {
    if (Math.abs(x) > W / 2 - 2 || Math.abs(z) > D / 2 - 2) return false;
    if (!TER) return true;
    const w = waterAt(x, z);
    if (w && rawH(x, z) < w.level + clear) return false;
    return true;
  };
  const flatEnough = (c, ax, w, d, maxDh = 0.28) => {
    if (!TER) return true;
    const Q = quad(c, ax, w, d);
    const hs = [rawH(c[0], c[1]), ...Q.map((q) => rawH(q[0], q[1]))];
    return Math.max(...hs) - Math.min(...hs) <= maxDh;
  };

  // ---- spatial index of all lots (fast point + pad check) ----
  const CELL = 60, lotGrid = new Map();
  for (const lot of layout.lots) {
    const xs = lot.poly.map((p) => p[0]), zs = lot.poly.map((p) => p[1]);
    const bb = [Math.min(...xs) - 2, Math.min(...zs) - 2, Math.max(...xs) + 2, Math.max(...zs) + 2];
    const e = { poly: lot.poly, bb };
    for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) {
      for (let gz = Math.floor(bb[1] / CELL); gz <= Math.floor(bb[3] / CELL); gz++) {
        const k = `${gx},${gz}`;
        if (!lotGrid.has(k)) lotGrid.set(k, []);
        lotGrid.get(k).push(e);
      }
    }
  }
  const inAnyLot = (x, z, pad = 0.8) => {
    const list = lotGrid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) || [];
    for (const e of list) {
      if (x < e.bb[0] - pad || x > e.bb[2] + pad || z < e.bb[1] - pad || z > e.bb[3] + pad) continue;
      if (inside([x, z], e.poly)) return true;
      if (pad > 0) {
        for (let i = 0; i < e.poly.length; i++) {
          if (segDist([x, z], e.poly[i], e.poly[(i + 1) % e.poly.length]) < pad) return true;
        }
      }
    }
    return false;
  };

  // ---- spatial index of bridges/water crossings + existing props ----
  const propGrid = new Map(), PCELL = 30;
  const markProp = (x, z, rad = 1.5) => {
    for (let gx = Math.floor((x - rad) / PCELL); gx <= Math.floor((x + rad) / PCELL); gx++) {
      for (let gz = Math.floor((z - rad) / PCELL); gz <= Math.floor((z + rad) / PCELL); gz++) {
        const k = `${gx},${gz}`;
        if (!propGrid.has(k)) propGrid.set(k, []);
        propGrid.get(k).push([x, z, rad]);
      }
    }
  };
  const nearProp = (x, z, rad = 1.5) => {
    for (let gx = Math.floor((x - rad) / PCELL); gx <= Math.floor((x + rad) / PCELL); gx++) {
      for (let gz = Math.floor((z - rad) / PCELL); gz <= Math.floor((z + rad) / PCELL); gz++) {
        for (const [px, pz, pr] of propGrid.get(`${gx},${gz}`) || []) {
          if (Math.hypot(px - x, pz - z) < pr + rad) return true;
        }
      }
    }
    return false;
  };
  for (const pl of layout.place) markProp(pl.at[0], pl.at[1], pl.prop ? 1.0 : 4.0);
  for (const pl of addPlace) if (pl.m !== 'ground_kit') markProp(pl.at[0], pl.at[1], pl.prop ? 1.0 : 4.0);

  // ---- bridge road segments over water (avoid placing trees/benches on bridge approaches/decks) ----
  const bridgeZones = [];
  if (TER) {
    for (const r of layout.roads) {
      for (let i = 0; i < r.line.length - 1; i++) {
        const a = r.line[i], b = r.line[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (waterAt(mx, mz) || waterAt(a[0], a[1]) || waterAt(b[0], b[1])) {
          bridgeZones.push([a, b, r.w / 2 + 12]);
        }
      }
    }
  }
  const nearBridge = (x, z) => bridgeZones.some(([a, b, r]) => segDist([x, z], a, b) < r);

  // ---- emit helpers ----
  const pool = [...new Set(TREES[city] || TREES.any)];
  const pickKinds = (n) => {
    const out = [];
    while (out.length < Math.min(n, pool.length)) { const k = R.pick(pool); if (!out.includes(k)) out.push(k); }
    return out;
  };
  const putProp = (piece, at, rot = 0, p = {}, rad = 1.2) => {
    if (Math.abs(at[0]) > W / 2 - 2 || Math.abs(at[1]) > D / 2 - 2) return false;
    if (nearProp(at[0], at[1], rad)) return false;
    addPlace.push({ m: 'street_kit', p: { piece, seed: R.seed(), ...p }, at: at.map(r2), rot: r2(rot), prop: true, outside: true });
    markProp(at[0], at[1], rad);
    bump(stats.props, `out:${piece}`);
    outStats.props++;
    return true;
  };
  const putPiece = (m, piece, at, rot = 0, p = {}, rad = 2.0) => {
    if (!has(m) || Math.abs(at[0]) > W / 2 - 2 || Math.abs(at[1]) > D / 2 - 2) return false;
    if (nearProp(at[0], at[1], rad)) return false;
    addPlace.push({ m, p: { piece, seed: R.seed(), ...p }, at: at.map(r2), rot: r2(rot), prop: true, outside: true });
    markProp(at[0], at[1], rad);
    bump(stats.props, `out:${m}:${piece}`);
    outStats.props++;
    return true;
  };
  const putPatch = (piece, c, a, w, d, o = {}) => {
    if (w < 1 || d < 1 || !has('ground_kit')) return;
    if (!o.forceSlope && !flatEnough(c, a, w, d, 0.3)) return;
    const seed = o.seed ?? R.seed(), nx = Math.ceil(w / 30), nz = Math.ceil(d / 30), tw = w / nx, td = d / nz, nv = [-a[1], a[0]];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cu = -w / 2 + (i + 0.5) * tw, cv = -d / 2 + (j + 0.5) * td;
      const at = [c[0] + a[0] * cu + nv[0] * cv, c[1] + a[1] * cu + nv[1] * cv];
      if (Math.abs(at[0]) > W / 2 - 1 || Math.abs(at[1]) > D / 2 - 1) continue;
      addPlace.push({
        m: 'ground_kit',
        p: {
          piece, w: r2(Math.min(40, tw)), d: r2(Math.min(40, td)),
          shape: o.shape || 'rect', pattern: o.pattern || 'auto', seed,
          ...(o.lift ? { lift: o.lift } : {}),
          ...((piece === 'lawn' || piece === 'gravel') && (nx > 1 || nz > 1) ? { open: (j > 0 ? 1 : 0) | (j < nz - 1 ? 2 : 0) | (i > 0 ? 4 : 0) | (i < nx - 1 ? 8 : 0) } : {}),
        },
        at: at.map(r2), rot: r2(rotOf(nv)), prop: true, outside: true,
      });
      bump(stats.props, `out:ground:${piece}`);
      outStats.patches++;
    }
  };

  // =========================================================================
  // 1. FINGER PIERS (layout.piers)
  // =========================================================================
  const pierPolys = (layout.piers || []).map((pr) => pr.poly);
  const onAnyPier = (x, z) => pierPolys.some((P) => inside([x, z], P));
  for (const pr of layout.piers || []) {
    const P = pr.poly;
    if (!P || P.length < 4) continue;
    const root = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
    const end = [(P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2];
    const ax = pr.dir || (() => { const dx = end[0] - root[0], dz = end[1] - root[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; })();
    const nv = [-ax[1], ax[0]];
    const L = Math.hypot(end[0] - root[0], end[1] - root[1]);
    const pw = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
    if (L < 14 || pw < 8) continue;
    const portPier = ['PRT', 'NDK', 'TBD', 'PTD'].includes(pr.district);
    outStats.piers++;
    const edgeOff = pw / 2 - 2.4;
    if (edgeOff < 2.2) continue;
    for (const s of [-1, 1]) {
      const outDir = [nv[0] * s, nv[1] * s], inDir = [-nv[0] * s, -nv[1] * s];
      for (let u = 8; u < L - 6; u += portPier ? 26 : 22) {
        const pt = [root[0] + ax[0] * u + outDir[0] * edgeOff, root[1] + ax[1] * u + outDir[1] * edgeOff];
        if (!inside(pt, P) || Math.abs(pt[0]) > W / 2 - 2 || Math.abs(pt[1]) > D / 2 - 2) continue;
        if (Math.floor(u / 24) % 2 === 0) {
          putProp('lamp', pt, rotOf(inDir), {}, 1.2);
        } else if (portPier) {
          if (has('yard_kit') && R.chance(0.55)) {
            putPiece('yard_kit', 'pallets', pt, rotOf(ax), { w: 2.8, d: 2.0, size: 2.8, variant: R.int(0, 3) }, 1.8);
          } else {
            putProp('crates', pt, rotOf(ax), {}, 1.4);
          }
        } else {
          const uRoll = R();
          if (uRoll < 0.45) putProp('bench', pt, rotOf(outDir), {}, 1.4);
          else if (uRoll < 0.72) putProp('planter', pt, rotOf(ax), {}, 1.0);
          else if (u > L * 0.65) putProp('crates', pt, rotOf(ax), {}, 1.3);
          else putProp('bin', pt, rotOf(inDir), {}, 0.9);
        }
      }
    }
  }

  // =========================================================================
  // 2. RIVERBANKS & WATERFRONT PROMENADES (TER.shoreLines)
  // =========================================================================
  if (TER) {
    const kmBox = [O[0] - W / 2000, O[1] - D / 2000, O[0] + W / 2000, O[1] + D / 2000];
    const shore = TER.shoreLines(...kmBox);
    const wfKinds = pickKinds(3);
    for (const sl of shore) {
      if (sl.kind === 'lake') continue;
      // Densify to ~8 m steps
      const pts = [];
      const rawLine = sl.line.map(([x, y]) => [(x - O[0]) * 1000, (y - O[1]) * 1000]);
      for (let i = 0; i < rawLine.length - 1; i++) {
        const a = rawLine[i], b = rawLine[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n = Math.max(1, Math.ceil(len / 8));
        for (let k = 0; k < n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      }
      if (rawLine.length) pts.push(rawLine.at(-1));

      let acc = 0, stepCount = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.5) continue;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (Math.abs(mx) > W / 2 - 4 || Math.abs(mz) > D / 2 - 4) continue;
        const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
        const n0 = [-dz, dx];
        const wP = waterAt(mx + n0[0] * 4, mz + n0[1] * 4), wM = waterAt(mx - n0[0] * 4, mz - n0[1] * 4);
        if (!!wP === !!wM) continue;
        const sg = wP ? -1 : 1;
        const nLand = [n0[0] * sg, n0[1] * sg], toWater = [-nLand[0], -nLand[1]];
        if (!TER.urbanNear(...km(mx + nLand[0] * 6, mz + nLand[1] * 6))) continue;
        acc += len;
        if (acc < 13) continue;
        acc = 0;
        stepCount++;

        // Quay apron outer furniture (~4.2 m inland from water edge, avoiding bollards at 1.4 m)
        const qPt = [mx + nLand[0] * 4.2, mz + nLand[1] * 4.2];
        if (isDry(qPt[0], qPt[1], 0.8) && !inAnyLot(qPt[0], qPt[1], 1.2) && !ST.onStreet(qPt[0], qPt[1], 1.2) && !nearBridge(qPt[0], qPt[1])) {
          if (stepCount % 2 === 0) {
            if (putProp('lamp', qPt, rotOf(toWater), {}, 1.2)) outStats.waterfront++;
          } else if (stepCount % 4 === 1) {
            if (putProp('bench', qPt, rotOf(toWater), {}, 1.4)) outStats.waterfront++;
          } else if (R.chance(0.55)) {
            if (putProp(R.chance(0.5) ? 'planter' : 'bin', qPt, rotOf([dx, dz]), {}, 1.0)) outStats.waterfront++;
          }
        }

        // Promenade tree line (~10 m inland from water edge when space exists between quay & road/lots)
        const tPt = [mx + nLand[0] * (9.5 + (R() - 0.5) * 2.5), mz + nLand[1] * (9.5 + (R() - 0.5) * 2.5)];
        if (stepCount % 2 === 1 && !R.chance(0.12) && isDry(tPt[0], tPt[1], 1.5) && !inAnyLot(tPt[0], tPt[1], 2.5) && !ST.onStreet(tPt[0], tPt[1], 2.5) && !nearBridge(tPt[0], tPt[1])) {
          putProp('tree', tPt, R() * 360, { kind: R.pick(wfKinds), scale: 0.82 + R() * 0.35 }, 2.2);
        }
      }
    }
  }

  // =========================================================================
  // 3. NON-LOT LAND GRID: PEDESTRIAN STREETS + OPEN RIVERBANKS / POCKETS
  // =========================================================================
  const CELL4 = 4;
  const nx = Math.floor((W - 8) / CELL4), nz = Math.floor((D - 8) / CELL4);
  const xStart = -W / 2 + 4, zStart = -D / 2 + 4;
  const grid = new Uint8Array(nx * nz); // 0 = free non-lot land, 1 = blocked
  const cellCenter = (i, j) => [xStart + (i + 0.5) * CELL4, zStart + (j + 0.5) * CELL4];

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, z] = cellCenter(i, j);
      if (!isDry(x, z, 0.8) || inAnyLot(x, z, 1.0) || ST.onStreet(x, z, 1.0) || onAnyPier(x, z) || nearBridge(x, z)) {
        grid[j * nx + i] = 1;
      }
    }
  }

  // Connected components of bare non-lot land
  const seen = new Uint8Array(nx * nz);
  const comps = [];
  for (let idx = 0; idx < nx * nz; idx++) {
    if (grid[idx] !== 0 || seen[idx]) continue;
    const q = [idx]; seen[idx] = 1;
    const cells = [];
    while (q.length) {
      const k = q.pop(), i = k % nx, j = (k / nx) | 0;
      cells.push([i, j, ...cellCenter(i, j)]);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        const nk = nj * nx + ni;
        if (grid[nk] === 0 && !seen[nk]) { seen[nk] = 1; q.push(nk); }
      }
    }
    if (cells.length >= 6) comps.push(cells);
  }

  const usableOut = (x, z) => isDry(x, z, 0.7) && !inAnyLot(x, z, 0.9) && !ST.onStreet(x, z, 0.9) && !onAnyPier(x, z) && !nearBridge(x, z);

  for (const cells of comps) {
    const areaM2 = cells.length * CELL4 * CELL4;
    // Principal axis via 2D covariance of component cell centres
    const cx = cells.reduce((s, c) => s + c[2], 0) / cells.length;
    const cz = cells.reduce((s, c) => s + c[3], 0) / cells.length;
    let sxx = 0, szz = 0, sxz = 0;
    for (const [, , x, z] of cells) { const dx = x - cx, dz = z - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
    const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
    const ax = [Math.cos(ang), Math.sin(ang)];
    const nv = [-ax[1], ax[0]];
    // Bounding box of component in principal frame (ax, nv)
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [, , x, z] of cells) {
      const u = x * ax[0] + z * ax[1], v = x * nv[0] + z * nv[1];
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const spanU = u1 - u0 + CELL4, spanV = v1 - v0 + CELL4;
    const compPoly = quad([(u0 + u1) / 2 * ax[0] + (v0 + v1) / 2 * nv[0], (u0 + u1) / 2 * ax[1] + (v0 + v1) / 2 * nv[1]], ax, spanU + 4, spanV + 4);
    const cellSet = new Set(cells.map(([i, j]) => `${i},${j}`));
    const inComp = (x, z) => {
      const ci = Math.floor((x - xStart) / CELL4), cj = Math.floor((z - zStart) / CELL4);
      if (!cellSet.has(`${ci},${cj}`)) return false;
      return usableOut(x, z);
    };

    const g = new LotGrid(compPoly, ax, 3, inComp);
    if (g.free0 < 2) continue;

    // Context helper compatible with common.mjs (coverFree, looseGrove, clump, bench, lamp, greenBits)
    const compKinds = pickKinds(3);
    const octx = {
      P: compPoly, R, ax, occ: g, city, has, treeKinds: compKinds,
      street: ST,
      inside: (p) => inComp(p[0], p[1]),
      quad, rotOf,
      patch: (piece, c, a, w, d, o = {}) => putPatch(piece, c, a, w, d, o),
      prop: (piece, at, rot = 0, p = {}) => {
        const q = piece === 'tree' ? { ...(compKinds && !p.kind ? { kind: R.pick(compKinds) } : {}), ...p } : p;
        return putProp(piece, at, rot, q, piece === 'tree' ? 2.0 : 1.1);
      },
      piece: (m, piece, at, rot = 0, p = {}) => putPiece(m, piece, at, rot, p, 2.2),
    };

    const isNearWater = TER ? cells.some(([, , x, z]) => {
      for (const [dx, dz] of [[18, 0], [-18, 0], [0, 18], [0, -18]]) {
        const w = waterAt(x + dx, z + dz);
        if (w && rawH(x + dx, z + dz) < w.level) return true;
      }
      return false;
    }) : false;

    const isCorridor = (spanV <= 34 && spanU >= Math.max(28, spanV * 2.1)) || (spanV <= 22 && areaM2 < 4500 && !isNearWater);

    if (isCorridor) {
      // ---- A. PEDESTRIAN STREET / URBAN GREENWAY ("phố đi bộ") ----
      outStats.corridors++;
      const pat = R.pick(['bands', 'border', 'checker']);
      const tone = R.seed();
      coverFree(octx, g.clone(), 'paving', { pattern: pat, seed: tone }, 1);
      for (let n = 0; n < 12; n++) {
        const rc = g.maxRect({ minI: 3, minJ: 2 });
        if (!rc) break;
        const r = g.rect(rc);
        g.takeCells(rc);
        const along = r.w >= r.d ? g.ax : g.nv, side = r.w >= r.d ? g.nv : g.ax;
        const L = Math.max(r.w, r.d), Wd = Math.min(r.w, r.d);
        const P = (t, s) => [r.c[0] + along[0] * t + side[0] * s, r.c[1] + along[1] * t + side[1] * s];

        if (Wd >= 11 && L >= 18) {
          // Wide pedestrian mall: focal kiosks/café terraces, central green planters, rows of trees & benches
          const nFoc = clamp(Math.floor(L / 48), 1, 3);
          for (let k = 0; k < nFoc; k++) {
            const tu = -L / 2 + ((k + 0.5) / nFoc) * L;
            const fc = P(tu, 0);
            if (!usableOut(fc[0], fc[1])) continue;
            if (k % 2 === 0 && has('plaza_kit')) {
              putPiece('plaza_kit', 'kiosk', fc, rotOf(side), { size: 3.8 }, 2.6);
              for (let c = 0; c < 3; c++) {
                const cp = P(tu + (c - 1) * 3.2, (c % 2 ? 1 : -1) * 3.2);
                if (usableOut(cp[0], cp[1])) putProp('cafe_set', cp, rotOf(along) + (R() - 0.5) * 20, { tables: R.chance(0.5) ? 2 : 1 }, 1.5);
              }
            } else if (has('plaza_kit')) {
              putPiece('plaza_kit', R.pick(['planter_ring', 'pergola']), fc, rotOf(side), { size: Math.min(8, Wd * 0.45) }, 2.6);
              putProp('tree', fc, R() * 360, { scale: 1.0 }, 2.0);
            }
          }
          // Tree lines + benches flanking the pedestrian promenade (leaving central walkway clear)
          const rowOff = Math.min(Wd / 2 - 2.2, 5.2);
          for (const s of [-1, 1]) {
            for (let t = -L / 2 + 5; t < L / 2 - 4; t += 12 + R() * 4) {
              const tp = P(t, s * rowOff);
              if (usableOut(tp[0], tp[1]) && !R.chance(0.1)) putProp('tree', tp, R() * 360, { scale: 0.85 + R() * 0.25 }, 2.1);
              const bp = P(t + 5.5, s * (rowOff - 1.6));
              if (usableOut(bp[0], bp[1])) {
                if (R.chance(0.55)) putProp('bench', bp, rotOf([-side[0] * s, -side[1] * s]), {}, 1.2);
                else putProp('lamp', bp, rotOf([-side[0] * s, -side[1] * s]), {}, 1.0);
              }
            }
          }
        } else {
          // Medium/narrow pedestrian alley or green verge: lawn strip or paving with trees, benches, lamps
          const greenVerge = Wd < 9 && R.chance(0.6);
          if (greenVerge && flatEnough(r.c, along, L - 0.8, Wd - 0.8, 0.28)) {
            putPatch('lawn', r.c, along, L - 0.8, Wd - 0.8, { lift: LIFT });
          } else if (L >= 10 && Wd >= 5) {
            putPatch('bed', r.c, along, Math.min(8, L * 0.45), Math.min(2.2, Wd * 0.28), { lift: LIFT + 0.08 });
          }
          for (let t = -L / 2 + 4; t < L / 2 - 3; t += 11 + R() * 4) {
            const tp = P(t, (R() - 0.5) * Math.max(0.5, Wd * 0.3));
            if (usableOut(tp[0], tp[1])) putProp('tree', tp, R() * 360, { scale: greenVerge ? 0.82 : 0.9 }, 2.0);
            const bp = P(t + 5, (R() < 0.5 ? 1 : -1) * Math.max(0.8, Wd * 0.25));
            if (usableOut(bp[0], bp[1])) putProp(R.chance(0.5) ? 'bench' : 'lamp', bp, rotOf(side), {}, 1.1);
          }
        }
      }
    } else if (areaM2 >= 2400) {
      // ---- B. LARGE OPEN NON-LOT LAND (east bank, far shore, harbour edge, map border park) ----
      outStats.parks++;
      // Cover flat pockets with seamless lawn tiles (skip steep slopes so slabs never float)
      const bg = g.clone();
      for (let n = 0; n < 120; n++) {
        const rc = bg.maxRect({ minI: 2, minJ: 2 });
        if (!rc) break;
        const r = bg.rect(rc); bg.takeCells(rc);
        if (flatEnough(r.c, bg.ax, r.w, r.d, 0.28)) {
          putPatch('lawn', r.c, bg.ax, r.w, r.d, { seed: R.seed() });
        }
      }

      // Park rooms on the largest flat clearings (paths, knolls, picnic spots, gazebo, pond away from rivers)
      const mainRc = g.maxRect({ minI: 4, minJ: 4 });
      if (mainRc) {
        const S = g.rect(mainRc);
        if (S.w >= 24 && S.d >= 12 && flatEnough(S.c, g.ax, S.w * 0.8, 3, 0.35)) {
          // Winding park walk across the open space
          const midPts = [];
          const nw = clamp(Math.floor(S.w / 22), 2, 5);
          for (let k = 0; k <= nw; k++) {
            const u = S.u0 + 4 + (k / nw) * Math.max(4, S.w - 8);
            const v = (S.v0 + S.v1) / 2 + Math.sin(k * 1.3 + R() * 0.8) * Math.min(10, S.d * 0.22);
            const pt = g.world(u, v);
            if (usableOut(pt[0], pt[1])) midPts.push(pt);
          }
          if (midPts.length >= 2) {
            const line = chaikin(midPts, 1);
            const pSeed = R.seed();
            for (let i = 0; i < line.length - 1; i++) {
              const a = line[i], b = line[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
              if (len < 1.5) continue;
              const pax = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], pc = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
              if (usableOut(pc[0], pc[1]) && flatEnough(pc, pax, len, 2.4, 0.3)) {
                putPatch('path', pc, pax, len, 2.4, { seed: pSeed, lift: 0.13 });
                g.takePoly(quad(pc, pax, len, 2.8), 0.8);
                if (i % 2 === 0) {
                  const nrm = [-pax[1], pax[0]];
                  const bp = [pc[0] + nrm[0] * 2.2, pc[1] + nrm[1] * 2.2];
                  if (usableOut(bp[0], bp[1])) putProp(i % 4 === 0 ? 'bench' : 'lamp', bp, rotOf([-nrm[0], -nrm[1]]), {}, 1.2);
                }
              }
            }
          }
        }
      }

      // Park features (picnic, gazebo, knoll, or inland pond)
      for (let i = 0; i < 4 && has('park_kit'); i++) {
        const rr = g.maxRect({ minI: 4, minJ: 4 });
        if (!rr) break;
        const q = g.rect(rr);
        if (!flatEnough(q.c, g.ax, Math.min(14, q.w), Math.min(14, q.d), 0.3)) { g.takeCells(rr); continue; }
        const opts = [
          ['knoll', 3],
          ['picnic', q.w >= 9 && q.d >= 6 ? 2 : 0],
          ['gazebo', q.w >= 8 && q.d >= 8 ? 1 : 0],
          ['pond', !isNearWater && q.w >= 16 && q.d >= 16 ? 1 : 0],
        ].filter(([, wt]) => wt > 0);
        if (!opts.length) break;
        const kind = R.weighted(opts);
        const sz = kind === 'pond' ? clamp(Math.min(q.w, q.d) * 0.45, 10, 20) : kind === 'gazebo' ? 5 : kind === 'picnic' ? 8 : clamp(Math.min(q.w, q.d) * 0.5, 8, 16);
        putPiece('park_kit', kind, q.c, rotOf(g.nv), { size: r2(sz), variant: R.int(0, 3) }, sz / 2 + 2);
        g.takeDisc(q.c, sz / 2 + 3.5);
      }

      // Loose groves + tree clumps across remaining open riverbank / edge land (works on both flat and sloped terrain!)
      for (let i = 0; i < 6; i++) {
        const rr = g.maxRect({ minI: 4, minJ: 4 });
        if (!rr) break;
        const r = g.rect(rr);
        looseGrove(octx, g, { u0: r.u0 + 2, u1: r.u1 - 2, v0: r.v0 + 2, v1: r.v1 - 2 }, 7.8 + R() * 2.5, { r: 2.2 });
        g.takeCells(rr);
      }
      const freeC = g.freeCells();
      const extraClumps = clamp(Math.floor(areaM2 / 4500), 1, 6);
      for (let i = 0; i < extraClumps && freeC.length; i++) {
        const [ci, cj] = freeC[Math.floor(R() * freeC.length)];
        clump(octx, g, g.center(ci, cj), R.int(4, 9), 11, 4.5);
      }
    } else {
      // ---- C. SMALL NON-LOT POCKETS & VERGES ----
      outStats.pockets++;
      greenBits(octx, g, { lift: 0 });
      const freeC = g.freeCells();
      if (freeC.length >= 2) {
        const [ci, cj] = freeC[Math.floor(R() * freeC.length)];
        const pt = g.center(ci, cj);
        if (usableOut(pt[0], pt[1])) putProp('tree', pt, R() * 360, { scale: 0.85 }, 2.0);
      }
    }
  }

  stats.outside = outStats;
  return outStats;
}
