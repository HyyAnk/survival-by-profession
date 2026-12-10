import * as THREE from "../vendor/three.module.js";
import { rootAt } from "./motion-track.js";

/**
 * Things that break (docs/h3-fx-roadmap.md F5): glass, doors blown off their frame, walls breached, boards. scene.fx events:
 *
 *   { kind: "glass", t, at: [x, y, z] | [x, z], w: 1.2, h: 1.0, yaw: 0 (degrees; the pane faces +z at 0), sill: 0.9,
 *     from: [x, z], crackAt, hit: [u, v] (-0.5..0.5 on the pane), frame: true, power: 1, ground: 0,
 *     by: "<actor>" (instead of t: it breaks when that body passes through it — a figure through a window),
 *     sheet: true (a free sheet: tips over whole about its bottom edge, away from `from`, shatters where it lands),
 *     skylight: true (a pane lying FLAT at height at[1] — `at` must be [x, y, z]; w along yaw, h = its depth; the shards
 *       drop (`up: true`: thrown up first, the default when a blast breaks it)), lead: 0.06 (by: break this long before the
 *       root crosses — 0.3 for a vault / dive, the hands and head go first), blast: true (an explosion in scene.fx whose
 *       reach covers the pane breaks it — no `t` needed; it breaks at the blast if that comes before `t`; false = never) }
 *        a free-standing pane — or { kind: "glass", prefab: "<id>", t | by, from, crackAt }: every glass pane of a prefab.
 *        Pre-fractured: Voronoi cells packed round the hit (thin prisms), jagged edge pieces stay in a frame, fine bits,
 *        glints where the shards lie.
 *   { kind: "door_blast", prefab: "<hinged_door id>", t, from: [x, z], power: 1, dist: 2.6, splinters: true }
 *        the leaf comes off: thrown away from `from`, tips over, slaps flat and slides; splinters, hinge sparks, dust
 *   { kind: "wall_break", prefab: "<wall_box id>", t | hits: [t, …], at: [x, y, z] | [x, z], w: 1.4, h: 1.6, floor: false,
 *     from: [x, z], material: "brick" | "concrete", power: 1, color: [r, g, b] (linear; for a textured wall) }
 *        a jagged hole (floor: true = a breach from the floor up, walkable); `hits` = battered: the hole grows a step on
 *        each hit. Bricks / chunks fly out away from `from`. The wall's world collider (if any) opens with the hole.
 *   { kind: "boards", at: [x, z] (the opening's foot), w: 1.1, h: 2.0, yaw: 0, n: 3, t | hits: [t, …], from, color }
 *        boards nailed across an opening; each hit snaps one (the middle first): two halves fall, splinters, dust
 *   `from` is the side the blow comes from (pieces fly to the other side); default: the +normal side is hit.
 *
 * Every frame is a pure function of t: what changes is set from t alone (pane hidden from t, the leaf scaled to nothing
 * and its flying copy placed in closed form, the wall's geometry swapped to the holed one of that stage). Pieces are
 * fx-debris.js (instanced, or own-shape meshes). Motion-core actors ignore world colliders at draw time: plan their paths
 * through the hole; cam-gate.mjs sees through a breach from its time on.
 */
const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

/** white crack lines on transparent: radial cracks from the impact + broken rings */
/** glass sheen: two soft diagonal light streaks + a pale rim over a dark clear tint. rgb = the colour (unlit map), the alphaMap
 *  runs base .. base+0.5, so a clear pane stays see-through and reads as GLASS under any light (toon or cine), never a grey sheet. */
function makeSheenTextures(base = 0.14, size = 64) {
  const rgb = new Uint8Array(size * size * 4), al = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / (size - 1), v = j / (size - 1), d = u + v;
    const band = Math.exp(-(((d - 0.72) / 0.09) ** 2)) + 0.6 * Math.exp(-(((d - 0.98) / 0.035) ** 2));
    const rim = Math.max(0, 1 - Math.min(u, v, 1 - u, 1 - v) / 0.04) * 0.55;
    const k = Math.min(1, band + rim), o = (j * size + i) * 4, a = Math.round(255 * Math.min(1, base + 0.5 * k));
    // dark blue-green tint where clear, a pale (never white: bloom) streak / rim
    rgb[o] = Math.round(255 * (0.07 + 0.38 * k)); rgb[o + 1] = Math.round(255 * (0.11 + 0.44 * k)); rgb[o + 2] = Math.round(255 * (0.13 + 0.46 * k)); rgb[o + 3] = 255;
    al[o] = al[o + 1] = al[o + 2] = a; al[o + 3] = 255;
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return { map: mk(rgb), alpha: mk(al) };
}

function makeCrackTexture(seed, hu = 0.5, hv = 0.5, size = 256) {
  const data = new Uint8Array(size * size * 4);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const dot = (x, y, a) => {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const px = Math.round(x) + ox, py = Math.round(y) + oy;
      if (px < 0 || py < 0 || px >= size || py >= size) continue;
      const k = (ox || oy ? 0.35 : 1) * a, i = (py * size + px) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.max(data[i + 3], Math.round(255 * k));
    }
  };
  const line = (x0, y0, x1, y1, a) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, a);
  };
  const cx = hu * size, cy = hv * size, nr = 9 + Math.floor(rnd() * 4), rays = [];
  for (let r = 0; r < nr; r++) {
    let ang = (r / nr) * Math.PI * 2 + rnd() * 0.4, x = cx, y = cy;
    const pts = [[x, y]];
    for (let k = 0; k < 9; k++) {
      ang += (rnd() - 0.5) * 0.5;
      const L = size * (0.05 + rnd() * 0.07);
      const nx = x + Math.cos(ang) * L, ny = y + Math.sin(ang) * L;
      line(x, y, nx, ny, 0.95 - k * 0.06);
      x = nx;
      y = ny;
      pts.push([x, y]);
    }
    rays.push(pts);
  }
  for (const ring of [1, 3]) {
    for (let r = 0; r < nr; r++) {
      if (rnd() < 0.3) continue;
      const a = rays[r][ring], b = rays[(r + 1) % nr][ring + (rnd() < 0.5 ? 0 : 1)];
      line(a[0], a[1], b[0], b[1], 0.7);
    }
  }
  for (let k = 0; k < 40; k++) dot(cx + (rnd() - 0.5) * 18, cy + (rnd() - 0.5) * 18, 0.9);
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createBreakables({ scene, noInk, pools, deb, prefabs, prefabCtx, world, sceneSpec, wind, duration, tracks = null }) {
  const kinds = ["glass", "door_blast", "wall_break", "boards"];
  const timeline = [];
  const actions = [];
  const lerpR = (rnd, a, b) => a + (b - a) * rnd();
  const prefabSpec = (id) => (world?.prefabs || []).find((p) => p.id === id);
  // explosions in scene.fx break the glass in their reach: reach = glassRange ?? 7 * size^0.7 m, the blast front at ~300 m/s
  const blasts = (sceneSpec?.fx || []).filter((x) => x.kind === "explosion" && Array.isArray(x.at) && x.glass !== false).map((x) => {
    const S = x.size ?? 1;
    return { t: x.t ?? 0, p: new THREE.Vector3(x.at[0], x.at.length >= 3 ? x.at[1] : 0.6, x.at.at(-1)), R: x.glassRange ?? 7 * Math.pow(S, 0.7) };
  });
  const blastHit = (c) => {
    let best = null;
    for (const b of blasts) {
      const d = b.p.distanceTo(c);
      if (d > b.R) continue;
      const t = b.t + 0.02 + d / 300;
      if (!best || t < best.t) best = { t, from: [b.p.x, b.p.y, b.p.z], power: THREE.MathUtils.clamp(0.5 + 1.3 * (1 - d / b.R), 0.5, 1.6) };
    }
    return best;
  };
  const sideSign = (center, normal, from) => {
    if (!from) return 1;
    const fx = from[0], fz = from.length >= 3 ? from[2] : from[1], fy = from.length >= 3 ? from[1] : center.y;
    return (center.x - fx) * normal.x + (center.y - fy) * normal.y + (center.z - fz) * normal.z >= 0 ? 1 : -1;
  };
  const dustPuff = (rnd, t, p, n, dir, { spread = 0.6, speed = 2, s0 = 0.35, s1 = 1.8, alpha = 0.5, life = [1.6, 2.8], color = [0.42, 0.39, 0.35], ground = 0 } = {}) => {
    for (let i = 0; i < n; i++) {
      const sp = lerpR(rnd, 0.4, 1) * speed;
      pools.dust.add({ ground, t: t + rnd() * 0.08, life: lerpR(rnd, life[0], life[1]),
        p0: [p.x + lerpR(rnd, -spread, spread), Math.max(ground + 0.15, p.y + lerpR(rnd, -spread, spread) * 0.6), p.z + lerpR(rnd, -spread, spread)],
        v: [dir.x * sp + lerpR(rnd, -0.6, 0.6), dir.y * sp + lerpR(rnd, 0, 0.6), dir.z * sp + lerpR(rnd, -0.6, 0.6)], acc: [wind[0], 0.1, wind[1]], drag: 2,
        s0, s1: s1 * lerpR(rnd, 0.8, 1.2), alpha, fadeIn: 0.05, color: color.map((c) => c * lerpR(rnd, 0.88, 1.12)), seed: rnd() });
    }
  };

  // ------------------------------------------------------------------ glass
  // pre-fractured at mount: Voronoi cells in the pane's plane, packed round the hit; each cell is a thin prism
  // glass = unlit: a dark clear tint + light streak + rim (lit / env-reflecting glass went grey or blew out white under bloom)
  const sheenCell = makeSheenTextures(0.14), sheenPane = makeSheenTextures(0.08);
  const glassMat = new THREE.MeshBasicMaterial({ map: sheenCell.map, alphaMap: sheenCell.alpha, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  // one cap (double-sided) + the broken edges as a thin pale line: glass reads by its edges
  const glassMats = [glassMat, new THREE.MeshBasicMaterial({ color: 0x8fb4be, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })];
  const RX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  function clipHalf(poly, mx, my, dx, dy) {
    const out = [], inside = (p) => (p[0] - mx) * dx + (p[1] - my) * dy <= 0;
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length], ia = inside(A), ib = inside(B);
      if (ia) out.push(A);
      if (ia !== ib) {
        const fa = (A[0] - mx) * dx + (A[1] - my) * dy, fb = (B[0] - mx) * dx + (B[1] - my) * dy, k = fa / (fa - fb);
        out.push([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]);
      }
    }
    return out;
  }
  function voronoi(seeds, w, h) {
    return seeds.map((sd, i) => {
      let poly = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
      for (let j = 0; j < seeds.length && poly.length; j++) {
        if (j === i) continue;
        const o = seeds[j];
        poly = clipHalf(poly, (sd[0] + o[0]) / 2, (sd[1] + o[1]) / 2, o[0] - sd[0], o[1] - sd[1]);
      }
      return poly;
    }).filter((p) => p.length >= 3);
  }
  /** a thin prism for one cell, its shape in local XZ (x = u, z = -v) round its centroid; thin axis = Y */
  // a cell prism: caps (group 0, uv = place on the pane, so the sheen streak runs on across the pieces) + broken edges (group 1)
  function cellGeometry(poly, cu, cv, th = 0.006, pw = 1, ph = 1) {
    const n = poly.length, pos = [], uv = [], idx = [];
    for (const y of [th / 2, -th / 2]) for (const p of poly) { pos.push(p[0] - cu, y, -(p[1] - cv)); uv.push(p[0] / pw + 0.5, p[1] / ph + 0.5); }
    for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1);
    const caps = idx.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      idx.push(i, n + i, n + j, i, n + j, j);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.addGroup(0, caps, 0);
    g.addGroup(caps, idx.length - caps, 1);
    g.computeVertexNormals();
    return g;
  }
  /**
   * shards out of a pane: `Mw` = the pane's world matrix (a plane w x h in its local XY, normal +z).
   * opt: hit [u, v] (-0.5..0.5), stuck (edge cells may stay in the frame), mode "fly" | "ground" (a sheet that landed)
   */
  function shatter(rnd, t, Mw, w, h, sign, power, ground, opt = {}) {
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
    Mw.decompose(pos, quat, scl);
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize().multiplyScalar(sign);
    const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(quat).normalize(), ay = new THREE.Vector3(0, 1, 0).applyQuaternion(quat).normalize();
    const q0 = quat.clone().multiply(RX);
    const W = w * scl.x, Hh = h * scl.y, hu = (opt.hit?.[0] ?? 0) * w, hv = (opt.hit?.[1] ?? 0) * h, ground_ = opt.mode === "ground";
    // seeds: dense round the hit, sparse at the edges
    const ns = Math.round(THREE.MathUtils.clamp(W * Hh * 22 * power, 8, 44)), maxR = Math.hypot(w, h) * 0.6, seeds = [];
    for (let i = 0; i < ns; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 1.5) * maxR;
      seeds.push([THREE.MathUtils.clamp(hu + Math.cos(a) * r, -w / 2 + 0.01, w / 2 - 0.01), THREE.MathUtils.clamp(hv + Math.sin(a) * r, -h / 2 + 0.01, h / 2 - 0.01)]);
    }
    const P = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
    for (const poly of voronoi(seeds, w, h)) {
      let cu = 0, cv = 0;
      for (const p of poly) {
        cu += p[0] / poly.length;
        cv += p[1] / poly.length;
      }
      const dist = Math.hypot(cu - hu, cv - hv) / maxR, edge = poly.some((p) => Math.abs(Math.abs(p[0]) - w / 2) < 1e-4 || Math.abs(Math.abs(p[1]) - h / 2) < 1e-4);
      const geo = cellGeometry(poly, cu, cv, 0.006, w, h), mesh = new THREE.Mesh(geo, glassMats);
      mesh.scale.copy(scl);
      mesh.renderOrder = 18;
      noInk?.push(mesh);
      P.set(cu, cv, 0).applyMatrix4(Mw);
      if (opt.stuck && edge && dist > 0.35 && rnd() < 0.55) {
        // a jagged piece left in the frame
        Q.copy(q0);
        M.compose(P, Q, scl);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(M);
        mesh.visible = false;
        scene.add(mesh);
        actions.push((tt) => (mesh.visible = tt >= t));
        continue;
      }
      let v;
      const pu = ax.clone().multiplyScalar(cu - hu).addScaledVector(ay, cv - hv).normalize();
      if (ground_) {
        const sp = lerpR(rnd, 0.4, 1.7);
        v = [pu.x * sp + lerpR(rnd, -0.3, 0.3), lerpR(rnd, 0.2, 0.9), pu.z * sp + lerpR(rnd, -0.3, 0.3)];
      } else {
        const drop = dist > 0.45 && rnd() < 0.55;
        const sp = drop ? lerpR(rnd, 0.05, 0.5) : lerpR(rnd, 0.9, 3.0) * Math.sqrt(power) * (1.25 - 0.8 * Math.min(1, dist));
        const vy = n.y < -0.5 ? n.y * sp * 0.55 + lerpR(rnd, -0.7, 0.1) : (drop ? lerpR(rnd, -0.2, 0.3) : lerpR(rnd, 0.2, 1.4) + pu.y * 0.6);
        v = [n.x * sp + pu.x * lerpR(rnd, 0, 0.8), vy, n.z * sp + pu.z * lerpR(rnd, 0, 0.8)];
      }
      const rest = deb.add("mesh", { mesh, t: t + rnd() * 0.03, p0: P.toArray(), v, ground, scale: ONE.toArray(), half: 0.004, q0, flat: true,
        axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 6, 16) * (ground_ ? 0.3 : 1), flip: rnd() < 0.5, yawRest: rnd() * 6.283 });
      if (rnd() < 0.3) {
        pools.glint.add({ ground: ground - 1, t: rest.t, life: Math.max(1, duration - rest.t + 1), p0: [rest.pos[0], rest.pos[1] + 0.01, rest.pos[2]], v: [0, 0, 0], drag: 0,
          s0: lerpR(rnd, 0.05, 0.09), s1: 0.05, alpha: 0.7, fadeIn: 0.01, color: [0.92, 0.93, 0.86], seed: rnd() });
      }
    }
    // fine bits between the cells
    const nb = Math.round(THREE.MathUtils.clamp(W * Hh * 14 * power, 4, 50));
    for (let i = 0; i < nb; i++) {
      P.set(hu + lerpR(rnd, -0.3, 0.3) * w, hv + lerpR(rnd, -0.3, 0.3) * h, 0).applyMatrix4(Mw);
      const sp = ground_ ? lerpR(rnd, 0.3, 1.4) : lerpR(rnd, 0.8, 3.2) * Math.sqrt(power), s = lerpR(rnd, 0.015, 0.04);
      const vy = n.y < -0.5 ? n.y * sp * 0.5 + lerpR(rnd, -0.6, 0.2) : lerpR(rnd, 0.2, 1.6);
      const v = ground_ ? [lerpR(rnd, -sp, sp), lerpR(rnd, 0.2, 1), lerpR(rnd, -sp, sp)] : [n.x * sp + ax.x * lerpR(rnd, -0.6, 0.6), vy, n.z * sp + ax.z * lerpR(rnd, -0.6, 0.6)];
      deb.add("glass", { t: t + rnd() * 0.03, p0: P.toArray(), v, ground, scale: [s, 0.004, s * lerpR(rnd, 0.6, 1.2)], q0,
        axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 8, 20), color: [0.2, 0.29, 0.33].map((c) => c * lerpR(rnd, 0.8, 1.25)), flip: rnd() < 0.5 });
    }
    // the burst itself: a few glints with the shards, a breath of fine glass dust
    for (let i = 0; i < 12; i++) {
      P.set(hu + lerpR(rnd, -0.35, 0.35) * w, hv + lerpR(rnd, -0.35, 0.35) * h, 0).applyMatrix4(Mw);
      const sp = lerpR(rnd, 1, 3.5);
      pools.glint.add({ ground: ground - 1, t: t + rnd() * 0.05, life: lerpR(rnd, 0.25, 0.5), p0: P.toArray(), v: ground_ ? [lerpR(rnd, -1, 1), lerpR(rnd, 0.5, 1.5), lerpR(rnd, -1, 1)] : [n.x * sp, n.y < -0.5 ? n.y * sp * 0.4 + lerpR(rnd, -0.5, 0.2) : lerpR(rnd, 0.2, 1.5), n.z * sp], acc: [0, -6, 0], drag: 0.5,
        s0: 0.1, s1: 0.04, alpha: 0.9, fadeIn: 0.01, color: [0.92, 0.95, 0.95], seed: rnd() });
    }
    dustPuff(rnd, t, pos, 5, ground_ ? new THREE.Vector3(0, 0.3, 0) : n, { spread: 0.35 * w, speed: 1.2, s0: 0.2, s1: 0.9, alpha: 0.18, life: [0.8, 1.4], color: [0.7, 0.76, 0.78], ground });
    return { pos, n };
  }
  function crackOverlay(parent, w, h, hit, seed, offset) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: makeCrackTexture(seed, 0.5 + hit[0], 0.5 + hit[1]), color: 0xe6f4f8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.position.z = offset;
    m.renderOrder = 17;
    parent.add(m);
    noInk?.push(m);
    return m;
  }
  /** `by: actor`: the moment that actor's body passes through the pane (a figure through a window) and where it came from */
  function crossing(actor, c, n, ax, halfW, lead = 0.06) {
    const tr = tracks?.get?.(actor);
    if (!tr) return null;
    let prev = null;
    for (let t = 0; t <= duration; t += 1 / 60) {
      const r = rootAt(tr, t), d = (r.x - c.x) * n.x + (r.z - c.z) * n.z, u = (r.x - c.x) * ax.x + (r.z - c.z) * ax.z;
      if (prev && Math.sign(d) !== Math.sign(prev.d) && Math.abs(u) < halfW + 0.4) return { t: Math.max(0, t - lead), from: [prev.x, prev.z] };
      prev = { d, x: r.x, z: r.z };
    }
    return null;
  }
  function crossingSkylight(actor, c, yaw, w, h, lead = 0.06) {
    const tr = tracks?.get?.(actor);
    if (!tr) return null;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const inside = (rx, rz) => {
      const dx = rx - c.x, dz = rz - c.z;
      const lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
      return Math.abs(lx) <= w * 0.5 + 0.35 && Math.abs(lz) <= h * 0.5 + 0.35;
    };
    let prev = null;
    for (let t = 0; t <= duration; t += 1 / 60) {
      const r = rootAt(tr, t);
      const curIn = inside(r.x, r.z);
      const dY = (r.y ?? 0) - c.y;
      if (prev && curIn && prev.dY > 0.05 && dY <= 0.05) return { t: Math.max(0, t - lead), from: [r.x, r.z] };
      if (curIn && Math.abs(dY) <= 0.45 && (!prev || !prev.in || Math.abs(prev.dY) > 0.45)) return { t: Math.max(0, t - lead), from: prev ? [prev.x, prev.z] : [r.x, r.z] };
      prev = { in: curIn, dY, x: r.x, z: r.z };
    }
    return null;
  }
  function addGlass(e, rnd) {
    let power = e.power ?? 1;
    const ground = e.ground ?? 0, hit = e.hit || [lerpR(rnd, -0.15, 0.15), lerpR(rnd, -0.1, 0.15)];
    // a blast in reach breaks it (no t: only the blast; with t: whichever comes first)
    const byBlast = (c) => {
      const bl = e.blast === false ? null : blastHit(c);
      if (!bl || (e.by && e.t == null) || (e.t != null && bl.t >= e.t)) return false;
      T = bl.t; from = e.from || bl.from; power = Math.max(power, bl.power);
      return true;
    };
    const crackAt = e.crackAt;
    let T = e.t ?? 0, from = e.from;
    if (e.prefab) {
      const inst = prefabs?.get(e.prefab), gm = prefabCtx?.glassMat;
      if (!inst || !gm) return console.warn(`[H3 fx] glass: no prefab "${e.prefab}" (or no glass material) — skipped`);
      const panes = [];
      for (const o of inst.objects || []) o.traverse((m) => m.isMesh && m.material === gm && panes.push(m));
      if (!panes.length) return console.warn(`[H3 fx] glass: prefab "${e.prefab}" has no glass — skipped`);
      inst.update?.(T);
      if (e.by) {
        panes[0].updateWorldMatrix(true, false);
        const c = new THREE.Vector3().setFromMatrixPosition(panes[0].matrixWorld), n = new THREE.Vector3(0, 0, 1).transformDirection(panes[0].matrixWorld), ax = new THREE.Vector3(1, 0, 0).transformDirection(panes[0].matrixWorld);
        const cr = crossing(e.by, c, n, ax, (panes[0].geometry.parameters?.width ?? 0.5) / 2, e.lead ?? 0.06);
        if (!cr) return console.warn(`[H3 fx] glass: "${e.by}" never passes through ${e.prefab} — skipped`);
        T = cr.t;
        from = from || cr.from;
        inst.update?.(T);
      }
      if (!e.by) {
        panes[0].updateWorldMatrix(true, false);
        if (byBlast(new THREE.Vector3().setFromMatrixPosition(panes[0].matrixWorld))) inst.update?.(T);
        else if (e.t == null) return console.warn(`[H3 fx] glass: prefab "${e.prefab}" has no t, no by, no blast in reach — skipped`);
      }
      for (const m of panes) {
        m.updateWorldMatrix(true, false);
        const pw = m.geometry.parameters?.width ?? 0.5, ph = m.geometry.parameters?.height ?? 0.5;
        const c = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld), n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld);
        const res = shatter(rnd, T, m.matrixWorld.clone(), pw, ph, sideSign(c, n, from), power, ground, { hit, stuck: true });
        const s0 = m.scale.clone();
        const crack = crackAt != null ? crackOverlay(m, pw, ph, hit, Math.floor(rnd() * 1e5), 0.002) : null;
        actions.push((t) => {
          if (t >= T) m.scale.setScalar(1e-4);
          else m.scale.copy(s0);
          if (crack) crack.material.opacity = t < crackAt ? 0 : Math.min(0.9, (t - crackAt) / 0.04);
        });
        timeline.push({ t: T, kind: "glass", at: res.pos.toArray(), power: pw * ph * power });
        if (crackAt != null) timeline.push({ t: crackAt, kind: "glass_crack", at: res.pos.toArray(), power });
      }
      return;
    }
    const w = e.w ?? 1.2, h = e.h ?? 1.0, yaw = (e.yaw ?? 0) * DEG, sky = !!e.skylight, sheet = !!e.sheet && !sky;
    if (sky && e.at.length < 3) return console.warn("[H3 fx] glass: a skylight needs at: [x, y, z] (y = its height) — skipped");
    const at = e.at.length >= 3 ? e.at : [e.at[0], (e.sill ?? (sheet ? 0 : 0.9)) + h / 2, e.at[1]];
    const g = new THREE.Group();
    g.position.set(at[0], at[1], at[2]);
    g.rotation.order = "YXZ";
    g.rotation.y = yaw;
    if (sky) g.rotation.x = -Math.PI / 2; // lying flat, its face up
    const nrm = sky ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), axw = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    if (e.by && sky) {
      const cr = crossingSkylight(e.by, g.position, yaw, w, h, e.lead ?? 0.06);
      if (!cr) return console.warn(`[H3 fx] glass: "${e.by}" never passes through skylight at ${at.map((v) => v.toFixed(1))} — skipped`);
      T = cr.t;
      from = from || cr.from;
    } else if (e.by) {
      const cr = crossing(e.by, g.position, nrm, axw, w / 2, e.lead ?? 0.06);
      if (!cr) return console.warn(`[H3 fx] glass: "${e.by}" never passes through the pane at ${at.map((v) => v.toFixed(1))} — skipped`);
      T = cr.t;
      from = from || cr.from;
    }
    const blasted = !e.by && byBlast(g.position);
    if (!blasted && e.t == null && !e.by) return console.warn(`[H3 fx] glass at ${at.map((v) => v.toFixed(1))}: no t, no by, no blast in reach — skipped`);
    // (a sheet tips over whole about its bottom edge: the pane hangs in a pivot there)
    const pivot = new THREE.Group();
    pivot.position.set(0, -h / 2, 0);
    g.add(pivot);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: sheenPane.map, alphaMap: sheenPane.alpha, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    pane.position.set(0, h / 2, 0);
    pane.renderOrder = 16;
    pivot.add(pane);
    noInk?.push(pane);
    if (e.frame ?? !sheet) {
      const fm = new THREE.MeshStandardMaterial({ color: 0x22292c, roughness: 0.6 }), fw = 0.06, fd = 0.08;
      for (const [sx, sy, x, y] of [[w + 2 * fw, fw, 0, h / 2 + fw / 2], [w + 2 * fw, fw, 0, -h / 2 - fw / 2], [fw, h, -w / 2 - fw / 2, 0], [fw, h, w / 2 + fw / 2, 0]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, fd), fm);
        b.position.set(x, y, 0);
        b.castShadow = true;
        g.add(b);
      }
    }
    const crack = crackAt != null ? crackOverlay(pane, w, h, hit, Math.floor(rnd() * 1e5), 0.003) : null;
    scene.add(g);
    g.updateMatrixWorld(true);
    // a skylight: the shards drop (or pop up first when a blast breaks it)
    const sign = sky ? ((e.up ?? blasted) ? 1 : -1) : sideSign(g.position, nrm, from);
    if (!sheet) {
      const res = shatter(rnd, T, pane.matrixWorld.clone(), w, h, sign, power, ground, { hit, stuck: e.frame !== false });
      actions.push((t) => {
        pane.visible = t < T;
        if (crack) crack.material.opacity = t < crackAt ? 0 : Math.min(0.9, (t - crackAt) / 0.04);
      });
      timeline.push({ t: T, kind: "glass", at: res.pos.toArray(), power: w * h * power });
    } else {
      // falls flat away from the push, shatters where it lands
      const Tf = e.fall ?? Math.max(0.5, Math.sqrt((2 * h) / 9.81) * 1.25);
      pivot.rotation.x = sign * Math.PI / 2;
      g.updateMatrixWorld(true);
      const flatM = pane.matrixWorld.clone();
      pivot.rotation.x = 0;
      g.updateMatrixWorld(true);
      const res = shatter(rnd, T + Tf, flatM, w, h, 1, power, ground, { hit: [0, 0], mode: "ground" });
      actions.push((t) => {
        const a = t - T;
        pivot.rotation.x = a <= 0 ? 0 : sign * (Math.PI / 2) * Math.min(1, (a / Tf) * (a / Tf));
        pane.visible = t < T + Tf;
        if (crack) crack.material.opacity = t < crackAt ? 0 : Math.min(0.9, (t - crackAt) / 0.04);
      });
      timeline.push({ t: T, kind: "glass_tip", at: g.position.toArray(), power }, { t: T + Tf, kind: "glass", at: res.pos.toArray(), power: w * h * power });
    }
    if (crackAt != null) timeline.push({ t: crackAt, kind: "glass_crack", at: g.position.toArray(), power });
  }

  // ------------------------------------------------------------------ a door blown off
  function addDoorBlast(e, rnd) {
    const inst = prefabs?.get(e.prefab);
    const leaf = inst?.leaf || inst?.group?.children?.find((c) => c.userData?.doorLeaf || (c.isMesh && c.geometry?.parameters?.width));
    if (!leaf) return console.warn(`[H3 fx] door_blast: no hinged_door "${e.prefab}" — skipped`);
    const T = e.t ?? 0, P = e.power ?? 1, ground = e.ground ?? 0;
    inst.update?.(T);
    leaf.updateWorldMatrix(true, true);
    const dims = leaf.userData?.doorLeaf || leaf.geometry?.parameters;
    const { width: w, height: h, depth: th } = dims;
    const C0 = new THREE.Vector3(), Qd = new THREE.Quaternion(), S0 = new THREE.Vector3();
    leaf.matrixWorld.decompose(C0, Qd, S0);
    const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(Qd).setY(0).normalize();
    const dir = nrm.clone().multiplyScalar(sideSign(C0, nrm, e.from));
    const k = new THREE.Vector3().crossVectors(UP, dir).normalize();
    const B0 = C0.clone().addScaledVector(UP, -h / 2);
    // the flying copy (with its glass, which breaks)
    const fly = new THREE.Group(), copy = leaf.clone(true);
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    fly.add(copy);
    scene.add(fly);
    const glassKids = [];
    leaf.children.forEach((c, i) => {
      if (c.isMesh && c.material === prefabCtx?.glassMat) glassKids.push({ src: c, cp: copy.children[i] });
    });
    for (const gk of glassKids) {
      gk.src.updateWorldMatrix(true, false);
      shatter(rnd, T, gk.src.matrixWorld.clone(), gk.src.geometry.parameters.width, gk.src.geometry.parameters.height, 1, P, ground, { hit: [0, 0] });
      gk.cp.visible = false;
    }
    const D = (e.dist ?? 2.6) * P, kd = 3.2, vup = 1.6 * Math.sqrt(P), tl = (2 * vup) / 9.81, Tf = e.fall ?? 0.62, tw = lerpR(rnd, -0.45, 0.45);
    const R = new THREE.Quaternion(), Rk = new THREE.Quaternion(), Ry = new THREE.Quaternion(), V = new THREE.Vector3();
    const s0 = leaf.scale.clone();
    actions.push((t) => {
      const a = t - T;
      leaf.scale.copy(a >= 0 ? V.setScalar(1e-4) : s0);
      fly.visible = a >= 0;
      if (a < 0) return;
      const d = D * (1 - Math.exp(-kd * a)), lift = a < tl ? vup * a - 4.905 * a * a : 0;
      let th0;
      if (a < Tf) th0 = (Math.PI / 2) * (a / Tf) * (a / Tf);
      else th0 = Math.PI / 2 - 0.1 * Math.exp(-9 * (a - Tf)) * Math.abs(Math.sin(14 * (a - Tf)));
      Ry.setFromAxisAngle(UP, tw * (1 - Math.exp(-4 * a)));
      Rk.setFromAxisAngle(k, th0);
      R.copy(Ry).multiply(Rk);
      V.copy(UP).multiplyScalar(h / 2).applyQuaternion(R);
      fly.position.copy(B0).addScaledVector(dir, d).addScaledVector(UP, lift + (th / 2) * Math.sin(th0)).add(V);
      fly.quaternion.copy(R).multiply(Qd);
    });
    const land = B0.clone().addScaledVector(dir, D * (1 - Math.exp(-kd * Tf)) + h / 2);
    // splinters off the lock and hinge edges, sparks at the hinges, dust through the frame and where it lands
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(Qd).normalize(), q0 = Qd.clone();
    const Pp = new THREE.Vector3();
    if (e.splinters !== false) {
      for (let i = 0; i < Math.round(16 * P); i++) {
        const u = rnd() < 0.5 ? -0.5 : 0.5;
        Pp.copy(C0).addScaledVector(side, u * w + lerpR(rnd, -0.08, 0.08)).addScaledVector(UP, lerpR(rnd, -0.45, 0.45) * h);
        const sp = lerpR(rnd, 2, 6) * Math.sqrt(P);
        deb.add("wood", { t: T + rnd() * 0.04, p0: Pp.toArray(), v: [dir.x * sp + lerpR(rnd, -1, 1), lerpR(rnd, 0.4, 2.6), dir.z * sp + lerpR(rnd, -1, 1)], ground,
          scale: [lerpR(rnd, 0.12, 0.38), lerpR(rnd, 0.015, 0.03), lerpR(rnd, 0.025, 0.05)], q0, spin: lerpR(rnd, 8, 18), color: (e.splinterColor || [0.3, 0.2, 0.12]).map((c) => c * lerpR(rnd, 0.75, 1.2)) });
      }
    }
    for (let i = 0; i < 18; i++) {
      const u = rnd() < 0.5 ? -0.5 : 0.5;
      Pp.copy(C0).addScaledVector(side, u * w).addScaledVector(UP, (rnd() < 0.5 ? -0.35 : 0.35) * h);
      const sp = lerpR(rnd, 3, 8);
      pools.spark.add({ ground, t: T + rnd() * 0.05, life: lerpR(rnd, 0.3, 0.8), p0: Pp.toArray(), v: [dir.x * sp + lerpR(rnd, -2, 2), lerpR(rnd, -1, 3), dir.z * sp + lerpR(rnd, -2, 2)], acc: [0, -9.81, 0], drag: 0.8, s0: 0.025, s1: 0.015, alpha: 1, seed: rnd() });
    }
    dustPuff(rnd, T, C0, Math.round(14 * P), dir, { spread: 0.5, speed: 2.4 * P, s0: 0.4, s1: 1.8, alpha: 0.36, ground });
    dustPuff(rnd, T + Tf, land.clone().setY(ground + 0.2), 12, new THREE.Vector3(0, 0.2, 0), { spread: h * 0.45, speed: 1.6, s0: 0.3, s1: 1.6, alpha: 0.4, life: [1.4, 2.4], ground });
    timeline.push({ t: T, kind: "door_blast", at: C0.toArray(), power: P }, { t: T + Tf, kind: "door_land", at: land.toArray(), power: P });
  }

  // ------------------------------------------------------------------ a wall breached (at once, or hit by hit)
  function addWallBreak(e, rnd) {
    const inst = prefabs?.get(e.prefab), sp = prefabSpec(e.prefab), mesh = inst?.mesh;
    if (!mesh || !sp) return console.warn(`[H3 fx] wall_break: no wall_box "${e.prefab}" — skipped`);
    // `hits: [t, …]`: a pickaxe / a ram — the hole grows a step on each hit; else one breach at `t`
    const hits = Array.isArray(e.hits) && e.hits.length ? [...e.hits].sort((x, y) => x - y) : [e.t ?? 0];
    const T = hits[0], P = e.power ?? (hits.length > 1 ? 0.45 : 1), [sx, sy, sz] = sp.size, alongX = sx >= sz;
    const L = alongX ? sx : sz, H = sy, D = alongX ? sz : sx, floor = !!e.floor;
    const ground = e.ground ?? sp.pos[1] - H / 2;
    const C = new THREE.Vector3(...sp.pos);
    const along = alongX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1); // shape x (after the turn for a z wall)
    const nrm = alongX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const at = e.at ? (e.at.length >= 3 ? e.at : [e.at[0], null, e.at[1]]) : [C.x, null, C.z];
    const hw = Math.min((e.w ?? 1.4) / 2, L / 2 - 0.15), hh = Math.min(e.h ?? 1.6, H - 0.15) / (floor ? 1 : 2);
    let cu = alongX ? at[0] - C.x : -(at[2] - C.z);
    cu = THREE.MathUtils.clamp(cu, -L / 2 + hw + 0.08, L / 2 - hw - 0.08);
    let cv = floor ? -H / 2 : at[1] != null ? at[1] - C.y : 0;
    if (!floor) cv = THREE.MathUtils.clamp(cv, -H / 2 + hh + 0.08, H / 2 - hh - 0.08);
    // the jagged outline of the full hole (an arch from the floor when `floor`); each stage is it scaled about its root
    const pts = [];
    if (floor) {
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI * (i / n), j = i === 0 || i === n ? 1 : lerpR(rnd, 0.86, 1.08);
        pts.push([Math.cos(a) * hw * j, Math.max(0, Math.sin(a) * hh * j)]);
      }
      pts[0][1] = pts[n][1] = 0;
      pts.reverse(); // left to right along the bottom edge
    } else {
      const n = 20;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + lerpR(rnd, -0.1, 0.1), j = lerpR(rnd, 0.86, 1.08);
        pts.push([Math.cos(a) * hw * j, Math.sin(a) * hh * j]);
      }
    }
    const nS = hits.length, scaleOf = (k) => (nS === 1 ? 1 : 0.35 + 0.65 * (k / (nS - 1)));
    const holedGeo = (sc) => {
      const P2 = (p) => new THREE.Vector2(cu + p[0] * sc, cv + p[1] * sc);
      let shape;
      if (floor) {
        shape = new THREE.Shape([new THREE.Vector2(-L / 2, -H / 2), ...pts.map(P2), new THREE.Vector2(L / 2, -H / 2), new THREE.Vector2(L / 2, H / 2), new THREE.Vector2(-L / 2, H / 2)]);
      } else {
        shape = new THREE.Shape([new THREE.Vector2(-L / 2, -H / 2), new THREE.Vector2(L / 2, -H / 2), new THREE.Vector2(L / 2, H / 2), new THREE.Vector2(-L / 2, H / 2)]);
        shape.holes.push(new THREE.Path(pts.map(P2)));
      }
      const g = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, steps: 1 });
      g.translate(0, 0, -D / 2);
      const pa = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + L / 2) / L, (pa.getY(i) + H / 2) / H);
      uv.needsUpdate = true;
      if (!alongX) g.rotateY(Math.PI / 2);
      g.computeVertexNormals();
      return g;
    };
    const stages = hits.map((_, k) => holedGeo(scaleOf(k)));
    const solid = mesh.geometry;
    const stageAt = (t) => {
      let k = -1;
      for (let i = 0; i < nS; i++) if (t >= hits[i]) k = i;
      return k;
    };
    // the wall's collider follows the hole (pieces beside / above / below it), for actors the world colliders hold
    const cols = sp.collider && sp.id ? prefabCtx?.colliders : null;
    const solidCol = cols?.map.get(sp.id);
    const colParts = cols ? stages.map((_, k) => {
      const sc = scaleOf(k), u0 = cu - hw * sc, u1 = cu + hw * sc, v0 = floor ? -H / 2 : cv - hh * sc, v1 = floor ? -H / 2 + hh * sc : cv + hh * sc;
      const parts = [[-L / 2, u0, -H / 2, H / 2], [u1, L / 2, -H / 2, H / 2], [u0, u1, v1, H / 2], [u0, u1, -H / 2, v0]].filter((r) => r[1] - r[0] > 0.05 && r[3] - r[2] > 0.05);
      return parts.map(([a0, a1, b0, b1]) => {
        const mu = (a0 + a1) / 2, mv = (b0 + b1) / 2, c = C.clone().addScaledVector(along, mu).addScaledVector(UP, mv);
        return { c: c.toArray(), size: alongX ? [a1 - a0, b1 - b0, D] : [D, b1 - b0, a1 - a0] };
      });
    }) : null;
    let colStage = -2;
    actions.push((t) => {
      const k = stageAt(t), g = k < 0 ? solid : stages[k];
      if (mesh.geometry !== g) mesh.geometry = g;
      if (cols && k !== colStage) {
        for (const key of [...cols.map.keys()]) if (key.startsWith(sp.id + ":hole")) cols.map.delete(key);
        if (k < 0) cols.map.set(sp.id, solidCol);
        else {
          cols.map.delete(sp.id);
          colParts[k].forEach((q, i) => cols.setBox(`${sp.id}:hole${i}`, q.c, q.size, sp.collider));
        }
        colStage = k;
      }
    });
    // pieces out of the hole, away from the blow — each stage throws what it opens
    const sign = sideSign(C, nrm, e.from), out = nrm.clone().multiplyScalar(sign);
    const brick = (e.material ?? "brick") === "brick";
    // (the pieces take the wall's own colour — a textured wall gives it as `color` on the event)
    const wc = sp.color != null && !sp.tex ? new THREE.Color(sp.color) : null;
    const tone = e.color || (wc ? [wc.r, wc.g, wc.b] : brick ? [0.42, 0.2, 0.14] : [0.4, 0.39, 0.37]);
    const area = Math.PI * hw * hh * (floor ? 0.5 : 1);
    const Ntot = Math.round(THREE.MathUtils.clamp(area * (brick ? 34 : 22) * Math.max(P, 0.8), 12, 170));
    const yaw = alongX ? 0 : Math.PI / 2, q0 = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    const Pp = new THREE.Vector3(), centre = C.clone().addScaledVector(along, cu).addScaledVector(UP, floor ? -H / 2 + hh * 0.45 : cv);
    const dcol = brick ? [0.47, 0.36, 0.3] : [0.46, 0.44, 0.41];
    hits.forEach((th, k) => {
      const s0 = k === 0 ? 0 : scaleOf(k - 1), s1 = scaleOf(k), share = s1 * s1 - s0 * s0;
      const N = Math.max(4, Math.round(Ntot * share));
      for (let i = 0; i < N; i++) {
        const r = Math.sqrt(s0 * s0 + (s1 * s1 - s0 * s0) * rnd()), a = floor ? Math.PI * rnd() : rnd() * Math.PI * 2;
        const u = cu + Math.cos(a) * hw * r * 0.92, v = floor ? -H / 2 + Math.sin(a) * hh * r * 0.92 : cv + Math.sin(a) * hh * r * 0.92;
        Pp.copy(C).addScaledVector(along, u).addScaledVector(UP, v).addScaledVector(nrm, lerpR(rnd, -0.4, 0.4) * D);
        const near = rnd() < (nS > 1 ? 0.45 : 0.25), spd = near ? lerpR(rnd, 0.2, 1.2) : lerpR(rnd, 2, 6.5) * Math.sqrt(P), sg = near && rnd() < 0.4 ? -1 : 1;
        const v3 = [out.x * spd * sg + along.x * lerpR(rnd, -1.2, 1.2), lerpR(rnd, 0.4, 3) * Math.sqrt(Math.max(P, 0.5)), out.z * spd * sg + along.z * lerpR(rnd, -1.2, 1.2)];
        const col = tone.map((c) => c * lerpR(rnd, 0.75, 1.2));
        if (brick && rnd() < 0.72) {
          const half = rnd() < 0.3 ? 0.5 : 1;
          deb.add("brick", { t: th + rnd() * 0.05, p0: Pp.toArray(), v: v3, ground, scale: [0.22 * half * lerpR(rnd, 0.9, 1.05), 0.065, 0.105], q0, spin: lerpR(rnd, 6, 14), color: col, flip: rnd() < 0.5 });
        } else {
          const sz = lerpR(rnd, brick ? 0.04 : 0.06, brick ? 0.09 : 0.22), sy2 = lerpR(rnd, 0.4, 0.8);
          deb.add("rubble", { t: th + rnd() * 0.05, p0: Pp.toArray(), v: v3, ground, scale: [sz, sz * sy2, sz * lerpR(rnd, 0.6, 1)], spin: lerpR(rnd, 6, 14), color: col });
        }
      }
      const pk = Math.sqrt(share) * (nS > 1 ? 0.7 : 1), cst = C.clone().addScaledVector(along, cu).addScaledVector(UP, floor ? -H / 2 + hh * s1 * 0.45 : cv);
      // (a battering hit: a small dirty puff outside only — a big pale cloud would fill the hole and hide it growing)
      const bat = nS > 1;
      dustPuff(rnd, th, cst.clone().addScaledVector(out, D), Math.round(26 * P * pk) + 3, out, { spread: Math.max(hw * s1, 0.3) * (bat ? 0.6 : 1), speed: 3 * P, s0: bat ? 0.25 : 0.5, s1: (bat ? 1.1 : 2.3) * Math.max(0.5, pk), alpha: bat ? 0.3 : 0.55, color: bat ? dcol.map((c) => c * 0.7) : dcol, ground });
      if (!bat) dustPuff(rnd, th, cst.clone().addScaledVector(out, -D), Math.round(8 * pk) + 2, out.clone().negate(), { spread: hw * s1 * 0.7, speed: 1.2, s0: 0.4, s1: 1.6, alpha: 0.22, color: dcol, ground });
      timeline.push({ t: th, kind: nS > 1 ? "wall_hit" : "wall_break", at: cst.toArray(), power: P * area * share });
    });
    const tl = hits[nS - 1];
    dustPuff(rnd, tl + 0.6, centre.clone().addScaledVector(out, D + 0.8).setY(ground + 0.3), 10, new THREE.Vector3(0, 0.1, 0), { spread: hw + 0.6, speed: 0.5, s0: 0.8, s1: 2.6, alpha: 0.3, life: [3.5, 5.5], color: dcol, ground });
  }

  // ------------------------------------------------------------------ boards nailed across an opening, snapping
  /**
   * { kind: "boards", at: [x, z] | [x, y, z] (the opening's foot), w: 1.1, h: 2.0, yaw: 0, n: 3, from: [x, z],
   *   hits: [t, …] (one board snaps per hit, the middle first) | t (all at once), color, side: 1 | -1 }
   * The boards sit on the face away from the blow (nailed on the inside); a snapped board breaks in two halves that fall.
   */
  function addBoards(e, rnd) {
    const w = e.w ?? 1.1, h = e.h ?? 2.0, yaw = (e.yaw ?? 0) * DEG, nB = Math.max(1, e.n ?? 3), ground = e.ground ?? 0;
    const at = e.at.length >= 3 ? e.at : [e.at[0], ground, e.at[1]];
    const foot = new THREE.Vector3(at[0], at[1], at[2]);
    const nrm = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), axw = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const sign = e.side ?? sideSign(foot, nrm, e.from), out = nrm.clone().multiplyScalar(sign);
    const times = Array.isArray(e.hits) && e.hits.length ? [...e.hits].sort((x, y) => x - y) : null;
    const order = Array.from({ length: nB }, (_, i) => i).sort((i, j) => Math.abs(i - (nB - 1) / 2) - Math.abs(j - (nB - 1) / 2));
    const col = e.color || [0.45, 0.32, 0.2];
    const len = w + 0.3, bh = e.boardH ?? 0.16, bt = 0.03;
    const Qyaw = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    for (let i = 0; i < nB; i++) {
      const y = at[1] + h * (0.22 + (0.62 * (i + 0.5)) / nB) + lerpR(rnd, -0.05, 0.05);
      const tilt = lerpR(rnd, -0.14, 0.14);
      const k = order.indexOf(i), tb = times ? times[Math.min(k, times.length - 1)] : (e.t ?? 0) + k * 0.03;
      if (times && k >= times.length) continue; // fewer hits than boards: the rest hold
      const c = foot.clone().setY(y).addScaledVector(out, 0.06 + bt / 2);
      const Qb = Qyaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt));
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(...col.map((v) => v * lerpR(rnd, 0.85, 1.15))), roughness: 0.85 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(len, bh, bt), mat);
      board.position.copy(c);
      board.quaternion.copy(Qb);
      board.castShadow = true;
      scene.add(board);
      actions.push((t) => (board.visible = t < tb));
      // the two halves: from the break point (near the middle), thrown away from the blow, tumbling
      const bx = lerpR(rnd, -0.15, 0.15) * len, lens = [len / 2 + bx, len / 2 - bx];
      const along = new THREE.Vector3(1, 0, 0).applyQuaternion(Qb);
      [-1, 1].forEach((sd, j) => {
        const L = lens[j], mid = sd < 0 ? -len / 2 + L / 2 : len / 2 - L / 2;
        const geo = new THREE.BoxGeometry(L, bt, bh); // lying-flat form: thin axis Y
        const half = new THREE.Mesh(geo, mat);
        half.castShadow = true;
        const p0 = c.clone().addScaledVector(along, mid);
        const sp = lerpR(rnd, 1.2, 3.2);
        deb.add("mesh", { mesh: half, t: tb, p0: p0.toArray(), v: [out.x * sp + along.x * sd * lerpR(rnd, 0.3, 1.2), lerpR(rnd, 0.3, 1.6), out.z * sp + along.z * sd * lerpR(rnd, 0.3, 1.2)],
          ground, scale: [1, 1, 1], half: bt / 2, q0: Qb.clone().multiply(RX), flat: true, axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 5, 11), yawRest: yaw + lerpR(rnd, -0.8, 0.8) });
      });
      const bp = c.clone().addScaledVector(along, -len / 2 + lens[0]);
      for (let s2 = 0; s2 < 6; s2++) {
        const sp = lerpR(rnd, 1.5, 4);
        deb.add("wood", { t: tb + rnd() * 0.03, p0: bp.toArray(), v: [out.x * sp + lerpR(rnd, -0.8, 0.8), lerpR(rnd, 0.5, 2.4), out.z * sp + lerpR(rnd, -0.8, 0.8)], ground,
          scale: [lerpR(rnd, 0.08, 0.22), lerpR(rnd, 0.012, 0.02), lerpR(rnd, 0.02, 0.035)], q0: Qb, spin: lerpR(rnd, 8, 18), color: col.map((v) => v * lerpR(rnd, 0.8, 1.2)) });
      }
      dustPuff(rnd, tb, bp, 4, out, { spread: 0.15, speed: 1, s0: 0.15, s1: 0.7, alpha: 0.3, life: [0.8, 1.4], color: [0.5, 0.42, 0.34], ground });
      timeline.push({ t: tb, kind: "board_snap", at: bp.toArray(), power: 1 });
    }
  }

  return {
    kinds,
    timeline,
    add(e, rnd) {
      if (e.kind === "glass") addGlass(e, rnd);
      else if (e.kind === "door_blast") addDoorBlast(e, rnd);
      else if (e.kind === "wall_break") addWallBreak(e, rnd);
      else if (e.kind === "boards") addBoards(e, rnd);
    },
    apply(t) {
      for (const f of actions) f(t);
    },
  };
}
