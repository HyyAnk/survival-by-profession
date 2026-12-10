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

export function buildItem(THREE, { mod, meta, palette, LIB, toon, params = {}, lod = 0, pose = {} }) {
  const { CLEAR, material } = itemMaterials(THREE, palette, toon);
  const p = { ...(meta.defaults || {}), ...params }, r = buildModel(mod, p, lod, LIB), col = resolvePalette(palette, p.city || 'BEL', p.seed ?? 1);
  const root = new THREE.Group(), inner = new Map([[null, root]]), outers = new Map();
  const fill = (g, node) => {
    for (const [slot, { pos, nrm }] of Object.entries(meshBySlotN(r, node))) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const m = new THREE.Mesh(geo, material(slot, col[slot] || '#ff00ff')); m.castShadow = !CLEAR.has(slot); m.receiveShadow = true; g.add(m);
    }
  };
  fill(root, null);
  for (const j of r.joints) {
    const outer = new THREE.Group(), inn = new THREE.Group();
    inn.position.set(-j.pivot[0], -j.pivot[1], -j.pivot[2]);
    outer.add(inn); (inner.get(j.parent ?? null) || root).add(outer); inner.set(j.name, inn); outers.set(j.name, { outer, j }); fill(inn, j.name);
  }
  // set one joint (hinge / spin in degrees, slide in metres) — live, without rebuilding
  const setJoint = (name, v) => {
    const o = outers.get(name); if (!o) return;
    const { outer, j } = o, ax = new THREE.Vector3(...j.axis);
    outer.position.set(...j.pivot); outer.quaternion.identity();
    if (j.kind === 'scroll') return;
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
    if (a.axis) arrow(a.axis, 0xff1fd0, L); if (a.palm) arrow(a.palm, 0x2f9a4a, L * 0.5); if (a.dir && a.kind !== 'grip') arrow(a.dir, 0x2f6dff, L * 0.7);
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
