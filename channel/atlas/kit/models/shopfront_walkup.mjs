// SAMPLE MODEL — the structure every model follows (docs/world-atlas-models.md).
// A shop on the ground floor with flats above: the commonest building of every downtown and commercial street.
// It is a FAMILY, not a template (owner 2026-12-09, twice: "more variety"): the seed first picks one of eight
// architectural STYLES — whole different compositions — and then, inside the style, the roof, the massing (one block,
// a lower wing, a jettied upper floor), the floor heights, the top floor, the ground floor, the shade and the sign.
// Each city has its own mix of styles (p.city), so a street of Thornwood is not a repainted street of Bellhaven.

export const meta = {
  id: 'shopfront_walkup',
  kit: 1,
  group: 'building',                 // budget class: prop | building | large | landmark
  title: 'Shopfront with flats above',
  status: 'approved',                // wip → review → approved
  author: 'claude (sample)',
  serves: ['cafe', 'restaurant', 'bakery', 'barbershop', 'pharmacy', 'clinic', 'dental_clinic', 'bar', 'bank', 'gun_store', 'gym'],
  zones: ['downtown', 'commercial', 'residential_dense'],
  // every parameter the block generator may set, with its range; the model must look right over the whole range
  params: {
    w: { min: 8, max: 18, step: 2 },           // frontage along the street (X)
    d: { min: 12, max: 16, step: 2 },          // depth (Z)
    floors: { min: 1, max: 6 },             // 1 = a single-storey shop, 6 = a tall corner block
    tenant: { any: 'serves' },                 // one of meta.serves
    corner: { bool: true },                    // true = the +X side also faces a street
    corner_l: { bool: true },                  // true = the -X side also faces a street
    open_r: { bool: true },                    // true = the +X side is exposed (alley, parking, yard)
    open_l: { bool: true },                    // true = the -X side is exposed
  },
  // city (ALD IRV SLT BEL KES THW) is passed by the generator: it weights the styles. Without it every style is equal.
  defaults: { w: 12, d: 14, floors: 3, tenant: 'cafe', corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: ['name'],                             // sign slots that MAY appear (most seeds have none)
  // what model-check builds and what the preview sheet shows (first = the hero picture)
  samples: [
    { name: 'café, 12 m, 3 floors', w: 12, d: 14, floors: 3, tenant: 'cafe', seed: 6 },
    { name: 'bank on a corner, 16 m, 4 floors', w: 16, d: 16, floors: 4, tenant: 'bank', corner: true, seed: 23 },
    { name: 'bar, 8 m, 2 floors', w: 8, d: 12, floors: 2, tenant: 'bar', seed: 5 },
    { name: 'pharmacy, 10 m, 3 floors', w: 10, d: 14, floors: 3, tenant: 'pharmacy', seed: 42 },
    { name: 'restaurant, 18 m, 2 floors', w: 18, d: 14, floors: 2, tenant: 'restaurant', seed: 8 },
    { name: 'bakery, 10 m, 1 floor', w: 10, d: 12, floors: 1, tenant: 'bakery', seed: 14 },
    { name: 'clinic, 14 m, 6 floors', w: 14, d: 16, floors: 6, tenant: 'clinic', seed: 31 },
  ],
};

const CLOSED = new Set(['bar', 'bank', 'gun_store']);   // small high windows instead of a glass front
const STYLES = ['classic', 'deco', 'modern', 'warehouse', 'timber', 'townhouse', 'arcade', 'plain'];
const CITY_MIX = {                                       // how often each style appears in each city
  ALD: { timber: 4, classic: 2, townhouse: 2, plain: 1, arcade: 1 },
  IRV: { warehouse: 4, classic: 2, plain: 2, deco: 1, townhouse: 1 },
  SLT: { arcade: 4, classic: 2, townhouse: 2, deco: 1, modern: 1, plain: 1 },
  BEL: { classic: 3, deco: 3, modern: 3, townhouse: 2, warehouse: 1, plain: 1 },
  KES: { plain: 3, modern: 3, warehouse: 2, deco: 1, classic: 1 },
  THW: { timber: 4, plain: 2, classic: 1, townhouse: 1, warehouse: 1 },
};
const ROOFS = {
  classic: ['cornice', 'mansard', 'parapet'], deco: ['stepped', 'parapet'], modern: ['slab', 'parapet'], warehouse: ['parapet', 'cornice', 'stepped'],
  timber: ['gable_front', 'gable_side', 'hip'], townhouse: ['mansard', 'gable_side', 'cornice'], arcade: ['hip', 'cornice', 'gable_side'], plain: ['slab', 'parapet', 'gable_side', 'hip'],
};
const SPEC = {                                           // window shapes: width, height, sill, metres of wall per window
  std: { w: 1.25, h: 1.6, y0: 0.95, per: 3.2 }, tall: { w: 1.0, h: 2.0, y0: 0.7, per: 2.6 }, wide: { w: 1.9, h: 1.5, y0: 1.0, per: 4.2 },
  deco: { w: 1.5, h: 1.7, y0: 0.9, per: 3.0 }, big: { w: 2.2, h: 2.0, y0: 0.7, per: 3.8 }, small: { w: 1.0, h: 1.2, y0: 1.15, per: 3.0 }, slit: { w: 0.8, h: 2.2, y0: 0.45, per: 1.9 },
};
const FEATURES = {                                       // three compositions per style
  classic: [{ spec: 'tall', bands: true, pil: 'ends' }, { spec: 'std', pil: 'all' }, { spec: 'tall', arched: 'first', bands: true }],
  deco: [{ spec: 'deco', pil: 'fins', accent: true }, { spec: 'wide', pil: 'fins' }, { spec: 'deco', bands: true, accent: true }],
  modern: [{ ribbon: true }, { spec: 'slit', frame: false }, { spec: 'wide', frame: false, bands: true }],
  warehouse: [{ spec: 'big', cross: true, pil: 'piers' }, { spec: 'big', cross: true }, { spec: 'big', arched: 'all', pil: 'piers' }],
  timber: [{ spec: 'std', shutters: true }, { spec: 'std', timber: true }, { spec: 'tall', balcony: 'slab', timber: true }],
  townhouse: [{ spec: 'tall', bay: true }, { spec: 'std', bay: true, bands: true }, { spec: 'tall', balcony: 'french' }],
  arcade: [{ spec: 'std', balcony: 'slab' }, { spec: 'tall', balcony: 'french', shutters: true }, { spec: 'std', shutters: true, bands: true }],
  plain: [{ spec: 'small' }, { spec: 'small', gaps: true }, { spec: 'std', frame: false }],
};

export function build(k, p) {
  const { w, d, floors, tenant, corner, corner_l, open_r, open_l, city } = p, closed = CLOSED.has(tenant);
  const dmg = p.damage?.level ? Math.min(3, Math.max(0, p.damage.level | 0)) : 0;
  const dSeed = p.damage?.seed ?? p.seed ?? 1;
  const d01 = (s) => { let h = 0x811c9dc5 ^ dSeed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0) / 4294967296; };

  // ---- 0. every seeded choice first, in a fixed order: the same building at every LOD ----
  const mix = CITY_MIX[city];
  const style = k.pick(mix ? STYLES.flatMap((s) => Array(mix[s] || 0).fill(s)) : STYLES, 'style');
  const roof = k.pick(ROOFS[style], 'roof');
  const F = FEATURES[style][k.int(0, 2, 'composition')], S = SPEC[F.spec || 'std'];
  const GF = k.pick([3.6, 4.0, 4.4], 'shop height'), FH = k.pick([3.0, 3.2, 3.5], 'floor height');
  // the mass is never just a box twice in a row: a lower wing, upper floors set back behind a terrace or pushed out
  // over the pavement, a stair tower through the roof, a round corner turret
  const massing0 = k.pick(w >= 14 ? ['block', 'wing left', 'wing right', 'setback', 'tower', 'turret', 'jetty'] : ['block', 'block', 'jetty', 'setback', 'tower', 'turret'], 'massing');
  const massing = floors === 1 ? 'block' : massing0;
  const fireEscape = k.chance(0.35, 'fire escape'), flowers = k.chance(0.3, 'flower boxes'), airUnits = k.chance(0.35, 'window units'), billboard = k.chance(0.18, 'roof billboard'), aerial = k.chance(0.5, 'aerial'), lifeCol = k.int(0, 9);
  const topFloor = k.pick(['same', 'same', 'two-tone', 'attic'], 'top floor');
  const baseSlot = k.pick(['wall_c', 'wall_c', 'wall_a', 'wall_b', 'accent'], 'base');
  const doorPos = k.pick(['left', 'right', 'centre'], 'door');
  const shade = k.pick(['awning', 'awning', 'canopy', 'none'], 'shade');
  const signKind = k.pick(['board', 'band', 'blade', 'blade', 'none'], 'sign');   // a written name on 1 building in 5
  const clutter = k.pick(['tank', 'bulkhead', 'units', 'bare'], 'roof clutter');
  const flip = k.chance(0.5) ? -1 : 1, pipes = k.chance(0.5), chimney = k.chance(0.6), bayPick = k.int(0, 9), gapSeed = k.int(0, 999);
  const shop = style === 'arcade' || F.arched === 'first' ? 'arches' : closed ? 'closed' : 'glass';
  const jut = massing === 'jetty' ? 0.6 : 0;             // upper floors pushed out over the pavement

  // ---- 1. the volumes: one block, or a main block with a lower wing ----
  const ww = Math.round(w * 0.36), ups = floors - 1;
  const back = massing === 'setback' ? 2.2 : 0;         // upper floors start this far behind the shop front
  const vols = massing === 'wing left' ? [{ cx: -w / 2 + ww / 2, w: ww, ups: ups - 1 }, { cx: ww / 2, w: w - ww, ups, main: true }]
    : massing === 'wing right' ? [{ cx: -ww / 2, w: w - ww, ups, main: true }, { cx: w / 2 - ww / 2, w: ww, ups: ups - 1 }]
      : [{ cx: 0, w, ups, main: true }];

  for (const v of vols) {
    const vd = d + jut - back, zc = (jut - back) / 2, front = zc + vd / 2, upH = v.ups * FH, top = GF + upH, last = v === vols[vols.length - 1];
    const rfKind = v.ups > 0 ? roof : v.main ? (roof === 'mansard' ? 'parapet' : roof) : 'slab';
    const flatRoof = ['cornice', 'slab', 'parapet', 'stepped'].includes(rfKind);
    const cSide = massing === 'wing left' ? 1 : massing === 'wing right' ? -1 : (d01('cside') < 0.5 ? -1 : 1);
    const cutW = Math.min(4.2, Math.max(2.6, Math.round(v.w * 0.34 * 10) / 10));
    const cutD = Math.min(3.8, Math.max(2.6, Math.round(vd * 0.32 * 10) / 10));
    const doCollapse = dmg >= 3 && v.main && v.ups >= 2 && flatRoof && massing !== 'turret' && massing !== 'tower' && v.w - cutW >= 4.2 && vd - cutD >= 5.0;

    // massing (lod 2: the far silhouette). Faces nobody can ever see are skipped
    const base = k.box([v.cx, 0, 0], [v.w, GF, d], baseSlot, { name: 'ground floor', skip: back ? [] : ['+y'] });
    const storeys = [];
    let collapseInfo = null;
    if (v.ups > 0) {
      if (doCollapse) {
        const lowH = (v.ups - 1) * FH;
        const lowBox = k.box([v.cx, GF, zc], [v.w, lowH, vd], 'wall_a', { name: 'upper floors', skip: jut ? ['+y'] : ['-y', '+y'] });
        storeys.push({ box: lowBox, rows: v.ups - 1, r0: 0 });
        const topSlot = topFloor === 'two-tone' ? 'wall_b' : 'wall_a';
        const sideW = v.w - cutW, sideCx = v.cx - cSide * (cutW / 2);
        const sideBox = k.box([sideCx, GF + lowH, zc], [sideW, FH, vd], topSlot, { name: 'top floor', skip: ['-y', '+y'] });
        const backD = vd - cutD, backCx = v.cx + cSide * (v.w / 2 - cutW / 2), backZc = zc - cutD / 2;
        const backBox = k.box([backCx, GF + lowH, backZc], [cutW, FH, backD], topSlot, { name: 'top floor back', skip: ['-y', '+y', cSide > 0 ? '-x' : '+x'] });
        storeys.push({ box: sideBox, rows: 1, r0: v.ups - 1, backBox, collapse: { cSide, cutW, cutD, top } });
        collapseInfo = { cSide, cutW, cutD, sideW, sideCx, backD, backCx, backZc, topY: GF + lowH, sideBox, backBox };
      } else {
        const twoTone = topFloor === 'two-tone' && v.ups >= 2, lowH = twoTone ? upH - FH : upH;
        storeys.push({ box: k.box([v.cx, GF, zc], [v.w, lowH, vd], 'wall_a', { name: 'upper floors', skip: jut ? ['+y'] : ['-y', '+y'] }), rows: twoTone ? v.ups - 1 : v.ups, r0: 0 });
        if (twoTone) storeys.push({ box: k.box([v.cx, GF + lowH, zc], [v.w, FH, vd], 'wall_b', { name: 'top floor', skip: ['-y', '+y'] }), rows: 1, r0: v.ups - 1 });
      }
    }
    const rf = roofOn(v, rfKind, top, v.ups > 0 ? vd : d, v.ups > 0 ? zc : 0, collapseInfo);
    if (collapseInfo) {
      const { topY, backCx, sideW, sideCx } = collapseInfo;
      const slabCx = backCx, slabCz = front - cutD / 2;
      k.box([slabCx, topY - 0.14, slabCz], [cutW - 0.08, 0.22, cutD - 0.08], 'concrete', { lod: 1, solid: false, name: 'collapsed slab' });
      k.box([slabCx - cSide * (cutW * 0.14), topY + 0.08, slabCz - 0.12], [cutW * 0.55, 0.22, cutD * 0.45], 'wall_c', { lod: 1, solid: false, rotY: cSide * 14, name: 'rubble block' });
      k.panel(collapseInfo.sideBox, cSide > 0 ? '+x' : '-x', { x: cSide > 0 ? -(vd / 2 - cutD / 2) : (vd / 2 - cutD / 2), y: 0.04, w: cutD - 0.16, h: FH - 0.12 }, 'soot', { proud: 0.03, flat: true, lod: 1 });
      k.panel(collapseInfo.backBox, '+z', { x: 0, y: 0.04, w: cutW - 0.16, h: FH - 0.12 }, 'soot', { proud: 0.03, flat: true, lod: 1 });
      const edgeX = v.cx + cSide * (v.w / 2 - cutW);
      for (let i = 0; i < 4; i++) {
        const rz = front - 0.35 - i * ((cutD - 0.7) / 3);
        k.limb([edgeX - cSide * 0.05, topY + 0.12, rz], [edgeX + cSide * (0.45 + (i % 2) * 0.25), topY + 0.28 + (i % 3) * 0.14, rz + (i % 2 ? 0.14 : -0.1)], 0.025, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
      }
      for (let i = 0; i < 3; i++) {
        const rx = slabCx + (i - 1) * (cutW * 0.26);
        k.limb([rx, topY + 0.04, front - cutD + 0.05], [rx + (i - 1) * 0.12, topY + 0.26, front - cutD + 0.55], 0.024, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'exposed rebar' });
      }
      void sideW; void sideCx;
    }
    if (!collapseInfo && v.main && rf.flat && topFloor === 'attic' && vols.length === 1 && v.w >= 10) {   // a set-back penthouse
      const pent = k.box([v.cx, rf.deckY, zc - 0.5], [v.w - 2.6, 2.7, vd - 3.4], 'wall_b', { name: 'penthouse', solid: false, skip: ['-y', '+y'] });
      k.box([v.cx, rf.deckY + 2.7, zc - 0.5], [v.w - 2.1, 0.16, vd - 2.9], 'trim', { name: 'penthouse roof', solid: false });
      k.panel(pent, '+z', { x: 0, y: 0.5, w: v.w - 4, h: 1.6 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
      rf.flat = false;                                    // no clutter under it
    }
    if (v.main && v.ups > 0 && massing === 'tower') {     // a stair tower through the roof, near one end
      const tx = v.cx + flip * (v.w / 2 - 1.9), th = FH * 0.9 + 0.8, tower = k.box([tx, top, front - 1.68], [3.2, th, 3.6], 'wall_b', { name: 'stair tower', solid: false, skip: ['-y', '+y'] });
      k.frustum([tx, top + th, front - 1.68], [3.7, 1.3, 4.1], [0.3, 0.3], 'roof_pitch', { name: 'tower roof' });
      k.panel(tower, '+z', { x: 0, y: th - 1.9, w: 1.0, h: 1.4 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
    }
    if (v.main && v.ups > 0 && massing === 'turret') {    // a round turret on the front corner, with a cone
      const tx = v.cx + flip * (v.w / 2 - 1.62), tz = front - 0.4;
      k.cyl([tx, GF + 0.3, tz], 1.45, upH + 0.3, 'wall_b', { lod: 1, seg: 10, name: 'corner turret' });
      k.cyl([tx, top + 0.6, tz], 1.6, 2.0, 'roof_pitch', { lod: 1, seg: 10, rTop: 0.05, name: 'turret cone' });
      for (let r = 0; r < v.ups; r++) {
        k.box([tx, GF + r * FH + 1.0, tz + 1.43], [0.8, 1.3, 0.12], 'glass', { lod: 1, solid: false, name: 'turret window' });
        if (k.lod === 0) k.cyl([tx, GF + r * FH + 0.3, tz], 1.52, 0.16, 'trim', { lod: 0, seg: 10, name: 'turret ring' });
      }
    }
    if (back && v.ups > 0 && k.lod === 0) k.box([v.cx, GF, d / 2 - 0.12], [v.w - 0.2, 0.9, 0.06], 'metal_dark', { lod: 0, solid: false, name: 'terrace rail' });
    if (v.ups > 0) facade(v, storeys, upH, front, rf, collapseInfo);
    for (const st of storeys) {                           // the back, side walls, and wing terrace side
      if (st.collapse) {
        const { backBox, collapse } = st;
        if (collapse.cutW >= 2.0) k.windows(backBox, '-z', { cols: 1, rows: 1, w: Math.min(1.0, collapse.cutW - 1.2), h: 1.3, y0: 1.1, dy: FH, margin: 0.4, frame: null });
        if (st.box.size[0] >= 2.6) k.windows(st.box, '-z', { cols: Math.max(1, Math.round(st.box.size[0] / 3.6)), rows: 1, w: 1.0, h: 1.3, y0: 1.1, dy: FH, margin: 0.6, frame: null });
      } else {
        k.windows(st.box, '-z', { cols: Math.max(1, Math.round(v.w / 3.6)), rows: st.rows, w: 1.0, h: 1.3, y0: 1.1, dy: FH, frame: null });
      }
      const topOnly = !v.main ? false : (massing === 'wing left' || massing === 'wing right') && st === storeys[storeys.length - 1];
      if (topOnly) {
        const innerS = massing === 'wing left' ? '-x' : '+x';
        k.windows(st.box, innerS, { cols: Math.max(1, Math.round((vd - 3) / 4.2)), rows: 1, w: 1.0, h: 1.25, y0: (st.rows - 1) * FH + 1.06, dy: FH, margin: 1.6, frame: k.lod === 0 ? 'trim' : null });
      }
      for (const s of ['+x', '-x']) {
        const isOuter = vols.length === 1 || (s === '-x' && (massing === 'wing left' ? !v.main : v.main)) || (s === '+x' && (massing === 'wing right' ? !v.main : v.main));
        if (!isOuter) continue;
        const targetBox = st.collapse && ((s === '+x' && st.collapse.cSide > 0) || (s === '-x' && st.collapse.cSide < 0)) ? st.backBox : st.box;
        const boxDepth = targetBox.size[2];
        const isCorner = s === '+x' ? corner : corner_l, isOpen = s === '+x' ? open_r : open_l;
        const mSide = massing === 'turret' ? 2.2 : 1.1;
        if (boxDepth < S.w + 2 * mSide + 0.4) continue;
        if (isCorner) {
          if (F.ribbon) {
            for (let r = 0; r < st.rows; r++) k.panel(targetBox, s, { x: 0, y: r * FH + 1.0, w: boxDepth - 2.0, h: 1.4 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
          } else {
            k.windows(targetBox, s, { cols: Math.max(2, Math.round((boxDepth - mSide) / S.per)), rows: st.rows, w: S.w, h: S.h, y0: S.y0, dy: FH, margin: mSide, frame: k.lod === 0 && F.frame !== false ? 'trim' : null });
          }
        } else if (isOpen && boxDepth >= 0.95 + 2 * Math.max(1.6, mSide) + 0.4) {
          k.windows(targetBox, s, { cols: Math.max(1, Math.min(3, Math.round((boxDepth - mSide - 1.2) / 4.2))), rows: st.rows, w: 0.95, h: 1.35, y0: 1.0, dy: FH, margin: Math.max(1.6, mSide), frame: k.lod === 0 && F.frame !== false ? 'trim' : null });
        }
      }
    }
    if (v.ups > 0) {
      const low = storeys[0].box, lowH = collapseInfo ? upH : storeys[0].rows * FH;
      for (const s of ['+x', '-x']) {
        const isOuter = vols.length === 1 || (s === '-x' && (massing === 'wing left' ? !v.main : v.main)) || (s === '+x' && (massing === 'wing right' ? !v.main : v.main));
        if (!isOuter) continue;
        const isCorner = s === '+x' ? corner : corner_l, isOpen = s === '+x' ? open_r : open_l;
        const frontOff = massing === 'turret' ? 2.0 : 0.45, backOff = 0.45;
        const spanW = vd - frontOff - backOff - 0.5, cxS = s === '+x' ? -(frontOff - backOff) / 2 : (frontOff - backOff) / 2;
        const sideLowH = collapseInfo && ((s === '+x' && collapseInfo.cSide > 0) || (s === '-x' && collapseInfo.cSide < 0)) ? storeys[0].rows * FH : lowH;
        if (vd >= 8 && sideLowH >= 2.6) {
          const pSlot = F.pil === 'piers' ? 'wall_c' : (F.pil === 'fins' || F.timber) ? 'trim' : 'wall_b';
          const fEnd = s === '+x' ? vd / 2 - frontOff : -(vd / 2 - frontOff), bEnd = s === '+x' ? -(vd / 2 - backOff) : vd / 2 - backOff;
          k.panel(low, s, { x: fEnd, y: 0.18, w: 0.42, h: Math.min(sideLowH, storeys[0].rows * FH) - 0.34 }, pSlot, { proud: 0.06, flat: true, lod: 1 });
          k.panel(low, s, { x: bEnd, y: 0.18, w: 0.42, h: storeys[0].rows * FH - 0.34 }, pSlot, { proud: 0.06, flat: true, lod: 1 });
          if (spanW >= 4 && !collapseInfo) k.panel(low, s, { x: cxS, y: sideLowH - 0.24, w: spanW, h: 0.18 }, 'trim', { proud: 0.05, flat: true, lod: 1 });
          if (!isCorner && !isOpen && !collapseInfo && v.ups >= 2 && spanW >= 5.5 && storeys[0].rows * FH >= 4.0) {
            k.panel(low, s, { x: cxS, y: 0.55, w: spanW - 1.4, h: storeys[0].rows * FH - 1.1 }, 'wall_b', { proud: 0.025, flat: true, lod: 1 });
          }
        }
        if ((isCorner || isOpen) && (F.bands || F.timber)) {
          for (let r = 1; r < storeys[0].rows; r++) k.panel(low, s, { x: cxS, y: r * FH - 0.09, w: spanW, h: 0.16 }, 'trim', { proud: 0.075, flat: true, lod: 1 });
        }
        if (isOpen && !isCorner && k.lod === 0 && !jut && !collapseInfo) {
          const px = v.cx + (s === '+x' ? v.w / 2 + 0.07 : -(v.w / 2 + 0.07));
          k.box([px, GF + 0.14, zc - vd / 2 + 0.7], [0.12, upH - 0.3, 0.12], 'metal_dark', { lod: 0, solid: false, name: 'side downpipe' });
        }
      }
    }
    shopfront(v, base, last);
    if (v.main) {
      k.door(base, '-z', { x: flip * (v.w / 2 - 1.6), w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
      roofClutter(v, rf, top, vd, zc, collapseInfo);
      if (pipes && k.lod === 0 && !jut && !F.pil && v.ups > 0 && !collapseInfo) for (const sx of [-1, 1]) k.box([v.cx + sx * (v.w / 2 - 0.25), GF + 0.14, d / 2 + 0.1], [0.14, upH - 0.3, 0.14], 'metal_dark', { lod: 0, solid: false, name: 'downpipe' });
    } else if (v.ups === 0 && k.lod === 0) {              // the wing's roof is a terrace
      k.box([v.cx, top + 0.22, d / 2 - 0.1], [v.w - 0.2, 0.9, 0.06], 'metal_dark', { lod: 0, solid: false, name: 'terrace rail' });
    }
  }
  if ((baseSlot !== 'wall_a' || F.bands) && !jut && !back && floors > 1) k.box([0, GF - 0.18, 0], [w + 0.24, 0.3, d + 0.24], 'trim', { lod: 1, name: 'string course', solid: false });

  // ---- roofs ----
  function roofOn(v, kind, y, vd, zc, colInf) {
    if (colInf) {
      const { sideW, sideCx, backD, backCx, backZc, cSide, cutW } = colInf;
      const sxOut = cSide * -0.1; // overhang 0.2 m on intact outer edge, flush at the cut seam
      const bxOut = cSide * 0.1;
      if (kind === 'cornice') {
        k.box([sideCx + sxOut, y, zc], [sideW + 0.2, 0.4, vd + 0.4], 'trim', { name: 'cornice', solid: false });
        k.box([backCx + bxOut, y, backZc - 0.1], [cutW + 0.2, 0.4, backD + 0.2], 'trim', { name: 'cornice', solid: false, skip: [cSide > 0 ? '-x' : '+x'] });
        k.box([sideCx, y + 0.4, zc], [sideW - 0.2, 0.08, vd - 0.4], 'roof_flat', { name: 'roof deck', solid: false, skip: ['-y'] });
        return { flat: true, deckY: y + 0.4 };
      }
      if (kind === 'slab') {
        k.box([sideCx + sxOut, y, zc], [sideW + 0.2, 0.22, vd + 0.4], 'roof_flat', { name: 'roof slab', solid: false });
        k.box([backCx + bxOut, y, backZc - 0.1], [cutW + 0.2, 0.22, backD + 0.2], 'roof_flat', { name: 'roof slab', solid: false, skip: [cSide > 0 ? '-x' : '+x'] });
        return { flat: true, deckY: y + 0.22 };
      }
      // parapet or stepped
      const pSlot = v.ups > 1 && topFloor === 'two-tone' ? 'wall_b' : 'wall_a';
      k.box([sideCx, y, zc], [sideW, 0.9, vd], pSlot, { name: 'parapet', solid: false, skip: ['-y'] });
      k.box([backCx, y, backZc], [cutW, 0.9, backD], pSlot, { name: 'parapet', solid: false, skip: ['-y', cSide > 0 ? '-x' : '+x'] });
      if (kind === 'parapet') {
        k.box([sideCx + sxOut * 0.5, y + 0.9, zc], [sideW + 0.1, 0.14, vd + 0.2], 'trim', { lod: 1, name: 'coping', solid: false });
        k.box([backCx + bxOut * 0.5, y + 0.9, backZc - 0.05], [cutW + 0.1, 0.14, backD + 0.1], 'trim', { lod: 1, name: 'coping', solid: false, skip: [cSide > 0 ? '-x' : '+x'] });
      }
      k.box([sideCx, y + (kind === 'parapet' ? 1.04 : 0.9), zc - 0.4], [sideW - 0.5, 0.06, vd - 1.6], 'roof_flat', { lod: 1, name: 'roof deck', solid: false, skip: ['-y'] });
      return { flat: true, deckY: y + (kind === 'parapet' ? 1.04 : 0.9), parapet: true };
    }
    const at = [v.cx, y, zc];
    if (kind === 'cornice') {
      k.box(at, [v.w + 0.4, 0.4, vd + 0.4], 'trim', { name: 'cornice', solid: false });
      k.box([v.cx, y + 0.4, zc], [v.w - 0.4, 0.08, vd - 0.4], 'roof_flat', { name: 'roof deck', solid: false, skip: ['-y'] });
      return { flat: true, deckY: y + 0.4 };
    }
    if (kind === 'slab') {                                // a thin modern roof edge
      k.box(at, [v.w + 0.5, 0.22, vd + 0.5], 'roof_flat', { name: 'roof slab', solid: false });
      return { flat: true, deckY: y + 0.22 };
    }
    if (kind === 'parapet' || kind === 'stepped') {
      k.box(at, [v.w, 0.9, vd], v.ups > 1 && topFloor === 'two-tone' ? 'wall_b' : 'wall_a', { name: 'parapet', solid: false, skip: ['-y'] });
      if (kind === 'parapet') k.box([v.cx, y + 0.9, zc], [v.w + 0.2, 0.14, vd + 0.2], 'trim', { lod: 1, name: 'coping', solid: false });
      else k.box([v.cx, y + 0.9, zc + vd / 2 - 0.3], [v.w * 0.42, 1.1, 0.6], 'wall_a', { name: 'stepped gable', solid: false, skip: ['-y'] });
      k.box([v.cx, y + (kind === 'parapet' ? 1.04 : 0.9), zc - 0.4], [v.w - 0.7, 0.06, vd - 1.6], 'roof_flat', { lod: 1, name: 'roof deck', solid: false, skip: ['-y'] });
      return { flat: true, deckY: y + (kind === 'parapet' ? 1.04 : 0.9), parapet: true };
    }
    if (kind === 'mansard') {
      k.frustum(at, [v.w + 0.3, 2.6, vd + 0.3], [v.w - 1.7, vd - 1.7], 'roof_pitch', { name: 'mansard' });
      const n = Math.max(1, Math.round(v.w / 4));
      for (let i = 0; i < n; i++) {
        const dormer = k.box([v.cx - v.w / 2 + (i + 0.5) * (v.w / n), y + 0.35, zc + vd / 2 - 0.5], [1.3, 1.45, 1.4], 'wall_b', { lod: 1, solid: false, name: 'dormer' });
        k.panel(dormer, '+z', { x: 0, y: 0.3, w: 0.8, h: 0.9 }, 'glass', { proud: 0.05, flat: k.lod >= 1 });
      }
      return { flat: false };
    }
    if (kind === 'hip') {
      k.frustum(at, [v.w + 0.7, 2.2, vd + 0.7], [Math.max(0.3, v.w - vd), Math.max(0.3, vd - v.w)], 'roof_pitch', { name: 'hip roof' });
      return { flat: false, pitched: 2.0 };
    }
    if (kind === 'gable_side') {
      k.gable(at, [v.w + 0.5, 2.4, vd + 0.5], 'roof_pitch', { ridge: 'x' });
      return { flat: false, pitched: 2.9 };
    }
    k.gable(at, [v.w + 0.3, Math.min(3.4, v.w * 0.3), vd + 0.5], 'roof_pitch', { ridge: 'z' });   // gable_front
    k.box([v.cx, y + 0.5, zc + vd / 2 + 0.26], [0.9, 0.9, 0.12], 'glass', { lod: 1, solid: false, name: 'attic window' });
    return { flat: false, pitched: 2.2 };
  }

  // ---- the facade above the shop ----
  function facade(v, storeys, upH, front, rf, colInf) {
    const low = storeys[0].box, cols = Math.max(1, Math.min(Math.round(v.w / S.per), Math.floor((v.w - 1.6) / (S.w + 0.85)))), pitch = (v.w - 1.6) / cols;
    const colX = (c) => -v.w / 2 + 0.8 + (c + 0.5) * pitch, bayCol = F.bay && cols >= 2 ? bayPick % cols : -1;
    const gap = (c, r) => F.gaps && cols >= 3 && (gapSeed + c * 7 + r * 13) % 4 === 0;
    const inCut = (x) => colInf && (colInf.cSide > 0 ? x > v.w / 2 - colInf.cutW - 0.45 : x < -v.w / 2 + colInf.cutW + 0.45);
    const inCutCol = (c) => inCut(colX(c));
    for (const st of storeys) {
      const boxOffX = st.box.at[0] - v.cx;
      if (F.ribbon) {                                     // one long band of glass per floor
        const rw = st.collapse ? st.box.size[0] - 0.8 : v.w - 1.0;
        for (let r = 0; r < st.rows; r++) {
          k.panel(st.box, '+z', { x: 0, y: r * FH + 1.0, w: rw, h: 1.4 }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
          const n = Math.round(rw / 1.6);
          if (k.lod === 0) for (let i = 1; i < n; i++) k.panel(st.box, '+z', { x: -rw / 2 + i * (rw / n), y: r * FH + 0.95, w: 0.1, h: 1.5 }, 'trim', { proud: 0.09, lod: 0 });
        }
        continue;
      }
      const isArch = (r) => F.arched === 'all' || (F.arched === 'first' && st.r0 + r === 0);
      if (st.collapse) {
        for (let c = 0; c < cols; c++) {
          if (c === bayCol || gap(c, st.r0) || inCutCol(c)) continue;
          const x = colX(c) - boxOffX, y = S.y0;
          if (x - S.w / 2 < -st.box.size[0] / 2 + 0.25 || x + S.w / 2 > st.box.size[0] / 2 - 0.25) continue;
          if (isArch(0)) {
            if (k.lod === 0) k.arch(st.box, '+z', { x, y: y - 0.1, w: S.w + 0.2, h: S.h + 0.2 }, 'trim', { proud: 0.03, lod: 0 });
            k.arch(st.box, '+z', { x, y, w: S.w, h: S.h }, 'glass', { proud: 0.06 });
          } else {
            if (k.lod === 0 && F.frame !== false) k.panel(st.box, '+z', { x, y: y - 0.1, w: S.w + 0.2, h: S.h + 0.2 }, 'trim', { proud: 0.03, lod: 0 });
            k.panel(st.box, '+z', { x, y, w: S.w, h: S.h }, 'glass', { proud: 0.06, flat: k.lod >= 1 });
          }
        }
        continue;
      }
      k.windows(st.box, '+z', { cols, rows: st.rows, w: S.w, h: S.h, y0: S.y0, dy: FH, frame: F.frame === false ? null : 'trim', skip: (c, r) => c === bayCol || gap(c, st.r0 + r) || isArch(r) });
      for (let r = 0; r < st.rows; r++) for (let c = 0; c < cols; c++) {
        if (c === bayCol || gap(c, st.r0 + r)) continue;
        const x = colX(c), y = S.y0 + r * FH;
        if (isArch(r)) {
          if (k.lod === 0) k.arch(st.box, '+z', { x, y: y - 0.1, w: S.w + 0.2, h: S.h + 0.2 }, 'trim', { proud: 0.03, lod: 0 });
          k.arch(st.box, '+z', { x, y, w: S.w, h: S.h }, 'glass', { proud: 0.06 });
        }
        if (F.cross && k.lod === 0 && !isArch(r)) {       // factory glazing bars
          k.panel(st.box, '+z', { x, y: y - 0.02, w: 0.08, h: S.h + 0.04 }, 'trim', { proud: 0.09, lod: 0 });
          k.panel(st.box, '+z', { x, y: y + S.h * 0.55, w: S.w + 0.04, h: 0.08 }, 'trim', { proud: 0.1, lod: 0 });
        }
        if (F.shutters) {
          const sw = Math.min(0.36, (pitch - S.w - 0.2) / 2 - 0.06);
          if (sw >= 0.2) for (const s of [-1, 1]) k.panel(st.box, '+z', { x: x + s * (S.w / 2 + 0.1 + sw / 2), y, w: sw, h: S.h }, 'accent', { proud: 0.05, flat: k.lod >= 1 });
        }
        if (F.balcony === 'slab' && (c + st.r0 + r + bayPick) % 2 === 0) {
          const by = st.box.at[1] + y - 0.22;
          k.box([v.cx + x, by, front + 0.4], [S.w + 0.5, 0.12, 0.8], 'concrete', { lod: 1, solid: false, name: 'balcony' });
          if (k.lod === 0) k.box([v.cx + x, by + 0.12, front + 0.77], [S.w + 0.5, 0.85, 0.05], style === 'timber' ? 'wood' : 'metal_dark', { lod: 0, solid: false, name: 'railing' });
        }
        const plain = !isArch(r) && !F.balcony;
        if (flowers && plain && (c + st.r0 + r + lifeCol) % 2 === 0 && k.lod === 0) {   // flower boxes under some windows
          k.box([v.cx + x, st.box.at[1] + y - 0.2, front + 0.14], [S.w + 0.1, 0.2, 0.26], 'wood', { lod: 0, solid: false, name: 'flower box' });
          k.box([v.cx + x, st.box.at[1] + y + 0.012, front + 0.14], [S.w - 0.05, 0.14, 0.2], 'grass', { lod: 0, solid: false, name: 'flowers' });
        } else if (airUnits && plain && (c * 3 + (st.r0 + r) * 5 + lifeCol) % 5 === 0 && k.lod === 0) {   // an air unit hung in a window
          k.box([v.cx + x, st.box.at[1] + y + 0.02, front + 0.27], [0.75, 0.45, 0.5], 'metal', { lod: 0, solid: false, name: 'window unit' });
        }
        if (F.balcony === 'french') k.box([v.cx + x, st.box.at[1] + y, front + 0.16], [S.w + 0.3, 0.95, 0.06], 'metal_dark', { lod: 1, solid: false, name: 'french balcony', skip: ['-z'] });
      }
    }
    if (fireEscape && v.main && v.ups >= 2 && !F.bay && !F.balcony && !F.ribbon && !jut && massing !== 'turret' && !colInf) {   // an iron fire escape down the front
      const c = lifeCol % cols, fx = v.cx + colX(c), fw = Math.min(pitch + 0.6, 3.2), side = c % 2 ? 1 : -1;
      for (let r = 0; r < v.ups; r++) {
        const ly = GF + r * FH + S.y0 - 0.32;
        k.box([fx, ly, front + 0.5], [fw, 0.08, 0.95], 'metal_dark', { lod: 1, solid: false, name: 'fire escape landing' });
        if (k.lod === 0) {
          k.box([fx, ly + 0.08, front + 0.95], [fw, 0.9, 0.04], 'metal_dark', { lod: 0, solid: false, name: 'fire escape rail' });
          k.box([fx + side * (fw / 2 - 0.3), ly - (r ? FH - 0.08 : 1.4), front + 0.8], [0.45, r ? FH - 0.08 : 1.4, 0.05], 'metal', { lod: 0, solid: false, name: 'fire escape ladder' });
        }
      }
    }
    // things that run the whole height of the upper floors sit on the lowest storey box
    const edge = (i) => -v.w / 2 + 0.8 + i * pitch;
    const pilH = colInf ? (v.ups - 1) * FH : upH;
    if (F.pil === 'ends') for (const s of [-1, 1]) k.panel(low, '+z', { x: s * (v.w / 2 - 0.33), y: 0.02, w: 0.5, h: (colInf && s * colInf.cSide > 0) ? pilH : upH }, 'wall_b', { proud: 0.14, flat: k.lod >= 1 });
    if (F.pil === 'all') for (let i = 0; i <= cols; i++) k.panel(low, '+z', { x: edge(i), y: 0.02, w: 0.42, h: inCut(edge(i)) ? pilH : upH }, 'wall_b', { proud: 0.15, flat: k.lod >= 1 });
    if (F.pil === 'piers') for (let i = 0; i <= cols; i++) k.panel(low, '+z', { x: edge(i), y: 0.02, w: 0.6, h: inCut(edge(i)) ? pilH : upH }, 'wall_c', { proud: 0.13, flat: k.lod >= 1 });
    if (F.pil === 'fins') for (let i = 0; i <= cols; i++) k.panel(low, '+z', { x: edge(i), y: 0.02, w: 0.34, h: (inCut(edge(i)) ? pilH : upH + (rf.parapet ? 1.5 : 0.3)) }, 'trim', { proud: 0.2, flat: k.lod >= 1 });
    if (F.bands) for (let r = 1; r < v.ups; r++) k.panel(low, '+z', { x: colInf && r === v.ups - 1 ? -colInf.cSide * colInf.cutW / 2 : 0, y: r * FH - 0.1, w: (colInf && r === v.ups - 1 ? colInf.sideW : v.w) - 0.1, h: 0.2 }, 'trim', { proud: 0.08, flat: k.lod >= 1 });
    if (F.accent && !colInf) k.panel(low, '+z', { x: 0, y: upH - 0.3, w: v.w - 0.1, h: 0.22 }, 'accent', { proud: 0.1, flat: k.lod >= 1 });
    if (F.timber) {                                       // half-timber: posts and rails
      for (let i = 0; i <= cols; i++) k.panel(low, '+z', { x: edge(i), y: 0.02, w: 0.16, h: inCut(edge(i)) ? pilH : upH }, 'trim', { proud: 0.05, flat: k.lod >= 1 });
      for (let r = 1; r < v.ups; r++) k.panel(low, '+z', { x: colInf && r === v.ups - 1 ? -colInf.cSide * colInf.cutW / 2 : 0, y: r * FH - 0.08, w: (colInf && r === v.ups - 1 ? colInf.sideW : v.w) - 0.1, h: 0.16 }, 'trim', { proud: 0.065, flat: k.lod >= 1 });
    }
    if (bayCol >= 0 && !inCutCol(bayCol)) {                                    // one column of windows pushed out into the street
      const bay = k.box([v.cx + colX(bayCol), GF + 0.1, front + 0.35], [pitch - 0.3, upH - 0.3, 0.7], 'wall_b', { lod: 1, solid: false, name: 'bay' });
      k.windows(bay, '+z', { cols: 1, rows: v.ups, w: S.w, h: S.h, y0: S.y0 - 0.1, dy: FH, margin: 0.1 });
    }
  }

  // ---- the ground floor: the door, then glass / small high windows / arches on what is left ----
  function shopfront(v, base, last) {
    const hw = v.w / 2, glassTop = GF - 0.95, pos = v.main ? (doorPos === 'centre' && v.w < 12 ? 'left' : doorPos) : 'none';
    const doorX = pos === 'centre' ? 0 : pos === 'left' ? -(hw - 1.5) : hw - 1.5;
    if (v.main) k.door(base, '+z', { x: doorX, w: 1.2, h: 2.4 });
    const segs = pos === 'none' ? [[-hw + 0.6, hw - 0.6]] : pos === 'centre' ? [[-hw + 0.6, -1.3], [1.3, hw - 0.6]] : pos === 'left' ? [[doorX + 1.3, hw - 0.6]] : [[-hw + 0.6, doorX - 1.3]];
    for (const [a, b] of segs) {
      const sx = (a + b) / 2, sw = b - a;
      if (shop === 'arches') {
        const n = Math.max(1, Math.round(sw / 2.9)), aw = sw / n - 0.5;
        for (let i = 0; i < n; i++) {
          const x = a + (i + 0.5) * (sw / n);
          if (k.lod === 0) k.arch(base, '+z', { x, y: 0.2, w: aw + 0.24, h: glassTop - 0.08 }, 'trim', { proud: 0.03, lod: 0 });
          k.arch(base, '+z', { x, y: 0.3, w: aw, h: glassTop - 0.3 }, closed ? 'glass_dark' : 'glass_shop', { proud: 0.06 });
        }
      } else if (shop === 'closed') {
        const n = Math.max(1, Math.round(sw / 2.6));
        for (let i = 0; i < n; i++) {
          const x = a + (i + 0.5) * (sw / n);
          if (k.lod === 0) k.panel(base, '+z', { x, y: 1.25, w: 1.5, h: 1.4 }, 'trim', { proud: 0.03, lod: 0 });
          k.panel(base, '+z', { x, y: 1.35, w: 1.3, h: 1.2 }, 'glass_dark', { proud: 0.06, flat: k.lod >= 1 });
        }
      } else {
        if (k.lod === 0) k.panel(base, '+z', { x: sx, y: 0.45, w: sw + 0.2, h: glassTop - 0.35 }, 'trim', { proud: 0.03, lod: 0 });
        k.panel(base, '+z', { x: sx, y: 0.55, w: sw, h: glassTop - 0.55 }, 'glass_shop', { proud: 0.06, flat: k.lod >= 1 });
        const m = Math.round(sw / 2.4);
        if (k.lod === 0) for (let i = 1; i < m; i++) k.panel(base, '+z', { x: a + i * (sw / m), y: 0.5, w: 0.1, h: glassTop - 0.45 }, 'trim', { proud: 0.09, lod: 0 });
      }
      if (shade === 'awning' && shop !== 'closed') k.wedge([v.cx + sx, glassTop - 0.05, d / 2 + 0.65], [sw + 0.3, 0.36, 1.3], 'awning', { lod: 1 });
      if (shade === 'canopy') k.box([v.cx + sx, glassTop + 0.02, d / 2 + 0.55], [sw + 0.3, 0.14, 1.1], 'metal_dark', { lod: 1, solid: false, name: 'canopy' });
    }
    for (const s of ['+x', '-x']) {
      const isOuter = vols.length === 1 || (s === '-x' && (massing === 'wing left' ? !v.main : v.main)) || (s === '+x' && (massing === 'wing right' ? !v.main : v.main));
      if (!isOuter) continue;
      const isCorner = s === '+x' ? corner : corner_l, isOpen = s === '+x' ? open_r : open_l;
      const sxSide = s === '+x' ? 1 : -1;
      if (isCorner) {
        const sw = d - 3;
        if (k.lod === 0) k.panel(base, s, { x: 0, y: 0.45, w: sw + 0.2, h: glassTop - 0.35 }, 'trim', { proud: 0.03, lod: 0 });
        k.panel(base, s, { x: 0, y: 0.55, w: sw, h: glassTop - 0.55 }, closed ? 'glass_dark' : 'glass_shop', { proud: 0.06, flat: k.lod >= 1 });
        const m = Math.round(sw / 2.6);
        if (k.lod === 0) for (let i = 1; i < m; i++) k.panel(base, s, { x: -sw / 2 + i * (sw / m), y: 0.5, w: 0.09, h: glassTop - 0.45 }, 'trim', { proud: 0.085, lod: 0 });
        if (shade === 'awning' && shop !== 'closed') k.wedge([v.cx + sxSide * (v.w / 2 + 0.6), glassTop - 0.05, 0], [1.2, 0.36, sw + 0.3], 'awning', { high: s === '+x' ? '-x' : '+x', lod: 1 });
        else if (shade === 'canopy') k.box([v.cx + sxSide * (v.w / 2 + 0.52), glassTop + 0.02, 0], [1.04, 0.14, sw + 0.3], 'metal_dark', { lod: 1, solid: false, name: 'side canopy' });
      } else if (isOpen) {
        const backOff = sxSide * (-(d / 2 - 2.1));
        k.panel(base, s, { x: backOff, y: 0, w: 0.95, h: 2.15 }, 'door', { proud: 0.05, flat: k.lod >= 1 });
        if (k.lod === 0) k.panel(base, s, { x: backOff + sxSide * 0.95, y: 1.15, w: 0.42, h: 0.62 }, 'metal_dark', { proud: 0.07, lod: 0, flat: true });
        for (const wx of [sxSide * (d / 2 - 2.6), sxSide * 0.5]) {
          k.panel(base, s, { x: wx, y: GF - 1.65, w: 1.3, h: 0.9 }, 'trim', { proud: 0.03, lod: 0, flat: true });
          k.panel(base, s, { x: wx, y: GF - 1.6, w: 1.15, h: 0.8 }, 'glass_dark', { proud: 0.06, flat: true });
        }
      }
    }
    if (!v.main) return;
    // the sign: mostly NOT a name
    const big = segs.reduce((m, s) => (s[1] - s[0] > m[1] - m[0] ? s : m));
    if (signKind === 'board') k.sign(base, '+z', { x: (big[0] + big[1]) / 2, y: GF - 0.62, w: Math.min(big[1] - big[0], 6), h: 0.42 });
    else if (signKind === 'band') k.panel(base, '+z', { x: 0, y: GF - 0.64, w: v.w - 0.5, h: 0.44 }, 'accent', { proud: 0.05, flat: k.lod >= 1 });
    else if (signKind === 'blade') {                     // a small board hanging over the pavement, no letters
      const bx = v.cx + doorX + (doorX > 0 ? -1.1 : 1.1);
      k.box([bx, GF - 1.15, d / 2 + 0.6], [0.08, 0.65, 0.8], 'accent', { lod: 1, solid: false, name: 'hanging sign' });
      if (k.lod === 0) k.box([bx, GF - 0.48, d / 2 + 0.55], [0.05, 0.05, 1.0], 'metal_dark', { lod: 0, solid: false, name: 'bracket' });
    }
  }

  // ---- roof clutter (mostly lod 0: only when the camera is in this street) ----
  function roofClutter(v, rf, top, vd, zc, colInf) {
    if (rf.flat) {
      const rx = colInf ? colInf.sideCx : v.cx + flip * (v.w / 2 - 2.0), ox = v.cx - flip * (v.w / 2 - 2.0) * 0.6, y = rf.deckY;
      const tall = v.ups > 0;                               // nothing tall on a single-storey shop
      if (tall && (clutter === 'bulkhead' || clutter === 'tank') && (!colInf || Math.abs(rx - colInf.backCx) > colInf.cutW * 0.5)) k.box([rx, y, zc - vd / 2 + 2.4], [2.2, 2.3, 2.6], 'wall_b', { lod: 1, solid: false, name: 'stair bulkhead' });
      if (tall && clutter === 'tank' && !colInf) {
        k.cyl([ox, y + 0.5, zc - vd / 8], 0.9, 1.6, 'wood', { lod: 0, seg: 10, name: 'water tank' });
        k.cyl([ox, y + 2.1, zc - vd / 8], 0.95, 0.5, 'metal_dark', { lod: 0, seg: 10, rTop: 0.05 });
        for (const s of [-0.5, 0.5]) k.box([ox + s, y, zc - vd / 8], [0.12, 0.5, 1.2], 'metal_dark', { lod: 0, solid: false });
      }
      if (billboard && v.ups >= 2 && !colInf) {                        // a blank hoarding on legs: never letters
        const bw = Math.min(v.w - 3, 5.5), bz = zc + vd / 2 - 1.0;
        k.box([v.cx, y + 1.0, bz], [bw, 1.9, 0.14], 'accent', { lod: 1, solid: false, name: 'billboard' });
        if (k.lod === 0) for (const s of [-1, 1]) k.box([v.cx + s * (bw / 2 - 0.5), y, bz - 0.2], [0.12, 1.0, 0.12], 'metal_dark', { lod: 0, solid: false, name: 'billboard leg' });
      }
      if (aerial && tall && k.lod === 0 && !colInf) {
        k.box([(rx + v.cx) / 2, y, zc + vd / 4], [0.06, 1.7, 0.06], 'metal_dark', { lod: 0, solid: false, name: 'aerial' });
        k.box([(rx + v.cx) / 2, y + 1.3, zc + vd / 4], [0.9, 0.05, 0.09], 'metal_dark', { lod: 0, solid: false, name: 'aerial bar' });
      }
      if ((clutter === 'units' || !tall) && !colInf) for (let i = 0; i < 3; i++) k.box([v.cx + (i - 1) * 1.7, y, zc - vd / 4], [1.2, 0.8, 0.9], 'metal', { lod: 0, solid: false, name: 'air unit' });
    } else if (rf.pitched && chimney) {
      k.box([v.cx + flip * (v.w / 2 - 1.4), top + 0.3, zc - vd / 4], [0.7, rf.pitched, 0.7], 'chimney', { lod: 1, solid: false, name: 'chimney' });
    }
  }
}
