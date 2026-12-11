// Filling station on a street lot: the LOW, OPEN break in a row of buildings.
// A FAMILY, not a template: the seed first picks one of six whole STYLES (1950s streamline, plain modern box, rural
// timber shack, big truck stop, googie butterfly, old brick service station), then one of five LAYOUTS (canopy along
// the street with the kiosk at the back · canopy across the lot with the kiosk at the side · canopy across with the
// kiosk along the back · pay booth under the canopy with a workshop behind · the kiosk's own roof run out over the
// pumps on two piers), the canopy shape and height, 2–4 pump islands and how they turn, the kiosk roof, a car-wash
// tunnel and / or a roller-door workshop, the price pylon, the boundary, a parked vehicle and the yard clutter.
// No letters or digits anywhere: the pylon is blank coloured panels; a name board (k.sign) on about one seed in five.

export const meta = {
  id: 'gas_station',
  kit: 1,
  group: 'large',
  title: 'Filling station (canopy, pumps, kiosk, price pylon)',
  status: 'approved',
  author: 'agent-gas',
  serves: ['gas_station'],
  zones: ['commercial', 'industrial', 'residential', 'residential_dense', 'downtown', 'port'],
  params: {
    w: { min: 24, max: 40, step: 2 },          // the lot along the street (X)
    d: { min: 20, max: 30, step: 2 },          // the lot's depth (Z)
    corner: { bool: true },                    // true = the +X side also faces a street (no fence there, pylon on that corner)
  },
  // city (ALD IRV SLT BEL KES THW) is passed by the generator: it weights the styles. Without it every style is equal.
  defaults: { w: 32, d: 26, corner: false, seed: 1 },
  anchors: ['entrance', 'back_door', 'pump'],
  signs: ['name'],                             // a name board MAY appear (about one seed in five)
  samples: [
    { name: 'street lot, 32 × 26 m', w: 32, d: 26, seed: 4 },
    { name: 'corner lot, 40 × 30 m', w: 40, d: 30, corner: true, seed: 33 },
    { name: 'small lot, 24 × 20 m', w: 24, d: 20, seed: 24 },
    { name: 'wide shallow lot, 36 × 22 m', w: 36, d: 22, seed: 42 },
    { name: 'deep lot, 28 × 30 m', w: 28, d: 30, seed: 53 },
  ],
};

const STYLES = ['streamline', 'modern', 'rural', 'truckstop', 'googie', 'brick'];
const CITY_MIX = {
  ALD: { rural: 3, brick: 3, streamline: 1, modern: 1 },
  IRV: { brick: 4, truckstop: 3, modern: 2, streamline: 1 },
  SLT: { streamline: 3, googie: 3, modern: 2, brick: 1 },
  BEL: { modern: 3, streamline: 2, googie: 2, brick: 1, truckstop: 1 },
  KES: { modern: 4, truckstop: 3, googie: 2 },
  THW: { rural: 5, brick: 2, truckstop: 1, streamline: 1 },
};
const STYLE = {
  streamline: { layouts: ['porte', 'along', 'side', 'booth'], canopies: ['round', 'round', 'pill', 'flat'], H: [4.4, 4.8], cols: 'round', roofs: ['slab', 'drum', 'stepped'], pylons: ['fin', 'totem', 'mast'], pylonH: [7, 9, 11],
    pump: 'retro', annex: ['none', 'workshop', 'workshop', 'wash'], walls: ['trim', 'wall_a', 'wall_b'], glass: 'wall', fence: ['wall', 'hedge', 'kerb'], vehicles: ['car', 'parked', 'none', 'car'] },
  modern: { layouts: ['along', 'side', 'back', 'booth'], canopies: ['flat', 'thin', 'upswept'], H: [4.8, 5.2, 5.6], cols: 'square', roofs: ['slab', 'parapet', 'shed'], pylons: ['totem', 'totem', 'twin'], pylonH: [6, 8, 10],
    pump: 'modern', annex: ['none', 'wash', 'wash', 'workshop', 'both'], walls: ['wall_a', 'trim', 'metal'], glass: 'full', fence: ['mesh', 'hedge', 'kerb', 'wall'], vehicles: ['car', 'two cars', 'parked', 'none'] },
  rural: { layouts: ['porte', 'along', 'side'], canopies: ['gable', 'gable', 'hip', 'flat'], H: [4.2, 4.5], cols: 'timber', roofs: ['gable_x', 'gable_z', 'hip'], pylons: ['post', 'twin', 'post'], pylonH: [4.5, 5.5, 6.5],
    pump: 'retro', annex: ['none', 'workshop', 'workshop'], walls: ['wood', 'wall_a', 'wall_b'], glass: 'frames', fence: ['timber', 'timber', 'hedge', 'kerb'], vehicles: ['parked', 'car', 'parked', 'none'] },
  truckstop: { layouts: ['along', 'back', 'side'], canopies: ['flat', 'thin', 'flat'], H: [6.2, 6.8, 7.4], cols: 'pier', roofs: ['clerestory', 'slab', 'parapet'], pylons: ['mast'], pylonH: [13, 15, 17],
    pump: 'hiflow', annex: ['none', 'workshop', 'wash', 'both'], walls: ['wall_a', 'wall_b', 'metal'], glass: 'wall', fence: ['mesh', 'wall', 'kerb'], vehicles: ['truck', 'truck', 'parked', 'two cars'] },
  googie: { layouts: ['along', 'side', 'booth', 'back'], canopies: ['butterfly', 'butterfly', 'upswept'], H: [4.6, 5.0, 5.4], cols: 'vee', roofs: ['shed', 'butterfly', 'slab'], pylons: ['fin', 'fin', 'mast'], pylonH: [8, 10, 12],
    pump: 'modern', annex: ['none', 'wash', 'workshop'], walls: ['wall_a', 'wall_b', 'trim'], glass: 'full', fence: ['hedge', 'wall', 'kerb'], vehicles: ['car', 'none', 'parked', 'two cars'] },
  brick: { layouts: ['porte', 'along', 'back'], canopies: ['flat', 'hip', 'gable'], H: [4.3, 4.6], cols: 'pier', roofs: ['stepped', 'parapet', 'gable_x'], pylons: ['pier', 'twin', 'totem'], pylonH: [4.5, 5.5, 7],
    pump: 'retro', annex: ['workshop', 'workshop', 'none'], walls: ['wall_a', 'wall_c', 'wall_b'], glass: 'arches', fence: ['wall', 'wall', 'timber', 'kerb'], vehicles: ['parked', 'two cars', 'car', 'none'] },
};
const PAINT = ['accent', 'awning', 'trim', 'metal', 'wall_b'];   // the tractor unit's cab

export function build(k, p) {
  const { w, d, corner, city } = p, hw = w / 2, hd = d / 2, G = 0.06, IY = G + 0.16, near = k.lod === 0, flat = k.lod >= 1;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. every seeded choice first, in a fixed order: the same station at every LOD ----
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style'), T = STYLE[style];
  const annex = k.pick(T.annex, 'annex');
  const side = k.chance(0.5, 'mirror') ? -1 : 1;           // the side the kiosk stands on
  const wash = (annex === 'wash' || annex === 'both') && w >= 30, wantShop = annex === 'workshop' || annex === 'both';
  const xa = wash && side > 0 ? -hw + 7 : -hw + 0.6, xb = wash && side < 0 ? hw - 7 : hw - 0.6, Rw = xb - xa, Rc = (xa + xb) / 2;
  const layout = k.pick(T.layouts.filter((l) => l !== 'back' || d >= 26), 'layout');
  const canopyKind = k.pick(T.canopies, 'canopy');
  const H = k.pick(T.H, 'canopy height');
  const turn = k.pick(['side', 'line'], 'islands turn');
  const nWant = Math.max(k.int(2, 4, 'islands'), w >= 36 ? 3 : 2);   // a big lot never has a two-pump canopy
  const roofKind = k.pick(T.roofs, 'kiosk roof');
  const khPick = k.pick([3.6, 4.0, 4.4], 'kiosk height');
  const wallSlot = k.pick(T.walls, 'walls');
  const pylonKind = k.pick(T.pylons, 'pylon');
  const pylonH = k.pick(T.pylonH, 'pylon height');
  const signKind = k.pick(['name', 'band', 'stripe', 'none', 'none'], 'sign');   // a written name on 1 station in 5
  const fence = k.pick(T.fence, 'boundary');
  const vehicleKind = k.pick(T.vehicles, 'vehicle');
  const yard = k.pick(['tyres', 'drums', 'propane', 'crates', 'mixed'], 'yard');
  const ground = k.pick(['asphalt', 'asphalt', 'concrete'], 'ground');
  const extra = k.pick(['billboard', 'floodlights', 'vacuum', 'billboard', 'none'], 'extra');
  const r = []; for (let i = 0; i < 24; i++) r.push(k.int(0, 999));
  const FT = { wall: 0.22, timber: 0.1, mesh: 0.06, hedge: 0.4, kerb: 0.3 }[fence], EM = 0.3 + FT;   // the boundary's thickness, the clear edge inside it
  const wall2 = wallSlot === 'wall_b' ? 'wall_c' : 'wall_b';
  const th = canopyKind === 'thin' ? 0.32 : style === 'truckstop' ? 1.0 : 0.7;   // canopy slab
  const pitched = canopyKind === 'gable' || canopyKind === 'hip';

  // a local frame for things that turn with their island / parking place: lat = across, along = the long axis
  const frame = (ox, oz, ax, sg = 1) => ({
    at: (lat, y, al) => (ax === 'z' ? [ox + lat, y, oz + sg * al] : [ox + sg * al, y, oz + lat]),
    sz: (a, h, l) => (ax === 'z' ? [a, h, l] : [l, h, a]),
    lat: ax === 'z' ? ['+x', '-x'] : ['+z', '-z'],
    end: (s) => (ax === 'z' ? (s * sg > 0 ? '+z' : '-z') : (s * sg > 0 ? '+x' : '-x')),
  });
  const pn = (b, f, rect, slot, proud = 0.05, lod = 1) => k.panel(b, f, rect, slot, { proud, lod, flat });
  const deck = (x, y, z, sx, sz, nm) => k.box([x, y, z], [sx, 0.05, sz], 'roof_flat', { solid: false, name: nm || 'roof deck', skip: ['-y', '+x', '-x', '+z', '-z'] });
  const flen = (b, f) => (f[1] === 'z' ? b.sx : b.sz);     // the length of a face of one of my rects

  // ---- 1. the plan: where the canopy, the islands, the kiosk, the workshop and the wash stand ----
  const zFront = hd - 2.5, zBack = -hd + 1.6, pitch = 6.2, lane = 3.4;
  let canopy = null, kiosk = null, shop = null, washR = null, booth = null;
  const islands = [];
  const isl = (x, z, axis, len, o = {}) => {
    const cols = o.cols || (T.cols === 'pier' || r[6] % 2 ? [0] : [-(len / 2 - 0.55), len / 2 - 0.55]);
    islands.push({ x, z, axis, len, cols, pumps: o.pumps || (cols.length === 1 ? [-len * 0.28, len * 0.28] : [-len * 0.16 - 0.1, len * 0.16 + 0.1]), open: !!o.open });
  };
  const backRow = (kd, shopAlways) => {                    // buildings along the back fence, fronts to the street
    const useShop = wantShop || shopAlways, ww = useShop ? (Rw >= 30 && r[3] % 2 ? 13.6 : 9.6) : 0;
    const kPick = [8, 10, 12, 14][r[2] % 4] + (style === 'truckstop' ? 3 : 0) + (w >= 34 ? 2 : 0);
    const kw = Math.min(layout === 'back' ? Math.max(kPick, (Rw - ww) * [0.55, 0.7, 0.85][r[2] % 3]) : kPick, Rw - ww - (useShop ? 1.4 : 1));
    if (!shopAlways) kiosk = { x: useShop || r[0] % 3 ? Rc + side * (Rw / 2 - kw / 2) : Rc, z: zBack + kd / 2, sx: kw, sz: kd, h: khPick };
    if (useShop) {
      const wd = Math.min(kd + 1.2, 7.6);
      shop = { x: shopAlways ? Rc + side * ((Rw - ww) / 2) * [0, 1, -1][r[0] % 3] : Rc - side * (Rw / 2 - ww / 2), z: -hd + 0.9 + wd / 2, sx: ww, sz: wd, face: '+z' };
    }
  };
  if (wash) { const L = Math.min(d - 8, 13); washR = { x: -side * (hw - 3.2), z: -hd + 1.0 + L / 2, sx: 5.2, sz: L }; }

  if (layout === 'along' || layout === 'booth') {          // canopy parallel to the street
    const isBooth = layout === 'booth', t = isBooth ? 'side' : turn, cdep = t === 'side' ? (d >= 24 ? 8.4 : 7.4) : 6.4;
    const nMax = Math.floor((Rw - 2.4) / pitch);
    let n = Math.min(nWant, nMax), slots = n;
    if (isBooth) { n = nWant === 4 && nMax >= 5 ? 4 : 2; slots = n + 1; }
    const clen = slots * pitch + 1.2, slack = Rw - 1.2 - clen;
    const cx = Rc - side * (slack / 2) * [0, 1, 1, -1][r[0] % 4], cz = zFront - cdep / 2;
    canopy = { x: cx, z: cz, sx: clen, sz: cdep };
    for (let i = 0; i < slots; i++) {
      const ix = cx - clen / 2 + 0.6 + (i + 0.5) * pitch;
      if (isBooth && i === (slots - 1) / 2) booth = { x: ix, z: cz, sx: 3.0, sz: 4.4, h: 3.0 };
      else if (t === 'side') isl(ix, cz, 'z', cdep - 2.6); else isl(ix, cz, 'x', 4.4);
    }
    backRow(Math.min(cz - cdep / 2 - 3.2 - zBack, [5.5, 6.5, 7.5][r[1] % 3]), isBooth);
  } else if (layout === 'side') {                          // canopy across the lot at one side, a deep kiosk at the other
    const two = nWant === 4 && turn === 'line' && Rw >= 25;
    const cwid = two ? 13.2 : turn === 'line' ? 6.4 : (w >= 28 ? 8.4 : 7.4), lenMax = zFront - (-hd + 2.2);
    const n1 = Math.min(two ? 2 : Math.min(nWant, 3), Math.floor((lenMax - 1.2) / pitch));
    const clen = n1 * pitch + 1.2, cx = Rc - side * (Rw / 2 - 0.9 - cwid / 2), cz = zFront - clen / 2 - (lenMax - clen) * [0, 0.5, 0][r[0] % 3];
    canopy = { x: cx, z: cz, sx: cwid, sz: clen };
    for (let i = 0; i < n1; i++) {
      const iz = cz - clen / 2 + 0.6 + (i + 0.5) * pitch;
      if (two) { isl(cx - 3.3, iz, 'z', 4.4); isl(cx + 3.3, iz, 'z', 4.4); } else if (turn === 'line') isl(cx, iz, 'z', 4.4); else isl(cx, iz, 'x', cwid - 2.6);
    }
    const kw = Math.min(Rw - 0.9 - cwid - lane, [7, 8.5, 10][r[2] % 3] + (style === 'truckstop' ? 2 : 0)), kx = Rc + side * (Rw / 2 - kw / 2), pumpFace = side > 0 ? '-x' : '+x';
    if (wantShop && d >= 22) {                             // the bays behind, the shop in front of them
      const wl = 9.6, kd = Math.min(6.5, zFront - 1 - (-hd + 0.9 + wl));
      shop = { x: kx, z: -hd + 0.9 + wl / 2, sx: kw, sz: wl, face: pumpFace };
      kiosk = { x: kx, z: -hd + 0.9 + wl + kd / 2, sx: kw - 1.0, sz: kd, h: khPick, pumpFace, attached: true };
    } else {
      const kd = Math.min(d - 9, [8, 10, 12][r[1] % 3]);
      kiosk = { x: kx, z: zBack + kd / 2, sx: kw, sz: kd, h: khPick, pumpFace };
    }
  } else if (layout === 'back') {                          // canopy across the lot, the kiosk along the back
    const kd = d >= 28 ? [5.5, 6.5][r[1] % 2] : 5.5, pB = 5.8, two = nWant >= 3 && turn === 'line';
    const cwid = two ? 13.2 : turn === 'line' ? 6.4 : 8.4, clen = 2 * pB + 1.2;
    const cx = Rc - side * ((Rw - 1.4 - cwid) / 2) * [0, 1, 0.5][r[0] % 3], cz = zFront - clen / 2;
    canopy = { x: cx, z: cz, sx: cwid, sz: clen };
    for (let i = 0; i < 2; i++) {
      const iz = cz - clen / 2 + 0.6 + (i + 0.5) * pB;
      if (two) { isl(cx - 3.3, iz, 'z', 4.2); isl(cx + 3.3, iz, 'z', 4.2); } else if (turn === 'line') isl(cx, iz, 'z', 4.2); else isl(cx, iz, 'x', cwid - 2.6);
    }
    backRow(kd, false);
  } else {                                                 // porte: the kiosk's roof runs out over the pumps on two piers
    const kd = [6, 7][r[1] % 2], pd = 6.6, ww = wantShop ? 9.6 : 0, kw = Math.min([9, 11, 13][r[2] % 3], Rw - ww - 1);
    const bx = Rc + side * ((Rw - kw - ww) / 2) * [1, 0, 0.5][r[0] % 3], kx = bx + side * ww / 2;
    const zb = zBack + Math.max(0, d - 22) * [0, 0.35, 0.7][r[4] % 3], zf = zb + kd;
    const pw = Math.min(kw, [kw, 8, 9.6][r[5] % 3]), px = kx + side * ((kw - pw) / 2) * [0, 1, -1][r[7] % 3];
    kiosk = { x: kx, z: zb + kd / 2, sx: kw, sz: kd, h: pitched ? H - 0.1 : H + th + 0.5, porte: true };
    canopy = { x: px, z: zf + pd / 2, sx: pw, sz: pd, attached: true };
    const il = pw / 2 - 1.1, pz = zf + pd - 0.65;
    for (const s of [-1, 1]) isl(px + s * (0.9 + il / 2), pz, 'x', il, { cols: [s * (il / 2 - 0.45)], pumps: [-s * (il / 2 - 0.8)] });
    if (zFront - (zf + pd) >= 5.2 && nWant >= 3) {         // open-air islands out on the forecourt
      const m = nWant - 2 === 2 && px - 5.5 > xa && px + 5.5 < xb ? 2 : 1;
      for (let j = 0; j < m; j++) isl(px + (j - (m - 1) / 2) * pitch, zf + pd + 4.4, 'x', 4.4, { cols: [], open: true });
    }
    if (wantShop) shop = { x: bx - side * kw / 2, z: zb - 0.7 + (kd + 0.1) / 2, sx: ww, sz: kd + 0.1, face: '+z' };
  }
  canopy.axis = canopy.attached ? 'z' : canopy.sx >= canopy.sz ? 'x' : 'z';

  // what is taken, so that the yard things and the parked vehicle find a free place
  const occ = [];
  const claim = (x, z, sx, sz, pad = 0) => occ.push([x - sx / 2 - pad, z - sz / 2 - pad, x + sx / 2 + pad, z + sz / 2 + pad]);
  const isFree = (x, z, sx, sz) => x - sx / 2 >= -hw + EM && x + sx / 2 <= hw - EM && z - sz / 2 >= -hd + EM && z + sz / 2 <= hd - 2.4
    && !occ.some((o) => x - sx / 2 < o[2] && x + sx / 2 > o[0] && z - sz / 2 < o[3] && z + sz / 2 > o[1]);
  const find = (sx, sz, cands) => { for (const [x, z] of cands) if (isFree(x, z, sx, sz)) { claim(x, z, sx, sz, 0.35); return [x, z]; } return null; };
  const alongBack = (sx, sz, from) => { const o = []; for (let x = hw - EM - 0.1 - sx / 2; x >= -hw + EM + 0.1 + sx / 2; x -= 0.5) o.push([from * x, -hd + EM + 0.05 + sz / 2]); return o; };
  const alongSide = (sx, sz, s) => { const o = []; for (let z = -hd + EM + 0.1 + sz / 2; z <= hd - 2.5 - sz / 2; z += 0.5) o.push([s * (hw - EM - 0.05 - sx / 2), z]); return o; };
  const grid = (sx, sz) => { const o = []; for (let z = -hd + 0.7 + sz / 2; z <= hd - 2.5 - sz / 2; z += 1) for (let x = hw - 0.7 - sx / 2; x >= -hw + 0.7 + sx / 2; x -= 1) o.push([side * x, z]); return o; };
  claim(canopy.x, canopy.z, canopy.sx, canopy.sz, 2.7);
  for (const I of islands) if (I.open) claim(I.x, I.z, I.len, 1.3, 2.7);
  if (kiosk) { claim(kiosk.x, kiosk.z, kiosk.sx, kiosk.sz, 0.25); claim(kiosk.x, kiosk.z + kiosk.sz / 2 + 1.4, kiosk.sx + 2.4, 2.8); if (kiosk.pumpFace) claim(kiosk.x - side * (kiosk.sx / 2 + 1), kiosk.z, 2, kiosk.sz); }
  if (shop) { claim(shop.x, shop.z, shop.sx, shop.sz, 0.25); if (shop.face === '+z') claim(shop.x, shop.z + shop.sz / 2 + 3, shop.sx, 6); else claim(shop.x - side * (shop.sx / 2 + 3), shop.z, 6, shop.sz); }
  if (washR) { claim(washR.x, washR.z, washR.sx, washR.sz, 0.25); claim(washR.x, washR.z + washR.sz / 2 + 3.5, washR.sx, 7); }

  // ---- 2. the ground ----
  k.ground(G);
  k.box([0, 0, 0], [w, G, d], ground, { name: 'forecourt', solid: false, skip: ['-y', '+x', '-x', '+z', '-z'] });
  if (!canopy.attached) k.box([canopy.x, G, canopy.z - 0.25], [canopy.sx + 1.6, 0.03, canopy.sz + 1.1], ground === 'concrete' ? 'sidewalk' : 'concrete', { lod: 1, solid: false, name: 'pump pad', skip: ['-y'] });

  // ---- 3. the buildings ----
  drawCanopy(canopy);
  islands.forEach(drawIsland);
  { const I = islands[0], F = frame(I.x, I.z, I.axis); k.anchor('pump', F.at(1.5, G, I.pumps[0]), I.axis === 'z' ? 270 : 180); }
  if (kiosk) drawKiosk(kiosk);
  if (booth) drawBooth(booth);
  if (shop) drawShop(shop);
  if (washR) drawWash(washR);
  const ps = corner ? 1 : (r[14] % 3 ? -side : side);      // the pylon's street corner
  drawPylon(ps * (hw - 1.7), hd - 1.3, -ps);
  boundary();
  yardThings();

  // ================= the parts =================

  // a slab with rounded corners: boxes + quarter-visible cylinders (one box at the far LOD)
  function roundSlab(x, y, z, sx, h, sz, rc, slot, o, frontOnly) {
    const mid = sx - 2 * rc, sl = frontOnly ? sz - rc : sz - 2 * rc, out = { main: null, strips: [], cyls: [] };
    if (mid > 0.05) out.main = k.box([x, y, z], [mid, h, sz], slot, { ...o, solid: false });
    if (sl > 0.05) for (const s of [-1, 1]) out.strips.push(k.box([x + s * (sx / 2 - rc / 2), y, frontOnly ? z - rc / 2 : z], [rc, h, sl], slot, { ...o, solid: false }));
    for (const s of mid > 0.05 ? [-1, 1] : [0]) for (const t of frontOnly ? [1] : sl > 0.05 ? [-1, 1] : [0]) {
      const c = [x + s * (sx / 2 - rc), z + t * (sz / 2 - rc)];
      k.cyl([c[0], y - 0.02, c[1]], rc, h + 0.04, slot, { lod: 1, seg: near ? 20 : 10, name: o.name });
      out.cyls.push(c);
    }
    return out;
  }

  function drawCanopy(c) {
    const { x, z, sx, sz } = c, faces = c.attached ? ['+z', '+x', '-x'] : ['+z', '-z', '+x', '-x'];
    const bandOn = (b, fs, y0, bh, slot, lod = 1) => { for (const f of fs) pn(b, f, { x: 0, y: y0, w: (f[1] === 'z' ? b.size[0] : b.size[2]) - 0.02, h: bh }, slot, 0.04, lod); };
    const bands = (b, fs) => {
      const m = r[8] % 3;
      const bMat = (slot) => (dmg >= 2 && d01(`band:${slot}`) < 0.45 ? 'soot' : slot);
      if (m === 0) bandOn(b, fs, th * 0.22, th * 0.5, bMat('accent'));
      else if (m === 1) { bandOn(b, fs, th * 0.16, th * 0.2, bMat('accent')); bandOn(b, fs, th * 0.56, th * 0.2, bMat('awning')); } else bandOn(b, fs, 0.02, th * 0.3, bMat('accent'));
    };
    const lights = (y) => { if (near) for (const I of islands) if (!I.open) k.box([I.x, y - 0.05, I.z], I.axis === 'z' ? [0.5, 0.05, Math.min(3, I.len)] : [Math.min(3, I.len), 0.05, 0.5], 'glass', { lod: 0, solid: false, name: 'canopy light' }); };
    let signBox = null;
    if (canopyKind === 'flat' || canopyKind === 'thin') {
      const b = k.box([x, H, z], [sx, th, sz], 'trim', { name: 'canopy', solid: false });
      if (canopyKind === 'flat') { bands(b, faces); signBox = b; deck(x, H + th, z, sx - 0.6, sz - 0.6, 'canopy deck'); } else {
        deck(x, H + th, z - 0.2, sx - 0.5, sz - 0.5, 'canopy deck');
        // a thin slab with a tall blank fascia board standing on its street edge
        const fh = [1.0, 1.3, 0.8][r[8] % 3], fb = k.box([x, H + th, z + sz / 2 - 0.1], [sx + 0.1, fh, 0.3], 'accent', { lod: 1, solid: false, name: 'fascia board' });
        if (near) pn(fb, '+z', { x: 0, y: fh * 0.3, w: sx - 0.5, h: fh * 0.16 }, 'trim', 0.03, 0);
        k.box([x, H + th, z - 0.4], [sx - 2.4, 0.3, sz - 2.6], 'metal', { lod: 0, solid: false, name: 'canopy upstand', skip: ['-y'] });
      }
      lights(H);
    } else if (canopyKind === 'round' || canopyKind === 'pill') {
      const short = Math.min(sx, sz), rc = c.attached ? Math.min(2.2, sx / 2 - 0.4) : canopyKind === 'pill' ? short / 2 : 2.2;
      const s = roundSlab(x, H, z, sx, th, sz, rc, 'trim', { name: 'canopy', lod: 2 }, c.attached);
      {
        const by = th * 0.22, bh = th * 0.5;
        if (s.main) { bandOn(s.main, c.attached ? ['+z'] : ['+z', '-z'], by, bh, 'accent'); if (!c.attached || sx - 2 * rc > 3.4) signBox = s.main; }
        s.strips.forEach((b, i) => pn(b, i ? '+x' : '-x', { x: 0, y: by, w: b.size[2] - 0.02, h: bh }, 'accent', 0.04));
        for (const cc of s.cyls) k.cyl([cc[0], H + by, cc[1]], rc + 0.04, bh, 'accent', { lod: 1, seg: near ? 20 : 10, name: 'canopy band' });
      }
      lights(H);
    } else if (canopyKind === 'butterfly' || canopyKind === 'upswept') {
      k.box([x, H, z], [sx, 0.22, sz], 'accent', { name: 'canopy', solid: false, skip: ['+y'] });
      const bh = Math.max(1.1, Math.min(2.3, sx * 0.09));
      if (canopyKind === 'butterfly') {
        k.wedge([x - sx / 4, H + 0.22, z], [sx / 2, bh, sz], 'trim', { high: '-x', name: 'butterfly wing' });
        k.wedge([x + sx / 4, H + 0.22, z], [sx / 2, bh * [1, 0.6, 1.3][r[8] % 3], sz], 'trim', { high: '+x', name: 'butterfly wing' });
      } else k.wedge([x, H + 0.22, z], [sx, bh * 1.2, sz], 'trim', { high: side > 0 ? '-x' : '+x', name: 'upswept roof' });
      lights(H);
    } else {                                               // gable / hip on a timber frame
      const fr = k.box([x, H, z], [sx, 0.45, sz], style === 'brick' ? 'trim' : 'wood', { lod: 1, name: 'canopy frame', solid: false });
      signBox = fr;
      const back = c.attached ? kiosk.sz / 2 : 0, gz = z - back / 2, gd = sz + back + 0.5, rh = Math.min(2.4, Math.min(sx, sz) * 0.3);
      if (canopyKind === 'gable') k.gable([x, H + 0.45, gz], [sx + 0.5, rh, gd], 'roof_pitch', { ridge: c.axis, name: 'canopy roof' });
      else k.frustum([x, H + 0.45, c.attached ? z + 0.25 : z], [sx + 0.6, rh * 0.8, sz + (c.attached ? 0.5 : 0.6)], [Math.max(0.3, sx - sz), Math.max(0.3, sz - sx)], 'roof_pitch', { name: 'canopy roof' });
    }
    if (signKind === 'name' && layout === 'porte' && signBox) k.sign(signBox, '+z', { x: 0, y: signBox.size[1] * 0.14, w: Math.min(signBox.size[0] - 0.8, 4.4), h: signBox.size[1] * 0.72 });
  }

  function column(x, z, y0, keepFar) {
    const h = H + 0.04 - y0, cl = keepFar ? 2 : 1;
    const core = (wd) => { if (keepFar) k.box([x, y0, z], [wd, h - 0.02, wd], 'trim', { solid: false, name: 'column core', skip: ['-y', '+y'] }); };
    if (T.cols === 'round') {
      core(0.26);
      k.cyl([x, y0, z], 0.2, h, 'trim', { lod: 1, seg: near ? 10 : 6, name: 'column' });
      if (near) k.cyl([x, y0, z], 0.3, 0.9, 'accent', { lod: 0, seg: 10, name: 'column base' });
    } else if (T.cols === 'vee') {
      core(0.16);
      k.cyl([x, y0, z], 0.13, h, 'trim', { lod: 1, seg: near ? 10 : 6, rTop: 0.34, name: 'column' });
    } else if (T.cols === 'timber') {
      k.box([x, y0, z], [0.26, h, 0.26], 'wood', { lod: cl, solid: false, name: 'post', skip: ['-y', '+y'] });
      if (near) k.box([x, H - 0.3, z], [0.7, 0.2, 0.7], 'wood', { lod: 0, solid: false, name: 'post cap' });
    } else if (T.cols === 'pier') {
      k.box([x, y0, z], [0.8, 1.2, 0.8], style === 'brick' ? wallSlot : 'wall_c', { lod: 1, solid: false, name: 'pier base', skip: ['-y'] });
      k.box([x, y0, z], [0.46, h, 0.46], style === 'brick' ? wallSlot : 'trim', { lod: cl, solid: false, name: 'pier', skip: ['-y', '+y'] });
    } else k.box([x, y0, z], [0.36, h, 0.36], 'trim', { lod: cl, solid: false, name: 'column', skip: ['-y', '+y'] });
  }

  function drawIsland(I, idx) {
    const F = frame(I.x, I.z, I.axis), keepFar = idx === 0 || idx === islands.length - 1;
    k.box(F.at(0, G, 0), F.sz(1.3, 0.16, I.len), 'concrete', { lod: 1, solid: false, name: 'pump island', skip: ['-y'] });
    I.cols.forEach((o, i) => { const a = F.at(0, IY, o); column(a[0], a[2], IY, keepFar && i === 0); });
    for (const o of I.pumps) {
      const at = F.at(0, IY, o);
      const burntPump = dmg >= 2 && d01(`pump:${idx}:${o}`) < (dmg === 3 ? 0.55 : 0.35);
      if (T.pump === 'retro') {
        const b = k.box(at, F.sz(0.5, 1.55, 0.62), burntPump ? 'soot' : (r[9] % 2 ? 'accent' : 'awning'), { lod: 1, solid: false, name: 'pump', skip: ['-y'] });
        if (near) {
          for (const f of F.lat) { pn(b, f, { x: 0, y: 0.82, w: 0.46, h: 0.5 }, burntPump ? 'metal_dark' : 'trim', 0.03, 0); k.disc(b, f, { x: 0, y: 1.07, r: 0.17 }, 'metal_dark', { proud: 0.05, lod: 0 }); }
          k.cyl([at[0], IY + 1.55, at[2]], 0.09, 0.16, 'metal', { lod: 0, seg: 6 });
          if (!burntPump) k.ball([at[0], IY + 1.93, at[2]], 0.25, 'trim', { lod: 0, detail: 1, name: 'pump globe' });
        }
      } else {
        const big = T.pump === 'hiflow', ph = big ? 2.2 : 1.9, pl = big ? 1.3 : 0.95;
        const b = k.box(at, F.sz(0.55, ph, pl), burntPump ? 'soot' : (r[9] % 2 ? 'trim' : 'metal'), { lod: 1, solid: false, name: 'pump', skip: ['-y'] });
        if (near) {
          for (const f of F.lat) {
            pn(b, f, { x: 0, y: ph - 0.36, w: pl - 0.04, h: 0.3 }, burntPump ? 'metal_dark' : 'accent', 0.03, 0);
            pn(b, f, { x: 0, y: ph - 0.95, w: pl - 0.3, h: 0.48 }, burntPump ? 'screen_off' : 'glass_dark', 0.03, 0);
            for (const s of [-1, 1]) pn(b, f, { x: s * (pl / 2 - 0.14), y: 0.5, w: 0.14, h: 0.5 }, 'metal_dark', 0.06, 0);
          }
          k.box([at[0], IY + ph, at[2]], F.sz(0.7, 0.1, pl + 0.12), burntPump ? 'soot' : 'accent', { lod: 0, solid: false, name: 'pump cap' });
        }
      }
    }
    if (near) {
      for (const o of I.pumps) for (const s of [-1, 1]) k.limb(F.at(s * 0.3, IY + 1.15, o + 0.22), F.at(s * 0.42, IY + 0.3, o - 0.12), 0.03, 'metal_dark', { lod: 0, seg: 5, name: 'hose' });
      for (const s of [-1, 1]) k.cyl(F.at(0, G, s * (I.len / 2 + 0.45)), 0.09, 0.95, 'accent', { lod: 0, seg: 6, name: 'bollard' });
      const bo = I.cols.length === 1 ? (I.pumps.length > 1 ? 0.55 : -I.pumps[0]) : 0;
      if (I.cols.length !== 1 || I.pumps.length > 1 || Math.abs(bo) > 0.5) k.box(F.at(0, IY, I.cols.length === 1 && I.pumps.length > 1 ? I.len / 2 - 0.4 : bo), [0.42, 0.8, 0.42], 'metal_dark', { lod: 0, solid: false, name: 'bin' });
    }
    if (I.open) {                                          // no roof: a lamp mast instead
      const a = F.at(0, IY, 0);
      k.limb(a, [a[0], IY + 5.6, a[2]], 0.08, 'metal_dark', { lod: 1, seg: 6, name: 'lamp mast' });
      k.box([a[0], IY + 5.6, a[2]], F.sz(0.5, 0.14, 2.4), 'metal', { lod: 1, solid: false, name: 'lamp head' });
    }
    if (idx === 0 && r[12] % 3 === 0 && style !== 'truckstop') {                                 // a car at the first pump, kept clear of the boundary
      const a = F.at(-2.1, 0, 0.3), lim = (v, m) => Math.max(-m, Math.min(m, v));
      if (I.axis === 'x') car(lim(a[0], hw - EM - 2.7), a[2], 'x', true); else car(a[0], Math.max(-hd + EM + 2.7, Math.min(hd - 5.0, a[2])), 'z', true);
    }
  }

  // glass on a stretch [a, c] of a wall, by style
  function glaze(b, f, a, c, top) {
    const sw = c - a, mx = (a + c) / 2;
    if (sw < 1.1) return;
    if (T.glass === 'frames') {                            // separate framed windows
      const n = Math.max(1, Math.round(sw / 2.5)), ww = Math.min(1.3, sw - 0.3);
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * (sw / n);
        if (near) pn(b, f, { x, y: 0.95, w: ww + 0.2, h: 1.6 }, 'trim', 0.03, 0);
        pn(b, f, { x, y: 1.05, w: ww, h: 1.4 }, 'glass', 0.06);
        if (near) { pn(b, f, { x, y: 1.02, w: 0.07, h: 1.46 }, 'trim', 0.09, 0); pn(b, f, { x, y: 1.72, w: ww + 0.06, h: 0.07 }, 'trim', 0.1, 0); }
      }
    } else if (T.glass === 'arches') {
      const n = Math.max(1, Math.round(sw / 2.4)), aw = Math.min(1.5, sw / n - 0.5);
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * (sw / n);
        if (near) k.arch(b, f, { x, y: 0.6, w: aw + 0.24, h: top - 0.48 }, 'trim', { proud: 0.03, lod: 0 });
        k.arch(b, f, { x, y: 0.7, w: aw, h: top - 0.7 }, 'glass', { proud: 0.06 });
      }
    } else {                                               // a glass wall
      const y0 = T.glass === 'full' ? 0.15 : 0.6;
      if (near) pn(b, f, { x: mx, y: y0 - 0.08, w: sw + 0.16, h: top - y0 + 0.16 }, 'trim', 0.03, 0);
      pn(b, f, { x: mx, y: y0, w: sw, h: top - y0 }, 'glass_shop', 0.06);
      const m = Math.round(sw / 2.2);
      if (near) for (let i = 1; i < m; i++) pn(b, f, { x: a + i * (sw / m), y: y0 - 0.04, w: 0.09, h: top - y0 + 0.08 }, 'trim', 0.09, 0);
    }
  }

  function roofOn(x, z, sx, sz, y, kind, slot) {
    if (kind === 'gable_x' || kind === 'gable_z') { const rx = kind === 'gable_x'; k.gable([x, y, z], [sx + 0.6, Math.min(2.8, (rx ? sz : sx) * 0.3), sz + 0.7], 'roof_pitch', { ridge: rx ? 'x' : 'z', name: 'roof' }); return { pitched: true }; }
    if (kind === 'hip') { k.frustum([x, y, z], [sx + 0.7, 2.0, sz + 0.7], [Math.max(0.3, sx - sz), Math.max(0.3, sz - sx)], 'roof_pitch', { name: 'hip roof' }); return { pitched: true }; }
    if (kind === 'shed') { k.wedge([x, y, z + 0.3], [sx + 0.5, 1.5, sz + 1.3], 'trim', { high: '+z', name: 'shed roof' }); return { pitched: true }; }
    if (kind === 'butterfly') {
      k.wedge([x - sx / 4 - 0.15, y, z], [sx / 2 + 0.3, 1.3, sz + 0.8], 'trim', { high: '-x', name: 'butterfly roof' });
      k.wedge([x + sx / 4 + 0.15, y, z], [sx / 2 + 0.3, 0.8, sz + 0.8], 'trim', { high: '+x', name: 'butterfly roof' });
      return { pitched: true };
    }
    if (kind === 'parapet' || kind === 'stepped') {
      k.box([x, y, z], [sx, 0.7, sz], slot, { lod: 1, name: 'parapet', solid: false, skip: ['-y'] });
      k.box([x, y + 0.7, z], [sx + 0.2, 0.12, sz + 0.2], 'trim', { lod: 1, name: 'coping', solid: false });
      deck(x, y + 0.82, z, sx - 0.7, sz - 0.7);
      if (kind === 'stepped') { k.box([x, y + 0.82, z + sz / 2 - 0.25], [sx * 0.42, 0.9, 0.5], slot, { lod: 1, name: 'stepped gable', solid: false, skip: ['-y'] }); k.box([x, y + 1.72, z + sz / 2 - 0.25], [sx * 0.42 + 0.2, 0.12, 0.7], 'trim', { lod: 0, solid: false }); }
      return { flat: true, deck: y + 0.87 };
    }
    // slab (also under a clerestory or a drum)
    const sb = k.box([x, y, z + 0.4], [sx + 0.6, 0.26, sz + 1.4], 'trim', { lod: 1, name: 'roof slab', solid: false });
    if (style === 'modern' || style === 'googie') pn(sb, '+z', { x: 0, y: 0.03, w: sx + 0.5, h: 0.2 }, 'accent', 0.03);
    deck(x, y + 0.26, z, sx - 0.4, sz - 0.4);
    return { flat: true, deck: y + 0.31 };
  }

  function drawKiosk(K) {
    const { x, z, sx, sz } = K, kh = K.h, front = z + sz / 2, gTop = Math.min(3.0, kh - 1.0);
    const body = k.box([x, G, z], [sx, kh, sz], wallSlot, { name: 'kiosk', skip: ['-y'] });
    const drum = style === 'streamline' && !K.porte && !K.attached && (!shop || layout === 'side');
    const dw = sx >= 9 ? 1.8 : 1.1, dp = sx < 7.5 ? 0 : [-1, 0, 1][r[10] % 3], doorX = dp * (sx / 2 - 1.7 - (drum && dp === -side ? 2.3 : 0));
    k.door(body, '+z', { x: doorX, w: dw, h: 2.4, mat: T.glass === 'full' ? 'glass_dark' : 'door' });
    const a0 = -sx / 2 + 0.5 + (drum && side > 0 ? 2.5 : 0), a1 = sx / 2 - 0.5 - (drum && side < 0 ? 2.5 : 0);
    for (const [a, c] of [[a0, doorX - dw / 2 - 0.45], [doorX + dw / 2 + 0.45, a1]]) glaze(body, '+z', a, c, gTop);
    // the side to the pumps, the staff door, the back, a second street
    if (K.pumpFace) {
      const back = (K.pumpFace === '-x' ? -1 : 1), lo = -sz / 2 + 0.6, hi = sz / 2 - 0.6 - (drum ? 2.4 : 0);
      if (K.attached) { k.door(body, K.pumpFace, { x: back * (sz / 2 - 1.0), w: 1.0, h: 2.2, anchor: 'back_door', frame: null }); if (back < 0) glaze(body, K.pumpFace, lo + 1.6, hi, gTop); else glaze(body, K.pumpFace, -hi, -lo - 1.6, gTop); } else if (back < 0) glaze(body, K.pumpFace, lo, hi, gTop); else glaze(body, K.pumpFace, -hi, -lo, gTop);
    }
    if (!K.attached) {
      k.door(body, '-z', { x: (r[11] % 2 ? 1 : -1) * (sx / 2 - 1.3), w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
      k.windows(body, '-z', { cols: Math.max(1, Math.round(sx / 4)), rows: 1, w: 0.9, h: 0.6, y0: 2.5, dy: 3, frame: null });
    }
    if (corner && x + sx / 2 > hw - 1.5 && K.pumpFace !== '+x') k.windows(body, '+x', { cols: Math.max(1, Math.round(sz / 3.2)), rows: 1, w: 1.3, h: 1.5, y0: 1.0, dy: 3 });
    if (kh > 5 && !pitched) k.windows(body, '-z', { cols: Math.max(2, Math.round(sx / 3)), rows: 1, w: 1.1, h: 0.8, y0: kh - 1.3, dy: 3, frame: null });

    // the roof
    let rk = roofKind === 'drum' && !drum ? 'slab' : roofKind;
    if (K.porte && canopyKind === 'gable') rk = 'gable_x';
    if (K.porte && canopyKind === 'hip') rk = 'hip';
    const top = G + kh;
    let rf;
    if (rk === 'clerestory') {
      rf = roofOn(x, z, sx, sz, top, 'slab', wallSlot);
      const cl = k.box([x, top + 0.26, z - 0.3], [sx - 3.4, 1.5, sz - 2.6], wall2, { name: 'clerestory', solid: false, skip: ['-y'] });
      for (const f of ['+z', '-z']) pn(cl, f, { x: 0, y: 0.4, w: sx - 4.2, h: 0.8 }, 'glass', 0.05);
      k.box([x, top + 1.76, z - 0.3], [sx - 2.9, 0.16, sz - 2.1], 'trim', { lod: 1, solid: false, name: 'clerestory roof' });
      rf.flat = false;
    } else rf = roofOn(x, z, sx, sz, top, rk === 'drum' ? 'slab' : rk, wallSlot);
    if (rf.flat && near) {                                 // roof plant
      const m = r[15] % 3;
      if (m === 0) for (let i = 0; i < 2; i++) k.box([x + (i - 0.5) * 1.8, rf.deck, z - sz / 5], [1.2, 0.8, 0.9], 'metal', { lod: 0, solid: false, name: 'air unit' });
      if (m === 1) { k.box([x - side * (sx / 4), rf.deck, z - sz / 5], [1.8, 1.0, 1.3], 'metal', { lod: 0, solid: false, name: 'chiller' }); k.cyl([x + side * (sx / 4), rf.deck, z], 0.12, 1.3, 'metal_dark', { lod: 0, seg: 6, name: 'vent' }); }
      if (m === 2) { k.cyl([x, rf.deck, z - sz / 6], 0.05, 2.6, 'metal_dark', { lod: 0, seg: 5, name: 'aerial' }); k.cyl([x + 1.4, rf.deck + 0.4, z - sz / 6], 0.45, 0.14, 'metal', { lod: 0, seg: 10, rTop: 0.2, name: 'dish' }); }
    }

    // the style's own dress
    if (drum) {                                            // a round glass corner toward the pumps
      const dx = x - side * (sx / 2 - 0.6), dz = front - 0.6, dr = 1.7, dh = roofKind === 'drum' ? kh + 1.3 : kh + 0.4;
      k.box([dx, G, dz], [2.3, dh - 0.06, 2.3], wallSlot, { solid: false, name: 'drum core' });
      {
        k.cyl([dx, G, dz], dr, dh, wallSlot, { lod: 1, seg: near ? 20 : 10, name: 'drum' });
        k.cyl([dx, G + 0.9, dz], dr + 0.05, 1.7, 'glass_shop', { lod: 1, seg: near ? 20 : 10, name: 'drum glass' });
        k.cyl([dx, G + dh, dz], dr + 0.35, 0.18, 'trim', { lod: 1, seg: near ? 20 : 10, name: 'drum cap' });
        k.cyl([dx, G + dh - 0.5, dz], dr + 0.04, 0.16, 'accent', { lod: 0, seg: 20, name: 'drum band' });
        if (roofKind === 'drum') { k.cyl([dx, G + dh + 0.18, dz], 0.09, 2.4, 'metal', { lod: 1, seg: 5, name: 'finial' }); k.cyl([dx, G + dh + 1.5, dz], 0.34, 0.34, 'accent', { lod: 0, seg: 8, rTop: 0.05 }); }
      }
    }
    if (style === 'streamline') for (const [yy, lod] of [[kh - 0.5, 1], [kh - 0.78, 0]]) for (const f of ['+z', '+x', '-x']) { if (f !== '+z' || signKind !== 'name' || layout === 'porte') pn(body, f, { x: 0, y: yy, w: flen(K, f) - 0.02, h: 0.14 }, 'accent', 0.04, lod); }
    if (style === 'googie' && !K.porte) {                  // a fin wall through the roof
      const fx = x + side * (sx / 2 + 0.2);            // against the end wall
      const fin = k.box([fx, G, z + 0.5], [0.4, kh + 2.4, sz + 1.8], wall2, { name: 'fin wall', solid: false });
      if (near) k.disc(fin, '+z', { x: 0, y: kh + 1.5, r: 0.12 }, 'accent', { proud: 0.03, lod: 0 });
    }
    if (style === 'rural' && !K.porte) {                   // a porch on posts
      const pwid = sx * [0.9, 0.6, 1][r[16] % 3], pxo = x + (sx - pwid) / 2 * dp;
      k.wedge([pxo, G + kh - 1.0, front + 1.0], [pwid, 0.5, 2.0], 'roof_pitch', { high: '-z', lod: 1, name: 'porch roof' });
      for (const s of [-1, 1]) k.box([pxo + s * (pwid / 2 - 0.2), G, front + 1.75], [0.16, kh - 1.0, 0.16], 'wood', { lod: 1, solid: false, name: 'porch post', skip: ['-y', '+y'] });
    }
    if (style === 'rural' || (style === 'brick' && rf.pitched)) k.box([x - side * (sx / 2 - 1.0), top - 0.2, z - sz / 5], [0.7, 2.9, 0.7], 'chimney', { lod: 1, solid: false, name: 'chimney' });
    if (style === 'truckstop' || (style === 'modern' && r[16] % 2)) k.box([x, G + gTop + 0.12, front + 0.8], [sx - 0.3, 0.16, 1.6], style === 'modern' ? 'metal_dark' : 'awning', { lod: 1, solid: false, name: 'front canopy' });
    if ((style === 'brick' || style === 'streamline') && !K.porte && r[16] % 2 && !drum) k.wedge([x, G + gTop + 0.05, front + 0.6], [sx - 1, 0.36, 1.2], 'awning', { lod: 1, name: 'awning' });
    if (style === 'brick') {
      for (const s of [-1, 1]) pn(body, '+z', { x: s * (sx / 2 - 0.26), y: 0, w: 0.5, h: kh }, wall2, 0.1);
      pn(body, '+z', { x: 0, y: kh - 0.28, w: sx - 0.3, h: 0.2 }, 'trim', 0.13);
    }
    // the name: mostly not written
    if (layout !== 'porte') {
      const sy = kh - 0.78, sw = Math.min(sx - 1.4, 5);
      if (signKind === 'name') k.sign(body, '+z', { x: 0, y: sy, w: sw, h: 0.5 });
      else if (signKind === 'band' && style !== 'streamline') pn(body, '+z', { x: 0, y: sy, w: sx - 0.6, h: 0.46 }, 'accent', 0.05);
      else if (signKind === 'stripe' && style !== 'streamline') { pn(body, '+z', { x: 0, y: sy + 0.3, w: sx - 0.3, h: 0.12 }, 'accent', 0.05); pn(body, '+z', { x: 0, y: sy + 0.08, w: sx - 0.3, h: 0.12 }, 'awning', 0.05); }
    }
    // what stands at the shop door
    if (near && !K.porte) {
      const things = [['vending', 'ice', 'bench'], ['phone', 'bench', 'bottles'], ['ice', 'papers', 'vending'], ['bench', 'bottles', 'phone']][r[17] % 4];
      let i = 0;
      for (let px = -sx / 2 + 0.9 + (drum && side > 0 ? 2.6 : 0); px <= sx / 2 - 0.9 - (drum && side < 0 ? 2.6 : 0) && i < 3; px += 1.7) {
        if (Math.abs(px - doorX) < dw / 2 + 1.1) continue;
        doorThing(things[i++], x + px, front);
      }
    }
  }

  function doorThing(kind, x, front) {
    const B = (dx, y, dz, s, slot, o) => k.box([x + dx, G + y, front + dz + 0.1], s, slot, { lod: 0, solid: false, ...o });   // clear of everything that stands proud of the wall
    if (kind === 'vending') { const b = B(0, 0, 0.42, [0.95, 1.9, 0.75], 'accent', { name: 'vending box', skip: ['-y'] }); pn(b, '+z', { x: -0.1, y: 0.55, w: 0.6, h: 1.15 }, 'glass_dark', 0.03, 0); }
    if (kind === 'ice') { B(0, 0, 0.45, [1.5, 1.1, 0.8], 'trim', { name: 'ice chest', skip: ['-y'] }); B(0, 1.1, 0.45, [1.56, 0.08, 0.86], 'metal'); }
    if (kind === 'bench') { B(0, 0.4, 0.4, [1.5, 0.08, 0.45], 'wood', { name: 'bench' }); B(0, 0.5, 0.2, [1.5, 0.42, 0.06], 'wood'); for (const s of [-1, 1]) B(s * 0.6, 0, 0.4, [0.08, 0.4, 0.4], 'metal_dark', { skip: ['-y'] }); }
    if (kind === 'phone') { const b = B(0, 0, 0.55, [0.95, 2.25, 0.95], 'metal', { name: 'phone box', skip: ['-y'] }); for (const f of ['+z', '+x', '-x']) pn(b, f, { x: 0, y: 0.5, w: 0.7, h: 1.35 }, 'glass', 0.03, 0); B(0, 2.25, 0.55, [1.05, 0.2, 1.05], 'accent'); }
    if (kind === 'bottles') { const c = B(0, 0, 0.45, [1.5, 1.5, 0.7], 'metal_dark', { name: 'propane cage' }); for (const s of [-1, 1]) pn(c, '+z', { x: s * 0.36, y: 0.12, w: 0.62, h: 1.26 }, 'trim', 0.03, 0); }
    if (kind === 'papers') for (const s of [-1, 0, 1]) B(s * 0.5, 0, 0.3, [0.42, 0.95, 0.4], ['accent', 'awning', 'metal'][s + 1], { name: 'news rack', skip: ['-y'] });
  }

  function drawBooth(B) {
    const body = k.box([B.x, G, B.z], [B.sx, B.h, B.sz], wallSlot, { name: 'pay booth', skip: ['-y'] });
    k.door(body, '+z', { x: 0, w: 1.1, h: 2.3, mat: 'glass_dark' });
    k.door(body, '-z', { x: 0, w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
    for (const f of ['+x', '-x']) { if (near) pn(body, f, { x: 0, y: 0.92, w: B.sz - 0.64, h: 1.56 }, 'trim', 0.03, 0); pn(body, f, { x: 0, y: 1.0, w: B.sz - 0.8, h: 1.4 }, 'glass_shop', 0.06); }
    pn(body, '+x', { x: 0, y: B.h - 0.42, w: B.sz - 0.02, h: 0.26 }, 'accent', 0.04); pn(body, '-x', { x: 0, y: B.h - 0.42, w: B.sz - 0.02, h: 0.26 }, 'accent', 0.04);
    k.box([B.x, G + B.h, B.z], [B.sx + 0.8, 0.2, B.sz + 0.8], 'trim', { lod: 1, solid: false, name: 'booth roof' });
    if (near) for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl([B.x + s * (B.sx / 2 + 0.45), G, B.z + t * (B.sz / 2 + 0.3)], 0.09, 0.95, 'accent', { lod: 0, seg: 6, name: 'bollard' });
  }

  function drawShop(S) {
    const { x, z, sx, sz, face } = S, sh = [4.6, 5.0, 5.4][r[18] % 3], fl = face[1] === 'z' ? sx : sz;
    const body = k.box([x, G, z], [sx, sh, sz], wall2, { name: 'workshop', skip: ['-y'] });
    const nb = fl >= 13 ? 3 : 2, bw = 3.3, bh = 3.5;
    for (let i = 0; i < nb; i++) {
      const bx = -fl / 2 + (i + 0.5) * (fl / nb), open = (r[19] >> i) % 2 === 1;
      const pried = dmg >= 1 && !open && d01(`shopbay:${i}`) < 0.55;
      if (near) pn(body, face, { x: bx, y: 0, w: bw + 0.3, h: bh + 0.15 }, 'trim', 0.03, 0);
      if (pried) {
        k.panel(body, face, { x: bx, y: 0, w: bw - 0.04, h: bh - 0.02 }, 'screen_off', { proud: 0.05, lod: 1, flat: true });
        const shH = bh * 0.46;
        k.panel(body, face, { x: bx, y: bh - shH, w: bw, h: shH }, 'metal', { proud: 0.075, lod: 1, flat: true });
        if (near) for (let j = 0; j < 3; j++) k.panel(body, face, { x: bx, y: bh - shH + 0.18 + j * 0.42, w: bw - 0.1, h: 0.05 }, 'metal_dark', { proud: 0.092, lod: 0, flat: true });
      } else {
        pn(body, face, { x: bx, y: 0, w: bw, h: bh }, open ? 'glass_dark' : 'metal', 0.06);
        if (near) { if (open) pn(body, face, { x: bx, y: bh - 0.45, w: bw + 0.1, h: 0.5 }, 'metal', 0.09, 0); else for (let j = 1; j < 6; j++) pn(body, face, { x: bx, y: j * 0.58, w: bw - 0.1, h: 0.05 }, 'metal_dark', 0.08, 0); }
      }
    }
    if (sh >= 5 && near) k.windows(body, face, { cols: nb * 2, rows: 1, w: 1.1, h: 0.6, y0: 4.0, dy: 3, frame: null, margin: 0.6, lod: 0 });
    if (face === '+z') k.windows(body, '-z', { cols: nb, rows: 1, w: 1.4, h: 0.9, y0: 2.6, dy: 3, frame: null });
    const rk = ['parapet', 'shed', 'gable', 'sawtooth'][(r[18] >> 2) % 4], top = G + sh;
    if (rk === 'parapet' || style === 'modern' && rk === 'gable') { k.box([x, top, z], [sx + 0.2, 0.14, sz + 0.2], 'trim', { lod: 1, solid: false, name: 'coping' }); deck(x, top + 0.14, z, sx - 0.6, sz - 0.6); if (near) k.box([x - sx / 4, top + 0.19, z], [1.6, 0.9, 1.2], 'metal', { lod: 0, solid: false, name: 'extractor' }); }
    else if (rk === 'shed') k.wedge([x, top, z], [sx + 0.4, 1.3, sz + 0.4], 'roof_pitch', { high: face[1] === 'z' ? '+z' : face, name: 'workshop roof' });
    else if (rk === 'gable') k.gable([x, top, z], [sx + 0.4, 1.7, sz + 0.4], 'roof_pitch', { ridge: face[1] === 'z' ? 'x' : 'z', name: 'workshop roof' });
    else { const n = 2, ax = face[1] === 'z'; for (let i = 0; i < n; i++) k.wedge(ax ? [x - sx / 2 + (i + 0.5) * (sx / n), top, z] : [x, top, z - sz / 2 + (i + 0.5) * (sz / n)], ax ? [sx / n, 1.5, sz] : [sx, 1.5, sz / n], 'roof_pitch', { high: ax ? '-x' : '-z', name: 'sawtooth roof' }); }
    if (layout === 'booth' && face === '+z') {
      if (signKind === 'name') k.sign(body, '+z', { x: 0, y: sh - 0.8, w: Math.min(sx - 2, 5), h: 0.5 });
      else if (signKind === 'band') pn(body, '+z', { x: 0, y: sh - 0.8, w: sx - 0.6, h: 0.46 }, 'accent', 0.05);
    }
    if (near && face === '+z') {                           // tyres and drums by the bay doors
      const ex = x + side * (sx / 2 + 0.55);
      if (isFree(ex, z + sz / 2 - 0.5, 0.8, 0.8)) { k.cyl([ex, G, z + sz / 2 - 0.5], 0.36, 1.0, 'metal_dark', { lod: 0, seg: 10, name: 'tyre stack' }); claim(ex, z + sz / 2 - 0.5, 0.8, 0.8); }
    }
  }

  function drawWash(W) {
    const { x, z, sx, sz } = W, wh = 4.0, inward = side > 0 ? '+x' : '-x';
    const body = k.box([x, G, z], [sx, wh, sz], wall2, { name: 'car wash', skip: ['-y'] });
    pn(body, '+z', { x: 0, y: 0, w: 3.4, h: 3.1 }, 'glass_dark', 0.05);
    pn(body, '+z', { x: 0, y: 3.2, w: sx - 0.4, h: 0.5 }, 'accent', 0.05);
    if (near) {
      for (const s of [-1, 1]) pn(body, '+z', { x: s * 1.85, y: 0, w: 0.3, h: 3.1 }, 'trim', 0.05, 0);
      for (let i = 0; i < 6; i++) pn(body, '+z', { x: -1.4 + i * 0.56, y: 1.75, w: 0.26, h: 1.3 }, i % 2 ? 'accent' : 'awning', 0.09, 0);
      for (const s of [-1, 1]) k.box([x + s * 2.0, G, z + sz / 2 + 2.2], [0.2, 3.3, 0.2], 'accent', { lod: 0, solid: false, name: 'wash gantry', skip: ['-y', '+y'] });
      k.box([x, G + 3.3, z + sz / 2 + 2.2], [4.3, 0.25, 0.3], 'accent', { lod: 0, solid: false, name: 'wash gantry' });
      k.cyl([x - 1.2, G + wh + 0.3, z - sz / 4], 0.7, 1.5, 'metal', { lod: 0, seg: 10, name: 'water tank' });
      k.box([x + 1.0, G + wh + 0.3, z + sz / 5], [1.4, 0.8, 1.8], 'metal', { lod: 0, solid: false, name: 'wash plant' });
    }
    k.windows(body, inward, { cols: Math.max(2, Math.floor(sz / 3.4)), rows: 1, w: 2.0, h: 1.3, y0: 1.4, dy: 3, margin: 1.0 });
    pn(body, inward, { x: 0, y: 3.2, w: sz - 0.02, h: 0.5 }, 'accent', 0.045);
    k.box([x, G + wh, z], [sx + 0.4, 0.3, sz + 0.5], 'trim', { lod: 1, solid: false, name: 'wash roof' });
    deck(x, G + wh + 0.3, z, sx - 0.3, sz - 0.3);
  }

  function drawPylon(px, pz, inSign) {
    const hgt = pylonH, cols = dmg >= 2 ? ['soot', 'metal_dark', 'trim', 'screen_off'] : ['sign', 'awning', 'trim', 'glass_dark'];
    const rows = (b, bw, y0, y1, hRow) => { const n = Math.max(1, Math.floor((y1 - y0) / hRow)); for (let i = 0; i < n; i++) { if (dmg >= 2 && d01(`pyr:${i}`) < 0.32) continue; for (const f of ['+z', '-z']) pn(b, f, { x: 0, y: y1 - (i + 1) * hRow + 0.08, w: bw, h: hRow - 0.16 }, cols[(i + r[20]) % 4], 0.05); } };
    if (pylonKind === 'totem') {
      const tw = [1.7, 2.0, 1.4][r[20] % 3], b = k.box([px, G, pz], [tw, hgt, 0.5], r[20] % 2 ? 'metal_dark' : 'trim', { name: 'price pylon', skip: ['-y'] });
      for (const f of ['+z', '-z']) pn(b, f, { x: 0, y: hgt - 1.8, w: tw - 0.24, h: 1.6 }, 'accent', 0.05);
      rows(b, tw - 0.24, 1.2, hgt - 1.9, 0.9);
    } else if (pylonKind === 'twin') {
      for (const s of [-1, 1]) k.box([px + s * 1.05, G, pz], [0.2, hgt, 0.2], 'metal_dark', { solid: false, name: 'pylon post' });
      k.box([px, G + hgt - 1.5, pz], [2.5, 1.3, 0.26], 'accent', { name: 'pylon head', solid: false });
      const n = Math.floor((hgt - 1.7 - 2.5) / 0.9);
      for (let i = 0; i < n; i++) k.box([px, G + hgt - 1.6 - (i + 1) * 0.9, pz], [1.9, 0.74, 0.18], cols[(i + r[20]) % 4], { lod: 1, solid: false, name: 'pylon board' });
    } else if (pylonKind === 'mast') {
      const hh = style === 'truckstop' ? 2.6 : 1.9, hwd = style === 'truckstop' ? 4.2 : 3.0;
      k.box([px, G, pz], [0.44, hgt - hh, 0.44], 'metal', { name: 'sign mast', skip: ['-y', '+y'] });
      const head = k.box([px, G + hgt - hh, pz], [hwd, hh, 0.5], 'accent', { name: 'sign head', solid: false });
      for (const f of ['+z', '-z']) pn(head, f, { x: 0, y: hh * 0.14, w: hwd - 0.5, h: hh * 0.3 }, 'trim', 0.04);
      const n = style === 'truckstop' ? 3 : 1;
      for (let i = 0; i < n; i++) k.box([px, G + hgt - hh - 0.25 - (i + 1) * 1.05, pz], [hwd - 1.0, 0.85, 0.3], cols[(i + r[20]) % 4], { lod: 1, solid: false, name: 'pylon board' });
    } else if (pylonKind === 'fin') {
      k.box([px, G, pz], [0.5, hgt, 0.5], 'trim', { name: 'sign fin', skip: ['-y'] });
      k.box([px + inSign * 1.3, G + hgt - 2.1, pz], [2.4, 1.3, 0.3], 'accent', { name: 'pylon board', solid: false });
      k.box([px + inSign * 1.0, G + hgt - 3.3, pz], [1.8, 0.8, 0.3], 'awning', { lod: 1, solid: false, name: 'pylon board' });
      k.box([px + inSign * 0.8, G + hgt - 4.3, pz], [1.3, 0.7, 0.3], 'sign', { lod: 1, solid: false, name: 'pylon board' });
      { k.cyl([px, G + hgt, pz], 0.06, 0.55, 'accent', { lod: 1, seg: 8, rTop: 0.55, name: 'finial' }); k.cyl([px, G + hgt + 0.55, pz], 0.55, 0.55, 'accent', { lod: 1, seg: 8, rTop: 0.04 }); }
    } else if (pylonKind === 'post') {
      k.box([px, G, pz], [0.3, hgt, 0.3], 'wood', { name: 'sign post', skip: ['-y'] });
      k.box([px + inSign * 0.95, G + hgt - 0.5, pz], [2.0, 0.16, 0.16], 'wood', { lod: 1, solid: false, name: 'sign arm' });
      k.box([px + inSign * 1.15, G + hgt - 1.75, pz], [1.5, 1.15, 0.1], 'accent', { lod: 1, solid: false, name: 'hanging board' });
      k.box([px + inSign * 1.15, G + hgt - 2.6, pz], [1.2, 0.6, 0.1], 'trim', { lod: 1, solid: false, name: 'hanging board' });
    } else {                                               // a brick pier with a board on it
      const ph = hgt * 0.5, b = k.box([px, G, pz], [1.4, ph, 0.9], wallSlot, { name: 'sign pier', skip: ['-y'] });
      k.box([px, G + ph, pz], [1.6, 0.14, 1.1], 'trim', { lod: 1, solid: false, name: 'pier cap' });
      const board = k.box([px, G + ph + 0.14, pz], [2.0, hgt - ph - 0.14, 0.3], 'accent', { name: 'pylon board', solid: false, skip: ['-y'] });
      rows(board, 1.7, 0.1, hgt - ph - 0.9, 0.8);
      if (near) pn(b, '+z', { x: 0, y: 0.5, w: 0.9, h: ph - 1.0 }, wall2, 0.03, 0);
    }
  }

  function boundary() {
    const pxp = ps * (hw - 1.7), zp = hd - 1.2;
    // planters at the street edge: one round the pylon, one between the two driveways
    k.box([pxp, G, zp], [3.0, 0.16, 1.8], 'sidewalk', { lod: 1, solid: false, name: 'pylon kerb', skip: ['-y'] });
    const pl = w - 17, pcx = -ps * 1.1;
    k.box([pcx, G, zp], [pl, 0.16, 1.6], 'sidewalk', { lod: 1, solid: false, name: 'planter kerb', skip: ['-y'] });
    k.box([pcx, G + 0.16, zp], [pl - 0.4, 0.08, 1.2], 'grass', { lod: 1, solid: false, name: 'planter', skip: ['-y'] });
    if (near) {
      const n = Math.max(2, Math.round(pl / 3.2));
      for (let i = 0; i < n; i++) k.ball([pcx - pl / 2 + (i + 0.5) * (pl / n), G + 0.5, zp], 0.48 + (r[21] + i) % 3 * 0.09, 'leaf_a', { lod: 0, squash: [1, 0.72 + (r[21] + i) % 2 * 0.2, 1], name: 'shrub' });
    }
    if (style === 'googie' || style === 'streamline' || (style === 'modern' && r[21] % 2)) {   // flag poles
      for (let i = 0; i < 3; i++) {
        const fx = pcx + (i - 1) * Math.min(2.2, pl / 3.2);
        const bent = dmg >= 2 && i === 1;
        k.limb([fx, G + 0.24, zp], [fx + (bent ? 0.85 : 0), G + (bent ? 6.8 : 7.44 + (i === 1 ? 0.8 : 0)), zp], 0.05, 'metal', { lod: 1, seg: 6, name: 'flag pole' });
        if (!bent) k.box([fx + 0.6, G + 6.3 + (i === 1 ? 0.8 : 0), zp], [1.1, 0.75, 0.04], ['accent', 'trim', 'awning'][i], { lod: 1, solid: false, name: 'flag' });
      }
    } else {                                               // a street lamp in the planter
      k.place('street_kit', [pcx, G + 0.24, zp], { piece: 'lamp', city }, 90);   // its arm runs along the street, clear of the canopy
    }
    // back and sides
    const spec = { wall: ['wall_c', 2.2, 0.22], timber: ['wood', 1.7, 0.1], mesh: ['metal', 2.0, 0.06], hedge: ['grass', 1.2, 0.4], kerb: ['concrete', 0.2, 0.3] }[fence], [slot, fh, ft] = spec;
    const seg = (x, z, sx, sz, nm) => {
      k.box([x, G, z], [sx, fh, sz], slot, { lod: 1, solid: false, name: nm, skip: ['-y'] });
      if (fence === 'wall' && near) k.box([x, G + fh, z], [sx + 0.1, 0.1, sz + 0.1], 'trim', { lod: 0, solid: false, name: 'wall coping' });
      if ((fence === 'timber' || fence === 'mesh') && near) { const L = Math.max(sx, sz), n = Math.round(L / 2.6); for (let i = sx > sz ? 0 : 1; i <= n; i++) { const o = -L / 2 + i * (L / n); k.box(sx > sz ? [x + o, G, z] : [x, G, z + o], [0.14, fh + 0.15, 0.14], fence === 'mesh' ? 'metal_dark' : 'wood', { lod: 0, solid: false, name: 'fence post', skip: ['-y'] }); } }
    };
    seg(0, -hd + 0.15 + ft / 2, w - 0.3 - 2 * ft, ft, 'back fence');
    const sl = d - 8 - ft - 0.2;
    for (const s of [-1, 1]) {
      if (corner && s === 1) k.box([hw - 0.3, G, -hd + 0.2 + (d - 9.5) / 2], [0.4, 0.16, d - 9.5], 'sidewalk', { lod: 1, solid: false, name: 'side kerb', skip: ['-y'] });
      else seg(s * (hw - 0.15 - ft / 2), -hd + 0.35 + ft + sl / 2, ft, sl, 'side fence');
    }
  }

  // a parked car: the shared round-wheeled one (street_kit picks its own kind and colour from where it stands)
  function car(x, z, ax, short) { k.place('street_kit', [x, G, z], short ? { piece: 'car', city, short: true } : { piece: 'car', city }, ax === 'z' ? 90 : 0); }

  // a tractor unit and its trailer (street_kit has no piece for it): side-view cab, round wheels, the trailer a box
  function semi(x, z, ax, sg, paint) {
    const F = frame(x, z, ax, sg), rotY = ax === 'x' ? (sg > 0 ? 0 : 180) : (sg > 0 ? 270 : 90);   // + along = the nose
    const P = (pts, wd, slot, nm, lod = 1) => k.profile([x, G, z], pts, wd, slot, { rotY, lod, name: nm });
    P([[4.15, 0.55], [6.5, 0.55], [6.62, 0.85], [6.62, 1.8], [6.5, 2.05], [4.15, 2.05]], 2.5, paint, 'truck cab');
    P([[4.15, 2.05], [6.5, 2.05], [6.2, 3.1], [4.15, 3.1]], 2.5, paint, 'truck cab');
    P([[6.53, 2.14], [6.27, 3.02], [6.19, 3.02], [6.45, 2.14]], 2.2, 'glass_dark', 'windscreen');
    P([[4.25, 3.1], [5.95, 3.1], [4.7, 3.72], [4.25, 3.72]], 2.3, paint, 'wind deflector');
    for (const sd of [-1, 1]) k.box(F.at(sd * 1.255, G + 2.2, 5.55), F.sz(0.03, 0.62, 0.95), 'glass_dark', { lod: 1, solid: false, name: 'cab window' });
    k.box(F.at(0, G + 0.6, 0.2), F.sz(1.1, 0.45, 11.6), 'metal_dark', { lod: 1, solid: false, name: 'chassis' });
    k.box(F.at(0, G + 1.15, -1.0), F.sz(2.55, 2.85, 9.4), r[22] % 2 ? 'trim' : 'metal', { lod: 1, solid: false, name: 'trailer' });
    for (const al of [5.65, 3.0, -3.5, -4.75]) for (const sd of [-1, 1]) {
      k.limb(F.at(sd * 0.93, G + 0.5, al), F.at(sd * 1.27, G + 0.5, al), 0.5, 'metal_dark', { lod: 1, seg: near ? 12 : 8, name: 'wheel' });
      if (near) k.limb(F.at(sd * 1.2, G + 0.5, al), F.at(sd * 1.29, G + 0.5, al), 0.22, 'metal', { lod: 0, seg: 8, name: 'hub' });
    }
    if (near) {
      for (const sd of [-1, 1]) k.limb(F.at(sd * 1.05, G + 1.1, 4.0), F.at(sd * 1.05, G + 3.9, 4.0), 0.07, 'metal', { lod: 0, seg: 6, name: 'exhaust stack' });
      for (const sd of [-1, 1]) k.box(F.at(sd * 0.9, G + 0.25, -1.2), F.sz(0.14, 0.9, 0.14), 'metal_dark', { lod: 0, solid: false, name: 'landing leg' });
    }
  }

  function yardThings() {
    const backFrom = -side;                                // look first on the side away from the kiosk
    // the parked vehicle
    if (vehicleKind === 'truck') {
      let at = find(12.8, 3.1, alongBack(12.8, 3.1, backFrom)), ax = 'x';
      if (!at) { at = find(3.1, 12.8, [...alongSide(3.1, 12.8, -side), ...alongSide(3.1, 12.8, side)]); ax = 'z'; }
      if (at) semi(at[0], at[1], ax, r[22] % 2 ? 1 : -1, PAINT[r[13] % 5]); else placeCar();
    } else if (vehicleKind === 'parked') placeCar();
    parking();
    function placeCar() {                                  // one more vehicle of any kind (up to a 6.2 m box truck), away from the bays
      const at = find(2.7, 6.8, [...alongSide(2.7, 6.8, -side), ...alongBack(2.7, 6.8, backFrom), ...grid(2.7, 6.8)]);
      if (at) car(at[0], at[1], 'z', false);
    }
    function parking() {                                   // marked bays, some of them taken
      let at = null, n = Math.max(2, Math.min(5, Math.floor((w * d) / 230))), ax = 'z';
      for (; n >= 2 && !at; n--) {
        at = find(n * 2.7, 5.4, alongBack(n * 2.7, 5.4, backFrom));
        if (!at) { at = find(5.4, n * 2.7, [...alongSide(5.4, n * 2.7, -side), ...alongSide(5.4, n * 2.7, side)]); if (at) ax = 'x'; }
        if (at) break;
      }
      if (!at) return;
      const sg = ax === 'x' ? Math.sign(at[0]) || 1 : -1, F = frame(at[0], at[1], ax, sg), must = vehicleKind === 'two cars' ? 2 : vehicleKind === 'car' ? 1 : 0;
      let cars = 0;
      for (let i = 0; i <= n; i++) {
        const o = (i - n / 2) * 2.7;
        if (near) k.box(F.at(o, G, 0), F.sz(0.1, 0.025, 4.8), ground === 'asphalt' ? 'sidewalk' : 'asphalt', { lod: 0, solid: false, name: 'bay line' });
        if (i === n) break;
        if (near) k.box(F.at(o + 1.35, G, 2.35), F.sz(1.7, 0.13, 0.24), 'concrete', { lod: 0, solid: false, name: 'wheel stop' });
        const taken = (r[21] * 7 + i * 3) % 5 < 2 || cars < must && n - i <= must - cars || (i === 0 && must > 0);
        if (!taken) continue;
        cars++;
        const c = F.at(o + 1.35, 0, -0.1);
        car(c[0], c[2], ax, true);
      }
    }
    // a blank hoarding, flood lights or a vacuum bay
    if (extra === 'billboard') {
      let at = find(6.6, 0.9, alongBack(6.6, 0.9, backFrom)), ax = 'x';
      if (!at) { at = find(0.9, 6.6, [...alongSide(0.9, 6.6, -side), ...alongSide(0.9, 6.6, side)]); ax = 'z'; }
      if (at) {
        const bh = [2.6, 3.0, 2.4][r[20] % 3], by = G + [4.4, 5.2, 3.8][r[21] % 3], F = frame(at[0], at[1], ax === 'x' ? 'x' : 'z');
        for (const s2 of [-1, 1]) k.box(F.at(0, G, s2 * 2.2), [0.24, by - G + bh * 0.5, 0.24], 'metal_dark', { lod: 1, solid: false, name: 'hoarding post' });
        const b = k.box([at[0], by, at[1]], ax === 'x' ? [6.2, bh, 0.3] : [0.3, bh, 6.2], 'trim', { solid: false, name: 'hoarding' });
        const face = ax === 'x' ? '+z' : at[0] > 0 ? '-x' : '+x';
        pn(b, face, { x: -1.0, y: 0.16, w: 3.9, h: bh - 0.32 }, 'accent', 0.04); pn(b, face, { x: 2.0, y: 0.16, w: 1.9, h: bh - 0.32 }, 'sign', 0.04);
        if (near) k.disc(b, face, { x: -1.2, y: bh / 2, r: bh * 0.26 }, 'awning', { proud: 0.07, lod: 0 });
      }
    } else if (extra === 'floodlights') {
      let first = null;
      for (const s2 of [-1, 1]) {
        const at = find(0.5, 0.5, (s2 < 0 ? alongBack(0.5, 0.5, 1).reverse() : alongBack(0.5, 0.5, 1)).filter((c) => first === null || Math.abs(c[0] - first) > 6));
        if (!at) continue;
        first = at[0];
        k.limb([at[0], G, at[1]], [at[0], G + 9.2, at[1]], 0.1, 'metal_dark', { lod: 2, seg: 5, name: 'flood mast' });   // the tallest thing on the lot: kept in the far model
        k.box([at[0], G + 9.2, at[1] + 0.3], [1.8, 0.3, 0.6], 'metal', { lod: 1, solid: false, name: 'flood lights' });
      }
    } else if (extra === 'vacuum') {
      const at = find(1.4, 3.4, [...alongSide(1.4, 3.4, -side), ...alongSide(1.4, 3.4, side)]);
      if (at && near) {
        k.box([at[0], G, at[1]], [1.0, 0.16, 3.2], 'concrete', { lod: 0, solid: false, name: 'vacuum kerb' });
        for (const s2 of [-1, 1]) { k.cyl([at[0], G + 0.16, at[1] + s2 * 0.9], 0.3, 1.25, 'accent', { lod: 0, seg: 10, name: 'vacuum' }); k.cyl([at[0], G + 1.41, at[1] + s2 * 0.9], 0.32, 0.22, 'metal', { lod: 0, seg: 10, rTop: 0.12 }); }
        k.box([at[0], G + 0.16, at[1]], [0.14, 2.5, 0.14], 'metal_dark', { lod: 0, solid: false, name: 'hose post' });
        k.box([at[0], G + 2.66, at[1]], [0.14, 0.14, 2.6], 'metal_dark', { lod: 0, solid: false, name: 'hose arm' });
      }
    }
    // things that stick up
    if (style === 'rural' && r[23] % 3 !== 0) {            // a water tank on legs
      const at = find(2.8, 2.8, [...alongBack(2.8, 2.8, backFrom), ...alongSide(2.8, 2.8, -side)]);
      if (at) {
        for (const s of [-1, 1]) for (const t of [-1, 1]) k.box([at[0] + s * 0.8, G, at[1] + t * 0.8], [0.16, 4.2, 0.16], 'wood', { lod: 1, solid: false, name: 'tank leg', skip: ['-y', '+y'] });
        k.cyl([at[0], G + 4.2, at[1]], 1.25, 1.8, 'wood', { lod: 1, seg: near ? 12 : 8, name: 'water tank' });
        k.cyl([at[0], G + 6.0, at[1]], 1.35, 0.7, 'metal_dark', { lod: 1, seg: near ? 12 : 8, rTop: 0.05, name: 'tank roof' });
      }
    }
    if (style === 'truckstop' || (style === 'brick' && r[23] % 2)) {   // fuel tanks
      const atB = find(5.4, 2.8, alongBack(5.4, 2.8, backFrom)), at = atB || find(2.8, 5.4, alongSide(2.8, 5.4, -side));
      if (at) for (const s of [-1, 1]) {
        const tx = at[0] + (atB ? s * 1.35 : 0), tz = at[1] + (atB ? 0 : s * 1.35);
        k.cyl([tx, G, tz], 1.2, 4.4, 'trim', { lod: 1, seg: near ? 14 : 8, name: 'fuel tank' });
        if (near) k.cyl([tx, G + 3.2, tz], 1.24, 0.4, 'accent', { lod: 0, seg: 14, name: 'tank band' });
      }
    }
    // a skip, and the yard heap by seed
    const dAt = find(2.2, 1.4, [...alongBack(2.2, 1.4, side), ...alongSide(1.4, 2.2, side)]);
    if (dAt) { k.box([dAt[0], G, dAt[1]], [2.0, 1.15, 1.2], r[23] % 2 ? 'accent' : 'metal_dark', { lod: 1, solid: false, name: 'skip', skip: ['-y'] }); if (near) k.box([dAt[0], G + 1.15, dAt[1]], [2.06, 0.08, 1.26], 'metal_dark', { lod: 0, solid: false, name: 'skip lid' }); }
    const heap = (kind) => {
      const at = find(2.6, 1.5, [...alongBack(2.6, 1.5, backFrom), ...alongSide(2.6, 1.5, -side), ...alongSide(2.6, 1.5, side)]);
      if (!at || !near) return;
      const [hx, hz] = at;
      if (kind === 'tyres') { [1.0, 0.75, 1.25, 0.5].forEach((h, i) => k.cyl([hx - 0.9 + (i % 3) * 0.8, G, hz + (i === 3 ? 0.4 : -0.2)], 0.36, h, 'metal_dark', { lod: 0, seg: 10, name: 'tyre stack' })); }
      if (kind === 'drums') { [['accent', -0.9, -0.2], ['metal', -0.2, -0.3], ['awning', 0.5, -0.2], ['metal_dark', 0.1, 0.4], ['accent', 0.95, 0.35]].forEach(([s, ox, oz]) => k.cyl([hx + ox, G, hz + oz], 0.3, 0.9, s, { lod: 0, seg: 10, name: 'oil drum' })); }
      if (kind === 'crates') { k.box([hx - 0.6, G, hz], [1.2, 0.14, 1.0], 'wood', { lod: 0, solid: false, name: 'pallet', skip: ['-y'] }); k.box([hx - 0.6, G + 0.14, hz], [1.0, 0.8, 0.8], 'wood', { lod: 0, solid: false, name: 'crate', skip: ['-y'] }); k.box([hx + 0.7, G, hz - 0.1], [0.9, 0.7, 0.9], 'wood', { lod: 0, solid: false, name: 'crate', skip: ['-y'] }); k.box([hx + 0.6, G + 0.7, hz - 0.1], [0.6, 0.5, 0.6], 'wall_b', { lod: 0, solid: false, name: 'box' }); }
      if (kind === 'propane') { k.box([hx - 0.5, G, hz], [1.5, 1.7, 0.8], 'metal_dark', { lod: 0, solid: false, name: 'propane cage', skip: ['-y'] }); for (let i = 0; i < 3; i++) k.cyl([hx + 0.65 + (i % 2) * 0.4, G, hz - 0.3 + i * 0.3], 0.17, 0.6, 'trim', { lod: 0, seg: 8, name: 'gas bottle' }); for (let i = 0; i < 3; i++) k.cyl([hx - 0.95 + i * 0.45, G + 1.7, hz], 0.17, 0.5, 'trim', { lod: 0, seg: 8, name: 'gas bottle' }); }
    };
    if (yard === 'mixed') { heap('tyres'); heap('drums'); } else heap(yard);
    if (wantShop && yard !== 'tyres' && yard !== 'mixed') heap('tyres');
    // the air / water post at the edge of the forecourt
    const aAt = find(0.9, 0.9, [...alongSide(0.9, 0.9, -side).reverse(), ...alongSide(0.9, 0.9, side).reverse()]);
    if (aAt && near) {
      const b = k.box([aAt[0], G, aAt[1]], [0.34, 1.45, 0.34], 'accent', { lod: 0, solid: false, name: 'air post', skip: ['-y'] });
      k.disc(b, aAt[0] > 0 ? '-x' : '+x', { x: 0, y: 1.1, r: 0.13 }, 'trim', { proud: 0.03, lod: 0 });
      k.box([aAt[0], G, aAt[1] - 0.45], [0.3, 0.5, 0.3], 'metal', { lod: 0, solid: false, name: 'water can', skip: ['-y'] });
    }
  }
}
