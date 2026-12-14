// Shared by item-preview.js (the PNG sheet) and gallery.js (the review dashboard): an item model → a three.js group with one
// sub-group per joint (pivot + axis), posed by `pose` { joint: value }; anchor markers; the 1.83 m scale figure.
import { buildModel, meshBySlotN, resolvePalette } from './kit.mjs';

export function itemMaterials(THREE, palette, toon) {
  const CLEAR = new Set(palette.items?.clear || []), EMIT = new Set(palette.items?.emissive || []);
  const material = (slot, hex) => {
    if (EMIT.has(slot)) return new THREE.MeshBasicMaterial({ color: hex });
    const m = toon(hex);
    if (CLEAR.has(slot)) { m.transparent = true; m.opacity = 0.4; m.depthWrite = false; }
    return m;
  };
  return { CLEAR, EMIT, material };
}

function buildScrollTreadTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfcfcf';
  ctx.fillRect(0, 0, 64, 64);
  // Crisp transverse track grouser bar + dark recess shadow (multiplied by slot colour)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6, 2, 18, 60);
  ctx.fillStyle = '#757575';
  ctx.fillRect(24, 0, 10, 64);
  ctx.fillStyle = '#a2a2a2';
  ctx.fillRect(0, 0, 64, 5);
  ctx.fillRect(0, 59, 64, 5);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function convexHull2D(pts) {
  const uniq = [];
  for (const p of pts) {
    if (!uniq.some((q) => Math.abs(q[0] - p[0]) < 1e-4 && Math.abs(q[1] - p[1]) < 1e-4)) uniq.push(p);
  }
  if (uniq.length < 3) return uniq;
  uniq.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const p of uniq) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  const hi = [];
  for (let i = uniq.length - 1; i >= 0; i--) { const p = uniq[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  const hull = [...lo.slice(0, -1), ...hi.slice(0, -1)];
  // Order clockwise in (z, y) so top run advances toward +Z and bottom run toward -Z
  let area2 = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  if (area2 > 0) hull.reverse();
  return hull;
}

function buildScrollRig(THREE, r, j, inn, beltMeshes, cleatMat) {
  const profParts = r.parts.filter((p) => (p.node ?? null) === j.name && p.prim === 'profile' && p.tris.length);
  const srcParts = profParts.length ? profParts : r.parts.filter((p) => (p.node ?? null) === j.name && p.tris.length);
  const zyPts = [];
  let xMin = Infinity, xMax = -Infinity;
  for (const p of srcParts) {
    for (const v of p.tris) {
      zyPts.push([v[2], v[1]]);
      if (v[0] < xMin) xMin = v[0];
      if (v[0] > xMax) xMax = v[0];
    }
  }
  const loop = convexHull2D(zyPts);
  if (loop.length < 3 || !Number.isFinite(xMin)) return null;
  const xMid = (xMin + xMax) * 0.5;
  const beltW = Math.max(0.12, xMax - xMin);
  const edges = [];
  let perim = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const dz = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dz, dy) || 1e-4;
    const tz = dz / len, ty = dy / len;
    edges.push({ az: a[0], ay: a[1], bz: b[0], by: b[1], len, s0: perim, tz, ty, nz: -ty, ny: tz });
    perim += len;
  }
  const pitch = 0.36;
  const projectS = (z, y) => {
    let bestD2 = Infinity, bestS = 0;
    for (const e of edges) {
      const dz = e.bz - e.az, dy = e.by - e.ay;
      const u = Math.max(0, Math.min(1, ((z - e.az) * dz + (y - e.ay) * dy) / (e.len * e.len)));
      const pz = e.az + dz * u, py = e.ay + dy * u;
      const d2 = (z - pz) * (z - pz) + (y - py) * (y - py);
      if (d2 < bestD2) { bestD2 = d2; bestS = e.s0 + u * e.len; }
    }
    return bestS;
  };
  const tex = buildScrollTreadTexture(THREE);
  const beltSlots = new Set(profParts.map((p) => p.mat));
  for (const bm of beltMeshes) {
    if (beltSlots.size && !beltSlots.has(bm.slot)) continue;
    const pos = bm.mesh.geometry.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      uv[i * 2] = projectS(z, y) / pitch;
      uv[i * 2 + 1] = (x - xMin) / beltW;
    }
    bm.mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (tex) {
      bm.mesh.material = bm.mesh.material.clone();
      bm.mesh.material.map = tex;
      bm.mesh.material.needsUpdate = true;
    }
  }
  const count = Math.max(16, Math.round(perim / 0.42));
  const cleatGeo = new THREE.BoxGeometry(beltW + 0.025, 0.024, 0.105);
  const cleats = new THREE.InstancedMesh(cleatGeo, cleatMat, count);
  cleats.castShadow = true;
  cleats.receiveShadow = true;
  cleats.name = `cleats:${j.name}`;
  inn.add(cleats);

  const sampleAt = (s) => {
    const sw = ((s % perim) + perim) % perim;
    let e = edges[edges.length - 1];
    for (let i = 0; i < edges.length; i++) {
      if (sw <= edges[i].s0 + edges[i].len + 1e-6) { e = edges[i]; break; }
    }
    const u = Math.max(0, Math.min(1, (sw - e.s0) / e.len));
    return {
      z: e.az + (e.bz - e.az) * u,
      y: e.ay + (e.by - e.ay) * u,
      tz: e.tz, ty: e.ty, nz: e.nz, ny: e.ny,
    };
  };
  const dummy = new THREE.Object3D();
  const update = (v) => {
    if (tex) {
      const off = (v / pitch) % 1;
      tex.offset.x = -(off < 0 ? off + 1 : off);
    }
    for (let i = 0; i < count; i++) {
      const pt = sampleAt((i / count) * perim + v);
      const lift = pt.ny < -0.5 ? 0.002 : 0.011;
      dummy.position.set(xMid, pt.y + pt.ny * lift, pt.z + pt.nz * lift);
      dummy.rotation.set(Math.atan2(-pt.ty, pt.tz), 0, 0);
      dummy.updateMatrix();
      cleats.setMatrixAt(i, dummy.matrix);
    }
    cleats.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { update };
}

export function buildItem(THREE, { mod, meta, palette, LIB, toon, params = {}, lod = 0, pose = {} }) {
  const { CLEAR, material } = itemMaterials(THREE, palette, toon);
  const p = { ...(meta.defaults || {}), ...params }, r = buildModel(mod, p, lod, LIB), col = resolvePalette(palette, p.city || 'BEL', p.seed ?? 1);
  const root = new THREE.Group(), inner = new Map([[null, root]]), outers = new Map();
  const fill = (g, node) => {
    const created = [];
    for (const [slot, { pos, nrm }] of Object.entries(meshBySlotN(r, node))) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const m = new THREE.Mesh(geo, material(slot, col[slot] || '#ff00ff')); m.castShadow = !CLEAR.has(slot); m.receiveShadow = true; g.add(m);
      if (meta?.id === 'furniture') m.userData.finishSlot = slot;
      created.push({ slot, mesh: m });
    }
    return created;
  };
  fill(root, null);
  for (const j of r.joints) {
    const outer = new THREE.Group(), inn = new THREE.Group();
    inn.position.set(-j.pivot[0], -j.pivot[1], -j.pivot[2]);
    outer.add(inn); (inner.get(j.parent ?? null) || root).add(outer); inner.set(j.name, inn);
    const created = fill(inn, j.name);
    let scroll = null;
    if (j.kind === 'scroll') {
      const cleatSlot = p.state === 'burnt' ? 'soot' : 'metal_dark';
      scroll = buildScrollRig(THREE, r, j, inn, created, material(cleatSlot, col[cleatSlot] || '#1e2024'));
    }
    outers.set(j.name, { outer, j, scroll });
  }
  // set one joint (hinge / spin in degrees, slide / scroll in metres) — live, without rebuilding
  const setJoint = (name, v) => {
    const o = outers.get(name); if (!o) return;
    const { outer, j, scroll } = o, ax = new THREE.Vector3(...j.axis);
    outer.position.set(...j.pivot); outer.quaternion.identity();
    if (j.kind === 'scroll') { scroll?.update(v); return; }
    if (j.kind === 'slide') outer.position.addScaledVector(ax, v); else outer.quaternion.setFromAxisAngle(ax, (v * Math.PI) / 180);
  };
  for (const j of r.joints) setJoint(j.name, pose[j.name] ?? j.rest ?? 0);
  // part(name) = the group of one joint (H3 F7: a bonnet or a door blown off a car is hidden here and flown as a copy)
  // innerNode(name) = child frame inside that joint whose coordinates match model-space (for live anchor tracking)
  return {
    g: root, r, p, setJoint,
    part: (name) => (outers.get(name) || {}).outer || null,
    innerNode: (name) => inner.get(name ?? null) || null,
  };
}

// anchors: grips magenta (arrow = handle axis toward the thumb, short green = toward the palm), points blue (arrow = dir)
export function anchorMarkers(THREE, r) {
  const g = new THREE.Group(), B = r.bbox, big = Math.max(...[0, 1, 2].map((i) => B.max[i] - B.min[i])) || 0.1, rr = big * 0.03, L = big * 0.18;
  for (const a of r.anchors) {
    const parent = g, col = a.kind === 'grip' ? 0xff1fd0 : a.dir ? 0x2f6dff : 0xe0b030;
    const sp = new THREE.Mesh(new THREE.SphereGeometry(rr, 12, 8), new THREE.MeshBasicMaterial({ color: col, depthTest: false })); sp.position.set(...a.pos); sp.renderOrder = 9; parent.add(sp);
    const arrow = (v, c, len) => { const h = new THREE.ArrowHelper(new THREE.Vector3(...v), new THREE.Vector3(...a.pos), len, c, len * 0.3, len * 0.18); h.traverse((o) => { if (o.material) o.material.depthTest = false; o.renderOrder = 10; }); parent.add(h); };
    if (a.axis) arrow(a.axis, 0xff1fd0, L);
    if (a.palm) arrow(a.palm, 0x2f9a4a, L * 0.5);
    if (a.dir && a.kind !== 'grip') arrow(a.dir, 0x2f6dff, L * 0.7);
    if (a.up && /^mount_/.test(a.name)) arrow(a.up, 0x2f9a4a, L * 0.45);
  }
  return g;
}

// the channel's stick figure, 1.83 m (scale check)
export function scaleFigure(THREE, toon, at = [0, 0, 0]) {
  const g = new THREE.Group(), ink = new THREE.MeshBasicMaterial({ color: 0x14181a });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 8), ink); body.position.y = 0.7;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14), toon('#f6f4ee')); head.position.y = 1.62;
  g.add(body, head); g.position.set(...at); g.traverse((o) => { o.castShadow = true; }); return g;
}
