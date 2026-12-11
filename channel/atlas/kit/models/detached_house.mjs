// Detached house — one house on one residential parcel (W5 block generator: parcels 12–20 m wide, the house set back
// 4–7 m; yard, drive, fences and sheds are the generator's). The model is the house only, with what is fixed to it:
// porch, steps, back stoop, chimney, dormers, bay, turret, garage / side wing.
// It is a FAMILY, not a template (owner 2026-12-09, twice: "they must not look alike"): the seed first picks one of
// eleven whole STYLES — clapboard cottage, hip-roof bungalow, gable-front house, foursquare, craftsman, modern,
// saltbox, cape / colonial, ranch / split-level, tudor, victorian — then one of three compositions per style (an L with
// a cross gable, a side garage, a lower side wing, a sunroom, a carport, a stepped second block, an entry vestibule,
// a turret), then the roof pitch, floor height, raised floor, porch, columns, windows, chimney, dormers and colours.
// Each city has its own mix of styles (p.city).
// Frame: origin = centre of the footprint on the ground, street front = +Z, everything below 2.4 m inside w × d.
// Roofs are side-outline prisms (k.profile) so a gable end can be wall-coloured under a band of roof (k.shape).

export const meta = {
  id: 'detached_house',
  kit: 1,
  group: 'building',
  title: 'Detached house',
  status: 'approved',
  author: 'claude-house',
  serves: ['houses'],
  zones: ['residential', 'residential_dense'],
  params: {
    w: { min: 8, max: 14, step: 1 },      // frontage (X): the house with its garage / side wing
    d: { min: 8, max: 13, step: 1 },      // depth (Z): porch + steps + house + back stoop
    floors: { min: 1, max: 2 },           // 1 = one storey (cape / craftsman / cottage: 1.5 with dormers), 2 = two storeys
    corner: { bool: true },               // the +X side faces a street too: more windows on +X, garage moved to −X
  },
  defaults: { w: 11, d: 11, floors: 1, corner: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: [],
  samples: [
    { name: 'house, 11 m, 1 floor', w: 11, d: 11, floors: 1, seed: 3 },
    { name: 'house on a corner, 12 m, 2 floors', w: 12, d: 12, floors: 2, corner: true, seed: 9 },
    { name: 'small house, 8 m, 1 floor', w: 8, d: 8, floors: 1, seed: 5 },
    { name: 'house, 14 m, 2 floors', w: 14, d: 13, floors: 2, seed: 12 },
    { name: 'house, 10 m, 2 floors', w: 10, d: 10, floors: 2, seed: 21 },
    { name: 'house, 13 m, 1 floor', w: 13, d: 12, floors: 1, seed: 30 },
  ],
};

const RISE = 0.15, TREAD = 0.28, BK = 0.9;   // one step; the strip behind the back wall for the back stoop
const STYLES = ['cottage', 'bungalow', 'gablefront', 'foursquare', 'craftsman', 'modern', 'saltbox', 'cape', 'ranch', 'tudor', 'victorian'];
const CITY_MIX = {                               // how often each style appears in each city
  ALD: { tudor: 3, cape: 2, cottage: 2, saltbox: 2, victorian: 1, craftsman: 1 },
  IRV: { bungalow: 3, foursquare: 3, gablefront: 3, ranch: 1, saltbox: 1 },
  SLT: { cottage: 3, cape: 3, victorian: 2, saltbox: 1, modern: 1, gablefront: 1 },
  BEL: { craftsman: 3, victorian: 2, foursquare: 2, gablefront: 2, bungalow: 2, modern: 2, cape: 1, tudor: 1, ranch: 1 },
  KES: { ranch: 3, modern: 3, bungalow: 2, craftsman: 1, gablefront: 1 },
  THW: { cottage: 3, gablefront: 2, saltbox: 2, craftsman: 2, cape: 1, ranch: 1 },
};
const WIN = {                                    // window shapes: width, height, sill above the floor, glazing bars
  std: { w: 1.0, h: 1.45, sill: 0.85 }, tall: { w: 0.9, h: 1.75, sill: 0.6, bar: 'h' }, small: { w: 0.85, h: 1.15, sill: 0.95 },
  cross: { w: 1.1, h: 1.4, sill: 0.85, bar: '+' }, pair: { w: 1.7, h: 1.4, sill: 0.85, bar: 'v' }, wide: { w: 2.2, h: 1.35, sill: 0.8, bar: 'v' },
  ribbon: { w: 3.0, h: 1.0, sill: 1.1 }, square: { w: 1.3, h: 1.3, sill: 0.9 }, big: { w: 2.4, h: 2.05, sill: 0.2, bar: 'v' },
};
// per style: roof kinds, pitch range (rise / run), eaves, raised floor, porch roof, columns, windows, shutters, chimney,
// dormers (only on a one-storey roof that is tall enough), siding tone, and three compositions
const STY = {
  cottage: { roof: ['gable_x', 'gable_x', 'gambrel'], pitch: [0.75, 0.95], ov: 0.35, raise: [0.45, 0.6], proof: ['shed', 'hip'], cols: ['post', 'round'],
    win: ['std', 'small', 'cross'], shut: 0.6, chim: ['end', 'ridge', 'none'], dorm: ['gable', 'none'], tone: ['none', 'gable'],
    comps: [{ porch: 'full', door: 'centre' }, { wing: 'front', porch: 'corner' }, { porch: 'half', bay: true }] },
  bungalow: { roof: ['hip'], pitch: [0.4, 0.5], ov: 0.55, raise: [0.3, 0.45], proof: ['hip', 'shed'], cols: ['taper', 'post'],
    win: ['pair', 'wide', 'std'], shut: 0.15, chim: ['end', 'end', 'none'], dorm: ['none'], tone: ['none'],
    comps: [{ porch: 'stoop', hood: 'gable', bay: true }, { wing: 'front', wingRoof: 'hip', porch: 'corner' }, { side: 'garage', porch: 'half' }] },
  gablefront: { roof: ['gable_z'], pitch: [0.8, 1.0], ov: 0.35, raise: [0.45, 0.6, 0.75], proof: ['hip', 'shed'], cols: ['round', 'post'],
    win: ['tall', 'std'], shut: 0.4, chim: ['end', 'none'], dorm: ['none'], tone: ['gable', 'none', 'upper'],
    comps: [{ porch: 'full' }, { side: 'lower', porch: 'half' }, { porch: 'stoop', hood: 'shed', bay: true }] },
  foursquare: { roof: ['pyr', 'hip'], pitch: [0.5, 0.6], ov: 0.6, raise: [0.6, 0.75], proof: ['hip'], cols: ['taper', 'round', 'post'],
    win: ['std', 'pair'], shut: 0.25, chim: ['end', 'ridge'], dorm: ['hip', 'hip', 'none'], tone: ['none', 'upper'],
    comps: [{ porch: 'full', door: 'side' }, { side: 'sun', porch: 'half' }, { porch: 'stoop', hood: 'flat', door: 'side', bay: true }] },
  craftsman: { roof: ['gable_x', 'gable_x', 'gable_z'], pitch: [0.42, 0.55], ov: 0.75, raise: [0.45, 0.6], proof: ['gable'], cols: ['taper'],
    win: ['pair', 'cross'], shut: 0, chim: ['end', 'end', 'none'], dorm: ['shed', 'gable', 'none'], tone: ['gable', 'upper'], dormAlways: true,
    comps: [{ porch: 'full' }, { wing: 'front', porch: 'corner' }, { side: 'garage', porch: 'half' }] },
  modern: { roof: ['flat', 'shed', 'shed'], pitch: [0.12, 0.2], ov: 0.45, raise: [0.15], proof: ['flat'], cols: ['post'],
    win: ['ribbon', 'square', 'big'], shut: 0, chim: ['none'], dorm: ['none'], tone: ['clad', 'clad', 'none'],
    comps: [{ side: 'step', porch: 'canopy' }, { side: 'garage', sideRoof: 'flat', porch: 'canopy' }, { side: 'carport', porch: 'canopy' }] },
  saltbox: { roof: ['salt'], pitch: [0.7, 0.85], ov: 0.3, raise: [0.3, 0.45], proof: ['gable'], cols: ['round', 'post'],
    win: ['cross', 'std'], shut: 0.55, chim: ['ridge'], dorm: ['none'], tone: ['none'],
    comps: [{ porch: 'stoop', hood: 'gable', door: 'centre' }, { porch: 'portico', door: 'centre' }, { porch: 'stoop', hood: 'shed', door: 'centre', side: 'lower' }] },
  cape: { roof: ['gable_x'], pitch: [0.9, 1.1], ov: 0.3, raise: [0.3, 0.45], proof: ['gable'], cols: ['round'],
    win: ['cross', 'std', 'small'], shut: 0.7, chim: ['end', 'end', 'ridge'], dorm: ['gable', 'gable', 'shed'], tone: ['none'], dormAlways: true,
    comps: [{ porch: 'stoop', hood: 'gable', door: 'centre' }, { side: 'garage', porch: 'portico', door: 'centre' }, { side: 'lower', porch: 'stoop', hood: 'shed', door: 'centre' }] },
  ranch: { roof: ['gable_x', 'hip'], pitch: [0.3, 0.42], ov: 0.6, raise: [0.15, 0.3], proof: ['shed'], cols: ['post'],
    win: ['wide', 'pair', 'std'], shut: 0.35, chim: ['end', 'ridge', 'none'], dorm: ['none'], tone: ['none', 'clad'],
    comps: [{ side: 'garage', porch: 'stoop', hood: 'shed' }, { wing: 'front', porch: 'corner' }, { side: 'split', porch: 'stoop', hood: 'flat' }] },
  tudor: { roof: ['gable_x'], pitch: [1.05, 1.3], ov: 0.3, raise: [0.15, 0.3], proof: ['gable'], cols: ['post'],
    win: ['cross', 'tall'], shut: 0, chim: ['front', 'end'], dorm: ['gable', 'none'], tone: ['timber'],
    comps: [{ wing: 'front', porch: 'stoop', hood: 'none' }, { wing: 'vest', porch: 'stoop', hood: 'none' }, { wing: 'front', porch: 'stoop', hood: 'gable', side: 'lower' }] },
  victorian: { roof: ['gable_x', 'hip'], pitch: [0.8, 1.0], ov: 0.4, raise: [0.6, 0.75], proof: ['hip', 'shed'], cols: ['round', 'post'],
    win: ['tall', 'tall', 'std'], shut: 0.35, chim: ['ridge', 'end'], dorm: ['gable', 'none'], tone: ['upper', 'gable'],
    comps: [{ porch: 'full', turret: true }, { wing: 'front', porch: 'corner', bay: true }, { wing: 'front', porch: 'corner', turret: true }] },
};
const PORCHES = ['full', 'half', 'corner'];

export function build(k, p) {
  const { w, d, floors, corner, city } = p;
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. every seeded choice first, in a fixed order: the same house at every LOD ----
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const S = STY[style], C = S.comps[k.int(0, 2, 'composition')];
  let roof = k.pick(S.roof, 'roof');
  const pitch = Math.round((S.pitch[0] + k.rng() * (S.pitch[1] - S.pitch[0])) * 100) / 100;
  const FH = k.pick([2.7, 2.9, 3.1], 'floor height');
  const raise = k.pick(S.raise, 'raise');
  const ov = S.ov + k.pick([-0.1, 0, 0.1], 'eaves');
  const porchRoof = k.pick(S.proof, 'porch roof'), cols = k.pick(S.cols, 'columns');
  const W0 = WIN[k.pick(S.win, 'windows')];
  const shutters = k.chance(S.shut, 'shutters');
  let chimney = k.pick(S.chim, 'chimney');
  const dormer = k.pick(S.dorm, 'dormers');
  const tone = k.pick(S.tone, 'siding');
  const sgn = k.chance(0.5, 'wing left') ? -1 : 1;              // the side the wing goes to (the turret goes opposite)
  const doorSlot = k.pick(['door', 'door', 'accent', 'wood'], 'door colour');
  const plinthSlot = k.pick(['wall_c', 'wall_c', 'concrete', 'wall_b'], 'plinth');
  const deckSlot = style === 'modern' ? 'concrete' : k.pick(['wood', 'concrete', 'wood'], 'deck');
  const garageSlot = k.pick(['door', 'trim', 'metal'], 'garage door');
  const life = { boxes: k.chance(0.35, 'flower boxes'), ac: k.chance(0.4, 'air unit'), dish: k.chance(0.25, 'dish'), aerial: k.chance(0.35, 'aerial'),
    bench: k.chance(0.45, 'porch bench'), shrubs: k.chance(0.6, 'shrubs'), bin: k.chance(0.5, 'bin'), seed: k.int(0, 999) };
  const asym = C.door === 'centre' ? 0 : C.door === 'side' ? 1 : k.int(0, 1, 'door place');   // 0 centred, 1 to one side
  const frontWins = [];

  // ---- 1. plan: widths ----
  let side = C.side || null, wing = C.wing || null, porch = C.porch, turret = !!C.turret;
  if (side === 'split' && floors === 1) side = 'garage';
  const storeys = side === 'split' ? 1 : floors;                 // split-level: the main part one storey, the side part two
  const sideSgn = corner ? -1 : sgn;                              // a corner house keeps its +X side for the side street
  let sw = side === 'garage' ? (w >= 13 && C.sideRoof !== 'flat' ? 5.6 : 3.6) : side === 'carport' ? 3.2 : side === 'step' ? Math.round(w * 0.42) : side ? Math.max(3, Math.min(4.2, Math.round(w * 0.32))) : 0;
  if (w - sw < 6.4) { sw = 0; side = null; }
  const W = w - sw, mx = -sideSgn * sw / 2;                       // the main body: width and centre
  const sideFace = side && side !== 'carport' ? (sideSgn > 0 ? '+x' : '-x') : null;   // the main wall the side part covers
  if (wing === 'front' && W < 8) { wing = null; if (porch === 'corner') porch = 'half'; }
  if (wing === 'front' && roof === 'gable_z') roof = 'gable_x';
  if (roof === 'salt' && d < 9) roof = 'gable_x';

  // ---- 2. plan: depths (porch + steps + body + back stoop = d) ----
  const nRise = Math.max(1, Math.round(raise / RISE)), run = raise > 0.2 ? (nRise - 1) * TREAD + 0.1 : 0;
  const avail = d - BK, maxFz = avail - 5.6;
  let pd = Math.max(1.6, Math.min(2.6, Math.round(d * 2.2) / 10));    // porch deck depth
  if (PORCHES.includes(porch)) { pd = Math.min(pd, maxFz - run); if (pd < 1.5) porch = 'stoop'; }
  const stoopNeed = 1.08 + run;
  if (porch === 'portico' && maxFz - run - 0.08 < 1.1) porch = 'stoop';
  let fz = PORCHES.includes(porch) ? pd + run : porch === 'portico' ? 1.5 + run : porch === 'canopy' ? 0.8 : stoopNeed;
  if (wing === 'front') fz = Math.max(fz, 2.6);
  if (wing === 'vest') fz = Math.max(fz, 1.0 + stoopNeed);
  fz = Math.max(0.8, Math.min(fz, maxFz));
  if (wing === 'vest' && fz - stoopNeed < 0.9) wing = null;
  const D = Math.min(10.5, avail - fz), zf = d / 2 - fz, zb = zf - D, zc = (zf + zb) / 2;
  const H = raise + storeys * FH;                                 // eaves height of the main body

  // ---- 3. the main body (lod 2) ----
  const saltFront = roof === 'salt' ? Math.round(D * 0.58 * 10) / 10 : D;
  const zs = zf - saltFront;                                       // saltbox: the full-height block ends here, the lean-to behind
  const bodyBack = roof === 'salt' ? zs : zb;
  const body = k.box([mx, 0, (zf + bodyBack) / 2], [W, H, zf - bodyBack], 'wall_a', { name: 'house', skip: roof === 'salt' ? ['+y', '-z'] : ['+y'] });
  const Hb = roof === 'salt' ? raise + (storeys === 2 ? FH : 2.4) : 0;
  const lean = roof === 'salt' ? k.box([mx, 0, (zs + zb) / 2], [W, Hb, zs - zb], 'wall_a', { name: 'lean-to', skip: ['+y', '+z'] }) : null;
  const rear = lean || body;                                       // the box that carries the back wall

  // ---- 4. the main roof ----
  const RF = mainRoof();
  if (RF.front) RF.zAt = (y) => { let a = RF.zr ?? zc, b = zf + ov; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (RF.front(m) > y) a = m; else b = m; } return (a + b) / 2; };
  function mainRoof() {
    if (roof === 'gable_x') {
      const R = H + pitch * (D / 2 + ov), ch = [[zf + ov, H], [zc, R], [zb - ov, H]];
      prismX(ch, mx, W, 'roof_pitch', { name: 'roof' });
      return { R, front: (z) => H + pitch * (zf + ov - z), zr: zc, chainX: ch };
    }
    if (roof === 'gambrel') {                                      // a barn roof: steep lower slopes, flat upper ones
      const a = D * 0.33, hk = 1.9, R = H + hk + 0.42 * a, s = hk / (D / 2 - a + ov);
      const ch = [[zf + ov, H], [zc + a, H + hk], [zc, R], [zc - a, H + hk], [zb - ov, H]];
      prismX(ch, mx, W, 'roof_pitch', { name: 'gambrel roof' });
      return { R, front: (z) => (z > zc + a ? H + s * (zf + ov - z) : H + hk + 0.42 * (zc + a - z)), zr: zc, chainX: ch };
    }
    if (roof === 'salt') {                                         // saltbox: short front slope, a long catslide over the lean-to
      const zr = zf - saltFront * 0.42, R = H + pitch * (zf + ov - zr);
      const sb = (R - Hb) / (zr - (zb - ov)), ye = R - sb * (zr - zs);
      prismX([[zf + ov, H], [zr, R], [zs, ye], [zs, H]], mx, W, 'roof_pitch', { name: 'roof' });
      prismX([[zs, ye], [zb - ov, Hb], [zs, Hb]], mx, W, 'roof_pitch', { name: 'catslide' });
      return { R, front: (z) => H + pitch * (zf + ov - z), zr, chainX: [[zf + ov, H], [zr, R], [zb - ov, Hb]] };
    }
    if (roof === 'gable_z') {
      const R = H + pitch * (W / 2 + ov), ch = [[mx - W / 2 - ov, H], [mx, R], [mx + W / 2 + ov, H]];
      prismZ(ch, zc, D, 'roof_pitch', { name: 'roof' });
      return { R, front: null, chainZ: ch };
    }
    if (roof === 'hip' || roof === 'pyr') {
      const pyr = roof === 'pyr' || Math.abs(W - D) < 1.2, R = H + pitch * (Math.min(W, D) / 2 + ov);
      k.frustum([mx, H, zc], [W + 2 * ov, R - H, D + 2 * ov], pyr ? [0, 0] : [Math.max(0, W - D), Math.max(0, D - W)], 'roof_pitch', { name: pyr ? 'pyramid roof' : 'hip roof' });
      return { R, front: (z) => H + pitch * (zf + ov - z), zr: zc, hip: true };
    }
    if (roof === 'flat') {
      k.box([mx, H, zc], [W + 0.6, 0.32, D + 0.6], 'trim', { name: 'flat roof', solid: false });
      return { R: H + 0.32, flat: true };
    }
    // shed: a wall-coloured wedge rising to the front (a clerestory) or to the back, a thin slab on it
    const up = life.seed % 2 ? 1 : -1, rise = Math.max(0.9, Math.round(pitch * D * 10) / 10);
    k.wedge([mx, H, zc], [W, rise, D], 'wall_a', { name: 'clerestory', high: up > 0 ? '+z' : '-z' });
    const yAt = (z) => H + rise * (up > 0 ? (z - zb) / D : (zf - z) / D);
    prismX([[zf + ov, yAt(zf + ov)], [zf + ov, yAt(zf + ov) + 0.24], [zb - ov, yAt(zb - ov) + 0.24], [zb - ov, yAt(zb - ov)]], mx, W + 0.5, 'roof_flat', { name: 'shed roof' });
    if (up > 0) k.panel(body, '+z', { x: 0, y: H + 0.2, w: W - 1.2, h: rise - 0.45 }, 'glass_dark', { proud: 0.06, flat: k.lod >= 1, name: 'clerestory glass' });
    return { R: H + rise + 0.24, shed: up };
  }
  const gableSlot = tone === 'gable' || tone === 'timber' ? 'wall_b' : 'wall_a';
  if (RF.chainX) { for (const f of ['+x', '-x']) { gableEnd(body, f, RF.chainX, gableSlot); if (lean) gableEnd(lean, f, RF.chainX, 'wall_a'); } }
  if (RF.chainZ) for (const f of ['+z', '-z']) gableEnd(body, f, RF.chainZ, gableSlot);

  // ---- 5. the front wing (an L with a cross gable) or an entry vestibule ----
  let wingBox = null, WI = null;
  if (wing) {
    const vest = wing === 'vest', ww = vest ? 2.6 : Math.max(3.6, Math.min(5.4, Math.round(W * 0.42)));
    const proj = vest ? Math.min(1.6, fz - stoopNeed) : porch === 'corner' ? Math.max(1.2, fz - run) : fz - 0.05;
    const wx = vest ? mx + (asym ? sgn * Math.max(0, W / 2 - ww / 2 - 1.2) : 0) : mx + sgn * (W / 2 - ww / 2);
    const wst = vest ? 1 : storeys, Hw = (vest ? raise + 2.75 : raise + wst * FH) - 0.12;
    wingBox = k.box([wx, 0, zf + proj / 2], [ww, Hw, proj], 'wall_a', { name: vest ? 'vestibule' : 'wing', skip: ['+y', '-z'] });
    const wpitch = style === 'tudor' || vest ? Math.max(pitch, 1.15) : pitch;
    const Rw = Math.min(Hw + wpitch * (ww / 2 + ov), RF.R - 0.35);
    const back = RF.front ? Math.min(zf - 0.3, Math.max(RF.zr ?? zc, RF.zAt(Rw) - 0.4)) : zf - 1;
    const zEnd = zf + proj, len = zEnd - back;
    if (style === 'bungalow') {
      k.frustum([wx, Hw, zEnd - len / 2 + ov / 2], [ww + 2 * ov, Rw - Hw, len + ov], [0, Math.max(0.2, len + ov - ww - 2 * ov)], 'roof_pitch', { name: 'wing roof' });
    } else {
      const ch = [[wx - ww / 2 - ov, Hw], [wx, Rw], [wx + ww / 2 + ov, Hw]];
      prismZ(ch, zEnd - len / 2, len, 'roof_pitch', { name: 'wing roof', skip: ['-z'] });
      gableEnd(wingBox, '+z', ch, tone === 'none' ? 'wall_a' : 'wall_b');
    }
    WI = { x0: wx - ww / 2, x1: wx + ww / 2, proj, Hw, Rw, wx, ww, wst, vest };
  }

  // ---- 6. the side part: garage, lower wing, sunroom, carport, a stepped second block, a split level ----
  let sideBox = null, sideTop = 0;
  if (side) {
    const sx = sideSgn * (w / 2 - sw / 2), set = side === 'step' ? (life.seed % 3 === 0 ? -1.4 : 1.0) : side === 'split' ? 0.6 : side === 'carport' ? 0 : -0.8;
    const sf = Math.min(d / 2 - 0.1, zf + set), sbk = side === 'step' || side === 'split' ? zb + Math.max(0, set) * 0.6 : zb + 0.6, sd = sf - sbk, scz = (sf + sbk) / 2;
    const raiseS = side === 'split' ? raise + FH / 2 : raise;
    const Hs = side === 'garage' ? Math.max(2.6, Math.min(3.0, H - 0.15)) : side === 'carport' ? 2.55 : side === 'split' ? raiseS + 2 * FH : side === 'step' ? raise + (storeys === 2 ? FH : FH + 0.9) : raise + 2.65;
    sideTop = Hs + 0.3;
    if (side === 'carport') {
      k.box([sx, Hs, scz], [sw + 0.3, 0.22, sd + 0.4], 'trim', { name: 'carport roof', solid: false });
      for (const zz of [sbk + 0.3, sf - 0.3]) k.box([sx + sideSgn * (sw / 2 - 0.15), 0, zz], [0.14, Hs, 0.14], 'metal_dark', { lod: 1, solid: false, name: 'carport post' });
    } else {
      sideBox = k.box([sx, 0, scz], [sw, Hs, sd], side === 'sun' ? 'wall_b' : 'wall_a', { name: side, skip: ['+y'] });
      const sroof = C.sideRoof === 'flat' || style === 'modern' || side === 'sun' ? 'flat' : side === 'split' ? 'gable_z' : RF.hip ? 'hip' : 'gable_x';
      const inner = sx - sideSgn * (sw / 2 + 1.0), outer = sx + sideSgn * sw / 2, lenX = Math.abs(outer - inner), cxr = (outer + inner) / 2;
      if (sroof === 'flat') k.box([sx + sideSgn * 0.15, Hs, scz], [sw + 0.3, 0.3, sd + 0.5], 'trim', { name: 'side roof', solid: false });
      else if (sroof === 'gable_z') {
        const sp = Math.max(0.5, pitch), ch = [[sx - sw / 2 - 0.3, Hs], [sx, Hs + sp * (sw / 2 + 0.3)], [sx + sw / 2 + 0.3, Hs]];
        prismZ(ch, scz, sd, 'roof_pitch', { name: 'side roof' });
        gableEnd(sideBox, '+z', ch, 'wall_b'); gableEnd(sideBox, '-z', ch, 'wall_b');
        sideTop = ch[1][1];
      } else if (sroof === 'hip') {
        const rs = Math.max(0.6, Math.min(RF.R - 0.5 - Hs, pitch * (sd / 2 + 0.4)));
        k.frustum([cxr + sideSgn * 0.2, Hs, scz], [lenX + 0.4, rs, sd + 0.8], [Math.max(0.2, lenX - sd), 0], 'roof_pitch', { name: 'side roof' });
        sideTop = Hs + rs;
      } else {
        const rs = Math.max(0.6, Math.min(RF.R - 0.5 - Hs, Math.max(0.35, pitch) * (sd / 2 + 0.35))), ch = [[sf + 0.35, Hs], [scz, Hs + rs], [sbk - 0.35, Hs]];
        prismX(ch, cxr, lenX, 'roof_pitch', { name: 'side roof', skip: [sideSgn > 0 ? '-x' : '+x'] });
        gableEnd(sideBox, sideSgn > 0 ? '+x' : '-x', ch, 'wall_a');
        sideTop = Hs + rs;
      }
    }
  }

  // ---- 7. the front wall: free stretch, door ----
  const frontW = { x0: -W / 2, x1: W / 2 };                       // body-local free stretch of the front wall
  if (WI && !WI.vest) { if (sgn > 0) frontW.x1 = WI.x0 - mx; else frontW.x0 = WI.x1 - mx; }
  if (turret && frontW.x1 - frontW.x0 < 6.2) turret = false;
  if (turret) { if (sgn > 0) frontW.x0 += 2.9; else frontW.x1 -= 2.9; }
  let doorX;                                                       // body-local
  if (WI && WI.vest) doorX = WI.wx - mx;
  else if (WI) doorX = sgn > 0 ? frontW.x1 - 1.1 : frontW.x0 + 1.1;
  else if (!asym) doorX = (frontW.x0 + frontW.x1) / 2;
  else doorX = sgn > 0 ? frontW.x1 - 1.3 : frontW.x0 + 1.3;
  const doorW = style === 'modern' ? 1.1 : 1.0, doorH = 2.15;
  const doorBox = WI && WI.vest ? wingBox : body, doorLx = WI && WI.vest ? 0 : doorX, doorZ = doorBox.at[2] + doorBox.size[2] / 2;
  if (style === 'tudor') {
    if (k.lod === 0) k.arch(doorBox, '+z', { x: doorLx, y: raise, w: doorW + 0.24, h: doorH + 0.14 }, 'trim', { proud: 0.03, lod: 0 });
    const dp = k.arch(doorBox, '+z', { x: doorLx, y: raise, w: doorW, h: doorH }, doorSlot, { proud: 0.06 });
    if (dp) dp.kind = 'door';
  } else {
    if (k.lod === 0) k.panel(doorBox, '+z', { x: doorLx, y: raise, w: doorW + 0.24, h: doorH + 0.12 }, 'trim', { proud: 0.03, lod: 0, skip: ['-y'] });
    const dp = k.panel(doorBox, '+z', { x: doorLx, y: raise, w: doorW, h: doorH }, doorSlot, { proud: 0.06, flat: k.lod >= 1, skip: ['-y'] });
    if (dp) dp.kind = 'door';
    if (style === 'modern' && k.lod === 0) k.panel(doorBox, '+z', { x: doorLx + (doorW / 2 + 0.32) * (doorX > 0 ? -1 : 1), y: raise, w: 0.4, h: doorH }, 'glass', { proud: 0.05, lod: 0, skip: ['-y'] });
  }
  k.anchor('entrance', [mx + doorX, raise, doorZ + 0.9], 0, { door: [doorW, doorH] });

  // ---- 8. turret (victorian): a round tower on the front corner with a cone ----
  if (turret) {
    const tr = 1.35, tx = mx - sgn * (W / 2 - tr + 0.15), tz = Math.min(zf + 0.25, d / 2 - tr - 0.25), th = H + 0.9;
    const seg = k.lod === 2 ? 6 : k.lod === 1 ? 8 : 12;
    k.cyl([tx, 0, tz], tr, th, 'wall_b', { seg, name: 'turret' });
    k.cyl([tx, th, tz], tr + 0.25, Math.max(2.8, RF.R - th + 1.4), 'roof_pitch', { seg, rTop: 0.04, name: 'turret cone' });
    for (let r = 0; r < storeys; r++) k.box([tx, raise + r * FH + 0.8, tz + tr - 0.08], [0.7, 1.5, 0.2], 'glass', { lod: 1, solid: false, name: 'turret window' });
    if (k.lod === 0) k.cyl([tx, raise + storeys * FH - 0.1, tz], tr + 0.04, 0.14, 'trim', { lod: 0, seg, name: 'turret band' });
  }

  // ---- 9. porch / stoop / portico / canopy (computed before the windows so the bay can keep clear of it) ----
  let porchSpan = null;
  if (PORCHES.includes(porch)) {
    if (porch === 'full') porchSpan = [frontW.x0 + 0.2, frontW.x1 - 0.2];
    else if (porch === 'corner') porchSpan = sgn > 0 ? [frontW.x0 + 0.2, frontW.x1 - 0.04] : [frontW.x0 + 0.04, frontW.x1 - 0.2];
    else {
      const half = Math.max(3.0, (frontW.x1 - frontW.x0) * 0.5);
      const x0 = Math.max(frontW.x0 + 0.2, Math.min(doorX - 1.0, frontW.x1 - 0.2 - half));
      porchSpan = [x0, Math.min(frontW.x1 - 0.2, x0 + half)];
    }
  }
  let bayX = null;
  if (C.bay && !WI && porch !== 'full') {                        // a box bay on the ground floor, at the end away from the door
    const cand = [frontW.x0 + 1.5, frontW.x1 - 1.5].sort((a, b) => Math.abs(b - doorX) - Math.abs(a - doorX))[0];
    const clearDoor = Math.abs(cand - doorX) > 1.2 + 1.0 + (porch === 'stoop' ? run + 0.2 : 0);
    const clearPorch = !porchSpan || cand + 1.3 < porchSpan[0] || cand - 1.3 > porchSpan[1];
    if (clearDoor && clearPorch && fz >= 0.9) bayX = cand;
  }

  // ---- 10. windows: front, wing, sides, back ----
  const chim = planChimney();
  const front = (box, x0, x1, row, sp, opt = {}) => {
    const span = x1 - x0, per = sp.w + (shutters && !opt.noShut ? 1.35 : 0.9);
    const n = Math.max(0, Math.min(opt.max || 9, Math.floor((span - 0.5) / (per + 0.4))));
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * span / n;
      if (row === 0 && Math.abs(x - doorX) < sp.w / 2 + doorW / 2 + (shutters ? 0.75 : 0.4)) continue;
      if (chim.face === '+z' && Math.abs(x - chim.u) < sp.w / 2 + 0.9) continue;
      win(box, '+z', x - (box.at[0] - mx), raise + row * FH + sp.sill, sp, opt);
    }
  };
  const g0 = bayX != null && bayX < doorX ? bayX + 1.4 : frontW.x0, g1 = bayX != null && bayX > doorX ? bayX - 1.4 : frontW.x1;
  if (style === 'modern') {
    front(body, g0, g1, 0, W0 === WIN.ribbon ? WIN.big : W0, { max: 3, noShut: true });
    if (storeys === 2) front(body, frontW.x0, frontW.x1, 1, W0 === WIN.big ? WIN.square : WIN.ribbon, { max: 2, noShut: true });
  } else {
    front(body, g0, g1, 0, W0);
    if (storeys === 2) front(body, frontW.x0, frontW.x1, 1, W0 === WIN.wide ? WIN.pair : W0);
  }
  if (bayX != null) {
    const bw = 2.4, by = raise * 0.5 + 0.05, bz = zf + 0.36;
    const bay = k.box([mx + bayX, by, bz], [bw, raise + 2.25 - by, 0.7], 'wall_b', { lod: 1, solid: false, name: 'bay', skip: ['-z'] });
    k.panel(bay, '+z', { x: 0, y: raise - by + 0.75, w: 1.5, h: 1.35 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
    for (const f of ['+x', '-x']) k.panel(bay, f, { x: 0, y: raise - by + 0.75, w: 0.36, h: 1.35 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
    k.frustum([mx + bayX, raise + 2.25, bz + 0.05], [bw + 0.3, 0.5, 0.95], [bw - 0.5, 0.2], 'roof_pitch', { lod: 1, name: 'bay roof' });
  }
  if (WI && !WI.vest) {                                           // the wing's front: a window per floor + an attic window
    const sp = W0.w > 1.8 ? WIN.pair : W0;
    for (let r = 0; r < WI.wst; r++) win(wingBox, '+z', 0, raise + r * FH + sp.sill, sp, { noShut: WI.ww < sp.w + 2.2 });
    if (WI.Rw - WI.Hw > 2.0) win(wingBox, '+z', 0, WI.Hw + 0.2, WIN.small, { noShut: true, noSill: true, lift: 0.04 });
  }
  if (WI && WI.vest && k.lod === 0) k.panel(wingBox, '+z', { x: 0, y: raise + doorH + 0.35, w: 0.45, h: 0.45 }, 'glass', { proud: 0.08, lod: 0 });
  for (const f of ['+x', '-x']) {                                  // the sides: a few windows, more on a corner's street side
    const street = corner && f === '+x', sp = street ? (W0.w > 1.8 ? WIN.pair : W0) : WIN.std;
    const tSide = turret && f === (sgn > 0 ? '-x' : '+x'), len = zf - bodyBack - (tSide ? 2.8 : 0), off = tSide ? (f === '+x' ? 1.4 : -1.4) : 0;
    const n = Math.max(1, Math.min(street ? 4 : 2, Math.floor(len / (street ? 2.7 : 3.6))));
    for (let r = 0; r < storeys; r++) {
      if (f === sideFace && !(r === 1 && sideTop < raise + FH + 0.6)) continue;
      for (let i = 0; i < n; i++) {
        if (!street && r === 0 && n > 1 && i === (life.seed + (f === '+x' ? 1 : 0)) % 2) continue;
        const u = -len / 2 + (i + 0.5) * len / n + off;
        if (chim.face === f && Math.abs(u - chim.u) < sp.w / 2 + 0.85) continue;
        win(body, f, u, raise + r * FH + sp.sill, sp, { noShut: !street, noSill: true });
      }
    }
    if (street && RF.chainX && chim.face !== f && RF.R - H > 2.0) win(body, f, 0, H + 0.3, WIN.small, { noShut: true, noSill: true, lift: 0.04 });
    if (lean && f !== sideFace) win(lean, f, 0, raise + WIN.std.sill, WIN.std, { noShut: true, noSill: true });
  }
  const bx = Math.max(-W / 2 + 1.5, Math.min(W / 2 - 1.5, -doorX * 0.6));   // back door: '-z' face, u = −x
  {
    const len = W - 0.8, n = Math.max(2, Math.min(4, Math.floor(len / 2.8)));
    for (let r = 0; r < (lean ? 1 : storeys); r++) for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * len / n;
      if (r === 0 && Math.abs(u - bx) < 1.25) continue;
      win(rear, '-z', u, raise + r * FH + WIN.std.sill, r === 0 && i === n - 1 && style !== 'modern' ? WIN.small : WIN.std, { noShut: true, noSill: true });
    }
  }
  if (k.lod === 0) k.panel(rear, '-z', { x: bx, y: raise, w: 1.14, h: 2.18 }, 'trim', { proud: 0.03, lod: 0, skip: ['-y'] });
  const rdp = k.panel(rear, '-z', { x: bx, y: raise, w: 0.9, h: 2.1 }, 'door', { proud: 0.06, flat: k.lod >= 1, skip: ['-y'] });
  if (rdp) rdp.kind = 'door';
  const bz = rear.at[2] - rear.size[2] / 2, bwx = mx - bx, bdir = bwx > mx ? -1 : 1;
  k.anchor('back_door', [bwx, raise, bz - 0.9], 180, { door: [0.9, 2.1] });
  if (raise > 0.2) {                                              // a back landing with steps along the wall
    k.box([bwx, 0, bz - 0.47], [1.3, raise, 0.86], 'concrete', { lod: 1, solid: false, name: 'back stoop', skip: ['+z'] });
    k.steps([bwx + bdir * (0.65 + run / 2), 0, bz - 0.45], [run, raise, 0.8], 'concrete', { high: bdir > 0 ? '-x' : '+x', risers: nRise - 1, lod: 1 });
  }

  // ---- 11. porch / portico / canopy / stoop: drawn ----
  if (porchSpan) {
    const [x0, x1] = porchSpan, pdz = porch === 'corner' ? WI.proj - 0.04 : pd, pw = x1 - x0, pcx = mx + (x0 + x1) / 2, z0 = zf + 0.04;
    k.box([pcx, 0, z0 + pdz / 2], [pw, raise, pdz], deckSlot, { lod: 1, solid: false, name: 'porch deck', skip: porch === 'corner' ? ['-z', sgn > 0 ? '+x' : '-x'] : ['-z'] });
    if (raise > 0.2) k.steps([mx + doorX, 0, z0 + pdz + run / 2], [1.5, raise, run], 'concrete', { high: '-z', risers: nRise - 1, lod: 1 });
    const beam = raise + 2.3, top1 = storeys === 1 ? H - 0.06 : raise + FH - 0.25;
    const prise = Math.max(0.3, Math.min(0.75, top1 - beam - 0.22)), pz = z0 + (pdz + 0.25) / 2;
    const proofK = porch === 'corner' && porchRoof === 'gable' ? 'shed' : porchRoof;
    k.box([pcx, beam, z0 + pdz - 0.13], [pw + 0.1, 0.22, 0.24], 'trim', { lod: 1, solid: false, name: 'porch beam' });
    if (proofK === 'gable') {                                    // a gabled porch roof breaking the main eave (craftsman)
      const pr = Math.max(0.6, Math.min(RF.R - beam - 0.6, 0.62 * (pw / 2 + 0.3))), yb = beam + 0.22;
      const ch = [[pcx - pw / 2 - 0.3, yb], [pcx, yb + pr], [pcx + pw / 2 + 0.3, yb]];
      const back = RF.front ? Math.min(zf - 0.3, Math.max(RF.zr ?? zc, RF.zAt(yb + pr) - 0.3)) : zf - 0.4, zEnd = z0 + pdz + 0.25;
      prismZ(ch, (zEnd + back) / 2, zEnd - back, 'roof_pitch', { lod: 1, name: 'porch roof', skip: ['-z'] });
      if (pr > 0.7) k.profile([pcx, 0, zEnd + 0.03], [[-pw / 2 + 0.1, yb + 0.06], [pw / 2 - 0.1, yb + 0.06], [0, yb + pr - 0.22]], 0.04, tone === 'upper' ? 'wall_a' : 'wall_b', { lod: 1, name: 'porch gable', skip: ['-z'] });
    } else if (proofK === 'hip') {
      k.frustum([pcx, beam + 0.22, pz], [pw + 0.3, prise, pdz + 0.25], [Math.max(0.2, pw - pdz), Math.max(0.1, pdz * 0.2)], 'roof_pitch', { lod: 1, name: 'porch roof' });
    } else {
      k.wedge([pcx, beam + 0.22, pz], [pw + 0.3, prise, pdz + 0.25], 'roof_pitch', { lod: 1, name: 'porch roof' });
    }
    const nPost = Math.max(2, Math.round(pw / 2.6) + 1), zP = z0 + pdz - 0.18, postX = [];
    for (let i = 0; i < nPost; i++) {
      const x = mx + x0 + 0.18 + i * (pw - 0.36) / (nPost - 1);
      if (i > 0 && i < nPost - 1 && Math.abs(x - (mx + doorX)) < 0.95) continue;
      column(x, zP, raise, beam); postX.push(x);
    }
    if (k.lod === 0 && raise >= 0.45) {                           // a rail with balusters, open at the steps
      for (const [a, b] of [[x0 + 0.3, doorX - 0.85], [doorX + 0.85, x1 - 0.3]]) {
        if (b - a < 0.6) continue;
        const brokenRail = dmg >= 2 && d01(`rail:${a}`) < 0.55;
        if (brokenRail) {
          k.limb([mx + a, raise + 0.88, zP], [mx + b, raise + 0.72, zP], 0.045, 'wood', { lod: 0, seg: 4, name: 'porch rail' });
        } else {
          k.box([mx + (a + b) / 2, raise + 0.86, zP], [b - a, 0.07, 0.09], 'trim', { lod: 0, solid: false, name: 'porch rail' });
        }
        const nb = Math.floor((b - a) / 0.45);
        for (let j = 1; j < nb; j++) {
          if (brokenRail && d01(`bal:${j}`) < 0.45) continue;
          if (!postX.some((q) => Math.abs(q - (mx + a + j * (b - a) / nb)) < 0.34)) k.box([mx + a + j * (b - a) / nb, raise + 0.012, zP], [0.05, 0.848, 0.05], 'trim', { lod: 0, solid: false, name: 'baluster', skip: ['+y'] });
        }
      }
    }
    const benchX = doorX > (x0 + x1) / 2 ? x0 + 1.3 : x1 - 1.3;
    if (life.bench && pw > 3.6 && Math.abs(benchX - doorX) > 1.7) k.place('street_kit', [mx + benchX, raise, z0 + 0.45], { piece: 'bench' }, 0);
  } else if (porch === 'portico') {                               // a little temple porch: two columns and a pediment
    const pdz = Math.min(1.6, fz - run - 0.08), z0 = zf + 0.04, pw = 2.3, px = mx + doorX;
    k.box([px, 0, z0 + pdz / 2], [pw, raise, pdz], 'concrete', { lod: 1, solid: false, name: 'portico floor', skip: ['-z'] });
    if (raise > 0.2) k.steps([px, 0, z0 + pdz + run / 2], [1.5, raise, run], 'concrete', { high: '-z', risers: nRise - 1, lod: 1 });
    const beam = Math.min(raise + 2.45, H - 0.45);
    for (const s of [-1, 1]) column(px + s * (pw / 2 - 0.2), z0 + pdz - 0.2, raise, beam);
    const ch = [[px - pw / 2 - 0.15, beam], [px, beam + 0.75], [px + pw / 2 + 0.15, beam]];
    prismZ(ch, z0 + (pdz + 0.15) / 2, pdz + 0.15, 'roof_pitch', { lod: 1, name: 'portico roof', skip: ['-z'] });
    k.profile([px, 0, z0 + pdz + 0.18], [[-pw / 2 + 0.1, beam + 0.08], [pw / 2 - 0.1, beam + 0.08], [0, beam + 0.58]], 0.04, 'trim', { lod: 1, name: 'pediment', skip: ['-z'] });
  } else if (porch === 'canopy') {                                // modern: a slab canopy and one low step
    k.box([mx + doorX, raise + 2.45, zf + 0.75], [2.4, 0.16, 1.5], 'trim', { lod: 1, solid: false, name: 'canopy', skip: ['-z'] });
    k.box([mx + doorX, 0, zf + 0.5], [2.0, raise, 0.92], 'concrete', { lod: 1, solid: false, name: 'entry step', skip: ['-z'] });
  } else {                                                          // stoop: a landing, steps, a hood over the door
    const z0 = doorZ + 0.04, land = 1.04, lw = 1.7, px = mx + doorX;
    k.box([px, 0, z0 + land / 2], [lw, Math.max(0.15, raise), land], 'concrete', { lod: 1, solid: false, name: 'stoop', skip: ['-z'] });
    if (raise > 0.2) {
      if (d / 2 - (z0 + land) >= run - 0.05) k.steps([px, 0, z0 + land + run / 2], [1.3, raise, run], 'concrete', { high: '-z', risers: nRise - 1, lod: 1 });
      else {                                                       // no room in front: the steps run along the wall
        const sx = doorX - frontW.x0 > frontW.x1 - doorX ? -1 : 1;
        k.steps([px + sx * (lw / 2 + run / 2), 0, z0 + 0.55], [run, raise, 1.0], 'concrete', { high: sx > 0 ? '-x' : '+x', risers: nRise - 1, lod: 1 });
      }
    }
    const hood = C.hood || 'none', hy = raise + doorH + 0.32;
    if (hood === 'gable') prismZ([[px - 0.95, hy], [px, hy + 0.6], [px + 0.95, hy]], z0 + 0.4, 0.84, 'roof_pitch', { lod: 1, name: 'door hood', skip: ['-z'] });
    else if (hood === 'shed') k.wedge([px, hy, z0 + 0.45], [2.0, 0.4, 0.9], 'roof_pitch', { lod: 1, name: 'door hood' });
    else if (hood === 'flat') k.box([px, hy, z0 + 0.5], [2.2, 0.14, 1.0], 'trim', { lod: 1, solid: false, name: 'door hood', skip: ['-z'] });
    if (hood !== 'none' && k.lod === 0) for (const s of [-1, 1]) k.box([px + s * 0.8, hy - 0.42, z0 + 0.06], [0.08, 0.42, 0.08], 'trim', { lod: 0, solid: false, name: 'bracket' });
  }

  // ---- 12. the side part's own face: garage door, sunroom glass, windows ----
  if (sideBox) {
    const fr = sideBox.size[0], outF = sideSgn > 0 ? '+x' : '-x';
    if (side === 'garage') {
      const gw = fr > 5 ? 4.6 : 2.6;
      k.panel(sideBox, '+z', { x: 0, y: 0, w: gw, h: 2.2 }, garageSlot, { proud: 0.06, flat: k.lod >= 1, skip: ['-y'] });
      if (k.lod === 0) for (let i = 1; i < 4; i++) k.panel(sideBox, '+z', { x: 0, y: i * 0.55 - 0.03, w: gw - 0.1, h: 0.06 }, 'metal_dark', { proud: 0.09, lod: 0 });
      k.panel(sideBox, outF, { x: 0, y: 1.0, w: 0.9, h: 1.0 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
    } else if (side === 'sun') {
      k.panel(sideBox, '+z', { x: 0, y: raise + 0.7, w: fr - 0.6, h: 1.6 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
      k.panel(sideBox, outF, { x: 0, y: raise + 0.7, w: sideBox.size[2] - 0.8, h: 1.6 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
    } else {
      const lr = side === 'split' ? 2 : 1, y0 = side === 'split' ? raise + FH / 2 : raise;
      for (let r = 0; r < lr; r++) {
        const s2 = style === 'modern' ? (fr > 3.4 && r === 0 ? WIN.big : WIN.square) : W0.w < fr - 1.2 ? W0 : WIN.std;
        win(sideBox, '+z', 0, y0 + r * FH + s2.sill, s2, { noShut: true, noSill: true });
        win(sideBox, outF, 0, y0 + r * FH + 0.85, WIN.std, { noShut: true, noSill: true });
      }
    }
    k.panel(sideBox, '-z', { x: 0, y: (side === 'garage' ? 0 : raise) + 1.0, w: 0.9, h: 1.0 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
  }

  // ---- 13. siding tones, plinth, half-timber, modern cladding ----
  const wingSpan = WI && !WI.vest ? (sgn > 0 ? [-W / 2, WI.x0 - mx - 0.04] : [WI.x1 - mx + 0.04, W / 2]) : null;
  plinth(body, ['+z', '+x', '-x', lean ? null : '-z'].filter((f) => f && f !== sideFace), wingSpan, 0.04, lean ? 0 : 0.04);
  if (lean) plinth(lean, ['+x', '-x', '-z'].filter((f) => f !== sideFace), null, 0, 0.04);
  if (WI && !WI.vest) plinth(wingBox, ['+z', '+x', '-x'], null, 0.04, -0.04);
  if (tone === 'upper' && storeys === 2) for (const f of ['+z', '+x', '-x', '-z']) {
    if (f === sideFace || (lean && f === '-z')) continue;
    const L = f[1] === 'z' ? W : zf - bodyBack + 0.04;
    k.panel(body, f, { x: 0, y: raise + FH - 0.02, w: L, h: FH + 0.02 }, 'wall_b', { proud: 0.02, flat: k.lod >= 1, name: 'upper siding' });
  }
  if (tone === 'timber' && k.lod <= 1) {                         // half-timber: posts across the upper wall of the front gable
    const box = WI && !WI.vest ? wingBox : body, bx0 = box === wingBox ? -WI.ww / 2 : frontW.x0, bx1 = box === wingBox ? WI.ww / 2 : frontW.x1;
    const yb = (box === wingBox ? raise + FH : storeys === 2 ? raise + FH : raise + 2.35), top = (box === wingBox ? WI.Hw : H) - 0.06;
    if (top - yb > 0.6) {
      for (let i = 0; i <= 4; i++) k.panel(box, '+z', { x: bx0 + 0.2 + i * (bx1 - bx0 - 0.4) / 4, y: yb, w: 0.14, h: top - yb }, 'trim', { proud: 0.045, flat: k.lod >= 1, name: 'timber' });
      k.panel(box, '+z', { x: (bx0 + bx1) / 2, y: yb - 0.08, w: bx1 - bx0 - 0.1, h: 0.16 }, 'trim', { proud: 0.065, flat: k.lod >= 1, name: 'timber rail' });
    }
  }
  if (tone === 'clad' && k.lod <= 1) {                            // a vertical board panel beside the door (modern / ranch)
    const cx = doorX > (frontW.x0 + frontW.x1) / 2 ? doorX - doorW / 2 - 0.85 : doorX + doorW / 2 + 0.85;
    if (cx - 0.6 > frontW.x0 && cx + 0.6 < frontW.x1) k.panel(body, '+z', { x: cx, y: raise + 0.05, w: 1.1, h: storeys * FH - 0.2 }, 'wood', { proud: 0.02, flat: k.lod >= 1, name: 'cladding' });
  }

  // ---- 14. dormers: 1.5 storeys under a one-storey roof ----
  if (dormer !== 'none' && dormer !== 'hip' && RF.front && !RF.hip && storeys === 1 && (S.dormAlways || pitch >= 0.75) && RF.R - H > 2.4) {
    const span = (WI && !WI.vest ? (sgn > 0 ? WI.x0 - mx + W / 2 : W / 2 - (WI.x1 - mx)) - 0.6 : W) - 1.0;
    const x0 = WI && !WI.vest ? (sgn > 0 ? -W / 2 + 0.5 : WI.x1 - mx + 0.6) : -W / 2 + 0.5;
    const zdf = zf - 0.25, yd = RF.front(zdf) - 0.04, wall = tone === 'gable' ? 'wall_b' : 'wall_a';
    if (dormer === 'shed' && span > 2.6) {
      const dw = Math.min(span, Math.max(2.6, W * 0.5)), dh = Math.min(1.7, RF.R - yd - 0.7), cx = mx + x0 + span / 2;
      const zj = (RF.zr ?? zc) + 0.25, yj = RF.front(zj) - 0.24, zIn = RF.zAt(yd + dh), m = (yj - yd - dh) / (zdf - zj);
      if (dh > 1.2 && zIn < zdf - 0.3 && m > 0.05) {
        const db = k.box([cx, yd, (zdf + zIn - 0.2) / 2], [dw, dh, zdf - zIn + 0.2], wall, { lod: 1, solid: false, name: 'shed dormer', skip: ['-y', '+y', '-z'] });
        k.wedge([cx, yd + dh, (zdf + zj) / 2], [dw, yj - yd - dh, zdf - zj], wall, { lod: 1, name: 'dormer cheek', high: '-z' });
        prismX([[zdf + 0.3, yd + dh - m * 0.3], [zdf + 0.3, yd + dh - m * 0.3 + 0.18], [zj, yj + 0.18], [zj, yj]], cx, dw + 0.3, 'roof_pitch', { lod: 1, name: 'dormer roof' });
        const nw = Math.max(2, Math.round(dw / 1.5));
        for (let i = 0; i < nw; i++) k.panel(db, '+z', { x: -dw / 2 + (i + 0.5) * dw / nw, y: 0.3, w: Math.min(1.0, dw / nw - 0.35), h: dh - 0.6 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
      }
    } else if (dormer === 'gable') {
      const n = Math.max(1, Math.min(3, Math.floor(span / 3.0))), dw = 1.5, dh = Math.min(1.8, RF.R - yd - 1.1);
      if (dh > 1.25) for (let i = 0; i < n; i++) {
        const cx = mx + x0 + (i + 0.5) * span / n, zIn = RF.zAt(yd + dh + 0.6), dd = zdf - zIn + 0.2;
        if (dd <= 0.4 || Math.abs(cx - (mx + chim.ridgeX)) < 1.2 && chim.face === 'ridge') continue;
        const db = k.box([cx, yd, zdf - dd / 2], [dw, dh, dd], wall, { lod: 1, solid: false, name: 'dormer', skip: ['-y', '+y', '-z'] });
        prismZ([[cx - dw / 2 - 0.18, yd + dh], [cx, yd + dh + 0.72], [cx + dw / 2 + 0.18, yd + dh]], zdf + 0.15 - (dd + 0.15) / 2, dd + 0.15, 'roof_pitch', { lod: 1, name: 'dormer roof', skip: ['-z'] });
        k.panel(db, '+z', { x: 0, y: 0.3, w: 0.85, h: dh - 0.55 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
      }
    }
  }
  if (dormer === 'hip' && RF.hip) {                               // the foursquare's hipped dormer on the front slope
    const zdf = zf - 0.1, yd = RF.front(zdf) - 0.04, dh = 1.3, dw = 2.2;
    if (RF.R - yd > dh + 0.9) {
      const dd = zdf - RF.zAt(yd + dh + 0.5) + 0.2;
      const db = k.box([mx, yd, zdf - dd / 2], [dw, dh, dd], 'wall_a', { lod: 1, solid: false, name: 'hip dormer', skip: ['-y', '+y', '-z'] });
      k.frustum([mx, yd + dh, zdf - dd / 2 + 0.15], [dw + 0.5, 0.6, dd + 0.3], [0.4, Math.max(0.1, dd - 0.9)], 'roof_pitch', { lod: 1, name: 'dormer roof' });
      for (const s of [-1, 1]) k.panel(db, '+z', { x: s * 0.5, y: 0.3, w: 0.7, h: 0.75 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
    }
  }

  // ---- 15. chimney: an outside stack up a wall, or one through the ridge ----
  if (chim.face) {
    const chBreak = dmg >= 3 ? 0.55 : 0;
    const top = RF.R + 0.85 - chBreak;
    if (chim.face === 'ridge') {
      const cz = RF.chainZ ? zc - D * 0.2 : (RF.zr ?? zc), cx = mx + chim.ridgeX;
      k.box([cx, H - 0.3, cz], [0.75, Math.max(0.5, top - H + 0.3), 0.9], dmg >= 3 ? 'soot' : 'chimney', { lod: 1, solid: false, name: 'chimney' });
      if (k.lod === 0 && dmg < 3) k.box([cx, top, cz], [0.87, 0.14, 1.02], 'trim', { lod: 0, solid: false, name: 'chimney cap' });
    } else {
      const f = chim.face, u = chim.u, bTop = chim.bTop, out = f === '-x' ? -1 : 1;
      k.panel(body, f, { x: u, y: 0, w: 1.1, h: bTop }, style === 'tudor' ? 'wall_c' : 'chimney', { proud: 0.2, name: 'chimney breast', skip: ['-y'] });
      const at = f === '+z' ? [mx + u, bTop, zf + 0.2 - 0.35] : [mx + out * (W / 2 + 0.2 - 0.35), bTop, (zf + bodyBack) / 2 - out * u];
      const sz = f === '+z' ? [0.8, Math.max(0.4, top - bTop), 0.7] : [0.7, Math.max(0.4, top - bTop), 0.8];
      k.box(at, sz, dmg >= 3 ? 'soot' : 'chimney', { lod: 1, solid: false, name: 'chimney stack' });
      if (k.lod === 0 && dmg < 3) k.box([at[0], top, at[2]], [sz[0] + 0.12, 0.14, sz[2] + 0.12], 'trim', { lod: 0, solid: false, name: 'chimney cap' });
    }
  }
  if (dmg >= 3 && RF.front && !RF.flat && k.lod <= 1) {
    // Burn-through roof breach on pitched front slope (exposed wood rafters + soot rim)
    const rz = zf - D * 0.22, ry = RF.front(rz) + 0.02, rx = mx + (d01('rside') < 0.5 ? -1 : 1) * Math.min(1.6, W * 0.22);
    const dy = pitch * 0.65;
    k.profile([rx, 0, rz], [[-0.65, ry + dy], [0.65, ry - dy], [0.65, ry - dy + 0.14], [-0.65, ry + dy + 0.14]], Math.min(2.2, W * 0.32), 'soot', { rotY: 90, lod: 1, name: 'roof scorch' });
    if (k.lod === 0) for (let i = -1; i <= 1; i++) k.limb([rx + i * 0.45, ry + dy * 0.65, rz - 0.45], [rx + i * 0.45, ry - dy * 0.65, rz + 0.45], 0.04, 'wood', { seg: 4, lod: 0, caps: false });
  }

  // ---- 16. life on the house: flower boxes, an air unit, a dish, an aerial, shrubs, a bin, a porch light ----
  if (k.lod === 0) {
    if (life.aerial && !RF.shed) {
      const ax = RF.chainX && !RF.hip ? mx + (life.seed % 2 ? -1 : 1) * W * 0.25 : mx + (RF.flat ? W * 0.2 : 0);
      const az = RF.chainZ ? zc - D * 0.3 : RF.flat ? zc : (RF.zr ?? zc), ay = RF.flat ? RF.R : RF.R - 0.08;
      k.limb([ax, ay, az], [ax, ay + 1.6, az], 0.03, 'metal_dark', { lod: 0, seg: 4, name: 'aerial' });   // a TV aerial: mast + boom to the street
      k.limb([ax, ay + 1.6, az - 0.3], [ax, ay + 1.6, az + 1.1], 0.025, 'metal_dark', { lod: 0, seg: 4 });
      for (const [dz, l2] of [[-0.15, 0.7], [0.35, 0.55], [0.85, 0.42]]) k.limb([ax - l2 / 2, ay + 1.6, az + dz], [ax + l2 / 2, ay + 1.6, az + dz], 0.015, 'metal_dark', { lod: 0, seg: 4, caps: false });
    }
    if (life.dish) {
      const f = sideFace === '+x' ? -1 : 1, dz = bodyBack + 1.2, dy = Math.max(2.95, Math.min(H - 0.4, raise + FH + 0.6)), dx = mx + f * (W / 2 + 0.4);
      k.limb([mx + f * W / 2, dy, dz], [dx, dy, dz], 0.03, 'metal_dark', { lod: 0, seg: 4 });
      k.ball([dx + f * 0.06, dy + 0.05, dz + 0.12], 0.32, 'metal', { lod: 0, squash: [0.35, 1, 1] });
    }
    if (life.shrubs && fz > 0.9) {                                // foundation shrubs where the front has room
      const r = Math.min(0.6, (fz - 0.15) / 2 - 0.05);
      for (const x of [frontW.x0 + 0.9, frontW.x1 - 0.9]) {
        if (Math.abs(x - doorX) < 2.0 || (bayX != null && Math.abs(x - bayX) < 1.9)) continue;
        if (porchSpan && x > porchSpan[0] - 0.8 && x < porchSpan[1] + 0.8) continue;
        if (porch === 'portico' && Math.abs(x - doorX) < 2.4) continue;
        k.ball([mx + x, r * 0.85 + 0.01, zf + r + 0.1], r, 'leaf_a', { lod: 0, squash: [1.5, 0.85, 1] });
      }
    }
    if (life.boxes && style !== 'modern') for (const [x, y, ww] of frontWins) {
      k.box([x, y - 0.42, zf + 0.17], [ww + 0.1, 0.24, 0.26], 'wood', { lod: 0, solid: false, name: 'flower box' });
      k.box([x, y - 0.18, zf + 0.17], [ww - 0.05, 0.07, 0.2], 'blossom', { lod: 0, solid: false, name: 'flowers' });
    }
    if (life.ac) {                                                // a heat-pump box by the back wall, away from the back door
      const ax = mx + (bdir > 0 ? -1 : 1) * Math.min(W / 2 - 0.8, 2.6) * (bwx > mx ? 1 : -1) * -1;
      if (Math.abs(ax - bwx) > 1.6 && !(life.bin && Math.abs(ax - (bwx - bdir * 1.5)) < 1.2)) k.box([ax, 0, bz - 0.4], [0.9, 0.75, 0.55], 'metal', { lod: 0, solid: false, name: 'air unit' });
    }
    k.ball([mx + doorX + (doorX > 0 ? -1 : 1) * (doorW / 2 + 0.3), raise + 1.95, doorZ + 0.12], 0.09, 'lamp_glow', { lod: 0, name: 'porch light' });
  }
  if (life.bin && raise > 0.2) k.place('street_kit', [bwx - bdir * 1.5, 0, bz - 0.45], { piece: 'bin' }, 0);

  // ================= helpers =================
  // where the chimney goes (computed before the windows so they keep clear of it)
  function planChimney() {
    let c = chimney;
    if (RF.flat || RF.shed) c = 'none';
    if (c === 'front' && (WI && !WI.vest)) c = 'end';
    if (c === 'end' && RF.chainZ) c = 'ridge';
    if (c === 'none') return { face: null };
    if (c === 'ridge') return { face: 'ridge', ridgeX: (life.seed % 2 ? 1 : -1) * W * (RF.chainZ ? 0.0 : 0.14) };
    if (c === 'front') {
      const u = doorX > (frontW.x0 + frontW.x1) / 2 ? frontW.x0 + 1.2 : frontW.x1 - 1.2;
      if (Math.abs(u - doorX) < 1.9 || (bayX != null && Math.abs(u - bayX) < 2)) return { face: null };
      return { face: '+z', u, bTop: RF.front(zf) + 0.45 };
    }
    const f = sideFace ? (sideFace === '+x' ? '-x' : '+x') : (life.seed % 2 ? '+x' : '-x');
    if (turret && f === (sgn > 0 ? '-x' : '+x')) return { face: 'ridge', ridgeX: 0 };
    return { face: f, u: ((life.seed >> 2) % 3 - 1) * Math.min(1.2, D / 2 - 1.5), bTop: H + 0.3 };
  }
  // a roof prism whose side outline lies in the Z–Y plane (ridge along X): pts = [[z, y], …] in world z.
  // o.skip takes world faces '+x' / '-x' (the two ends)
  function prismX(pts, cx, len, slot, o = {}) {
    const zs0 = pts.map((q) => q[0]), zc0 = (Math.min(...zs0) + Math.max(...zs0)) / 2;
    const skip = (o.skip || []).map((s) => (s === '+x' ? '+z' : '-z'));   // rotY 90: local +z = world +x
    return k.profile([cx, 0, zc0], pts.map(([z, y]) => [-(z - zc0), y]), len, slot, { lod: 2, ...o, skip, rotY: 90 });
  }
  // a roof prism whose outline lies in the X–Y plane (ridge along Z): pts = [[x, y], …] in world x
  function prismZ(pts, cz, len, slot, o = {}) {
    const xs0 = pts.map((q) => q[0]), xc = (Math.min(...xs0) + Math.max(...xs0)) / 2;
    return k.profile([xc, 0, cz], pts.map(([x, y]) => [x - xc, y]), len, slot, { lod: 2, ...o });
  }
  // the wall under a roof outline on the gable face of a box: the outline lowered by a rake band, clipped to the box
  function gableEnd(box, face, chain, slot) {
    if (k.lod === 2) return;
    const [bcx, by, bcz] = box.at, [bw, bh, bd] = box.size, base = by + bh, alongX = face[1] === 'z';
    const half = (alongX ? bw : bd) / 2, sg = face === '+z' || face === '-x' ? 1 : -1, c0 = alongX ? bcx : bcz;
    const pts = chain.map(([a, y]) => [sg * (a - c0), y]).sort((a, b) => a[0] - b[0]);
    const band = 0.2, lines = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [u0, y0] = pts[i], [u1, y1] = pts[i + 1]; if (u1 - u0 < 1e-6) continue;
      const m = (y1 - y0) / (u1 - u0); lines.push([m, y0 - m * u0 - band * Math.sqrt(1 + m * m)]);
    }
    const yAt = (u) => Math.min(...lines.map(([m, b]) => m * u + b));
    const us = [-half, half];
    for (let i = 0; i + 1 < lines.length; i++) { const [m0, b0] = lines[i], [m1, b1] = lines[i + 1]; if (Math.abs(m0 - m1) > 1e-6) us.push((b1 - b0) / (m0 - m1)); }
    const top = [...new Set(us.filter((u) => u >= -half && u <= half).map((u) => Math.round(u * 1000) / 1000))].sort((a, b) => b - a).map((u) => [u, yAt(u)]);
    const out = [];                                                 // the outline right → left, clipped to y > base
    for (let i = 0; i < top.length; i++) {
      const a = top[i], b = top[i + 1];
      if (a[1] > base + 0.02) out.push(a);
      if (b && (a[1] > base + 0.02) !== (b[1] > base + 0.02)) { const t = (base - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), base]); }
    }
    if (out.length < 1 || Math.max(...out.map((q) => q[1])) - base < 0.3) return;
    const xs = out.map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs);
    const poly = [[lo, 0], [hi, 0], ...out.map(([u, y]) => [u, y - base])].map(([u, v]) => [u, v + bh]);
    const clean = poly.filter((q, i) => { const n = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > 0.02; });
    if (clean.length >= 3) k.shape(box, face, clean, slot, { proud: 0.04, name: 'gable end' });
  }
  // one window: glass, frame, glazing bars, shutters, sill (frames and bars near only)
  function win(box, face, x, y, sp, o = {}) {
    const lf = o.lift || 0;
    if (k.lod === 0) k.panel(box, face, { x, y: y - 0.08, w: sp.w + 0.16, h: sp.h + 0.16 }, style === 'modern' ? 'metal_dark' : 'trim', { proud: 0.03 + lf, lod: 0 });
    k.panel(box, face, { x, y, w: sp.w, h: sp.h }, style === 'modern' ? 'glass_dark' : 'glass', { proud: 0.06 + lf, flat: k.lod >= 1 });
    if (k.lod === 0 && (sp.bar === 'v' || sp.bar === '+')) k.panel(box, face, { x, y: y + 0.02, w: 0.07, h: sp.h - 0.04 }, 'trim', { proud: 0.085 + lf, lod: 0 });
    if (k.lod === 0 && (sp.bar === 'h' || sp.bar === '+')) k.panel(box, face, { x, y: y + sp.h * 0.55, w: sp.w - 0.04, h: 0.06 }, 'trim', { proud: 0.1 + lf, lod: 0 });
    if (shutters && !o.noShut && sp.w < 1.8) for (const s of [-1, 1]) {
      if (dmg >= 2 && d01(`sh:${face}:${x}:${y}:${s}`) < 0.28) continue;   // torn-off shutter
      k.panel(box, face, { x: x + s * (sp.w / 2 + 0.24), y, w: 0.36, h: sp.h }, dmg >= 2 && d01(`shc:${x}:${s}`) < 0.35 ? 'soot' : 'accent', { proud: 0.05, flat: k.lod >= 1 });
    }
    if (k.lod === 0 && !o.noSill && style !== 'modern') k.panel(box, face, { x, y: y - 0.15, w: sp.w + 0.3, h: 0.07 }, 'trim', { proud: 0.1, lod: 0 });
    if (face === '+z' && box === body && !o.noSill && y < raise + 1.5 && !porchCovers(x)) frontWins.push([box.at[0] + x, box.at[1] + y, sp.w]);
  }
  function porchCovers(x) { return porchSpan && x > porchSpan[0] - 0.5 && x < porchSpan[1] + 0.5; }
  // a porch column: square post, round column, or a tapered column on a pier
  function column(x, z, y0, y1) {
    if (cols === 'round') k.limb([x, y0, z], [x, y1, z], 0.11, 'trim', { lod: 1, seg: k.lod === 0 ? 8 : 5, name: 'column' });
    else if (cols === 'taper') {
      k.box([x, y0, z], [0.44, 0.95, 0.44], plinthSlot === 'wall_b' ? 'wall_c' : plinthSlot, { lod: 1, solid: false, name: 'pier' });
      k.limb([x, y0 + 0.95, z], [x, y1, z], 0.17, 'trim', { lod: 1, rEnd: 0.1, seg: k.lod === 0 ? 6 : 4, name: 'column' });
    } else k.box([x, y0, z], [0.16, y1 - y0, 0.16], 'trim', { lod: 1, solid: false, name: 'post' });
  }
  // the raised floor shows as a base band; span = [x0, x1] limits the front band; the side bands reach fe / be past the
  // front / back wall (they wrap the corners; a negative value starts them in front of the wall they butt)
  function plinth(box, faces, span, fe, be) {
    if (raise < 0.1) return;
    for (const f of faces) {
      if (f === '+z' && span) { k.panel(box, f, { x: (span[0] + span[1]) / 2, y: 0, w: span[1] - span[0], h: raise }, plinthSlot, { proud: 0.04, flat: k.lod >= 1, name: 'plinth', skip: ['-y'] }); continue; }
      const L = f[1] === 'z' ? box.size[0] : box.size[2] + fe + be, off = (fe - be) / 2, shift = f === '+x' ? -off : f === '-x' ? off : 0;
      k.panel(box, f, { x: shift, y: 0, w: L, h: raise }, plinthSlot, { proud: 0.04, flat: k.lod >= 1, name: 'plinth', skip: ['-y'] });
    }
  }
}
