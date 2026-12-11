// Parish church — the neighbourhood church that stands in a row of ordinary buildings and breaks the roofline.
// A FAMILY of six whole styles (the seed picks one, the city weights them):
//   gothic      stone nave, steep coped roof, stepped buttresses, lancets, rose window, tall tower with a spire
//   timber      boarded chapel, sash windows with shutters, a small steeple astride the ridge or a porch tower
//   romanesque  round arches, squat tower with a pyramid roof (front, twin or at the back), narthex, round apse, aisles
//   modern      plain concrete: shell roof / A-frame / folded-plate roof, detached slab belfry, needle or open frame
//   mission     rendered front that rises above the roof with bell openings, or twin domed towers; arcade along the yard
//   hall        low brick chapel: bell-cote on the gable, slim round turret, side porch
// Inside the style the seed moves the tower (place, height, top), the nave height and roof pitch, the windows, the
// buttresses, the apse, the porch, the steps, the yard (markers, hedge, railings, paving) and the life in it.
// Plan: the lot is w × d. The body stands 1.3 m off one side; the other side is the yard. A front tower stands in the
// yard beside the nave (or over the door / as a pair); the street strip in front holds the steps, the path and the gate.

export const meta = {
  id: 'parish_church',
  kit: 1,
  group: 'large',
  title: 'Parish church with tower and yard',
  status: 'approved',
  author: 'agent-church',
  serves: ['church', 'parish_church'],
  zones: ['residential', 'residential_dense', 'downtown'],
  params: {
    w: { min: 12, max: 20, step: 2 },          // lot frontage (X): body + side yard
    d: { min: 22, max: 34, step: 2 },          // lot depth (Z): street strip + nave + apse + back strip
    corner: { bool: true },                    // true = the +X side also faces a street (it gets the boundary wall too)
  },
  defaults: { w: 16, d: 28, corner: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: ['name'],                             // the notice board at the gate carries the name on about one church in six
  samples: [                                   // the style depends on the city too: the names say what Bellhaven gets
    { name: 'stone church with a spire, 16 × 28 m', w: 16, d: 28, seed: 165 },
    { name: 'church on a corner, 20 × 34 m', w: 20, d: 34, corner: true, seed: 212 },
    { name: 'concrete chapel on a narrow lot, 12 × 22 m', w: 12, d: 22, seed: 3 },
    { name: 'brick chapel with a turret, 14 × 26 m', w: 14, d: 26, seed: 27 },
    { name: 'basilica with aisles, 18 × 30 m', w: 18, d: 30, seed: 17 },
    { name: 'A-frame church, 16 × 30 m', w: 16, d: 30, seed: 22 },
  ],
};

const STYLES = ['gothic', 'timber', 'romanesque', 'modern', 'mission', 'hall'];
const CITY_MIX = {                                       // how often each style appears in each city
  ALD: { gothic: 3, timber: 3, hall: 2, romanesque: 1 },
  IRV: { romanesque: 3, hall: 3, gothic: 2, modern: 1 },
  SLT: { mission: 4, romanesque: 2, timber: 1, modern: 1 },
  BEL: { gothic: 3, modern: 3, romanesque: 2, hall: 1 },
  KES: { modern: 4, hall: 2, timber: 2, mission: 1 },
  THW: { timber: 4, hall: 2, gothic: 1, romanesque: 1 },
};
const S = {
  gothic: {
    wall: 'wall_a', dress: 'wall_b', base: 'wall_c', frame: 'trim', coped: true, arched: true, pinnacles: true, belfry: 'pair',
    nw: 8, len: 2.3, bay: 3.4, tw: 4.2, dw: 1.8, dh: 2.6, spire: 1.9, th0: 15, thK: 4, aisles: 0.4, sill: 1.5,
    tower: ['yard', 'yard', 'centre', 'centre', 'twin'], top: ['spire', 'spire', 'spire', 'belfry', 'crown'], roof: ['gable'],
    win: ['lancet', 'lancet', 'pair'], front: ['rose', 'great', 'triple'], butt: ['stepped', 'stepped', 'pier'], apse: ['poly', 'poly', 'flat', 'box'],
    porch: ['none', 'none', 'side'], wallH: [6.5, 7.5, 8.5], pitch: [0.62, 0.72], yard: ['markers', 'markers', 'railings', 'hedge'],
    cap: ['roof_pitch', 'roof_pitch', 'metal_dark', 'accent'],
  },
  timber: {
    wall: 'wall_a', dress: 'trim', base: 'wall_c', frame: 'trim', coped: false, arched: false, belfry: 'single', boards: true,
    nw: 7.5, len: 2.0, bay: 3.0, tw: 3.2, dw: 1.5, dh: 2.3, spire: 1.7, th0: 9.5, thK: 2.5, sill: 1.2,
    tower: ['ridge', 'ridge', 'ridge', 'centre', 'centre', 'none'], top: ['spire', 'spire', 'pyramid', 'cupola'], roof: ['gable'],
    win: ['sash', 'sash', 'arch'], front: ['plain', 'disc', 'pair'], butt: ['none'], apse: ['box', 'none', 'box'],
    porch: ['gable', 'gable', 'hood', 'side'], wallH: [4.6, 5.2, 5.8], pitch: [0.5, 0.62], yard: ['markers', 'lawn', 'hedge', 'lawn'],
    cap: ['roof_pitch', 'roof_pitch', 'accent', 'metal_dark'],
  },
  romanesque: {
    wall: 'wall_a', dress: 'wall_b', base: 'wall_c', frame: 'trim', coped: true, arched: true, belfry: 'pair', band: true,
    nw: 8, len: 2.2, bay: 3.6, tw: 4.6, dw: 1.8, dh: 2.5, spire: 1.2, th0: 11.5, thK: 3, aisles: 0.6, sill: 1.6,
    tower: ['yard', 'yard', 'rear', 'rear', 'twin', 'none'], top: ['pyramid', 'pyramid', 'belfry', 'saddle'], roof: ['gable'],
    win: ['arch', 'arch', 'disc'], front: ['wheel', 'arcade', 'triple'], butt: ['pier', 'pier', 'none'], apse: ['round', 'round', 'poly'],
    porch: ['narthex', 'narthex', 'none', 'side'], wallH: [6.5, 7.5, 8.5], pitch: [0.36, 0.44], yard: ['markers', 'paved', 'railings', 'lawn'],
    cap: ['roof_pitch'],
  },
  modern: {
    wall: 'concrete', dress: 'wall_b', base: 'wall_c', frame: 'metal_dark', coped: false, arched: false, belfry: 'single',
    nw: 9, len: 2.0, bay: 3.2, tw: 2.4, dw: 2.0, dh: 2.4, th0: 13, thK: 4, sill: 0.9,
    tower: ['slabs', 'slabs', 'needle', 'frame', 'none'], top: ['open'], roof: ['mono', 'mono', 'aframe', 'folded', 'folded'],
    win: ['slit', 'ribbon', 'grid'], front: ['glass', 'glass', 'slot', 'blank'], butt: ['fins', 'none', 'none'], apse: ['box', 'none'],
    porch: ['canopy', 'canopy', 'none'], wallH: [5.5, 6.5, 7.5], pitch: [0.32, 0.42], yard: ['paved', 'paved', 'lawn', 'hedge'],
    cap: ['metal_dark', 'accent'],
  },
  mission: {
    wall: 'wall_a', dress: 'wall_b', base: 'wall_c', frame: 'trim', coped: true, arched: true, belfry: 'single',
    nw: 8.5, len: 2.3, bay: 3.6, tw: 3.3, dw: 1.8, dh: 2.6, spire: 1.3, th0: 10, thK: 2.5, sill: 1.5,
    tower: ['espadana', 'espadana', 'twin', 'twin', 'yard'], top: ['dome', 'dome', 'pyramid', 'belfry'], roof: ['gable'],
    win: ['high', 'high', 'disc'], front: ['disc', 'niche', 'disc'], butt: ['pier', 'none'], apse: ['box', 'round', 'none'],
    porch: ['loggia', 'loggia', 'none'], wallH: [5.5, 6.5, 7.5], pitch: [0.28, 0.34], yard: ['paved', 'markers', 'lawn', 'railings'],
    cap: ['accent', 'accent', 'roof_pitch'],
  },
  hall: {
    wall: 'wall_b', dress: 'wall_a', base: 'wall_c', frame: 'trim', coped: true, arched: true, belfry: 'single',
    nw: 7.5, len: 2.1, bay: 3.2, tw: 3.4, dw: 1.4, dh: 2.4, spire: 1.6, th0: 11, thK: 3, sill: 1.4,
    tower: ['cote', 'cote', 'turret', 'turret', 'yard', 'none'], top: ['pyramid', 'saddle', 'spire'], roof: ['gable'],
    win: ['lancet', 'pair', 'arch'], front: ['triple', 'rose', 'great'], butt: ['stepped', 'none', 'pier'], apse: ['box', 'flat', 'poly'],
    porch: ['side', 'hood', 'none'], wallH: [5.0, 5.8, 6.6], pitch: [0.55, 0.66], yard: ['markers', 'hedge', 'railings', 'lawn'],
    cap: ['roof_pitch', 'roof_pitch', 'metal_dark', 'accent'],
  },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TM = 1.3;       // clear strip between the body and the lot line on the tight side
const STRIP = 3.4;    // street strip in front of the frontmost wall: landing, steps, path, gate
const BACK = 1.5;     // strip behind the apse: bins
const LD = 1.5;       // depth of the landing in front of the door
const BEL = 2.4;      // height of a belfry opening

export function build(k, p) {
  const { w, d, corner, city } = p;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. every seeded choice first, in a fixed order: the same church at every LOD ----
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const T = S[style];
  const tower = k.pick(T.tower, 'tower');
  const topK = k.pick(T.top, 'tower top');
  const tall = k.pick([0, 0.5, 1], 'tower height');
  const roofK = k.pick(T.roof, 'roof');
  const winK = k.pick(T.win, 'windows');
  const frontK = k.pick(T.front, 'front');
  const buttK = k.pick(T.butt, 'buttresses');
  const apseK = k.pick(T.apse, 'apse');
  const porchPick = k.pick(T.porch, 'porch');
  const Hpick = k.pick(T.wallH, 'nave height');
  const pitch = k.pick(T.pitch, 'roof pitch');
  const raise = k.pick([0.45, 0.6, 0.9], 'steps');
  const yardK = k.pick(T.yard, 'yard');
  const setback = k.pick(['street', 'street', 'forecourt'], 'setback');
  const capSlot = k.pick(T.cap, 'spire colour');
  const aisleWish = k.chance(T.aisles || 0, 'aisles');
  const ys = k.chance(0.5, 'yard on +X') ? 1 : -1;        // the side of the yard (and of a side tower)
  const named = k.chance(0.17, 'name board');
  const lifeBench = k.chance(0.7), lifeRack = k.chance(0.55), lifePost = k.chance(0.55), clock = k.chance(0.45);
  const trees = k.int(0, 2), nMark = k.int(3, 6), jit = k.int(0, 999);

  const box = (x, y, z, sx, sy, sz, slot, o) => k.box([x, y, z], [sx, sy, sz], slot, o);
  const D1 = { lod: 1, solid: false }, D0 = { lod: 0, solid: false };
  const wall = T.wall, dress = T.dress, base = T.base, frameS = T.frame;

  // ---- 1. the plan ----
  const aisled = aisleWish && w >= 16, aw = aisled ? 2.6 : 0;
  const nw = clamp(T.nw + (w - 12) * 0.32, 6.5, Math.min(w - TM - 2.4 - 2 * aw, (d - 10) * 0.62));   // nave width
  const bodyW = nw + 2 * aw, yw = w - bodyW - TM, cx = -ys * (w / 2 - TM - bodyW / 2);
  const edgeY = cx + ys * bodyW / 2, yx = edgeY + ys * yw / 2;       // the body's wall on the yard side · the middle of the yard
  const sideT = tower === 'yard' || tower === 'twin';
  const tw = tower === 'twin' ? Math.min(T.tw, 3.4, (nw - 3) / 2 + 1.1 + aw) : T.tw;
  const proj = tower === 'centre' ? tw - 0.8 : sideT ? 1.0 : 0;      // how far a front tower stands in front of the nave wall
  const porchK = porchPick === 'narthex' && (sideT || tower === 'centre' || tower === 'turret') ? 'none'
    : porchPick === 'gable' && tower === 'centre' ? 'hood' : porchPick;
  const lead = Math.max(proj, porchK === 'narthex' ? 2.6 : 0);
  const aframe = roofK === 'aframe', H = aframe ? 2.8 : Hpick;
  const apR = nw * 0.36, apD = apseK === 'round' || apseK === 'poly' ? apR - 0.2 : apseK === 'box' ? 2.6 : 0;
  const Lfree = d - STRIP - lead - apD - BACK, L = Math.min(nw * T.len, Lfree), spare = Lfree - L;
  const fs = STRIP + spare * (setback === 'forecourt' ? 0.75 : 0.2);
  const zLead = d / 2 - fs, zN = zLead - lead, zB = zN - L, zc = (zN + zB) / 2;   // frontmost wall · nave front · nave back
  const rh = aframe ? nw * 0.95 : nw * pitch, ev = aframe ? 0.7 : T.coped ? 0.3 : 0.55, rhR = rh * (1 + (2 * ev) / nw);
  const paved = yardK === 'paved', hb = raise + 0.2;

  // ---- 2. ground, nave, roof ----
  box(0, 0, 0, w, 0.05, d, paved ? 'sidewalk' : 'grass', { name: 'ground', solid: false, skip: ['+x', '-x', '+z', '-z'] });
  const nave = box(cx, 0, zc, nw, H, L, wall, { name: 'nave', skip: ['+y'] });
  let apex = H;
  if (roofK === 'gable' || aframe) {
    apex = H + rhR;
    if (T.coped) {                                         // the gable walls stand above the roof
      k.gable([cx, H, zc], [nw + 2 * ev, rhR, L - 1.16], 'roof_pitch', { ridge: 'z', name: 'nave roof' });
      if (tower !== 'espadana') k.gable([cx, H - 0.3, zN - 0.28], [nw + 0.5, rhR + 0.7, 0.6], wall, { ridge: 'z', lod: 1, name: 'front gable' });
      k.gable([cx, H - 0.3, zB + 0.28], [nw + 0.5, rhR + 0.7, 0.6], wall, { ridge: 'z', lod: 1, name: 'back gable' });
    } else {                                               // the roof sails past the side walls; its verge shows around the gable walls
      k.gable([cx, H, zc], [nw + 2 * ev, rhR, L], 'roof_pitch', { ridge: 'z', name: 'nave roof' });
      for (const z of [zN - 0.18, zB + 0.18]) k.gable([cx, H - 0.25, z], [nw, rh * 0.985 + 0.25, 0.4], wall, { ridge: 'z', lod: 1, name: 'gable wall' });
    }
    if (dmg >= 3 && !aframe && L >= 8 && k.lod <= 1) {
      // Burnt-out roof hole with exposed timber rafters on nave roof slope
      const sSide = ys, rx0 = cx + sSide * (nw * 0.18), rx1 = cx + sSide * (nw * 0.44), rz = zc + L * 0.18;
      const yAtX = (x) => H + rhR * (1 - Math.abs(x - cx) / (nw / 2 + ev));
      const y0 = yAtX(rx0) + 0.04, y1 = yAtX(rx1) + 0.04;
      k.profile([0, 0, rz], [[rx0, y0], [rx1, y1], [rx1, y1 + 0.15], [rx0, y0 + 0.15]], 2.2, 'soot', { lod: 1, name: 'roof scorch' });
      if (k.lod === 0) for (let i = -1; i <= 1; i++) k.limb([rx0, y0 + 0.04, rz + i * 0.65], [rx1, y1 + 0.04, rz + i * 0.65], 0.045, 'wood', { seg: 4, caps: false, lod: 0 });
    }
  } else if (roofK === 'mono') {                           // one concrete shell rising toward the yard
    apex = H + rh;
    k.wedge([cx, H, zc], [nw, rh, L], wall, { high: ys > 0 ? '+x' : '-x', name: 'shell roof' });
    box(cx + ys * (nw / 2 - 0.1), apex - 0.1, zc, 0.6, 0.3, L + 0.5, 'roof_flat', { ...D1, name: 'roof edge' });
  } else {                                                 // a folded-plate roof: one small gable across each bay
    const nb = Math.max(3, Math.round(L / 3.2)), fl = L / nb, fh = 1.7;
    apex = H + 0.35 + fh;
    box(cx, H, zc, nw + 0.7, 0.35, L, 'trim', { name: 'roof fascia', solid: false });
    for (let i = 0; i < nb; i++) k.gable([cx, H + 0.35, zB + (i + 0.5) * fl], [nw + 0.7, fh, fl], 'roof_flat', { ridge: 'x', lod: 1, name: 'folded roof' });
  }

  // aisles: a lean-to on each side, the nave rising above them
  const Ha = Math.max(4.0, H * 0.5), az0 = zB + (tower === 'rear' ? tw - 0.6 : 0.7), az1 = zN - (sideT ? tw - proj : 0.7);
  const aisles = {};
  if (aisled) for (const s of [-1, 1]) {
    const ax = cx + s * (nw / 2 + aw / 2), al = az1 - az0, azc = (az0 + az1) / 2;
    aisles[s] = box(ax, 0, azc, aw, Ha, al, wall, { name: 'aisle', skip: ['+y', s > 0 ? '-x' : '+x'] });
    k.wedge([ax + s * 0.125, Ha, azc], [aw + 0.35, 1.1, al + 0.3], 'roof_pitch', { high: s > 0 ? '-x' : '+x', name: 'aisle roof' });
  }
  if (aisled) box(cx, 0, (az0 + az1) / 2, bodyW + 0.24, hb, az1 - az0 + 0.24, base, { ...D1, name: 'base course' });
  else box(cx, 0, zc, nw + 0.24, hb, L + 0.24, base, { ...D1, name: 'base course' });
  // a low hall wing across the back of a wide yard: the plan becomes an L
  const wing = yw >= 5.0 && tower !== 'rear' && !aframe, wingW = Math.min(yw - 1.2, 5.5), wingD = 5.6, wz0 = zB + 1.0, wz1 = wz0 + wingD;
  if (wing) {
    const wx = edgeY + ys * (wingW / 2 - 0.15), wz = wz0 + wingD / 2, wh = raise + 3.1, out = ys > 0 ? '+x' : '-x', rw = wingD * 0.42;
    const wb = box(wx, 0, wz, wingW + 0.3, wh, wingD, wall, { name: 'hall wing', skip: [ys > 0 ? '-x' : '+x', '+y'] });
    if (style === 'modern') box(wx, wh, wz, wingW + 0.7, 0.24, wingD + 0.5, 'roof_flat', { name: 'wing roof', solid: false });
    else {
      k.gable([wx, wh, wz], [wingW + 0.4, rw, wingD + 0.6], 'roof_pitch', { ridge: 'x', name: 'wing roof' });
      k.shape(wb, out, [[-wingD / 2, wh], [wingD / 2, wh], [0, wh + rw * 0.9]], wall, { proud: 0.07 });
      box(wx + ys * (wingW / 2 - 0.9), wh + 0.3, wz - 1.2, 0.55, rw + 0.7, 0.55, 'chimney', { ...D1, name: 'chimney' });
    }
    const wc = Math.max(1, Math.round((wingW - 0.6) / 2.4));
    for (let c = 0; c < wc; c++) {
      const x = -(wingW + 0.3) / 2 + 0.5 + (c + 0.5) * ((wingW - 0.6) / wc) + (ys > 0 ? 0.3 : 0);
      if (T.arched) lancet(wb, '+z', x, raise + 0.8, 0.9, 1.9); else rect(wb, '+z', x, raise + 0.8, 1.1, 1.6);
    }
    if (T.arched) lancet(wb, out, 0, raise + 0.8, 1.0, 1.9); else rect(wb, out, 0, raise + 0.8, 1.3, 1.6);
    k.door(wb, '-z', { x: 0, w: 1.0, h: 2.2, anchor: 'back_door' });
    box(wx, 0, wz, wingW + 0.54, hb - 0.08, wingD + 0.24, base, { ...D1, name: 'wing base', skip: [ys > 0 ? '-x' : '+x'] });
  }
  if (T.boards && k.lod === 0) for (let y = hb + 0.5; y < H - 0.2; y += 0.62) {            // weatherboard lines
    for (const f of ['+z', '+x', '-x']) k.panel(nave, f, { x: 0, y, w: (f === '+z' ? nw : L) - 0.04, h: 0.05 }, 'wall_b', { proud: 0.02, lod: 0 });
  }
  if (T.boards) for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(cx + sx * nw / 2, 0, zc + sz * L / 2, 0.3, H, 0.3, 'trim', { ...D1, name: 'corner board' });
  if (T.band && k.lod === 0 && !aisled) for (const f of ['+x', '-x']) k.panel(nave, f, { x: 0, y: H - 0.62, w: L - 0.24, h: 0.3 }, dress, { proud: 0.07, lod: 0 });

  // ---- openings ----
  function lancet(bx, f, x, y, ww, hh, mat = 'glass') {    // a round-headed opening with its frame
    if (k.lod === 0) k.arch(bx, f, { x, y: y - 0.12, w: ww + 0.24, h: hh + 0.24 }, frameS, { proud: 0.03, lod: 0 });
    k.arch(bx, f, { x, y, w: ww, h: hh }, mat, { proud: 0.06 });
  }
  function rect(bx, f, x, y, ww, hh, mat = 'glass', framed = true) {
    if (framed && k.lod === 0) k.panel(bx, f, { x, y: y - 0.1, w: ww + 0.2, h: hh + 0.2 }, frameS, { proud: 0.03, lod: 0 });
    k.panel(bx, f, { x, y, w: ww, h: hh }, mat, { proud: 0.06, flat: k.lod >= 1 });
  }
  function rose(bx, f, x, yc, r) {                         // a round window: ring, glass, inner ring, hub
    k.disc(bx, f, { x, y: yc, r: r + 0.2 }, frameS, { proud: 0.1 });
    k.disc(bx, f, { x, y: yc, r }, 'glass', { proud: 0.13 });
    if (k.lod === 0 && r > 0.8) {
      k.disc(bx, f, { x, y: yc, r: r * 0.6 }, frameS, { proud: 0.15, lod: 0 });
      k.disc(bx, f, { x, y: yc, r: r * 0.48 }, 'glass', { proud: 0.17, lod: 0 });
      k.disc(bx, f, { x, y: yc, r: r * 0.16 }, frameS, { proud: 0.19, lod: 0 });
    }
  }
  function sideWindow(host, f, x, hh, bl) {
    const y0 = raise + T.sill, avail = hh - 0.7 - y0;
    if (aframe || avail < 0.9) return;
    if (winK === 'lancet') lancet(host, f, x, y0, 0.95, Math.min(avail, 4.4));
    else if (winK === 'pair') {
      const h = Math.min(avail - 0.4, 3.6);
      for (const o of [-0.55, 0.55]) lancet(host, f, x + o, y0, 0.7, h);
      if (k.lod === 0 && avail > 2.6) k.disc(host, f, { x, y: y0 + h + 0.25, r: 0.28 }, 'glass', { proud: 0.06, lod: 0 });
    } else if (winK === 'arch') lancet(host, f, x, y0, 1.3, Math.min(avail, 3.0));
    else if (winK === 'disc') rose(host, f, x, hh - 1.7, 0.7);
    else if (winK === 'high') lancet(host, f, x, hh - 2.4, 0.9, 1.6);
    else if (winK === 'sash') {
      const h = Math.min(avail, 2.7);
      rect(host, f, x, y0, 1.1, h);
      if (k.lod === 0) { k.panel(host, f, { x, y: y0 + h * 0.5, w: 1.06, h: 0.07 }, frameS, { proud: 0.09, lod: 0 }); k.panel(host, f, { x, y: y0 + 0.02, w: 0.07, h: h - 0.04 }, frameS, { proud: 0.11, lod: 0 }); }
      if (bl > 2.6) for (const o of [-1, 1]) k.panel(host, f, { x: x + o * 0.85, y: y0, w: 0.4, h }, 'accent', { proud: 0.05, flat: k.lod >= 1 });
    } else if (winK === 'slit') for (const o of [-0.5, 0.5]) rect(host, f, x + o, y0, 0.42, avail, 'glass', false);
    else if (winK === 'grid') {
      for (let j = 0; j < 3; j++) {
        const q = (((jit + Math.round(x * 3) * 7 + j * 5) % 4) + 4) % 4, sp = Math.min(1.3, (bl - 0.7) / 3), sz = Math.min(0.45 + 0.2 * q, sp - 0.2);
        if (sz >= 0.3) rect(host, f, x + (j - 1) * sp, y0 + ((q * 37 + j * 53) % 100) / 100 * Math.max(0.1, avail - sz), sz, sz, 'glass', false);
      }
    }
  }
  function buttress(s, z, hh, px, host, f, xl) {           // px = the wall plane (world x)
    const inner = s > 0 ? '-x' : '+x';
    if (buttK === 'stepped') {
      const h1 = hh * 0.48, h2 = hh * 0.3;
      box(px + s * 0.4, 0, z, 0.8, h1, 0.6, dress, { ...D1, name: 'buttress', skip: [inner] });
      if (k.lod === 0) {
        k.wedge([px + s * 0.375, h1, z], [0.85, 0.6, 0.6], dress, { high: inner, lod: 0 });
        box(px + s * 0.225, h1, z, 0.45, h2, 0.46, dress, { ...D0, skip: [inner, '-y', '+y'] });
        k.wedge([px + s * 0.2, h1 + h2, z], [0.5, 0.5, 0.46], dress, { high: inner, lod: 0 });
      }
    } else if (buttK === 'pier') k.panel(host, f, { x: xl, y: 0, w: 0.7, h: hh - 0.25 }, dress, { proud: 0.2, flat: k.lod >= 1 });
    else if (buttK === 'fins') box(px + s * 0.45, 0, z, 0.9, hh + 0.4, 0.22, 'trim', { ...D1, name: 'fin', skip: [inner] });
  }

  // ---- 3. the towers ----
  function finial(x, y, z) {
    if (dmg >= 2 && d01(`fin:${x.toFixed(1)}`) < 0.65) {
      k.limb([x, y - 0.4, z], [x + 0.28, y + 1.25, z + 0.15], 0.07, 'metal_dark', { lod: 1, seg: 6, name: 'finial' });
    } else {
      k.cyl([x, y - 0.4, z], 0.07, 1.7, 'metal_dark', { lod: 1, seg: 6, name: 'finial' });
      if (k.lod === 0) { k.cyl([x, y + 0.75, z], 0.2, 0.28, 'metal', { lod: 0, seg: 8 }); box(x + 0.12, y + 1.12, z, 0.7, 0.07, 0.05, 'metal_dark', D0); }
    }
  }
  function towerTop(tx, tz, tw2, y, t) {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    if (topK === 'spire') {
      const sh = tw2 * T.spire + tall * 2;
      box(tx, y - 0.3, tz, tw2 + 0.36, 0.25, tw2 + 0.36, frameS, { ...D1, name: 'tower eave' });
      k.frustum([tx, y, tz], [tw2 - 0.1, sh, tw2 - 0.1], [0, 0], capSlot, { name: 'spire' });
      if (T.pinnacles) for (const [sx, sz] of corners) k.frustum([tx + sx * (tw2 / 2 - 0.3), y, tz + sz * (tw2 / 2 - 0.3)], [0.7, 2.0, 0.7], [0, 0], dress, { lod: 1, name: 'pinnacle' });
      finial(tx, y + sh, tz);
    } else if (topK === 'belfry' || topK === 'crown') {     // a flat top behind a parapet
      box(tx, y - 0.35, tz, tw2 + 0.3, 0.3, tw2 + 0.3, frameS, { ...D1, name: 'tower cornice' });
      for (const [sx, sz] of corners) {
        if (topK === 'crown') k.frustum([tx + sx * (tw2 / 2 - 0.35), y, tz + sz * (tw2 / 2 - 0.35)], [0.9, 3.0 + tall, 0.9], [0.12, 0.12], dress, { lod: 1, name: 'pinnacle' });
        else box(tx + sx * (tw2 / 2 - 0.3), y, tz + sz * (tw2 / 2 - 0.3), 0.8, 0.9, 0.8, wall, { ...D1, name: 'merlon', skip: ['-y'] });
      }
      if (k.lod === 0) for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) box(tx + sx * (tw2 / 2 - 0.16), y, tz + sz * (tw2 / 2 - 0.16), sx ? 0.4 : 0.8, 0.6, sx ? 0.8 : 0.4, wall, { ...D0, skip: ['-y'] });
      k.frustum([tx, y, tz], [tw2 - 1.3, topK === 'crown' ? 3.4 : 1.1, tw2 - 1.3], [0, 0], capSlot, { lod: 1, name: 'tower cap' });
      if (topK === 'belfry' && k.lod === 0) k.cyl([tx, y + 0.8, tz], 0.05, 2.6, 'metal_dark', { lod: 0, seg: 6, name: 'flagstaff' });
    } else if (topK === 'pyramid') {
      const ph = tw2 * 0.55 + tall * 1.2;
      k.frustum([tx, y, tz], [tw2 + 0.5, ph, tw2 + 0.5], [0, 0], capSlot, { name: 'tower roof' });
      finial(tx, y + ph, tz);
    } else if (topK === 'saddle') {
      const sh = tw2 * 0.62 + tall * 0.8;
      k.gable([tx, y, tz], [tw2 + 0.5, sh, tw2 + 0.1], 'roof_pitch', { ridge: 'z', name: 'tower roof' });
      for (const f of ['+z', '-z']) k.shape(t, f, [[-tw2 / 2, y], [tw2 / 2, y], [0, y + sh * 0.9]], wall, { proud: 0.07 });
    } else if (topK === 'dome') {
      box(tx, y - 0.35, tz, tw2 + 0.3, 0.3, tw2 + 0.3, frameS, { ...D1, name: 'tower cornice' });
      box(tx, y, tz, tw2 * 0.74, 0.9, tw2 * 0.74, wall, { name: 'drum', solid: false, skip: ['-y'] });
      k.cyl([tx, y + 0.9, tz], tw2 * 0.45, tw2 * 0.28, capSlot, { lod: 1, seg: 8, rTop: tw2 * 0.28, name: 'dome' });
      k.cyl([tx, y + 0.9 + tw2 * 0.28, tz], tw2 * 0.28, tw2 * 0.22, capSlot, { lod: 1, seg: 8, rTop: 0.04, name: 'dome' });
      finial(tx, y + 0.9 + tw2 * 0.5, tz);
    } else if (topK === 'cupola') {                        // an open lantern under a small spire
      const cw = tw2 * 0.64, cu = box(tx, y, tz, cw, 1.9, cw, 'trim', { name: 'lantern', solid: false, skip: ['-y', '+y'] });
      for (const f of ['+z', '-z', '+x', '-x']) k.arch(cu, f, { x: 0, y: 0.35, w: cw * 0.5, h: 1.3 }, 'glass_dark', { proud: 0.05 });
      box(tx, y - 0.3, tz, tw2 + 0.3, 0.25, tw2 + 0.3, 'trim', { ...D1, name: 'tower eave' });
      const sh = 2.2 + tall * 1.6;
      k.frustum([tx, y + 1.9, tz], [cw + 0.5, sh, cw + 0.5], [0, 0], capSlot, { name: 'spirelet' });
      finial(tx, y + 1.9 + sh, tz);
    }
  }
  function sqTower(tx, tz, th) {
    const flat = topK === 'belfry' || topK === 'crown' || topK === 'dome' || topK === 'cupola';
    const t = box(tx, 0, tz, tw, th, tw, wall, { name: 'tower', skip: flat ? [] : ['+y'] });
    box(tx, 0, tz, tw + 0.24, raise + 0.32, tw + 0.24, base, { ...D1, name: 'tower base' });
    if (k.lod === 0) for (const y of [th * 0.44, th - BEL - 1.3]) box(tx, y, tz, tw + 0.16, 0.2, tw + 0.16, dress, { ...D0, name: 'string course' });
    for (const f of ['+z', '-z', '+x', '-x']) {
      const ow = T.belfry === 'pair' ? 0.75 : Math.min(1.25, tw * 0.34), offs = T.belfry === 'pair' ? [-0.58, 0.58] : [0];
      for (const o of offs) {
        if (T.arched) lancet(t, f, o, th - BEL - 0.75, ow, BEL, 'glass_dark'); else rect(t, f, o, th - BEL - 0.75, ow, BEL - 0.4, 'glass_dark');
        if (k.lod === 0) for (let i = 0; i < 3; i++) k.panel(t, f, { x: o, y: th - BEL - 0.55 + i * 0.5, w: ow - 0.06, h: 0.09 }, frameS, { proud: 0.1, lod: 0 });
      }
    }
    if (clock && th * 0.44 + 2.2 < th - BEL - 1.4) for (const f of ['+z', ys > 0 ? '+x' : '-x']) {   // a clock face without numbers
      const yc = th - BEL - 2.4;
      k.disc(t, f, { x: 0, y: yc, r: 0.8 }, frameS, { proud: 0.07 });
      k.disc(t, f, { x: 0, y: yc, r: 0.66 }, 'sign', { proud: 0.1 });
      if (k.lod === 0) { k.panel(t, f, { x: 0, y: yc, w: 0.07, h: 0.5 }, 'metal_dark', { proud: 0.13, lod: 0 }); k.panel(t, f, { x: 0.17, y: yc - 0.035, w: 0.34, h: 0.07 }, 'metal_dark', { proud: 0.15, lod: 0 }); }
    }
    towerTop(tx, tz, tw, th, t);
    return t;
  }
  const thOf = (centre) => Math.max((centre ? apex : H + (apex - H) * 0.6) + BEL + 1.5, T.th0 + tall * T.thK);
  let tBox = null, ovlN = 0, rearT = null;
  if (tower === 'centre') tBox = sqTower(cx, zLead - tw / 2, thOf(true));
  else if (tower === 'yard') {                             // beside the nave, in the yard, as far out as the lot allows
    const ovl = Math.max(0.6, tw - (yw - 0.3));
    ovlN = Math.max(0, ovl - aw);
    sqTower(edgeY + ys * (tw / 2 - ovl), zLead - tw / 2, thOf(false));
  } else if (tower === 'twin') {
    ovlN = Math.max(0, tw - 1.1 - aw);
    for (const s of [-1, 1]) sqTower(cx + s * (bodyW / 2 + 1.1 - tw / 2), zLead - tw / 2, thOf(false) * 0.92);
  } else if (tower === 'rear') rearT = sqTower(edgeY + ys * (0.9 - tw / 2), zB + tw / 2 - 0.6, thOf(false));
  else if (tower === 'ridge') {                            // a steeple astride the ridge, just behind the front gable
    const sb = 2.3, yb = H + rhR * (1 - sb / 2 / (nw / 2 + ev)) - 0.15, st = apex + 1.7 + tall * 1.4, sz = zN - sb / 2 - 0.3;
    const stp = box(cx, yb, sz, sb, st - yb, sb, wall, { name: 'steeple', solid: false, skip: ['-y'] });
    for (const f of ['+z', '-z', '+x', '-x']) rect(stp, f, 0, st - yb - 1.5, 0.9, 1.1, 'glass_dark');
    towerTop(cx, sz, sb, st, stp);
  } else if (tower === 'cote') {                           // a bell-cote on the front gable
    const cote = box(cx, apex - 0.8, zN - 0.28, 1.7, 2.9, 0.72, wall, { name: 'bell-cote', solid: false });
    for (const f of ['+z', '-z']) lancet(cote, f, 0, 1.45, 0.75, 1.15, 'glass_dark');
    if (k.lod === 0) k.arch(cote, '+z', { x: 0, y: 1.7, w: 0.42, h: 0.5 }, 'metal', { proud: 0.1, lod: 0 });
    k.gable([cx, apex + 2.1, zN - 0.28], [2.2, 0.9, 1.1], 'roof_pitch', { ridge: 'z', lod: 1, name: 'bell-cote roof' });
    finial(cx, apex + 3.0, zN - 0.28);
  } else if (tower === 'espadana') {                       // the front wall rises in steps above the roof, bells in its openings
    const hA = rhR * 0.5 + 0.5, hB = rhR * 0.5 + 1.0, zf = zN - 0.3;
    box(cx, H, zf, nw + 0.6, hA, 0.7, wall, { name: 'front wall', solid: false });
    const fb = box(cx, H + hA, zf, nw * 0.56, hB, 0.7, wall, { name: 'front wall', solid: false, skip: ['-y'] });
    const fc = box(cx, H + hA + hB, zf, nw * 0.27, 2.0, 0.7, wall, { name: 'bell gable', solid: false, skip: ['-y'] });
    for (const f of ['+z', '-z']) {
      lancet(fc, f, 0, 0.45, 0.8, 1.2, 'glass_dark');
      for (const o of [-1, 1]) lancet(fb, f, o * nw * 0.15, hB - 1.75, 0.8, 1.35, 'glass_dark');
    }
    if (k.lod === 0) {
      k.arch(fc, '+z', { x: 0, y: 0.75, w: 0.42, h: 0.5 }, 'metal', { proud: 0.1, lod: 0 });
      box(cx, H + hA, zf, nw + 0.8, 0.14, 0.9, frameS, { ...D0, name: 'coping' });
      box(cx, H + hA + hB, zf, nw * 0.56 + 0.2, 0.14, 0.9, frameS, { ...D0, name: 'coping' });
    }
    box(cx, H + hA + hB + 2.0, zf, nw * 0.27 + 0.2, 0.16, 0.9, frameS, { ...D1, name: 'coping' });
    finial(cx, H + hA + hB + 2.16, zf);
  } else if (tower === 'turret') {                         // a slim round stair turret on the front corner
    const tx = edgeY - ys * 0.1, tz = zN - 0.1, r = 1.25, th = H + (apex - H) * 0.55 + 1.6 + tall * 3, seg = 8;
    k.cyl([tx, 0, tz], r, th, wall, { seg, name: 'turret' });
    k.cyl([tx, th, tz], r + 0.25, 3.0 + tall, capSlot, { seg, rTop: 0.03, name: 'turret roof' });
    if (k.lod === 0) {
      for (const y of [th * 0.5, th - 0.3]) k.cyl([tx, y, tz], r + 0.07, 0.2, dress, { lod: 0, seg });
      for (const y of [raise + 1.6, th * 0.5 + 1.2, th - 2.0]) box(tx, y, tz + r - 0.1, 0.3, 1.0, 0.3, 'glass_dark', { ...D0, name: 'slit' });
    }
    finial(tx, th + 3.0 + tall, tz);
  } else if (tower === 'none' && roofK === 'gable') {       // no tower: a small flèche rides the ridge
    const fz = zc - L * 0.12;
    box(cx, apex - 0.6, fz, 0.8, 1.4, 0.8, 'trim', { name: 'fleche', solid: false, skip: ['-y', '+y'] });
    k.frustum([cx, apex + 0.8, fz], [1.1, 2.6 + tall, 1.1], [0, 0], capSlot, { name: 'fleche' });
    finial(cx, apex + 3.4 + tall, fz);
  } else if (tower === 'slabs' || tower === 'needle' || tower === 'frame') {   // a detached belfry in the yard
    const bx = yx, bz = Math.min(zLead + 1.4, d / 2 - 1.7), th = Math.max(apex + 3, T.th0 + tall * T.thK), g = Math.min(2.0, yw - 0.5);
    if (tower === 'slabs') {
      box(bx - g / 2 + 0.22, 0, bz, 0.44, th, 2.3, 'concrete', { name: 'belfry slab' });
      box(bx + g / 2 - 0.22, 0, bz, 0.44, th - 2.4, 2.3, 'concrete', { name: 'belfry slab' });
      for (const y of [th - 3.2, th - 5.2, th * 0.4]) box(bx, y, bz, g - 0.88, 0.28, 0.3, 'metal_dark', { ...D1, name: 'tie', skip: ['+x', '-x'] });
      k.cyl([bx, th - 4.4, bz], 0.4, 0.6, capSlot, { lod: 1, seg: 8, rTop: 0.2, name: 'bell' });
      if (k.lod === 0) box(bx, th - 3.8, bz, 0.08, 0.6, 0.08, 'metal_dark', D0);
    } else if (tower === 'needle') {
      k.frustum([bx, 0, bz], [g, th, g], [0.5, 0.5], 'concrete', { name: 'belfry needle' });
      box(bx, th * 0.72, bz, 1.0, 1.0, 1.0, capSlot, { ...D1, name: 'bell box' });
      if (k.lod === 0) k.cyl([bx, th, bz], 0.05, 2.0, 'metal_dark', { lod: 0, seg: 6 });
    } else {
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(bx + sx * (g / 2 - 0.14), 0, bz + sz * (g / 2 - 0.14), 0.28, th, 0.28, 'metal_dark', { name: 'belfry post', solid: false, skip: ['+y'] });
      for (const y of [th * 0.33, th * 0.62, th - 2.6]) box(bx, y, bz, g - 0.5, 0.2, g - 0.5, 'metal_dark', { ...D1, name: 'belfry ring' });
      for (const o of [-0.35, 0.35]) k.cyl([bx + o, th - 2.2, bz], 0.3, 0.5, capSlot, { lod: 1, seg: 8, rTop: 0.15, name: 'bell' });
      box(bx, th, bz, g + 0.5, 0.2, g + 0.5, 'roof_flat', { name: 'belfry roof', solid: false });
    }
  }

  // ---- 4. the sides: bays of windows, buttresses, the back door, a side porch ----
  for (const s of [-1, 1]) {
    const host = aisled ? aisles[s] : nave, f = s > 0 ? '+x' : '-x', hh = aisled ? Ha : H, px = cx + s * bodyW / 2;
    let a = zB, b = zN;
    if (aisled) { a = az0; b = az1; } else {
      if ((tower === 'yard' && s === ys) || tower === 'twin') b = zLead - tw;
      if (tower === 'turret' && s === ys) b = zN - 1.3;
      if (tower === 'rear' && s === ys) a = zB + tw - 0.6;
    }
    const n = Math.max(2, Math.round((b - a) / T.bay)), bl = (b - a) / n, lx = (z) => (s > 0 ? host.at[2] - z : z - host.at[2]);
    const loggia = porchK === 'loggia' && s === ys && !aisled, wHere = wing && s === ys;
    for (let i = 0; i < n; i++) {                           // bay 0 is the rear-most
      const z = a + (i + 0.5) * bl, x = lx(z);
      if (wHere && z < wz1 + 0.9) continue;                // the hall wing stands here
      if (s === ys && i === 0 && !rearT) {                  // the back door opens into the yard
        k.door(host, f, { x, w: 1.0, h: 2.2, anchor: 'back_door' });
        if (k.lod === 0) k.wedge([px + s * 0.4, 2.45, z], [0.9, 0.3, 1.7], 'roof_pitch', { high: s > 0 ? '-x' : '+x', lod: 0, name: 'door hood' });
      } else if (s === ys && porchK === 'side' && n >= 3 && i === n - 2) {
        const pb = box(px + s * 0.9, 0, z, 2.0, 3.2, 2.6, wall, { ...D1, name: 'side porch', skip: [s > 0 ? '-x' : '+x'] });
        k.gable([px + s * 1.0, 3.2, z], [2.4, 1.3, 3.0], 'roof_pitch', { ridge: 'x', lod: 1, name: 'porch roof' });
        k.arch(pb, f, { x: 0, y: 0, w: 1.3, h: 2.5 }, 'door', { proud: 0.06 });
        if (k.lod === 0) k.arch(pb, f, { x: 0, y: 0, w: 1.6, h: 2.7 }, frameS, { proud: 0.03, lod: 0 });
      } else if (winK !== 'ribbon') sideWindow(host, f, x, hh, bl);
      if (aisled) {                                         // the clerestory above the aisle roof
        const zone = H - 0.5 - (Ha + 1.4), xn = s > 0 ? nave.at[2] - z : z - nave.at[2];
        if (style === 'gothic' && zone > 1.5) lancet(nave, f, xn, Ha + 1.5, 0.8, zone - 0.1); else rose(nave, f, xn, Ha + 1.4 + zone / 2, clamp(zone / 2 - 0.25, 0.35, 0.7));
      }
    }
    if (winK === 'ribbon' && !aframe) {                     // one long strip of glass under the roof
      const ra = wHere ? wz1 + 0.9 : s === ys ? a + bl + 0.4 : a + 0.8, rw = b - 0.8 - ra, rx = lx((ra + b - 0.8) / 2);
      if (rw > 1.5) k.panel(host, f, { x: rx, y: hh - 1.7, w: rw, h: 1.1 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
      if (k.lod === 0 && rw > 1.5) for (let i = 1; i < Math.round(rw / 1.5); i++) k.panel(host, f, { x: rx - rw / 2 + i * (rw / Math.round(rw / 1.5)), y: hh - 1.75, w: 0.08, h: 1.2 }, frameS, { proud: 0.09, lod: 0 });
    }
    if (buttK !== 'none' && !aframe && !loggia) for (let j = 0; j <= n; j++) {
      if ((j === n && b < zN - 0.01) || (j === 0 && a > zB + 0.01)) continue;        // a tower stands here
      const z = clamp(a + j * bl, a + 0.4, b - 0.4);
      if (wHere && z > wz0 - 0.4 && z < wz1 + 0.4) continue;
      buttress(s, z, hh, px, host, f, lx(z));
    }
    if (loggia && b - 0.3 - (wHere ? wz1 + 0.5 : a + bl + 0.3) >= 2.4) {   // an arcade along the yard
      const la = wHere ? wz1 + 0.5 : a + bl + 0.3, lb = b - 0.3, ll = lb - la, lz = (la + lb) / 2, na = Math.max(2, Math.round(ll / 2.5));
      k.wedge([px + s * 1.0, 2.7, lz], [2.1, 0.6, ll + 0.3], 'roof_pitch', { high: s > 0 ? '-x' : '+x', lod: 1, name: 'loggia roof' });
      const aw2 = box(px + s * 1.85, 0, lz, 0.3, 2.7, ll, wall, { ...D1, name: 'loggia wall' });
      for (let i = 0; i < na; i++) k.arch(aw2, f, { x: -ll / 2 + (i + 0.5) * (ll / na), y: 0, w: ll / na - 0.6, h: 2.3 }, 'glass_dark', { proud: 0.05 });
    }
  }
  if (rearT) k.door(rearT, ys > 0 ? '+x' : '-x', { x: 0, w: 1.0, h: 2.2, anchor: 'back_door' });

  // ---- 5. the east end ----
  if (apseK === 'round' || apseK === 'poly') {
    const seg = apseK === 'round' ? 10 : 6, ah = H * 0.72;
    k.cyl([cx, 0, zB + 0.2], apR, ah, wall, { lod: 1, seg, name: 'apse' });
    k.cyl([cx, ah, zB + 0.2], apR + 0.25, apR * 0.62, 'roof_pitch', { lod: 1, seg, rTop: 0.05, name: 'apse roof' });
    if (k.lod === 0) k.cyl([cx, ah - 0.5, zB + 0.2], apR + 0.07, 0.25, dress, { lod: 0, seg, name: 'apse band' });
  } else if (apseK === 'box') {
    const cw = nw * 0.62, ch = Math.max(H * 0.7, raise + 2.7), eh = ch - raise - 2.0;
    const ch2 = box(cx, 0, zB - apD / 2 + 0.2, cw, ch, apD + 0.4, wall, { ...D1, name: 'chancel', skip: ['+z', '+y'] });
    if (roofK !== 'gable') box(cx, ch, zB - apD / 2 + 0.2, cw + 0.3, 0.2, apD + 0.7, 'roof_flat', { ...D1, name: 'chancel roof' });
    else k.gable([cx, ch, zB - apD / 2 + 0.1], [cw + 0.5, cw * pitch * 0.9, apD + 0.5], 'roof_pitch', { ridge: 'z', lod: 1, name: 'chancel roof' });
    if (eh >= 1.2) { if (T.arched) lancet(ch2, '-z', 0, raise + 1.4, 1.2, eh); else rect(ch2, '-z', 0, raise + 1.2, 1.4, eh); }
  } else if (!aframe) {                                     // a flat east wall with one big window
    if (T.arched) lancet(nave, '-z', 0, raise + 2.0, Math.min(2.4, nw * 0.3), H - raise - 2.4); else rect(nave, '-z', 0, raise + 1.6, nw * 0.4, H - raise - 2.6);
  }
  if ((style === 'timber' || style === 'hall') && roofK === 'gable') box(cx - ys * (nw / 2 - 1.2), H + 0.2, zB + 1.6, 0.6, rh * 0.55 + 1.0, 0.6, 'chimney', { ...D1, name: 'chimney' });

  // ---- 6. the front: narthex, door, steps, what stands above the door ----
  let doorWall = nave, zDoor = zN, xDoor = cx, fw = nw, dw = T.dw;
  const dh = T.dh;
  if (tower === 'centre') { doorWall = tBox; zDoor = zLead; fw = tw; dw = Math.min(T.dw, tw - 2.0); }
  else if (porchK === 'narthex') {
    const nW = bodyW - 0.6, nH = raise + 3.3;
    doorWall = box(cx, 0, zN + 1.3, nW, nH, 2.6, wall, { name: 'narthex', skip: ['-z', '+y'] });
    k.wedge([cx, nH, zN + 1.425], [nW + 0.4, 1.0, 2.95], 'roof_pitch', { name: 'narthex roof' });
    zDoor = zLead; fw = nW;
    const na = Math.floor((nW / 2 - dw / 2 - 1.0) / 2.1);
    for (let i = 1; i <= na; i++) for (const o of [-1, 1]) lancet(doorWall, '+z', o * (dw / 2 + 0.1 + i * 2.1 - 0.5), raise + 0.5, 1.3, 2.5);
  } else if (tower === 'yard') {
    fw = nw - ovlN; dw = Math.min(T.dw, fw - 2.0);
    xDoor = nw / 2 - ovlN >= dw / 2 + 0.9 ? cx : cx - ys * ovlN / 2;
  } else if (tower === 'twin') { fw = nw - 2 * ovlN; dw = clamp(fw - 2.0, 1.0, T.dw); }
  else if (tower === 'turret') { fw = nw - 1.2; xDoor = cx - ys * 0.6; }
  const xl = xDoor - doorWall.at[0], sur = dw + 0.9;
  const dTop = porchK === 'narthex' ? raise + 4.5 : raise + dh + (T.arched ? sur / 2 : 0.3) + 0.1;     // where the door ends
  if (T.arched) {
    k.arch(doorWall, '+z', { x: xl, y: raise, w: sur, h: dh + sur / 2 }, frameS, { proud: 0.1, name: 'portal' });
    if (k.lod === 0) k.arch(doorWall, '+z', { x: xl, y: raise + dh + 0.14, w: dw, h: dw / 2 + 0.02 }, 'glass_dark', { proud: 0.14, lod: 0 });
  } else {
    k.panel(doorWall, '+z', { x: xl, y: raise, w: dw + 0.5, h: dh + 0.3 }, style === 'modern' ? 'accent' : frameS, { proud: 0.08, flat: k.lod >= 1 });
    if (style === 'timber' && porchK !== 'gable') k.shape(doorWall, '+z', [[xl - dw / 2 - 0.45, raise + dh + 0.3], [xl + dw / 2 + 0.45, raise + dh + 0.3], [xl, raise + dh + 0.95]], frameS, { proud: 0.1 });
  }
  const dcase = box(xDoor, raise, zDoor + 0.09, dw + 0.16, dh + 0.08, 0.18, 'trim', { ...D1, name: 'door case', skip: ['-z', '-y'] });
  k.door(dcase, '+z', { x: 0, w: dw, h: dh, frame: null });

  const lw = Math.min(dw + 2.0, fw), sw = lw - 0.6, nr = Math.round(raise / 0.15), run = nr * 0.3, zS = zDoor + LD, zE = zS + run;
  box(xDoor, 0, zDoor + LD / 2, lw, raise, LD, 'concrete', { ...D1, name: 'landing', skip: ['-z'] });
  k.steps([xDoor, 0, zS + run / 2], [sw, raise, run], 'concrete', { high: '-z', risers: nr });
  if (style !== 'timber') for (const o of [-1, 1]) box(xDoor + o * (lw / 2 - 0.15), 0, zS + run / 2, 0.3, raise + 0.3, run, base, { ...D1, name: 'step wall' });
  box(xDoor, 0, (zE + d / 2) / 2, sw, 0.07, d / 2 - zE, paved ? 'concrete' : 'sidewalk', { ...D1, name: 'path', skip: ['-z', '+z'] });
  if (porchK === 'gable') {                                // an open timber porch over the landing
    for (const o of [-1, 1]) box(xDoor + o * (lw / 2 - 0.15), raise, zS - 0.15, 0.16, 2.55, 0.16, 'trim', { ...D1, name: 'porch post' });
    k.gable([xDoor, raise + 2.55, zDoor + LD / 2 + 0.1], [lw + 0.5, 1.1, LD + 0.4], 'roof_pitch', { ridge: 'z', lod: 1, name: 'porch roof' });
  } else if (porchK === 'hood') {
    k.wedge([xDoor, dTop + 0.1, zDoor + 0.55], [dw + 1.3, 0.5, 1.2], 'roof_pitch', { lod: 1, name: 'door hood' });
  } else if (porchK === 'canopy') {
    box(xDoor, raise + dh + 0.5, zDoor + 1.2, lw + 1.0, 0.18, 2.4, 'trim', { ...D1, name: 'canopy' });
    if (k.lod === 0) for (const o of [-1, 1]) box(xDoor + o * (lw / 2 + 0.3), 0, zDoor + 2.2, 0.12, raise + dh + 0.5, 0.12, 'metal_dark', { ...D0, name: 'canopy post' });
  }
  if (k.lod === 0 && fw >= dw + 2.2) {                      // the lamp by the door
    const lxw = xDoor - ys * (dw / 2 + 0.85);
    box(lxw, raise + 2.0, zDoor + 0.22, 0.24, 0.4, 0.24, 'sign', { ...D0, name: 'lamp' });
    box(lxw, raise + 2.4, zDoor + 0.2, 0.34, 0.08, 0.36, 'metal_dark', D0);
  }

  // what stands above the door
  const zoneTop = roofK === 'gable' ? H + rh * 0.5 : aframe ? H + rh * 0.6 : H - 0.4;
  if (tower === 'centre') {                                 // on the tower front, between the door and the belfry
    const th = tBox.size[1], top = th - BEL - (clock ? 3.6 : 1.6), room = top - dTop - 0.5;
    if (room > 2.0) { if (frontK === 'rose' || frontK === 'disc' || frontK === 'wheel') rose(tBox, '+z', 0, dTop + 0.6 + Math.min(1.0, room / 2 - 0.2), Math.min(1.0, room / 2 - 0.3)); else lancet(tBox, '+z', 0, dTop + 0.5, 1.0, Math.min(room, 4.2)); }
    for (const o of [-1, 1]) if (nw / 2 - tw / 2 > 1.4 && !aframe) lancet(nave, '+z', o * (tw / 2 + (nw / 2 - tw / 2) / 2), raise + 1.6, 0.8, Math.min(H - raise - 2.4, 3.4));
  } else {
    const fx = xDoor - cx, room = zoneTop - dTop - 0.4;
    const fallback = () => { if (room > 1.2) rose(nave, '+z', fx, dTop + 0.3 + room / 2, clamp(room / 2 - 0.2, 0.4, 0.75)); };
    if (frontK === 'rose' || frontK === 'wheel') {
      const r = clamp(fw * 0.19, 0.8, 1.6), yc = Math.max(H + rh * 0.1, dTop + 0.5 + r);
      if (yc + r < H + rh * 0.62 || roofK !== 'gable') rose(nave, '+z', fx, Math.min(yc, roofK === 'gable' ? 99 : H - r - 0.5), r); else fallback();
    } else if (frontK === 'great') {
      const gw = clamp(fw * 0.3, 1.6, 3.0), gh = Math.min(room, 5.5);
      if (gh > gw / 2 + 0.9) {
        if (k.lod === 0) k.arch(nave, '+z', { x: fx, y: dTop + 0.18, w: gw + 0.4, h: gh + 0.4 }, frameS, { proud: 0.09, lod: 0 });
        k.arch(nave, '+z', { x: fx, y: dTop + 0.4, w: gw, h: gh }, 'glass', { proud: 0.12 });
        if (k.lod === 0) for (const o of [-1, 1]) k.panel(nave, '+z', { x: fx + o * gw / 6, y: dTop + 0.42, w: 0.09, h: gh - gw / 2 }, frameS, { proud: 0.15, lod: 0 });
      } else fallback();
    } else if (frontK === 'triple') {
      const h = Math.min(room, 3.6);
      if (h > 1.6 && fw > 4.4) for (const o of [-1, 0, 1]) lancet(nave, '+z', fx + o * 1.25, dTop + 0.4, 0.8, o ? h * 0.78 : h); else fallback();
    } else if (frontK === 'arcade') {                       // a row of small blind arches and an eye above
      const na = Math.max(3, Math.floor((fw - 1.2) / 1.25)), y = dTop + 0.4;
      if (room > 2.9) { for (let i = 0; i < na; i++) lancet(nave, '+z', fx + (i - (na - 1) / 2) * 1.25, y, 0.75, 1.7, 'wall_c'); rose(nave, '+z', fx, y + 2.9, 0.55); } else fallback();
    } else if (frontK === 'disc') fallback();
    else if (frontK === 'niche') {
      if (room > 2.0) { lancet(nave, '+z', fx, dTop + 0.4, 1.1, Math.min(room - 0.2, 2.4), 'wall_c'); for (const o of [-1, 1]) if (fw > 5.5) rose(nave, '+z', fx + o * fw * 0.3, raise + 3.2, 0.45); } else fallback();
    } else if (frontK === 'plain' || frontK === 'pair') {   // sash windows beside the door, a louvre in the gable
      for (const o of [-1, 1]) if (fw / 2 > dw / 2 + 1.9 && porchK !== 'narthex') rect(nave, '+z', fx + o * (dw / 2 + (fw / 2 - dw / 2) / 2 + 0.2), raise + T.sill, 1.0, Math.min(2.4, H - raise - T.sill - 0.8));
      if (frontK === 'pair') fallback(); else if (room > 1.3) rect(nave, '+z', fx, dTop + 0.3 + room / 2 - 0.5, 0.7, 1.0, 'glass_dark');
    } else if (frontK === 'glass' || frontK === 'slot' || frontK === 'blank') {
      if (aframe) {                                         // the whole gable is glass
        const y0 = raise + dh + 0.9, a = (nw / 2) * (1 - (y0 - H) / rh) - 0.8, sl = rh / (nw / 2);
        if (frontK !== 'blank') {
          k.shape(nave, '+z', [[-a, y0], [a, y0], [0, y0 + a * sl]], 'glass', { proud: 0.1 });
          if (k.lod === 0) for (const o of [-0.5, 0, 0.5]) k.panel(nave, '+z', { x: o * a, y: y0 + 0.02, w: 0.09, h: (a - Math.abs(o * a)) * sl - 0.05 }, frameS, { proud: 0.13, lod: 0 });
        } else k.shape(nave, '+z', [[-a * 0.3, y0 + a * sl * 0.35], [a * 0.3, y0 + a * sl * 0.35], [0, y0 + a * sl * 0.65]], 'glass', { proud: 0.1 });
      } else if (frontK === 'glass') {
        const gw = Math.min(fw - 1.8, nw * 0.6), gh = H - 0.5 - dTop - 0.2;
        if (gh > 1.0) {
          k.panel(nave, '+z', { x: fx, y: dTop + 0.2, w: gw, h: gh }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
          if (k.lod === 0) for (let i = 1; i < Math.round(gw / 1.2); i++) k.panel(nave, '+z', { x: fx - gw / 2 + i * (gw / Math.round(gw / 1.2)), y: dTop + 0.15, w: 0.08, h: gh + 0.1 }, frameS, { proud: 0.09, lod: 0 });
        }
      } else if (frontK === 'slot') {
        for (const o of [-1, 1]) if (fw / 2 > dw / 2 + 1.6) rect(nave, '+z', fx + o * (dw / 2 + 1.1), raise + 0.3, 0.55, H - raise - 0.9, 'glass', false);
      }
    }
  }

  // ---- 7. the yard: boundary, path gate, markers, trees, the things people leave around ----
  const zW = d / 2 - 0.22, gapL = xDoor - sw / 2 - 0.5, gapR = xDoor + sw / 2 + 0.5;
  const bound = yardK === 'markers' ? { h: 0.75, t: 0.3, slot: base } : yardK === 'hedge' ? { h: 1.05, t: 0.6, slot: 'grass' } : yardK === 'railings' ? { h: 0.4, t: 0.3, slot: base } : null;
  if (bound) {
    const run2 = (x0, x1) => {
      if (x1 - x0 < 0.7) return;
      box((x0 + x1) / 2, 0, zW, x1 - x0, bound.h, bound.t, bound.slot, { ...D1, name: 'boundary' });
      if (yardK === 'railings') box((x0 + x1) / 2, bound.h, zW, x1 - x0 - 0.1, 0.8, 0.06, 'metal_dark', { ...D1, name: 'railing' });
    };
    run2(-w / 2 + 0.05, gapL); run2(gapR, w / 2 - 0.05);
    for (const sx of corner && ys < 0 ? [ys, 1] : [ys]) {     // along the yard, and along the second street of a corner
      const x = sx * (w / 2 - 0.05 - bound.t / 2), len = d - 0.1 - bound.t - 0.22 + bound.t / 2 - 0.15;
      box(x, 0, zW - bound.t / 2 - len / 2, bound.t, bound.h, len, bound.slot, { ...D1, name: 'boundary' });
      if (yardK === 'railings') box(x, bound.h, zW - bound.t / 2 - len / 2, 0.06, 0.8, len - 0.1, 'metal_dark', { ...D1, name: 'railing' });
    }
    if (yardK !== 'hedge') for (const x of [gapL - 0.02, gapR + 0.02]) {
      box(x + (x < xDoor ? -0.24 : 0.24), 0, zW, 0.46, 1.3, 0.46, base, { ...D1, name: 'gate pier' });
      if (k.lod === 0) k.frustum([x + (x < xDoor ? -0.24 : 0.24), 1.3, zW], [0.58, 0.3, 0.58], [0.1, 0.1], frameS, { lod: 0 });
    }
  } else if (k.lod === 0) {
    for (let i = 0; i < Math.floor(w / 2.4); i++) {
      const x = -w / 2 + 1.2 + i * 2.4;
      if (x < gapL - 0.2 || x > gapR + 0.2) k.cyl([x, 0, d / 2 - 0.4], 0.13, 0.8, 'concrete', { lod: 0, seg: 6, name: 'bollard' });
    }
  }
  const benchZ = Math.max(zN - 2.0, wing ? wz1 + 1.6 : zB + 4.0), benchX = ys * (w / 2 - (bound ? 0.9 : 0.6));
  const hasBench = lifeBench && yw >= 3.0 && porchK !== 'loggia' && tower !== 'yard' && benchZ < zN - 0.6;
  {                                                         // a bench in the yard, its back to the lot line
    const bz = benchZ, bx = benchX;
    if (hasBench) {
      box(bx, 0.4, bz, 0.45, 0.08, 1.6, 'wood', { ...D1, name: 'bench' });
      if (k.lod === 0) {
        box(bx + ys * 0.2, 0.48, bz, 0.06, 0.42, 1.6, 'wood', { ...D0, name: 'bench back' });
        for (const o of [-0.65, 0.65]) box(bx, 0, bz + o, 0.4, 0.4, 0.08, 'metal_dark', D0);
      }
    }
  }
  if (yardK === 'markers') {                                // old stones in the grass beside the nave
    const m0 = wing ? wz1 + 1.2 : zB + 3.0, m1 = (tower === 'yard' ? zLead - tw : zN) - 1.0, n = Math.min(nMark, Math.floor((m1 - m0) / 1.5));
    for (let i = 0; i < n; i++) {
      const q = (jit + i * 7) % 5, z = m0 + (i + 0.5) * ((m1 - m0) / n), x = yx + ((q % 3) - 1) * Math.min(1.6, (yw - 2.0) / 2);
      if (porchK === 'side' || porchK === 'loggia') { if (yw < 4.6) continue; }
      const mx = porchK === 'side' || porchK === 'loggia' ? ys * (w / 2 - 1.0) : x;
      if (hasBench && Math.abs(z - benchZ) < 1.5 && Math.abs(mx - benchX) < 1.1) continue;
      if (q === 4) k.frustum([mx, 0, z], [0.5, 1.5, 0.5], [0.16, 0.16], 'concrete', { lod: 1, name: 'marker' });
      else if (q === 3) box(mx, 0, z, 0.7, 0.4, 1.4, 'concrete', { ...D1, name: 'marker' });
      else box(mx, 0, z, 0.5 + 0.06 * q, 0.65 + 0.15 * q, 0.14, q === 1 ? base : 'concrete', { ...D1, name: 'marker' });
    }
    if (fs > STRIP + 2.2) for (let i = 0; i < 3; i++) if (Math.abs(xDoor - ys * (sw / 2 + 1.5 + i * 1.3)) < w / 2 - 0.9 && zE + 0.8 + (i % 2) * 0.9 < d / 2 - 2.4) box(xDoor - ys * (sw / 2 + 1.5 + i * 1.3), 0, zE + 0.8 + (i % 2) * 0.9, 0.5, 0.7 + 0.12 * i, 0.14, 'concrete', { ...D1, name: 'marker' });
  }
  if (!paved) {                                             // a dark yew or two
    const spots = [[ys * (w / 2 - 1.5), d / 2 - 1.7, tower === 'slabs' || tower === 'needle' || tower === 'frame'], [ys * (w / 2 - 1.5), -d / 2 + 1.7, yw < 3.2 || wing]];
    for (let i = 0; i < trees; i++) {
      const [x, z, blocked] = spots[i];
      if (blocked) continue;
      k.cyl([x, 0, z], 0.14, 0.8, 'wood', { lod: 1, seg: 6, name: 'yew' });
      k.cyl([x, 0.6, z], 0.95, 1.6, 'grass', { lod: 1, seg: 7, rTop: 0.5, name: 'yew' });
      k.cyl([x, 2.2, z], 0.62, 1.7, 'grass', { lod: 1, seg: 7, rTop: 0.04, name: 'yew' });
    }
  }
  // the notice board at the gate (the name is printed on it on about one church in six; otherwise it stays blank)
  const nbx = xDoor + ys * (sw / 2 + 1.5), nbz = d / 2 - 1.15, nbw = named ? 1.9 : 1.3, nbh = named ? 1.15 : 0.95;
  const board = box(nbx, 0.85, nbz, nbw, nbh, 0.1, 'wood', { ...D1, name: 'notice board' });
  for (const o of [-1, 1]) box(nbx + o * (nbw / 2 + 0.05), 0, nbz, 0.1, 0.85 + nbh + 0.1, 0.1, 'wood', { ...D1, name: 'board post' });
  if (named) k.sign(board, '+z', { x: 0, y: 0.1, w: nbw - 0.2, h: nbh - 0.2 });
  else k.panel(board, '+z', { x: 0, y: 0.1, w: nbw - 0.2, h: nbh - 0.2 }, 'sign', { proud: 0.03, flat: k.lod >= 1 });
  if (k.lod === 0) k.gable([nbx, 0.85 + nbh + 0.1, nbz], [nbw + 0.5, 0.22, 0.36], 'roof_pitch', { ridge: 'x', lod: 0, name: 'board roof' });
  if (lifePost) {                                           // a lamp post by the gate
    const px = xDoor - ys * (sw / 2 + 0.55), pz = d / 2 - 1.0;
    k.cyl([px, 0, pz], 0.06, 3.0, 'metal_dark', { lod: 1, seg: 6, name: 'lamp post' });
    box(px, 3.0, pz, 0.32, 0.42, 0.32, 'sign', { ...D1, name: 'lamp' });
    if (k.lod === 0) k.frustum([px, 3.42, pz], [0.44, 0.2, 0.44], [0.06, 0.06], 'metal_dark', { lod: 0 });
  }
  if (lifeRack && k.lod === 0) for (let i = 0; i < 4; i++) {  // bike rack: four hoops
    const x = xDoor - ys * (sw / 2 + 1.5 + i * 0.6);
    if (Math.abs(x) < w / 2 - 0.8) box(x, 0, d / 2 - 1.25, 0.05, 0.8, 0.7, 'metal', { ...D0, name: 'bike hoop' });
  }
  for (let i = 0; i < 2; i++) {                             // bins at the back
    const x = -ys * (w / 2 - 0.6 - i * 0.75);
    box(x, 0, -d / 2 + 0.55, 0.6, 1.0, 0.7, i ? 'metal_dark' : 'accent', { ...D1, name: 'bin' });
    if (k.lod === 0) box(x, 1.0, -d / 2 + 0.53, 0.66, 0.08, 0.78, 'metal_dark', D0);
  }
}
