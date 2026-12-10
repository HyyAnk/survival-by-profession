// Bridge preview sheet (docs/bridges.md §5): the bridge as people meet it — every sample from the air, then the
// standard shots on the hero sample (eye level on the sidewalk, mid-span along the deck, under the span from the quay,
// the quay stair, broadside), the same eye level on the other kinds, the big named bridges assembled (pylon piece + deck
// units at their `at`) from the air, on their sidewalks and far away, the 3 LODs and the 6 city themes.
// Water and quays run on past the model's footprint so the bridge is not on an island. Figures 1.83 m stand on the walks.

export async function runBridgeSheet(ctx) {
  const { THREE, meta, palette, row, card, composer, camera, sun, stage, toon, figure, clear, place, CITY, CITIES, S } = ctx;
  camera.far = 9000;   // the assembled big bridges are seen from ~3 km
  const col = palette.slots, BK = await import('./models/bridge_kit.mjs'), fit = (p) => (meta.fit ? meta.fit(p) : p);
  const res = (s) => BK.resolve(fit({ ...(meta.defaults || {}), ...s }));
  const standalone = (s) => !s.named && !s.piece && ['girder', 'truss', 'ramp', 'arch'].includes(s.kind);

  const box = (cx, cy, cz, sx, sy, sz, hex) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), toon(hex)); m.position.set(cx, cy + sy / 2, cz); m.receiveShadow = true; stage.add(m); };
  const openWater = (W, L) => { box(0, W - 0.4, 0, L + 9000, 0.4, 9000, col.water); box(0, -0.6, 0, L + 9000, 0.6, 9000, '#6d6a60'); };
  function surround(r, p) { // river + quays (or flat ground for a ramp / a viaduct on land; open water under a unit) beyond the model's site boxes
    const R0 = res(p), ga = r.anchors.find((a) => a.name === 'gap_b');
    if (R0.unit && !R0.land) { openWater(R0.W, p.w); return; }
    if (!ga) { box(0, -0.5, 0, 4000, 0.5, 2000, col.concrete); return; }
    const g2 = ga.pos[0], W = R0.W, bank = R0.bankY, w2 = Math.min(p.w, R0.kind === 'truss' ? 440 : 300) / 2, F = 29;
    for (const s of [-1, 1]) {   // the quays: the model's own site lot inside |z| ≤ 29, ours outside and beyond the bridge ends
      for (const [z0, z1] of [[-700, -F], [F, 700]]) { box(s * (g2 + 500) / 2, 0, (z0 + z1) / 2, 500 - g2, bank - 0.06, z1 - z0, col.concrete); box(s * (g2 + 500) / 2, bank - 0.06, (z0 + z1) / 2, 500 - g2, 0.06, z1 - z0, col.sidewalk); }
      box(s * (w2 + 250), 0, 0, 500, bank - 0.06, 2 * F, col.concrete); box(s * (w2 + 250), bank - 0.06, 0, 500, 0.06, 2 * F, col.sidewalk);
    }
    for (const [z0, z1] of [[-700, -F], [F, 700]]) box(0, W - 0.4, (z0 + z1) / 2, 2 * g2, 0.4, z1 - z0, col.water);
    box(0, -0.6, 0, 2 * g2, 0.6, 1400, '#6d6a60');   // the riverbed under the water
  }
  // the walk surface height on a named walk at x (walk quads run along x: pts[0] → pts[1] at the near edge)
  function walkAt(r, name, x) {
    for (const wk of r.walks) {
      if (wk.name !== name) continue;
      const xs = wk.pts.map((v) => v[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      if (x < x0 - 1e-6 || x > x1 + 1e-6) continue;
      const a = wk.pts[0], b = wk.pts[1], t = Math.abs(b[0] - a[0]) > 1e-6 ? (x - a[0]) / (b[0] - a[0]) : 0;
      return [x, a[1] + (b[1] - a[1]) * t, wk.pts.reduce((q, v) => q + v[2], 0) / wk.pts.length];
    }
    return null;
  }
  // a camera x just past a deck lamp (lamps every 15 m from -w/2 + 8, alternating sides): the next lamp on either side is ≥ 13 m ahead
  const pastLamp = (w, x) => -w / 2 + 8 + 15 * Math.round((x - (-w / 2 + 8)) / 15) + 2;
  function people(r, list) { for (const [name, x, dz = 0] of list) { const p = walkAt(r, name, x); if (p) stage.add(figure([p[0], p[1], p[2] + dz])); } }
  function look(pos, target, { fov = 28, ext = 120 } = {}) {
    camera.fov = fov; camera.position.set(...pos); camera.lookAt(new THREE.Vector3(...target)); camera.updateProjectionMatrix();
    sun.position.set(target[0] - 40, target[1] + 70, target[2] + 50); sun.target.position.set(...target);
    const sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
    composer.render();
    return ctx.canvas.toDataURL('image/jpeg', 0.93);
  }
  const build = (s, lod = 0, city = CITY) => { clear(); const a = place(fit({ ...(meta.defaults || {}), ...s }), lod, city); surround(a.r, a.p); return a; };
  // a big named bridge put together: the pylon piece + deck units (≤ 240 m) over the system + an approach unit each side
  function assemble(named, lod = 0, city = CITY) {
    clear();
    const N = BK.NAMED[named], M = N.main, L = BK.systemLength(N.kind, M), end = M / 2 + BK.SIDE[N.kind] * M, units = [];
    place(fit({ ...(meta.defaults || {}), named, piece: 'pylon', w: Math.ceil(L), seed: 7 }), lod, city);
    for (let x0 = -end; x0 < end - 1; x0 += 240) { const w = Math.min(240, end - x0), at = x0 + w / 2; units.push({ at, ...place({ ...(meta.defaults || {}), named, piece: 'deck', w, at, seed: 7 }, lod, city, at) }); }
    for (const sx of [-1, 1]) { const at = sx * (end + 132); units.push({ at, ...place({ ...(meta.defaults || {}), named, piece: 'approach', w: 264, at, seed: 7 }, lod, city, at) }); }
    openWater(N.depth, L + 600);
    // the walk point at global x: the unit under it, its walk, shifted to the global frame
    const walkG = (name, g) => { for (const u of units) { const q = walkAt(u.r, name, g - u.at); if (q) return [q[0] + u.at, q[1], q[2]]; } return null; };
    return { N, M, L, end, units, walkG, top: Math.max(...units.map((u) => u.r.bbox.max[1])) };
  }
  const aerial = (a, zoom = 1) => { const L = a.p.w, h = a.r.bbox.max[1]; return look([L * 0.55 * zoom, h + L * 0.38 * zoom, L * 0.95 * zoom], [0, h * 0.35, 0], { fov: 30, ext: L * 0.75 }); };

  { // 1. every sample from the air
    let r = row(`Every sample from the air — ${CITIES[CITY]} colours`);
    for (const [i, s] of meta.samples.filter((q) => !q.named && q.piece !== 'pylon').entries()) {
      if (i && i % 3 === 0) r = row(''); const a = build(s); people(a.r, [['walk_r', 0], ['walk_l', -6]]); card(r, aerial(a), `${s.name} · ${a.r.tris} triangles`, 780); }
  }
  { // 2. the standard shots on the hero sample
    const s = S[0], a = build(s), R = a.r, P = (n) => R.anchors.find((q) => q.name === n)?.pos;
    const xe = pastLamp(a.p.w, -a.p.w / 2 + 6), wr = walkAt(R, 'walk_r', xe), mid = walkAt(R, 'walk_r', pastLamp(a.p.w, -14) + 14);
    people(R, [['walk_r', xe + 7], ['walk_r', xe + 11, 0.5], ['walk_r', -6], ['walk_l', 4], ['walk_r', 12], ['walk_l', xe + 20]]);
    const st = P('stair_foot'); if (st) stage.add(figure([st[0] - 1.6, st[1], st[2] + 2]));
    const r1 = row(`Where people are filmed — ${s.name}`);
    if (wr) card(r1, look([wr[0] - 2, wr[1] + 1.6, wr[2] - 0.6], [wr[0] + 30, wr[1] + 1.4, wr[2] - 1.6], { fov: 50, ext: 60 }), 'Eye level on the sidewalk at the bridge end, looking along the deck (railing 1.10 m, kerb 13 cm)', 1180);
    if (mid) card(r1, look([mid[0] - 14, mid[1] + 1.7, mid[2] - 1.0], [mid[0] + 20, mid[1] + 2.5, mid[2] - 3], { fov: 46, ext: 60 }), 'Mid-span, along the deck: hangers / truss / lamps pass the walkers', 1180);
    const r2 = row('');
    const u = P('under'); if (u) card(r2, look([u[0] + 4, u[1] + 1.6, u[2] + 14], [0, u[1] + 4, 0], { fov: 48, ext: 90 }), 'Under the span from the quay: piers, bearings, girders, the arch / truss underside', 1180);
    const sf = P('stair_foot'), stp = P('stair_top'); if (sf && stp) card(r2, look([sf[0] - 9, sf[1] + 2.2, sf[2] + 9], [(sf[0] + stp[0]) / 2, (sf[1] + stp[1]) / 2, (sf[2] + stp[2]) / 2], { fov: 44, ext: 40 }), 'The quay stair: U-turn flights, landings, handrails on both sides', 1180);
    const r3 = row('');
    const vs = P('view_side'); if (vs) card(r3, look(vs, [0, a.r.bbox.max[1] * 0.4, 0], { fov: 34, ext: a.p.w * 0.7 }), 'Broadside from the far quay (view_side anchor)', 1180);
    card(r3, look([0, a.r.bbox.max[1] + a.p.w * 0.9, 1], [0, 0, 0], { fov: 34, ext: a.p.w * 0.8 }), 'From above: deck, walks, stairs, lamps', 1180);
  }
  { // 3. eye level on the other kinds
    const r = row('Eye level on the sidewalk — the other kinds');
    for (const s of S.slice(1).filter(standalone)) {
      const a = build(s), x0 = pastLamp(a.p.w, -a.p.w * 0.2), mid = walkAt(a.r, 'walk_r', x0);
      if (!mid) continue;
      people(a.r, [['walk_r', x0 + 8], ['walk_r', x0 + 15, 0.4], ['walk_l', x0 + 12]]);
      card(r, look([mid[0], mid[1] + 1.6, mid[2] - 0.6], [mid[0] + 25, mid[1] + 1.6, mid[2] - 1.6], { fov: 50, ext: 60 }), s.name, 462);
    }
  }
  { // 3b. the big named bridges from the air
    let r = row('The big named bridges, assembled from their pieces (towers + deck units + approaches)');
    // the whole system in frame: a 16:9 card at fov 30 sees ≈ 0.95 × the distance across; low, from the side, a little ahead
    const air = (x, h, L) => look([x + L * 0.1, h * 1.4 + L * 0.12, L * 1.15], [x, h * 0.3, 0], { fov: 30, ext: L * 0.6 });
    for (const named of ['bay', 'narrows']) {
      const A = assemble(named), nm = A.N.title || named;
      A.units.forEach((u, i) => { if (i % 2 === 0) { const q = A.walkG('walk_r', u.at); if (q) stage.add(figure(q)); } });
      card(r, air(0, A.top, 2 * (A.end + 264) + 120), `${nm} · ${A.N.kind} · main span ${A.M} m · ${A.units.length} deck units + pylon piece`, 1180);
    }
    r = row('');
    for (const s of meta.samples.filter((q) => q.named && q.piece !== 'pylon' && !/deck unit|approach viaduct unit/.test(q.name))) {
      const a = build(s); people(a.r, [['walk_r', 0], ['walk_l', -6], ['span_walk_r', 0]]);
      card(r, aerial(a, s.named === 'causeway' ? 0.45 : 1), `${s.name} · ${a.r.tris} triangles`, 780);
      if (r.children.length >= 3) r = row('');
    }
  }
  { // 3c. on the sidewalks of the big bridges
    let r = row('Eye level on the big bridges — under the stays, beside the hangers, at the lift towers, on the causeway');
    { const A = assemble('bay'), xT = -A.M / 2, q = A.walkG('walk_r', xT + 70);
      for (const dx of [-8, -14, -22]) { const f = A.walkG('walk_r', xT + 70 + dx); if (f) stage.add(figure(f)); }
      if (q) card(r, look([q[0], q[1] + 1.6, q[2] - 0.5], [xT, q[1] + 30, q[2] - 6], { fov: 58, ext: 90 }), 'Bay Bridge: walking toward a tower under the stay fan', 1180); }
    { const A = assemble('narrows'), xT = -A.M / 2, q = A.walkG('walk_r', xT + 60);
      for (const dx of [-7, -12, -25]) { const f = A.walkG('walk_r', xT + 60 + dx); if (f) stage.add(figure(f)); }
      if (q) card(r, look([q[0], q[1] + 1.6, q[2] - 0.5], [xT, q[1] + 52, q[2] - 4], { fov: 66, ext: 90 }), 'Narrows Bridge: hangers and the main cable down to the portal tower', 1180); }
    r = row('');
    for (const st of ['down', 'raised']) {
      const s = meta.samples.find((q) => q.named === 'east_channel' && (q.state || 'down') === st);
      if (!s) continue;
      const a = build(s), q = walkAt(a.r, 'walk_r', -a.p.w / 2 + 12);
      people(a.r, [['walk_r', -a.p.w / 2 + 18], ['walk_r', -a.p.w / 2 + 22, 0.5]]);
      if (q) card(r, look([q[0], q[1] + 1.6, q[2] - 0.4], [0, q[1] + (st === 'raised' ? 26 : 12), 0], { fov: 54, ext: 90 }), `East Channel lift bridge, span ${st}: booms ${st === 'raised' ? 'across the lanes' : 'up'}, counterweights ${st === 'raised' ? 'low' : 'high'}`, 1180);
    }
    r = row('');
    { const s = meta.samples.find((q) => q.named === 'causeway'), a = build(s), q = walkAt(a.r, 'walk_r', -60);
      people(a.r, [['walk_r', -50], ['walk_l', -40], ['track', -30]]);
      if (q) card(r, look([q[0], q[1] + 1.6, q[2] - 0.3], [q[0] + 40, q[1] + 0.6, q[2] - 6], { fov: 52, ext: 90 }), 'Narrows Causeway: the road, the rail bench and the flood posts', 1180); }
    { const s = meta.samples.find((q) => q.named === 'greywater'), a = build(s), u = a.r.anchors.find((q) => q.name === 'under')?.pos;
      if (u) card(r, look([u[0] - 6, u[1] + 1.8, u[2] + 18], [0, u[1] + 9, 0], { fov: 52, ext: 120 }), 'Greywater Viaduct from the water: haunched main span, oval columns, hammerheads', 1180); }
  }
  { // 4. LODs
    const r = row('Levels of detail — the same bridge near, mid, far');
    for (const lod of [0, 1, 2]) { const a = build(S[0], lod); card(r, aerial(a, [1, 1.6, 3][lod]), `LOD${lod} · ${a.r.tris} triangles · ${['camera on / by the bridge', 'across the district', 'skyline'][lod]}`, 780); }
  }
  { // 4b. far LOD of the big bridges (the skyline)
    const r = row('Far away (LOD2) — the big bridges on the skyline');
    for (const named of ['bay', 'narrows']) { const A = assemble(named, 2); card(r, look([A.L * 0.1, A.top * 0.5 + 60, (2 * A.end + 650) * 1.1], [0, A.top * 0.35, 0], { fov: 34, ext: A.L * 0.7 }), `${A.N.title || named} · LOD2 · ${A.units.reduce((q, u) => q + u.r.tris, 0)} triangles in the deck units`, 1180); }
  }
  { // 5. city themes
    const r = row('One model, six cities (palette themes)'), s = S.find((q) => q.kind === 'truss') || S[0];
    for (const city of Object.keys(CITIES)) { const a = build(s, 0, city); card(r, aerial(a, 1.25), `${CITIES[city]} · ${s.name}`, 385); }
  }
}
