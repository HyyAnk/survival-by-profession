// Item preview sheet (kit v2, docs/item-models.md): weapons, carried things, fixtures and vehicles.
// Called by preview.js when meta.group is an item group. Rows: hero + scale figure · variants · states · moving parts
// (each joint at its far end) · the three LODs · anchors (grips red with the handle axis, points blue with their direction).
import { buildItem, anchorMarkers } from './item-three.js';

export async function runItemSheet(ctx) {
  const { THREE, mod, meta, palette, LIB, buildModel, meshBySlotN, resolvePalette, row, card, composer, camera, sun, stage, toon, figure, clear, scene } = ctx;
  const cat = (await (await fetch('./items.json')).json()).models.find((m) => m.id === meta.id) || null;
  const D = meta.defaults || {};
  const variants = cat ? Object.keys(cat.variants) : [D.variant];
  const states = cat ? cat.states : [D.state];
  const held = !!cat?.held;
  scene.background = new THREE.Color('#d9dfe2');

  const build = (params, lod = 0, pose = {}) => buildItem(THREE, { mod, meta, palette, LIB, toon, params, lod, pose });
  // the box of what is drawn → a camera that frames it from `dir`
  function shoot(objs, dir, zoom = 1, floor = null) {
    const box = new THREE.Box3(); for (const o of objs) box.expandByObject(o);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), rad = Math.max(s.length() / 2, 0.05);
    const tv = Math.tan((camera.fov * Math.PI) / 360), dist = (rad / tv) * 1.05 * zoom;
    camera.near = Math.max(0.005, dist / 200); camera.far = dist * 50;
    camera.position.copy(c).addScaledVector(new THREE.Vector3(...dir).normalize(), dist); camera.lookAt(c); camera.updateProjectionMatrix();
    sun.position.set(c.x - rad * 3, c.y + rad * 6, c.z + rad * 4); sun.target.position.copy(c);
    const sc = sun.shadow.camera, e = rad * 2; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = rad * 0.1; sc.far = rad * 20; sc.updateProjectionMatrix();
    sun.shadow.bias = -0.0002 * Math.min(1, rad); sun.shadow.normalBias = 0.02 * Math.min(1, rad);
    if (floor) floor.position.y = Math.min(box.min.y, 0) - 0.001;
    composer.render();
    return canvas().toDataURL('image/jpeg', 0.93);
  }
  const canvas = () => ctx.canvas;
  function ground(size) { const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.02, size), toon(palette.slots.concrete)); m.position.y = -0.01; m.receiveShadow = true; stage.add(m); return m; }
  const VIEW = held ? [1, 0.55, 0.9] : [0.9, 0.5, 1];
  const sizeTxt = (r) => { const b = r.bbox; return [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(2)).join(' × ') + ' m'; };
  function show(params, lod = 0, pose = {}, dir = VIEW, zoom = 1) {
    clear(); const b = build(params, lod, pose); stage.add(b.g);
    const fl = held ? null : ground(Math.max(...[0, 1, 2].map((i) => b.r.bbox.max[i] - b.r.bbox.min[i])) * 4 + 2);
    return { img: shoot([b.g], dir, zoom, fl), b };
  }
  const rows = (title, n, w) => { const out = []; for (let i = 0; i < n; i += Math.floor(2360 / (w + 10))) out.push(row(i ? `${title} (cont.)` : title)); return (i) => out[Math.floor(i / Math.floor(2360 / (w + 10)))]; };

  { // 1. hero + scale
    const r1 = row(`${cat ? cat.title : meta.title} — near view (LOD0) and against the 1.83 m figure`);
    const h = show({}, 0); card(r1, h.img, `${D.variant} · ${D.state} · ${h.b.r.tris} triangles · ${sizeTxt(h.b.r)}${cat ? ` (items.json ${cat.variants[D.variant]?.size.join(' × ')})` : ''}`, 1170);
    clear(); const b = build({}, 0), fig = figure([0, 0, 0]); stage.add(b.g, fig);
    if (held) { b.g.position.set(0.32, 0.95, 0.05); b.g.rotation.y = Math.PI / 2; }
    else { const bb = b.r.bbox; fig.position.set(bb.max[0] + 0.6, 0, (bb.min[2] + bb.max[2]) / 2); }
    const fl = held ? ground(4) : ground(Math.max(b.r.bbox.max[2] - b.r.bbox.min[2], 4) * 3);
    card(r1, shoot([b.g, fig], [0.2, 0.25, 1], 1.0, fl), held ? 'held at hand height, pointing forward (+Z → right)' : 'the scale figure beside it', 1170);
  }
  { // 2. variants
    const w = 575, at = rows('Variants (items.json) — rest state', variants.length, w);
    variants.forEach((v, i) => { const s = show({ variant: v, state: states[0], seed: 3 }, 0); card(at(i), s.img, `${v} · ${s.b.r.tris} tris · ${sizeTxt(s.b.r)}${cat ? ' / ' + cat.variants[v].size.join(' × ') : ''}`, w); });
  }
  { // 3. states
    const w = 575, at = rows(`States — ${D.variant}`, states.length, w);
    states.forEach((st, i) => { const s = show({ state: st, seed: 3 }, 0); card(at(i), s.img, `${st} · ${s.b.r.tris} tris`, w); });
  }
  { // 4. joints at their far end, per variant that has them
    const list = []; for (const v of variants) { const r = buildModel(mod, { ...D, variant: v }, 0, LIB); for (const j of r.joints) if (!list.some((q) => q.j.name === j.name)) list.push({ v, j }); }
    if (list.length) {
      const w = 575, at = rows('Moving parts — each joint at its far end (others at rest)', list.length, w);
      list.forEach(({ v, j }, i) => { const val = j.kind === 'scroll' ? 0 : j.kind === 'spin' ? 60 : j.max; const s = show({ variant: v, seed: 3 }, 0, { [j.name]: val }); card(at(i), s.img, `${j.name} · ${j.kind} ${j.kind === 'scroll' ? '(UV scroll)' : j.kind === 'spin' ? '(turned 60°)' : `${j.min} → ${j.max}${j.kind === 'slide' ? ' m' : '°'}`}${j.parent ? ' · rides on ' + j.parent : ''} · ${v}`, w); });
    }
  }
  { // 5. LODs
    const r5 = row('Levels of detail — near (close-up), mid (full figure), far (wide)');
    for (const lod of [0, 1, 2]) { const s = show({}, lod); card(r5, s.img, `LOD${lod} · ${s.b.r.tris} triangles`, 780); }
  }
  { // 6. anchors
    const r6 = row('Anchors — grips magenta (arrow = handle axis toward the thumb, short green = toward the palm), points blue (arrow = direction)');
    clear(); const b = build({}, 0); stage.add(b.g, anchorMarkers(THREE, b.r));
    card(r6, shoot([b.g], VIEW, 1.05), `${b.r.anchors.length} anchors: ${b.r.anchors.map((a) => a.name).join(', ')}`, 1170);
    card(r6, shoot([b.g], [-VIEW[0], VIEW[1], -VIEW[2]], 1.05), 'the same from the other side', 1170);
  }
}
